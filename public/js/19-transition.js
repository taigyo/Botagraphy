/* ===== 画面切り替えの演出（v0.42） =====
   scrGo(切り替える処理, 種類) で包むと、前の画面の上を次の画面が流れ込む（View Transitions API）。
   種類："fwd"＝奥へ進む（右から波）／"back"＝戻る（左から波）／"bloom"＝対戦へ（押した場所から円が開く）。
   非対応ブラウザと「動きを減らす」設定では、処理をそのまま実行する。処理は1フレーム遅れて走るので、
   直後に結果を読むコードは処理の中に入れる。長さは SCR_MS。 */
const SCR_MS=520,SCR_EASE="cubic-bezier(.62,.02,.25,1)",SCR_CALM=matchMedia("(prefers-reduced-motion:reduce)");
let scrIn=false,scrSeq=0,scrPt=null;
if(document.startViewTransition)document.documentElement.classList.add("has-vt");
addEventListener("pointerdown",e=>{scrPt=[e.clientX,e.clientY]},true);
/* 波打つ縁：進み具合 p(0→1) のときの縁の点列。dir=1 は右から、-1 は左から */
function scrEdge(p,dir,shift){const A=7*Math.sin(Math.PI*p)+1.5,x=108-p*118+(shift||0),pts=[];
 for(let i=0;i<=36;i++){const y=i/36,v=x+A*Math.sin(y*Math.PI*2.4+p*5.2)+A*.35*Math.sin(y*Math.PI*5-p*7);pts.push([dir>0?v:100-v,y*100])}
 return pts}
const scrXY=a=>a.map(([x,y])=>`${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",");
const scrArea=(p,d)=>`polygon(${scrXY(scrEdge(p,d))},${d>0?"130% 100%,130% 0%":"-30% 100%,-30% 0%"})`;
const scrBand=(p,d,off,w)=>`polygon(${scrXY(scrEdge(p,d,off))},${scrXY(scrEdge(p,d,off+w).reverse())})`;
function scrRun(kind){const E=document.documentElement,
  an=(el,kf,o)=>E.animate(kf,{duration:SCR_MS,easing:SCR_EASE,fill:"both",pseudoElement:el,...o}),
  P=[0,.17,.34,.5,.66,.83,1];
 if(kind==="bloom"){const[x,y]=scrPt||[innerWidth/2,innerHeight/2],r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  an("::view-transition-new(root)",{clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${r}px at ${x}px ${y}px)`]});
  an("::view-transition-old(root)",{transform:["scale(1)","scale(1.06)"],filter:["brightness(1)","brightness(.8)"]});return}
 const d=kind==="back"?-1:1;
 an("::view-transition-new(root)",{clipPath:P.map(p=>scrArea(p,d))});
 an("::view-transition-old(root)",{transform:["translateX(0)",`translateX(${-5*d}%)`],filter:["brightness(1) saturate(1)","brightness(.86) saturate(.85)"]});
 /* 縁を追うリボン2本（若葉色と金） */
 an("::view-transition-new(scr-rib-a)",{clipPath:P.map(p=>scrBand(p,d,-2.6,2.9))});
 an("::view-transition-new(scr-rib-b)",{clipPath:P.map(p=>scrBand(p,d,-5.4,1.1))});}
function scrGo(fn,kind){
 if(!document.startViewTransition||SCR_CALM.matches||scrIn||document.hidden){fn();return}
 const my=++scrSeq,k=kind||"fwd",E=document.documentElement;let ribs=[];
 const done=()=>{ribs.forEach(r=>r.remove());if(my===scrSeq)E.classList.remove("scr-vt")};
 document.querySelectorAll(".scr-rib").forEach(r=>r.remove());E.classList.add("scr-vt");
 const t=document.startViewTransition(()=>{scrIn=true;
  try{fn()}finally{scrIn=false}
  if(k!=="bloom")ribs=["a","b"].map(n=>{const r=document.createElement("div");r.className="scr-rib "+n;r.setAttribute("aria-hidden","true");document.body.append(r);return r})});
 t.ready.then(()=>scrRun(k)).catch(done);/* 演出が省かれたときはリボンをすぐ外す */t.finished.then(done,done)}
