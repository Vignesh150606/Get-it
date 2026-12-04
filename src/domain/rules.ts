import { z } from 'zod'

// Places on campus, used both for where an order is collected and where the two students meet.
const gates = ['Main Gate / Entrance', 'Visitor Parking', 'Boys Hostel - Gate'] as const
const blocks = ['Admin Block (Main Building)', 'Biomedical & Chemical Block', 'CDC - Career Development Cell', 'Central Library',
  'Civil Block', 'CSE Block', 'ECE Block', 'EEE Block', 'IT Block', 'Mechanical Block'] as const
const food = ['Ashwin\'s Food Court', 'Main Canteen', 'Metro Cafe', 'PR Food Court', 'Rishabh\'s Food Court', 'Snow Cube'] as const
const residence = ['Boys Hostel - Office', 'Ladies Hostel', 'Medical Center'] as const
const venues = ['Clock Tower', 'Main Auditorium', 'Mini Auditorium', 'Open Air Theatre', 'Sports Complex', 'SSN Cricket Ground',
  'SSN Football Ground', 'SSN Fountain'] as const
export const placeGroups = [['Gates and parking', gates], ['Blocks and offices', blocks], ['Food', food],
  ['Hostels and medical', residence], ['Venues and landmarks', venues]] as const
export const points = [...gates, ...blocks, ...food, ...residence, ...venues] as const
export const mainGate = gates[0]
export const requestInput = z.strictObject({
  item: z.enum(['Sealed meal', 'Snack box', 'Small parcel']),
  point: z.enum(points),
  source: z.enum(points).default(mainGate),
  startsAt: z.number().int().nonnegative(),
  endsAt: z.number().int().positive(),
  priority: z.boolean().default(false),
  prepaidAndEligible: z.literal(true),
}).refine(input => input.endsAt > input.startsAt, 'Choose an end time after the start.')

// A student address ends in the seven digit Digital ID. Its first two digits are the year of joining.
export const digitalIdIn = (email: string) => /(?<!\d)\d{7}(?=@)/.exec(email)?.[0] ?? ''
// Courses are taken to be four years. The account stays usable to the end of 31 July, India time.
export const batchYear = (digitalId: string) => 2000 + Number(digitalId.slice(0, 2)) + 4
export const batchEnded = (digitalId: string, now: number) => digitalId !== '' && now >= Date.UTC(batchYear(digitalId), 6, 31, 18, 30)

export const profileInput = z.strictObject({
  name: z.string().trim().min(1).max(60),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  consent: z.literal(true),
  shareContact: z.boolean().default(true),
  leaderboard: z.boolean().default(false),
  // Older open tabs still send this. It is ignored: the Digital ID comes from the verified email.
  digitalId: z.string().trim().max(32).optional(),
})

export type Status = 'open' | 'accepted' | 'collected' | 'handed_over' | 'completed'
  | 'expired' | 'cancelled' | 'disputed' | 'unconfirmed'
export type Task = z.output<typeof requestInput> & {
  id: string
  requester: string
  volunteer: string | null
  status: Status
  handedOverAt?: number
}
export type Action = 'accept' | 'release' | 'collect' | 'handover' | 'confirm'
  | 'cancel' | 'failedPickup' | 'dispute' | 'resolveReceived' | 'resolveCancelled'
export type Actor = { id: string, blocked?: boolean, coordinator?: boolean }

const hour = 3_600_000
// How long a volunteer has after the pickup window to mark an accepted order as collected.
export const pickupGrace = hour
// How long numbers stay visible, and how long silence lasts before a handover counts as unconfirmed.
export const silence = 12 * hour
// A requester who confirms late can still give the volunteer their credit.
export const lateConfirm = 7 * 24 * hour

export function expiresAt(task: Task) {
  return task.endsAt + (task.item === 'Small parcel' ? 6 * hour : 0.75 * hour)
}

export function statusAt(task: Task, now: number): Status {
  if (task.status === 'open' && now >= expiresAt(task)) return 'expired'
  // An order nobody collected lapses, so the requester and the volunteer are not left stuck.
  if (task.status === 'accepted' && now >= expiresAt(task) + pickupGrace) return 'expired'
  if (task.status === 'handed_over' && task.handedOverAt !== undefined &&
      now >= task.handedOverAt + silence) return 'unconfirmed'
  return task.status
}

export function transition(task: Task, action: Action, actor: Actor, now: number): Task {
  const state = statusAt(task, now)
  const owner = actor.id === task.requester
  const helper = actor.id === task.volunteer
  if (actor.blocked) throw new Error('Account is blocked.')
  switch (action) {
    case 'accept':
      if (state === 'open' && !owner) return { ...task, status: 'accepted', volunteer: actor.id }
      break
    // A volunteer who cannot collect hands the order back. Only the requester can cancel it.
    case 'release':
    case 'failedPickup':
      if (state === 'accepted' && helper) return {
        ...task, volunteer: null, status: now >= expiresAt(task) ? 'expired' : 'open',
      }
      break
    case 'cancel':
      if (owner && (state === 'open' || state === 'accepted')) return { ...task, status: 'cancelled' }
      break
    case 'collect':
      if (helper && state === 'accepted') return { ...task, status: 'collected' }
      break
    case 'handover':
      if (helper && state === 'collected') return { ...task, status: 'handed_over', handedOverAt: now }
      break
    case 'confirm':
      if (owner && (state === 'handed_over' || (state === 'unconfirmed' && now < task.handedOverAt! + lateConfirm)))
        return { ...task, status: 'completed' }
      break
    case 'dispute':
      if ((owner || helper) && ['accepted','collected','handed_over','unconfirmed'].includes(state))
        return { ...task, status: 'disputed' }
      break
    case 'resolveReceived':
    case 'resolveCancelled':
      if (actor.coordinator && state === 'disputed') return {
        ...task, status: action === 'resolveReceived' ? 'completed' : 'cancelled',
      }
  }
  throw new Error('This action is unavailable for this request.')
}

export function boardCard(task: Task) {
  const { id, item, source, point, startsAt, endsAt, priority } = task
  return { id, item, source, point, startsAt, endsAt, priority }
}

export type Contact = { id: string, name: string, phone: string, blocked: boolean, shareContact: boolean }

// Whether the matched pair may still see each other's number. A collected order stays open for a report,
// but the number is hidden once the window is long past.
export function contactOpen(task: Task, now: number) {
  const state = statusAt(task, now)
  return ['accepted','handed_over'].includes(state) || (state === 'collected' && now < expiresAt(task) + silence)
}

export function matchedContact(task: Task, viewer: string, people: Contact[], now: number) {
  if (!contactOpen(task, now)) return null
  const parties = [task.requester, task.volunteer]
  if (!parties.includes(viewer)) return null
  const participants = parties.map(id => people.find(person => person.id === id))
  if (participants.some(person => !person || person.blocked || !person.shareContact)) return null
  const other = participants.find(person => person?.id !== viewer)
  return other ? { name: other.name, phone: other.phone } : null
}

export type Credit = { request: string, requester: string, volunteer: string, at: number, revoked: boolean }

function indiaDate(time: number) {
  return new Date(time + 330 * 60_000).toISOString().slice(0, 10)
}

export function earnedCredit(task: Task, ledger: Credit[], at: number): Credit | null {
  if (task.status !== 'completed' || !task.volunteer || ledger.some(c => c.request === task.id)) return null
  const today = ledger.filter(c => indiaDate(c.at) === indiaDate(at))
  const pairUsed = today.some(c =>
    (c.requester === task.requester && c.volunteer === task.volunteer) ||
    (c.requester === task.volunteer && c.volunteer === task.requester))
  if (pairUsed || today.filter(c => c.volunteer === task.volunteer).length >= 3) return null
  return { request: task.id, requester: task.requester, volunteer: task.volunteer, at, revoked: false }
}

export function badges(ledger: Credit[], volunteer: string) {
  const total = ledger.filter(c => c.volunteer === volunteer && !c.revoked).length
  return [1, 5, 10, 25].filter(threshold => total >= threshold)
}

export function monthlyLeaderboard(ledger: Credit[], optedIn: string[], now: number) {
  const month = indiaDate(now).slice(0, 7)
  const counts = new Map<string, number>()
  for (const credit of ledger) {
    if (!credit.revoked && optedIn.includes(credit.volunteer) && indiaDate(credit.at).startsWith(month)) {
      counts.set(credit.volunteer, (counts.get(credit.volunteer) ?? 0) + 1)
    }
  }
  return [...counts].sort(([a, n], [b, m]) => m - n || a.localeCompare(b))
}

export function canPost(tasks: Task[], student: string, now: number) {
  return tasks.filter(task => task.requester === student && statusAt(task, now) === 'open').length < 3
}

export function canFetch(tasks: Task[], student: string, now: number) {
  return tasks.filter(task => task.volunteer === student &&
    ['accepted','collected'].includes(statusAt(task, now))).length < 2
}
