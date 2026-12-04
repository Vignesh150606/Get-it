import { Link } from 'react-router-dom'
import { SafetyCard } from './demo/Detail'
import { brand } from './config/brand'

export function Terms(){
  return <section className="desk wrap"><h1>Terms of use</h1>
    <article className="panel"><h2>Who can participate?</h2><p>Anyone can explore the fictional public demo. Real pickups are open to anyone signing in with a {brand.college.name} Google account (@{brand.college.domain}), and to addresses the coordinator lists. Student addresses stop working after 31 July, four years after joining, unless the coordinator lists them. Use only your own account.</p></article>
    <article className="panel"><h2>What you agree to</h2><p>Post eligible prepaid items, keep meeting points public and check that the rider permits collection by a volunteer. Volunteering is unpaid. To keep things fair, each person can post eight pickups a day (two marked as unable to go), accept eight, give back or let lapse three and hold two at a time. The requester stays responsible for their order and contacts the delivery provider if collection fails.</p><p>Use a match’s contact only to complete that pickup. Harassment, impersonation, payments and invented handovers may lead to blocking or removal of credit. Service counts record confirmed pickups and do not certify volunteer hours.</p></article>
    <article className="panel"><h2>Getting help</h2><p>Use Report a problem on an active pickup. For access, privacy or a closed case, contact the campus coordinator. The public demo simulates reports on this device.</p><Link className="back" to="/safety">Read pickup safety</Link></article></section>
}
export function Safety(){
  return <section className="desk wrap"><h1>Pickup safety</h1><article className="panel"><h2>Before you volunteer</h2><p>The public demo uses fictional orders. In an approved pilot, collect only permitted prepaid sealed food or low-value parcels. Skip medicines, valuables, restricted goods and orders needing payment, ID or a signature. Follow the delivery provider’s instructions.</p></article>
    <SafetyCard/><article className="panel"><h2>At the pickup point</h2><p>Meet the rider at the pickup point, usually the main gate. If they decline or have left, tell the requester. Mark Collected only when you have the item. Never photograph a parcel label or send an order number to a group.</p></article>
    <article className="panel"><h2>At the handover</h2><p>Meet at the agreed public spot. Confirm receipt only after the item reaches you. If the meeting feels unsafe, leave and contact campus support or a trusted adult. After collection, report a missed meeting so the coordinator can help track custody.</p></article></section>
}
