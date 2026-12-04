// Crowding and misuse scenarios against the real Worker on a local, synthetic database.
import { after,before,beforeEach,test } from 'node:test'
import assert from 'node:assert/strict'
import { runtime } from './runtime.mjs'

let env,db,count=0
before(async()=>{env=await runtime();await env.enable();db=env.db})
beforeEach(()=>db.batch(['reports','credits','activity','holds','tasks'].map(t=>db.prepare('DELETE FROM '+t))))
after(async()=>{await env?.mf.dispose()})

const student=async()=>{const id='student'+(++count);return {id,c:await env.enroll(id)}}
const students=async n=>{const out=[];for(let i=0;i<n;i++)out.push(await student());return out}
const fields=extra=>({item:'Sealed meal',point:'Central Library',startsAt:Date.now(),endsAt:Date.now()+900000,prepaidAndEligible:true,...extra})
const reply=async r=>({status:r.status,...await r.json()})
const post=async(u,extra)=>reply(await env.call('requests',u.c,fields(extra)))
const act=async(u,id,action,reason)=>reply(await env.call('requests/'+id,u.c,{action,reason}))
const view=async(u,id)=>reply(await env.call('requests/'+id,u.c))
const list=async(u,query)=>(await env.call('requests?'+query,u.c)).json()
const codes=rs=>rs.map(r=>r.status).sort()
const lapse=()=>{const old=Date.now()-3*86400000;return db.prepare('UPDATE tasks SET startsAt=?,endsAt=?,expires=?').bind(old,old,old).run()}

test('many people accept one order at once: one wins and the rest are told it is taken',async()=>{
  const owner=await student(),helpers=await students(10),{id}=await post(owner)
  const rs=await Promise.all(helpers.map(h=>act(h,id,'accept')))
  assert.equal(rs.filter(r=>r.status===200).length,1)
  for(const r of rs.filter(r=>r.status!==200)){assert.equal(r.status,409);assert.match(r.error,/no longer open/)}
  const late=await act(await student(),id,'accept')
  assert.equal(late.status,409);assert.match(late.error,/no longer open/)
})
test('parallel requests cannot pass the two-in-hand or three-open limits',async()=>{
  const owners=await students(5),helper=await student(),ids=[]
  for(const o of owners)ids.push((await post(o)).id)
  const rs=await Promise.all(ids.map(id=>act(helper,id,'accept')))
  assert.deepEqual(codes(rs),[200,200,409,409,409])
  assert.match(rs.find(r=>r.status===409).error,/two pickups in hand/)
  const poster=await student(),posts=await Promise.all(Array.from({length:10},()=>post(poster)))
  assert.equal(posts.filter(r=>r.status===201).length,3)
})
test('posting and cancelling over and over stops at eight a day, two of them priority',async()=>{
  const owner=await student()
  for(let i=0;i<2;i++){const p=await post(owner,{priority:true});assert.equal(p.status,201);await act(owner,p.id,'cancel')}
  const third=await post(owner,{priority:true})
  assert.equal(third.status,429);assert.match(third.error,/Untick/)
  for(let i=0;i<6;i++){const p=await post(owner);assert.equal(p.status,201);await act(owner,p.id,'cancel')}
  const ninth=await post(owner)
  assert.equal(ninth.status,429);assert.match(ninth.error,/eight pickups/)
})
test('giving an order back reopens it, and number collecting stops after three',async()=>{
  const owners=await students(5),helper=await student(),ids=[]
  for(const o of owners)ids.push((await post(o)).id)
  for(const [i,back] of ['release','failedPickup','release'].entries()){
    assert.equal((await act(helper,ids[i],'accept')).status,200)
    assert.equal((await act(helper,ids[i],back)).status,200)
    assert.equal((await view(owners[i],ids[i])).status,'open')
  }
  assert.match((await act(helper,ids[0],'accept')).error,/gave this pickup back/)
  const fourth=await act(helper,ids[3],'accept')
  assert.equal(fourth.status,429);assert.match(fourth.error,/three pickups/)
  assert.equal((await view(helper,ids[3])).contact,null)
  assert.equal((await act(await student(),ids[0],'accept')).status,200)
})
test('letting acceptances lapse counts the same as giving them back',async()=>{
  const owners=await students(4),helper=await student()
  for(const [i,owner] of owners.entries()){
    const {id}=await post(owner),r=await act(helper,id,'accept')
    if(i===3){assert.equal(r.status,429);assert.match(r.error,/let lapse three/);break}
    assert.equal(r.status,200)
    const old=Date.now()-3*86400000
    await db.prepare('UPDATE tasks SET startsAt=?,endsAt=?,expires=? WHERE id=?').bind(old,old,old,id).run()
  }
})
test('a volunteer can accept eight pickups a day',async()=>{
  const helper=await student(),owners=await students(3)
  for(let i=0;i<9;i++){
    const owner=owners[i%3],{id}=await post(owner),r=await act(helper,id,'accept')
    if(i===8){assert.equal(r.status,429);assert.match(r.error,/eight pickups/);break}
    assert.equal(r.status,200)
    await act(helper,id,'collect');await act(helper,id,'handover')
  }
})
test('an order nobody collected lapses; a collected one stays reportable with the number hidden',async()=>{
  const a=await student(),b=await student(),helper=await student(),x=(await post(a)).id,y=(await post(b)).id
  await act(helper,x,'accept');await act(helper,y,'accept');await act(helper,y,'collect')
  await lapse()
  const accepted=await view(a,x),collected=await view(b,y)
  assert.deepEqual([accepted.status,accepted.contact,collected.status,collected.contact],['expired',null,'collected',null])
  const next=(await post(await student())).id
  assert.equal((await act(helper,next,'accept')).status,200)
  assert.equal((await act(b,y,'dispute','Missed handover')).status,200)
})
test('handed over orders free the volunteer, and a late confirmation still earns credit',async()=>{
  const a=await student(),b=await student(),helper=await student(),ids=[(await post(a)).id,(await post(b)).id]
  for(const id of ids)for(const step of ['accept','collect','handover'])assert.equal((await act(helper,id,step)).status,200)
  assert.equal((await act(helper,(await post(await student())).id,'accept')).status,200)
  await db.prepare('UPDATE tasks SET handedOverAt=? WHERE id=?').bind(Date.now()-13*3600000,ids[0]).run()
  const late=await view(a,ids[0])
  assert.deepEqual([late.status,late.confirmable,late.contact],['unconfirmed',true,null])
  assert.equal((await act(a,ids[0],'confirm')).status,200)
  assert.equal(await db.prepare('SELECT count(*) AS n FROM credits').first('n'),1)
})
test('new pickups stay visible after a long history, and the board can show more',async()=>{
  const owner=await student(),helper=await student()
  const uid=async u=>db.prepare('SELECT id FROM users WHERE sub=?').bind(u.id).first('id')
  const [o,h]=[await uid(owner),await uid(helper)]
  await db.batch(Array.from({length:40},(_,i)=>{const at=Date.now()-(i+1)*3600000*12;return db.prepare("INSERT INTO tasks(id,requester,volunteer,item,point,startsAt,endsAt,priority,status,expires,updated) VALUES(?,?,?,'Sealed meal','Central Library',?,?,0,'completed',?,?)").bind('old'+i,o,h,at,at,at,at)}))
  const {id}=await post(owner);await act(helper,id,'accept')
  assert.equal((await list(owner,'scope=mine'))[0].id,id)
  assert.equal((await list(helper,'scope=fetches'))[0].id,id)
  for(const poster of await students(11))for(let i=0;i<3;i++)await post(poster)
  const sizes=[]
  for(const query of ['scope=open','scope=open&limit=60','scope=open&limit=100000','scope=open&limit=-4'])sizes.push((await list(owner,query)).length)
  assert.deepEqual(sizes,[30,33,33,30])
})
test('deleting a reported account does not escape the report or reset daily limits',async()=>{
  const staff={c:await env.enroll('staff')},owner=await student(),bad=await student()
  const first=(await post(owner)).id
  await act(bad,first,'accept');await act(owner,first,'dispute','Unwanted contact')
  await env.call('delete',bad.c,{})
  const refused=await env.login(bad.id)
  assert.equal(refused.status,403);assert.match((await refused.json()).error,/report about this account/)
  assert.equal((await act(staff,first,'resolveCancelled')).status,200)
  assert.equal((await env.login(bad.id)).status,200)

  const worse=await student(),second=(await post(owner)).id
  await act(worse,second,'accept');await act(owner,second,'dispute','Unsafe pickup')
  await env.call('delete',worse.c,{})
  const report=await db.prepare('SELECT id FROM reports WHERE task=? AND closed=0').bind(second).first('id')
  assert.equal((await env.call('admin/block',staff.c,{report})).status,200)
  await act(staff,second,'resolveCancelled')
  assert.equal((await env.login(worse.id)).status,403)

  const poster=await student()
  for(let i=0;i<8;i++){const p=await post(poster);await act(poster,p.id,'cancel')}
  await env.call('delete',poster.c,{})
  const again={c:await env.enroll(poster.id)}
  assert.equal((await post(again)).status,429)
})
test('sign-ins, devices, profile edits and request size are capped',async()=>{
  const u=await student(),sessions=[u.c]
  for(let i=0;i<19;i++){const r=await env.login(u.id);assert.equal(r.status,200);sessions.push(r.headers.getSetCookie()[0].split(';')[0])}
  const extra=await env.login(u.id)
  assert.equal(extra.status,429);assert.match((await extra.json()).error,/Too many sign-ins/)
  assert.equal(await db.prepare('SELECT count(*) AS n FROM sessions s JOIN users u ON u.id=s.userId WHERE u.sub=?').bind(u.id).first('n'),5)
  assert.equal((await env.call('me',sessions[0])).status,200)
  assert.equal(await (await env.call('me',sessions[0])).json(),null)
  const live=sessions.at(-1),profile={name:'Sample',phone:'9000000001',consent:true}
  // Enrolling saved the profile once already.
  for(let i=0;i<19;i++)assert.equal((await env.call('profile',live,profile)).status,200)
  assert.equal((await env.call('profile',live,profile)).status,429)
  assert.equal((await env.call('requests',live,{pad:'x'.repeat(5000)})).status,413)
})
const rate=(id,limit)=>({namespace_id:String(id),simple:{limit,period:60}})
test('pickup and meeting places come from the campus list',async()=>{
  const owner=await student(),helper=await student()
  const {id}=await post(owner,{source:'PR Food Court',point:'Ladies Hostel'})
  const seen=await view(helper,id)
  assert.deepEqual([seen.source,seen.point],['PR Food Court','Ladies Hostel'])
  const plain=await post(owner)
  assert.equal((await view(helper,plain.id)).source,'Main Gate / Entrance')
  assert.equal((await post(owner,{source:'My room'})).status,400)
})
test('burst limits answer 429 before the database is used',async()=>{
  const limited=await runtime({ratelimits:{LIMIT_NETWORK:rate(1,30),LIMIT_SIGNIN:rate(2,20),LIMIT_USER:rate(3,12),LIMIT_WRITE:rate(4,3)}})
  try{
    await limited.enable()
    const cookie=await limited.enroll('burst')
    const writes=[]
    for(let i=0;i<4;i++)writes.push((await limited.call('profile',cookie,{name:'Sample',phone:'9000000001',consent:true})).status)
    assert.deepEqual(writes,[200,200,429,429])
    const reads=[]
    for(let i=0;i<12;i++)reads.push((await limited.call('requests',cookie)).status)
    assert.ok(reads.includes(200)&&reads.at(-1)===429,reads.join())
    const anonymous=[]
    for(let i=0;i<30;i++)anonymous.push((await limited.call('me')).status)
    assert.equal(anonymous.at(-1),429)
  }finally{await limited.mf.dispose()}
})
