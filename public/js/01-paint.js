/* 対戦画面の差分描画。paint(入れ物, html) は、前回の html との「差」だけを今の DOM に当てる。
   ・要素は data-u（同じカードなら同じ値）で対応づけ、無ければタグ名と順番。残る要素は作り直さず、動かさない。
   ・比べるのは実DOMではなく前回の描画結果。ほかの処理が足した子要素（.fxo・.fro）・クラス（dg・hv・ics）・data 属性は残る。
   ・一度きりの演出クラスは描画では外さず、アニメが終わった時に外す（途中で切れず、後から頭出しもされない）。 */
const keyOf=(()=>{const M=new WeakMap();let n=0;return o=>{let k=M.get(o);if(!k)M.set(o,k="k"+(++n));return k}})();
const paint=(()=>{
  const ONCE={wind:"nw",cardmv:"mv",dropL:"drop",dropS:"drop",drop:"land",pop:"pop",bump:"bump",slice:"new"},/* keyframes名 → クラス */
    ONCEC=new Set(Object.values(ONCE)),ONCEA={disf:"data-fd",skland:"data-nw"},
    FLASH=["up","dn","fo"],/* 効果処理が直接足す一時クラス。次の描画で外す */
    AT=new Set(["animation-delay","--x0","--y0","--r0"]),/* 演出の開始条件。始める時だけ書く */
    T=document.createElement("template");
  const key=t=>t.nodeType===1?t.nodeName+"|"+(t.getAttribute("data-u")||""):"#"+t.nodeType;
  const make=t=>{const n=document.importNode(t,false);n._t=t;if(t.nodeType===1){n._k=[...t.childNodes].map(make);n.append(...n._k)}return n};
  function patch(n,t){const o=n._t;n._t=t;
    if(t.nodeType!==1){if(o.data!==t.data)n.data=t.data;return}
    let start=false;const cl=n.classList,oc=o.classList,tc=t.classList;
    FLASH.forEach(c=>{if(cl.contains(c)){cl.remove(c);delete n._sp}});
    oc.forEach(c=>{if(!tc.contains(c)&&!ONCEC.has(c))cl.remove(c)});
    tc.forEach(c=>{if(oc.contains(c))return;if(ONCEC.has(c)){start=true;if(cl.contains(c)){cl.remove(c);void n.getBoundingClientRect()}}cl.add(c)});
    if(tc.contains("pk"))cl.remove("nw","mv");/* 選択の点滅が終わった後に、登場・移動が再生されないように */
    for(const{name}of[...o.attributes])if(!t.hasAttribute(name)&&name!=="class"&&name!=="style"&&name!=="data-nw"&&(name!=="data-fd"||!t.hasAttribute("data-dis")))n.removeAttribute(name);
    for(const{name,value}of t.attributes){if(name==="class"||name==="style"||name==="data-nw"||o.getAttribute(name)===value)continue;if(name==="data-fd")start=true;n.setAttribute(name,value)}
    const os=o.style,ts=t.style;
    if(os&&ts){
      for(const p of os)if(!ts.getPropertyValue(p)&&!AT.has(p)&&p!=="--dl")n.style.removeProperty(p);
      for(const p of ts){if(p==="--dl")continue;const v=ts.getPropertyValue(p);if(AT.has(p)?start:v!==os.getPropertyValue(p))n.style.setProperty(p,v)}}
    kids(n,t)}
  function kids(n,t){const pool=new Map();
    for(const c of n._k||[])if(c.parentNode===n){const k=key(c._t);pool.has(k)?pool.get(k).push(c):pool.set(k,[c])}
    const next=[...t.childNodes].map(x=>{const c=pool.get(key(x))?.shift();if(c){patch(c,x);return c}return make(x)});
    pool.forEach(a=>a.forEach(c=>c.remove()));
    let at=n.firstChild;for(const c of next){if(c===at)at=at.nextSibling;else n.insertBefore(c,at)}
    n._k=next}
  document.addEventListener("animationend",e=>{const n=e.target;if(!n._t||e.pseudoElement)return;
    const c=ONCE[e.animationName],a=ONCEA[e.animationName];if(c)n.classList.remove(c);if(a)n.removeAttribute(a)});
  return(el,html)=>{if(!el._k)el.textContent="";T.innerHTML=html;kids(el,T.content.cloneNode(true))}})();
