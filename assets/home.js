'use strict';
(()=>{
  const {h,$,url,done}=SRE,all=[],maps=[];
  for(const key of Object.keys(SRE.pages)){
    const nodes=SRE.tree(key);all.push(nodes);
    const lines=$('#lines-'+key),topics=[],sections=[];
    for(const cat of nodes[0].kids){
      const rows=cat.kids.map(t=>{
        const tick=h('button',{class:'tick',type:'button','aria-label':'Read: '+t.t,onclick:()=>{done.toggle(t);paint()}});
        const row={t,tick,li:h('li',null,tick,h('a',{href:url(t,'read')},t.t))};topics.push(row);return row});
      const el=h('section',{class:'line ln-'+cat.k},h('a',{class:'badge',href:url(cat)},cat.t),h('ul',{class:'stations'},rows.map(r=>r.li)));
      sections.push({el,rows});lines.append(el);
    }
    maps.push({key,topics,sections});
    const part=lines.parentElement,fold=h('button',{class:'btn fold',type:'button','aria-expanded':'false','aria-controls':'lines-'+key},'Show topics');
    fold.onclick=()=>{const on=part.classList.toggle('open');fold.setAttribute('aria-expanded',on);fold.textContent=on?'Hide topics':'Show topics'};
    part.querySelector('.atlas-head').append(fold);
  }
  const only=$('#left');
  function paint(){
    const any=maps.some(m=>m.topics.some(r=>done.has(r.t)));
    if(!any)only.setAttribute('aria-pressed','false');
    $('#filter').hidden=!any;
    const left=only.getAttribute('aria-pressed')==='true';
    for(const m of maps){
      let n=0;
      for(const r of m.topics){const d=done.has(r.t);if(d)n++;r.tick.setAttribute('aria-pressed',d);r.li.classList.toggle('done',d);r.li.hidden=left&&d}
      for(const s of m.sections)s.el.hidden=s.rows.every(r=>r.li.hidden);
      $('#count-'+m.key).textContent=n?n+' of '+m.topics.length+' topics read':m.topics.length+' topics';
      $('#clear-'+m.key).hidden=!(left&&n===m.topics.length);
    }
  }
  only.onclick=()=>{only.setAttribute('aria-pressed',only.getAttribute('aria-pressed')!=='true');paint()};
  addEventListener('pageshow',paint);addEventListener('storage',paint);
  paint();
  SRE.searchBox($('#q'),$('#results'),all,n=>location.href=url(n,'read'));
})();
