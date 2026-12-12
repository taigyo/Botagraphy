/* 16-entrance-flora.js — 牡丹・クズ・リンゴの登場演出（v0.35）
   15-entrance.js の ENT.run（全画面キャンバス）に乗る。グローバルは作らない（ENT.kinds に登録するだけ）。 */
(()=>{
const {cl,sg,lerp,eo3,eio,eob,rr,pk,rgba,TAU}=ENT;

/* ───────── 牡丹 ─────────
   蕾が地面からせり上がる → 外側の花びらの層から順に開く（5層）。層が開くたびに花びらが螺旋を描いて画面へ飛ぶ。
   花びらは根元が赤、先端が白のグラデーション。満開で最後の大きな螺旋 → 花は薄れて配置へ。 */
ENT.kinds.peony=(cell,card,o,th)=>ENT.run(cell,card,o,th,{place:3.7,end:6.1,full:true,dpr:1,u:1.5,
  init(e){
    const SW=200,SH=130,sp=document.createElement("canvas");sp.width=SW;sp.height=SH;const g=sp.getContext("2d"),L=SW-6,h=SH-10,cy=SH/2,x0=3;
    g.beginPath();g.moveTo(x0,cy);g.bezierCurveTo(x0+L*.08,cy-h*.5,x0+L*.55,cy-h*.62,x0+L*.93,cy-h*.3);
    g.quadraticCurveTo(x0+L,cy-h*.14,x0+L*.95,cy-h*.02);g.quadraticCurveTo(x0+L*.985,cy,x0+L*.95,cy+h*.02);
    g.quadraticCurveTo(x0+L,cy+h*.14,x0+L*.93,cy+h*.3);g.bezierCurveTo(x0+L*.55,cy+h*.62,x0+L*.08,cy+h*.5,x0,cy);g.closePath();
    const gr=g.createLinearGradient(x0,0,x0+L,0);th.petal.forEach((c,i)=>gr.addColorStop([0,.38,.74,1][i],c));g.fillStyle=gr;g.fill();
    g.lineWidth=1.6;g.strokeStyle="rgba(190,40,75,.45)";g.stroke();
    g.strokeStyle="rgba(255,255,255,.16)";g.lineWidth=1.2;for(let v=-3;v<=3;v++){g.beginPath();g.moveTo(x0+L*.04,cy);g.quadraticCurveTo(x0+L*.5,cy+v*h*.1,x0+L*.9,cy+v*h*.07);g.stroke()}
    return{sp,fp:[],done:new Set(),fy:e.gy-.62*e.u}},
  draw(c,t,dt,e,s){
    const u=e.u,vw=e.vw,vh=e.vh,R=1.08*u,cx=e.cx,gy=e.gy,NK=[10,9,8,7,6],LK=[1,.84,.68,.52,.36],WV=[8,9,10,12,13,32];
    const rise=eo3(sg(t,.3,1.3)),grow=eob(sg(t,.3,1.25)),fx=cx,fy=lerp(gy+.05*u,s.fy,rise),fade=1-sg(t,3.55,4.05),zoom=1+.1*sg(t,3.4,4.05);
    const open=NK.map((_,k)=>eob(sg(t,1.3+.34*k,1.3+.34*k+.62)));
    const pet=(x,y,rot,L,ws,al)=>{c.save();c.globalAlpha=al;c.translate(x,y);c.rotate(rot);c.scale(1,ws);c.drawImage(s.sp,0,-L*.325,L,L*.65);c.restore()};
    /* 波の発生：層が開き始めた瞬間に1回、最後は満開のとき */
    for(let k=0;k<6;k++){const ts=k<5?1.3+.34*k+.08:3.5;if(t>=ts&&!s.done.has(k)){s.done.add(k);
      const n=WV[k],rmax=Math.min(vw,vh)*(.3+.09*k),dir=1;
      for(let i=0;i<n;i++){const d0=ts+rr(0,.35);s.fp.push({t0:d0,life:Math.min(rr(1.9,2.5)+.08*k,5.75-d0),th0:i/n*TAU+rr(-.25,.25),dir,turns:rr(.55,1)+.12*k,rmax:rmax*rr(.75,1.15),L:rr(.2,.34)*u*(1+.07*k),spin:rr(-3,3),ph:rr(0,TAU),lift:rr(.05,.16)*vh})}}}
    /* 地面と花の光 */
    {const gI=sg(t,0,.7)*(1-sg(t,3.4,4));if(gI>0){c.save();c.translate(cx,gy+.05*u);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,1.1*u);g.addColorStop(0,rgba([255,225,232],.8*gI));g.addColorStop(1,rgba(th.glow,0));c.fillStyle=g;c.beginPath();c.arc(0,0,1.1*u,0,TAU);c.fill();c.restore()}}
    if(fade>0){
      c.save();c.globalAlpha=fade;
      /* 茎と葉 */
      {const sw=.06*u;c.lineCap="round";c.strokeStyle="#2f8a3c";c.lineWidth=sw;c.beginPath();c.moveTo(cx,gy+.05*u);c.quadraticCurveTo(cx+.12*u,(gy+fy)/2,fx,fy+.1*R*grow);c.stroke();
        for(const lf of[{a:-30,l:.5,s:.35},{a:-150,l:.42,s:.55}]){const gg=eob(sg(t,.55,1.2));if(gg<=0)continue;const y=lerp(gy,fy,lf.s);c.save();c.translate(cx+.05*u,y);c.rotate(lf.a*Math.PI/180);if(lf.a<-90)c.scale(1,-1);ENT.leaf(c,lf.l*u*gg,lf.l*u*gg*.28,th.leaf);c.restore()}}
      c.save();c.translate(fx,fy);c.scale(zoom,zoom);c.translate(-fx,-fy);
      {const g=c.createRadialGradient(fx,fy,0,fx,fy,R*1.5);g.addColorStop(0,rgba([255,235,240],.35*open[4]));g.addColorStop(1,rgba(th.glow,0));c.globalCompositeOperation="lighter";c.fillStyle=g;c.beginPath();c.arc(fx,fy,R*1.5,0,TAU);c.fill();c.globalCompositeOperation="source-over"}
      /* がく */
      for(let i=0;i<5;i++){const a=i/5*TAU+.3,sp=.3+.7*open[0];c.save();c.translate(fx,fy);c.rotate(a);c.translate(.12*R*grow,0);ENT.leaf(c,R*.5*grow*sp,R*.14*grow,th.leaf);c.restore()}
      /* 花びら5層（外側ほど先に開く）*/
      for(let k=0;k<5;k++){const n=NK[k],ok=open[k],cl0=.27*R*(1-k*.05)*grow,Lk=lerp(cl0,LK[k]*R,ok),ws=.62+.4*ok;
        for(let i=0;i<n;i++){const a=i/n*TAU+k*.37+Math.sin(t*.8+k)*.04*ok;pet(fx,fy,a,Lk,ws,1)}}
      /* しべ */
      {const r=.1*R*open[4],g=c.createRadialGradient(fx,fy,0,fx,fy,r+1);g.addColorStop(0,"#ffe58a");g.addColorStop(1,"#f2a900");c.fillStyle=g;c.beginPath();c.arc(fx,fy,r,0,TAU);c.fill()}
      c.restore();c.restore()}
    /* 螺旋を描いて画面へ飛ぶ花びら（残像つき）*/
    for(const p of s.fp){const a=(t-p.t0)/p.life;if(a<0||a>1)continue;
      for(const gh of[.06,.03,0]){const aa=a-gh;if(aa<0)continue;const ee=1-Math.pow(1-aa,2.2),r=p.rmax*(.06+.94*ee),th_=p.th0+p.dir*p.turns*TAU*ee;
        const x=fx+r*Math.cos(th_),y=fy+r*Math.sin(th_)*.62-aa*p.lift*3,al=Math.min(1,aa*10)*(1-eio(sg(aa,.5,1)))*(gh?(gh>.04?.16:.3):1);
        pet(x,y,th_+p.dir*Math.PI/2+p.spin*aa,p.L,.45+.55*Math.abs(Math.cos(aa*11+p.ph)),al)}}
  }});

/* ───────── クズ ─────────
   配置マスから十数本のツタが四方へ。枝分かれしながら画面いっぱいに伸び、三出葉と紫の花で覆い尽くす。
   伸びた分は積み残し用キャンバス(acc)に描き足していく（毎フレーム全部は描かない）。 */
ENT.kinds.kudzu=(cell,card,o,th)=>ENT.run(cell,card,o,th,{place:3.7,end:5.0,full:true,dpr:1,u:1,
  init(e){
    ENT.dim("rgba(10,20,12,.32)",[[0,0],[.7,1],[3.1,1],[4.2,0]],4.3);/* 演出中、少し暗くする */
    const {vw,vh,cx,gy,u0}=e,step=Math.max(6,u0*.1),speed=u0*7.6,vines=[],cap=14000;let total=0;
    const acc=document.createElement("canvas");acc.width=vw;acc.height=vh;const A=acc.getContext("2d");
    /* 葉のスプライト：3出複葉＝長い葉柄の先に、3枚の小葉（中央＋左右）が集まって1枚の葉。3色 */
    const sprites=["#3f8a35","#5aa845","#2f6f33"].map(col=>{const s=document.createElement("canvas");s.width=128;s.height=96;const g=s.getContext("2d");g.translate(6,48);
      g.lineCap="round";g.strokeStyle="#4a8a38";g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(28,-5,56,0);g.stroke();
      g.strokeStyle="rgba(255,255,255,.3)";g.lineWidth=1;g.beginPath();g.moveTo(0,-.8);g.quadraticCurveTo(28,-5.8,56,-.8);g.stroke();
      const leaflet=(ang,L,W)=>{g.save();g.translate(56,0);g.rotate(ang);g.strokeStyle="#4a8a38";g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(5,0);g.stroke();g.translate(5,0);
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(L*.1,-W,L*.72,-W*1.05,L,0);g.bezierCurveTo(L*.72,W*1.05,L*.1,W,0,0);g.closePath();
        const gr=g.createLinearGradient(0,-W,0,W);gr.addColorStop(0,"#b7e58a");gr.addColorStop(.4,col);gr.addColorStop(1,"#1f5025");g.fillStyle=gr;g.fill();g.strokeStyle="rgba(15,50,20,.55)";g.lineWidth=1.3;g.stroke();
        g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=1;g.beginPath();g.moveTo(L*.05,0);g.lineTo(L*.88,0);g.stroke();g.restore()};
      leaflet(-1.0,30,13);leaflet(1.0,30,13);leaflet(0,38,16);return s});
    function grow(x,y,h,len,w,t0,depth){
      const v={p:[[x,y]],w,t0,idx:0,li:0,lf:[],fl:[],len};vines.push(v);const ph=rr(0,TAU),ph2=rr(0,TAU);let curl=0;
      for(let i=1;i<=len&&total<cap;i++){total++;
        h+=Math.sin(i*.09+ph)*.1+Math.sin(i*.043+ph2)*.07+rr(-.08,.08);
        if(!curl&&Math.random()<.012)curl=rr(14,26)|0;if(curl){h+=.34;curl--}
        x+=Math.cos(h)*step;y+=Math.sin(h)*step;
        if(x<-40||x>vw+40||y<-40||y>vh+40){const a=Math.atan2(vh/2-y,vw/2-x);let d=a-h;d=Math.atan2(Math.sin(d),Math.cos(d));h+=d*.25;if(x<-90||x>vw+90||y<-90||y>vh+90)break}
        v.p.push([x,y,h]);
        if(i%2===0)v.lf.push({i,x,y,a:h+(i%4?1:-1)*(1.05+rr(-.3,.3)),s:rr(.75,1.25),k:(Math.random()*3)|0});
        if(i%11===0&&Math.random()<.16)v.fl.push({i,x,y,a:h+rr(-1.2,1.2)});
        if(depth<2&&i%22===0&&Math.random()<.85&&total<cap)grow(x,y,h+(Math.random()<.5?-1:1)*rr(.6,1.2),(len*rr(.5,.75))|0,w*.62,t0+i*step/speed+.05,depth+1)}}
    const N=20,L=Math.max(vw,vh)*.78/step;
    for(let i=0;i<N;i++)grow(cx,gy,i/N*TAU+rr(-.2,.2),(L*rr(.85,1.3))|0,6.5,rr(0,.5),0);
    const glow=document.createElement("canvas");glow.width=glow.height=48;{const g=glow.getContext("2d"),r=g.createRadialGradient(24,24,0,24,24,24);r.addColorStop(0,"rgba(200,255,150,.85)");r.addColorStop(1,"rgba(120,220,80,0)");g.fillStyle=r;g.fillRect(0,0,48,48)}
    return{vines,acc,A,sprites,glow,step,speed}},
  draw(c,t,dt,e,s){
    const {A,vines,step,speed,sprites}=s,u0=e.u0,fade=1-sg(t,3.25,4.05);
    /* 根元の盛り上がり */
    {const gI=sg(t,0,.5)*(1-sg(t,.8,1.6));if(gI>0){c.save();c.translate(e.cx,e.gy);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,1.2*u0);g.addColorStop(0,rgba([200,255,150],.8*gI));g.addColorStop(1,rgba([120,200,80],0));c.fillStyle=g;c.beginPath();c.arc(0,0,1.2*u0,0,TAU);c.fill();c.restore()}}
    A.lineCap="round";A.lineJoin="round";
    for(const v of vines){const tgt=Math.min(v.p.length-1,Math.floor((t-v.t0)*speed/step));if(tgt<1)continue;
      if(tgt>v.idx){for(let i=v.idx+1;i<=tgt;i++){const a=v.p[i-1],b=v.p[i],w=v.w*lerp(1,.55,i/v.len);
          A.strokeStyle="#2a5a2a";A.lineWidth=w+1.4;A.beginPath();A.moveTo(a[0],a[1]);A.lineTo(b[0],b[1]);A.stroke();
          A.strokeStyle="#7cc455";A.lineWidth=Math.max(1,w*.4);A.beginPath();A.moveTo(a[0],a[1]);A.lineTo(b[0],b[1]);A.stroke()}v.idx=tgt}
      while(v.li<v.lf.length&&v.lf[v.li].i<=tgt){const l=v.lf[v.li++],sz=l.s*u0*.78;A.save();A.translate(l.x,l.y);A.rotate(l.a);A.drawImage(sprites[l.k],-sz*.05,-sz*.375,sz,sz*.75);A.restore()}
      for(const f of v.fl){if(f.i>tgt||f.d)continue;f.d=1;A.save();A.translate(f.x,f.y);A.rotate(f.a);
        for(let k=0;k<8;k++){A.fillStyle=k%2?"#8b4bc9":"#b27be0";A.beginPath();A.ellipse(k*u0*.07,(k%2?1:-1)*u0*.03,u0*.045,u0*.03,0,0,TAU);A.fill()}A.restore()}}
    c.save();c.globalAlpha=fade;c.drawImage(s.acc,0,0);
    /* 伸びている先端の光 */
    c.globalCompositeOperation="lighter";
    for(const v of vines){if(v.idx<1||v.idx>=v.p.length-1||t>3.2)continue;const p=v.p[v.idx],r=u0*.22;c.drawImage(s.glow,p[0]-r,p[1]-r,r*2,r*2)}
    c.restore()}});

/* ───────── リンゴ ─────────
   金色のツタが画面の左下と右上から伸びる（置いた側が右なら左右反転）。
   左下のツタはマスに巻き付き、右上のツタは自分のポイントエリア(#gl/#gr)に巻き付く。
   巻き付いたら光の脈がツタを走り、ポイントエリアが輝く（パワーを与える）。 */
ENT.kinds.apple=(cell,card,o,th)=>ENT.run(cell,card,o,th,{place:3.7,end:5.1,full:true,dpr:1,u:1.3,
  init(e){
    ENT.dim("rgba(255,244,205,.24)",[[0,0],[.7,1],[3.4,1],[4.3,0]],4.4);/* 演出中、少し明るくする */
    const {vw,vh,cx,gy,u}=e,d=o?-1:1,gq=document.getElementById(o?"gr":"gl").getBoundingClientRect(),G={x:gq.left+gq.width/2,y:gq.top+gq.height/2,r:Math.max(gq.width,gq.height)*.5};
    const bez=(a,b,c_,d_,n)=>{const r=[];for(let i=0;i<=n;i++){const t=i/n,m=1-t;r.push([m*m*m*a[0]+3*m*m*t*b[0]+3*m*t*t*c_[0]+t*t*t*d_[0],m*m*m*a[1]+3*m*m*t*b[1]+3*m*t*t*c_[1]+t*t*t*d_[1]])}return r};
    const wave=(pts,amp)=>pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,k=Math.sin(i*.22)*amp*Math.sin(Math.PI*i/(pts.length-1));return[p[0]-dy/l*k,p[1]+dx/l*k]});
    const coil=(x,y,r0,r1,ry,a0,turns,dir,climb,n)=>{const r=[];for(let i=1;i<=n;i++){const f=i/n,a=a0+dir*turns*TAU*f,rr_=lerp(r0,r1,f);r.push([x+Math.cos(a)*rr_,y+Math.sin(a)*rr_*ry-climb*f])}return r};
    const mk=(pts,w0,w1)=>{const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,cum,L:cum[cum.length-1],w0,w1,lf:[]}};
    /* A：左下→マス */
    const aE=[cx-d*u*.62,gy];
    const A=mk(wave(bez([vw/2-d*(vw/2+50),vh+50],[vw/2-d*vw*.3,vh*.75],[cx-d*u*3.2,gy+vh*.12],aE,90),u*.25).concat(coil(cx,gy,u*.7,u*.55,.5,Math.PI+(d>0?0:Math.PI),2.2,d,u*.25,70)),12,6);
    /* B：右上→ポイントエリア */
    const bE=[G.x+d*G.r*1.15,G.y-G.r*.2];
    const B=mk(wave(bez([vw/2+d*(vw/2+50),-50],[vw/2+d*vw*.12,vh*.02],[G.x+d*vw*.22,G.y-vh*.3],bE,140),u*.35).concat(coil(G.x,G.y+G.r*.12,G.r*1.3,G.r*1.02,.6,d>0?0:Math.PI,2.4,-d,G.r*.3,80)),12,6);
    for(const V of[A,B])for(let i=8;i<V.pts.length;i+=7){const a=V.pts[i-1],b=V.pts[i];V.lf.push({i,s:V.cum[i],a:Math.atan2(b[1]-a[1],b[0]-a[0])+((i/7|0)%2?1:-1)*(.95+rr(-.2,.2)),k:rr(.7,1.15)})}
    const sp=document.createElement("canvas");sp.width=80;sp.height=48;const g=sp.getContext("2d");g.translate(4,24);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(10,-22,48,-20,72,0);g.bezierCurveTo(48,20,10,22,0,0);
    const gr=g.createLinearGradient(0,-20,0,20);gr.addColorStop(0,"#fff3a8");gr.addColorStop(.5,"#f0b429");gr.addColorStop(1,"#9a6204");g.fillStyle=gr;g.fill();g.strokeStyle="rgba(120,70,0,.6)";g.lineWidth=1.3;g.stroke();g.strokeStyle="rgba(255,255,255,.55)";g.beginPath();g.moveTo(4,0);g.lineTo(66,0);g.stroke();
    return{A,B,G,sp,d,stars:Array.from({length:16},()=>({a:rr(0,TAU),v:rr(.8,2.2)*G.r,t0:rr(0,.4),r:rr(.06,.14)*G.r}))}},
  draw(c,t,dt,e,s){
    const u0=e.u0,fade=1-sg(t,3.5,4.1),pA=1-Math.pow(1-sg(t,.15,2.1),1.6),pB=1-Math.pow(1-sg(t,.3,2.6),1.6);
    const seg=(V,p,pulse)=>{const Lr=V.L*p;let n=0;while(n<V.pts.length-1&&V.cum[n+1]<=Lr)n++;
      const pt=i=>i<=n?V.pts[i]:[lerp(V.pts[n][0],V.pts[n+1][0],(Lr-V.cum[n])/Math.max(1e-6,V.cum[n+1]-V.cum[n])),lerp(V.pts[n][1],V.pts[n+1][1],(Lr-V.cum[n])/Math.max(1e-6,V.cum[n+1]-V.cum[n]))];
      const last=n+1<V.pts.length?n+1:n;c.lineCap="round";
      for(let pass=0;pass<3;pass++)for(let i=1;i<=last;i++){const a=V.pts[i-1],b=pt(i),w=lerp(V.w0,V.w1,V.cum[i]/V.L)*(pass===0?1.5:pass===1?1:.34);
        c.strokeStyle=pass===0?"#8a5a00":pass===1?"#f0b429":"#fff6bf";c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
      for(const l of V.lf){const gg=eob(cl((Lr-l.s)/(V.L*.05)));if(gg<=0)continue;const p=V.pts[l.i],sz=u0*.62*l.k*gg;c.save();c.translate(p[0],p[1]);c.rotate(l.a);c.drawImage(s.sp,0,-sz*.3,sz,sz*.6);c.restore()}
      /* 光の脈（先頭から根元側に尾を引く）*/
      if(pulse>=0){const ps=V.L*pulse;c.globalCompositeOperation="lighter";for(let i=1;i<=last;i++){const dd=ps-V.cum[i];if(dd<-V.L*.02||dd>V.L*.14)continue;const a=V.pts[i-1],b=pt(i),al=dd<0?1+dd/(V.L*.02):1-dd/(V.L*.14);
          c.strokeStyle=rgba([255,235,150],.9*al);c.lineWidth=lerp(V.w0,V.w1,V.cum[i]/V.L)*2.6;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}c.globalCompositeOperation="source-over"}};
    c.save();c.globalAlpha=fade;
    const pa=t>2.0?eio(sg(t,2.0,2.7)):-1,pb=t>2.45?eio(sg(t,2.45,3.05)):-1;
    seg(s.A,pA,pa);seg(s.B,pB,pb);c.restore();
    /* 配置マスを光らせる：ツタが届くころ点き、配置のあとまで残る */
    {const gI=sg(t,1.1,1.7)*(1-sg(t,3.8,4.5));if(gI>0){const q=e.q,pu=.85+.15*Math.sin(t*8),mx=q.left+q.width/2,my=q.top+q.height/2;c.save();
        c.globalCompositeOperation="lighter";const g=c.createRadialGradient(mx,my,0,mx,my,q.width*.95);g.addColorStop(0,rgba([255,238,160],.8*gI*pu));g.addColorStop(.6,rgba([255,205,80],.42*gI));g.addColorStop(1,rgba([255,190,50],0));c.fillStyle=g;c.fillRect(mx-q.width,my-q.width,q.width*2,q.width*2);
        c.fillStyle=rgba([255,232,140],.3*gI*pu);c.fillRect(q.left,q.top,q.width,q.height);
        c.globalCompositeOperation="source-over";c.strokeStyle=rgba([255,226,120],.95*gI);c.lineWidth=3;c.strokeRect(q.left+1.5,q.top+1.5,q.width-3,q.height-3);c.restore()}}
    /* マスの輝き（Aの巻き付き後）*/
    {const gI=sg(t,1.9,2.3)*(1-sg(t,3.4,4.1));if(gI>0){c.save();c.globalCompositeOperation="lighter";c.translate(e.cx,e.gy);c.scale(1,.55);const r=u0*(1.5+.15*Math.sin(t*9)),g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,rgba([255,240,170],.85*gI));g.addColorStop(1,rgba([255,190,60],0));c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore()}}
    /* ポイントエリアの輝き：脈が届いた瞬間に爆ぜ、しばらく脈打つ */
    {const bt=t-3.05;if(bt>-.05){const G=s.G,f=sg(bt,-.05,.15)*(1-sg(bt,.7,1.35)),fl=(1-sg(bt,0,.35));c.save();c.globalCompositeOperation="lighter";
        if(f>0){const r=G.r*(2+.2*Math.sin(t*12)),g=c.createRadialGradient(G.x,G.y,0,G.x,G.y,r);g.addColorStop(0,rgba([255,246,200],.95*f));g.addColorStop(.4,rgba([255,205,80],.55*f));g.addColorStop(1,rgba([255,170,30],0));c.fillStyle=g;c.beginPath();c.arc(G.x,G.y,r,0,TAU);c.fill()}
        if(bt<.8){c.strokeStyle=rgba([255,236,160],(1-bt/.8)*.9);c.lineWidth=G.r*.1*(1-bt/.8)+1;c.beginPath();c.arc(G.x,G.y,G.r*lerp(.7,2.6,eo3(bt/.8)),0,TAU);c.stroke()}
        for(const st of s.stars){const a=(bt-st.t0)/.9;if(a<0||a>1)continue;const r=st.v*eo3(a)*.9+G.r*.6;ENT.star(c,G.x+Math.cos(st.a)*r,G.y+Math.sin(st.a)*r,st.r*Math.sin(a*Math.PI)+1,st.a+a*2,1,rgba([255,246,205],1))}
        c.restore()}}
  }});
})();
