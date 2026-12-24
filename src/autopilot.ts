/** Plays the "other person" when only one phone is open, so the demo never waits. */
import { useDB, actions, lastOffer, kmNow, mutate, uid } from './store';
import { matchRoad, townsOn } from './lib/geo';
import { goodsById } from './data/catalogue';

const REPLIES: Record<'owner' | 'sender', string[]> = {
  owner: ['Yes, I can take it. What price?', 'I will reach on time. I have rope and tarpaulin.', 'OK. Please keep the goods ready.', 'Send me your offer, I will check.'],
  sender: ['Goods are ready. When will you come?', 'OK. Two people are here to load.', 'Please keep the goods dry.', 'Fine. Tell me your price.'],
};
export function tick() {
  const d = useDB.getState(), now = Date.now(); if (!d.autopilot) return;
  const human = new Set((d.mode === 'duo' ? [d.sessions.left.userId, d.sessions.right.userId] : [d.sessions.main.userId]).filter(Boolean) as string[]);

  for (const c of d.chats) {
    if (!c.auto || c.bookingId || human.has(c.ownerId) === human.has(c.senderId)) continue;
    const role = human.has(c.ownerId) ? 'sender' : 'owner', bot = role === 'sender' ? c.senderId : c.ownerId, last = c.msgs.at(-1);
    if (!last || last.by === bot || last.by === 'system' || now - last.at < 2800) continue;
    if (last.kind === 'offer') {
      const o = last.offer!; if (o.status !== 'open') continue;
      const trip = d.trips.find(t => t.id === c.tripId)!, m = matchRoad(trip.from, trip.to, c.need.pickup, c.need.drop, 99);
      const fair = Math.round((trip.price * (o.quarters / trip.quarters) * (0.35 + 0.65 * ((m?.km ?? 1) / (m?.route.km ?? 1)))) / 5000) * 5000;
      const good = role === 'owner' ? o.price >= fair * 0.95 : o.price <= fair * 1.1;
      if (good || o.round >= 3) { const r = actions.accept(c.id, bot); if (!r.ok) actions.send(c.id, bot, { kind: 'text', text: 'Please add money in the app, then we can confirm.' }); }
      else { const { id, by, status, round, at, ...rest } = o; actions.offer(c.id, bot, { ...rest, price: Math.round((o.price + fair) / 2 / 5000) * 5000 }); }
      return;
    }
    const n = c.msgs.filter(m => m.by === bot && m.kind === 'text').length, open = lastOffer(c)?.status === 'open';
    actions.send(c.id, bot, { kind: 'text', text: open ? 'Please check my offer above and say OK.' : REPLIES[role][n % 4] }); return;
  }
  for (const b of d.bookings) {
    if (!b.auto || human.has(b.ownerId) === human.has(b.senderId)) continue;
    const since = now - Math.max(...Object.values(b.times)), botOwner = human.has(b.senderId), trip = d.trips.find(t => t.id === b.tripId)!;
    if (b.change && b.change.by === (botOwner ? 'sender' : 'owner') && since > 3000) { actions.answerChange(b.id, true); return; }
    if (b.cancelAsk && b.cancelAsk === (botOwner ? 'sender' : 'owner') && ['confirmed', 'reached', 'loaded'].includes(b.status)) { actions.cancel(b.id, botOwner ? 'owner' : 'sender', 'Both agreed'); return; }
    if (botOwner) {
      if (b.status === 'confirmed' && since > 9000) return void actions.reached(b.id);
      if (b.status === 'reached' && since > 7000) return void actions.loaded(b.id, b.need.count);
      if (b.status === 'transit' && trip.track) { const m = matchRoad(trip.from, trip.to, b.need.pickup, b.need.drop, 99)!; if (kmNow(trip) >= m.dropAt - 0.5) return void actions.deliver(b.id, b.code); }
    } else if (b.status === 'loaded' && since > 6000) return void actions.confirmLoad(b.id);
    if (b.status === 'delivered' && since > 5000 && since < 864e5) { const r = botOwner ? 'owner' : 'sender'; if (!b.ratings[r]) return void actions.rate(b.id, r, 5, botOwner ? ['Goods ready'] : ['On time']); }
  }
  // Someone notices a freshly posted trip.
  if (d.mode === 'single') for (const t of d.trips) {
    if (!t.auto || t.status !== 'open' || !human.has(t.ownerId) || now - t.created < 8000 || d.chats.some(c => c.tripId === t.id)) continue;
    const towns = townsOn(t.from, t.to, d.settings.corridor), pickup = towns.length > 1 ? towns[Math.floor(towns.length / 3)].p.id : t.from, whole = t.quarters === 4 && t.ton <= 0.5;
    const q = whole ? 4 : Math.max(1, Math.floor(t.quarters / 2)), goods = ['rice', 'box', 'coco'][t.id.length % 3], m = matchRoad(t.from, t.to, pickup, t.to, 99)!;
    const ton = +(t.ton * (q / t.quarters) * 0.8).toFixed(2), count = Math.max(1, Math.round((ton * 1000) / goodsById[goods].kg)), who = 's3', id = uid();
    const price = Math.round((t.price * (q / t.quarters) * (0.35 + 0.65 * (m.km / m.route.km)) * 0.85) / 5000) * 5000;
    mutate(x => { x.chats.push({ id, tripId: t.id, ownerId: t.ownerId, senderId: who, auto: true, read: {}, msgs: [], need: { pickup, drop: t.to, goods, count, ton, quarters: q, date: t.depart, receiver: 'Anitha', receiverPhone: '9000030001', landmark: 'Bus stand road' } }); });
    actions.send(id, who, { kind: 'text', text: 'Hello. I saw your trip. I have goods on your road.' });
    actions.offer(id, who, { quarters: q, ton, price, goods, count, pickupAt: t.depart + m.etaMin * 60e3, labour: 'sender', toll: 'owner', waitMin: 60 }); return;
  }
  // Near-drop alert, and offers that ran out of time.
  for (const b of d.bookings) if (b.status === 'transit' && !b.near) { const t = d.trips.find(t => t.id === b.tripId)!, m = matchRoad(t.from, t.to, b.need.pickup, b.need.drop, 99); if (m && t.track && m.dropAt - kmNow(t) < 12) return void mutate(x => { x.bookings.find(y => y.id === b.id)!.near = true; x.notifs.unshift({ id: uid(), userId: b.senderId, role: 'sender', key: 'Truck is close to the drop place', icon: 'truck', at: now, go: ['job', { id: b.id }] }); }); }
  const old = (at: number) => now - at > d.settings.offerHours * 3600e3;
  if (d.chats.some(c => { const o = lastOffer(c); return o?.status === 'open' && old(o.at); })) mutate(x => { x.chats.forEach(c => c.msgs.forEach(m => { if (m.offer?.status === 'open' && old(m.offer.at)) m.offer.status = 'expired'; })); });
}
/** Only one browser tab plays the other person. */
export const startAutopilot = () => { const run = () => { setInterval(tick, 1000); return new Promise<void>(() => {}); }; navigator.locks ? navigator.locks.request('return-load-autopilot', run) : run(); };
