(() => {
 const ui=window.CCUI;
 const warranty=V.service_callbacks;
 V.service_callbacks=async function(...args){
  const html=await warranty.apply(this,args);
  if(!V.service_closing||!CCProfiles.allowedTab('service','closing'))return html;
  return html+'<details><summary>Projects closing</summary>'+await V.service_closing()+'</details>';
 };
 const order={construction:['week','todo','materials','field','forms','visits','checkins','timecards','closeout','warranty','kpis','metrics','review'],service:['dispatch','todo','materials','reports','maintenance','forms','timecards','callbacks','metrics','review']};
 const labels={week:'Dispatch',dispatch:'Dispatch',todo:'To Do',materials:'Materials',field:'Field Reports',forms:'Forms',visits:'Job/Visit Reports',reports:'Visit Reports',maintenance:'Maintenance Reports',checkins:'Daily Check-ins',timecards:'Time Cards',closeout:'Closeout',warranty:'Warranty',callbacks:'Warranty',kpis:'KPIs',metrics:'Metrics',review:'Review'};
 const menu=subsOf;
 subsOf=function(area){
  const rows=menu(area);
  if(!order[area])return rows;
  return order[area].filter(k=>rows.some(([s])=>s===k)).map(k=>[k,labels[k]]);
 };
 function reviewHeader(){
  const host=view.querySelector('[data-ccview]');
  if(!host)return;
  let remaining=40;
  const decorate=()=>{
   if(!host.isConnected)return;
   const shadow=host.shadowRoot;
   if(!shadow?.querySelector('.pts-table')){
    if(--remaining)setTimeout(decorate,125);
    return;
   }
   if(shadow.querySelector('link[data-header38]'))return;
   const style=document.createElement('link');
   style.dataset.header38='';style.rel='stylesheet';
   style.href=document.querySelector('link[href*="cc-ui/core.css"]').href.replace('core.css','review.css');
   shadow.append(style);
  };
  decorate();
 }
 function cardFacts(el){
  if(el.closest('table,li,ul,ol,.cc-email-card,.chat-card24,.chat-layout26,.needs-board34,.day-calendar31')||el.matches('.dashboard-box24,.todo'))return;
  if(cur.tab==='command'&&!['incidents','today','todo','admin'].includes(sub()))return;
  if(['construction','service'].includes(cur.tab)&&!['todo','kpis','field','visits','reports','maintenance','checkins','timecards','closeout','warranty','callbacks','materials'].includes(sub()))return;
  if(!['ideas','sales','marketing','finance','permits','hr','construction','service','command','bonus'].includes(cur.tab))return;
  const nodes=[...el.querySelectorAll(':scope>.s,:scope>.pill,:scope>small')].filter(n=>
    !n.matches('[hidden],[data-x],.source31,.source-age24')&&!n.querySelector(':not(b,strong)')&&n.textContent.trim()&&n.textContent.length<=88&&
    !/^(?:description|tech notes|notes|recommendations|internal notes|what happened)\b/i.test(n.textContent.trim()));
  if(!nodes.length)return;
  const facts=nodes.flatMap(node=>node.textContent.trim().split(/\s+·\s+/).map(text=>{
   if(/^due\b/i.test(text)&&/\d{4}-\d\d-\d\d/.test(text))return ui.dueFact(text.match(/\d{4}-\d\d-\d\d/)[0]);
   const tone=/^(?:since|first seen)\b/i.test(text)?'plain':/\b(late|failed|over|overdue|past due)\b/i.test(text)?'bad':
    /\b(waiting|due soon|due today|pending)\b/i.test(text)?'amber':/\b(done|on time|good|complete|completed)\b/i.test(text)?'good':
    /\b\d{1,2}\/\d{1,2}\b|\d{4}-\d\d-\d\d/.test(text)?'info':'plain';
   return {text,tone};
  }));
  nodes[0].insertAdjacentHTML('beforebegin',ui.bubbles(facts,true));
  nodes.forEach(node=>node.remove());
 }
 function frames(){
  if(CCBoard35.frozen()){
   reviewHeader();
   view.querySelectorAll('.review-table31').forEach(t=>t.classList.add('table38'));
   return;
  }
  if(cur.tab==='marketing'){
   for(const img of view.querySelectorAll('img:not(.photo-strip31 img)')){
    if(/(?:^|[\/_-])logo[.\d_-]/i.test(img.getAttribute('src')||''))img.hidden=true;
   }
  }
  if(cur.tab==='tools'&&['hpwh','pipe','duct','plumb','weld','codes'].includes(sub()))return;
  if(['field','visits','maintenance','reports'].includes(sub())){
   for(const first of view.querySelectorAll('.field-report-current')){
    if(first.parentNode.classList.contains('grid38')||first.parentNode.classList.contains('field-grid37'))continue;
    const next=document.createElement('div');next.className='field-grid37 grid38';
    first.before(next);
    for(let el=first;el?.matches('.field-report-current');){
     const sibling=el.nextElementSibling;next.append(el);el=sibling;
    }
   }
   for(const g of view.querySelectorAll('[data-report-jump35] .seg:has(img)'))g.classList.add('photos38');
  }
  view.toggleAttribute('data-compact', ['ideas','sales','marketing','finance','permits','hr'].includes(cur.tab)||
    cur.tab==='command'&&['today','incidents','todo','admin'].includes(sub())||
    cur.tab==='bonus'&&['bonuses','commissions','managers'].includes(sub())||
    ['construction','service'].includes(cur.tab)&&['todo','materials','kpis','field','forms','visits','reports','maintenance','checkins','timecards','closeout','warranty'].includes(sub()));
  ui.opsFrames?.(view);ui.emailFrames?.(view);
  const main=view.querySelector('.drawer-main18')||view;
  for(const el of view.querySelectorAll('.board-notes35,.source31'))el.hidden=true;
  for(const t of view.querySelectorAll('table'))t.classList.add('table38');
  for(const el of view.querySelectorAll('.kpis,.stats38,.needs-summary34')){
   el.classList.add('stats38');
   const n=el.children.length;
   el.dataset.cols=n===6?'6':n<=5?String(n):n%4===0?'4':'3';
  }
  const top=main.querySelector(':scope > .stats38');
  if(top&&top!==main.firstElementChild)main.prepend(top);
  for(const el of view.querySelectorAll('article.card,.dashboard-box24,.previous-report,.cc-card')){
   el.classList.add('item38');
   if(el.matches('.kpi,.tile38'))continue;
   if(el.querySelector('.closeout-chips37'))el.classList.add('closeout38');
   if(view.hasAttribute('data-compact'))cardFacts(el);
   const p=el.parentElement;
   if(!p.classList.contains('stats38')&&p!==main&&p!==view&&p.childElementCount>1&&[...p.children].every(x=>x.matches('article.card,.cc-card,.dashboard-box24,.previous-report,.job-kpi-inline35')))p.classList.add('grid38');
   for(const text of el.querySelectorAll(':scope > p:not(:has(*)),:scope > .desc:not(:has(*))')){
    if(text.textContent.length<310)continue;
    const lines=text.textContent.split(/(?:\n+|(?<=[.!?])\s+(?=[A-Z]))/).filter(Boolean);
    const d=document.createElement('details');d.innerHTML='<summary>See more</summary>'+ui.BulletList(lines);text.replaceWith(d);
   }
  }
  for(const g of view.querySelectorAll('.grid38'))g.classList.toggle('six38',g.children.length===6);
  for(const img of view.querySelectorAll('[data-report-jump35] img'))if(img.parentElement.children.length>1&&img.parentElement.querySelectorAll(':scope > img').length>1)img.parentElement.classList.add('photos38');
  for(const b of view.querySelectorAll('button'))if(/^fix it$/i.test(b.textContent.trim()))b.textContent='Review issue';
  for(const n of view.querySelectorAll('.drawer-panel18'))n.setAttribute('aria-label',n.querySelector('h2')?.textContent||'Details');
  // Keep source records, message text, editable values and actions intact.
  const tree=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
  const diagnostic=/\b(?:source:|writer\b|agents\b|ok[: ]+(?:false|true)|not recorded|undefined|null|JSON\b)|\.json\b|[A-Z]:\\/i;
  for(let t;t=tree.nextNode();){
   if(t.parentElement.closest('.bubble24,.mailbody,[contenteditable],textarea,.cc-email-incoming'))continue;
   if(!diagnostic.test(t.data)||t.parentElement.closest('textarea,script,style,.mailbody,[contenteditable],input,option'))continue;
   t.data=t.data.replace(/(?:[A-Z]:\\|\/(?:Users|mnt)\/)[^\n,;]+/gi,'').replace(/\S*\.json\b/gi,'').replace(/\b(?:ok[: ]+(?:false|true)|not recorded|undefined|null|JSON\b|source:|writer\b|agents\b)/gi,'').replace(/[ \t]{2,}/g,' ');
  }
  for(const node of view.querySelectorAll('.item38 :is(p,li,h3):not(:has(*))')){
   if(node.closest('.mailbody,.cc-email-incoming'))continue;
   if(!/[*]{2}|^\s*\{["']/.test(node.textContent))continue;
   const raw=node.textContent.trim();
   if(raw.startsWith('{')){
    try{
     const d=JSON.parse(raw);
     const facts=[d.title,d.reason,d.description,d.nextStep].filter(v=>typeof v==='string');
     if(facts.length)node.innerHTML=ui.BulletList(facts);
    }catch{}
   }else node.innerHTML=esc(raw).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
  }
 }
 const before=render;
 render=async function(...args){
  const route=cur.tab+'/'+sub(),res=await before.apply(this,args);
  if(route===cur.tab+'/'+sub())frames();
  return res;
 };
 ui.frames=frames;
})();
