const FXSEL=".dkc,.card,.ib,[data-i]";new MutationObserver(rs=>{if(!rs.some(r=>{for(const n of r.addedNodes)if(n.nodeType===1&&!n.classList.contains("fxo")&&!n.classList.contains("fxl")&&(n.matches(FXSEL)||n.querySelector(FXSEL)))return true}))return;try{fxScan()}catch{}}).observe(document.body,{childList:true,subtree:true});
let GCUR=null;const FXTABS=["weather","particles","sparkle","light","sway","filter","motion","texture"];
let CTAB=null,CNEW=null,CPOP=false,CTOP="fx",GSEL=null,RGPEND=null;/* RGPEND：レベルアップ演出が閉じるまで、ゲージは前の値で止めておく */
const GRES=document.createElement("div"),CUST=document.createElement("div");GRES.id="gres";CUST.id="cust";document.body.append(GRES,CUST);
/* 詳細・成長を開いている間は背面の演出を止める（CSSの body.ov と、FXEの描画対象の絞り込みに使う） */
{const E=["hmdt","dkdt","bdt","cust"].map(i=>document.getElementById(i)),sy=()=>document.body.classList.toggle("ov",E.some(e=>e&&e.classList.contains("on"))),mo=new MutationObserver(sy);E.forEach(e=>e&&mo.observe(e,{attributes:true,attributeFilter:["class"]}))}
function growCard(c){const g=gst(c.n);if(COIN<GNEED)return;COIN-=GNEED;coinSave();const l0=g.lv;RGPEND={from:(l0%10)*10,to:((l0+1)%10)*10,wrap:(l0+1)%10===0};lvUp(c)}
/* レベル+1と演出（コインの支払いは呼ぶ側） */
function lvUp(c){const g=gst(c.n),l0=g.lv;g.lv++;
  let got=null;const give=id=>{got={id,...FXG[id]};g.own.push(id);CNEW=id;CTAB=got.cat};
  /* 1レベルにつき1つ。10の倍数のレベルは固有（持っていない固有が無ければ一般） */
  if(g.lv%10===0){const u=fxUni(c.n).filter(id=>!g.own.includes(id));if(u.length)give(fxPick(u))}
  if(!got){const pool=fxGen(c.n).filter(id=>!g.own.includes(id));if(pool.length)give(fxPick(pool))}
  gsave();gup(c,l0,g.lv,got);if(CUST.classList.contains("on")){custLeft();custList()}}
/* 紙吹雪：放射状に飛ぶ34片（成長演出とカード獲得で共通） */
function guBurst(cols){let b="";for(let i=0;i<34;i++){const a=Math.random()*Math.PI*2,r=140+Math.random()*190;b+=`<i style="--tx:${(Math.cos(a)*r).toFixed(0)}px;--ty:${(Math.sin(a)*r-40).toFixed(0)}px;--c:${cols[i%cols.length]};--dl:${(Math.random()*.25).toFixed(2)}s;--rt:${(Math.random()*720-360).toFixed(0)}deg;--w:${6+(Math.random()*7|0)}px"></i>`}return b}
/* 新しいカードの獲得：成長演出の仲間。若葉色の光と花びら、カードが回りながら現れる */
function cardGet(c){const b=guBurst(["#ff9fc0","#ffd1e0","#a8e6a1","#d8f7b0","#ffe9a0","#ffffff"]);
 GRES.innerHTML=`<div class="gup get${isMn(c)?" mn":""}"><div class="gu-rays"></div><div class="gu-ring"></div><div class="gu-ring r2"></div><div class="gu-burst">${b}</div><div class="gu-box"><div class="gu-title">${isMn(c)?"MAIN CARD GET!":"NEW CARD!"}</div><div class="gu-card">${ibHTML(c,c.p,false)}</div><p class="gu-nm">「${esc(c.n)}」を手に入れました</p><button class="obtn gu-ok" data-r="ok" disabled>OK</button></div></div>`;
 GRES.style.setProperty("--gz",Math.max(.4,Math.min(1,(innerHeight-250)/339)).toFixed(3));
 GRES.dataset.rdy="";GRES.classList.add("on");fxScan();tiltKick();const ok=GRES.querySelector(".gu-ok");ok.addEventListener("animationend",()=>{ok.disabled=false;GRES.dataset.rdy="1"},{once:true})}
/* 成長演出：光の放射・リング・紙吹雪 → LEVEL UP → 新しいエフェクトのお披露目 */
function gup(c,l0,l1,got){const b=guBurst(["#ffd36e","#ff8fb8","#8fd3ff","#a8e6a1","#c9a8ff","#ffffff"]);
 GRES.innerHTML=`<div class="gup"><div class="gu-rays"></div><div class="gu-ring"></div><div class="gu-ring r2"></div><div class="gu-burst">${b}</div><div class="gu-box"><div class="gu-title">LEVEL UP!</div><div class="gu-lv"><span>Lv.${l0}</span><em>→</em><b>Lv.${l1}</b></div><p class="gu-nm">${esc(c.n)}</p>${got?`<div class="gu-got"><div class="gu-ef">${fxHTML([got.id],c.n)}<u>NEW</u></div>${got.cat==="unique"?'<b class="gu-uq">固有</b>':""}<p class="gnm">${esc(got.name)}</p><p class="os">${esc(FX_CAT[got.cat][0])}　${esc(got.desc)}</p></div>`:'<p class="os gu-got">獲得できるエフェクトはもうありません</p>'}<button class="obtn gu-ok" data-r="ok" disabled>OK</button></div></div>`;
 GRES.dataset.rdy="";GRES.classList.add("on");const ok=GRES.querySelector(".gu-ok");ok.addEventListener("animationend",()=>{ok.disabled=false;GRES.dataset.rdy="1"},{once:true})}
/* OKが押せるようになるまでは何も受け付けない。押せるようになったら、OKでも外側でも閉じる。閉じてもカードは作り直さない */
const gClose=()=>{GRES.classList.remove("on");GRES.dataset.rdy="";tiltKick();const b=CUST.querySelector(".rg-num");if(b){b.classList.remove("lvp");void b.offsetWidth;b.classList.add("lvp")}
  if(RGPEND){const P=RGPEND,e=CUST.querySelector(".rg-r1");RGPEND=null;if(e)requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.setProperty("--p",P.wrap?100:P.to);if(P.wrap)setTimeout(()=>{e.style.transition="none";e.style.setProperty("--p",P.to)},1300)}))}};
GRES.onclick=e=>{if(GRES.dataset.rdy!=="1")return;const b=e.target.closest("[data-r]");if(b){pop(b);gClose();return}if(!e.target.closest(".gu-box"))gClose()};
const custCats=(c,g)=>FXTABS.filter(k=>!(FX_BAN[c.n]||[]).includes(k));
function leftHTML(c,g){const n=COIN,ok=n>=GNEED,r=g.lv%10,k=++ORGN;
 return`<div class="rg-lv"><svg class="rg-ring" viewBox="0 0 160 160" aria-hidden="true"><defs><linearGradient id="rgq${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3c46c"/><stop offset=".5" stop-color="#c8a24c"/><stop offset="1" stop-color="#9fbf98"/></linearGradient></defs><circle class="rg-r0" cx="80" cy="80" r="68"/><circle class="rg-r2" cx="80" cy="80" r="76"/><circle class="rg-r1${RGPEND?" hold":""}" cx="80" cy="80" r="68" pathLength="100" stroke="url(#rgq${k})" style="--p:${RGPEND?RGPEND.from:r*10}"/></svg><div class="rg-lt"><em>LEVEL</em><b class="rg-num${CPOP?" lvp":""}">${g.lv}</b></div></div><div class="rg-coin"><i class="coin">B</i><b>${n}</b><span>ボタコイン</span></div><button class="rg-btn" data-c="grow"${ok?"":" disabled"}><span>成長</span><small>${ok?`<i class="coin s">B</i> ${GNEED} ボタコイン`:`ボタコインが足りません（${GNEED}必要）`}</small></button><button class="gdbg" data-c="dbg">テスト用：ボタコイン+10</button>`}
const frTh=id=>`<div class="cth fr"><i>🌱</i>${frHTML(id)}</div>`;
function genHTML(c,g){const fo=g.fo||[],items=[...Object.keys(INV).filter(id=>INV[id]>0).map(id=>["fx",id]),...Object.keys(FRI).filter(id=>FRI[id]>0).map(id=>["fr",id])],
 can=(t,id)=>t==="fx"?!g.own.includes(id)&&fxOk(id,c.n):!fo.includes(id),cnt=(t,id)=>t==="fx"?INV[id]:FRI[id];
 if(GSEL){const[t,id]=GSEL.split(":");if(!cnt(t,id)||!can(t,id))GSEL=null}
 const nm=k=>{const[t,id]=k.split(":");return t==="fx"?fxName(id):FRD[id].name};
 /*ショップで買ったエフェクトとカード枠です。選んで「このカードに使う」と、そのカード専用になります（1つ消費）。*/
 return`<p class="os">アイテム一覧です</p><div class="crows">${items.length?items.map(([t,id])=>{const ok=can(t,id),k=t+":"+id,d=t==="fx"?FXG[id]:FRD[id];return`<div class="crow gen${GSEL===k?" on":""}${ok?"":" na"}"${ok?` data-c="gsel"`:""} data-id="${esc(k)}"><div class="cth${t==="fr"?" fr":""}">${t==="fx"?fxHTML([id],c.n):`<i>🌱</i>${frHTML(id)}`}</div><div class="cinfo"><b>${esc(d.name)}</b><span>${t==="fx"?esc(FX_CAT[d.cat][0]):"カード枠"}　${esc(d.desc)}</span></div><span class="cst">×${cnt(t,id)}${ok?"":(t==="fx"?g.own.includes(id):fo.includes(id))?"　所持済み":"　使えません"}</span></div>`}).join(""):'<p class="os">まだ持っていません</p>'}</div><button class="gapply" data-c="gapply"${GSEL?"":" disabled"}>${GSEL?`「${esc(nm(GSEL))}」をこのカードに使う`:"使うアイテムを選んでください"}</button>`}
function frListHTML(c,g){const fo=g.fo||[];return`<p class="os">カードに着ける枠を選べます</p><div class="crows">${fo.length?fo.map(id=>{const d=FRD[id],on=g.fr===id;return`<div class="crow${on?" on":""}" data-c="frtog" data-id="${esc(id)}">${frTh(id)}<div class="cinfo"><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></div><span class="cst">${on?"✓ 装着中":""}</span></div>`}).join(""):'<p class="os">このカードの枠はまだありません</p>'}</div>`}
function listHTML(c,g){const tops=`<div class="ctabs1"><button class="${CTOP==="fx"?"on":""}" data-c="top" data-k="fx">エフェクト</button><button class="${CTOP==="fr"?"on":""}" data-c="top" data-k="fr">枠<small>${(g.fo||[]).length}</small></button><button class="${CTOP==="gen"?"on":""}" data-c="top" data-k="gen">アイテム<small>${invTotal()+friTotal()}</small></button></div>`;if(CTOP==="gen")return tops+genHTML(c,g);if(CTOP==="fr")return tops+frListHTML(c,g);const cats=custCats(c,g);if(!CTAB||!cats.includes(CTAB))CTAB=cats.find(k=>g.own.some(id=>FXG[id].cat===k))||cats[0];
 const own=g.own.filter(id=>FXG[id].cat===CTAB),cap=FX_CAT[CTAB][1];
 return`${tops}<div class="ctabs2">${cats.map(k=>{const o=g.own.filter(id=>FXG[id].cat===k).length;return`<button class="${k===CTAB?"on":""}" data-c="tab" data-k="${k}">${FX_CAT[k][0]}<small>${o}</small></button>`}).join("")}</div>
 ${own.length?"":'<p class="os">このタイプのエフェクトはまだありません</p>'}
 <div class="crows">${own.map(id=>{const d=FXG[id],on=g.eq.includes(id);return`<div class="crow${on?" on":""}${id===CNEW?" new":""}" data-c="tog" data-id="${esc(id)}"><div class="cth">${fxHTML([id],c.n)}</div><div class="cinfo"><b>${esc(fxName(id))}</b><span>${esc(d.desc)}</span></div>${id===CNEW?'<em class="cnw">NEW</em>':""}<span class="cst">${on?"✓ 装着中":""}</span></div>`}).join("")}</div>`}
const eqHTML=(c,g)=>{const e=g.eq.filter(id=>fxOk(id,c.n)),fr=g.fr&&FRD[g.fr]?`<button class="ceqc" data-c="frtog" data-id="${esc(g.fr)}" title="クリックで外す">枠：${esc(FRD[g.fr].name)}<i>×</i></button>`:"";
 return`<h5>装着中</h5><div class="ceqs">${e.length||fr?e.map(id=>`<button class="ceqc" data-c="tog" data-id="${esc(id)}" title="クリックで外す">${esc(fxName(id))}<i>×</i></button>`).join("")+fr:"<em>なし</em>"}</div>`};
function custRender(){const c=GCUR,g=gst(c.n);
  CUST.innerHTML=`${bgRib()}<header class="rg-hd"><button class="bsb" data-c="close">← 戻る</button><div class="rg-ttl"><h2>成長</h2><p>${esc(c.n)}${c.sub?`<em>${esc(c.sub)}</em>`:""}</p></div><span></span></header><div class="rg-body"><section class="rg-li">${orgSvg(1)}<div class="rg-lc">${listHTML(c,g)}</div></section><section class="rg-mid"><div class="rg-stage"><div class="rg-halo" aria-hidden="true"></div><div class="dkw" style="--ac:${IC[c.d]}">${ibHTML(c,c.p,MODE==="i",true,true)}</div></div><div class="rg-dock">${orgSvg(2)}<div class="rg-ei">${eqHTML(c,g)}</div></div></section><section class="rg-lp">${orgSvg(0)}<div class="rg-pi">${leftHTML(c,g)}</div></section></div>`;CPOP=false;
  fitPF(CUST);introOn(CUST);tiltKick()}
const custList=()=>{const c=GCUR,g=gst(c.n);CUST.querySelector(".rg-lc").innerHTML=listHTML(c,g);CUST.querySelector(".rg-ei").innerHTML=eqHTML(c,g);gPreview()},custLeft=()=>{const c=GCUR,g=gst(c.n);CUST.querySelector(".rg-pi").innerHTML=leftHTML(c,g)};
/* ---- 装着プレビュー（消費も装着もしない） ---- */
/* そのカードにエフェクト／枠を着けたときの見た目：いまの装着に、実際に装着するときと同じ入れ替え規則で足す */
function lookOf(n,t,id){const g=gst(n),tmp={eq:g.eq.filter(x=>fxOk(x,n))};if(t==="fx")fxEquip(tmp,id);return{fx:tmp.eq,fr:t==="fr"?id:g.fr||""}}
/* 成長画面：「アイテム」で選んでいる間だけ、中央のカードに反映する */
function gPreview(){const st=CUST.querySelector(".rg-stage"),ib=st&&st.querySelector(".ib");if(!ib)return;const on=CTOP==="gen"&&!!GSEL;
  if(on){const[t,id]=GSEL.split(":"),L=lookOf(GCUR.n,t,id);ib.dataset.xf=L.fx.join(",");ib.dataset.xr=L.fr}else{delete ib.dataset.xf;delete ib.dataset.xr}
  const m=st.querySelector(".gpvm");if(on&&!m)st.insertAdjacentHTML("beforeend",'<span class="gpvm">プレビュー中</span>');else if(!on&&m)m.remove();
  fxScan()}
/* ショップの詳細ウインドウ：持っているカードからランダムに1枚選び、エフェクト／枠を着けた姿を host の中に描く（色つき・動く。ON/OFFで今の見た目と比べられる）。着けられるカードが無ければ false を返し何も描かない */
let PVC=null;
function pvwMount(host,t,id,start){const all=[...new Map(CARDS.filter(c=>!c.tok&&ART[c.n]&&owned(c.n)&&(t!=="fx"||fxOk(id,c.n))).map(c=>[c.n,c])).values()],L=all.length>1?all.filter(c=>c.n!==PVC):all;
  if(!L.length)return false;
  const c=all.find(x=>x.n===start)||L[rnd(L.length)],k=lookOf(c.n,t,id);PVC=c.n;host.dataset.k=t+":"+id;host.dataset.c=c.n;
  host.innerHTML=`<div class="pvwb"><div class="dkw" style="--ac:${IC[c.d]}">${ibHTML({...c,fx:k.fx,fr:k.fr},c.p,true,true,true)}</div><div class="pvwf"><em class="pvwe">${esc(c.n)}に装着した場合</em>${all.length>1?'<button class="np-bt" data-p="next" type="button">別のカードで見る</button>':""}</div><div class="pvwo"><button class="pvt on" data-p="tog" type="button" aria-pressed="true"><i></i><b>ON</b></button></div></div>`;
  host.onclick=e=>{const b=e.target.closest("[data-p]"),p=b&&b.dataset.p;if(!p)return;e.stopPropagation();
    if(p==="next"){const[t,...r]=host.dataset.k.split(":");pvwMount(host,t,r.join(":"))}
    else if(p==="tog"){const on=b.classList.toggle("on"),[t,...r]=host.dataset.k.split(":"),n=host.dataset.c,ib=host.querySelector(".ib"),g=gst(n),L=on?lookOf(n,t,r.join(":")):{fx:g.eq.filter(x=>fxOk(x,n)),fr:g.fr||""};
      b.setAttribute("aria-pressed",on);b.querySelector("b").textContent=on?"ON":"OFF";if(ib){ib.dataset.xf=L.fx.join(",");ib.dataset.xr=L.fr}
      const em=host.querySelector(".pvwe");if(em)em.textContent=n+(on?"に装着した場合":"の今の見た目");fxScan()}};
  fitPF(host);fxScan();introOn(host);tiltKick();return true}
function custOpen(c){GCUR=c;CNEW=null;CTOP="fx";GSEL=null;custRender();CUST.classList.add("on")}
CUST.onclick=e=>{const b=e.target.closest("[data-c]");if(!b)return;const a=b.dataset.c,c=GCUR,g=gst(c.n);pop(b);
  if(a==="close"){scrGo(()=>{CUST.classList.remove("on");if($("dkdt").classList.contains("on"))dkDetail(c.n)},"back")}
  else if(a==="tog"){const id=b.dataset.id;CNEW=null;if(g.eq.includes(id))g.eq=g.eq.filter(x=>x!==id);else if(g.own.includes(id))fxEquip(g,id);gsave();custList();fxScan()}
  else if(a==="tab"){CTAB=b.dataset.k;custList()}
  else if(a==="top"){CTOP=b.dataset.k;GSEL=null;custList()}
  else if(a==="gsel"){GSEL=GSEL===b.dataset.id?null:b.dataset.id;custList()}
  else if(a==="frtog"){const id=b.dataset.id;if(g.fr===id)g.fr=null;else if((g.fo||[]).includes(id))g.fr=id;gsave();custList();fxScan()}
  else if(a==="gapply"&&GSEL&&GSEL.startsWith("fr:")){const id=GSEL.slice(3);if(!FRI[id]||(g.fo||[]).includes(id))return;FRI[id]--;if(FRI[id]<=0)delete FRI[id];friSave();(g.fo=g.fo||[]).push(id);g.fr=id;gsave();CTOP="fr";GSEL=null;custList();fxScan();toast(`「${esc(FRD[id].name)}」が${esc(c.n)}専用になり、装着しました`)}
  else if(a==="gapply"){const id=(GSEL||"").replace(/^fx:/,"");if(!id||!INV[id]||g.own.includes(id)||!fxOk(id,c.n))return;INV[id]--;if(INV[id]<=0)delete INV[id];invSave();g.own.push(id);gsave();CNEW=id;CTAB=FXG[id].cat;CTOP="fx";GSEL=null;custList();toast(`「${esc(FXG[id].name)}」が${esc(c.n)}専用になりました`)}
  else if(a==="grow")growCard(c);
  else if(a==="dbg"){COIN+=10;coinSave();custLeft()}};
document.addEventListener("click",e=>{const b=e.target.closest("button[data-gr]");if(!b)return;e.stopPropagation();pop(b);scrGo(()=>custOpen(byN(b.dataset.gr)))},true);
window.BG={add:n=>{COIN+=n|0;coinSave()},reset:()=>{GR={items:0,cards:{}};gsave()},get:()=>GR};
init();
homeOpen();

/* 背景の波（.waves の drift）は画面ごとに別の要素。切り替えるたびに頭から再生されないよう、全部を同じ時計（startTime=0）に揃える。
   画面が出る／作り直される瞬間（class・子要素の変化）に、その画面の波だけ揃える（描画前に実行されるので途切れない） */
(()=>{const wv=t=>{const w=t&&t.firstElementChild;return w&&w.classList&&w.classList.contains("waves")?w:null};
 const sync=w=>w.getAnimations({subtree:true}).forEach(a=>{if(a.animationName==="drift"&&a.startTime!==0)a.startTime=0});
 new MutationObserver(ms=>{const seen=new Set;for(const m of ms){const t=m.target,w=wv(t);if(w&&!seen.has(w)){seen.add(w);sync(w)}}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"],childList:true});
 document.querySelectorAll(".waves").forEach(sync)})();

