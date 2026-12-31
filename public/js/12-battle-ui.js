/* ===== バトル画面のUI：相手・自分の名前／アイコン／二つ名、ログ画面、降参 =====
   02-battle.js の init()／06-online.js の initOnline() から bui() が呼ばれる（先に動くので typeof で守っている）。
   ログの書き込み（LG）は 02-battle.js。ここは表示だけ。 */

/* ---- 名前・アイコン・二つ名 ----
   icon は "e:🌱"（絵文字）か "c:キー"（カード絵。キーは ART の値）。ch＝キャラクター（05 の CHR のキー）
   ステージの相手は 11-solo.js の STAGES[].who、フリー対戦はホルト */
const CPU_WHO={name:"ホルト",icon:"e:🤖",title:HOLT_TT,ch:"ht"};
const okIc=ic=>typeof ic==="string"&&/^(c:\w\w|e:.{1,8})$/u.test(ic)&&(!ic.startsWith("c:")||!!ART_N[ic.slice(2)]);
const whoMe=()=>({name:PROF.name,icon:PROF.icon,title:PROF.title,ch:PROF.ch});
/* オンラインの相手がキャラを送ってこないときは、名前から決める（毎回同じ） */
function nameCh(n){let h=0;for(const c of String(n||""))h=(h*31+c.charCodeAt(0))>>>0;const L=CHR.filter(c=>!c.npc);return L[h%L.length].k}
/* ソロの相手：ステージはそのステージのキャラ、フリー対戦（CPU対戦）はいつもホルト */
function whoCpu(){return{...(BM.st&&BM.st.who||CPU_WHO)}}
function whoOpp(){const op=ON.st&&ON.st.players&&ON.st.players[1-NET.you];return{name:NET.opp||"相手",icon:op&&okIc(op.icon)?op.icon:"e:🌿",title:op&&EPI.includes(op.title)?op.title:"",ch:op&&chPl(op.ch)?op.ch:nameCh(NET.opp)}}
/* 結果の表情：勝った側＝win／負けた側＝lose／引き分けと対戦中＝通常。o＝0自分・1相手 */
const chEx=o=>{if(!S||!S.over)return"";const r=S.res;return r==="あなたの勝ち"?(o===0?"win":"lose"):r==="CPUの勝ち"?(o===0?"lose":"win"):""};
/* キャラ画像。相手（o=1）は左右反転（絵は右向き＝CSSの .flip）。cls＝大きさ違いのクラス */
const chHTML=(k,ex,cls)=>`<i class="chf ${cls||""}${ex?" ex-"+ex:""}" data-ch="${k}" style="background-image:url(${chImg(k,ex)})"></i>`;
const plHTML=(w,o)=>`${chHTML(w.ch,chEx(o),"plc"+(o===1?" flip":""))}<span class="ptx"><b>${esc(w.name)}</b>${w.title?`<em>${esc(w.title)}</em>`:""}${o===1?`<span class="om" title="相手のマナ" data-v="${S.mana[1]}"><b>${S.mana[1]}</b></span>`:""}</span>`;
function plShow(){[0,1].forEach(o=>{const e=$("pl"+o);if(e&&S.who&&S.who[o])e.innerHTML=plHTML(S.who[o],o)})}
/* 対戦が終わったら（または新しい対戦で戻るとき）表情だけ差し替える（02-battle.js の render から） */
function plEnd(){if(!S||!S.who)return;[0,1].forEach(o=>{const f=$("pl"+o)&&$("pl"+o).querySelector(".plc"),w=S.who[o];if(!f||!w)return;const ex=chEx(o);f.style.backgroundImage=`url(${chImg(w.ch,ex)})`;f.classList.remove("ex-win","ex-lose");void f.offsetWidth;if(ex)f.classList.add("ex-"+ex)})}
/* only1＝相手だけ更新（オンラインで相手の情報が届いたとき） */
/* フリー対戦でCPUに持たせた自分のデッキ（初期構成の花・ステージ・オンラインは null） */
const cpuDk=()=>NET.on||BM.st?null:DKS.find(d=>d.id===BM.cpu&&dkFull(d))||null;
/* 相手の裏面：オンラインは相手が送った装着中の裏面、ステージはキャラ専用、フリー対戦はCPUに持たせたデッキの設定 */
function oppBk(){if(NET.on){const op=ON.st&&ON.st.players&&ON.st.players[1-NET.you];return op&&BKD[op.bk]?op.bk:"std"}const k=BM.st?BM.st.back:(cpuDk()||{}).bk;return BKD[k]?k:"std"}
function bui(only1){if(!S)return;if(!only1)S.who=[whoMe(),NET.on?whoOpp():whoCpu()];else S.who[1]=whoOpp();S.who.forEach(w=>chLoad(w.ch));plShow();ruleShow()}
/* 試練ルールの札（ターン表示の下）。ルールが無ければ消す */
function ruleShow(){let b=$("rulb");const r=S&&S.rule;if(!r){if(b)b.remove();return}if(!b){b=document.createElement("span");b.id="rulb";$("tbar").appendChild(b)}b.innerHTML=`<i>⚔</i><b>${esc(r.name)}</b><span>${esc(r.text)}</span>`}

/* ---- VS画面：バトル開始時、マリガンの前に互いのプレイヤー情報を数秒見せる（タップで早送り）。S.who は bui() が先に作る ---- */
function vsScreen(){return new Promise(res=>{const w=S&&S.who;if(!w||!w[0]||!w[1]){res();return}
  const old=$("vs");if(old)old.remove();const el=document.createElement("div");el.id="vs";
  const side=(p,c,tag)=>`<div class="vsp ${c}"><span class="vst">${tag}</span>${chHTML(p.ch,"","vsch"+(c==="r"?" flip":""))}<b>${esc(p.name)}</b><em>${p.title?esc(p.title):"&nbsp;"}</em></div>`;
  const st=BM.st&&!NET.on?BM.st:null;
  el.innerHTML=`<div class="vsbg"></div>${side(w[0],"l","あなた")}<div class="vsv"><span>VS</span></div>${side(w[1],"r","対戦相手")}${st?`<div class="vsst"><b>${esc(st.name)}</b><span>${esc(st.tier.name)}</span></div>`:""}${S.rule?`<div class="vsr"><b>${esc(S.rule.name)}</b><span>${esc(S.rule.text)}</span></div>`:""}`;document.body.appendChild(el);
  const t0=Date.now();let done=0;const end=()=>{if(done)return;done=1;res();/* マリガン画面が出てから消す */setTimeout(()=>{el.classList.add("out");setTimeout(()=>el.remove(),450)},60)};
  setTimeout(end,3200);el.onclick=()=>{if(Date.now()-t0>1000)end()}})}

/* ---- ログ画面 ---- */
const LGW=document.createElement("div");LGW.id="lgw";document.body.append(LGW);
const LGI={turn:"🌿",put:"🌱",clash:"⚔️",fx:"✨",act:"🎴",rm:"🍂",area:"🏁",pt:"⭐",end:"🏆"};
let LGN=null;
const lgNames=()=>LGN||(LGN=new RegExp([...new Set(CARDS.map(c=>c.n))].filter(n=>byN(n)).sort((a,b)=>b.length-a.length).map(escRe).join("|"),"g"));
/* 本文のカード名にホバー用の印を付ける（相手の名前の中は除く：「クズハ」の「クズ」など） */
const lgLink=h=>{const op=esc(OPN());return h.split(op).map(s=>s.replace(lgNames(),m=>`<u class="lgc" data-n="${m}">${m}</u>`)).join(op)};
const LGD=document.createElement("div");LGD.id="lgd";
const lgdHide=()=>LGD.classList.remove("on");
function lgHTML(){const L=(S&&S.lg)||[];if(!L.length)return'<p class="lge">まだ何も起きていません</p>';
  const by=[];L.forEach(e=>{let g=by[by.length-1];if(!g||g.t!==e.t){g={t:e.t,r:[]};by.push(g)}if(e.k!=="turn")g.r.push(e)});
  return by.map(g=>`<section class="lgg"><h4><span>ターン ${g.t}</span></h4>${g.r.map(e=>`<div class="lgr k-${e.k}${e.o===0?" me":e.o===1?" cp":""}"><i class="lgi">${LGI[e.k]||"・"}</i>${e.o===0||e.o===1?`<b class="lgt ${e.o?"cp":"me"}">${esc(OWN(e.o))}</b>`:""}<span class="lgx">${lgLink(e.h)}</span></div>`).join("")}</section>`).join("")}
function lgRender(keep){const b=LGW.querySelector(".lgb");if(!b)return;const st=b.scrollHeight-b.scrollTop-b.clientHeight<48;b.innerHTML=lgHTML();if(!keep||st)b.scrollTop=b.scrollHeight}
function lgLive(){if(LGW.classList.contains("on"))lgRender(true)}
function lgOpen(){LGW.innerHTML='<div class="lgp"><div class="lgh"><h3>ログ</h3><button class="lgx0" title="閉じる">✕</button></div><div class="lgb"></div></div>';LGW.append(LGD);lgRender();LGW.classList.add("on")}
const lgClose=()=>{lgdHide();LGW.classList.remove("on")};
LGW.onmouseover=e=>{const u=e.target.closest&&e.target.closest(".lgc"),c=u&&byN(u.dataset.n);if(!c){lgdHide();return}
  if(LGD._n!==c.n||!LGD.classList.contains("on")){LGD.style.setProperty("--ac",IC[c.d]);LGD.innerHTML=ibHTML(c,c.p,false,false,false,true);LGD._n=c.n;fitPF(LGD)}LGD.classList.add("on");tiltKick()};
LGW.onmouseleave=lgdHide;
LGW.onclick=e=>{const u=e.target.closest(".lgc"),c=u&&byN(u.dataset.n);if(c){lgdHide();openBd(c,c.p);return}if(e.target===LGW||e.target.closest(".lgx0"))lgClose()};
$("lgb").onclick=lgOpen;

/* ---- 降参 ---- */
const FFW=document.createElement("div");FFW.id="ffw";document.body.append(FFW);
FFW.innerHTML='<div class="ffp"><p>降参しますか？</p><div class="ffr"><button class="obtn sub" data-f="y">はい</button><button class="obtn" data-f="n">いいえ</button></div></div>';
const ffShut=()=>FFW.classList.remove("on");
function surrender(){if(!S||S.over)return;if(NET.on){netSend({k:"ff"});netOut({t:"done"})}LG("end",0,"降参しました");forceEnd("CPUの勝ち","降参しました",{nopay:1})}
FFW.onclick=e=>{const b=e.target.closest("[data-f]");if(b){pop(b);const y=b.dataset.f==="y";ffShut();if(y)surrender();return}if(e.target===FFW)ffShut()};
$("ffb").onclick=()=>{if(!S||S.over||$("mg"))return;FFW.classList.add("on")};
/* Esc：詳細が開いていれば詳細だけ閉じる（閉じる処理は02）。capture で先に状態を見る */
addEventListener("keydown",e=>{if(e.key==="Escape"){ffShut();if(!$("bdt").classList.contains("on"))lgClose()}},true);

/* ---- 裏庭：撤去・破棄されたカードを、持ち主ごとに新しい順で見る ---- */
let YDSEL=null;/* 裏庭から1枚選ぶ。相手・自動は一番コストの高いもの。オンラインは選んだ番号を送る */
const ydChoose=o=>{const L=ydList(o),sync=NET.on&&S.busy;if(!L.length)return null;if(o===1||S.bot0)return sync?netWait("choice").then(k=>L[k]):L.reduce((a,b)=>b.card.c>a.card.c?b:a);return new Promise(res=>{YDSEL={L,res:k=>{if(sync)netSend({k:"ch",v:k});res(L[k])}};ydRender();YDW.classList.add("on")})};
const YDW=document.createElement("div");YDW.id="ydw";document.body.append(YDW);let ydWho=0;
function ydRender(){const Y=(S&&S.yard)||[[],[]],list=YDSEL?YDSEL.L:Y[ydWho];
  YDW.innerHTML=`<div class="ydp"><div class="ydh"><h3>${YDSEL?"手札に加えるカードを選んでください":"裏庭"}</h3>${(YDSEL?[]:[0,1]).map(o=>`<button data-o="${o}" class="${o===ydWho?"on":""}">${esc(OWN(o))}（${Y[o].length}）</button>`).join("")}${YDSEL?"":`<button class="ydx" aria-label="閉じる">✕</button>`}</div><div class="ydg"></div></div>`;
  const g=YDW.querySelector(".ydg");if(!list.length)g.innerHTML="<p>まだ何もありません</p>";
  [...list].reverse().forEach(x=>{const{card:c,p}=x,e=cardEl({...c,p}),base=byN(c.n)||c;e.dataset.k=list.indexOf(x);if(YDSEL)e.style.cursor="pointer";g.append(e);if(c.hid){e.querySelector("em").textContent="非公開";return}
    for(const [q,v,b,good] of [["small",p,base.p,1],[".hcc",c.c,base.c,-1]])if(v!=null&&b!=null&&v!==b)e.querySelector(q).classList.add((v-b)*good>0?"ydup":"yddn")})}
const ydLive=()=>{if(YDW.classList.contains("on"))ydRender()};
$("ydb").onclick=()=>{ydWho=0;ydRender();YDW.classList.add("on")};
YDW.onclick=e=>{if(YDSEL){const c=e.target.closest(".dkc");if(c){const r=YDSEL.res;YDSEL=null;YDW.classList.remove("on");r(+c.dataset.k)}return}const b=e.target.closest("button[data-o]");if(b){ydWho=+b.dataset.o;ydRender()}else if(e.target===YDW||e.target.closest(".ydx"))YDW.classList.remove("on")};
