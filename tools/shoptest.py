#!/usr/bin/env python3
"""ショップ（朝刊の一面）の検査。使い方: python3 tools/shoptest.py   （playwright が必要）
 1 紙面テンプレートが長方形・10枠・面積が a→j の順に小さくなること
 2 いろいろな日付：10品・重複なし・カード1＋エフェクト3＋残り6は裏面/枠/アイコン/二つ名・並び＝カード>エフェクト>裏面>枠>アイコン>二つ名（種類内はレア度順）・主役はカード・全品にカテゴリ表示・同じ日は同じページ
 3 デスクトップ(1600x900)とスマホ(390)で横あふれなし、長い名前でも枠からはみ出さない
 4 一覧は白黒・静止、触れた1品だけカラー＋動く、「動きを減らす」では色だけ変わる
 5 購入：バーを右端までスライドで購入（途中で離すと戻る・コイン不足/所持済み/売り切れは不可で理由表示・タッチ対応）。価格：アイコン10、カードと裏面は約2割増
失敗があれば最後に一覧を出して終了コード1。"""
import asyncio,functools,http.server,json,os,socketserver,sys,threading
from playwright.async_api import async_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address=True;daemon_threads=True
srv=TS(('127.0.0.1',0),functools.partial(Q,directory=ROOT));PORT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
INIT="""(()=>{const R=Date,f=%s;if(f){class D extends R{constructor(...a){if(a.length)super(...a);else super(f)}static now(){return new R(f).getTime()}}window.Date=D}
const s=%s;for(const k in s)if(localStorage.getItem(k)===null)localStorage.setItem(k,s[k])})();"""
FAILS=[]
def chk(ok,msg):
    print(('  ok  ' if ok else '  NG  ')+msg)
    if not ok:FAILS.append(msg)
async def page(p,w=1600,h=900,date='2026-12-19T10:00:00+09:00',coins=300,reduce=False,store=None,ctx=None):
    b=None
    if ctx is None:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce' if reduce else 'no-preference',has_touch=w<500,is_mobile=w<500)
    pg=await ctx.new_page();pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    st={'bota_tut_v1':'1','bota_coin_v1':str(coins)};st.update(store or {})
    await pg.add_init_script(INIT%(json.dumps(date),json.dumps(st)))
    await pg.goto(f'http://127.0.0.1:{PORT}/index.html');await pg.wait_for_timeout(2200)
    await pg.evaluate("document.getElementById('hbS').click()");await pg.wait_for_timeout(1500)
    return b,ctx,pg
async def main():
    async with async_playwright() as p:
        print('1 テンプレート')
        b,ctx,pg=await page(p)
        r=await pg.evaluate("""(()=>{const out=[];SH_TPL.forEach((T,ti)=>{const R=T.length,box={};T.forEach((row,y)=>{if(row.length!==12)out.push(ti+': 列数');[...row].forEach((c,x)=>{const b=box[c]||(box[c]={x0:x,x1:x,y0:y,y1:y,n:0});b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);b.n++})});
          const ks=Object.keys(box).sort();if(ks.join('')!=='abcdefghij')out.push(ti+': 枠は a〜j の10個');let prev=1e9;ks.forEach(c=>{const b=box[c],a=(b.x1-b.x0+1)*(b.y1-b.y0+1);if(a!==b.n)out.push(ti+': '+c+' が長方形でない');if(a>prev)out.push(ti+': '+c+' が前の枠より大きい');prev=a})});return out})()""")
        chk(not r,'6テンプレートとも長方形・10枠・面積が順に小さくなる '+(' / '.join(r) if r else ''))
        await b.close()
        print('2 日付ごとの品ぞろえ（24日分）')
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1600,'height':900})
        tpls=set();bad=[]
        for i in range(24):
            d=f'2027-{1+i%12:02d}-{1+(i*5)%28:02d}T09:00:00+09:00'
            pg=await ctx.new_page();pg.errs=[]
            await pg.add_init_script(INIT%(json.dumps(d),json.dumps({'bota_tut_v1':'1','bota_coin_v1':'300'})))
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html');await pg.wait_for_timeout(1800)
            await pg.evaluate("document.getElementById('hbS').click()");await pg.wait_for_timeout(900)
            r=await pg.evaluate("""(()=>{const L=shopLineup(),key=shopSync(),T=SH_TPL[shopTplIx(key)],ti=SH_TPL.indexOf(T);
              const els=[...document.querySelectorAll('.np-it')],ar=els.map(e=>{const r=e.getBoundingClientRect();return r.width*r.height});const iss=[];
              if(L.length!==10)iss.push('10品でない');if(new Set(L.map(x=>x.k)).size!==10)iss.push('重複');
              const c=t=>L.filter(x=>x.t===t).length;if(c('cd')<1)iss.push('カードが無い');if(c('fx')<3)iss.push('エフェクトが3未満');if(L.some((x,i)=>i>=4&&(x.t==='cd'||x.t==='fx')))iss.push('残りにカード/エフェクトが混ざる');
              if(L[0].t!=='cd')iss.push('主役がカードでない');
              for(let i=1;i<10;i++){const a=L[i-1],b=L[i];if(SH_ORD[b.t]<SH_ORD[a.t])iss.push('種類の順が違う');if(SH_ORD[b.t]===SH_ORD[a.t]&&b.rar>a.rar)iss.push('種類内がレア度順でない');if(ar[i]>ar[i-1]*1.01+2)iss.push('枠が前より大きい '+i)}
              const E={cd:'CARD',fx:'EFFECT',bk:'BACK',fr:'FRAME',ic:'ICON',ti:'TITLE'};els.forEach((e,i)=>{const k=e.querySelector('.np-kk b');if(!k||k.textContent!==E[L[i].t])iss.push('カテゴリ表示が違う '+L[i].k)});
              els.forEach((e,i)=>{if((L[i].t==='cd'||L[i].t==='fx')&&!e.querySelector('.np-dk'))iss.push('説明文が無い '+L[i].k)});
              if(document.getElementById('shop').innerText.includes('本日の一面'))iss.push('「本日の一面」が残っている');if(document.getElementById('shop').innerText.includes('“'))iss.push('“が残っている');
              L.forEach(x=>{const r=x.rar,want=x.t==='ic'?10:(x.t==='cd'||x.t==='bk')?Math.round(r*1.2)*10:r*10;if(x.price!==want||x.rar!==rarOf(x.t,x.id))iss.push('値段/レア度 '+x.k+' '+x.price)});
              return {iss,ti,keys:L.map(x=>x.k),n:els.length,errs:0}})()""")
            tpls.add(r['ti'])
            # 同じ日は同じページ：開き直し
            pg2=await ctx.new_page()
            await pg2.add_init_script(INIT%(json.dumps(d),json.dumps({'bota_tut_v1':'1','bota_coin_v1':'300'})))
            await pg2.goto(f'http://127.0.0.1:{PORT}/index.html');await pg2.wait_for_timeout(1500)
            await pg2.evaluate("document.getElementById('hbS').click()");await pg2.wait_for_timeout(700)
            k2=await pg2.evaluate("shopLineup().map(x=>x.k)")
            if k2!=r['keys']:r['iss'].append('開き直すと品が変わる')
            if r['iss'] or pg.errs:bad.append((d,r['iss'],pg.errs[:2]))
            await pg.close();await pg2.close()
        chk(not bad,f'24日分すべて正常（使われた紙面 {sorted(tpls)}） '+json.dumps(bad,ensure_ascii=False)[:300])
        await b.close()
        print('3 あふれ（長い名前を入れて）')
        for w,h in((1600,900),(1280,720),(390,844),(360,740)):
            b,ctx,pg=await page(p,w,h)
            r=await pg.evaluate("""(()=>{const LN='ツルニチニチソウとても長い名前のテストアイテムですよ';FXG.moonlight.name=LN;FRD.koori.name=LN;BKD.moss.name=LN;EPI[0]=LN;const ks=['cd:ツルニチニチソウ','fx:moonlight','fr:koori','bk:moss','ti:'+LN,'ic:c:gb','ic:e:🍄','cd:ジャガイモ','fx:snow','fr:arch'];
              shopSync();SHOP.ln=ks;shopSave();shopRender();const iss=[];
              document.querySelectorAll('.np-it').forEach(e=>{const r=e.getBoundingClientRect();[...e.querySelectorAll('.np-h,.np-mt,.np-dk')].forEach(c=>{const q=c.getBoundingClientRect();if(q.right>r.right+1||q.left<r.left-1||q.bottom>r.bottom+1)iss.push(e.dataset.k+' '+c.className)})});
              const sc=document.getElementById('shop');if(sc.scrollWidth>sc.clientWidth+1)iss.push('横スクロール');return iss})()""")
            chk(not r,f'{w}x{h}: 長い名前でもはみ出さない '+', '.join(r[:5]))
            await b.close()
        print('4 白黒・静止／ホバーでカラー・動く')
        for reduce in (False,True):
            b,ctx,pg=await page(p,reduce=reduce)
            await pg.evaluate("(ks)=>{shopSync();SHOP.ln=ks;shopSave();shopRender()}",['bk:kyokko','fr:tsuru','fx:snow','bk:hoshi','fx:moonlight','fr:koori','ic:c:gb','cd:ジャガイモ','ti:芽吹きの園丁','ic:e:🍄']);await pg.wait_for_timeout(700)
            js="""(k)=>{const it=[...document.querySelectorAll('.np-it')].find(e=>e.dataset.k===k),v=it.querySelector('.np-v'),an=it.getAnimations({subtree:true});return {f:getComputedStyle(v).filter,run:an.filter(a=>a.playState==='running').length,n:an.length}}"""
            ok=True;why=[]
            for k in ('bk:kyokko','fr:tsuru','fx:snow','fr:koori'):
                sel=await pg.evaluate("(k)=>{const e=[...document.querySelectorAll('.np-it')].find(x=>x.dataset.k===k);e.scrollIntoView();const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",k)
                await pg.mouse.move(2,2);await pg.wait_for_timeout(600);a=await pg.evaluate(js,k)
                await pg.mouse.move(*sel);await pg.wait_for_timeout(800);h=await pg.evaluate(js,k)
                others=await pg.evaluate("(k)=>[...document.querySelectorAll('.np-it')].filter(e=>e.dataset.k!==k&&e.querySelector('.np-v')).every(e=>getComputedStyle(e.querySelector('.np-v')).filter.includes('grayscale'))",k)
                if 'grayscale' not in a['f'] or a['run']!=0:ok=False;why.append(k+' 待機中が白黒・静止でない')
                if h['f']!='none':ok=False;why.append(k+' ホバーでカラーにならない')
                if not reduce and h['n'] and h['run']==0:ok=False;why.append(k+' ホバーで動かない')
                if reduce and h['run']!=0:ok=False;why.append(k+' 動きを減らす設定で動く')
                if not others:ok=False;why.append(k+' 他の品までカラー')
            chk(ok,('動きを減らす設定' if reduce else '通常')+': '+('; '.join(why) or '白黒・静止→ホバーでその1品だけカラー'+('（動かない）' if reduce else '＋動く')))
            await b.close()
        print('5 購入と状態')
        KS=['cd:ジャガイモ','fx:moonlight','fx:snow','fx:rain','bk:kyokko','fr:tsuru','fr:koori','ic:c:gb','ti:芽吹きの園丁','ic:e:🍄']
        async def drag(pg,frac,release=True):
            box=await pg.evaluate("(()=>{const t=document.querySelector('.np-sl-th').getBoundingClientRect(),b=document.querySelector('.np-sl').getBoundingClientRect();return [t.x+t.width/2,t.y+t.height/2,b.width-t.width-8]})()")
            await pg.mouse.move(box[0],box[1]);await pg.mouse.down();await pg.mouse.move(box[0]+box[2]*frac/2,box[1],steps=6);await pg.mouse.move(box[0]+box[2]*frac,box[1],steps=6)
            if release:await pg.mouse.up()
        b,ctx,pg=await page(p,coins=45)
        await pg.evaluate("(ks)=>{shopSync();SHOP.ln=ks;shopSave();shopRender()}",KS)
        before=await pg.evaluate("shopLineup().map(x=>x.k)")
        # コイン不足（kyokko=★5→50）
        await pg.evaluate("document.querySelector('.np-it[data-k=\"bk:kyokko\"]').click()");await pg.wait_for_timeout(400)
        poor=await pg.evaluate("(()=>({dis:document.querySelector('.np-sl-th').disabled,txt:document.querySelector('.np-sl').innerText}))()")
        chk(poor['dis'] and 'コイン不足' in poor['txt'] and 'B' in poor['txt'],'コイン不足：バーは無効で、理由と価格が出る '+json.dumps(poor,ensure_ascii=False))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
        # 途中で離すと戻り、買わない
        await pg.evaluate("document.querySelector('.np-it[data-k=\"fx:snow\"]').click()");await pg.wait_for_timeout(500)
        await drag(pg,.6);await pg.wait_for_timeout(500)
        mid=await pg.evaluate("[COIN,document.querySelector('.np-sl').style.getPropertyValue('--x'),document.querySelector('.np-sl').className]")
        chk(mid[0]==45 and mid[1] in('0px','0') ,f'途中で離すと元に戻り買わない（コイン{mid[0]}、位置{mid[1]}）')
        # 最後までスライドで購入
        await drag(pg,1.05);await pg.wait_for_timeout(900)
        coin=await pg.evaluate("[COIN,INV.snow,shopLineup().map(x=>x.k),document.querySelector('.np-it[data-k=\"fx:snow\"]').className,priceOf('fx','snow')]")
        chk(coin[0]==45-coin[4] and coin[1]==1 and coin[2]==before and 'sold' in coin[3],f'スライドで購入：コイン 45→{coin[0]}、所持+1、並びは変わらず売り切れ表示')
        await pg.reload();await pg.wait_for_timeout(1800);await pg.evaluate("document.getElementById('hbS').click()");await pg.wait_for_timeout(900)
        after=await pg.evaluate("[shopLineup().map(x=>x.k),document.querySelector('.np-it[data-k=\"fx:snow\"]').className]")
        chk(after[0]==before and 'sold' in after[1],'開き直しても並びは同じで、買った品は売り切れのまま')
        await pg.evaluate("document.querySelector('.np-it[data-k=\"fx:snow\"]').click()");await pg.wait_for_timeout(500)
        sd=await pg.evaluate("(()=>({dis:document.querySelector('.np-sl-th').disabled,txt:document.querySelector('.np-sl').innerText}))()")
        chk(sd['dis'] and '売り切れ' in sd['txt'],'売り切れ：バーは無効で理由が出る')
        await pg.keyboard.press('Escape')
        # 詳細の中身
        await pg.evaluate("document.querySelector('.np-it[data-k=\"cd:ジャガイモ\"]').click()");await pg.wait_for_timeout(400)
        d=await pg.evaluate("document.querySelector('.np-dw').innerText")
        chk(all(s in d for s in ('ジャガイモ','CARD','★')) and not any(s in d for s in ('所持数','購入できます','アンコモン','エピック','レア','価格')),'カード詳細：所持数・レア度の文字・「購入できます」・価格欄が無い')
        await pg.keyboard.press('Escape')
        await pg.evaluate("document.querySelector('.np-it[data-k=\"fr:tsuru\"]').click()");await pg.wait_for_timeout(600)
        d=await pg.evaluate("[document.querySelector('.np-dw').innerText.includes('所持数'),document.querySelector('.pvwo .pvt')?1:0,document.querySelector('.np-dv .dkw .ib')?1:0,(()=>{const l=document.querySelector('.np-it[data-k=\"fr:tsuru\"] .dkc'),c=document.querySelector('.pvwe').textContent;return c})(),shopSample(shopLineup().find(x=>x.k==='fr:tsuru')).n]")
        chk(d[0] and d[1] and d[2] and d[3].startswith(d[4]),f'枠の詳細：所持数あり・ON/OFF別行・プレビューは一覧と同じカード（{d[4]}）')
        # 傾き：マウスを動かすとカードの transform が変わる
        box=await pg.evaluate("(()=>{const r=document.querySelector('.np-dv .ib').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        await pg.mouse.move(box[0]+box[2]*.9,box[1]+box[3]*.2);await pg.wait_for_timeout(700)
        t1=await pg.evaluate("document.querySelector('.np-dv .ib').style.transform")
        await pg.mouse.move(box[0]+box[2]*.1,box[1]+box[3]*.8);await pg.wait_for_timeout(700)
        t2=await pg.evaluate("document.querySelector('.np-dv .ib').style.transform")
        chk(t1!=t2 and 'rotate' in t1+t2,'プレビューがマウス位置で傾く')
        await b.close()
        print('5b タッチ操作（スマホ）')
        b,ctx,pg=await page(p,390,844,coins=300)
        await pg.evaluate("(ks)=>{shopSync();SHOP.ln=ks;shopSave();shopRender()}",KS)
        await pg.evaluate("document.querySelector('.np-it[data-k=\"bk:kyokko\"]').click()");await pg.wait_for_timeout(500)
        cdp=await ctx.new_cdp_session(pg)
        async def touch(frac):
            box=await pg.evaluate("(()=>{const t=document.querySelector('.np-sl-th').getBoundingClientRect(),b=document.querySelector('.np-sl').getBoundingClientRect();return [t.x+t.width/2,t.y+t.height/2,b.width-t.width-8]})()")
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box[0],'y':box[1]}]})
            for i in range(1,9):await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':box[0]+box[2]*frac*i/8,'y':box[1]}]})
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        await touch(.5);await pg.wait_for_timeout(600)
        c1=await pg.evaluate("[COIN,BKO.includes('kyokko')]")
        chk(c1[0]==300 and not c1[1],'タッチ：途中で離すと戻って買わない')
        await touch(1.05);await pg.wait_for_timeout(900)
        c2=await pg.evaluate("[COIN,BKO.includes('kyokko'),priceOf('bk','kyokko')]")
        chk(c2[1] and c2[0]==300-c2[2],f'タッチ：最後までスライドで購入（コイン→{c2[0]}）')
        await b.close()
    print('\n失敗なし' if not FAILS else '\n失敗 %d 件:\n - '%len(FAILS)+'\n - '.join(FAILS));sys.exit(1 if FAILS else 0)
asyncio.run(main())
