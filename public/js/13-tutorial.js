/* ===== チュートリアル（クリック誘導） =====
   流れ：あいさつ → カード一覧 → 成長（コイン100枚・たんぽぽLv10・固有エフェクト装着）→ バトル → ホームでおわかれ
   仕組み：
   ・画面全体を #tut が覆う。誘導する場所だけ穴（スポットライト）を開け、ほかは暗くして、穴以外のクリックは受け付けない。
   ・誘導は T.say（タップで進む説明）／T.click（指定した場所を押すまで待つ）／T.drag（カードを指定マスへドラッグ）。
   ・バトル中は 02-battle.js の tutEv(名前) から通知を受け、初めての出来事（衝突・効果・判定・得点…）で止めて説明する。
   ・キャラクター画像：img/tutorial-char.webp（表情違い：tutorial-char-smile.webp / -wow.webp / -think.webp）を置くと自動で使う。無ければ仮のキャラを表示。 */
const TUTC={name:"ガイド",img:"img/tutorial-char",win:3,lv:.12,gift:100,cps:28};
const TUT_K="bota_tut_v1",TUT_BAK="bota_tut_bak",TUT_ABORT={tut:"abort"};
const TUT={on:false,ab:false,mode:"free",tg:null,allow:[],done:null,pad:8,cur:{},pend:new Set(),seen:{},pr:{},el:{}};
const tutNew=()=>!localStorage.getItem(TUT_K)&&!Object.keys(localStorage).some(k=>/^(bota|botagraphy|cpuLv)/.test(k));

/* ---- 待ち合わせ（スキップで全部ほどく） ---- */
const tw=setup=>new Promise((res,rej)=>{let cl=null;const fin=()=>{TUT.pend.delete(h);if(cl)cl()},h=e=>{fin();rej(e)};TUT.pend.add(h);cl=setup(v=>{fin();res(v)})||null});
const tsleep=ms=>tw(r=>{const i=setTimeout(r,ms);return()=>clearTimeout(i)});
const until=fn=>tw(r=>{const i=setInterval(()=>{try{if(fn())r(true)}catch(e){}},60);return()=>clearInterval(i)});
const q1=s=>typeof s==="string"?document.querySelector(s):s;

/* ---- 穴（スポットライト）の位置 ---- */
function rectOf(t){if(typeof t==="function")t=t();if(!t)return null;const L=Array.isArray(t)?t:[t];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,rad=0,n=0;
  for(let a of L){a=q1(a);if(!a)continue;let r;if(a.getBoundingClientRect){r=a.getBoundingClientRect();if(r.width<1&&r.height<1)continue;rad=Math.max(rad,parseFloat(getComputedStyle(a).borderTopLeftRadius)||0)}else r={left:a.x,top:a.y,right:a.x+a.w,bottom:a.y+a.h};
    x0=Math.min(x0,r.left);y0=Math.min(y0,r.top);x1=Math.max(x1,r.right);y1=Math.max(y1,r.bottom);n++}
  return n?{x:x0,y:y0,w:x1-x0,h:y1-y0,rad}:null}
const hit=(list,t)=>list.some(a=>typeof a==="function"?a(t):typeof a==="string"?!!t.closest(a):!!(a&&a.contains&&a.contains(t)));

/* ---- DOM ---- */
const TUT_PH=`<svg class="tt-ph" viewBox="0 0 160 190" aria-hidden="true"><defs><linearGradient id="tpb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef6"/><stop offset="1" stop-color="#dcf1cf"/></linearGradient><linearGradient id="tpl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3fa86f"/><stop offset="1" stop-color="#a9e6bb"/></linearGradient><radialGradient id="tpc"><stop offset="0" stop-color="#ffa9c8"/><stop offset="1" stop-color="#ffa9c800"/></radialGradient><radialGradient id="tpf"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f4b13c"/></radialGradient></defs>
<ellipse cx="80" cy="176" rx="46" ry="8" fill="#0a3a2a22"/><path d="M80 66 C80 50 77 40 80 24" stroke="url(#tpl)" stroke-width="5" fill="none" stroke-linecap="round"/>
<path class="tt-lf a" d="M80 40 C58 40 44 28 42 12 C64 10 78 22 80 40Z" fill="url(#tpl)"/><path class="tt-lf b" d="M80 32 C100 32 114 22 116 6 C94 4 82 16 80 32Z" fill="url(#tpl)"/><circle cx="80" cy="22" r="6" fill="url(#tpf)"/>
<ellipse cx="80" cy="122" rx="56" ry="52" fill="url(#tpb)" stroke="#b9e2c5" stroke-width="3"/><circle cx="46" cy="136" r="13" fill="url(#tpc)"/><circle cx="114" cy="136" r="13" fill="url(#tpc)"/>
<g class="ex-n"><ellipse cx="62" cy="120" rx="6" ry="8.5" fill="#2b4a3a"/><ellipse cx="98" cy="120" rx="6" ry="8.5" fill="#2b4a3a"/><circle cx="64" cy="116" r="2.4" fill="#fff"/><circle cx="100" cy="116" r="2.4" fill="#fff"/><path d="M71 141 Q80 150 89 141" stroke="#2b4a3a" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>
<g class="ex-s"><path d="M54 123 Q62 110 70 123" stroke="#2b4a3a" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M90 123 Q98 110 106 123" stroke="#2b4a3a" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M68 138 Q80 156 92 138Z" fill="#e8667f" stroke="#2b4a3a" stroke-width="3" stroke-linejoin="round"/></g>
<g class="ex-w"><ellipse cx="62" cy="118" rx="8" ry="10.5" fill="#2b4a3a"/><ellipse cx="98" cy="118" rx="8" ry="10.5" fill="#2b4a3a"/><circle cx="65" cy="113" r="3.2" fill="#fff"/><circle cx="101" cy="113" r="3.2" fill="#fff"/><ellipse cx="80" cy="145" rx="6" ry="8" fill="#e8667f" stroke="#2b4a3a" stroke-width="3"/></g>
<g class="ex-t"><ellipse cx="62" cy="120" rx="6" ry="8" fill="#2b4a3a"/><ellipse cx="98" cy="120" rx="6" ry="8" fill="#2b4a3a"/><circle cx="64" cy="117" r="2.2" fill="#fff"/><circle cx="100" cy="117" r="2.2" fill="#fff"/><path d="M72 144 Q80 139 88 144" stroke="#2b4a3a" stroke-width="3.5" fill="none" stroke-linecap="round"/></g></svg>`;
function tutBuild(){if(TUT.el.root)return;const r=document.createElement("div");r.id="tut";r.dataset.mode="free";
  r.innerHTML=`<div class="tt-dim"></div><i class="tt-glow"></i><i class="tt-ring"></i><div class="tt-bl t"></div><div class="tt-bl b"></div><div class="tt-bl l"></div><div class="tt-bl r"></div><div class="tt-bl c"></div><i class="tt-fg">👆</i>
<div class="tt-box off"><div class="tt-ch" data-ex="normal"><img class="tt-im" alt="" hidden>${TUT_PH}</div><div class="tt-bub"><b class="tt-nm"></b><p class="tt-tx"></p><i class="tt-nx">▼</i></div></div>
<button class="tt-skip" type="button">スキップ ⏭</button><div class="tt-cf" hidden><p>チュートリアルをスキップしますか？</p><div><button type="button" data-k="no">つづける</button><button type="button" data-k="yes" class="sub">スキップ</button></div></div>`;
  document.body.appendChild(r);const E=TUT.el;E.root=r;["dim","glow","ring","fg","box","ch","im","bub","nm","tx","nx","skip","cf"].forEach(k=>E[k]=r.querySelector(".tt-"+k));E.bl=[...r.querySelectorAll(".tt-bl")];E.nm.textContent=TUTC.name;
  E.skip.onclick=()=>{E.cf.hidden=false;TUT.paused=1};E.cf.onclick=e=>{const b=e.target.closest("button");if(!b)return;E.cf.hidden=true;TUT.paused=0;if(b.dataset.k==="yes")tutAbort()};
  E.box.addEventListener("click",()=>{if(TUT.mode==="free")hideBox()});addEventListener("resize",()=>TUT.on&&place())}

/* ---- キャラクター（画像があれば画像、無ければ仮キャラ） ---- */
const chProbe=s=>new Promise(r=>{if(TUT.pr[s]!==undefined)return r(TUT.pr[s]);const i=new Image();i.onload=()=>r(TUT.pr[s]=true);i.onerror=()=>r(TUT.pr[s]=false);i.src=s});
async function chFace(ex){const E=TUT.el;E.ch.dataset.ex=ex;for(const s of[`${TUTC.img}-${ex}.webp`,`${TUTC.img}.webp`])if(await chProbe(s)){E.im.src=s;E.im.hidden=false;E.ch.classList.add("img");return}E.im.hidden=true;E.ch.classList.remove("img")}

/* ---- 吹き出し（1文字ずつ表示。タップで全文／次へ） ---- */
function setText(html,ex){const E=TUT.el,p=E.tx;p.innerHTML=html;const sp=[];
  const walk=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();for(const ch of c.nodeValue){const s=document.createElement("span");s.className="c";s.textContent=ch;f.appendChild(s);sp.push(s)}c.replaceWith(f)}else walk(c)});walk(p);
  TUT.sp=sp;TUT.ti=0;TUT.typing=true;E.root.classList.remove("rdy");E.ch.classList.add("talk");clearInterval(TUT.tm);
  TUT.tm=setInterval(()=>{const s=sp[TUT.ti++];if(s)s.classList.add("v");if(TUT.ti>=sp.length)finType()},TUTC.cps);E.box.classList.remove("off");chFace(ex||"normal")}
function finType(){clearInterval(TUT.tm);(TUT.sp||[]).forEach(s=>s.classList.add("v"));TUT.typing=false;TUT.el.ch.classList.remove("talk");TUT.el.root.classList.add("rdy")}
const hideBox=()=>{TUT.el.box.classList.add("off");clearInterval(TUT.tm);TUT.typing=false};
function advance(){if(TUT.typing){finType();return}if(TUT.adv){const a=TUT.adv;TUT.adv=null;a()}}
/* 吹き出しの置き場所：穴と重ならない隅を選ぶ（at で指定も可：bl/br/tl/tr） */
function place(){const E=TUT.el,b=E.box;if(!b)return;const at=TUT.at;b.classList.remove("hint");if(TUT.hint)b.classList.add("hint");
  const W=innerWidth,H=innerHeight,m=16,r=b.getBoundingClientRect(),w=r.width,h=r.height,C={bl:[m,H-h-m],br:[W-w-m,H-h-m],tl:[m,m+100],tr:[W-w-m,m+100],mr:[W-w-m,(H-h)/2-30],ml:[m,(H-h)/2-30]};
  let k=C[at]?at:null;if(!k){const t=rectOf(TUT.tg);let best=1e18;for(const c of(TUT.bt?["mr","ml","bl","br","tl","tr"]:["bl","br","tl","tr","mr","ml"])){const[x,y]=C[c];let o=0;if(t){const ox=Math.max(0,Math.min(x+w,t.x+t.w+TUT.pad)-Math.max(x,t.x-TUT.pad)),oy=Math.max(0,Math.min(y+h,t.y+t.h+TUT.pad)-Math.max(y,t.y-TUT.pad));o=ox*oy}if(o<best-1){best=o;k=c}}}
  b.style.left=C[k][0]+"px";b.style.top=C[k][1]+"px";b.classList.toggle("rt",k[1]==="r")}

/* ---- 1ステップの設定 ---- */
/* 押してよい場所：文字列＝セレクタ／関数＝要素を返す（その要素の中を許可）／要素。allow に boolean を返す関数を渡したいときは { pred } で包む */
const allowOf=a=>[].concat(a||[]).map(x=>typeof x==="function"&&!x.pred?(t=>{const e=q1(x());return!!(e&&e.contains&&e.contains(t))}):x);
function setStep(o){const E=TUT.el;TUT.mode=o.mode;TUT.tg=o.tg||null;TUT.at=o.at;TUT.allow=allowOf(o.allow||o.tg);TUT.done=allowOf(o.done||o.allow||o.tg);TUT.pad=o.pad==null?8:o.pad;TUT.swallow=!!o.swallow;TUT.zone=o.zone||null;TUT.fgp=o.fg||null;TUT.hint=!!o.hint;
  E.root.dataset.mode=o.mode;E.root.classList.toggle("nd",o.dim===false);
  if(o.text!=null){setText(o.text,o.ex);if(o.mode==="click")E.root.classList.remove("rdy")}else if(o.hide!==false&&!o.keep)hideBox();
  if(o.text!=null||o.hide)requestAnimationFrame(()=>place())}
/* 説明（タップで次へ）。tg を指定するとその場所を明るく見せる（押せない） */
/* 説明は「一文ずつ」見せる：。！？で区切る（「」『』（）の中では区切らない）。3文字以下の短い感嘆（「見て！」など）だけは次の文にくっつける */
function sents(t){const A=[...String(t)],out=[],OP="「『（(",CL="」』）)",EN="。！？!?",TL="。！？!?…♪〜~";let cur="",d=0;
  for(let i=0;i<A.length;i++){const c=A[i];cur+=c;if(OP.includes(c))d++;else if(CL.includes(c))d=Math.max(0,d-1);
    if(d===0&&EN.includes(c)){while(i+1<A.length&&TL.includes(A[i+1]))cur+=A[++i];out.push(cur);cur=""}}
  if(cur.trim())out.push(cur);
  const r=[];let carry="";out.forEach((x,i)=>{const y=carry+x;if(y.replace(/[。！？!?…♪〜~\s]/g,"").length<=3&&i<out.length-1){carry=y;return}carry="";r.push(y)});if(carry)r.push(carry);return r.length?r:[String(t)]}
async function say(t,o){for(const s0 of[].concat(t))for(const s of sents(s0)){setStep({...o,mode:"talk",text:s});await tw(r=>{TUT.adv=r})}}
/* 指定した場所を押すまで待つ。それ以外のクリックは受け付けない */
async function click(tg,text,o){o=o||{};
  /* 文章が複数文なら、最後の一文だけを「押してね」の指示にして、前の文は説明（タップで次へ）として先に見せる */
  const ss=text!=null?sents(text):[],last=ss.length?ss.pop():text;
  if(ss.length)await say(ss,{tg,ex:o.ex,pad:o.pad,at:o.at,dim:o.dim});
  setStep({...o,mode:"click",tg,text:last});
  await tw(r=>{TUT.onDone=r;if(o.until){const i=setInterval(()=>{try{if(o.until())r()}catch(e){}},60);return()=>{clearInterval(i);TUT.onDone=null}}return()=>{TUT.onDone=null}});
  setStep(o.after==="free"?{mode:"free",hide:true}:{mode:"lock",dim:false,hide:true})}
/* カードを指定マスへドラッグ（持ち上げる前はカード、持ち上げたらマス を光らせる） */
async function drag(k,cell,text,o){const ss=text!=null?sents(text):[],last=ss.length?ss.pop():text;if(ss.length)await say(ss,{ex:(o||{}).ex});const cs=`#hand [data-h="${k}"]`,ts=`#board [data-i="${cell}"]`,dn=()=>typeof DR!=="undefined"&&DR&&DR.on;
  setStep({...o,mode:"click",tg:()=>q1(dn()?ts:cs),allow:(()=>{const f=t=>dn()?!!t.closest(ts):!!t.closest(cs);f.pred=1;return f})(),text:last,fg:{a:()=>q1(cs),b:()=>q1(ts),idle:()=>!dn()}});
  await until(()=>S.st.some(s=>s.cell===cell));setStep({mode:"lock",dim:false,hide:true})}

/* ---- 入力ゲート：穴以外のクリック・押下を握りつぶす（pointerup/move は通す＝ドラッグの後始末のため） ---- */
const GATE=["click","dblclick","mousedown","pointerdown","touchstart","contextmenu","auxclick"];
function gate(e){if(!TUT.on)return;const t=e.target&&e.target.closest?e.target:document.body;if(t.closest(".tt-skip,.tt-cf"))return;if(TUT.paused){e.stopImmediatePropagation();e.preventDefault();return}
  const m=TUT.mode;if(m==="free")return;
  if(m==="click"&&hit(TUT.allow,t)){if(e.type==="click"&&TUT.onDone&&hit(TUT.done,t)){const f=TUT.onDone;TUT.onDone=null;setTimeout(f,0);if(TUT.swallow){e.stopImmediatePropagation();e.preventDefault()}}return}
  e.stopImmediatePropagation();e.preventDefault();
  /* 斜めに傾いたタイルなど：光っている範囲内のクリックは、その場所を押したことにする */
  if(m==="click"&&TUT.zone&&e.type==="click"){const c=TUT.cur;if(e.clientX>=c.x&&e.clientX<=c.x+c.w&&e.clientY>=c.y&&e.clientY<=c.y+c.h){const z=q1(TUT.zone);if(z)z.click();return}}
  if(e.type==="click"||e.type==="pointerdown"){if(m==="talk"&&e.type==="click")advance();else if(m==="click")nudge()}}
GATE.forEach(t=>addEventListener(t,gate,true));
addEventListener("keydown",e=>{if(!TUT.on||TUT.mode==="free"||e.ctrlKey||e.metaKey||e.altKey)return;if(/^F\d/.test(e.key))return;
  if(TUT.mode==="talk"&&/^(Enter| |ArrowRight)$/.test(e.key))advance();e.stopImmediatePropagation();e.preventDefault()},true);
/* 長押しでデッキに入れる処理を止める（カード一覧のクリック誘導用） */
addEventListener("pointerdown",()=>{if(TUT.on&&typeof LP!=="undefined")clearTimeout(LP)});
function nudge(){const E=TUT.el;[E.ring,E.box].forEach(e=>{e.classList.remove("nd");void e.offsetWidth;e.classList.add("nd")})}

/* ---- 毎フレーム：穴・枠・ブロッカー・指の位置を更新 ---- */
function loop(){if(!TUT.on)return;TUT.raf=requestAnimationFrame(loop);const E=TUT.el,m=TUT.mode;
  if(m==="free"){E.fg.style.display="none";return}
  const r=rectOf(TUT.tg),P=TUT.pad,c=TUT.cur,W=innerWidth,H=innerHeight;
  const g=r?{x:r.x-P,y:r.y-P,w:r.w+2*P,h:r.h+2*P,rad:Math.max(12,Math.min(44,r.rad+P))}:{x:W/2,y:H/2,w:0,h:0,rad:0};
  const now=performance.now(),dt=Math.min(.25,(now-(TUT.t||now))/1000);TUT.t=now;
  if(!c.i){Object.assign(c,g,{i:1})}else{const k=1-Math.exp(-dt*16);["x","y","w","h","rad"].forEach(f=>{c[f]+=(g[f]-c[f])*k;if(Math.abs(g[f]-c[f])<.4)c[f]=g[f]})}
  const px=n=>n.toFixed(1)+"px",rc=`left:${px(c.x)};top:${px(c.y)};width:${px(c.w)};height:${px(c.h)};border-radius:${px(c.rad)}`;
  E.dim.style.cssText=rc;E.glow.style.cssText=rc;E.ring.style.cssText=rc;const vis=r?"":"display:none";E.glow.style.cssText+=";"+vis;E.ring.style.cssText+=";"+vis;
  const x=c.x,y=c.y,w=c.w,h=c.h,B=E.bl;
  B[0].style.cssText=`left:0;top:0;width:100vw;height:${px(Math.max(0,y))}`;B[1].style.cssText=`left:0;top:${px(y+h)};width:100vw;height:${px(Math.max(0,H-y-h))}`;
  B[2].style.cssText=`left:0;top:${px(y)};width:${px(Math.max(0,x))};height:${px(h)}`;B[3].style.cssText=`left:${px(x+w)};top:${px(y)};width:${px(Math.max(0,W-x-w))};height:${px(h)}`;
  B[4].style.cssText=`left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};display:${m==="click"||m==="talk"?"none":"block"}`;
  /* 指：クリックは穴の下で上下／ドラッグはカード→マスをなぞる */
  const f=TUT.fgp;let fx=0,fy=0,show=false;
  if(m==="click"&&r){show=true;if(f){const a=rectOf(f.a),b=rectOf(f.b);if(!f.idle()||!a||!b)show=false;else{const t=(performance.now()%1900)/1900,e=t<.15?0:t>.85?1:(t-.15)/.7,s=e*e*(3-2*e);fx=a.x+a.w/2+(b.x+b.w/2-a.x-a.w/2)*s;fy=a.y+a.h/2+(b.y+b.h/2-a.y-a.h/2)*s+10}}else{fx=c.x+c.w/2;fy=c.y+c.h-6;if(fy>H-70){fy=c.y+6;E.fg.classList.add("up")}else E.fg.classList.remove("up")}}
  E.fg.style.display=show?"block":"none";if(show)E.fg.style.transform=`translate(${px(fx-14)},${px(fy)})`;
  E.glow.style.display=E.ring.style.display=(r&&(m==="click"||m==="talk"))?"":"none"}

/* ---- 開始・終了 ---- */
async function tutStart(){if(TUT.on)return;const sandbox=!tutNew();TUT.on=true;TUT.ab=false;TUT.sandbox=sandbox;TUT.seen={};TUT.pend.clear();TUT.bt=0;TUT.clash=null;TUT.turnBusy=0;TUT.cur={};TUT.o={};
  tutBuild();document.body.classList.add("tut");
  TUT.snap={coin:COIN,gr:JSON.stringify(GR),bm:{...BM},win:$("win").value};
  /* 2回目以降（テスト）は、終わったらコインと成長を元に戻す。途中で閉じても次回の起動で戻す */
  if(sandbox){try{localStorage.setItem(TUT_BAK,JSON.stringify({coin:COIN,gr:GR}))}catch(e){}COIN=0;coinSave()}
  try{localStorage.setItem(TUT_K,"1")}catch(e){}
  GR.cards["たんぽぽ"]={lv:0,own:[],eq:[],fo:[],fr:null};gsave();try{fxScan()}catch(e){}
  closeAll();homeOpen();const E=TUT.el;E.root.classList.add("on");E.root.dataset.mode="lock";E.cf.hidden=true;TUT.paused=0;setStep({mode:"lock",dim:true,hide:true});TUT.raf=requestAnimationFrame(loop);
  try{await sHome();await sCards();await sGrow();await sBack();await sBattle();await sBye()}catch(e){if(e!==TUT_ABORT)console.error(e)}
  tutEnd()}
function tutAbort(){if(!TUT.on||TUT.ab)return;TUT.ab=true;[...TUT.pend].forEach(h=>h(TUT_ABORT))}
function closeAll(){["dkdt","hmdt","bdt","cust","gres","dkb","bset","bmat","pset","shop","onl","sres","shcf","bkp"].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.remove("on")});const mg=$("mg"),vs=$("vs");if(mg)mg.remove();if(vs)vs.remove()}
function tutEnd(){TUT.on=false;window.TUTH=null;cancelAnimationFrame(TUT.raf);clearInterval(TUT.tm);const o=TUT.o||{};
  if(o.vs)window.vsScreen=o.vs;if(o.cpu)window.cpu=o.cpu;if(o.gup)window.gup=o.gup;
  if(TUT.bt&&S){S.halt=1;S.pk=null}
  if(TUT.sandbox){try{const s=TUT.snap;COIN=s.coin;coinSave();GR=JSON.parse(s.gr);gsave();localStorage.removeItem(TUT_BAK)}catch(e){}}
  try{Object.assign(BM,TUT.snap.bm);$("win").value=TUT.snap.win}catch(e){}
  document.body.classList.remove("tut");TUT.el.root.classList.remove("on");closeAll();const R=$("res");R.className="";R.dataset.k="";["info","finfo","pp"].forEach(i=>$(i).classList.remove("on"));
  homeOpen();homeRender();try{fxScan()}catch(e){}coinShow()}
/* 途中で閉じられたテストの後始末（コインと成長を元に戻す） */
(()=>{try{const b=JSON.parse(localStorage.getItem(TUT_BAK)||"null");if(!b)return;COIN=b.coin|0;coinSave();GR=b.gr&&typeof b.gr==="object"?b.gr:{items:0,cards:{}};gsave();localStorage.removeItem(TUT_BAK)}catch(e){try{localStorage.removeItem(TUT_BAK)}catch(_){}}})();

/* =====================  シナリオ  ===================== */
/* ① あいさつ（ホーム） */
async function sHome(){
  await tsleep(500);
  await say(["はじめまして！ボタグラフィへようこそ♪","ここは、植物のカードを育てて、ガーデンバトルで遊ぶゲームだよ。","これから、遊び方をいっしょに体験してみよう！"],{ex:"smile"});
  await say("ここが「ホーム」。右上の数字は、あなたが持っている「ボタコイン」だよ。カードを育てるときに使うんだ。",{tg:"#hcoin"});
  await click("#hbD","まずは「Cards」を押して、持っているカードを見に行こう！",{ex:"smile",pad:-26,zone:"#hbD"})}
/* ② カード一覧 */
async function sCards(){
  await until(()=>$("dkb").classList.contains("on"));const sr=$("dksearch");if(sr&&sr.value){sr.value="";dkRender()}await tsleep(600);
  await say("ここが「カード一覧」。ゲームに登場する、いろんな植物のカードが並んでいるよ。",{tg:"#dkg",ex:"smile"});
  await say("左側は、あなたのデッキ。12種類を2枚ずつとメインカード1枚の計25枚そろえて、バトルで使うんだ。今回は用意したデッキを使うから、おまかせで大丈夫！",{tg:"#dkl"});
  const card=()=>document.querySelector('#dkg .dkc[data-n="たんぽぽ"]');const c0=card();if(c0)c0.scrollIntoView({block:"center",behavior:"instant"});await tsleep(250);
  await click(card,"それじゃあ「たんぽぽ」をクリックして、くわしく見てみよう！");
  await until(()=>$("dkdt").classList.contains("on"));await tsleep(900);
  await say("これが「たんぽぽ」のカード。植物のイラストが描かれた、1枚のカードだよ。",{tg:"#dkdt .dcard",pad:14,ex:"smile"});
  await say("右側では、「コスト」はカードを置くのに必要なマナ、「パワー」はカードの強さだよ。効果もここで確認できるんだ。",{tg:"#dkdt .rd-sheet"});
  await click("#dkdt .rd-gr","カードは「成長」させることができるよ！「成長」ボタンを押してみよう！",{ex:"smile"})}
/* ③ 成長（コイン100枚 → たんぽぽLv10 → 固有エフェクト装着） */
async function sGrow(){
  await until(()=>CUST.classList.contains("on"));await tsleep(1100);const c=byN("たんぽぽ"),grow='#cust .rg-btn[data-c="grow"]';
  await say("ここが「成長」画面。ボタコインを使って、カードのレベルを上げられるよ。",{tg:"#cust .rg-mid",ex:"smile"});
  await say("レベルが上がるたびに、カードを飾る「エフェクト」がひとつ手に入るんだ。",{tg:"#cust .rg-li"});
  await say("でも、いまはボタコインが0枚…。そこで！今回は特別に、ボタコインを"+TUTC.gift+"枚プレゼントするね！",{tg:"#cust .rg-coin",ex:"wow"});
  COIN+=TUTC.gift;coinSave();coinToast(TUTC.gift);custLeft();await tsleep(500);
  await say("レベルアップには、1レベルにつきボタコイン10枚が必要だよ。さっそく「成長」を押してみよう！",{tg:"#cust .rg-coin"});
  await click(grow,"「成長」を押してみてね！",{ex:"smile"});
  await tutLevelPop("レベルアップ！新しいエフェクトが手に入ったよ！");
  /* 2〜9レベルは、演出を省いてまとめて成長 */
  await say("同じように10回押せばレベル10。でもちょっと大変だから、今回は特別に、まとめて成長させちゃうね！",{tg:"#cust .rg-pi",ex:"wow"});
  setStep({mode:"lock",tg:"#cust .rg-pi",hide:true});await tsleep(300);
  {const og=window.gup;TUT.o.gup=og;window.gup=()=>{};try{while(gst(c.n).lv<9&&COIN>=GNEED){growCard(c);RGPEND=null;custLeft();const n=CUST.querySelector(".rg-num");if(n){n.classList.remove("lvp");void n.offsetWidth;n.classList.add("lvp")}await tsleep(300)}}finally{window.gup=og}CNEW=null;custList();custLeft()}
  await say("レベル9まで一気に上がったよ！あと1回、「成長」を押してみて！",{tg:"#cust .rg-pi",ex:"smile"});
  await click(grow,"次はレベル10。「成長」を押そう！");
  await tutLevelPop("レベル10！10の倍数のレベルでは、そのカードだけの特別なエフェクトがもらえるよ。「たんぽぽの綿毛」をゲット！",true);
  /* 固有エフェクトを装着 */
  const row='#cust .crow[data-id="tanpopo_fluff"]';await until(()=>q1(row));q1(row).scrollIntoView({block:"nearest",behavior:"instant"});await tsleep(250);
  await click(row,"もらったエフェクトは、クリックで装着できるよ。「たんぽぽの綿毛」を選んでみよう！",{ex:"smile"});
  await until(()=>gst("たんぽぽ").eq.includes("tanpopo_fluff"));await tsleep(500);
  await tsleep(600);
  await say("見て！「たんぽぽ」に、ふわふわ綿毛のエフェクトがついたよ♪",{tg:"#cust .rg-stage .dcard,#cust .rg-stage .dkw",pad:16,ex:"wow"});
  await say("装着中のエフェクトは、カードの下に表示されるよ。手札やバトルの盤面でも、綿毛が舞うんだ。",{tg:"#cust .rg-dock",ex:"smile"});
  await click('#cust [data-c="close"]',"「戻る」を押して、もとの画面に戻ろう！")}
/* レベルアップ演出を見せて、OKを押してもらう */
async function tutLevelPop(text,uniq){await until(()=>GRES.classList.contains("on"));
  await say(text,{tg:"#gres .gu-box",ex:"wow"});
  await until(()=>GRES.dataset.rdy==="1");await click("#gres .gu-ok","「OK」を押して閉じよう！");await until(()=>!GRES.classList.contains("on"));await tsleep(400)}
/* ④ ホームへ戻る */
async function sBack(){
  await until(()=>!CUST.classList.contains("on"));$("dkdt").classList.remove("on");await tsleep(300);
  await click("#dkbk","「戻る」を押して、ホームに戻ろう！");await until(()=>$("home").classList.contains("on"));try{homeRender()}catch(e){}await tsleep(500)}
/* ⑤ バトル（ホーム → バトル設定 → 対戦） */
async function sBattle(){
  await say("つぎは、いよいよバトル！ホームの「Battle」から始めるよ。",{ex:"smile"});
  await click("#hbB","「Battle」を押してみよう！",{pad:-26,zone:"#hbB"});
  await until(()=>$("bset").classList.contains("on"));await tsleep(700);
  await say("ここで対戦のしかたを選ぶよ。「ソロ」はCPUとの対戦。「ランダム」「オンライン」「ルーム」では、ほかのプレイヤーと対戦できるんだ。",{tg:"#bset .bscs"});
  await click("#bsc1","まずは「ソロ」を選ぼう！");
  await until(()=>$("bmat").classList.contains("on"));await tsleep(700);
  await say("ここが、ソロの対戦設定画面だよ。",{tg:"#bmat .bmb",ex:"smile"});
  await say("左側は、バトルに使うデッキ。今回は、用意したデッキを使うよ。",{tg:"#bmat .bmcols>section:nth-child(1)"});
  await say("右側は「ステージ」。キャラクターごとに用意されていて、クリアすると、デッキやカード枠、カード裏面、キャラクターがもらえるんだ。",{tg:"#bmat .bmcols>section:nth-child(2)"});
  await click('#bmat [data-s="stage"][data-id="0"]',"今回は、「Floral Garden」に挑戦しよう！ステージを押してみてね！",{ex:"smile"});
  await until(()=>$("stdt"));tierPick(0);await tsleep(600);
  await say("ここがステージの詳細。左に、対戦相手のフルーリが出ているよ。",{tg:"#stdt .stdi",ex:"smile"});
  await say("難易度は、弱い・ふつう・強い・試練の4つ。いまは、いちばんやさしい「弱い」が選ばれているよ。",{tg:"#stdt .bmlvs"});
  await say("その下には、クリアしたときにもらえる報酬が出ているよ。",{tg:"#stdt .stgrw"});
  await say("今回は練習だから、報酬はもらえないけど、本番ではちゃんともらえるよ！",{ex:"smile"});
  await click('#stdt [data-a="fight"]',"「挑む」を押してね！",{swallow:true});
  tutBattleStart();
  /* ここからは 02-battle.js からの通知（tutEv）で進む。マリガン → ターン1…（下の BH） */
  await until(()=>$("mg"));await tsleep(500);
  await click(["#mg .row","#mgb"],"最初の手札だよ。気に入らないカードは、選んで入れ替えられるんだ（「マリガン」）。そのままなら「Confirm」を押そう！",{allow:["#mg .slot","#mgb"],done:"#mgb"});
  await tw(r=>{TUT.fin=r})}
/* ⑥ おわかれ */
async function sBye(){
  homeOpen();await tsleep(900);
  await say(["おつかれさま！これでゲームの基本はバッチリだよ。","カードを育てて、デッキを作って、いろんな相手とバトルしてみてね。","それじゃあ、またね！いってらっしゃい♪"],{ex:"smile"});
  setStep({mode:"lock",dim:false,hide:true})}

/* ---- バトル開始の準備（デッキ・手札・相手の強さ・勝ち点） ---- */
function tutBattleStart(){stageClose();BMT.classList.remove("on");BM.mode="stage";BM.st=stageEnc(STAGES[0],TIERS[0])/* Floral Garden の「弱い」。練習なので、クリアの記録も報酬も無し（11-solo.js の stageEnd が TUT.on を見る） */;BM.my="tutorial";BM.cpu="preset";BM.lv=TUTC.lv;$("win").value=TUTC.win;TUT.bt=1;
  TUT.o.vs=window.vsScreen;TUT.o.cpu=window.cpu;
  window.vsScreen=()=>{tutRig();return Promise.resolve()};
  window.cpu=()=>{const p=TUT.o.cpu();tutClash(p);return p};
  window.TUTH=async(n,d)=>{if(!TUT.on||TUT.ab)return;const h=BH[n];if(!h)return;try{await h(d)}catch(e){if(e!==TUT_ABORT)console.error(e)}};
  soloStart()}
/* 説明に使うカード（たんぽぽ・ポピー）を最初の手札に入れておく */
function tutRig(){const H=S.hand[0],D=S.deck[0],want=["たんぽぽ","ポピー"];want.forEach(n=>{if(H.some(c=>c.n===n))return;const k=D.findIndex(c=>c.n===n),j=H.findIndex(c=>!want.includes(c.n));if(k<0||j<0)return;const t=H[j];H[j]=D[k];D[k]=t})}
/* 2ターン目だけ、CPUのカードを自分と同じマスに重ねて「衝突」を体験させる */
function tutClash(p){const k=TUT.clash;if(!k||S.turn!==k.turn||!S.st.some(s=>s.cell===k.cell))return;const a=p.findIndex(x=>x.cell>=0);if(a<0)return;const b=p.findIndex(x=>x.cell===k.cell);if(b>=0&&b!==a)p[b].cell=p[a].cell;p[a].cell=k.cell;TUT.clash=null}
const tutOk=c=>c&&!isAct(c)&&c.p!=null&&c.c<=left();
function tutCard(prefer){const H=S.hand[0];if(prefer){const k=H.findIndex(c=>c.n===prefer&&tutOk(c));if(k>=0)return k}let b=-1;H.forEach((c,k)=>{if(tutOk(c)&&(b<0||c.p>H[b].p))b=k});return b}
const tutCell=L=>L.find(i=>!S.board[i]&&!S.st.some(s=>s.cell===i));
const cellQ=i=>`#board [data-i="${i}"]`,freeMode=()=>setStep({mode:"free",hide:true});

/* ---- バトル中の通知ごとの説明（初めての出来事だけ止める） ---- */
const BH={
  turnready(){if(TUT.turnBusy)return;TUT.turnBusy=1;(async()=>{try{const s0=S;if(S.turn===1)await tutT1();else if(S.turn===2)await tutT2();else if(S.turn===3&&S===s0)await tutT3()}catch(e){if(e!==TUT_ABORT)console.error(e)}TUT.turnBusy=0})()},
  async reveal(){if(TUT.seen.reveal)return;TUT.seen.reveal=1;await say("カードを置いたら、お互いのカードが「同時」にオープンされるよ！",{tg:"#board",ex:"wow"});freeMode()},
  async clash(d){if(TUT.seen.clash)return;TUT.seen.clash=1;await say(["同じマスに置いてしまうと「衝突」！パワーが高い方のカードが残るよ。","負けたカードは盤面から消えて、使ったマナは返ってくるよ。パワーが同じなら、どちらも消えちゃうんだ。"],{tg:cellQ(d.cell),ex:"wow"});freeMode()},
  async fx(d){if(TUT.seen.fx)return;TUT.seen.fx=1;const w=d.b.o===0?"あなた":"相手";await say([""+w+"の「"+d.b.card.n+"」の効果が発動したよ！","効果には、置いたときに発動するものや、ターンの終わりに発動するものなど、いろいろあるんだ。くわしくはカードの詳細を見てね。"],{tg:cellQ(d.i),ex:"smile"});freeMode()},
  async judge(){if(TUT.seen.judge)return;TUT.seen.judge=1;await say(["ターンの最後は「エリア判定」。エリアごとにパワーの合計を比べて、大きい方がそのエリアの勝ち！","勝ったエリアが多い方が、1点もらえるよ。"],{tg:"#board",ex:"smile"});freeMode()},
  async point(d){if(TUT.seen.point)return;TUT.seen.point=1;await say(d.who===0?"1点ゲット！ポイントは、この五角形のゲージにたまっていくよ。":"相手に1点入ったよ。ポイントは、この五角形のゲージにたまっていくんだ。",{tg:d.who===0?"#gl":"#gr",ex:d.who===0?"smile":"think"});freeMode()},
  async end(d){await tsleep(2200);const r=d.r;
    await say(r==="あなたの勝ち"?["勝利！おめでとう！"]:r==="CPUの勝ち"?["負けちゃったけど、だいじょうぶ！"]:["引き分けだったね！"],{dim:false,ex:r==="あなたの勝ち"?"smile":"normal"});
    await say("バトルが終わると、勝っても負けても、ボタコインがもらえるよ。コインで、カードをどんどん育てよう！",{dim:false,tg:"#hcoin",ex:"smile"});
    if(TUT.fin){const f=TUT.fin;TUT.fin=null;f()}}};
/* ターン1：盤面・得点・手札・マナの説明 → カードを置いて Confirm */
async function tutT1(){
  await say("バトル開始！まずは、ルールを順番に説明するね。",{ex:"smile"});
  await say("ここが盤面。6×6のマスが、4つの「エリア」に分かれているよ。",{tg:"#board"});
  await say("各エリアの角にある数字が、そのエリアにあるカードのパワーの合計。左があなた、右が相手だよ。",{tg:"#cn .cb"});
  await say(["エリアを多く取ったターンは、1点もらえるよ。この五角形がポイントで、先にためきった方が勝ち！","本当は5点先取だけど、今回はお試しの"+TUTC.win+"点でOK！"],{tg:"#gl"});
  await say("下にあるのが手札。左上の数字が「コスト」、右下の数字が「パワー」だよ。",{tg:()=>[...document.querySelectorAll("#hand [data-h]")],pad:18});
  await say("左下のしずくは「マナ」。カードを置くには、コスト分のマナを使うよ。マナはターンごとに増えていくんだ。",{tg:"#drop"});
  const k=tutCard("たんぽぽ");if(k<0){await click("#go","置けるカードがないときは、そのまま「Confirm」！",{after:"free"});return}
  const cell=tutCell([14,13,8,7,15]),nm=S.hand[0][k].n;
  await drag(k,cell,"「"+nm+"」を、光っているマスまでドラッグして置いてみよう！",{});
  await say("いいね！置いたカードは、まだ相手には見えていないよ。",{tg:cellQ(cell),ex:"smile"});
  await click("#go","相手も同時にカードを置くよ。準備ができたら「Confirm」！",{after:"free",ex:"smile"})}
/* ターン2：マナの増加 → もう1枚置く（CPUのカードと衝突させる） */
async function tutT2(){
  await say("ターンが進んで、マナが増えたよ！毎ターン、マナが増えて、カードも1枚引けるんだ。",{tg:"#drop",ex:"smile"});
  const k=tutCard();if(k<0){await click("#go","マナは次のターンに持ち越せるよ。置けるカードがないときは、そのまま「Confirm」でOK！",{after:"free"});return}
  const cell=tutCell([20,21,9,15,22,16]),nm=S.hand[0][k].n;TUT.clash={turn:2,cell};
  await drag(k,cell,"もう1枚置こう！今度は「"+nm+"」を、光っているマスにドラッグしてね。",{});
  await click("#go","「Confirm」で決定！",{after:"free"})}
/* ターン3：ここからは自由に */
async function tutT3(){await say(["ここからは、自由にプレイしてみよう！","手札を盤面にドラッグして、「Confirm」で決定だよ。",TUTC.win+"点とったら勝ちだよ！"],{ex:"smile",dim:false});
  TUT.hint=true;setStep({mode:"free",text:"手札をドラッグして、「Confirm」で決定！",ex:"smile",hint:true});await tsleep(9000);if(TUT.mode==="free")hideBox()}

/* ---- 起動：ホームのテストボタン／はじめて開いたとき（保存データも無い人だけ）に自動で始める ---- */
$("tutb").onclick=()=>tutStart();
if(tutNew()&&!new URLSearchParams(location.search).get("room")){const w=setInterval(()=>{if(!document.getElementById("ld")){clearInterval(w);setTimeout(()=>{if(!TUT.on&&tutNew())tutStart()},500)}},200)}
