import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose'
import { cookie, cookieValue, digest, Failure, json, list, nonceName, sessionName, type Env } from './http'
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

export async function auth(req:Request,env:Env,op:string){
  if (!env.NONCE_SECRET || env.NONCE_SECRET.length<32 || !env.GOOGLE_CLIENT_ID) throw new Failure(503,'Campus sign-in is not configured.')
  const secret=new TextEncoder().encode(env.NONCE_SECRET)
  if (op==='challenge'){
    const nonce=crypto.randomUUID()
    const signed=await new SignJWT({nonce}).setProtectedHeader({alg:'HS256'}).setExpirationTime('5m').sign(secret)
    return json({nonce,clientId:env.GOOGLE_CLIENT_ID},200,{'Set-Cookie':cookieValue(nonceName,signed,300)})
  }
  const {credential}=await req.json() as {credential?:string}
  if(typeof credential!=='string') throw new Failure(400,'Missing Google credential.')
  let sub:string,email:string,nonce:string
  try{
    const expected=await jwtVerify(cookie(req,nonceName),secret,{algorithms:['HS256']})
    const {payload}=await jwtVerify(credential,keys,{algorithms:['RS256'],audience:env.GOOGLE_CLIENT_ID,issuer:['accounts.google.com','https://accounts.google.com'],requiredClaims:['exp','sub','nonce','email','hd']})
    if (typeof payload.nonce!=='string'||payload.nonce!==expected.payload.nonce||payload.email_verified!==true||typeof payload.email!=='string'||typeof payload.hd!=='string'||!list(env.ALLOWED_EMAIL_DOMAINS).includes(payload.hd.toLowerCase())) throw Error()
    sub=payload.sub!;email=payload.email.toLowerCase();nonce=payload.nonce
  }catch{throw new Failure(401,'Google sign-in could not be verified. Retry with an allowed campus account.')}
  const token=crypto.randomUUID()+crypto.randomUUID()
  const [,created]=await env.DB.batch([
    env.DB.prepare('INSERT INTO users(id,sub,email) VALUES(?,?,?) ON CONFLICT(sub) DO UPDATE SET email=excluded.email').bind(crypto.randomUUID(),sub,email),
    env.DB.prepare('INSERT OR IGNORE INTO sessions(hash,userId,nonce,expires) SELECT ?,id,?,? FROM users WHERE sub=? AND blocked=0 AND deleted=0').bind(await digest(token),nonce,Date.now()+86400000,sub),
  ])
  if(!created.meta.changes) throw new Failure(403,'Sign-in unavailable. Start a new sign-in.')
  const headers=new Headers()
  headers.append('Set-Cookie',cookieValue(sessionName,token,86400))
  headers.append('Set-Cookie',cookieValue(nonceName,'',0))
  return json({ok:true},200,headers)
}
