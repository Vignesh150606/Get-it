import { after,before,test } from 'node:test'
import assert from 'node:assert/strict'
import { runtime } from './runtime.mjs'

let env,owner,helper,staff,other
before(async()=>{
  env=await runtime()
  assert.equal((await env.call('me')).status,503)
  await env.enable()
  owner=await env.enroll('requester')
  helper=await env.enroll('volunteer','=Synthetic Helper')
  other=await env.enroll('observer')
  staff=await env.enroll('staff')
})
after(async()=>{await env?.mf.dispose()})
const action=(id,cookie,action)=>env.call('requests/'+id,cookie,{action})
test('signed synthetic Google credentials require matching nonce, verified email and allowed hosted domain',async()=>{
  for (const claims of [{email_verified:false},{hd:'other.invalid'},{nonce:'different'}])
    assert.equal((await env.login('invalid',claims)).status,401)
})
test('personal accounts are refused while any account on the allowed college domain gets in',async()=>{
  const personal=await env.login('requester',{hd:undefined})
  assert.match((await personal.json()).error,/college Google account/)
  const walkIn=await env.enroll('walk-in-student')
  const me=await (await env.call('me',walkIn)).json()
  assert.deepEqual([me.profile,me.email,me.phone,me.digitalId],[true,'walk-in-student@campus.invalid','9000000001',''])
  const alias=await env.login('alias',{email:'alias@other.invalid'})
  assert.equal(alias.status,403)
  assert.match((await alias.json()).error,/not approved/)
})
test('a finished batch cannot sign in unless the coordinator listed the exact address',async()=>{
  const ended=await env.login('sample1900001')
  assert.equal(ended.status,403)
  assert.match((await ended.json()).error,/ended in 2023/)
  assert.equal(await env.db.prepare("SELECT count(*) AS n FROM users WHERE sub='sample1900001'").first('n'),0)
  assert.equal((await env.login('repeat1900001')).status,200)
  // Digits in a listed Gmail address are not a Digital ID, so they neither end access nor show up.
  const invited=await env.login('listed1900002',{email:'listed1900002@gmail.com',hd:undefined})
  assert.equal(invited.status,200)
  const cookie=invited.headers.getSetCookie().find(s=>s.startsWith('__Host-getit_session=')).split(';')[0]
  assert.equal((await (await env.call('me',cookie)).json()).digitalId,'')
})
test('only an exactly listed Gmail address may sign in without a college domain',async()=>{
  const personal=email=>env.login(email,{email,hd:undefined})
  assert.equal((await personal('listed.tester@gmail.com')).status,200)
  assert.equal((await personal('stranger@gmail.com')).status,401)
  assert.equal((await personal('listed.tester@elsewhere.invalid')).status,401)
  assert.equal((await env.login('wrong-domain',{email:'listed.tester@gmail.com',hd:'other.invalid'})).status,401)
})
test('two simultaneous accepts have one winner; only the matched detail reveals contact',async()=>{
  const id=await env.post(owner)
  assert.equal((await (await env.call('requests/'+id,helper)).json()).contact,null)
  const claims=await Promise.all([action(id,helper,'accept'),action(id,other,'accept')])
  assert.deepEqual(claims.map(x=>x.status).sort(),[200,409])
  const winner=claims[0].status===200?helper:other, outsider=winner===helper?other:helper
  assert.equal((await env.call('requests/'+id,outsider)).status,404)
  assert.equal((await (await env.call('requests/'+id,staff)).json()).contact,null)
  assert.equal((await (await env.call('requests/'+id,winner)).json()).contact.phone,'9000000001')
  assert.doesNotMatch(await (await env.call('requests?scope=fetches',winner)).text(),/phone|9000000001/)
  assert.equal((await action(id,winner,'collect')).status,200)
  assert.equal((await action(id,winner,'dispute')).status,200)
  assert.equal((await (await env.call('requests/'+id,owner)).json()).contact,null)
})
test('confirmation batch caps one unordered pair per India day and three credits per volunteer; export escapes formulas',async()=>{
  const students=[owner,owner,other,await env.enroll('third'),await env.enroll('fourth')]
  for(const student of students){
    const id=await env.post(student)
    for(const [actor,op] of [[helper,'accept'],[helper,'collect'],[helper,'handover'],[student,'confirm']])
      assert.equal((await action(id,actor,op)).status,200,op)
    assert.equal((await (await env.call('requests/'+id,student)).json()).contact,null)
  }
  const reverse=await env.post(helper)
  for(const [actor,op] of [[owner,'accept'],[owner,'collect'],[owner,'handover'],[helper,'confirm']])
    assert.equal((await action(reverse,actor,op)).status,200)
  assert.equal(await env.db.prepare('SELECT count(*) AS n FROM credits').first('n'),3)
  const month=new Date(Date.now()+19800000).toISOString().slice(0,7)
  assert.equal((await env.call('admin/export?month='+month,owner)).status,404)
  const csv=await env.call('admin/export?month='+month,staff)
  assert.match(await csv.text(),/"'=Synthetic Helper","","[\d-]+","3"/)
})
test('logout, coordinator block and deletion revoke existing sessions and personal fields',async()=>{
  const visitor=await env.enroll('leaving')
  await env.call('logout',visitor,{})
  assert.equal((await env.call('requests',visitor)).status,401)
  const blocked=await env.enroll('blocked')
  const id=await env.post(owner)
  await action(id,blocked,'accept');await action(id,owner,'dispute')
  const reports=await (await env.call('admin/reports',staff)).json()
  const report=reports.find(r=>r.task===id).id
  assert.equal((await env.call('admin/block',staff,{report})).status,200)
  assert.equal((await env.call('requests',blocked)).status,401)
  const denied=await env.login('blocked')
  assert.equal(denied.status,403)
  assert.match((await denied.json()).error,/account is blocked/)
  const gone=await env.enroll('removed')
  const user=await (await env.call('me',gone)).json()
  await env.call('delete',gone,{})
  assert.equal((await env.call('requests',gone)).status,401)
  assert.deepEqual(await env.db.prepare('SELECT email,phone,digitalId,deleted FROM users WHERE id=?').bind(user.id).first(),{email:null,phone:'',digitalId:'',deleted:1})
})
test('unset operator settings fail closed with a clear message instead of crashing',async()=>{
  for(const omit of [['GOOGLE_CLIENT_ID'],['ALLOWED_EMAIL_DOMAINS','TESTER_EMAILS']]){
    const partial=await runtime({omit})
    try{
      await partial.enable()
      const challenge=await partial.call('challenge','',{})
      assert.equal(challenge.status,503,omit.join())
      assert.match((await challenge.json()).error,/not configured/)
    }finally{await partial.mf.dispose()}
  }
  const noAdmins=await runtime({omit:['ADMIN_EMAILS']})
  try{
    await noAdmins.enable()
    const me=await noAdmins.call('me',await noAdmins.enroll('requester'))
    assert.equal(me.status,200)
    assert.equal((await me.json()).coordinator,false)
  }finally{await noAdmins.mf.dispose()}
})
