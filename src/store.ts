import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist, createJSONStorage } from 'zustand/middleware';
import { seed } from './data/seed';
import { goodsById } from './data/catalogue';
import { getRoute, matchRoad, pointAt, nearestPlace } from './lib/geo';
import { mask } from './lib/format';
import type { DB, Role, Slot, Need, Offer, Booking, Notif, Trip, Doc, Vehicle, Settings, Chat, Entry, Msg } from './types';

const KEY = 'return-load-v1';
const safe = { getItem: (k: string) => localStorage.getItem(k), removeItem: (k: string) => localStorage.removeItem(k), setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { console.warn('Browser storage is full; latest change not saved'); } } };
export const useDB = create<DB>()(persist(immer(() => seed()), { name: KEY, version: 1, storage: createJSONStorage(() => safe) }));
const set = useDB.setState, get = useDB.getState;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const code = () => String(1000 + Math.floor(Math.random() * 9000));
export const AVG = 42; // km/h, loaded truck
export type Res = { ok: boolean; err?: string; id?: string; queued?: boolean };
const no = (err: string): Res => ({ ok: false, err });
const yes = (id?: string): Res => ({ ok: true, id });
const find = <T extends { id: string }>(l: T[], id: string) => l.find(x => x.id === id)!;

/* ---------- reading helpers ---------- */
export const kmNow = (t: Trip, speed = get().speed, now = Date.now()) => {
  const r = getRoute(t.from, t.to); if (!t.track || !r) return 0;
  return Math.min(r.km, t.track.km + (t.track.paused ? 0 : ((now - t.track.at) / 3600e3) * AVG * speed));
};
export const balanceOf = (d: DB, id: string) => { const b = d.balances[id] ?? { paid: 0, free: 0 }; return { ...b, total: b.paid + b.free }; };
export const lastOffer = (c: Chat): Offer | undefined => [...c.msgs].reverse().find(m => m.kind === 'offer')?.offer;
export const quartersFor = (ton: number, cap: number) => Math.max(1, Math.min(4, Math.ceil((ton / cap) * 4 - 0.05)));
export const usualFare = (d: DB, type: string, km: number, q: number) => Math.round((find(d.catalogue, type).rate * km * (q / 4) * 0.72) / 5000) * 5000;
export const tripValid = (d: DB, t: Trip) => { const v = find(d.vehicles, t.vehicleId), o = find(d.users, t.ownerId); return !!v && v.fitness > Date.now() && v.insurance > Date.now() - 7 * 864e5 && !o.suspended && !o.deleted; };

export type Hit = { trip: Trip; m: NonNullable<ReturnType<typeof matchRoad>>; fit: 'fits' | 'tight' | 'no'; q: number; fare: number; eta: number };
export function searchTrips(d: DB, n: Need, me: string): Hit[] {
  const mine = find(d.users, me);
  return d.trips.flatMap(trip => {
    if ((trip.status !== 'open' && trip.status !== 'live') || trip.ownerId === me || trip.free < 1 || !tripValid(d, trip)) return [];
    if (mine?.blocked.includes(trip.ownerId) || find(d.users, trip.ownerId).blocked.includes(me)) return [];
    const m = matchRoad(trip.from, trip.to, n.pickup, n.drop, d.settings.corridor); if (!m) return [];
    // Trucks already on the road only count if the pickup is still ahead of them.
    if (trip.status === 'live' && kmNow(trip, d.speed) > m.pickAt - 3) return [];
    const c = find(d.catalogue, find(d.vehicles, trip.vehicleId).type);
    const q = c.wholeOnly ? 4 : quartersFor(n.ton, c.ton), cap = (c.ton * trip.free) / 4;
    const fit = q > trip.free || n.ton > cap ? 'no' : n.ton > cap * 0.85 ? 'tight' : 'fits';
    const share = (q / trip.quarters) * (0.35 + 0.65 * (m.km / m.route.km));
    const eta = trip.status === 'live' ? Date.now() + ((m.pickAt - kmNow(trip, d.speed)) / AVG) * 3600e3 : trip.depart + m.etaMin * 60e3;
    return [{ trip, m, fit, q, fare: Math.max(20000, Math.round((trip.price * share) / 5000) * 5000), eta } as Hit];
  }).sort((a, b) => ['fits', 'tight', 'no'].indexOf(a.fit) - ['fits', 'tight', 'no'].indexOf(b.fit) || a.eta - b.eta);
}
export function gstSplit(p: number) { const base = Math.round(p / 1.18), gst = p - base, cgst = Math.floor(gst / 2); return { base, cgst, sgst: gst - cgst }; }
/** Nightly self-check: rebuild every balance from the records and compare. */
export function booksCheck(d: DB) {
  const sum: Record<string, number> = {}; d.ledger.forEach(e => (sum[e.userId] = (sum[e.userId] ?? 0) + e.paid + e.free));
  const bad = Object.keys({ ...sum, ...d.balances }).filter(u => (sum[u] ?? 0) !== balanceOf(d, u).total);
  return { ok: bad.length === 0, bad, records: d.ledger.length };
}

/* ---------- writing helpers (used inside set) ---------- */
const post = (d: DB, e: Omit<Entry, 'id' | 'at'>) => { d.ledger.push({ id: uid(), at: Date.now(), ...e }); const b = (d.balances[e.userId] ??= { paid: 0, free: 0 }); b.paid += e.paid; b.free += e.free; };
const charge = (d: DB, userId: string, ref: string) => { const f = d.settings.fee, free = Math.min(f, Math.max(0, d.balances[userId]?.free ?? 0)); post(d, { userId, type: 'fee', free: -free, paid: -(f - free), ref, receipt: `RL/26-27/${String(++d.receiptNo).padStart(5, '0')}` }); };
const refund = (d: DB, userId: string, ref: string) => {
  const f = d.ledger.find(e => e.userId === userId && e.ref === ref && e.type === 'fee');
  if (f && !d.ledger.some(e => e.userId === userId && e.ref === ref && e.type === 'refund')) post(d, { userId, type: 'refund', free: -f.free, paid: -f.paid, ref });
};
const notify = (d: DB, userId: string, role: Role, key: string, icon: string, go?: Notif['go'], vars?: Record<string, string>) => { d.notifs.unshift({ id: uid(), userId, role, key, vars, icon, at: Date.now(), go }); if (d.notifs.length > 120) d.notifs.length = 120; };
const say = (c: Chat, by: string, m: Partial<Msg>) => { c.msgs.push({ id: uid(), by, kind: 'text', at: Date.now(), ...m } as Msg); c.read[by] = Date.now(); };
const sys = (d: DB, b: Booking, text: string) => { const c = d.chats.find(c => c.id === b.chatId); if (c) c.msgs.push({ id: uid(), by: 'system', kind: 'system', text, at: Date.now() }); };
const nameOf = (d: DB, id: string) => find(d.users, id).name;
const step = (b: Booking, s: Booking['status']) => { b.status = s; b.times[s] = Date.now(); };
const log = (d: DB, by: { name: string; role: string }, action: string, before?: string, after?: string) => { d.audit.unshift({ id: uid(), staff: by.name, role: by.role, action, before, after, at: Date.now() }); };
export type Staff = { name: string; role: string };

/* ---------- everything the app can do ---------- */
export const actions = {
  signIn(slot: Slot, phone: string, name?: string): Res {
    let id = get().users.find(u => u.phone === phone && !u.deleted)?.id;
    if (id && find(get().users, id).suspended) return no('This account is paused. Please call help.');
    if (!id && !name) return no('new');
    set(d => {
      if (!id) { id = uid(); d.users.push({ id, name: name!, phone, city: 'blr', rating: 0, jobs: 0, joined: Date.now(), blocked: [], wa: true }); post(d, { userId: id, type: 'welcome', paid: 0, free: d.settings.welcome, note: 'First jobs free' }); }
      d.sessions[slot].userId = id;
    });
    return yes(id);
  },
  addVehicle(ownerId: string, v: { reg: string; type: string; docs: Record<'rc' | 'ins' | 'dl', string | undefined>; insurance: number }): Res {
    if (get().vehicles.some(x => x.reg === v.reg)) return no('This vehicle is already added.');
    const id = uid(), doc = (img?: string): Doc => (img ? { status: 'review', img, at: Date.now() } : { status: 'none' });
    set(d => { d.vehicles.push({ id, ownerId, reg: v.reg, type: v.type, color: '#2E86AB', fitness: Date.now() + 240 * 864e5, insurance: v.insurance, docs: { rc: doc(v.docs.rc), ins: doc(v.docs.ins), dl: doc(v.docs.dl) } }); });
    return yes(id);
  },
  uploadDoc(vehicleId: string, k: 'rc' | 'ins' | 'dl', img: string): Res { set(d => { find(d.vehicles, vehicleId).docs[k] = { status: 'review', img, at: Date.now() }; }); return yes(); },
  postTrip(ownerId: string, t: { vehicleId: string; from: string; to: string; depart: number; quarters: number; ton: number; price: number; tags: string[]; driver?: string; driverPhone?: string }): Res {
    const d0 = get(), r = getRoute(t.from, t.to); if (!r) return no('Choose two different places.');
    if (t.depart < Date.now()) return no('This time is over. Pick a later time.');
    const v = find(d0.vehicles, t.vehicleId); if (v.fitness < Date.now()) return no('Fitness paper has expired. Renew it first.');
    const span = (x: { from: string; to: string; depart: number }) => [x.depart, x.depart + getRoute(x.from, x.to)!.min * 60e3], [a, b] = span(t);
    if (d0.trips.some(x => x.vehicleId === t.vehicleId && (x.status === 'open' || x.status === 'live') && a < span(x)[1] && b > span(x)[0])) return no('This truck already has a trip at that time.');
    const id = uid();
    set(d => {
      d.trips.push({ id, ownerId, ...t, free: t.quarters, status: 'open', created: Date.now(), auto: true });
      d.alerts.filter(al => al.userId !== ownerId && matchRoad(t.from, t.to, al.pickup, al.drop, d.settings.corridor)).forEach(al => notify(d, al.userId, 'sender', 'A truck is going your way', 'truck', ['trip', { id, pickup: al.pickup, drop: al.drop }]));
    });
    return yes(id);
  },
  cancelTrip(tripId: string): Res {
    set(d => {
      const t = find(d.trips, tripId); t.status = 'cancelled';
      d.bookings.filter(b => b.tripId === tripId && !['delivered', 'cancelled'].includes(b.status)).forEach(b => { step(b, 'cancelled'); b.cancel = { by: 'owner', reason: 'Trip cancelled' }; refund(d, b.senderId, b.no); notify(d, b.senderId, 'sender', 'Trip cancelled by owner. Your fee is back.', 'cancel', ['job', { id: b.id }]); });
      d.chats.filter(c => c.tripId === tripId).forEach(c => c.msgs.forEach(m => { if (m.offer?.status === 'open') m.offer.status = 'expired'; }));
    }); return yes();
  },
  startTrip(tripId: string): Res { set(d => { const t = find(d.trips, tripId); if (t.status === 'open') { t.status = 'live'; t.track = { km: 0, at: Date.now() }; } }); return yes(); },
  completeTrip(tripId: string): Res {
    if (get().bookings.some(b => b.tripId === tripId && !['delivered', 'cancelled'].includes(b.status))) return no('Finish all jobs on this trip first.');
    set(d => { const t = find(d.trips, tripId); t.status = 'done'; t.track = undefined; }); return yes();
  },
  openChat(tripId: string, senderId: string, need: Need): Res {
    const c = get().chats.find(c => c.tripId === tripId && c.senderId === senderId && !c.bookingId);
    if (c) { set(d => { find(d.chats, c.id).need = need; }); return yes(c.id); }
    const id = uid(); set(d => { d.chats.push({ id, tripId, ownerId: find(d.trips, tripId).ownerId, senderId, need, msgs: [], read: { [senderId]: Date.now() }, auto: true }); }); return yes(id);
  },
  send(chatId: string, by: string, m: { kind: 'text' | 'photo' | 'voice'; text?: string; src?: string; sec?: number }): Res {
    const c = find(get().chats, chatId), other = c.ownerId === by ? c.senderId : c.ownerId;
    if (find(get().users, other).blocked.includes(by) || find(get().users, by).blocked.includes(other)) return no('You cannot message this person.');
    set(d => { const c = find(d.chats, chatId); say(c, by, { ...m, text: m.text && !c.bookingId ? mask(m.text) : m.text }); }); return yes();
  },
  read(chatId: string, by: string) { const c = find(get().chats, chatId); if (c && (c.msgs.at(-1)?.at ?? 0) > (c.read[by] ?? 0)) set(d => { find(d.chats, chatId).read[by] = Date.now(); }); },
  offer(chatId: string, by: string, o: Omit<Offer, 'id' | 'by' | 'status' | 'round' | 'at'>): Res {
    const d0 = get(), c0 = find(d0.chats, chatId), t = find(d0.trips, c0.tripId), prev = lastOffer(c0);
    const round = prev && prev.status !== 'expired' && prev.by !== by ? prev.round + 1 : prev?.by === by ? prev.round : 1;
    if (t.status === 'cancelled' || t.status === 'done') return no('This trip is closed.');
    if (round > d0.settings.rounds + 1) return no('No more price changes. Say OK or No.');
    if (o.quarters > t.free) return no('Not enough space left on this truck.');
    set(d => {
      const c = find(d.chats, chatId); c.msgs.forEach(m => { if (m.offer?.status === 'open') m.offer.status = 'replaced'; });
      say(c, by, { kind: 'offer', offer: { ...o, id: uid(), by, status: 'open', round, at: Date.now() } });
      const to = c.ownerId === by ? c.senderId : c.ownerId; notify(d, to, to === c.ownerId ? 'owner' : 'sender', '{name} sent you an offer', 'offer', ['chat', { id: chatId }], { name: nameOf(d, by) });
    }); return yes();
  },
  decline(chatId: string, by: string): Res { set(d => { const c = find(d.chats, chatId); c.msgs.forEach(m => { if (m.offer?.status === 'open') m.offer.status = 'declined'; }); say(c, by, { text: 'Sorry, this price is not OK for me.' }); }); return yes(); },
  /** One all-or-nothing step: check space, check both balances, take fees, create the job. */
  accept(chatId: string, by: string): Res {
    const d0 = get(), c0 = find(d0.chats, chatId), o = lastOffer(c0), t0 = find(d0.trips, c0.tripId);
    if (!o || o.status !== 'open' || o.by === by) return no('This offer is no longer open.');
    if (Date.now() - o.at > d0.settings.offerHours * 3600e3) return no('This offer has expired.');
    if (!['open', 'live'].includes(t0.status) || t0.free < o.quarters) return no('Sorry, this space was just booked by someone else.');
    const other = c0.ownerId === by ? c0.senderId : c0.ownerId;
    if (balanceOf(d0, by).total - d0.settings.fee < d0.settings.floor) return no('balance');
    if (balanceOf(d0, other).total - d0.settings.fee < d0.settings.floor) return no('The other person needs to add money first.');
    const id = uid();
    set(d => {
      const c = find(d.chats, chatId), t = find(d.trips, c.tripId), of = lastOffer(c)!; of.status = 'accepted'; t.free -= of.quarters; c.bookingId = id;
      const no = 'RL' + (24200 + d.bookings.length);
      d.bookings.push({ id, no, chatId, tripId: t.id, ownerId: c.ownerId, senderId: c.senderId, need: { ...c.need, goods: of.goods, count: of.count }, quarters: of.quarters, ton: of.ton, price: of.price, terms: { labour: of.labour, toll: of.toll, waitMin: of.waitMin, pickupAt: of.pickupAt, notes: of.notes }, status: 'confirmed', times: { confirmed: Date.now() }, pickupCode: code(), code: code(), ratings: {}, auto: c.auto });
      charge(d, c.ownerId, no); charge(d, c.senderId, no);
      c.msgs.push({ id: uid(), by: 'system', kind: 'system', text: 'Deal confirmed. Phone numbers are open now.', at: Date.now() });
      notify(d, other, other === c.ownerId ? 'owner' : 'sender', 'Deal confirmed with {name}', 'ok', ['job', { id }], { name: nameOf(d, by) });
      if (t.free < 1) d.chats.filter(x => x.tripId === t.id && !x.bookingId).forEach(x => x.msgs.forEach(m => { if (m.offer?.status === 'open') m.offer.status = 'expired'; }));
    });
    return yes(id);
  },
  reached(id: string): Res { set(d => { const b = find(d.bookings, id); if (b.status !== 'confirmed') return; step(b, 'reached'); notify(d, b.senderId, 'sender', 'Truck has reached your pickup', 'truck', ['job', { id }]); sys(d, b, 'Truck reached the pickup place'); }); return yes(); },
  loaded(id: string, count: number, photo?: string): Res { set(d => { const b = find(d.bookings, id); if (b.status !== 'reached') return; step(b, 'loaded'); b.count = count; b.photo = photo; notify(d, b.senderId, 'sender', 'Goods loaded. Please check and confirm.', 'box', ['job', { id }]); sys(d, b, 'Goods loaded'); }); return yes(); },
  proposeChange(id: string, by: Role, ton: number, price: number): Res { set(d => { const b = find(d.bookings, id); b.change = { by, ton, price }; const to = by === 'owner' ? b.senderId : b.ownerId; notify(d, to, by === 'owner' ? 'sender' : 'owner', 'Weight or price changed. Please check.', 'offer', ['job', { id }]); }); return yes(); },
  answerChange(id: string, ok: boolean): Res { set(d => { const b = find(d.bookings, id); if (ok && b.change) { b.ton = b.change.ton; b.price = b.change.price; } b.change = undefined; }); return yes(); },
  /** The sender confirms the load (or the driver types the sender's pickup code) and the trip starts. */
  confirmLoad(id: string, typed?: string): Res {
    const b0 = find(get().bookings, id); if (typed !== undefined && typed !== b0.pickupCode) return no('Wrong code. Please check again.');
    if (b0.change) return no('First answer the weight or price change.');
    set(d => {
      const b = find(d.bookings, id), t = find(d.trips, b.tripId); if (b.status !== 'loaded') return; step(b, 'transit');
      const m = matchRoad(t.from, t.to, b.need.pickup, b.need.drop, 99);
      if (t.status !== 'live') { t.status = 'live'; t.track = { km: m?.pickAt ?? 0, at: Date.now() }; }
      else if (t.track && m && kmNow(t, d.speed) < m.pickAt) t.track = { ...t.track, km: m.pickAt, at: Date.now() };
      const v = find(d.vehicles, t.vehicleId);
      d.sms.unshift({ id: uid(), to: b.need.receiverPhone, at: Date.now(), text: `Return Load: Truck ${v.reg} is bringing your goods (${b.need.count} ${goodsById[b.need.goods].unit}). Give code ${b.code} to the driver only after you get the goods.` });
      notify(d, b.ownerId, 'owner', 'Load confirmed. You can start driving.', 'ok', ['job', { id }]); notify(d, b.senderId, 'sender', 'Your goods are on the way', 'truck', ['job', { id }]); sys(d, b, 'Goods are on the way');
    }); return yes();
  },
  deliver(id: string, typed: string | null, slip?: string): Res {
    const b0 = find(get().bookings, id); if (typed !== null && typed !== b0.code) return no('Wrong code. Please check again.');
    set(d => {
      const b = find(d.bookings, id); if (b.status !== 'transit') return; step(b, 'delivered'); b.slip = slip; if (typed === null) b.trust = true;
      find(d.users, b.ownerId).jobs++; find(d.users, b.senderId).jobs++;
      const t = find(d.trips, b.tripId);
      if (!d.bookings.some(x => x.tripId === t.id && !['delivered', 'cancelled'].includes(x.status))) { t.status = 'done'; t.track = undefined; }
      notify(d, b.senderId, 'sender', 'Goods delivered', 'ok', ['job', { id }]); notify(d, b.ownerId, 'owner', 'Goods delivered', 'ok', ['job', { id }]); sys(d, b, 'Goods delivered');
    }); return yes();
  },
  cancel(id: string, by: Role, reason: string): Res {
    set(d => {
      const b = find(d.bookings, id), t = find(d.trips, b.tripId); if (!['confirmed', 'reached', 'loaded'].includes(b.status)) return;
      const both = b.cancelAsk && b.cancelAsk !== by; step(b, 'cancelled'); b.cancel = { by: both ? 'both' : by, reason }; t.free += b.quarters;
      if (both || by === 'sender') refund(d, b.ownerId, b.no); if (both || by === 'owner') refund(d, b.senderId, b.no);
      const to: Role = by === 'owner' ? 'sender' : 'owner'; notify(d, to === 'owner' ? b.ownerId : b.senderId, to, 'Job cancelled. Your fee is back.', 'cancel', ['job', { id }]); sys(d, b, 'Job cancelled');
    }); return yes();
  },
  askBothCancel(id: string, by: Role): Res { set(d => { const b = find(d.bookings, id); b.cancelAsk = by; const to: Role = by === 'owner' ? 'sender' : 'owner'; notify(d, to === 'owner' ? b.ownerId : b.senderId, to, '{name} asks to cancel together', 'cancel', ['job', { id }], { name: nameOf(d, by === 'owner' ? b.ownerId : b.senderId) }); }); return yes(); },
  dispute(id: string, by: string, reason: string): Res { set(d => { find(d.bookings, id).dispute = { by, reason, at: Date.now(), status: 'open' }; }); return yes(); },
  rate(id: string, by: Role, stars: number, tags: string[]): Res {
    set(d => { const b = find(d.bookings, id); if (b.ratings[by]) return; b.ratings[by] = { stars, tags, at: Date.now() }; const u = find(d.users, by === 'owner' ? b.senderId : b.ownerId), n = Math.max(1, u.jobs); u.rating = +(((u.rating || stars) * (n - 1) + stars) / n).toFixed(1); }); return yes();
  },
  delay(tripId: string, why: string | null, min = 0): Res {
    set(d => {
      const t = find(d.trips, tripId); if (!t.track) return; const km = kmNow(t, d.speed); t.track = { km, at: Date.now(), delayMin: why ? (t.track.delayMin ?? 0) + min : t.track.delayMin, paused: why ?? undefined };
      d.bookings.filter(b => b.tripId === tripId && b.status === 'transit').forEach(b => notify(d, b.senderId, 'sender', why ? 'Truck stopped: {why}' : 'Truck is moving again', 'truck', ['job', { id: b.id }], why ? { why } : undefined));
    }); return yes();
  },
  topup(userId: string, amt: number, via: string): Res { const s = get().settings; if (amt < s.topMin || amt > s.topMax) return no('Amount must be between ₹100 and ₹10,000.'); set(d => { post(d, { userId, type: 'topup', paid: amt, free: 0, ref: via }); }); return yes(); },
  alert(userId: string, pickup: string, drop: string): Res { set(d => { if (!d.alerts.some(a => a.userId === userId && a.pickup === pickup && a.drop === drop)) d.alerts.push({ id: uid(), userId, pickup, drop, at: Date.now() }); }); return yes(); },
  removeAlert(id: string): Res { set(d => { d.alerts = d.alerts.filter(a => a.id !== id); }); return yes(); },
  block(by: string, who: string): Res { set(d => { const u = find(d.users, by); u.blocked = u.blocked.includes(who) ? u.blocked.filter(x => x !== who) : [...u.blocked, who]; }); return yes(); },
  report(by: string, against: string, reason: string): Res { set(d => { d.reports.unshift({ id: uid(), by, against, reason, at: Date.now(), status: 'open' }); }); return yes(); },
  deleteAccount(slot: Slot, userId: string): Res {
    if (get().bookings.some(b => (b.ownerId === userId || b.senderId === userId) && ['confirmed', 'reached', 'loaded', 'transit'].includes(b.status))) return no('Finish your running jobs first.');
    set(d => { const u = find(d.users, userId); u.deleted = true; u.name = 'Deleted user'; d.trips.filter(t => t.ownerId === userId && t.status === 'open').forEach(t => (t.status = 'cancelled')); d.sessions[slot].userId = null; }); return yes();
  },

  /* ---------- company team ---------- */
  reviewDoc(by: Staff, vId: string, k: 'rc' | 'ins' | 'dl', ok: boolean, reason?: string) { set(d => { const v = find(d.vehicles, vId); v.docs[k].status = ok ? 'ok' : 'rejected'; v.docs[k].reason = reason; log(d, by, `${ok ? 'Approved' : 'Rejected'} ${{ rc: 'registration', ins: 'insurance', dl: 'licence' }[k]} of ${v.reg}`, 'In review', ok ? 'Approved' : reason); notify(d, v.ownerId, 'owner', ok ? 'Papers of {reg} are approved' : 'Papers of {reg} need a new photo', ok ? 'ok' : 'doc', ['vehicles', {}], { reg: v.reg }); }); },
  viewDoc(by: Staff, what: string) { set(d => log(d, by, 'Opened ' + what)); },
  suspend(by: Staff, id: string) { set(d => { const u = find(d.users, id); u.suspended = !u.suspended; log(d, by, `${u.suspended ? 'Suspended' : 'Restored'} ${u.name}`, u.suspended ? 'Active' : 'Suspended', u.suspended ? 'Suspended' : 'Active'); }); },
  staffDecide(by: Staff, id: string, who: 'none' | 'owner' | 'sender' | 'both', cancelJob: boolean) {
    set(d => {
      const b = find(d.bookings, id); if (who === 'owner' || who === 'both') refund(d, b.ownerId, b.no); if (who === 'sender' || who === 'both') refund(d, b.senderId, b.no);
      if (cancelJob && !['delivered', 'cancelled'].includes(b.status)) { step(b, 'cancelled'); b.cancel = { by: 'staff', reason: 'Company decision' }; find(d.trips, b.tripId).free += b.quarters; }
      const txt = { none: 'No refund', owner: 'Owner refunded', sender: 'Sender refunded', both: 'Both refunded' }[who];
      if (b.dispute) { b.dispute.status = 'closed'; b.dispute.decision = txt; } log(d, by, `Decided on job ${b.no}`, b.dispute?.reason, txt);
      notify(d, b.ownerId, 'owner', 'The company has decided on job {no}', 'ok', ['job', { id }], { no: b.no }); notify(d, b.senderId, 'sender', 'The company has decided on job {no}', 'ok', ['job', { id }], { no: b.no });
    });
  },
  closeReport(by: Staff, id: string) { set(d => { const r = find(d.reports, id); r.status = 'closed'; log(d, by, `Closed report on ${nameOf(d, r.against)}`, 'Open', 'Closed'); }); },
  adjust(by: Staff, userId: string, amt: number, note: string) { set(d => { const b = balanceOf(d, userId).total; post(d, { userId, type: 'adjust', paid: amt, free: 0, note }); log(d, by, `Corrected balance of ${nameOf(d, userId)}: ${note}`, String(b / 100), String((b + amt) / 100)); }); },
  setSetting(by: Staff, k: keyof Settings, v: number, label: string, show: (n: number) => string) { set(d => { log(d, by, `Changed ${label.toLowerCase()}`, show(d.settings[k]), show(v)); d.settings[k] = v; }); },
  setCatalogue(by: Staff, id: string, k: 'ton' | 'rate', v: number) { set(d => { const c = find(d.catalogue, id); log(d, by, `Changed ${c.name} ${k === 'ton' ? 'capacity' : 'usual fare'}`, String(k === 'ton' ? c.ton : c.rate / 100), String(k === 'ton' ? v : v / 100)); c[k] = v; }); },
};
export type ActName = keyof typeof actions;

/* ---------- sessions and demo controls ---------- */
export const patchSession = (slot: Slot, p: Partial<DB['sessions'][Slot]>) => set(d => { Object.assign(d.sessions[slot], p); });
export const queue = (slot: Slot, name: string, args: any[]) => set(d => { d.outbox.push({ id: uid(), slot, name, args, at: Date.now() }); });
export function goOnline(slot: Slot) {
  patchSession(slot, { offline: false });
  const list = get().outbox.filter(o => o.slot === slot); set(d => { d.outbox = d.outbox.filter(o => o.slot !== slot); });
  return list.map(o => ({ name: o.name, res: (actions as any)[o.name](...o.args) as Res }));
}
const rebase = (d: DB) => d.trips.forEach(t => { if (t.track) { t.track.km = kmNow(t, d.speed); t.track.at = Date.now(); } });
export const setSpeed = (n: number) => set(d => { rebase(d); d.speed = n; });
export const jumpToDrop = (bookingId: string) => set(d => { const b = find(d.bookings, bookingId), t = find(d.trips, b.tripId), m = matchRoad(t.from, t.to, b.need.pickup, b.need.drop, 99); if (t.track && m) { t.track.km = Math.max(kmNow(t, d.speed), m.dropAt - 2); t.track.at = Date.now(); t.track.paused = undefined; } });
export const resetDemo = () => { const s = get().sessions.main; set(() => ({ ...seed(), sessions: { ...seed().sessions, main: { ...s, userId: ['u1', 'u2'].includes(s.userId ?? '') ? s.userId : null, offline: false } } })); };
export const markNotifs = (userId: string) => set(d => { d.notifs.forEach(n => { if (n.userId === userId) n.read = true; }); });
export const nearText = (t: Trip) => { const r = getRoute(t.from, t.to)!; return nearestPlace(pointAt(r, kmNow(t))); };
export const mutate = set;

/* Start-up: keep dummy trips in the future, and freeze trucks while the site was closed. */
set(d => {
  const now = Date.now(); d.trips.forEach(t => { if (t.status === 'open') while (t.depart < now - 3600e3) t.depart += 864e5; if (t.track) t.track.at = now; });
});
addEventListener('pagehide', () => set(d => rebase(d)));
addEventListener('storage', e => { if (e.key === KEY && e.newValue) useDB.persist.rehydrate(); });
