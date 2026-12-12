const fs=require('fs'),zlib=require('zlib');
const css=fs.readFileSync('base.css','utf8');
let src=fs.readFileSync('src.html','utf8');
fs.writeFileSync('index.html',src.replace('/*CSS*/',()=>css));
fs.writeFileSync('manifest.webmanifest',JSON.stringify({name:'Mi reparto',short_name:'Mi reparto',start_url:'./',scope:'./',display:'standalone',background_color:'#f6f3ee',theme_color:'#c9381a',lang:'es',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]},null,1));
fs.writeFileSync('sw.js',`const C='mi-reparto-v3';
const ASSETS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.hostname.endsWith('cartociudad.es'))return;
 // red primero para la app (siempre la última versión), caché si no hay conexión
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||u.hostname.includes('font'))){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
`);
// icono PNG: degradado coral con chincheta blanca
function png(S){
 const px=Buffer.alloc(S*S*4);
 const c1=[0xc9,0x38,0x1a],c2=[0xea,0x5a,0x2a];
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const t=(x+y)/(2*S),i=(y*S+x)*4;let col=c1.map((v,k)=>Math.round(v+(c2[k]-v)*t));
  const u=x/S,v=y/S;
  // chincheta: círculo + punta
  const cx=.5,cy=.42,R=.2,d=Math.hypot(u-cx,v-cy);
  const inTip=v>cy&&v<.78&&Math.abs(u-cx)<R*(1-(v-cy)/(.78-cy))*1.0;
  let w=(d<R||inTip)?1:0;
  if(d<R*.42)w=0;
  if(w)col=[255,255,255];
  px.set([...col,255],i);
 }
 const raw=Buffer.alloc(S*(S*4+1));for(let y=0;y<S;y++){raw[y*(S*4+1)]=0;px.copy(raw,y*(S*4+1)+1,y*S*4,(y+1)*S*4)}
 const crcT=[...Array(256)].map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (~c)>>>0};
 const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const cr=Buffer.alloc(4);cr.writeUInt32BE(crc(td));return Buffer.concat([l,td,cr])};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(S,0);ih.writeUInt32BE(S,4);ih[8]=8;ih[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
fs.writeFileSync('icon-192.png',png(192));fs.writeFileSync('icon-512.png',png(512));
const h=fs.readFileSync('index.html','utf8');new Function(h.match(/<script>\n\{([\s\S]*)\}\n<\/script>/)[1]);
console.log('build ok',h.length);
