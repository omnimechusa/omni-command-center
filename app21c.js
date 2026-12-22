/* Add-on C: one shared native presentation over existing local export projections. */
'use strict';
const opsRead21=path=>{const source=path==='metrics/departments.json'&&!CCProfiles.owner()?'metrics/team-departments.json':path;return data('ops21.'+path,()=>spJSON(board(source),'no-store'),2);};
const opMoney21=value=>Number.isFinite(value)?money(value):'Unavailable';
const opPct21=value=>Number.isFinite(value)?value.toFixed(1)+'%':'Unavailable';
const visitWhen21=value=>new Date(value).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});
const visitStamp21=value=>{if(value===null||value===undefined||value==='')return null;const date=new Date(typeof value==='number'?value*(value>1e11?1:1000):value);return Number.isFinite(date.getTime())?dfmt(date,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):String(value);};
function visitCard21(v,full=false){
 const people=(v.people||[]).map(p=>p.name).join(', ')||'Assignment not provided';
 return `<article class="card"><div class="row"><${full?'h3':'b'}>${esc(visitWhen21(v.scheduled_local)+(v.scheduled_end_local?' - '+visitWhen21(v.scheduled_end_local):''))} · #${esc(v.job_number||'job number unavailable')}</${full?'h3':'b'}><span class="pill">${esc(v.status||'Status not supplied')}</span></div><div class="t">${esc(v.job_name||v.property||'Job name not supplied')}</div><div class="s">${esc(people)} · visit ${esc(v.visit_number||(v.event_type==='ProjectVisit'?'Construction assignment':'Service visit'))}</div>${v.description?(full?'<p>'+esc(v.description)+'</p>':'<details><summary>Visit details</summary><p>'+esc(v.description)+'</p></details>'):''}${full?fact18('Department',v.department)+fact18('Customer',v.customer)+fact18('Property',v.property)+fact18('On route',v.on_route)+fact18('Delayed',v.delayed)+fact18('Delay reason',v.delay_reason)+fact18('On hold',v.on_hold)+fact18('Hold reason',v.hold_reason)+fact18('Started',visitStamp21(v.start))+fact18('Finished',visitStamp21(v.end))+fact18('Technician report',v.tech_report)+fact18('Minimum visit duration',v.minimum_duration_raw)+fact18('Recorded visit duration',v.actual_duration_raw):''}${(v.report_links||[]).map(r=>r.url?source1204(r.url,'Job/day report'+(r.author?' · '+r.author:'')):'').join('')}</article>`;
}
function weekMatrix21(feed,family){
 const people=CCOperations21.dispatchMatrix(feed,family,'person'),days=Array.from({length:7},(_,n)=>{const d=new Date(feed.week_start+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return {key:d.toISOString().slice(0,10),label:d.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'})};});
 for(const event of feed.extras||[]){
  let person=people.find(p=>p.name.trim().toLowerCase()===event.name.trim().toLowerCase());
  if(!person){person={name:event.name,days:{}};people.push(person);}
  (person.days[event.start.slice(0,10)]||=[]).push({off:event,scheduled_local:event.start});
 }
 const calendarEntry=v=>v.off?'<article class="card nonBillable" data-kind="'+esc(v.off.type)+'"><b>'+esc(v.off.type)+'</b><div>'+esc(visitWhen21(v.off.start)+(v.off.end?' – '+visitWhen21(v.off.end):''))+'</div><small>Non-billable</small></article>':visitCard21(v);
 const unknown=(feed.visits||[]).filter(v=>CCOperations21.inFamily(v.department,family)&&!v.people?.length).length;
 return '<h2>This week’s dispatch</h2><p class="s">'+esc(feed.week_start)+'–'+esc(feed.week_end)+' · source '+esc(feed.source_updated_at||'date unavailable')+'</p>'+(feed.person_layout_ready!==true?'<p class="card flag">Technician assignments unavailable: awaiting verification of the BuildOps Dispatch response. '+unknown+' visits have no confirmed assignment; they remain in the unavailable lane. Report authors are not assignees.</p>':'')+'<div class="dispatch-scroll21"><table class="t6 dispatch-matrix21"><thead><tr><th scope="col">Person</th>'+days.map(d=>'<th scope="col">'+esc(d.label)+'</th>').join('')+'</tr></thead><tbody>'+people.filter(p=>!/^unassigned projects$/i.test(p.name.trim())).map(p=>'<tr><th scope="row">'+esc(p.name)+'</th>'+days.map(d=>'<td>'+((p.days[d.key]||[]).sort((a,b)=>a.scheduled_local.localeCompare(b.scheduled_local)).map(calendarEntry).join('')||'<span class="muted">—</span>')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(people.length?'':'<p>No '+esc(family.toLowerCase())+' visits were supplied for this week.</p>');
}
const constructionWeekC21=V.construction_week,serviceReportsC21=V.service_reports,serviceJobsC21=V.service_jobs;
V.construction_week=async()=>{
 const feed=await opsRead21('dispatch/week.json');return weekMatrix21(feed,'Construction')+await constructionWeekC21()+(CCProfiles.owner()?fold18('thursday-operations-reference21','Thursday operations report emails',await safe18('construction_thursday')):'');
};
V.service_dispatch=async()=>{
 const feed=await opsRead21('dispatch/week.json'),today=feed.visits.filter(v=>CCOperations21.inFamily(v.department,'Service')&&v.scheduled_local.slice(0,10)===todayYMD()).sort((a,b)=>a.scheduled_local.localeCompare(b.scheduled_local));BADGE.service_dispatch=today.filter(v=>!v.people?.length).length;
 return '<h2>Dispatch today</h2><p>Both Commercial Service and Residential Service · '+esc(todayYMD())+'</p><div class="dispatch-today21">'+(today.map(v=>visitCard21(v,true)).join('')||'<p>No Service visits were supplied for today.</p>')+'</div>'+weekMatrix21(feed,'Service');
};
V.service_jobs=async()=>await serviceJobsC21()+fold18('service-visit-history-reference21','Job/visit and maintenance report history',await serviceReportsC21());
async function departmentMetrics21(family){
 const feed=await opsRead21('metrics/departments.json'),headline=CCOperations21.metrics(feed,family,'ytd'),periods=[['mtd','Month to date'],['qtd','Quarter to date'],['ytd','Year to date']],departments=Object.entries(feed.departments).filter(([d])=>CCOperations21.inFamily(d,family));
 const updated=(feed.payment_meta||[]).find(m=>m.label==='Updated')?.value?.slice(0,10);
 const definition='<p>Billings use Finance Scorecard totals. Gross margin % divides gross profit by P&amp;L income for the period, excluding sales tax.</p>'+
  (updated?'<p class="'+(Date.parse(todayYMD())-Date.parse(updated)>2*864e5?'aged41':'s')+'">Payment Mix as of '+esc(updated)+'</p>':'');
 return '<h2>'+esc(family)+' Metrics</h2>'+definition+'<p class="s">Finance Scorecard source '+esc(feed.scorecard_as_of||'date unavailable')+' · billings/efficiency and P&L retain their own source periods.</p><div class="kpis">'+kpi(Number.isFinite(headline.billings)?kmoney(headline.billings):'Unavailable','YTD billings')+kpi(opPct21(headline.efficiency),'YTD billing efficiency')+kpi(Number.isFinite(headline.fees)?kmoney(headline.fees):'Unavailable','Payment fees (export window)')+kpi(opPct21(headline.fee_pct),'Fees / collected (export window)')+(Number.isFinite(headline.margin)?kpi(kmoney(headline.margin),'YTD gross margin dollars')+kpi(opPct21(headline.margin_pct),'YTD gross margin'):'')+'</div><h2>Period comparison</h2>'+tbl(['Period','Billings','Billing efficiency','Gross margin $','Gross margin %'],periods.map(([key,label])=>{const p=CCOperations21.metrics(feed,family,key);return [esc(label),opMoney21(p.billings),opPct21(p.efficiency),opMoney21(p.margin),opPct21(p.margin_pct)];}))+'<h2>Commercial and residential</h2>'+departments.map(([dep,value])=>'<article class="card"><h3>'+esc(dep)+'</h3>'+tbl(['Period','Billings','Efficiency','Margin $','Margin %'],periods.map(([key,label])=>{const p=value.periods[key];return [esc(label),opMoney21(p.billings),opPct21(p.billing_efficiency_pct),opMoney21(p.margin_dollars),opPct21(p.margin_pct)+(p.margin_pct>60?' <small class="aged41">Check for costs not fully classed</small>':'')];}))+periods.map(([key,label])=>{const p=value.periods[key];return p.margin_reason?'<p class="s">'+esc(label+': '+p.margin_reason)+'</p>':p.margin_as_of?'<p class="s">'+esc(label+' margin source: '+p.margin_range+' · '+p.margin_as_of)+'</p>':'';}).join('')+'<h3>Cost to get paid</h3><div class="kpis">'+kpi(opMoney21(value.cost_to_get_paid.fees),'Payment fees')+kpi(opPct21(value.cost_to_get_paid.pct),'Fees / collected')+kpi(opMoney21(value.cost_to_get_paid.collected),'Collected')+'</div><p class="s">'+esc(value.cost_to_get_paid.source_window)+'</p></article>').join('')+'<p class="s">'+(feed.payment_meta||[]).map(m=>esc(m.label+': '+m.value)).join(' | ')+'</p><p class="s">'+esc(feed.method)+'</p>';
}
V.construction_metrics=()=>departmentMetrics21('Construction');V.service_metrics=()=>departmentMetrics21('Service');
function timecardCard21(card){
 const reviewed=store.get('timecardReviewed10',{})[card.id],hours=card.rows.length&&card.rows.every(r=>Number.isFinite(r.reported_hours))?card.rows.reduce((n,r)=>n+r.reported_hours,0):null,live=card.rows.some(r=>r.clocked_start);
 const clockStamp=value=>{if(!value)return '-';const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'}):String(value);};
 const interval=(start,end)=>esc(clockStamp(start))+'<br>'+esc(clockStamp(end));
 const fixed=value=>Number.isFinite(value)?value.toFixed(2)+' h':'No linked schedule';
 const rows=card.rows.map(r=>{
  const job='<b>'+esc(r.work_date||'Date not supplied')+'</b><br>#'+esc(r.job_number||'Non-job time')+(r.job_name?'<br>'+esc(r.job_name):'')+'<div class="s">'+esc(r.department||'')+' | '+esc(r.action||'')+'</div>';
  const links=(r.visit_reports||[]).filter(x=>x.url).map(x=>source1204(x.url,'Open visit report')).join('')||'See source time card';
  if(!live)return [job,fixed(r.reported_hours),esc(r.recorded_start||'-')+'<br>'+esc(r.recorded_end||'-'),links];
  const changed='<span class="pill">'+(r.timestamps_changed?'CHANGED':'Unchanged')+'</span><br>'+interval(r.recorded_start,r.recorded_end)+'<br>'+fixed(r.changed_hours)+(r.timestamps_changed?'<div class="s">Delta '+esc(Number(r.delta_minutes).toFixed(2))+' min | managed by '+esc(r.editor_name||'Editor name unavailable')+' | record updated '+esc(visitStamp21(r.edited_at)||'')+'</div>':'');
  const payroll='<span class="pill">'+(Number.isFinite(r.allocated_hours)?fixed(r.allocated_hours):'Not allocated')+'</span><br>'+esc(r.variance_text||'')+'<div class="s">Time-entry duration '+fixed(r.reported_hours)+'</div>';
  const schedule=r.scheduled_start?interval(r.scheduled_start,r.scheduled_end)+'<br>'+fixed(r.scheduled_hours)+'<div class="s">Dispatch event window; shared by this event entries</div>':esc(r.schedule_status||'No linked scheduled Dispatch event');
  return [job,interval(r.clocked_start,r.clocked_end)+'<br>'+fixed(r.clocked_hours),changed,payroll,schedule,links];
 });
 const originals=(card.original_reports||[]).map(r=>(r.url?source1204(r.url,'Original saved report'):'')+(r.file?'<button class="btn" data-x="sheet9" data-path="'+esc(r.file)+'">Open source worksheet</button>':'')).join('');
 return '<article class="card"><div class="row"><h3>'+esc(card.period_start||'Date not supplied')+' | '+esc(card.period_end||'')+'</h3><span class="pill" title="Time-entry duration hours for this complete card">'+fixed(hours)+'</span></div><p class="s">Source updated '+esc(card.received||'date not supplied')+(live?' | Initial versus updated timestamps are shown exactly. Scheduled versus used compares the Dispatch event window with linked payroll allocations; variance uses the exact BuildOps values with no threshold.':' | Archived saved report; open the original worksheet for its source columns.')+'</p>'+tbl(live?['Work date / job','Clocked original','Changed to','Allocated hours used','Scheduled','Visit report']:['Work date / job','Reported hours','Recorded interval','Visit report'],rows)+'<div class="acts">'+(card.source_url?source1204(card.source_url,live?'Open BuildOps time card':'Original timecard report'):'')+(card.source_file?'<button class="btn" data-x="sheet9" data-path="'+esc(card.source_file)+'">Open source worksheet</button>':'')+originals+(reviewed?'<span class="pill">Report reviewed</span>':'<button class="btn" data-x="timecardReview10" data-id="'+esc(card.id)+'">Mark report reviewed</button>')+'</div></article>';
}
async function timecardsView21(family){
 const feed=await opsRead21('timecards/people.json'),people=CCOperations21.timecards(feed,family);BADGE[family.toLowerCase()+'_timecards']=people.filter(p=>p.cards[0]&&!store.get('timecardReviewed10',{})[p.cards[0].id]).length;
 return '<h2>Time Cards</h2><p class="s">'+feed.source_reports+' saved report exports · source '+esc(feed.source_updated_at||'date unavailable')+'</p>'+(feed.comparison_ready?'<p class="s">Live BuildOps initial/updated entries and linked payroll allocations. Editor names resolve through the employee roster.</p>':'<p class="card flag">Live comparison feed is not loaded; these are archived saved reports.</p>')+people.map(p=>{const [latest,...previous]=p.cards,history=previous.slice(0,10),selected=store.get('timecard-history21.'+family+'.'+p.id,''),older=history.find(c=>c.id===selected);return '<section><h2>'+esc(p.name)+'</h2>'+timecardCard21(latest)+(history.length?'<label>Previous time cards (last '+history.length+')<select data-timecard-person21="'+esc(p.id)+'" data-timecard-family21="'+family+'"><option value="">Choose an earlier card</option>'+history.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===selected?' selected':'')+'>'+esc(c.period_start+' – '+c.period_end)+'</option>').join('')+'</select></label>'+(older?timecardCard21(older):''):'')+'</section>';}).join('');
}
V.construction_timecards=()=>timecardsView21('Construction');V.service_timecards=()=>timecardsView21('Service');
document.addEventListener('change',event=>{if(!event.target.matches('[data-timecard-person21]'))return;store.set('timecard-history21.'+event.target.dataset.timecardFamily21+'.'+event.target.dataset.timecardPerson21,event.target.value);render();});
for(const area of ['construction','service']){
 TABS[area]=TABS[area].filter(([key])=>!['reports','reports18'].includes(key));TABS[area].push(['metrics','Metrics'],['timecards','Time Cards']);
 if(area==='service')TABS[area]=TABS[area].map(([key,label])=>[key,key==='dispatch'?'Dispatch':label]);
 for(const role of Object.values(CCProfiles.roles))if(role.tabs?.[area])role.tabs[area]=[...new Set(role.tabs[area].filter(key=>!['reports','reports18'].includes(key)).concat(['metrics','timecards']))];
 CCBadgeRoutes21[area+'_timecards']='People with an available time card, including rows whose department is not identified.';
}
CCBadgeRoutes21.service_dispatch='Service visits scheduled for today, from both Service departments.';
redirects18.construction.reports18=['construction','timecards'];redirects18.construction.thursday=['construction','week'];redirects18.command.timecards=['construction','timecards'];redirects18.service.reports=['service','timecards'];redirects18.service.maintenance=['service','jobs'];redirects18.service.bonus=['bonus','service'];
const profileSetC21=CCProfiles.set;
CCProfiles.set=function(p,email){if(p){const tabs={...p.tabs};for(const area of ['construction','service'])if(tabs[area])tabs[area]=[...new Set(tabs[area].filter(k=>!['reports','reports18'].includes(k)).concat(['metrics','timecards']))];p={...p,tabs};}return profileSetC21(p,email);};
if(CCProfiles.profile)CCProfiles.set(CCProfiles.profile,CCProfiles.email);
paintNav();

// The main-tab source label used to show Permit data even on Construction metrics.
const sourceC21=showRouteSource;
showRouteSource=function(tab){
 const key=tab+'_'+sub(),path=/_metrics$/.test(key)?'metrics/departments.json':/_timecards$/.test(key)?'timecards/people.json':key==='construction_week'||key==='service_dispatch'?'dispatch/week.json':null;
 if(!path)return sourceC21(tab);
 const feed=mem['ops21.'+path]?.v,stamp=feed?.scorecard_as_of||feed?.source_updated_at;
 const line=document.createElement('p');line.className='cc-route-source';
 const health=CCFreshness.describe(stamp,Date.now(),path.startsWith('timecards')&&feed?.comparison_ready?1:path.startsWith('timecards')?24*8:24);
 line.textContent=(path.startsWith('metrics')?'Finance sources':path.startsWith('timecards')?(feed?.comparison_ready?'BuildOps Labor':'Saved timecard reports'):'BuildOps Dispatch')+' | '+health.text;
 line.dataset.ccFreshness=health.state;sourceTop18.append(line);
};
