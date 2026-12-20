/* ===== カード枠・カード裏面（カスタマイズの土台） =====
   枠：ショップで買う → 成長画面の「アイテム」から1つ消費してそのカード専用に → 「枠」タブで着脱。カードごとに1つだけ装着。
   裏面：ショップで買うと永久に所持（消費しない）。デッキ構築画面でデッキごとに装着。
   見た目のCSSは tools/gencustom.py が style.css の @@CUSTOM ブロックに生成する。 */
const FRD={
 gild:{name:"金縁",desc:"金色の細い二重の縁を、光がゆっくり周ります"},
 argent:{name:"銀月",desc:"角を落とした銀の縁が、静かに明滅します"},
 sakura:{name:"桜花",desc:"花びら形の縁と、四隅に咲く桜"},
 wakaba:{name:"若葉",desc:"四隅に若葉がのびる、みずみずしい緑の縁"},
 tsuru:{name:"つる",desc:"うねる蔓のような縁を、金の光が流れます"},
 arch:{name:"窓辺",desc:"アーチ窓のように上が丸い、ローズゴールドの縁"},
 aurora:{name:"極光",desc:"虹色のオーロラが縁をぐるりと回ります"},
 tomoshi:{name:"燈",desc:"炎の形の縁が、ゆらゆら揺らめきます"},
 umi:{name:"深海",desc:"青い縁を、波のような光が流れます"},
 ouka:{name:"王冠",desc:"冠のような飾りと金の菱形をあしらった紫の縁"},
 koori:{name:"氷晶",desc:"切り子のように面取りした氷の縁と、きらめき"},
 kintsugi:{name:"金継ぎ",desc:"白磁の縁に、金継ぎのひびが光ります"},
 /* キャラ専用（ステージの報酬。ショップには並ばない） */
 hanazono:{name:"花園の縁",desc:"花々が咲きこぼれる、やさしい縁"},
 tsutaato:{name:"蔦の縁",desc:"古い石の縁に、蔦が絡みつきます"},
 sennen:{name:"千年杉の縁",desc:"古木の縁を、黄金の光が流れます"},
 madoromi:{name:"まどろみの縁",desc:"編み地の縞が流れ、柑橘の飾りが光ります"}};
const BKD={
 std:{name:"標準",desc:"ボタグラフィの基本の裏面"},
 moss:{name:"苔庭",desc:"格子の苔庭が、ゆっくり流れます"},
 fubuki:{name:"桜吹雪",desc:"桜の花びらが斜めに降りしきります"},
 hoshi:{name:"星月夜",desc:"アーチ窓の夜空に、星がまたたきます"},
 karakusa:{name:"金唐草",desc:"黒地に金の唐草。光が横切ります"},
 seigaiha:{name:"青海波",desc:"青海波の模様が、波のように流れます"},
 asanoha:{name:"麻の葉",desc:"朱の麻の葉模様。面取りした縁に光が走ります"},
 kyokko:{name:"極光",desc:"色が移ろうオーロラの裏面"},
 washi:{name:"和紙",desc:"和紙に朱の印。印がほのかに光ります"},
 kagaribi:{name:"篝火",desc:"炎形の縁と、揺れる篝火"},
 hyouka:{name:"氷花",desc:"雪の結晶がきらめく薄氷です"},
 sumi:{name:"墨流し",desc:"墨流しの渦が、ゆっくり回ります"},
 kaen:{name:"花園",desc:"色とりどりの花が、ゆっくり流れます"},
 tsuta:{name:"蔦の廃墟",desc:"古い石壁に蔦が絡む、静かな禍々しさ"},
 nenrin:{name:"千年杉",desc:"年輪の紋章が、ほのかに光ります"},
 gosui:{name:"午睡の果樹園",desc:"果実の模様の上で、紋章がゆっくり息づきます"}};
/* キャラ専用の枠・裏面（ショップの抽選・CPUの裏面には出さない） */
const FR_EX=new Set(["hanazono","tsutaato","sennen","madoromi"]),BK_EX=new Set(["kaen","tsuta","nenrin","gosui"]);
const FRI_K="bota_fri_v1",BKO_K="bota_bko_v1";
let FRI=(()=>{try{const j=JSON.parse(localStorage.getItem(FRI_K)||"{}")||{},o={};for(const[k,v]of Object.entries(j))if(FRD[k]&&v>0)o[k]=v|0;return o}catch{return{}}})();
let BKO=(()=>{try{const j=JSON.parse(localStorage.getItem(BKO_K)||"[]");return["std",...(Array.isArray(j)?j:[]).filter(k=>BKD[k]&&k!=="std")]}catch{return["std"]}})();
const friSave=()=>{try{localStorage.setItem(FRI_K,JSON.stringify(FRI))}catch{}},bkoSave=()=>{try{localStorage.setItem(BKO_K,JSON.stringify(BKO))}catch{}};
const friTotal=()=>Object.values(FRI).reduce((a,b)=>a+b,0);
/* 演出の時計はページ共通（再描画しても同じ位置から続く。周期は60の約数にしてある） */
const frClock=()=>"--dl:-"+((performance.now()/1000)%60).toFixed(2)+"s";
const frHTML=(id,sm)=>`<span class="fro fr-${id}${sm?" sm":""}" style="${frClock()}"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></span>`;
const bkCls=id=>({std:"",moss:"a-drift",fubuki:"a-drift",hoshi:"a-twinkle",karakusa:"a-sweep",seigaiha:"a-drift",asanoha:"a-sweep",kyokko:"a-hue",washi:"a-pulse",kagaribi:"a-pulse",hyouka:"a-twinkle",sumi:"a-spin",kaen:"a-drift",tsuta:"a-sweep",nenrin:"a-pulse",gosui:"a-pulse"})[id]||"";
const bkHTML=(id,cls,st)=>{if(!BKD[id])id="std";return`<i class="bk bk-${id} ${bkCls(id)} ${cls||""}" style="${frClock()};${st||""}">${/\bflip\b/.test(cls||"")?'<i class="g"></i>':""}<i class="p"></i><i class="r"></i><i class="e"></i><i class="s"></i></i>`};
/* カードごとの装着中の枠（成長データ GR は 07 で定義。実行時にだけ参照する） */
const frOf=n=>{const g=GR.cards[n];return g&&g.fr&&FRD[g.fr]&&(g.fo||[]).includes(g.fr)?g.fr:null};
/* デッキの裏面（持っていないものは標準に戻す） */
const deckBk=id=>{const d=DKS.find(x=>x.id===id)||DKS.find(x=>x.id===ACT);return d&&d.bk&&BKO.includes(d.bk)?d.bk:"std"};
/* 二つ名・アイコンの所持（ショップで買うと増える。「なし」と🌱は最初から所持。いま使っているものは 05 で所持扱いにする） */
const TTO_K="bota_tto_v1",ICO_K="bota_ico_v1";
let TTO=(()=>{try{const j=JSON.parse(localStorage.getItem(TTO_K)||"[]");return["",...(Array.isArray(j)?j:[]).filter(x=>typeof x==="string"&&x)]}catch{return[""]}})();
let ICO=(()=>{try{const j=JSON.parse(localStorage.getItem(ICO_K)||"[]");return["e:🌱",...(Array.isArray(j)?j:[]).filter(x=>typeof x==="string"&&x&&x!=="e:🌱")]}catch{return["e:🌱"]}})();
const ttoSave=()=>{try{localStorage.setItem(TTO_K,JSON.stringify(TTO.filter(Boolean)))}catch{}},icoSave=()=>{try{localStorage.setItem(ICO_K,JSON.stringify(ICO.filter(x=>x!=="e:🌱")))}catch{}};

/* レア度（1〜5）。値段はレア度×10（10〜50ボタコイン）。ショップでは高いレア度ほど並びにくい。
   アイコンのカードイラストは、そのカードのコストで決まる（コスト6以上=5、4〜5=4、2〜3=3、0〜1=2） */
const RAR_N=["","コモン","アンコモン","レア","エピック","レジェンド"];
const RAR={
 fx:{f_mono:1,f_sepia:1,f_cool:1,f_sunset:2,f_vivid:2,fog:2,rain:2,snow:3,glow:2,leaves:3,petals:3,kira_dot:3,kira_cross:3,kira_star:4,kira_diamond:4,leak:2,komorebi:4,sway:3,rainbow:4,frost:3,cloudShadow:3,pollen:2,wind:3,leaves_flow:3,petals_flow:3,moonlight:3,lightShafts:4,windWave:4,castShadow:4,f_night:3,f_gold:4,f_ink:3,f_spring:2,f_summer:2,f_autumn:2,f_winter:2,glossSweep:3,glossLayered:5,goldFoil:5,paperTexture:3},
 fr:{wakaba:1,gild:2,argent:2,sakura:3,tsuru:3,arch:3,umi:3,tomoshi:4,koori:4,kintsugi:4,aurora:5,ouka:5,hanazono:4,tsutaato:4,sennen:4,madoromi:4},
 bk:{moss:1,washi:2,fubuki:2,seigaiha:2,hoshi:3,asanoha:3,hyouka:3,sumi:4,kagaribi:4,karakusa:5,kyokko:5,kaen:4,tsuta:4,nenrin:4,gosui:4},
 ic:{"🌸":1,"🌻":1,"🍀":1,"🌷":1,"🌿":1,"🌳":2,"🍁":2,"🍄":2,"🪻":3},
 ti:{"芽吹きの園丁":1,"朝露の詩人":1,"深緑の守り人":2,"緑陰の放浪者":2,"花嵐の使者":3,"開花の導き手":3,"巨木の継承者":4,"常緑の覇者":4,"千花の歌い手":5,"根源に触れし者":5}};
const rarOf=(t,id)=>{if(t==="cd"){const c=byN(id);return isMn(c)?5:c.c>=6?5:c.c>=4?4:c.c>=2?3:2}if(t==="ic"&&id[0]==="c"){const c=byCard(ART_N[id.slice(2)]);return c?(c.c>=6?5:c.c>=4?4:c.c>=2?3:2):3}return(RAR[t]&&RAR[t][t==="ic"?id.slice(2):id])||1};
/* 価格：アイコンは一律10。カードと裏面はレア度×10に約2割上乗せ（10の位に丸め：10/20/40/50/60）。他はレア度×10 */
const priceOf=(t,id)=>t==="ic"?10:t==="cd"||t==="bk"?Math.round(rarOf(t,id)*1.2)*10:rarOf(t,id)*10;
