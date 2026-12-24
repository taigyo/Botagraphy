/* ===== チュートリアル（クリック誘導） =====
   流れ：あいさつ → カード一覧 → 成長（コイン100枚・たんぽぽLv10・固有エフェクト装着）→ バトル → ホームでおわかれ
   バトルは初期デッキ・通常の5点先取で、勝てば Floral Garden「弱い」のクリアになる。1・2ターン目は手札とCPUの手が固定（下の tutRig／tutCpu）。
   仕組み：
   ・画面全体を #tut が覆う。誘導する場所だけ穴（スポットライト）を開け、ほかは暗くして、穴以外のクリックは受け付けない。
   ・誘導は say（タップで進む説明）／click（指定した場所を押すまで待つ）／drag（指定カードを好きな場所へドラッグ）。
   ・バトル中は 02-battle.js の tutEv(名前) から通知を受け、初めての出来事（衝突・効果・判定・得点…）で止めて説明する。
   ・案内役はホルト。表情は normal（img/tutorial-holt.webp）と happy（-happy.webp）。常に上下に揺れ、happy は少し速い。 */
const TUTC={name:"ホルト",img:"img/tutorial-holt",win:5,gift:100,cps:28};
const TUT_K="bota_tut_v1",TUT_BAK="bota_tut_bak",TUT_ABORT={tut:"abort"};
const TUT={on:false,ab:false,mode:"free",tg:null,allow:[],done:null,pad:8,cur:{},pend:new Set(),seen:{},el:{}};
const tutNew=()=>!localStorage.getItem(TUT_K)&&!Object.keys(localStorage).some(k=>/^(bota|botagraphy|cpuLv)/.test(k));

/* ---- 待ち合わせ（スキップで全部ほどく） ---- */
const tw=setup=>new Promise((res,rej)=>{let cl=null;const fin=()=>{TUT.pend.delete(h);if(cl)cl()},h=e=>{fin();rej(e)};TUT.pend.add(h);cl=setup(v=>{fin();res(v)})||null});
/* ステージ初クリアの報酬コインは、テスト実行（終了時にコインを戻す）でも残す */
function tutKeep(n){if(!TUT.on||!TUT.sandbox)return;TUT.snap.coin+=n;try{const b=JSON.parse(localStorage.getItem(TUT_BAK));b.coin+=n;localStorage.setItem(TUT_BAK,JSON.stringify(b))}catch(e){}}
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
function setStep(o){const E=TUT.el;TUT.mode=o.mode;TUT.tg=o.tg||null;TUT.at=o.at;TUT.allow=allowOf(o.allow||o.tg);TUT.done=allowOf(o.done||o.allow||o.tg);TUT.pad=o.pad==null?8:o.pad;TUT.swallow=!!o.swallow;TUT.zone=o.zone||null;TUT.fgp=o.fg||null;TUT.hint=!!o.hint;TUT.noclick=!!o.noclick;
  if(o.mode!=="free")$("bdt").classList.remove("on");/* 自由操作中に開いた詳細が残っていると、閉じられず進行が止まる */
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
/* 指定した名前の手札をドラッグしてもらう。植物は好きな空きマスへ、アクションは盤面の上ならどこでも。戻り値は置いたマス（アクションは -1） */
async function drag(name,text){const k=()=>S.hand[0].findIndex(c=>c.n===name&&!S.st.some(s=>s.card===c)),card=S.hand[0][k()];
  const ss=sents(text),last=ss.pop(),cs=()=>q1(`#hand [data-h="${k()}"]`),dn=()=>typeof DR!=="undefined"&&DR&&DR.on;if(ss.length)await say(ss,{tg:cs,pad:12});
  const f=t=>!!t.closest(`#hand [data-h="${k()}"]`);f.pred=1;
  setStep({mode:"click",tg:()=>dn()?q1("#board"):cs(),allow:f,noclick:true,text:last,fg:{a:cs,b:()=>q1(isAct(card)?"#board":cellQ([14,13,8,7,15,20].find(i=>!S.board[i]&&!S.st.some(s=>s.cell===i)))),idle:()=>!dn()}});
  await until(()=>S.st.some(s=>s.card===card));setStep({mode:"lock",dim:false,hide:true});return S.st.find(s=>s.card===card).cell}
/* ---- 入力ゲート：穴以外のクリック・押下を握りつぶす（pointerup/move は通す＝ドラッグの後始末のため） ---- */
const GATE=["click","dblclick","mousedown","pointerdown","touchstart","contextmenu","auxclick"];
function gate(e){if(!TUT.on)return;const t=e.target&&e.target.closest?e.target:document.body;if(t.closest(".tt-skip,.tt-cf"))return;if(TUT.paused){e.stopImmediatePropagation();e.preventDefault();return}
  const m=TUT.mode;if(m==="free")return;
  if(m==="click"&&hit(TUT.allow,t)){if(e.type==="click"&&TUT.onDone&&hit(TUT.done,t)){const f=TUT.onDone;TUT.onDone=null;setTimeout(f,0);if(TUT.swallow){e.stopImmediatePropagation();e.preventDefault()}}/* ドラッグの手順では、クリックだけ止める（カードの詳細が開くと進めなくなる） */if(TUT.noclick&&e.type==="click"){e.stopImmediatePropagation();e.preventDefault();nudge()}return}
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
function loop(){if(!TUT.on)return;TUT.raf=requestAnimationFrame(loop);const E=TUT.el,m=TUT.mode;E.root.classList.toggle("drg",!!(typeof DR!=="undefined"&&DR&&DR.on));/* ドラッグ中は吹き出しをどけて、どのマスにも置けるように */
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
async function tutStart(){if(TUT.on)return;const sandbox=!tutNew();TUT.on=true;TUT.ab=false;TUT.sandbox=sandbox;TUT.seen={};TUT.pend.clear();TUT.bt=0;TUT.turnBusy=0;TUT.cur={};TUT.o={};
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
function closeAll(){["dkdt","hmdt","bdt","cust","gres","dkb","bset","bmat","pset","shop","shdt","onl","sres","shcf","bkp"].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.remove("on")});const mg=$("mg"),vs=$("vs");if(mg)mg.remove();if(vs)vs.remove()}
function tutEnd(){TUT.on=false;SPAWN_HINT=null;window.TUTH=null;cancelAnimationFrame(TUT.raf);clearInterval(TUT.tm);const o=TUT.o||{};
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
  await say(["ピピッ。はじめまして！案内役のホルトです。","ボタグラフィは、植物のカードを育てて、カードバトルで遊ぶゲームです","これから、遊び方をいっしょに体験していきましょう！"],{ex:"happy"});
  await say("ここが「ホーム」です。",{dim:false});
  await click("#hbD","まずは「Cards」を押して、持っているカードを見に行きましょう！",{pad:6,zone:"#hbD"})}
/* ② カード一覧 */
async function sCards(){
  await until(()=>$("dkb").classList.contains("on"));const sr=$("dksearch");if(sr&&sr.value){sr.value="";dkRender()}await tsleep(600);
  await say("ここが「カード一覧」です。あなたが持っている植物のカードが並んでいます。",{tg:"#dkg"});
  await say("左側は、あなたのデッキです。12種類のカードを2枚ずつと、メインカード1枚の、合わせて25枚でデッキになります。",{tg:"#dkl"});
  await say("メインカードとは、切り札となる強力なカードです。",{tg:"#dkl .dkmain .dkc"});
  await say("メイン以外も、素敵なカードがいっぱい！",{tg:"#dkg"});
  const card=()=>document.querySelector('#dkg .dkc[data-n="たんぽぽ"]');const c0=card();if(c0)c0.scrollIntoView({block:"center",behavior:"instant"});await tsleep(250);
  await click(card,"試しに、「たんぽぽ」をクリックして、くわしく見てみましょう！");
  await until(()=>$("dkdt").classList.contains("on"));await tsleep(900);
  await say("ピピッ！これが「たんぽぽ」のカードです。きれいなイラストですね。",{tg:"#dkdt .dcard",pad:14});
  await say("右側で、カードの情報を確認できます。「Cost」は置くのに必要なマナ、「Power」はカードの強さです。効果もここに書いてあります。",{tg:"#dkdt .rd-sheet"});
  await click("#dkdt .rd-gr","そして、カードは「成長」させることができます！成長させることで、カードを装飾することができます。「成長」ボタンを押してみましょう！",{})}
/* ③ 成長（コイン100枚 → たんぽぽLv10 → 固有エフェクト装着） */
async function sGrow(){
  await until(()=>CUST.classList.contains("on"));await tsleep(1100);const c=byN("たんぽぽ"),grow='#cust .rg-btn[data-c="grow"]';
  await say("ここが「成長」画面です。",{tg:["#cust .rg-li","#cust .rg-mid","#cust .rg-pi"]});
  await say("ボタコインを使って、カードのレベルを上げられます。",{tg:"#cust .rg-pi"});
  await say("レベルが上がるたびに、カードを飾る「エフェクト」がひとつ手に入ります。",{tg:"#cust .rg-li"});
  await say("でも、いまはボタコインが0枚ですね…。ピピッ！今回は特別に、ボタコインを"+TUTC.gift+"枚プレゼントします！",{tg:"#cust .rg-coin",ex:"happy"});
  COIN+=TUTC.gift;coinSave();coinToast(TUTC.gift);custLeft();await tsleep(500);
  await say("レベルアップには、1レベルにつきボタコインが10枚必要です。",{tg:"#cust .rg-coin"});
  await click(grow,"さっそく、「成長」を押してください！",{});
  await tutLevelPop("レベルアップ！新しいエフェクトを手に入れました！");
  /* 2〜9レベルは、演出を省いてまとめて成長 */
  await say("同じようにあと9回押すとレベル10です。レベル10になると、カードによって、特別なエフェクトが手に入ることがあります。少し大変なので、今回は特別に、まとめて成長させます！",{tg:"#cust .rg-pi",ex:"happy"});
  setStep({mode:"lock",tg:"#cust .rg-pi",hide:true});await tsleep(300);
  {const og=window.gup;TUT.o.gup=og;window.gup=()=>{};try{while(gst(c.n).lv<9&&COIN>=GNEED){growCard(c);RGPEND=null;custLeft();const n=CUST.querySelector(".rg-num");if(n){n.classList.remove("lvp");void n.offsetWidth;n.classList.add("lvp")}await tsleep(300)}}finally{window.gup=og}CNEW=null;custList();custLeft()}
  await say("レベル9まで一気に上がりました！レベル10まで、あと1回です。",{tg:"#cust .rg-pi"});
  await click(grow,"「成長」を押してください！");
  await tutLevelPop("レベル10、「たんぽぽの綿毛」をゲットです！",true);
  /* 固有エフェクトを装着 */
  const row='#cust .crow[data-id="tanpopo_fluff"]';await until(()=>q1(row));q1(row).scrollIntoView({block:"nearest",behavior:"instant"});await tsleep(250);
  await click(row,"もらったエフェクトは、クリックで装着できます。「たんぽぽの綿毛」を選んでみましょう！",{});
  await until(()=>gst("たんぽぽ").eq.includes("tanpopo_fluff"));await tsleep(500);
  await tsleep(600);
  await say("見てください、「たんぽぽ」に、ふわふわ綿毛のエフェクトがつきました♪",{tg:"#cust .rg-stage .dcard,#cust .rg-stage .dkw",pad:16,ex:"happy"});
  await say("装着中のエフェクトは、カードの下に表示されます。バトル中の手札や盤面でも、綿毛が舞いますよ。",{tg:"#cust .rg-dock"});
  await click('#cust [data-c="close"]',"「戻る」を押して、もとの画面に戻りましょう！")}
/* レベルアップ演出を見せて、OKを押してもらう */
async function tutLevelPop(text,uniq){await until(()=>GRES.classList.contains("on"));
  await say(text,{tg:"#gres .gu-box",ex:"happy"});
  await until(()=>GRES.dataset.rdy==="1");await click("#gres .gu-ok","「OK」を押して閉じてください！");await until(()=>!GRES.classList.contains("on"));await tsleep(400)}
/* ④ ホームへ戻る */
async function sBack(){
  await until(()=>!CUST.classList.contains("on"));$("dkdt").classList.remove("on");await tsleep(1100)/* 画面の切り替えが終わってから指示する */;
  await click("#dkbk","「戻る」を押して、ホームに戻りましょう！");await until(()=>$("home").classList.contains("on"));try{homeRender()}catch(e){}await tsleep(500)}
/* ⑤ バトル（ホーム → バトル設定 → 対戦） */
async function sBattle(){
  await say("ピピッ！次は、いよいよバトルです、準備はいいですか？",{});
  await click("#hbB","「Battle」を押してみましょう！",{pad:6,zone:"#hbB"});
  await until(()=>$("bset").classList.contains("on"));await tsleep(700);
  await say("ここで対戦のしかたを選びます。",{tg:"#bset .bscs"});
  await say("「ソロ」はCPUとの対戦です。",{tg:"#bsc1"});
  await say("「オンライン」では、ほかのプレイヤーと対戦できます。",{tg:"#bsc2"});
  await click("#bsc1","ここでは「ソロ」を選びましょう！");
  await until(()=>$("bmat").classList.contains("on"));await tsleep(700);
  await say("ここが、ソロの対戦設定画面です。",{tg:"#bmat .bmb"});
  await say("「ステージ」と「フリー対戦」が選べます。",{tg:"#bmat .bmtabs"});
  await say("「フリー対戦」では、わたしがお相手しますよ！",{tg:'#bmat .bmtab[data-id="solo"]'});
  await say("左側は、バトルに使うデッキです。すでに１つ持っているみたいなので、そのデッキを使いましょう。",{tg:"#bmat .bmcols>section:nth-child(1)"});
  await say("右側は「ステージ」の一覧です。手強いキャラクターたちが待ち構えていますよ。クリアすると、様々な報酬がもらえます。",{tg:"#bmat .bmcols>section:nth-child(2)"});
  await click('#bmat [data-s="stage"][data-id="0"]',"今回はフルーリさん自慢の花畑、「Floral Garden」に挑戦します。ステージを押してください！",{});
  await until(()=>$("stdt"));tierPick(0);await tsleep(600);
  await say("ピピッ！ここがステージの詳細です。",{tg:"#stdt .stdc"});
  await say("左にいるのが、対戦相手のフルーリさんです。",{tg:"#stdt .stdi"});
  await say("難易度は、弱い・ふつう・強い・試練の4つ。いまは、いちばんやさしい「弱い」が選ばれています。",{tg:"#stdt .bmlvs"});
  await say("その下には、クリアしたときにもらえる報酬が表示されています。",{tg:"#stdt .stgrw"});
  await say("ここで貰える「カード枠」は、さっきの「成長」画面で、好きなカードの枠のデザインを変更することができます！",{tg:"#stdt .stgrw li:nth-child(2)"});
  await click('#stdt [data-a="fight"]',"さっそく、「挑む」を押してください！",{swallow:true});
  tutBattleStart();
  /* ここからは 02-battle.js からの通知（tutEv）で進む。マリガン → ターン1…（下の BH） */
  await until(()=>$("mg"));await tsleep(500);
  await click(["#mg .row","#mgb"],"最初の手札です。気に入らないカードを選んで入れ替えることができます。今回はこのままで良さそうなので、「Confirm」を押してください！",{allow:"#mgb"});
  await tw(r=>{TUT.fin=r})}
/* ⑥ おわかれ */
async function sBye(){
  homeOpen();await tsleep(900);
  await say("おつかれさまでした！これでゲームの基本はバッチリです。",{ex:"happy"});
  await say("バトルが終わると、勝っても負けても、ボタコインがもらえます。コインで、好きなカードをどんどん育てましょう！",{tg:"#hcoin",ex:"happy"});
  await say(["カードを育てて、デッキを作って、いろんな相手とバトルしてみてください。","どこかで、またお会いしましょう。いってらっしゃい♪"],{ex:"happy"});
  setStep({mode:"lock",dim:false,hide:true})}

/* ---- バトル開始の準備（初期デッキ・手札・相手の手） ---- */
function tutBattleStart(){stageClose();BMT.classList.remove("on");BM.mode="stage";BM.st=stageEnc(STAGES[0],TIERS[0])/* Floral Garden の「弱い」。勝てばそのままクリア */;BM.my="tutorial"/* 該当なし＝初期デッキの構成 */;BM.cpu="preset";$("win").value=TUTC.win;TUT.bt=1;
  TUT.o.vs=window.vsScreen;TUT.o.cpu=window.cpu;
  window.vsScreen=()=>{tutRig(0,["たんぽぽ","ポピー"]);tutRig(1,["ポピー","カスミソウ"]);return Promise.resolve()};
  window.cpu=()=>S.turn<=2?tutCpu():TUT.o.cpu();
  window.TUTH=async(n,d)=>{if(!TUT.on||TUT.ab)return;const h=BH[n];if(!h)return;try{await h(d)}catch(e){if(e!==TUT_ABORT)console.error(e)}};
  soloStart()}
/* 最初の手札3枚を「指定の2枚（1枚ずつ）＋それ以外の1枚」にする。残りは山札へ（たんぽぽの2枚目が山札に残る） */
function tutRig(o,want){const A=[...S.hand[o],...S.deck[o]],take=f=>A.splice(A.findIndex(f),1)[0];
  const H=want.map(n=>take(c=>c.n===n));H.push(take(c=>!want.includes(c.n)));S.hand[o]=H;S.deck[o]=A.sort(()=>Math.random()-.5)}
/* 1・2ターン目のCPUの手は固定。
   1ターン目：自分のたんぽぽが咲くエリアと、さらに別のエリアにポピー（自分が2エリア、相手が1エリアで1点）
   2ターン目：自分がポピーを置いたマスにカスミソウを重ねて「衝突」（ポピーが勝つ） */
function tutCpu(){const take=n=>S.hand[1].find(c=>c.n===n),mine=n=>S.st.find(s=>s.card.n===n),MID=[7,10,25,28];
  let card=null,cell=-1;
  if(S.turn===1){const s=mine("たんぽぽ"),a=s?ar(s.cell):0,bloom=MID[a^1];SPAWN_HINT=em=>em.includes(bloom)?bloom:null;card=take("ポピー");cell=MID[a^2]}
  else{SPAWN_HINT=null;const s=mine("ポピー");if(s){card=take("カスミソウ");cell=s.cell}}
  return card?[{card,cell}]:[]}
const cellQ=i=>`#board [data-i="${i}"]`,freeMode=()=>setStep({mode:"free",hide:true});

/* ---- バトル中の通知ごとの説明（初めての出来事だけ止める） ---- */
const BH={
  turnready(){if(TUT.turnBusy)return;TUT.turnBusy=1;(async()=>{try{const s0=S;if(S.turn===1)await tutT1();else if(S.turn===2)await tutT2();else if(S.turn===3&&S===s0)await tutT3()}catch(e){if(e!==TUT_ABORT)console.error(e)}TUT.turnBusy=0})()},
  async reveal(){if(TUT.seen.reveal)return;TUT.seen.reveal=1;await say("置いたカードは、左上から順にオープンされます！",{tg:"#board"});freeMode()},
  async clash(d){if(TUT.seen.clash)return;TUT.seen.clash=1;await say(["同じマスに置くと「衝突」です！パワーが高い方のカードが残ります。","負けたカードは盤面から消えますが、使ったマナは戻ってきます。パワーが同じなら、どちらも消えてしまいます。",...(d.win===0?["今回は、パワー4の「ポピー」の勝ちです！"]:[])],{tg:cellQ(d.cell)});freeMode()},
  async fx(d){if(TUT.seen.fx||d.b.o!==0||d.b.card.n!=="たんぽぽ")return;TUT.seen.fx=1;await say(["「たんぽぽ」の効果が発動します！","デッキの中にいる「たんぽぽ」が出てきて、盤面に咲きます。","1枚置くだけで仲間が増える、頼もしい効果です！"],{tg:cellQ(d.i),ex:"happy"});freeMode()},
  async judge(d){if(TUT.seen.judge)return;TUT.seen.judge=1;await say(["デッキから、もう1枚の「たんぽぽ」が出てきましたね！","ターンの最後は「エリア判定」です。エリアごとにパワーの合計を比べて、大きい方がそのエリアの勝ちになります。","今回は、あなたが"+d.c0+"エリア、相手が"+d.c1+"エリアです。勝ったエリアが多い方に、1点が入ります。"],{tg:"#board"});freeMode()},
  async point(d){if(TUT.seen.point)return;TUT.seen.point=1;await say(d.who===0?"1点ゲットです！ポイントは、この五角形のゲージにたまっていきます。":"相手に1点入りました。ポイントは、この五角形のゲージにたまっていきます。",{tg:d.who===0?"#gl":"#gr",ex:d.who===0?"happy":"normal"});freeMode()},
  async end(d){await tsleep(2200);const r=d.r;
    await say(r==="あなたの勝ち"?["勝利です！おめでとうございます！","これで「Floral Garden」の「弱い」はクリアです！"]:r==="CPUの勝ち"?["負けてしまいましたが、大丈夫です！"]:["引き分けでしたね！"],{dim:false,ex:r==="あなたの勝ち"?"happy":"normal"});
    await say(["ステージやオンラインの対戦に勝つと、カードがもらえます。","相手のデッキからランダムに3枚が出るので、その中から1枚を選んでください。","すでに持っているカードを選ぶと、そのカードのレベルが上がりますよ！",...(r==="あなたの勝ち"?["今回の3枚は、このお話のあとに選べます。"]:[])],{dim:false,ex:"happy"});
    if(TUT.fin){const f=TUT.fin;TUT.fin=null;f()}}};
/* ターン1：盤面・得点・手札・マナの説明 → カードを置いて Confirm */
async function tutT1(){
  await say("バトル開始です！まずは、ルールを順番に説明します。",{});
  await say("ピピッ！ここが盤面です。6×6のマスが、4つの「エリア」に分かれています。",{tg:"#board"});
  await say("各エリアの角にある数字は、そのエリアにあるカードのパワーの合計です。",{tg:()=>[...document.querySelectorAll("#cn .cb")]});
  await say("左があなた、右が相手です。",{tg:"#cn .cb"});
  await say("エリアを多く取ったターンは、1点もらえます。",{tg:"#board"});
  await say("この五角形がポイントで、"+TUTC.win+"点を先に集めた方の勝ちです！",{tg:"#gl"});
  await say("下にあるのが手札です。左上の数字が「コスト」、下の数字が「パワー」です。コストが高いカードは、今は出せません。",{tg:()=>[...document.querySelectorAll("#hand [data-h]")],pad:18});
  await say("右下のしずくは「マナ」です。カードを置くには、コスト分のマナを使います。マナは毎ターン増えていきます。",{tg:"#drop"});
  await say("相手のマナは、名前の下で確認できます。",{tg:"#pl1 .om"});
  const cell=await drag("たんぽぽ","まずは「たんぽぽ」です。ドラッグして、好きなマスに置いてみましょう！");
  await say("いいですね！置いたカードは、まだ相手には見えていません。",{tg:cellQ(cell),ex:"happy"});
  await click("#go","相手も同時にカードを置きます。準備ができたら「Confirm」を押してください！",{after:"free"})}
/* ターン2：ポピー（衝突）→ ひまわりのタネ（アクションカード） */
async function tutT2(){
  await say("ピピッ！ターンが進んで、マナが増えました！毎ターン、マナが増えて、カードも1枚引けます。",{tg:"#drop"});
  await drag("ポピー","次は「ポピー」です。コスト1なのに、パワーは4もあります。ただし、置いたエリアが負けると、パワーが4下がって0になってしまいます。パワーが0になったカードは、撤去されます。好きなマスに置いてみましょう！");
  await drag("ひまわりのタネ","もう1枚、「ひまわりのタネ」も使いましょう。これは「アクションカード」です。盤面には置かず、植物カードより先に効果を処理します。盤面の上へドラッグしてみてください！");
  await click("#go","「Confirm」で決定です！",{after:"free"});
  await until(()=>S.pk||S.over||S.turn!==2);if(!S.pk)return;
  const L=S.pk.cells.map(cellQ);
  await say("アクションカードの効果が先に動きます。",{tg:L});
  await say("いま置いた「ポピー」は、まだ盤面に出ていませんね。",{tg:"#sk0"});
  await click(L,"「たんぽぽ」のパワーを上げたいので、クリックして選んでみてください！",{after:"free"})}
/* ターン3：ここからは自由に */
async function tutT3(){await say(["ここからは、自由にプレイしてみましょう！","手札を盤面にドラッグして、「Confirm」で決定します。",TUTC.win+"点とったら勝ちです！"],{ex:"happy",dim:false});
  TUT.hint=true;setStep({mode:"free",text:"手札をドラッグして、「Confirm」で決定！",hint:true});await tsleep(9000);if(TUT.mode==="free")hideBox()}

/* ---- 起動：ホームのテストボタン／はじめて開いたとき（保存データも無い人だけ）に自動で始める ---- */
$("tutb").onclick=()=>tutStart();
if(tutNew()&&!new URLSearchParams(location.search).get("room")){const w=setInterval(()=>{if(!document.getElementById("ld")){clearInterval(w);setTimeout(()=>{if(!TUT.on&&tutNew())tutStart()},500)}},200)}
