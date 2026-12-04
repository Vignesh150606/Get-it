import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FavourArt } from './HomeStory'

/** Short pickup situations. Each answer follows how the app and its safety card already work. */
const situations = [
  { title: 'Your class runs late', story: 'You accepted a pickup, then your class got extended.', better: 0,
    choices: ['Release the pickup now so someone else can take it', 'Hope the rider waits and go when class ends'],
    why: 'Someone is counting on you. Releasing it early gives another student time to help.' },
  { title: 'The rider asks for money', story: 'At the gate, you are asked to pay for the order.', better: 1,
    choices: ['Pay now and collect the money later', 'Don’t pay, and tell the person who asked'],
    why: 'Pickups are for prepaid orders only. You should never have to spend your own money.' },
  { title: 'Nobody at the meeting place', story: 'You have the parcel, but the other student has not arrived.', better: 0,
    choices: ['Keep it sealed, call them, and report a problem if you can’t reach them', 'Leave it on a bench and send a message'],
    why: 'The parcel is in your care until it is handed over. A report lets a coordinator help.' },
  { title: 'You are already busy', story: 'A friend asks for help, and you really don’t have the time.', better: 1,
    choices: ['Say yes and try to fit it in somehow', 'Say no politely, so they can ask someone else'],
    why: 'It’s fine to say no. An honest answer helps more than a promise you may break.' },
]

function Situation({ title, story, choices, better, why }: typeof situations[number]) {
  const [picked, setPicked] = useState<number>()
  return <li className="situation">
    <h2>{title}</h2><p>{story}</p>
    <div className="options" role="group" aria-label={title}>{choices.map((choice, i) =>
      <button key={choice} type="button" aria-pressed={picked === i} className={picked === undefined ? '' : i === better ? 'right' : picked === i ? 'wrong' : ''} onClick={() => setPicked(i)}>{choice}</button>)}</div>
    <p className="answer" role="status">{picked === undefined ? '' : <><strong>{picked === better ? 'Good call. ' : 'There is a better choice. '}</strong>{why}</>}</p>
  </li>
}

export function Situations() {
  return <ul className="situations">{situations.map(s => <Situation key={s.title} {...s}/>)}</ul>
}

export function Volunteer() {
  return <section className="wrap volunteer">
    <div className="story">
      <div><h1>What would you do?</h1><p className="lede">Helping someone is simple until plans change. Try four everyday moments from a campus pickup.</p></div>
      <figure className="art"><FavourArt/></figure>
    </div>
    <Situations/>
    <div className="heroActions"><Link className="button" to="/app">Open the app</Link><Link className="button ghost" to="/demo">Explore the demo</Link></div>
  </section>
}
