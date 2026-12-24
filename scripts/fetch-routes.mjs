// Builds src/data/routes.json: real road shapes between cities (OpenStreetMap data via OSRM).
import fs from 'fs'; import { PLACES } from './places.mjs';
// Main highways that the shortest-time route would otherwise miss (lng,lat).
const VIA = { 'blr-has': '76.3880,12.9060', 'blr-mlr': '76.3880,12.9060', 'blr-shi': '76.2570,13.3140' };
// Usage: node scripts/fetch-routes.mjs [blr-has ...]  (no names = fetch everything)
const only = process.argv.slice(2), file = 'src/data/routes.json';
const c = PLACES.filter(p=>p[6]); const out = only.length ? JSON.parse(fs.readFileSync(file)) : {};
const dec=(s)=>{let i=0,a=0,b=0,r=[];const n=()=>{let x=0,k=0,c;do{c=s.charCodeAt(i++)-63;x|=(c&31)<<k;k+=5}while(c>=32);return x&1?~(x>>1):x>>1};while(i<s.length){a+=n();b+=n();r.push([a/1e5,b/1e5])}return r};
const enc=(pts)=>{let o='',a=0,b=0;const w=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){o+=String.fromCharCode((32|(v&31))+63);v>>=5}o+=String.fromCharCode(v+63)};for(const p of pts){const x=Math.round(p[0]*1e5),y=Math.round(p[1]*1e5);w(x-a);w(y-b);a=x;b=y}return o};
const simp=(p,t)=>{const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[i,j]=st.pop();let m=0,k=-1;const[ax,ay]=p[i],[bx,by]=p[j],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1e-12;for(let q=i+1;q<j;q++){const u=Math.max(0,Math.min(1,((p[q][0]-ax)*dx+(p[q][1]-ay)*dy)/L));const d=Math.hypot(p[q][0]-ax-u*dx,p[q][1]-ay-u*dy);if(d>m){m=d;k=q}}if(m>t){keep[k]=1;st.push([i,k],[k,j])}}return p.filter((_,i)=>keep[i])};
for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const A=c[i],B=c[j],key=A[0]+'-'+B[0];if(only.length&&!only.includes(key))continue;let ok=0;const via=VIA[key]?VIA[key]+';':'';
 for(let t=0;t<5&&!ok;t++){try{const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${A[5]},${A[4]};${via}${B[5]},${B[4]}?overview=full&geometries=polyline`);const d=await r.json();const R=d.routes[0];const s=simp(dec(R.geometry),0.0005);out[A[0]+'-'+B[0]]={km:Math.round(R.distance/1000),min:Math.round(R.duration/60*1.3),p:enc(s)};ok=1;console.log(A[1],B[1],out[A[0]+'-'+B[0]].km,s.length)}catch(e){console.log('retry',e.message)}await new Promise(r=>setTimeout(r,1000))}}
fs.writeFileSync(file,JSON.stringify(out));
