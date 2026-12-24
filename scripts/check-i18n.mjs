// Lists text passed to t('...') that has no Kannada/Hindi translation yet.
import fs from 'fs';
const L = fs.readFileSync('src/lib/dict.ts', 'utf8').split('\n').filter(l => l.split('|').length === 3).map(l => l.split('|')), have = new Set(L.map(l => l[0])), S = new Set();
for (const f of ['auth', 'owner', 'sender', 'chat', 'job', 'me', 'shared'].map(f => `src/screens/${f}.tsx`).concat('src/ui/kit.tsx', 'src/App.tsx', 'src/phone.tsx')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(((?:[^()]|\([^()]*\))*)\)/g)) for (const q of m[1].matchAll(/'([^']+)'|"([^"]+)"/g)) { const x = q[1] ?? q[2]; if (/^[A-Z{₹]/.test(x) && x.length > 1 && !have.has(x)) S.add(x); }
const vars = L.filter(l => { const v = s => (s.match(/\{\w+\}/g) ?? []).sort().join(); return v(l[0]) !== v(l[1]) || v(l[0]) !== v(l[2]); });
console.log('translated', have.size, '| missing', [...S], '| wrong {placeholders}', vars.map(v => v[0]));
