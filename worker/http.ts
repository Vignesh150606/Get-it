import { digitalIdIn } from '../src/domain/rules'
import type { Limiter } from './limits'

export interface Env {
  DB: D1Database
  GOOGLE_CLIENT_ID: string
  NONCE_SECRET: string
  ALLOWED_EMAIL_DOMAINS: string
  TESTER_EMAILS?: string
  ADMIN_EMAILS: string
  LIMIT_NETWORK?: Limiter
  LIMIT_SIGNIN?: Limiter
  LIMIT_USER?: Limiter
  LIMIT_WRITE?: Limiter
}
export class Failure extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}
export function json(value: unknown, status=200, headers?: HeadersInit) {
  const out=new Headers(headers)
  out.set('Content-Type','application/json')
  out.set('Cache-Control','private, no-store')
  out.set('X-Content-Type-Options','nosniff')
  return new Response(JSON.stringify(value),{status,headers:out})
}
// Every request body this app sends is tiny, so anything larger is refused before it is parsed.
export async function body(req:Request,max=2000):Promise<unknown>{
  if(Number(req.headers.get('Content-Length')??0)>max) throw new Failure(413,'Request too large.')
  const text=await req.text()
  if(text.length>max) throw new Failure(413,'Request too large.')
  return JSON.parse(text)
}
export const list=(value='')=>value.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)
export function cookie(r:Request,name:string){
  return (r.headers.get('Cookie')??'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)??''
}
export const cookieValue=(name:string,value:string,age:number)=>name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
export async function digest(value:string){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export const sessionName='__Host-getit_session', nonceName='__Host-getit_nonce'
// Any account on an allowed college domain is approved. Other addresses must be listed one by one.
export const approved=(email:string,env:Env)=>list(env.TESTER_EMAILS).includes(email)||list(env.ALLOWED_EMAIL_DOMAINS).includes(email.split('@')[1]??'')
export interface User {id:string; sub:string; email:string; name:string; phone:string; consentAt:number|null; shareContact:number; blocked:number; deleted:number}
export async function session(req:Request,env:Env){
  const token=cookie(req,sessionName)
  if (!token) return null
  const user=await env.DB.prepare('SELECT u.id,u.sub,u.email,u.name,u.phone,u.consentAt,u.shareContact,u.blocked,u.deleted FROM sessions s JOIN users u ON u.id=s.userId WHERE hash=? AND expires>? AND u.blocked=0 AND u.deleted=0').bind(await digest(token),Date.now()).first<User>()
  return user && approved(user.email.toLowerCase(),env) ? user : null
}
// Only a college address carries a Digital ID. Digits in any other address mean nothing.
export const digitalIdOf=(email:string,env:Env)=>list(env.ALLOWED_EMAIL_DOMAINS).includes(email.toLowerCase().split('@')[1]??'')?digitalIdIn(email.toLowerCase()):''
export const admin=(u:User,e:Env)=>list(e.ADMIN_EMAILS).includes(u.email.toLowerCase())
export function csvCell(value:unknown){
  let text=String(value??'')
  if (/^[\t\r\n]|^\s*[=+@-]/u.test(text)) text="'"+text
  return '"'+text.replaceAll('"','""')+'"'
}
