const $=i=>document.getElementById(i),rnd=n=>Math.floor(Math.random()*n),sleep=ms=>{const s=S;return new Promise(r=>setTimeout(()=>{if(!(s&&s.halt))r()},ms))};
const dr=o=>{const c=S.deck[o].pop();if(c&&S.hand[o].length<7){c.nw=Date.now();S.hand[o].push(c)}else if(c)spill(o,c)};
const ar=i=>(i>=18?2:0)+(i%6>=3?1:0);
let S;
/* チュートリアル（13-tutorial.js）への通知。チュートリアルが無い間は何もしない。待たせたいとき（await tutEv）は、説明が終わるまで進行が止まる */
const tutEv=(n,d)=>typeof TUTH==="function"?TUTH(n,d):undefined;
/* ---- ゲームログ：公開された出来事だけを S.lg に積む（表示は 12-battle-ui.js） ---- */
const OWN=o=>o===0?"あなた":OPN(),cellN=i=>`${AN[ar(i)]}エリア・${(i/6|0)+1}行${i%6+1}列`;let RMW="";
const LG=(k,o,h)=>{if(!S)return;(S.lg||(S.lg=[])).push({t:S.turn,k,o,h:esc(h)});if(typeof lgLive==="function")lgLive()};
const lgArea=(sm,w)=>LG("area",-1,"エリア判定　"+AN.map((a,i)=>`${a} ${sm[i][0]}–${sm[i][1]}${w[i]===0?"◯":w[i]===1?"●":"△"}`).join("　"));
/* 対戦を今すぐ終わらせる（降参・不戦勝）。進行中の演出は sleep が止まるので、そのまま止まる */
function forceEnd(res,msg,o){if(!S||S.over)return false;o=o||{};S.halt=1;S.all=null;S.over=true;S.res=res;S.busy=false;
  if(S.pk){S.pk=null;$("pp").classList.remove("on")}
  S.fx=null;S.hide.clear();S.stk=null;S.ohx=0;S.eff=0;S.jq=[];
  S.st=[]
  S.log=msg;if(o.nopay)S.paid=1;if(!PIN)info.classList.remove("on");finfo.classList.remove("on");
  render();finale(res);if(BM.st&&!NET.on)stageEnd(res);else sayEnd(res);return true}
function init(){$("pp").classList.remove("on");$("sres").classList.remove("on");if(typeof stageUi==="function")stageUi();const og=$("mg");if(og)og.remove();
  const win=Math.max(1,Math.min(20,+$("win").value||5));$("win").value=win;
  S={rule:BM.st&&BM.st.rule||null,win,max:win*3,turn:0,mana:[0,0],hand:[[],[]],board:Array(36).fill(null),pts:((BM.st&&BM.st.rule&&BM.st.rule.pts)||[0,0]).slice(),st:[],over:false,busy:false,log:"",res:"",hide:new Set(),fx:null,jq:[],pop:null,ini:0,nm:[0,0],stk:null,lv:[.5,Math.max(0,Math.min(1,BM.st?BM.st.lv:BM.lv==null?.5:BM.lv))],deck:[myDeck(BM.my||ACT),BM.st?stageDeck(BM.st):BM.cpu==="preset"||!DKS.some(d=>d.id===BM.cpu)?mkDeck("f").filter(c=>c.m!==0):myDeck(BM.cpu)]};
  if(typeof bui==="function")bui();
  if(typeof scnApply==="function")scnApply();
  /* CPUの枠・エフェクト：ステージはキャラ専用（S.ofx＝盤面の全カード）。フリー対戦で自分のデッキを持たせたら、そのカードの装着どおり（S.oeq）。初期構成の花は無し */
  const sg0=BM.st&&!NET.on?BM.st:null;S.ofx=sg0&&sg0.fx?[...sg0.fx]:null;S.oeq=typeof cpuDk==="function"&&!!cpuDk();S.deck[1].forEach(c=>{c.fx=S.oeq?eqOf(c.n):S.ofx?[...S.ofx]:[];c.fr=S.oeq?frOf(c.n):sg0&&sg0.fr||null});
  const MN=[0,1].map(o=>S.deck[o].find(c=>c.m===1));for(let i=0;i<3;i++){dr(0);dr(1)}rcs();
  const s0=S;S.busy=true;(typeof vsScreen==="function"?vsScreen():Promise.resolve()).then(mulligan).then(()=>{if(S!==s0)return;const g0=mainGive(0,MN[0]),g1=mainGive(1,MN[1]);if(g0)S.hand[0].push({...g0.c,nw:Date.now()});if(g1)S.hand[1].push({...g1.c});rcGive();S.busy=false;stSay("start");next()});
}
async function next(){
  const s0=S;S.busy=true;S.turn++;LG("turn",-1,"");if(S.turn===1&&S.rule)LG("fx",-1,"試練ルール："+S.rule.text);banner(S.turn);const g=S.turn>=4?3:2;S.mana[0]+=g+S.nm[0]+(S.sup?.[0]||0);S.mana[1]+=g+S.nm[1]+(S.sup?.[1]||0);S.nm=[0,0];
  if(S.turn>1){render();await sleep(1400);if(S!==s0)return;await sweep();if(S!==s0)return;S.eff=0;if(!PIN)info.classList.remove("on");finfo.classList.remove("on");S.ini^=1;dr(0);dr(1)}
  S.st=[];S.busy=false;if(NET.on)NET.t0=Date.now();render();tutEv("turnready");
}
/* ---- 試練ルール（ステージの「試練」。11-solo.js の STAGES[].trial が S.rule に入る） ----
   cost:[自分,CPU]＝手札のコストを常に-n（0未満にならない）／give:[{o,n,c}]＝開始時に手札へ加える（o=1がCPU、c=コスト）／pts:[自分,CPU]＝開始時のポイント／mp:{n}＝効果でマナが増えたとき相手のカードを-n（01-cards.js の gm）。
   手札のコストは card.c をそのまま書き換える（表示・マナ計算・CPUの思考が自然に追従）。rk＝すでに引いた分（二重に引かない） */
function rcOne(c,o){const k=S.rule&&S.rule.cost&&S.rule.cost[o]||0;if(!k)return;const d=k-(c.rk||0);if(d>0){c.c=Math.max(0,c.c-d);c.rk=k}}
const rcs=()=>{if(S&&S.rule&&S.rule.cost)[0,1].forEach(o=>S.hand[o].forEach(c=>rcOne(c,o)))};
const rcGive=()=>(S.rule&&S.rule.give||[]).forEach(g=>{const c={...byCard(g.n),c:g.c};if(g.o===0)c.nw=Date.now();S.hand[g.o].push(c)});
const left=()=>S.mana[0]-S.st.reduce((a,s)=>a+s.card.c,0);
function sums(){const s=[[0,0],[0,0],[0,0],[0,0]];S.board.forEach((b,i)=>{if(b)s[ar(i)][b.o]+=pw(b,i)});return s}
function wins(){return sums().map(([a,b])=>a>b?0:b>a?1:2)}
/* CPUの思考は js/10-cpu.js（cpu()・aiPlan・cpuPick） */
/* ルール（ストック）：カードは盤面に置いた（使用を決めた）瞬間に手札から抜けてストック（盤面の下の花壇 #sk0）へ入る。ドラッグ中は手札に残ってグレーアウトするだけ。
   ストックのカードは手札ではない＝手札の枚数・手札を見る効果・捨てる効果など「手札のカード」を数える／選ぶ処理に一切入らない。
   予定を取り消す（ストックをクリック／Cancel）と、元の手札の位置へ戻る。S.st＝ストックの予定（h＝元の手札の位置）、解決中は S.all がカードを指す。
   相手の予定も、出した時点で手札から抜く（commitRun）。見た目だけ、ストックが公開される順に相手の手札を1枚ずつ減らす（S.ohx＝まだ公開していない相手のストック枚数） */
const planned=(o,c)=>(o===0&&S.st.some(s=>s.card===c))||!!(S.all&&S.all.some(s=>s.o===o&&s.card===c&&!s.done));
function stockPut(c,cell){const h=S.hand[0].indexOf(c);if(h<0)return false;S.hand[0].splice(h,1);S.st.push({card:c,cell,h});return true}
function stockBack(c,h){const H=S.hand[0];H.splice(Math.max(0,Math.min(h,H.length)),0,c)}
function planClear(){[...S.st].reverse().forEach(s=>stockBack(s.card,s.h));S.st=[]}
const leaveHand=s=>{s.done=1;const H=S.hand[s.o],k=H.indexOf(s.card);if(k>=0)H.splice(k,1)};
/* 解決中に、まだ出ていない予定のカードが手札から無くなった（ラベンダー）：予定を取りやめて、マナを返す */
function planCancel(o,card){const s=S.all&&S.all.find(x=>x.o===o&&x.card===card&&!x.done);if(!s)return;s.done=s.off=1;S.mana[o]+=card.c;
  if(S.stk)S.stk=S.stk.map(L=>L.filter(x=>x!==s));
  if(s.cell>=0){const cut=(L,f)=>{const k=L?L.findIndex(f):-1;if(k>=0)L.splice(k,1)};cut(S.ppl,([c,w])=>c===s.cell&&w===o);cut(S.pl&&S.pl[s.cell],w=>w===o);
    if(!S.all.some(x=>x.cell===s.cell&&!x.done)){S.hide.delete(s.cell);if(S.pend)S.pend.delete(s.cell)}}
  LG("fx",o,`${card.n} の予定は取りやめ（手札から離れたため）`)}
let PIN=null;
const actT=(o,c)=>{const f=c.f.find(x=>x.w==="a");return f?f.cells(o):[]};
const skh=(L,o)=>{const f=s=>o?`<i data-n="${L.indexOf(s)}"></i>`:`<i ${S.stk?"":"data-k=\""+S.st.indexOf(s)+"\""}${ART[s.card.n]?" class=\"ic ic-"+ART[s.card.n]+"\"":""} title="${esc(s.card.n)}（クリックで手札へ戻す）">${ART[s.card.n]?"":s.card.e}<u>${s.card.c}</u></i>`,a=L.filter(s=>s.cell<0),c=L.filter(s=>s.cell>=0);return(a.length?`<b class="g ac">${a.map(f).join("")}</b>`:"")+(c.length?`<b class="g">${c.map(f).join("")}</b>`:"")};
/* ストック欄＝花壇。ストックがあるときだけ出て、枚数で幅が変わる。置いたカード（アクションが先）が土に植わる。公開前は S.st、解決中は S.stk[0]。相手（#sk1）も同じ花壇で、伏せたまま並ぶ */
const bedH=t=>t?`<div class="bed"><div class="soil">${t}</div></div>`:"";
const sk0h=()=>{const L=S.stk?S.stk[0]:S.st,P=S.skN||0,A=[...L.filter(s=>s.cell<0),...L.filter(s=>s.cell>=0)];S.skN=S.stk?0:L.length;
  const f=s=>`<i data-u="${keyOf(s.card)}" ${S.stk?"":`data-k="${S.st.indexOf(s)}" `}${s.cell<0?'data-act ':""}${!S.stk&&S.st.indexOf(s)>=P?'data-nw ':""}${ART[s.card.n]?`class="ic ic-${ART[s.card.n]}"`:""} title="${esc(s.card.n)}${S.stk?"":"（クリックで手札へ戻す）"}">${ART[s.card.n]?"":s.card.e}<u>${s.card.c}</u></i>`;
  return bedH(A.map(f).join(""))};
const sk1h=()=>{const L=S.stk?S.stk[1]:[];return bedH([...L.filter(s=>s.cell<0),...L.filter(s=>s.cell>=0)].map(s=>`<i data-u="${keyOf(s.card)}" data-n="${L.indexOf(s)}"${s.cell<0?" data-act":""}></i>`).join(""))};
/* ゲーム開始時のメイン効果。tk が自分自身のカード（カボチャ）は、山札の1枚を手札へ（マリガン後に手札にあれば何もしない）。戻り値 {c:カード,d:山札からなら1} */
const mainGive=(o,m)=>{if(m&&m.tk===m.n){if(S.hand[o].some(c=>c.n===m.n&&c.m===1))return null;const k=S.deck[o].findIndex(c=>c.n===m.n&&c.m===1);return k<0?null:{c:S.deck[o].splice(k,1)[0],d:1}}return{c:{...CARDS.find(c=>c.n===(m&&m.tk||"牡丹のはなびら"))},d:0}};
async function mulligan(){
  const s=S,H=s.hand[0];s.hand[0]=[];render();
  const face=c=>ibHTML(c,c.p,false);
  const mg=document.createElement("div");mg.id="mg";
  mg.innerHTML=`<h2>MULLIGAN</h2><p>入れ替えたいカードを選んでください（最大3枚）</p><div class="row">${H.map(c=>`<div class="slot" style="--ac:${IC[c.d]}">${face(c)}</div>`).join("")}</div><button id="mgb">Confirm</button>`;
  document.body.appendChild(mg);tiltKick();
  const sl=[...mg.querySelectorAll(".slot")],ease="cubic-bezier(.2,.85,.25,1)";
  const run=(els,kf,ms,fill)=>Promise.all(els.map((e,i)=>e.animate(kf,{duration:ms,delay:i*110,easing:ease,fill:fill||"none"}).finished));
  const OUT=[{transform:"translateX(0) rotate(0)",opacity:1},{transform:"translateX(120vw) rotate(16deg)",opacity:0}],IN=[{transform:"translateX(-120vw) rotate(-16deg)",opacity:0},{transform:"translateX(0) rotate(0)",opacity:1}];
  sl.forEach(e=>e.onclick=()=>e.classList.toggle("sel"));
  await new Promise(r=>$("mgb").onclick=r);$("mgb").disabled=true;
  const idx=sl.map((e,i)=>e.classList.contains("sel")?i:-1).filter(i=>i>=0);
  sl.forEach(e=>{e.classList.remove("sel");e.classList.add("lock")});
  if(idx.length){
    const els=idx.map(i=>sl[i]);await run(els,OUT,650,"forwards");
    const names=new Set(H.map(c=>c.n)),nw=[];
    for(const c of s.deck[0]){if(nw.length>=idx.length)break;if(!names.has(c.n)&&!nw.some(x=>x.n===c.n))nw.push(c)}
    nw.forEach(c=>s.deck[0].splice(s.deck[0].indexOf(c),1));nw.forEach(c=>rcOne(c,0));
    const ret=idx.slice(0,nw.length).map(i=>H[i]);
    idx.forEach((i,k)=>{if(nw[k])H[i]=nw[k]});
    s.deck[0].push(...ret);s.deck[0].sort(()=>Math.random()-.5);
    els.forEach(e=>{e.style.opacity=0;e.getAnimations().forEach(a=>a.cancel())});
    const ch=[];idx.forEach((i,k)=>{if(nw[k]){sl[i].innerHTML=face(nw[k]);ch.push(sl[i])}});tiltKick();els.filter(e=>!ch.includes(e)).forEach(e=>e.style.opacity="");
    await run(ch,IN,750,"both");ch.forEach(e=>{e.getAnimations().forEach(a=>a.cancel());e.style.opacity=""});await sleep(600)}
  await sleep(500);await mg.animate([{opacity:1},{opacity:0}],{duration:600,easing:"ease-in",fill:"forwards"}).finished;mg.remove();
  H.forEach(c=>c.nw=Date.now());s.hand[0]=H;
}
const sweep=async()=>{const d=[];S.board.forEach((b,i)=>{if(b&&pw(b,i)<=0)d.push(i)});if(!d.length)return;d.forEach(i=>{const el=document.querySelector(`#board [data-i="${i}"] .cd`);if(el)el.classList.add("fo")});await sleep(700);RMW="パワー0で";await rm(d)};
/* 裏庭（墓地）。S.yard[持ち主] に古い順で {card,bonus,p}。card はコストなどの変化を保ったまま、p は場を離れる直前のパワー。裏庭を使う効果はここを読む */
const yardAdd=(o,card,bonus=0,p)=>{const base=byCard(card.n),bp=base?base.p:card.p;/* パワーの増減は裏庭で元に戻る（コストは引き継ぐ） */(S.yard||(S.yard=[[],[]]))[o].push({card:{...card,p:bp,nw:0},bonus:0,p:bp});ydLive();return yd(o).at(-1)};
/* 手札（あふれを含む）から裏庭へ。オンラインでは相手の手札・デッキは伏せ札なので、持ち主がカードの中身を送り、受けた側が埋める。
   S.ydq＝受け取り待ち。裏庭を読む効果は、これを待ってから動く */
const yardHand=(o,card)=>{const e=yardAdd(o,card);if(!NET.on)return S.ydq;
  if(o===0)netSend({k:"yd",v:{n:e.card.n,c:e.card.c,p:e.card.p}});
  else S.ydq=Promise.all([S.ydq,netWait("yard").then(v=>{e.card={...byCard(v.n),c:v.c,p:v.p,nw:0};e.p=v.p;ydLive()})]);
  return S.ydq};
const rm=async(ix,gs)=>{ix=ix.filter(i=>S.board[i]);if(!ix.length)return[];
 const g=gs||guardSet(),tr=[],dd=[],gl=[];
 ix.forEach(i=>adj(i).forEach(j=>{const x=S.board[j];if(x&&!ix.includes(j))for(const f of x.card.f)if(f.w==="x"&&f.on(j,i))tr.push([x,j,f,i])}));
 S.board.forEach((x,j)=>{if(x&&!ix.includes(j))for(const f of x.card.f)if(f.w==="y")ix.forEach(i=>tr.push([x,j,f,i]))});
 const why=RMW;RMW="";const PW=new Map(ix.map(i=>[i,pw(S.board[i],i)]));ix.forEach(i=>{const b=S.board[i];S.board[i]=null;const gd=g[b.o].has(i)&&b.card.a.includes("木");LG("rm",b.o,`${b.card.n}が${why}撤去された${gd?"（手札に戻る）":""}（${cellN(i)}）`);if(gd){const ak=S.board.findIndex((x,j)=>x&&x.o===b.o&&x.card.f.some(f=>f.w==="h")&&adj8(j).includes(i));if(ak>=0)gl.push([S.board[ak],ak]);const c={...b.card,c:Math.max(0,b.card.c-1)};if(S.hand[b.o].length<7){c.nw=Date.now();S.hand[b.o].push(c)}else spill(b.o,c)}else{yardAdd(b.o,b.card,b.bonus||0,b.card.p==null?null:PW.get(i)).cell=i;for(const f of b.card.f)if(f.w==="d")dd.push([b,i,f])}});
 render();for(const[x,j,f,i]of tr)if(S.board[j]===x&&(!f.can||f.can(x,j,i)))await fire(x,j,f.run?{s:f.s,t:f.t,k:f.k||"up",run:(b,jj)=>f.run(b,jj,i)}:{s:"+1マナ",k:"up",run:()=>{gm(x.o,1)}});
 for(const[x,j]of gl)if(S.board[j]===x)await fire(x,j,{s:"手札に戻す",t:"周囲の自分の木が撤去されたとき、代わりに-1コストして手札に加える",k:"mv",run:()=>{}});/* アカマツ */
 for(const[b,i,f]of dd)await fire(b,i,{s:f.s,t:f.t,k:f.k||"up",run:()=>f.run(b)});return ix};
const isAct=c=>!!c&&c.a.includes("アクション");
const pick=(o,{cells,hand,msg,cancel,soft})=>new Promise(res=>{const L=cells||hand,sync=NET.on&&S.busy;if(o===1||S.bot0){if(sync)return netWait("choice").then(res);return res(cpuPick(o,L,{cells,hand,msg}))}
  /* 選びようがないとき（候補が1つだけ）は、聞かずに決める。同名カードが複数あっても自動では選ばない。オンラインでは選んだ結果として送る */
  if(!cancel&&L.length===1){if(sync)netSend({k:"ch",v:L[0]});return res(L[0])}
  S.pk={cells,hand,soft,res:sync?v=>{netSend({k:"ch",v});res(v)}:res,cancel};$("pp").textContent=msg;$("pp").classList.add("on");render()});
document.addEventListener("click",e=>{if(!S.pk)return;if(e.target.closest("#tbar,#lgw,#ffw"))return;if(JD){e.stopPropagation();return}const c=e.target.closest("#board [data-i]"),h=e.target.closest("[data-h]");let v=null;
  if(c&&S.pk.cells&&S.pk.cells.includes(+c.dataset.i))v=+c.dataset.i;else if(h&&S.pk.hand&&S.pk.hand.includes(+h.dataset.h))v=+h.dataset.h;
  if(v===null){if(!S.pk.cancel)return;v=-1}e.stopPropagation();const t=c||h;if(v>=0&&t){const q=t.getBoundingClientRect(),p=document.createElement("i");p.className="rp";p.style.left=q.left+q.width/2+"px";p.style.top=q.top+q.height/2+"px";document.body.appendChild(p);setTimeout(()=>p.remove(),800)}const r=S.pk.res;S.pk=null;$("pp").classList.remove("on");render();r(v)},true);
const useAct=async s=>{const f=s.card.f.find(x=>x.w==="a");if(!f||!f.cells(s.o).length)return;LG("act",s.o,`アクション ${s.card.n}：${f.t||""}`);S.eff=1;showCard(s.card,null,1);castAt(s.o);S.fx=null;render();await sleep(1300);await f.use(s.o,f.rnd?-1:await pick(s.o,{cells:f.cells(s.o),msg:f.msg,soft:f.soft}));await drainQ();await mq();S.fx=null;render();await sweep()};
const drainQ=async()=>{if(S.pd||!S.q)return;while(S.q.length){const c=S.q.shift();if(S.board[c])await onPlace(c)}};
/* ループ対策：1ターンの上限。同じカードの効果は10回、全体で200回、裏庭から場に出るのは1人10枚（全端末で同じ数え方） */
const turnCount=()=>S.cnt&&S.cnt.turn===S.turn?S.cnt:(S.cnt={turn:S.turn,all:0,by:new Map(),yd:[0,0]});
const fxAllow=card=>{const n=turnCount(),k=(n.by.get(card)||0)+1;n.by.set(card,k);if(k<=10&&++n.all<=200)return true;if(k===11)LG("fx",-1,`${card.n}の効果は、このターンの上限に達しました`);return false};
/* 演出：効果の前後でパワーが変わったマスに「+n／-n」を浮かべる（カードごとの指定は不要） */
const pwSnap=()=>S.board.map((x,j)=>x&&[x,pw(x,j)]);
const pwPop=s=>S.board.forEach((x,j)=>{if(!x||!s[j]||s[j][0]!==x)return;const d=pw(x,j)-s[j][1],el=d&&document.querySelector(`#board [data-i="${j}"]`);if(!el)return;
  const r=el.getBoundingClientRect(),t=document.createElement("b");t.className="pwpop "+(d>0?"up":"dn");t.textContent=(d>0?"+":"")+d;t.style.left=r.left+r.width/2+"px";t.style.top=r.top+r.height/2+"px";document.body.append(t);setTimeout(()=>t.remove(),1200)});
/* 手札を捨てる：カードが消える演出を見せきってから次へ */
const toss=async(card,o)=>{const w=document.createElement("div");w.className="toss";w.style.top=o?"30%":"66%";w.append(cardEl(card));document.body.append(w);
  await w.animate([{opacity:0,scale:.8},{opacity:1,scale:1,offset:.2},{opacity:1,scale:1,filter:"blur(0)",offset:.55},{opacity:0,scale:1.25,translate:"0 -40px",filter:"blur(10px) brightness(1.6)"}],{duration:1200,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{});w.remove()};
const discard=async(o,c)=>{await yardHand(o,c);await toss(yd(o).at(-1).card,o)};
const fire=async(b,i,f)=>{await S.ydq;
  if(f.off||(f.cd&&!f.cd(b,i)))return;const T=f.tg?f.tg(b,i):[];if(f.tg&&!T.length)return;let hv;
  if(f.pre&&await f.pre(b,i)===false)return;   // pre＝演出なしで先に行う処理（false で効果ごと打ち切り。スイカ）
  if(f.hvf){if(NET.on&&b.o===1)hv=await netWait("out");else{hv=f.hvf(b,i);if(NET.on)netSend({k:"out",v:hv})}if(!hv)return}else if(f.ok&&!f.ok(b,i))return;
  if(!fxAllow(b.card))return;const PS=pwSnap();
  const cc=(s,k)=>k==="dn"?"debuff":/移動|戻/.test(s)?"mv":"buff";
  LG("fx",b.o,`${b.card.n}：${f.t||f.s||""}`);
  if(f.quiet){await f.run(b,i,T,hv);await mq();render();await sweep();await drainQ();return}   // 予約系：盤面のラベルも演出の待ちも出さない（ログには残す）
  S.eff=1;showCard(b.card,pw(b,i),1);const zm=()=>{if(!finfo.classList.contains("on")||finfo._c!==b.card){S.eff=1;showCard(b.card,pw(b,i),1)}};/* 撤去で閉じた拡大表示を、ラベルの前に出し直す */
  const T0=T.map(j=>S.board[j]),hl=k=>T.forEach((j,n)=>{if(S.board[j]!==T0[n])return;const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add(k==="dn"?"dn":"up")});
  if(f.steps){
    for(const st of f.steps){if(st.ok&&!st.ok(b,i,T))break;let r;
      if(st.s){zm();S.fx={cell:i,k:"clash",c:cc(st.s,st.k),txt:st.s};render();await sleep(1000);await tutEv("fx",{b,i,f})}
      r=await st.run(b,i,T);await mq();S.fx=null;render();if(st.hl)hl(st.k);await sleep(st.hl?800:300);if(r===false)break}
    await sleep(300);await sweep();await drainQ();return}
  zm();S.fx={cell:i,k:"clash",c:cc(f.s,f.k),txt:f.s};render();await sleep(1100);await tutEv("fx",{b,i,f});
  await f.run(b,i,T,hv);await mq();S.fx=null;render();hl(f.k);pwPop(PS);await sleep(900);await sweep();await drainQ()};
const onPlace=async cell=>{S.pd=(S.pd||0)+1;try{
  const nb=S.board[cell];if(!nb)return;
  if(!S.lp||S.lp[0]!==S.turn)S.lp=[S.turn,[]];S.lp[1].push(nb);
  for(let j=0;j<36;j++){const sb=S.board[j];if(!sb||sb===nb)continue;
    for(const f of sb.card.f)if(f.w==="t"&&f.on(sb,j,nb,cell))await fire(sb,j,f.run?{...f,k:f.k||"up",run:(b2,i2,T2,hv)=>f.run(sb,j,nb,cell,hv)}:{s:"+"+f.n,k:"up",tg:()=>[cell],run:()=>{gb(cell,f.n)}})}
  for(const f of nb.card.f)if(f.w==="p"){if(S.board[cell]!==nb)break;await fire(nb,cell,f)}
  while(S.q.length){const c=S.q.shift();if(S.board[c])await onPlace(c)}}finally{S.pd--}};
async function commit(){try{await commitRun()}catch(e){if(e!==FIN)throw e;await finEnd()}}
async function commitRun(){
  if(S.over||S.busy)return;
  S.busy=true;S.mg=[0,0];S.ppl=[];stSay("confirm");render();
  const all=[...S.st.map(s=>({...s,o:0})),...(NET.on?await netPlans():cpu()).map(s=>({...s,o:1}))];
  S.ohx=0;all.filter(s=>s.o===1).forEach(s=>{const k=S.hand[1].indexOf(s.card);if(k>=0){S.hand[1].splice(k,1);S.ohx++}});/* 相手のストックも手札から抜く。見た目は公開に合わせて1枚ずつ減らす（S.ohx） */
  S.st=[];S.all=all;summonWarm(all.map(s=>s.card));if(NET.on)NET.pr=mul(NET.seed^Math.imul(S.turn+1,0x9E3779B1));all.forEach(s=>{S.mana[s.o]-=s.card.c;S.hide.add(s.cell)});S.ppl=all.filter(s=>s.cell>=0).map(s=>[s.cell,s.o]);
  S.stk=[all.filter(s=>s.o===0),[]];render();await battle();const th=all.filter(s=>s.o===1);for(let k=0;k<th.length;k++){S.stk=[S.stk[0],th.slice(0,k+1)];S.ohx=Math.max(0,S.ohx-1);render();const e=document.querySelector('#sk1 [data-n="'+k+'"]');if(e)e.animate(SKIN,{duration:620,easing:"cubic-bezier(.2,.85,.25,1)"});await sleep(380)}await sleep(450);S.ohx=0;await tutEv("reveal");
  const sd=NET.on?relO(NET.pr()<.5?0:1):(Math.random()<.5?0:1);for(const s of[...all.filter(s=>s.cell<0&&s.o===sd),...all.filter(s=>s.cell<0&&s.o!==sd)]){if(s.off)continue;const r=stkRect(s);S.stk=S.stk.map(L=>L.filter(x=>x!==s));leaveHand(s);render();await summon(s.card,s.o,r,null);await useAct(s);yardAdd(s.o,s.card)}
  const cs=[...new Set(all.filter(s=>s.cell>=0).map(s=>s.cell))].sort((a,b)=>a-b);S.pend=new Set(cs);S.q=[];S.pl={};all.forEach(s=>{if(s.cell>=0)(S.pl[s.cell]=S.pl[s.cell]||[]).push(s.o)});
  for(const cell of cs){const nw=all.filter(s=>s.cell===cell&&!s.off);if(!nw.length)continue;
    /* 単独で置くときは花壇から登場。専用の登場演出があるメインカードは、そちらに任せる。2枚以上は下の衝突演出 */
    const duel=nw.length+(S.board[cell]?1:0)>1;
    let sm=0;if(!duel&&!(!S.board[cell]&&typeof entHas==="function"&&entHas(nw[0].card.n))){const s=nw[0],r=stkRect(s);S.stk=S.stk.map(L=>L.filter(x=>x!==s));render();await summon(s.card,s.o,r,cell);sm=1}
    S.pend.delete(cell);delete S.pl[cell];const oc=S.board[cell];S.board[cell]=null;const cp=s=>s.b?pw(s.b,cell):s.card.p;
    const l=[...(oc?[{o:oc.o,card:oc.card,b:oc,ex:1}]:[]),...nw];let win=l[0];if(l.length===1)LG("put",l[0].o,`${l[0].card.n} を ${cellN(cell)} に配置`);
    /* 衝突の出発位置は、花壇と盤面から外す前に測る */
    const from=new Map(duel?l.map(s=>[s,s.ex?$("board").children[cell].getBoundingClientRect():stkRect(s)]):[]);
    S.stk=S.stk.map(L=>L.filter(s=>!l.includes(s)));
    let ea=null,ep=0;/* ウツボカズラが衝突に勝ったときの、勝者と相手のパワー */
    if(l.length>1){
      const[a,b]=l[0].o===0?l:[l[1],l[0]];win=cp(a)>cp(b)?a:cp(b)>cp(a)?b:null;const eat=s=>s.card.f.some(f=>f.w==="eat");if(eat(a)!==eat(b)){ea=win=eat(a)?a:b;ep=cp(ea===a?b:a)}LG("clash",-1,`${cellN(cell)}で衝突：${OWN(a.o)}の${a.card.n}(${cp(a)}) ⚔ ${OWN(b.o)}の${b.card.n}(${cp(b)}) → ${win?OWN(win.o)+"の"+win.card.n+"が勝ち":"相打ち（どちらも消える）"}`);
      l.forEach(s=>{if(s!==win&&!s.ex)S.mana[s.o]+=s.card.c});l.forEach(s=>{if(s!==win)yardAdd(s.o,s.card,s.b?.bonus||0,s.card.p==null?null:cp(s))});S.eff=1;
      if(smCalm()){/* 動きを減らす設定：演出の代わりに結果を文字で */S.fx={cell,k:"clash",c:win?"buff":"debuff",txt:win?`${win.card.e}${cp(win)} 勝利`:"相打ち",cs:[[a.card,cp(a)],[b.card,cp(b)]]};render();await sleep(1300)}
      else{S.fx=null;render();const ent=win&&!win.ex&&typeof entHas==="function"&&entHas(win.card.n);
        await clash([a,b].map(s=>({c:s.card,o:s.o,p:cp(s),from:from.get(s),win:s===win})),cell,!ent);sm=ent?0:1}}
    const gone=duel&&!smCalm()?"":l.filter(s=>s!==win).map(s=>s.card.e).join("");/* 砕ける演出を見せた後は、マスに残像を出さない */
    if(win&&!win.ex&&typeof entHas==="function"&&entHas(win.card.n)){S.fx=null;S.eff=1;render();await entrance(cell,win.card,win.o)}/* メインカードの登場演出（15-entrance.js）。置く直前に約4秒 */
    nw.forEach(leaveHand);S.hide.delete(cell);if(win)S.board[cell]=win.b||{o:win.o,card:win.card};if(win&&win===ea)gb(cell,ep);S.eff=1;if(win){const bb=S.board[cell];showCard(bb.card,pw(bb,cell),1)}
    S.fx={cell,k:"drop",gone,sm};render();await sleep(win?1500:duel?500:1350);
    if(l.length>1)await tutEv("clash",{cell,win:win?win.o:-1});
    if(win&&!win.ex){if(win.card.m===1)stSay(win.o===1?"mainSelf":"mainFoe");await onPlace(cell)}}
  S.all=null;S.fx=null;S.hide.clear();S.stk=null;S.ohx=0;S.eff=0;if(!PIN)info.classList.remove("on");finfo.classList.remove("on");render();await sleep(300);
  const sm=sums(),w=wins();
  for(let i=0;i<4;i++){S.jq[i]={t:`${sm[i][0]}–${sm[i][1]}`,w:w[i],n:true};render();areaAt(i,w[i]);await sleep(750)}
  const c0=w.filter(x=>x===0).length,c1=w.filter(x=>x===1).length;
  await sleep(300);await tutEv("judge",{sm,w,c0,c1});
  let msg="引き分けのターン（得点なし）";
  if(c0>c1){S.pts[0]=Math.min(S.win,S.pts[0]+1);S.pop=0;msg="あなたが1点"}else if(c1>c0){S.pts[1]=Math.min(S.win,S.pts[1]+1);S.pop=1;msg=OPN()+"が1点"}
  lgArea(sm,w);LG("pt",c0>c1?0:c1>c0?1:-1,c0===c1?"引き分けのターン（得点なし）":`エリア ${c0}–${c1} で1点獲得（得点 ${S.pts[0]}–${S.pts[1]}）`);S.log=`エリア ${c0} – ${c1}：${msg}`;stSay(c0>c1?"ptFoe":c1>c0?"ptSelf":"draw");if(c0!==c1){flyPt(c0>c1?0:1);await sleep(1250)}render();await sleep(900);if(c0!==c1)await tutEv("point",{who:c0>c1?0:1});
  let over=S.pts[0]>=S.win||S.pts[1]>=S.win||S.turn>=S.max;
  if(!over){S.jq.forEach(q=>q&&(q.out=1));render();await sleep(700);S.jq=[];render();await sleep(200);{const wn=c0>c1?0:c1>c0?1:-1;if(wn>=0)for(let i=0;i<36;i++){const b=S.board[i];if(b&&b.o===wn)for(const f of b.card.f)if(f.w==="g")await fire(b,i,f)}}for(let i=0;i<36;i++){const b=S.board[i];if(b&&w[ar(i)]===1-b.o)for(const f of b.card.f)if(f.w==="l")await fire(b,i,f)}for(let i=0;i<36;i++){const b=S.board[i];if(b&&w[ar(i)]===b.o)for(const f of b.card.f)if(f.w==="v")await fire(b,i,f)}for(let i=0;i<36;i++){const b=S.board[i];if(b)for(const f of b.card.f)if(f.w==="e")await fire(b,i,f)}await S.ydq;await yardTurnEnd();await drainQ();[0,1].forEach(o=>S.hand[o].forEach(c=>{if(!c.hid&&c.p!=null&&c.f&&c.f.some(f=>f.w==="k")){c.p++;if(o===0)LG("fx",0,`${c.n}：手札でターン終了時+1`)}}));over=over||S.pts[0]>=S.win||S.pts[1]>=S.win;S.eff=0;if(!PIN)info.classList.remove("on");finfo.classList.remove("on")}
  S.ta=null;S.jq=[];if(NET.on)netSum(over);
  if(over){await endBattle(sm,c0,c1)  }else{S.busy=false;next()}
}
/* 対戦の決着（通常はターン終了時、ポイントが勝利点に届いたときはその場で） */
async function endBattle(sm,c0,c1){
  const t=sm.reduce((a,[x,y])=>[a[0]+x,a[1]+y],[0,0]);
  let r="引き分け";for(const[x,y]of[S.pts,[c0,c1],t]){if(x!==y){r=x>y?"あなたの勝ち":"CPUの勝ち";break}}
  LG("end",-1,"対戦終了："+r.replace("CPU",OPN()));S.over=true;S.res=r;S.busy=false;render();finale(r);if(BM.st)stageEnd(r);else sayEnd(r);await tutEv("end",{r})}
async function finEnd(){S.ta=null;S.q=[];S.pd=0;S.all=null;S.fx=null;S.hide.clear();S.stk=null;S.ohx=0;S.eff=0;S.lose=null;S.jq=[];if(!PIN)info.classList.remove("on");finfo.classList.remove("on");render();
  const sm=sums(),w=wins();if(NET.on)netSum(true);await endBattle(sm,w.filter(x=>x===0).length,w.filter(x=>x===1).length)}
function jig(big){const el=document.querySelector(".dp");if(!big&&el._a&&el._a.playState==="running")return;
  const R=big?["41% 59% 45% 55%/57% 41% 59% 43%","58% 42% 56% 44%/43% 58% 42% 57%","47% 53% 42% 58%/55% 45% 55% 45%"]:["46% 54% 48% 52%/52% 46% 54% 48%","54% 46% 53% 47%/47% 54% 46% 53%","49% 51% 47% 53%/52% 48% 52% 48%"],k=big?1.06:1.035,q=(k-1)/3;
  el._a=el.animate([{offset:.12,transform:`scale(${k},${2-k})`,borderRadius:R[0]},{offset:.38,transform:`scale(${2-k},${k})`,borderRadius:R[1]},{offset:.7,transform:`scale(${1+q},${1-q})`,borderRadius:R[2]}],{duration:big?720:820,easing:"ease-out"})}
document.querySelector(".dp").addEventListener("pointerenter",()=>jig(0));
for(let k=0;k<10;k++){const i=document.createElement("i");i.className="ob"+(k%3===0?" rg":"");i.style.cssText=`width:${24+Math.random()*110}px;height:${24+Math.random()*110}px;--d:${8+Math.random()*12}s;--t:-${Math.random()*10}s`;$("sun").appendChild(i)}
document.querySelectorAll("#sun .ob").forEach(o=>{const mv=()=>{const t=Math.random(),z=18+Math.random()*130;o.style.left=(4+t*78+(Math.random()-.5)*28)+"%";o.style.top=(2+Math.random()*78)+"%";o.style.width=o.style.height=z+"px";o.style.setProperty("--mx",(50+Math.random()*230)+"px");o.style.setProperty("--my",(30+Math.random()*170)+"px")};o.addEventListener("animationiteration",mv);mv()});
function unpin(){PIN=null;info.classList.remove("pin");info.classList.add("un");unpin.t=setTimeout(()=>info.classList.remove("un","on"),230)}
const FXL=document.createElement("div");FXL.id="fxl";document.body.appendChild(FXL);
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches,puff=(e,kf,o)=>{e.animate(kf,o).onfinish=()=>e.remove();FXL.appendChild(e)},mkI=(c,css)=>{const e=document.createElement("i");e.className=c;e.style.cssText=css;return e};
function fxc(i){const e=document.querySelector(`#board [data-i="${i}"]`);if(!e)return null;const q=e.getBoundingClientRect();return{x:q.left+q.width/2,y:q.top+q.height/2,w:q.width}}
function windAt(i){const c=fxc(i);if(!c||RM)return;
  for(let k=0;k<10;k++){const a=Math.random()*6.28,d=c.w*(.7+Math.random()*.9),s=Math.random()<.5?-1:1;
    puff(mkI(k%3?"lf":"pt",`left:${c.x+Math.cos(a)*c.w*.15}px;top:${c.y+Math.sin(a)*c.w*.15}px`),[{transform:"translate(0,0) rotate(0) scale(.3)",opacity:0},{opacity:1,offset:.2},{transform:`translate(${Math.cos(a)*d*.6+s*18}px,${Math.sin(a)*d*.6-d*.3}px) rotate(${s*200}deg) scale(1)`,opacity:1,offset:.6},{transform:`translate(${Math.cos(a+s*.9)*d*1.3+40}px,${Math.sin(a)*d*.8+d*.4}px) rotate(${s*480}deg) scale(.7)`,opacity:0}],{duration:1650+Math.random()*750,delay:k*40,easing:"ease-out",fill:"backwards"})}
  for(let k=0;k<3;k++)puff(mkI("wd",`left:${c.x-c.w*1.1}px;top:${c.y+(k-1)*c.w*.28}px;width:${c.w*(1.2+k*.2)}px`),[{transform:"translateX(-30px) scaleX(.2)",opacity:0},{opacity:.9,offset:.35},{transform:`translateX(${c.w*1.6}px) scaleX(1)`,opacity:0}],{duration:800,delay:k*90,easing:"cubic-bezier(.3,.7,.2,1)",fill:"backwards"})}
function clashAt(i){const c=fxc(i);if(!c||RM)return;
  puff(mkI("sw",`left:${c.x}px;top:${c.y}px`),[{transform:"translate(-50%,-50%) scale(.2)",opacity:.9},{transform:"translate(-50%,-50%) scale(2.6)",opacity:0}],{duration:700,easing:"ease-out"});
  for(let k=0;k<12;k++){const a=k/12*6.28+Math.random()*.4,d=c.w*(.6+Math.random()*.6);
    puff(mkI("sh",`left:${c.x}px;top:${c.y}px`),[{transform:`rotate(${a}rad) translateX(${d*.15}px) scaleX(.4)`,opacity:1},{transform:`rotate(${a}rad) translateX(${d}px) scaleX(1.2)`,opacity:0}],{duration:520+Math.random()*200,easing:"cubic-bezier(.1,.8,.3,1)"})}}
function spdAt(e,up){if(RM)return;const q=e.getBoundingClientRect(),col=up?"#6dffa8":"#ff7076";
  for(let k=0;k<9;k++){const h=q.height*(.5+Math.random()*.6),dist=q.height*(1.2+Math.random()*.6);
    puff(mkI("spd",`left:${q.left+q.width*(.08+.84*k/8)+(Math.random()-.5)*6}px;top:${up?q.bottom-h*.5:q.top-h*.5}px;height:${h}px;background:linear-gradient(${up?"to top":"to bottom"},${col}00,${col});box-shadow:0 0 6px ${col}`),[{transform:`translateY(0) scaleY(.4)`,opacity:0},{opacity:1,offset:.3},{transform:`translateY(${up?-dist:dist}px) scaleY(1.2)`,opacity:0}],{duration:600+Math.random()*250,delay:Math.random()*250,easing:"cubic-bezier(.3,.7,.2,1)",fill:"backwards"})}}
new MutationObserver(ms=>ms.forEach(m=>{const e=m.target;if(e._sp)return;const u=e.classList.contains("up"),d=e.classList.contains("dn");if(u||d){e._sp=1;spdAt(e,u)}})).observe($("board"),{subtree:true,attributes:true,attributeFilter:["class"]});
function areaAt(a,w){if(RM)return;const r0=(a>>1)*3,c0=(a&1)*3,e1=document.querySelector(`#board [data-i="${r0*6+c0}"]`),e2=document.querySelector(`#board [data-i="${(r0+2)*6+c0+2}"]`);if(!e1||!e2)return;
  const p=e1.getBoundingClientRect(),q=e2.getBoundingClientRect(),L=p.left,T=p.top,W=q.right-L,H=q.bottom-T,win=w===0||w===1,col=w===0?"#6dffa8":w===1?"#ff8fb0":"#cfd8d2";
  puff(mkI("aw",`left:${L}px;top:${T}px;width:${W}px;height:${H}px;background:radial-gradient(ellipse at 50% 50%,${col}99,${col}00 72%)`),[{opacity:0,transform:"scale(.85)"},{opacity:1,offset:.3},{opacity:0,transform:"scale(1.08)"}],{duration:1500,easing:"ease-out"});
  if(!win)return;
  {const wr=mkI("ac",`left:${L}px;top:${T}px;width:${W}px;height:${H}px;overflow:hidden;border-radius:10px`),sw=mkI("as",`left:0;top:0;width:${W*.45}px;height:${H}px`);wr.appendChild(sw);puff(wr,[{opacity:1},{opacity:1}],{duration:1100});sw.animate([{transform:`translateX(${-W*.5}px)`,opacity:0},{opacity:.8,offset:.4},{transform:`translateX(${W*1.05}px)`,opacity:0}],{duration:1100,easing:"ease-in-out"})}
  for(let k=0;k<16;k++){const s=Math.random()<.5?-1:1;puff(mkI(w?"pt":"lf",`left:${L+Math.random()*W}px;top:${T+H*(.4+Math.random()*.6)}px`),[{transform:"translate(0,0) rotate(0) scale(.4)",opacity:0},{opacity:1,offset:.2},{transform:`translate(${s*30}px,${-H*.35}px) rotate(${s*240}deg) scale(1.1)`,opacity:1,offset:.6},{transform:`translate(${-s*20}px,${-H*.7}px) rotate(${s*500}deg) scale(.7)`,opacity:0}],{duration:1300+Math.random()*500,delay:Math.random()*500,easing:"ease-out",fill:"backwards"})}}
function flyPt(o){if(RM)return;const b=$("board").getBoundingClientRect(),t=$(o?"gr":"gl").getBoundingClientRect(),x0=b.left+b.width/2,y0=b.top+b.height/2,x1=t.left+t.width/2,y1=t.top+t.height/2,dx=x1-x0,dy=y1-y0,col=o?"#ff8fb0":"#6dffa8";
  for(let k=0;k<10;k++){const s=(k%2?1:-1)*(40+Math.random()*60);puff(mkI(o?"pt":"lf",`left:${x0+(Math.random()-.5)*b.width*.3}px;top:${y0+(Math.random()-.5)*b.height*.3}px`),[{transform:"translate(0,0) scale(.4) rotate(0)",opacity:0},{opacity:1,offset:.15},{transform:`translate(${dx*.5+s}px,${dy*.5-60}px) scale(1.3) rotate(${s*4}deg)`,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.6) rotate(${s*8}deg)`,opacity:.9}],{duration:900+Math.random()*300,delay:k*60,easing:"cubic-bezier(.4,.1,.3,1)",fill:"backwards"})}
  setTimeout(()=>{puff(mkI("sw",`left:${x1}px;top:${y1}px;border-color:${col};box-shadow:0 0 18px ${col}`),[{transform:"translate(-50%,-50%) scale(.3)",opacity:1},{transform:"translate(-50%,-50%) scale(3)",opacity:0}],{duration:800,easing:"ease-out"});
    for(let k=0;k<12;k++){const a=k/12*6.28;puff(mkI("sh",`left:${x1}px;top:${y1}px`),[{transform:`rotate(${a}rad) translateX(10px) scaleX(.4)`,opacity:1},{transform:`rotate(${a}rad) translateX(${50+Math.random()*30}px) scaleX(1.2)`,opacity:0}],{duration:650,easing:"cubic-bezier(.1,.8,.3,1)"})}},1350)}
/* ポイントが減るときの演出：得点盤の光が砕けて、リングがしぼみ、くすんだ花びら・葉が盤面のほうへ散っていく */
function lostPt(o){if(RM)return;const b=$("board").getBoundingClientRect(),t=$(o?"gr":"gl").getBoundingClientRect(),x0=b.left+b.width/2,y0=b.top+b.height/2,x1=t.left+t.width/2,y1=t.top+t.height/2,dx=x0-x1,dy=y0-y1,col="#ff6b6b";
  puff(mkI("sw",`left:${x1}px;top:${y1}px;border-color:${col};box-shadow:0 0 18px ${col}`),[{transform:"translate(-50%,-50%) scale(3)",opacity:0},{transform:"translate(-50%,-50%) scale(.3)",opacity:1}],{duration:650,easing:"ease-in"});
  for(let k=0;k<10;k++){const s=(k%2?1:-1)*(20+Math.random()*50);puff(mkI(o?"pt":"lf",`left:${x1}px;top:${y1}px;filter:grayscale(1) brightness(.75)`),[{transform:"translate(0,0) scale(1) rotate(0)",opacity:1},{transform:`translate(${dx*.25+s}px,${dy*.25+30}px) scale(.85) rotate(${s*3}deg)`,opacity:.8,offset:.45},{transform:`translate(${dx*.5+s*1.5}px,${dy*.5+110}px) scale(.3) rotate(${s*6}deg)`,opacity:0}],{duration:1000+Math.random()*300,easing:"ease-in",delay:k*45})}}
function finale(r){if(RM)return;const win=r==="あなたの勝ち",lose=r==="CPUの勝ち",n=win?46:lose?16:10,W=innerWidth,H=innerHeight;
  for(let k=0;k<n;k++){const sw=(Math.random()-.5)*160,s=Math.random()<.5?-1:1;puff(mkI(win&&k%3?"pt":"lf",`left:${Math.random()*W}px;top:-20px;${lose?"filter:grayscale(.7) brightness(.9);":""}${win&&k%5===0?"background:linear-gradient(135deg,#fff6c8,#f5b82e);":""}`),[{transform:`translate(0,0) rotate(0) scale(${.8+Math.random()*.9})`,opacity:0},{opacity:1,offset:.1},{transform:`translate(${sw*.6}px,${H*.5}px) rotate(${s*360}deg)`,offset:.55},{transform:`translate(${sw}px,${H+30}px) rotate(${s*720}deg)`,opacity:.9}],{duration:3200+Math.random()*2200,delay:Math.random()*1800,easing:"ease-in-out",fill:"backwards"})}}
function castAt(o){if(RM)return;const b=$("board").getBoundingClientRect(),col=o?"#ff8fb0":"#6dffa8";
  puff(mkI("aw",`left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;border-radius:12px;background:radial-gradient(ellipse at 50% 50%,${col}55,${col}00 70%)`),[{opacity:0},{opacity:1,offset:.3},{opacity:0}],{duration:1300});
  for(let k=0;k<7;k++)puff(mkI("wd",`left:${b.left-40}px;top:${b.top+b.height*(.08+.84*k/6)}px;width:${b.width*.55}px;height:3px;background:linear-gradient(90deg,#fff0,${col},#fff0)`),[{transform:"translateX(0) scaleX(.3)",opacity:0},{opacity:.9,offset:.3},{transform:`translateX(${b.width*.8}px) scaleX(1.2)`,opacity:0}],{duration:900,delay:k*70,easing:"cubic-bezier(.3,.7,.2,1)",fill:"backwards"});
  for(let k=0;k<14;k++){const y=b.top+Math.random()*b.height,s=Math.random()<.5?-1:1;puff(mkI(o?"pt":"lf",`left:${b.left}px;top:${y}px`),[{transform:"translate(0,0) rotate(0) scale(.5)",opacity:0},{opacity:1,offset:.15},{transform:`translate(${b.width*.55}px,${s*30}px) rotate(${s*260}deg) scale(1)`,offset:.6},{transform:`translate(${b.width*1.05}px,${-s*20+30}px) rotate(${s*520}deg) scale(.7)`,opacity:0}],{duration:1200+Math.random()*500,delay:Math.random()*500,easing:"ease-in-out",fill:"backwards"})}}
function vanish2(c){if(RM)return;const h=$("hand").getBoundingClientRect(),m=3.5,sx=m*84,w=document.createElement("div");w.style.cssText=`position:fixed;left:${h.left}px;top:${h.top}px;width:${h.width}px;height:${h.height}px;pointer-events:none;z-index:40`;
  w.innerHTML=`<button class="card im nw${ART[c.n]?" ill ac-"+ART[c.n]:""}" style="--x:${sx}px;--y:${(m*m*2.4).toFixed(1)}px;--r:${m*4}deg;z-index:7;animation:wind .95s cubic-bezier(.16,1,.3,1) backwards,vcut .5s .42s ease-in forwards;--ac:${c.d==="f"?"#f4a6c0":"#8ccf9c"}"><b>${c.c}</b><i class="em">${c.e}</i><em>${c.n}</em><span class="tx"><span>${c.t}</span></span><small>${c.p==null?"✦":c.p}</small></button>`;
  document.body.appendChild(w);setTimeout(()=>w.remove(),1100);const x=h.left+h.width/2+sx,y=h.top+h.height*.5;
  vburst(x,y)}
function vburst(x,y){
  for(let k=0;k<14;k++){const a=Math.random()*6.28,d=50+Math.random()*80,s=Math.random()<.5?-1:1;puff(mkI(k%2?"pt":"lf",`left:${x+(Math.random()-.5)*60}px;top:${y+(Math.random()-.5)*90}px`),[{transform:"translate(0,0) rotate(0) scale(.5)",opacity:0},{opacity:1,offset:.25},{transform:`translate(${Math.cos(a)*d+30}px,${Math.sin(a)*d-50}px) rotate(${s*420}deg) scale(1)`,opacity:0}],{duration:1000+Math.random()*400,delay:520+Math.random()*300,easing:"ease-out",fill:"backwards"})}}
/* 相手の手札があふれたとき：裏面が手札の端に飛び込んで、光って消える。続けて起きたぶんは少しずらす */
function ovanish(){if(RM)return;const o=$("oh").getBoundingClientRect(),n=ovanish.n=(ovanish.n||0)+1,m=3.5,sx=m*104+(n-1)*46,sy=-m*m*4.8,w=document.createElement("div");
  w.className="ovf";w.style.cssText=`position:fixed;left:${o.left}px;top:${o.top}px;width:0;height:0;pointer-events:none;z-index:40`;
  w.innerHTML=bkHTML(typeof oppBk==="function"?oppBk():"std","oc flip",`--x:${sx}px;--y:${sy.toFixed(1)}px;--r:${-m*4}deg;animation:wind .95s cubic-bezier(.16,1,.3,1) backwards,vcut .6s .75s ease-in forwards`);
  document.body.appendChild(w);setTimeout(()=>{w.remove();ovanish.n--},1450);setTimeout(()=>vburst(o.left+sx,o.top+sy+40),330)}
const spill=(o,c)=>{yardHand(o,c);const s=S;setTimeout(()=>{if(S===s)o?ovanish():vanish2(c)},600)};
function inR(el,e){if(!el.classList.contains("on"))return false;const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
const DIS=new Set();
function vanish(c){if(RM)return;const h=$("hand").getBoundingClientRect(),x=Math.min(h.left+h.width/2+330,innerWidth-110),y=h.top+h.height*.45,g=mkI("cg",`left:${x-48}px;top:${y-68}px`);g.textContent=c.e;
  puff(g,[{opacity:0,transform:"translateY(30px) scale(.8)"},{opacity:1,transform:"none",offset:.25},{opacity:1,filter:"brightness(1.4)",offset:.55},{opacity:0,transform:"translateY(-14px) scale(1.12)",filter:"blur(5px) brightness(2)"}],{duration:1300,easing:"ease-out"});
  for(let k=0;k<16;k++){const a=Math.random()*6.28,d=60+Math.random()*90,s=Math.random()<.5?-1:1;puff(mkI(k%2?"pt":"lf",`left:${x+(Math.random()-.5)*60}px;top:${y+(Math.random()-.5)*90}px`),[{transform:"translate(0,0) rotate(0) scale(.5)",opacity:0},{opacity:1,offset:.25},{transform:`translate(${Math.cos(a)*d+30}px,${Math.sin(a)*d-50}px) rotate(${s*420}deg) scale(1)`,opacity:0}],{duration:1100+Math.random()*500,delay:500+Math.random()*350,easing:"ease-out",fill:"backwards"})}}
const SKIN=[{opacity:0,transform:"translateY(-34px) scale(.7) rotate(-8deg)",filter:"brightness(1.8)"},{opacity:1,transform:"translateY(4px) scale(1.08)",offset:.7},{opacity:1,transform:"none",filter:"none"}];
const battle=()=>{const b=$("bt");b.classList.remove("on");void b.offsetWidth;b.classList.add("on");return sleep(1500)};
function banner(t){const b=$("tb");b.textContent="Turn "+t;b.classList.remove("on");void b.offsetWidth;b.classList.add("on")}
$("go").onclick=commit;$("cc").onclick=()=>{if(S.busy||S.over||!S.st.length)return;planClear();render()};
$("sk0").onclick=e=>{if(S.busy||S.over||S.pk)return;
  const t=e.target.closest("[data-k]");if(!t)return;const k=+t.dataset.k,s=S.st[k];if(!s)return;S.st.splice(k,1);stockBack(s.card,s.h);render()};
const info=$("info"),INFO=info,finfo=$("finfo"),IC={f:"#f4a6c0",t:"#8ccf9c"};
const PF='<svg class="pf" width="242" height="334" viewBox="0 0 242 334"><defs><linearGradient id="pfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#fff6c0"/><stop offset="1" stop-color="#f2b020"/></linearGradient></defs><rect x="1.5" y="1.5" width="239" height="331" rx="20" pathLength="1"/></svg>';
/* 詳細（左：自分側 / 右：相手側）は画面端でなく、盤面のすぐ隣に出す */
const placeInfo=(el,right)=>{const r=$("board").getBoundingClientRect(),w=232,g=66;el.style.left=(right?Math.min(innerWidth-w-8,r.right+g):Math.max(8,r.left-w-g))+"px";if(right)el.style.right="auto"};
const showCard=(c,p,F)=>{const info=F?finfo:INFO;if(F){finfo._c=c;finfo._p=p}else clearTimeout(unpin.t);info.classList.remove("un");info.classList.toggle("pin",!F&&PIN===c);info.style.setProperty("--ac",IC[c.d]);
  if(info._n===c.n&&info.classList.contains("on")&&info.querySelector(".ib")){const w=info.querySelector(".pwr");if(w){w.className="pwr "+(p>c.p?"up":p<c.p?"dn":"");w.textContent=p==null?"✦":p}}
  else{info.innerHTML=ibHTML(c,p,false,false,false,true);info._n=c.n;fitPF(info)}
  placeInfo(info,!!F);info.classList.add("on");tiltKick()};
function setMana(m){const d=$("drop"),n=$("dn");if(d.dataset.v===String(m))return;const first=d.dataset.v===undefined;d.dataset.v=m;if(first){n.textContent=m;return}
  n.style.opacity=0;setTimeout(()=>{n.textContent=m;n.style.opacity=1;jig(1)},110)}
/* 相手のマナ（#pl1 の名札の下）。数字は前の値が消えて次が浮かび、増減（+n／-n）がふわっと出て消える */
function setOMana(m){const e=document.querySelector("#pl1 .om");if(!e)return;const old=+e.dataset.v;if(old===m)return;e.dataset.v=m;const n=e.querySelector("b");
  n.getAnimations().forEach(a=>a.cancel());n.textContent=m;n.animate([{opacity:0,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:450,delay:180,fill:"backwards",easing:"ease-out"});
  const gh=document.createElement("s");gh.textContent=old;e.append(gh);gh.animate([{opacity:1},{opacity:0,transform:"translateY(-6px)"}],{duration:300,fill:"forwards"}).onfinish=()=>gh.remove();
  const d=document.createElement("u");d.textContent=(m>old?"+":"")+(m-old);d.className=m>old?"up":"dn";e.append(d);
  d.animate([{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"none",offset:.2},{opacity:1,offset:.7},{opacity:0,transform:"translateY(-6px)"}],{duration:1500,fill:"forwards"}).onfinish=()=>d.remove()}
["contextmenu","dragstart","selectstart"].forEach(t=>document.addEventListener(t,e=>{if(!e.target.closest||!e.target.closest("input,select"))e.preventDefault()}));
function hoverInfo(t){
  const h=t.closest("[data-h]"),b=t.closest("#board [data-i]");let c=null,p=0;
  if(h){c=S.hand[0][+h.dataset.h];if(c)p=c.p}
  else if(b){const i=+b.dataset.i,x=S.board[i];if(x&&!S.hide.has(i)){c=x.card;p=pw(x,i)}else{const s=S.st.find(s=>s.cell===i);if(s){c=s.card;p=c.p}else if(S.fx&&S.fx.cs&&S.fx.cell===i)[c,p]=S.fx.cs[1]}}
  if(c)showCard(c,p);
  else info.classList.remove("on");
}
document.addEventListener("mouseover",e=>{if(!PIN&&!DR&&!e.target.closest("#finfo,.md"))hoverInfo(e.target)});
const HPOS=new WeakMap();/* 手札の前回位置（増減時に滑らかに動かすため） */
const HNUM=new WeakMap();/* 手札の数字の前回値（ポップ用） */
function render(){rcs();hcSync();
  $("turn").textContent=`ターン ${S.turn} / ${S.max}`;$("ffb").disabled=!!S.over;
  paint($("gl"),gauge(0,S.pop===0));paint($("gr"),gauge(1,S.pop===1));S.pop=null;
  setMana(left());setOMana(S.mana[1]);
  paint($("board"),S.board.map((b,i)=>{
    const hid=S.hide.has(i),x=b&&!hid?b.card:null,st=S.st.find(s=>s.cell===i)||(S.stk&&hid?S.stk[0].find(s=>s.cell===i):null),f=S.fx&&S.fx.cell===i?S.fx:null,r=Math.floor(i/6),c=i%6;
    let inner="";
    if(f&&f.k==="clash")inner=`<span class="cd" data-u="${keyOf(f)}">${f.txt}</span>`;
    else if(x){/* 常在効果で数値が変わったら、数字を少しポップ（再描画をまたいでも続きから。ラベルで隠れていた間の変化は見えた時に） */
      const sv=pwSt(b,i),now=Date.now();if(sv!==(b.sv||0)){b.sv=sv;b.spt=now}const age=now-(b.spt||0);
      inner=`<span class="cd${f?" drop":""}" data-u="${keyOf(x)}"><u class="ej${ART[x.n]?" ic ic-"+ART[x.n]:""}">${ART[x.n]?"":x.e}</u><small data-u="s${b.spt||0}"${age<550?` class="spop" style="animation-delay:-${age}ms"`:""}>${pw(b,i)}</small></span>`}
    else if(st)inner=`<span class="cd${S.land===i?" land":""}" data-u="${keyOf(st.card)}">${ART[st.card.n]?`<u class="ej ic ic-${ART[st.card.n]}"></u>`:st.card.e}<small>${st.card.p}</small></span>`;
    if(f&&f.gone)inner+=`<i class="gone" data-u="g${keyOf(f)}">${f.gone}</i>`;
    const cl=`cell${f&&f.sm?" sm":""}${r===2?" rb":""}${c===2?" cr":""}${x?" o"+b.o:""}${st?" st":""}${f?(f.k==="clash"?" clash"+(f.c?" fx-"+f.c:""):" fx"):""}${S.pk&&S.pk.cells&&S.pk.cells.includes(i)?(S.pk.soft?" tg tgs":" tg"):""}`;
    return`<button class="${cl}" data-i="${i}">${inner}</button>`}).join(""));
  /* 同じマスで次の演出が続くときは、マスの光だけ頭から（要素は作り直さない） */
  [...$("board").children].forEach((el,i)=>{const f=S.fx&&S.fx.cell===i?S.fx:null;if(f&&el._fx&&el._fx!==f){el.classList.remove("fx");void el.offsetWidth;el.classList.add("fx")}el._fx=f});
  const s=sums();paint($("cn"),s.map((v,i)=>{const w=v[0]>v[1]?" l0":v[1]>v[0]?" l1":"",pv=S.ps||[];return`<div class="cb${w}">${[0,1].map(o=>`<i data-u="${o}:${v[o]}" class="${o?"cp":"me"}${pv[i]&&pv[i][o]!==v[o]?" bump":""}">${v[o]}</i>`).join("<u>:</u>")}</div>`}).join(""));S.ps=s;
  S.land=null;paint($("areas"),s.map((v,i)=>`<span>${AN[i]}　<b class="me">${v[0]}</b> – <b class="cp">${v[1]}</b></span>`).join(""));
  paint($("ov"),[0,1,2,3].map(i=>{const q=S.jq[i];if(!q)return"<div></div>";const h=`<div class="q w${q.w}${q.n?" pop":""}${q.out?" out":""}">${q.t}</div>`;q.n=false;return h}).join(""));
  const dis=S.over||S.busy||!!S.pk;
  const hn=S.hand[0].length,stp=hn>1?Math.min([0,0,142,126,116,108,102,96][hn]||96,780/(hn-1)):0;
  const full=!S.board.some((x,j)=>!x&&!S.st.some(s=>s.cell===j));
  const D=c=>!planned(0,c)&&(c.c>left()||dis||(isAct(c)?!actT(0,c).length:full)),prevD=new Set(DIS);DIS.clear();S.hand[0].forEach(c=>{if(D(c))DIS.add(c)});
  /* コスト・パワーが前の描画から変わった数字は少しポップ（再描画をまたいでも続きから） */
  const hnow=Date.now(),hpop=c=>{let v=HNUM.get(c);if(!v)HNUM.set(c,v={c:c.c,p:c.p,ct:0,pt:0});if(v.c!==c.c){v.c=c.c;v.ct=hnow}if(v.p!==c.p){v.p=c.p;v.pt=hnow}
    return[v.ct,v.pt].map(t=>` data-u="n${t}"`+(hnow-t<550?` class="spop" style="animation-delay:-${hnow-t}ms"`:""))};
  paint($("hand"),S.hand[0].map((c,i)=>{const m=i-(hn-1)/2,hx=m*stp,hy=m*m*2.4,hr=m*4,pv=HPOS.get(c),mv=pv&&!(c.nw&&Date.now()-c.nw<1800)&&(Math.abs(pv.x-hx)>.5||Math.abs(pv.y-hy)>.5||Math.abs(pv.r-hr)>.3);HPOS.set(c,{x:hx,y:hy,r:hr});return`<button class="card${ART[c.n]?" ill ac-"+ART[c.n]:""}${mv?" mv":""}${S.dg===c?" dg":""}${S.pk&&S.pk.hand&&S.pk.hand.includes(i)?" pk":""}${c.nw&&Date.now()-c.nw<1800?" nw":""}" data-u="${keyOf(c)}" data-h="${i}" style="${mv?`--x0:${pv.x.toFixed(1)}px;--y0:${pv.y.toFixed(1)}px;--r0:${pv.r.toFixed(1)}deg;`:""}--x:${(m*stp).toFixed(1)}px;--y:${(m*m*2.4).toFixed(1)}px;--r:${(m*4).toFixed(1)}deg;z-index:${i};animation-delay:${(i*.09-(c.nw?(Date.now()-c.nw)/1000:0)).toFixed(2)}s;--ac:${c.d==="f"?"#f4a6c0":"#8ccf9c"}" ${DIS.has(c)?(prevD.has(c)?"data-dis":"data-dis data-fd"):""}${planned(0,c)?" data-plan":""}>${planned(0,c)?`<u class="pln">${isAct(c)?"使用":"配置"}予定</u>`:""}<b${hpop(c)[0]}>${c.c}</b><i class="em">${c.e}</i><em>${c.n}</em><span class="tx"><span>${c.t}</span></span><small${hpop(c)[1]}>${c.p==null?"✦":c.p}</small></button>`}).join(""));
  {const OBK=typeof oppBk==="function"?oppBk():"std",n=S.turn>0?S.hand[1].length+(S.ohx||0):0,pc=S.ohc||0,T=S.ohT||(S.ohT=[]),P=S.ohP||(S.ohP=[]),stp=n>1?Math.min(104,640/(n-1)):0,now=Date.now();
    for(let i=pc;i<n;i++)T[i]=now;T.length=n;S.ohc=n;
    paint($("oh"),Array.from({length:n},(_,i)=>{const m=i-(n-1)/2,x=m*stp,y=-m*m*4.8,r=-m*4,pv=P[i],nf=T[i]&&now-T[i]<1800,mv=pv&&!nf&&(Math.abs(pv.x-x)>.5||Math.abs(pv.y-y)>.5||Math.abs(pv.r-r)>.3);P[i]={x,y,r};
      return bkHTML(OBK,"oc flip"+(nf?" nw":"")+(mv?" mv":""),`${mv?`--x0:${pv.x.toFixed(1)}px;--y0:${pv.y.toFixed(1)}px;--r0:${pv.r.toFixed(1)}deg;`:""}--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--r:${r.toFixed(1)}deg;z-index:${i};animation-delay:${(i*.09-(nf?(now-T[i])/1000:0)).toFixed(2)}s`)}).join(""));P.length=n}
  if(S.fx&&!S.fx.fd){S.fx.fd=1;if(S.fx.k==="drop")windAt(S.fx.cell);else if(S.fx.k==="clash"&&/⚔/.test(S.fx.txt))clashAt(S.fx.cell)}
  $("end").textContent="";
  paint($("sk0"),sk0h());paint($("sk1"),sk1h());
  if(typeof fxScan==="function")try{fxScan()}catch{}/* 使い回すマスの装着エフェクトを合わせる */
  /* マウスを置いたままの詳細は、数字の変化だけ追いかける */
  if(!PIN&&!DR&&info.classList.contains("on")){const h=document.querySelector("#hand [data-h]:hover,#board [data-i]:hover");if(h)hoverInfo(h)}
  $("go").disabled=dis;$("cc").disabled=dis||!S.st.length;
  if(S.over&&!S.paid){S.paid=1;coinAdd(10)}
  const R=$("res"),k=S.over?(S.res==="あなたの勝ち"?"win":S.res==="CPUの勝ち"?"lose":"draw"):"";if(R.dataset.k!==k){R.dataset.k=k;R.className=k?"on "+k:"";R.textContent=k.toUpperCase();if(typeof plEnd==="function")plEnd();if(k&&!NET.on){const s0=S;setTimeout(()=>{if(S===s0&&S.over&&!NET.on)$("sres").classList.add("on")},2800)}}
}
$("board").onclick=e=>{
  const b=e.target.closest("[data-i]");if(!b||S.over||S.busy)return;
  const i=+b.dataset.i;
  if(S.board[i])return;
  const k=S.st.findIndex(s=>s.cell===i);
  if(k>=0){const s=S.st.splice(k,1)[0];stockBack(s.card,s.h)}
  render();
};
function gauge(o,pop){const N=S.win,R=46,r=R*Math.cos(Math.PI/5),V=k=>{const a=(-90+72*k)*Math.PI/180;return[R*Math.cos(a),R*Math.sin(a)]};
  const E=a=>{const u=(((a+90)%72)+72)%72,d=r/Math.cos((u-36)*Math.PI/180),t=a*Math.PI/180;return[d*Math.cos(t),d*Math.sin(t)]};
  const f=p=>p[0].toFixed(1)+","+p[1].toFixed(1);let sl="";
  for(let k=0;k<N;k++){const a0=-90+360*k/N,a1=-90+360*(k+1)/N,P=[[0,0],E(a0)];
    for(let j=0;j<5;j++){const v=-90+72*j;if(v>a0+1e-6&&v<a1-1e-6)P.push(V(j))}
    P.push(E(a1));sl+=`<polygon points="${P.map(f).join(" ")}" class="sl${k<S.pts[o]||(S.lose&&S.lose.o===o&&k===S.lose.k)?" on":""}${pop&&k===S.pts[o]-1?" new":""}${S.lose&&S.lose.o===o&&k===S.lose.k?" lose":""}"/>`}
  return`<svg viewBox="-52 -52 104 104">${sl}<defs><linearGradient id="gp${o}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(${o?"--cp":"--me"}) 30%,#fff)"/><stop offset="1" style="stop-color:var(${o?"--cp":"--me"})"/></linearGradient></defs><polygon class="pg" style="stroke:url(#gp${o})" points="${[0,1,2,3,4].map(k=>f(V(k))).join(" ")}"/></svg>`}
function arrow(d,x,y){
  const P0=[d.ox,d.oy],dx=x-P0[0],dy=y-P0[1],L=Math.hypot(dx,dy)||1,sg=d.sg!==undefined?d.sg:Math.max(-1,Math.min(1,(innerWidth/2-x)/(innerWidth*.14))),bd=d.bd||.2,C=[(P0[0]+x)/2+dy*bd*sg,(P0[1]+y)/2-dx*bd*sg];
  const B=t=>[(1-t)*(1-t)*P0[0]+2*(1-t)*t*C[0]+t*t*x,(1-t)*(1-t)*P0[1]+2*(1-t)*t*C[1]+t*t*y];
  const N=t=>{const tx=2*(1-t)*(C[0]-P0[0])+2*t*(x-C[0]),ty=2*(1-t)*(C[1]-P0[1])+2*t*(y-C[1]),m=Math.hypot(tx,ty)||1;return[-ty/m,tx/m]};
  const hl=Math.min(48,L*.5),tb=Math.max(.05,1-hl/(L*1.05)),n=20,Ls=[],Rs=[];
  for(let k=0;k<=n;k++){const t=tb*k/n,p=B(t),q=N(t),w=(4+22*Math.pow(k/n,1.3))/2;Ls.push([p[0]+q[0]*w,p[1]+q[1]*w]);Rs.push([p[0]-q[0]*w,p[1]-q[1]*w])}
  const bp=B(tb),bn=N(tb),hw=34;
  const pts=[...Ls,[bp[0]+bn[0]*hw,bp[1]+bn[1]*hw],[x,y],[bp[0]-bn[0]*hw,bp[1]-bn[1]*hw],...Rs.reverse()];
  d.g.firstChild.setAttribute("d","M"+pts.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L")+"Z");
}
/* 矢印は出てから約0.25秒かけて伸びる。アクションカードはどこに出しても同じなので、盤面の中央寄りへ向けた曲線の矢印に固定する */
const ease=t=>1-Math.pow(1-t,3);
function drawArrow(d,inF){if(!d||!d.g)return;const k=ease(Math.min(1,(performance.now()-d.t0)/250));let x,y;
  if(isAct(d.c)){const sr=$("sk0").getBoundingClientRect(),br=$("board").getBoundingClientRect();x=br.left+br.width/2;y=br.top+br.height*.62;/* 盤面の中央の少し下 */d.sg=d.ox<innerWidth/2?-1:1;d.bd=.55;d.g.style.display=""}
  else{x=d.mx;y=d.my;d.sg=undefined;d.bd=undefined;d.g.style.display=inF?"":"none"}
  arrow(d,d.ox+(x-d.ox)*k,d.oy+(y-d.oy)*k);if(k<1)d.raf=requestAnimationFrame(()=>drawArrow(DR===d?d:null,inF))}
let DR=null,JD=false;
$("hand").onpointerdown=e=>{
  const b=e.target.closest("[data-h]");if(!b||b.hasAttribute("data-dis")||b.hasAttribute("data-plan")||S.busy||S.over)return;
  b.classList.add("hold");/* 離すまで拡大したまま（矢印を引いてホバーが外れても縮まない） */
  DR={h:+b.dataset.h,c:S.hand[0][+b.dataset.h],b,x:e.clientX,y:e.clientY,on:false,g:null,cell:null};if(!PIN){const c=S.hand[0][DR.h];showCard(c,c.p)}$("board").style.setProperty("--pv",'"'+S.hand[0][DR.h].e+'"');$("board").style.setProperty("--pi",ART[S.hand[0][DR.h].n]?"var(--i-"+ART[S.hand[0][DR.h].n]+")":"none");
};
addEventListener("pointermove",e=>{
  if(!DR)return;
  if(!DR.on){if(Math.hypot(e.clientX-DR.x,e.clientY-DR.y)<8)return;
    DR.on=true;const r0=DR.b.getBoundingClientRect();DR.t0=performance.now();const dd=DR;dd.gt=setTimeout(()=>{if(DR===dd&&dd.on){S.dg=dd.c;dd.b.classList.add("dg")}},300);/* 矢印が伸びきってから、ドラッグ中の手札をグレーアウト（拡大したまま）。置いた時にストックへ入る */if(PIN){const c=DR.c;unpin();setTimeout(()=>{if(DR&&DR.on&&c)showCard(c,c.p)},240)}
    DR.ox=r0.left+r0.width/2;DR.oy=r0.top+6;
    const g=document.createElementNS("http://www.w3.org/2000/svg","svg");g.id="arrow";g.innerHTML="<path/>";document.body.appendChild(g);DR.g=g}
  DR.mx=e.clientX;DR.my=e.clientY;
  const fr=$("field").getBoundingClientRect(),inF=e.clientY>=fr.top&&e.clientY<=fr.bottom&&e.clientX>=fr.left&&e.clientX<=fr.right;drawArrow(DR,inF);
  const el=document.elementFromPoint(e.clientX,e.clientY),c=el&&el.closest?el.closest("[data-i]"):null;
  const i=!isAct(DR.c)&&c&&!S.board[+c.dataset.i]&&!S.st.some(s=>s.cell===+c.dataset.i)?c:null;
  if(DR.cell!==i){if(DR.cell)DR.cell.classList.remove("hv");if(i)i.classList.add("hv");DR.cell=i}
  DR.g.classList.toggle("ok",isAct(DR.c)?inF:!!DR.cell);
});
addEventListener("pointerup",ev=>{
  if(!DR)return;const d=DR;DR=null;d.b.classList.remove("hold");
  if(!d.on)return;
  JD=true;setTimeout(()=>JD=false,0);
  d.g.remove();if(!PIN)info.classList.remove("on");
  const fr=$("field").getBoundingClientRect(),ac=d.c;clearTimeout(d.gt);cancelAnimationFrame(d.raf);d.b.classList.remove("dg");S.dg=null;
  if(isAct(ac)){if(ev.clientY>=fr.top&&ev.clientY<=fr.bottom&&ev.clientX>=fr.left&&ev.clientX<=fr.right&&ac.c<=left())stockPut(ac,-1)}
  else if(d.cell){const i=+d.cell.dataset.i;if(ac.c<=left()&&stockPut(ac,i))S.land=i}
  if(d.cell)d.cell.classList.remove("hv");/* 置けなければ手札のまま（グレーアウトが戻る） */
  render();
});
addEventListener("pointercancel",()=>{if(DR)DR.b.classList.remove("hold");if(DR&&DR.cell)DR.cell.classList.remove("hv");if(DR&&DR.on){DR.g.remove();clearTimeout(DR.gt);cancelAnimationFrame(DR.raf)}S.dg=null;DR=null;render()});
function openBd(c,p){const bd=$("bdt");bd.innerHTML=detailHTML(c,p,"");bd.classList.add("on");info.classList.remove("on");fitPF(bd);introOn(bd);tiltKick()}
document.addEventListener("click",e=>{
  if(e.target.closest("#bdt")){if(!e.target.closest(".dkw"))$("bdt").classList.remove("on");return}
  if(JD||S.pk||e.target.closest(".md"))return;
  const fi=e.target.closest("#finfo");if(fi&&finfo._c){openBd(finfo._c,finfo._p);return}
  if(S.busy)return;
  const h=e.target.closest("[data-h]"),b=e.target.closest("#board [data-i]");let c=null,p=0;
  if(h){c=S.hand[0][+h.dataset.h];if(c)p=c.p}else if(b){const i=+b.dataset.i,x=S.board[i];if(x&&!S.hide.has(i)){c=x.card;p=pw(x,i)}}
  if(c)openBd(c,p)});
addEventListener("keydown",e=>{if(e.key==="Escape")$("bdt").classList.remove("on")});
document.addEventListener("click",e=>{const b=e.target.closest("#hmd button[data-hm]");if(!b)return;$("hand").classList.toggle("im",b.dataset.hm==="i");document.querySelectorAll("#hmd button").forEach(x=>x.classList.toggle("on",x===b))});
/* 盤面アイコンのライト: 一度マウスオーバーしたら、外しても最後まで流れる */
document.addEventListener("mouseover",e=>{const c=e.target.closest&&e.target.closest("#board .cell");if(!c||c.contains(e.relatedTarget))return;/* マスに入った時だけ */const j=c.querySelector(".ej.ic");if(!j||j.classList.contains("ics"))return;j.classList.add("ics");if(!j._sh){j._sh=1;j.addEventListener("animationend",ev=>{if(ev.animationName==="icsh")j.classList.remove("ics")})}});
setInterval(()=>{const c=$("cn");c.classList.add("sw");setTimeout(()=>c.classList.remove("sw"),3200)},30000);
