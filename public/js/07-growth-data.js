/* ===== 成長・カスタマイズ（土台） =====
   エフェクト＝カードを飾るアニメーション（Canvas描画。定義は FXG / FXCFG）。
   成長：GNEED ボタコインで1レベル上がり、エフェクトを1つ獲得。
   カスタマイズ：獲得したエフェクトをそのカードに付け外し。手札・盤面・一覧・詳細に反映。 */
const GK="bota_grow_v1",GNEED=10;
/* 成長エフェクトの定義
   一般＝FXG のカタログ。カテゴリごとに同時装着の上限があり（FX_CAT）、合計7種まで。
   固有＝FX_UNI に載っている植物だけが獲得でき、上の7種には数えない。
   「付き方」＝カードごとの書き出しJSON（animation）。FXCFG に入れると既定値より優先される。 */
const FX_CAT={weather:["天気",1],particles:["粒子",1],sparkle:["キラ",1],light:["ライト",1],sway:["揺れ",1],filter:["色加工",1],motion:["動き",1],texture:["質感",1]},FX_MAX=7;
const FXG=(()=>{const P=(cat,name,desc,e)=>({cat,name,desc,e}),
  w=(type,count,x)=>({kind:"weather",type,layer:"back+front",count,speed:1,size:1.5,sway:1,loop:"seamless",...x}),
  pt=(type,count,x)=>({kind:"particles",type,color:"mix",layer:"back+front",count,speed:1,size:1.5,sway:1,loop:"seamless",...x}),
  sp=pattern=>({kind:"sparkle",pattern,layer:"back+front",count:14,speed:1,size:1.5,loop:"seamless"}),
  fl=type=>({kind:"filter",type,strength:.6}),
  ev=(type,x)=>({kind:"weather",type,strength:.6,speed:1,...x}),lg=(type,x)=>({kind:"light",type,strength:.6,speed:1,...x}),mo=type=>({kind:"motion",type,strength:.6,speed:1}),tx=type=>({kind:"texture",type,strength:.6,speed:1});
 return{
  rain:P("weather","雨","しとしと雨が降ります",w("rain",40,{angleDeg:-4})),
  snow:P("weather","雪","雪がゆっくり降ります",w("snow",30)),
  fog:P("weather","霧","やわらかい霧が漂います",w("fog",6)),
  petals:P("particles","舞う花びら","花びらがひらひら舞います",pt("petals",14)),
  leaves:P("particles","舞う葉","葉っぱがひらひら舞います",pt("leaves",12)),
  glow:P("particles","光の粒","光の粒がふわっと昇ります",pt("glow",18,{layer:"front",color:undefined})),
  kira_star:P("sparkle","キラ（星）","星のきらめきが瞬きます",sp("star")),
  kira_cross:P("sparkle","キラ（十字）","十字のきらめきが瞬きます",sp("cross")),
  kira_dot:P("sparkle","キラ（ドット）","丸いきらめきが瞬きます",sp("dot")),
  kira_diamond:P("sparkle","キラ（ダイヤ）","ひし形のきらめきが瞬きます",sp("diamond")),
  leak:P("light","ライトリーク","暖かい光が端から差し込みます",{kind:"light",type:"lightLeak",strength:.6,speed:1,angle:45}),
  komorebi:P("light","木漏れ日","木漏れ日がゆらゆら揺れます",{kind:"light",type:"komorebi",strength:.6,speed:1,size:1.5}),
  sway:P("sway","揺れ","風でメインの絵がそよぎます",{kind:"sway",target:"main",deg:1,periodSec:7,pivot:"anchorY"}),
  f_sunset:P("filter","夕景","夕焼け色に染まります",fl("sunset")),
  f_mono:P("filter","白黒","白黒になります",fl("mono")),
  f_sepia:P("filter","セピア","古い写真のような色になります",fl("sepia")),
  f_cool:P("filter","クール","涼しげな青みになります",fl("cool")),
  f_vivid:P("filter","ビビッド","色が鮮やかになります",fl("vivid")),
  f_night:P("filter","夜","青い夜の空気に包まれます",fl("night")),
   f_gold:P("filter","黄金","金色の輝きに包まれます",fl("gold")),
   f_ink:P("filter","水墨","墨絵のような濃淡になります",fl("ink")),
   f_spring:P("filter","春","春の色合いになります",fl("spring")),
   f_summer:P("filter","夏","夏の色合いになります",fl("summer")),
   f_autumn:P("filter","秋","秋の色合いになります",fl("autumn")),
   f_winter:P("filter","冬","冬の色合いになります",fl("winter")),
   rainbow:P("weather","虹","うっすらした虹が現れては消えます",ev("rainbow")),
   frost:P("weather","霜","縁から霜がゆっくり忍び寄ります",ev("frost")),
   cloudShadow:P("weather","雲の影","大きな雲の影がゆっくり横切ります",ev("cloudShadow",{size:1.5})),
   pollen:P("particles","花粉","細かな花粉が横へ流れます",pt("pollen",48,{color:undefined})),
   wind:P("particles","風の筋","風の筋が横へ流れます",pt("wind",14,{color:undefined})),
   leaves_flow:P("particles","流れる葉","風に運ばれた葉が横へ流れます",pt("leaves_flow",20)),
   petals_flow:P("particles","流れる花びら","風に運ばれた花びらが横へ流れます",pt("petals_flow",26)),
   moonlight:P("light","月光","青白い月の光に包まれます",lg("moonlight")),
   lightShafts:P("light","光の筋","斜めの光の帯が差し込みます",lg("lightShafts",{angle:25})),
   windWave:P("motion","風の波","風の波がカードを渡ります",mo("windWave")),
   castShadow:P("motion","落ち影","メインの影が背景に落ち、傾きで動きます",mo("castShadow")),
   glossSweep:P("texture","光沢","傾けると光の帯が走ります",tx("glossSweep")),
   glossLayered:P("texture","層の光沢","傾けると層ごとにずれて光が流れます",tx("glossLayered")),
   goldFoil:P("texture","金箔","傾きで金箔がきらりと光ります",tx("goldFoil")),
   paperTexture:P("texture","和紙","和紙のような質感になります",tx("paperTexture")),
  ume_petals:P("particles","花びら(ウメ)","ウメの花びらが舞います",pt("ume_petals",14)),
  momiji_leaves:P("particles","葉(もみじ)","もみじの葉が舞います",pt("momiji_leaves",12)),
  tanpopo_fluff:P("particles","たんぽぽの綿毛","綿毛がふわふわ漂います",pt("tanpopo_fluff",10,{color:undefined})),
  shinju_light:P("light","神樹の光","根の割れ目から光が脈打ち、光の粒が湧き上がります",{kind:"shinju",type:"shinju_light",pulse:{target:"sub",opacity:[.55,1],periodSec:4,scale:[1,1.02],pivot:"anchorY"},emitter:{source:"sub2",count:24,speed:.5,size:.8,direction:"up"}})}})();
const FX_UNI={"ウメ":["ume_petals"],"もみじ":["momiji_leaves"],"たんぽぽ":["tanpopo_fluff"],"神樹の根":["shinju_light"]};
/* カードごとの付き方（書き出しJSONの animation をそのまま入れる） */
const FXCFG={"モクセイ":{"effects":[{"kind":"particles","type":"petals","color":"orange","layer":"back+front","count":36,"speed":1,"size":2.55,"loop":"seamless","sway":1.3}],"unique":null},"クロッカス":{"effects":[{"kind":"weather","type":"snow","layer":"back+front","count":40,"speed":1,"size":1.5,"loop":"seamless","sway":1.3}],"unique":null},"チューリップ":{"effects":[{"kind":"particles","type":"petals","color":"pink","layer":"back+front","count":36,"speed":1,"size":2.7,"loop":"seamless","sway":1.3}],"unique":null},"ゆり":{"effects":[{"kind":"particles","type":"petals","color":"pink","layer":"back+front","count":36,"speed":1,"size":2.7,"loop":"seamless","sway":1.3}],"unique":null},"もみじ":{"effects":[],"unique":{"effects":[{"kind":"particles","type":"momiji_leaves","color":"mix","layer":"back+front","count":24,"speed":1,"size":3,"loop":"seamless","sway":1.5}]}},"たんぽぽ":{"effects":[],"unique":{"effects":[{"kind":"particles","type":"tanpopo_fluff","spriteSource":"effect-layer","spriteLayerId":75,"layer":"back+front","count":16,"speed":0.7,"size":1.5,"loop":"seamless","sway":1.3}]}},"ウメ":{"effects":[],"unique":{"effects":[{"kind":"particles","type":"ume_petals","color":"mix","spriteSource":"effect-layer","spriteLayerId":66,"layer":"back+front","count":24,"speed":0.85,"size":1.5,"loop":"seamless","sway":1.2}]}},"スギ":{"effects":[{"kind":"particles","type":"glow","layer":"front","count":30,"speed":1,"size":1.5,"loop":"seamless","sway":1.3}],"unique":null},"ハナミズキ":{"effects":[{"kind":"particles","type":"petals","color":"white","layer":"back+front","count":36,"speed":1,"size":2.25,"loop":"seamless","sway":1.3}],"unique":null},"桜":{"effects":[{"kind":"sway","target":"main","deg":1,"periodSec":7,"pivot":"anchorY"}],"unique":null},"ネモフィラ":{"effects":[{"kind":"weather","type":"fog","layer":"back+front","count":6,"speed":1.5,"size":2.25,"loop":"seamless","sway":2}],"unique":null}};
const FX_OLD={kira:"kira_star",petal:"petals"},fxMap=id=>FX_OLD[id]||id;
const fxEid=e=>e.kind==="sparkle"?"kira_"+e.pattern:e.kind==="filter"?"f_"+e.type:e.kind==="light"?(e.type==="lightLeak"?"leak":e.type):e.kind==="sway"?"sway":e.type;
/* 花びらの色（カードごと）。ここに無いカードは、設定JSONの色か、カラフルな標準色 */
const FX_COLORFUL=["#ff8fb8","#ffd166","#b9a0ff","#7fd0ff","#ff9a76","#ffffff","#9be3a0","#ff6fae"],PURPLE=["#c6a8f0","#a07be0","#b890ea"];
const FX_PCOL={"牡丹":["#e8454f","#ff6b6b","#c92f3a","#ff8a8a"],"クロッカス":["#ffffff","#ffd84a","#b48cf0"],"たんぽぽ":["#ffd84a","#ffe680","#ffc928"],"ネモフィラ":["#bfe3ff","#8fcaf5","#a8d8ff","#d8efff"],"ラベンダー":PURPLE,"すみれ":PURPLE,"ゆり":["#ffffff","#f6f6f2","#fffbe8"],"桜":["#ffe3ec","#ffd0de","#fff0f4"],"ウメ":["#ffb3c9","#ff8fb0","#ffc6d6"],"チューリップ":FX_COLORFUL};
const fxEnt=(id,n)=>{const c=FXCFG[n],a=c?[...(c.effects||[]),...((c.unique&&c.unique.effects)||[])]:[];let e=a.find(e=>fxEid(e)===id)||(FXG[id]&&FXG[id].e);if(e&&FX_PCOL[n]&&(e.type==="petals"||e.type==="ume_petals"||e.type==="petals_flow"))e={...e,colors:FX_PCOL[n]};return e};
const fxUni=n=>{const c=FXCFG[n],u=c&&c.unique&&c.unique.effects?c.unique.effects.map(fxEid):[];return[...new Set([...(FX_UNI[n]||[]),...u])].filter(id=>FXG[id])};
const FX_BAN={"神樹の根":["particles","sway"]},fxOk=(id,n)=>!(FX_BAN[n]||[]).includes(FXG[id].cat);
/* 固有（そのカードだけが獲得できる）：カテゴリは一般と同じ（粒子・ライト）で、上限もそのカテゴリに従う */
const FX_UQ=new Set(Object.keys({...FX_UNI,...FXCFG}).flatMap(fxUni));
const fxGen=n=>Object.keys(FXG).filter(k=>!FX_UQ.has(k)&&fxOk(k,n));
/* 獲得の出やすさ（1が標準）。色や形の種類が多いものは少し多めに。 */
const FX_W={petals:2,leaves:1.5,petals_flow:2,leaves_flow:1.5,f_night:.7,f_gold:.7,f_ink:.7,f_spring:.7,f_summer:.7,f_autumn:.7,f_winter:.7,glossSweep:.8,glossLayered:.8,goldFoil:.8,paperTexture:.8,kira_star:.8,kira_cross:.8,kira_dot:.8,kira_diamond:.8,f_sunset:.7,f_mono:.7,f_sepia:.7,f_cool:.7,f_vivid:.7,ume_petals:1.5,momiji_leaves:1.5,tanpopo_fluff:1.5};
const fxPick=a=>{const w=a.map(id=>FX_W[id]==null?1:FX_W[id]);let r=Math.random()*w.reduce((x,y)=>x+y,0);for(let i=0;i<a.length;i++){r-=w[i];if(r<0)return a[i]}return a[a.length-1]};
const fxEquip=(g,id)=>{const cat=FXG[id].cat,cap=FX_CAT[cat][1],same=g.eq.filter(x=>FXG[x]&&FXG[x].cat===cat);while(same.length>=cap){const o=same.shift();g.eq=g.eq.filter(x=>x!==o)}g.eq.push(id);const gn=()=>g.eq.filter(x=>!FX_UQ.has(x));while(gn().length>FX_MAX){const o=gn()[0];g.eq=g.eq.filter(x=>x!==o)}};
const fxNorm=ids=>[...new Set((ids||[]).map(fxMap))].filter(id=>FXG[id]);
let GR=(()=>{try{const j=JSON.parse(localStorage.getItem(GK)||"null");if(j&&typeof j==="object"){const cards={};for(const[n,v]of Object.entries(j.cards||{})){const own=fxNorm(v.own),fo=[...new Set(Array.isArray(v.fo)?v.fo:[])].filter(id=>FRD[id]),g={lv:v.lv|0,own,eq:[],fo,fr:FRD[v.fr]&&fo.includes(v.fr)?v.fr:null};fxNorm(v.eq).filter(id=>own.includes(id)).forEach(id=>fxEquip(g,id));cards[n]=g}return{items:j.items|0,cards}}}catch{}return{items:0,cards:{}}})();
const gsave=()=>{try{localStorage.setItem(GK,JSON.stringify(GR))}catch{}};
const gst=n=>GR.cards[n]||(GR.cards[n]={lv:0,own:[],eq:[],fo:[],fr:null});
/* 読み込み時：Lvに見合う固有（floor(Lv/10)個、定義数が上限）が足りなければ付与 */
(()=>{let ch=0;for(const[n,g]of Object.entries(GR.cards)){const all=fxUni(n),want=Math.min(Math.floor((g.lv|0)/10),all.length);let have=g.own.filter(id=>FX_UQ.has(id)).length;
  while(have<want){const u=all.filter(id=>!g.own.includes(id));if(!u.length)break;g.own.push(fxPick(u));have++;ch=1}}if(ch)gsave()})();
if(GR.items>0){COIN+=GR.items;GR.items=0;gsave();coinSave()}
/* ---- 汎用エフェクト（ショップで買う）：レベルアップの獲得とは別の仕組み ---- */
const INV_K="bota_inv_v1";let INV=(()=>{try{const j=JSON.parse(localStorage.getItem(INV_K)||"{}")||{},o={};for(const[k,v]of Object.entries(j))if(FXG[k]&&!FX_UQ.has(k)&&v>0)o[k]=v|0;return o}catch{return{}}})();
const invSave=()=>{try{localStorage.setItem(INV_K,JSON.stringify(INV))}catch{}},invTotal=()=>Object.values(INV).reduce((a,b)=>a+b,0);
function toast(h){const d=document.createElement("div");d.className="ctoast";d.innerHTML=h;document.body.append(d);setTimeout(()=>d.remove(),2600)}
/* 日替わりの品ぞろえ：ローカルの日付で決まり、その日は誰が見ても同じ（価格も固定）。0時に入れ替わる */
const SHOP_K="bota_shop_v1";
const dayKey=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const hash32=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng32=a=>()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
/* ===== ショップ：植物新聞の一面（朝刊） =====
   毎日10品。カード1＋エフェクト3は必ず入れ、残り6品はカード裏面・カード枠・アイコン・二つ名の袋から、レア度の重み（12/8/5/3/1）で重複なしに引く。値段は priceOf（00）。
   品ぞろえ・並び・紙面（SH_TPL）はすべて日付の種で決まる。品ぞろえは最初に開いたときに SHOP.ln へ保存するので、買っても開き直しても入れ替わらない（カードの候補は引く時点の未所持）。
   並びはカード＞エフェクト＞裏面＞枠＞アイコン＞二つ名、同じ種類の中はレア度の高い順（同じレア度は日付の種）。先頭（必ずカード）が主役で最大の枠、あとは枠の大きい順に入る。 */
const RAR_W=[0,12,8,5,3,1],SHOP_N=10;
const SHT_N={cd:"カード",fx:"エフェクト",fr:"カード枠",bk:"カード裏面",ic:"アイコン",ti:"二つ名"},SHT_E={cd:"CARD",fx:"EFFECT",fr:"FRAME",bk:"BACK",ic:"ICON",ti:"TITLE"},SH_ORD={cd:0,fx:1,bk:2,fr:3,ic:4,ti:5};
const SH_USE={cd:"手に入れると、デッキに入れて使えます。",fx:"成長画面の「アイテム」から好きなカードに装着できます。装着するとそのカード専用になります。",fr:"成長画面の「アイテム」から好きなカードに装着できます。装着するとそのカード専用になります。",bk:"デッキ構築画面で、デッキごとに装着できます。一度買えばずっと使えます。",ic:"設定画面で、プロフィールのアイコンにできます。",ti:"設定画面で、プロフィールの二つ名にできます。"};
const SH_CAP={fx:"成長画面で装着",fr:"成長画面で装着",bk:"デッキ構築で装着",ic:"設定画面で使用",ti:"設定画面で使用"};
/* 絵の縦横比（歪ませない）：[CSSのaspect-ratio, 数値] */
/* 白黒にすると地と同化する淡い絵（霧・雪・白い花など）。コントラストを強めて見分けられるようにする。tools/shoptest.py が全品を測って、足りない品を知らせる */
const SH_PALE=new Set(["bk:hyouka","bk:fubuki","cd:キウイ","cd:ハナミズキ","fx:goldFoil","fx:f_winter","ic:c:kw","ic:c:ks","ic:c:hm","ic:c:iv"]);
const SH_AR={cd:["124/201",.617],fx:["1/1",1],fr:["50/74",.676],bk:["50/74",.676],ic:["1/1",1]};
/* 紙面（12列）。文字＝枠の名前、a が主役、b→j が2番手以下。必ず長方形で、a→j の順に面積が小さくなること（tools/shoptest.py が検査）。
   枠の大きさ：全体の10%以上＝M（説明文あり）、4.5%以上＝S、それ未満＝X。主役はL */
const SH_TPL=[
 ["aaaaaabbbccc","aaaaaabbbccc","aaaaaabbbccc","aaaaaaddeeff","aaaaaaddeeff","ggghhhiiijjj"],
 ["bbbbaaaaaaaa","bbbbaaaaaaaa","bbbbaaaaaaaa","bbbbaaaaaaaa","ccccdddeeeff","ccccdddeeeff","ccccgghhiijj"],
 ["aaaaaaabbbbb","aaaaaaabbbbb","aaaaaaaccccc","aaaaaaaccccc","ddddeeeeffff","ddddeeeeffff","ggghhhiiijjj"],
 ["bbbaaaaaaccc","bbbaaaaaaccc","bbbaaaaaaccc","bbbaaaaaaccc","dddeeefffggg","dddeeefffggg","hhhhiiiijjjj"],
 ["bbbbcccaaaaa","bbbbcccaaaaa","bbbbcccaaaaa","ddddeeeaaaaa","ddddeeeaaaaa","fffgghhaaaaa","fffiijjaaaaa"],
 ["ggghhhiiijjj","aaaaaaabbbbb","aaaaaaabbbbb","aaaaaaaccccc","aaaaaaaccccc","ddddeeeeffff","ddddeeeeffff"]];
function shopTiers(T){const R=T.length,n={};for(const r of T)for(const c of r)n[c]=(n[c]||0)+1;return[..."abcdefghij"].map((c,i)=>{const f=n[c]/(12*R);return i?f>=.1?"M":f>=.045?"S":"X":"L"})}
const shopTplIx=key=>hash32("botagraphy-tpl:"+key)%SH_TPL.length;
const shopItem=(t,id)=>({t,id,k:t+":"+id,rar:rarOf(t,id),price:priceOf(t,id)}),shopSplit=k=>{const i=k.indexOf(":");return[k.slice(0,i),k.slice(i+1)]};
const shopExists=(t,id)=>t==="cd"?!!byN(id)&&!byN(id).tok:t==="fx"?!!FXG[id]:t==="fr"?!!FRD[id]:t==="bk"?!!BKD[id]:t==="ic"?id.startsWith("e:")||(id.startsWith("c:")&&!!ART_N[id.slice(2)]):t==="ti"?EPI.includes(id):false;
/* 袋の中身（これまでと同じ）：カードは未所持、エフェクト・枠・裏面・二つ名はキャラ専用・固有・標準を除く、アイコンは🌱を除く */
function shopPool(){const p=[];POOL.filter(c=>!owned(c.n)).forEach(c=>p.push({t:"cd",id:c.n}));
 Object.keys(FXG).filter(k=>!FX_UQ.has(k)).forEach(id=>p.push({t:"fx",id}));Object.keys(FRD).filter(k=>!FR_EX.has(k)).forEach(id=>p.push({t:"fr",id}));
 Object.keys(BKD).filter(k=>k!=="std"&&!BK_EX.has(k)).forEach(id=>p.push({t:"bk",id}));
 [...ICON_E.map(e=>"e:"+e),...Object.keys(ART_N).map(k=>"c:"+k)].filter(x=>x!=="e:🌱").forEach(id=>p.push({t:"ic",id}));EPI.forEach(id=>p.push({t:"ti",id}));return p}
function shopDraw(key){const r=rng32(hash32("botagraphy-shop6:"+key)),p=shopPool(),out=[];
 const take=(L,n)=>{L=L.slice();while(n-->0&&L.length){const w=L.map(x=>RAR_W[rarOf(x.t,x.id)]);let q=r()*w.reduce((a,v)=>a+v,0),j=0;while(j<L.length-1&&q>=w[j]){q-=w[j];j++}const x=L.splice(j,1)[0];out.push(x.t+":"+x.id)}};
 take(p.filter(x=>x.t==="cd"),1);take(p.filter(x=>x.t==="fx"),3);take(p.filter(x=>x.t!=="cd"&&x.t!=="fx"),SHOP_N-out.length);return out}
let SHOP=(()=>{try{const j=JSON.parse(localStorage.getItem(SHOP_K)||"{}")||{};return{v:j.v|0,d:typeof j.d==="string"?j.d:"",n:j.n|0,sold:Array.isArray(j.sold)?j.sold.map(x=>String(x).includes(":")?x:"fx:"+x):[],ln:Array.isArray(j.ln)?j.ln.filter(x=>typeof x==="string"):null}}catch{return{v:2,d:"",n:0,sold:[],ln:null}}})();
const shopSave=()=>{try{localStorage.setItem(SHOP_K,JSON.stringify(SHOP))}catch{}};
/* 品ぞろえの種：日付＋更新回数（更新回数はテスト用の「商品更新」で増える。日付が変わると0に戻る）。その日の10品は最初に開いたときに保存する */
const shopSync=()=>{const k=dayKey();if(SHOP.v!==2){SHOP.v=2;SHOP.ln=null}/* v0.51：品ぞろえの構成を変えたので、旧版の保存分は一度だけ引き直す */if(SHOP.d!==k){SHOP={v:2,d:k,n:0,sold:[],ln:null};shopSave()}const key=k+(SHOP.n?":"+SHOP.n:"");
 if(!(SHOP.ln&&SHOP.ln.length===SHOP_N&&new Set(SHOP.ln).size===SHOP_N&&SHOP.ln.every(x=>shopExists(...shopSplit(x))))){SHOP.ln=shopDraw(key);shopSave()}return key};
/* 紙面の順：カード＞エフェクト＞裏面＞枠＞アイコン＞二つ名。同じ種類の中はレア度の高い順（同じレア度は日付の種）。先頭が主役 */
function shopLineup(){const key=shopSync();return SHOP.ln.map(k=>{const it=shopItem(...shopSplit(k));it.tb=hash32("botagraphy-tb:"+key+":"+k);return it}).sort((a,b)=>SH_ORD[a.t]-SH_ORD[b.t]||b.rar-a.rar||a.tb-b.tb)}
const SH=document.createElement("div");SH.id="shop";document.body.append(SH);let SHT=0,SHN=null;
const shopOwned=it=>it.t==="cd"?owned(it.id):it.t==="bk"?BKO.includes(it.id):it.t==="ic"?ICO.includes(it.id):it.t==="ti"?TTO.includes(it.id):false;
const shopHave=it=>it.t==="cd"?+owned(it.id):it.t==="fx"?INV[it.id]||0:it.t==="fr"?FRI[it.id]||0:+shopOwned(it);
/* 状態：own＝持っている（カード・裏面・アイコン・二つ名）／sold＝売り切れ（今日買った・持っている）／poor＝コイン不足 */
const shopSt=it=>{const own=shopOwned(it),sold=SHOP.sold.includes(it.k)||own;return{own,sold,poor:!sold&&COIN<it.price}};
function shopInfo(it){if(it.t==="cd"){const c=byN(it.id);return{n:c.n,d:`${isMn(c)?"メイン・":""}コスト${c.c}　パワー${c.p}`}}if(it.t==="fx"){const d=FXG[it.id];return{n:d.name,d:d.desc}}if(it.t==="fr"||it.t==="bk"){const d=(it.t==="fr"?FRD:BKD)[it.id];return{n:d.name,d:d.desc}}
  if(it.t==="ic")return{n:it.id[0]==="e"?"絵文字アイコン":(ART_N[it.id.slice(2)]||"")+"のイラスト",d:""};return{n:it.id,d:""}}
/* 小さな見本（GET! ウインドウ用） */
function shopPv(it){if(it.t==="cd")return`<div class="sp-pv cdpv">${cardEl(byN(it.id)).outerHTML}</div>`;
  if(it.t==="fx")return`<div class="sp-pv">${fxHTML([it.id],"")}</div>`;
  if(it.t==="fr")return`<div class="sp-pv cardpv"><div class="pvf"><i>🌱</i>${frHTML(it.id)}</div></div>`;
  if(it.t==="bk")return`<div class="sp-pv cardpv">${bkHTML(it.id,"pvb")}</div>`;
  return`<i class="spav${it.id[0]==="e"?" e":""}" style="${avStyle(it.id)}">${esc(avTxt(it.id))}</i>`}
/* 紙面の絵：枠いっぱいに、縦横比を保って置く（.np-pl が比率を持つ） */
/* エフェクト・枠は、持っているカードの1枚（品ごとに日替わりで固定）に重ねた姿で見せる。着けられるカードが無いときだけ小さな見本 */
const shopSample=it=>{if(it.t!=="fx"&&it.t!=="fr")return null;const a=CARDS.filter(c=>!c.tok&&ART[c.n]&&owned(c.n)&&(it.t!=="fx"||fxOk(it.id,c.n))).sort((x,y)=>x.n<y.n?-1:1);return a.length?a[hash32("sample:"+it.k)%a.length]:null};
/* 紙面のカードには data-n を付けない（付けると fxScan／frScan が「そのカードの装着中の状態」で上書きしてしまい、見せたいエフェクト・枠が消える） */
const shopCard=c=>{const e=cardEl(c);delete e.dataset.n;return e};
function shopPlate(it,smp){if(it.t==="cd")return shopCard(byN(it.id)).outerHTML;
  if(smp){const e=shopCard(smp);e.insertAdjacentHTML("beforeend",it.t==="fx"?fxHTML([it.id],smp.n,true):frHTML(it.id));return e.outerHTML}
  if(it.t==="fx")return`<span class="sp-pv">${fxHTML([it.id],"")}</span>`;if(it.t==="fr")return`<span class="pvf"><i>🌱</i>${frHTML(it.id)}</span>`;if(it.t==="bk")return bkHTML(it.id,"pvb");
  return`<i class="spav${it.id[0]==="e"?" e":""}" style="${avStyle(it.id)}">${esc(avTxt(it.id))}</i>`}
const shopVisHTML=it=>{if(it.t==="ti")return"";const smp=shopSample(it),ar=smp?SH_AR.cd:SH_AR[it.t];return`<span class="np-v" style="--ar:${ar[0]};--arn:${ar[1]}"><span class="np-pl k-${smp?"cd":it.t}">${shopPlate(it,smp)}</span></span>`};
const shopStars=r=>`<span class="np-st" role="img" aria-label="レア度${r}（${RAR_N[r]}）">${"★".repeat(r)}${"☆".repeat(5-r)}</span>`;
const shopDeck=it=>it.t==="cd"?String(byN(it.id).t||"").replace(/<[^>]*>/g,""):shopInfo(it).d,shopCap=it=>it.t==="cd"?shopInfo(it).d:SH_CAP[it.t];
const shopPrice=(it,s)=>`<span class="np-pr${s.sold?" is-sold":s.poor?" is-poor":""}"><span class="np-pv"><i>B</i>${it.price}</span>${s.sold?`<em>${s.own?"所持済み":"売り切れ"}</em>`:s.poor?"<em>不足</em>":""}</span>`;
/* 1品：枠の大きさ（tier）で文字の量が変わる。L＝主役、M＝説明文あり、S/X＝絵・名前・レア度・値段だけ */
function shopItemHTML(it,i,tier){const d=shopInfo(it),s=shopSt(it),big=tier==="L"||tier==="M",deck=big||(tier!=="X"&&(it.t==="cd"||it.t==="fx"))?shopDeck(it):"",cap=big?shopCap(it):"";
  const lab=`${d.n}、${SHT_E[it.t]}、レア度${it.rar}、${it.price}ボタコイン${s.sold?(s.own?"、所持済み":"、売り切れ"):s.poor?"、コイン不足":""}`;
  return`<button type="button" class="np-it s${i} t${tier} k-${it.t}${SH_PALE.has(it.k)?" pale":""}${s.sold?" sold":""}${s.own?" own":""}${s.poor?" poor":""}${it.k===SHN?" got":""}" data-s="open" data-k="${esc(it.k)}" aria-label="${esc(lab)}"><span class="np-in">${shopVisHTML(it)}<span class="np-tx"><span class="np-kk"><b>${SHT_E[it.t]}</b></span><b class="np-h">${esc(d.n)}</b>${deck?`<span class="np-dk">${esc(deck)}</span>`:""}${cap?`<span class="np-cp">${esc(cap)}</span>`:""}<span class="np-mt">${shopStars(it.rar)}${shopPrice(it,s)}</span></span></span></button>`}
/* 店番ホルトのひとこと（購入・更新で変わり、数秒で元に戻る）。表情は購入のときだけ happy */
const SHS_L=["いらっしゃいませ。今日の入荷品です。","朝摘みの品が届いていますよ。ゆっくりご覧ください。","気になる品は、タップで詳しく見られます。","温室の奥から、とっておきを出しました。"];
let SHS={t:"",h:0},SHSTM=0;
const shopIdle=()=>SHS_L[hash32(shopSync())%SHS_L.length],HOLT_IMG=h=>h?"img/tutorial-holt-happy.webp":"img/tutorial-holt.webp";
function shopSay(t,h){SHS={t,h:h?1:0};const e=SH.querySelector(".np-say"),im=SH.querySelector(".np-holt img");if(e)e.textContent=t;if(im)im.src=HOLT_IMG(h);
  clearTimeout(SHSTM);SHSTM=setTimeout(()=>{SHS={t:"",h:0};const e=SH.querySelector(".np-say"),im=SH.querySelector(".np-holt img");if(e)e.textContent=shopIdle();if(im)im.src=HOLT_IMG(0)},5000)}
/* 題字：右側に縦書き。今日の日付が看板。号数は元日からの通し日数（スマホでは上に横書き） */
function shopMast(){const n=new Date(),w="日月火水木金土"[n.getDay()],no=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(n.getFullYear(),0,0))/864e5);
  return`<aside class="np-mast"><time class="np-dt" datetime="${dayKey()}"><b>${n.getDate()}</b><span><em>${n.getFullYear()}年${n.getMonth()+1}月</em><em>${w}曜日</em></span></time><h2 class="np-tt">ボタグラフィ日報</h2><p class="np-strip"><span>第${no}号</span><span>本日の入荷<i class="tcy">${SHOP_N}</i>品</span><span>毎日<i class="tcy">0</i>時に入れ替わります</span></p></aside>`}
function shopRender(){const key=shopSync(),L=shopLineup(),T=SH_TPL[shopTplIx(key)],tiers=shopTiers(T),ga=T.map(r=>`'${[...r].join(" ")}'`).join(" ");
  SH.innerHTML=`<div class="np-pg"><nav class="np-bar"><button class="np-bt" data-s="back" type="button">← 戻る</button><button class="np-bt tst" data-s="refresh" type="button">商品更新（テスト）</button><span class="sp"></span><span class="cbadge np-coin"><small>所持ボタコイン</small><b><i>B</i><span class="cb-n">${COIN}</span></b></span></nav>
  <div class="np-main"><div class="np-grid" style="--ga:${ga};--rows:${T.length}">${L.map((it,i)=>shopItemHTML(it,i,tiers[i])).join("")}</div>${shopMast()}</div>
  <footer class="np-ft"><span class="np-holt"><img src="${HOLT_IMG(SHS.h)}" alt="" draggable="false"></span><p class="np-say"><b>店番 ホルト</b>${esc(SHS.t||shopIdle())}</p></footer></div>`;SHN=null}
function shopTimer(){clearTimeout(SHT);const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,0,200);SHT=setTimeout(()=>{if(SH.classList.contains("on")){shopDetailClose(1);shopRender();shopTimer()}},Math.max(1000,m-n))}
function shopOpen(){SHS={t:"",h:0};shopRender();SH.scrollTop=0;SH.classList.add("on");shopTimer();/* ショップが不透明になるまでホームを残す（背面のバトル画面が一瞬見えるのを防ぐ） */setTimeout(()=>{if(SH.classList.contains("on"))$("home").classList.remove("on")},300)}
/* ショップ表示中は背面の画面を描画しない（body.shopon。CSSで content-visibility:hidden）。これが一番効く */
new MutationObserver(()=>document.body.classList.toggle("shopon",SH.classList.contains("on"))).observe(SH,{attributes:true,attributeFilter:["class"]});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&SH.classList.contains("on")){const d=SD.classList.contains("on")?SD.dataset.k:null;shopRender();shopTimer();if(d&&!shopLineup().some(x=>x.k===d))shopDetailClose(1)}});
SH.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const a=b.dataset.s;
  if(a==="back"){scrGo(()=>{shopDetailClose(1);SH.classList.remove("on");clearTimeout(SHT);homeOpen()},"back")}
  else if(a==="refresh"){SHOP.n=(SHOP.n||0)+1;SHOP.sold=[];SHOP.ln=null;shopSave();SHS={t:"",h:0};shopRender();shopSay("新しい品が届きましたよ。",0)}
  else if(a==="open"){shopDetail(b.dataset.k);shopSay("気になりますか？どうぞご覧ください。",0)}};
/* 詳細ウインドウ（#shdt）：名前・種類・レア度・説明・所持数・価格・購入ボタン。エフェクトと枠は、持っているカードにランダムに着けた姿を色つき・動く状態で見せる。
   ここは常にカラー・動きあり（紙面の白黒・静止は一覧だけ。「動きを減らす」の設定では動かさない） */
const SD=document.createElement("div");SD.id="shdt";document.body.append(SD);
function shopDetail(k){const it=shopLineup().find(x=>x.k===k);if(!it)return;const d=shopInfo(it),s=shopSt(it),have=shopHave(it),lack=Math.max(0,it.price-COIN),dk=shopDeck(it),live=it.t==="fx"||it.t==="fr",smp=shopSample(it);
  const st=s.own?["own","所持済み"]:s.sold?["sold","売り切れ"]:s.poor?["poor",`コイン不足（あと B ${lack}）`]:["ok","スライドして購入"],off=st[0]!=="ok";
  SD.dataset.k=k;SD.className="on";
  SD.innerHTML=`<div class="np-dw" role="dialog" aria-modal="true" aria-label="${esc(d.n)}"><button class="np-x" data-s="close" type="button">閉じる　✕</button>
  <div class="np-dv k-${it.t}">${it.t==="ti"?`<div class="np-dty">${esc(d.n)}</div>`:shopVisHTML(it)}</div>
  <div class="np-dx"><p class="np-kk"><b>${SHT_E[it.t]}</b></p><h3 class="np-dh">${esc(d.n)}</h3><p class="np-ds">${shopStars(it.rar)}</p>
   ${dk?`<p class="np-dd">${esc(dk)}</p>`:""}${it.t==="cd"?`<p class="np-dd sub">${esc(d.d)}</p>`:""}<p class="np-dd sub">${esc(SH_USE[it.t])}</p>
   ${live?`<dl class="np-dl"><div><dt>所持数</dt><dd>${have}</dd></div></dl>`:""}
   <div class="np-sl ${st[0]}" data-k="${esc(it.k)}"><span class="np-sl-lab">${st[1]}</span><b class="np-sl-pr"><i>B</i>${it.price}</b><button class="np-sl-th" type="button" role="slider" aria-label="右へスライドして購入（${it.price}ボタコイン）" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"${off?' disabled aria-disabled="true"':""}><span aria-hidden="true">▶▶</span></button></div></div></div>`;
  if(live){const host=SD.querySelector(".np-dv"),keep=host.innerHTML;if(!pvwMount(host,it.t,it.id,smp&&smp.n)){host.innerHTML=keep+'<small class="np-note">着けられる所持カードがないため、見本を表示しています。</small>'}}
  shopSlider(SD.querySelector(".np-sl"));const x=SD.querySelector(".np-x");if(x)x.focus({preventScroll:true})}
/* 購入バー：つまみを右端までスライドで購入。途中で離す・キャンセルされると元に戻る。マウス・タッチ・キーボード（→で少しずつ／Enterで確定）に対応 */
function shopSlider(bar){const th=bar&&bar.querySelector(".np-sl-th");if(!th||th.disabled)return;let x0=0,sx=0,drag=0,pid=-1;
  const max=()=>Math.max(1,bar.clientWidth-th.offsetWidth-8),set=v=>{v=Math.max(0,Math.min(max(),v));bar.style.setProperty("--x",v+"px");bar.style.setProperty("--p",(v/max()).toFixed(3));th.setAttribute("aria-valuenow",Math.round(v/max()*100));return v};
  const done=()=>{bar.classList.add("go");set(max());setTimeout(()=>shopBuy(bar.dataset.k),160)},back=()=>{bar.classList.remove("drag");set(0)};
  th.onpointerdown=e=>{if(drag||bar.classList.contains("go"))return;drag=1;pid=e.pointerId;x0=e.clientX;sx=0;bar.classList.add("drag");try{th.setPointerCapture(pid)}catch{}e.preventDefault()};
  th.onpointermove=e=>{if(!drag||e.pointerId!==pid)return;sx=set(e.clientX-x0)};
  const end=ok=>e=>{if(!drag||e.pointerId!==pid)return;drag=0;bar.classList.remove("drag");try{th.releasePointerCapture(pid)}catch{}if(ok&&sx>=max()*.92)done();else back()};
  th.onpointerup=end(true);th.onpointercancel=end(false);th.onlostpointercapture=e=>{if(drag){drag=0;back()}};
  th.onkeydown=e=>{const cur=parseFloat(bar.style.getPropertyValue("--x"))||0;if(e.key==="ArrowRight"){sx=set(cur+max()*.25);if(sx>=max()*.99)done();e.preventDefault()}else if(e.key==="ArrowLeft"){sx=set(cur-max()*.25);e.preventDefault()}else if(e.key==="Enter"||e.key===" "||e.key==="End"){done();e.preventDefault()}else if(e.key==="Home"){back();e.preventDefault()}}}
function shopBuy(k){const it=shopLineup().find(x=>x.k===k);if(!it||SHOP.sold.includes(k)||COIN<it.price||shopOwned(it)){shopDetailClose(1);shopRender();return}
  COIN-=it.price;coinSave();
  if(it.t==="cd")ownAdd([it.id]);else if(it.t==="fx"){INV[it.id]=(INV[it.id]||0)+1;invSave()}else if(it.t==="fr"){FRI[it.id]=(FRI[it.id]||0)+1;friSave()}else if(it.t==="bk"){BKO.push(it.id);bkoSave()}else if(it.t==="ic"){ICO.push(it.id);icoSave()}else{TTO.push(it.id);ttoSave()}
  SHOP.sold.push(k);shopSave();SHN=k;shopDetailClose(1);shopRender();shopSay("お買い上げ、ありがとうございます！",1);shopGet(it)}
function shopDetailClose(quiet){if(!SD.classList.contains("on"))return;const k=SD.dataset.k;SD.className="";SD.innerHTML="";if(!quiet){const b=[...SH.querySelectorAll(".np-it")].find(e=>e.dataset.k===k);if(b)b.focus({preventScroll:true})}fxScan()}
addEventListener("keydown",e=>{if(e.key==="Escape"&&SD.classList.contains("on"))shopDetailClose()});
SD.onclick=e=>{const b=e.target.closest("[data-s]");if(!b){if(e.target===SD)shopDetailClose();return}if(b.dataset.s==="close")shopDetailClose()};
/* 「○○ GET!」を約2秒（ソロの報酬でも使う） */
const SHC=document.createElement("div");SHC.id="shcf";document.body.append(SHC);let SHCT=0;
const shcPv=it=>it.t==="ti"?"":`<div class="shcpv">${shopPv(it)}</div>`;
function shopGet(it){clearTimeout(SHCT);SHC.className="on g";SHC.innerHTML=`<div class="shcw get">${shcPv(it)}<b class="shcn">${esc(shopInfo(it).n)}</b><span class="shcg">GET!</span></div>`;SHCT=setTimeout(()=>{SHC.className=""},2000)}
SHC.onclick=()=>{clearTimeout(SHCT);SHC.className=""};
$("hbS").onclick=()=>scrGo(shopOpen);

const fxR=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)},fxX=(s,k)=>(6+fxR(s,k+500)*88).toFixed(1),
 fxSP=(s,k)=>`left:${(12+fxR(s,k+700)*76).toFixed(1)}%;top:${(10+fxR(s,k+900)*78).toFixed(1)}%;`;
const fxLite=(ids,n,mini)=>{let h="",f="",lk=0;const CK=performance.now()/1000,R=fxR;
 /* 周期・位相・何周目かは共通の時計から決める。再描画で作り直されても同じ位置から続き、周回ごとに位置が変わる */
 const Q=(i,q,d,m)=>{m=m||1;lk=Math.floor((CK+R(i,q+2)*d)/(d*m));return`--d:${d.toFixed(2)}s;--dl:${(-((CK+R(i,q+2)*d)%(d*m))).toFixed(2)}s;`};
 const FS={sunset:st=>`background:linear-gradient(180deg,rgba(255,150,70,.6),rgba(255,70,120,.55));opacity:${(.5*st).toFixed(2)}`,mono:st=>`background:#888;mix-blend-mode:saturation;opacity:${st}`,sepia:st=>`background:#b07a3a;mix-blend-mode:color;opacity:${(.8*st).toFixed(2)}`,cool:st=>`background:#4682ff;mix-blend-mode:soft-light;opacity:${st}`,vivid:st=>`background:#e03030;mix-blend-mode:saturation;opacity:${(.35*st).toFixed(2)}`,
  night:st=>`background:linear-gradient(180deg,#1a2a6c,#3b5bb0);mix-blend-mode:multiply;opacity:${(.75*st).toFixed(2)}`,
  gold:st=>`background:radial-gradient(circle at 50% 30%,#ffe9a0,#ffc247 70%);mix-blend-mode:soft-light;opacity:${st}`,
  ink:st=>`background:#808080;mix-blend-mode:saturation;opacity:${st}`,
  spring:st=>`background:linear-gradient(180deg,#ffd0e0,#b4eeac);mix-blend-mode:soft-light;opacity:${st}`,
  summer:st=>`background:linear-gradient(180deg,#78cdff,#ffe566);mix-blend-mode:soft-light;opacity:${st}`,
  autumn:st=>`background:linear-gradient(180deg,#e8832a,#a8421e);mix-blend-mode:soft-light;opacity:${st}`,
  winter:st=>`background:linear-gradient(180deg,#d0e4ff,#f4f8ff);mix-blend-mode:soft-light;opacity:${st}`},
 FS2={ink:st=>`background:radial-gradient(ellipse at 50% 42%,#f6f1e4,#9a9486);mix-blend-mode:soft-light;opacity:${st}`};
 ids.forEach((id,q)=>{const e=fxEnt(id,n);if(!e||e.kind==="sway")return;const z=(e.size||1.5)/1.5,sp=e.speed||1,N=(a,b)=>mini?a:b,
  I=(c,k,fn,ex)=>{let o="";for(let i=0;i<k;i++){const t=fn(i);o+=`<i class="${c}" style="${t}" data-s="${q*31+i}" data-k="${lk}"${ex?" "+ex(i):""}></i>`}return o},
  P=(i,d,m)=>{const t=Q(i,q,d,m);return`--x:${fxX(q*31+i,lk)}%;`+t},
  X=i=>P(i,(5+R(i,q+1)*3)/sp),
  S=b=>`--s:${Math.max(3,Math.min(16,b*z)).toFixed(1)};`,
  st=Math.max(0,Math.min(1,e.strength==null?.6:e.strength));
  if(e.kind==="weather"){
   if(e.type==="rain"){const a=e.angleDeg||0;h+=I("lp-rain",N(3,6),i=>P(i,.9/sp+R(i,q)*.4)+`--dx:${(Math.tan(a*Math.PI/180)*126).toFixed(1)}cqh;rotate:${-a}deg`)}
   else if(e.type==="snow")h+=I("lp-snow",N(3,5),i=>X(i)+S(3.2)+`--dx:${((fxR(q*31+i,lk+300)-.5)*14).toFixed(1)}cqw`);
   else if(e.type==="rainbow")h+=`<i class="lp-rbw" style="--a:${(.9*st).toFixed(2)};animation-duration:${(16/sp).toFixed(1)}s;animation-delay:${(-(CK%(16/sp))).toFixed(2)}s"></i>`;
   else if(e.type==="frost")h+=`<i class="lp-frost" style="animation-duration:${(12/sp).toFixed(1)}s;animation-delay:${(-(CK%(24/sp))).toFixed(2)}s"></i>`;
   else if(e.type==="cloudShadow")h+=I("lp-cs",N(1,2),i=>`--x:${30+i*34}%;--a:${st};`+Q(i,q,22/sp,1));
   else h+=I("lp-fog",N(1,2),i=>`bottom:${i*14-8}%;--w:${(100*z).toFixed(0)};`+Q(i,q,8/sp,2))}
  else if(e.kind==="particles"){
   if(e.type==="glow")h+=I("lp-glow",N(2,4),i=>X(i)+S(6.5));
   else if(e.type==="tanpopo_fluff")h+=I("lp-fluff",N(2,3),i=>X(i)+S(4.5));
   else if(e.type==="pollen")h+=I("lp-pol",N(5,9),i=>X(i)+S(5));
   else if(e.type==="wind")h+=I("lp-wnd",N(2,3),i=>X(i)+S(4));
   else if(e.type==="leaves_flow"||e.type==="petals_flow"){const c=e.type==="leaves_flow"?"lp-lfl":"lp-pfl",pl=FXE.pal(e);
    h+=I(c,N(3,4),i=>X(i)+S(7)+`--c:${pl[(q*31+i+lk)%pl.length]};--dx:${((fxR(q*31+i,lk+300)-.4)*18).toFixed(1)}cqw;--r:${(180+fxR(q*31+i,lk+400)*300).toFixed(0)}deg`,i=>`data-pl="${pl.join(",")}"`)}
   else{const c={petals:"lp-pet",ume_petals:"lp-ume",leaves:"lp-leaf",momiji_leaves:"lp-mj"}[e.type]||"lp-pet",b=c==="lp-pet"||c==="lp-ume"?6.5:7.5,pl=FXE.pal(e);
    h+=I(c,N(3,4),i=>X(i)+S(b)+`--c:${pl[(q*31+i+lk)%pl.length]};--dx:${((fxR(q*31+i,lk+300)-.4)*18).toFixed(1)}cqw;--r:${(180+fxR(q*31+i,lk+400)*300).toFixed(0)}deg`,i=>`data-pl="${pl.join(",")}"`)}}
  else if(e.kind==="sparkle")h+=I("lp-sp lp-"+e.pattern,N(3,4),i=>{const t=Q(i,q,2.6/sp);return fxSP(q*31+i,lk)+S(10)+t});
  else if(e.kind==="light"){
   if(e.type==="lightLeak"){const a=(e.angle||0)*Math.PI/180,cx=50+Math.sin(a)*62,cy=50-Math.cos(a)*62;h+=`<i class="lp-leak" style="animation-delay:${(-(CK%3.2)).toFixed(2)}s,${(-(CK%14)).toFixed(2)}s;background:radial-gradient(circle at ${cx}% ${cy}%,rgba(255,176,96,${(.85*st).toFixed(2)}),rgba(255,130,140,${(.34*st).toFixed(2)}) 45%,transparent 78%)"></i>`}
   else if(e.type==="moonlight")h+=`<i class="lp-moon" style="--a:${st}"></i>`;
   else if(e.type==="lightShafts")h+=I("lp-shaft",N(2,3),i=>`left:${8+i*34}%;--ang:${e.angle==null?25:e.angle}deg;--a:${(.9*st).toFixed(2)};--dl:${(-((CK+i*3)%20)).toFixed(2)}s;`);
   else h+=I("lp-kmr",N(2,3),i=>`left:${(R(i,q)*60).toFixed(0)}%;top:${(R(i,q+5)*60).toFixed(0)}%;--s:${(34*z).toFixed(0)};--dl:${(-((CK+i*2)%4)).toFixed(2)}s;--dl2:${(-((CK+i*2)%16)).toFixed(2)}s;opacity:${(.4+.5*st).toFixed(2)}`)}
  else if(e.kind==="motion"){
   if(e.type==="windWave")h+=`<i class="lp-wave" style="--a:${(.9*st).toFixed(2)};animation-duration:${(6/sp).toFixed(2)}s;animation-delay:${(-(CK%(6/sp))).toFixed(2)}s"></i>`;
   else h+=`<i class="lp-cast" style="--a:${st}"></i>`}
  else if(e.kind==="texture"){
   if(e.type==="glossSweep"||e.type==="glossLayered")h+=`<i class="lp-gl" style="--a:${st}"></i>`+(e.type==="glossLayered"?`<i class="lp-gl g2" style="--a:${st}"></i>`:"");
   else if(e.type==="goldFoil")h+=`<i class="lp-foil" style="animation-delay:${(-(CK%10)).toFixed(2)}s"></i>`;
   else h+=`<i class="lp-paper" style="--a:${st}"></i>`}
  else if(e.kind==="shinju")h+=`<i class="lp-vein" style="animation-delay:${(-(CK%4)).toFixed(2)}s"></i>`+I("lp-well",N(3,5),i=>P(i,5+R(i,q+1)*2)+S(5));
  else if(e.kind==="filter")f+=`<span class="fxo fxfo" style="${(FS[e.type]||FS.sunset)(st)}"></span>`+(FS2[e.type]?`<span class="fxo fxfo" style="${FS2[e.type](st)}"></span>`:"")});
 return(h?`<span class="fxo lt">${h}</span>`:"")+f};
document.addEventListener("animationiteration",e=>{const t=e.target;if(!t.dataset||t.dataset.s===undefined||!t.matches(".lp-rain,.lp-snow,.lp-pet,.lp-ume,.lp-leaf,.lp-mj,.lp-glow,.lp-fluff,.lp-sp,.lp-well,.lp-pol,.lp-wnd,.lp-lfl,.lp-pfl"))return;
 const q=+t.dataset.s,k=(+t.dataset.k||0)+1;t.dataset.k=k;const st=t.style;
 if(t.classList.contains("lp-sp")){const m=fxSP(q,k).match(/left:([\d.]+)%;top:([\d.]+)%/);st.left=m[1]+"%";st.top=m[2]+"%";return}
 st.setProperty("--x",fxX(q,k)+"%");
 if(t.classList.contains("lp-snow"))st.setProperty("--dx",((fxR(q,k+300)-.5)*14).toFixed(1)+"cqw");
 const pl=t.dataset.pl;if(pl){const a=pl.split(",");st.setProperty("--c",a[(q+k)%a.length]);st.setProperty("--dx",((fxR(q,k+300)-.4)*18).toFixed(1)+"cqw");st.setProperty("--r",(180+fxR(q,k+400)*300).toFixed(0)+"deg")}});
const fxHTML=(ids,n,mini)=>fxLite(ids,n,mini);
const fxName=id=>(FXG[id]||{name:id}).name;
const eqOf=n=>((GR.cards[n]||{}).eq||[]).filter(id=>FXG[id]&&fxOk(id,n));
