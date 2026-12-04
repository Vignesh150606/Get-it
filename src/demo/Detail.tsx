import { useState } from 'react'
import { demoAdapter } from './adapter'
import { Link } from 'react-router-dom'
import { matchedContact, statusAt, type Action } from '../domain/rules'
import { changeTask, names, phrases, recognition, safety, time, type Demo, type Pickup } from './model'
import { Icon, ItemBadge, Route, StatusChip, Track, initial, when } from '../ui'

export function SafetyCard() {
  return <aside className="safetyNote"><strong>Delivery code safety</strong><p>{safety}</p></aside>
}

export function Detail({d,t,save,now}:{d:Demo,t:Pickup,save:(next:Demo)=>void,now:number}) {
  const [error,setError]=useState('')
  const [reporting,setReporting]=useState(false)
  const [reason,setReason]=useState('Missed handover')
  const owner=d.who===t.requester, helper=d.who===t.volunteer
  const state=statusAt(t,now)
  if (state!=='open' && !owner && !helper && d.who!=='Meera') return <><h1>Pickup unavailable</h1><Link to="/demo">Return to the board</Link></>
  const contact=matchedContact(t,d.who,d.people,now)
  const act=(action:Action)=>{
    try {demoAdapter(d,save,Date.now()).act(t.id,action);setError('')} catch(e){setError((e as Error).message)}
  }
  const action=(label:string,a:Action,primary=false)=><button className={primary?'button':'secondary'} onClick={()=>act(a)}>{label}</button>
  function report(){
    const target=owner?t.volunteer:t.requester
    if (!target) return
    const next=['accepted','collected','handed_over','unconfirmed'].includes(state) ? changeTask(d,t.id,'dispute',Date.now()) : d
    save({...next,reports:[...next.reports,{id:crypto.randomUUID(),task:t.id,target,reason,closed:false}]})
    setReporting(false)
  }
  return <>
    <Link className="back" to="/demo"><Icon name="back" size={18}/>Pickup board</Link>
    <div className="detailHead"><ItemBadge item={t.item}/><h1>{t.item}</h1><StatusChip status={state} live/></div>
    <article className="panel journey"><Route from={t.source} point={t.point}/><small>{when(t)}</small><Track status={state}/></article>
    {state==='open' && !owner && <><SafetyCard/><div className="actions"><span className="wide">{action("I'll get it",'accept',true)}</span></div></>}
    {state==='open' && owner && <p className="notice">Waiting for a volunteer. Try switching to Kavin to accept this pickup.</p>}
    {contact && <><article className="panel contact"><h2>Matched contact</h2><div className="identity bare"><span className="avatar" aria-hidden="true">{initial(contact.name)}</span><span><strong>{contact.name}</strong><small>{contact.phone}, fictional number</small></span></div><div className="row"><button disabled>Call</button><button disabled>WhatsApp</button></div><small>Contact buttons are disabled in the demo.</small></article><SafetyCard/></>}
    <div className="actions">
      {state==='accepted' && helper && <>{action('Mark collected','collect',true)}{action('Release pickup','release')}{action('Couldn’t collect','failedPickup')}</>}
      {state==='collected' && helper && action('Handed over','handover',true)}
      {owner && (state==='handed_over' || (state==='unconfirmed' && t.status==='handed_over')) && action('Confirm received','confirm',true)}
      {['open','accepted'].includes(state) && owner && action('Cancel pickup','cancel')}
    </div>
    {state==='handed_over' && helper && <p className="notice">Switch to {t.requester} to confirm receipt.</p>}
    {state==='open' && <a className="back" target="_blank" rel="noreferrer" href={'https://wa.me/?text='+encodeURIComponent('Campus pickup board '+location.origin+'/demo')}>Share board to WhatsApp ↗</a>}
    {state==='completed' && <article className="panel contact"><h2>Pickup complete</h2><p>{d.ledger.some(c=>c.request===t.id&&!c.revoked)?t.volunteer+' earned a service credit.':'This handover has no active credit.'}</p>
      {t.volunteer && recognition(d,t.volunteer).map(b=><span className="award" key={b.n}>✦ {b.label}</span>)}
      {owner && !t.thanks && <label>Send a thank-you<select value="" onChange={e=>save({...d,tasks:d.tasks.map(row=>row.id===t.id?{...row,thanks:e.target.value}:row)})}><option value="">Choose a message</option>{phrases.map(p=><option key={p}>{p}</option>)}</select></label>}
      {t.thanks && <p>“{t.thanks}”</p>}</article>}
    <section className="panel"><h2>Pickup timeline</h2><ol className="history" aria-label="Pickup timeline, oldest event first">{t.events.map((e,i)=><li key={i}><b>{e.label}</b><span>{time(e.at)} IST</span></li>)}{state!==t.status && <li>{names[state]}</li>}</ol></section>
    {(owner || helper) && t.volunteer && <section>{d.reports.some(r=>r.task===t.id&&!r.closed)?<p className="notice">Report sent to the coordinator.</p>:reporting?<div className="panel"><h2>Report a problem</h2><label>Reason<select value={reason} onChange={e=>setReason(e.target.value)}>{['Missed handover','Unwanted contact','Unsafe pickup'].map(s=><option key={s}>{s}</option>)}</select></label><button className="button" onClick={report}>Send report</button></div>:<button className="secondary" onClick={()=>setReporting(true)}>Report a problem</button>}</section>}
    {error && <p role="alert">{error}</p>}
  </>
}
