#!/usr/bin/env python3
"""ショップ（朝刊の一面）の検査。使い方: python3 tools/shoptest.py   （playwright が必要）
 1 紙面テンプレートが長方形・10枠・面積が a→j の順に小さくなること
 2 いろいろな日付：10品・重複なし・主役＝最高レア度・枠の大きさ＝レア度の順・同じ日は同じページ（開き直し・購入後も）
 3 デスクトップ(1600x900)とスマホ(390)で横あふれなし、長い名前でも枠からはみ出さない
 4 一覧は白黒・静止、触れた1品だけカラー＋動く、「動きを減らす」では色だけ変わる
 5 購入：コインが減り、売り切れ表示になり、開き直しても並びが変わらない／コイン不足は買えない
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
              if(L[0].rar!==Math.max(...L.map(x=>x.rar)))iss.push('主役が最高レア度でない');
              for(let i=1;i<10;i++){if(L[i].rar>L[i-1].rar)iss.push('レア度順でない');if(ar[i]>ar[i-1]*1.01+2)iss.push('枠が前より大きい '+i)}
              L.forEach(x=>{if(x.price!==x.rar*10||x.rar!==rarOf(x.t,x.id))iss.push('値段/レア度が既存と違う '+x.k)});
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
        b,ctx,pg=await page(p,coins=45)
        await pg.evaluate("(ks)=>{shopSync();SHOP.ln=ks;shopSave();shopRender()}",['fx:moonlight','bk:kyokko','fr:tsuru','cd:ジャガイモ','ti:芽吹きの園丁','ic:c:gb','fx:snow','bk:hoshi','fr:koori','ic:e:🍄'])
        before=await pg.evaluate("shopLineup().map(x=>x.k)")
        await pg.evaluate("document.querySelector('.np-it[data-k=\"bk:kyokko\"]').click()");await pg.wait_for_timeout(500)
        poor=await pg.evaluate("(()=>{const b=document.querySelector('.np-buy');return {dis:b.disabled,txt:document.querySelector('.np-state').textContent,price:b.textContent}})()")
        chk(poor['dis'] and '足りません' in poor['txt'] and '50' in poor['price'],'コイン不足：買えず、理由と価格が見える '+json.dumps(poor,ensure_ascii=False))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.np-it[data-k=\"fx:snow\"]').click()");await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('.np-buy').click()");await pg.wait_for_timeout(700)
        coin=await pg.evaluate("[COIN,INV.snow,shopLineup().map(x=>x.k),document.querySelector('.np-it[data-k=\"fx:snow\"]').className]")
        chk(coin[0]==15 and coin[1]==1 and coin[2]==before and 'sold' in coin[3],f'購入：コイン 45→{coin[0]}、所持+1、並びは変わらず売り切れ表示（{coin[3]}）')
        await pg.reload();await pg.wait_for_timeout(1800);await pg.evaluate("document.getElementById('hbS').click()");await pg.wait_for_timeout(900)
        after=await pg.evaluate("[shopLineup().map(x=>x.k),document.querySelector('.np-it[data-k=\"fx:snow\"]').className]")
        chk(after[0]==before and 'sold' in after[1],'開き直しても並びは同じで、買った品は売り切れのまま')
        await pg.evaluate("document.querySelector('.np-it[data-k=\"cd:ジャガイモ\"]').click()");await pg.wait_for_timeout(400)
        d=await pg.evaluate("document.querySelector('.np-dw').innerText")
        chk(all(s in d for s in ('ジャガイモ','カード','所持数','価格','コスト')),'詳細：名前・種類・所持数・価格・説明が出る')
        await b.close()
    print('\n失敗なし' if not FAILS else '\n失敗 %d 件:\n - '%len(FAILS)+'\n - '.join(FAILS));sys.exit(1 if FAILS else 0)
asyncio.run(main())
