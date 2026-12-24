/* ===== 盤面・手札エリアの背景（v0.38） =====
   キャラクターごとに1セット（盤面 stage／手札エリア hand／手札の装飾 deco＋一覧用 thumb）。キーは CHR と同じ。
   ・ステージ戦は、そのステージのキャラの背景。
   ・フリー対戦は、設定画面で選んだ背景（PROF.bg。""＝標準）。
   ・オンラインは、2人の設定からサーバーが1つ抽選して両者に出す（NET.bg。所持していない側にも出る）。
   ・所持は保存しない：そのキャラの「強い」クリア記録（11 の tierDone）がそのまま所持になる。
   背景を足すときは SCN に1件（キー＝そのステージの chr）。粒子の見た目は style.css の .scp-名前。 */
const SCN={
 fl:{stage:"img/sc-fl-stage-e30eb7.webp",hand:"img/sc-fl-hand-cf6317.webp",deco:"img/sc-fl-deco-0164cd.webp",thumb:"img/sc-fl-thumb-5af6a0.webp",up:"1.2vw",fx:[["petal",18],["gold",16]],sun:{rgb:"255,224,130",at:[[-6,2,30,.72],[1,34,24,.64],[10,14,18,.56],[72,0,30,.72],[80,30,24,.64],[68,16,18,.56],[36,6,28,.36],[44,30,22,.3]]}},
 hd:{stage:"img/sc-hd-stage-1aeef5.webp",hand:"img/sc-hd-hand-a960fc.webp",deco:"img/sc-hd-deco-b3bfd1.webp",thumb:"img/sc-hd-thumb-e2d7a6.webp",fx:[["fog",5],["spore",22]]},
 br:{stage:"img/sc-br-stage-8aed58.webp",hand:"img/sc-br-hand-536e75.webp",deco:"img/sc-br-deco-49523d.webp",thumb:"img/sc-br-thumb-48f013.webp",fx:[["mote",20]],sun:{rgb:"255,214,80",at:[[30,-4,26,.86],[47,-6,22,.92],[58,2,24,.81],[36,16,20,.68],[50,22,26,.73],[41,36,18,.57],[55,40,16,.52]]}},
 mj:{stage:"img/sc-mj-stage-47ca44.webp",hand:"img/sc-mj-hand-1742c8.webp",deco:"img/sc-mj-deco-b43392.webp",thumb:"img/sc-mj-thumb-d0480c.webp",iro:1,fx:[["bubble",22]]},
};
const SCN_STD="img/sc-std-thumb-b93301.webp";
const SCN_RND="rnd";
const scnStage=k=>STAGES.find(s=>s.chr===k),
 scnHas=k=>{const s=SCN[k]&&scnStage(k);return !!s&&tierDone(s,TIERS.find(t=>t.k==="s"))},
 scnOwned=()=>Object.keys(SCN).filter(scnHas),
 scnName=k=>k===SCN_RND?"ランダム":SCN[k]&&scnStage(k)?scnStage(k).name:"標準",
 scnThumb=k=>SCN[k]?SCN[k].thumb:SCN_STD,
 scnPick=()=>PROF.bg===SCN_RND&&scnOwned().length?SCN_RND:scnHas(PROF.bg)?PROF.bg:"",  // 設定の選択（未所持・不正な値は標準）
 scnMine=()=>scnPick()===SCN_RND?scnOwned():scnPick()?[scnPick()]:[],  // オンラインの抽選に出す候補（標準は出さない）
 scnCur=()=>NET.on&&typeof NET.bg==="string"?(SCN[NET.bg]?NET.bg:""):BM.st&&!NET.on?(SCN[BM.st.chr]?BM.st.chr:""):scnPick()===SCN_RND?scnDrawn:scnPick();  // いまの対戦で使う背景
/* ランダム：対戦を始めるたびに「標準＋所持ぶん」から引く。直前と同じものは続けない */
let scnDrawn="";
function scnDraw(){const l=["",...scnOwned()].filter(k=>k!==scnDrawn);scnDrawn=l[Math.random()*l.length|0]||""}
/* 設定画面の見本。ランダムは「？」の札 */
const SCN_Q="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd8b4"/><stop offset="1" stop-color="#3f8f72"/></linearGradient></defs><rect width="160" height="90" fill="url(#g)"/><text x="80" y="66" text-anchor="middle" font-family="serif" font-size="56" font-weight="700" fill="#fff">？</text></svg>');
const scnLook=k=>`background-image:url('${k===SCN_RND?SCN_Q:scnThumb(k)}')`;
/* 木漏れ日：不規則な半透明の光。位置は指定、揺れの速さと開始位置は乱数 */
function scnSun(sun){if(!sun)return "";const r=(a,b)=>a+Math.random()*(b-a);
 return sun.at.map(([x,y,w,a],i)=>{const d=r(8,15);return `<i class="scp-sun${i%3}" style="left:${x}%;top:${y}%;--w:${w}vw;--sa:${a};--c:${sun.rgb};--d:${d.toFixed(1)}s;--t:-${r(0,d).toFixed(1)}s"></i>`}).join("")}
/* 粒子：1個＝<i>。位置・大きさ・速さは乱数。盤面を邪魔しないよう、多くは左右の端に寄せる */
function scnDots(fx){const r=(a,b)=>a+Math.random()*(b-a),side=()=>Math.random()<.5?r(0,20):r(80,98);
 return fx.map(([t,n])=>Array.from({length:n},(_,i)=>{
  const x=t==="fog"?r(-15,85):t==="spore"?(i%11===10?r(30,70):i%2?r(0,22):r(77,97)):i%5?side():r(20,80),y=t==="petal"?r(-12,45):t==="fog"?r(8,62):r(4,82),
   s=t==="fog"?r(380,640):t==="bubble"?r(10,30):t==="petal"?r(9,15):r(4,8),
   d=t==="fog"?r(34,56):t==="bubble"?r(15,27):t==="petal"?r(13,22):r(9,18);
  return `<i class="scp-${t}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${s|0}px;--d:${d.toFixed(1)}s;--t:-${r(0,d).toFixed(1)}s;--x:${r(-70,70)|0}px;--h:${r(0,360)|0}"></i>`}).join("")).join("")}
function scnApply(){scnDraw();const k=scnCur(),m=document.querySelector("main");let e=$("scn");
 m.classList.toggle("scn",!!k);
 if(!k){if(e)e.remove();return}
 if(e&&e.dataset.k===k)return;
 if(!e){e=document.createElement("div");e.id="scn";e.setAttribute("aria-hidden","true");m.prepend(e)}
 const c=SCN[k];e.dataset.k=k;
 e.innerHTML=`<div class="scn-top" style="background-image:url(${c.stage}),url(${c.stage});--up:${c.up||"0px"}"></div><div class="scn-hand" style="background-image:url(${c.hand})"></div><div class="scn-deco" style="background-image:url(${c.deco})"></div>${c.iro?`<span class="scn-iro a"></span><span class="scn-iro b"></span>`:""}${scnSun(c.sun)}${scnDots(c.fx)}`}
scnApply();
