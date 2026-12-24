// Traces the lettering of the client's logo PNG into vector paths.
import sharp from 'sharp'; import potrace from 'potrace'; import fs from 'fs';
const src='brand/logo-source.png'; const m=await sharp(src).metadata(); const k=m.width/2400; console.log(m.width,m.height);
const {data,info}=await sharp(src).flatten({background:'#fff'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
const trace=async(x,y,w,h)=>{const X=Math.round(x*k),Y=Math.round(y*k),W=Math.round(w*k),H=Math.round(h*k);const g=Buffer.alloc(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=((Y+j)*info.width+X+i)*3;g[j*W+i]=data[o]} // red channel: navy dark, amber/white bright
 const png=await sharp(g,{raw:{width:W,height:H,channels:1}}).resize(W*2).png().toBuffer();
 return new Promise(r=>potrace.trace(png,{threshold:128,optTolerance:.4,turdSize:20},(e,svg)=>{const d=svg.match(/ d="([^"]+)"/)[1];const s=1/(2*k);r(d.replace(/([A-Za-z])|(-?\d*\.?\d+)/g,(m)=>/[A-Za-z]/.test(m)?m:m).replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g,(_,a,b)=>`${(+a*s+x).toFixed(1)} ${(+b*s+y).toFixed(1)}`))}))};
const o={truck:await trace(640,225,1000,430),ret:await trace(40,790,1275,240),load:await trace(1370,790,900,240),tag:await trace(700,1095,1000,75)};
for(const a in o)console.log(a,o[a].length);
fs.writeFileSync('src/data/logo.json',JSON.stringify(o));
