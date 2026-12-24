# Return Load – demo

Front-end only demo (React). All data is made up and saved in the browser.

- Start on this computer: `npm install`, then `npm run dev`
- Hosting: Netlify builds every push to `main` using `netlify.toml`. For any other host, run `npm run build` and upload everything inside `dist/`
- Demo PIN: ask the project owner. Set `VITE_DEMO_PIN` in Netlify (Site configuration > Environment variables) to change it, then redeploy. It only keeps casual visitors out
- Admin website: `/admin/`
- Laptop: "Two phones" shows truck owner and goods sender side by side
- Real phone: open the link, then Me > Demo controls

Useful scripts
- `node scripts/e2e.mjs <folder>`: full test run (needs `npx vite --port 5199` running and Chrome)
- `node scripts/check-i18n.mjs`: finds text without a Kannada or Hindi translation
- `node scripts/check-roads.mjs`: shows which towns each road passes

Map: OpenStreetMap tiles, road shapes from OSRM. OpenStreetMap's free tile server is for light use only; for wider use set `VITE_TILE_URL` to a paid provider, or replace `src/ui/MapView.tsx` with Google Maps.
