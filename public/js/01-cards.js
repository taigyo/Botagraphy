// カード: [絵,名前,種類,コスト,力,属性[],効果[],メイン,デッキ] 効果 w: p=配置 l=自エリア敗北時 s=継続 t=他カード配置時の誘発
const adj=i=>{const r=i/6|0,c=i%6,a=[];if(r)a.push(i-6);if(r<5)a.push(i+6);if(c)a.push(i-1);if(c<5)a.push(i+1);return a};
const fl=x=>!!x&&x.card.a.includes("花");
const SEL={af:(b,i)=>adj(i).filter(j=>fl(S.board[j])),ao:(b,i)=>adj(i).filter(j=>S.board[j]&&S.board[j].o!==b.o),of:(b,i)=>S.board.map((x,j)=>j).filter(j=>j!==i&&fl(S.board[j])&&S.board[j].o===b.o),me:(b,i)=>[i]};
const B=(n,s,t,w="p")=>({w,t,s:(n>0?"+":"")+n,k:n>0?"up":"dn",tg:n>0?(b,i)=>SEL[s](b,i).filter(j=>!noUp(j)):SEL[s],run:(b,i,T)=>T.forEach(j=>gb(j,n))});
const D=(n,t,ok)=>({w:"p",t,s:"+"+n+"枚",k:"up",ok:(b,i)=>S.deck[b.o].length>0&&(!ok||ok(b,i)),run:b=>{for(let k=0;k<n;k++)dr(b.o)}});
const TODO=t=>({w:"p",t,off:1});
const TX={p:'<u class="bd">配置</u>',a:'<u class="bd ua">使用</u>',l:"",s:"",t:"",e:"",h:"",x:"",m:"",d:'<u class="bd">撤去</u>',g:"",z:"",c:'<u class="bd">手札</u>',v:""};
const mk=([e,n,sub,c,p,a,f=[],m,d="f",tk,tok])=>({d,e,n,sub,c,p,a,f,m,tk,tok:!!tok,t:f.filter(x=>!x.hid).map(x=>TX[x.w]+x.t).join("<br>")||"効果なし"});
const adj8=i=>{const r=i/6|0,c=i%6,a=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const q=r+y,w=c+x;if((x||y)&&q>=0&&q<6&&w>=0&&w<6)a.push(q*6+w)}return a};
SEL.aa=(b,i)=>adj8(i).filter(j=>S.board[j]);
const isTr=x=>!!x&&x.card.a.includes("木");
SEL.at=()=>S.board.map((x,j)=>j).filter(j=>isTr(S.board[j]));
SEL.tn=(b,i)=>adj(i).filter(j=>isTr(S.board[j]));
const gm=(o,n)=>{S.mana[o]+=n;if(n>0)(S.mg||(S.mg=[0,0]))[o]=1;if(n>0)S.board.forEach((x,j)=>{if(x&&x.o===o&&x.card.f.some(f=>f.w==="m")){if(gb(j,1))(S.mq=S.mq||[]).push(j)}});
  /* 試練ルール（木）：効果でマナが増えたとき、ランダムな相手のカード1つ-n。S.rule.mp={n,boss?}（boss:1 ならCPU側だけ） */
  const mp=n>0&&S.rule&&S.rule.mp;if(mp&&(!mp.boss||o===1)){const T=S.board.map((x,j)=>j).filter(j=>S.board[j]&&S.board[j].o!==o);if(T.length){const j=T[RN(T.length)];if(gb(j,-mp.n)){(S.mq=S.mq||[]).push([j,-mp.n]);LG("fx",o,`試練ルール：${S.board[j].card.n}が-${mp.n}（${cellN(j)}）`)}}}};
// アカマツ(w:"h")が守るマス＝持ち主ごとの「周り8マス」。撤去が始まる前に撮るので、同時に撤去される場合も守られる
const guardSet=()=>{const g=[new Set(),new Set()];S.board.forEach((x,i)=>{if(x&&x.card.f.some(f=>f.w==="h"))adj8(i).forEach(j=>g[x.o].add(j))});return g};
const fadeOut=async ix=>{ix.forEach(i=>{const el=document.querySelector(`#board [data-i="${i}"] .cd`);if(el)el.classList.add("fo")});await sleep(700)};
const mq=async()=>{const q=S.mq||[];S.mq=[];for(const e of q){const[j,n]=Array.isArray(e)?e:[e,1];if(!S.board[j])continue;S.eff=1;showCard(S.board[j].card,pw(S.board[j],j),1);S.fx={cell:j,k:"clash",c:n<0?"debuff":"buff",txt:(n>0?"+":"")+n};render();await sleep(750)}};
const edge=i=>{const r=i/6|0,c=i%6;return r%5===0||c%5===0};
/* ---- 新カード用の共通部品 ---- */
// フジ(w:"z")の隣はパワーアップ不可。プラスの加算はすべて gb() を通す
const noUp=(j,o=(S.board[j]||{}).o)=>adj(j).some(k=>S.board[k]&&S.board[k].o!==o&&S.board[k].card.f.some(f=>f.w==="z"));
const gb=(j,n)=>{const x=S.board[j];if(!x||(n>0&&noUp(j))||(n<0&&noDn(j)))return false;x.bonus=(x.bonus||0)+n;return true};
const RN=n=>NET.on?prnd(n):rnd(n);   // 公開情報の乱数（オンラインは両端末で同じ列）
const byCard=n=>CARDS.find(c=>c.n===n);
const addHand=(o,n,ov)=>{const c={...byCard(n),...ov};if(S.hand[o].length<7){c.nw=Date.now();S.hand[o].push(c)}else spill(o,c)};
const addDeck=(o,n)=>{const D=S.deck[o];D.splice(rnd(D.length+1),0,NET.on&&o===1?PH():{...byCard(n)})};
let SPAWN_HINT=null;   // たんぽぽが咲くマスの指定（チュートリアル用。null なら通常どおりランダム）
/* デッキの出し入れはこの2つを通す。オンラインの相手の山札は伏せ札（枚数だけ）なので：
   deckTake＝条件に合う1枚を抜く。持ち主が選んで名前を送り、相手は受け取る（無ければ null）
   toDeck＝デッキに戻して混ぜる。相手側には伏せ札として積む */
const deckTake=async(o,fn)=>{if(NET.on&&o===1){const n=await netWait("out");if(!n)return null;S.deck[1].pop();return{...byCard(n)}}
  const D=S.deck[o],g=D.filter(fn),c=g.length?g[rnd(g.length)]:null;if(NET.on)netSend({k:"out",v:c?c.n:0});if(c)D.splice(D.indexOf(c),1);return c};
const toDeck=(o,...cs)=>{S.deck[o].push(...(NET.on&&o===1?cs.map(PH):cs));S.deck[o].sort(()=>Math.random()-.5)};
const grassToHand=async(o,at="草")=>{let c=await deckTake(o,x=>x.a.includes(at));if(!c)return;if(NET.on&&o===1)c=PH();
  if(S.hand[o].length<7){c.nw=Date.now();S.hand[o].push(c)}else spill(o,c)};
/* カードの移動はすべてここを通す。移動に反応する効果：mv＝自分が動いた／mw＝エリア内の自分のカードが動いた */
const mvCard=async(j,k)=>{const m=S.board[j];S.board[k]=m;S.board[j]=null;S.hide.delete(k);S.fx={cell:k,k:"drop"};render();await sleep(1425);
  for(const f of m.card.f)if(f.w==="mv")await fire(m,k,{...f,run:()=>S.board.forEach((x,c)=>{if(x&&x.o===m.o&&ar(c)===ar(k))gb(c,1)})});
  for(let c=0;c<36;c++){const x=S.board[c];if(!x||x.o!==m.o||ar(c)!==ar(j))continue;for(const f of x.card.f)if(f.w==="mw"&&!S.board[j])await fire(x,c,{...f,run:()=>spawnAt(x,j)})}};
// 増殖：隣接するランダムな空きマスに同じカードを1つ配置（配置扱い＝S.qで効果が発動）
const emAdj=(b,i)=>adj(i).filter(j=>!S.board[j]);   // 増殖先：自分の配置予約があるマスにも増殖する（あとで配置されるとき、コピーとパワー比較する）
const spawnAt=async(b,j)=>{S.board[j]={o:b.o,card:{...b.card}};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);(S.q=S.q||[]).push(j)};
const prolif=async(b,i)=>{const em=emAdj(b,i);if(!em.length)return false;await spawnAt(b,em[RN(em.length)]);return true};
const bonusAt=async(j,n,t1=800,t2=600)=>{const x=S.board[j];if(!x||(n>0&&noUp(j))||(n<0&&noDn(j)))return false;S.fx={cell:j,k:"clash",c:n<0?"debuff":"buff",txt:(n>0?"+":"")+n};render();await sleep(t1);gb(j,n);S.fx=null;render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add(n<0?"dn":"up");await sleep(t2);return true};
SEL.ad=(b,i)=>adj(i).filter(j=>S.board[j]);
SEL.mo=(b,i)=>S.board.map((x,j)=>j).filter(j=>j!==i&&S.board[j]&&S.board[j].o===b.o);
SEL.op=b=>S.board.map((x,j)=>j).filter(j=>S.board[j]&&S.board[j].o!==b.o);
const trCells=o=>{if(o===0&&!S.busy&&!S.deck[0].some(c=>c.a.includes("草")))return[];const pl=j=>S.busy?(S.ppl||[]).some(([c,w])=>c===j&&w===o):o===0&&S.st.some(s=>s.cell===j);return S.board.map((x,j)=>j).filter(j=>!S.board[j]&&!pl(j))};
// ドクダミ：互いのデッキにカードが飛び込む演出
const deckFx=async i=>{if(RM)return;const e=document.querySelector(`#board [data-i="${i}"]`);if(!e)return;const r=e.getBoundingClientRect(),x0=r.left+r.width/2-23,y0=r.top+r.height/2-35,h=$("hand").getBoundingClientRect(),b=$("board").getBoundingClientRect();
 [[h.left+h.width/2-23,h.top+h.height*.6,"#6dffa8"],[b.left+b.width/2-23,-80,"#ff8fb0"]].forEach(([x1,y1,col],k)=>puff(mkI("dfl ac-dm",`left:${x0}px;top:${y0}px;border-color:${col};box-shadow:0 0 14px ${col}`),[{transform:"scale(.3) rotate(-8deg)",opacity:0},{transform:"scale(1.15) rotate(0)",opacity:1,offset:.25},{transform:"scale(1.15) rotate(0)",opacity:1,offset:.42},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.35) rotate(${k?-14:14}deg)`,opacity:.15}],{duration:1300,delay:k*120,easing:"ease-in-out",fill:"backwards"}));
 await sleep(1450)};
const dkL=(b,i)=>adj(i).filter(j=>S.board[j]&&pw(S.board[j],j)<=1);
const prolifRsv={w:"p",t:"次のターン終了時、増殖する",s:"増殖予約",k:"up",run:b=>{b.pr=S.turn+1}};
const prolifGo={w:"e",hid:1,ok:(b,i)=>b.pr===S.turn&&emAdj(b,i).length>0,steps:[{s:"増殖",k:"up",run:async(b,i)=>{await prolif(b,i)}}]};
/* ---- 果物・ひまわり（第3弾）の部品 ---- */
const isFr=x=>!!x&&x.card.a.includes("果物");
SEL.az=(b,i)=>S.board.map((x,j)=>j).filter(j=>S.board[j]&&ar(j)===ar(i)&&!noUp(j));                          // このエリアのカードすべて（持ち主・属性を問わない。メロン）
SEL.nf=(b,i)=>adj(i).filter(j=>isFr(S.board[j])&&!noUp(j));                                                    // 隣接する果物
SEL.mf=o=>S.board.map((x,j)=>j).filter(j=>isFr(S.board[j])&&S.board[j].o===o&&!noUp(j));                        // 自分の果物すべて（追熟）
SEL.mc=o=>S.board.map((x,j)=>j).filter(j=>S.board[j]&&S.board[j].o===o&&!noUp(j));                             // 自分のカードすべて（ひまわりのタネ）
/* ポイントを増減する効果（リンゴ・マンゴー・スイカ・パイナップル）。0未満・勝利点超えにはならない。増えたときは得点の演出＋「ポイントが増えたとき」(w:"g") の誘発。
   勝利点に届いたら、その場で対戦が終わる（FIN を投げて commit が受ける） */
const gFire=async o=>{for(let i=0;i<36;i++){const b=S.board[i];if(b&&b.o===o)for(const f of b.card.f)if(f.w==="g")await fire(b,i,f)}};
const FIN={};   // ポイントが勝利点に届いた合図（commit が受けて、その場で対戦を終える）
const addPt=async(o,n)=>{const v=Math.max(0,Math.min(S.win,S.pts[o]+n))-S.pts[o];if(!v)return false;S.pts[o]+=v;S.pop=v>0?o:null;
  LG("pt",o,`${OWN(o)}のポイント${v>0?"+":""}${v}（得点 ${S.pts[0]}–${S.pts[1]}）`);
  if(v>0){render();flyPt(o);await sleep(1250);if(S.pts[o]>=S.win)throw FIN;await gFire(o)}
  else{S.lose={o,k:S.pts[o]};render();lostPt(o);await sleep(1100);S.lose=null;render()}return true};
/* 【手札】効果（w:"c"）＝手札にある間のコスト割引。card.c を書き換える（表示・マナ計算・CPUが自然に追従）。hc(持ち主)＝条件、n＝割引、hd＝いま掛かっている割引。
   コミット中は動かさない（マナの払い戻しとずれるため）。render() が毎回呼ぶ */
const hcSync=()=>{if(!S||S.busy)return;[0,1].forEach(o=>S.hand[o].forEach(c=>{const f=c.f&&c.f.find(x=>x.w==="c");if(!f)return;const want=f.hc(o)?(typeof f.n==="function"?f.n(o):f.n):0,cur=c.hd||0;if(want>cur){const d=Math.min(want-cur,c.c);c.c-=d;c.hd=cur+d}else if(want<cur){c.c+=cur-want;c.hd=want}}))};
/* ---- 野菜・アケビ（第4弾）の部品 ----
   「同じ列」＝そのマスの行と列を合わせた11マス（lnX）／「縦列」＝同じ列番号の6マス（lnC）／「横列」＝同じ行の6マス（lnR）。 */
const isVg=x=>!!x&&x.card.a.includes("野菜");
const lnR=i=>{const r=i/6|0;return[0,1,2,3,4,5].map(k=>r*6+k)},lnC=i=>[0,1,2,3,4,5].map(k=>k*6+i%6),lnX=i=>[...new Set([...lnR(i),...lnC(i)])];
const sameX=(i,j)=>(i/6|0)===(j/6|0)||i%6===j%6;
const cnC=(b,i)=>lnC(i).filter(j=>j!==i&&S.board[j]&&S.board[j].o===b.o).length,cnO=(b,i)=>lnR(i).filter(j=>S.board[j]&&S.board[j].o!==b.o).length;   // 縦列の自分の他のカード数／横列の相手カード数
/* ダイコン(w:"n")：同じ列の自分のカードは、パワーが減らない。マイナスの加算はすべて gb() を通す */
const noDn=(j,o=(S.board[j]||{}).o)=>!!S.board[j]?.card.f.some(f=>f.w==="ns")||S.board.some((d,k)=>d&&d.o===o&&d.card.f.some(f=>f.w==="n")&&sameX(j,k));
/* 葉面散布：このターン中の「同じ列+1」。S.ta＝[[持ち主,マス]…]（ターン終了で消える）。あとから置かれたカードにも効く */
const pwTa=(b,i)=>{const n=(S.ta||[]).filter(t=>t[2].has(b)).length;return n&&!noUp(i,b.o)?n:0};   // 使った時点で盤面にいたカードだけ（配置予定のカードには効かない）
SEL.og=(b,i)=>S.board.map((x,j)=>j).filter(j=>j!==i&&S.board[j]&&S.board[j].o===b.o&&S.board[j].card.a.includes("草")&&!noUp(j));   // 自分の他の草（アケビ）
TX.ns=TX.eat=TX.mv=TX.mw=TX.y="";TX.k=TX.c;TX.ye="【裏庭】";TX.n="";   // k＝手札にある間のターン終了時効果（カボチャ）／n＝常在（ダイコン）
/* パプリカ：配置誘発のたびに、区分（自分に利50％／どちらにも40％／相手に利10％）→表から効果を1つ（重みつき）。乱数はすべて RN（オンラインで両端末が同じ結果になる）。
   適用できるかの判定は公開情報だけで行う（手札・山札は枚数だけ）。相手の伏せ札は触れない＝持ち主の端末だけが書き換え、出すときのプランが c/p を運ぶ。
   影響の大きい撤去は重みを小さく。k は「パプリカの持ち主にとって」良いか悪いか（ラベルの色） */
let ppkR=null;
const ppkSd=o=>RN(2)?1-o:o,ppkSg=()=>RN(2)?1:-1,ppkM=()=>[1,1,1,2,2,3][RN(6)],ppkS=()=>[1,1,2][RN(3)],ppkN=n=>(n>0?"+":"")+n,ppkWho=(t,o)=>t===o?"自分":"相手",ppkK=(t,o,g)=>(t===o)===(g>0)?"up":"dn";
const ppkAll=()=>S.board.map((x,j)=>j).filter(j=>S.board[j]);
const ppkPick=(L,n)=>{L=[...L];const r=[];while(r.length<n&&L.length)r.push(L.splice(RN(L.length),1)[0]);return r};
const ppkFx=async(L,n)=>{const A=L.filter(j=>S.board[j]&&gb(j,n));S.fx=null;render();A.forEach(j=>{const e=document.querySelector(`#board [data-i="${j}"]`);if(e)e.classList.add(n<0?"dn":"up")});await sleep(900)};
const ppkRm=async L=>{L=L.filter(j=>S.board[j]);if(!L.length)return;const g=guardSet();S.fx=null;render();await fadeOut(L);RMW="パプリカの効果で";await rm(L,g);S.eff=0;if(!PIN)info.classList.remove("on");finfo.classList.remove("on")};
const ppkLn=()=>{const r=RN(2),x=RN(6);return{x,r,L:ppkAll().filter(j=>r?(j/6|0)===x:j%6===x),nm:r?`${x+1}行目`:`${x+1}列目`}};
/* 区分の割合：自分に利がある50％／どちらにもなりうる40％／相手に利がある10％。
   PPK_S＝「誰に・どちら向きに」が決まる系（引く・マナ・手札・山札・ポイント）。区分ごとに向きを決めて fn(o,対象,向き) を呼ぶ（向き＋＝対象に良い）。
   PPK_E＝盤面のランダム系（増減の向きもランダム＝どちらにもなりうる。撤去は重みを小さく） */
const PPK_S=[
 [30,(o,t,g)=>{if(g<0)return null;const n=[1,1,2,2,3][RN(5)];return{s:`${t===o?"":"相手"}${n}枚引く`,t:`${ppkWho(t,o)}が${n}枚引く`,k:t===o?"up":"dn",run:async()=>{for(let k=0;k<n;k++)dr(t);render();await sleep(900)}}}],
 [30,(o,t,g)=>{const n=ppkM();if(g<0&&!S.mana[t])return null;return{s:`${t===o?"":"相手"}マナ${ppkN(g*n)}`,t:`${ppkWho(t,o)}のマナ${ppkN(g*n)}`,k:ppkK(t,o,g),run:async()=>{if(g>0)gm(t,n);else S.mana[t]=Math.max(0,S.mana[t]-n);render();await sleep(900)}}}],
 [16,(o,t,g)=>{const H=S.hand[t];if(!H.length)return null;const d=ppkS(),i=RN(H.length);return{s:`${t===o?"":"相手"}手札コスト${ppkN(-g*d)}`,t:`${ppkWho(t,o)}の手札1枚のコスト${ppkN(-g*d)}`,k:ppkK(t,o,g),run:async()=>{const x=H[i];if(x&&!x.hid){const nc=Math.max(0,x.c-g*d),df=nc-x.c,pl=planned(t,x);if(df<0||!pl){x.c=nc;if(df<0&&pl)S.mana[t]-=df}}render();await sleep(900)}}}],
 [12,(o,t,g)=>{const H=S.hand[t];if(!H.length)return null;const d=ppkS(),i=RN(H.length);return{s:`${t===o?"":"相手"}手札パワー${ppkN(g*d)}`,t:`${ppkWho(t,o)}の手札1枚のパワー${ppkN(g*d)}`,k:ppkK(t,o,g),run:async()=>{const x=H[i];if(x&&!x.hid&&x.p!=null)x.p=Math.max(0,x.p+g*d);render();await sleep(900)}}}],
 [6,(o,t,g)=>{const D=S.deck[t];if(!D.length)return null;const d=ppkS(),i=RN(D.length),pc=RN(2);return{s:`${t===o?"":"相手"}山札${pc?"パワー":"コスト"}${ppkN(pc?g*d:-g*d)}`,t:`${ppkWho(t,o)}の山札1枚の${pc?"パワー":"コスト"}${ppkN(pc?g*d:-g*d)}`,k:ppkK(t,o,g),run:async()=>{const x=D[i];if(x&&!x.hid){if(pc){if(x.p!=null)x.p=Math.max(0,x.p+g*d)}else x.c=Math.max(0,x.c-g*d)}await sleep(700)}}}],
 [8,(o,t,g)=>{if(g<0&&!S.pts[t])return null;if(g>0&&S.pts[t]>=S.win)return null;return{s:`${t===o?"":"相手"}ポイント${ppkN(g)}`,t:`${ppkWho(t,o)}のポイント${ppkN(g)}`,k:ppkK(t,o,g),run:async()=>{await addPt(t,g)}}}]
];
const PPK_E=[
 [28,o=>{const L=ppkAll(),n=ppkSg()*ppkM(),j=L[RN(L.length)];return{s:`ランダム1枚${ppkN(n)}`,t:`ランダムなカード1枚${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx([j],n)}}],
 [14,o=>{const c=2+RN(3),n=ppkSg()*ppkS(),A=ppkPick(ppkAll(),c);return{s:`ランダム${A.length}枚${ppkN(n)}`,t:`ランダムなカード${A.length}枚${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(A,n)}}],
 [12,o=>{const a=RN(4),L=ppkAll().filter(j=>ar(j)===a);if(!L.length)return null;const n=ppkSg()*ppkS();return{s:`${AN[a]}エリア${ppkN(n)}`,t:`${AN[a]}エリアのカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(L,n)}}],
 [10,o=>{const l=ppkLn();if(!l.L.length)return null;const n=ppkSg()*ppkS();return{s:`${l.nm}${ppkN(n)}`,t:`${l.nm}のカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(l.L,n)}}],
 [8,o=>{const r=RN(6),c=RN(6),d=RN(2),L=ppkAll().filter(j=>{const y=j/6|0,z=j%6;return d?y-r===z-c:y-r===c-z});if(!L.length)return null;const n=ppkSg()*ppkS();return{s:`斜め${ppkN(n)}`,t:`斜めのカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(L,n)}}],
 [6,o=>{const L=ppkAll().filter(j=>edge(j)),n=ppkSg();return{s:`端${ppkN(n)}`,t:`端のカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(L,n)}}],
 [6,o=>{const L=[0,5,30,35].filter(j=>S.board[j]);if(!L.length)return null;const n=ppkSg()*[1,2][RN(2)];return{s:`四隅${ppkN(n)}`,t:`四隅のカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(L,n)}}],
 [6,o=>{const r=RN(6),p=RN(2),L=[0,1,2,3,4,5].filter(k=>k%2===p).map(k=>r*6+k).filter(j=>S.board[j]);if(!L.length)return null;const n=ppkSg();return{s:`1マス飛ばし${ppkN(n)}`,t:`${r+1}行目の1マス飛ばしのカードすべて${ppkN(n)}`,k:n>0?"up":"dn",run:()=>ppkFx(L,n)}}],
 [8,o=>{const L=ppkAll(),j=L[RN(L.length)];return{s:"ランダム1枚撤去",t:"ランダムなカード1枚を撤去",k:"dn",run:()=>ppkRm([j])}}],
 [2,o=>{const A=ppkPick(ppkAll(),2+RN(2));return{s:`ランダム${A.length}枚撤去`,t:`ランダムなカード${A.length}枚を撤去`,k:"dn",run:()=>ppkRm(A)}}],
 [1,o=>{const l=ppkLn();if(l.L.length<2)return null;return{s:`${l.nm}撤去`,t:`${l.nm}のカードすべてを撤去`,k:"dn",run:()=>ppkRm(l.L)}}]
];
const ppkPickW=(T,fn)=>{const tot=T.reduce((a,[w])=>a+w,0);let q=RN(tot),j=0;while(j<T.length-1&&q>=T[j][0]){q-=T[j][0];j++}return fn(T[j][1])};
const ppkRoll=o=>{for(let k=0;k<12;k++){const q=RN(100),c=q<50?0:q<90?1:2;let r=null;
  if(c===1)r=ppkPickW(PPK_E,f=>f(o));
  else{const op=c===0?[[o,1],[1-o,-1]]:[[1-o,1],[o,-1]];if(RN(2))op.reverse();r=ppkPickW(PPK_S,f=>{for(const[t,g]of op){const x=f(o,t,g);if(x)return x}return null})}
  if(r)return r}
  return PPK_S[0][1](o,o,1)};
/* 裏庭を使う効果の共通部品。非公開（hid）のカードは選ばない */
const yd=o=>(S.yard||(S.yard=[[],[]]))[o],ydList=(o,fn=()=>1)=>yd(o).filter(e=>!e.card.hid&&fn(e.card)),ydRand=(o,fn)=>{const L=ydList(o,fn);return L.length?L[RN(L.length)]:null};
const ydOut=(o,e)=>{const Y=yd(o),k=Y.indexOf(e);if(k>=0)Y.splice(k,1);ydLive()},body=c=>!c.a.includes("アクション");
/* 裏庭 o の e を owner の手札へ。増減していたパワーとコストは引き継ぐ */
const ydHand=(o,e,owner=o)=>{if(!e)return;ydOut(o,e);const c={...e.card,nw:Date.now()};if(c.p!=null&&e.bonus)c.p=Math.max(0,c.p+e.bonus);S.hand[owner].length<7?S.hand[owner].push(c):spill(owner,c)};
/* 裏庭の e を cells のどれかに置く（【配置】は発動しない） */
const ydPlace=async(o,e,cells)=>{if(!e||!cells.length||turnCount().yd[o]>=10)return;turnCount().yd[o]++;const j=cells.length>1?cells[RN(cells.length)]:cells[0];ydOut(o,e);S.board[j]={o,card:{...e.card},bonus:e.bonus};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);S.fx=null;(S.q=S.q||[]).push(j)};
const freeC=(fn=()=>1)=>[...Array(36).keys()].filter(j=>!S.board[j]&&!(S.pend&&S.pend.has(j))&&fn(j));
const yardTurnEnd=async()=>{for(const o of[0,1])for(const e of ydList(o,c=>c.f.some(f=>f.w==="ye"))){if(!freeC().length)break;gm(o,1);await ydPlace(o,e,freeC())}};
/* 手札を1枚選んで抜く（デッキに戻す／捨てる） */
const takeHand=async(o,msg)=>{const H=S.hand[o];if(!H.length)return null;const k=await pick(o,{hand:H.map((c,k)=>k),msg}),c=H.splice(k,1)[0];if(c)planCancel(o,c);return c};
const CARDS=[
["🌷","クロッカス","ダッチ・クロッカス",1,1,["花"],[{w:"p",t:"マナ+1",s:"マナ+1",k:"up",run:b=>{gm(b.o,1)}}]],
["🌺","ポピー","アイスランドポピー",1,4,["花"],[B(-4,"me","このエリアが負けたとき-4","l")]],
["🤍","カスミソウ","アルタイル",2,2,["花"],[B(1,"af","隣接する花すべて+1")]],
["🌷","チューリップ","アペルドーン",2,2,["花"],[D(1,"隣接する花があれば、1枚引く",(b,i)=>SEL.af(b,i).length>0)]],
["🪻","パンジー","普及種",2,2,["花"],[{w:"s",t:"隣接する花の数だけ+1",pw:(b,i)=>SEL.af(b,i).length}]],
["🌼","たんぽぽ","セイヨウタンポポ",2,2,["花"],[{w:"p",t:"デッキ内のたんぽぽをすべて咲かせる",s:"咲かせる",k:"up",hvf:b=>S.deck[b.o].filter(c=>c.n==="たんぽぽ").length,run:async(b,i,T,k)=>{const L=[];if(NET.on&&b.o===1){S.deck[1].splice(0,k);for(let n=0;n<k;n++)L.push({...CARDS.find(c=>c.n==="たんぽぽ")})}else{L.push(...S.deck[b.o].filter(c=>c.n==="たんぽぽ"));S.deck[b.o]=S.deck[b.o].filter(c=>c.n!=="たんぽぽ")}for(const c of L){const em=S.board.map((x,j)=>j).filter(j=>!S.board[j]&&(!S.pl[j]||S.pl[j].every(x=>x!==b.o)));if(!em.length)break;const j=(SPAWN_HINT&&SPAWN_HINT(em))??em[prnd(em.length)];S.board[j]={o:b.o,card:c};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);S.q.push(j)}}}]],
["💙","ネモフィラ","インシグニスブルー",3,3,["花"],[D(1,"1枚引く"),{w:"s",t:"4~5ターン目の間、+5",pw:()=>S.turn>=4&&S.turn<=5?5:0}]],
["💜","ラベンダー","コスミックブルー",3,4,["花"],[{w:"p",t:"自分の手札を1枚選んでデッキに戻す",s:"戻す",k:"up",ok:b=>S.hand[b.o].length>0,run:async b=>{const H=S.hand[b.o],i=await pick(b.o,{hand:H.map((c,k)=>k),msg:"デッキに戻す手札を選んでください"});const c=H.splice(i,1)[0];planCancel(b.o,c);toDeck(b.o,c)}},D(2,"2枚引く")]],
["🪻","すみれ","ゲンジスミレ",3,1,["花"],[{w:"t",n:2,t:"隣接マスに配置した自分の他の花を+2する",on:(sb,si,nb,ni)=>nb.o===sb.o&&adj(si).includes(ni)&&fl(nb)}]],
["🏵️","マリーゴールド","ボナンザ",4,4,["花"],[B(-2,"ao","隣接する相手すべて-2")]],
["🌸","スイートピー","ステラ",4,4,["花"],[{w:"p",t:"自分の他の花を1つ選び、+2して移動",s:"移動",k:"up",ok:(b,i)=>SEL.of(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:SEL.of(b,i),msg:"+2して移動する花を選んでください"});gb(j,2);S.fx=null;render();const em=S.board.map((x,k)=>k).filter(k=>!S.board[k]&&(!S.pl[k]||S.pl[k].every(x=>x!==b.o)));if(!em.length)return;const k=await pick(b.o,{cells:em,msg:"移動先のマスを選んでください"});await mvCard(j,k)}}]],
["🤍","ゆり","カサブランカ",6,3,["花"],[D(2,"2枚引く"),B(3,"me","このエリアが負けたとき+3","l")]],
["🌺","牡丹","花王",7,8,["花","メイン"],[B(2,"of","他の自分の花をすべて+2")],1,"f","牡丹のはなびら"],
["🌸","牡丹のはなびら","トークン",0,null,["アクション","花"],[{w:"a",t:"自分の花を1つ選び+2",msg:"+2する花を選んでください",cells:o=>S.board.map((x,j)=>j).filter(j=>fl(S.board[j])&&S.board[j].o===o),use:async(o,j)=>{if(!S.board[j])return;gb(j,2);render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add("up");await sleep(900)}}],0,"f",void 0,1]
,["🤍","ハナミズキ","クラウドナイン",2,2,["木"],[{w:"p",t:"自分の手札の木を1つ選び、-1コスト",s:"-1コスト",k:"up",hvf:b=>S.hand[b.o].some(c=>c.a.includes("木")&&c.c>0),run:async b=>{const H=S.hand[b.o],ix=H.map((c,k)=>k).filter(k=>H[k].hid||(H[k].a.includes("木")&&H[k].c>0));const i=await pick(b.o,{hand:ix,msg:"-1コストにする木を選んでください"});if(H[i]&&!H[i].hid&&H[i].c>0){H[i].c--;if(planned(b.o,H[i]))S.mana[b.o]++/* 支払い済みの予定カードは、下がったぶんを返す */}}}],void 0,"t"],
["🌲","アカマツ","多行松",3,1,["木"],[{w:"h",t:"周囲の自分の木が撤去されたとき、代わりにそれを-1コストして手札に加える"}],void 0,"t"],
["🌿","ツゲ","キンメツゲ",2,2,["木"],[{w:"x",t:"端にいる間、隣接するカードが撤去されたとき、+1マナ",on:j=>edge(j)}],void 0,"t"],
["🌸","桜","ソメイヨシノ",2,2,["木","花"],[{w:"p",t:"次ターン終了時、これを撤去し、+2マナ",s:"撤去予約",k:"up",run:b=>{b.rm=S.turn+1}},{w:"e",hid:1,tg:SEL.me,ok:b=>b.rm===S.turn,steps:[{run:async(b,i)=>{await fadeOut([i]);const r=await rm([i]);if(!r.length)return false}},{s:"+2マナ",k:"up",run:b=>{gm(b.o,2)}}]}],void 0,"t"],
["🌼","モクセイ","キンモクセイ",3,2,["木","花"],[B(-1,"aa","周囲のカードすべて-1")],void 0,"t"],
["🍁","もみじ","イロハモミジ",4,5,["木"],[{w:"t",t:"このエリアに自分の木を配置したとき、+1マナ",s:"+1マナ",on:(sb,si,nb,ni)=>nb.o===sb.o&&ar(ni)===ar(si)&&nb.card.a.includes("木"),run:sb=>{gm(sb.o,1)}}],void 0,"t"],
["🍂","イチョウ","藤九郎",5,5,["木"],[{w:"e",t:"ターン終了時、+1マナ",s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}],void 0,"t"]
,["🍃","柳","シダレヤナギ",3,3,["木"],[{w:"l",t:"このエリアが負けたとき、-2し、1枚引き、+1マナ",tg:SEL.me,steps:[{s:"-2",k:"dn",hl:1,run:(b,i)=>{gb(i,-2)}},{s:"1枚引く",k:"up",run:b=>{if(!S.deck[b.o].length)return false;dr(b.o)}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["✂️","剪定","せんてい",1,null,["アクション","木"],[{w:"a",t:"1つの木を+2し、+1マナ",msg:"+2する木を選んでください",cells:()=>SEL.at(),use:async(o,j)=>{const x=S.board[j];if(!x)return;S.fx={cell:j,k:"clash",c:"buff",txt:"+2"};render();await sleep(900);gb(j,2);S.fx=null;render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add("up");await sleep(700);S.fx={cell:j,k:"clash",c:"buff",txt:"+1マナ"};render();await sleep(900);gm(o,1);S.fx=null;render()}}],void 0,"t"],
["🪴","ギボウシ","パトリオット",1,1,["草"],[{w:"s",t:"隣接する木がある間、+2",pw:(b,i)=>SEL.tn(b,i).length?2:0}],void 0,"t"],
["🌳","ケヤキ","会津欅",6,3,["木"],[{w:"p",t:"自ポイントの数だけ+1マナ",s:"+マナ",k:"up",ok:b=>S.pts[b.o]>0,run:b=>{gm(b.o,S.pts[b.o])}},{w:"m",t:"効果によって自分のマナが増えたとき、+1"}],void 0,"t"],
["🌲","スギ","屋久杉",12,10,["木","メイン"],[{w:"p",t:"周囲のカードをすべて撤去し、そこに「神樹の根」を生やす",s:"撤去",k:"dn",tg:SEL.aa,run:async(b,i,T)=>{const g=guardSet(),root=CARDS.find(c=>c.n==="神樹の根");S.fx=null;render();for(const j of T){if(!S.board[j])continue;await fadeOut([j]);const r=await rm([j],g);if(!r.length)continue;if(S.board[j])continue;S.board[j]={o:b.o,card:{...root}};S.fx={cell:j,k:"drop"};render();await sleep(900);S.fx=null;render();S.q.push(j)}}}],1,"t","神樹の根"],
["🌱","神樹の根","トークン",1,2,["木"],[{w:"e",t:"ターン終了時、-1し、+1マナ",tg:SEL.me,steps:[{s:"-1",k:"dn",hl:1,run:(b,i)=>{gb(i,-1)}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],0,"t",void 0,1],
["🌺","ウメ","南高梅",2,5,["木","花"],[{w:"e",t:"ターン終了時、ターン中効果によって自分のマナが増えていなければ、-2",s:"-2",k:"dn",tg:SEL.me,ok:b=>!(S.mg&&S.mg[b.o]),run:(b,i)=>{gb(i,-2)}}],void 0,"t"]
,["🌿","アイビー","ピッツバーグ",1,3,["草"],[{w:"p",t:"「アイビー」を相手の手札に加える",s:"相手の手札へ",k:"up",run:b=>{addHand(1-b.o,"アイビー")}}],void 0,"t"],
["🍃","ナツヅタ","",2,1,["草"],[{...prolifRsv},{...prolifGo},{w:"p",t:"隣接するカード1つ-1",s:"-1",k:"dn",ok:(b,i)=>SEL.ad(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:SEL.ad(b,i),msg:"-1する隣接カードを選んでください"});await bonusAt(j,-1)}}],void 0,"t"],
["🪻","フジ","ノダフジ",3,4,["草"],[{w:"z",t:"隣接する相手カードはパワーアップできない"}],void 0,"t"],
["🌾","エノコログサ","",2,3,["草"],[{w:"t",t:"隣接マスに相手カードが配置されたとき、自分のデッキから草を1つ手札に加える",s:"草を手札へ",k:"up",on:(sb,si,nb,ni)=>nb.o!==sb.o&&adj(si).includes(ni),hvf:b=>S.deck[b.o].some(c=>!c.hid&&c.a.includes("草"))?1:0,run:sb=>grassToHand(sb.o)}],void 0,"t"],
["🌼","アサガオ","アーリーコール",2,1,["花","草"],[{w:"s",t:"奇数ターン+2",pw:()=>S.turn%2?2:0},{w:"p",t:"「トレリス」を手札に加える",s:"+トレリス",k:"up",run:b=>{addHand(b.o,"トレリス")}}],void 0,"t"],
["☘️","カタバミ","",0,1,["草"],[{w:"x",t:"隣接するカードが撤去されたとき、そこに増殖する",s:"増殖",k:"up",on:()=>true,can:(b,j,i)=>!S.board[i],run:async(b,j,i)=>{if(S.board[i])return;await spawnAt(b,i)}}],void 0,"t"],
["🌱","ミント","スペアミント",0,1,["草"],[{w:"d",t:"「ミント」を2つ手札に加える",s:"+ミント×2",k:"up",run:b=>{addHand(b.o,"ミント");addHand(b.o,"ミント")}}],void 0,"t"],
["💮","クレマチス","白万重",4,5,["花","草"],[{w:"p",t:"自分の他のカード2つを-1し、相手のカード1つ-4",s:"-1 / -4",k:"dn",ok:(b,i)=>SEL.mo(b,i).length>0,run:async(b,i)=>{const a=[];for(let n=0;n<2;n++){const L=SEL.mo(b,i).filter(j=>!a.includes(j));if(!L.length)break;a.push(await pick(b.o,{cells:L,msg:`-1する自分の他のカードを選んでください（${n+1}/2）`}))}
 for(const j of a)await bonusAt(j,-1);const O=SEL.op(b,i);if(O.length){const j=await pick(b.o,{cells:O,msg:"-4する相手のカードを選んでください"});await bonusAt(j,-4)}}}],void 0,"t"],
["🍓","イチゴ","オランダイチゴ",2,3,["果物"],[{w:"g",t:"自分のポイントが増えたとき、「イチゴ」を手札に加える",s:"+イチゴ",k:"up",run:b=>{addHand(b.o,"イチゴ")}}],void 0,"t"],
["💠","ツルニチニチソウ","",1,2,["草"],[D(2,"このエリアに5枚以上あれば、2枚引く",(b,i)=>S.board.filter((x,j)=>x&&ar(j)===ar(i)).length>=5)],void 0,"t"],
["🍀","シロツメクサ","",2,1,["草"],[{w:"p",t:"50%の確率で増殖し、マナ+1",s:"増殖?",k:"up",pre:(b,i)=>{if(!emAdj(b,i).length)return false;if(RN(2))return false},steps:[{s:"増殖",k:"up",run:async(b,i)=>{if(!await prolif(b,i))return false}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["🥬","ドクダミ","",1,1,["草"],[{w:"p",t:"隣接するパワー1以下のカードを1つ撤去し、「ドクダミ」を互いのデッキに加える",s:"撤去",k:"dn",ok:(b,i)=>dkL(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:dkL(b,i),msg:"撤去する隣接カードを選んでください"});S.fx=null;render();await fadeOut([j]);const r=await rm([j]);if(r.length){S.eff=1;showCard(b.card,b.card.p,1);addDeck(0,"ドクダミ");addDeck(1,"ドクダミ");await deckFx(i)}}}],void 0,"t"],
["🌿","クズ","",4,1,["草","メイン"],[{...prolifRsv},{...prolifGo},B(-2,"ao","隣接するすべての相手-2")],1,"t","トレリス"],
["🪜","トレリス","トークン",1,null,["アクション","草"],[{w:"a",t:"自分のデッキから草を1つ、ランダムな空きマスに生やす",rnd:1,cells:trCells,
 use:async o=>{const E=trCells(o);if(!E.length)return;const j=E[RN(E.length)];const c=await deckTake(o,c=>c.a.includes("草"));if(!c)return;
  S.board[j]={o,card:c};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);(S.q=S.q||[]).push(j)}}],0,"t",void 0,1]
,["🍌","バナナ","キャベンディッシュ",1,1,["果物"],[{w:"g",t:"自分のポイントが増えるたび、+1",s:"+1",k:"up",tg:(b,i)=>noUp(i)?[]:[i],run:(b,i)=>{gb(i,1)}}],void 0,"t"],
["🍇","ブドウ","巨峰",3,3,["果物"],[{w:"p",t:"1枚引き、自分のポイントが3ならマナ+2",s:"引く",k:"up",steps:[{s:"1枚引く",k:"up",ok:b=>S.deck[b.o].length>0,run:b=>{dr(b.o)}},{s:"+2マナ",k:"up",ok:b=>S.pts[b.o]===3,run:b=>{gm(b.o,2)}}],av:(c,b)=>AI_V.draw+(S.pts[b.o]===3?AI_V.mana*2:0)}],void 0,"t"],
["🌻","ひまわり","タイタン",6,6,["花","メイン"],[{w:"s",t:"偶数ターン+4",pw:()=>S.turn%2===0?4:0},{w:"e",t:"ターン終了時、「ひまわりのタネ」を1つ手札に加える",s:"+ひまわりのタネ",k:"up",av:c=>1.1*Math.min(c.tl,4),run:b=>{addHand(b.o,"ひまわりのタネ")}}],1,"t","ひまわりのタネ"],
["🌻","ひまわりのタネ","トークン",0,null,["アクション","花"],[{w:"a",t:"自分のカード1つ+1",msg:"+1するカードを選んでください",cells:o=>SEL.mc(o),use:async(o,j)=>{await bonusAt(j,1)}}],0,"t",void 0,1],
["🥝","キウイ","ヘイワード",2,1,["果物"],[{w:"p",t:"自分のポイントの数だけ、ランダムな相手-1",s:"-1 × ポイント",k:"dn",ok:b=>S.pts[b.o]>0&&SEL.op(b).length>0,run:async b=>{const n=S.pts[b.o];for(let k=0;k<n;k++){const O=SEL.op(b);if(!O.length)break;await bonusAt(O[RN(O.length)],-1,520,380)}},av:(c,b)=>{const L=SEL.op(b).sort((x,y)=>pw(S.board[y],y)-pw(S.board[x],x));for(let k=0;k<S.pts[b.o]&&L.length;k++)c.vb(L[k%L.length],-1);return 0}}],void 0,"t"],
["🍋","レモン","ユーレカ",2,2,["果物"],[{w:"p",t:"相手のマナ-1、自分が3ポイント以上なら-2",s:"相手のマナ減",k:"dn",cd:b=>S.mana[1-b.o]>0,run:b=>{const o=1-b.o,n=S.pts[b.o]>=3?2:1;S.mana[o]=Math.max(0,S.mana[o]-n)},av:(c,b)=>AI_V.mana*(S.pts[b.o]>=3?2:1)*.6}],void 0,"t"],
["🥭","マンゴー","アーウィン",3,5,["果物"],[{w:"p",t:"相手のポイント+1",s:"相手+1点",k:"dn",run:async b=>{await addPt(1-b.o,1)},av:()=>-AI_PT},{w:"p",t:"自分のポイント+1",s:"+1点",k:"up",run:async b=>{await addPt(b.o,1)},av:()=>AI_PT}],void 0,"t"],
["🍈","メロン","アンデスメロン",4,4,["果物"],[{w:"g",t:"自分のポイントが増えるたび、このエリアのカードすべて+1し、マナ+1",tg:SEL.az,steps:[{s:"+1",k:"up",hl:1,run:(b,i,T)=>{T.forEach(j=>gb(j,1))}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["🍊","ミカン","宮川早生",2,1,["果物"],[{w:"s",t:"自分のポイントの数分+1",pw:b=>S.pts[b.o]}],void 0,"t"],
["🍑","モモ","白鳳",3,4,["果物"],[{w:"p",t:"自分が2ポイントなら、マナ+3",s:"+3マナ",k:"up",cd:b=>S.pts[b.o]===2,run:b=>{gm(b.o,3)},av:(c,b)=>S.pts[b.o]===2?AI_V.mana*3:0},{w:"t",t:"隣接マスに相手のカードが配置されたとき、-2",s:"-2",k:"dn",bad:1,av:-1,tg:SEL.me,on:(sb,si,nb,ni)=>nb.o!==sb.o&&adj(si).includes(ni),run:(sb,j)=>{gb(j,-2)}}],void 0,"t"],
["🍐","ナシ","幸水",3,2,["果物"],[{w:"p",t:"次ターン終了時、マナ+2",s:"マナ予約",k:"up",av:()=>AI_V.mana*2*.7,run:b=>{b.mr=S.turn+1}},{w:"e",hid:1,t:"予約していたマナ+2",tg:SEL.me,ok:b=>b.mr===S.turn,steps:[{s:"+2マナ",k:"up",run:b=>{gm(b.o,2)}}]},{w:"c",t:"自分のポイントが2か3ならコスト-2",n:2,hc:o=>S.pts[o]===2||S.pts[o]===3}],void 0,"t"],
["🍍","パイナップル","MD-2",2,2,["果物"],[{w:"p",t:"自分のポイントを-1し、相手のランダムなカード2つ-2",s:"-1点 / -2 × 2",k:"dn",ok:b=>S.pts[b.o]>0&&SEL.op(b).length>0,steps:[{s:"-1点",k:"dn",run:async b=>{if(!await addPt(b.o,-1))return false}},{s:"-2",k:"dn",run:async b=>{const L=SEL.op(b),a=[];while(a.length<2&&L.length)a.push(L.splice(RN(L.length),1)[0]);for(const j of a)await bonusAt(j,-2)}}],av:(c,b)=>{const L=SEL.op(b),v=-2*Math.min(1,2/L.length);L.forEach(j=>c.vb(j,v));return -AI_PT*.7}}],void 0,"t"],
["🍎","リンゴ","サンふじ",6,1,["果物","メイン"],[{w:"p",t:"自分のポイント+1",s:"+1点",k:"up",av:()=>AI_PT,run:async b=>{await addPt(b.o,1)}},{w:"v",t:"このエリアが勝ったとき+3",s:"+3",k:"up",tg:(b,i)=>noUp(i)?[]:[i],run:(b,i)=>{gb(i,3)}}],1,"t","追熟"],
["🍎","追熟","トークン",0,null,["アクション","果物"],[{w:"a",t:"手札の果物をすべて+1",rnd:1,cells:o=>S.hand[o].map((c,k)=>k).filter(k=>S.hand[o][k].hid||(S.hand[o][k].p!=null&&S.hand[o][k].a.includes("果物"))),use:async o=>{S.hand[o].forEach(c=>{if(!c.hid&&c.p!=null&&c.a.includes("果物"))c.p++});render();if(o===0)document.querySelectorAll("#hand [data-h]").forEach(e=>e.classList.add("up"));await sleep(900)}}],0,"t",void 0,1],
["🍒","サクランボ","ビング",1,1,["果物"],[{w:"p",t:"隣接する1つの果物+1、自分が2ポイント以下なら+2",s:"+1 / +2",k:"up",ok:(b,i)=>SEL.nf(b,i).length>0,run:async(b,i)=>{const L=SEL.nf(b,i);if(!L.length)return;const n=S.pts[b.o]<=2?2:1,j=await pick(b.o,{cells:L,msg:`+${n}する隣接の果物を選んでください`});await bonusAt(j,n)},av:(c,b,i)=>{const L=SEL.nf(b,i).filter(j=>aiOwn(c,j));if(L.length)c.vb(L[0],S.pts[b.o]<=2?2:1);return 0}}],void 0,"t"],
["🍉","スイカ","クリムゾン・スイート",5,5,["果物"],[{w:"p",t:"自分のポイント-1",s:"-1点",k:"dn",cd:b=>S.pts[b.o]>0,av:()=>-AI_PT,run:async b=>{await addPt(b.o,-1)}},{w:"e",t:"ターン終了時、1枚引き、15%の確率でこれを撤去し、自分のポイント+2",s:"撤去",k:"dn",tg:SEL.me,av:c=>AI_V.draw*Math.min(c.tl,4)*.9,steps:[{s:"+1枚",k:"up",ok:b=>S.deck[b.o].length>0,run:b=>{dr(b.o)}},{s:"撤去",k:"dn",ok:()=>RN(100)<15,run:async(b,i)=>{await fadeOut([i]);const r=await rm([i]);if(!r.length)return false}},{s:"+2点",k:"up",run:async b=>{await addPt(b.o,2)}}]}],void 0,"t"]

/* ---- 野菜・アケビ（第4弾・15枚）。すべて d:"t"。絵のキーは akb asp brc dkn edm jgi kbc kbt kyr nsu njn ppk tmg tmt yms ---- */
,["🍇","アケビ","五葉アケビ",4,4,["果物"],[{w:"p",t:"自分のポイントを-1し、他の自分のすべての草+1",s:"-1点 / +1",k:"dn",ok:(b,i)=>S.pts[b.o]>0,tg:SEL.og,steps:[{s:"-1点",k:"dn",run:async b=>{if(!await addPt(b.o,-1))return false}},{s:"+1",k:"up",hl:1,run:(b,i,T)=>{T.forEach(j=>gb(j,1))}}],av:(c,b,i)=>{SEL.og(b,i).forEach(j=>c.vb(j,1));return -AI_PT}}],void 0,"t"],
["🌱","アスパラガス","ウェルカム",2,2,["野菜"],[{w:"p",t:"相手のポイントの方が多ければ、次ターン終了時、1枚引き、+1マナ",s:"次ターンに予約",k:"up",cd:b=>S.pts[1-b.o]>S.pts[b.o],run:b=>{b.rs=S.turn+1},av:(c,b)=>S.pts[1-b.o]>S.pts[b.o]?(AI_V.draw+AI_V.mana)*.8:0},{w:"e",hid:1,t:"予約していた1枚引き、+1マナ",tg:SEL.me,ok:b=>b.rs===S.turn,steps:[{s:"+1枚",k:"up",ok:b=>S.deck[b.o].length>0,run:b=>{dr(b.o)}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["🥦","ブロッコリー","カラブレーゼ",5,5,["野菜"],[{w:"p",t:"このカードよりコストが2低く、パワーが1低い「ブロッコリー」を手札に加える",s:"+ブロッコリー",k:"up",cd:b=>b.card.p-1>0,run:b=>{addHand(b.o,"ブロッコリー",{c:Math.max(0,b.card.c-2),p:b.card.p-1})},av:(c,b)=>b.card.p-1>0?1.2:0}],void 0,"t"],
["🤍","ダイコン","耐病総太り",4,5,["野菜"],[{w:"n",t:"同じ列の自分カードのパワーは減らない"}],void 0,"t"],
["🌱","エダマメ","湯あがり娘",1,1,["野菜"],[{w:"s",t:"縦列に自分の他の野菜が2つ以上あるとき+2",pw:(b,i)=>lnC(i).filter(j=>j!==i&&isVg(S.board[j])&&S.board[j].o===b.o).length>=2?2:0}],void 0,"t"],
["🥔","ジャガイモ","ラセットバーバンク",2,2,["野菜"],[D(2,"横列に自分の他のカードが2つ以上あれば2枚引く",(b,i)=>lnR(i).filter(j=>j!==i&&S.board[j]&&S.board[j].o===b.o).length>=2)],void 0,"t"],
["🎃","カボチャ","アトランティック・ジャイアント",9,1,["野菜","メイン"],[{w:"k",t:"ターン終了時+1"},{w:"v",t:"このエリアが勝ったとき、同じ列の自分の他のカードすべて+2、相手すべて-2",s:"+2 / -2",k:"up",ok:(b,i)=>lnX(i).some(j=>j!==i&&S.board[j]),run:async(b,i)=>{const A=[],F=[];lnX(i).forEach(j=>{const x=S.board[j];if(x&&j!==i)(x.o===b.o?A:F).push(j)});const U=A.filter(j=>gb(j,2)),V=F.filter(j=>gb(j,-2));S.fx=null;render();[...U.map(j=>[j,"up"]),...V.map(j=>[j,"dn"])].forEach(([j,c])=>{const e=document.querySelector(`#board [data-i="${j}"]`);if(e)e.classList.add(c)});await sleep(900)}}],1,"t","カボチャ"],
["🥬","キャベツ","ゴールデンエーカー",4,2,["野菜"],[D(1,"1枚引く"),{w:"p",t:"縦列の自分の他のカードの数分+1",s:"+縦列の数",k:"up",tg:(b,i)=>cnC(b,i)&&!noUp(i)?[i]:[],run:(b,i)=>{gb(i,cnC(b,i))},av:(c,b,i)=>{c.vb(i,cnC(b,i));return 0}}],void 0,"t"],
["🥒","キュウリ","夏すずみ",1,1,["野菜"],[{w:"p",t:"手札の野菜1つのコスト-1",s:"-1コスト",k:"up",hvf:b=>S.hand[b.o].some(c=>c.a.includes("野菜")&&c.c>0),run:async b=>{const H=S.hand[b.o],ix=H.map((c,k)=>k).filter(k=>H[k].hid||(H[k].a.includes("野菜")&&H[k].c>0));const i=await pick(b.o,{hand:ix,msg:"-1コストにする野菜を選んでください"});if(H[i]&&!H[i].hid&&H[i].c>0){const d=1;H[i].c-=d;if(planned(b.o,H[i]))S.mana[b.o]+=d/* 支払い済みの予定カードは、下がったぶんを返す */}}}],void 0,"t"],
["🍆","ナス","ブラックビューティー",3,5,["野菜"],[{w:"p",t:"相手の手札を1枚捨てる",s:"手札を捨てる",k:"dn",ok:b=>S.hand[1-b.o].length>0,run:async b=>{const o=1-b.o,H=S.hand[o],c=H.splice(RN(H.length),1)[0];if(c){planCancel(o,c);await discard(o,c)}render();await sleep(700)},av:()=>1.2},{w:"s",t:"横列の相手カードの数だけ-1",pw:(b,i)=>-cnO(b,i)}],void 0,"t"],
["🥕","ニンジン","ナント",2,1,["野菜"],[{w:"p",t:"同じ列のカードすべて+1",s:"+1",k:"up",tg:(b,i)=>lnX(i).filter(j=>S.board[j]&&!noUp(j)),run:(b,i,T)=>T.forEach(j=>gb(j,1))}],void 0,"t"],
["🫑","パプリカ","カリフォルニアワンダー",3,1,["野菜"],[{w:"t",t:"同じ列に自分のカードを配置したとき、なにかが起こる",s:"？",k:"up",on:(sb,si,nb,ni)=>nb.o===sb.o&&sameX(si,ni),pre:function(b){const r=ppkRoll(b.o);ppkR=r;this.s=r.s;this.k=r.k;this.t="なにかが起こる："+r.t},run:async()=>{const r=ppkR;ppkR=null;if(r)await r.run()}}],void 0,"t"],
["🧅","タマネギ","泉州中高黄",2,2,["野菜"],[{w:"p",t:"縦列の一番パワーの高いカードすべて-1",s:"-1",k:"dn",tg:(b,i)=>{const L=lnC(i).filter(j=>S.board[j]);if(!L.length)return[];const m=Math.max(...L.map(j=>pw(S.board[j],j)));return L.filter(j=>pw(S.board[j],j)===m&&!noDn(j))},run:(b,i,T)=>T.forEach(j=>gb(j,-1))}],void 0,"t"],
["🍅","トマト","サンマルツァーノ",3,2,["野菜"],[{w:"p",t:"「葉面散布」を2枚手札に加える",s:"+葉面散布×2",k:"up",run:b=>{addHand(b.o,"葉面散布");addHand(b.o,"葉面散布")},av:()=>1.6}],void 0,"t"],
["💧","葉面散布","ようめんさんぷ",0,null,["アクション","野菜"],[{w:"a",soft:1,t:"1マスを選び、このターン中、同じ列の自分のカードすべて+1",msg:"+1する列の中心にするマスを選んでください",cells:()=>[...Array(36).keys()],use:async(o,j)=>{(S.ta=S.ta||[]).push([o,j,new Set(lnX(j).map(k=>S.board[k]).filter(x=>x&&x.o===o))]);S.fx=null;render();lnX(j).forEach(k=>{const e=document.querySelector(`#board [data-i="${k}"]`);if(e&&S.board[k]&&S.board[k].o===o&&!noUp(k))e.classList.add("up")});await sleep(1000)}}],void 0,"t"],["🍄","ベニテングタケ","",3,3,["菌"],[{w:"y",t:"カードが撤去されたとき、隣接する自分のカード1つ+1",s:"+1",run:(b,i)=>{const i2=S.board.indexOf(b),T=adj(i2).filter(j=>S.board[j]&&S.board[j].o===b.o&&!noUp(j));if(T.length)gb(T[RN(T.length)],1)}}],void 0,"t"],
["🍄","ヒトヨタケ","",2,4,["菌"],[{w:"p",t:"左右のカードを-2",s:"-2",k:"dn",tg:(b,i)=>lnR(i).filter(j=>Math.abs(j-i)===1&&S.board[j]&&!noDn(j)),run:(b,i,T)=>T.forEach(j=>gb(j,-2))},{w:"e",t:"ターン終了時、これを撤去する",s:"撤去",k:"dn",tg:SEL.me,run:async(b,i)=>{const g=guardSet();await fadeOut([i]);await rm([i],g)}}],void 0,"t"],
["🌱","スナゴケ","",2,1,["草"],[{w:"mw",t:"このエリアの自分のカードが移動したとき、元いたマスに増殖する",s:"増殖",k:"up"}],void 0,"t"],
["🌸","胡蝶蘭","V3",5,3,["花"],[{w:"p",t:"自分の手札の花1枚のコストを-5",s:"-5コスト",k:"up",hvf:b=>S.hand[b.o].some(c=>c.a.includes("花")&&c.c>0),run:async b=>{const H=S.hand[b.o],ix=H.map((c,k)=>k).filter(k=>H[k].hid||(H[k].a.includes("花")&&H[k].c>0));const i=await pick(b.o,{hand:ix,msg:"-5コストにする花を選んでください"});if(H[i]&&!H[i].hid){const d=Math.min(5,H[i].c);H[i].c-=d;if(planned(b.o,H[i]))S.mana[b.o]+=d}}}],void 0,"t"],
["🌳","バオバブ","アフリカバオバブ",6,6,["木"],[{w:"p",t:"自分のマナをすべて消費し、その数だけ+2",s:"マナを力に",k:"up",cd:b=>S.mana[b.o]>0&&!noUp(S.board.indexOf(b)),run:(b,i)=>{const m=S.mana[b.o];S.mana[b.o]=0;gb(i,m*2)}}],void 0,"t"],
["🌲","クロマツ","",4,5,["木"],[B(1,"me","このエリアが負けたとき、+1","l")],void 0,"t"],
["🌿","ウツボカズラ","ベントラータ",3,2,["草"],[{w:"eat",t:"これと衝突したカードをパワーに関わらず撤去し、そのパワー分+する"}],void 0,"t"],
["🌶","トウガラシ","鷹の爪",3,2,["野菜"],[{w:"t",t:"このエリアに配置した相手カードを-1",s:"-1",k:"dn",on:(sb,si,nb,ni)=>nb.o!==sb.o&&ar(si)===ar(ni),run:(sb,si,nb,ni)=>{gb(ni,-1)}}],void 0,"t"],
["🍄","マイタケ","",3,4,["菌"],[{w:"p",t:"自分のデッキから菌2枚を手札に加える",s:"菌を2枚",k:"up",ok:b=>S.deck[b.o].length>0,run:async b=>{await grassToHand(b.o,"菌");await grassToHand(b.o,"菌")}}],void 0,"t"],
["💐","スターチス","ブルーウェーブ",2,2,["ドライ"],[{w:"ns",t:"このカードのパワーは減らない"}],void 0,"t"],
["🌾","ラグラス","バニーテール",1,2,["ドライ"],[{w:"p",t:"このターン中で最後に出たカードをこのエリアに移動させる",s:"移動",k:"up",run:async(b,i)=>{const L=S.lp&&S.lp[0]===S.turn?S.lp[1]:[],x=[...L].reverse().find(x=>x!==b&&S.board.includes(x));if(!x)return;const j=S.board.indexOf(x),E=S.board.map((y,k)=>k).filter(k=>!S.board[k]&&ar(k)===ar(i)&&(!S.pl[k]||S.pl[k].every(q=>q!==x.o)));if(ar(j)===ar(i)||!E.length)return;const k=E.length>1?await pick(b.o,{cells:E,msg:"移動先のマスを選んでください"}):E[0];await mvCard(j,k)}}],void 0,"t"],
["☁","ワタ","アップランド",2,1,["ドライ"],[{w:"mv",t:"このカードが移動したとき、このエリアの自分のカードすべて+1",s:"+1",k:"up"}],void 0,"t"],
["🎍","門松","",3,null,["木","アクション"],[{w:"a",rnd:1,t:"自分の供給マナ+1",cells:()=>[0],use:async o=>{(S.sup||(S.sup=[0,0]))[o]++}}],void 0,"t"],
["🍄","ツキヨタケ","",2,2,["菌"],[{w:"l",t:"このエリアが負けたとき、自分の裏庭からランダム1枚を手札に戻す",s:"裏庭から",k:"mv",run:b=>ydHand(b.o,ydRand(b.o))}],void 0,"t"],
["🎋","竹","モウソウチク",2,2,["木"],[{w:"ye",t:"ターン終了時、マナ+1し、ランダムなマスに生える"}],void 0,"t"],
["🌺","ヒガンバナ","",7,2,["花"],[{w:"p",t:"自分の裏庭から、各コストの花を1枚ずつランダムなマスに配置する",s:"裏庭の花",k:"up",run:async b=>{const fl=c=>body(c)&&c.a.includes("花");for(const n of[...new Set(ydList(b.o,fl).map(e=>e.card.c))].sort((x,y)=>x-y))await ydPlace(b.o,ydRand(b.o,c=>fl(c)&&c.c===n),freeC())}}],void 0,"t"],
["🌸","ダリア","黒蝶",4,6,["花"],[{w:"p",t:"このエリアの自分の他の花を1つ撤去し、裏庭のランダムな花を2枚手札に戻す",s:"花を回収",k:"up",run:async(b,i)=>{const T=S.board.map((x,j)=>j).filter(j=>j!==i&&ar(j)===ar(i)&&S.board[j]&&S.board[j].o===b.o&&S.board[j].card.a.includes("花"));if(!T.length)return;const k=await pick(b.o,{cells:T,msg:"撤去する花を選んでください"});RMW="ダリアの効果で";await rm([k]);for(let n=0;n<2;n++)ydHand(b.o,ydRand(b.o,c=>c.a.includes("花")))}}],void 0,"t"],
["🌿","タマシダ","ボストニアン",2,2,["草"],[{w:"p",t:"自分の手札を1枚デッキに戻し、自分の裏庭のアクションを2枚手札に加える",s:"アクション回収",k:"up",run:async b=>{const c=await takeHand(b.o,"デッキに戻す手札を選んでください");if(!c)return;toDeck(b.o,c);for(let n=0;n<2;n++)ydHand(b.o,ydRand(b.o,x=>!body(x)))}}],void 0,"t"],
["🌼","ハクモクレン","",2,2,["木", "花"],[{w:"p",t:"自分の裏庭から1枚選んで手札に加える",s:"裏庭から",k:"up",run:async b=>{ydHand(b.o,await ydChoose(b.o))}}],void 0,"t"],
["🥕","ゴボウ","滝野川",2,1,["野菜"],[{w:"p",t:"自分の手札を1枚捨て、裏庭からランダムなコスト1以下のカードを縦列のランダムな空きマスに配置する",s:"掘り起こし",k:"up",run:async(b,i)=>{const c=await takeHand(b.o,"捨てる手札を選んでください");if(!c)return;await discard(b.o,c);await ydPlace(b.o,ydRand(b.o,x=>body(x)&&x.c<=1),freeC(j=>j%6===i%6))}}],void 0,"t"],
["🍄","ドクツルタケ","",3,2,["菌"],[{w:"x",on:()=>true,t:"隣接するカードが撤去されたとき、自分の裏庭からランダムな3コスト以下のカードをそのマスに配置する",s:"裏庭から",k:"up",run:(b,j,i)=>ydPlace(b.o,ydRand(b.o,c=>body(c)&&c.c<=3),S.board[i]?[]:[i])}],void 0,"t"],
["🍄","霊芝","",3,3,["菌"],[{w:"x",on:(j,i)=>!!S.board[i]&&S.board[i].o!==S.board[j].o,t:"隣接する相手のカードが撤去されたとき、それを+2し、自分の手札に加える",s:"奪う",k:"mv",run:(b,j,i)=>{const e=[...yd(1-b.o)].reverse().find(e=>e.cell===i&&!e.card.hid);if(e){e.bonus+=2;ydHand(1-b.o,e,b.o)}}}],void 0,"t"],
["🍄","黒トリュフ","ペリゴール",6,1,["菌"],[{w:"p",t:"自分の裏庭から一番コストの高いカード1枚を隣接マスに配置し、自分の裏庭をすべてデッキに戻す",s:"熟成",k:"up",run:async(b,i)=>{const L=ydList(b.o,body);if(L.length){const e=L.reduce((x,y)=>y.card.c>x.card.c?y:x),E=adj(i).filter(j=>freeC().includes(j));if(E.length)await ydPlace(b.o,e,[await pick(b.o,{cells:E,msg:"配置するマスを選んでください"})])}const L2=ydList(b.o);L2.forEach(e=>ydOut(b.o,e));toDeck(b.o,...L2.map(e=>e.card))}},{w:"s",t:"自分の裏庭1枚につき、+1",pw:b=>yd(b.o).length}],void 0,"t"],
["🪷","ハスの花托","",6,2,["ドライ"],[{w:"c",t:"相手の裏庭1枚につき、コスト-1",hc:()=>true,n:o=>yd(1-o).length},{w:"p",t:"他のカードをすべて-1",s:"すべて-1",k:"up",run:(b,i)=>S.board.forEach((x,j)=>{if(x&&j!==i&&!noDn(j))gb(j,-1)})}],void 0,"t"],
["🏮","ホオズキ","丹波",2,3,["ドライ"],[{w:"p",t:"自分の裏庭すべて+1",s:"裏庭+1",k:"up",run:b=>{for(const e of ydList(b.o))if(e.p!=null){e.bonus++;e.p++}ydLive();$("ydb").animate({scale:[1,1.45,1,1.3,1]},{duration:900})}}],void 0,"t"]].map(mk);
const mkDeck=d=>CARDS.filter(c=>c.d===d).flatMap(c=>c.m?[{...c}]:[{...c},{...c}]).sort(()=>Math.random()-.5);
const pwSt=(b,i)=>{const st=b.card.f.filter(f=>f.w==="s").reduce((s,f)=>s+f.pw(b,i),0);return st>0&&noUp(i,b.o)||st<0&&noDn(i,b.o)?0:st};   // 常在効果ぶんの増減
const pw=(b,i)=>Math.max(0,(b.card.p||0)+(b.bonus||0)+pwSt(b,i)+pwTa(b,i));
const AN=["左上","右上","左下","右下"];
