import { build } from 'esbuild'
import { Miniflare } from 'miniflare'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { readFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function runtime({omit=[],ratelimits}={}){
  const {publicKey,privateKey}=await generateKeyPair('RS256')
  const key={...await exportJWK(publicKey),kid:'fixture',alg:'RS256'}
  const compiled=await build({entryPoints:['worker/index.ts'],bundle:true,write:false,format:'esm',target:'es2022'})
  const bindings={TESTER_EMAILS:['requester','volunteer','observer','staff','third','fourth','leaving','blocked','removed','fixture-owner','fixture-helper','intro-tester'].map(id=>id+'@campus.invalid').concat('listed.tester@gmail.com','listed.tester@elsewhere.invalid','repeat1900001@campus.invalid','listed1900002@gmail.com').join(','),NONCE_SECRET:'synthetic-tests-only-never-use-in-a-pilot',GOOGLE_CLIENT_ID:'synthetic-client',ALLOWED_EMAIL_DOMAINS:'campus.invalid',ADMIN_EMAILS:'staff@campus.invalid'}
  for(const name of omit)delete bindings[name]
  const mf=new Miniflare({modules:true,script:compiled.outputFiles[0].text,compatibilityDate:'2026-07-01',d1Databases:['DB'],bindings,...(ratelimits&&{ratelimits}),
    outboundService:async(req)=>req.url==='https://www.googleapis.com/oauth2/v3/certs'?Response.json({keys:[key]}):new Response(null,{status:404})})
  const db=await mf.getD1Database('DB')
  for(const file of (await readdir('migrations')).sort()){
    const migration=(await readFile('migrations/'+file,'utf8')).replace(/^--.*$/gm,'')
    await db.batch(migration.split(';').map(s=>s.trim()).filter(Boolean).map(s=>db.prepare(s)))
  }
  const origin='https://campus.invalid'
  const call=(path,cookie='',body)=>mf.dispatchFetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{
    Cookie:cookie,Origin:origin,'Content-Type':'application/json','X-Get-It':'1'},body:body===undefined?undefined:JSON.stringify(body)})
  async function login(id,claims={}){
    const challenge=await call('challenge','',{})
    assert.equal(challenge.status,200)
    const {nonce}=await challenge.json()
    const credential=await new SignJWT({email:id+'@campus.invalid',email_verified:true,hd:'campus.invalid',nonce,...claims}).setProtectedHeader({alg:'RS256',kid:'fixture'}).setSubject(id).setIssuer('https://accounts.google.com').setAudience('synthetic-client').setExpirationTime('5m').sign(privateKey)
    return call('login',challenge.headers.get('set-cookie').split(';')[0],{credential})
  }
  async function enroll(id,name=id){
    const r=await login(id)
    assert.equal(r.status,200)
    const cookie=r.headers.getSetCookie().find(s=>s.startsWith('__Host-getit_session=')).split(';')[0]
    const profile=await call('profile',cookie,{name,phone:'9000000001',consent:true})
    assert.equal(profile.status,200)
    return cookie
  }
  async function post(cookie){
    const now=Date.now()
    const r=await call('requests',cookie,{item:'Sealed meal',point:'Central Library',startsAt:now,endsAt:now+900000,prepaidAndEligible:true})
    assert.equal(r.status,201);return (await r.json()).id
  }
  return {mf,db,call,login,enroll,post,enable:()=>db.prepare("UPDATE settings SET value='on' WHERE key='LIVE_MODE'").run()}
}
