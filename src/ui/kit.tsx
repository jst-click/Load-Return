import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, Camera, Check, FileCheck2, Minus, Phone, Plus, Search, ShieldCheck, Star, Volume2, VolumeX, X, Wheat, Carrot, Nut, BrickWall, Package, Cylinder, Cog, Armchair, Shirt } from 'lucide-react';
import { usePhone, useD } from '../phone';
import { hush, speak } from '../lib/speech';
import { shrink } from '../lib/img';
import { PLACES } from '../data/places';
import { getRoute, project, townsOn } from '../lib/geo';
import type { User, Vehicle as TV } from '../types';

export const GIcon = { Wheat, Carrot, Nut, BrickWall, Package, Cylinder, Cog, Armchair, Shirt } as Record<string, any>;
export function Btn({ children, kind = 'main', icon: I, className = '', ...r }: any) {
  const st = { main: 'text-[var(--rpf)] shadow-[0_3px_0_#0a1f4826]', soft: 'bg-[var(--rw)] text-[var(--rt)]', line: 'bg-white text-navy border-2 border-line', go: 'bg-go text-white', stop: 'bg-stop text-white', stopline: 'bg-white text-stop border-2 border-stop/30' }[kind as string];
  return <button {...r} style={kind === 'main' ? { background: 'var(--rp)', ...r.style } : r.style} className={`flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl px-4 text-center text-lg font-bold leading-tight transition active:scale-[.98] disabled:opacity-40 ${st} ${className}`}>{I && <I size={23} strokeWidth={2.4} className="shrink-0" />}{children}</button>;
}
export function Header({ title, sub, right, back = true, children }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; back?: boolean; children?: ReactNode }) {
  const p = usePhone();
  return <header className="shrink-0 px-3 pb-3 pt-3 text-[var(--rhf)]" style={{ background: 'var(--rh)' }}>
    <div className="flex min-h-12 items-center gap-1">
      {back && <button onClick={p.back} aria-label={p.t('Back')} className="-ml-1 grid h-12 w-12 shrink-0 place-items-center rounded-full active:bg-black/10"><ArrowLeft size={27} strokeWidth={2.5} /></button>}
      <div className={`min-w-0 flex-1 ${back ? '' : 'pl-2'}`}><h1 className="disp truncate text-[21px]">{title}</h1>{sub && <div className="truncate text-[15px] font-medium text-[var(--rhs)]">{sub}</div>}</div>{right}
    </div>{children}</header>;
}
export const Body = ({ children, className = '' }: any) => <div className={`scroll min-h-0 flex-1 px-4 py-4 ${className}`}>{children}</div>;
export const Foot = ({ children }: any) => <div className="flex shrink-0 gap-2.5 border-t border-line bg-white px-4 pb-4 pt-3">{children}</div>;
export const Card = ({ children, className = '', onClick }: any) => onClick
  ? <button onClick={onClick} className={`block w-full rounded-2xl border border-line bg-white p-4 text-left transition active:scale-[.99] ${className}`}>{children}</button>
  : <div className={`rounded-2xl border border-line bg-white p-4 ${className}`}>{children}</div>;
export const H = ({ children, right }: any) => <div className="mb-2.5 mt-6 flex items-end justify-between gap-3 first:mt-0"><h2 className="disp text-lg text-navy">{children}</h2>{right}</div>;
export const Chip = ({ on, children, onClick, icon: I }: any) => <button aria-pressed={!!on} onClick={onClick} className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 px-3.5 text-base font-semibold transition ${on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink'}`}>{I ? <I size={18} /> : on ? <Check size={18} strokeWidth={3} /> : null}{children}</button>;
export const Tag = ({ tone = 'mist', children, icon: I }: any) => <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-bold ${{ mist: 'bg-mist text-mute', go: 'bg-gowash text-go', stop: 'bg-stopwash text-stop', amber: 'bg-amberwash text-amberink', navy: 'bg-navy text-white' }[tone as string]}`}>{I && <I size={15} strokeWidth={2.5} />}{children}</span>;
export function Stepper({ value, onChange, step = 1, min = 0, max = 1e9, show, label }: { value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number; show?: (n: number) => ReactNode; label: string }) {
  const { t } = usePhone(), b = 'grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--rw)] text-[var(--rt)] active:scale-95 disabled:opacity-35', fix = (n: number) => +Math.max(min, Math.min(max, n)).toFixed(2);
  return <div className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2" role="group" aria-label={label}><button className={b} aria-label={t('Less')} disabled={value <= min} onClick={() => onChange(fix(value - step))}><Minus size={27} strokeWidth={3} /></button><div className="disp num flex-1 text-center text-2xl text-navy" aria-live="polite">{show ? show(value) : value}</div><button className={b} aria-label={t('More')} disabled={value >= max} onClick={() => onChange(fix(value + step))}><Plus size={27} strokeWidth={3} /></button></div>;
}
export const Field = ({ label, children, hint }: any) => <label className="block"><span className="mb-1.5 block text-base font-bold text-navy">{label}</span>{children}{hint && <span className="mt-1 block text-sm text-mute">{hint}</span>}</label>;
export const Input = ({ className = '', ...r }: any) => <input {...r} className={`h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-lg font-semibold text-ink placeholder:font-medium placeholder:text-[#76819A] ${className}`} />;
/** Sheets open inside the phone, not over the whole page. */
export function Sheet({ open, onClose, title, children, tall }: any) {
  const p = usePhone(), a = useRef<HTMLSpanElement>(null), [host, setHost] = useState<Element | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => setHost(a.current?.closest('[data-phone]') ?? null), []);
  useEffect(() => { if (!open) return; const was = document.activeElement as HTMLElement; box.current?.focus(); const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => { removeEventListener('keydown', f); was?.focus?.(); }; }, [open]);
  return <><span ref={a} hidden />{host && createPortal(<AnimatePresence>{open && <motion.div key="s" className="absolute inset-0 z-40 flex flex-col justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .16 }}>
    <div className="absolute inset-0 bg-navy/60" onClick={onClose} />
    <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'tween', duration: .24, ease: [.2, .8, .2, 1] }} className={`relative flex max-h-[90%] flex-col rounded-t-3xl bg-white outline-none ${tall ? 'h-[90%]' : ''}`}>
      <div className="flex shrink-0 items-center justify-between gap-3 py-3 pl-5 pr-3"><h2 className="disp text-xl text-navy">{title}</h2><button onClick={onClose} aria-label={p.t('Close')} className="grid h-12 w-12 place-items-center rounded-full bg-mist text-navy"><X size={24} strokeWidth={2.5} /></button></div>
      <div className="scroll min-h-0 flex-1 px-5 pb-6">{children}</div></motion.div></motion.div>}</AnimatePresence>, host)}</>;
}
export function ReadAloud({ text, light }: { text: string; light?: boolean }) {
  const p = usePhone(), [on, set] = useState(false); useEffect(() => () => hush(), []);
  return <button aria-label={p.t('Read aloud')} onClick={e => { e.stopPropagation(); if (on) { hush(); set(false); return; } if (speak(text, p.s.lang, () => set(false))) set(true); else p.toast(p.t('This phone has no voice for your language.'), true); }} className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${light ? 'bg-black/10' : 'bg-[var(--rw)] text-[var(--rt)]'}`}>{on ? <VolumeX size={24} /> : <Volume2 size={24} />}</button>;
}
export const Avatar = ({ u, size = 46 }: { u: User; size?: number }) => { const c = ['#2456C7', '#0E7A4B', '#A8421F', '#6B3FA0', '#0B6E7F', '#8A5200'][(u.name.charCodeAt(0) + u.name.length) % 6]; return <span className="grid shrink-0 place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, background: c, fontSize: size * .38 }} aria-hidden>{u.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>; };
export const Stars = ({ u }: { u: User }) => { const { t } = usePhone(); return u.jobs >= 3 && u.rating ? <span className="num inline-flex items-center gap-1 font-bold text-ink"><Star size={16} className="fill-amber text-amber2" />{u.rating}<span className="font-medium text-mute">({t('{n} jobs', { n: u.jobs })})</span></span> : <Tag>{t('New')}</Tag>; };
export function Badges({ u, v }: { u: User; v?: TV }) {
  const { t } = usePhone();
  return <div className="flex flex-wrap gap-1.5">{v && <Tag tone="go" icon={BadgeCheck}>{t('Vehicle checked')}</Tag>}{v && v.docs.rc.status === 'ok' && v.docs.ins.status === 'ok' && <Tag tone="go" icon={FileCheck2}>{t('Papers checked')}</Tag>}{u.trusted && <Tag tone="amber" icon={ShieldCheck}>{t('Trusted driver')}</Tag>}{u.gst && <Tag tone="navy" icon={Building2}>{t('GST business')}</Tag>}</div>;
}
/** The road itself: the truck's full route with your part of it highlighted. */
export function RoadStrip({ from, to, a, b, truck }: { from: string; to: string; a?: string; b?: string; truck?: number }) {
  const { place } = usePhone(), r = getRoute(from, to); if (!r) return null;
  const pos = (id: string) => { if (id === from) return 0; if (id === to) return 1; const q = PLACES.find(p => p.id === id)!; return Math.max(0, Math.min(1, project(r, q.lat, q.lng).at / r.km)); };
  const x = a ? pos(a) : 0, y = b ? pos(b) : 1, mid = a || b ? [] : townsOn(from, to).filter((_, i, l) => l.length < 3 || i === Math.floor(l.length / 2));
  return <div className="py-1"><div className="relative mx-2 h-7">
    <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-[#B9C3D9]" /><div className="amberfill absolute top-1/2 h-3 -translate-y-1/2 rounded-full" style={{ left: `${x * 100}%`, right: `${(1 - y) * 100}%` }} />
    <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-white/90" />
    {mid.map(m => <span key={m.p.id} className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy/60" style={{ left: `${(m.at / r.km) * 100}%` }} />)}
    {[x, y].map((q, i) => <span key={i} className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 bg-white ${i ? 'border-stop' : 'border-go'}`} style={{ left: `${q * 100}%` }} />)}
    {truck !== undefined && <span className="absolute top-1/2 z-10 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-navy shadow" style={{ left: `${Math.min(1, truck / r.km) * 100}%` }} />}
  </div><div className="flex justify-between gap-4 text-[15px] font-bold leading-tight text-navy"><span>{place(a ?? from)}</span><span className="text-right">{place(b ?? to)}</span></div></div>;
}
export const Way = ({ from, to, className = '' }: any) => { const { place } = usePhone(); return <span className={`inline-flex min-w-0 flex-wrap items-center gap-x-1.5 ${className}`}>{place(from)}<ArrowRight size={18} strokeWidth={3} className="shrink-0 opacity-60" />{place(to)}</span>; };
export function PlacePicker({ open, onClose, onPick, cities, title, near }: { open: boolean; onClose: () => void; onPick: (id: string) => void; cities?: boolean; title: string; near?: string }) {
  const { t, s } = usePhone(), [q, setQ] = useState(''); useEffect(() => { if (open) setQ(''); }, [open]);
  const list = PLACES.filter(p => (!cities || p.city) && p.id !== near && (!q || [p.en, p.kn, p.hi].some(n => n.toLowerCase().includes(q.toLowerCase()))));
  return <Sheet open={open} onClose={onClose} title={title} tall><div className="sticky top-0 z-10 bg-white pb-3"><div className="relative"><Search className="absolute left-4 top-4 text-mute" size={22} /><Input value={q} onChange={(e: any) => setQ(e.target.value)} placeholder={t('Search place')} aria-label={t('Search place')} className="pl-12" /></div></div>
    <div className="grid grid-cols-2 gap-2">{list.map(p => <button key={p.id} onClick={() => { onPick(p.id); onClose(); }} className="min-h-16 rounded-2xl border-2 border-line px-3.5 py-2 text-left active:border-navy"><span className="block text-lg font-bold leading-tight text-navy">{p[s.lang]}</span>{s.lang !== 'en' && <span className="text-sm text-mute">{p.en}</span>}</button>)}</div>{!list.length && <p className="py-8 text-center text-mute">{t('No such place in this demo. Try a nearby town.')}</p>}</Sheet>;
}
export function PhotoPick({ value, onChange, label, sample }: { value?: string; onChange: (s?: string) => void; label: string; sample: () => string }) {
  const p = usePhone(), f = useRef<HTMLInputElement>(null);
  return <div className="rounded-2xl border-2 border-dashed border-line bg-white p-3"><input ref={f} type="file" accept="image/*" capture="environment" hidden onChange={async e => { const x = e.target.files?.[0]; if (x) try { onChange(await shrink(x)); } catch { p.toast(p.t('Photo did not open. Try another one.'), true); } e.target.value = ''; }} />
    {value ? <div className="flex items-center gap-3"><img src={value} alt={label} className="h-20 w-28 rounded-xl object-cover" /><div className="flex-1 font-bold text-go"><Check className="inline" size={20} strokeWidth={3} /> {label}</div><button aria-label={p.t('Remove')} onClick={() => onChange(undefined)} className="grid h-12 w-12 place-items-center rounded-full bg-mist"><X size={22} /></button></div>
      : <div className="flex items-center gap-2"><button onClick={() => f.current!.click()} className="flex min-h-14 flex-1 items-center gap-3 rounded-xl px-2 text-left font-bold text-navy"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--rw)] text-[var(--rt)]"><Camera size={26} /></span>{label}</button><button onClick={() => onChange(sample())} className="min-h-12 rounded-xl px-3 text-sm font-bold text-[#2456C7] underline underline-offset-4">{p.t('Use sample')}</button></div>}</div>;
}
export const Empty = ({ art, title, text, children }: any) => <div className="flex flex-col items-center px-4 py-10 text-center">{art}<h2 className="disp mt-5 text-xl text-navy">{title}</h2><p className="mt-1.5 max-w-[17rem] text-base text-mute">{text}</p>{children && <div className="mt-5 w-full">{children}</div>}</div>;
export const CallBtn = ({ phone, label }: any) => <a href={`tel:+91${phone}`} className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-go px-4 text-lg font-bold text-white"><Phone size={22} />{label}</a>;
export const Row = ({ k, v }: any) => <div className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0"><span className="text-mute">{k}</span><span className="num text-right font-bold text-ink">{v}</span></div>;
export function CodeInput({ value, onChange, n = 4, label }: any) { return <input inputMode="numeric" autoComplete="one-time-code" aria-label={label} value={value} maxLength={n} onChange={e => onChange(e.target.value.replace(/\D/g, ''))} placeholder={'•'.repeat(n)} className="num h-20 w-full rounded-2xl border-2 border-line bg-white text-center text-4xl font-bold tracking-[.45em] text-navy placeholder:text-line" />; }
export const useUser = (id: string) => useD(d => d.users.find(u => u.id === id)!);
