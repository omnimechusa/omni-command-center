(() => {
 const e=v=>esc(String(v??'')),join=v=>Array.isArray(v)?v.join(''):v||'';
 const wrap=(cls,html)=>'<div class="'+cls+'">'+join(html)+'</div>';
 function StatTile(value,label){return '<div class="tile38"><strong>'+e(value)+'</strong><small>'+e(label)+'</small></div>'}
 function ItemCard({title,job,status,description,body,actions,tone,stats,bubbles}){
  return '<article class="card item38" data-tone="'+e(tone||'')+'"><h3>'+(job?'<span class="job38">'+e(job)+'</span> ':'')+e(title)+(status?' <span class="bubble38">'+e(status)+'</span>':'')+'</h3>'+(description?'<p>'+e(description)+'</p>':'')+join(stats)+join(body)+join(bubbles)+(actions?wrap('actions38',actions):'')+'</article>';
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
 window.CCUI={ItemCard,JobCard:ItemCard,StatTile,Grid:h=>wrap('grid38',h),Stats:h=>wrap('stats38',h),BulletList,DayAccordion,DataTable,PhotoStrip,FixIt,actionable};
})();
