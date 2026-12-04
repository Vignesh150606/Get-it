import { boardCard, expiresAt, requestInput, statusAt, transition, type Action, type Task } from '../src/domain/rules'
import { admin, Failure, json, type Env, type User } from './http'

type Row=Omit<Task,'priority'|'prepaidAndEligible'> & {priority:number}
const fromRow=(r:Row):Task=>({...r,priority:Boolean(r.priority),prepaidAndEligible:true})
export async function readTask(env:Env,id:string){
  const row=await env.DB.prepare('SELECT id,requester,volunteer,item,point,startsAt,endsAt,priority,status,handedOverAt FROM tasks WHERE id=?').bind(id).first<Row>()
  if(!row) throw new Failure(404,'Pickup unavailable.')
  return fromRow(row)
}
export async function board(env:Env,u:User,scope:string){
  const now=Date.now()
  const where=scope==='mine'?'requester=?':scope==='fetches'?'volunteer=?':"status='open' AND expires>?"
  const rows=await env.DB.prepare('SELECT id,requester,volunteer,item,point,startsAt,endsAt,priority,status,handedOverAt FROM tasks WHERE '+where+' ORDER BY priority DESC,endsAt,id LIMIT 30').bind(scope==='mine'||scope==='fetches'?u.id:now).all<Row>()
  return json(rows.results.map(row=>({...boardCard(fromRow(row)),status:statusAt(fromRow(row),now)})))
}
export async function create(req:Request,env:Env,u:User){
  const input=requestInput.parse(await req.json()), now=Date.now(), id=crypto.randomUUID()
  const t={...input,id,requester:u.id,volunteer:null,status:'open' as const}
  if(input.endsAt<now || input.endsAt>now+86400000) throw new Failure(400,'Choose a pickup window within the next day.')
  const result=await env.DB.prepare("INSERT INTO tasks(id,requester,item,point,startsAt,endsAt,priority,expires,updated) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM tasks WHERE requester=? AND status='open' AND expires>?)<3").bind(id,u.id,t.item,t.point,t.startsAt,t.endsAt,+t.priority,expiresAt(t),now,u.id,now).run()
  if(!result.meta.changes) throw new Failure(409,'Three open requests are already posted.')
  return json({id},201)
}
export async function detail(t:Task,env:Env,u:User){
  const status=statusAt(t,Date.now()), owner=t.requester===u.id, helper=t.volunteer===u.id
  if(status!=='open' && !owner && !helper && !admin(u,env)) throw new Failure(404,'Pickup unavailable.')
  const active=['accepted','collected','handed_over'].includes(status)
  let contact=null
  if(active && (owner||helper) && u.shareContact) {
    contact=await env.DB.prepare('SELECT name,phone FROM users WHERE id=? AND shareContact=1 AND blocked=0 AND deleted=0 AND EXISTS(SELECT 1 FROM tasks WHERE id=? AND status=? AND volunteer=? AND requester=?)').bind(owner?t.volunteer:t.requester,t.id,t.status,t.volunteer,t.requester).first()
  }
  return json({...boardCard(t),status,owner,helper,contact})
}
export async function applyAction(env:Env,u:User,t:Task,action:Action,reason?:string){
  const now=Date.now(), coordinator=admin(u,env)
  let next:Task
  try {next=transition(t,action,{id:u.id,coordinator},now)}catch{throw new Failure(409,'Pickup changed or action unavailable. Refresh the board.')}
  const db=env.DB
  const guard="id=? AND status=? AND volunteer IS ? AND EXISTS(SELECT 1 FROM users WHERE id=? AND blocked=0 AND deleted=0)"
  const args=[t.id,t.status,t.volunteer,u.id]
  let where=guard
  if(action==='accept') where+=" AND volunteer IS NULL AND requester<>? AND expires>? AND EXISTS(SELECT 1 FROM users WHERE id=requester AND blocked=0 AND deleted=0) AND (SELECT count(*) FROM tasks WHERE volunteer=? AND (status IN ('accepted','collected') OR (status='handed_over' AND handedOverAt>?)))<2"
  const query=db.prepare('UPDATE tasks SET status=?,volunteer=?,handedOverAt=?,updated=? WHERE '+where).bind(next.status,next.volunteer,next.handedOverAt??null,now,...args,...(action==='accept'?[u.id,now,u.id,now-43200000]:[]))
  const statements=[query]
  if(next.status==='completed'){
    const day=new Date(now+19800000).toISOString().slice(0,10)
    // Place the credit decision before the guarded update in the same serial transaction.
    statements.unshift(db.prepare('INSERT OR IGNORE INTO credits(request,requester,volunteer,day) SELECT id,requester,volunteer,? FROM tasks WHERE '+guard+
      ' AND (SELECT count(*) FROM credits WHERE volunteer=? AND day=?)<3 AND NOT EXISTS (SELECT 1 FROM credits WHERE day=? AND ((requester=? AND volunteer=?) OR (requester=? AND volunteer=?)))')
      .bind(day,...args,t.volunteer,day,day,t.requester,t.volunteer,t.volunteer,t.requester))
  }
  if(action==='dispute') statements.push(db.prepare("INSERT OR IGNORE INTO reports(id,task,target,reason) SELECT ?,id,?,? FROM tasks WHERE id=? AND status='disputed' AND updated=?").bind(crypto.randomUUID(),u.id===t.requester?t.volunteer:t.requester,reason??'Missed handover',t.id,now))
  if(action.startsWith('resolve')) statements.push(db.prepare("UPDATE reports SET closed=1 WHERE task=? AND EXISTS(SELECT 1 FROM tasks WHERE id=? AND status IN ('completed','cancelled'))").bind(t.id,t.id))
  const results=await db.batch(statements)
  if(!results[next.status==='completed'?1:0].meta.changes) throw new Failure(409,'Pickup changed. Refresh and try again.')
  return json({ok:true})
}
export function restrictUser(db:D1Database,target:string){
  return [
    db.prepare('DELETE FROM sessions WHERE userId=?').bind(target),
    db.prepare("UPDATE tasks SET status='cancelled',updated=? WHERE requester=? AND status='open'").bind(Date.now(),target),
    db.prepare("INSERT OR IGNORE INTO reports(id,task,target,reason) SELECT lower(hex(randomblob(16))),id,?,'Account unavailable' FROM tasks WHERE (requester=? OR volunteer=?) AND status IN ('accepted','collected','handed_over')").bind(target,target,target),
    db.prepare("UPDATE tasks SET status='disputed',updated=? WHERE (requester=? OR volunteer=?) AND status IN ('accepted','collected','handed_over')").bind(Date.now(),target,target)
  ]
}
