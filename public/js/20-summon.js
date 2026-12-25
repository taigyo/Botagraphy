/* カードの登場演出（約1.3秒）：花壇から飛び出し、画面中央で大きく見せて、置くマスへ吸い込まれる。
   summon(カード, 持ち主, 出発する矩形, 行き先のマス) … マスが null（アクション）なら盤面の中央へ。
   返る Promise は「吸い込まれた瞬間」に解決する（呼び出し側はそこで着地を始める）。片付けは演出側が行う。 */
const SUM={ms:1300,land:1200};
/* 公開前に背景と絵を読み込んでおく（初めて出るカードが、飛んでいる間に白くならないように） */
function summonWarm(cards){const el=document.createElement("div");el.style.cssText="position:fixed;left:-9999px;top:0;width:232px";
  el.innerHTML=cards.map(c=>ibHTML(c,c.p,true)).join("");document.body.append(el);
  el.querySelectorAll(".ib.ill").forEach(ib=>{const V=ARTV[ib.dataset.k];if(V)drawBG(ib,V,{x:0,y:0})});setTimeout(()=>el.remove(),3000)}
/* 花壇にいるそのカードの位置（無ければ花壇全体） */
const stkRect=s=>(document.querySelector(`#sk${s.o} i[data-u="${keyOf(s.card)}"]`)||$("sk"+s.o)).getBoundingClientRect();
function summon(c,o,from,cell){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return Promise.resolve();
  const act=cell==null,to=(act?$("board"):document.querySelector(`#board [data-i="${cell}"]`)).getBoundingClientRect(),
    W=innerWidth,H=innerHeight,Z=Math.min(1.5,H*.68/339,W*.7/232),cw=232*Z,ch=339*Z,
    at=r=>[r.left+r.width/2-W/2,r.top+r.height/2-H/2],[fx,fy]=at(from),[tx,ty]=at(to),
    s0=from.height/ch,s1=act?.06:to.height*.92/ch,
    /* 1こま分の姿勢。--smx/--smy は視差の傾き（-1〜1）で、姿勢と同じ緩急で動く */
    key=(offset,x,y,s,rx,ry,rz,px,py,easing)=>({offset,easing,"--smx":px,"--smy":py,transform:`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(1300px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`});
  const el=document.createElement("div");el.id="summon";el.className=`on ${o?"cp":"me"}${isMn(c)?" mn":""}${act?" act":""}`;
  el.style.cssText=`--w:${cw}px;--h:${ch}px;--tx:${tx}px;--ty:${ty}px;--tw:${act?90:to.width}px`;
  const bits=Array.from({length:18},(_,i)=>`<i style="--a:${i*20+Math.random()*14|0}deg;--d:${(act?110:55)+Math.random()*(act?130:60)|0}px"></i>`).join("");
  el.innerHTML=`<div class="sm-dim"></div><div class="sm-fly sm-ghost g2"></div><div class="sm-fly sm-ghost g1"></div><div class="sm-fly sm-main"><div class="sm-card"><div style="zoom:${Z}">${ibHTML(c,c.p,true)}</div><div class="sm-glare"></div><div class="sm-white"></div></div></div><div class="sm-hit"><b></b><b></b>${bits}</div>`;
  document.body.append(el);finfo.classList.remove("on");fxScan();
  /* 左下を向いて飛び出し → 中央で正面 → 右上へ傾きながら吸い込まれる。前後の区間は強いイーズイン・アウト */
  const IO="cubic-bezier(.83,0,.17,1)",k=[
      key(0,fx,fy,s0,-20,-68,-9,-1,1,IO),
      key(.34,0,-H*.02,.95,-5,-11,-1.5,-.7,.5,"cubic-bezier(.3,.2,.7,.8)"),
      key(.66,0,-H*.02,1.05,5,11,1.5,.7,-.5,IO),
      key(1,tx,ty,s1,20,68,9,1,-1,"linear")],
    op=[{offset:0,opacity:0},{offset:.16,opacity:1},{offset:.91,opacity:1},{offset:1,opacity:0}],opt={duration:SUM.ms,fill:"both"};
  const main=el.querySelector(".sm-main");main.animate(k,opt);main.animate(op,opt);
  /* 視差：姿勢の傾きを毎こま読み、最大（±1）を超えない範囲で層に反映する */
  const ib=el.querySelector(".ib"),V=ib.classList.contains("ill")&&ARTV[ib.dataset.k],T=V&&V.tilt||7,lim=v=>Math.max(-1,Math.min(1,parseFloat(v)||0)),
    tick=()=>{if(!el.isConnected)return;const cs=getComputedStyle(main),p={x:lim(cs.getPropertyValue("--smx")),y:lim(cs.getPropertyValue("--smy"))};
      tiltLayers(ib,V,p,-p.y*T,p.x*T);requestAnimationFrame(tick)};
  if(V)tick();
  el.querySelectorAll(".sm-ghost").forEach((g,i)=>{const d=(i?38:76);g.animate(k,{...opt,delay:d});g.animate([{offset:0,opacity:0},{offset:.12,opacity:.5},{offset:.34,opacity:0},{offset:.68,opacity:0},{offset:.82,opacity:.55},{offset:1,opacity:0}],{...opt,delay:d})});
  setTimeout(()=>el.remove(),SUM.ms+650);/* 着弾の光が消えてから */
  return sleep(SUM.land)}
