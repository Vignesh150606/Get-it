import { badges, canFetch, earnedCredit, mainGate, statusAt, transition, type Action, type Contact, type Credit, type Status, type Task } from '../domain/rules'

export const safety = 'Keep delivery codes out of this app. Only if the provider allows it, the requester may call the matched volunteer at the pickup point with the delivery code. Never share login, banking or payment codes.'
export const phrases = ['You saved my lunch break!', 'Thanks for making the trip.', 'That really helped today.'] as const
export const names: Record<Status, string> = {
  open: 'Open', accepted: 'Accepted', collected: 'Collected', handed_over: 'Handed over',
  completed: 'Confirmed', cancelled: 'Cancelled', expired: 'Expired', disputed: 'In review', unconfirmed: 'Unconfirmed',
}
export type Person = Contact & { leaderboard: boolean }
export type Pickup = Task & { events: { label: string, at: number }[], thanks?: string }
type Report = { id: string, task: string, reason: string, target: string, closed: boolean }
export type Demo = { version: 3, who: string, hint: boolean, people: Person[], tasks: Pickup[], ledger: Credit[], reports: Report[] }
export const storageKey = 'get-it.demo.v3'
const minute = 60_000
export const time = (n: number) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(n)
export const date = (n: number) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(n)

export function seed(now = Date.now()): Demo {
  const people = ['Anu','Kavin','Meera','Riya','Arun','Diya','Amal','Tara','Jai','Ira','Dev','Asha','Ravi','Maya','Nila'].map((name,i) => ({
    id: name, name, phone: '+91 00000 ' + String(i+1).padStart(5,'0'), blocked: false, shareContact: true, leaderboard: i >= 3,
  }))
  const statuses: Status[] = ['open','open','accepted','collected','handed_over','completed','completed','completed','completed','cancelled','disputed','expired']
  const tasks: Pickup[] = statuses.map((status,i) => {
    // The accepted sample starts recently so it has not lapsed when the demo opens.
    const start = now + (i < 2 ? i*10 : i === 2 ? -15 : -60-i*5) * minute
    const sequence: Partial<Record<Status,string[]>> = {
      accepted:['Accepted'], collected:['Accepted','Collected'], handed_over:['Accepted','Collected','Handed over'],
      completed:['Accepted','Collected','Handed over','Confirmed'], disputed:['Accepted','In review'],
      cancelled:['Cancelled'], expired:['Expired'],
    }
    return { id: 'sample-'+i, requester: i === 1 ? 'Anu' : people[3+i%9].id,
      volunteer: ['open','cancelled','expired'].includes(status) ? null : i===2 ? 'Anu' : people[12+i%3].id,
      item: i === 0 ? 'Sealed meal' : i%2 ? 'Small parcel' : 'Snack box', source: i === 1 ? 'PR Food Court' : mainGate, point: (['Central Library','CSE Block','Main Canteen'] as const)[i%3],
      startsAt:start, endsAt:start+15*minute, status, priority:i===0, prepaidAndEligible:true,
      handedOverAt:status==='handed_over' ? start+5*minute : undefined,
      events:['Posted',...(sequence[status] ?? [])].map((label,j)=>({label,at:start-(j===0?2:0)*minute+j*minute})),
    }
  })
  const ledger = tasks.filter(t => t.status==='completed').map(t => ({
    request:t.id, requester:t.requester, volunteer:t.volunteer!, at:t.events.at(-1)!.at, revoked:false,
  }))
  return {version:3,who:'Anu',hint:true,people,tasks,ledger,reports:[{id:'case-1',task:'sample-10',target:tasks[10].volunteer!,reason:'Missed handover',closed:false}]}
}

export function loadDemo(): Demo {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Demo | null
    if (saved?.version===3 && saved.people?.some(p=>p.id===saved.who) && Array.isArray(saved.tasks) && Array.isArray(saved.ledger) && Array.isArray(saved.reports)) return saved
  } catch { /* Device storage can be unavailable in private browsing. */ }
  return seed()
}

export function changeTask(d: Demo, id: string, action: Action, now: number): Demo {
  const t = d.tasks.find(t=>t.id===id)!
  const person = d.people.find(p=>p.id===d.who)!
  if (action==='accept' && (!canFetch(d.tasks,d.who,now) || d.people.find(p=>p.id===t.requester)?.blocked))
    throw new Error('Pickup unavailable. Check your active fetches.')
  const next = transition(t,action,{...person,coordinator:person.id==='Meera'},now)
  const credit = earnedCredit(next,d.ledger,now)
  return {...d,ledger:credit ? [...d.ledger,credit] : d.ledger,tasks:d.tasks.map(task => task.id===id ?
    {...t,...next,events:[...t.events,{label:names[next.status],at:now}]} : task)}
}

export function blockPerson(d: Demo, target: string, now: number): Demo {
  if (d.who!=='Meera' || target==='Meera') return d
  const reports = [...d.reports]
  const next = {...d, reports, people:d.people.map(p=>p.id===target ? {...p,blocked:true}:p),
    tasks:d.tasks.map(t=>{
      if (![t.requester,t.volunteer].includes(target)) return t
      const state=statusAt(t,now)
      const status=state==='open'?'cancelled':['accepted','collected','handed_over'].includes(state)?'disputed':state
      if (state===status) return t
      if (status==='disputed' && !reports.some(r=>r.task===t.id && !r.closed)) {
        reports.push({id:crypto.randomUUID(),task:t.id,target,reason:'Active pickup after block',closed:false})
      }
      return {...t,status,events:[...t.events,{label:names[status],at:now}]}
    })}
  return next
}

export const badgeLabel = (n: number) => ({1:'First fetch',5:'Helping hand',10:'Campus regular',25:'Volunteer champion'})[n]
export function recognition(d: Demo, id: string) {
  return badges(d.ledger,id).map(n=>({n,label:badgeLabel(n)}))
}
