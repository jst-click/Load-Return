import { Bell, Package, Truck, WifiOff } from 'lucide-react';
import { usePhone, useD } from '../phone';
import { kmNow, patchSession } from '../store';
import { Card, RoadStrip, Tag, GIcon } from '../ui/kit';
import { Wordmark } from '../ui/Logo';
import { goodsById } from '../data/catalogue';
import { rs } from '../lib/format';
import type { Booking } from '../types';

export const active = (b: Booking) => ['confirmed', 'reached', 'loaded', 'transit'].includes(b.status);
export const STATUS: Record<string, [string, string]> = { confirmed: ['amber', 'Confirmed'], reached: ['amber', 'Truck reached'], loaded: ['amber', 'Goods loaded'], transit: ['go', 'On the way'], delivered: ['go', 'Delivered'], cancelled: ['stop', 'Cancelled'] };
export function TopBar() {
  const p = usePhone(), { t } = p, n = useD(d => d.notifs.filter(n => n.userId === p.me.id && n.role === p.role && !n.read).length), o = p.role === 'owner';
  return <header className="flex shrink-0 items-center gap-2 px-4 py-3" style={{ background: 'var(--rh)' }}><Wordmark dark={o} onAmber={!o} className="h-7 min-w-0" />
    <button onClick={() => { patchSession(p.slot, { role: o ? 'sender' : 'owner' }); }} aria-label={t(o ? 'Switch to goods sender' : 'Switch to truck owner')} className={`ml-auto flex min-h-11 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-full px-3 text-sm font-bold ${o ? 'bg-white/12 text-white' : 'bg-navy/12 text-navy'}`}>{o ? <Truck size={19} /> : <Package size={19} />}{t(o ? 'Owner' : 'Sender')}</button>
    <button onClick={() => p.go('notifs')} aria-label={t('Messages') + ` ${n}`} className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--rhf)]"><Bell size={26} />{n > 0 && <span className="num absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-stop px-1 text-xs font-bold text-white">{n}</span>}</button></header>;
}
export const NetBar = () => { const p = usePhone(), n = useD(d => d.outbox.filter(o => o.slot === p.slot).length); return p.s.offline ? <div role="status" className="flex shrink-0 items-center justify-center gap-2 bg-[#33405C] px-3 py-1.5 text-[15px] font-bold text-white"><WifiOff size={17} />{p.t('No network')}{n > 0 && <> · {p.t('{n} waiting to send', { n })}</>}</div> : null; };
export function JobCard({ b }: { b: Booking }) {
  const p = usePhone(), { t } = p, u = useD(d => d.users.find(u => u.id === (p.me.id === b.ownerId ? b.senderId : b.ownerId)))!, tr = useD(d => d.trips.find(x => x.id === b.tripId))!, g = goodsById[b.need.goods], I = GIcon[g.icon], [tone, l] = STATUS[b.status];
  return <Card onClick={() => p.go('job', { id: b.id })}><div className="mb-2 flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--rw)] text-[var(--rt)]"><I size={27} /></span><div className="min-w-0 flex-1"><div className="disp truncate text-lg text-navy">{b.need.count} {t(g.unit)} · {t(g.name)}</div><div className="truncate text-mute">{u.name} · <span className="num">{rs(b.price)}</span></div></div><Tag tone={tone}>{t(l)}</Tag></div><RoadStrip from={tr.from} to={tr.to} a={b.need.pickup} b={b.need.drop} truck={b.status === 'transit' && tr.track ? kmNow(tr) : undefined} /></Card>;
}
