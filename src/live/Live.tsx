import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api,liveAdapter } from './api'
import type { Card,RequestFields,Scope } from '../domain/adapter'
import { mainGate,type Action } from '../domain/rules'
import { SafetyCard } from '../demo/Detail'
import { Situations } from '../Volunteer'
import { brand } from '../config/brand'
import { Empty,Icon,ItemBadge,PickupSummary,PlaceSelect,Route,StatusChip,Track,initial,when,type IconName } from '../ui'
import '../app.css'

type Me={id:string,name:string,email:string,phone:string,digitalId:string,profile:boolean,shareContact:boolean,coordinator:boolean}
type Detail=Card & {owner:boolean,helper:boolean,confirmable:boolean,contact:{name:string,phone:string}|null}
type Case={id:string,task:string,reason:string,closed:number}
type View='intro'|'board'|'create'|'detail'|'profile'|'edit'|'admin'|'learn'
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

const titles:Record<Scope,string>={open:'Live pickup board',mine:'My requests',fetches:'My fetches'}
const items=['Sealed meal','Snack box','Small parcel'] as const
// The board grows by one page at a time, up to the most the server will return.
const page=30,most=150

function Verification(){
  return <article className="panel"><h2>How we verify you</h2><p>Google confirms that you control a {brand.college.name} college account, or an address the coordinator listed. A student’s Digital ID is read from the college address, and sign-in closes after 31 July, four years after joining. We do not verify current enrollment, age or phone ownership.</p></article>
}

export function Live(){
  const [me,setMe]=useState<Me|null>(null),[rows,setRows]=useState<Card[]>([]),[scope,setScope]=useState<Scope>('open')
  const [item,setItem]=useState<Detail|null>(null),[cases,setCases]=useState<Case[]>([])
  const [view,show]=useState<View>('board'),[error,setError]=useState(''),[busy,setBusy]=useState(true),[ready,setReady]=useState(false)
  const [googleReady,setGoogleReady]=useState(false),[confirmDelete,setConfirmDelete]=useState(false),[notice,setNotice]=useState('')
  const [size,setSize]=useState(page)
  const screen=useRef<HTMLElement>(null)
  const openId=useRef('')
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
    const list=user?.profile?await liveAdapter.list(which):[]
    setMe(user);setItem(null);setCases([]);setRows(list);setSize(page);setScope(which);show(user && !user.profile?'intro':'board');setReady(true)
  }
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError('');setNotice('')
    try{await fn()}catch(e){setError(e instanceof Error?e.message:'Live service is unavailable.');setItem(null);setRows([]);setCases([]);setGoogleReady(false);setReady(true)}
    finally{setBusy(false)}
  }
  useEffect(()=>{void run(()=>load())},[])
  useEffect(()=>{
    const clear=()=>{if(document.hidden)setItem(null)}
    document.addEventListener('visibilitychange',clear)
    window.addEventListener('pagehide',clear)
    return ()=>{document.removeEventListener('visibilitychange',clear);window.removeEventListener('pagehide',clear)}
  },[])
  // Keep an open board fresh once a minute. Hidden tabs stay quiet to spare the free request allowance.
  useEffect(()=>{
    if(!me?.profile||view!=='board')return
    let current=true
    const timer=setInterval(()=>{if(!document.hidden)api<Card[]>('requests?scope='+scope+'&limit='+size).then(next=>{if(current)setRows(next)}).catch(()=>{})},60_000)
    return ()=>{current=false;clearInterval(timer)}
  },[me?.profile,view,scope,size])
  // An open pickup follows what the other person does, and comes back after the tab was hidden.
  useEffect(()=>{
    if(view!=='detail')return
    let current=true
    const refresh=()=>{if(!document.hidden&&openId.current)api<Detail>('requests/'+openId.current).then(next=>{if(current)setItem(next)}).catch(()=>{})}
    const timer=setInterval(refresh,30_000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{current=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[view])
  async function startGoogle(){
    const {clientId,nonce}=await api<{clientId:string,nonce:string}>('challenge',{})
    const gis=await googleLibrary()
    gis.accounts.id.initialize({client_id:clientId,nonce,callback:r=>void run(async()=>{await api('login',{credential:r.credential});await load()})})
    const host=document.getElementById('google-button')
    if(host){host.replaceChildren();gis.accounts.id.renderButton(host,{theme:'outline',size:'large',shape:'pill',width:280});setGoogleReady(true)}
  }
  async function open(id:string){setItem(await api<Detail>('requests/'+id));openId.current=id;show('detail')}
  async function more(){const next=Math.min(size+page,most);setRows(await api<Card[]>('requests?scope='+scope+'&limit='+next));setSize(next)}
  // A refused change, such as someone else taking the pickup first, lands on a fresh board with the reason.
  async function change(fn:()=>Promise<void>){
    let refused=''
    try{await fn()}catch(e){refused=e instanceof Error?e.message:'Live service is unavailable.'}
    await load(scope);setError(refused)
  }
  async function act(action:Action){
    if(!item)return
    const id=item.id
    await change(async()=>{await liveAdapter.act(id,action)})
  }
  async function downloadCsv(month:string){
    const response=await fetch('/api/admin/export?month='+encodeURIComponent(month),{cache:'no-store'})
    if(!response.ok || !response.headers.get('Content-Type')?.startsWith('text/csv'))throw Error('The service report is unavailable.')
    const url=URL.createObjectURL(await response.blob())
    const link=document.createElement('a');link.href=url;link.download='service-'+month+'.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function profile(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),editing=view==='edit'
    void run(async()=>{
      await api('profile',{name:f.get('name'),phone:f.get('phone'),consent:f.has('consent'),shareContact:f.has('share')})
      if(!editing)return load()
      setMe(await api<Me>('me'));show('profile');setNotice('Profile saved.')
    })
  }
  function post(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),startsAt=Date.now()+Number(f.get('window'))*60_000
    void run(async()=>{const id=await liveAdapter.create({item:f.get('item') as RequestFields['item'],source:f.get('source') as RequestFields['source'],point:f.get('point') as RequestFields['point'],priority:f.has('priority'),startsAt,endsAt:startsAt+900000,prepaidAndEligible:true});await open(id)})
  }
  const command=(label:string,fn:()=>Promise<void>,style='secondary')=><button className={style} disabled={busy} onClick={()=>void run(fn)}>{label}</button>
  const go=(next:View)=>{setItem(null);setError('');setNotice('');setConfirmDelete(false);show(next)}
  const tab=(label:string,icon:IconName,active:boolean,onClick:()=>void,disabled=false)=><button key={label} className="tab" aria-current={active?'page':undefined} disabled={disabled} onClick={onClick}><Icon name={icon}/><span>{label}</span></button>

  const profileForm=me&&<form className="panel form" onSubmit={profile}>
    <label>Display name<input required name="name" defaultValue={me.name} maxLength={60} autoComplete="name"/></label>
    <label>Mobile number (10 digits)<input required type="tel" inputMode="numeric" name="phone" pattern="[6-9][0-9]{9}" defaultValue={me.phone} autoComplete="tel-national"/></label>
    {me.digitalId&&<p className="hint">Digital ID {me.digitalId}, read from your college email.</p>}
    <label className="check"><input type="checkbox" name="consent" required defaultChecked={me.profile}/>I consent to using my details for campus pickups.</label>
    <label className="check"><input type="checkbox" name="share" defaultChecked={me.shareContact}/>Share my number with my active match</label>
    <p className="hint">Before saving, read the <Link to="/privacy">privacy notice</Link> and <Link to="/terms">pilot terms</Link>.</p>
    <button className="button block" disabled={busy}>Save profile</button>
  </form>

  return <section className={'desk wrap'+(me?.profile?' withTabs':'')} ref={screen}>
    {busy&&<div className="loading" aria-hidden="true"/>}
    {error && <aside role="alert" className="notice"><p>{error}</p>{command('Retry',()=>load())}{!me&&<Link className="back" to="/demo">Explore the fictional demo</Link>}</aside>}
    {!ready?<p className="skeleton" aria-live="polite">Opening your campus board…</p>:!me?<div className="signIn">
      <h1>Campus sign-in</h1>
      <p className="lede">Use your {brand.college.name} Google account to ask for a pickup or fetch one for someone else.</p>
      <div className="signCard">
        <Route point="Your meeting point"/>
        {!googleReady&&<button className="button block" disabled={busy || error.startsWith('Live mode is switched off')} onClick={()=>void run(startGoogle)}>Continue with Google</button>}
        <div id="google-button"/>
        {googleReady&&command('Restart Google sign-in',startGoogle,'back')}
        <p className="hint">Sign in with your @{brand.college.domain} address. Get it never sees your password.</p>
      </div>
      <p><Link className="back" to="/demo">Explore the fictional demo</Link></p>
    </div>:<>
    {me.profile && <nav className="tabs" aria-label="Live screens">
      {tab('Board','board',view==='board'&&scope==='open',()=>void run(()=>load('open')),busy)}
      {tab('My requests','requests',view==='board'&&scope==='mine',()=>void run(()=>load('mine')),busy)}
      {tab('My fetches','fetches',view==='board'&&scope==='fetches',()=>void run(()=>load('fetches')),busy)}
      {tab('Profile','profile',view==='profile'||view==='edit',()=>go('profile'))}
      {me.coordinator&&tab('Coordinator','shield',view==='admin',()=>void run(async()=>{setItem(null);setCases(await api<Case[]>('admin/reports'));show('admin')}),busy)}
    </nav>}
    {notice&&<p className="toast" role="status">{notice}</p>}
    {view==='intro' && <><h1>Your first pickup</h1><article className="panel"><h2>How it works</h2><ol className="introSteps"><li>Post a prepaid order or volunteer for one already on the board.</li><li>The volunteer collects it at the pickup point, usually the main gate.</li><li>Meet in public. The requester confirms receipt and the volunteer earns credit.</li></ol></article><Verification/><button className="button block" onClick={()=>show('profile')}>Continue to profile and consent</button></>}
    {view==='profile'&&!me.profile&&<><h1>Profile and consent</h1>{profileForm}</>}
    {view==='edit'&&<><button className="back" onClick={()=>go('profile')}><Icon name="back" size={18}/>Profile</button><h1>Edit profile</h1>{profileForm}</>}
    {view==='profile'&&me.profile&&<><h1>Your profile</h1>
      <article className="identity"><span className="avatar" aria-hidden="true">{initial(me.name)}</span><span><strong>{me.name}</strong><small>{me.email}</small></span></article>
      <dl className="facts"><div><dt>Mobile</dt><dd>{me.phone}</dd></div><div><dt>Digital ID</dt><dd>{me.digitalId||'Not in this address'}</dd></div><div><dt>Number shared with your match</dt><dd>{me.shareContact?'Yes':'No'}</dd></div></dl>
      <button className="button block" onClick={()=>go('edit')}>Edit details</button>
      <nav className="menu" aria-label="Account links"><button onClick={()=>go('learn')}>What would you do?<Icon name="next" size={18}/></button>{[['/safety','Pickup safety'],['/privacy','Privacy'],['/terms','Terms']].map(([to,label])=><Link key={to} to={to}>{label}<Icon name="next" size={18}/></Link>)}</nav>
      <div className="row">{command('Sign out',async()=>{await api('logout',{});setMe(null);setItem(null);setRows([]);setCases([]);setGoogleReady(false);show('board')})}
      <button className="danger" onClick={()=>setConfirmDelete(v=>!v)}>Delete account</button>{confirmDelete&&command('Confirm permanent deletion',async()=>{await api('delete',{});setConfirmDelete(false);await load()},'danger solid')}</div></>}
    {view==='board' && me.profile && <><div className="titleRow"><h1>{titles[scope]}</h1><button className="iconButton" aria-label="Refresh" disabled={busy} onClick={()=>void run(()=>load(scope))}><Icon name="refresh"/></button></div>
      {scope==='open'&&<button className="learnCard" onClick={()=>go('learn')}><span><strong>What would you do?</strong><small>Four quick moments every volunteer meets</small></span><Icon name="next" size={20}/></button>}
      <div className="cards">{rows.map(t=><button className="pickup" key={t.id} onClick={()=>void run(()=>open(t.id))}><PickupSummary t={t}/></button>)}</div>
      {!rows.length&&!error&&!busy&&<Empty title={scope==='open'?'No open pickups right now':scope==='mine'?'You haven’t asked for a pickup yet':'You haven’t fetched anything yet'}><p>{scope==='fetches'?'Open the board and accept a pickup on your way past the gate.':'Post one and a free student can bring it from the main gate.'}</p></Empty>}
      {rows.length>=size&&size<most&&<div className="row">{command('Show more',more)}</div>}
      <button className="button fab" onClick={()=>go('create')}><Icon name="plus" size={20}/>Post a pickup</button></>}
    {view==='learn'&&<><button className="back" onClick={()=>void run(()=>load(scope))}><Icon name="back" size={18}/>Back</button><h1>What would you do?</h1><p className="hint">Helping someone is simple until plans change. Pick an answer for each moment.</p><Situations/></>}
    {view==='create'&&<><button className="back" onClick={()=>void run(()=>load(scope))}><Icon name="back" size={18}/>Back</button><h1>Post a pickup</h1><form className="panel form" onSubmit={post}>
      <fieldset className="choices"><legend>What are you expecting?</legend>{items.map((s,i)=><label key={s}><input type="radio" name="item" value={s} defaultChecked={!i}/><ItemBadge item={s}/><span>{s}</span></label>)}</fieldset>
      <PlaceSelect label="Collect from" name="source" initial={mainGate}/>
      <PlaceSelect label="Public meeting point" name="point" initial="Central Library"/>
      <label>Rider arrival<select name="window"><option value="0">Within 15 minutes</option><option value="15">In 15 to 30 minutes</option><option value="30">In 30 to 45 minutes</option></select></label>
      <label className="check"><input type="checkbox" name="priority"/>I’m unable to go myself (up to 2 posts a day)</label>
      <label className="check"><input type="checkbox" required/>Prepaid, permitted for delegated pickup, no ID or signature required.</label>
      <button className="button block" disabled={busy}>Post request</button></form></>}
    {view==='detail'&&item&&<><button className="back" onClick={()=>void run(()=>load(scope))}><Icon name="back" size={18}/>Back</button>
      <div className="detailHead"><ItemBadge item={item.item}/><h1>{item.item}</h1><StatusChip status={item.status} live/></div>
      <div className="panel journey"><Route from={item.source} point={item.point}/><small>{when(item)}</small><Track status={item.status}/></div>
      {((item.status==='open'&&!item.owner)||item.contact)&&<SafetyCard/>}
      {item.contact&&<aside className="panel contactCard"><span className="avatar" aria-hidden="true">{initial(item.contact.name)}</span><span><b>{item.contact.name}</b><span>{item.contact.phone}</span></span><a className="button" href={'tel:+91'+item.contact.phone}><Icon name="phone" size={18}/>Call</a></aside>}
      <div className="actions">{([
        [item.status==='open'&&!item.owner,'Accept pickup','accept','button block'],
        [item.helper&&item.status==='accepted','Mark collected','collect','button block'],
        [item.helper&&item.status==='collected','Handed over','handover','button block'],
        [item.owner&&item.confirmable,'Confirm received','confirm','button block'],
        [item.helper&&item.status==='accepted','Release','release','secondary'],
        [item.owner&&['accepted','open'].includes(item.status),'Cancel','cancel','secondary'],
      ] as [boolean,string,Action,string][]).filter(([allowed])=>allowed).map(([,label,a,style])=><span key={a} className={style.includes('block')?'wide':undefined}>{command(label,()=>act(a),style)}</span>)}
      {command('Refresh pickup',()=>open(item.id))}</div>
      {(item.owner||item.helper)&&['accepted','collected','handed_over','unconfirmed'].includes(item.status)&&<details className="panel"><summary>Report a problem</summary><form className="form" onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');const id=item.id;void run(()=>change(async()=>{await api('requests/'+id,{action:'dispute',reason})}))}}><label>What happened?<select name="reason">{['Missed handover','Unwanted contact','Unsafe pickup'].map(s=><option key={s}>{s}</option>)}</select></label><button className="secondary" disabled={busy}>Send report</button></form></details>}</>}
    {view==='admin'&&me.coordinator&&<><h1>Coordinator desk</h1>
      <form className="panel form" onSubmit={ev=>{ev.preventDefault();const month=String(new FormData(ev.currentTarget).get('month'));void run(()=>downloadCsv(month))}}><label>Report month<input name="month" type="month" required/></label><button className="secondary">Download monthly CSV</button></form>
      <form className="panel form" onSubmit={ev=>{ev.preventDefault();const request=new FormData(ev.currentTarget).get('request');void run(async()=>{await api('admin/revoke',{request});await load()})}}><label>Request ID for credit revocation<input name="request" required/></label><button className="secondary">Revoke credit</button></form>
      {!cases.length&&<Empty title="No reports to review"><p>Reports from active pickups appear here.</p></Empty>}
      {cases.map(c=><article className="panel" key={c.id}><h2>{c.reason}</h2><small>Request {c.task}</small>{c.closed?<p>Resolved</p>:<div className="row">{command('Block reported account',async()=>{await api('admin/block',{report:c.id});setCases(await api<Case[]>('admin/reports'))},'danger')}
      {(['resolveCancelled','resolveReceived'] as const).map((a,i)=><span key={a}>{command(i?'Verify receipt':'Close without credit',async()=>{await liveAdapter.act(c.task,a);setCases(await api<Case[]>('admin/reports'))})}</span>)}</div>}</article>)}</>}
    </>}
  </section>
}
