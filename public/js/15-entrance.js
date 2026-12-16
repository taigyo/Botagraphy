/* 15-entrance.js — メインカードの登場演出（v0.35）
   盤面にメインカードが置かれるとき、配置の直前に約4秒の演出を流す。
   光が収束 → 茎が伸びる → 蕾が咲く／ドームが膨らむ → 破裂（葉・花びら・タネが舞う）→ 配置。
   ENTR に登録したカードだけが演出する。kind ごとに実装が分かれる：sunflower＝このファイル、peony/kudzu/apple＝16-entrance-flora.js、cedar＝17-entrance-cedar.js。
   呼び出しは 02-battle.js の commitRun（配置の直前）。見た目だけで、ゲームの状態や乱数(RN)には触れない。
   名前：グローバルは ENTR / entHas / entrance / ENT の4つだけ（残りはクロージャの中）。
   ENT＝共通部品（イージング・マス位置 ENT.info・全画面/局所キャンバスの実行枠 ENT.run・kinds 登録簿）。 */
const ENTR={
  "ひまわり":{
    glow:[255,212,94],                          // 光の色（RGB）
    stem:["#9bdc66","#2f8a3c"],                 // 茎：明るい色／暗い色
    leaf:["#d9f7aa","#5cba49","#2b7a38"],       // 葉：ハイライト／中間／影
    petal:["#fff59a","#ffc61f","#f29a00"],     // 花びら：中心寄り／中間／先
    core:["#a8743a","#3d2512"],                 // 花の中心
    seed:["#2a2420","#efe8da"],                 // タネ：地／縞
    dome:[255,240,170],                         // ドーム（光の泡）の色（RGB）
    kind:"sunflower"
  },
  "牡丹":{kind:"peony",petal:["#a30f2b","#e23a5e","#ffb7c8","#ffffff"],leaf:["#cdeeb0","#5fae4c","#2c7a3a"],glow:[255,170,190]},
  "クズ":{kind:"kudzu"},
  "リンゴ":{kind:"apple"},
  "スギ":{kind:"cedar"},
  "カボチャ":{kind:"pumpkin"}
};
const entHas=n=>!RM&&!!ENTR[n];
const ENT=(()=>{
  const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
  const E={kinds:{},TAU:Math.PI*2,cl,sg:(t,a,b)=>cl((t-a)/(b-a)),lerp:(a,b,t)=>a+(b-a)*t,
    eo3:t=>1-Math.pow(1-t,3),eio:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,eob:t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)},
    rr:(a,b)=>a+Math.random()*(b-a),pk:L=>L[Math.floor(Math.random()*L.length)],rgba:(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`};
  /* マスの画面位置。u0＝マス幅、(cx,gy)＝地面の中心 */
  E.info=cell=>{const el=document.querySelector(`#board [data-i="${cell}"]`);if(!el)return null;const q=el.getBoundingClientRect();return{q,u0:q.width,cx:q.left+q.width/2,gy:q.top+q.height/2+.1*q.width}};
  /* 実行枠：キャンバスを作り、init→draw を回し、配置まで待つ。
     sp={place,end,full,dpr,u,reg:[左右,上,下](u単位),init(env),draw(c,t,dt,env,state)} */
  /* 画面の明暗：color の板を #fxl の奥(z-index 57)に敷き、keys=[[秒,不透明度],…]（先頭0・末尾total）で出し入れする */
  E.dim=(color,keys,total)=>{const d=document.createElement("div");d.style.cssText=`position:fixed;inset:0;z-index:57;pointer-events:none;background:${color};opacity:0`;document.body.appendChild(d);
    d.animate(keys.map(k=>({offset:k[0]/total,opacity:k[1]})),{duration:total*1000,fill:"forwards"});setTimeout(()=>d.remove(),total*1000+300);return d};
  E.run=(cell,card,o,th,sp)=>{
    const g=E.info(cell),s0=S,t0=performance.now();if(!g)return sleep(sp.place*1000);
    const vw=innerWidth,vh=innerHeight,u=g.u0*(sp.u||1.45);let L0=0,T0=0,W=vw,H=vh,dpr=Math.min(window.devicePixelRatio||1,sp.dpr||1);
    if(!sp.full){const r=sp.reg;W=r[0]*2*u;H=(r[1]+r[2])*u;L0=g.cx-W/2;T0=g.gy-r[1]*u}
    const cv=document.createElement("canvas");cv.width=Math.ceil(W*dpr);cv.height=Math.ceil(H*dpr);
    cv.style.cssText=`position:fixed;left:${L0}px;top:${T0}px;width:${W}px;height:${H}px;pointer-events:none;z-index:58`;
    document.body.appendChild(cv);const c=cv.getContext("2d");
    const env={...g,u,vw,vh,W,H,L0,T0,o,cell,card,th,dpr};const st=sp.init(env);let last=t0,dead=false,raf=0;
    const end=()=>{dead=true;cancelAnimationFrame(raf);cv.remove();if(sp.done)sp.done(env,st)};
    const frame=now=>{if(dead)return;if(S!==s0||S.halt){end();return}
      const t=(now-t0)/1000,dt=Math.min(.05,(now-last)/1000);last=now;if(t>sp.end){end();return}
      c.setTransform(dpr,0,0,dpr,-L0*dpr,-T0*dpr);c.clearRect(L0,T0,W,H);sp.draw(c,t,dt,env,st);raf=requestAnimationFrame(frame)};
    raf=requestAnimationFrame(frame);
    return sleep(sp.place*1000).then(()=>{if(performance.now()-t0<sp.place*500)end()})};
  return E})();
ENT.kinds.sunflower=(()=>{
  /* 時間割（秒）。place＝この時間で演出を待ち終えて配置へ進む。end＝粒子が消えきる時間 */
  const T={beam:1.05,stem0:.75,stem1:1.9,dome0:1.75,dome1:2.95,crack:2.72,burst:3.0,place:3.6,end:5.2};
  const TAU=Math.PI*2,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sg=(t,a,b)=>cl((t-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
  const eo3=t=>1-Math.pow(1-t,3),eio=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,eob=t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
  const rr=(a,b)=>a+Math.random()*(b-a),pk=L=>L[Math.floor(Math.random()*L.length)],rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  /* 茎の曲線（地面を原点、上が−y、単位は u＝マスの幅） */
  const bz=s=>{const m=1-s;return[3*m*m*s*.14+3*m*s*s*-.12+s*s*s*.02,-(3*m*m*s*.28+3*m*s*s*.58+s*s*s*.84)]};
  const LEAVES=[{s:.2,a:-155,len:.3,t0:.95},{s:.37,a:-30,len:.52,t0:1.08},{s:.6,a:-150,len:.46,t0:1.3}];

  function leafPath(c,L,wd){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(L*.25,-wd,L*.7,-wd*.9,L,0);c.bezierCurveTo(L*.7,wd*.9,L*.25,wd,0,0);c.closePath()}
  function leafDraw(c,L,wd,col,vein){leafPath(c,L,wd);const g=c.createLinearGradient(0,-wd,0,wd);g.addColorStop(0,col[0]);g.addColorStop(.55,col[1]);g.addColorStop(1,col[2]);c.fillStyle=g;c.fill();
    c.strokeStyle="rgba(255,255,255,.5)";c.lineWidth=Math.max(.6,L*.025);c.lineCap="round";c.beginPath();c.moveTo(L*.04,0);c.quadraticCurveTo(L*.5,-wd*.1,L*.92,0);c.stroke()}
  function star(c,x,y,r,rot,a,col){c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(r*.14,-r*.14,r,0);c.quadraticCurveTo(r*.14,r*.14,0,r);c.quadraticCurveTo(-r*.14,r*.14,-r,0);c.quadraticCurveTo(-r*.14,-r*.14,0,-r);c.fill();c.restore()}

  ENT.leaf=leafDraw;ENT.star=star;
  /* ひまわりの頭（蕾→開花）。bloom 0〜1 */
  function head(c,x,y,r,bloom,bud,rot,th,t){
    if(bud<=0)return;
    if(bloom<.02){const b=r*.3*bud;const g=c.createRadialGradient(x-b*.3,y-b*.3,b*.1,x,y,b);g.addColorStop(0,th.leaf[0]);g.addColorStop(1,th.leaf[2]);c.fillStyle=g;c.beginPath();c.arc(x,y,b,0,TAU);c.fill();return}
    c.save();c.translate(x,y);c.rotate(rot);
    for(let ring=0;ring<2;ring++){const n=15,len=r*(ring?.78:1)*bloom,wd=r*.2*(.4+.6*bloom);
      for(let i=0;i<n;i++){const a=i/n*TAU+(ring?TAU/n/2:0)+Math.sin(t*2+i)*.02;c.save();c.rotate(a);c.translate(r*.3*bloom,0);
        const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,th.petal[ring?1:0]);g.addColorStop(.55,th.petal[1]);g.addColorStop(1,th.petal[2]);c.fillStyle=g;
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.2,-wd,len*.75,-wd*.85,len,0);c.bezierCurveTo(len*.75,wd*.85,len*.2,wd,0,0);c.fill();c.restore()}}
    const cr=r*.46*(.55+.45*bloom),g=c.createRadialGradient(-cr*.25,-cr*.25,cr*.1,0,0,cr);g.addColorStop(0,th.core[0]);g.addColorStop(1,th.core[1]);c.fillStyle=g;c.beginPath();c.arc(0,0,cr,0,TAU);c.fill();
    c.fillStyle="rgba(255,214,120,.55)";for(let i=1;i<34;i++){const a=i*2.39996,d=Math.sqrt(i/34)*cr*.88;c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,cr*.045,0,TAU);c.fill()}
    c.restore()}

  return function entrance(cell,card){
    const th=ENTR[card.n];if(!th||RM)return Promise.resolve();
    const el=document.querySelector(`#board [data-i="${cell}"]`),s0=S,t0=performance.now();
    if(!el)return sleep(T.place*1000);
    ENT.dim("rgba(8,16,28,.42)",[[0,0],[.6,1],[1.9,1],[2.9,0]],3);/* 太陽の光が集まるあいだ、少し暗くする */
    const q=el.getBoundingClientRect(),u0=q.width,u=u0*1.45,cx=q.left+q.width/2,gy=q.top+q.height/2+.1*u0;
    const W=6*u,H=6.4*u,L0=cx-W/2,T0=gy-5*u,dpr=Math.min(window.devicePixelRatio||1,2);
    const cv=document.createElement("canvas");cv.width=Math.ceil(W*dpr);cv.height=Math.ceil(H*dpr);
    cv.style.cssText=`position:fixed;left:${L0}px;top:${T0}px;width:${W}px;height:${H}px;pointer-events:none;z-index:58`;
    document.body.appendChild(cv);const c=cv.getContext("2d");
    const R=.92*u,hx=cx+.02*u,hy=gy-.84*u,dcx=cx,dcy=hy+.1*u,hr=.34*u,glow=th.glow;
    /* 演出ごとに1度だけ作る部品 */
    const motes=Array.from({length:18},()=>({x:cx+rr(-.62,.62)*u,y:gy+rr(-.05,.15)*u,t0:rr(.9,2.5),life:rr(1.3,2.1),dx:rr(-.15,.15)*u,rise:rr(.9,1.7)*u,sz:rr(.012,.03)*u,ph:rr(0,TAU)}));
    const cracks=Array.from({length:6},(_,i)=>{const a=i/6*TAU+rr(-.3,.3),p=[[Math.cos(a)*R,Math.sin(a)*R]];let ang=a+Math.PI,d=0;for(let k=0;k<3;k++){d+=rr(.18,.3)*R;ang+=rr(-.5,.5);p.push([Math.cos(a)*R+Math.cos(ang)*d,Math.sin(a)*R+Math.sin(ang)*d])}return p});
    let P=null,last=t0,dead=false,raf=0;
    const burst=()=>{
      const lv=[],pt=[],sd=[],sh=[],dr=[],sp=[];
      for(let i=0;i<18;i++){const a=rr(0,TAU),v=rr(.9,3.1)*u;lv.push({x:hx,y:hy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-rr(.4,1.1)*u,rot:rr(0,TAU),vr:rr(-6,6),L:rr(.17,.3)*u,ph:rr(0,TAU),fw:rr(4,7),fa:rr(.35,.9)*u,col:i%3?[th.leaf[0],th.leaf[1],th.leaf[2]]:[th.leaf[1],th.leaf[1],th.leaf[2]],life:rr(1.6,2.1),dl:rr(0,.1)})}
      for(let i=0;i<10;i++){const a=rr(0,TAU),v=rr(1,3)*u;pt.push({x:hx,y:hy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-rr(.3,1)*u,rot:rr(0,TAU),vr:rr(-7,7),L:rr(.12,.2)*u,ph:rr(0,TAU),fw:rr(5,8),fa:rr(.3,.7)*u,life:rr(1.4,1.9),dl:rr(0,.08)})}
      for(let i=0;i<15;i++){const a=rr(-Math.PI*.95,-Math.PI*.05),v=rr(2,4.3)*u;sd.push({x:hx+rr(-.1,.1)*u,y:hy+rr(-.05,.1)*u,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:rr(0,TAU),vr:rr(-9,9),L:rr(.1,.15)*u,gnd:gy+rr(-.04,.34)*u,bn:0,life:rr(1.9,2.2),dl:rr(0,.06)})}
      for(let i=0;i<18;i++){const a=i/18*TAU+rr(-.15,.15),v=rr(2.2,4.2)*u;sh.push({x:dcx+Math.cos(a)*R*.95,y:dcy+Math.sin(a)*R*.95,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.6*u,rot:rr(0,TAU),vr:rr(-10,10),L:rr(.1,.2)*u,life:rr(.7,1.05)})}
      for(let i=0;i<26;i++){const a=rr(0,TAU),v=rr(1.4,4.6)*u;dr.push({x:dcx,y:dcy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:rr(.012,.034)*u,life:rr(.5,1.0)})}
      for(let i=0;i<22;i++){const a=rr(0,TAU),d=rr(.1,1.1)*R;sp.push({x:dcx+Math.cos(a)*d,y:dcy+Math.sin(a)*d,r:rr(.04,.1)*u,t0:rr(0,.55),life:rr(.5,.9),rot:rr(0,1.5)})}
      return{lv,pt,sd,sh,dr,sp}};

    function frame(now){
      if(dead)return;
      if(S!==s0||S.halt){end();return}
      const t=(now-t0)/1000,dt=Math.min(.05,(now-last)/1000);last=now;
      if(t>T.end){end();return}
      c.setTransform(dpr,0,0,dpr,-L0*dpr,-T0*dpr);c.clearRect(L0,T0,W,H);
      const bt=t-T.burst;
      /* 1) 地面の光だまり */
      {const gI=sg(t,.3,1.15)*(1-sg(bt,0,.5));if(gI>0){const rx=1.15*u*(.55+.45*eo3(sg(t,.3,1.5)))*(1+.04*Math.sin(t*7));
        c.save();c.translate(cx,gy+.05*u);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba([255,250,215],.95*gI));g.addColorStop(.35,rgba(glow,.55*gI));g.addColorStop(1,rgba(glow,0));c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,TAU);c.fill();c.restore()}}
      /* 2) 収束する光の筋 */
      {const fo=1-sg(t,1.85,2.7);if(fo>0){const N=9,conv=eio(sg(t,0,T.beam)),topY=gy-4.4*u;
        for(let i=0;i<N;i++){const k=(i-(N-1)/2)/((N-1)/2),hp=eo3(sg(t,i*.035,i*.035+.62));if(hp<=0)continue;
          const spread=lerp(2.5,.45,conv)*u,tx=cx+k*spread,bx=cx+k*.15*u*(1-.5*conv),Hx=lerp(tx,bx,hp),Hy=lerp(topY,gy,hp),w0=.05*u*(1+Math.abs(k)*.3),wH=lerp(w0,.28*u*(.6+.4*conv),hp),a=fo*(.85+.15*Math.sin(t*11+i*1.7));
          for(let pass=0;pass<2;pass++){const kw=pass?.34:1;c.globalCompositeOperation=pass?"lighter":"source-over";
            const g=c.createLinearGradient(0,topY,0,Hy);g.addColorStop(0,rgba(pass?[255,246,200]:glow,0));g.addColorStop(.4,rgba(pass?[255,246,200]:glow,(pass?.3:.17)*a));g.addColorStop(1,rgba(pass?[255,250,225]:[255,226,130],(pass?.75:.5)*a));
            c.fillStyle=g;c.beginPath();c.moveTo(tx-w0*kw/2,topY);c.lineTo(tx+w0*kw/2,topY);c.lineTo(Hx+wH*kw/2,Hy);c.lineTo(Hx-wH*kw/2,Hy);c.closePath();c.fill()}
          c.globalCompositeOperation="source-over"}}}
      /* 3) 立ちのぼる光の粒 */
      c.globalCompositeOperation="lighter";
      for(const m of motes){const a=(t-m.t0)/m.life;if(a<0||a>1||bt>0)continue;const al=Math.sin(a*Math.PI)*.9,x=m.x+m.dx*a+Math.sin(t*3+m.ph)*.03*u,y=m.y-m.rise*eo3(a);
        const g=c.createRadialGradient(x,y,0,x,y,m.sz*3);g.addColorStop(0,rgba([255,248,210],al));g.addColorStop(1,rgba(glow,0));c.fillStyle=g;c.beginPath();c.arc(x,y,m.sz*3,0,TAU);c.fill()}
      c.globalCompositeOperation="source-over";
      if(bt<0){
        /* 4) ドームの影（地面）*/
        const dg=sg(t,T.dome0,T.dome1);if(dg>0){c.save();c.translate(dcx,gy+.1*u);c.scale(1,.28);const g=c.createRadialGradient(0,0,0,0,0,R*.9*(1-Math.pow(1-dg,2.4)));g.addColorStop(0,"rgba(40,60,30,.22)");g.addColorStop(1,"rgba(40,60,30,0)");c.fillStyle=g;c.beginPath();c.arc(0,0,R*.9*(1-Math.pow(1-dg,2.4)),0,TAU);c.fill();c.restore()}
        /* 5) 茎と葉 */
        const gs=eo3(sg(t,T.stem0,T.stem1));
        if(gs>0){const N=30,sway=s=>Math.sin(t*2.4+s*2.2)*.014*u*s;
          const pt=s=>{const p=bz(s);return[cx+p[0]*u+sway(s),gy+p[1]*u]};
          for(let pass=0;pass<2;pass++){c.lineCap="round";c.strokeStyle=th.stem[pass?0:1];
            for(let k=0;k<N;k++){const s0_=k/N*gs,s1_=(k+1)/N*gs,A=pt(s0_),B=pt(s1_),w=u*lerp(.07,.04,s1_)*(pass?.5:1);c.lineWidth=w;c.beginPath();c.moveTo(A[0]-(pass?w*.35:0),A[1]);c.lineTo(B[0]-(pass?w*.35:0),B[1]);c.stroke()}}
          for(const lf of LEAVES){const g=eob(sg(t,lf.t0,lf.t0+.55));if(g<=0||lf.s>gs+.02)continue;const p=pt(lf.s),L=lf.len*u*g;
            c.save();c.translate(p[0],p[1]);c.rotate((lf.a+(Math.sin(t*2.8+lf.s*9)*3.5)*(lf.a<-90?-1:1))*Math.PI/180);if(lf.a<-90)c.scale(1,-1);leafDraw(c,L,L*.26,th.leaf);c.restore()}}
        /* 6) 蕾→ひまわり（ドームの中の光る頭）*/
        {const bud=eob(sg(t,1.45,1.95)),bl=eob(sg(t,2.0,2.95));
          if(bl>0){const g=c.createRadialGradient(hx,hy,0,hx,hy,hr*3);g.addColorStop(0,rgba([255,240,170],.4*bl));g.addColorStop(1,rgba(glow,0));c.fillStyle=g;c.beginPath();c.arc(hx,hy,hr*3,0,TAU);c.fill()}
          head(c,hx+Math.sin(t*2.4+2.2)*.014*u,hy,hr,bl,bud,Math.sin(t*1.3)*.08+t*.12,th,t)}
        /* 7) ドーム（光の泡）*/
        if(t>T.dome0){const k=1-Math.pow(1-sg(t,T.dome0,T.dome1),2.4),tn=sg(t,2.2,T.burst),wob=1+.055*Math.sin(t*15)*tn*k,sh=Math.sin(t*70)*.012*u*sg(t,2.55,T.burst),r=R*k;
          c.save();c.translate(dcx+sh,dcy);c.scale(wob,1/wob);
          const g=c.createRadialGradient(-r*.32,-r*.4,r*.05,0,0,r);g.addColorStop(0,"rgba(255,255,255,.34)");g.addColorStop(.55,rgba(th.dome,.08));g.addColorStop(.86,rgba([255,214,100],.22));g.addColorStop(1,rgba(th.dome,.6));
          c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
          c.strokeStyle=rgba([255,255,255],.2);c.lineWidth=.07*u;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
          c.strokeStyle="rgba(255,255,255,.78)";c.lineWidth=.022*u;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
          c.lineCap="round";c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=.05*u;c.beginPath();c.arc(0,0,r*.8,Math.PI*1.1,Math.PI*1.42);c.stroke();
          c.lineWidth=.022*u;c.beginPath();c.arc(0,0,r*.8,Math.PI*1.5,Math.PI*1.56);c.stroke();
          c.strokeStyle=rgba([255,196,90],.5);c.lineWidth=.03*u;c.beginPath();c.arc(0,0,r*.84,Math.PI*.12,Math.PI*.4);c.stroke();
          const cp=sg(t,T.crack,T.burst);if(cp>0){c.strokeStyle="rgba(255,255,255,.95)";c.lineWidth=.012*u;c.lineJoin="round";
            for(const p of cracks){const n=Math.max(1,Math.ceil(cp*(p.length-1)));c.beginPath();c.moveTo(p[0][0]*k,p[0][1]*k);for(let i=1;i<=n&&i<p.length;i++){const f=i<n?1:cp*(p.length-1)-(n-1);c.lineTo(lerp(p[i-1][0],p[i][0],Math.min(1,f))*k,lerp(p[i-1][1],p[i][1],Math.min(1,f))*k)}c.stroke()}}
          c.restore()}
      }else{
        /* 8) 破裂 */
        if(!P)P=burst();
        c.globalCompositeOperation="lighter";
        {const fl=1-sg(bt,0,.3);if(fl>0){const g=c.createRadialGradient(dcx,dcy,0,dcx,dcy,R*1.9);g.addColorStop(0,rgba([255,252,230],fl));g.addColorStop(.45,rgba(glow,.55*fl));g.addColorStop(1,rgba(glow,0));c.fillStyle=g;c.beginPath();c.arc(dcx,dcy,R*1.9,0,TAU);c.fill()}
          const rg=sg(bt,0,.6);if(rg<1){c.strokeStyle=rgba([255,248,215],(1-rg)*.9);c.lineWidth=u*.06*(1-rg)+1;c.beginPath();c.arc(dcx,dcy,R*lerp(.9,2.7,eo3(rg)),0,TAU);c.stroke()}}
        for(const d of P.dr){const a=bt/d.life;if(a<0||a>1)continue;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=Math.exp(-2.2*dt);d.vy=d.vy*Math.exp(-2.2*dt)+1.3*u*dt;
          const g=c.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r*2.4);g.addColorStop(0,rgba([255,250,225],1-a));g.addColorStop(1,rgba(glow,0));c.fillStyle=g;c.beginPath();c.arc(d.x,d.y,d.r*2.4,0,TAU);c.fill()}
        c.globalCompositeOperation="source-over";
        for(const h of P.sh){const a=bt/h.life;if(a<0||a>1)continue;h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=Math.exp(-1.6*dt);h.vy=h.vy*Math.exp(-1.6*dt)+2.2*u*dt;h.rot+=h.vr*dt;
          c.save();c.translate(h.x,h.y);c.rotate(h.rot);c.globalAlpha=(1-a)*.9;const g=c.createLinearGradient(-h.L,0,h.L,0);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(1,rgba(th.dome,.4));c.fillStyle=g;c.strokeStyle="rgba(255,236,170,.9)";c.lineWidth=1;
          c.beginPath();c.moveTo(-h.L,-h.L*.12);c.lineTo(h.L,0);c.lineTo(-h.L*.2,h.L*.34);c.closePath();c.fill();c.stroke();c.restore()}
        const flutter=(p,drag,gr)=>{p.age=(p.age||0)+dt;if(bt<p.dl)return false;p.x+=p.vx*dt+Math.sin(p.age*p.fw+p.ph)*p.fa*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-drag*dt);p.vy=p.vy*Math.exp(-drag*dt)+gr*u*dt;p.rot+=p.vr*dt*Math.max(.15,Math.exp(-p.age*.8));return true};
        for(const p of P.lv){const a=(bt-p.dl)/p.life;if(a<0||a>1)continue;flutter(p,1.9,.65);
          c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.globalAlpha=cl((1-a)*3.2);c.scale(1,Math.cos(p.age*p.fw*.8+p.ph)*.6+.7);c.translate(-p.L/2,0);leafDraw(c,p.L,p.L*.3,p.col);c.restore()}
        for(const p of P.pt){const a=(bt-p.dl)/p.life;if(a<0||a>1)continue;flutter(p,1.8,.55);
          c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.globalAlpha=cl((1-a)*3.2);c.scale(1,Math.cos(p.age*p.fw*.8+p.ph)*.5+.6);
          const g=c.createLinearGradient(0,0,p.L,0);g.addColorStop(0,th.petal[0]);g.addColorStop(.6,th.petal[1]);g.addColorStop(1,th.petal[2]);c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(p.L*.25,-p.L*.34,p.L*.8,-p.L*.3,p.L,0);c.bezierCurveTo(p.L*.8,p.L*.3,p.L*.25,p.L*.34,0,0);c.fill();c.restore()}
        for(const p of P.sd){const a=(bt-p.dl)/p.life;if(a<0||a>1)continue;p.age=(p.age||0)+dt;if(bt<p.dl)continue;
          p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=4.6*u*dt;p.rot+=p.vr*dt;
          if(p.y>p.gnd&&p.vy>0){p.y=p.gnd;p.bn++;if(p.bn>2){p.vy=0;p.vx*=.3;p.vr=0}else{p.vy*=-.34;p.vx*=.58;p.vr*=.5}}
          if(p.bn>2){p.vx*=Math.exp(-6*dt)}
          c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.globalAlpha=cl((1-a)*4);
          c.fillStyle=th.seed[0];c.beginPath();c.ellipse(0,0,p.L*.5,p.L*.27,0,0,TAU);c.fill();
          c.fillStyle=th.seed[1];c.beginPath();c.ellipse(0,0,p.L*.4,p.L*.07,0,0,TAU);c.fill();
          c.fillStyle="rgba(255,255,255,.35)";c.beginPath();c.ellipse(-p.L*.12,-p.L*.12,p.L*.18,p.L*.05,-.3,0,TAU);c.fill();c.restore()}
        for(const s of P.sp){const a=(bt-s.t0)/s.life;if(a<0||a>1)continue;c.globalCompositeOperation="lighter";star(c,s.x,s.y,s.r*Math.sin(a*Math.PI),s.rot+a*1.4,1,rgba([255,248,215],1));c.globalCompositeOperation="source-over"}
      }
      raf=requestAnimationFrame(frame)}
    function end(){dead=true;cancelAnimationFrame(raf);cv.remove()}
    raf=requestAnimationFrame(frame);
    /* 待つのは「配置」まで。粒子は配置のあとも少し舞い続ける。
       待ち時間を消した高速テスト（tools/cputest.py）では、実時間がほとんど経っていないので演出を片づける */
    return sleep(T.place*1000).then(()=>{if(performance.now()-t0<T.place*500)end()})
  }
})();
/* 呼び出し口。登録のないカード・視差軽減(RM)のときは何もせず即解決 */
const entrance=(cell,card,o)=>{const th=ENTR[card.n],k=th&&ENT.kinds[th.kind];return k&&!RM?k(cell,card,o,th):Promise.resolve()};
