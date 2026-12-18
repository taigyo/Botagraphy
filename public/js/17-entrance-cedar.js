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
const {sg,lerp,eo3,rr,TAU}=ENT,T={place:3.6,end:4.6,fadeIn:.9,out0:3.0,out1:4.0};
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
  const lines=Array.from({length:NL},(_,i)=>({x0:0,A:rr(.3,.55)*u0,f:rr(1.1,2),sp:rr(1.2,2.1),ph:rr(0,TAU),spread:(i-2)*.13*u0,w1:rr(4.5,7)*sc}));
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

/* カボチャの登場演出（v0.46／v0.47で衝撃まわりを1.5倍の尺に・カボチャを縦長に）
   配置マスに小さな丸い影ができ、だんだん大きくなる → 上から巨大なカボチャが降ってきて、着地と同時にカードが登場。
   着地の瞬間、画面（main）が衝撃で揺れ、砂煙と衝撃波が広がる。キャンバス1枚（全画面）に手描き。見た目だけで、状態・乱数には触れない。 */
(()=>{
const {sg,lerp,eo3,rr,TAU}=ENT,T={land:1.5,place:2.4,fade0:2.4,fade1:3.0,end:3.5},K=1.5;   // 巨大カボチャは着地後も約0.9秒そのまま見せ、薄れ始めと同時にカードを置く   // K＝着地後の衝撃（衝撃波・砂煙・揺れ）の尺の倍率
/* 巨大カボチャ（足元中心 x,y／幅 w／縦長 .9）。7つの房を外側から重ね、房ごとに陰影・筋・ツヤを入れる */
const pumpkin=(c,x,y,w,sx,sy,a)=>{
  const h=w*.9;c.save();c.globalAlpha=a;c.translate(x,y);c.scale(sx,sy);
  /* 接地の影 */
  c.beginPath();c.ellipse(0,-h*.01,w*.47,h*.06,0,0,TAU);c.fillStyle="rgba(60,25,5,.35)";c.fill();
  for(const k of [-3,3,-2,2,-1,1,0]){const ak=Math.abs(k),px=k*w*.15,rw=w*(.3-ak*.02),ry=h*(.5-ak*.03),cy=-h*.5;
    const g=c.createRadialGradient(px-rw*.3,cy-ry*.45,rw*.08,px,cy,rw*1.15);g.addColorStop(0,"#ffd694");g.addColorStop(.4,"#f6a647");g.addColorStop(.8,"#d87a22");g.addColorStop(1,"#a8500f");
    c.beginPath();c.ellipse(px,cy,rw,ry,0,0,TAU);c.fillStyle=g;c.fill();
    /* 房の縁の暗がり（外側ほど濃く）と筋 */
    const e=c.createLinearGradient(px-rw,0,px+rw,0);e.addColorStop(0,"rgba(110,45,8,.38)");e.addColorStop(.28,"rgba(110,45,8,0)");e.addColorStop(.72,"rgba(110,45,8,0)");e.addColorStop(1,"rgba(110,45,8,.38)");
    c.beginPath();c.ellipse(px,cy,rw,ry,0,0,TAU);c.fillStyle=e;c.fill();
    c.lineWidth=w*.006;c.strokeStyle="rgba(130,55,10,.3)";c.stroke();
    for(const d of [-.4,.38]){c.beginPath();c.moveTo(px+rw*d*.5,cy-ry*.92);c.quadraticCurveTo(px+rw*d*1.15,cy,px+rw*d*.5,cy+ry*.92);c.lineWidth=w*.0035;c.strokeStyle="rgba(150,70,15,.2)";c.stroke()}
    /* ツヤ（左上から） */
    const hl=c.createRadialGradient(px-rw*.35,cy-ry*.5,0,px-rw*.35,cy-ry*.5,rw*.6);hl.addColorStop(0,`rgba(255,246,214,${.5-ak*.1})`);hl.addColorStop(1,"rgba(255,246,214,0)");
    c.beginPath();c.ellipse(px,cy,rw,ry,0,0,TAU);c.fillStyle=hl;c.fill()}
  /* 上のくぼみと、へた・巻きひげ */
  c.beginPath();c.ellipse(0,-h*.93,w*.12,h*.035,0,0,TAU);c.fillStyle="rgba(100,40,5,.4)";c.fill();
  c.beginPath();c.moveTo(-w*.055,-h*.92);c.bezierCurveTo(-w*.085,-h*1.04,-w*.045,-h*1.12,-w*.02,-h*1.17);c.lineTo(w*.075,-h*1.16);c.bezierCurveTo(w*.06,-h*1.06,w*.075,-h*.99,w*.065,-h*.92);c.closePath();
  const st=c.createLinearGradient(-w*.07,0,w*.08,0);st.addColorStop(0,"#9aa34a");st.addColorStop(.45,"#6b7a2c");st.addColorStop(1,"#3f4c1a");c.fillStyle=st;c.fill();
  c.lineWidth=w*.004;c.strokeStyle="rgba(40,50,10,.5)";c.stroke();
  c.beginPath();c.ellipse(w*.027,-h*1.165,w*.048,h*.013,0,0,TAU);c.fillStyle="#b3b45e";c.fill();
  c.beginPath();c.moveTo(w*.06,-h*1.0);c.bezierCurveTo(w*.16,-h*1.02,w*.2,-h*.93,w*.15,-h*.9);c.bezierCurveTo(w*.12,-h*.88,w*.1,-h*.93,w*.125,-h*.94);c.lineWidth=w*.008;c.lineCap="round";c.strokeStyle="#6f8a2e";c.stroke();
  c.restore()};
const shake=()=>{const A=15,n=14,ks=[];   // 揺らすのは main ごと（中の絶対配置UI・ボタンも同じ動き）＋ main の外の固定UI（#hmd）。translate プロパティなので transform は壊さない
  for(let i=0;i<=n;i++){const d=Math.pow(1-i/n,1.6)*A;ks.push({translate:i===n?"0 0":`${(rr(-1,1)*d).toFixed(1)}px ${(rr(-1,1)*d*1.1).toFixed(1)}px`,offset:i/n})}
  document.querySelectorAll("main, #hmd").forEach(el=>{if(el.animate)el.animate(ks,{duration:650*K,easing:"linear"})})};
ENT.kinds.pumpkin=(cell,card,o,th)=>{
  ENT.dim("#06100a",[[0,0],[.7,.28],[2.5,.28],[3.3,0]],3.4);
  return ENT.run(cell,card,o,th,{place:T.place,end:T.end,full:true,dpr:1,
    init:env=>{const w=env.u0*3.1,oc=document.createElement("canvas");oc.width=Math.ceil(w*1.7);oc.height=Math.ceil(w*1.3);return{dust:null,shook:false,oc}},
    draw:(c,t,dt,env,st)=>{
      const {cx,gy,u0,vh}=env,w=u0*3.1,rx0=u0*.07,rx1=u0*1.55;
      /* 影：小さな丸から、だんだん大きく（地面に合わせて縦をつぶす） */
      const sr=lerp(rx0,rx1,Math.pow(sg(t,.05,T.land),1.6)),sa=Math.min(1,t/.5)*(1-sg(t,T.fade0,T.fade1)*.9);
      if(sa>0){const g=c.createRadialGradient(cx,gy,0,cx,gy,sr);g.addColorStop(0,`rgba(10,6,2,${.55*sa})`);g.addColorStop(.7,`rgba(10,6,2,${.4*sa})`);g.addColorStop(1,"rgba(10,6,2,0)");
        c.save();c.translate(cx,gy);c.scale(1,.5);c.translate(-cx,-gy);c.beginPath();c.arc(cx,gy,sr,0,TAU);c.fillStyle=g;c.fill();c.restore()}
      /* 衝撃波（カボチャより後ろ） */
      if(st.shook){const e=t-T.land,e1=e/K;
        const rr1=lerp(u0*.5,u0*4.6,eo3(sg(e1,0,.6)));c.save();c.translate(cx,gy);c.scale(1,.42);c.beginPath();c.arc(0,0,rr1,0,TAU);c.lineWidth=u0*.16*(1-sg(e1,0,.6));c.strokeStyle=`rgba(255,236,190,${.7*(1-sg(e1,0,.6))})`;c.stroke();c.restore();
      }
      /* 落下→着地（つぶれて戻る）→薄れて、置かれたカードに入れ替わる */
      const f0=T.land-.42;
      if(t>=f0){
        const fall=t<T.land?Math.pow(sg(t,f0,T.land),2):1,top=-w*.95-30,y=lerp(top,gy+u0*.12,fall);
        const q=t<T.land?0:Math.exp(-(t-T.land)*7)*Math.cos((t-T.land)*20),sx=1+.16*q,sy=1-.2*q;
        const oc=st.oc,o2=oc.getContext("2d"),by=oc.height-w*.06;o2.clearRect(0,0,oc.width,oc.height);pumpkin(o2,oc.width/2,by,w,t<T.land?.94:sx,t<T.land?1.05:sy,1);
        c.save();c.globalAlpha=1-sg(t,T.fade0,T.fade1);c.drawImage(oc,cx-oc.width/2,y-by);c.restore()}
      /* 着地の瞬間：揺れ・衝撃波・砂煙・白い閃光（揺れ・衝撃波・砂煙は K 倍の尺） */
      if(t>=T.land&&!st.shook){st.shook=true;shake();
        st.dust=[...Array(34)].map(()=>{const d=rr(-1,1);return{x:cx+d*u0*1.3,y:gy+rr(-.05,.2)*u0,vx:d*u0*rr(2,4.2),vy:-u0*rr(.3,1.3),r:u0*rr(.22,.46),l:rr(.55,1)}})}
      if(st.shook){const e=t-T.land,e1=e/K;
        const fl=1-sg(e,0,.2);if(fl>0){c.fillStyle=`rgba(255,244,214,${.28*fl})`;c.fillRect(0,0,env.vw,vh)}
        st.dust.forEach(p=>{const k=e1/p.l;if(k>=1)return;const px=p.x+p.vx*e1*(1-.5*k),py=p.y+p.vy*e1+u0*.5*e1*e1,g=c.createRadialGradient(px,py,0,px,py,p.r*(1+k));g.addColorStop(0,`rgba(214,190,150,${.8*(1-Math.pow(k,1.5))})`);g.addColorStop(1,"rgba(214,190,150,0)");c.fillStyle=g;c.beginPath();c.arc(px,py,p.r*(1+k),0,TAU);c.fill()})}
    }})};
})();
