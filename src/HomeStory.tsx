/** Home page sections about volunteering, with original illustrations in the style of the gate picture. */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

const ink = '#283e33', skin = '#c9966e', hair = '#273b32', trousers = '#344e40', cream = '#f6edd8', card = '#d9ab72'
const lines = { stroke: ink, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

function Ground({ id, y, width, height }: { id: string; y: number; width: number; height: number }) {
  return <>
    <defs><pattern id={id} width="22" height="13" patternUnits="userSpaceOnUse"><path d="M2 9h4m9-5h2" stroke="#879989" strokeWidth="1.4"/></pattern></defs>
    <path d={`M0 ${y}h${width}v${height - y}H0z`} fill="#e7e7d7"/><path d={`M0 ${y}h${width}v${height - y}H0z`} fill={`url(#${id})`}/>
  </>
}

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M0 0v-78m0 34-20-20m20 6 22-24" fill="none" stroke="#354d3e" strokeWidth="5" strokeLinecap="round"/>
  <path d="M-42-72q-16-22 2-38-6-24 20-31 8-24 33-13 24-10 33 15 24 8 12 31 9 24-18 31-14 21-38 5-28 14-44 0z" fill="#57816a" stroke="#335441" strokeWidth="2"/>
</g>

/** A standing student, drawn like the one on the gate. Faces right; arms reach forward. */
const Student = ({ shirt }: { shirt: string }) => <g {...lines}>
  <path d="m324 220 28 1-2 80h-12l-3-54-5 54h-12z" fill={trousers}/>
  <path d="m316 299h14v8h-20q-1-6 6-8zm22 0h13q9 2 8 8h-21z" fill={cream}/>
  <path d="m334 167 18-3 13 39-11 22-31-2-1-33z" fill={shirt}/>
  <path d="m337 167 1-15 15-2-3 16-8 7z" fill="#ac7754"/>
  <path d="m331 141 5-15 18 1 7 13-1 6 5 4-6 2q0 10-9 10l-12-4z" fill={skin}/>
  <path d="M333 150q-12-6-8-16-5-10 5-14 4-9 13-4 11-7 17 2 10 6 1 14l-17 1-5 14z" fill={hair}/>
  <path d="m341 182 1 21 24 1 8-3 4 6-9 5-31 1q-7-1-8-9l-2-14" fill={skin}/>
</g>

export function FavourArt() {
  return <svg viewBox="0 0 560 400" role="img" aria-label="One student handing a parcel to another">
    <rect width="560" height="400" fill="var(--mint)"/>
    <circle cx="280" cy="150" r="108" fill="#ffdfa3"/>
    <path d="M0 270q40-55 95-25 35-40 82-12 45-35 90-4 50-42 98-3 45-30 85 5 55-48 110-6v95H0z" fill="#92b19c"/>
    <Ground id="favourGround" y={300} width={560} height={400}/>
    <Tree x={62} y={318} s={1.05}/><Tree x={508} y={308} s={.85}/>
    <ellipse cx="283" cy="370" rx="142" ry="9" fill="#b2bdac"/>
    <g transform="translate(280 213) scale(1.75) translate(-390 -217)">
      <Student shirt="var(--crimson)"/>
      <g transform="translate(780 0) scale(-1 1)"><Student shirt="#e9a94f"/></g>
      <g {...lines}><path d="m367 181 22-7 23 7v27l-23 8-22-8z" fill={card}/><path d="m367 181 22 8 23-8m-23 8v27m-11-38 22 7" fill="none"/>
        <path d="m366 201q9-4 12 2l-4 6-8 1m48-9q-9-4-12 2l4 6 8 1" fill={skin}/></g>
    </g>
    <path d="M262 62c-16-22-50 2-20 27l20 16 20-16c30-25-4-49-20-27z" fill="var(--crimson)" stroke={ink} strokeWidth="3" strokeLinejoin="round" transform="translate(18 -6)"/>
  </svg>
}

function Fever() {
  return <svg viewBox="0 0 560 360" role="img" aria-label="A student resting in a hostel bed with a fever while food waits at the gate">
    <rect width="560" height="360" fill="var(--mint)"/>
    <g {...lines}>
      <path d="M52 48h150v120H52z" fill="#fdf3d6"/><circle cx="160" cy="88" r="20" fill="#ffdfa3" stroke="none"/>
      <path d="M52 146q40-30 75-5 35-28 75-3v30H52z" fill="#92b19c" stroke="none"/><path d="M127 48v120M52 108h150M52 48h150v120H52zM40 170h174" fill="none"/>
    </g>
    <Ground id="feverGround" y={292} width={560} height={360}/>
    <g {...lines}>
      <path d="M34 186h18v130H34zM392 238h16v78h-16z" fill="#8a6246"/>
      <path d="M52 250h340v36H52z" fill="#ac7754"/>
      <path d="M52 228h340v22H52z" fill={cream}/>
      <path d="M62 228q-4-30 28-30h54q20 4 16 30z" fill="#fff"/>
      <path d="M110 182q4-31 36-29 32 3 30 34-2 29-34 29-33-2-32-34z" fill={skin}/>
      <path d="M108 188q-9-30 15-42 20-17 44-2 17 12 8 28-20-2-27-15-13 22-40 31z" fill={hair}/>
      <path d="M139 189q6 5 12 1m10 0q5 3 9-1M149 204q7-4 13 0" fill="none"/>
      <path d="M135 168q18-9 38 1l-2 9q-19-7-37 0z" fill="#fff"/>
      <path d="M156 231q3-27 38-25 40-17 83-5 42-14 74 5 38 4 41 44H162z" fill="#57816a"/>
      <path d="M178 218q-12 12-13 32m60-40q22 9 66 3" fill="none"/>
    </g>
    <g {...lines}>
      <path d="M424 236h112v12H424zm12 12v68m88-68v68" fill="#8a6246"/>
      <path d="M448 192h26v44h-26z" fill="#dff1f6"/><path d="M450 210h22v24h-22z" fill="#a9d4e2" stroke="none"/>
      <path d="m490 228 28-40 9 6-28 40q-8 6-11 1z" fill="#fff"/><path d="m495 229 16-23" stroke="var(--crimson)" fill="none"/>
    </g>
    <g {...lines}>
      <path d="M262 38h262q16 0 16 16v66q0 16-16 16h-206l-46 32 12-32h-22q-16 0-16-16V54q0-16 16-16z" fill="#fff"/>
      <path d="m270 76 24-9 24 9v28l-24 10-24-10z" fill={card}/><path d="m270 76 24 10 24-10m-24 10v28" fill="none"/>
    </g>
    <g fill="#161b2e" fontFamily="Barlow, sans-serif" fontWeight="700" fontSize="21"><text x="336" y="82">Your food is</text><text x="336" y="110">at the gate.</text></g>
  </svg>
}

function Ankle() {
  return <svg viewBox="0 0 560 360" role="img" aria-label="A student with a bandaged ankle resting on a bench, far from the campus gate">
    <rect width="560" height="360" fill="var(--mint)"/>
    <circle cx="96" cy="78" r="38" fill="#ffdfa3"/>
    <path d="M0 192q40-45 90-18 38-34 82-8 45-32 90-2 48-38 96-6 48-30 90 2 55-40 112-6v50H0z" fill="#92b19c"/>
    <Ground id="ankleGround" y={196} width={560} height={360}/>
    <g stroke="#30483a" strokeWidth="2" strokeLinejoin="round">
      <path d="M418 160h42v38h-42zm98 0h44v38h-44z" fill="#a9bdab"/>
      <path d="M460 198v-62h9v62m38 0v-62h9v62" fill={cream}/><path d="M454 136v-12l34-11 34 11v12l-34-9z" fill="#45604f"/>
      <path d="M469 154l10 7v35h-10m38-42-10 7v35h10" fill="none"/>
    </g>
    <path d="M488 204q-6 46-80 50t-60 46q-6 22-40 28" fill="none" stroke="var(--crimson)" strokeWidth="3" strokeDasharray="7 9" strokeLinecap="round"/>
    <Tree x={42} y={262} s={.95}/>
    <ellipse cx="212" cy="326" rx="150" ry="8" fill="#b2bdac"/>
    <g {...lines}>
      <path d="M78 184h14v66H78zm124 0h14v66h-14z" fill="#8a6246"/><path d="M70 190h154v14H70zm0 22h154v14H70z" fill="#ac7754"/>
      <path d="M82 262v62m128-62v62" fill="none" strokeWidth="9" stroke="#5d4332"/><path d="M68 248h160v16H68z" fill="#ac7754"/>
      <path d="M290 278h66v12h-66zm9 12-7 34m55-34 7 34" fill="#8a6246"/>
      <path d="M150 247 142 322h22l16-62z" fill="#2b4035"/><path d="M141 317h24q16 2 15 11h-41z" fill={cream}/>
      <path d="M118 226h50l52 6 96 24-6 22-96-16-96-2z" fill={trousers}/>
      <path d="m307 255 34 9-5 20-34-9z" fill="#fff"/><path d="m315 258-5 18m16-15-5 18m16-15-5 17" fill="none" strokeWidth="2"/>
      <path d="m338 262 12-5q13-1 12 14l-3 15q-9 8-22-2z" fill={skin}/>
      <path d="m112 150 36-2 18 50 2 40-52 2-12-48z" fill="var(--crimson)"/>
      <path d="m120 150 2-18 18-1-2 19-9 8z" fill="#ac7754"/>
      <path d="m112 118 7-18 22 1 8 16-1 7 6 5-7 2q0 12-11 12l-15-5z" fill={skin}/>
      <path d="M115 129q-15-7-10-19-6-12 6-17 5-11 16-5 13-9 20 3 12 7 1 17l-20 1-6 17z" fill={hair}/>
      <path d="m132 168 8 40 42 20 14 6-6 11-62-24q-8-5-10-14l-8-30" fill={skin}/>
    </g>
    <g {...lines}><path d="M248 66h146q15 0 15 15v38q0 15-15 15h-90l-62 27 24-27h-18q-15 0-15-15V81q0-15 15-15z" fill="#fff"/></g>
    <text x="321" y="108" textAnchor="middle" fill="#161b2e" fontFamily="Barlow, sans-serif" fontWeight="700" fontSize="21">The gate is far.</text>
  </svg>
}

const Medal = ({ label, children }: { label: string; children: ReactNode }) => <svg viewBox="0 0 160 160" role="img" aria-label={label}>
  <circle cx="80" cy="80" r="76" fill="var(--mint)" stroke="#fff" strokeWidth="6"/>
  <ellipse cx="80" cy="124" rx="46" ry="6" fill="#92b19c"/>
  <g {...lines}>{children}</g>
</svg>

const journey = [
  { title: 'A small favour', body: 'Pick up for someone who can’t get to the gate.', art: <><path d="m44 62 36-15 36 15v44l-36 16-36-16z" fill={card}/><path d="m44 62 36 15 36-15M80 77v45M61 55l36 15v16" fill="none"/></> },
  { title: 'A clean-up', body: 'Give an hour to leave a shared space better.', art: <><path d="M62 62q-30 40-20 55 6 8 38 6 28-2 28-14 0-22-22-47z" fill="#57816a"/><path d="m62 62-8-18q16 6 18-2 6 10 20 0l-6 20z" fill="#57816a"/><path d="M96 56q2-30 32-28-1 29-32 28zm0 0 18-16" fill="#9fcf8f"/><path d="m108 104 20-8 6 20-20 6z" fill={cream}/></> },
  { title: 'A blood donation drive', body: 'Donate if you’re eligible, or help run the desk.', art: <><path d="M80 30q36 44 36 64a36 32 0 0 1-72 0q0-20 36-64z" fill="var(--crimson)"/><path d="M60 94q0 16 15 20" fill="none" stroke="#fff" strokeWidth="5"/></> },
  { title: 'A Youth Red Cross activity', body: 'Join others and take on something bigger together.', art: <><path d="M80 58c-12-20-44-2-20 20l20 17 20-17c24-22-8-40-20-20z" fill="var(--crimson)"/><path d="M28 92q14-6 22 8l20 14q9 6 2 12l-24-6-16 6z" fill={skin}/><path d="M132 92q-14-6-22 8l-20 14q-9 6-2 12l24-6 16 6z" fill="#ac7754"/></> },
]

export function FavourStory() {
  return <>
    <section className="wrap story">
      <figure className="art"><FavourArt/></figure>
      <div>
        <h2>It starts with a favour.</h2>
        <p className="quote">Collecting a parcel won’t change the world. But noticing that someone is stuck, and saying “I can help”, is where volunteering begins.</p>
        <p>Volunteer on a walk you’re already making. Only the matched pair can see contact details during a pickup.</p>
      </div>
    </section>
    <section className="wrap moments">
      <h2>When a small favour matters</h2>
      <p>Two everyday examples, not real students.</p>
      <div className="momentGrid">
        <figure className="art"><Fever/><figcaption><div><h3>Down with fever</h3><p>You’re resting in the hostel and your food is waiting. A student passing the gate can bring it.</p></div></figcaption></figure>
        <figure className="art"><Ankle/><figcaption><div><h3>A twisted ankle</h3><p>Every step hurts and the gate is a long way off. Someone else can make that walk.</p></div></figcaption></figure>
      </div>
    </section>
  </>
}

export function NextSteps() {
  return <>
    <section className="wrap journey">
      <h2>Where it can take you next</h2>
      <p>If you enjoy helping, take a bigger step.</p>
      <ol>{journey.map(stop => <li key={stop.title}><Medal label={stop.title}>{stop.art}</Medal><div><h3>{stop.title}</h3><p>{stop.body}</p></div></li>)}</ol>
      <Link className="button" to="/volunteer">Try: what would you do?</Link>
    </section>
  </>
}
