import raw from '../data/routes.json';
import { PLACES, placeById } from '../data/places';

export type LL = [number, number];
export type Route = { km: number; min: number; pts: LL[]; cum: number[] };
const R = raw as Record<string, { km: number; min: number; p: string }>;
const cache = new Map<string, Route | null>();

function decode(s: string): LL[] {
  let i = 0, a = 0, b = 0; const out: LL[] = [];
  const n = () => { let x = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; x |= (c & 31) << k; k += 5; } while (c >= 32); return x & 1 ? ~(x >> 1) : x >> 1; };
  while (i < s.length) { a += n(); b += n(); out.push([a / 1e5, b / 1e5]); }
  return out;
}
const rad = Math.PI / 180;
export function dist(a: LL, b: LL) {
  const x = (b[1] - a[1]) * Math.cos(((a[0] + b[0]) / 2) * rad), y = b[0] - a[0];
  return Math.hypot(x, y) * 111.2;
}
/** Real road between two cities. Works in both directions. */
export function getRoute(from: string, to: string): Route | null {
  const key = from + '-' + to;
  if (cache.has(key)) return cache.get(key)!;
  const f = R[key], r = f ?? R[to + '-' + from];
  if (!r) { cache.set(key, null); return null; }
  const pts = decode(r.p); if (!f) pts.reverse();
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const k = r.km / cum[cum.length - 1];
  const route = { km: r.km, min: r.min, pts, cum: cum.map(c => c * k) };
  cache.set(key, route); return route;
}
/** Nearest point on the road: how far off it is, and how far along. */
export function project(route: Route, lat: number, lng: number) {
  let best = 1e9, at = 0; const c = Math.cos(lat * rad);
  for (let i = 1; i < route.pts.length; i++) {
    const [ay, ax] = route.pts[i - 1], [by, bx] = route.pts[i];
    const dx = (bx - ax) * c, dy = by - ay, px = (lng - ax) * c, py = lat - ay;
    const u = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1e-12)));
    const d = Math.hypot(px - u * dx, py - u * dy) * 111.2;
    if (d < best) { best = d; at = route.cum[i - 1] + u * (route.cum[i] - route.cum[i - 1]); }
  }
  return { off: best, at };
}
export function pointAt(route: Route, km: number): LL {
  const k = Math.max(0, Math.min(route.km, km));
  let lo = 0, hi = route.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (route.cum[m] <= k) lo = m; else hi = m; }
  const u = (k - route.cum[lo]) / (route.cum[hi] - route.cum[lo] || 1), a = route.pts[lo], b = route.pts[hi];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
export function slice(route: Route, a: number, b: number): LL[] {
  const mid = route.pts.filter((_, i) => route.cum[i] > a && route.cum[i] < b);
  return [pointAt(route, a), ...mid, pointAt(route, b)];
}
export const nearestPlace = (p: LL) => PLACES.reduce((m, q) => (dist(p, [q.lat, q.lng]) < dist(p, [m.lat, m.lng]) ? q : m));

/** The heart of the product: does this road pass both places, in the right order? */
export function matchRoad(from: string, to: string, pickup: string, drop: string, corridor: number) {
  const r = getRoute(from, to); if (!r || pickup === drop) return null;
  const a = placeById[pickup], b = placeById[drop];
  const p = project(r, a.lat, a.lng), d = project(r, b.lat, b.lng);
  // A city's own start/end point always counts, even if the highway starts at its edge.
  if (pickup === from) { p.off = 0; p.at = 0; } if (drop === to) { d.off = 0; d.at = r.km; }
  if (p.off > corridor || d.off > corridor || d.at - p.at < 5) return null;
  return { pickAt: p.at, dropAt: d.at, km: Math.round(d.at - p.at), etaMin: (p.at / r.km) * r.min, route: r };
}
/** Towns the road passes, in order. */
export function townsOn(from: string, to: string, corridor = 5) {
  const r = getRoute(from, to); if (!r) return [];
  return PLACES.filter(p => p.id !== from && p.id !== to).map(p => ({ p, ...project(r, p.lat, p.lng) }))
    .filter(x => x.off <= corridor && x.at > 8 && x.at < r.km - 8).sort((a, b) => a.at - b.at);
}
export function roadKm(a: string, b: string) {
  const r = getRoute(a, b); if (r) return r.km;
  const x = placeById[a], y = placeById[b]; return Math.round(dist([x.lat, x.lng], [y.lat, y.lng]) * 1.2);
}
