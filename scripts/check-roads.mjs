// Shows which towns each seeded road passes (within 5 km). Run after changing routes.
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, logLevel: 'error', optimizeDeps: { noDiscovery: true } }), g = await s.ssrLoadModule('/src/lib/geo.ts');
for (const [a, b] of [['blr','has'],['blr','mys'],['blr','hub'],['blr','mlr'],['blr','dav'],['blr','cbe'],['blr','che'],['blr','hyd'],['blr','shi'],['blr','bel'],['tum','blr'],['has','mlr'],['tum','mlr'],['tum','has']]) console.log(a, b, g.getRoute(a, b).km + 'km', g.townsOn(a, b).map(t => t.p.en + '@' + Math.round(t.at)).join(', '));
await s.close();
