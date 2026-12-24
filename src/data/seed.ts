import type { DB, User, Vehicle, Trip, Booking, Entry, Chat, Need, Offer } from '../types';
import { CATALOGUE, goodsById } from './catalogue';
import { getRoute } from '../lib/geo';

const H = 3600e3, D = 24 * H;
export const DEFAULTS = { fee: 2500, floor: -3000, topMin: 10000, topMax: 1000000, welcome: 10000, corridor: 5, offerHours: 24, rounds: 3, keepDays: 30 };

/** All names, numbers and vehicles here are made up for the demo. */
export function seed(): DB {
  const now = Date.now();
  // Next occurrence of an hour in Indian time, `d` days ahead.
  const at = (d: number, h: number) => { const mid = Math.floor((now + 5.5 * H) / D) * D - 5.5 * H; let t = mid + d * D + h * H; if (t < now + 1.5 * H) t = now + (2 + (h % 3)) * H; return t; };
  const U = (id: string, name: string, phone: string, city: string, rating: number, jobs: number, x: Partial<User> = {}): User => ({ id, name, phone, city, rating, jobs, joined: now - (40 + jobs * 6) * D, blocked: [], wa: true, ...x });
  const users: User[] = [
    U('u1', 'Manjunath Gowda', '9000010001', 'has', 4.8, 42, { trusted: true }),
    U('u2', 'Lakshmi Traders', '9000020002', 'blr', 4.7, 18, { biz: 'Lakshmi Traders', gst: '29ABCDE0000F1Z5' }),
    U('o2', 'Basavaraj Patil', '9000010012', 'hub', 4.6, 31, { trusted: true }), U('o3', 'Imran Khan', '9000010013', 'mys', 4.9, 67, { trusted: true }),
    U('o4', 'Suresh Shetty', '9000010014', 'mlr', 4.4, 22), U('o5', 'Ramesh Naik', '9000010015', 'dav', 4.5, 12),
    U('o6', 'Senthil Kumar', '9000010016', 'cbe', 4.7, 54, { trusted: true }), U('o7', 'Venkatesh Reddy', '9000010017', 'hyd', 4.3, 9), U('o8', 'Prakash H', '9000010018', 'tum', 0, 1),
    U('s2', 'Shivanna', '9000020012', 'kun', 4.6, 11), U('s3', 'Anitha Stores', '9000020013', 'has', 4.8, 25, { biz: 'Anitha Stores', gst: '29FGHIJ0000K1Z5' }),
    U('s4', 'Nagaraj Hardware', '9000020014', 'chp', 4.2, 7, { biz: 'Nagaraj Hardware' }), U('s5', 'Farida Begum', '9000020015', 'mys', 5, 4), U('s6', 'Girish Agro', '9000020016', 'dav', 4.5, 16, { biz: 'Girish Agro', gst: '29KLMNO0000P1Z5' }),
  ];
  const ok = { status: 'ok' as const, at: now - 90 * D };
  const V = (id: string, ownerId: string, reg: string, type: string, color: string, ins = 200, x: Partial<Vehicle> = {}): Vehicle => ({ id, ownerId, reg, type, color, fitness: now + 260 * D, insurance: now + ins * D, docs: { rc: ok, ins: ok, dl: ok }, ...x });
  const vehicles = [
    V('v1', 'u1', 'KA 13 C 4821', 't14', '#E4572E'), V('v2', 'u1', 'KA 13 B 2270', 'mini', '#2E86AB', 7),
    V('v3', 'o2', 'KA 25 D 9034', 't19', '#2A9D8F'), V('v4', 'o3', 'KA 09 F 1177', 't17', '#3D5A98'), V('v5', 'o4', 'KA 19 E 5512', 't22', '#C8553D'),
    V('v6', 'o5', 'KA 17 C 3308', 'pickup', '#6A994E', 120, { docs: { rc: ok, ins: { status: 'review', at: now - 3 * H }, dl: ok } }), V('v7', 'o6', 'TN 38 K 7421', 'cont', '#457B9D'), V('v8', 'o7', 'TS 09 U 6645', 't22', '#8D5A97'),
    V('v9', 'o8', 'KA 06 A 1902', 'auto', '#E9A820', 300, { docs: { rc: { status: 'review', at: now - 5 * H }, ins: ok, dl: { status: 'none' } } }), V('v10', 'o3', 'KA 09 G 8080', 'mini', '#BC4749'),
  ];
  const fare = (type: string, from: string, to: string, q: number) => Math.round(CATALOGUE.find(c => c.id === type)!.rate * getRoute(from, to)!.km * (q / 4) * 0.72 / 10000) * 10000;
  let n = 0;
  const T = (vid: string, from: string, to: string, depart: number, q: number, tags: string[] = [], x: Partial<Trip> = {}): Trip => {
    const v = vehicles.find(v => v.id === vid)!, c = CATALOGUE.find(c => c.id === v.type)!;
    return { id: 't' + ++n, ownerId: v.ownerId, vehicleId: vid, from, to, depart, quarters: q, free: q, ton: +(c.ton * q / 4).toFixed(2), price: fare(v.type, from, to, q), tags, status: 'open', created: now - 5 * H, ...x };
  };
  const trips: Trip[] = [
    T('v1', 'blr', 'has', at(0, 19), 4, ['Tarpaulin', 'Ropes']),
    T('v3', 'blr', 'hub', at(0, 21), 3, ['Tarpaulin', 'Loading help']), T('v4', 'blr', 'mys', at(1, 7), 2, ['Loading help']),
    T('v5', 'blr', 'mlr', at(0, 20), 3, ['Tarpaulin', 'Ropes']), T('v6', 'blr', 'dav', at(1, 6), 4, ['No wet goods']),
    T('v7', 'blr', 'cbe', at(1, 9), 2, ['No wet goods']), T('v8', 'blr', 'hyd', at(1, 18), 2, ['Tarpaulin']), T('v10', 'mys', 'blr', at(0, 17), 4, ['Ropes']),
    T('v9', 'tum', 'blr', at(1, 8), 4), T('v3', 'hub', 'blr', at(3, 18), 4, ['Tarpaulin']), T('v5', 'mlr', 'blr', at(2, 17), 4, ['Tarpaulin']),
    T('v7', 'cbe', 'blr', at(3, 10), 3, ['No wet goods']), T('v8', 'hyd', 'blr', at(4, 19), 4, ['Loading help']), T('v10', 'blr', 'has', at(1, 15), 3, ['Ropes', 'No fragile goods']),
    T('v6', 'dav', 'blr', at(2, 20), 4), T('v5', 'blr', 'has', at(4, 21), 2, ['Tarpaulin']),
  ];
  const need = (pickup: string, drop: string, goods: string, count: number, q: number, receiver: string, rp: string, landmark = ''): Need => ({ pickup, drop, goods, count, ton: +(count * goodsById[goods].kg / 1000).toFixed(2), quarters: q, date: now, receiver, receiverPhone: rp, landmark });

  const bookings: Booking[] = [], ledger: Entry[] = [], chats: Chat[] = []; let rc = 120, eid = 0;
  const entry = (e: Omit<Entry, 'id'>) => ledger.push({ id: 'e' + ++eid, ...e });
  users.forEach((u, i) => { entry({ userId: u.id, type: 'welcome', paid: 0, free: DEFAULTS.welcome, at: u.joined, note: 'First jobs free' }); entry({ userId: u.id, type: 'topup', paid: i < 2 ? 20000 : 10000 + (i % 3) * 10000, free: 0, at: now - (100 - i) * D, ref: 'UPI' }); });
  const spent: Record<string, number> = {};
  const fee = (userId: string, no: string, t: number) => { const f = Math.min(DEFAULTS.fee, DEFAULTS.welcome - (spent[userId] ?? 0)); spent[userId] = (spent[userId] ?? 0) + f; entry({ userId, type: 'fee', free: -f, paid: -(DEFAULTS.fee - f), at: t, ref: no, receipt: `RL/26-27/${String(++rc).padStart(5, '0')}` }); };
  const past = (vid: string, sender: string, from: string, to: string, nd: Need, ago: number, price: number, stars = 5) => {
    const t = now - ago * D, tr = T(vid, from, to, t - 5 * H, 4, [], { status: 'done', free: 4 - nd.quarters, created: t - D }); trips.push(tr);
    const no = 'RL' + (24010 + bookings.length * 7), id = 'b' + (bookings.length + 1);
    bookings.push({ id, no, chatId: 'c' + id, tripId: tr.id, ownerId: tr.ownerId, senderId: sender, need: nd, quarters: nd.quarters, ton: nd.ton, price: price * 100, terms: { labour: 'sender', toll: 'owner', waitMin: 60, pickupAt: t - 5 * H }, status: 'delivered', times: { confirmed: t - D, reached: t - 6 * H, loaded: t - 5.5 * H, transit: t - 5 * H, delivered: t }, count: nd.count, pickupCode: '3141', code: '2718', ratings: { owner: { stars: 5, tags: ['Goods ready'], at: t + H }, sender: { stars, tags: ['On time', 'Careful with goods'], at: t + H } } });
    fee(tr.ownerId, no, t - D); fee(sender, no, t - D);
  };
  past('v1', 's3', 'blr', 'has', need('blr', 'has', 'box', 80, 2, 'Anitha', '9000030001'), 72, 4200);
  past('v1', 's2', 'has', 'blr', need('kun', 'blr', 'coco', 40, 2, 'Siddesh', '9000030002'), 55, 2600);
  past('v1', 'u2', 'blr', 'has', need('blr', 'has', 'rice', 60, 3, 'Mahesh', '9000030003'), 41, 5400);
  past('v4', 'u2', 'blr', 'mys', need('blr', 'mys', 'box', 50, 1, 'Ravi', '9000030004'), 33, 2300);
  past('v1', 's4', 'blr', 'has', need('blr', 'chp', 'pipe', 30, 2, 'Nagaraj', '9000030005'), 24, 3900, 4);
  past('v3', 's6', 'hub', 'blr', need('dav', 'blr', 'rice', 120, 3, 'Kumar', '9000030006'), 20, 9800);
  past('v1', 's3', 'has', 'blr', need('has', 'blr', 'veg', 90, 3, 'Yeshwanthpur shop', '9000030007'), 16, 5100);
  past('v5', 's5', 'mlr', 'blr', need('mlr', 'blr', 'furn', 22, 2, 'Farida', '9000030008'), 13, 11200);
  past('v1', 'u2', 'blr', 'has', need('blr', 'has', 'cloth', 45, 2, 'Mahesh', '9000030003'), 9, 4600);
  past('v7', 's4', 'blr', 'cbe', need('hos', 'cbe', 'mach', 3, 2, 'Arun', '9000030009'), 7, 10400, 4);
  past('v1', 's2', 'blr', 'has', need('kun', 'has', 'coco', 35, 1, 'Raju', '9000030010'), 4, 2100);

  // A job on the road right now, so tracking can be shown straight away.
  const live = T('v4', 'mys', 'blr', now - 1.2 * H, 3, ['Loading help'], { status: 'live', free: 1, track: { km: 34, at: now } }); trips.push(live);
  const ln = need('mys', 'blr', 'box', 64, 2, 'Lakshmi godown', '9000030011', 'Near Bannimantap');
  bookings.push({ id: 'b50', no: 'RL24190', chatId: 'cb50', tripId: live.id, ownerId: 'o3', senderId: 'u2', need: ln, quarters: 2, ton: ln.ton, price: 310000, terms: { labour: 'sender', toll: 'owner', waitMin: 60, pickupAt: live.depart }, status: 'transit', times: { confirmed: now - 20 * H, reached: now - 2 * H, loaded: now - 1.5 * H, transit: now - 1.2 * H }, count: 64, pickupCode: '5310', code: '4826', ratings: {}, auto: true });
  fee('o3', 'RL24190', now - 20 * H); fee('u2', 'RL24190', now - 20 * H);
  bookings[9].dispute = { by: 's4', reason: 'Goods damaged', at: now - 2 * D, status: 'open' };

  const offer = (by: string, nd: Need, price: number, t: Trip, ago: number, notes?: string): Offer => ({ id: 'of' + by + t.id, by, quarters: nd.quarters, ton: nd.ton, price: price * 100, goods: nd.goods, count: nd.count, pickupAt: t.depart, labour: 'sender', toll: 'owner', waitMin: 60, status: 'open', round: 1, at: now - ago * H, notes });
  const chat = (id: string, t: Trip, senderId: string, nd: Need, text: string, price: number, ago: number) => {
    const o = offer(senderId, nd, price, t, ago);
    chats.push({ id, tripId: t.id, ownerId: t.ownerId, senderId, need: nd, read: { [senderId]: now }, auto: true, msgs: [{ id: id + 'm1', by: senderId, kind: 'text', text, at: now - ago * H - 60e3 }, { id: id + 'm2', by: senderId, kind: 'offer', offer: o, at: now - ago * H }] });
  };
  chat('c1', trips[0], 's2', need('kun', 'has', 'coco', 40, 1, 'Raju', '9000030010', 'APMC yard gate 2'), 'Namaskara. Coconut bags ready at Kunigal. Can you take?', 1700, 1);
  chat('c2', trips[0], 's4', need('blr', 'chp', 'pipe', 18, 2, 'Nagaraj', '9000030005', 'Peenya 2nd stage'), 'PVC pipes from Peenya to my shop in Channarayapatna.', 2400, 2.5);

  const balances: DB['balances'] = {};
  ledger.sort((a, b) => a.at - b.at).forEach(e => { const b = (balances[e.userId] ??= { paid: 0, free: 0 }); b.paid += e.paid; b.free += e.free; });
  const s = (userId: string | null, role: 'owner' | 'sender') => ({ userId, role, lang: 'en' as const, offline: false, intro: false });
  return {
    v: 1, seeded: now, users, vehicles, trips, chats, bookings, ledger, balances, sms: [], outbox: [], needs: {}, receiptNo: rc,
    notifs: [
      { id: 'n1', userId: 'u1', role: 'owner', key: '{name} sent you an offer', vars: { name: 'Shivanna' }, icon: 'offer', at: now - H, go: ['chat', { id: 'c1' }] },
      { id: 'n2', userId: 'u1', role: 'owner', key: '{name} sent you an offer', vars: { name: 'Nagaraj Hardware' }, icon: 'offer', at: now - 2.5 * H, go: ['chat', { id: 'c2' }] },
      { id: 'n3', userId: 'u1', role: 'owner', key: 'Insurance of {reg} ends in {n} days', vars: { reg: 'KA 13 B 2270', n: '7' }, icon: 'doc', at: now - 6 * H, go: ['vehicles', {}] },
      { id: 'n4', userId: 'u2', role: 'sender', key: 'Your goods are on the way', icon: 'truck', at: now - 1.2 * H, go: ['job', { id: 'b50' }] },
    ],
    settings: { ...DEFAULTS }, catalogue: CATALOGUE.map(c => ({ ...c })), popular: [['blr', 'has'], ['blr', 'mys'], ['blr', 'hub'], ['kun', 'has'], ['mlr', 'blr']],
    audit: [{ id: 'a1', staff: 'Asha', role: 'Operations', action: 'Approved insurance of KA 09 F 1177', before: 'In review', after: 'Approved', at: now - 26 * H }, { id: 'a2', staff: 'Vikram', role: 'Super admin', action: 'Changed corridor width', before: '4 km', after: '5 km', at: now - 50 * H }],
    reports: [{ id: 'r1', by: 's5', against: 'o7', reason: 'Asked for my phone number', at: now - 9 * H, status: 'open' }], alerts: [],
    sessions: { main: s(null, 'owner'), left: { ...s('u1', 'owner'), intro: true }, right: { ...s('u2', 'sender'), intro: true } }, mode: 'single', autopilot: true, speed: 30,
  };
}
