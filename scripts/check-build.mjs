// Opens the built site (npx vite preview --port 5198 --host 127.0.0.1): PIN, wrong PIN, app, /admin/.
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }), p = await b.newPage({ viewport: { width: 390, height: 800 } }), e = []; p.on('pageerror', x => e.push(x.message)); p.on('response', r => r.status() >= 400 && e.push(r.status() + ' ' + r.url()));
await p.goto('http://127.0.0.1:5198/'); await p.getByLabel('Demo PIN').fill('1111'); console.log('wrong PIN refused:', await p.getByText('Wrong PIN').isVisible()); await p.getByLabel('Demo PIN').fill('2026'); await p.waitForTimeout(3400); console.log('app opens:', await p.getByText('Choose your language').isVisible());
await p.goto('http://127.0.0.1:5198/admin/index.html'); await p.waitForTimeout(1200); console.log('admin opens:', await p.getByText('Company team sign-in').isVisible(), p.url());
await p.setViewportSize({ width: 1366, height: 768 }); await p.getByRole("button", { name: /Super admin/ }).click(); await p.waitForTimeout(400);
for (const n of await p.getByRole("navigation").getByRole("button").all()) { await n.click(); await p.waitForTimeout(150); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) e.push((await n.innerText()) + " too wide by " + over); }
console.log("errors:", e); await b.close();
