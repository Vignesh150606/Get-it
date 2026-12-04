import { describe, expect, it } from 'vitest'
import { badges, boardCard, canFetch, canPost, earnedCredit, expiresAt, matchedContact,
  monthlyLeaderboard, batchEnded, digitalIdIn, mainGate, pickupGrace, points, profileInput, requestInput, silence, statusAt, transition, type Task } from './rules'

const now = Date.UTC(2026, 11, 4, 8)
const input = { item: 'Sealed meal', source: 'Main Gate / Entrance', point: 'Central Library', startsAt: now,
  endsAt: now + 900_000, priority: true, prepaidAndEligible: true } as const
const task: Task = { ...input, id: 'lunch', requester: 'a', volunteer: null, status: 'open' }
const requester = { id: 'a' }
const volunteer = { id: 'b' }
const accepted = transition(task, 'accept', volunteer, now)
const collected = transition(accepted, 'collect', volunteer, now)
const handed = transition(collected, 'handover', volunteer, now)
const completed = transition(handed, 'confirm', requester, now)
const people = ['a','b'].map(id => ({ id, name: id, phone: 'FAKE-' + id, shareContact: true, blocked: false }))

describe('request lifecycle', () => {
  it('preserves custody until the requester receives the order', () => {
    expect([accepted, collected, handed, completed].map(t => t.status)).toEqual(
      ['accepted', 'collected', 'handed_over', 'completed'])
    expect(() => transition(task, 'accept', requester, now)).toThrow()
    expect(() => transition(accepted, 'accept', { id: 'c' }, now)).toThrow()
    expect(() => transition(collected, 'release', volunteer, now)).toThrow()
    expect(() => transition(handed, 'confirm', volunteer, now)).toThrow()
    expect(() => transition(task, 'accept', { ...volunteer, blocked: true }, now)).toThrow()
  })
  it('releases before pickup and handles failed collections', () => {
    expect(transition(accepted, 'release', volunteer, now)).toEqual(task)
    expect(transition(accepted, 'failedPickup', volunteer, now)).toEqual(task)
    expect(transition(accepted, 'cancel', requester, now).status).toBe('cancelled')
    expect(transition(accepted, 'release', volunteer, expiresAt(task)).status).toBe('expired')
  })
  it('expires windows and closes silence without credit', () => {
    expect(statusAt(task, expiresAt(task))).toBe('expired')
    expect(() => transition(task, 'accept', volunteer, expiresAt(task))).toThrow()
    expect(statusAt(handed, now + 43_200_000)).toBe('unconfirmed')
    expect(earnedCredit(handed, [], now)).toBeNull()
  })
  it('lets a requester confirm late, but not after a week', () => {
    expect(transition(handed, 'confirm', requester, now + 43_200_000).status).toBe('completed')
    expect(() => transition(handed, 'confirm', requester, now + 7 * 86_400_000)).toThrow()
    expect(() => transition(handed, 'confirm', volunteer, now + 43_200_000)).toThrow()
  })
  it('lapses an acceptance nobody collected and keeps a collected order open for a report', () => {
    const late = expiresAt(task) + pickupGrace
    expect(statusAt(accepted, late - 1)).toBe('accepted')
    expect(statusAt(accepted, late)).toBe('expired')
    expect(() => transition(accepted, 'collect', volunteer, late)).toThrow()
    expect(canFetch([accepted, accepted], 'b', late)).toBe(true)
    expect(statusAt(collected, expiresAt(task) + silence)).toBe('collected')
    expect(matchedContact(collected, 'a', people, expiresAt(task) + silence)).toBeNull()
    expect(transition(collected, 'dispute', requester, expiresAt(task) + silence).status).toBe('disputed')
  })
  it('frees the volunteer once the order is handed over', () => {
    expect(canFetch([handed, handed], 'b', now)).toBe(true)
  })
  it('limits resolution to a coordinator', () => {
    const disputed = transition(collected, 'dispute', volunteer, now)
    expect(() => transition(disputed, 'resolveReceived', requester, now)).toThrow()
    expect(transition(disputed, 'resolveCancelled', { id: 'c', coordinator: true }, now).status).toBe('cancelled')
  })
  it('limits concurrent volunteering and open requests', () => {
    expect(canPost([task, task, task], 'a', now)).toBe(false)
    expect(canPost([task, task, task], 'a', expiresAt(task))).toBe(true)
    expect(canFetch([accepted, collected], 'b', now)).toBe(false)
  })
})

describe('contact visibility', () => {
  it('projects public fields and shows only the matched counterpart on detail', () => {
    expect(Object.keys(boardCard(accepted))).toEqual(['id','item','source','point','startsAt','endsAt','priority'])
    expect(matchedContact(accepted, 'a', people, now)).toEqual({ name: 'b', phone: 'FAKE-b' })
    expect(matchedContact(collected, 'b', people, now)?.phone).toBe('FAKE-a')
    expect(matchedContact(accepted, 'c', people, now)).toBeNull()
  })
  it('hides numbers on release, closure, dispute, block or withdrawn consent', () => {
    for (const t of [task, completed, transition(collected, 'dispute', requester, now)])
      expect(matchedContact(t, 'a', people, now)).toBeNull()
    expect(matchedContact(handed, 'a', people, now + 43_200_000)).toBeNull()
    for (const change of [{ blocked: true }, { shareContact: false }])
      expect(matchedContact(accepted, 'a', [{ ...people[0], ...change }, people[1]], now)).toBeNull()
  })
})

describe('credit and recognition', () => {
  const first = earnedCredit(completed, [], now)!
  it('credits once per request and pair per India day', () => {
    expect(first.request).toBe(task.id)
    expect(earnedCredit(completed, [first], now + 86_400_000)).toBeNull()
    const other = { ...completed, id: 'second', requester: 'b', volunteer: 'a' }
    expect(earnedCredit(other, [first], now)).toBeNull()
    expect(earnedCredit(other, [first], Date.UTC(2026,11,4,18,30))).toBeTruthy()
  })
  it('caps daily credits and keeps used slots after revocation', () => {
    const full = ['c','d','e'].map(requester => ({ ...first, request: requester, requester, revoked: true }))
    expect(earnedCredit(completed, full, now)).toBeNull()
  })
  it('derives thresholds and opt-in rankings from valid credits', () => {
    const ledger = Array.from({length: 25}, (_, i) => ({ ...first, request: String(i) }))
    expect(badges(ledger, 'b')).toEqual([1,5,10,25])
    ledger[0].revoked = true
    expect(badges(ledger, 'b')).toEqual([1,5,10])
    expect(monthlyLeaderboard([...ledger, { ...first, volunteer: 'private' }], ['b'], now)).toEqual([['b',24]])
    expect(monthlyLeaderboard(ledger, ['b'], Date.UTC(2027,0,1))).toEqual([])
  })
})

describe('structured inputs', () => {
  it('validates request fields, eligible pickup and time order', () => {
    expect(requestInput.parse(input).priority).toBe(true)
    for (const change of [{ otp: 'example' }, { reason: 'private' }, { prepaidAndEligible: false },
      { endsAt: now }, { point: 'Personal room' }, { source: 'Off campus' }])
      expect(requestInput.safeParse({ ...input, ...change }).success).toBe(false)
  })
  it('offers the thirty campus places and collects at the main gate unless told otherwise', () => {
    expect(points).toHaveLength(30)
    expect(new Set(points).size).toBe(30)
    const rest: Record<string, unknown> = { ...input }
    delete rest.source
    expect(requestInput.parse(rest).source).toBe(mainGate)
    expect(requestInput.parse({ ...input, source: 'PR Food Court', point: 'Ladies Hostel' }).source).toBe('PR Food Court')
  })
  it('requires consent, validates contact and defaults to private recognition', () => {
    const profile = { name: 'Demo', phone: '9000000000', consent: true }
    expect(profileInput.parse(profile)).toMatchObject({ shareContact: true, leaderboard: false })
    for (const change of [{ consent: false }, { phone: 'fake' }, { name: ' ' }])
      expect(profileInput.safeParse({ ...profile, ...change }).success).toBe(false)
  })
})

describe('student address', () => {
  it('reads seven digits just before the @ and nothing else', () => {
    expect(digitalIdIn('sample2300001@campus.invalid')).toBe('2300001')
    expect(digitalIdIn('2300001@campus.invalid')).toBe('2300001')
    for (const email of ['staff@campus.invalid', 'sample23001@campus.invalid', 'sample12300001@campus.invalid', '2300001.sample@campus.invalid'])
      expect(digitalIdIn(email)).toBe('')
  })
  it('ends a four year course after 31 July, India time', () => {
    const last = Date.parse('2027-07-31T23:59:59+05:30')
    expect(batchEnded('2300001', last)).toBe(false)
    expect(batchEnded('2300001', last + 1000)).toBe(true)
    expect(batchEnded('', last + 1000)).toBe(false)
  })
})
