import { after,before,test } from 'node:test'
import assert from 'node:assert/strict'
import { runtime } from './runtime.mjs'

let env
before(async()=>{env=await runtime();await env.enable()})
after(async()=>{await env?.mf.dispose()})

test('the Digital ID comes from the verified college address, never from what is typed',async()=>{
  // Made-up numbers only. Last year's batch is always still studying.
  const id=String((new Date().getFullYear()-1)%100).padStart(2,'0')+'00001'
  const owner=await env.enroll('requester'),staff=await env.enroll('staff')
  const student=await env.enroll('sample'+id,'Sample Student')
  const typed={name:'Sample Student',phone:'9000000001',consent:true,digitalId:'0000000'}
  assert.equal((await env.call('profile',student,typed)).status,200)
  assert.equal((await (await env.call('me',student)).json()).digitalId,id)
  const pickup=await env.post(owner)
  for(const [actor,action] of [[student,'accept'],[student,'collect'],[student,'handover'],[owner,'confirm']])
    assert.equal((await env.call('requests/'+pickup,actor,{action})).status,200,action)
  const month=new Date(Date.now()+19800000).toISOString().slice(0,7)
  const csv=await (await env.call('admin/export?month='+month,staff)).text()
  assert.match(csv,new RegExp('"Sample Student","'+id+'"'))
  assert.doesNotMatch(csv,/0000000/)
})
