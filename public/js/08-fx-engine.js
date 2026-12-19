/* ---- 描画エンジン：Canvas 2D。粒子の合計は上限240、画面外は停止、動きを減らす設定では粒子を出さない ---- */
/* 固有エフェクトの実スプライト：元の絵のレイヤー(832x1216)から連結成分で切り出し、アトラス化したもの。r=[x,y,w,h,元の幅,元の高さ]、ref=元の大きさの中央値 */
const FXSPR={"ume_petals":{"u":"img/fx-ume_petals-f7d70e.png","r":[[0,0,45,63,45,63],[47,0,72,45,110,69],[121,0,69,46,69,46],[192,0,48,71,48,71],[242,0,49,72,60,88],[293,0,72,47,141,93],[367,0,71,72,96,98],[0,74,72,53,75,55],[74,74,72,46,117,75],[148,74,72,44,143,88],[222,74,72,66,162,149],[296,74,72,71,104,102],[370,74,72,59,115,94],[0,147,72,66,142,131],[74,147,72,65,88,80],[148,147,66,72,71,77],[216,147,52,55,52,55],[270,147,52,55,52,55],[324,147,65,72,114,126],[391,147,72,49,140,96],[0,221,72,49,96,65],[74,221,53,50,53,50]],"ref":97.0},"momiji_leaves":{"u":"img/fx-momiji_leaves-c8fbca.png","r":[[0,0,72,59,95,78],[74,0,72,63,118,103],[148,0,72,66,104,95],[222,0,63,72,87,99],[287,0,68,72,131,138],[357,0,66,72,101,110],[425,0,66,72,104,114],[0,74,66,72,102,112],[68,74,72,69,105,100],[142,74,72,65,127,115],[216,74,72,60,127,106],[290,74,72,69,115,110],[364,74,70,72,120,123],[436,74,71,72,120,122],[0,148,71,72,144,147]],"ref":115.0},"tanpopo_fluff":{"u":"img/fx-tanpopo_fluff-a44b01.png","r":[[0,0,65,95,65,95],[67,0,65,89,65,89],[134,0,48,70,48,70],[184,0,77,66,77,66],[263,0,95,89,95,89],[360,0,74,47,74,47],[0,97,84,112,178,238],[86,97,79,54,79,54],[167,97,40,40,40,40],[209,97,55,37,55,37],[266,97,36,36,36,36],[304,97,79,112,136,194],[385,97,96,110,96,110],[0,211,100,112,163,182],[102,211,112,100,172,153]],"ref":89.0}};
const LIO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(x=>x.target.classList.toggle("off",!x.isIntersecting))):null;
const FXE=(()=>{
const ST=new Set(),RM=matchMedia("(prefers-reduced-motion: reduce)").matches,CAPN=240,EXT=1.28,TAU=Math.PI*2;
const io=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(x=>{const s=x.target._fx;if(s)s.vis=x.isIntersecting})):null;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const PAL={pink:["#ffd6e6","#f6a6c4","#ffc1d9"],purple:["#e0ccff","#b48cf0"],orange:["#ffc58a","#ff9a4d"],white:["#ffffff","#f1f1f1"],green:["#bfe58f","#7cc060"],red:["#ff9a9a","#e4504e"],yellow:["#fff0a0","#ffd24a"],blue:["#c4e2ff","#7db7ff"],black:["#666","#2a2a2a"]};
const DP={petals:["#ff8fb8","#ffd166","#b9a0ff","#7fd0ff","#ff9a76","#ffffff","#9be3a0","#ff6fae"],ume_petals:["#fff4f7","#ffd6e2","#ffbfd1"],leaves:["#a8d878","#7fbf5a","#d7e58a","#f2b45e"],momiji_leaves:["#ff6a3a","#e8402e","#ff9a3a","#c92f2a"],glow:["#fff2b0","#ffe27a"],tanpopo_fluff:["#ffffff"],pollen:["#efde78","#faec9f","#c8e082"],leaves_flow:["#a8d878","#7fbf5a","#d7e58a","#f2b45e"],petals_flow:["#ff8fb8","#ffd166","#b9a0ff","#7fd0ff","#ff9a76","#ffffff","#9be3a0","#ff6fae"]};
const pal=e=>e.colors||PAL[e.color]||DP[e.type]||PAL.white;
const LF={f:{s:1.2,a:1,v:1.1},b:{s:.75,a:.62,v:.8}};
const SPR={};const spr=(k,rgb,mid)=>{if(SPR[k])return SPR[k];const c=document.createElement("canvas");c.width=c.height=96;const g=c.getContext("2d"),r=g.createRadialGradient(48,48,0,48,48,48);
 r.addColorStop(0,`rgba(${rgb},1)`);if(mid)r.addColorStop(.4,`rgba(${rgb},.5)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,96,96);return SPR[k]=c};
const COUNTED=e=>(e.kind==="weather"||e.kind==="particles"||e.kind==="sparkle"||e.kind==="emitter")&&e.count!=null;
const SPI={},SPK={ume_petals:1.7,momiji_leaves:2,tanpopo_fluff:2.2};
const spImg=ty=>{const d=FXSPR[ty];if(!d)return null;let o=SPI[ty];if(!o){o=SPI[ty]={im:new Image(),ok:false};o.im.onload=()=>{o.ok=true};o.im.src=d.u}return o.ok?o.im:null};
/* 読み込み済みなら、(0,0)中心に実スプライトを描く。元の大きさの比率は保つ */
function spDraw(ctx,ty,p,sz){const im=spImg(ty);if(!im)return false;const D=FXSPR[ty],r=D.r[p.si%D.r.length],k=Math.max(r[4],r[5])/D.ref*sz*SPK[ty]/Math.max(r[2],r[3]);
 ctx.drawImage(im,r[0],r[1],r[2],r[3],-r[2]*k/2,-r[3]*k/2,r[2]*k,r[3]*k);return true}
let raf=0,last=0,lastDraw=0,LOAD=1,EMA=0;const MINDT=1000/30,FXPB=(()=>{try{return localStorage.getItem("fxBlur")!=="0"}catch(e){return true}})(),OVS="#hmdt,#dkdt,#bdt,#cust,#shdt";
const fcss=e=>{const s=Math.max(0,Math.min(1,e.strength==null?.6:e.strength));let bf,bg="none";
 switch(e.type){case"mono":bf=`grayscale(${s})`;break;case"sepia":bf=`sepia(${s})`;break;case"vivid":bf=`saturate(${1+.8*s}) contrast(${1+.12*s})`;break;
  case"cool":bf=`hue-rotate(${-25*s}deg) saturate(${1-.1*s})`;bg=`rgba(70,130,255,${.14*s})`;break;
  case"night":bf=`brightness(${1-.3*s}) saturate(${1-.2*s}) hue-rotate(${-14*s}deg)`;bg=`linear-gradient(180deg,rgba(24,44,120,${.36*s}),rgba(60,90,190,${.22*s}))`;break;
  case"gold":bf=`sepia(${.35*s}) saturate(${1+.5*s}) brightness(${1+.05*s})`;bg=`radial-gradient(ellipse at 50% 28%,rgba(255,232,140,${.34*s}),rgba(255,184,70,${.16*s}) 62%,rgba(255,160,40,${.1*s}))`;break;
  case"ink":bf=`grayscale(${s}) contrast(${1+.3*s}) brightness(${1+.06*s}) sepia(${.1*s})`;bg=`radial-gradient(ellipse at 50% 42%,rgba(255,252,242,${.3*s}),rgba(250,246,234,${.12*s}) 55%,rgba(36,32,26,${.3*s}) 100%)`;break;
  case"spring":bf=`saturate(${1+.25*s}) hue-rotate(${8*s}deg) brightness(${1+.04*s})`;bg=`linear-gradient(180deg,rgba(255,206,224,${.24*s}),rgba(184,240,176,${.2*s}))`;break;
  case"summer":bf=`saturate(${1+.5*s}) contrast(${1+.08*s}) brightness(${1+.06*s})`;bg=`linear-gradient(180deg,rgba(110,200,255,${.2*s}),rgba(255,232,120,${.18*s}))`;break;
  case"autumn":bf=`sepia(${.4*s}) hue-rotate(${-14*s}deg) saturate(${1+.3*s})`;bg=`linear-gradient(180deg,rgba(232,130,40,${.26*s}),rgba(150,56,30,${.22*s}))`;break;
  case"winter":bf=`saturate(${1-.3*s}) hue-rotate(${10*s}deg) brightness(${1+.05*s})`;bg=`linear-gradient(180deg,rgba(196,222,255,${.3*s}),rgba(236,245,255,${.22*s}))`;break;
  default:bf=`sepia(${.3*s}) saturate(${1+.4*s})`;bg=`linear-gradient(180deg,rgba(255,150,70,${.26*s}),rgba(255,70,120,${.24*s}))`}
 return`backdrop-filter:${bf};-webkit-backdrop-filter:${bf};background:${bg}`};
const ORD=e=>e.kind==="light"||e.type==="cloudShadow"?0:e.kind==="texture"?3:e.type==="frost"?2:1;
function mkStage(ids,n){const s={ents:[],fl:[],vis:true,ib:0};
 for(const id of ids){const e=fxEnt(id,n);if(!e)continue;
  if(e.kind==="filter"){const d=document.createElement("i");d.className="fxfl";d.style.cssText=fcss(e);s.fl.push(d);continue}
  if(e.kind==="shinju"){if(!RM){s.pulse=e.pulse;s.ents.push({e:{...e.emitter,kind:"emitter",type:"emitter",layer:"front"},ps:[]})}continue}
  if(RM)continue;if(e.kind==="sway"){s.sw=e;continue}s.ents.push({e,ps:[]})}
 s.ents.sort((a,b)=>ORD(a.e)-ORD(b.e));return s}
function reg(s){ST.add(s);if(io){io.observe(s.host);s.host._fx=s}if(!raf)raf=requestAnimationFrame(tick)}
/* 放出：レイヤー(sub2)の明るい不透明ピクセルからサンプリングして湧き出す。取れない間は根元の中央付近 */
const SMP={};
function sampleFor(s,src){const k=s.host.dataset.k,key=k+"|"+src;s.skey=key;if(key in SMP)return;
 const L=typeof ARTV!=="undefined"&&ARTV[k]&&ARTV[k].L.find(l=>l[0]===src),el=s.cv.querySelector(".ly.al-"+k+"-"+src);if(!L||!el){SMP[key]=[];return}
 s.ay=L[7];const bg=getComputedStyle(el).backgroundImage,u=bg.slice(bg.indexOf('"')+1,bg.lastIndexOf('"'));if(u.length<30){SMP[key]=[];return}
 SMP[key]=null;const im=new Image();im.onerror=()=>{SMP[key]=[]};
 im.onload=()=>{try{const w=104,h=152,c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0,w,h);const d=g.getImageData(0,0,w,h).data,arr=[];
  for(let i=0;i<w*h;i++)if(d[i*4+3]>=170)arr.push([(d[i*4]+d[i*4+1]+d[i*4+2])/3,i]);if(arr.length<30){SMP[key]=[];return}
  arr.sort((a,b)=>b[0]-a[0]);const top=arr.slice(0,Math.max(40,Math.floor(arr.length*.3))),A=1216/832,sc=L[5]/100,th=L[6]*Math.PI/180,ay=(L[7]==null?50:L[7])/100,tx=L[3]/100,ty=L[4]/100;
  SMP[key]=top.map(([,i])=>{const x=((i%w)+.5)/w-.5,y=(((i/w)|0)+.5)/h-ay,X=x*sc,Y=y*A*sc,rx=X*Math.cos(th)-Y*Math.sin(th),ry=X*Math.sin(th)+Y*Math.cos(th);return[.5+tx+rx,ay+ty+ry/A]})}catch(e){SMP[key]=[]}};
 im.src=u}
function emitPt(s,p){const pts=SMP[s.skey];let x,y;if(pts&&pts.length){const q=pts[Math.floor(Math.random()*pts.length)];x=(q[0]+(EXT-1)/2)*s.cw;y=(q[1]+(EXT-1)/2)*s.ch}
 else{x=(.5+(EXT-1)/2+rnd(-.06,.06))*s.cw;y=((s.ay||58)/100+(EXT-1)/2)*s.ch+rnd(-.02,.02)*s.ch}p.x=x;p.y=y;p.x0=x}
function spawn(s,e){const p={x:rnd(0,s.W),y:rnd(0,s.H),ph:rnd(0,TAU),k:rnd(.7,1.3),r:rnd(0,TAU),v:rnd(-1,1),d:rnd(.4,1)*(Math.random()<.7?1:-1),t:Math.random(),l:e.layer==="front"||Math.random()<.5?"f":"b"};
 p.c=pick(pal(e));if(e.type==="fog")p.y=rnd(.5,1.05)*s.H;if(e.kind==="emitter"){emitPt(s,p)}p.si=Math.floor(Math.random()*64);return p}
function sizeOf(s){let W,H,U,dens=1;
 if(s.ib){const cw=s.cv.clientWidth,ch=s.cv.clientHeight;if(!cw||!ch)return 0;W=cw*EXT;H=ch*EXT;U=cw*.86;dens=(W*H)/(U*ch*.9512)}
 else{W=s.host.clientWidth;H=s.host.clientHeight;U=W}
 if(!W||!H)return 0;const dpr=Math.min(devicePixelRatio||1,1),pw=Math.round(W*dpr),ph=Math.round(H*dpr);
 for(const c of[s.front,s.back])if(c&&(c.width!==pw||c.height!==ph)){c.width=pw;c.height=ph}
 s.W=W;s.H=H;s.U=U;s.dens=dens;s.dpr=dpr;if(s.ib){s.cw=W/EXT;s.ch=H/EXT}return 1}
/* ---- 天気(虹・霜・雲の影)・動き(風の波・落ち影)・質感(光沢・金箔・和紙)：重い絵はオフスクリーンに一度だけ描き、毎フレームは貼るだけ。傾きは 03 の TL から読む ---- */
const PRG=["226,190,50","240,208,80","190,204,70"];
const rngOf=k=>{let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}let a=h>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};
const STRP={};const strip=(k,rgb)=>STRP[k]||(STRP[k]=(()=>{const c=document.createElement("canvas");c.width=64;c.height=2;const g=c.getContext("2d"),r=g.createLinearGradient(0,0,64,0);r.addColorStop(0,`rgba(${rgb},0)`);r.addColorStop(.5,`rgba(${rgb},1)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,64,2);return c})());
const crect=s=>s.ib?{x:(s.W-s.cw)/2,y:(s.H-s.ch)/2,w:s.cw,h:s.ch}:{x:0,y:0,w:s.W,h:s.H};
const tiltOf=s=>(typeof TL!=="undefined"&&TL.get(s.host))||{x:0,y:0};
const clamp01=v=>Math.max(0,Math.min(1,v));
function oc(s,key,w,h,fn){const q=Math.min(1,300/Math.max(8,w)),cw=Math.max(8,Math.round(w*q)),ch=Math.max(8,Math.round(h*q)),o=s.oc||(s.oc={});let r=o[key];
 if(!r||r.w!==cw||r.h!==ch){const c=document.createElement("canvas");c.width=cw;c.height=ch;fn(c.getContext("2d"),cw,ch,rngOf((s.host.dataset.k||"")+key));r=o[key]={c,w:cw,h:ch}}return r.c}
function mkRainbow(g,w,h){const cx=w*.5,cy=h*1.02,R=w*1.02,T=w*.2,gr=g.createRadialGradient(cx,cy,R-T,cx,cy,R);
 [[0,"170,140,240",0],[.1,"170,140,240",.8],[.26,"120,170,255",.9],[.42,"130,226,170",.9],[.58,"255,244,140",.92],[.74,"255,190,120",.92],[.9,"255,130,130",.8],[1,"255,130,130",0]].forEach(([o,c,a])=>gr.addColorStop(o,`rgba(${c},${a})`));g.fillStyle=gr;g.fillRect(0,0,w,h)}
function mkFrost(g,w,h,rn){const E=(x0,y0,x1,y1,fx,fy,fw,fh)=>{const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,"rgba(232,246,255,.95)");gr.addColorStop(.45,"rgba(196,226,255,.4)");gr.addColorStop(1,"rgba(214,236,255,0)");g.fillStyle=gr;g.fillRect(fx,fy,fw,fh)};
 E(0,0,0,h*.2,0,0,w,h*.2);E(0,h,0,h*.8,0,h*.8,w,h*.2);E(0,0,w*.22,0,0,0,w*.22,h);E(w,0,w*.78,0,w*.78,0,w*.22,h);g.lineCap="round";
 const br=(x,y,a,l,d)=>{const x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l;g.strokeStyle=`rgba(255,255,255,${.5+.15*d})`;g.lineWidth=.8+d*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
  if(d>0){for(const f of[.4,.72]){const bx=x+(x1-x)*f,by=y+(y1-y)*f;br(bx,by,a+.9,l*.36,d-1);br(bx,by,a-.9,l*.36,d-1)}br(x1,y1,a+rn()*.4-.2,l*.3,d-1)}};
 const L=w*.19,dp=()=>rn()<.15?3:2,sd=(n,fn)=>{for(let i=0;i<n;i++)fn((i+rn())/n)};
 sd(24,u=>br(u*w,0,Math.PI/2+rn()*.7-.35,L*(.5+rn()*.9),dp()));sd(24,u=>br(u*w,h,-Math.PI/2+rn()*.7-.35,L*(.5+rn()*.9),dp()));
 sd(34,u=>br(0,u*h,rn()*.7-.35,L*(.5+rn()*.9),dp()));sd(34,u=>br(w,u*h,Math.PI+rn()*.7-.35,L*(.5+rn()*.9),dp()))}
function mkPaper(g,w,h,rn){g.fillStyle="rgba(246,232,200,.34)";g.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const x=rn()*w,y=rn()*h,r=w*(.08+rn()*.26),gr=g.createRadialGradient(x,y,0,x,y,r),c=rn()<.5?"255,249,228":"196,164,112";gr.addColorStop(0,`rgba(${c},${.16+rn()*.1})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
 g.lineCap="round";for(let i=0;i<520;i++){const x=rn()*w,y=rn()*h,l=w*(.04+rn()*.12),a=rn()<.62?(rn()-.5)*.22:rn()*Math.PI;g.strokeStyle=rn()<.35?`rgba(140,108,66,${.1+rn()*.12})`:`rgba(255,252,240,${.3+rn()*.3})`;g.lineWidth=.5+rn()*.8;g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+Math.cos(a)*l*.5+(rn()-.5)*l*.2,y+Math.sin(a)*l*.5+(rn()-.5)*l*.2,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 for(let i=0;i<1600;i++){g.fillStyle=`rgba(90,70,40,${.04+rn()*.06})`;g.fillRect(rn()*w,rn()*h,1,1)}}
function mkFoil(g,w,h,rn){const C=["246,211,106","232,184,74","255,240,168","201,150,46"];g.fillStyle="rgba(235,196,90,.1)";g.fillRect(0,0,w,h);
 for(let i=0;i<150;i++){const x=rn()*w,y=rn()*h,r=w*(.008+rn()*.022),a=rn()*Math.PI,k=3+Math.floor(rn()*2);g.fillStyle=`rgba(${C[Math.floor(rn()*4)]},${.55+rn()*.4})`;g.beginPath();
  for(let j=0;j<k;j++){const an=a+j*TAU/k+rn()*.6,rr=r*(.6+rn()*.6);g[j?"lineTo":"moveTo"](x+Math.cos(an)*rr,y+Math.sin(an)*rr)}g.closePath();g.fill()}
 g.lineWidth=.6;for(let i=0;i<16;i++){g.strokeStyle=`rgba(255,244,190,${.1+rn()*.12})`;const x=rn()*w,y=rn()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rn()-.5)*w*.3,y+(rn()-.5)*h*.2);g.stroke()}}
/* 絵のレイヤー（低解像度）を読み込む。落ち影（メインの輪郭）と層ごとの光沢で使う。読み込み前は null */
function layerInfo(s){if(s.li!==undefined)return s.li;s.li=null;const k=s.host.dataset.k,V=typeof ARTV!=="undefined"&&ARTV[k];if(!V)return null;
 const els=[...s.cv.querySelectorAll(".ly:not(.fxl)")],list=[];let n=els.length;const done=()=>{if(--n<=0&&list.length){list.sort((a,b)=>a.i-b.i);s.li=list}};
 els.forEach(el=>{const role=(el.className.match(new RegExp("al-"+k+"-(\\w+)"))||[])[1],L=V.L.find(l=>l[0]===role),m=(getComputedStyle(el).backgroundImage||"").match(/url\(["']?([^"')]+)["']?\)/);
  if(!L||!m){n--;return}const im=new Image();im.onerror=done;
  im.onload=()=>{try{const c=document.createElement("canvas");c.width=156;c.height=228;c.getContext("2d").drawImage(im,0,0,156,228);list.push({role,L,c,i:V.L.indexOf(L)})}catch(e){}done()};im.src=m[1]});return null}
/* メインの輪郭を暗い影にして、縮小→拡大でぼかす */
function mkSil(m){const w=m.c.width,h=m.c.height,mk=(a,b)=>{const c=document.createElement("canvas");c.width=a;c.height=b;return c},a=mk(w,h),g=a.getContext("2d");g.drawImage(m.c,0,0);g.globalCompositeOperation="source-in";g.fillStyle="#0a1228";g.fillRect(0,0,w,h);
 const b=mk(w>>2,h>>2),c=mk(w>>3,h>>3),o=mk(w,h);for(const x of[b,c,o])x.getContext("2d").imageSmoothingQuality="high";b.getContext("2d").drawImage(a,0,0,b.width,b.height);c.getContext("2d").drawImage(b,0,0,c.width,c.height);o.getContext("2d").drawImage(c,0,0,w,h);return o}
/* レイヤーの見た目と同じ変形（ARTV の main/sub の値）をキャンバスに掛ける。px,py＝このキャンバスとレイヤーの視差の差 */
function lyXf(ctx,R,L,px,py){const ay=(L[7]==null?50:L[7])/100;ctx.translate(R.x+R.w/2+px+L[3]/100*R.w,R.y+R.h*ay+py+L[4]/100*R.h);ctx.rotate((L[6]||0)*Math.PI/180);ctx.scale(L[5]/100,L[5]/100);ctx.translate(-R.w/2,-R.h*ay)}
function envFx(s,cf,cb,e,t){const st=clamp01(e.strength==null?.6:e.strength),sp=e.speed||1,R=crect(s),W=s.W,H=s.H,U=s.U;
 switch(e.type){
 case"rainbow":{const a=Math.pow(Math.sin(Math.PI*((t*sp/16)%1)),2);cb.globalAlpha=Math.min(1,st*1.05)*a;cb.drawImage(oc(s,"rb",R.w,R.h,mkRainbow),R.x,R.y,R.w,R.h);break}
 case"frost":{const c=oc(s,"fr",R.w,R.h,mkFrost),re=.5+.5*Math.sin(t*sp*.28-1.2),k=1+.1*(1-re);cf.globalAlpha=Math.min(1,st*1.3)*(.6+.4*re);cf.save();cf.translate(R.x+R.w/2,R.y+R.h/2);cf.scale(k,k);cf.drawImage(c,-R.w/2,-R.h/2,R.w,R.h);cf.restore();break}
 case"cloudShadow":{const z=(e.size||1.5)/1.5,sh=spr("shd","14,22,44");
  for(let i=0;i<3;i++){const x=(((t*.012*sp*(1+.15*i)+i*.37)%1.6)-.3)*W,y=R.y+R.h*(.3+.25*i)+Math.sin(t*.2+i)*R.h*.05,rw=U*.5*z*(1+.3*i),rh=rw*.7;
   cf.globalAlpha=st*.5*(.7+.3*Math.sin(t*.4+i*2));cf.drawImage(sh,x-rw,y-rh,2*rw,2*rh)}break}
 case"windWave":{const u=((t*sp/7)%1.5)-.25,env=clamp01((u+.25)/1.5);
  cf.save();cf.translate(R.x+u*R.w,R.y+R.h/2);cf.rotate(-.2);const sf=strip("wv","255,252,240");
  cf.globalAlpha=Math.min(1,st*.9)*Math.sin(Math.PI*env);cf.drawImage(sf,-R.w*.28,-R.h*.8,R.w*.56,R.h*1.6);
  cf.globalAlpha=st*.5*Math.sin(Math.PI*env);cf.drawImage(sf,-R.w*.5,-R.h*.8,R.w*.2,R.h*1.6);cf.restore();
  (s.wl||[]).forEach((m,i)=>{if(i===0&&s.sw&&m===s.main)return;const g=Math.exp(-Math.pow((u-(.5+.04*i))/.2,2)),d=2.2*st*g*Math.sin(t*4.6+i*.9);m.style.rotate=Math.abs(d)>.02?d.toFixed(2)+"deg":""});break}
 case"castShadow":{const li=layerInfo(s),m=li&&li.find(x=>x.role==="main");if(!m)break;const sil=m.sil||(m.sil=mkSil(m)),tl=tiltOf(s),L=m.L;
  cb.save();lyXf(cb,R,L,(.045+.03*Math.sin(t*sp*.2)+tl.x*.05)*R.w,(.03+tl.y*.03)*R.h);cb.globalAlpha=st*.55;cb.drawImage(sil,0,0,R.w,R.h);cb.restore();break}
 case"glossSweep":{const tl=tiltOf(s),mg=Math.min(1,Math.hypot(tl.x,tl.y)),a=st*.7*(.06+.94*Math.min(1,mg*1.6)),pos=.5+(tl.x*.9+tl.y*.45)*.9+Math.sin(t*.2*sp)*.05,D=Math.hypot(R.w,R.h);
  cf.save();cf.translate(R.x+R.w/2,R.y+R.h/2);cf.rotate(-.45);cf.globalAlpha=a;cf.drawImage(strip("gl","255,255,255"),(pos-.5)*R.w*1.6-D*.11,-D/2,D*.22,D);cf.restore();break}
 case"glossLayered":{const li=layerInfo(s);if(!li)break;const tl=tiltOf(s),mg=Math.min(1,Math.hypot(tl.x,tl.y)),a0=st*.8*(.18+.82*Math.min(1,mg*1.5)),n=li.length;
  li.forEach((m,i)=>{const t2=m.t||(m.t=Object.assign(document.createElement("canvas"),{width:m.c.width,height:m.c.height})),g=t2.getContext("2d"),w=t2.width,h=t2.height,L=m.L,
   pos=.5+(tl.x*.9+tl.y*.4)*.8+(i-(n-1)/2)*.1+Math.sin(t*.35*sp)*.04,bw=w*.55;
   g.globalCompositeOperation="source-over";g.clearRect(0,0,w,h);g.drawImage(m.c,0,0);g.globalCompositeOperation="source-in";
   g.save();g.translate(w/2,h/2);g.rotate(-.45);g.drawImage(strip("gl","255,255,255"),(pos-.5)*w*1.7-bw/2,-h,bw,2*h);g.restore();g.globalCompositeOperation="source-over";
   cf.save();lyXf(cf,R,L,(L[1]+12)/100*R.w*tl.x,(L[2]+4.6)/100*R.h*tl.y);cf.globalAlpha=a0;cf.drawImage(t2,0,0,R.w,R.h);cf.restore()});break}
 case"goldFoil":{const tl=tiltOf(s);for(let i=0;i<3;i++){cf.globalAlpha=st*.62*(.2+.8*Math.pow(.5+.5*Math.sin(t*sp*.6+i*2.1+tl.x*3.2+tl.y*2.4),2));cf.drawImage(oc(s,"foil"+i,R.w,R.h,mkFoil),R.x,R.y,R.w,R.h)}break}
 case"paperTexture":{cf.globalAlpha=.5+.5*st;cf.drawImage(oc(s,"pp",R.w,R.h,mkPaper),R.x,R.y,R.w,R.h);break}}
 cf.globalAlpha=1;cb.globalAlpha=1}
function light(s,ctx,e,t){const W=s.W,H=s.H,U=s.U,st=Math.max(0,Math.min(1,e.strength==null?.6:e.strength)),sp=e.speed||1;ctx.globalAlpha=1;
 if(e.type==="lightLeak"){const a=(e.angle||0)*Math.PI/180,m=Math.max(W,H),cx=W/2+Math.sin(a)*m*.62+Math.sin(t*sp*.6)*m*.12,cy=H/2-Math.cos(a)*m*.62,pu=.5+.4*Math.sin(t*sp*1.8)+.15*Math.sin(t*sp*3.6+1),al=st*pu,g=ctx.createRadialGradient(cx,cy,0,cx,cy,m*.95);
  g.addColorStop(0,`rgba(255,176,96,${al*.9})`);g.addColorStop(.45,`rgba(255,130,140,${al*.38})`);g.addColorStop(1,"rgba(255,130,140,0)");ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else if(e.type==="moonlight"){const br=.88+.12*Math.sin(t*sp*.5),g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(198,220,255,${.36*st*br})`);g.addColorStop(.55,`rgba(160,190,246,${.22*st*br})`);g.addColorStop(1,`rgba(118,148,226,${.3*st*br})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const r=U*.8,cx=W*.76,cy=H*.14;ctx.globalAlpha=st*.36*br;ctx.drawImage(spr("moon","218,232,255",1),cx-r,cy-r,2*r,2*r)}
 else if(e.type==="lightShafts"){const a=(e.angle==null?25:e.angle)*Math.PI/180,D=Math.hypot(W,H),sf=strip("sh","255,244,214");ctx.save();ctx.translate(W/2,H/2);ctx.rotate(a);
  for(let i=0;i<4;i++){const x=((((i/4)+t*.014*sp*(1+i*.12))%1)-.5)*D*1.1,w=D*(.07+.05*((i*.61)%1));ctx.globalAlpha=Math.min(1,st*.9)*(.55+.45*Math.sin(t*sp*.7+i*1.9));ctx.drawImage(sf,x-w/2,-D/2,w,D)}ctx.restore()}
 else{const z=(e.size||1.5)/1.5;for(let i=0;i<7;i++){const x=(((i*.37+t*.012*sp*(.6+i*.1))%1.2)-.1)*W,y=(.12+((i*.53)%.8))*H+Math.sin(t*sp*.5+i)*H*.04,r=U*.24*z*(.7+.5*((i*.61)%1)),a=st*.34*(.4+.6*Math.sin(t*sp*1.4+i*1.7));
  ctx.globalAlpha=a;ctx.drawImage(spr("warm","255,244,196"),x-r,y-r,2*r,2*r)}}}
function wrapXY(p,s,m){if(p.x<-m)p.x=s.W+m;else if(p.x>s.W+m)p.x=-m;if(p.y>s.H+m){p.y=-m;p.x=rnd(0,s.W)}else if(p.y<-m){p.y=s.H+m;p.x=rnd(0,s.W)}}
function step(s,ctx,e,p,dt,t){const W=s.W,H=s.H,U=s.U,L=LF[p.l],z=(e.size/1.5)*L.s,sp=(e.speed||1)*L.v,sw=e.sway==null?1:e.sway,ty=e.type;
 if(e.kind==="sparkle"){p.t+=dt*(e.speed||1)/1.9;if(p.t>=1){p.t=0;p.x=rnd(0,W);p.y=rnd(0,H);p.k=rnd(.7,1.3)}
  const pu=Math.sin(Math.PI*p.t),r=U*.03*z*p.k*(.55+.45*pu);
  ctx.globalAlpha=pu*L.a*.75;ctx.drawImage(spr("gold","255,220,130"),p.x-r*2.4,p.y-r*2.4,r*4.8,r*4.8);
  ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle="#fffdf0";ctx.beginPath();
  if(e.pattern==="cross"){ctx.rect(-r,-r*.14,2*r,r*.28);ctx.rect(-r*.14,-r,r*.28,2*r)}
  else if(e.pattern==="dot")ctx.arc(0,0,r*.5,0,TAU);
  else if(e.pattern==="diamond"){ctx.moveTo(0,-r);ctx.lineTo(r*.6,0);ctx.lineTo(0,r);ctx.lineTo(-r*.6,0);ctx.closePath()}
  else{ctx.moveTo(0,-r);ctx.quadraticCurveTo(0,0,r,0);ctx.quadraticCurveTo(0,0,0,r);ctx.quadraticCurveTo(0,0,-r,0);ctx.quadraticCurveTo(0,0,0,-r)}
  ctx.fill();ctx.restore();return}
 if(e.kind==="emitter"){const sp2=e.speed||1;p.t+=dt*sp2/2.5;if(p.t>=1){p.t=0;emitPt(s,p)}p.y-=H*.09*sp2*dt;p.x=p.x0+Math.sin(t*.9+p.ph)*U*.015;
  const r=U*.045*(e.size||1)*L.s,pu=Math.sin(Math.PI*p.t);ctx.globalAlpha=pu*.9;ctx.drawImage(spr("glow","255,238,160",1),p.x-r,p.y-r,2*r,2*r);return}
 switch(ty){
 case"rain":{const a=(e.angleDeg||0)*Math.PI/180,v=H*.95*sp*p.k,len=U*.11*z*p.k,m=len+10;p.x+=Math.sin(a)*v*dt;p.y+=Math.cos(a)*v*dt;
  if(p.y>H+m){p.y=-m;p.x=rnd(0,W)}if(p.x<-m)p.x+=W+2*m;else if(p.x>W+m)p.x-=W+2*m;
  ctx.globalAlpha=.5*L.a;ctx.strokeStyle="#dcecff";ctx.lineWidth=Math.max(.8,U*.0045*z);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-Math.sin(a)*len,p.y-Math.cos(a)*len);ctx.stroke();break}
 case"snow":{p.y+=H*.075*sp*p.k*dt;p.x+=Math.sin(t*.7+p.ph)*U*.05*sw*dt;wrapXY(p,s,10);
  ctx.globalAlpha=.85*L.a;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.8,U*.015*z*p.k),0,TAU);ctx.fill();break}
 case"fog":{const r=U*.32*z*p.k;p.x+=U*.07*sp*p.d*dt;if(p.x>W+r)p.x=-r;else if(p.x<-r)p.x=W+r;
  const y=p.y+Math.sin(t*.5+p.ph)*U*.06*sw,a=.5*(.6+.4*Math.sin(t*.6+p.ph));
  ctx.globalAlpha=a;ctx.drawImage(spr("fog","236,240,246"),p.x-r,y-r,2*r,2*r);break}
 case"petals":case"ume_petals":case"leaves":case"momiji_leaves":{const lf=ty==="leaves"||ty==="momiji_leaves",sz=U*(lf?.04:.034)*z*p.k;
  p.y+=H*.1*sp*p.k*dt;p.x+=(Math.sin(t*.8+p.ph)*U*.07*sw-U*.015*sp)*dt;p.r+=p.v*dt*(ty==="momiji_leaves"?3.4:2.2)*sp;wrapXY(p,s,sz*2);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.scale(1,.55+.45*Math.cos(t*1.6+p.ph));ctx.globalAlpha=.92*L.a;ctx.fillStyle=p.c;if(FXSPR[ty]&&spDraw(ctx,ty,p,sz)){ctx.restore();return}ctx.beginPath();
  if(ty==="ume_petals")ctx.arc(0,0,sz*.8,0,TAU);
  else if(ty==="momiji_leaves"){for(let i=0;i<10;i++){const an=-Math.PI/2+i*Math.PI/5,rr=i%2?sz*.42:sz;ctx[i?"lineTo":"moveTo"](Math.cos(an)*rr,Math.sin(an)*rr)}ctx.closePath()}
  else if(lf){ctx.moveTo(0,-sz);ctx.quadraticCurveTo(sz*.8,-sz*.2,0,sz);ctx.quadraticCurveTo(-sz*.8,-sz*.2,0,-sz)}
  else{ctx.moveTo(0,-sz);ctx.bezierCurveTo(sz*.9,-sz*.5,sz*.7,sz*.6,0,sz*.9);ctx.bezierCurveTo(-sz*.7,sz*.6,-sz*.9,-sz*.5,0,-sz)}
  ctx.fill();if(lf){ctx.strokeStyle="rgba(0,0,0,.18)";ctx.lineWidth=Math.max(.6,sz*.06);ctx.beginPath();ctx.moveTo(0,-sz);ctx.lineTo(0,sz);ctx.stroke()}ctx.restore();break}
 case"pollen":{const r=U*.014*z*p.k,m=r*3,ad=Math.abs(p.d),q=p.si%3;p.x+=(U*.05*sp*(.6+ad*.6)+Math.sin(t*.8+p.ph)*U*.012*sw)*dt;p.y+=(Math.sin(t*.9+p.ph*1.7)*U*.03*sw+H*.004*p.v)*dt;
  if(p.x>W+m){p.x=-m;p.y=rnd(0,H)}if(p.y<-m)p.y=H+m;else if(p.y>H+m)p.y=-m;
  const pa=(.7+.3*Math.sin(t*1.4+p.ph))*L.a;ctx.globalAlpha=pa*.7;ctx.drawImage(spr("pl"+q,PRG[q]),p.x-r*2,p.y-r*2,r*4,r*4);ctx.globalAlpha=pa;ctx.fillStyle=`rgb(${PRG[q]})`;ctx.beginPath();ctx.arc(p.x,p.y,r*.55,0,TAU);ctx.fill();break}
 case"wind":{const len=U*.26*z*p.k,sw2=.5+.5*sw;p.t+=dt*sp*.2*L.v;if(p.t>=1){p.t-=1;p.y=rnd(0,H);p.k=rnd(.7,1.3)}
  const x=-len+p.t*(W+len*2),y=p.y+Math.sin(p.t*TAU*1.2+p.ph)*U*.025*sw2,g=ctx.createLinearGradient(x,y,x+len,y);
  g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.5,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(255,255,255,0)");
  ctx.globalAlpha=Math.sin(Math.PI*p.t)*L.a;ctx.strokeStyle=g;ctx.lineWidth=Math.max(1,U*.007*z);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);
  ctx.bezierCurveTo(x+len*.3,y-U*.014*sw2*Math.sin(p.ph+t),x+len*.65,y+U*.014*sw2*Math.cos(p.ph+t*1.2),x+len,y+U*.004);ctx.stroke();break}
 case"leaves_flow":case"petals_flow":{const lf=ty==="leaves_flow",sz=U*(lf?.04:.032)*z*p.k,ad=Math.abs(p.d);
  p.x+=U*(lf?.15:.1)*sp*(.65+ad*.7)*dt;p.y+=(Math.sin(t*(lf?1.2:.9)+p.ph)*U*(lf?.07:.05)*sw+H*.012)*dt;p.r+=p.v*dt*(lf?3.2:2)*sp;
  if(p.x>W+sz*2){p.x=-sz*2;p.y=rnd(0,H)}if(p.y>H+sz*2)p.y=-sz*2;else if(p.y<-sz*2)p.y=H+sz*2;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r+Math.sin(t*1.5+p.ph)*.4);ctx.scale(1,.5+.5*Math.cos(t*(lf?2.4:1.8)+p.ph));ctx.globalAlpha=.92*L.a;ctx.fillStyle=p.c;ctx.beginPath();
  if(lf){ctx.moveTo(0,-sz);ctx.quadraticCurveTo(sz*.8,-sz*.2,0,sz);ctx.quadraticCurveTo(-sz*.8,-sz*.2,0,-sz)}
  else{ctx.moveTo(0,-sz);ctx.bezierCurveTo(sz*.9,-sz*.5,sz*.7,sz*.6,0,sz*.9);ctx.bezierCurveTo(-sz*.7,sz*.6,-sz*.9,-sz*.5,0,-sz)}
  ctx.fill();if(lf){ctx.strokeStyle="rgba(0,0,0,.18)";ctx.lineWidth=Math.max(.6,sz*.06);ctx.beginPath();ctx.moveTo(0,-sz);ctx.lineTo(0,sz);ctx.stroke()}ctx.restore();break}
 case"glow":{p.y-=H*.06*sp*p.k*dt;p.x+=Math.sin(t*.6+p.ph)*U*.02*sw*dt;wrapXY(p,s,20);
  const r=U*.028*z*p.k,a=(.55+.45*Math.sin(t*1.7+p.ph))*L.a;
  ctx.globalAlpha=a;ctx.drawImage(spr("glow","255,238,160",1),p.x-r,p.y-r,2*r,2*r);break}
 case"tanpopo_fluff":{const sz=U*.03*z*p.k;p.x+=(U*.05*sp+Math.sin(t*.9+p.ph)*U*.03*sw)*dt;p.y+=(-H*.04*sp+Math.cos(t*.7+p.ph)*U*.02*sw)*dt;
  if(p.x>W+sz*3){p.x=-sz*3;p.y=rnd(0,H)}if(p.y<-sz*3){p.y=H+sz*3;p.x=rnd(0,W)}
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r*.25+Math.sin(t+p.ph)*.4);ctx.globalAlpha=.9*L.a;ctx.strokeStyle="rgba(255,255,255,.92)";ctx.fillStyle="#fff";ctx.lineWidth=Math.max(.6,sz*.07);if(spDraw(ctx,ty,p,sz)){ctx.restore();return}
  ctx.beginPath();for(let i=0;i<9;i++){const an=-Math.PI*(.05+.9*i/8);ctx.moveTo(0,0);ctx.lineTo(Math.cos(an)*sz,Math.sin(an)*sz)}ctx.stroke();
  for(let i=0;i<9;i++){const an=-Math.PI*(.05+.9*i/8);ctx.beginPath();ctx.arc(Math.cos(an)*sz,Math.sin(an)*sz,sz*.08,0,TAU);ctx.fill()}
  ctx.strokeStyle="#d9cfa5";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,sz*.9);ctx.stroke();ctx.restore()}}}
function draw(s,t,dt,k){const cf=s.front.getContext("2d"),cb=s.back?s.back.getContext("2d"):cf;
 for(const c of s.back?[cf,cb]:[cf]){c.setTransform(s.dpr,0,0,s.dpr,0,0);c.clearRect(0,0,s.W,s.H)}
 for(const x of s.ents){const e=x.e;if(e.kind==="light"){light(s,cf,e,t);continue}if(!COUNTED(e)){envFx(s,cf,cb,e,t);continue}
  const want=Math.max(0,Math.round(e.count*s.dens*k));while(x.ps.length<want)x.ps.push(spawn(s,e));if(x.ps.length>want)x.ps.length=want;
  for(const p of x.ps)step(s,p.l==="b"?cb:cf,e,p,dt,t)}
 cf.globalAlpha=1;cb.globalAlpha=1}
function tick(now){raf=0;if(FXPB&&!document.hasFocus()){raf=-1;setTimeout(()=>{raf=0;if(ST.size)raf=requestAnimationFrame(tick)},400);return}if(now-lastDraw<MINDT-2){raf=requestAnimationFrame(tick);return}lastDraw=now;const ov=document.body.matches("body.ov,body.shopon"),dt=Math.min(.05,Math.max(0,(now-last)/1000)||.016);last=now;const t=now/1000,live=[];let total=0;
 for(const s of ST){if(!s.host.isConnected){ST.delete(s);if(io)io.unobserve(s.host);continue}
  if(!s.vis||(s.ib&&!s.host.offsetParent)||(ov&&!s.host.closest(OVS))||!sizeOf(s))continue;live.push(s);for(const x of s.ents)if(COUNTED(x.e))total+=x.e.count*s.dens}
 const k=(total>CAPN?CAPN/total:1)*LOAD,w0=performance.now();for(const s of live)draw(s,t,dt,k);if(live.length){EMA=EMA*.9+(performance.now()-w0)*.1;LOAD=EMA>12?Math.max(.4,LOAD-.02):EMA<5?Math.min(1,LOAD+.01):LOAD}
 if(ST.size){if(live.length)raf=requestAnimationFrame(tick);else{raf=-1;setTimeout(()=>{raf=0;if(ST.size)raf=requestAnimationFrame(tick)},300)}}}
return{
 addIb(ib,ids,n){const cv=ib.querySelector(".cv");if(!cv)return;const s=mkStage(ids,n);s.ib=1;s.host=ib;s.cv=cv;
  const mk=(cls,sx,sy)=>{const c=document.createElement("canvas");c.className="ly fxl "+cls;c.dataset.sx=sx;c.dataset.sy=sy;c.style.cssText=`position:absolute;left:${-(EXT-1)/2*100}%;top:${-(EXT-1)/2*100}%;width:${EXT*100}%;height:${EXT*100}%;right:auto;bottom:auto;pointer-events:none`;return c};
  s.back=mk("fxb",-2,-.8);const bg=cv.querySelector(".bgc");if(bg)bg.after(s.back);else cv.prepend(s.back);
  s.front=mk("fxf",-12,-4.6);cv.append(s.front);
  if(s.pulse){const m=ib.querySelector(".ly.al-"+ib.dataset.k+"-"+s.pulse.target);if(m){s.pl=m;m.style.setProperty("--p0",s.pulse.opacity[0]);m.style.setProperty("--p1",s.pulse.opacity[1]);m.style.setProperty("--s1",s.pulse.scale[1]);m.style.animation=`fxpl ${s.pulse.periodSec}s ease-in-out infinite`}}
  const em=s.ents.find(x=>x.e.kind==="emitter");if(em)sampleFor(s,em.e.source);
  if(s.sw){const m=ib.querySelector(".ly.al-"+ib.dataset.k+"-main");if(m){s.main=m;m.style.setProperty("--sd",(s.sw.deg||1)+"deg");m.style.animation=`fxsw ${s.sw.periodSec||7}s ease-in-out infinite`}}
  if(s.ents.some(x=>x.e.type==="windWave"))s.wl=[...cv.querySelectorAll(".ly:not(.fxl)")];
  if(s.fl.length){const o=document.createElement("span");o.className="fxo";o.dataset.on="1";s.fl.forEach(d=>o.append(d));ib.append(o)}
  reg(s)},
 col:(e,i)=>{const p=pal(e);return p[i%p.length]},pal:e=>pal(e),
 drop(el){for(const s of[...ST])if(s.host===el||s.host.parentNode===el){ST.delete(s);if(io)io.unobserve(s.host);
   if(s.ib){[s.front,s.back].forEach(c=>c&&c.remove());[s.main,s.pl].forEach(m=>{if(m)m.style.animation=""});(s.wl||[]).forEach(m=>{m.style.rotate=""})}}
  el.querySelectorAll(":scope>.fxo").forEach(o=>{if(LIO)LIO.unobserve(o);o.remove()})}}})();
function fxSet(el,ids,n){const sig=ids.join(",")+"|"+(n||"");if((el.dataset.fx||"")===sig)return;el.dataset.fx=sig;FXE.drop(el);if(!ids.length)return;
  if(el.matches(".ib")&&el.querySelector(".cv"))FXE.addIb(el,ids,n);else{el.insertAdjacentHTML("beforeend",fxHTML(ids,n,el.matches(".dkc:not(.hm)")));const o=el.querySelector(":scope>.fxo.lt");if(o&&LIO)LIO.observe(o)}}
/* カード枠：装着中の枠をカードの上にかぶせる（FXとは別の層。.fro）。pre＝盤面のマスには出さない */
function frSet(el,id,sm){id=id&&FRD[id]?id:"";if((el.dataset.fr||"")===id&&(!id||el.querySelector(":scope>.fro")))return;el.dataset.fr=id;el.querySelectorAll(":scope>.fro").forEach(x=>x.remove());if(id)el.insertAdjacentHTML("beforeend",frHTML(id,sm))}
function frScan(){
  document.querySelectorAll(".dkc[data-n]").forEach(el=>frSet(el,frOf(el.dataset.n)));
  document.querySelectorAll(".hmc[data-n]").forEach(w=>{const e=w.firstElementChild;if(e)frSet(e,frOf(w.dataset.n))});
  if(typeof S!=="undefined"&&S&&S.hand){
    document.querySelectorAll("#hand .card[data-h]").forEach(el=>{const c=S.hand[0][+el.dataset.h];frSet(el,c?frOf(c.n):null)});
  }
  document.querySelectorAll(".ib[data-n]").forEach(el=>{const x=el.dataset.xr;frSet(el,x!==undefined?x:frOf(el.dataset.n))})}
function fxScan(){frScan();
  document.querySelectorAll(".dkc[data-n]").forEach(el=>fxSet(el,eqOf(el.dataset.n),el.dataset.n));
  document.querySelectorAll(".hmc[data-n]").forEach(w=>{const e=w.firstElementChild;if(e)fxSet(e,eqOf(w.dataset.n),w.dataset.n)});
  if(typeof S!=="undefined"&&S&&S.hand){
    document.querySelectorAll("#hand .card[data-h]").forEach(el=>{const c=S.hand[0][+el.dataset.h];fxSet(el,c?eqOf(c.n):[],c?c.n:"")});
    document.querySelectorAll("#board [data-i]").forEach(el=>{const b=S.board[+el.dataset.i];fxSet(el,b?(b.o===0||S.oeq?eqOf(b.card.n):(S.ofx?fxNorm(S.ofx):fxNorm(b.card.fx)).slice(0,10)):[],b?b.card.n:"")})}
  document.querySelectorAll(".ib[data-n]").forEach(el=>{const x=el.dataset.xf;fxSet(el,x!==undefined?fxNorm(x.split(",")).slice(0,10):eqOf(el.dataset.n),el.dataset.n)});}
