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
  return '<span class="facts44">'+visible.sort((a,b)=>ordered?0:({bad:0,good:1}[a.tone]??2)-({bad:0,good:1}[b.tone]??2)).map(f=>'<span class="fact44" data-header55="'+e(f.header||'')+'"'+(f.date?' data-date55="'+e(f.date)+'"':'')+' data-tone="'+e((!f.tone||f.tone==='info')&&/^(?:failed|overdue)\b/i.test(f.text)?'bad':f.tone||factTone(f.text))+'">'+e(String(f.text).replace(/\b\d{4}-\d{2}-\d{2}\b(?!T)/g,d=>shortDate(d)||d))+'</span>').join('')+'</span>';
 }
 // Facts wrap naturally; measuring and splitting individual pills caused repeated layout.
 function fitFacts(){}
 function headerFacts(values={}){
  const fields=['date','person','customer','department'];
  const text=value=>value&&typeof value==='object'?value.name||value.displayName||value.label||value.customerName||'':String(value??'');
  return '<span class="header-facts55">'+fields.map(kind=>{const raw=values[kind],value=Array.isArray(raw)?raw.map(text).filter(Boolean).join(', '):text(raw);return value?'<span class="fact44" data-header55="'+kind+'"'+(kind==='date'?' data-date55="'+e(value.slice(0,10))+'"':'')+' data-tone="'+(kind==='date'?'info':'plain')+'">'+e(kind==='date'?shortDate(value)||value:value)+'</span>':'';}).join('')+'</span>';
 }
 function StatTile(value,label){return '<div class="tile38"><strong>'+e(value)+'</strong><small>'+e(label)+'</small></div>'}
 function ItemCard({title,job,status,description,body,actions,tone,stats,bubbles:extra,date,person,customer,department}){
  return '<article class="card item38" data-tone="'+e(tone||'')+'"><h3>'+(job?'<span class="job38">'+e(job)+'</span> ':'')+e(title)+(status?bubbles([{text:status,tone:/blocked|late|overdue|problem|failed|missing/i.test(status)?'bad':/ready|complete|paid|met|done/i.test(status)?'good':'info'}]):'')+'</h3>'+headerFacts({date,person,customer,department})+(description?'<p>'+e(description)+'</p>':'')+join(stats)+join(body)+join(extra)+(actions?wrap('actions38',actions):'')+'</article>';
 }

 // One presentation owner for all card kinds. Move existing nodes so inputs and listeners survive.
 const cardSelector='.card:not(.kpi),.previous-report,.cc-card,.cc-email-card,.chat-card24,.manager-person,[data-form-job],.material-item,.needs-board34 article,.todo:has(.todo-actions37),.frame39';
 const photoSelector='.photo-box53,[data-visit-photos27],[data-report-key27]:not(article),.photos38,.photo-strip31';
 const proseSelector='.mailbody,.cc-email-incoming,.cc-email-fields,[contenteditable],textarea,input,select,.bubble24,[data-history48]';
 function PhotoBox(html,empty='No photos'){
  return '<div class="photo-box53" tabindex="0" role="region" aria-label="Report photos">'+(html?join(html):'<div class="photo-empty53">'+e(empty)+'</div>')+'</div>';
 }
 function factTone(text){return /\b(?:overdue|failed|late|blocked)\b/i.test(text)?'bad':/\b(?:due|delay|issue|pending|waiting)\b/i.test(text)?'amber':/\b(?:done|complete|completed|on track|paid|passed)\b/i.test(text)?'good':/\b(?:source|updated|refreshed|checked|Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|\b20\d\d-\d\d-\d\d\b/i.test(text)?'info':'plain'}
 function bubbleFacts(root){
  for(const n of [...root.querySelectorAll('.s,small,.pill,.tag39,.source-age24,.source-age27,.kv,.fact,.amt')]){
   if(!n.closest(cardSelector+',.card-dialog53')||n.closest('.stats38,.kpis'))continue;
   if(n.closest(proseSelector+',.facts44,.note54,summary,table,button,a,.card-title53')||n.querySelector('button,a,input,textarea,select,details,.facts44,.header-facts55')||(n.textContent.length>240&&!/[\u00b7]/.test(n.textContent)))continue;
   const text=n.textContent.trim();if(!text)continue;
   const label=n.querySelector(':scope>b,:scope>strong')?.textContent.trim().toLowerCase().replace(/:$/,'');
   const header=({date:'date',sent:'date',received:'date',author:'person',technician:'person',by:'person',customer:'customer',department:'department'})[label];
   n.innerHTML=bubbles(text.split(/\s*(?:\u00b7|\u00c2\u00b7)\s*/).filter(Boolean).map(text=>({text,tone:factTone(text),header,date:header==='date'?text.match(/\b20\d\d-\d\d-\d\d\b/)?.[0]:undefined})),true);
   n.classList.add('card-fact-source53');
  }
 }
 function noteSections(notes){for(const n of notes.querySelectorAll('b,strong,h4'))if(/^(?:Work completed|Delays?\s*\/\s*issues|Materials|Safety|Next steps|Visit description|Tech description|Tech notes|Recommendations|Internal notes)[:\s]*$/i.test(n.textContent))n.classList.add('note-heading55');}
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
  activeDialog={moves,focus,scroll};body.append(...nodes);folds(body);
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
 const noteSkip=proseSelector+',.call-spoken60,[data-source-details60],table,canvas,svg,.facts44,.note-label53,.note54,button,a.btn,.btn,.acts,.actions38,label,output,.photo-box53,.photo-empty53,.card-title53,.needs-title,summary,script,style,template,[data-followup-signature31],.v,.t,.pill,.tag39,.fact,.badge,strong:only-child,h2,h3,h4';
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
 // Shared row heights are minimums: late content and opened folds must grow the grid row.
 function sizeCards(root){
  const cards=[...root.querySelectorAll('.card-frame53')].filter(c=>c.offsetWidth);
  for(const c of cards){c.style.removeProperty('--card-height53');c.classList.remove('card-stacked55');}
  const groups=new Map();
  // Read the complete batch before writing heights.
  for(const card of cards){const r=card.getBoundingClientRect(),parent=card.parentElement;let rows=groups.get(parent);if(!rows)groups.set(parent,rows=new Map());const y=Math.round(r.top);if(!rows.has(y))rows.set(y,[]);rows.get(y).push([card,r.height]);}
  for(const rows of groups.values())for(const row of rows.values()){
   if(row.length===1)row[0][0].classList.add('card-stacked55');
   else {const height=Math.ceil(Math.max(...row.map(([,h])=>h)));for(const [card]of row)card.style.setProperty('--card-height53',height+'px');}
  }
  for(const button of root.querySelectorAll('.card-more53'))button.hidden=true;
 }
 // One photo box per card, holding every photo, even when some arrive after the card is drawn.
 function syncPhotos(card){
  if(['report','photo'].includes(card.dataset.cardKind53)){
   const notes=card.querySelector(':scope>.card-notes53');
   const loose=[...(notes?.querySelectorAll('img')||[])].filter(n=>!n.closest('.photo-box53')&&n.closest(cardSelector)===card&&!ownFold(n,card));
   if(loose.length){let box=card.querySelector(':scope>.card-photos53 .photo-box53');if(!box){box=document.createElement('div');box.className='photo-box53';box.setAttribute('aria-label','Report photos');box.tabIndex=0;notes.append(box);}for(const img of loose)box.append(img.closest('button,a')||img);}
  }
  const boxes=[...card.querySelectorAll('.photo-box53')].filter(b=>!ownFold(b,card)&&b.closest(cardSelector)===card&&!b.closest('.card-dialog53'));if(!boxes.length)return;
  const count=b=>b.querySelectorAll('img').length,main=boxes.reduce((a,b)=>count(b)>count(a)?b:a);
  let region=card.querySelector(':scope>.card-photos53');
  if(!region){region=document.createElement('div');region.className='card-photos53';card.insertBefore(region,card.querySelector(':scope>.card-footer53'));}
  const notes=card.querySelector(':scope>.card-notes53');
  for(const box of boxes)if(box!==main){const paths=new Set([...main.querySelectorAll('[data-path]')].map(n=>n.dataset.path));for(const n of [...box.children]){const path=n.dataset.path||n.querySelector('[data-path]')?.dataset.path;if(!n.matches('.photo-empty53')&&!(path&&paths.has(path))){main.append(n);if(path)paths.add(path);}}box.replaceWith(document.createComment('Photos consolidated in photo box'));}
  if(!region.contains(main))region.prepend(main);
  if(count(main))for(const empty of main.querySelectorAll(':scope>.photo-empty53'))empty.remove();
  main.hidden=false;
  const facts=card.querySelector(':scope>.card-facts53'),counts=facts?[...facts.querySelectorAll('.fact44')].filter(n=>/^\d+ photos?$/.test(n.textContent.trim())):[];
  if(counts.length){counts[0].textContent=count(main)+' photos';for(const extra of counts.slice(1))extra.remove();}
  else if(facts)facts.insertAdjacentHTML('beforeend',bubbles([{text:count(main)+' photos',tone:'plain'}]));
 }
 let sizing=0;function queueSize(root){cancelAnimationFrame(sizing);sizing=requestAnimationFrame(()=>{if(root.isConnected)sizeCards(root)});}
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('resize',()=>{const v=document.getElementById('view');if(v){balanceCards(v);queueSize(v)}});
 // A page can sit inside its own open fold. Only a fold inside the card counts.
 const ownFold=(n,card)=>{const d=n.closest('details');return !!d&&d!==card&&card.contains(d)};
 function CardFrame(card,kind='standard'){
  if(card.classList.contains('card-frame53'))return card;
  if(card.tagName==='DETAILS')card.open=true;
  card.classList.add('card-frame53');card.dataset.cardKind53=kind;if(card.querySelector('textarea'))card.classList.add('typing61');
  const title=card.querySelector(':scope>h2,:scope>h3,:scope>h4,:scope>.t,:scope>b,:scope>strong,:scope>.needs-title,:scope>.row .t,:scope>.row>h3,:scope>.row>b,:scope>.grow>.t,:scope>.chat-heading24,:scope>.title39,:scope>summary');
  const head=document.createElement('div');head.className='card-title53';head.tabIndex=0;head.setAttribute('role','button');
  head.title=title?.textContent.trim()||'Untitled';head.setAttribute('aria-label',head.title);
  if(title)head.append(title);else head.hidden=true;
  // Status/job chips belong in the fixed facts region rather than a clamped title.
  const facts=document.createElement('div');facts.className='card-facts53';facts.tabIndex=0;facts.setAttribute('aria-label','Card facts');
  for(const n of [...head.querySelectorAll('.facts44,.pill,small,.manager-score')]){
   if(n.closest('button,a.btn'))continue;
   if(!n.matches('.facts44')&&!n.closest('.facts44'))n.innerHTML=bubbles([{text:n.textContent,tone:'plain'}],true);
   if(!n.parentElement.closest('.facts44'))facts.append(n);
  }
  bubbleFacts(card);
  for(const n of [...card.querySelectorAll('.facts44,.card-fact-source53')]){
   if(!n.closest(cardSelector+',.card-dialog53')||n.closest('.stats38,.kpis'))continue;
   if(n.closest(proseSelector+',table,.note-label53,button,a.btn')||ownFold(n,card)||n.parentElement.closest('.card-fact-source53')||n.closest(cardSelector)!==card)continue;
   facts.append(n);
  }
  for(const n of [...facts.querySelectorAll('.pill,.job39,.job38')])if(!n.closest('.facts44'))n.innerHTML=bubbles([{text:n.textContent,tone:factTone(n.textContent)}],true);
  for(const n of [...card.querySelectorAll('a.fact44')])if(!n.closest(proseSelector)&&!ownFold(n,card)&&n.closest(cardSelector)===card)facts.append(n);
  const photos=document.createElement('div');photos.className='card-photos53';
  for(const n of [...card.querySelectorAll(photoSelector)]){
   if(ownFold(n,card)||n.closest(cardSelector)!==card||(n.parentElement.closest(photoSelector)&&card.contains(n.parentElement.closest(photoSelector))))continue;
   photos.append(n);
  }
  if(['report','photo'].includes(kind)&&!photos.childNodes.length)photos.innerHTML=PhotoBox('','Photos not pulled yet');
  const foot=document.createElement('footer');foot.className='card-footer53';
  for(const n of [...card.querySelectorAll('.acts,.actions38,.footer39,button,a.btn')]){if(!card.contains(n)||ownFold(n,card)||n.closest(proseSelector)||n.closest('.photo-box53')||n.closest(cardSelector)!==card)continue;foot.append(n);}
  const notes=document.createElement('div');notes.className='card-notes53';notes.tabIndex=0;notes.setAttribute('aria-label','Card notes');
  notes.append(...card.childNodes);noteSections(notes);
  // A sentence reads better as a note than as a pill.
  for(const n of [...facts.querySelectorAll('.fact44')].reverse())if(n.textContent.length>160){const line=document.createElement('div');line.textContent=n.textContent;if(n.dataset.tone!=='plain')line.dataset.tone=n.dataset.tone;n.remove();notes.prepend(line);}
  // R60 restores the shared bubble rule on Needs You, call, source and result cards.
  if(card.closest('.needs-board34,#action-results31')||card.matches('.daily-call52,.source-batch60,.result31'))noteBubbles(notes);
  // R60-6: one fact shows once. "Due 12/29" from the card and from its record is the same fact.
  if(card.closest('.needs-board34')){const said=new Set();for(const n of [...facts.querySelectorAll('.fact44'),...notes.querySelectorAll('.fact44,.note54')]){const key=n.textContent.replace(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g,'').replace(/\s+/g,' ').trim().toLowerCase();if(key&&(said.has(key)||/^due \d/.test(key)&&said.has('due today')))n.remove();else said.add(key);}}
  const more=document.createElement('button');more.type='button';more.className='btn card-more53';more.textContent='See more';
  more.onclick=()=>cardDialog(head.title,[...notes.childNodes],more);
  foot.prepend(more);
  card.append(head,facts,notes,...(photos.childNodes.length?[photos]:[]),foot);
  const header=document.createElement('header');header.className='card-header55';
  const primary=document.createElement('div');primary.className='header-facts55';
  const explicit=[...notes.querySelectorAll('.header-facts55')].find(n=>!ownFold(n,card)&&n.closest(cardSelector)===card);if(explicit){primary.append(...explicit.children);explicit.hidden=true;}
  const labelKind=text=>/^(?:date|sent|received|updated|checked|report date)\s*:/i.test(text)||/^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|20\d\d-\d\d-\d\d)/i.test(text)?'date':/^(?:person|author|technician|tech|by|sender)\s*:/i.test(text)?'person':/^customer\s*:/i.test(text)?'customer':/^department\s*:/i.test(text)?'department':'';
  for(const fact of [...facts.querySelectorAll('.fact44')]){const kind=fact.dataset.header55||labelKind(fact.textContent);if(kind){const existing=primary.querySelector('[data-header55="'+kind+'"]');if(!existing){fact.dataset.header55=kind;fact.dataset.tone=kind==='date'?'info':'plain';primary.append(fact);}else if(fact.textContent.includes(existing.textContent))fact.remove();}}
  for(const kind of ['date','person','customer','department']){const n=primary.querySelector('[data-header55="'+kind+'"]');if(n)primary.append(n);}
  const primaryValues=new Set([...primary.children].map(n=>n.textContent.trim()));
  for(const n of [...facts.querySelectorAll('.fact44')])if(primaryValues.has(n.textContent.trim()))n.remove();
  for(const n of notes.querySelectorAll('.header-facts55'))if(!ownFold(n,card)&&n.closest(cardSelector)===card&&[...n.children].every(child=>[...primary.children].some(p=>p.dataset.header55===child.dataset.header55&&p.textContent===child.textContent)))n.hidden=true;
  head.title=head.textContent.trim()||'Untitled';head.setAttribute('aria-label',head.title);
  header.append(head,primary);card.prepend(header);
  const actions=document.createElement('div');actions.className='acts';
  const seen=new Set(),rank=b=>b.dataset.x==='cardContext24'&&(!/[a-z]/i.test(b.textContent)||b.classList.contains('card-icon55'))?({fix:1,dismiss:2,snooze:3,source:4}[b.dataset.action]||0):/ask claude/i.test(b.title||b.textContent)?1:/^(?:dismiss|clear)$/i.test((b.title||b.textContent).trim())?2:/snooze/i.test(b.title||b.textContent)?3:/^open (?:source|original)$/i.test((b.title||b.textContent).trim())?4:0;
  for(const n of [...foot.querySelectorAll('.facts44')])if(!n.closest('button,a.btn'))facts.append(n);
  const buttons=[...foot.querySelectorAll('button,a.btn')];
  for(const button of buttons){const key=JSON.stringify([...button.attributes].filter(a=>a.name.startsWith('data-')||a.name==='href').map(a=>[a.name,a.value]).sort())+'|'+(button.title||button.textContent.trim());if(seen.has(key)){button.remove();continue;}seen.add(key);actions.append(button);}
  for(const b of [...actions.children].sort((a,b)=>rank(a)-rank(b))){actions.append(b);if(rank(b)){const kind=rank(b),raw=b.getAttribute('aria-label')||b.title||b.textContent.trim(),label=/^(?:[\u2726\u00d7\u25f7\u2197]|)$/.test(raw)?['','Ask Claude','Hide','Remind me later','Open'][kind]:raw;b.setAttribute('aria-label',label);b.title=label;if(!/^clear$/i.test(b.title)){b.textContent=['','\u2726','\u00d7','\u25f7','\u2197'][kind];b.classList.add('card-icon55');}}}
  for(const child of [...foot.childNodes]){
   if(child.nodeType===1){for(const n of [child,...child.querySelectorAll('.acts,.actions38,.footer39')])n.classList.remove('acts','actions38','footer39');}
   if(child.textContent.trim()||child.nodeType===1&&(child.matches('input,select,textarea,label,[role=status]')||child.querySelector('input,select,textarea,label,[role=status]')))notes.append(child);
  }
  foot.replaceChildren(actions);
  const states=[...card.querySelectorAll('.fact44')].filter(n=>n.closest(cardSelector)===card),tones=['bad','amber','good'];
  const dominant=tones.find(t=>states.some(n=>n.dataset.tone===t));for(const n of states)if(tones.includes(n.dataset.tone)&&n.dataset.tone!==dominant){n.dataset.meaning55=n.dataset.tone;n.dataset.tone='plain';}
  for(const n of [...notes.querySelectorAll('.row,.s,p,.center,.card-fact-source53')].reverse())if(!n.textContent.trim()&&!n.matches('[role=status]')&&!n.querySelector('img,input,textarea,select,button,a,details,[role=status]'))n.remove();
  head.onclick=event=>{if(event.target.closest('a,button,input,textarea,select'))return;cardDialog('Full title',[document.createTextNode(head.title)],head)};
  head.onkeydown=event=>{if(event.target===head&&(event.key==='Enter'||event.key===' ')){event.preventDefault();head.click()}};
  return card;
 }
 function orderCards(root){
  const parents=new Set([...root.querySelectorAll(cardSelector)].map(c=>c.parentElement));
  const date=card=>{
   const explicit=card.dataset.reportDay35||card.dataset.bidDue55||card.querySelector('[data-date55]')?.dataset.date55||card.querySelector('[data-due]')?.dataset.due;
   if(explicit)return String(explicit).slice(0,10);
   for(const n of card.querySelectorAll('.s,.kv,.fact')){
    if(n.closest(cardSelector)!==card||n.closest(proseSelector))continue;
    const iso=n.textContent.match(/\b20\d\d-\d\d-\d\d\b/);if(iso)return iso[0];
    const short=n.textContent.match(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/i);
    if(short)return (short[3]?short[3].padStart(4,'20'):todayYMD().slice(0,4))+'-'+short[1].padStart(2,'0')+'-'+short[2].padStart(2,'0');
   }
   return '';
  };
  for(const parent of parents){
   let run=[];const flush=()=>{if(run.length<2){run=[];return;}
    const sorted=run.map((card,index)=>({card,index,day:date(card)})).sort((a,b)=>b.day.localeCompare(a.day)||a.index-b.index);
    const keys=sorted.map(({card})=>card.dataset.bidName55&&card.dataset.bidDue55?card.dataset.bidName55+'|'+card.dataset.bidDue55:'').filter(Boolean);
    if(sorted.every(({card},i)=>card===run[i])&&new Set(keys).size===keys.length){run=[];return;}
    const anchor=document.createComment('Dated list'),seen=new Set();run[0].before(anchor);
    for(const {card}of sorted){const name=card.dataset.bidName55,due=card.dataset.bidDue55,key=name&&due?name+'|'+due:'';if(key&&seen.has(key)){card.replaceWith(document.createComment('Duplicate bid display'));continue;}if(key)seen.add(key);anchor.before(card);}
    anchor.remove();run=[];
   };
   for(const child of [...parent.children]){if(child.matches(cardSelector)&&!child.matches('.kpi,.tile38'))run.push(child);else flush();}flush();
  }
 }
 // R68: defer card construction itself, not just framing already-built DOM. No layout reads here.
 const salesLists68=new Map();let salesTimer68=0;
 // The marker's id comes from the cards still to draw. Same list, same page text, so a background refresh with nothing new repaints nothing.
 const salesKey68=rows=>{let h=2166136261;const text=JSON.stringify(rows);for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(36)+'-'+rows.length;};
 function salesCards68(rows,draw,empty=''){
  if(!rows.length)return empty;
  if(typeof cur==='undefined'||cur.tab!=='sales')return rows.map(draw).join('');
  const first=rows.slice(0,6).map(draw).join('');
  if(rows.length<=6)return first;
  const id=salesKey68(rows);
  salesLists68.delete(id);salesLists68.set(id,{rows,draw,index:6,account:window.CCProfiles?.cacheKey});
  if(salesLists68.size>200)salesLists68.delete(salesLists68.keys().next().value);
  return first+'<template data-sales-list68="'+id+'" data-total55="'+(rows.length-6)+'"></template>';
 }
 function salesLanes68(rows,key,draw,empty){
  const ordered=items=>CCSalesPolicy31.displayBids(items).sort((a,b)=>String(b.due||'').localeCompare(String(a.due||'')));
  const up=ordered(rows.filter(r=>!isSunk(key(r)))),down=ordered(rows.filter(r=>isSunk(key(r))));
  return window.CCUI.salesCards68(up,draw,'<div class="empty">'+esc(empty||'Nothing here.')+'</div>')+(down.length?'<details class="handled"><summary>Handled ('+down.length+') \u00b7 answered or dropped</summary>'+window.CCUI.salesCards68(down,draw)+'</details>':'');
 }
 function resumeSales68(){
  if(salesTimer68)return;
  salesTimer68=setTimeout(fillSales68,0);
 }
 function fillSales68(){
  salesTimer68=0;
  const host=document.getElementById('view');if(!host)return;
  const anchors=[...host.querySelectorAll('template[data-sales-list68]')];
  for(const anchor of anchors){
   const saved=salesLists68.get(anchor.dataset.salesList68),state=anchor.salesState68||saved&&{...saved};if(!state)continue;
   anchor.salesState68=state;
   if(state.account!==window.CCProfiles?.cacheKey||anchor.closest('details:not([open])'))continue;
   // Every insert restyles the whole page, so each batch is twice the last one. Under 40, where pageLists would split it.
   state.size=Math.min(36,(state.size||6)*2);
   const batch=document.createElement('div'),started=performance.now();
   do{batch.insertAdjacentHTML('beforeend',state.draw(state.rows[state.index++]));}while(state.index<state.rows.length&&batch.childElementCount<state.size&&performance.now()-started<40);
   // Existing owners decorate only new nodes, off document, once per card.
   window.CCBoard35?.polish(batch);window.CCUI.frames?.(batch);window.CCUI.salesPolish68?.(batch);
   frameCards(batch);window.CCSales31?.decorateCards(batch);
   const parent=anchor.parentElement,columns=parent.style.gridTemplateColumns.match(/^repeat\((\d+)/),cols=columns?Number(columns[1])/2:0,firstIndex=state.index-batch.childElementCount;
   for(const [i,card]of [...batch.children].entries()){
    card.dataset.salesCard68='';
    if(cols){const remainder=state.rows.length%cols;card.style.setProperty('grid-column',(remainder&&firstIndex+i===state.rows.length-remainder?String(cols-remainder+1)+' / ':'')+'span 2');}
   }
   anchor.before(...batch.childNodes);
   if(state.index===state.rows.length){anchor.replaceWith(document.createComment('Sales list complete'));if(!parent.querySelector(':scope>template[data-sales-list68]'))orderCards(parent);}
   else anchor.dataset.total55=String(state.rows.length-state.index);
   // One batch across all lists in a task, including when a page has many month groups.
   resumeSales68();return;
  }
 }
 if(typeof document!=='undefined'){
  const host=document.getElementById('view');
  if(host&&typeof MutationObserver!=='undefined')new MutationObserver(records=>{
   if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('template[data-sales-list68]')||n.querySelector('template[data-sales-list68]')))))resumeSales68();
  }).observe(host,{childList:true,subtree:true});
  document.addEventListener('toggle',e=>{if(e.target.open&&e.target.closest('#view'))resumeSales68();},true);
 }

 // Render and frame long lists in batches, keeping the complete count on their owner.
 const listWatches=new WeakMap();
 function pageLists(root){
  const parents=new Set([...root.querySelectorAll(cardSelector)].map(c=>c.parentElement));
  for(const parent of parents){
   const existing=parent.querySelector(':scope>.list-more55');
   if(existing?.listState55){parent.dataset.total55=existing.dataset.total55;existing.listState55.io.observe(existing);continue;}
   const previous=listWatches.get(parent);if(previous){previous.io.disconnect();listWatches.delete(parent);delete parent.dataset.total55;}
   if(parent.closest('.card-frame53,details:not([open]),table'))continue;
   const children=[...parent.children],cards=children.filter(n=>n.matches(cardSelector)&&!n.matches('.kpi,.tile38'));
   if(cards.length<=40||cards.some((c,i)=>i&&c.previousElementSibling!==cards[i-1]))continue;
   const fragment=document.createDocumentFragment(),anchor=document.createElement('div');anchor.className='list-more55';anchor.style.gridColumn='1 / -1';anchor.setAttribute('role','status');anchor.textContent='More items below';
   parent.dataset.total55=String(cards.length);cards[39].after(anchor);for(const card of cards.slice(40))fragment.append(card);
   const io=new IntersectionObserver(entries=>{if(!anchor.isConnected||anchor.parentElement!==parent){io.disconnect();return;}if(!entries.some(e=>e.isIntersecting))return;const batch=[];for(let i=0;i<40&&fragment.firstChild;i++)batch.push(fragment.firstChild),fragment.removeChild(fragment.firstChild);anchor.before(...batch);frameCards(parent,watchedFrames.get(root)?.kind||'standard');if(!fragment.childNodes.length){io.disconnect();anchor.hidden=true;}}, {rootMargin:'200px'});
   anchor.dataset.total55=String(cards.length);anchor.listState55={io,fragment};io.observe(anchor);listWatches.set(parent,{io,fragment,anchor});
  }
 }
 function balanceCards(root){
  const plans=[];
  const grids='.grid38,.grid39,.stats38,.kpis,.field-grid37,.visit-grid37,.card-grid31';
  for(const grid of [...(root.matches?.(grids)?[root]:[]),...root.querySelectorAll(grids)]){
   if(grid.closest('.drawer-panel18,#jump-rail35,.chat-side26')||grid.matches('.cash-headlines56,.content-rows56,.needs-areas60,.needs-area60>.dashboard-scroll24,.daily-calls52,.daily-emails52'))continue;
   const kids=[...grid.children].filter(n=>!n.hidden&&!n.matches('.list-more55,template[data-sales-list68]')),pending=[...grid.querySelectorAll(':scope>template[data-sales-list68]')].reduce((n,t)=>n+Number(t.dataset.total55),0),count=Number(grid.dataset.total55)||kids.length+pending;
   if(!kids.length||kids.some(n=>!n.matches('.card,.card-frame53,.kpi,.tile38,article')))continue;
   const width=grid.clientWidth,max=Math.max(1,Math.floor((width+12)/352));let cols=Math.min(count,max);
   if(innerWidth>=900&&(count===5||count===6))cols=3;
   if(count===4&&(cols===3||innerWidth>=900&&cols<2))cols=2;
   plans.push({grid,kids,cols,count});
  }
  for(const {grid,kids,cols,count}of plans){
   grid.style.setProperty('display','grid','important');grid.style.setProperty('grid-template-columns','repeat('+cols*2+',minmax(0,1fr))','important');grid.style.setProperty('gap','12px','important');
   const remainder=count%cols;
   kids.forEach((child,i)=>{child.style.setProperty('grid-column',(remainder&&i===count-remainder?String(cols-remainder+1)+' / ':'')+'span 2');});
  }
 }
 // A button's color says what it does, the same on every card. Approve is always neon.
 const buttonTones=[['approve',/^(?:approve|save edit \+ approve)\b/],['no',/^(?:reject|skip|dismiss|not now|remove|delete|cancel|no answer|lost)\b/],['claude',/^(?:ask claude|send to claude|have claude)\b/],['change',/^(?:edit|ask for changes|request fix|fix it|snooze|move to|review issue|push)\b/],['done',/^(?:done|mark done|save|talked to them|complete|send|reply)\b/],['look',/^(?:open|view|photos|learn more|refresh|see more|back to top|details|show)\b/]];
 const buttonTone=text=>{const words=String(text||'').toLowerCase().replace(/^[^a-z0-9]+/,'').trim();return buttonTones.find(([,match])=>match.test(words))?.[0]||'';};
 function toneButtons(root){for(const b of root.querySelectorAll('button,a.btn')){if(b.closest('[data-ccview],#native-tool,nav,.card-title53,.photo-box53')||b.matches('.on,[aria-pressed]'))continue;const tone=buttonTone(b.getAttribute('aria-label')||b.textContent);if(tone){if(b.dataset.btn58!==tone)b.dataset.btn58=tone;}else delete b.dataset.btn58;}}
 const watchedFrames=new WeakMap();
 function suspendFrames(root,value){const state=watchedFrames.get(root);if(state)state.suspended=value;}
 function frameCards(root,kind='standard'){
  if(root.isConnected&&!watchedFrames.has(root)&&typeof MutationObserver!=='undefined'){
   const state={kind,pending:false};watchedFrames.set(root,state);
   new MutationObserver(records=>{
    if(state.suspended||state.pending||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.closest('.card-frame53')?!n.closest('.card-photos53')&&!n.closest('[hidden]')&&(n.matches('img,.photo-box53')||n.querySelector('img,.photo-box53')):n.matches(cardSelector)||n.querySelector(cardSelector)))))return;
    // Runs before the next paint, so plain cards never flash on screen.
    state.pending=true;try{if(root.isConnected)frameCards(root,state.kind)}finally{queueMicrotask(()=>{state.pending=false})}
   }).observe(root,{childList:true,subtree:true});
  }
  if(watchedFrames.has(root))watchedFrames.get(root).kind=kind;
  orderCards(root);pageLists(root);
  // R60-6: a Needs You box holds its whole list and scrolls. Nothing hides behind a Show all fold.
  for(const all of root.querySelectorAll('.needs-area60 .needs-all57'))all.open=true;
  if(typeof cur==='undefined'||cur.tab!=='sales')bubbleFacts(root);
  const photoGroups=new Map(),hasPhotos=group=>{if(!photoGroups.has(group))photoGroups.set(group,[...group.children].some(n=>n.matches(cardSelector)&&n.querySelector(photoSelector)));return photoGroups.get(group)};
  for(const card of root.querySelectorAll(cardSelector)){
   if(card.matches('.kpi,.tile38,.stats38>*,.kpis>*'))continue;
   if(card.closest('table,.day-calendar31,.stats38,[data-ccview],#native-tool,.cc-email-incoming,.todo,.material-item')||card.querySelector(':scope>template[data-visit-body]'))continue;
   if(card.parentElement.closest('.card-frame53')&&!card.matches('.previous-report')||card.querySelector('.card-frame53'))continue;
   if(card.closest('details:not([open])'))continue;
   if(card.matches('details')&&card.querySelector('.card,.cc-email-card'))continue;
   // Container sections and charts are not item cards.
   if(card.matches('.dashboard-box24,.chart34,.chart-card,[data-chart]')||card.querySelector(':scope>canvas,:scope>.grid38'))continue;
   const sectionHasPhotos=hasPhotos(card.parentElement);
   if(typeof cur!=='undefined'&&cur.tab==='sales')card.dataset.salesCard68='';
   CardFrame(card,card.matches('.cc-email-card')?'email':card.matches('.chat-card24')?'conversation':kind==='standard'&&sectionHasPhotos&&card.dataset.noPhotos58==null?'photo':kind);
  }
  for(const n of root.querySelectorAll('[data-command-task]>b:first-child'))n.classList.add('needs-title');
  folds(root);
  for(const n of root.querySelectorAll(':is(.kpi,.tile38) :is(.l,small)'))if(n.textContent.trim()&&!n.closest('.note54')&&!n.querySelector('.v,.fact44,button')){n.classList.add('note54');n.dataset.tone=noteTone(n.textContent);}
  for(const card of root.querySelectorAll('.card-frame53'))syncPhotos(card);
  for(const grid of root.querySelectorAll('.card-grid31'))grid.classList.toggle('columns61',!!grid.querySelector(':scope>details.r24-list'));
  toneButtons(root);if(root.isConnected){balanceCards(root);sizeCards(root);}
 }
 // Folds remain native controls: open state, keyboard behavior and caret agree.
 if(typeof document!=='undefined')document.addEventListener('toggle',event=>{if(event.target.open&&event.target.closest('#view'))frameCards(event.target);},true);
 function folds(root){for(const summary of root.querySelectorAll('details>summary')){
  if(summary.closest('.stats38,.kpis,[data-ccview]'))continue;
  const existing=summary.querySelector('.fold-count55'),count=existing||document.createElement('span');count.className='fact44 fold-count55';
  const match=!existing&&summary.textContent.match(/\((\d+)\)\s*$/),fold=summary.parentElement;
  if(match)count.dataset.declared55=match[1];
  const owners=[...fold.querySelectorAll('[data-total55]')].filter(n=>{const above=n.parentElement.closest('[data-total55]');return !above||!fold.contains(above);});
  const outside=[...fold.querySelectorAll('article,.card,[data-entry48],tbody>tr')].filter(n=>!owners.some(owner=>owner.contains(n)));
  const total=owners.reduce((n,owner)=>n+Number(owner.dataset.total55),0)+outside.length;
  const pending=!total&&/Loading|could not be|couldn't be|unavailable/i.test([...fold.children].filter(n=>n!==summary).map(n=>n.textContent).join(' '));
  const value=count.dataset.declared55||(pending?'...':String(total));if(count.textContent!==value)count.textContent=value;
  if(match){const walk=document.createTreeWalker(summary,NodeFilter.SHOW_TEXT);while(walk.nextNode())walk.currentNode.textContent=walk.currentNode.textContent.replace(/\s*\(\d+\)\s*$/,'');}
  if(!existing)summary.append(count);
 }}
 if(typeof document!=='undefined'){
  const modal=document.getElementById('sheet');
  if(modal)new MutationObserver(()=>{if(modal.hidden)restoreCardDialog()}).observe(modal,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activeDialog){restoreCardDialog();if(modal)modal.hidden=true}});
 }

 function DataTable(headers,rows){
  return wrap('scroll38','<table class="table38" data-keep-table31><thead><tr>'+headers.map(t=>'<th scope="col">'+e(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((c,i)=>'<td data-label="'+e(headers[i])+'">'+(c??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
 }
 const BulletList=lines=>'<ul class="bullets38">'+lines.filter(Boolean).map(line=>'<li>'+e(line).replace(/^([^:]{1,36}:)/,'<b>$1</b>')+'</li>').join('')+'</ul>';
 // R67-1: one picker for page and shadow-root reports. Preferences contain month keys only.
 const monthPicker=(()=>{
  const valid=m=>/^\d{4}-(?:0[1-9]|1[0-2])$/.test(m),keys=xs=>[...new Set((xs||[]).filter(valid))].sort();
  const name=m=>new Date(m+'-01T12:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'});
  const label=xs=>{const ms=keys(xs),years=[...new Set(ms.map(m=>m.slice(0,4)))];return ms.length?years.map(y=>ms.filter(m=>m.startsWith(y+'-')).map(name).join(', ')+' '+y).join('; ')+' ('+ms.length+' month'+(ms.length===1?'':'s')+')':'No months selected';};
  const preference=id=>'month-picker67.'+(window.CCProfiles?.cacheKey||'local')+'.'+id;
  const remember=(id,ms)=>{try{localStorage.setItem(preference(id),JSON.stringify(keys(ms)));}catch(_){}return keys(ms);};
  const saved=(id,available,fallback)=>{let ms;try{ms=JSON.parse(localStorage.getItem(preference(id)));}catch(_){}return keys(Array.isArray(ms)?ms:fallback).filter(m=>available.includes(m));};
  const between=(from,to)=>{if(!valid(String(from).slice(0,7))||!valid(String(to).slice(0,7)))return [];const out=[];let d=new Date(from.slice(0,7)+'-01T12:00Z');while(d.toISOString().slice(0,7)<=to.slice(0,7)&&out.length<1200){out.push(d.toISOString().slice(0,7));d.setUTCMonth(d.getUTCMonth()+1);}return out;};
  const days=D=>{const found=Object.values(D||{}).filter(Array.isArray).flatMap(rows=>rows.filter(Array.isArray).map(r=>String(r[0]||'').slice(0,7))).filter(valid);return keys([...between(D?.from,D?.to),...found]);};
  const includes=(ms,day)=>ms.includes(String(day).slice(0,7));
  const bounds=xs=>{const ms=keys(xs);if(!ms.length)return null;const last=ms.at(-1);return [ms[0]+'-01',new Date(Date.UTC(+last.slice(0,4),+last.slice(5),0)).toISOString().slice(0,10)];};
  const quick=(action,available,today=todayYMD())=>{if(action==='clear')return [];const year=today.slice(0,4),q=Math.floor((Number(today.slice(5,7))-1)/3),start=action==='last-quarter'?new Date(Date.UTC(+year,q*3-3,1)):new Date(Date.UTC(+year,q*3,1));return keys(available).filter(m=>action.startsWith('year:')?m.startsWith(action.slice(5)+'-'):action.startsWith('half:')?m.startsWith(action.split(':')[1]+'-')&&(Number(m.slice(5))<=6)===(action.endsWith(':1')):m>=start.toISOString().slice(0,7)&&m<new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+3,1)).toISOString().slice(0,7));};
  const monthCss='<style>.month-picker67{min-width:0;max-width:100%;box-sizing:border-box;border:1px solid var(--line39);border-radius:8px;padding:8px;color:var(--ink39);background:var(--surface39);font:inherit}.month-picker67 .month-year67{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;padding:4px 0}.month-picker67 .month-chip67{display:inline-flex;align-items:center;gap:4px;flex:none;white-space:nowrap;padding:6px;border:1px solid var(--outline39);border-radius:999px;background:var(--chip39);color:var(--ink39);cursor:pointer}.month-picker67 .month-chip67:has(:checked){border-color:var(--neon39)}.month-picker67 input{width:16px!important;height:16px!important;accent-color:var(--primary39)}.month-picker67 .month-quick67{display:flex;gap:6px;flex-wrap:wrap}.month-picker67 button{font:inherit;min-height:32px;padding:4px 8px;border:1px solid var(--outline39);border-radius:8px;color:var(--ink39);background:var(--raised39)}.month-picker67 [role=status]{display:block;margin:6px 0;overflow-wrap:anywhere}</style>';
  function html(id,available,selected){const ms=keys(available),picked=keys(selected),ys=[...new Set(ms.map(m=>m.slice(0,4)))],button=(k,t)=>'<button type="button" data-month-quick67="'+k+'">'+t+'</button>';return monthCss+'<fieldset class="month-picker67" data-month-picker67="'+e(id)+'"><legend>Months to show</legend><span role="status">'+e(label(picked))+'</span><div class="month-quick67">'+button('this-quarter','This quarter')+button('last-quarter','Last quarter')+button('clear','Clear')+'</div>'+ys.map(y=>'<div class="month-year67" aria-label="'+y+'"><b>'+y+'</b>'+ms.filter(m=>m.startsWith(y+'-')).map(m=>'<label class="month-chip67"><input type="checkbox" data-month-key67="'+m+'" aria-label="'+name(m)+' '+y+'"'+(picked.includes(m)?' checked':'')+'>'+name(m)+'</label>').join('')+'</div><div class="month-quick67">'+button('half:'+y+':1','First half '+y)+button('half:'+y+':2','Second half '+y)+button('year:'+y,'All of '+y)+'</div>').join('')+'</fieldset>';}
  const bindings=new WeakMap();
  function bind(root,id,change){let map=bindings.get(root);if(!map){map=new Map();bindings.set(root,map);const act=event=>{const box=event.target.closest?.('[data-month-picker67]');if(!box)return;const fn=map.get(box.dataset.monthPicker67);if(!fn)return;const input=event.target.closest('[data-month-key67]'),button=event.target.closest('[data-month-quick67]');if(event.type==='change'&&!input||event.type==='click'&&!button)return;const all=[...box.querySelectorAll('[data-month-key67]')],ms=button?quick(button.dataset.monthQuick67,all.map(x=>x.dataset.monthKey67)):all.filter(x=>x.checked).map(x=>x.dataset.monthKey67);all.forEach(x=>x.checked=ms.includes(x.dataset.monthKey67));box.querySelector('[role=status]').textContent=label(ms);remember(box.dataset.monthPicker67,ms);fn(ms);};root.addEventListener('change',act);root.addEventListener('click',act);}map.set(id,change);}
  function update(box,id,available,selected){const signature=keys(available).join(',');if(box.dataset.months67!==signature){box.innerHTML=html(id,available,selected);box.dataset.months67=signature;}else{box.querySelectorAll('[data-month-key67]').forEach(x=>x.checked=selected.includes(x.dataset.monthKey67));box.querySelector('[role=status]').textContent=label(selected);}}
  return {keys,label,saved,remember,between,days,includes,bounds,quick,html,bind,update};
 })();
 const DayAccordion=(days,today)=>days.map(({date,label,body},i)=>'<details class="day38"'+((days.some(d=>d.date===today)?date===today:i===0)?' open':'')+'><summary>'+e(label||date)+'</summary>'+body+'</details>').join('');
 const PhotoStrip=(html,empty)=>PhotoBox(join(html),empty||'Photos not pulled yet');
 const FixIt=(reason,actions)=>wrap('fix38',e(reason)+join(actions));
 const fyi=/\b(?:pto (?:notice|approved|notification)|(?:vacation|time off) (?:approved|notice)|proposal (?:was |has been )?sent|password (?:was |has been )?(?:changed|updated)|newsletter|weekly digest|out of office)\b/i;
 function actionable(m){return !fyi.test(m.subject||m.t||'')&&!/\bunsubscribe\b/i.test(m.bodyPreview||'')}
 if(typeof document!=='undefined'){const initial=document.getElementById('view');if(initial)frameCards(initial);}
 window.CCUI={monthPicker,salesCards68,salesLanes68,resumeSales68,buttonTone,toneButtons,orderCards,suspendFrames,pageLists,balanceCards,headerFacts,folds,syncPhotos,CardFrame,noteBubbles,sizeCards,frameCards,PhotoBox,bubbleFacts,cardDialog,displayDates,bubbles,dueFact,shortDate,ItemCard,JobCard:ItemCard,StatTile,Grid:h=>wrap('grid38',h),Stats:h=>wrap('stats38',h),BulletList,DayAccordion,DataTable,PhotoStrip,FixIt,actionable};
})();
