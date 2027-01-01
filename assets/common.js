'use strict';
const SRE=window.SRE=window.SRE||{};
SRE.pages={"aws":{"file":"aws.html","name":"AWS"},"eks":{"file":"eks.html","name":"EKS"},"linux":{"file":"linux.html","name":"Linux"},"prometheus":{"file":"prometheus.html","name":"Prometheus"},"grafana":{"file":"grafana.html","name":"Grafana"},"git":{"file":"git.html","name":"Git"},"docker":{"file":"docker.html","name":"Docker"},"jenkins":{"file":"jenkins.html","name":"Jenkins"},"actions":{"file":"github-actions.html","name":"GitHub Actions"},"gitlab":{"file":"gitlab-ci.html","name":"GitLab CI"},"deploy":{"file":"deployment.html","name":"Deployment and GitOps"},"terraform":{"file":"terraform.html","name":"Terraform"},"ansible":{"file":"ansible.html","name":"Ansible"},"scripting":{"file":"scripting.html","name":"Python and Bash"},"langchain":{"file":"langchain.html","name":"LangChain and LangGraph"},"mongodb":{"file":"mongodb.html","name":"MongoDB"},"elasticsearch":{"file":"elasticsearch.html","name":"Elasticsearch"},"rabbitmq":{"file":"rabbitmq.html","name":"RabbitMQ"},"zookeeper":{"file":"zookeeper.html","name":"ZooKeeper"},"agents":{"file":"ai-for-sre.html","name":"AI for SRE"},"sre":{"file":"sre-fundamentals.html","name":"SRE fundamentals"}};
SRE.$=s=>document.querySelector(s);
SRE.h=(tag,attrs,...kids)=>{const e=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs||{})){if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else e.setAttribute(k,v===true?'':v)}
  e.append(...kids.flat(Infinity).filter(k=>k!=null&&k!==false));return e};
SRE.tree=key=>{
  const seen={},slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const nodes=SRE.data[key].nodes.map((n,i)=>({...n,i,map:key,kids:[]}));
  for(const n of nodes){
    if(!n.i){n.depth=0;n.path='';continue}
    const p=nodes[n.p];n.parent=p;p.kids.push(n);n.depth=p.depth+1;
    if(n.depth>1){n.k=p.k;n.side=p.side}
    let path=(p.path?p.path+'/':'')+slug(n.t);if(seen[path])path+='-'+(++seen[path]);else seen[path]=1;n.path=path}
  return nodes};
SRE.done=(()=>{
  let set=new Set();
  const load=()=>{try{set=new Set(JSON.parse(localStorage.getItem('covered'))||[])}catch(e){}};
  const key=n=>n.map+':'+n.path;load();
  addEventListener('storage',load);
  return{has:n=>set.has(key(n)),toggle:n=>{load();set.has(key(n))?set.delete(key(n)):set.add(key(n));try{localStorage.setItem('covered',JSON.stringify([...set]))}catch(e){}}}})();
SRE.url=(n,view)=>SRE.pages[n.map].file+(view==='read'?'?view=read':'')+(n.i?'#'+n.path:'');
SRE.trail=n=>{const a=[];for(let p=n.parent;p;p=p.parent)a.unshift(p);return a};
SRE.find=(lists,q)=>{
  q=q.trim().toLowerCase();if(!q)return[];
  const words=q.split(/\s+/),has=t=>words.every(w=>t.includes(w)),hits=[];
  for(const n of lists.flat()){
    if(!n.i)continue;
    const t=n.t.toLowerCase(),cmd=(n.c||[]).map(c=>c[0]).join(' ').toLowerCase();
    let s=t===q?120:t.startsWith(q)?100:t.includes(q)?80:has(t)?60:cmd.includes(q)?40:
      has([t,n.def,(n.know||[]).join(' '),n.r||'',(n.c||[]).flat().join(' ')].join(' ').toLowerCase())?20:0;
    if(s)hits.push({n,s:s-n.depth});
  }
  return hits.sort((a,b)=>b.s-a.s).slice(0,9).map(h=>h.n)};
SRE.searchBox=(input,list,lists,pick)=>{
  const h=SRE.h;let hits=[],at=0;
  const close=()=>{list.hidden=true;input.setAttribute('aria-expanded','false')};
  const mark=()=>[...list.children].forEach((li,i)=>{li.setAttribute('aria-selected',i===at);if(i===at)li.scrollIntoView({block:'nearest'})});
  const choose=n=>{close();input.value='';input.blur();pick(n)};
  const run=()=>{
    if(!input.value.trim())return close();
    hits=SRE.find(lists,input.value);at=0;list.textContent='';
    if(!hits.length)list.append(h('li',{class:'none'},'No topic matches. Try a shorter word.'));
    for(const n of hits){
      const where=SRE.trail(n).slice(1).map(p=>p.t).join(' / ');
      list.append(h('li',{class:'ln-'+n.k,role:'option',onpointerdown:e=>e.preventDefault(),onclick:()=>choose(n)},
        h('i'),h('span',null,n.t,h('small',null,(lists.length>1?SRE.pages[n.map].name+': ':'')+(where||'Category')))))}
    list.hidden=false;input.setAttribute('aria-expanded','true');mark()};
  input.addEventListener('input',run);input.addEventListener('focus',run);input.addEventListener('blur',close);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){close();input.blur();return}
    if(list.hidden||!hits.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:hits.length-1))%hits.length;mark()}
    else if(e.key==='Enter'){e.preventDefault();choose(hits[at])}});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();input.focus()}});
};
(()=>{
  const b=SRE.$('#theme'),root=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)');
  const dark=()=>root.dataset.theme?root.dataset.theme==='dark':mq.matches;
  const label=()=>b.textContent=dark()?'Light':'Dark';
  b.onclick=()=>{root.dataset.theme=dark()?'light':'dark';try{localStorage.setItem('theme',root.dataset.theme)}catch(e){}label()};
  mq.addEventListener('change',label);label();
})();
(()=>{
  const m=SRE.$('#all-maps');
  document.addEventListener('pointerdown',e=>{if(m.open&&!m.contains(e.target))m.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.open){m.open=false;m.firstElementChild.focus()}});
  addEventListener('pageshow',()=>m.open=false);
  // Keep the current page in view when the section bar is wider than a phone.
  const bar=SRE.$('.sub'),now=bar&&bar.querySelector('[aria-current]');
  if(now)bar.scrollLeft=now.offsetLeft-(bar.clientWidth-now.offsetWidth)/2;
})();
