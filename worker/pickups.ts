import { boardCard, contactOpen, expiresAt, pickupGrace, requestInput, statusAt, transition, type Action, type Task } from '../src/domain/rules'
import { admin, body, Failure, json, type Env, type User } from './http'
import { actorKey, daily, day, under, used, type Kind } from './limits'

export const taken='This pickup is no longer open. Someone else may have taken it.'
// Pickups a volunteer is still carrying. Lapsed acceptances and finished handovers do not count.
const inHand="SELECT count(*) FROM tasks WHERE volunteer=? AND ((status='accepted' AND expires>?) OR status='collected')"

type Row=Omit<Task,'priority'|'prepaidAndEligible'> & {priority:number}
const fromRow=(r:Row):Task=>({...r,priority:Boolean(r.priority),prepaidAndEligible:true})
export async function readTask(env:Env,id:string){
  const row=await env.DB.prepare('SELECT id,requester,volunteer,item,source,point,startsAt,endsAt,priority,status,handedOverAt FROM tasks WHERE id=?').bind(id).first<Row>()
  if(!row) throw new Failure(404,'Pickup unavailable.')
  return fromRow(row)
}
export async function board(env:Env,u:User,scope:string,limit:number){
  const now=Date.now(), size=Number.isInteger(limit)&&limit>0?Math.min(limit,150):30
  // Your own lists show the newest first. The open board shows priority and the soonest window first.
  const query=scope==='mine'?'requester=? ORDER BY endsAt DESC,id':scope==='fetches'?'volunteer=? ORDER BY endsAt DESC,id':"status='open' AND expires>? ORDER BY priority DESC,endsAt,id"
  const rows=await env.DB.prepare('SELECT id,requester,volunteer,item,source,point,startsAt,endsAt,priority,status,handedOverAt FROM tasks WHERE '+query+' LIMIT ?').bind(scope==='mine'||scope==='fetches'?u.id:now,size).all<Row>()
  return json(rows.results.map(row=>({...boardCard(fromRow(row)),status:statusAt(fromRow(row),now)})))
}
export async function create(req:Request,env:Env,u:User){
  const input=requestInput.parse(await body(req)), now=Date.now(), id=crypto.randomUUID(), actor=await actorKey(u.sub,env), since=now-day
  const t={...input,id,requester:u.id,volunteer:null,status:'open' as const}
  if(input.endsAt<now || input.endsAt>now+day) throw new Failure(400,'Choose a pickup window within the next day.')
  const db=env.DB
  const [result]=await db.batch([
    db.prepare("INSERT INTO tasks(id,requester,item,source,point,startsAt,endsAt,priority,expires,updated) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM tasks WHERE requester=? AND status='open' AND +expires>?)<3 AND "+under('post')+' AND (?=0 OR '+under('priority')+')').bind(id,u.id,t.item,t.source,t.point,t.startsAt,t.endsAt,+t.priority,expiresAt(t),now,u.id,now,actor,since,+t.priority,actor,since),
    db.prepare("INSERT INTO activity(actor,kind,task,at) SELECT ?,'post',id,? FROM tasks WHERE id=?").bind(actor,now,id),
    db.prepare("INSERT INTO activity(actor,kind,task,at) SELECT ?,'priority',id,? FROM tasks WHERE id=? AND priority=1").bind(actor,now,id),
  ])
  if(!result.meta.changes){
    if(await used(env,actor,'post')) throw new Failure(429,'You have posted eight pickups in the last day. Try again tomorrow.')
    if(t.priority && await used(env,actor,'priority')) throw new Failure(429,'Only two posts a day can be marked as unable to go. Untick it to post.')
    throw new Failure(409,'Three open requests are already posted.')
  }
  return json({id},201)
}
export async function detail(t:Task,env:Env,u:User){
  const now=Date.now(), status=statusAt(t,now), owner=t.requester===u.id, helper=t.volunteer===u.id
  if(status!=='open' && !owner && !helper && !admin(u,env)) throw new Failure(404,taken)
  let contact=null
  if(contactOpen(t,now) && (owner||helper) && u.shareContact) {
    contact=await env.DB.prepare('SELECT name,phone FROM users WHERE id=? AND shareContact=1 AND blocked=0 AND deleted=0 AND EXISTS(SELECT 1 FROM tasks WHERE id=? AND status=? AND volunteer=? AND requester=?)').bind(owner?t.volunteer:t.requester,t.id,t.status,t.volunteer,t.requester).first()
  }
  let confirmable=true
  try{transition(t,'confirm',{id:u.id},now)}catch{confirmable=false}
  return json({...boardCard(t),status,owner,helper,contact,confirmable})
}
// Orders handed back, plus acceptances left to lapse. Both let a volunteer see a number without collecting.
const gaveUp="((SELECT count(*) FROM activity WHERE actor=? AND kind='drop' AND at>?)+(SELECT count(*) FROM activity a JOIN tasks t ON t.id=a.task WHERE a.actor=? AND a.kind='accept' AND a.at>? AND t.status='accepted' AND t.expires<=? AND NOT EXISTS(SELECT 1 FROM activity d WHERE d.actor=a.actor AND d.kind='drop' AND d.task=a.task)))"
const counted:Partial<Record<Action,Kind>>={accept:'accept',release:'drop',failedPickup:'drop',dispute:'report'}
async function refusal(env:Env,u:User,t:Task,action:Action,actor:string){
  if(action==='accept'){
    if((await readTask(env,t.id)).status!=='open') return new Failure(409,taken)
    const now=Date.now()
    if((await env.DB.prepare(inHand).bind(u.id,now-pickupGrace).first<number>('count(*)')??0)>=2) return new Failure(409,'You already have two pickups in hand. Finish one first.')
    if(await env.DB.prepare("SELECT 1 AS d FROM activity WHERE actor=? AND kind='drop' AND task=?").bind(actor,t.id).first('d')) return new Failure(409,'You gave this pickup back earlier, so someone else needs to take it.')
    if((await env.DB.prepare('SELECT '+gaveUp+' AS c').bind(actor,now-day,actor,now-day,now-pickupGrace).first<number>('c')??0)>=daily.drop) return new Failure(429,'You gave back or let lapse three pickups in the last day. Try again tomorrow.')
    if(await used(env,actor,'accept')) return new Failure(429,'You reached today’s limit of eight pickups.')
  }
  if(action==='dispute' && await used(env,actor,'report')) return new Failure(429,'Too many reports today. Contact the coordinator directly.')
  return new Failure(409,'Pickup changed. Refresh and try again.')
}
export async function applyAction(env:Env,u:User,t:Task,action:Action,reason?:string){
  const now=Date.now(), coordinator=admin(u,env), actor=await actorKey(u.sub,env), since=now-day
  let next:Task
  try {next=transition(t,action,{id:u.id,coordinator},now)}catch{throw new Failure(409,'Pickup changed or action unavailable. Refresh the board.')}
  const db=env.DB
  const guard="id=? AND status=? AND volunteer IS ? AND EXISTS(SELECT 1 FROM users WHERE id=? AND blocked=0 AND deleted=0)"
  const args=[t.id,t.status,t.volunteer,u.id]
  let where=guard
  const extra:unknown[]=[]
  if(action==='accept'){
    where+=" AND volunteer IS NULL AND requester<>? AND expires>? AND EXISTS(SELECT 1 FROM users WHERE id=requester AND blocked=0 AND deleted=0) AND ("+inHand+")<2 AND "+under('accept')+' AND '+gaveUp+'<'+daily.drop+" AND NOT EXISTS(SELECT 1 FROM activity WHERE actor=? AND kind='drop' AND task=?)"
    extra.push(u.id,now,u.id,now-pickupGrace,actor,since,actor,since,actor,since,now-pickupGrace,actor,t.id)
  }
  if(action==='dispute'){where+=' AND '+under('report');extra.push(actor,since)}
  const statements=[db.prepare('UPDATE tasks SET status=?,volunteer=?,handedOverAt=?,updated=? WHERE '+where).bind(next.status,next.volunteer,next.handedOverAt??null,now,...args,...extra)]
  // Counted only when the update above actually changed the pickup.
  const kind=counted[action]
  if(kind) statements.push(db.prepare('INSERT INTO activity(actor,kind,task,at) SELECT ?,?,?,? WHERE changes()=1').bind(actor,kind,t.id,now))
  if(next.status==='completed'){
    const date=new Date(now+19800000).toISOString().slice(0,10)
    // Place the credit decision before the guarded update in the same serial transaction.
    statements.unshift(db.prepare('INSERT OR IGNORE INTO credits(request,requester,volunteer,day) SELECT id,requester,volunteer,? FROM tasks WHERE '+guard+
      ' AND (SELECT count(*) FROM credits WHERE volunteer=? AND day=?)<3 AND NOT EXISTS (SELECT 1 FROM credits WHERE day=? AND ((requester=? AND volunteer=?) OR (requester=? AND volunteer=?)))')
      .bind(date,...args,t.volunteer,date,date,t.requester,t.volunteer,t.volunteer,t.requester))
  }
  if(action==='dispute') statements.push(db.prepare("INSERT OR IGNORE INTO reports(id,task,target,reason) SELECT ?,id,?,? FROM tasks WHERE id=? AND status='disputed' AND updated=?").bind(crypto.randomUUID(),u.id===t.requester?t.volunteer:t.requester,reason??'Missed handover',t.id,now))
  if(action.startsWith('resolve')) statements.push(db.prepare("UPDATE reports SET closed=1 WHERE task=? AND EXISTS(SELECT 1 FROM tasks WHERE id=? AND status IN ('completed','cancelled'))").bind(t.id,t.id))
  const results=await db.batch(statements)
  if(!results[next.status==='completed'?1:0].meta.changes) throw await refusal(env,u,t,action,actor)
  return json({ok:true})
}
export function restrictUser(db:D1Database,target:string){
  const live="(status IN ('collected','handed_over') OR (status='accepted' AND expires>?))"
  return [
    db.prepare('DELETE FROM sessions WHERE userId=?').bind(target),
    db.prepare("UPDATE tasks SET status='cancelled',updated=? WHERE requester=? AND status='open'").bind(Date.now(),target),
    db.prepare("INSERT OR IGNORE INTO reports(id,task,target,reason) SELECT lower(hex(randomblob(16))),id,?,'Account unavailable' FROM tasks WHERE (requester=? OR volunteer=?) AND "+live).bind(target,target,target,Date.now()-pickupGrace),
    db.prepare("UPDATE tasks SET status='disputed',updated=? WHERE (requester=? OR volunteer=?) AND "+live).bind(Date.now(),target,target,Date.now()-pickupGrace)
  ]
}
