import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useDB, actions, queue, type ActName, type Res } from './store';
import type { DB, Role, Session, Slot, User } from './types';
import { tr } from './lib/i18n';
import { placeById } from './data/places';

export type Page = { name: string; p: any; k: number };
type Toast = { id: number; text: string; bad?: boolean };
type Ctx = {
  slot: Slot; s: Session; me: User; role: Role; page: Page; stack: Page[]; toasts: Toast[];
  t: (s: string, v?: Record<string, string | number>) => string; place: (id: string) => string;
  go: (name: string, p?: any) => void; swap: (name: string, p?: any) => void; back: () => void; root: (name?: string, p?: any) => void;
  act: <K extends ActName>(name: K, ...a: Parameters<(typeof actions)[K]>) => Res; toast: (s: string, bad?: boolean) => void;
};
const C = createContext<Ctx>(null!);
export const usePhone = () => useContext(C);
export const useNow = (ms = 1000) => { const [n, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; };
let k = 0;
export function PhoneProvider({ slot, children }: { slot: Slot; children: any }) {
  const s = useDB(d => d.sessions[slot]), me = useDB(d => d.users.find(u => u.id === s.userId)) as User;
  const [stack, setStack] = useState<Page[]>([{ name: 'home', p: {}, k: 0 }]), [toasts, setToasts] = useState<Toast[]>([]);
  const main = slot === 'main', ref = useRef(stack); ref.current = stack;
  const pop = useCallback(() => setStack(x => (x.length > 1 ? x.slice(0, -1) : x[0].name === 'home' ? x : [{ name: 'home', p: {}, k: ++k }])), []);
  // The phone's own back button moves one screen back inside the app.
  useEffect(() => { if (!main) return; const f = () => pop(); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, [main, pop]);
  useEffect(() => { setStack([{ name: 'home', p: {}, k: ++k }]); }, [s.userId, s.role]);
  const toast = useCallback((text: string, bad?: boolean) => { const id = ++k; setToasts(x => [...x.slice(-1), { id, text, bad }]); setTimeout(() => setToasts(x => x.filter(y => y.id !== id)), 3600); }, []);
  const v = useMemo<Ctx>(() => {
    const t: Ctx['t'] = (x, y) => tr(s.lang, x, y);
    return {
      slot, s, me, role: s.role, page: stack[stack.length - 1], stack, toasts, t, toast, place: id => placeById[id]?.[s.lang] ?? id,
      go: (name, p = {}) => { if (main) history.pushState(null, ''); setStack(x => [...x, { name, p, k: ++k }]); },
      swap: (name, p = {}) => setStack(x => [...x.slice(0, -1), { name, p, k: ++k }]),
      back: () => { if (main && ref.current.length > 1 && history.state === null && history.length > 1) history.back(); else pop(); },
      root: (name = 'home', p = {}) => setStack([{ name, p, k: ++k }]),
      act: (name, ...a) => {
        if (s.offline) { queue(slot, name, a); const money = name === 'accept' || name === 'topup'; toast(t(money ? 'Waiting for network, not confirmed yet' : 'Saved on phone. Will send when network is back.')); return { ok: true, queued: true }; }
        const r = ((actions as any)[name](...a) ?? { ok: true }) as Res; if (!r.ok && r.err && r.err !== 'balance' && r.err !== 'new') toast(t(r.err), true); return r;
      },
    };
  }, [s, me, stack, toasts, slot]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export const useD = <T,>(f: (d: DB) => T) => useDB(f);
