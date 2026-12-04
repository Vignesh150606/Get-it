/** Original vector illustration of the two places in a campus pickup. */
export function GateIllustration() {
  return <svg viewBox="0 0 560 350" role="img" aria-label="A student carrying a parcel past the campus gate towards the library">
    <defs>
      <pattern id="paving" width="22" height="13" patternUnits="userSpaceOnUse">
        <path d="M2 9h4m9-5h2" stroke="#879989" strokeWidth="1.4" />
      </pattern>
      <pattern id="brick" width="26" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 0h26M0 7h26M8 0v7m13 0v7" fill="none" stroke="#889a89" strokeWidth="1"/>
      </pattern>
    </defs>
    <rect width="560" height="350" fill="var(--mint)"/>
    <circle cx="412" cy="81" r="46" fill="#ffdfa3"/>
    <g stroke="#718a79" strokeWidth="1.5" fill="none">
      <path d="M0 139h36m-27-5h16m436-65h44m-28-5h16M72 65q7-7 15 0 7-8 15-2m261-23q5-5 10 0 6-5 11 0"/>
      <path d="m332 174 0-65 68-23 0 87m0-87 99 22v70m-165-63 66-22 99 22"/>
      {[344,359,374,389,410,427,444,461,478].map((x,i)=><path key={x} d={`M${x} 123v16m0 7v16`} strokeWidth={i%2 ? 4 : 5}/>)}
    </g>
    <path d="M0 179q20-37 48-12 15-25 35-15 14-28 41-7 21-12 40 14 22-18 50-5 27-16 49 8 28-19 50-4 27-16 51 3 30-16 53 2 31-18 50-2 29-16 49 3 27-24 44-7v45H0" fill="#92b19c"/>
    <g fill="#57816a" stroke="#335441" strokeWidth="2">
      <path d="M-9 137q-14-23 2-39-9-23 12-34-3-29 24-34 18-21 37-1 26-7 36 19 22 7 14 31 20 20 1 39-3 27-31 23-15 20-40 4-29 13-55-8z"/>
      <path d="M477 131q-8-16 6-28-1-18 17-21 13-18 27-5 20-7 25 13 18 4 15 24 9 24-17 31-13 14-32 2-26 6-41-16z"/>
    </g>
    <g fill="none" stroke="#354d3e" strokeWidth="5"><path d="M52 200V86m0 42L28 103m24 15 27-38m439 112v-76m0 25 16-18"/></g>
    <path d="M0 196h560v154H0" fill="#e7e7d7"/><path d="M0 196h560v154H0" fill="url(#paving)"/>
    <g stroke="#30483a" strokeWidth="2.3">
      <path d="M0 171h118v61H0m217-65h103v45H217" fill="#a9bdab"/>
      <path d="M0 171h118v61H0m217-65h103v45H217" fill="url(#brick)"/>
      <path d="M119 218v-97h14v97m76-8v-89h15v89" fill="#f6edd8"/>
      <path d="M111 125v-20l60-17 59 17v20l-59-15z" fill="#45604f"/>
      <path d="m127 153 37 13v47l-37-1zm89-9-25 14v48l25-4z" fill="none"/>
      <path d="m135 157 0 54m9-51v51m10-47v48m46-58v51m8-56v56"/>
    </g>
    <path d="M163 218q42 35 159 30t140 70" fill="none" stroke="var(--crimson)" strokeWidth="3" strokeDasharray="7 8" strokeLinecap="round"/>
    <g stroke="#283e33" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="348" cy="303" rx="44" ry="5" fill="#b2bdac" stroke="none"/>
      <path d="m325 220 27 1-4 30-25 44-11-5 18-43zm27 1 17 21 14 39-12 6-23-40-14-12z" fill="#344e40"/>
      <path d="m313 287 12 7-1 7-23-2q-2-6 12-12zm57-3 13-7 9 4q4 4-15 13z" fill="#f6e9d4"/>
      <path d="m334 167 18-3 13 39-11 22-31-2-1-33z" fill="var(--crimson)"/>
      <path d="m337 167 1-15 15-2-3 16-8 7z" fill="#ac7754"/>
      <path d="m331 141 5-15 18 1 7 13-1 6 5 4-6 2q0 10-9 10l-12-4z" fill="#c9966e"/>
      <path d="M333 150q-12-6-8-16-5-10 5-14 4-9 13-4 11-7 17 2 10 6 1 14l-17 1-5 14z" fill="#273b32"/>
      <path d="m354 180 24-7 17 7v26l-26 8-15-10z" fill="#d9ab72"/>
      <path d="m355 181 15 7 25-8m-25 8v25m-5-35 15 7" fill="none"/>
      <path d="m341 182 1 21 24 1 5-4 3 5-6 6-30 1q-7-1-8-9l-2-14" fill="#c9966e"/>
    </g>
  </svg>
}
