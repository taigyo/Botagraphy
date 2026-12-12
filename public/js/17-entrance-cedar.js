/* 17-entrance-cedar.js — スギの登場演出（v0.35）
   画面が暗くなり、配置マスから線香のような煙が立つ。足元には静かに波紋が広がる。
   煙と波紋が消えるのに合わせて画面が明るくなり、配置へ。DOM/SVG で作る（キャンバスは使わない）。
   煙の仕様：
   - 構造：上へ揺れながら伸びる縦線（細い塗りのポリゴン）数本
   - 見た目：根元は細くくっきり、上ほど太く・ぼかし強め・透明
   - うねり：根元は動かさず、上側ほど大きなS字に揺らす
   - 質感：SVG の feTurbulence + feDisplacementMap で筋をヨレさせる（ちぎれない強さ）
   - 消え方：上端は縦方向の mask-image（linear-gradient）で自然に消す
   ぼかしの強さは「層」を3枚重ねて表す：下＝ぼかしなし、中＝弱、上＝強。それぞれ mask-image で担当の高さだけ見せ、境目は重なりでなじませる。 */
(()=>{
const {sg,lerp,eo3,rr,TAU}=ENT,T={place:4.0,end:4.6,fadeIn:.9,out0:3.0,out1:4.0};
ENT.kinds.cedar=(cell,card,o,th)=>{
  const g=ENT.info(cell),s0=S;if(!g)return sleep(T.place*1000);
  const {u0,cx,gy}=g,t0=performance.now();
  document.getElementById("entsg")?.remove();
  const root=document.createElement("div");root.id="entsg";root.style.cssText="position:fixed;inset:0;z-index:58;pointer-events:none;overflow:hidden";
  /* 暗転：マスの周りだけ少し明るく残す */
  const dark=document.createElement("div");
  dark.style.cssText=`position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse ${2.4*u0}px ${1.4*u0}px at ${cx}px ${gy}px,rgba(6,12,11,.38) 0%,rgba(4,9,9,.8) 70%,rgba(2,5,6,.88) 100%)`;
  root.appendChild(dark);
  /* 煙フィルタ */
  const sc=u0/83,F=[{s:6,b:0},{s:11,b:1.3},{s:15,b:3.4}];
  const defs=document.createElementNS("http://www.w3.org/2000/svg","svg");defs.setAttribute("width","0");defs.setAttribute("height","0");defs.style.position="absolute";
  defs.innerHTML="<defs>"+F.map((f,i)=>`<filter id="entsgF${i}" x="-40%" y="-4%" width="180%" height="108%"><feTurbulence id="entsgT${i}" type="fractalNoise" baseFrequency="0.011 0.018" numOctaves="2" seed="${4+i}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(f.s*sc).toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>${f.b?`<feGaussianBlur stdDeviation="${(f.b*sc).toFixed(2)}"/>`:""}</filter>`).join("")+"</defs>";
  root.appendChild(defs);
  /* 煙の本体：3層 × 5本 */
  const Wd=3*u0,Hh=Math.min(gy-10,6*u0),top=gy-Hh,NL=5,N=38;
  const lines=Array.from({length:NL},(_,i)=>({x0:(i-2)*.035*u0,A:rr(.3,.55)*u0,f:rr(1.1,2),sp:rr(1.2,2.1),ph:rr(0,TAU),spread:(i-2)*.13*u0,w1:rr(4.5,7)*sc}));
  const MASK=["linear-gradient(to top,#000 0%,#000 34%,transparent 54%)","linear-gradient(to top,transparent 26%,#000 44%,#000 58%,transparent 80%)","linear-gradient(to top,transparent 52%,#000 72%,#000 84%,transparent 100%)"];
  const layers=F.map((_,i)=>{const d=document.createElement("div");d.style.cssText=`position:absolute;left:${cx-Wd/2}px;top:${top}px;width:${Wd}px;height:${Hh}px;filter:url(#entsgF${i});-webkit-mask-image:${MASK[i]};mask-image:${MASK[i]}`;
    const sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("viewBox",`0 0 ${Wd} ${Hh}`);sv.setAttribute("width",Wd);sv.setAttribute("height",Hh);sv.style.display="block";
    const ps=lines.map(()=>{const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("fill","rgba(238,238,230,.92)");sv.appendChild(p);return p});d.appendChild(sv);root.appendChild(d);return ps});
  const turb=F.map((_,i)=>defs.querySelector("#entsgT"+i));
  /* 波紋（盤面の平面に合わせて縦につぶす）*/
  const ring=(delay,w,al)=>{const D=5.6*u0,r=document.createElement("i");
    r.style.cssText=`position:absolute;left:${cx-D/2}px;top:${gy-D/2}px;width:${D}px;height:${D}px;border-radius:50%;border:${w}px solid rgba(232,244,255,${al});box-shadow:0 0 14px rgba(190,225,255,.28),inset 0 0 14px rgba(190,225,255,.18);opacity:0`;
    root.appendChild(r);r.animate([{transform:"scale(.06,.028)",opacity:0},{opacity:1,offset:.16},{transform:"scale(1,.46)",opacity:0}],{duration:2500,delay:delay*1000,easing:"cubic-bezier(.2,.6,.3,1)",fill:"both"})};
  [1.0,1.85,2.7].forEach(d=>{ring(d,2,.6);ring(d+.24,1.2,.4)});
  document.body.appendChild(root);
  /* 暗転とフェードアウト（全体）*/
  dark.animate([{opacity:0},{opacity:1}],{duration:T.fadeIn*1000,easing:"ease-in-out",fill:"forwards"});
  root.animate([{opacity:1,offset:0},{opacity:1,offset:T.out0/T.end},{opacity:0,offset:T.out1/T.end},{opacity:0,offset:1}],{duration:T.end*1000,fill:"forwards"});
  let dead=false,raf=0;const end=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);root.remove()};
  const tick=now=>{if(dead)return;const t=(now-t0)/1000;if(t>T.end||S!==s0||S.halt){end();return}
    const r=eo3(sg(t,.45,1.8)),n=Math.max(1,Math.ceil(N*r));
    lines.forEach((L,li)=>{let d="";const l=[],rt=[];
      for(let k=0;k<=n;k++){const fk=k/N,e=Math.pow(fk,1.7),x=Wd/2+L.x0+L.spread*Math.pow(fk,1.3)+L.A*e*Math.sin(TAU*L.f*fk-t*L.sp+L.ph)+.28*L.A*e*Math.sin(TAU*.55*fk+t*.5+L.ph*2),y=Hh*(1-fk),w=(1.4+(L.w1-1.4)*Math.pow(fk,1.2))*sc;l.push(`${(x-w/2).toFixed(1)},${y.toFixed(1)}`);rt.push(`${(x+w/2).toFixed(1)},${y.toFixed(1)}`)}
      d="M"+l.join("L")+"L"+rt.reverse().join("L")+"Z";layers.forEach(ps=>ps[li].setAttribute("d",d))});
    turb.forEach((tb,i)=>tb.setAttribute("baseFrequency",`${(.011+.0012*Math.sin(t*.7+i)).toFixed(4)} ${(.018+.003*Math.sin(t*.9+i*2)).toFixed(4)}`));
    raf=requestAnimationFrame(tick)};
  raf=requestAnimationFrame(tick);
  return sleep(T.place*1000).then(()=>{if(performance.now()-t0<T.place*500)end()})};
})();
