/* ===== 盤面・手札エリアの背景（v0.38） =====
   キャラクターごとに1セット（盤面 stage／手札エリア hand／手札の装飾 deco＋一覧用 thumb）。キーは CHR と同じ。
   ・ステージ戦は、そのステージのキャラの背景。
   ・フリー対戦・オンラインは、設定画面で選んだ背景（PROF.bg。""＝標準）。自分の画面だけの見た目で、相手には送らない。
   ・所持は保存しない：そのキャラの「試練」クリア記録（11 の tierDone）がそのまま所持になる。
   背景を足すときは SCN に1件（キー＝そのステージの chr）。粒子の見た目は style.css の .scp-名前。 */
const SCN={
 fl:{stage:"img/sc-fl-stage-e30eb7.webp",hand:"img/sc-fl-hand-6e1510.webp",deco:"img/sc-fl-deco-868ac8.webp",thumb:"img/sc-fl-thumb-648998.webp",fx:[["petal",18],["gold",16]]},
 hd:{stage:"img/sc-hd-stage-1aeef5.webp",hand:"img/sc-hd-hand-a960fc.webp",deco:"img/sc-hd-deco-61b584.webp",thumb:"img/sc-hd-thumb-cdfe78.webp",fx:[["fog",5],["spore",22]]},
 br:{stage:"img/sc-br-stage-8aed58.webp",hand:"img/sc-br-hand-536e75.webp",deco:"img/sc-br-deco-fefc77.webp",thumb:"img/sc-br-thumb-16ea0a.webp",fx:[["dapple",7],["mote",20]]},
 mj:{stage:"img/sc-mj-stage-47ca44.webp",hand:"img/sc-mj-hand-1742c8.webp",deco:"img/sc-mj-deco-9347d1.webp",thumb:"img/sc-mj-thumb-fd0af5.webp",fx:[["bubble",22]]},
};
const SCN_STD="img/sc-std-thumb-b93301.webp";
const scnStage=k=>STAGES.find(s=>s.chr===k),
 scnHas=k=>{const s=SCN[k]&&scnStage(k);return !!s&&tierDone(s,TIERS.find(t=>t.k==="t"))},
 scnOwned=()=>Object.keys(SCN).filter(scnHas),
 scnName=k=>SCN[k]&&scnStage(k)?scnStage(k).name:"標準",
 scnThumb=k=>SCN[k]?SCN[k].thumb:SCN_STD,
 scnPick=()=>scnHas(PROF.bg)?PROF.bg:"",                       // 設定で選んでいる背景（未所持・不正な値は標準）
 scnCur=()=>BM.st&&!NET.on?(SCN[BM.st.chr]?BM.st.chr:""):scnPick();  // いまの対戦で使う背景
/* 粒子：1個＝<i>。位置・大きさ・速さは乱数。盤面を邪魔しないよう、多くは左右の端に寄せる */
function scnDots(fx){const r=(a,b)=>a+Math.random()*(b-a),side=()=>Math.random()<.5?r(0,20):r(80,98);
 return fx.map(([t,n])=>Array.from({length:n},(_,i)=>{
  const big=t==="fog"||t==="dapple",x=big?r(-15,85):i%5?side():r(20,80),y=t==="petal"?r(-12,45):t==="fog"?r(8,62):r(4,82),
   s=t==="fog"?r(380,640):t==="dapple"?r(150,320):t==="bubble"?r(10,30):t==="petal"?r(9,15):r(4,8),
   d=t==="fog"?r(34,56):t==="dapple"?r(9,17):t==="bubble"?r(15,27):t==="petal"?r(13,22):r(9,18);
  return `<i class="scp-${t}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${s|0}px;--d:${d.toFixed(1)}s;--t:-${r(0,d).toFixed(1)}s;--x:${r(-70,70)|0}px;--h:${r(0,360)|0}"></i>`}).join("")).join("")}
function scnApply(){const k=scnCur(),m=document.querySelector("main");let e=$("scn");
 m.classList.toggle("scn",!!k);
 if(!k){if(e)e.remove();return}
 if(e&&e.dataset.k===k)return;
 if(!e){e=document.createElement("div");e.id="scn";e.setAttribute("aria-hidden","true");m.prepend(e)}
 const c=SCN[k];e.dataset.k=k;
 e.innerHTML=`<div class="scn-top" style="background-image:url(${c.stage})"></div><div class="scn-hand" style="background-image:url(${c.hand})"></div><div class="scn-deco" style="background-image:url(${c.deco})"></div>${scnDots(c.fx)}`}
scnApply();
