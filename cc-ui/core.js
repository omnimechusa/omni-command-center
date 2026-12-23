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
  const visible=facts.filter(f=>f?.text);
  if(!visible.length)return '';
  return '<span class="facts44">'+visible.sort((a,b)=>ordered?0:({bad:0,good:1}[a.tone]??2)-({bad:0,good:1}[b.tone]??2)).map(f=>'<span class="fact44" data-tone="'+e(f.tone||'info')+'">'+e(String(f.text).replace(/\b\d{4}-\d{2}-\d{2}\b(?!T)/g,d=>shortDate(d)||d))+'</span>').join('')+'</span>';
 }
 function fitFacts(el){
  if(el.closest('.manager-person,.commissions44,[data-form-job],.todo-actions37,[data-cycle],.material-item,.needs-board34'))return;
  if(!el.isConnected||!el.clientWidth||el.closest('details:not([open])'))return;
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
 function DataTable(headers,rows){
  return wrap('scroll38','<table class="table38" data-keep-table31><thead><tr>'+headers.map(t=>'<th scope="col">'+e(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((c,i)=>'<td data-label="'+e(headers[i])+'">'+(c??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
 }
 const BulletList=lines=>'<ul class="bullets38">'+lines.filter(Boolean).map(line=>'<li>'+e(line).replace(/^([^:]{1,36}:)/,'<b>$1</b>')+'</li>').join('')+'</ul>';
 const DayAccordion=(days,today)=>days.map(({date,label,body},i)=>'<details class="day38"'+((days.some(d=>d.date===today)?date===today:i===0)?' open':'')+'><summary>'+e(label||date)+'</summary>'+body+'</details>').join('');
 const PhotoStrip=html=>wrap('photos38',html);
 const FixIt=(reason,actions)=>wrap('fix38',e(reason)+join(actions));
 const fyi=/\b(?:pto (?:notice|approved|notification)|(?:vacation|time off) (?:approved|notice)|proposal (?:was |has been )?sent|password (?:was |has been )?(?:changed|updated)|newsletter|weekly digest|out of office)\b/i;
 function actionable(m){return !fyi.test(m.subject||m.t||'')&&!/\bunsubscribe\b/i.test(m.bodyPreview||'')}
 window.CCUI={displayDates,bubbles,dueFact,shortDate,ItemCard,JobCard:ItemCard,StatTile,Grid:h=>wrap('grid38',h),Stats:h=>wrap('stats38',h),BulletList,DayAccordion,DataTable,PhotoStrip,FixIt,actionable};
})();
