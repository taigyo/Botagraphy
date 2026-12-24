/* ===== ソロステージ（v0.19：キャラクターごと × 4つの難易度）=====
   ステージ＝キャラクター1人（STAGES）。難易度は共通の4段階（TIERS：弱い・ふつう・強い・試練）。
   ・各難易度の初クリアで ボタコイン +30。
   ・「弱い」初クリアでそのキャラのカード枠×STAGE_FR_N、「ふつう」クリアでそのキャラのカード裏面（どちらもショップに並ばない専用品）。
   ・クリアするたび（何度でも）、相手デッキから3枚を出して1枚獲得（pickDraw/pickShow。オンライン勝利も同じ画面）。「試練」は3枚のうち1枚がメインカード。所持済みを選ぶと成長レベル+1（09 の lvUp）。
   ・「強い」クリアで盤面の背景を解放（18-scene.js。クリア記録から判定）。
   ・「試練」クリアで、そのキャラクターが設定画面で使えるようになる（05 の choAdd）。
   ・「試練」＝「強い」と同じ強さ＋ステージ固有の特殊ルール（STAGES[].trial → S.rule。仕組みは 02-battle.js の rcOne/rcs/rcGive と 01-cards.js の gm）。
   ステージを増やすときは STAGES に1件足すだけ（選択画面・進行・報酬は自動）。
     fx＝相手の全カードに付くエフェクト(07 の FXG のid)／fr＝相手のカードの枠／back＝相手のカード裏面（fr・backは00-custom.jsのFRD/BKD、報酬にもなる）／
     id＝進行保存のキー／name＝ステージ名／chr＝解放するキャラ(05 の CHR のキー)／who＝相手の名前・絵(ch)・アイコン・二つ名／deck＝CPUのデッキ(メイン1＋種類12×2枚)
     trial＝{name,text, cost:[自分,CPU] | give:[{o:1,n:"カード名",c:コスト}] | mp:{n,boss?}}（text は表示用）／lv＝{w,n,s,t} 難易度ごとの強さの上書き（省略可）
   進行は localStorage(STAGE_KEY)：{cleared:{"ステージid:難易度k":1}}。 */
const STAGE_KEY="bota_stage_v2",STAGE_COIN=30,STAGE_FR_N=3/* 「弱い」初クリアでもらうカード枠の枚数 */,TIER_LOCK=true/* true：同じステージ内で 弱い→ふつう→強い→試練 の順に解放。false で最初から全部挑戦できる */;
const TIERS=[{k:"w",name:"弱い",lv:CPULV.weak},{k:"n",name:"ふつう",lv:CPULV.mid},{k:"s",name:"強い",lv:CPULV.strong},{k:"t",name:"試練",lv:CPULV.strong}];
const STAGES=[
  {id:"fl",name:"Floral Garden",sub:"花",icon:"🌸",chr:"fl",fx:["petals"],fr:"hanazono",back:"kaen",who:{name:"フルーリ",icon:"c:bt",title:"花園の舞い手",ch:"fl"},
   deck:{main:"牡丹",k:["クロッカス","ポピー","カスミソウ","チューリップ","パンジー","たんぽぽ","ネモフィラ","ラベンダー","すみれ","マリーゴールド","スイートピー","ゆり"]},
   trial:{name:"花の試練",text:"常に手札すべてのコスト-1（フルーリは-2）",cost:[1,2]}},
  {id:"vr",name:"Verdant Ruins",sub:"草",icon:"🌿",chr:"hd",fx:["f_sepia"],fr:"tsutaato",back:"tsuta",who:{name:"ヘデラ",icon:"c:kz",title:"道端の蔓使い",ch:"hd"},
   deck:{main:"クズ",k:["イチゴ","アイビー","ナツヅタ","フジ","エノコログサ","アサガオ","カタバミ","ミント","クレマチス","ツルニチニチソウ","シロツメクサ","ドクダミ"]},
   trial:{name:"草の試練",text:"ゲーム開始時、コスト0のクズがヘデラの手札に加わる",give:[{o:1,n:"クズ",c:0}]}},
  {id:"bg",name:"Baroque Grove",sub:"木",icon:"🌳",chr:"br",fx:["sway","leaves"],fr:"sennen",back:"nenrin",who:{name:"バロク",icon:"c:sg",title:"千年杉の番人",ch:"br"},
   deck:{main:"スギ",k:["ハナミズキ","アカマツ","ツゲ","桜","モクセイ","もみじ","イチョウ","柳","剪定","ケヤキ","ウメ","ギボウシ"]},
   trial:{name:"木の試練",text:"効果でマナが増えたとき、ランダムな相手のカード1つ-1",mp:{n:1}}},
  {id:"so",name:"Siesta Orchard",sub:"果物",icon:"🍎",chr:"mj",fx:["f_vivid","kira_dot"],fr:"madoromi",back:"gosui",who:{name:"ムージュ",icon:"c:rg",title:"午睡の果樹園主",ch:"mj"},
   deck:{main:"リンゴ",k:["バナナ","ブドウ","キウイ","レモン","マンゴー","メロン","ミカン","モモ","ナシ","パイナップル","サクランボ","スイカ"]},
   trial:{name:"果実の試練",text:"ムージュは2ポイントから始まる",pts:[0,2]}},
];
/* 挑戦1回分（BM.st）：ステージ＋難易度。init()・stageEnd()・VS画面などはこれを読む */
const stageLvOf=(st,t)=>st.lv&&st.lv[t.k]!=null?st.lv[t.k]:t.lv;
const stageEnc=(st,t)=>({...st,base:st,tier:t,key:st.id+":"+t.k,lv:stageLvOf(st,t),rule:t.k==="t"&&st.trial?st.trial:null});
const stageNames=st=>[st.deck.main,...st.deck.k];
const stageDeck=st=>[byN(st.deck.main),...st.deck.k.flatMap(n=>[byN(n),byN(n)])].map(c=>({...c})).sort(()=>Math.random()-.5);
const stageProg=()=>{try{const j=JSON.parse(localStorage.getItem(STAGE_KEY)||"null");return j&&j.cleared?j:{cleared:{}}}catch(e){return{cleared:{}}}};
const tierDone=(st,t)=>!!stageProg().cleared[st.id+":"+t.k];
const tierOpen=(st,j)=>!TIER_LOCK||j===0||tierDone(st,TIERS[j-1]);
const stageCnt=st=>TIERS.filter(t=>tierDone(st,t)).length;
const tierDefault=st=>{const k=TIERS.findIndex((t,j)=>tierOpen(st,j)&&!tierDone(st,t));return k>=0?k:TIERS.length-1};
/* 選択の初期値：まだ全部は終わっていない最初のステージ、その中で挑戦できる未クリアの最初の難易度 */
function stageInit(){if(!(BM.stage>=0&&BM.stage<STAGES.length)){const k=STAGES.findIndex(s=>stageCnt(s)<TIERS.length);BM.stage=k>=0?k:0}
  const st=STAGES[BM.stage];if(!(BM.tier>=0&&BM.tier<TIERS.length&&tierOpen(st,BM.tier)))BM.tier=tierDefault(st)}
function stageStart(){const st=STAGES[BM.stage];if(!st||!tierOpen(st,BM.tier))return false;BM.st=stageEnc(st,TIERS[BM.tier]);return true}
/* 対戦設定（mode=stage）：右列＝ステージ一覧（名前とクリア状況だけ。試練までクリアしたステージは色が変わる）。クリックで詳細パネル（stageOpen）が開く */
function stageCol(){return `<section class="bmc"><h3>ステージ</h3><div class="bml">${STAGES.map((s,i)=>{const n=stageCnt(s),all=tierDone(s,TIERS[TIERS.length-1]);return `<button class="bmd stg${all?" all":""}" data-s="stage" data-id="${i}"><span class="bmt"><b>${esc(s.name)}</b><em>${TIERS.map(t=>tierDone(s,t)?"●":"○").join("")}　クリア ${n}/${TIERS.length}${all?"　★":""}</em></span></button>`}).join("")}</div></section>`}
function stageLv(){return ""}
function stageRw(st,j){const t=TIERS[j],L=[],got=(f,x)=>`<li${f?' class="got"':""}>${x}${f?"<u>獲得済み</u>":""}</li>`;
  L.push(got(tierDone(st,t),`<i class="coin">B</i>初回クリアで ボタコイン +${STAGE_COIN}`));
  if(t.k==="w")L.push(got(tierDone(st,t),`<i class="stri">🖼</i>初回クリアで カード枠「${esc(FRD[st.fr].name)}」×${STAGE_FR_N}`));
  if(t.k==="n")L.push(got(BKO.includes(st.back),`<i class="stri">🂠</i>カード裏面「${esc(BKD[st.back].name)}」`));
  L.push(got(false,`<i class="stri">🎴</i>クリアするたび 3枚から1枚獲得${t.k==="t"?"（1枚はメインカード）":""}`));
  if(t.k==="s")L.push(got(scnHas(st.chr),`<i class="stri">🏞</i>背景「${esc(st.name)}」が設定で使える`));
  if(t.k==="t")L.push(got(chHas(st.chr),`<i class="stri">👤</i>キャラクター「${esc(st.who.name)}」が設定で使える`));
  return `<ul class="stgrw">${L.join("")}</ul>${t.k==="t"&&st.trial?`<p class="stgru"><b>${esc(st.trial.name)}</b>特殊ルール：${esc(st.trial.text)}</p>`:""}`}
/* 詳細パネル：相手のキャラ（左右反転して向かい合う）・名前・難易度・クリア報酬（試練なら試練の内容）・挑む／戻る */
function stageDetail(){const st=STAGES[BM.stage],t=TIERS[BM.tier],w=st.who;
  return `<div class="stdc"><div class="stdi"><img src="${chImg(st.chr)}" alt=""><b>${esc(w.name)}</b><em>${esc(w.title||"")}</em></div>
  <div class="stdb"><h3>${esc(st.name)}</h3><div class="bmlvs">${TIERS.map((x,j)=>{const op=tierOpen(st,j),cl=tierDone(st,x);return `<button class="bmd${j===BM.tier?" on":""}${x.k==="t"?" tr":""}" data-s="tier" data-id="${j}"${op?"":" disabled"}><span class="bmt"><b>${op?"":"🔒 "}${x.name}</b><em>${cl?"✓ クリア済み":op?"未クリア":"前の難易度をクリア"}</em></span></button>`}).join("")}</div>
  <div class="bmlb" style="--v:${stageLvOf(st,t)}"><i></i></div><h4>クリア報酬</h4>${stageRw(st,BM.tier)}
  <div class="orow stdg"><button class="obtn" data-a="fight">挑む</button><button class="obtn sub" data-a="stclose">戻る</button></div></div></div>`}
function stageOpen(i){BM.stage=i;BM.tier=tierDefault(STAGES[i]);chLoad(STAGES[i].chr);let o=$("stdt");if(!o){o=document.createElement("div");o.id="stdt";o.onclick=e=>{if(e.target===o)stageClose()}/* 周りの背景を押しても閉じる */;BMT.append(o)}o.innerHTML=stageDetail()}
function stageClose(){const o=$("stdt");if(o)o.remove()}
function tierPick(j){const st=STAGES[BM.stage];if(!tierOpen(st,j))return;BM.tier=j;const o=$("stdt");if(o)o.innerHTML=stageDetail()}
function stageFight(){stageClose();bmatGo()}
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("stdt"))stageClose()});
/* ソロの入口は1つ。中のタブ（ステージ／フリー対戦）で切り替え、最後に開いた方を覚える */
const soloTab=v=>{try{if(v)localStorage.setItem("bota_solotab",v);else return localStorage.getItem("bota_solotab")==="solo"?"solo":"stage"}catch(e){}return v||"stage"};
const bmTabs=()=>BM.mode==="solo"||BM.mode==="stage"?`<div class="bmtabs">${[["stage",`ステージ　${STAGES.reduce((a,s)=>a+stageCnt(s),0)}/${STAGES.length*TIERS.length}`],["solo","フリー対戦"]].map(([k,n])=>`<button class="bmtab${BM.mode===k?" on":""}" data-s="tab" data-id="${k}">${n}</button>`).join("")}</div>`:"";
/* 結果パネル */
function stageUi(){$("sresb").textContent=BM.st?"ステージ選択へ":"対戦設定へ";$("sresn").style.display="none";$("sresm").textContent="";$("srew").innerHTML=""}
function stageEnd(r){const st=BM.st;if(!st)return;
  stSay(r==="あなたの勝ち"?"lose":r==="CPUの勝ち"?"win":"even");let msg="引き分け…もう一度挑戦しよう";const rw=[];
  if(r==="あなたの勝ち"){const p=stageProg(),first=!p.cleared[st.key],j=TIERS.indexOf(st.tier),nx=TIERS[j+1];p.cleared[st.key]=1;try{localStorage.setItem(STAGE_KEY,JSON.stringify(p))}catch(e){}
    msg=`${st.name}【${st.tier.name}】クリア！`;
    if(first){COIN+=STAGE_COIN;coinSave();if(typeof tutKeep==="function")tutKeep(STAGE_COIN);setTimeout(()=>coinToast(STAGE_COIN),1500)/* 対戦終了の+10と重ならないようにずらす */;rw.push(`<span class="srw"><i class="coin">B</i>ボタコイン +${STAGE_COIN}</span>`)}
    const b=st.base;
    if(st.tier.k==="w"&&first){FRI[b.fr]=(FRI[b.fr]||0)+STAGE_FR_N;friSave();rw.push(`<span class="srw"><i class="stri">🖼</i>カード枠「${esc(FRD[b.fr].name)}」×${STAGE_FR_N}を獲得</span>`)}
    if(st.tier.k==="n"&&!BKO.includes(b.back)){BKO.push(b.back);bkoSave();rw.push(`<span class="srw">${bkHTML(b.back,"mini")}カード裏面「${esc(BKD[b.back].name)}」を獲得</span>`)}
    if(st.tier.k==="t"&&choAdd(st.chr))rw.push(`<span class="srw"><i class="stch" style="background-image:url(${chImg(st.chr)})"></i>キャラクター「${esc(st.who.name)}」が設定できるようになりました</span>`);
    if(st.tier.k==="s"&&first)rw.push(`<span class="srw"><i class="stch scb" style="background-image:url(${scnThumb(st.chr)})"></i>背景「${esc(b.name)}」を獲得！　設定で選べます</span>`);
    pickDraw(b,st.tier.k);setTimeout(pickShow,1400);
    if(nx&&tierOpen(st.base,j+1)){BM.tier=j+1;$("sresn").textContent=`次の難易度へ（${nx.name}）`;$("sresn").style.display=""}}
  else if(r==="CPUの勝ち")msg="惜しい…もう一度挑戦しよう";
  $("sresm").textContent=msg;$("srew").innerHTML=rw.join("")}
(()=>{const R=$("sres"),n=document.createElement("button"),m=document.createElement("div"),w=document.createElement("div");
  n.className="obtn";n.id="sresn";n.textContent="次の難易度へ";n.style.display="none";m.id="sresm";w.id="srew";R.prepend(n);R.append(m,w);
  n.onclick=()=>{const st=BM.st,k=TIERS.indexOf(st.tier)+1;if(!TIERS[k])return;R.classList.remove("on");BM.tier=k;BM.st=stageEnc(st.base,TIERS[k]);init()};
  /* テスト用：ステージの進行・所持カード・所持キャラを「全部開ける」「最初に戻す」（押すとページを読み込み直す） */
  const H=$("home"),mk=(id,t,f)=>{const b=document.createElement("button");b.id=id;b.className="gdbg";b.textContent=t;b.onclick=()=>{f();location.reload()};H.append(b)};
  mk("tstA","ステージ全解放（テスト）",()=>{try{const c={};STAGES.forEach(s=>TIERS.forEach(t=>c[s.id+":"+t.k]=1));localStorage.setItem(STAGE_KEY,JSON.stringify({cleared:c}));localStorage.setItem(OWN_K,JSON.stringify(POOL.map(c=>c.n)));localStorage.setItem(CHO_K,JSON.stringify(CHR.map(c=>c.k)));localStorage.setItem(BKO_K,JSON.stringify([...BKO,...STAGES.map(s=>s.back)]));const f={...FRI};STAGES.forEach(s=>f[s.fr]=Math.max(f[s.fr]||0,STAGE_FR_N));localStorage.setItem(FRI_K,JSON.stringify(f))}catch(e){}});
  mk("tstR","ステージ進行リセット（テスト）",()=>{try{[STAGE_KEY,OWN_K,CHO_K,PICK_K].forEach(k=>localStorage.removeItem(k));/* ショップで買った枠・裏面はそのまま、キャラ専用品と獲得したデッキだけ戻す */localStorage.setItem(BKO_K,JSON.stringify(BKO.filter(k=>k!=="std"&&!BK_EX.has(k))));const f={...FRI};FR_EX.forEach(k=>delete f[k]);localStorage.setItem(FRI_K,JSON.stringify(f));const k=DKS.filter(d=>!d.stg);if(k.length!==DKS.length){DKS=k.length?k:[dkNew("初期デッキ")];if(!DKS.some(d=>d.id===ACT))ACT=DKS[0].id;dkSave()}}catch(e){}});
})();

/* クリア報酬のカード選択。候補は選び終わるまで保存し、再読み込みしても残る */
const PICK_K="bota_pick_v1",SPK=document.createElement("div");SPK.id="spick";document.body.append(SPK);let PICKT=0;
const pickLoad=()=>{try{const a=JSON.parse(localStorage.getItem(PICK_K)||"[]");return Array.isArray(a)?a.map(p=>Array.isArray(p)?{n:p}:p)/* 旧形式は名前の配列 */.filter(p=>p&&Array.isArray(p.n)&&p.n.length&&p.n.every(n=>byN(n))):[]}catch(e){return[]}};
const pickSave=a=>{try{localStorage.setItem(PICK_K,JSON.stringify(a))}catch(e){}};
function pickDraw(st,k){const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const nm=k==="t"?mix([st.deck.main,...mix(st.deck.k).slice(0,2)]):mix(st.deck.k).slice(0,3);pickAdd(nm,st.back)}
function pickAdd(n,bk){pickSave([...pickLoad(),{n,bk}])}
/* チュートリアル中と成長演出中は出さず、終わってから出す */
function pickShow(){clearTimeout(PICKT);const q=pickLoad()[0];if(!q||SPK.classList.contains("on"))return;
  if(GRES.classList.contains("on")||typeof TUT!=="undefined"&&TUT.on){PICKT=setTimeout(pickShow,800);return}
  SPK.innerHTML=`<div class="spkw"><h3>カードを1枚選んでください</h3><p>持っているカードを選ぶと、成長レベルが1上がります</p><div class="spkr">${q.n.map(n=>{const c=byN(n),have=owned(n),lv=gst(n).lv;return `<div class="spkc hide${isMn(c)?" mn":""}" data-n="${esc(n)}" role="button" tabindex="0"><span class="spkf"><span class="spkfr">${ibHTML(c,c.p,false)}</span>${bkHTML(q.bk||"std","spkbk")}</span><b class="${have?"up":"new"}">${have?`Lv.${lv} → ${lv+1}`:"NEW"}</b></div>`}).join("")}</div></div>`;
  SPK.classList.remove("ready");SPK.classList.add("on");pickFit();fxScan();pickReveal()}
/* カードはマリガンと同じ大きさ。画面に収まらないときだけ縮める */
function pickFit(){SPK.style.setProperty("--pz",Math.max(.3,Math.min(1.15,(innerWidth-40)/(232*3+180),(innerHeight-200)/400)).toFixed(3))}
addEventListener("resize",pickFit);
/* 伏せて配り、1枚ずつ表に返す。メインカードは最後に、ためてから光と一緒に */
async function pickReveal(){/* 共通の sleep は対戦を打ち切ると戻らないので使わない */
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),L=[...SPK.querySelectorAll(".spkc")],calm=matchMedia("(prefers-reduced-motion: reduce)").matches,
  run=(e,k,ms,o)=>{const a=e.animate(k,{duration:ms,easing:"cubic-bezier(.3,.7,.3,1)",...o});return a.finished.then(()=>a,()=>a)};
  if(!calm){await Promise.all(L.map((e,i)=>run(e,[{opacity:0,translate:"0 60px"},{opacity:1,translate:"0 0"}],420,{delay:i*130,fill:"backwards"})));await wait(350)}
  for(const e of[...L.filter(e=>!e.classList.contains("mn")),...L.filter(e=>e.classList.contains("mn"))]){
    const mn=e.classList.contains("mn"),f=e.querySelector(".spkf");let half;
    if(!calm){if(mn){e.classList.add("chg");await wait(1100);e.classList.remove("chg")}
      half=await run(f,[{transform:"rotateY(0)"},{transform:"rotateY(90deg) scale(1.06)"}],mn?280:190,{easing:"ease-in",fill:"forwards"})}
    e.classList.remove("hide");e.classList.add("shown");
    if(mn&&!calm){e.insertAdjacentHTML("beforeend",Array.from({length:22},(_,i)=>`<i class="pksp" style="--a:${i*360/22|0}deg;--d:${150+Math.random()*130|0}px;--t:${(Math.random()*.18).toFixed(2)}s"></i>`).join(""));SPK.classList.add("flash")}
    if(!calm){half.cancel();/* 表の後光（CSSアニメ）は残す */await run(f,[{transform:"rotateY(-90deg) scale(1.06)"},{transform:`rotateY(0) scale(${mn?1.1:1.03})`,offset:.7},{transform:"rotateY(0) scale(1)"}],mn?620:330);await wait(mn?500:120)}}
  SPK.classList.add("ready")}
function pickTake(b){const a=pickLoad(),n=b.dataset.n;if(!SPK.classList.contains("ready")||!a[0]||!a[0].n.includes(n)||SPK.dataset.busy)return;SPK.dataset.busy="1";b.classList.add("sel");
  setTimeout(()=>{delete SPK.dataset.busy;SPK.classList.remove("on","ready","flash");SPK.innerHTML="";a.shift();pickSave(a);
    if(owned(n))lvUp(byN(n));else{ownAdd([n]);shopGet({t:"cd",id:n})}
    if(a.length)PICKT=setTimeout(pickShow,2400)},450)}
SPK.onclick=e=>{const b=e.target.closest(".spkc");if(b)pickTake(b)};
SPK.onkeydown=e=>{const b=e.target.closest(".spkc");if(b&&(e.key==="Enter"||e.key===" ")){e.preventDefault();pickTake(b)}};
addEventListener("load",()=>setTimeout(pickShow,900));
