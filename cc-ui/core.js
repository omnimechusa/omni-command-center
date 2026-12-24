(() => {
 const e=v=>esc(String(v??'')),join=v=>Array.isArray(v)?v.join(''):v||'';
 const wrap=(cls,html)=>'<div class="'+cls+'">'+join(html)+'</div>';
 function dueFact(value,today=todayYMD()){
  const day=String(value||'').slice(0,10),at=Date.parse(day+'T12:00Z');
  if(!Number.isFinite(at))return {text:'No due date',tone:'plain'};
  const days=(at-Date.parse(today+'T12:00Z'))/86400000;
  return {text:'Due '+shortDate(day),tone:days<0?'bad':days===0?'amber':days<=7?'soon':'good'};
 }
 const dates=new Map();
 function shortDate(day,year=false){
  const at=new Date(String(day).slice(0,10)+'T12:00Z');
  if(!Number.isFinite(+at))return '';
  const includeYear=year||at.getUTCFullYear()!==Number(todayYMD().slice(0,4));
  const key=String(day).slice(0,10)+includeYear;
  if(!dates.has(key))dates.set(key,at.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'numeric',day:'numeric',...(includeYear?{year:'2-digit'}:{})}).replace(',',''));
  return dates.get(key);
 }
 function displayDates(text){
  return String(text).replace(/(?:\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+)?\b(20\d\d-\d\d-\d\d)(?=T|\b)/g,(full,date)=>shortDate(date)||full);
 }
 function bubbles(facts,ordered=false){
  const visible=facts.filter(f=>f?.text).flatMap(f=>String(f.text).split(/\s*(?:\u00c2\u00b7|\u00b7)\s*/).filter(Boolean).map(text=>({...f,text})));
  if(!visible.length)return '';
  return '<span class="facts44">'+visible.sort((a,b)=>ordered?0:({bad:0,good:1}[a.tone]??2)-({bad:0,good:1}[b.tone]??2)).map(f=>'<span class="fact44" data-tone="'+e((!f.tone||f.tone==='info')&&/^(?:failed|overdue)\b/i.test(f.text)?'bad':f.tone||'info')+'">'+e(String(f.text).replace(/\b\d{4}-\d{2}-\d{2}\b(?!T)/g,d=>shortDate(d)||d))+'</span>').join('')+'</span>';
 }
 function fitFacts(el){
  if(el.closest('.manager-person,.commissions44,[data-form-job],.todo-actions37,[data-cycle],.material-item,.needs-board34'))return;
  if(!el.isConnected||!(el.clientWidth||el.querySelector(':scope>.fact44')?.offsetWidth)||el.closest('details:not([open])'))return;
  const limit=44;
  for(const n of [...el.querySelectorAll(':scope>.fact44')]){
   if(n.offsetHeight<=limit)continue;
   let rest=n.textContent.split(/\s+/),current=n;
   while(rest.length>1&&current.offsetHeight>limit){
    let lo=1,hi=rest.length;
    while(lo+1<hi){
     const mid=(lo+hi)>>1;current.textContent=rest.slice(0,mid).join(' ');
     if(current.offsetHeight>limit)hi=mid;else lo=mid;
    }
    current.textContent=rest.splice(0,lo).join(' ');
    const next=n.cloneNode(false);next.textContent=rest.join(' ');current.after(next);current=next;
   }
  }
 }
 if(typeof ResizeObserver!=='undefined'&&typeof document!=='undefined'){
  const observer=new ResizeObserver(rows=>rows.forEach(r=>fitFacts(r.target)));
  document.addEventListener('toggle',e=>{
   if(e.target.open)e.target.querySelectorAll('.facts44').forEach(fitFacts);
  },true);
  new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1){
   if(n.matches('.facts44'))observer.observe(n);
   n.querySelectorAll('.facts44').forEach(node=>observer.observe(node));
  }}).observe(document.documentElement,{subtree:true,childList:true});
 }
 function StatTile(value,label){return '<div class="tile38"><strong>'+e(value)+'</strong><small>'+e(label)+'</small></div>'}
 function ItemCard({title,job,status,description,body,actions,tone,stats,bubbles:extra}){
  return '<article class="card item38" data-tone="'+e(tone||'')+'"><h3>'+(job?'<span class="job38">'+e(job)+'</span> ':'')+e(title)+(status?bubbles([{text:status,tone:/blocked|late|overdue|problem|failed|missing/i.test(status)?'bad':/ready|complete|paid|met|done/i.test(status)?'good':'info'}]):'')+'</h3>'+(description?'<p>'+e(description)+'</p>':'')+join(stats)+join(body)+join(extra)+(actions?wrap('actions38',actions):'')+'</article>';
 }

 // One presentation owner for all card kinds. Move existing nodes so inputs and listeners survive.
 const cardSelector='.card:not(.kpi),.previous-report,.cc-card,.cc-email-card,.chat-card24,.manager-person,[data-form-job],.material-item,.needs-board34 article,.todo:has(.todo-actions37),.frame39';
 const photoSelector='.photo-box53,[data-visit-photos27],[data-report-key27]:not(article),.photos38,.photo-strip31';
 const proseSelector='.mailbody,.cc-email-incoming,.cc-email-fields,[contenteditable],textarea,input,select,.bubble24,[data-history48]';
 function PhotoBox(html,empty='No photos'){
  return '<div class="photo-box53" tabindex="0" role="region" aria-label="Report photos">'+(html?join(html):'<div class="photo-empty53">'+e(empty)+'</div>')+'</div>';
 }
 function factTone(text){return /\b(?:overdue|failed|late|blocked)\b/i.test(text)?'bad':/\b(?:delay|issue|pending|waiting)\b/i.test(text)?'amber':'plain'}
 function bubbleFacts(root){
  for(const n of [...root.querySelectorAll('.s,small,.pill,.tag39,.source-age24,.source-age27,.kv,.fact')]){
   if(!n.closest(cardSelector+',.card-dialog53'))continue;
   if(n.closest(proseSelector+',.facts44,.note54,summary,table,button,a,.card-title53')||n.querySelector('button,a,input,textarea,select,details,.facts44')||(n.textContent.length>240&&!/[\u00b7]/.test(n.textContent)))continue;
   const text=n.textContent.trim();if(!text)continue;
   n.innerHTML=bubbles(text.split(/\s*(?:\u00b7|\u00c2\u00b7)\s*/).filter(Boolean).map(text=>({text,tone:factTone(text)})),true);
   n.classList.add('card-fact-source53');
  }
  for(const n of root.querySelectorAll('b,strong,h4')){
   if(!n.closest(cardSelector+',.card-dialog53'))continue;
   if(n.closest(proseSelector+',.facts44,.card-title53,table,summary'))continue;
   const text=n.textContent.trim().replace(/:\s*$/,'');
   if(!/^(?:Work completed|Delays?\s*\/\s*issues|Materials|Safety|Next steps|Visit description|Tech description|Tech notes|Recommendations|Internal notes)$/i.test(text))continue;
   n.innerHTML=bubbles([{text:n.textContent,tone:/safety/i.test(text)?'bad':/delay|issue/i.test(text)?'amber':'plain'}],true);
   n.classList.add('note-label53');
  }
 }
 function noteSections(notes){
  for(const line of notes.querySelectorAll('.p,p,.desc')){
   if(line.childElementCount||line.closest(proseSelector))continue;
   const text=line.textContent,pattern=/^(Work completed|Delays?\s*\/\s*issues|Materials|Safety|Next steps)[ \t]*(?::[ \t]*|(?=\n|$))/gim;
   if(!pattern.test(text))continue;pattern.lastIndex=0;
   const box=document.createElement('div');let offset=0;
   for(const match of text.matchAll(pattern)){
    box.append(text.slice(offset,match.index));
    const label=document.createElement('div');label.className='note-label53';
    label.innerHTML=bubbles([{text:match[0],tone:/safety/i.test(match[1])?'bad':/delay|issue/i.test(match[1])?'amber':'plain'}],true);box.append(label);
    offset=match.index+match[0].length;
   }
   box.append(text.slice(offset));line.replaceChildren(...box.childNodes);
  }
 }
 let activeDialog=null;
 function restoreCardDialog(){
  if(!activeDialog)return;
  const {moves,focus,scroll}=activeDialog;activeDialog=null;
  for(const [node,mark] of moves){mark.replaceWith(node)}
  if(focus?.isConnected)focus.focus({preventScroll:true});
  window.scrollTo?.({top:scroll,behavior:'instant'});
 }
 function cardDialog(title,nodes,focus){
  restoreCardDialog();
  const moves=nodes.map(node=>{const mark=document.createComment('card dialog return');node.before(mark);return [node,mark]});
  const scroll=window.scrollY;
  sheet('<section class="card-dialog53" role="dialog" aria-modal="true" aria-label="'+e(title)+'"><h2>'+e(title)+'</h2><div data-card-dialog-body></div><button type="button" class="btn" data-card-close53>Close</button></section>');
  const body=document.querySelector('[data-card-dialog-body]');
  if(!body){for(const [node,mark]of moves)mark.replaceWith(node);return}
  activeDialog={moves,focus,scroll};body.append(...nodes);
  body.querySelectorAll('[data-field-thumb]').forEach(img=>{if(typeof fieldObserver1204!=='undefined')fieldObserver1204.observe(img)});
  document.querySelector('[data-card-close53]').onclick=()=>{restoreCardDialog();document.getElementById('sheet').hidden=true};
  document.querySelector('[data-card-close53]').focus({preventScroll:true});
 }
 function openCardFold(fold){
  const summary=fold.querySelector(':scope>summary');
  fold.open=false;
  cardDialog(summary?.textContent||'Details',[...fold.childNodes].filter(n=>n!==summary),summary);
 }
 // R54: every line of text on a card except its title is an outlined, color-matched bubble.
 function noteTone(text){
  if(/^\s*(?:approve fix|fix it|recommended fix|no items|nothing (?:late|open|due|waiting)|all clear)\b/i.test(text))return 'good';
  if(/\b(?:overdue|failed|failure|late|(?<!-)blocked|missed|never reported|did not|expired|denied|rejected|unsafe|injury|lost)\b/i.test(text))return 'bad';
  if(/\b(?:delay\w*|issue|pending|waiting|awaiting|still in use|not checked|not pulled|could not|needs?|not ordered|due today|unknown|missing|no answer)\b/i.test(text))return 'amber';
  if(/\b(?:approve fix|fixed|complete[d]?|done|passed|clean|on track|paid|good|resolved|verified|met)\b/i.test(text))return 'good';
  if(/\b(?:source|updated|checked|refreshed|first seen|last)\b/i.test(text))return 'info';
  return 'area';
 }
 const noteSkip=proseSelector+',table,canvas,svg,.facts44,.note-label53,.note54,button,a.btn,.btn,.acts,.actions38,label,output,.photo-box53,.photo-empty53,.card-title53,.needs-title,summary,script,style,template,[data-followup-signature31],.v,.t,.pill,.tag39,.fact,.badge,strong:only-child,h2,h3,h4';
 const noteBlock='p,div,li,ul,ol,section,article,details,table,dl,dt,dd,blockquote,pre,h2,h3,h4,h5,figure';
 function noteBubbles(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),blocks=new Set();
  while(walker.nextNode()){
   const text=walker.currentNode;if(!text.textContent.trim()||!/[\p{L}\p{N}]/u.test(text.textContent))continue;
   const at=text.parentElement;if(at.closest(noteSkip)&&root.contains(at.closest(noteSkip))&&at.closest(noteSkip)!==root)continue;
   let block=at;while(block!==root&&!block.matches(noteBlock))block=block.parentElement;
   if(block===root||block.querySelector(noteBlock+',button,input,select,textarea,.facts44,table,img')){
    // Loose words beside other blocks or controls get a bubble of their own.
    let run=text;while(run.parentElement!==block)run=run.parentElement;
    if(run.nodeType===1&&run.matches(noteSkip))continue;
    const span=document.createElement('span');run.before(span);span.append(run);blocks.add(span);
    while(span.nextSibling&&(span.nextSibling.nodeType===3||span.nextSibling.nodeType===1&&span.nextSibling.matches('b,strong,i,em,span:not(.facts44),a:not(.btn),small')&&!span.nextSibling.querySelector('button,.facts44'))){span.append(span.nextSibling);}
   }else blocks.add(block);
  }
  for(const block of blocks){if(block.closest('.note54')||block.querySelector('.note54,.fact44,.pill,.v'))continue;block.classList.add('note54');if(!block.dataset.tone)block.dataset.tone=noteTone(block.textContent);}
 }
 // Cards in one group share the height of the tallest one. Long notes scroll, so the tallest stays reasonable.
 function sizeCards(root){
  const groups=new Map();
  for(const card of [...root.querySelectorAll('.card-frame53,.dashboard-scroll24>article')].filter(card=>card.offsetWidth)){const g=groups.get(card.parentElement)||[];g.push(card);groups.set(card.parentElement,g);}
  for(const cards of groups.values())for(const card of cards)card.style.removeProperty('--card-height53');
  root.querySelectorAll('.card-facts53 .facts44').forEach(fitFacts);
  const sized=[...groups.values()].map(cards=>[cards,Math.ceil(Math.max(...cards.map(c=>c.getBoundingClientRect().height)))]);
  for(const [cards,height]of sized)for(const card of cards){card.style.setProperty('--card-height53',height+'px');}
  // Read every card first, then write. One write between reads makes the browser lay the page out again for each card.
  const more=[...root.querySelectorAll('.card-frame53 .card-more53')].map(button=>{const card=button.closest('.card-frame53'),notes=card.querySelector('.card-notes53'),facts=card.querySelector('.card-facts53');return [button,!(notes.scrollHeight>notes.clientHeight+2||facts.scrollHeight>facts.clientHeight+2)]});
  for(const [button,hide]of more)if(button.hidden!==hide)button.hidden=hide;
 }
 // One photo box per card, holding every photo, even when some arrive after the card is drawn.
 function syncPhotos(card){
  const boxes=[...card.querySelectorAll('.photo-box53')].filter(b=>!ownFold(b,card)&&!b.closest('.card-dialog53'));if(!boxes.length)return;
  const count=b=>b.querySelectorAll('img').length,main=boxes.reduce((a,b)=>count(b)>count(a)?b:a);
  let region=card.querySelector('.card-photos53');
  if(!region){region=document.createElement('div');region.className='card-photos53';card.insertBefore(region,card.querySelector('.card-footer53'));}
  const notes=card.querySelector('.card-notes53');
  for(const box of boxes)if(box!==main){const paths=new Set([...main.querySelectorAll('[data-path]')].map(n=>n.dataset.path));for(const n of [...box.children])if(n.matches('button,img')&&!(n.dataset.path&&paths.has(n.dataset.path)))main.append(n);box.hidden=true;notes?.append(box);}
  if(!region.contains(main))region.prepend(main);
  main.hidden=false;
 }
 let sizing=0;function queueSize(root){cancelAnimationFrame(sizing);sizing=requestAnimationFrame(()=>{if(root.isConnected)sizeCards(root)});}
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('resize',()=>{const v=document.getElementById('view');if(v)queueSize(v)});
 // A page can sit inside its own open fold. Only a fold inside the card counts.
 const ownFold=(n,card)=>{const d=n.closest('details');return !!d&&d!==card&&card.contains(d)};
 function CardFrame(card,kind='standard'){
  if(card.classList.contains('card-frame53'))return card;
  if(card.tagName==='DETAILS')card.open=true;
  card.classList.add('card-frame53');card.dataset.cardKind53=kind;
  const title=card.querySelector(':scope>h2,:scope>h3,:scope>h4,:scope>.t,:scope>b,:scope>strong,:scope>.needs-title,:scope>.row .t,:scope>.row>h3,:scope>.row>b,:scope>.grow>.t,:scope>.chat-heading24,:scope>.title39,:scope>summary');
  const head=document.createElement('div');head.className='card-title53';head.tabIndex=0;head.setAttribute('role','button');
  head.title=title?.textContent.trim()||'Untitled';head.setAttribute('aria-label',head.title);
  if(title)head.append(title);else head.hidden=true;
  // Status/job chips belong in the fixed facts region rather than a clamped title.
  const facts=document.createElement('div');facts.className='card-facts53';facts.tabIndex=0;facts.setAttribute('aria-label','Card facts');
  for(const n of [...head.querySelectorAll('.facts44,.pill,.job39,.job38,small,.manager-score')]){
   if(!n.matches('.facts44')&&!n.closest('.facts44'))n.innerHTML=bubbles([{text:n.textContent,tone:'plain'}],true);
   if(!n.parentElement.closest('.facts44'))facts.append(n);
  }
  bubbleFacts(card);
  for(const n of [...card.querySelectorAll('.facts44,.card-fact-source53')]){
   if(!n.closest(cardSelector+',.card-dialog53'))continue;
   if(n.closest(proseSelector+',table,.note-label53')||ownFold(n,card)||n.parentElement.closest('.card-fact-source53')||n.closest(cardSelector)!==card)continue;
   facts.append(n);
  }
  for(const n of [...facts.querySelectorAll('.pill,.job39,.job38')])if(!n.closest('.facts44'))n.innerHTML=bubbles([{text:n.textContent,tone:factTone(n.textContent)}],true);
  const photos=document.createElement('div');photos.className='card-photos53';
  for(const n of [...card.querySelectorAll(photoSelector)]){
   if(ownFold(n,card)||n.closest(cardSelector)!==card||(n.parentElement.closest(photoSelector)&&card.contains(n.parentElement.closest(photoSelector))))continue;
   photos.append(n);
  }
  if(['report','photo'].includes(kind)&&!photos.childNodes.length)photos.innerHTML=PhotoBox('','Photos not pulled yet');
  const foot=document.createElement('footer');foot.className='card-footer53';
  for(const n of [...card.querySelectorAll(':scope>.acts,:scope>.actions38,:scope>.footer39,:scope>details,:scope>button,:scope>a.btn')])foot.append(n);
  const notes=document.createElement('div');notes.className='card-notes53';notes.tabIndex=0;notes.setAttribute('aria-label','Card notes');
  notes.append(...card.childNodes);noteSections(notes);
  // A sentence reads better as a note than as a pill.
  for(const n of [...facts.querySelectorAll('.fact44')].reverse())if(n.textContent.length>160){const line=document.createElement('div');line.textContent=n.textContent;if(n.dataset.tone!=='plain')line.dataset.tone=n.dataset.tone;n.remove();notes.prepend(line);}
  noteBubbles(notes);
  const more=document.createElement('button');more.type='button';more.className='btn card-more53';more.textContent='See more';
  more.onclick=()=>cardDialog(head.title,[...notes.childNodes],more);
  foot.prepend(more);
  card.append(head,facts,notes,...(photos.childNodes.length?[photos]:[]),foot);
  // Two owners can each add the same action row. Keep the first.
  const rows=[...foot.querySelectorAll('.acts,.footer39,.actions38')].map(n=>[n,[...n.querySelectorAll('[data-x]')].map(b=>b.dataset.x+'|'+(b.dataset.action||'')).sort().join()]);
  rows.forEach(([n,key],i)=>{if(key.split(',').length>2&&rows.slice(0,i).some(([m,k])=>k===key&&!m.contains(n)))n.hidden=true});
  head.onclick=event=>{if(event.target.closest('a,button,input,textarea,select'))return;cardDialog('Full title',[document.createTextNode(head.title)],head)};
  head.onkeydown=event=>{if(event.target===head&&(event.key==='Enter'||event.key===' ')){event.preventDefault();head.click()}};
  for(const fold of card.querySelectorAll('details')){
   if(fold.closest(proseSelector)||fold.closest(cardSelector)!==card)continue;
   fold.dataset.cardFold53='';fold.open=false;
  }
  return card;
 }
 const watchedFrames=new WeakMap();
 function frameCards(root,kind='standard'){
  if(!watchedFrames.has(root)&&typeof MutationObserver!=='undefined'){
   const state={kind,pending:false};watchedFrames.set(root,state);
   new MutationObserver(records=>{
    if(state.pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.closest('.card-frame53')?!n.closest('.card-photos53')&&!n.closest('[hidden]')&&(n.matches('.photo-box53')||n.querySelector('.photo-box53')):n.matches(cardSelector)||n.querySelector(cardSelector)))))return;
    // Runs before the next paint, so plain cards never flash on screen.
    state.pending=true;try{if(root.isConnected)frameCards(root,state.kind)}finally{queueMicrotask(()=>{state.pending=false})}
   }).observe(root,{childList:true,subtree:true});
  }
  if(watchedFrames.has(root))watchedFrames.get(root).kind=kind;
  bubbleFacts(root);
  const photoGroups=new Map(),hasPhotos=group=>{if(!photoGroups.has(group))photoGroups.set(group,[...group.children].some(n=>n.matches(cardSelector)&&n.querySelector(photoSelector)));return photoGroups.get(group)};
  for(const card of root.querySelectorAll(cardSelector)){
   if(card.matches('.kpi,.tile38,.stats38>*'))continue;
   if(card.closest('table,.day-calendar31,.stats38,[data-ccview],#native-tool,.cc-email-incoming,.dashboard-scroll24,.todo,.material-item')||card.querySelector(':scope>template[data-visit-body]'))continue;
   if(card.parentElement.closest('.card-frame53')||card.querySelector('.card-frame53'))continue;
   if(card.matches('details')&&card.querySelector('.card,.cc-email-card'))continue;
   // Container sections and charts are not item cards.
   if(card.matches('.dashboard-box24,.chart34,.chart-card,[data-chart]')||card.querySelector(':scope>canvas,:scope>.grid38'))continue;
   const sectionHasPhotos=hasPhotos(card.parentElement);
   CardFrame(card,card.matches('.cc-email-card')?'email':card.matches('.chat-card24')?'conversation':kind==='standard'&&sectionHasPhotos?'photo':kind);
  }
  for(const n of root.querySelectorAll('[data-command-task]>b:first-child'))n.classList.add('needs-title');
  for(const n of root.querySelectorAll('.dashboard-scroll24,.todo'))noteBubbles(n);
  for(const n of root.querySelectorAll(':is(.kpi,.tile38) :is(.l,small)'))if(n.textContent.trim()&&!n.closest('.note54')&&!n.querySelector('.v,.fact44,button')){n.classList.add('note54');n.dataset.tone=noteTone(n.textContent);}
  for(const card of root.querySelectorAll('.card-frame53'))syncPhotos(card);
  sizeCards(root);
 }
 if(typeof document!=='undefined'){
  document.addEventListener('click',event=>{
   const summary=event.target.closest?.('details[data-card-fold53]>summary');
   if(!summary||summary.closest('.card-dialog53'))return;
   event.preventDefault();event.stopImmediatePropagation();openCardFold(summary.parentElement);
  },true);
  document.addEventListener('toggle',event=>{
   const fold=event.target;if(fold.matches?.('details[data-card-fold53][open]')&&!fold.closest('.card-dialog53'))openCardFold(fold);
  },true);
  const modal=document.getElementById('sheet');
  if(modal)new MutationObserver(()=>{if(modal.hidden)restoreCardDialog()}).observe(modal,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activeDialog){restoreCardDialog();if(modal)modal.hidden=true}});
 }

 function DataTable(headers,rows){
  return wrap('scroll38','<table class="table38" data-keep-table31><thead><tr>'+headers.map(t=>'<th scope="col">'+e(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((c,i)=>'<td data-label="'+e(headers[i])+'">'+(c??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
 }
 const BulletList=lines=>'<ul class="bullets38">'+lines.filter(Boolean).map(line=>'<li>'+e(line).replace(/^([^:]{1,36}:)/,'<b>$1</b>')+'</li>').join('')+'</ul>';
 const DayAccordion=(days,today)=>days.map(({date,label,body},i)=>'<details class="day38"'+((days.some(d=>d.date===today)?date===today:i===0)?' open':'')+'><summary>'+e(label||date)+'</summary>'+body+'</details>').join('');
 const PhotoStrip=(html,empty)=>PhotoBox(join(html),empty||'Photos not pulled yet');
 const FixIt=(reason,actions)=>wrap('fix38',e(reason)+join(actions));
 const fyi=/\b(?:pto (?:notice|approved|notification)|(?:vacation|time off) (?:approved|notice)|proposal (?:was |has been )?sent|password (?:was |has been )?(?:changed|updated)|newsletter|weekly digest|out of office)\b/i;
 function actionable(m){return !fyi.test(m.subject||m.t||'')&&!/\bunsubscribe\b/i.test(m.bodyPreview||'')}
 window.CCUI={syncPhotos,CardFrame,noteBubbles,sizeCards,frameCards,PhotoBox,bubbleFacts,cardDialog,displayDates,bubbles,dueFact,shortDate,ItemCard,JobCard:ItemCard,StatTile,Grid:h=>wrap('grid38',h),Stats:h=>wrap('stats38',h),BulletList,DayAccordion,DataTable,PhotoStrip,FixIt,actionable};
})();
