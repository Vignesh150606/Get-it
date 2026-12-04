import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/spectral/latin-600.css'
import './style.css'
import { brand } from './config/brand'
import { GateIllustration } from './GateIllustration'
import { DemoApp } from './demo/Demo'
import { Live } from './live/Live'
import { Terms, Safety } from './Policies'
import { Privacy } from './live/Privacy'
import { Install } from './Install'
import { Volunteer } from './Volunteer'
import { FavourStory, NextSteps } from './HomeStory'
import { seed } from './demo/model'

for (const [key, value] of Object.entries(brand.colors)) {
  document.documentElement.style.setProperty('--' + key, value)
}

function Mark() {
  // A parcel inside a meeting-spot pin. The same drawing is used for the tab and home screen icons.
  return <svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" rx="24" fill="currentColor"/>
    <path fill="#fff" d="M50 86C34 68 23 56 23 42a27 27 0 0 1 54 0c0 14-11 26-27 44z"/>
    <rect x="37" y="31" width="26" height="23" rx="3" fill="currentColor"/>
    <path fill="#fff" d="M46 31h8v11l-4-3-4 3z"/>
  </svg>
}

const steps = [
  ['Post a pickup', 'Choose your item, arrival window and a public place to meet.'],
  ['Meet the rider', 'A student already heading that way volunteers to collect it.'],
  ['Hand it over', 'Meet on campus and confirm receipt. Your volunteer earns service credit.'],
]

function Landing() {
  const sample = seed()
  return <>
    <section className="hero wrap">
      <div className="intro">
        <p className="theme"><span aria-hidden="true">✳</span> Students helping students</p>
        <h1>{brand.tagline}</h1>
        <p className="lede">Can’t get to your order? A fellow {brand.college.name} student can pick it up from the main gate and meet you on campus.</p>
        <div className="heroActions"><Link className="button" to="/app">Open the app</Link><Link className="button ghost" to="/demo">Explore the demo</Link></div>
      </div>
      <figure className="poster"><GateIllustration/><figcaption><span className="routeDot"/> Main gate <span className="line"/> <span className="routeDot end"/> Central Library</figcaption></figure>
    </section>
    <FavourStory/>
    <section id="how" className="how"><div className="wrap">
      <h2>How a pickup works</h2>
      <ol className="steps">{steps.map(([title, body], i) => <li key={title}><span className="stepnum">0{i + 1}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
    </div></section>
    <p className="wrap metrics">Sample campus activity · {sample.people.length} fictional students · {sample.tasks.length} pickups</p>
    <NextSteps/>
  </>
}

function Message({ missing = false }: {missing?: boolean}) {
  return <section className="wrap interior"><h1>{missing ? 'Page not found' : 'Campus sign-in'}</h1><p className="lede">{missing ? 'This page may have moved.' : 'Campus sign-in is closed. Explore a fictional pickup without an account.'}</p><Link className="button" to={missing ? '/' : '/demo'}>{missing ? 'Back to home' : 'Explore the demo'}</Link></section>
}

function App() {
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)
  const inDemo = pathname.startsWith('/demo'), inApp = inDemo || pathname === '/app'
  useEffect(() => {
    if (previousPath.current !== pathname) document.getElementById('main')?.focus({preventScroll:true})
    previousPath.current = pathname
    document.title = brand.name + ' · ' + (pathname === '/' ? 'Campus volunteers' : pathname.startsWith('/demo') ? 'Campus demo' : pathname === '/app' ? 'Campus live mode' : pathname === '/privacy' ? 'Privacy' : pathname === '/safety' ? 'Safety' : pathname === '/volunteer' ? 'Volunteer' : pathname === '/terms' ? 'Terms' : 'Page not found')
    window.scrollTo(0, 0)
  }, [pathname])
  return <><a className="skip" href="#main">Skip to content</a><header><div className={'wrap bar' + (inApp ? ' compact' : '')}><Link to="/" className="wordmark"><Mark/>{brand.name}</Link><nav aria-label="Main navigation">{pathname !== '/app' && <Link to="/app">Live app</Link>}{!inDemo && <Link to="/demo">Try demo</Link>}</nav></div></header>
    <main id="main" tabIndex={-1}><Routes><Route path="/" element={<Landing/>}/><Route path="/demo/*" element={<DemoApp/>}/><Route path="/app" element={<Live/>}/><Route path="/terms" element={<Terms/>}/><Route path="/safety" element={<Safety/>}/><Route path="/volunteer" element={<Volunteer/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="*" element={<Message missing/>}/></Routes></main>
    <Install show={pathname === '/'}/><footer className={'wrap' + (inApp ? ' slim' : '')}>{!inApp && <Link className="wordmark" to="/"><Mark/>{brand.name}</Link>}<nav aria-label="Project information"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/safety">Safety</Link><Link to="/volunteer">Volunteer</Link></nav>{!inApp && <span>Student volunteer project</span>}</footer></>
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(()=>{})

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
