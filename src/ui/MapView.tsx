import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LL, Route } from '../lib/geo';
import { pointAt, slice } from '../lib/geo';

/* Swap this one component for Google Maps later; nothing else knows which map is used. */
const TILES = import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TRUCK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.650a1 1 0 0 0-.22-.624l-3.480-4.350A1 1 0 0 0 17.520 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
export type Pin = { at: LL; label: string; color: string; text: string };
const same = (a: LL, b: LL) => a[0] === b[0] && a[1] === b[1];

export function MapView({ route, pins = [], truckKm, part, corridor, follow, className }: { route: Route; pins?: Pin[]; truckKm?: number; part?: [number, number]; corridor?: boolean; follow?: boolean; className?: string }) {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map>(null), truck = useRef<L.Marker>(null), done = useRef<L.Polyline>(null), moved = useRef(false), at = useRef<LL>(null);
  const key = pins.map(p => p.at.join()).join('|') + (part ?? '');
  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, attributionControl: true, zoomSnap: .25 }); map.current = m;
    m.attributionControl.setPrefix(false);
    L.tileLayer(TILES, { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(m);
    const [a, b] = part ?? [0, route.km], line = slice(route, a, b);
    if (corridor) L.polyline(line, { color: '#FFB31A', weight: 34, opacity: .28, interactive: false }).addTo(m);
    L.polyline(route.pts, { color: '#fff', weight: 9, opacity: .9, interactive: false }).addTo(m);
    L.polyline(route.pts, { color: '#6C84B8', weight: 5, interactive: false }).addTo(m);
    const main = L.polyline(line, { color: '#0A1F48', weight: 6, interactive: false }).addTo(m);
    done.current = L.polyline([], { color: '#0E7A4B', weight: 6, interactive: false }).addTo(m);
    pins.forEach(p => L.marker(p.at, { keyboard: false, title: p.label, icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 34], html: `<div class="pin" style="background:${p.color}"><span>${p.text}</span></div>` }) }).addTo(m));
    m.fitBounds((part ? main : L.polyline(route.pts)).getBounds(), { paddingTopLeft: [36, 46], paddingBottomRight: [36, 26], animate: false });
    m.on('dragstart zoomstart', e => { if ((e as any).originalEvent || e.type === 'dragstart') moved.current = true; });
    const ro = new ResizeObserver(() => m.invalidateSize({ animate: false })); ro.observe(el.current!);
    return () => { ro.disconnect(); m.remove(); truck.current = null; };
  }, [route, key]);
  useEffect(() => {
    const m = map.current; if (!m || truckKm === undefined) return;
    const p = pointAt(route, truckKm);
    if (!truck.current) { truck.current = L.marker(p, { zIndexOffset: 1000, keyboard: false, icon: L.divIcon({ className: '', iconSize: [46, 46], iconAnchor: [23, 23], html: `<div class="truckpin">${TRUCK}</div>` }) }).addTo(m); if (follow) m.setView(p, 11, { animate: false }); }
    else if (!at.current || !same(at.current, p)) truck.current.setLatLng(p);
    at.current = p; done.current?.setLatLngs(slice(route, part?.[0] ?? 0, Math.max(truckKm, part?.[0] ?? 0)));
    if (follow && !moved.current && !m.getBounds().pad(-.25).contains(p)) m.panTo(p, { animate: true });
  }, [truckKm, route, key]);
  return <div className={`relative ${className}`}><div ref={el} className="absolute inset-0" role="application" aria-label="Map" />
    <div className="absolute bottom-3 left-3 z-[5] flex flex-col overflow-hidden rounded-xl bg-white shadow-md">
      {[['+', 1], ['−', -1]].map(([s, n]) => <button key={s} aria-label={n === 1 ? 'Zoom in' : 'Zoom out'} className="grid h-11 w-11 place-items-center text-2xl font-semibold text-navy active:bg-mist" onClick={() => { moved.current = true; map.current?.setZoom(map.current.getZoom() + (n as number)); }}>{s}</button>)}
    </div></div>;
}
