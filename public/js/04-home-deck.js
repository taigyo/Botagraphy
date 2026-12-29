/* ===== ホーム・デッキ構築 ===== */
const DK_KEY="botagraphy.decks2",isMn=c=>c.a.includes("メイン");
const POOL=CARDS.filter(c=>(c.d==="f"||c.d==="t")&&!c.tok),TOKS=CARDS.filter(c=>c.tok),MAINS=POOL.filter(isMn),NORM=POOL.filter(c=>!isMn(c)),byN=n=>POOL.find(c=>c.n===n)||TOKS.find(c=>c.n===n);
/* ---- 所持カード（v0.19）：既定は初期デッキだけ。ソロステージのクリア報酬とショップで増える。
   未所持のカードはデッキ構築の一覧に出さない。トークンは持ち主のメインを持っていれば所持扱い。localStorage bota_own_v1（既定以外の名前の配列） ---- */
/* 初期デッキ（プレイヤーの既定）。メイン＋通常12枚。所持の既定はこの13枚だけ（花デッキは持っていない。CPUは使う） */
const DEF_MAIN="ひまわり",DEF_K=["バナナ","ポピー","桜","レモン","ツゲ","たんぽぽ","ブドウ","フジ","モクセイ","スイートピー","クレマチス","イチョウ"];
const OWN_K="bota_own_v1",OWN_DEF=[DEF_MAIN,...DEF_K];
const HAVE=new Set((()=>{try{const j=JSON.parse(localStorage.getItem(OWN_K)||"null");if(Array.isArray(j))return[...OWN_DEF,...j.filter(n=>byN(n)&&!byN(n).tok)]}catch(e){}return OWN_DEF})());
const owned=n=>{const c=byN(n);return!!c&&(c.tok?CARDS.some(m=>m.tk===n&&HAVE.has(m.n)):HAVE.has(n))};
const ownSave=()=>{try{localStorage.setItem(OWN_K,JSON.stringify([...HAVE].filter(n=>!OWN_DEF.includes(n))))}catch(e){}};
/* 新しく増えたカード名の配列を返す */
function ownAdd(names){const nw=[...new Set(names)].filter(n=>byN(n)&&!byN(n).tok&&!HAVE.has(n));nw.forEach(n=>HAVE.add(n));if(nw.length)ownSave();return nw}
const dkNew=(name,s,emp)=>({id:"d"+Date.now().toString(36)+rnd(1e4),name,main:s?s.main:emp?null:DEF_MAIN,k:s?[...s.k]:emp?[]:[...DEF_K],bk:s&&BKO.includes(s.bk)?s.bk:"std"});
const BM={mode:"solo",my:null,cpu:"preset",lv:(()=>{try{const v=parseFloat(localStorage.getItem("cpuLv"));return v>=0&&v<=1?v:.5}catch(e){return .5}})()};let DKRET=0;
let DKS=[dkNew("初期デッキ")],ACT=DKS[0].id,SELD=0,started=false,DKL=0,LP=null,TOAST="";
try{const j=JSON.parse(localStorage.getItem(DK_KEY)||"null");if(j&&Array.isArray(j.decks)&&j.decks.length){DKS=j.decks.map(d=>({id:String(d.id),name:String(d.name||"デッキ"),main:byN(d.main)&&isMn(byN(d.main))&&!byN(d.main).tok&&owned(d.main)?d.main:null,k:[...new Set((d.k||[]).filter(n=>byN(n)&&!isMn(byN(n))&&!byN(n).tok&&owned(n)))].slice(0,12),bk:BKO.includes(d.bk)?d.bk:"std",stg:typeof d.stg==="string"?d.stg:undefined}));ACT=DKS.some(d=>d.id===j.act)?j.act:DKS[0].id}}catch(e){}
const dkSave=()=>{try{localStorage.setItem(DK_KEY,JSON.stringify({decks:DKS,act:ACT}))}catch(e){}};
const dkFull=d=>!!d.main&&d.k.length===12,dkCnt=d=>(d.main?1:0)+d.k.length*2;
function myDeck(id){let d=DKS.find(x=>x.id===(id||ACT));if(!d||!dkFull(d))d=dkNew("");
  return [byN(d.main),...d.k.flatMap(n=>[byN(n),byN(n)])].map(c=>({...c})).sort(()=>Math.random()-.5)}
function homeOpen(){$("dkb").classList.remove("on");$("dkdt").classList.remove("on");const d=DKS.find(x=>x.id===ACT);
  $("hmdt").classList.remove("on");homeRender();$("home").classList.add("on")}

/* ホーム：使用デッキを斜め上から見た盤に並べる */
function hmCard(n){const w=document.createElement("div");w.className="hmc";w.dataset.n=n;w.title=n;const e=cardEl(byN(n));e.classList.add("hm");e.removeAttribute("data-n");w.appendChild(e);return w}
function homeRender(){const d0=DKS.find(x=>x.id===ACT),d=d0&&dkFull(d0)?d0:dkNew("");
  const m=$("hmmain");m.innerHTML="";if(d.main)m.appendChild(hmCard(d.main));
  const g=$("hmcards");g.innerHTML="";d.k.forEach(n=>g.appendChild(hmCard(n)))}
function hmDetail(n){const c=byN(n);$("hmdt").innerHTML=detailHTML(c,c.p,"",true);$("hmdt").classList.add("on");fitPF($("hmdt"));introOn($("hmdt"));tiltKick()}
$("home").addEventListener("click",e=>{if(e.target.closest("#hmdt")){if(!e.target.closest(".dkw"))$("hmdt").classList.remove("on");return}const c=e.target.closest(".hmc[data-n]");if(c)hmDetail(c.dataset.n)});
/* デッキ構築：カード検索（スペース区切りでAND） */
let HITS=0;const dkTx=c=>String(c.t||"").replace(/<[^>]*>/g,"");
function dkMatch(c){const q=($("dksearch").value||"").normalize("NFKC").toLowerCase().trim();if(!q)return true;
  const hay=[c.n,c.sub||"",c.e,...c.a,isMn(c)?"メイン":"通常 通常カード",dkTx(c)].join(" ").normalize("NFKC").toLowerCase();
  return q.split(/\s+/).every(t=>{let m=t.match(/^(?:コスト|cost|c)(\d+)$/);if(m)return c.c===+m[1];m=t.match(/^(?:パワー|power|p)(\d+)$/);if(m)return c.p===+m[1];if(/^\d+$/.test(t))return c.c===+t||c.p===+t;return hay.includes(t)})}
$("dksearch").oninput=()=>dkRender();$("dksx").onclick=()=>{$("dksearch").value="";dkRender();$("dksearch").focus()};
function cardEl(c){const d=document.createElement("div");d.className="dkc hc"+(isMn(c)?" mn":"")+(ART[c.n]?" ill ac-"+ART[c.n]:"");d.dataset.n=c.n;d.style.setProperty("--ac",c.d==="f"?"#f4a6c0":"#8ccf9c");d.innerHTML=`<b class="hcc">${c.c}</b><i class="em">${c.e}</i><em>${c.n}</em><span class="tx"><span>${c.t}</span></span><small>${c.p==null?"✦":c.p}</small>`;return d}
function emptyEl(t){const d=document.createElement("div");d.className="dkc em";d.textContent=t;return d}
function dkRender(){
  const D=DKS[SELD],T=$("dkt");T.innerHTML="";
  DKS.forEach((d,i)=>{const b=document.createElement("button");b.className="dktab"+(i===SELD?" on":"");b.innerHTML=bkHTML(d.bk||"std","dkbg")+'<span class="ts"></span><span class="tn"></span>';b.querySelector(".ts").textContent=d.id===ACT?"★":"";b.querySelector(".tn").textContent=d.name;b.onclick=()=>{SELD=i;TOAST="";dkRender()};T.appendChild(b)});
  const nb=document.createElement("button");nb.textContent="＋";nb.className="dktab add";nb.title="新規デッキ";nb.onclick=()=>{DKS.push(dkNew("デッキ"+(DKS.length+1),null,1));SELD=DKS.length-1;TOAST="";dkSave();dkRender()};T.appendChild(nb);
  if(document.activeElement!==$("dkname"))$("dkname").value=D.name;
  const full=dkFull(D);const ak=$("dkact");ak.textContent=D.id===ACT?"★":"☆";ak.classList.toggle("is",D.id===ACT);ak.title=D.id===ACT?"使用中のデッキ":full?"対戦で使う":"25枚そろうと使えます";ak.disabled=!full||D.id===ACT;$("dkdel").disabled=DKS.length<2;
  const n=dkCnt(D),c=$("dkc");c.textContent=`${n} / 25`;c.className=n===25?"ok":"ng";
  $("dkm").textContent=TOAST||(D.id===ACT&&!full?"未完成のため、対戦ではデフォルトデッキを使います":"");
  const L=$("dkdk");L.innerHTML="";const mr=document.createElement("div");mr.className="dkmain";mr.appendChild(D.main?cardEl(byN(D.main)):emptyEl("メイン"));
  {const bb=document.createElement("button");bb.className="dkbk";bb.title="裏面を選ぶ";bb.innerHTML=bkHTML(D.bk||"std","bkc");bb.onclick=bkpOpen;mr.appendChild(bb)}
  L.appendChild(mr);
  const g=document.createElement("div");g.className="dkgrid3";g.style.marginTop="8px";
  for(let i=0;i<12;i++){if(D.k[i]){g.appendChild(cardEl(byN(D.k[i])))}else g.appendChild(emptyEl("＋"))}
  L.appendChild(g);
  const cv={};let sum=0;dkCards(D).forEach(([x,m])=>{cv[x.c]=(cv[x.c]||0)+m;sum+=x.c*m});
  const mx=Math.max(1,...Object.values(cv)),top=Math.max(7,...Object.keys(cv).map(Number));let h="";
  for(let i=0;i<=top;i++){const v=cv[i]||0;h+=`<div class="dkcol"><span>${v||""}</span><i style="height:${v/mx*52}px"></i><em>${i}</em></div>`}
  $("dkcurve").innerHTML=h;$("dkavg").textContent=`平均コスト ${n?(sum/n).toFixed(1):"-"}`;
  const R=$("dkg"),st=R.scrollTop;R.innerHTML="";HITS=0;
  [["メイン",MAINS],["通常カード",NORM],["トークン",TOKS]].forEach(([t,a])=>{const hh=document.createElement("h3");hh.textContent=t;if(a===TOKS)hh.insertAdjacentHTML("beforeend",'<small class="dknote">（デッキには入れられません）</small>');if(t==="メイン")hh.dataset.t="メイン";R.appendChild(hh);const gg=document.createElement("div");gg.className="dkgr";
    a.filter(c=>owned(c.n)).filter(dkMatch).forEach(c=>{HITS++;const e=cardEl(c);if(c.n===D.main||D.k.includes(c.n)){e.classList.add("in");e.insertAdjacentHTML("beforeend",'<b class="dkok">✓</b>')}
      const at=c.a.filter(x=>x!=="メイン");if(at.length)e.insertAdjacentHTML("beforeend",`<span class="dkattr">${at.map(x=>`<i data-t="${x}">${x}</i>`).join("")}</span>`);gg.appendChild(e)});if(!gg.childElementCount)hh.remove();else R.appendChild(gg)});if(!HITS){const p=document.createElement("p");p.className="dkno";p.textContent="該当するカードがありません";R.appendChild(p)}
  {const lk=POOL.filter(c=>!owned(c.n)).length;if(lk){const p=document.createElement("p");p.className="dkno dklk";p.textContent=`未入手のカードが、あと${lk}種あります`;R.appendChild(p)}}
  R.scrollTop=st}
const dkCards=D=>[...(D.main?[[byN(D.main),1]]:[]),...D.k.map(n=>[byN(n),2])];
/* 通常カードの枠が満杯で入れられなかったときだけ false（呼び出し側が、震え・注意書きで知らせる） */
function dkToggle(n){const D=DKS[SELD],c=byN(n);TOAST="";if(!owned(n))return;if(c.tok){TOAST="トークンはデッキに入れられません";dkRender();return}
  if(isMn(c)){D.main=D.main===n?null:n}
  else if(D.k.includes(n))D.k.splice(D.k.indexOf(n),1);
  else if(D.k.length>=12){$("dkm").textContent=TOAST="通常カードは12種までです。先に1種抜いてください";return false}
  else{D.k.push(n);D.k.sort((a,b)=>byN(a).c-byN(b).c)}
  dkSave();dkRender()}
const dkShake=e=>e.animate({translate:["0","-5px","5px","-4px","4px","-2px","0"]},{duration:380,easing:"ease-in-out"});
function dkDetail(n){const c=byN(n),D=DKS[SELD],inn=c.n===D.main||D.k.includes(n),add=c.tok?"":`<button class="dkadd${inn?" dkout":""}" data-t="${n}">${inn?"デッキから抜く":"デッキに入れる"}</button>`;
  $("dkdt").innerHTML=detailHTML(c,c.p,add,true);
  $("dkdt").classList.add("on");fitPF($("dkdt"));introOn($("dkdt"));tiltKick()}
const dkb=$("dkb"),lpEnd=()=>{clearTimeout(LP);dkb.querySelectorAll(".dkc.hold").forEach(x=>x.classList.remove("hold"))};
dkb.addEventListener("pointerdown",e=>{DKL=0;const c=e.target.closest(".dkc[data-n]");if(!c)return;c.classList.add("hold");LP=setTimeout(()=>{c.classList.remove("hold");DKL=1;if(dkToggle(c.dataset.n)===false)dkShake(c)},450)});
dkb.addEventListener("pointerup",lpEnd);dkb.addEventListener("pointercancel",lpEnd);
dkb.addEventListener("pointerout",e=>{const c=e.target.closest(".dkc");if(c&&e.relatedTarget&&c.contains(e.relatedTarget))return;lpEnd()});
dkb.addEventListener("click",e=>{if(DKL){DKL=0;return}if(e.target.closest("#dkdt")){const b=e.target.closest("button[data-t]");if(b&&dkToggle(b.dataset.t)===false){let w=b.parentNode.querySelector(".dkwarn");if(!w){b.insertAdjacentHTML("afterend",'<span class="dkwarn" role="status">デッキがいっぱいです</span>');w=b.nextSibling}dkShake(w);return}if(b||!e.target.closest(".dkbig,.dkw,.gpn"))$("dkdt").classList.remove("on");return}const c=e.target.closest(".dkc[data-n]");if(c)dkDetail(c.dataset.n)});
/* 一覧のドラッグスクロール（マウス・ペン。タッチは標準のスクロール）。6px動いたらドラッグ扱いにして、クリックと長押しを打ち消す。
   勢いをつけて離すと減速しながら流れる（FLING＝流れている間の rAF 番号） */
let DRG=null,FLING=0,CAUGHT=false;
const dkg=$("dkg"),flingStop=()=>{cancelAnimationFrame(FLING);FLING=0};
function fling(v){let t0=performance.now(),y=dkg.scrollTop;
  const step=t=>{const dt=Math.max(0,Math.min(48,t-t0));t0=t;y+=v*dt;v*=Math.exp(-dt/325);dkg.scrollTop=y;
    FLING=Math.abs(v)>.02&&Math.abs(dkg.scrollTop-y)<2&&dkg.offsetParent?requestAnimationFrame(step):0};
  FLING=requestAnimationFrame(step)}
function drgEnd(e){const d=DRG;DRG=null;dkg.classList.remove("drag");
  if(!d||!d.on||e?.type!=="pointerup"||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  const L=d.p,z=L[L.length-1];if(L.length<2||e.timeStamp-z[0]>80)return;/* 止めてから離したときは流さない */
  const a=L.slice(0,-1).find(q=>z[0]-q[0]<100)||L[L.length-2],v=(a[1]-z[1])/Math.max(16,z[0]-a[0]);if(Math.abs(v)>.1)fling(Math.max(-5,Math.min(5,v)))}
dkg.addEventListener("pointerdown",e=>{CAUGHT=!!FLING;flingStop();const r=dkg.getBoundingClientRect();if(e.button===0&&e.pointerType!=="touch"&&e.clientX<r.left+dkg.clientWidth)DRG={y:e.clientY,top:dkg.scrollTop,on:false,p:[]}});
addEventListener("pointerdown",()=>{if(CAUGHT){CAUGHT=false;DKL=1;lpEnd()}});/* 流れを止めるための押下は、クリックにも長押しにもしない */
dkg.addEventListener("wheel",flingStop,{passive:true});
addEventListener("pointermove",e=>{if(!DRG)return;if(!(e.buttons&1))return drgEnd();const dy=e.clientY-DRG.y;
  if(!DRG.on){if(Math.abs(dy)<6)return;DRG.on=true;DKL=1;lpEnd();dkg.setPointerCapture(e.pointerId);dkg.classList.add("drag")}
  DRG.p.push([e.timeStamp,e.clientY]);if(DRG.p.length>12)DRG.p.shift();
  dkg.scrollTop=DRG.top-dy});
addEventListener("pointerup",drgEnd);addEventListener("pointercancel",drgEnd);
dkg.addEventListener("dragstart",e=>e.preventDefault());
$("dkname").oninput=e=>{DKS[SELD].name=e.target.value||"デッキ";dkSave()};$("dkname").onchange=dkRender;
$("dkact").onclick=()=>{ACT=DKS[SELD].id;dkSave();dkRender()};
$("dkdel").onclick=()=>{if(DKS.length<2)return;const d=DKS.splice(SELD,1)[0];if(d.id===ACT)ACT=DKS[0].id;SELD=0;dkSave();dkRender()};
$("hbD").onclick=()=>scrGo(()=>{DKRET=0;$("home").classList.remove("on");$("dkb").classList.add("on");SELD=Math.max(0,DKS.findIndex(d=>d.id===ACT));TOAST="";dkRender()});
$("dkbk").onclick=()=>scrGo(()=>{if(DKRET){DKRET=0;$("dkb").classList.remove("on");$("dkdt").classList.remove("on");bmatOpen()}else homeOpen()},"back");


/* デッキの裏面を選ぶ（所持している裏面から。デッキごとに丸ごと装着・消費しない） */
const BKP=document.createElement("div");BKP.id="bkp";document.body.append(BKP);
function bkpRender(){const D=DKS[SELD],cur=D.bk||"std";
 BKP.innerHTML=`<div class="bkp-in"><div class="bkp-h"><h3>裏面</h3><p>${esc(D.name)} のカードの裏面を選びます。</p><button class="bsb" data-b="x">閉じる</button></div><div class="bkp-g">${Object.keys(BKD).filter(id=>BKO.includes(id)).map(id=>`<button class="bkp-i${id===cur?" on":""}" data-b="${id}">${bkHTML(id,"bkc")}<b>${esc(BKD[id].name)}</b><small>${id===cur?"✓ 装着中":esc(BKD[id].desc)}</small></button>`).join("")}</div></div>`}
function bkpOpen(){bkpRender();BKP.classList.add("on")}
BKP.onclick=e=>{const b=e.target.closest("[data-b]");if(!b){if(e.target===BKP)BKP.classList.remove("on");return}pop(b);if(b.dataset.b==="x"){BKP.classList.remove("on");return}
 if(!BKO.includes(b.dataset.b))return;DKS[SELD].bk=b.dataset.b;dkSave();BKP.classList.remove("on");dkRender()};
