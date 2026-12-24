import { FastForward, Package, RotateCcw, Truck, Wifi, WifiOff } from 'lucide-react';
import { useDB, goOnline, jumpToDrop, mutate, patchSession, resetDemo, setSpeed } from './store';
import type { Slot } from './types';
const Toggle = ({ on, set, label, hint }: any) => <button role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-14 w-full items-center justify-between gap-3 text-left"><span><b className="block">{label}</b><span className="text-sm opacity-75">{hint}</span></span><span className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? 'bg-go' : 'bg-[#8793AE]'}`}><i className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${on ? 'left-7' : 'left-1'}`} /></span></button>;
export const SPEEDS = [1, 10, 30, 200];
/** Presenter's controls. Shown beside the phone on a laptop and inside "Me" on a real phone. */
export function DemoControls({ slot }: { slot: Slot }) {
  const d = useDB(), s = d.sessions[slot], live = d.bookings.filter(b => b.status === 'transit'), cur = live.find(b => b.ownerId === s.userId || b.senderId === s.userId) ?? (d.mode === 'duo' ? live[0] : undefined), b = 'min-h-12 rounded-xl border-2 border-current/25 px-3 font-bold disabled:opacity-40';
  const persona = (id: string, role: 'owner' | 'sender') => patchSession('main', { userId: id, role, intro: true });
  return <div className="space-y-4">
    {d.mode === 'single' && <div><b className="mb-2 block">Sign in as</b><div className="grid grid-cols-2 gap-2">{([['u1', 'owner', 'Truck owner', Truck], ['u2', 'sender', 'Goods sender', Package]] as const).map(([id, r, l, I]) => <button key={id} disabled={d.users.find(u => u.id === id)?.deleted} aria-pressed={s.userId === id} onClick={() => persona(id, r)} className={`${b} flex items-center justify-center gap-2 ${s.userId === id ? 'amberfill !border-transparent !text-navy' : ''}`}><I size={20} />{l}</button>)}</div></div>}
    <div><b className="mb-2 block">Truck speed on the map</b><div className="grid grid-cols-4 gap-2">{SPEEDS.map(n => <button key={n} aria-pressed={d.speed === n} onClick={() => setSpeed(n)} className={`${b} num ${d.speed === n ? 'amberfill !border-transparent !text-navy' : ''}`}>{n}x</button>)}</div></div>
    <button disabled={!cur} onClick={() => cur && jumpToDrop(cur.id)} className={`${b} flex w-full items-center justify-center gap-2`}><FastForward size={20} />Move truck near the drop</button>
    {d.mode === 'single' && <Toggle on={d.autopilot} set={(v: boolean) => mutate(x => { x.autopilot = v; })} label="Other person replies by itself" hint="Turn off to play both sides yourself" />}
    {(d.mode === 'duo' ? (['left', 'right'] as Slot[]) : [slot]).map(q => <button key={q} onClick={() => (d.sessions[q].offline ? goOnline(q) : patchSession(q, { offline: true }))} className={`${b} flex w-full items-center justify-center gap-2 ${d.sessions[q].offline ? '!border-transparent bg-stop !text-white' : ''}`}>{d.sessions[q].offline ? <WifiOff size={20} /> : <Wifi size={20} />}{d.mode === 'duo' ? (q === 'left' ? 'Owner: ' : 'Sender: ') : ''}{d.sessions[q].offline ? 'No network. Tap to connect' : 'Switch off network'}</button>)}
    <button onClick={() => { if (confirm('Clear everything done in this demo and start again?')) resetDemo(); }} className={`${b} flex w-full items-center justify-center gap-2`}><RotateCcw size={20} />Reset demo</button>
  </div>;
}
