'use strict';
(()=>{
const {h,$,url,trail}=SRE,KEY=document.body.dataset.map,nodes=SRE.tree(KEY),root=nodes[0];
const NS='http://www.w3.org/2000/svg';
const map=$('#map'),viewG=$('#view'),panel=$('#panel'),reader=$('#reader'),side=$('#side'),shell=$('#shell');
let view='map',sel=null,scale=1,tx=0,ty=0,box,tall=false;
let shown=[];
// On a phone the map opens one way (to the right) and one category at a time, so the text stays readable.
const phone=matchMedia('(max-width:640px)'),narrow=()=>phone.matches;
const first=()=>nodes.filter(n=>n.depth<(narrow()?1:2)).map(n=>n.i);
const open=new Set(first());
const label=n=>narrow()&&!n.depth?document.body.dataset.short||n.t.replace(/ for SRE$/,''):n.t;

/* sidebar */
const items=new Map();
function item(n){
  const name=h('button',{class:'name',onclick:()=>{go(n);document.body.classList.remove('nav-open')}},n.t);
  const list=n.kids.length?h('ul',null,n.kids.map(item)):null;
  const tw=n.depth>1&&list?h('button',{class:'tw','aria-label':'Show topics in '+n.t,onclick:()=>fold(n.i,list.hidden)}):null;
  if(tw){tw.setAttribute('aria-expanded','false');list.hidden=true}
  items.set(n.i,{name,list,tw});
  return h('li',{class:n.depth===1?'cat ln-'+n.k:null},h('div',{class:'row'},name,tw||(n.depth>1?h('span',{style:'width:24px;flex:none'}):null)),list)}
function fold(i,show){const it=items.get(i);if(it.tw){it.list.hidden=!show;it.tw.setAttribute('aria-expanded',show)}}
side.append(h('ul',null,root.kids.map(item)));
function markSide(){
  items.forEach((it,i)=>{if(nodes[i].depth===2)it.name.classList.toggle('done',SRE.done.has(nodes[i]))});
  side.querySelectorAll('[aria-current]').forEach(e=>e.removeAttribute('aria-current'));
  if(!sel||!sel.i)return;
  trail(sel).forEach(p=>p.i&&fold(p.i,true));
  const b=items.get(sel.i).name;b.setAttribute('aria-current','true');
  const r=b.getBoundingClientRect(),s=side.getBoundingClientRect();
  if(r.top<s.top||r.bottom>s.bottom)side.scrollTop+=r.top-s.top-s.height/3}

/* topic article */
function copy(text,code,btn){
  const pick=()=>{getSelection().selectAllChildren(code);btn.textContent='Selected'};
  navigator.clipboard?navigator.clipboard.writeText(text).then(()=>{btn.textContent='Copied';setTimeout(()=>btn.textContent='Copy',1500)},pick):pick()}
function command(c){const code=h('code',null,c),b=h('button',{class:'btn'},'Copy');b.onclick=()=>copy(c,code,b);return h('div',{class:'cmd'},code,b)}
const commands=(list)=>list.map(([c,w])=>[w?h('p',{class:'note'},w):h('p',{class:'note'}),command(c)]);
const below=n=>n.kids.flatMap(k=>[k,...below(k)]);
function article(n){
  const i=n.i,prev=nodes[i-1],next=nodes[i+1];
  const inner=!n.c&&n.i?below(n).filter(m=>m.c):[];
  return h('article',{class:'topic'+(n.i?' ln-'+n.k:'')},
    n.i?h('nav',{class:'crumbs','aria-label':'Path'},trail(n).map(p=>h('button',{onclick:()=>go(p)},p.t))):null,
    h('h1',null,n.t),
    h('p',{class:'lead'},n.def),
    n.depth===2?h('button',{class:'btn mark','aria-pressed':String(SRE.done.has(n)),onclick:()=>{SRE.done.toggle(n);render()}},SRE.done.has(n)?'Marked as read':'Mark as read'):null,
    n.rel?h('p',{class:'rel'},'Works with: '+n.rel):null,
    n.r?[h('h2',null,'Quick reference'),h('pre',null,n.r)]:null,
    n.c?[h('h2',null,'Commands'),commands(n.c)]:null,
    n.know?[h('h2',null,'Know this'),h('ul',{class:'know'},n.know.map(k=>h('li',null,k)))]:null,
    n.kids.length?[h('h2',null,n.i?'Inside this topic':'Categories'),h('ol',{class:'stations'},n.kids.map(k=>
      h('li',{class:'ln-'+k.k},h('button',{onclick:()=>go(k)},k.t),h('p',null,k.def))))]:null,
    inner.length?[h('h2',null,'Commands in this branch'),inner.flatMap(m=>[h('p',{class:'note'},m.t),command(m.c[0][0])])]:null,
    h('div',{class:'pager'},
      prev?h('button',{class:'btn',onclick:()=>go(prev)},h('small',null,'Previous'),prev.t):null,
      next?h('button',{class:'btn next',onclick:()=>go(next)},h('small',null,'Next'),next.t):null))}

/* map drawing */
const ctx=document.createElement('canvas').getContext('2d');
const rootSize=()=>narrow()?16:20;
function measure(){for(const n of nodes){ctx.font=(n.depth<2?'800 ':'400 ')+(n.depth?14:rootSize())+'px Overpass, system-ui, sans-serif';n.w=Math.ceil(ctx.measureText(label(n)+(n.depth&&n.kids.length?'  +':'')).width)+28}}
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
function layout(){
  root.x=-root.w/2;root.y=0;
  const gap=narrow()?26:40;
  for(const d of narrow()?['R']:['L','R']){
    let y=0;const seen=[];
    const walk=n=>{seen.push(n);n.dir=d;const ks=open.has(n.i)?n.kids:[];
      n.x=d==='R'?n.parent.x+n.parent.w+gap:n.parent.x-gap-n.w;
      if(!ks.length){n.y=y;y+=narrow()?40:37}else{ks.forEach(walk);n.y=(ks[0].y+ks.at(-1).y)/2}
      if(n.depth===1)y+=narrow()?10:14};
    root.kids.filter(k=>narrow()||k.side===d).forEach(walk);
    seen.forEach(n=>n.y-=y/2)}}
const apply=()=>viewG.setAttribute('transform',`translate(${tx},${ty}) scale(${scale})`);
function draw(){
  layout();viewG.textContent='';
  const links=el('g',{class:'links'},viewG),pills=el('g',{},viewG);
  box={x0:0,x1:0,y0:0,y1:0};
  const walk=n=>{
    box.x0=Math.min(box.x0,n.x);box.x1=Math.max(box.x1,n.x+n.w);box.y0=Math.min(box.y0,n.y-20);box.y1=Math.max(box.y1,n.y+20);
    if(n.parent){const p=n.parent,r=n.dir==='R',a=p===root?0:(r?p.x+p.w:p.x),b=r?n.x:n.x+n.w,m=(a+b)/2;
      el('path',{class:'ln-'+n.k,d:`M${a} ${p.y}C${m} ${p.y} ${m} ${n.y} ${b} ${n.y}`},links)}
    const tall=n.depth?29:52,cls=['n',n.i?'ln-'+n.k:'root',n.depth===1?'cat1':'',n.deep?'deep':'',n===sel?'sel':''].join(' ');
    const g=el('g',{class:cls,tabindex:0,role:'button','aria-label':n.t,'data-i':n.i},pills);
    el('rect',{x:n.x,y:n.y-tall/2,width:n.w,height:tall,rx:tall/2},g);
    el('text',{x:n.x+n.w/2,y:n.y+(n.depth?5:narrow()?6:7),'text-anchor':'middle','font-size':n.depth?14:rootSize()},g).textContent=label(n)+(n.kids.length&&!open.has(n.i)?'  +':'');
    if(open.has(n.i))n.kids.forEach(walk)};
  walk(root);apply()}
const size=()=>{const r=map.getBoundingClientRect(),wide=innerWidth>900;
  return{w:r.width,h:wide||panel.hidden?r.height:r.height-panel.offsetHeight,r}};
function fit(){const f=size(),w=box.x1-box.x0,hh=box.y1-box.y0;
  if(narrow()){scale=Math.max(.8,Math.min(1,(f.w-20)/w));tx=10-box.x0*scale;
    ty=hh*scale<f.h-60?f.h/2+20-(box.y0+hh/2)*scale:56-box.y0*scale;return apply()}
  scale=Math.min(1,(f.w-30)/w,(f.h-70)/hh);if(innerWidth<=900)scale=Math.max(scale,.5);
  tx=f.w/2-(box.x0+w/2)*scale;ty=f.h/2-(box.y0+hh/2)*scale;apply()}
function centre(n){const f=size();
  if(narrow()){
    const kids=open.has(n.i)?n.kids:[],from=kids.length||!n.parent?n:n.parent;
    const right=kids.length?Math.max(...kids.map(k=>k.x+k.w)):n.x+n.w;
    scale=Math.max(.8,Math.min(scale,1));
    tx=(right-from.x)*scale<=f.w-20?10-from.x*scale:f.w-8-right*scale;ty=f.h/2-n.y*scale;return apply()}
  scale=Math.max(innerWidth>900?.9:.75,Math.min(scale,1.2));tx=f.w/2-(n.x+n.w/2)*scale;ty=f.h/2-n.y*scale;apply()}
function zoom(k,x,y){const f=size();x??=f.w/2;y??=f.h/2;const s=Math.max(.1,Math.min(2.5,scale*k)),r=s/scale;tx=x-(x-tx)*r;ty=y-(y-ty)*r;scale=s;apply()}

/* state */
function render(){
  document.body.dataset.view=view;
  document.querySelectorAll('[data-to]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.to===view));
  const show=view==='map'&&!!sel;
  panel.hidden=!show;shell.classList.toggle('with-panel',show);
  const keep=[panel.scrollTop,reader.scrollTop];
  panel.textContent='';reader.textContent='';
  if(show){
    const t=h('button',{class:'btn tall-btn',onclick:()=>{tall=!tall;panel.classList.toggle('tall',tall);t.textContent=tall?'Smaller':'Bigger'}},tall?'Smaller':'Bigger');
    panel.append(h('div',{class:'panel-bar'},t,
      h('button',{class:'btn',onclick:()=>go(sel,{view:'read'})},'Read full page'),
      h('button',{class:'btn',onclick:()=>{sel=null;history.pushState(null,'',url(root,view));render();draw()}},'Close')),article(sel));
    panel.scrollTop=sel===shown[0]&&view===shown[1]?keep[0]:0}
  if(view==='read'){reader.append(article(sel||root));reader.scrollTop=sel===shown[0]&&view===shown[1]?keep[1]:0}
  shown=[sel,view];
  markSide();
  document.title=(sel&&sel.i?sel.t+' - ':'')+root.t+' - SRE Mind Maps'}
function go(n,{view:v,push=true,move=true}={}){
  if(v)view=v;sel=n;
  trail(n).forEach(p=>open.add(p.i));
  render();
  if(view==='map'){draw();if(move){const f=size(),x=(n.x+n.w/2)*scale+tx,y=n.y*scale+ty;
    if(narrow()||move==='centre'||x<40||x>f.w-40||y<50||y>f.h-30)centre(n)}}
  if(push)history.pushState(null,'',url(n,view))}
function fromUrl(){
  const path=decodeURIComponent(location.hash.slice(1));
  view=new URLSearchParams(location.search).get('view')==='read'?'read':'map';
  const n=path&&nodes.find(m=>m.path===path);
  if(n)go(n,{push:false,move:'centre'});else{sel=null;render();if(view==='map'){draw();fit()}}}
function setView(v){
  view=v;history.pushState(null,'',url(sel||root,v));render();
  if(v==='map'){draw();sel&&sel.i?centre(sel):fit()}}
document.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>setView(b.dataset.to));
$('#menu').onclick=()=>document.body.classList.toggle('nav-open');
addEventListener('popstate',fromUrl);

/* map input */
const pts=new Map();let moved=0,down=null;
function tap(n){
  const ox=n.x*scale+tx,oy=n.y*scale+ty;
  if(n.kids.length&&n!==root){
    if(!open.has(n.i)){if(narrow()&&n.depth===1)root.kids.forEach(k=>open.delete(k.i));open.add(n.i)}
    else if(sel===n)open.delete(n.i)}
  sel=n;render();draw();
  if(narrow()){n.depth===1&&!open.has(n.i)?fit():centre(n)}
  else{tx=ox-n.x*scale;ty=oy-n.y*scale;apply();
    const f=size(),x=(n.x+n.w/2)*scale+tx,y=n.y*scale+ty;
    if(x<40||x>f.w-40||y<50||y>f.h-30)centre(n)}
  history.pushState(null,'',url(n,view))}
map.addEventListener('pointerdown',e=>{document.body.classList.remove('nav-open');if(!pts.size){moved=0;down=e.target.closest('.n')}pts.set(e.pointerId,[e.clientX,e.clientY])});
addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const c=[e.clientX,e.clientY],other=[...pts].find(([k])=>k!==e.pointerId);
  moved+=Math.abs(c[0]-o[0])+Math.abs(c[1]-o[1]);
  if(other){const q=other[1],a=Math.hypot(o[0]-q[0],o[1]-q[1]),b=Math.hypot(c[0]-q[0],c[1]-q[1]),r=map.getBoundingClientRect();if(a)zoom(b/a,(c[0]+q[0])/2-r.left,(c[1]+q[1])/2-r.top)}
  else{tx+=c[0]-o[0];ty+=c[1]-o[1];apply()}
  pts.set(e.pointerId,c)});
addEventListener('pointerup',e=>{if(pts.delete(e.pointerId)&&!pts.size&&down&&moved<8)tap(nodes[down.dataset.i]);if(!pts.size)down=null});
addEventListener('pointercancel',e=>pts.delete(e.pointerId));
map.addEventListener('wheel',e=>{e.preventDefault();const r=map.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
map.addEventListener('keydown',e=>{const g=e.target.closest('.n');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const i=g.dataset.i;tap(nodes[i]);map.querySelector(`[data-i="${i}"]`)?.focus()}});
$('#in').onclick=()=>zoom(1.3);$('#out').onclick=()=>zoom(1/1.3);$('#fit').onclick=fit;
$('#all').onclick=()=>{nodes.forEach(n=>open.add(n.i));draw();fit()};
$('#less').onclick=()=>{open.clear();open.add(0);draw();fit()};
phone.addEventListener('change',()=>{open.clear();first().forEach(i=>open.add(i));sel&&trail(sel).forEach(p=>open.add(p.i));measure();if(view==='map'){draw();sel&&sel.i?centre(sel):fit()}});

if(narrow())$('#q').placeholder='Search topics';
SRE.searchBox($('#q'),$('#results'),[nodes],n=>go(n,{move:'centre'}));
document.fonts.ready.then(()=>{measure();fromUrl()});
})();
