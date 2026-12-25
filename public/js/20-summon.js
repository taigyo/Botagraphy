/* カードの登場演出（約1.3秒）：花壇から飛び出し、画面中央で大きく見せて、置くマスへ吸い込まれる。
   summon(カード, 持ち主, 出発する矩形, 行き先のマス) … マスが null（アクション）なら盤面の中央へ。
   返る Promise は「吸い込まれた瞬間」に解決する（呼び出し側はそこで着地を始める）。片付けは演出側が行う。 */
const SUM={ms:1300,land:1200};
const smCalm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,
  smIO="cubic-bezier(.83,0,.17,1)";
/* 幅232pxの詳細カードの高さ（CSS の --card-ar と同じ比率） */
const smH=()=>{const[w,h]=getComputedStyle(document.documentElement).getPropertyValue("--card-ar").split("/").map(Number);return 232*(h/w||375/232)};
/* 画面中央を原点にした矩形の中心 */
const smAt=r=>[r.left+r.width/2-innerWidth/2,r.top+r.height/2-innerHeight/2];
/* 1こま分の姿勢。--yaw/--pit は傾きの角度で、姿勢と同じ緩急で動く（視差はこの角度から決める） */
const smKey=(offset,x,y,s,rx,ry,rz,easing="linear")=>({offset,easing,"--yaw":ry,"--pit":rx,transform:`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(1300px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`});
const smFace=(c,p,Z)=>`<div class="sm-card" style="border-radius:${16*Z}px"><div style="zoom:${Z}">${ibHTML(c,p,true)}</div><div class="sm-glare"></div><div class="sm-white"></div></div>`;
const smBits=(n,min,rand)=>Array.from({length:n},(_,i)=>`<i style="--a:${i*360/n+Math.random()*14|0}deg;--d:${min+Math.random()*rand|0}px"></i>`).join("");
/* 視差：いまの傾き角から毎こま決める。小さい傾きにはほぼ比例し、大きい傾きでは ±1（最大）へなめらかに近づく。
   背景の解像度は拡大率で固定する（傾くたびに作り直すと、ちらつく） */
function smTilt(fly,Z){const ib=fly.querySelector(".ib"),V=ib.classList.contains("ill")&&ARTV[ib.dataset.k];if(!V)return;const T=V.tilt||7;ib.dataset.res=Z;
  (function tick(){if(!fly.isConnected)return;const cs=getComputedStyle(fly),deg=k=>parseFloat(cs.getPropertyValue(k))||0,q={x:Math.tanh(deg("--yaw")/24),y:-Math.tanh(deg("--pit")/18)};
    tiltLayers(ib,V,q,-q.y*T,q.x*T);requestAnimationFrame(tick)})()}
function smStage(cls,css,html){const el=document.createElement("div");el.id="summon";el.className="on "+cls;el.style.cssText=css;el.innerHTML=html;document.body.append(el);finfo.classList.remove("on");fxScan();return el}
/* 公開前に背景と絵を読み込んでおく（初めて出るカードが、飛んでいる間に白くならないように） */
function summonWarm(cards){const el=document.createElement("div");el.style.cssText="position:fixed;left:-9999px;top:0;width:232px";
  el.innerHTML=cards.map(c=>ibHTML(c,c.p,true)).join("");document.body.append(el);
  el.querySelectorAll(".ib.ill").forEach(ib=>{const V=ARTV[ib.dataset.k];if(V)drawBG(ib,V,{x:0,y:0})});setTimeout(()=>el.remove(),3000)}
/* 花壇にいるそのカードの位置（無ければ花壇全体） */
const stkRect=s=>(document.querySelector(`#sk${s.o} i[data-u="${keyOf(s.card)}"]`)||$("sk"+s.o)).getBoundingClientRect();
function summon(c,o,from,cell){
  if(smCalm())return Promise.resolve();
  const act=cell==null,to=(act?$("board"):document.querySelector(`#board [data-i="${cell}"]`)).getBoundingClientRect(),
    H=innerHeight,h=smH(),Z=Math.min(1.5,H*.68/h,innerWidth*.7/232),ch=h*Z,[fx,fy]=smAt(from),[tx,ty]=smAt(to),
    s0=from.height/ch,s1=act?.06:to.height*.92/ch;
  const el=smStage(`${o?"cp":"me"}${isMn(c)?" mn":""}${act?" act":""}`,`--w:${232*Z}px;--h:${ch}px;--tx:${tx}px;--ty:${ty}px;--tw:${act?90:to.width}px`,
    `<div class="sm-dim"></div><div class="sm-fly sm-ghost g2"></div><div class="sm-fly sm-ghost g1"></div><div class="sm-fly sm-main">${smFace(c,c.p,Z)}</div><div class="sm-hit"><b></b><b></b>${smBits(18,act?110:55,act?130:60)}</div>`);
  /* 左下を向いて飛び出し → 中央で正面 → 右上へ傾きながら吸い込まれる。前後の区間は強いイーズイン・アウト */
  const k=[smKey(0,fx,fy,s0,-20,-68,-9,smIO),smKey(.34,0,-H*.02,.95,-5,-11,-1.5,"cubic-bezier(.3,.2,.7,.8)"),
      smKey(.66,0,-H*.02,1.05,5,11,1.5,smIO),smKey(1,tx,ty,s1,20,68,9)],
    op=[{offset:0,opacity:0},{offset:.16,opacity:1},{offset:.91,opacity:1},{offset:1,opacity:0}],opt={duration:SUM.ms,fill:"both"};
  const main=el.querySelector(".sm-main");main.animate(k,opt);main.animate(op,opt);
  smTilt(main,Z);
  el.querySelectorAll(".sm-ghost").forEach((g,i)=>{const d=(i?38:76);g.animate(k,{...opt,delay:d});g.animate([{offset:0,opacity:0},{offset:.12,opacity:.5},{offset:.34,opacity:0},{offset:.68,opacity:0},{offset:.82,opacity:.55},{offset:1,opacity:0}],{...opt,delay:d})});
  setTimeout(()=>el.remove(),SUM.ms+650);/* 着弾の光が消えてから */
  return sleep(SUM.land)}

/* 衝突演出（約2.6秒）：2枚が花壇（盤面にいたカードはマス）から飛び出して横に並び、正面を向く → 少し離れて中央で激突 →
   負けた側は砕けて消え、勝った側はマスへ吸い込まれる（同じパワーは両方砕ける）。
   list は [左, 右] の {c, o, p:今のパワー, from:出発する矩形, win}。absorb=false は勝者を中央で消す（専用の登場演出へ引き継ぐ）。
   返る Promise は、勝者が吸い込まれた瞬間（それ以外は演出の終わり）に解決する。 */
const CLS={in:520,pull:820,hit:1170,settle:1330,break:1560,gather:1780,go:2100,ms:2600};
function clash(list,cell,absorb){
  const H=innerHeight,W=innerWidth,h=smH(),Z=Math.min(1.3,H*.6/h,W*.38/232),cw=232*Z,ch=h*Z,to=document.querySelector(`#board [data-i="${cell}"]`).getBoundingClientRect(),
    [tx,ty]=smAt(to),y=-H*.02,side=cw*.68,w=list.find(a=>a.win),go=w&&absorb,end=go?CLS.ms:w?CLS.go+300:CLS.break+750,at=t=>t/end;
  const el=smStage("duel",`--w:${cw}px;--h:${ch}px;--tx:${tx}px;--ty:${ty}px;--tw:${to.width}px`,
    `<div class="sm-dim"></div>${list.map(a=>`<div class="sm-fly sm-main ${a.o?"cp":"me"}${isMn(a.c)?" mn":""}">${smFace(a.c,a.p,Z)}</div>`).join("")}<div class="sm-boom"><s></s><b></b><b></b>${smBits(26,cw*.6,cw*.7)}</div>${go?`<div class="sm-hit">${"<b></b><b></b>"+smBits(18,55,60)}</div>`:""}`);
  const flies=[...el.querySelectorAll(".sm-fly")];
  list.forEach((a,i)=>{const d=i?1:-1,[fx,fy]=smAt(a.from),X=v=>d*v,
    k=[smKey(0,fx,fy,a.from.height/ch,-20,-68*-d,9*d,smIO),smKey(at(CLS.in),X(side),y,1,0,0,0),
      smKey(at(CLS.pull),X(side),y,1,0,0,0,"cubic-bezier(.25,.6,.35,1)"),
      smKey(at(CLS.hit-130),X(side+cw*.3),y,1.04,0,-14*d,7*d,"cubic-bezier(.7,0,1,.6)"),
      smKey(at(CLS.hit),X(cw*.49),y,1.06,0,10*d,-4*d,"ease-out"),
      /* ぶつかった反動で、減衰しながら揺れる */
      smKey(at(CLS.hit+60),X(cw*.60),y-9,1,3,-6*d,5*d),smKey(at(CLS.hit+110),X(cw*.54),y+7,1,-2,4*d,-3*d),
      smKey(at(CLS.hit+160),X(cw*.62),y-4,1,1,-2*d,2*d),smKey(at(CLS.settle),X(cw*.6),y,1,0,0,0)];
    if(a.win){k.push(smKey(at(CLS.gather),X(cw*.6),y,1,0,0,0,smIO),smKey(at(CLS.go),0,y,1.14,0,0,0,go?smIO:"linear"));
      k.push(go?smKey(1,tx,ty,to.height*.92/ch,20,68,9):smKey(1,0,y,1.2,0,0,0))}
    else k.push(smKey(1,X(cw*.6),y,1,0,0,0));
    const f=flies[i];f.animate(k,{duration:end,fill:"both"});
    f.animate([{offset:0,opacity:0},{offset:at(200),opacity:1},...(a.win?[{offset:at(end-(go?110:220)),opacity:1},{offset:1,opacity:0}]:[{offset:at(CLS.break),opacity:1},{offset:at(CLS.break+10),opacity:0},{offset:1,opacity:0}])],{duration:end,fill:"both"});
    const face=f.querySelector(".sm-card");
    if(a.win){face.animate([{filter:"none"},{filter:"brightness(1.45) saturate(1.2)",offset:.4},{filter:"none"}],{duration:420,delay:CLS.break});
      if(go)face.querySelector(".sm-white").style.animationDelay=`${CLS.ms-380}ms`;else face.querySelector(".sm-white").style.animation="none"}
    else{face.querySelector(".sm-white").style.animation="none";face.animate([{filter:"none"},{filter:"grayscale(.75) brightness(.75)"}],{duration:220,delay:CLS.break-220,fill:"forwards"})}
    smTilt(f,Z)});
  setTimeout(()=>{if(!el.isConnected)return;list.forEach((a,i)=>a.win||smShatter(flies[i],cw,ch))},CLS.break);
  setTimeout(()=>{const b=$("board");b.animate([0,-7,6,-4,3,0].map((v,i)=>({translate:`${v}px ${i%2?v/2:0}px`})),{duration:330})},CLS.hit);
  setTimeout(()=>el.remove(),end+(go?550:60));
  return sleep(go?CLS.ms-90:end)}
/* 砕ける：今の姿のカードを三角の破片に分けて飛び散らせる */
function smShatter(fly,cw,ch){const src=fly.querySelector(".sm-card"),r=fly.getBoundingClientRect(),
    ox=r.left+r.width/2-cw/2,oy=r.top+r.height/2-ch/2,
    P=[0,1,2,3,4].map(j=>[0,1,2,3].map(i=>[i===0?-9:i===3?109:i*33.3+(Math.random()*18-9),j===0?-7:j===4?107:j*25+(Math.random()*12-6)]));
  for(let j=0;j<4;j++)for(let i=0;i<3;i++){const q=[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]];
    for(const t of[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]){const n=src.cloneNode(true),mx=(t[0][0]+t[1][0]+t[2][0])/3-50,my=(t[0][1]+t[1][1]+t[2][1])/3-50;
      n.classList.add("sm-shard");n.style.cssText=`left:${ox}px;top:${oy}px;width:${cw}px;height:${ch}px;clip-path:polygon(${t.map(v=>v[0].toFixed(1)+"% "+v[1].toFixed(1)+"%").join()})`;
      const cv=src.querySelectorAll("canvas");n.querySelectorAll("canvas").forEach((c,k)=>{if(cv[k].width&&cv[k].height)c.getContext("2d").drawImage(cv[k],0,0)});
      fly.parentNode.append(n);
      const dx=mx*cw*.019+(Math.random()*40-20),dy=my*ch*.012+(Math.random()*40-20);
      n.animate([{transform:"none",opacity:1,filter:"grayscale(.2) brightness(1.35)"},{transform:`translate(${dx*.7}px,${dy*.7}px) rotate(${mx*.4}deg)`,opacity:1,filter:"grayscale(.7) brightness(.95)",offset:.3},
        {transform:`translate(${dx*1.8}px,${dy*1.8+130}px) rotate(${mx*1.6+Math.random()*60-30}deg) scale(.6)`,opacity:0,filter:"grayscale(1) brightness(.5)"}],{duration:650+Math.random()*120,easing:"cubic-bezier(.2,.6,.5,1)",fill:"forwards"})}}}
