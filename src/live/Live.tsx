import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api,liveAdapter } from './api'
import type { Card,RequestFields,Scope } from '../domain/adapter'
import { points,type Action } from '../domain/rules'
import { SafetyCard } from '../demo/Detail'
import { names,time } from '../demo/model'

type Me={id:string,name:string,profile:boolean,shareContact:boolean,coordinator:boolean}
type Detail=Card & {owner:boolean,helper:boolean,contact:{name:string,phone:string}|null}
type Case={id:string,task:string,reason:string,closed:number}
type Gis={accounts:{id:{initialize:(config:{client_id:string,nonce:string,callback:(r:{credential:string})=>void})=>void,prompt:(cb:(n:{isNotDisplayed:()=>boolean,isSkippedMoment:()=>boolean})=>void)=>void,renderButton:(el:HTMLElement,opts:object)=>void}}}
declare global {interface Window {google?:Gis}}
async function googleLibrary(){
  if(window.google)return window.google
  await new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    const fail=()=>{script.remove();reject(Error('Google sign-in could not load. Try again.'))}
    const timer=setTimeout(fail,12000)
    script.onload=()=>{clearTimeout(timer);resolve()}
    script.onerror=()=>{clearTimeout(timer);fail()}
    document.head.append(script)
  })
  if(!window.google)throw Error('Google sign-in is unavailable.')
  return window.google as Gis
}

function Verification(){
  return <article className="panel"><h2>How we verify you</h2><p>Google confirms that you control an approved college account, or a Gmail address the operator listed by name. The pilot also checks your invitation. We do not verify enrollment, age or phone ownership. Your coordinator handles eligibility before inviting you.</p></article>
}

export function Live(){
  const [me,setMe]=useState<Me|null>(null),[rows,setRows]=useState<Card[]>([]),[scope,setScope]=useState<Scope>('open')
  const [item,setItem]=useState<Detail|null>(null),[cases,setCases]=useState<Case[]>([])
  const [view,show]=useState('board'),[error,setError]=useState(''),[busy,setBusy]=useState(true)
  const [googleReady,setGoogleReady]=useState(false),[confirmDelete,setConfirmDelete]=useState(false)
  const screen=useRef<HTMLElement>(null)
  const screenKey=(me?.id ?? 'guest')+'-'+view+'-'+scope
  const lastScreen=useRef(screenKey)
  useEffect(()=>{
    if(lastScreen.current!==screenKey){
      const heading=screen.current?.querySelector('h1')
      heading?.setAttribute('tabindex','-1')
      heading?.focus()
      lastScreen.current=screenKey
    }
  },[screenKey])
  async function load(which:Scope='open'){
    const user=await api<Me|null>('me')
    setMe(user);setItem(null);setCases([]);setRows(user?.profile?await liveAdapter.list(which):[])
    setScope(which);show(user && !user.profile?'intro':'board')
  }
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError('')
    try{await fn()}catch(e){setError(e instanceof Error?e.message:'Live service is unavailable.');setItem(null);setRows([]);setCases([]);setGoogleReady(false)}
    finally{setBusy(false)}
  }
  useEffect(()=>{void run(()=>load())},[])
  useEffect(()=>{
    const clear=()=>{if(document.hidden)setItem(null)}
    document.addEventListener('visibilitychange',clear)
    window.addEventListener('pagehide',clear)
    return ()=>{document.removeEventListener('visibilitychange',clear);window.removeEventListener('pagehide',clear)}
  },[])
  async function startGoogle(){
    const {clientId,nonce}=await api<{clientId:string,nonce:string}>('challenge',{})
    const gis=await googleLibrary()
    gis.accounts.id.initialize({client_id:clientId,nonce,callback:r=>void run(async()=>{await api('login',{credential:r.credential});await load()})})
    const host=document.getElementById('google-button')
    if(host){host.replaceChildren();gis.accounts.id.renderButton(host,{theme:'outline',size:'large'});setGoogleReady(true)}
  }
  async function open(id:string){setItem(await api<Detail>('requests/'+id));show('detail')}
  async function act(action:Action){
    if(!item)return
    await liveAdapter.act(item.id,action)
    await load(scope)
  }
  async function downloadCsv(month:string){
    const response=await fetch('/api/admin/export?month='+encodeURIComponent(month),{cache:'no-store'})
    if(!response.ok || !response.headers.get('Content-Type')?.startsWith('text/csv'))throw Error('The service report is unavailable.')
    const url=URL.createObjectURL(await response.blob())
    const link=document.createElement('a');link.href=url;link.download='service-'+month+'.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function profile(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget)
    void run(async()=>{await api('profile',{name:f.get('name'),phone:f.get('phone'),digitalId:f.get('digitalId'),consent:f.has('consent'),shareContact:f.has('share')});await load()})
  }
  function post(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),now=Date.now()
    void run(async()=>{const id=await liveAdapter.create({item:f.get('item') as RequestFields['item'],point:f.get('point') as RequestFields['point'],priority:f.has('priority'),startsAt:now,endsAt:now+900000,prepaidAndEligible:true});await open(id)})
  }
  const command=(label:string,fn:()=>Promise<void>)=><button className="secondary" disabled={busy} onClick={()=>void run(fn)}>{label}</button>
  const returnDemo=<Link className="back" to="/demo">Explore the fictional demo</Link>
  return <section className="desk wrap" ref={screen}><p className="theme">Campus live mode</p>
    {error && <aside role="alert" className="notice"><p>{error}</p>{returnDemo} {command('Retry',()=>load())}</aside>}
    {!me?<><h1>Campus sign-in</h1><p>Use the Google account named in your pilot invitation.</p><Verification/>
      <div className="panel"><button className="button" disabled={busy || error.startsWith('Live mode is switched off')} onClick={()=>void run(startGoogle)}>{googleReady?'Restart Google sign-in':'Continue with Google'}</button><div id="google-button"/><p>{returnDemo}</p></div></>:
    <><div className="demoBar"><b>{me.name || 'Campus account'}</b>{command('Sign out',async()=>{await api('logout',{});setMe(null);setItem(null);setRows([]);setCases([]);setGoogleReady(false)})}</div>
    {me.profile && <nav className="demoNav" aria-label="Live screens">{(['open','mine','fetches'] as const).map((s,i)=><button key={s} className="back" disabled={busy} onClick={()=>void run(()=>load(s))}>{['Board','My requests','My fetches'][i]}</button>)}<button className="back" onClick={()=>{setItem(null);show('profile')}}>Profile</button>
    {me.coordinator&&command('Coordinator',async()=>{setItem(null);setCases(await api<Case[]>('admin/reports'));show('admin')})}</nav>}
    {view==='intro' && <><h1>Your first pickup</h1><article className="panel"><h2>How it works</h2><ol className="introSteps"><li>Post a prepaid order or volunteer for one already on the board.</li><li>The volunteer collects it from the rider at the main gate.</li><li>Meet in public. The requester confirms receipt and the volunteer earns credit.</li></ol></article><Verification/><button className="button" onClick={()=>show('profile')}>Continue to profile and consent</button></>}
    {view==='profile' && <><h1>Profile and consent</h1><form className="panel form" onSubmit={profile}><label>Display name<input required name="name" defaultValue={me.name} maxLength={60}/></label><label>Mobile number (10 digits)<input required type="tel" name="phone" pattern="[6-9][0-9]{9}" autoComplete="off"/></label><label>Digital ID (optional)<input name="digitalId" maxLength={32}/></label><label className="check"><input type="checkbox" name="consent" required/>I consent to using my details for campus pickups.</label><label className="check"><input type="checkbox" name="share" defaultChecked={me.shareContact}/>Share my number with my active match</label><p>Before saving, read the <Link to="/privacy">privacy notice</Link> and <Link to="/terms">pilot terms</Link>.</p><button className="button" disabled={busy}>Save profile</button></form>
    <button className="back" onClick={()=>setConfirmDelete(v=>!v)}>Delete account</button>{confirmDelete&&command('Confirm permanent deletion',async()=>{await api('delete',{});setConfirmDelete(false);await load()})}</>}
    {view==='board' && me.profile && <><div className="titleRow"><h1>{scope==='open'?'Live pickup board':scope==='mine'?'My requests':'My fetches'}</h1><button className="button" onClick={()=>show('create')}>Post a pickup</button></div>{command('Refresh',()=>load(scope))}
    <div className="cards">{rows.map(t=><button className="pickup" style={{textAlign:'left'}} key={t.id} onClick={()=>void run(()=>open(t.id))}><span className="chip"><span className="sr-only">Pickup status: </span>{names[t.status]}</span><h2>{t.item}</h2><p>Main gate → {t.point}</p><small>{time(t.startsAt)} IST</small></button>)}</div>{!rows.length&&!error&&<p>No pickups in this view.</p>}</>}
    {view==='create'&&<><h1>Post a pickup</h1><form className="panel form" onSubmit={post}><label>Item<select name="item">{['Sealed meal','Snack box','Small parcel'].map(s=><option key={s}>{s}</option>)}</select></label><label>Public meeting point<select name="point">{points.map(s=><option key={s}>{s}</option>)}</select></label><p>Arrival within the next 15 minutes.</p><label className="check"><input type="checkbox" name="priority"/>I’m unable to go myself</label><label className="check"><input type="checkbox" required/>Prepaid, permitted for delegated pickup, no ID or signature required.</label><button className="button" disabled={busy}>Post request</button></form></>}
    {view==='detail'&&item&&<><h1>{item.item}</h1><div className="panel"><b role="status"><span className="sr-only">Pickup status: </span>{names[item.status]}</b><p>Main gate → {item.point} · {time(item.endsAt)} IST</p></div>
    {((item.status==='open'&&!item.owner)||item.contact)&&<SafetyCard/>}
    {item.contact&&<aside className="panel"><b>{item.contact.name}</b><p>{item.contact.phone}</p><a className="back" href={'tel:+91'+item.contact.phone}>Call match</a></aside>}
    <div className="row">{([
      [item.status==='open'&&!item.owner,'Accept pickup','accept'],[item.owner&&['accepted','open'].includes(item.status),'Cancel','cancel'],
      [item.helper&&item.status==='accepted','Collected at gate','collect'],[item.helper&&item.status==='accepted','Release','release'],
      [item.helper&&item.status==='collected','Handed over','handover'],[item.owner&&item.status==='handed_over','Confirm received','confirm'],
    ] as [boolean,string,Action][]).filter(([allowed])=>allowed).map(([,label,a])=><span key={a}>{command(label,()=>act(a))}</span>)}</div>
    {(item.owner||item.helper)&&['accepted','collected','handed_over','unconfirmed'].includes(item.status)&&<form className="panel form" onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');void run(async()=>{await api('requests/'+item.id,{action:'dispute',reason});await load(scope)})}}><label>Report a problem<select name="reason">{['Missed handover','Unwanted contact','Unsafe pickup'].map(s=><option key={s}>{s}</option>)}</select></label><button className="secondary" disabled={busy}>Send report</button></form>}
    {command('Refresh pickup',()=>open(item.id))}</>}
    {view==='admin'&&me.coordinator&&<><h1>Coordinator desk</h1><form className="panel form" onSubmit={ev=>{ev.preventDefault();const month=String(new FormData(ev.currentTarget).get('month'));void run(()=>downloadCsv(month))}}><label>Report month<input name="month" type="month" required/></label><button className="secondary">Download monthly CSV</button></form>
    <form className="panel form" onSubmit={ev=>{ev.preventDefault();const request=new FormData(ev.currentTarget).get('request');void run(async()=>{await api('admin/revoke',{request});await load()})}}><label>Request ID for credit revocation<input name="request" required/></label><button className="secondary">Revoke credit</button></form>
    {cases.map(c=><article className="panel" key={c.id}><h2>{c.reason}</h2><small>Request {c.task}</small>{c.closed?<p>Resolved</p>:<div className="row">{command('Block reported account',async()=>{await api('admin/block',{report:c.id});setCases(await api<Case[]>('admin/reports'))})}
    {(['resolveCancelled','resolveReceived'] as const).map((a,i)=><span key={a}>{command(i?'Verify receipt':'Close without credit',async()=>{await liveAdapter.act(c.task,a);setCases(await api<Case[]>('admin/reports'))})}</span>)}</div>}</article>)}</>}
    </>}
    <p><Link className="back" to="/privacy">Privacy and pilot verification</Link></p></section>
}
