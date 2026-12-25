/* カードの登場演出（約1.3秒）：花壇から飛び出し、画面中央で大きく見せて、置くマスへ吸い込まれる。
   summon(カード, 持ち主, 出発する矩形, 行き先のマス) … マスが null（アクション）なら盤面の中央へ。
   返る Promise は「吸い込まれた瞬間」に解決する（呼び出し側はそこで着地を始める）。片付けは演出側が行う。 */
const SUM={ms:1300,land:1200};
/* 花壇にいるそのカードの位置（無ければ花壇全体） */
const stkRect=s=>(document.querySelector(`#sk${s.o} i[data-u="${keyOf(s.card)}"]`)||$("sk"+s.o)).getBoundingClientRect();
function summon(c,o,from,cell){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return Promise.resolve();
  const act=cell==null,to=(act?$("board"):document.querySelector(`#board [data-i="${cell}"]`)).getBoundingClientRect(),
    W=innerWidth,H=innerHeight,Z=Math.min(1.5,H*.68/339,W*.7/232),cw=232*Z,ch=339*Z,
    at=r=>[r.left+r.width/2-W/2,r.top+r.height/2-H/2],[fx,fy]=at(from),[tx,ty]=at(to),
    s0=from.height/ch,s1=act?.06:to.height*.92/ch,
    tf=(x,y,s,rx,ry,rz)=>`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(1300px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`;
  const el=document.createElement("div");el.id="summon";el.className=`on ${o?"cp":"me"}${isMn(c)?" mn":""}${act?" act":""}`;
  el.style.cssText=`--w:${cw}px;--h:${ch}px;--tx:${tx}px;--ty:${ty}px;--tw:${act?90:to.width}px`;
  const bits=Array.from({length:18},(_,i)=>`<i style="--a:${i*20+Math.random()*14|0}deg;--d:${(act?110:55)+Math.random()*(act?130:60)|0}px"></i>`).join("");
  el.innerHTML=`<div class="sm-dim"></div><div class="sm-rays"></div><div class="sm-fly sm-ghost g2"></div><div class="sm-fly sm-ghost g1"></div><div class="sm-fly sm-main"><div class="sm-card"><div style="zoom:${Z}">${ibHTML(c,c.p,false)}</div><div class="sm-glare"></div><div class="sm-white"></div></div></div><div class="sm-hit"><b></b><b></b>${bits}</div>`;
  document.body.append(el);finfo.classList.remove("on");fxScan();tiltKick();
  /* 左下を向いて飛び出し → 中央で正面 → 右上へ傾きながら吸い込まれる。前後の区間は強いイーズイン・アウト */
  const IO="cubic-bezier(.83,0,.17,1)",k=[
      {offset:0,transform:tf(fx,fy,s0,-20,-68,-9),easing:IO},
      {offset:.34,transform:tf(0,-H*.02,.95,-5,-11,-1.5),easing:"cubic-bezier(.3,.2,.7,.8)"},
      {offset:.66,transform:tf(0,-H*.02,1.05,5,11,1.5),easing:IO},
      {offset:1,transform:tf(tx,ty,s1,20,68,9)}],
    op=[{offset:0,opacity:0},{offset:.16,opacity:1},{offset:.91,opacity:1},{offset:1,opacity:0}],opt={duration:SUM.ms,fill:"both"};
  const main=el.querySelector(".sm-main");main.animate(k,opt);main.animate(op,opt);
  el.querySelectorAll(".sm-ghost").forEach((g,i)=>{const d=(i?38:76);g.animate(k,{...opt,delay:d});g.animate([{offset:0,opacity:0},{offset:.12,opacity:.5},{offset:.34,opacity:0},{offset:.68,opacity:0},{offset:.82,opacity:.55},{offset:1,opacity:0}],{...opt,delay:d})});
  setTimeout(()=>el.remove(),SUM.ms+650);/* 着弾の光が消えてから */
  return sleep(SUM.land)}
