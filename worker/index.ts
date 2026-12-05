import { ZodError, z } from 'zod'
import { pickupGrace, profileInput, silence, type Action } from '../src/domain/rules'
import { auth } from './auth'
import { admin, body, cookie, cookieValue, csvCell, digest, digitalIdOf, Failure, json, session, sessionName, type Env } from './http'
import { actorKey, day, throttle, under } from './limits'
import { applyAction, board, create, detail, readTask, restrictUser, taken } from './pickups'

async function route(req:Request,e:Env) {
  const url=new URL(req.url), p=url.pathname, post=req.method==='POST', get=req.method==='GET'
  if(!get && (!post || req.headers.get('Origin')!==url.origin || req.headers.get('X-Get-It')!=='1' || !req.headers.get('Content-Type')?.startsWith('application/json'))) throw new Failure(403,'Same-origin JSON required.')
  await throttle(e.LIMIT_NETWORK,req.headers.get('CF-Connecting-IP')??'unknown')
  const db=e.DB
  if(post && p==='/api/logout'){
    await db.prepare('DELETE FROM sessions WHERE hash=?').bind(await digest(cookie(req,sessionName))).run()
    return json({ok:true},200,{'Set-Cookie':cookieValue(sessionName,'',0)})
  }
  if(await db.prepare("SELECT value FROM settings WHERE key='LIVE_MODE'").first('value')!=='on') throw new Failure(503,'Live mode is switched off.')
  if(post && (p==='/api/challenge'||p==='/api/login')) return auth(req,e,p.slice(5))
  const u=await session(req,e)
  if(get && p==='/api/me') return json(u?{id:u.id,name:u.name,email:u.email,phone:u.phone,digitalId:digitalIdOf(u.email,e),profile:!!u.consentAt,shareContact:!!u.shareContact,coordinator:admin(u,e)}:null)
  if(!u) throw new Failure(401,'Sign in again to use live mode.')
  await throttle(e.LIMIT_USER,u.id)
  if(post){
    await throttle(e.LIMIT_WRITE,u.id)
    // The unary plus keeps cleanup on the age index, so it does not read every lapsed row on each write.
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE hash IN (SELECT hash FROM sessions WHERE expires<? LIMIT 20)').bind(Date.now()),
      db.prepare("DELETE FROM tasks WHERE id IN (SELECT id FROM tasks WHERE (status IN ('completed','cancelled','expired','unconfirmed') OR (status='open' AND +expires<?) OR (status='accepted' AND +expires<?) OR (status='handed_over' AND handedOverAt<?)) AND updated<? AND NOT EXISTS(SELECT 1 FROM reports WHERE task=tasks.id AND closed=0) LIMIT 20)").bind(Date.now(),Date.now()-pickupGrace,Date.now()-silence,Date.now()-30*day),
      db.prepare('DELETE FROM activity WHERE rowid IN (SELECT rowid FROM activity WHERE at<? LIMIT 40)').bind(Date.now()-day),
      db.prepare("DELETE FROM holds WHERE hash IN (SELECT hash FROM holds h WHERE NOT EXISTS(SELECT 1 FROM users WHERE id=h.userId AND blocked=1) AND NOT EXISTS(SELECT 1 FROM reports WHERE target=h.userId AND closed=0 AND reason<>'Account unavailable') LIMIT 20)"),
    ])
  }
  if(post && p==='/api/profile'){
    const f=profileInput.parse(await body(req)),actor=await actorKey(u.sub,e),now=Date.now()
    const [saved]=await db.batch([
      db.prepare('UPDATE users SET name=?,phone=?,consentAt=?,shareContact=? WHERE id=? AND deleted=0 AND blocked=0 AND '+under('profile')).bind(f.name,f.phone,now,+f.shareContact,u.id,actor,now-day),
      db.prepare("INSERT INTO activity(actor,kind,at) SELECT ?,'profile',? WHERE changes()=1").bind(actor,now),
    ])
    if(!saved.meta.changes) throw new Failure(429,'Your profile was changed too many times today. Try again tomorrow.')
    return json({ok:true})
  }
  if(post && p==='/api/delete'){
    const actor=await actorKey(u.sub,e)
    await db.batch([db.prepare("INSERT OR REPLACE INTO holds(hash,userId) SELECT ?,? WHERE EXISTS(SELECT 1 FROM reports WHERE target=? AND closed=0 AND reason<>'Account unavailable')").bind(actor,u.id,u.id),db.prepare("UPDATE users SET sub=NULL,email=NULL,name='',phone='',digitalId='',consentAt=NULL,shareContact=0,deleted=1 WHERE id=?").bind(u.id),...restrictUser(db,u.id)])
    return json({ok:true},200,{'Set-Cookie':cookieValue(sessionName,'',0)})
  }
  if(!u.consentAt) throw new Failure(403,'Complete your profile and consent first.')
  if(p==='/api/requests' && get) return board(e,u,url.searchParams.get('scope')??'open',Number(url.searchParams.get('limit')))
  if(p==='/api/requests' && post) return create(req,e,u)
  const match=p.match(/^\/api\/requests\/([\w-]+)$/)
  if(match){
    const task=await readTask(e,match[1])
    const outsider=task.status!=='open' && task.requester!==u.id && task.volunteer!==u.id && !admin(u,e)
    if(get){if(outsider)throw new Failure(404,taken);return detail(task,e,u)}
    const input=z.strictObject({action:z.enum(['accept','collect','handover','confirm','release','cancel','failedPickup','dispute','resolveCancelled','resolveReceived']),reason:z.enum(['Missed handover','Unwanted contact','Unsafe pickup']).optional()}).parse(await body(req))
    if(outsider)throw new Failure(input.action==='accept'?409:404,taken)
    return applyAction(e,u,task,input.action as Action,input.reason)
  }
  if(p.startsWith('/api/admin/') && admin(u,e)){
    if(get && p==='/api/admin/reports') return json((await db.prepare('SELECT id,task,target,reason,closed FROM reports ORDER BY closed,rowid DESC LIMIT 30').all()).results)
    if(post && p==='/api/admin/block'){
      const {report}=z.strictObject({report:z.string()}).parse(await body(req))
      const target=await db.prepare('SELECT target FROM reports WHERE id=? AND closed=0').bind(report).first<string>('target')
      if(!target || target===u.id) throw new Failure(409,'No eligible account on this case.')
      await db.batch([db.prepare('UPDATE users SET blocked=1 WHERE id=?').bind(target),...restrictUser(db,target)])
      return json({ok:true})
    }
    if(post && p==='/api/admin/revoke'){
      const {request}=z.strictObject({request:z.string()}).parse(await body(req))
      const result=await db.prepare('UPDATE credits SET revoked=1 WHERE request=? AND revoked=0').bind(request).run()
      if(!result.meta.changes) throw new Failure(404,'No active credit for this request.')
      return json({ok:true})
    }
    if(get && p==='/api/admin/export'){
      const month=z.string().regex(/^\d{4}-(0[1-9]|1[012])$/).parse(url.searchParams.get('month'))
      const rows=await db.prepare('SELECT u.name,u.email,c.day,count(*) AS count FROM credits c JOIN users u ON u.id=c.volunteer WHERE c.day>=? AND c.day<=? AND c.revoked=0 AND u.deleted=0 GROUP BY u.id,c.day ORDER BY c.day,u.name').bind(month+'-01',month+'-31').all()
      const body=['Name,Digital ID,Date,Count',...rows.results.map(r=>[r.name,digitalIdOf(String(r.email),e),r.day,r.count].map(csvCell).join(','))].join('\r\n')
      return new Response(body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="service-'+month+'.csv"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
    }
  }
  throw new Failure(404,'Unavailable.')
}
async function respond(req:Request,e:Env){
  try{return await route(req,e)}catch(err){
    if(err instanceof Failure)return json({error:err.message},err.status)
    if(err instanceof ZodError||err instanceof SyntaxError)return json({error:'Check the submitted fields.'},400)
    // The visitor sees a general message, so the cause is recorded for the operator.
    console.error({error:err instanceof Error?err.name+': '+err.message:'Unknown error'})
    return json({error:'Live service is temporarily unavailable.'},503)
  }
}
export default {async fetch(req:Request,e:Env){
  const start=Date.now(),res=await respond(req,e)
  // One line per request. No query string, headers, network address or account, and pickup IDs are masked.
  console.log({method:req.method,path:new URL(req.url).pathname.replace(/^(\/api\/requests\/)[^/]+/,'$1:id'),status:res.status,ms:Date.now()-start})
  return res
}}
