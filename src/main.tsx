import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/spectral/latin-600.css'
import { brand } from './config/brand'
import { GateIllustration } from './GateIllustration'
import './style.css'

for (const [key, value] of Object.entries(brand.colors)) {
  document.documentElement.style.setProperty('--' + key, value)
}

function Mark() {
  return <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
    <path d="m13 11 10-5 12 6-11 5zm0 0v10l11 5 11-6v-8m-11 5v9M4 26l7-3 10 6 10-2q4 2 0 5l-10 5-10-3-5 1"/>
  </svg>
}

const steps = [
  ['Post a pickup', 'Choose your item, arrival window and a public place to meet.'],
  ['Meet the rider', 'A student already heading to the main gate volunteers to collect it.'],
  ['Hand it over', 'Meet on campus and confirm receipt. Your volunteer earns service credit.'],
]

function Landing() {
  return <>
    <section className="hero wrap">
      <div className="intro">
        <p className="theme"><span aria-hidden="true">✳</span> International Volunteer Day</p>
        <h1>{brand.tagline}</h1>
        <p className="lede">In class when your order arrives? A fellow student can pick it up from the main gate and meet you on campus.</p>
        <div className="actions"><Link className="button" to="/demo">Explore the demo <span aria-hidden="true">↗</span></Link><a className="plain" href="#how">How it works ↓</a></div>
      </div>
      <figure className="poster"><GateIllustration/><figcaption><span className="routeDot"/> Main gate <span className="line"/> <span className="routeDot end"/> Library entrance</figcaption></figure>
    </section>
    <section id="how" className="how"><div className="wrap">
      <h2>How a pickup works</h2>
      <ol className="steps">{steps.map(([title, body], i) => <li key={title}><span className="stepnum">0{i + 1}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
    </div></section>
    <section className="wrap privacy"><h2>A little time, freely given.</h2><p>Volunteer on a walk you’re already making. Only the matched pair can see contact details during a pickup. The demo uses fictional students.</p></section>
  </>
}

function DemoPreview() {
  return <section className="wrap interior">
    <p className="theme">Demo preview · fictional data</p><h1>A pickup at the gate</h1>
    <p className="lede">A student is in class when their lunch arrives. Follow the two meetings that get it to them.</p>
    <article className="ticket"><div className="ticketHead"><h2>Sealed meal</h2><span>Sample request</span></div>
      <dl><dt>Collect from rider</dt><dd>Main gate</dd><dt>Meet requester</dt><dd>Library entrance</dd><dt>Arrival window</dt><dd>12:30–12:45 pm IST</dd></dl>
    </article><p>This read-only preview shows the pickup route. Interactive pickups arrive in the next phase.</p><Link className="plain" to="/">Back to home</Link>
  </section>
}

function Message({ missing = false }: {missing?: boolean}) {
  return <section className="wrap interior"><h1>{missing ? 'Page not found' : 'Campus sign-in'}</h1><p className="lede">{missing ? 'This page may have moved.' : 'Campus sign-in is closed. Explore a fictional pickup without an account.'}</p><Link className="button" to={missing ? '/' : '/demo'}>{missing ? 'Back to home' : 'Explore the demo'}</Link></section>
}

function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = brand.name + ' · ' + (pathname === '/' ? 'Campus volunteers' : pathname === '/demo' ? 'Demo preview' : pathname === '/app' ? 'Campus sign-in' : 'Page not found')
    window.scrollTo(0, 0)
  }, [pathname])
  return <><a className="skip" href="#main">Skip to content</a><header><div className="wrap bar"><Link to="/" className="wordmark"><Mark/>{brand.name}</Link><nav aria-label="Main navigation"><Link to="/demo">Demo preview</Link></nav></div></header>
    <main id="main" tabIndex={-1}><Routes><Route path="/" element={<Landing/>}/><Route path="/demo" element={<DemoPreview/>}/><Route path="/app" element={<Message/>}/><Route path="*" element={<Message missing/>}/></Routes></main>
    <footer className="wrap"><Link className="wordmark" to="/"><Mark/>{brand.name}</Link><span>Student volunteer project</span></footer></>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
