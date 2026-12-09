/*旧カードデータ・効果（停止中）  タイミング r=公開時 e=ターン終了時 s=継続
const LBL={buff:v=>`同エリア味方+${v}`,debuff:v=>`同エリア敵-${v}`,self:v=>`自身+${v}`,grow:v=>`自身+${v}`,draw:v=>`${v}枚引く`,mana:v=>`マナ+${v}`,aura:v=>`同エリア味方+${v}`};
const TM={r:"公開時:",e:"終了時:",s:"継続:"};
const mk=([d,e,n,c,p,f=[],m])=>{const F=f.map(([w,a,v])=>({w,a,v}));return{d,e,n,c,p,f:F,m,t:F.map(x=>TM[x.w]+LBL[x.a](x.v)).join(" ")||"効果なし"}};
const CARDS=[
["f","🌱","つぼみ",0,1],["f","🌼","たんぽぽ",1,1,[["r","draw",1]]],["f","🍀","クローバー",1,2],["f","🪻","すみれ",2,2,[["r","buff",1]]],
["f","🌷","チューリップ",2,3],["f","🌺","あさがお",2,1,[["e","grow",1]]],["f","💮","コスモス",3,3,[["r","debuff",1]]],["f","🌻","ひまわり",3,4],
["f","💐","スイートピー",3,2,[["r","mana",1]]],["f","🌹","ばら",4,5],["f","🪷","はす",4,3,[["s","aura",1]]],["f","🌸","ゆり",5,5,[["r","self",1]]],
["f","🏵️","ぼたん",6,7,[["r","buff",2]],1],
["t","🌰","どんぐり",0,1],["t","🌿","わかば",1,2],["t","🍃","こけ",1,1,[["r","mana",1]]],["t","🎋","たけ",2,3],
["t","🍄","きのこ",2,2,[["r","draw",1]]],["t","🍁","かえで",3,4],["t","🌴","やし",3,3,[["r","buff",1]]],["t","🌲","まつ",4,5],
["t","🍂","ぶな",4,3,[["s","aura",1]]],["t","🪴","ぼんさい",4,4,[["e","grow",1]]],["t","🎄","もみ",5,6,[["r","debuff",1]]],["t","🪵","ひのき",6,6,[["e","grow",2]]],
["t","🌳","ごしんぼく",7,10,[["r","buff",2]],1]
].map(mk);
const mkDeck=d=>CARDS.filter(c=>c.d===d).flatMap(c=>c.m?[{...c}]:[{...c},{...c}]).sort(()=>Math.random()-.5);
const pw=(b,i)=>Math.max(0,b.card.p+(b.bonus||0)+S.board.reduce((a,x,j)=>a+(x&&j!==i&&x.o===b.o&&ar(j)===ar(i)?x.card.f.filter(f=>f.w==="s").reduce((s,f)=>s+f.v,0):0),0));
const EF={buff:(b,i,v)=>S.board.forEach((x,j)=>{if(x&&x!==b&&x.o===b.o&&ar(j)===ar(i))x.bonus=(x.bonus||0)+v}),
 debuff:(b,i,v)=>S.board.forEach((x,j)=>{if(x&&x.o!==b.o&&ar(j)===ar(i))x.bonus=(x.bonus||0)-v}),
 self:(b,i,v)=>{b.bonus=(b.bonus||0)+v},grow:(b,i,v)=>{b.bonus=(b.bonus||0)+v},
 draw:(b,i,v)=>{for(let k=0;k<v;k++)dr(b.o)},mana:(b,i,v)=>{S.mana[b.o]+=v},aura:()=>{}};
*/
// カード: [絵,名前,種類,コスト,力,属性[],効果[],メイン,デッキ] 効果 w: p=配置 l=自エリア敗北時 s=継続 t=他カード配置時の誘発
const adj=i=>{const r=i/6|0,c=i%6,a=[];if(r)a.push(i-6);if(r<5)a.push(i+6);if(c)a.push(i-1);if(c<5)a.push(i+1);return a};
const fl=x=>!!x&&x.card.a.includes("花");
const SEL={af:(b,i)=>adj(i).filter(j=>fl(S.board[j])),ao:(b,i)=>adj(i).filter(j=>S.board[j]&&S.board[j].o!==b.o),of:(b,i)=>S.board.map((x,j)=>j).filter(j=>j!==i&&fl(S.board[j])&&S.board[j].o===b.o),me:(b,i)=>[i]};
const B=(n,s,t,w="p")=>({w,t,s:(n>0?"+":"")+n,k:n>0?"up":"dn",tg:n>0?(b,i)=>SEL[s](b,i).filter(j=>!noUp(j)):SEL[s],run:(b,i,T)=>T.forEach(j=>gb(j,n))});
const D=(n,t,ok)=>({w:"p",t,s:"+"+n+"枚",k:"up",ok,run:b=>{for(let k=0;k<n;k++)dr(b.o)}});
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
const mq=async()=>{const q=S.mq||[];S.mq=[];for(const e of q){const[j,n]=Array.isArray(e)?e:[e,1];if(!S.board[j])continue;S.fx={cell:j,k:"clash",c:n<0?"debuff":"buff",txt:(n>0?"+":"")+n};render();await sleep(750)}};
const edge=i=>{const r=i/6|0,c=i%6;return r%5===0||c%5===0};
/* ---- 新カード用の共通部品 ---- */
// フジ(w:"z")の隣はパワーアップ不可。プラスの加算はすべて gb() を通す
const noUp=(j,o=(S.board[j]||{}).o)=>adj(j).some(k=>S.board[k]&&S.board[k].o!==o&&S.board[k].card.f.some(f=>f.w==="z"));
const gb=(j,n)=>{const x=S.board[j];if(!x||(n>0&&noUp(j)))return false;x.bonus=(x.bonus||0)+n;return true};
const RN=n=>NET.on?prnd(n):rnd(n);   // 公開情報の乱数（オンラインは両端末で同じ列）
const byCard=n=>CARDS.find(c=>c.n===n);
const addHand=(o,n)=>{const c={...byCard(n)};if(S.hand[o].length<7){c.nw=Date.now();S.hand[o].push(c)}else spill(o,c)};
const addDeck=(o,n)=>{const D=S.deck[o];D.splice(rnd(D.length+1),0,NET.on&&o===1?PH():{...byCard(n)})};
let SPAWN_HINT=null;   // たんぽぽが咲くマスの指定（チュートリアル用。null なら通常どおりランダム）
const grassToHand=o=>{const D=S.deck[o];if(NET.on&&o===1){const x=D.pop();if(S.hand[1].length<7)S.hand[1].push(PH());else if(x)spill(1,x);return}
 const g=D.map((c,k)=>k).filter(k=>D[k].a.includes("草"));if(!g.length)return;const c=D.splice(g[rnd(g.length)],1)[0];
 if(S.hand[o].length<7){c.nw=Date.now();S.hand[o].push(c)}else spill(o,c)};
// 増殖：隣接するランダムな空きマスに同じカードを1つ配置（配置扱い＝S.qで効果が発動）
const emAdj=(b,i)=>adj(i).filter(j=>!S.board[j]&&(!S.pl||!S.pl[j]||S.pl[j].every(x=>x!==b.o)));
const spawnAt=async(b,j)=>{S.board[j]={o:b.o,card:{...b.card}};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);(S.q=S.q||[]).push(j)};
const prolif=async(b,i)=>{const em=emAdj(b,i);if(!em.length)return false;await spawnAt(b,em[RN(em.length)]);return true};
const bonusAt=async(j,n,t1=800,t2=600)=>{const x=S.board[j];if(!x||(n>0&&noUp(j)))return false;S.fx={cell:j,k:"clash",c:n<0?"debuff":"buff",txt:(n>0?"+":"")+n};render();await sleep(t1);gb(j,n);S.fx=null;render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add(n<0?"dn":"up");await sleep(t2);return true};
SEL.ad=(b,i)=>adj(i).filter(j=>S.board[j]);
SEL.mo=(b,i)=>S.board.map((x,j)=>j).filter(j=>j!==i&&S.board[j]&&S.board[j].o===b.o);
SEL.op=b=>S.board.map((x,j)=>j).filter(j=>S.board[j]&&S.board[j].o!==b.o);
const trCells=o=>{if(o===0&&!S.busy&&!S.deck[0].some(c=>c.a.includes("草")))return[];const pl=j=>S.busy?(S.ppl||[]).some(([c,w])=>c===j&&w===o):o===0&&S.st.some(s=>s.cell===j);return S.board.map((x,j)=>j).filter(j=>!S.board[j]&&!pl(j))};
// ドクダミ：互いのデッキにカードが飛び込む演出
const deckFx=async i=>{if(RM)return;const e=document.querySelector(`#board [data-i="${i}"]`);if(!e)return;const r=e.getBoundingClientRect(),x0=r.left+r.width/2-23,y0=r.top+r.height/2-35,h=$("hand").getBoundingClientRect(),b=$("board").getBoundingClientRect();
 [[h.left+h.width/2-23,h.top+h.height*.6,"#6dffa8"],[b.left+b.width/2-23,-80,"#ff8fb0"]].forEach(([x1,y1,col],k)=>puff(mkI("dfl ac-dm",`left:${x0}px;top:${y0}px;border-color:${col};box-shadow:0 0 14px ${col}`),[{transform:"scale(.3) rotate(-8deg)",opacity:0},{transform:"scale(1.15) rotate(0)",opacity:1,offset:.25},{transform:"scale(1.15) rotate(0)",opacity:1,offset:.42},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.35) rotate(${k?-14:14}deg)`,opacity:.15}],{duration:1300,delay:k*120,easing:"ease-in-out",fill:"backwards"}));
 await sleep(1450)};
const dkL=(b,i)=>adj(i).filter(j=>S.board[j]&&pw(S.board[j],j)<=1);
const prolifRsv={w:"p",t:"次のターン終了時、増殖する",s:"増殖予約",k:"up",quiet:1,run:b=>{b.pr=S.turn+1}};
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
const hcSync=()=>{if(!S||S.busy)return;[0,1].forEach(o=>S.hand[o].forEach(c=>{const f=c.f&&c.f.find(x=>x.w==="c");if(!f)return;const want=f.hc(o)?f.n:0,cur=c.hd||0;if(want>cur){const d=Math.min(want-cur,c.c);c.c-=d;c.hd=cur+d}else if(want<cur){c.c+=cur-want;c.hd=want}}))};
const CARDS=[
["🌷","クロッカス","ダッチ・クロッカス",1,1,["花"],[{w:"p",t:"マナ+1",s:"マナ+1",k:"up",run:b=>{gm(b.o,1)}}]],
["🌺","ポピー","アイスランドポピー",1,4,["花"],[B(-4,"me","このエリアが負けたとき-4","l")]],
["🤍","カスミソウ","アルタイル",2,2,["花"],[B(1,"af","隣接する花すべて+1")]],
["🌷","チューリップ","アペルドーン",2,2,["花"],[D(1,"隣接する花があれば、1枚引く",(b,i)=>SEL.af(b,i).length>0)]],
["🪻","パンジー","普及種",2,2,["花"],[{w:"s",t:"隣接する花の数だけ+1",pw:(b,i)=>SEL.af(b,i).length}]],
["🌼","たんぽぽ","セイヨウタンポポ",2,2,["花"],[{w:"p",t:"デッキ内のたんぽぽをすべて咲かせる",s:"咲かせる",k:"up",hvf:b=>S.deck[b.o].filter(c=>c.n==="たんぽぽ").length,run:async(b,i,T,k)=>{const L=[];if(NET.on&&b.o===1){S.deck[1].splice(0,k);for(let n=0;n<k;n++)L.push({...CARDS.find(c=>c.n==="たんぽぽ")})}else{L.push(...S.deck[b.o].filter(c=>c.n==="たんぽぽ"));S.deck[b.o]=S.deck[b.o].filter(c=>c.n!=="たんぽぽ")}for(const c of L){const em=S.board.map((x,j)=>j).filter(j=>!S.board[j]&&(!S.pl[j]||S.pl[j].every(x=>x!==b.o)));if(!em.length)break;const j=(SPAWN_HINT&&SPAWN_HINT(em))??em[prnd(em.length)];S.board[j]={o:b.o,card:c};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);S.q.push(j)}}}]],
["💙","ネモフィラ","インシグニスブルー",3,3,["花"],[D(1,"1枚引く"),{w:"s",t:"4~5ターン目の間、+5",pw:()=>S.turn>=4&&S.turn<=5?5:0}]],
["💜","ラベンダー","コスミックブルー",3,4,["花"],[{w:"p",t:"自分の手札を1枚選んでデッキに戻す",s:"戻す",k:"up",ok:b=>S.hand[b.o].length>0,run:async b=>{const H=S.hand[b.o],i=await pick(b.o,{hand:H.map((c,k)=>k),msg:"デッキに戻す手札を選んでください"});const c=H.splice(i,1)[0];planCancel(b.o,c);S.deck[b.o].push(c);S.deck[b.o].sort(()=>Math.random()-.5)}},D(2,"2枚引く")]],
["🪻","すみれ","ゲンジスミレ",3,1,["花"],[{w:"t",n:2,t:"隣接マスに配置した自分の他の花を+2する",on:(sb,si,nb,ni)=>nb.o===sb.o&&adj(si).includes(ni)&&fl(nb)}]],
["🏵️","マリーゴールド","ボナンザ",4,4,["花"],[B(-2,"ao","隣接する相手すべて-2")]],
["🌸","スイートピー","ステラ",4,4,["花"],[{w:"p",t:"自分の他の花を1つ選び、+2して移動",s:"移動",k:"up",ok:(b,i)=>SEL.of(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:SEL.of(b,i),msg:"+2して移動する花を選んでください"});gb(j,2);S.fx=null;render();const em=S.board.map((x,k)=>k).filter(k=>!S.board[k]&&(!S.pl[k]||S.pl[k].every(x=>x!==b.o)));if(!em.length)return;const k=await pick(b.o,{cells:em,msg:"移動先のマスを選んでください"});S.board[k]=S.board[j];S.board[j]=null;S.hide.delete(k);S.fx={cell:k,k:"drop"};render();await sleep(1425)}}]],
["🤍","ゆり","カサブランカ",6,3,["花"],[D(2,"2枚引く"),B(3,"me","このエリアが負けたとき+3","l")]],
["🌺","牡丹","花王",7,8,["花","メイン"],[B(2,"of","他の自分の花をすべて+2")],1,"f","牡丹のはなびら"],
["🌸","牡丹のはなびら","トークン",0,null,["アクション","花"],[{w:"a",t:"自分の花を1つ選び+2",msg:"+2する花を選んでください",cells:o=>S.board.map((x,j)=>j).filter(j=>fl(S.board[j])&&S.board[j].o===o),use:async(o,j)=>{if(!S.board[j])return;gb(j,2);render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add("up");await sleep(900)}}],0,"f",void 0,1]
,["🤍","ハナミズキ","クラウドナイン",2,2,["木"],[{w:"p",t:"自分の手札の木を1つ選び、-1コスト",s:"-1コスト",k:"up",hvf:b=>S.hand[b.o].some(c=>c.a.includes("木")&&c.c>0),run:async b=>{const H=S.hand[b.o],ix=H.map((c,k)=>k).filter(k=>H[k].hid||(H[k].a.includes("木")&&H[k].c>0));const i=await pick(b.o,{hand:ix,msg:"-1コストにする木を選んでください"});if(H[i]&&!H[i].hid&&H[i].c>0){H[i].c--;if(planned(b.o,H[i]))S.mana[b.o]++/* 支払い済みの予定カードは、下がったぶんを返す */}}}],void 0,"t"],
["🌲","アカマツ","多行松",3,1,["木"],[{w:"h",t:"周囲の自分の木が撤去されたとき、代わりにそれを-1コストして手札に加える"}],void 0,"t"],
["🌿","ツゲ","キンメツゲ",2,2,["木"],[{w:"x",t:"端にいる間、隣接するカードが撤去されたとき、+1マナ",on:j=>edge(j)}],void 0,"t"],
["🌸","桜","ソメイヨシノ",2,2,["木","花"],[{w:"p",t:"次ターン終了時、これを撤去し、+2マナ",s:"撤去予約",k:"up",quiet:1,run:b=>{b.rm=S.turn+1}},{w:"e",hid:1,tg:SEL.me,ok:b=>b.rm===S.turn,steps:[{run:async(b,i)=>{await fadeOut([i]);const r=await rm([i]);if(!r.length)return false}},{s:"+2マナ",k:"up",run:b=>{gm(b.o,2)}}]}],void 0,"t"],
["🌼","モクセイ","キンモクセイ",3,2,["木","花"],[B(-1,"aa","周囲のカードすべて-1")],void 0,"t"],
["🍁","もみじ","イロハモミジ",4,5,["木"],[{w:"t",t:"このエリアに自分の木を配置したとき、+1マナ",s:"+1マナ",on:(sb,si,nb,ni)=>nb.o===sb.o&&ar(ni)===ar(si)&&nb.card.a.includes("木"),run:sb=>{gm(sb.o,1)}}],void 0,"t"],
["🍂","イチョウ","藤九郎",5,5,["木"],[{w:"e",t:"ターン終了時、+1マナ",s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}],void 0,"t"]
,["🍃","柳","シダレヤナギ",3,3,["木"],[{w:"l",t:"このエリアが負けたとき、-2し、1枚引き、+1マナ",tg:SEL.me,steps:[{s:"-2",k:"dn",hl:1,run:b=>{b.bonus=(b.bonus||0)-2}},{s:"1枚引く",k:"up",run:b=>{if(!S.deck[b.o].length)return false;dr(b.o)}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["✂️","剪定","せんてい",1,null,["アクション","木"],[{w:"a",t:"1つの木を+2し、+1マナ",msg:"+2する木を選んでください",cells:()=>SEL.at(),use:async(o,j)=>{const x=S.board[j];if(!x)return;S.fx={cell:j,k:"clash",c:"buff",txt:"+2"};render();await sleep(900);gb(j,2);S.fx=null;render();const el=document.querySelector(`#board [data-i="${j}"]`);if(el)el.classList.add("up");await sleep(700);S.fx={cell:j,k:"clash",c:"buff",txt:"+1マナ"};render();await sleep(900);gm(o,1);S.fx=null;render()}}],void 0,"t"],
["🪴","ギボウシ","パトリオット",1,1,["草"],[{w:"s",t:"隣接する木がある間、+2",pw:(b,i)=>SEL.tn(b,i).length?2:0}],void 0,"t"],
["🌳","ケヤキ","会津欅",6,3,["木"],[{w:"p",t:"自ポイントの数だけ+1マナ",s:"+マナ",k:"up",ok:b=>S.pts[b.o]>0,run:b=>{gm(b.o,S.pts[b.o])}},{w:"m",t:"効果によって自分のマナが増えたとき、+1"}],void 0,"t"],
["🌲","スギ","屋久杉",12,10,["木","メイン"],[{w:"p",t:"周囲のカードをすべて撤去し、そこに「神樹の根」を生やす",s:"撤去",k:"dn",tg:SEL.aa,run:async(b,i,T)=>{const g=guardSet(),root=CARDS.find(c=>c.n==="神樹の根");S.fx=null;render();for(const j of T){if(!S.board[j])continue;await fadeOut([j]);const r=await rm([j],g);if(!r.length)continue;if(S.board[j])continue;S.board[j]={o:b.o,card:{...root}};S.fx={cell:j,k:"drop"};render();await sleep(900);S.fx=null;render();S.q.push(j)}}}],1,"t","神樹の根"],
["🌱","神樹の根","トークン",1,2,["木"],[{w:"e",t:"ターン終了時、-1し、+1マナ",tg:SEL.me,steps:[{s:"-1",k:"dn",hl:1,run:b=>{b.bonus=(b.bonus||0)-1}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],0,"t",void 0,1],
["🌺","ウメ","南高梅",2,5,["木","花"],[{w:"e",t:"ターン終了時、ターン中効果によって自分のマナが増えていなければ、-2",s:"-2",k:"dn",tg:SEL.me,ok:b=>!(S.mg&&S.mg[b.o]),run:b=>{b.bonus=(b.bonus||0)-2}}],void 0,"t"]
,["🌿","アイビー","ピッツバーグ",1,3,["草"],[{w:"p",t:"「アイビー」を相手の手札に加える",s:"相手の手札へ",k:"up",run:b=>{addHand(1-b.o,"アイビー")}}],void 0,"t"],
["🍃","ナツヅタ","",2,1,["草"],[{...prolifRsv},{...prolifGo},{w:"p",t:"隣接するカード1つ-1",s:"-1",k:"dn",ok:(b,i)=>SEL.ad(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:SEL.ad(b,i),msg:"-1する隣接カードを選んでください"});await bonusAt(j,-1)}}],void 0,"t"],
["🪻","フジ","ノダフジ",3,4,["草"],[{w:"z",t:"隣接する相手カードはパワーアップできない"}],void 0,"t"],
["🌾","エノコログサ","",2,3,["草"],[{w:"t",t:"隣接マスに相手カードが配置されたとき、自分のデッキから草を1つ手札に加える",s:"草を手札へ",k:"up",on:(sb,si,nb,ni)=>nb.o!==sb.o&&adj(si).includes(ni),hvf:b=>S.deck[b.o].some(c=>!c.hid&&c.a.includes("草"))?1:0,run:sb=>{grassToHand(sb.o)}}],void 0,"t"],
["🌼","アサガオ","アーリーコール",2,1,["花","草"],[{w:"s",t:"奇数ターン+2",pw:()=>S.turn%2?2:0},{w:"p",t:"「トレリス」を手札に加える",s:"+トレリス",k:"up",run:b=>{addHand(b.o,"トレリス")}}],void 0,"t"],
["☘️","カタバミ","",0,1,["草"],[{w:"x",t:"隣接するカードが撤去されたとき、そこに増殖する",s:"増殖",k:"up",on:()=>true,can:(b,j,i)=>{const pl=(S.pl||{})[i];return!S.board[i]&&!(pl&&pl.includes(b.o))},run:async(b,j,i)=>{const pl=(S.pl||{})[i];if(S.board[i]||(pl&&pl.includes(b.o)))return;await spawnAt(b,i)}}],void 0,"t"],
["🌱","ミント","スペアミント",0,1,["草"],[{w:"d",t:"このカードが撤去されたとき、「ミント」を2つ手札に加える",s:"+ミント×2",k:"up",run:b=>{addHand(b.o,"ミント");addHand(b.o,"ミント")}}],void 0,"t"],
["💮","クレマチス","白万重",4,5,["花","草"],[{w:"p",t:"自分の他のカード2つを-1し、相手のカード1つ-4",s:"-1 / -4",k:"dn",ok:(b,i)=>SEL.mo(b,i).length>0,run:async(b,i)=>{const a=[];for(let n=0;n<2;n++){const L=SEL.mo(b,i).filter(j=>!a.includes(j));if(!L.length)break;a.push(await pick(b.o,{cells:L,msg:`-1する自分の他のカードを選んでください（${n+1}/2）`}))}
 for(const j of a)await bonusAt(j,-1);const O=SEL.op(b,i);if(O.length){const j=await pick(b.o,{cells:O,msg:"-4する相手のカードを選んでください"});await bonusAt(j,-4)}}}],void 0,"t"],
["🍓","イチゴ","オランダイチゴ",2,3,["果物"],[{w:"g",t:"自分のポイントが増えたとき、「イチゴ」を手札に加える",s:"+イチゴ",k:"up",run:b=>{addHand(b.o,"イチゴ")}}],void 0,"t"],
["💠","ツルニチニチソウ","",1,2,["草"],[D(2,"このエリアに5枚以上あれば、2枚引く",(b,i)=>S.board.filter((x,j)=>x&&ar(j)===ar(i)).length>=5)],void 0,"t"],
["🍀","シロツメクサ","",2,1,["草"],[{w:"p",t:"50%の確率で増殖し、マナ+1",s:"増殖?",k:"up",run:async(b,i)=>{if(RN(2)){S.fx={cell:i,k:"clash",c:"debuff",txt:"増殖せず"};render();await sleep(800);return}
 if(await prolif(b,i)){S.fx={cell:i,k:"clash",c:"buff",txt:"+1マナ"};render();await sleep(900);gm(b.o,1)}}}],void 0,"t"],
["🥬","ドクダミ","",1,1,["草"],[{w:"p",t:"隣接するパワー1以下のカードを1つ撤去し、「ドクダミ」を互いのデッキに加える",s:"撤去",k:"dn",ok:(b,i)=>dkL(b,i).length>0,run:async(b,i)=>{const j=await pick(b.o,{cells:dkL(b,i),msg:"撤去する隣接カードを選んでください"});S.fx=null;render();await fadeOut([j]);const r=await rm([j]);if(r.length){addDeck(0,"ドクダミ");addDeck(1,"ドクダミ");await deckFx(i)}}}],void 0,"t"],
["🌿","クズ","",4,1,["草","メイン"],[{...prolifRsv},{...prolifGo},B(-2,"ao","隣接するすべての相手-2")],1,"t","トレリス"],
["🪜","トレリス","トークン",1,null,["アクション","草"],[{w:"a",t:"自分のデッキから草を1つ、ランダムな空きマスに生やす",rnd:1,cells:trCells,
 use:async o=>{const E=trCells(o);if(!E.length)return;const j=E[RN(E.length)];let nm=0;if(NET.on&&o===1)nm=await netWait("out");else{const g=S.deck[o].filter(c=>c.a.includes("草"));nm=g.length?g[rnd(g.length)].n:0;if(NET.on)netSend({k:"out",v:nm})}
  if(!nm)return;let c;if(NET.on&&o===1){S.deck[1].pop();c={...byCard(nm)}}else{c=S.deck[o].splice(S.deck[o].findIndex(x=>x.n===nm),1)[0]}
  S.board[j]={o,card:c};S.hide.delete(j);S.fx={cell:j,k:"drop"};render();await sleep(1350);(S.q=S.q||[]).push(j)}}],0,"t",void 0,1]
,["🍌","バナナ","キャベンディッシュ",1,1,["果物"],[{w:"g",t:"自分のポイントが増えるたび、+1",s:"+1",k:"up",tg:(b,i)=>noUp(i)?[]:[i],run:(b,i)=>{gb(i,1)}}],void 0,"t"],
["🍇","ブドウ","巨峰",3,3,["果物"],[{w:"p",t:"1枚引き、自分のポイントが3ならマナ+2",s:"引く",k:"up",steps:[{s:"1枚引く",k:"up",run:b=>{if(!S.deck[b.o].length)return false;dr(b.o)}},{s:"+2マナ",k:"up",ok:b=>S.pts[b.o]===3,run:b=>{gm(b.o,2)}}],av:(c,b)=>AI_V.draw+(S.pts[b.o]===3?AI_V.mana*2:0)}],void 0,"t"],
["🌻","ひまわり","タイタン",6,6,["花","メイン"],[{w:"s",t:"偶数ターン+4",pw:()=>S.turn%2===0?4:0},{w:"e",t:"ターン終了時、「ひまわりのタネ」を1つ手札に加える",s:"+ひまわりのタネ",k:"up",av:c=>1.1*Math.min(c.tl,4),run:b=>{addHand(b.o,"ひまわりのタネ")}}],1,"t","ひまわりのタネ"],
["🌻","ひまわりのタネ","トークン",0,null,["アクション","花"],[{w:"a",t:"自分のカード1つ+1",msg:"+1するカードを選んでください",cells:o=>SEL.mc(o),use:async(o,j)=>{await bonusAt(j,1)}}],0,"t",void 0,1],
["🥝","キウイ","ヘイワード",2,1,["果物"],[{w:"p",t:"自分のポイントの数だけ、ランダムな相手-1",s:"-1 × ポイント",k:"dn",ok:b=>S.pts[b.o]>0&&SEL.op(b).length>0,run:async b=>{const n=S.pts[b.o];for(let k=0;k<n;k++){const O=SEL.op(b);if(!O.length)break;await bonusAt(O[RN(O.length)],-1,520,380)}},av:(c,b)=>{const L=SEL.op(b).sort((x,y)=>pw(S.board[y],y)-pw(S.board[x],x));for(let k=0;k<S.pts[b.o]&&L.length;k++)c.vb(L[k%L.length],-1);return 0}}],void 0,"t"],
["🍋","レモン","ユーレカ",2,2,["果物"],[{w:"p",t:"相手のマナ-1、自分が3ポイント以上なら-2",s:"相手のマナ減",k:"dn",run:b=>{const o=1-b.o,n=S.pts[b.o]>=3?2:1;S.mana[o]=Math.max(0,S.mana[o]-n)},av:(c,b)=>AI_V.mana*(S.pts[b.o]>=3?2:1)*.6}],void 0,"t"],
["🥭","マンゴー","アーウィン",3,5,["果物"],[{w:"p",t:"相手のポイント+1",s:"相手+1点",k:"dn",run:async b=>{await addPt(1-b.o,1)},av:()=>-AI_PT},{w:"p",t:"自分のポイント+1",s:"+1点",k:"up",run:async b=>{await addPt(b.o,1)},av:()=>AI_PT}],void 0,"t"],
["🍈","メロン","アンデスメロン",4,4,["果物"],[{w:"g",t:"自分のポイントが増えるたび、このエリアのカードすべて+1し、マナ+1",tg:SEL.az,steps:[{s:"+1",k:"up",hl:1,run:(b,i,T)=>{T.forEach(j=>gb(j,1))}},{s:"+1マナ",k:"up",run:b=>{gm(b.o,1)}}]}],void 0,"t"],
["🍊","ミカン","宮川早生",2,1,["果物"],[{w:"s",t:"自分のポイントの数分+1",pw:b=>S.pts[b.o]}],void 0,"t"],
["🍑","モモ","白鳳",3,4,["果物"],[{w:"p",t:"自分が2ポイントなら、マナ+3",s:"+3マナ",k:"up",cd:b=>S.pts[b.o]===2,run:b=>{gm(b.o,3)},av:(c,b)=>S.pts[b.o]===2?AI_V.mana*3:0},{w:"t",t:"隣接マスに相手のカードが配置されたとき、-2",s:"-2",k:"dn",bad:1,av:-1,tg:SEL.me,on:(sb,si,nb,ni)=>nb.o!==sb.o&&adj(si).includes(ni),run:(sb,j)=>{gb(j,-2)}}],void 0,"t"],
["🍐","ナシ","幸水",3,2,["果物"],[{w:"p",t:"次ターン終了時、マナ+2",s:"マナ予約",k:"up",quiet:1,av:()=>AI_V.mana*2*.7,run:b=>{b.mr=S.turn+1}},{w:"e",hid:1,t:"予約していたマナ+2",tg:SEL.me,ok:b=>b.mr===S.turn,steps:[{s:"+2マナ",k:"up",run:b=>{gm(b.o,2)}}]},{w:"c",t:"自分のポイントが2か3ならコスト-2",n:2,hc:o=>S.pts[o]===2||S.pts[o]===3}],void 0,"t"],
["🍍","パイナップル","MD-2",2,2,["果物"],[{w:"p",t:"自分のポイントを-1し、相手のランダムなカード2つ-2",s:"-1点 / -2 × 2",k:"dn",ok:b=>S.pts[b.o]>0&&SEL.op(b).length>0,steps:[{s:"-1点",k:"dn",run:async b=>{if(!await addPt(b.o,-1))return false}},{s:"-2",k:"dn",run:async b=>{const L=SEL.op(b),a=[];while(a.length<2&&L.length)a.push(L.splice(RN(L.length),1)[0]);for(const j of a)await bonusAt(j,-2)}}],av:(c,b)=>{const L=SEL.op(b),v=-2*Math.min(1,2/L.length);L.forEach(j=>c.vb(j,v));return -AI_PT*.7}}],void 0,"t"],
["🍎","リンゴ","サンふじ",6,1,["果物","メイン"],[{w:"p",t:"自分のポイント+1",s:"+1点",k:"up",av:()=>AI_PT,run:async b=>{await addPt(b.o,1)}},{w:"v",t:"このエリアが勝ったとき+3",s:"+3",k:"up",tg:(b,i)=>noUp(i)?[]:[i],run:(b,i)=>{gb(i,3)}}],1,"t","追熟"],
["🍎","追熟","トークン",0,null,["アクション","果物"],[{w:"a",t:"手札の果物をすべて+1",rnd:1,cells:o=>S.hand[o].map((c,k)=>k).filter(k=>S.hand[o][k].hid||(S.hand[o][k].p!=null&&S.hand[o][k].a.includes("果物"))),use:async o=>{S.hand[o].forEach(c=>{if(!c.hid&&c.p!=null&&c.a.includes("果物"))c.p++});render();if(o===0)document.querySelectorAll("#hand [data-h]").forEach(e=>e.classList.add("up"));await sleep(900)}}],0,"t",void 0,1],
["🍒","サクランボ","ビング",1,1,["果物"],[{w:"p",t:"隣接する1つの果物+1、自分が2ポイント以下なら+2",s:"+1 / +2",k:"up",ok:(b,i)=>SEL.nf(b,i).length>0,run:async(b,i)=>{const L=SEL.nf(b,i);if(!L.length)return;const n=S.pts[b.o]<=2?2:1,j=await pick(b.o,{cells:L,msg:`+${n}する隣接の果物を選んでください`});await bonusAt(j,n)},av:(c,b,i)=>{const L=SEL.nf(b,i).filter(j=>aiOwn(c,j));if(L.length)c.vb(L[0],S.pts[b.o]<=2?2:1);return 0}}],void 0,"t"],
["🍉","スイカ","クリムゾン・スイート",5,5,["果物"],[{w:"p",t:"自分のポイント-1",s:"-1点",k:"dn",cd:b=>S.pts[b.o]>0,av:()=>-AI_PT,run:async b=>{await addPt(b.o,-1)}},{w:"e",t:"ターン終了時、1枚引き、15%の確率でこれを撤去し、自分のポイント+2",s:"撤去",k:"dn",tg:SEL.me,av:c=>AI_V.draw*Math.min(c.tl,4)*.9,pre:b=>{if(!S.deck[b.o].length)return false;dr(b.o);if(RN(100)>=15)return false},steps:[{s:"撤去",k:"dn",run:async(b,i)=>{await fadeOut([i]);const r=await rm([i]);if(!r.length)return false}},{s:"+2点",k:"up",run:async b=>{await addPt(b.o,2)}}]}],void 0,"t"]
].map(mk);
const mkDeck=d=>CARDS.filter(c=>c.d===d).flatMap(c=>c.m?[{...c}]:[{...c},{...c}]).sort(()=>Math.random()-.5);
const pwSt=(b,i)=>{const st=b.card.f.filter(f=>f.w==="s").reduce((s,f)=>s+f.pw(b,i),0);return st>0&&noUp(i,b.o)?0:st};   // 常在効果ぶんの増減
const pw=(b,i)=>Math.max(0,(b.card.p||0)+(b.bonus||0)+pwSt(b,i));
const AN=["左上","右上","左下","右下"];
