import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, IndianRupee, Lock, MessageCircle, MessageSquareText, Monitor, Smartphone, Truck, User, Search } from 'lucide-react';
import { PhoneProvider, usePhone, useD } from './phone';
import { useDB, mutate } from './store';
import { Auth, Splash } from './screens/auth';
import { AddVehicle, Earnings, MyTrip, OwnerHome, Posted, PostTrip, Stops, Trips, Vehicles } from './screens/owner';
import { Results, SenderHome, SendFlow, TripDetail } from './screens/sender';
import { Agree, ChatRoom, Chats, Confirmed, OfferForm } from './screens/chat';
import { Job, Rate, TrackScreen } from './screens/job';
import { Help, Me, Notifs, TopUp, Wallet } from './screens/me';
import { JobCard, NetBar, active } from './screens/shared';
import { Body, Empty, Header, Btn } from './ui/kit';
import { DemoControls } from './demo';
import { Logo } from './ui/Logo';
import type { Slot } from './types';
const Admin = lazy(() => import('./admin/Admin'));

const HomeS = () => (usePhone().role === 'owner' ? <OwnerHome /> : <SenderHome />);
const Jobs = () => { const p = usePhone(), all = useD(d => d.bookings); return <JobsList list={all.filter(b => b.senderId === p.me.id).reverse()} />; };
function JobsList({ list }: any) { const p = usePhone(), { t } = p, a = list.filter(active), b = list.filter((x: any) => !active(x)); return <><Header back={false} title={t('My goods')} /><Body>{!list.length && <Empty art={<Truck size={60} className="text-line" />} title={t('Nothing sent yet')} text={t('Find a truck for your goods.')}><Btn icon={Search} onClick={() => p.go('send')}>{t('Find trucks')}</Btn></Empty>}<div className="space-y-3">{[...a, ...b].map((x: any) => <JobCard key={x.id} b={x} />)}</div></Body></>; }
const PAGES: Record<string, any> = { home: HomeS, trips: Trips, goods: Jobs, chats: Chats, wallet: Wallet, me: Me, post: PostTrip, posted: Posted, myTrip: MyTrip, stops: Stops, earnings: Earnings, vehicles: Vehicles, addVehicle: AddVehicle, send: SendFlow, results: Results, trip: TripDetail, chat: ChatRoom, offer: OfferForm, agree: Agree, confirmed: Confirmed, job: Job, track: TrackScreen, rate: Rate, topup: TopUp, notifs: Notifs, help: Help };
const TABS = ['home', 'trips', 'goods', 'chats', 'wallet', 'me'];

function Tabs() {
  const p = usePhone(), { t, me, role } = p, un = useD(d => d.chats.filter(c => (role === 'owner' ? c.ownerId : c.senderId) === me.id && c.msgs.some(m => m.by !== me.id && m.at > (c.read[me.id] ?? 0))).length);
  return <nav className="grid shrink-0 grid-cols-5 border-t border-line bg-white pb-1">{[['home', Home, 'Home'], role === 'owner' ? ['trips', Truck, 'Trips'] : ['goods', Truck, 'My goods'], ['chats', MessageCircle, 'Chats'], ['wallet', IndianRupee, 'Balance'], ['me', User, 'Me']].map(([k, I, l]: any) => { const on = p.page.name === k; return <button key={k} aria-current={on ? 'page' : undefined} onClick={() => p.root(k)} className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-bold ${on ? 'text-[var(--rt)]' : 'text-mute'}`}><span className={`grid h-8 w-14 place-items-center rounded-full ${on ? 'bg-[var(--rw)]' : ''}`}><I size={25} strokeWidth={on ? 2.6 : 2} /></span>{t(l)}{k === 'chats' && un > 0 && <span className="num absolute right-3 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-stop px-1 text-xs text-white">{un}</span>}</button>; })}</nav>;
}
/** Slides in new messages the way a phone does. */
function Banner() {
  const p = usePhone(), list = useD(d => d.notifs), start = useRef(Date.now()), n = list.find(n => n.userId === p.me.id && n.role === p.role && !n.read && n.at > start.current), [hide, setHide] = useState('');
  useEffect(() => { if (!n) return; const i = setTimeout(() => setHide(n.id), 4500); return () => clearTimeout(i); }, [n?.id]);
  const here = !!n?.go && p.page.name === n.go[0] && p.page.p.id === n.go[1]?.id; useEffect(() => { if (here) setHide(n!.id); }, [here, n?.id]);
  const on = n && n.id !== hide && !here;
  return <AnimatePresence>{on && <motion.button key={n.id} initial={{ y: -110 }} animate={{ y: 0 }} exit={{ y: -110 }} transition={{ type: 'spring', damping: 24, stiffness: 260 }} onClick={() => { setHide(n.id); n.go && p.go(n.go[0], n.go[1]); }} className="absolute inset-x-3 top-3 z-30 flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-[0_8px_30px_#0a1f4850]"><Logo mark className="w-12 shrink-0" /><span className="flex-1 font-bold leading-snug text-navy">{p.t(n.key, Object.fromEntries(Object.entries(n.vars ?? {}).map(([k, v]) => [k, p.t(v)])))}</span></motion.button>}</AnimatePresence>;
}
class Guard extends Component<{ children: any; reset: () => void }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center"><b className="text-xl">This screen did not open.</b><button className="min-h-14 rounded-2xl bg-navy px-6 text-lg font-bold text-white" onClick={() => { this.setState({ bad: false }); this.props.reset(); }}>Go home</button></div> : this.props.children; } }
function Screens() {
  const p = usePhone(), P = PAGES[p.page.name] ?? HomeS;
  if (!p.me || p.me.deleted) return <Auth />;
  return <><NetBar /><Guard key={p.page.k} reset={() => p.root()}><motion.main initial={TABS.includes(p.page.name) ? false : { x: 36, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: .18, ease: 'easeOut' }} className="flex min-h-0 flex-1 flex-col"><P {...p.page.p} /></motion.main></Guard>{TABS.includes(p.page.name) && <Tabs />}<Banner /></>;
}
function Toasts() { const p = usePhone(); return <div aria-live="polite" className="pointer-events-none absolute inset-x-4 bottom-24 z-50 flex flex-col gap-2"><AnimatePresence>{p.toasts.map(x => <motion.div key={x.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`rounded-2xl px-4 py-3 text-center font-bold text-white shadow-lg ${x.bad ? 'bg-stop' : 'bg-[#1C2943]'}`}>{x.text}</motion.div>)}</AnimatePresence></div>; }
function RoleShell({ children }: any) { const p = usePhone(); return <div data-phone lang={p.s.lang} className={`role-${p.role} relative flex h-full flex-col overflow-hidden bg-mist text-ink`}>{children}</div>; }
let seen = false;
function Phone({ slot, splash }: { slot: Slot; splash?: boolean }) {
  const [sp, set] = useState(!!splash && !seen);
  return <PhoneProvider slot={slot}><RoleShell><Screens /><Toasts /><AnimatePresence>{sp && <Splash key="sp" done={() => { seen = true; set(false); }} />}</AnimatePresence></RoleShell></PhoneProvider>;
}
const Frame = ({ children, label }: any) => <div className="flex flex-col items-center gap-3">{label && <div className="font-bold text-white">{label}</div>}<div className="rounded-[46px] bg-[#050E22] p-[10px] shadow-[0_30px_80px_#0009] ring-1 ring-white/15"><div className="h-[min(800px,calc(100dvh-112px))] w-[380px] overflow-hidden rounded-[36px] bg-mist">{children}</div></div></div>;
function SmsPanel() { const sms = useD(d => d.sms); if (!sms.length) return null; return <div className="mt-5 rounded-2xl bg-white/8 p-4"><div className="mb-1.5 flex items-center gap-2 font-bold text-amber"><MessageSquareText size={20} />SMS to receiver</div><p className="num text-sm text-[#B9C6E2]">+91 {sms[0].to}</p><p className="mt-1 leading-snug">{sms[0].text}</p></div>; }
function useWide() { const q = '(min-width: 900px) and (min-height: 480px)', [w, set] = useState(matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; }
function Stage() {
  const mode = useDB(d => d.mode), wide = useWide();
  if (!wide) return <div className="fixed inset-0"><Phone slot="main" splash /></div>;
  return <div className="flex min-h-full bg-navy text-white"><aside className="scroll flex h-dvh w-[320px] shrink-0 flex-col bg-navy3 p-6"><Logo dark className="w-full shrink-0" /><div className="mb-5 mt-6 grid shrink-0 grid-cols-2 gap-1 rounded-2xl bg-black/25 p-1">{([['single', Smartphone, 'One phone'], ['duo', Monitor, 'Two phones']] as const).map(([k, I, l]) => <button key={k} aria-pressed={mode === k} onClick={() => mutate(d => { d.mode = k; })} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-bold ${mode === k ? 'amberfill text-navy' : ''}`}><I size={20} />{l}</button>)}</div><DemoControls slot="main" /><SmsPanel /><a href="#/admin" className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white font-bold text-navy"><Monitor size={20} />Open admin website</a></aside>
    <div className="flex h-dvh flex-1 items-center justify-center gap-10 overflow-x-auto px-6">{mode === 'single' ? <Frame><Phone key="main" slot="main" splash /></Frame> : <><Frame label="Truck owner"><Phone key="left" slot="left" /></Frame><Frame label="Goods sender"><Phone key="right" slot="right" /></Frame></>}</div></div>;
}
const PIN = import.meta.env.VITE_DEMO_PIN ?? '2026';
function Pin({ ok }: { ok: () => void }) {
  const [v, set] = useState(''), [bad, setBad] = useState(false);
  return <div className="flex min-h-full flex-col items-center justify-center bg-navy p-6 text-white"><Logo dark className="w-64" /><Lock className="mt-10 text-amber" size={34} /><h1 className="disp mt-3 text-2xl">Enter demo PIN</h1><input autoFocus aria-label="Demo PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={PIN.length} value={v} onChange={e => { const x = e.target.value.replace(/\D/g, ''); set(x); setBad(false); if (x.length === PIN.length) { if (x === PIN) { try { localStorage.setItem('rl-pin', PIN); } catch { /* private mode */ } ok(); } else { setBad(true); set(''); } } }} className="num mt-5 h-20 w-64 rounded-2xl bg-white text-center text-4xl font-bold tracking-[.4em] text-navy" /><p role="alert" className="mt-3 h-6 font-bold text-amber">{bad ? 'Wrong PIN. Try again.' : ''}</p></div>;
}
export default function App() {
  const [open, setOpen] = useState(!PIN || localStorage.getItem('rl-pin') === PIN), [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (!open) return <Pin ok={() => setOpen(true)} />;
  return hash.startsWith('#/admin') ? <Suspense fallback={<p className="p-10">Loading…</p>}><Admin /></Suspense> : <Stage />;
}
