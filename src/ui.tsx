// Shared pieces for the live app and the demo. Icons are drawn here so the project needs no icon library.
import type { Card } from './domain/adapter'
import { mainGate, placeGroups, type Status } from './domain/rules'
import { date, names, time } from './demo/model'

const paths = {
  home: 'M4 11l8-7 8 7M6 10v10h4v-6h4v6h4V10',
  board: 'M4 5h16M4 12h16M4 19h10',
  requests: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  fetches: 'M13 5.5a1.5 1.5 0 1 0 0-.01M11 21l2-6-3-3 2-4 3 3 3 1M8 13l1-4 3-1M13 15l3 6',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4.2 4-6 8-6s7 1.8 8 6',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 1.5 4 4 4M16 6h4c0 3-1.5 4-4 4M12 13v4M8 21h8M9.5 17h5',
  shield: 'M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.500-8-5-8-10V6zM9 12l2 2 4-4',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M20 12a8 8 0 1 1-2.4-5.700M20 4v4.5h-4.5',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4c0 1-1 2-2 2C10 20.500 3.500 14 3 6c0-1 1-2 2-2z',
  check: 'M5 12.5l4.500 4.500L19 7.500',
  meal: 'M4 13h16a8 8 0 0 1-16 0zM3 21h18M8 9c-1-1.5 1-2.500 0-4M12 9c-1-1.5 1-2.500 0-4M16 9c-1-1.5 1-2.500 0-4',
  snack: 'M6 9h12l-1.500 12h-9zM5 9h14M9 9l1-6M14 9l2-5',
  parcel: 'M4 7h16v13H4zM4 11h16M10 7v8l2-1.500 2 1.500V7',
} as const

export type IconName = keyof typeof paths

export function Icon({ name, size = 22 }: { name: IconName, size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>
}

const itemIcons: Record<string, IconName> = { 'Sealed meal': 'meal', 'Snack box': 'snack', 'Small parcel': 'parcel' }

export function ItemBadge({ item }: { item: string }) {
  return <span className="itemBadge" data-item={itemIcons[item]}><Icon name={itemIcons[item] ?? 'parcel'} size={24} /></span>
}

export function StatusChip({ status, live = false }: { status: Status, live?: boolean }) {
  return <span className={'chip s-' + status} role={live ? 'status' : undefined}><span className="sr-only">Pickup status: </span>{names[status]}</span>
}

export function Route({ from = mainGate, point }: { from?: string, point: string }) {
  return <span className="route"><span className="from">{from}</span><span className="path" aria-hidden="true" /><span className="sr-only"> to </span><span className="to">{point}</span></span>
}

export const when = (t: { startsAt: number, endsAt: number }) => date(t.startsAt) + ', ' + time(t.startsAt) + ' to ' + time(t.endsAt)

export function PlaceSelect({ label, name, initial }: { label: string, name: string, initial: string }) {
  return <label>{label}<select name={name} defaultValue={initial}>{placeGroups.map(([group, places]) =>
    <optgroup key={group} label={group}>{places.map(place => <option key={place}>{place}</option>)}</optgroup>)}</select></label>
}

export function PickupSummary({ t }: { t: Card }) {
  return <>
    <span className="cardTop"><ItemBadge item={t.item} /><span className="cardTitle"><h2>{t.item}</h2><small>{when(t)}</small></span><StatusChip status={t.status} /></span>
    <Route from={t.source} point={t.point} />
    {t.priority && <span className="priority">Can’t go to the gate themselves</span>}
  </>
}

const stages: [Status, string][] = [['open', 'Posted'], ['accepted', 'Accepted'], ['collected', 'Collected'], ['handed_over', 'Handed over'], ['completed', 'Confirmed']]

export function Track({ status }: { status: Status }) {
  const at = stages.findIndex(([s]) => s === (status === 'unconfirmed' ? 'handed_over' : status))
  if (at < 0) return null
  return <ol className="track" aria-label="Progress">{stages.map(([s, label], i) =>
    <li key={s} className={i < at || status === 'completed' ? 'done' : i === at ? 'now' : undefined} aria-current={i === at ? 'step' : undefined}>
      <span className="dot">{(i < at || status === 'completed') && <Icon name="check" size={14} />}</span><span>{label}</span>
    </li>)}</ol>
}

export function Empty({ title, children }: { title: string, children: React.ReactNode }) {
  return <div className="empty"><span className="emptyArt" aria-hidden="true"><Icon name="requests" size={30} /></span><h2>{title}</h2>{children}</div>
}

export const initial = (name: string) => (name.trim()[0] ?? '?').toUpperCase()
