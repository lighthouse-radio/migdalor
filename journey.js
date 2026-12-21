// Deep scroll — a hidden, endless journey below the player.
// Loaded by index.html only after playback started and the listener scrolled.
// Never touches the audio: it only reads the page's `playing` flag and calls togglePlay().
(function () {
'use strict';
if (window.__journey) return;
window.__journey = true;

const root = document.getElementById('journey');
if (!root) return;
const isPlaying = () => typeof playing !== 'undefined' && !!playing;
const LITE = matchMedia('(pointer:coarse)').matches;          // phones/tablets: lighter everything
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── styles (scoped to the journey) ──
const css = `
#journey{overflow:hidden;background:var(--sky-100,#CC7722)}
#journey .chunk{position:absolute;left:0;width:100%}
#journey .chunk>svg{position:absolute;inset:0 auto auto 0;overflow:visible;display:block}
#journey .p{transform-box:fill-box;transform-origin:center;transform:scale(calc(1 + var(--b,0) * .07))}
#journey .wv{transform:translateX(calc(var(--b,0) * 4px))}
#journey .sw{transform-box:fill-box;transform-origin:50% 0;transform:rotate(calc(var(--b,0) * 8deg))}
#journey .tw{animation:jtw 4s ease-in-out infinite}
@keyframes jtw{50%{opacity:.15}}
#journey .blink{transform-box:fill-box;transform-origin:center;animation:jblink 9s infinite}
@keyframes jblink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
#jship{position:absolute;left:0;top:0;width:120px;height:140px;z-index:5;pointer-events:none}
#jship svg{overflow:visible;display:block}
#jship .wake{display:none}
#jship.sail .wheels{display:none}
#jship.sail .wake{display:inline}
#jship.sail .bob{animation:jbob 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes jbob{25%{transform:rotate(3deg)}75%{transform:rotate(-3deg)}}
#jship .beam{opacity:0;transition:opacity 1s}
.j-playing #jship .beam{opacity:1}
#jship .lampoff{transition:opacity .6s}
.j-playing #jship .lampoff{opacity:0}
#journey .puff{position:absolute;border-radius:50%;pointer-events:none;z-index:4;filter:blur(2px);animation:jpuff 4.6s ease-out forwards}
@keyframes jpuff{from{transform:translate(0,0) scale(.35);opacity:.85}to{transform:translate(var(--dx),var(--dy)) scale(3);opacity:0}}
#journey .burst{position:absolute;border-radius:50%;pointer-events:none;z-index:6;filter:blur(3px);animation:jburst 2.2s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes jburst{from{transform:translate(0,0) scale(.3);opacity:1}60%{opacity:.7}to{transform:translate(var(--dx),var(--dy)) scale(3.2);opacity:0}}
.j-lite #journey .puff,.j-lite #journey .burst{filter:none}
#journey .cr{position:absolute;width:96px;height:96px;margin:-48px 0 0 -48px;cursor:pointer;z-index:3;-webkit-tap-highlight-color:transparent;transition:transform .7s,opacity .7s,filter .7s}
#journey .cr svg{width:100%;height:100%;overflow:visible;display:block}
#journey .cr.gone{transform:scale(1.7);opacity:0;filter:blur(8px) hue-rotate(200deg);pointer-events:none}
.j-lite #journey .cr.gone{filter:none}
#journey .cr.big{width:150px;height:150px;margin:-75px 0 0 -75px}
#journey .cr.float svg{animation:jfloat 6s ease-in-out infinite}
@keyframes jfloat{50%{transform:translateY(-12px)}}
#journey .cr.fly{animation:jfly 20s ease-in-out infinite alternate;z-index:6}
@keyframes jfly{from{translate:-140px 30px}to{translate:140px -30px}}
#journey .cr.drift{animation:jdrift 26s ease-in-out infinite alternate;z-index:6}
@keyframes jdrift{from{translate:-60px 0}to{translate:60px -40px}}
#journey .cr.lurk svg{animation:jlurk 10s ease-in-out infinite}
@keyframes jlurk{0%,100%{opacity:.95}50%{opacity:.5}}
#jvig{position:fixed;inset:0;pointer-events:none;z-index:8000;opacity:0;transition:opacity 1.2s;background:radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(10,5,16,.55) 100%)}
#jvig.show{opacity:1}
#jmini{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;z-index:9000;display:flex;align-items:center;gap:6px;padding:5px;border-radius:99px;background:rgba(20,12,18,.86);color:#F6EAD8;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transform:translate(-50%,-180%);transition:transform .35s}
#jmini.show{transform:translate(-50%,0)}
#jmini button{width:44px;height:44px;border-radius:50%;border:0;background:none;color:inherit;display:grid;place-items:center;cursor:pointer;padding:0}
#jmini button:focus-visible{outline:2px solid #F6EAD8;outline-offset:2px}
#jmini .eq{display:flex;gap:3px;align-items:center;height:28px;padding:0 4px}
#jmini .eq i{width:3px;height:6px;background:#F6EAD8;border-radius:2px}
#jmini .ip{display:none}.j-playing #jmini .ip{display:block}.j-playing #jmini .ia{display:none}
@media(prefers-reduced-motion:reduce){#journey *,#jmini,#jvig{animation:none!important;transition:none!important}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
if (LITE) document.documentElement.classList.add('j-lite');

const mini = document.createElement('div');
mini.id = 'jmini';
mini.innerHTML = `<button class="jm-play" aria-label="נגן/עצור"><svg class="ia" width="18" height="18" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><svg class="ip" width="18" height="18" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill="currentColor"/></svg></button><div class="eq"><i></i><i></i><i></i><i></i><i></i></div><button class="jm-up" aria-label="חזרה לראש העמוד"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 4l8 9h-5v7H9v-7H4z" fill="currentColor"/></svg></button>`;
const vig = document.createElement('div'); vig.id = 'jvig';
document.body.appendChild(vig); document.body.appendChild(mini);

// ── drawing helpers ──
const CH = 1200, INK = '#1E120C', ik = ' stroke="#1E120C" stroke-width="1.5" stroke-linejoin="round"';
const BI = {
  dunes:  {bg:'#B5652E',sh:'#7E3A18',hi:'#D99A5A',road:'#D9B48A',cr:['wraith','sandworm','ufo']},
  sea:    {bg:'#40345E',sh:'#2E2448',hi:'#8A74B8',water:1,cr:['whale','serpent','kraken']},
  mush:   {bg:'#2E2440',sh:'#1A1428',hi:'#5C4870',acc:'#A9461A',road:'#3E3256',cr:['goblin','mushfolk','moth']},
  crystal:{bg:'#1A1428',sh:'#0E0A18',hi:'#B79AD8',road:'#2E2445',sky:1,cr:['alien','spirit','ufo']},
  swamp:  {bg:'#2F3330',sh:'#1C201E',hi:'#7E8C66',water:1,cr:['witch','wisp','serpent']},
  eyes:   {bg:'#5E416E',sh:'#432C52',hi:'#8A6A9E',acc:'#7E3A18',road:'#8A6A9E',cr:['moth','shadow','spirit']},
  forest: {bg:'#5A2A14',sh:'#38180A',hi:'#A9562A',road:'#8A4A26',cr:['witch','goblin','shadow']},
  moon:   {bg:'#8E84A0',sh:'#6A6080',hi:'#B4AAC4',road:'#A69CB8',sky:1,cr:['ufo','alien','spirit']},
  snow:   {bg:'#C4BDD2',sh:'#958AAE',hi:'#E4DFEC',road:'#ADA4C2',cr:['yeti','yeti','spirit']}
};
const KEYS = Object.keys(BI), LAND = KEYS.filter(k => !BI[k].water);
const mk = s => { s = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); };
const f1 = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const E = (x,y,rx,ry,f,ex='') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}"${ex}/>`;
const C = (x,y,r,f,ex='') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${ex}/>`;
const P = (d,f,ex='') => `<path d="${d}" fill="${f}"${ex}/>`;
const L = (d,c,w=1.5,ex='') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${ex}/>`;
const G = (x,y,inner,ex='') => `<g transform="translate(${f1(x)} ${f1(y)})"${ex}>${inner}</g>`;
const SH = (x,y,rx,ry,a=.35) => E(x,y,rx,ry,`rgba(8,4,12,${a})`);
const glowEyes = (x1,x2,y,c='#E07A3A',r=1.8) => `<g class="tw">${C(x1,y,r,c)+C(x2,y,r,c)}</g>`;
function blob(R,x,y,r,n=9,j=.35){const p=[];for(let k=0;k<n;k++){const a=k/n*6.283,rr=r*(1-j/2+R()*j);p.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.8])}
  const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(p[0],p[1]),d=`M${f1(s[0])} ${f1(s[1])}`;
  for(let k=1;k<=n;k++){const a=p[k%n],b=m(a,p[(k+1)%n]);d+=` Q${f1(a[0])} ${f1(a[1])} ${f1(b[0])} ${f1(b[1])}`}return d+'Z'}

// ── creatures (drawn around 0,0 in a -48..48 box) ──
const CR = {
  wraith:()=>SH(4,34,20,6)+P('M0 -34 C14 -34 18 -10 20 30 L12 24 L6 32 L0 24 L-6 32 L-12 24 L-20 30 C-18 -10 -14 -34 0 -34Z','#1E1218',ik)+E(0,-18,8,9,'#050205')+glowEyes(-3,3,-18)+L('M16 4 L22 12','#1E1218',2)+`<g class="p">${C(24,16,12,'rgba(255,226,122,.18)')}</g>`+C(24,16,4,'#FFE27A',ik),
  sandworm:()=>[[-30,10],[-10,4],[10,10]].map(([x,y])=>E(x,y+8,13,4,'rgba(8,4,12,.3)')+P(`M${x-11} ${y+6} A11 13 0 0 1 ${x+11} ${y+6}Z`,'#5A2A14',ik)+L(`M${x-6} ${y-4} L${x-6} ${y+5} M${x} ${y-6} L${x} ${y+5} M${x+6} ${y-4} L${x+6} ${y+5}`,'#2E1408',1)).join('')+C(32,0,15,'#5A2A14',ik)+C(32,0,9,'#0E0404')+[0,1,2,3,4,5,6,7].map(k=>{const a=k*.785,x=32+Math.cos(a)*9,y=Math.sin(a)*9;return `<polygon points="${f1(x)},${f1(y)} ${f1(32+Math.cos(a+.2)*5)},${f1(Math.sin(a+.2)*5)} ${f1(32+Math.cos(a-.2)*5)},${f1(Math.sin(a-.2)*5)}" fill="#E8DCC8"/>`}).join(''),
  ufo:()=>SH(0,36,22,6,.3)+P('M-14 4 L14 4 L24 34 L-24 34Z','rgba(200,230,255,.16)')+E(0,0,30,10,'#3E3850',ik)+E(0,2,22,4,'none',' stroke="#1E120C" stroke-width="1" opacity=".6"')+P('M-13 -2 A13 12 0 0 1 13 -2Z','#1E1830',ik)+E(0,-6,5,3,'rgba(200,230,255,.5)')+[-20,-7,7,20].map((x,i)=>C(x,3,2.3,'#E0503A',` class="tw" style="animation-delay:-${i*.7}s"`)).join(''),
  whale:(sky)=>P('M0 -44 C22 -40 24 8 10 34 L0 40 L-10 34 C-24 8 -22 -40 0 -44Z','#2A2240',ik)+P('M0 38 C-12 46 -22 44 -24 52 C-10 50 -4 48 0 44 C4 48 10 50 24 52 C22 44 12 46 0 38Z','#2A2240',ik)+L('M-8 -10 L-2 6 M6 -18 L10 -4 M-4 14 L4 22','#6A5A8A',1.2)+C(-11,-26,1.8,'#D9B8E8')+C(11,-26,1.8,'#D9B8E8')+[[-6,10],[8,4],[2,-6]].map(([x,y])=>C(x,y,1.5,'#8A7AA8')).join('')+`<g class="p">${C(0,-50,4,'#B4AAC4')+C(-6,-56,3,'#B4AAC4')+C(6,-57,3,'#B4AAC4')}</g>`+(sky?'':E(0,0,34,52,'none',' stroke="#8A74B8" stroke-width="2" opacity=".6"')),
  serpent:()=>[-26,-2,22].map(x=>E(x,8,12,4,'none',' stroke="#8A74B8" stroke-width="2"')+P(`M${x-9} 8 A9 11 0 0 1 ${x+9} 8Z`,'#2E5A54',ik)+`<polygon points="${x-3},-2 ${x},-8 ${x+3},-2" fill="#1E3A36"${ik}/>`).join('')+P('M30 6 Q40 -10 48 -4 Q44 4 34 8Z','#2E5A54',ik)+E(42,-4,2.4,1,'#E07A3A'),
  kraken:()=>[-30,-10,10,30].map((x,i)=>{const d=`M${x} 30 Q${x+(i%2?14:-14)} 0 ${x} -20 Q${x+(i%2?-10:10)} -34 ${x+(i%2?-4:4)} -38`;return `<g class="sw">${L(d,INK,11)+L(d,'#6E2412',8)+L(d,'#A9461A',2,' stroke-dasharray="1 7"')}</g>`+E(x,32,10,3,'none',' stroke="#8A74B8" stroke-width="2"')}).join(''),
  goblin:()=>SH(0,32,14,4)+E(0,18,10,14,'#4E5A2A',ik)+P('M-12 -6 L-26 -14 L-11 0Z','#4E5A2A',ik)+P('M12 -6 L26 -14 L11 0Z','#4E5A2A',ik)+C(0,-2,12,'#4E5A2A',ik)+glowEyes(-5,5,-4,'#E0503A',2.2)+P('M-6 4 L-4 8 L-2 4 L0 8 L2 4 L4 8 L6 4Z','#E8DCC8')+P('M-14 -8 L-2 -40 L4 -30 L14 -8Z','#2B2438',ik),
  mushfolk:()=>SH(0,32,16,4)+P('M-7 30 L-5 -2 L5 -2 L7 30Z','#B8A898',ik)+E(-3,12,2.4,3.5,'#0E0A0A')+E(3,12,2.4,3.5,'#0E0A0A')+C(-3,13,.9,'#E07A3A')+C(3,13,.9,'#E07A3A')+`<g class="p">${P('M-26 2 Q-24 -28 0 -28 Q24 -28 26 2 Q12 -4 0 2 Q-12 -4 -26 2Z','#7E3A18',ik)+C(-10,-14,3.5,'#C9B8A0',' opacity=".7"')+C(7,-18,2.5,'#C9B8A0',' opacity=".7"')+C(14,-8,2.5,'#C9B8A0',' opacity=".7"')}</g>`,
  spirit:()=>[-12,-4,4,12].map((x,i)=>L(`M${x} 6 q${i%2?5:-5} 12 0 22 q${i%2?-5:5} 10 0 18`,'#C9C2D6',2,' opacity=".5"')).join('')+P('M-18 8 Q-20 -28 0 -28 Q20 -28 18 8 Q9 2 0 8 Q-9 2 -18 8Z','rgba(201,194,214,.6)',' stroke="#1E120C" stroke-width="1" opacity=".9"')+E(-6,-12,3.5,5,'#0A060C')+E(6,-12,3.5,5,'#0A060C')+E(0,-1,2.5,4,'#0A060C'),
  witch:()=>SH(10,54,22,5,.25)+L('M-36 14 L30 2','#3A2414',3)+P('M30 2 L46 -6 L48 10Z','#5A3A20',ik)+P('M-10 10 L-34 30 L-20 22 L-24 32 L-4 22Z','#1A1020',ik)+P('M-12 12 Q-4 -10 6 10Z','#1A1020',ik)+C(-3,-6,6,'#6A7A4E',ik)+glowEyes(-5,-1,-7,'#FFE27A',1.1)+E(-3,-12,13,3,'#1A1020',ik)+P('M-9 -12 L-2 -28 L8 -36 L4 -12Z','#1A1020',ik),
  moth:()=>`<g class="p">${E(-17,-8,17,13,'#3A2E30',ik)+E(17,-8,17,13,'#3A2E30',ik)+E(-12,12,10,9,'#5A2A14',ik)+E(12,12,10,9,'#5A2A14',ik)+C(-17,-8,6,'#C8642A',ik)+C(17,-8,6,'#C8642A',ik)+C(-17,-8,2.4,'#0A0404')+C(17,-8,2.4,'#0A0404')}</g>`+E(0,2,4,17,'#120A0A')+glowEyes(-1.5,1.5,-12,'#E0503A',1.2)+L('M-2 -14 Q-8 -28 -16 -30 M2 -14 Q8 -28 16 -30',INK,1.5),
  shadow:()=>E(10,40,10,28,'rgba(8,4,12,.35)',' transform="rotate(-20 10 40)"')+L('M-6 -10 Q-22 10 -18 38 M6 -10 Q22 10 18 38','#0E0A12',3)+E(0,6,7,26,'#0E0A12')+E(0,-28,7,9,'#0E0A12')+C(-2.5,-29,1.3,'#F6EAD8')+C(2.5,-29,1.3,'#F6EAD8'),
  yeti:()=>SH(4,40,26,7,.3)+E(-22,6,8,18,'#D6D0DE',ik)+E(22,6,8,18,'#D6D0DE',ik)+E(0,10,20,30,'#D6D0DE',ik)+[[-10,-2],[6,8],[-4,20],[10,-8],[-12,14],[4,26]].map(([x,y])=>L(`M${x} ${y} l3 7`,'#958AAE',1.2)).join('')+C(0,-24,14,'#D6D0DE',ik)+E(0,-21,8,8,'#4A3E5A')+glowEyes(-3,3,-23,'#E07A3A',1.8)+P('M-4 -15 L-2 -12 L0 -15 L2 -12 L4 -15','none',' stroke="#E8DCC8" stroke-width="1"'),
  alien:()=>SH(2,36,12,4)+L('M-5 6 Q-16 18 -14 32 M5 6 Q16 18 14 32','#4E6A66',2.5)+E(0,18,6,14,'#4E6A66',ik)+P('M0 -38 C18 -38 17 -12 0 4 C-17 -12 -18 -38 0 -38Z','#5E7E78',ik)+E(-7,-16,6,3.2,'#050505',' transform="rotate(30 -7 -16)"')+E(7,-16,6,3.2,'#050505',' transform="rotate(-30 7 -16)"')+C(-8,-17,.9,'#C8F0E0')+C(6,-17,.9,'#C8F0E0'),
  wisp:()=>`<g class="p">${C(0,0,16,'rgba(200,224,122,.16)')+C(0,0,8,'rgba(220,240,160,.45)')}</g>`+C(0,0,4,'#F0F8D0')+C(-8,10,2.5,'rgba(220,240,160,.5)')+C(-14,18,1.6,'rgba(220,240,160,.3)')
};
const CRCLS = {ufo:'float',spirit:'float lurk',witch:'fly',moth:'float',whale:'big',wisp:'float',yeti:'big',shadow:'lurk'};

// ── world state ──
let W=0,cx=0,amp=0,seed0=1,ph=[0,0,0],seq=[],chunks=[],killed=new Set();
let B=0,shipX=0,shipY=80,beamA=0;

function px(y){const x=cx+amp*(.55*Math.sin(y/520+ph[0])+.3*Math.sin(y/210+ph[1])+.15*Math.sin(y/90+ph[2]));return cx+(x-cx)*clamp(y/320,0,1)}
// each landscape lasts 4–7 chunks (≈5,000–8,500px) before the next one
function biome(i){
  const run=(r,prev)=>{const pool=seq.length?KEYS:LAND;let k=prev;while(k===prev)k=pool[Math.floor(r()*pool.length)];const n=4+Math.floor(r()*4);for(let j=0;j<n;j++)seq.push(k)};
  while(seq.length<=i)run(mk(seed0*31+seq.length*977),seq[seq.length-1]);return seq[i]}
const seam=(i,x)=>70+28*Math.sin(x/70+i*1.7)+12*Math.sin(x/23+i);
function tb(y){const i=Math.max(0,Math.floor(y/CH)),l=y-i*CH;if(i>0&&biome(i-1)!==biome(i)&&l<seam(i,px(y)))return BI[biome(i-1)];return BI[biome(i)]}

const waves=(sp,b,n)=>sp(n,40,(x,y)=>L(`M${f1(x)} ${f1(y)} q6 -6 12 0 q6 -6 12 0`,b.hi,2,' class="wv" opacity=".6"'));
const DECOR = {
  dunes(R,b,sp){let s='';
    s+=sp(14,40,(x,y)=>{const w=80+R()*150,h=20+R()*22;return P(`M${f1(x-w/2)} ${f1(y)} Q${f1(x)} ${f1(y-h)} ${f1(x+w/2)} ${f1(y)} Q${f1(x)} ${f1(y-h*.3)} ${f1(x-w/2)} ${f1(y)}Z`,b.sh,' opacity=".6"')+L(`M${f1(x-w/2)} ${f1(y)} Q${f1(x)} ${f1(y-h)} ${f1(x+w/2)} ${f1(y)}`,INK,1.2,' opacity=".6"')});
    s+=sp(5,70,(x,y)=>{const k=.7+R()*.7,q=(a,c)=>`${f1(x+a*k)},${f1(y+c*k)}`;return SH(x+16*k,y+2,26*k,6*k)+`<polygon points="${q(-16,0)} ${q(-11,-42)} ${q(-4,-72)} ${q(2,-54)} ${q(7,-90)} ${q(13,-34)} ${q(17,0)}" fill="#8E4018"${ik}/><polygon points="${q(2,-54)} ${q(7,-90)} ${q(13,-34)} ${q(17,0)} ${q(4,0)}" fill="#9A80B0" opacity=".8"/>`});
    s+=sp(3,60,(x,y)=>[0,1,2,3].map(j=>L(`M${f1(x-10+j*7)} ${f1(y)} q4 -14 ${j%2?6:-4} -20`,'#E8DCC8',2.5)).join('')+C(x+18,y-4,5,'#E8DCC8',ik)+C(x+16,y-5,1.2,INK)+C(x+20,y-5,1.2,INK));
    s+=sp(30,30,(x,y)=>E(x,y,2+R()*4,1.5+R()*2,b.sh));return s},
  sea(R,b,sp){let s='';
    s+=sp(2,130,(x,y)=>{const d=blob(R,x,y,36+R()*30);return P(d,'none',` stroke="${b.hi}" stroke-width="9" opacity=".5"`)+P(d,'#5A4A3A',ik)+P(blob(R,x-4,y-4,14,6),'#3A2E26',ik)});
    s+=waves(sp,b,45);
    s+=sp(5,60,(x,y)=>P(blob(R,x,y,6+R()*8,6),'#1E1830',ik));return s},
  mush(R,b,sp){let s='';
    s+=sp(35,20,(x,y)=>C(x,y,1.5+R()*3,b.hi,' opacity=".5"'));
    s+=sp(7,80,(x,y)=>{const r=24+R()*28;return C(x+r*.3,y+r*.35,r,'rgba(6,2,10,.45)')+`<g class="p">${C(x,y,r,b.acc,ik)+C(x,y,r*.55,'none',` stroke="${INK}" stroke-width="1" opacity=".5"`)+[0,1,2,3,4].map(k=>C(x+Math.cos(k*1.3+r)*r*.62,y+Math.sin(k*1.3+r)*r*.62,r*.11,'#C9B8A0',' opacity=".6"')).join('')}</g>`});
    s+=sp(25,20,(x,y)=>C(x,y,1.8,'#C8E07A',` class="tw" style="animation-delay:-${f1(R()*4)}s"`));return s},
  crystal(R,b,sp){let s='';
    s+=sp(60,10,(x,y)=>C(x,y,R()<.15?2.2:1.2,'#B79AD8',` class="tw" style="animation-delay:-${f1(R()*4)}s"`));
    s+=sp(7,70,(x,y)=>{let g=E(x,y+4,34,10,'rgba(111,184,168,.18)',' class="p"');[[-16,.7],[0,1],[15,.8]].forEach(([o,k])=>{const h=50*k*(.8+R()*.5),w=10*k,X=x+o,q=(a,c)=>`${f1(X+a)},${f1(y+c)}`;
      g+=`<polygon points="${q(0,-h)} ${q(w,-h*.35)} ${q(w*.6,0)} ${q(-w*.6,0)} ${q(-w,-h*.35)}" fill="${o?'#4A3C70':'#6FB8A8'}"${ik}/>`+L(`M${f1(X)} ${f1(y-h)} L${f1(X)} ${f1(y)}`,INK,1,' opacity=".5"')});return g});return s},
  swamp(R,b,sp){let s='';
    s+=sp(8,40,(x,y)=>P(blob(R,x,y,30+R()*40),b.hi,' opacity=".12"'));
    s+=waves(sp,b,20);
    s+=sp(10,60,(x,y)=>{const r=8+R()*6;return P(`M${f1(x)} ${f1(y)} L${f1(x+r)} ${f1(y-3)} A${f1(r)} ${f1(r*.8)} 0 1 0 ${f1(x+r)} ${f1(y+3)}Z`,'#3E4A2E',ik)});
    s+=sp(4,90,(x,y)=>{let g=SH(x+10,y+8,30,10,.3)+C(x,y,7,'#1E1A18',ik);for(let k=0;k<6;k++){const a=R()*6.28,l=24+R()*22,mx=x+Math.cos(a)*l*.5+(R()-.5)*10,my=y+Math.sin(a)*l*.5+(R()-.5)*10;g+=L(`M${f1(x)} ${f1(y)} Q${f1(mx)} ${f1(my)} ${f1(x+Math.cos(a)*l)} ${f1(y+Math.sin(a)*l)}`,'#1E1A18',2.5)}return g});
    s+=sp(20,30,(x,y)=>C(x,y,1.5+R()*2,'none',` stroke="${b.hi}" stroke-width="1" class="tw" style="animation-delay:-${f1(R()*4)}s"`));return s},
  eyes(R,b,sp){let s='';
    s+=sp(40,30,(x,y)=>L(`M${f1(x-4)} ${f1(y-6)} L${f1(x)} ${f1(y)} L${f1(x+4)} ${f1(y-6)}`,b.sh,1.5));
    s+=sp(11,60,(x,y)=>{const k=.8+R()*.6,glow=R()<.3;return `<g class="p">`+G(x,y,[0,1,2,3,4,5,6,7].map(j=>E(0,-14*k,6*k,11*k,b.acc,ik+` transform="rotate(${j*45})"`)).join('')+C(0,0,9*k,'#D8C8B8',ik)+`<g class="blink" style="animation-delay:-${f1(R()*9)}s">${C(0,0,4.5*k,glow?'#E0503A':'#0A0404')+C(0,0,1.6*k,'#0A0404')}</g>`)+'</g>'});return s},
  forest(R,b,sp){let s='';
    s+=sp(30,30,(x,y)=>L(`M${f1(x)} ${f1(y)} l6 -3`,b.sh,1.5));
    const t=[];sp(20,60,(x,y)=>{t.push([x,y,16+R()*14]);return ''});t.sort((a,c)=>a[1]-c[1]);
    t.forEach(([x,y,r])=>{s+=E(x+r*.5,y+r*.6,r*1.3,r*.8,b.sh,' opacity=".8"');let cr='';[[0,0,1],[-.6,-.3,.7],[.6,-.4,.7],[0,-.8,.6]].forEach(([a,c,k],j)=>cr+=C(x+a*r,y+c*r,r*k,j%2?'#A9562A':'#7E3A18',ik));
      s+=`<g class="p">${cr}</g>`+[0,1,2].map(j=>L(`M${f1(x+r*.2+j*5)} ${f1(y+r*.5)} l5 -6`,INK,1,' opacity=".5"')).join('')});
    s+=sp(6,40,(x,y)=>glowEyes(x-3,x+3,y,'#FFE27A',1.3));return s},
  moon(R,b,sp){let s='';
    s+=sp(40,10,(x,y)=>C(x,y,1+R()*2,b.sh));
    s+=sp(9,50,(x,y)=>{const r=10+R()*34;return C(x,y,r,b.sh,ik)+C(x-r*.15,y-r*.15,r*.78,'#7E7494')});
    s+=sp(1,140,(x,y)=>C(x,y,26,'#7E3A18',ik+' class="p"')+E(x,y,44,8,'none',` stroke="${INK}" stroke-width="1.5"`));return s},
  snow(R,b,sp){let s='';
    s+=sp(9,40,(x,y)=>P(blob(R,x,y,24+R()*40,8,.3),b.hi,' opacity=".8"'));
    s+=sp(25,10,(x,y)=>C(x,y,1.2,'#FFFFFF',` class="tw" style="animation-delay:-${f1(R()*4)}s"`));
    const t=[];sp(16,60,(x,y)=>{t.push([x,y,12+R()*12]);return ''});t.sort((a,c)=>a[1]-c[1]);
    t.forEach(([x,y,r])=>{s+=E(x+r*.6,y+r*.7,r*1.2,r*.6,b.sh,' opacity=".7"');let pts='';for(let k=0;k<16;k++){const a=k/16*6.283,rr=k%2?r*.45:r;pts+=`${f1(x+Math.cos(a)*rr)},${f1(y+Math.sin(a)*rr)} `}
      s+=`<polygon points="${pts}" fill="#2B2438"${ik}/>`+C(x-r*.2,y-r*.2,r*.25,b.hi)});
    if(R()<.5){let x=R()*W,y=140;const dx=(R()-.5)*1.4;while(y<CH-60){x=clamp(x+dx*20+(R()-.5)*16,30,W-30);if(Math.abs(x-px(y))>40)s+=E(x-5,y,3,5,b.sh)+E(x+5,y+14,3,5,b.sh);y+=34}}
    return s}
};

// ── chunks: built near the ship, emptied when far behind ──
function addChunk(){const i=chunks.length,el=document.createElement('div');el.className='chunk';el.style.cssText=`top:${i*CH}px;height:${CH}px;background:${BI[biome(i)].bg}`;root.appendChild(el);chunks.push({el,built:false});root.style.height=chunks.length*CH+'px'}
function build(i){const c=chunks[i];if(c.built)return;c.built=true;
  const R=mk(seed0*131+i*7919),bk=biome(i),b=BI[bk],y0=i*CH,dens=LITE?.75:1;
  const free=(x,y,m)=>Math.abs(x-px(y0+y))>m;
  const sp=(n,m,fn)=>{let s='';n=Math.round(n*dens);for(let k=0;k<n;k++){const x=R()*W,y=120+R()*(CH-160);if(free(x,y,m))s+=fn(x,y)}return s};
  let s=DECOR[bk](R,b,sp);
  const edge=(fill,hi)=>{let line='';for(let x=0;x<=W+8;x+=8)line+=(x?' L':'M')+x+' '+f1(seam(i,x));
    let top=`M0 -1 L${W+8} -1`;for(let x=W+8;x>=0;x-=8)top+=` L${x} ${f1(seam(i,x))}`;
    s+=P(top+'Z',fill.startsWith('var')?'none':fill,fill.startsWith('var')?` style="fill:${fill}"`:'');if(hi)s+=L(line,hi,8,' opacity=".6"');s+=L(line,INK,1.6)};
  if(i===0)edge('var(--sky-100,#CC7722)');
  else if(biome(i-1)!==bk){const p=BI[biome(i-1)];edge(p.bg,(p.water||b.water)?(p.water?p:b).hi:'')}
  let seg=[],sb=null;const flush=()=>{if(seg.length>1&&!sb.water){const d='M'+seg.map(q=>q.join(' ')).join(' L');
      s+=P(d,'none',` stroke="${INK}" stroke-width="31" stroke-linecap="round" stroke-linejoin="round"`)+P(d,'none',` stroke="${sb.road}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"`)+P(d,'none',` stroke="${sb.sh}" stroke-width="2" stroke-dasharray="6 16" opacity=".7"`)}seg=[]};
  for(let y=(i?-12:40);y<=CH+12;y+=12){const bb=tb(y0+y);if(bb!==sb){const last=seg[seg.length-1];flush();sb=bb;if(last)seg.push(last)}seg.push([f1(px(y0+y)),y])}flush();
  c.el.insertAdjacentHTML('beforeend',`<svg width="${W}" height="${CH}">${s}</svg>`);
  const spawn=(x,y,key,cls,html)=>{if(killed.has(key))return;const d=document.createElement('div');d.className='cr '+cls;d.style.left=f1(x)+'px';d.style.top=f1(y)+'px';d.innerHTML=`<svg viewBox="-48 -48 96 96">${html}</svg>`;d.onclick=e=>{e.stopPropagation();pop(d,key)};c.el.appendChild(d)};
  // sparse: roughly one creature every two chunks
  if(i>0&&R()<.55){const kind=b.cr[Math.floor(R()*b.cr.length)],y=200+R()*(CH-360),side=R()<.5?-1:1,x=clamp(px(y0+y)+side*(80+R()*90),50,W-50);
    spawn(x,y,seed0+':'+i,CRCLS[kind]||'',CR[kind]())}
  if(b.sky&&R()<.25){const y=300+R()*600,x=R()*W;spawn(x,y,seed0+':'+i+':w','big drift',E(14,70,26,40,'rgba(8,4,12,.22)')+CR.whale(1))}
}
function clear(i){const c=chunks[i];if(!c.built)return;c.built=false;c.el.innerHTML=''}
function ensure(y){const ci=Math.floor(y/CH);while(chunks.length<ci+4)addChunk();chunks.forEach((c,i)=>{if(i>=ci-2&&i<=ci+2)build(i);else if(Math.abs(i-ci)>5)clear(i)})}

const ship=document.createElement('div');ship.id='jship';
function newWorld(keep){if(!keep)seed0=1+Math.floor(Math.random()*1e6);const R=mk(seed0);ph=[R()*6.28,R()*6.28,R()*6.28];seq=[];
  chunks.forEach(c=>c.el.remove());chunks=[];root.querySelectorAll('.puff,.burst').forEach(e=>e.remove());
  W=root.clientWidth;cx=W/2;amp=Math.min(W*.3,260);shipY=80;ensure(0)}

// ── creature → psychedelic cloud ──
function pop(d,key){killed.add(key);const r=d.getBoundingClientRect(),wr=root.getBoundingClientRect(),x=r.left+r.width/2-wr.left,y=r.top+r.height/2-wr.top,h0=Math.random()*360;
  for(let k=0;k<(LITE?12:20);k++){const e=document.createElement('div'),s=14+Math.random()*24,a=Math.random()*6.283,dist=40+Math.random()*90;e.className='burst';
    e.style.cssText=`left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px;background:hsla(${(h0+k*24)%360},90%,68%,.9);--dx:${f1(Math.cos(a)*dist)}px;--dy:${f1(Math.sin(a)*dist-40)}px;animation-delay:${f1(Math.random()*.25)}s`;
    e.addEventListener('animationend',()=>e.remove());root.appendChild(e)}
  d.classList.add('gone');setTimeout(()=>d.remove(),800)}

// ── the ship: seen from above, lighthouse mast slightly tilted toward the viewer ──
ship.innerHTML=`<svg viewBox="-60 -80 120 140" width="120" height="140">
 <defs><linearGradient id="jbm" x1="0" x2="1"><stop offset="0" stop-color="#FFE27A" stop-opacity=".3"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></linearGradient></defs>
 <g class="hull"><g class="bob">
  <g class="wake">${L('M-16 -26 L-44 -76 M16 -26 L44 -76 M-10 -34 L-22 -70 M10 -34 L22 -70','#B4AAC4',3,' opacity=".7"')}${E(0,4,28,46,'none',' stroke="#B4AAC4" stroke-width="3" opacity=".5"')}</g>
  <g class="wheels">${[[-25,-18],[25,-18],[-25,18],[25,18]].map(([x,y])=>`<rect x="${x-5}" y="${y-10}" width="10" height="20" rx="3" fill="${INK}"/><rect x="${x-5}" y="${y-2}" width="10" height="2" fill="#6A5A4A"/>`).join('')}</g>
  ${P('M0 -36 C18 -36 22 -10 20 10 C18 26 8 38 0 46 C-8 38 -18 26 -20 10 C-22 -10 -18 -36 0 -36Z','#B4521E',ik)}
  ${P('M0 -30 C12 -30 15 -8 14 8 C12 22 6 31 0 37 C-6 31 -12 22 -14 8 C-15 -8 -12 -30 0 -30Z','#B79AD8',ik)}
  ${L('M-12 -22 L12 -22 M-14 24 L14 24',INK,1.2,' opacity=".6"')}${C(-8,28,2,INK)}${C(8,28,2,INK)}
 </g></g>
 <g class="beamg"><polygon class="beam" points="0,-39 260,-66 260,-12" fill="url(#jbm)"/><polygon class="beam" points="0,-39 -260,-66 -260,-12" fill="url(#jbm)" transform="scale(1 -1) translate(0 78)"/></g>
 <g>${E(0,2,11,6,'rgba(8,4,12,.4)')}${E(0,0,10,5,'#E8DCC8',ik)}<polygon points="-8,0 8,0 6,-34 -6,-34" fill="#C9B0DC"${ik}/>
  <polygon points="-7.4,-9 7.4,-9 7,-15 -7,-15" fill="#B4521E"/><polygon points="-6.6,-22 6.6,-22 6.3,-27 -6.3,-27" fill="#B4521E"/>
  ${E(0,-34,10,3.5,INK)}<rect x="-5" y="-44" width="10" height="10" fill="#FFE27A"${ik}/><rect class="lampoff" x="-4" y="-43" width="8" height="8" fill="#6A5A4A"/>
  <polygon points="-7,-44 7,-44 0,-53" fill="#B4521E"${ik}/></g></svg>`;
root.appendChild(ship);
const hull=ship.querySelector('.hull'),beam=ship.querySelector('.beamg');
newWorld();

// ── soft rhythm clock: moves with the music's feel without reading the audio ──
// (analysing the real stream would mean changing how the main player loads audio)
const SPB=60/92;let tBeat=performance.now();
function beat(now){if(!isPlaying()){B*=.92;return}const t=(now-tBeat)/1000,ph=(t/SPB)%1,bar=Math.floor(t/SPB)%4;
  const hit=ph<.07?(bar===0?.9:.55):0;B=Math.max(hit,B*.9)}

// ── controls ──
mini.querySelector('.jm-play').onclick=e=>{e.stopPropagation();if(typeof togglePlay==='function')togglePlay()};
let jumping=false,tgt=null;
mini.querySelector('.jm-up').onclick=e=>{e.stopPropagation();if(jumping)return;jumping=true;tgt=null;const s=scrollY,t0=performance.now(),d=Math.min(1100,350+s/40);
  const f=t=>{const p=Math.min(1,(t-t0)/d),k=p<.5?4*p*p*p:1-(-2*p+2)**3/2;scrollTo(0,s*(1-k));if(p<1)requestAnimationFrame(f);else{jumping=false;newWorld()}};requestAnimationFrame(f)};
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(root.clientWidth!==W)newWorld(true)},250)});

// mouse wheels move in coarse notches: glide to the target instead. Trackpads and touch keep native scrolling.
addEventListener('wheel',e=>{if(jumping||e.ctrlKey)return;const line=e.deltaMode===1;if(!line&&Math.abs(e.deltaY)<50)return;
  e.preventDefault();if(tgt===null)tgt=scrollY;tgt=clamp(tgt+(line?e.deltaY*40:e.deltaY),0,document.documentElement.scrollHeight-innerHeight)},{passive:false});
addEventListener('keydown',()=>{tgt=null});addEventListener('touchstart',()=>{tgt=null},{passive:true});

// ── frame loop ──
const eq=[...mini.querySelectorAll('.eq i')];let lastT=performance.now(),inView=false,wasPlaying=null;
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-lastT)/1000);lastT=now;beat(now);
  const pl=isPlaying();if(pl!==wasPlaying){wasPlaying=pl;document.documentElement.classList.toggle('j-playing',pl)}
  if(tgt!==null){const d=tgt-scrollY;if(Math.abs(d)<1.5){scrollTo(0,tgt);tgt=null}else scrollTo(0,scrollY+Math.sign(d)*Math.max(1,Math.abs(d)*(1-Math.exp(-dt*9))))}
  const wt=root.getBoundingClientRect().top+scrollY;
  inView=scrollY+innerHeight>wt;
  const past=scrollY>wt-80;mini.classList.toggle('show',past);vig.classList.toggle('show',past);
  if(!inView)return;                                   // nothing moves while the journey is off-screen
  eq.forEach((e,k)=>e.style.height=(6+B*18*[.6,1,.8,.5,.9][k]).toFixed(1)+'px');
  const ty=Math.max(80,scrollY-wt+innerHeight*.6);
  shipY=Math.abs(ty-shipY)>innerHeight*2?ty:shipY+(ty-shipY)*(1-Math.exp(-dt*7));
  const y=shipY;ensure(y);
  const x=px(y),th=-Math.atan2(px(y+14)-px(y-14),28)*57.3;
  ship.style.transform=`translate3d(${f1(x-60)}px,${f1(y-80)}px,0)`;hull.setAttribute('transform',`rotate(${f1(th)})`);
  ship.classList.toggle('sail',!!tb(y).water);
  if(pl&&!STILL)beamA=(beamA+dt*(18+B*30))%360;beam.setAttribute('transform',`rotate(${f1(beamA)} 0 -39)`);
  shipX=x;
  const ci=Math.floor(y/CH);for(let i=ci-1;i<=ci+1;i++)if(chunks[i])chunks[i].el.style.setProperty('--b',B.toFixed(3));
}
requestAnimationFrame(loop);

// ── psychedelic steam ──
let puffs=0,lastB=0;
setInterval(()=>{if(!isPlaying()||!inView||STILL||document.hidden||puffs>(LITE?18:45))return;const big=B>.8&&lastB<=.8;lastB=B;
  for(let k=0;k<(big?2:1);k++){const e=document.createElement('div'),s=(big?24:15)+Math.random()*12,h=(performance.now()/40+k*50)%360;e.className='puff';
    e.style.cssText=`left:${f1(shipX-s/2+(Math.random()-.5)*6)}px;top:${f1(shipY-53-s/2)}px;width:${f1(s)}px;height:${f1(s)}px;background:hsla(${f1(h)},90%,70%,.85);--dx:${f1((Math.random()-.5)*80)}px;--dy:${f1(-70-Math.random()*90)}px`;
    puffs++;e.addEventListener('animationend',()=>{e.remove();puffs--});root.appendChild(e)}},LITE?320:200);
})();
