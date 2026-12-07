/* ===== チュートリアル（クリック誘導） =====
   流れ：あいさつ → カード一覧 → 成長（コイン100枚・たんぽぽLv10・固有エフェクト装着）→ バトル → ホームでおわかれ
   仕組み：
   ・画面全体を #tut が覆う。誘導する場所だけ穴（スポットライト）を開け、ほかは暗くして、穴以外のクリックは受け付けない。
   ・誘導は T.say（タップで進む説明）／T.click（指定した場所を押すまで待つ）／T.drag（カードを指定マスへドラッグ）。
   ・バトル中は 02-battle.js の tutEv(名前) から通知を受け、初めての出来事（衝突・効果・判定・得点…）で止めて説明する。
   ・案内役はホルト。表情は normal（img/tutorial-holt.webp）と happy（-happy.webp）。常に上下に揺れ、happy は少し速い。 */
const TUTC={name:"ホルト",img:"img/tutorial-holt",win:3,lv:.12,gift:100,cps:28};
const TUT_K="bota_tut_v1",TUT_BAK="bota_tut_bak",TUT_ABORT={tut:"abort"};
const TUT={on:false,ab:false,mode:"free",tg:null,allow:[],done:null,pad:8,cur:{},pend:new Set(),seen:{},el:{}};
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
function tutBuild(){if(TUT.el.root)return;const r=document.createElement("div");r.id="tut";r.dataset.mode="free";
  r.innerHTML=`<div class="tt-dim"></div><i class="tt-glow"></i><i class="tt-ring"></i><div class="tt-bl t"></div><div class="tt-bl b"></div><div class="tt-bl l"></div><div class="tt-bl r"></div><div class="tt-bl c"></div><i class="tt-fg">👆</i>
<div class="tt-box off"><div class="tt-ch"><img class="tt-im" alt=""></div><div class="tt-bub"><b class="tt-nm"></b><p class="tt-tx"></p><i class="tt-nx">▼</i></div></div>
<button class="tt-skip" type="button">スキップ ⏭</button><div class="tt-cf" hidden><p>チュートリアルをスキップしますか？</p><div><button type="button" data-k="no">つづける</button><button type="button" data-k="yes" class="sub">スキップ</button></div></div>`;
  document.body.appendChild(r);const E=TUT.el;E.root=r;["dim","glow","ring","fg","box","ch","im","bub","nm","tx","nx","skip","cf"].forEach(k=>E[k]=r.querySelector(".tt-"+k));E.bl=[...r.querySelectorAll(".tt-bl")];E.nm.textContent=TUTC.name;
  /* 浮遊。速さは再生速度で変える（表情が切り替わっても位置が飛ばない） */
  E.bob=E.ch.animate([{translate:"0 5px"},{translate:"0 -9px"}],{duration:1700,iterations:Infinity,direction:"alternate",easing:"ease-in-out"});
  ["",'-happy'].forEach(x=>{new Image().src=TUTC.img+x+".webp"});chFace();
  E.skip.onclick=()=>{E.cf.hidden=false;TUT.paused=1};E.cf.onclick=e=>{const b=e.target.closest("button");if(!b)return;E.cf.hidden=true;TUT.paused=0;if(b.dataset.k==="yes")tutAbort()};
  E.box.addEventListener("click",()=>{if(TUT.mode==="free")hideBox()});addEventListener("resize",()=>TUT.on&&place())}

/* ---- キャラクター（ex："happy" か、それ以外は normal） ---- */
function chFace(ex){const E=TUT.el,h=ex==="happy";E.im.src=TUTC.img+(h?"-happy":"")+".webp";E.bob.updatePlaybackRate(h?1.6:1)}

/* ---- 吹き出し（1文字ずつ表示。タップで全文／次へ） ---- */
function setText(html,ex){const E=TUT.el,p=E.tx;p.innerHTML=html;const sp=[];
  const walk=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();for(const ch of c.nodeValue){const s=document.createElement("span");s.className="c";s.textContent=ch;f.appendChild(s);sp.push(s)}c.replaceWith(f)}else walk(c)});walk(p);
  TUT.sp=sp;TUT.ti=0;TUT.typing=true;E.root.classList.remove("rdy");clearInterval(TUT.tm);
  TUT.tm=setInterval(()=>{const s=sp[TUT.ti++];if(s)s.classList.add("v");if(TUT.ti>=sp.length)finType()},TUTC.cps);E.box.classList.remove("off");chFace(ex)}
function finType(){clearInterval(TUT.tm);(TUT.sp||[]).forEach(s=>s.classList.add("v"));TUT.typing=false;TUT.el.root.classList.add("rdy")}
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
  await say(["ピピッ。はじめまして！案内役のホルトです。","ボタグラフィは、植物のカードを育てて、カードバトルで遊ぶゲームです。","これから、遊び方をいっしょに体験していきましょう！"],{ex:"happy"});
  await say("ここが「ホーム」です。右上の数字は、あなたが持っている「ボタコイン」。カードを育てるときに使います。",{tg:"#hcoin"});
  await click("#hbD","まずは「Cards」を押して、持っているカードを見に行きましょう！",{pad:-26,zone:"#hbD"})}
/* ② カード一覧 */
async function sCards(){
  await until(()=>$("dkb").classList.contains("on"));const sr=$("dksearch");if(sr&&sr.value){sr.value="";dkRender()}await tsleep(600);
  await say("ここが「カード一覧」です。あなたが持っている植物のカードが並んでいます。",{tg:"#dkg"});
  await say("左側は、あなたのデッキです。25枚そろえて、バトルで使います。今回は用意したデッキを使うので、おまかせで大丈夫です！",{tg:"#dkl"});
  const card=()=>document.querySelector('#dkg .dkc[data-n="たんぽぽ"]');const c0=card();if(c0)c0.scrollIntoView({block:"center",behavior:"instant"});await tsleep(250);
  await click(card,"それでは「たんぽぽ」をクリックして、くわしく見てみましょう！");
  await until(()=>$("dkdt").classList.contains("on"));await tsleep(900);
  await say("これが「たんぽぽ」のカードです。きれいなイラストですね。",{tg:"#dkdt .dcard",pad:14});
  await say("右側で、カードの情報を確認できます。「コスト」は置くのに必要なマナ、「パワー」はカードの強さです。効果もここに書いてあります。",{tg:"#dkdt .rd-sheet"});
  await click("#dkdt .rd-gr","カードは「成長」させることができます！「成長」ボタンを押してみましょう！",{})}
/* ③ 成長（コイン100枚 → たんぽぽLv10 → 固有エフェクト装着） */
async function sGrow(){
  await until(()=>CUST.classList.contains("on"));await tsleep(1100);const c=byN("たんぽぽ"),grow='#cust .rg-btn[data-c="grow"]';
  await say("ここが「成長」画面です。ボタコインを使って、カードのレベルを上げられます。",{tg:"#cust .rg-mid"});
  await say("レベルが上がるたびに、カードを飾る「エフェクト」がひとつ手に入ります。",{tg:"#cust .rg-li"});
  await say("いまはボタコインが0枚ですね…。そこで！今回は特別に、ボタコインを"+TUTC.gift+"枚プレゼントします！",{tg:"#cust .rg-coin",ex:"happy"});
  COIN+=TUTC.gift;coinSave();coinToast(TUTC.gift);custLeft();await tsleep(500);
  await say("レベルアップには、1レベルにつきボタコインが10枚必要です。さっそく使ってみましょう！",{tg:"#cust .rg-coin"});
  await click(grow,"「成長」を押してください！",{});
  await tutLevelPop("レベルアップ！新しいエフェクトを手に入れました！");
  /* 2〜9レベルは、演出を省いてまとめて成長 */
  await say("同じように10回押すとレベル10です。少し大変なので、今回は特別に、まとめて成長させます！",{tg:"#cust .rg-pi",ex:"happy"});
  setStep({mode:"lock",tg:"#cust .rg-pi",hide:true});await tsleep(300);
  {const og=window.gup;TUT.o.gup=og;window.gup=()=>{};try{while(gst(c.n).lv<9&&COIN>=GNEED){growCard(c);RGPEND=null;custLeft();const n=CUST.querySelector(".rg-num");if(n){n.classList.remove("lvp");void n.offsetWidth;n.classList.add("lvp")}await tsleep(300)}}finally{window.gup=og}CNEW=null;custList();custLeft()}
  await say("レベル9まで一気に上がりました！レベル10まで、あと1回です。",{tg:"#cust .rg-pi"});
  await click(grow,"「成長」を押してください！");
  await tutLevelPop("レベル10！10の倍数のレベルでは、そのカードだけの特別なエフェクトがもらえます。「たんぽぽの綿毛」をゲットです！",true);
  /* 固有エフェクトを装着 */
  const row='#cust .crow[data-id="tanpopo_fluff"]';await until(()=>q1(row));q1(row).scrollIntoView({block:"nearest",behavior:"instant"});await tsleep(250);
  await click(row,"もらったエフェクトは、クリックで装着できます。「たんぽぽの綿毛」を選んでみましょう！",{});
  await until(()=>gst("たんぽぽ").eq.includes("tanpopo_fluff"));await tsleep(500);
  await tsleep(600);
  await say("見てください！「たんぽぽ」に、ふわふわ綿毛のエフェクトがつきました♪",{tg:"#cust .rg-stage .dcard,#cust .rg-stage .dkw",pad:16,ex:"happy"});
  await say("装着中のエフェクトは、カードの下に表示されます。手札やバトルの盤面でも、綿毛が舞いますよ。",{tg:"#cust .rg-dock"});
  await click('#cust [data-c="close"]',"「戻る」を押して、もとの画面に戻りましょう！")}
/* レベルアップ演出を見せて、OKを押してもらう */
async function tutLevelPop(text,uniq){await until(()=>GRES.classList.contains("on"));
  await say(text,{tg:"#gres .gu-box",ex:"happy"});
  await until(()=>GRES.dataset.rdy==="1");await click("#gres .gu-ok","「OK」を押して閉じてください！");await until(()=>!GRES.classList.contains("on"));await tsleep(400)}
/* ④ ホームへ戻る */
async function sBack(){
  await until(()=>!CUST.classList.contains("on"));$("dkdt").classList.remove("on");await tsleep(300);
  await click("#dkbk","「戻る」を押して、ホームに戻りましょう！");await until(()=>$("home").classList.contains("on"));try{homeRender()}catch(e){}await tsleep(500)}
/* ⑤ バトル（ホーム → バトル設定 → 対戦） */
async function sBattle(){
  await say("次は、いよいよバトルです！ホームの「Battle」から始めます。",{});
  await click("#hbB","「Battle」を押してみましょう！",{pad:-26,zone:"#hbB"});
  await until(()=>$("bset").classList.contains("on"));await tsleep(700);
  await say("ここで対戦のしかたを選びます。「ソロ」はCPUとの対戦です。ほかの項目では、ほかのプレイヤーと対戦できます。",{tg:"#bset .bscs"});
  await click("#bsc1","まずは「ソロ」を選びましょう！");
  await until(()=>$("bmat").classList.contains("on"));await tsleep(700);
  await say("ここが、ソロの対戦設定画面です。「フリー対戦」では、わたしがお相手しますよ。",{tg:"#bmat .bmb"});
  await say("左側は、バトルに使うデッキです。今回は、用意したデッキを使います。",{tg:"#bmat .bmcols>section:nth-child(1)"});
  await say("右側は「ステージ」です。キャラクターごとに用意されていて、クリアすると、デッキやカード枠、カード裏面、キャラクターがもらえます。",{tg:"#bmat .bmcols>section:nth-child(2)"});
  await click('#bmat [data-s="stage"][data-id="0"]',"今回は「Floral Garden」に挑戦します。ステージを押してください！",{});
  await until(()=>$("stdt"));tierPick(0);await tsleep(600);
  await say("ここがステージの詳細です。左にいるのが、対戦相手のフルーリさんです。",{tg:"#stdt .stdi"});
  await say("難易度は、弱い・ふつう・強い・試練の4つ。いまは、いちばんやさしい「弱い」が選ばれています。",{tg:"#stdt .bmlvs"});
  await say("その下には、クリアしたときにもらえる報酬が表示されています。",{tg:"#stdt .stgrw"});
  await say("今回は練習なので報酬はありませんが、本番ではちゃんともらえます！",{});
  await click('#stdt [data-a="fight"]',"「挑む」を押してください！",{swallow:true});
  tutBattleStart();
  /* ここからは 02-battle.js からの通知（tutEv）で進む。マリガン → ターン1…（下の BH） */
  await until(()=>$("mg"));await tsleep(500);
  await click(["#mg .row","#mgb"],"最初の手札です。気に入らないカードは、選んで入れ替えられます（「マリガン」）。そのままでよければ「Confirm」を押してください！",{allow:["#mg .slot","#mgb"],done:"#mgb"});
  await tw(r=>{TUT.fin=r})}
/* ⑥ おわかれ */
async function sBye(){
  homeOpen();await tsleep(900);
  await say(["おつかれさまでした！これでゲームの基本はバッチリです。","カードを育てて、デッキを作って、いろんな相手とバトルしてみてください。","フリー対戦で、またお会いしましょう。いってらっしゃい♪"],{ex:"happy"});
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
  async reveal(){if(TUT.seen.reveal)return;TUT.seen.reveal=1;await say("置いたカードは、お互いに「同時」にオープンされます！",{tg:"#board"});freeMode()},
  async clash(d){if(TUT.seen.clash)return;TUT.seen.clash=1;await say(["同じマスに置くと「衝突」です！パワーが高い方のカードが残ります。","負けたカードは盤面から消えますが、使ったマナは戻ってきます。パワーが同じなら、どちらも消えてしまいます。"],{tg:cellQ(d.cell)});freeMode()},
  async fx(d){if(TUT.seen.fx)return;TUT.seen.fx=1;const w=d.b.o===0?"あなた":"相手";await say([""+w+"の「"+d.b.card.n+"」の効果が発動しました！","効果には、置いたときに発動するものや、ターンの終わりに発動するものなど、いろいろあります。くわしくはカードの詳細で確認できます。"],{tg:cellQ(d.i)});freeMode()},
  async judge(){if(TUT.seen.judge)return;TUT.seen.judge=1;await say(["ターンの最後は「エリア判定」です。エリアごとにパワーの合計を比べて、大きい方がそのエリアの勝ちになります！","勝ったエリアが多い方に、1点が入ります。"],{tg:"#board"});freeMode()},
  async point(d){if(TUT.seen.point)return;TUT.seen.point=1;await say(d.who===0?"1点ゲットです！ポイントは、この五角形のゲージにたまっていきます。":"相手に1点入りました。ポイントは、この五角形のゲージにたまっていきます。",{tg:d.who===0?"#gl":"#gr",ex:d.who===0?"happy":"normal"});freeMode()},
  async end(d){await tsleep(2200);const r=d.r;
    await say(r==="あなたの勝ち"?["勝利です！おめでとうございます！"]:r==="CPUの勝ち"?["負けてしまいましたが、大丈夫です！"]:["引き分けでしたね！"],{dim:false,ex:r==="あなたの勝ち"?"happy":"normal"});
    await say("バトルが終わると、勝っても負けても、ボタコインがもらえます。コインで、カードをどんどん育てましょう！",{dim:false,tg:"#hcoin",ex:"happy"});
    if(TUT.fin){const f=TUT.fin;TUT.fin=null;f()}}};
/* ターン1：盤面・得点・手札・マナの説明 → カードを置いて Confirm */
async function tutT1(){
  await say("バトル開始です！まずは、ルールを順番に説明します。",{});
  await say("ここが盤面です。6×6のマスが、4つの「エリア」に分かれています。",{tg:"#board"});
  await say("各エリアの角にある数字は、そのエリアにあるカードのパワーの合計です。左があなた、右が相手です。",{tg:"#cn .cb"});
  await say(["エリアを多く取ったターンは、1点もらえます。この五角形がポイントで、先にためきった方の勝ちです！","本来は5点先取ですが、今回はお試しの"+TUTC.win+"点先取です！"],{tg:"#gl"});
  await say("下にあるのが手札です。左上の数字が「コスト」、下の数字が「パワー」です。暗くなっているカードは、いまは出せません。",{tg:()=>[...document.querySelectorAll("#hand [data-h]")],pad:18});
  await say("右下のしずくは「マナ」です。カードを置くには、コスト分のマナを使います。マナはターンごとに増えていきます。",{tg:"#drop"});
  await say("相手のマナは、相手の名前の下で確認できます。",{tg:"#pl1 .om"});
  const k=tutCard("たんぽぽ");if(k<0){await click("#go","置けるカードがないときは、そのまま「Confirm」を押してください！",{after:"free"});return}
  const cell=tutCell([14,13,8,7,15]),nm=S.hand[0][k].n;
  await drag(k,cell,"「"+nm+"」を、光っているマスまでドラッグして置いてみましょう！",{});
  await say("いいですね！置いたカードは、まだ相手には見えていません。",{tg:cellQ(cell),ex:"happy"});
  await click("#go","相手も同時にカードを置きます。準備ができたら「Confirm」を押してください！",{after:"free"})}
/* ターン2：マナの増加 → もう1枚置く（CPUのカードと衝突させる） */
async function tutT2(){
  await say("ターンが進んで、マナが増えました！毎ターン、マナが増えて、カードも1枚引けます。",{tg:"#drop"});
  const k=tutCard();if(k<0){await click("#go","マナは次のターンに持ち越せます。置けるカードがないときは、そのまま「Confirm」で大丈夫です！",{after:"free"});return}
  const cell=tutCell([20,21,9,15,22,16]),nm=S.hand[0][k].n;TUT.clash={turn:2,cell};
  await drag(k,cell,"もう1枚置きましょう！今度は「"+nm+"」を、光っているマスにドラッグしてください。",{});
  await click("#go","「Confirm」で決定です！",{after:"free"})}
/* ターン3：ここからは自由に */
async function tutT3(){await say(["ここからは、自由にプレイしてみましょう！","手札を盤面にドラッグして、「Confirm」で決定します。",TUTC.win+"点とったら勝ちです！"],{ex:"happy",dim:false});
  TUT.hint=true;setStep({mode:"free",text:"手札をドラッグして、「Confirm」で決定！",hint:true});await tsleep(9000);if(TUT.mode==="free")hideBox()}

/* ---- 起動：ホームのテストボタン／はじめて開いたとき（保存データも無い人だけ）に自動で始める ---- */
$("tutb").onclick=()=>tutStart();
if(tutNew()&&!new URLSearchParams(location.search).get("room")){const w=setInterval(()=>{if(!document.getElementById("ld")){clearInterval(w);setTimeout(()=>{if(!TUT.on&&tutNew())tutStart()},500)}},200)}
