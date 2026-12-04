import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { canPost, mainGate, monthlyLeaderboard, points, requestInput } from '../domain/rules'
import { blockPerson, changeTask, loadDemo, recognition, seed, storageKey, type Demo } from './model'
import { demoAdapter } from './adapter'
import type { Card } from '../domain/adapter'
import { Detail, SafetyCard } from './Detail'
import { Empty, Icon, PickupSummary, initial, type IconName, PlaceSelect } from '../ui'
import '../app.css'

function Cards({rows}:{rows:Card[]}) {
  if(!rows.length)return <Empty title="No pickups here yet"><p><Link to="/demo">Browse the board</Link> or <Link to="/demo/create">post a pickup</Link>.</p></Empty>
  return <div className="cards">{rows.map(t=><Link key={t.id} className="pickup" to={'/demo/pickup/'+t.id}><PickupSummary t={t}/></Link>)}</div>
}

function Create({d,save}:{d:Demo,save:(next:Demo)=>void}){
  const go=useNavigate()
  const [error,setError]=useState('')
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const form=new FormData(e.currentTarget), now=Date.now()
    if (!canPost(d.tasks,d.who,now)){setError('You already have three open requests.');return}
    const startsAt=now+Number(form.get('window'))*60_000
    const parsed=requestInput.safeParse({item:form.get('item'),source:form.get('source'),point:form.get('point'),startsAt,endsAt:startsAt+15*60_000,priority:form.has('priority'),prepaidAndEligible:form.has('eligible')})
    if(!parsed.success){setError('Check the pickup details and eligibility.');return}
    const id=demoAdapter(d,save,now).create(parsed.data)
    go('/demo/pickup/'+id)
  }
  return <><h1>Post a pickup</h1><p>Tell a volunteer what to collect and where to meet.</p><form className="panel form" onSubmit={submit}>
    <label>Item<select name="item">{['Sealed meal','Snack box','Small parcel'].map(x=><option key={x}>{x}</option>)}</select></label>
    <PlaceSelect label="Collect from" name="source" initial={mainGate}/>
    <PlaceSelect label="Public meeting point" name="point" initial="Central Library"/>
    <label>Rider arrival<select name="window"><option value="0">Within 15 minutes</option><option value="15">In 15–30 minutes</option><option value="30">In 30–45 minutes</option></select></label>
    <label className="check"><input type="checkbox" name="priority"/>I’m unable to go myself</label>
    <label className="check"><input type="checkbox" name="eligible" required/>This order is prepaid, permits pickup by another student and needs no signature or ID.</label>
    {error && <p role="alert">{error}</p>}<button className="button">Post request</button></form></>
}

export function DemoApp(){
  const [d,save]=useState(loadDemo)
  const [memory,setMemory]=useState(false)
  const [now,setNow]=useState(Date.now)
  const [filter,setFilter]=useState('All items')
  const [point,setPoint]=useState('All points')
  const [resetting,setResetting]=useState(false)
  const {pathname}=useLocation(), go=useNavigate()
  const page=pathname.slice(6).split('/')[0] || 'board'
  const person=d.people.find(p=>p.id===d.who)!
  useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(d))}catch{setMemory(true)}setNow(Date.now())},[d])
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15_000);return ()=>clearInterval(timer)},[])
  const task=d.tasks.find(t=>'/demo/pickup/'+t.id===pathname)
  const open=demoAdapter(d,save,now).list('open').sort((a,b)=>Number(b.priority)-Number(a.priority)||a.endsAt-b.endsAt||a.startsAt-b.startsAt)
  const counts=d.ledger.filter(c=>!c.revoked)
  function pref(key:'shareContact'|'leaderboard',value:boolean){save({...d,people:d.people.map(p=>p.id===person.id?{...p,[key]:value}:p)})}
  const nav:[string,string,IconName][]=[['','Board','board'],['mine','My requests','requests'],['fetches','My fetches','fetches'],['leaders','Leaderboard','trophy'],['profile','Profile','profile']]
  if(person.id==='Meera')nav.push(['reports','Reports','shield'])
  return <div className="desk wrap withTabs">
    <div className="demoBar"><strong>Fictional demo</strong><label><span>Switch person</span><select aria-label="Switch person" value={d.who} onChange={e=>{save({...d,who:e.target.value});setResetting(false)}}>
      {d.people.map(p=><option key={p.id} value={p.id}>{p.name}{p.id==='Anu'?' · requester':p.id==='Kavin'?' · volunteer':p.id==='Meera'?' · coordinator':''}</option>)}</select></label></div>
    {memory && <p role="status">Temporary demo. Changes last until this page closes.</p>}
    <nav className="tabs" aria-label="Demo screens">{nav.map(([path,label,icon])=><NavLink key={label} className="tab" end to={'/demo'+(path?'/'+path:'')}><Icon name={icon}/><span>{label}</span></NavLink>)}</nav>
    {person.blocked?<><h1>Account blocked</h1><p>Switch demo person or reset to continue.</p></>:<>
    {page==='board' && <><div className="titleRow"><h1>Pickup board</h1></div><Link className="button fab" to="/demo/create"><Icon name="plus" size={20}/>Post a pickup</Link>
      {d.hint && <aside className="guide"><div><h2>Start here</h2><button aria-label="Dismiss Start here" onClick={()=>save({...d,hint:false})}>×</button></div>
      <p>Try both sides in two minutes. Post as Anu, switch to Kavin to accept, collect and hand over, then switch back to Anu to confirm. Or try the open lunch below.</p></aside>}
      <div className="filters"><label>Item<select value={filter} onChange={e=>setFilter(e.target.value)}>{['All items','Sealed meal','Snack box','Small parcel'].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Meeting point<select value={point} onChange={e=>setPoint(e.target.value)}>{['All points',...points].map(x=><option key={x}>{x}</option>)}</select></label></div>
      <Cards rows={open.filter(t=>(filter==='All items'||t.item===filter)&&(point==='All points'||t.point===point))}/>
      <p className="metrics">Sample activity · {open.length} open pickups · {counts.length} credited handovers</p></>}
    {page==='create' && <Create d={d} save={save}/>}
    {page==='pickup' && (task?<Detail key={task.id+person.id} t={task} d={d} save={save} now={now}/>:<h1>Pickup unavailable</h1>)}
    {(page==='mine'||page==='fetches') && <><h1>{page==='mine'?'My requests':'My fetches'}</h1><Cards rows={demoAdapter(d,save,now).list(page==='mine'?'mine':'fetches')}/></>}
    {page==='profile' && <><h1>Volunteer profile</h1><article className="identity"><span className="avatar" aria-hidden="true">{initial(person.name)}</span><span><strong>{person.name}</strong><small>{counts.filter(c=>c.volunteer===person.id).length} credited fetches</small></span></article><article className="panel">
      <h3>Service badges</h3>{recognition(d,person.id).length?recognition(d,person.id).map(b=><span key={b.n} className="award">✦ {b.label} · {b.n}</span>):<p>Your first credited fetch earns the First fetch badge.</p>}
      <small>Milestones at 1, 5, 10 and 25 credited fetches.</small></article>
      <section className="panel"><h2>Privacy settings</h2><p>This fictional profile gave contact consent at signup.</p>
      <label className="check"><input type="checkbox" checked={person.shareContact} onChange={e=>pref('shareContact',e.target.checked)}/>Share my number with my active match</label>
      <label className="check"><input type="checkbox" checked={person.leaderboard} onChange={e=>pref('leaderboard',e.target.checked)}/>Show me on the monthly leaderboard</label></section>
      <nav className="menu" aria-label="Demo help"><Link to="/volunteer">What would you do?<Icon name="next" size={18}/></Link><Link to="/demo/safety">Pickup safety<Icon name="next" size={18}/></Link><Link to="/app">Sign in to the live app<Icon name="next" size={18}/></Link></nav></>}
    {page==='leaders' && <><h1>Monthly leaderboard</h1><p>Sample service credits for {new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(now)}. Only opted-in volunteers appear.</p>
      <ol className="panel history">{monthlyLeaderboard(d.ledger,d.people.filter(p=>p.leaderboard&&!p.blocked).map(p=>p.id),now).map(([id,n])=><li key={id}><b>{id}</b><span>{n} {n===1?'credit':'credits'}</span></li>)}</ol><Link className="back" to="/demo/profile">Manage leaderboard preference</Link></>}
    {page==='safety' && <><h1>Safe pickups</h1><SafetyCard/><article className="panel"><h2>Meet in public</h2><p>Collect from the rider at the pickup point. Hand over at the agreed public spot. Leave if you feel unsafe and contact campus support or a trusted adult.</p><h3>If plans change</h3><p>Release before pickup. After collection, use Report a problem in the pickup timeline so a coordinator can help. A dispute hides both contact numbers.</p></article></>}
    {page==='reports' && (person.id==='Meera'?<><h1>Coordinator reports</h1>{d.reports.map(r=><article className="panel" key={r.id}><h2>{r.reason}</h2><p>{r.target} · {r.closed?'Resolved':'Open case'}</p><Link className="back" to={'/demo/pickup/'+r.task}>View pickup</Link>
      {!r.closed && <div className="row"><button className="secondary" disabled={d.people.find(p=>p.id===r.target)?.blocked} onClick={()=>save(blockPerson(d,r.target,Date.now()))}>Block {r.target}</button>
      {['Close without credit','Resolve as received'].map((label,i)=><button key={label} className="secondary" onClick={()=>{
        const t=d.tasks.find(t=>t.id===r.task)!
        const next=t.status==='disputed'?changeTask(d,t.id,i?'resolveReceived':'resolveCancelled',Date.now()):d
        save({...next,ledger:next.ledger.map(c=>!i && c.request===r.task?{...c,revoked:true}:c),reports:next.reports.map(x=>x.id===r.id?{...x,closed:true}:x)})
      }}>{label}</button>)}</div>}</article>)}</>:<h1>Coordinator access required</h1>)}
    {!['board','create','pickup','mine','fetches','profile','leaders','safety','reports'].includes(page)&&<><h1>Screen unavailable</h1><Link to="/demo">Return to board</Link></>}
    </>}
    <div className="reset">{resetting?<><p>Restore the fictional students and regenerate all pickup dates?</p><button className="secondary" onClick={()=>{save(seed());setFilter('All items');setPoint('All points');setResetting(false);go('/demo')}}>Restore sample data</button> <button className="back" onClick={()=>setResetting(false)}>Keep my changes</button></>:<button className="back" onClick={()=>setResetting(true)}>Reset demo</button>}</div>
  </div>
}
