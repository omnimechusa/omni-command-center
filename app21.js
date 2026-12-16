/* Round 21 final: primary-first layout and native navigation. */
'use strict';
const icons21={command:'◎',construction:'⚒',service:'🔧',permits:'▣',sales:'↗',finance:'$',marketing:'✦',tools:'⚙',hr:'♙',bonus:'★'};
names18.hr='HR'; // B0: Uniforms already lives here. Do not invent a Uniforms main tab.
window.CCCanGrantException21=()=>CCProfiles.owner()&&cur.tab==='bonus';
window.CCSubmitLoadCalc21=async text=>queueAdd({kind:'ask',title:'Omni Design Load',text,project:'Org Instructions',projectId:PROJ['Org Instructions']});
window.CCExceptionRequests21=async()=>{if(!CCProfiles.owner())throw Error('Bonus is owner-only');const value=await spJSON(board('jobboard/exception-requests.json'));const rows=(value.requests||[]).filter(r=>CCProfiles.owner()||r.source_person===CCProfiles.profile?.dataRoot);for(const area of ['construction','service'])BADGE['bonus_'+area]=BADGE[area+'_review']=rows.filter(r=>r.status==='pending'&&String(r.review_area||'').toLowerCase()===area).length;BADGE.bonus_act=rows.filter(r=>r.status==='pending').length;paintNav();return rows;};
window.CCExceptionDecision21=async(id,status)=>{
 if(!window.CCCanGrantException21()||!['approved','denied'].includes(status)||!/^[-a-f0-9]{36}$/.test(id))throw Error('Exception decision denied');
 await rpcOp('write',{path:'boards/cc/exception-decisions/'+id+'.json',content:JSON.stringify({id,status,decided_at:new Date().toISOString(),decided_by:CCProfiles.email})});
};
window.CCRequestException21=async detail=>{
 if(!CCProfiles.owner()&&!CCProfiles.allowedTab(String(detail.area||'Construction').toLowerCase()))throw Error('This operating area is not on your board');
 const note=prompt('Note for Tom (optional):','');if(note===null)return;
 const id=crypto.randomUUID(),person=CCProfiles.profile?.dataRoot;
 if(!person&&!CCProfiles.owner())throw Error('Own board identity is not configured');
 const path='boards/'+(person||'cc')+'/exception-requests/'+id+'.json';
 const record={id,job:String(detail.job),employee:detail.emp||'*',phase:detail.phase||'',review_area:detail.area||'Construction',requested_by:CCProfiles.email,requested_at:new Date().toISOString(),note:note.slice(0,4000),status:'pending'};
 await rpcOp('write',{path,content:JSON.stringify(record)});
 toast('Exception requested. Tom will review it in Bonus.');
};
// One task concept, one route and label. Keep old bookmarks as redirects.
for(const role of Object.values(CCProfiles.roles))for(const area of ['construction','service']){
 const tabs=role.tabs?.[area];if(!tabs)continue;
 role.tabs[area]=tabs.map(k=>k==='actions'?'todo':k);
 if(role===CCProfiles.roles.owner){if(!role.tabs[area].includes('review'))role.tabs[area].push('review');}else role.tabs[area]=role.tabs[area].filter(k=>k!=='review');
}
for(const area of ['construction','service']){
 TABS[area]=TABS[area].map(([k,label])=>[k==='actions'?'todo':k,k==='actions'?'To Do':label]);
 TABS[area].push(['review','Review']);
}
V.construction_actions=V.construction_todo;W.construction_actions=W.construction_todo; // Legacy bookmark alias only.
if(cur.sub?.construction==='actions')cur.sub.construction='todo';
for(const tabs of Object.values(TABS))for(const entry of tabs)if(entry[1]==='Payment mix')entry[1]='Payment Mix';
const profileSet21=CCProfiles.set;
CCProfiles.set=function(p,identity){if(p){const tabs={...p.tabs};for(const area of ['construction','service'])if(tabs[area])tabs[area]=[...new Set(tabs[area].map(k=>k==='actions'?'todo':k).concat(p.role==='owner'?['review']:[]))].filter(k=>p.role==='owner'||k!=='review');if(p.role==='owner')tabs.bonus=['construction','service'];else delete tabs.bonus;p={...p,tabs};}return profileSet21(p,identity);};
if(CCProfiles.profile?.role==='owner')CCProfiles.set(CCProfiles.profile,CCProfiles.email);
TABS.bonus=[['construction','Construction'],['service','Service']];
if(cur.sub?.bonus==='review')cur.sub.bonus='construction';
V.bonus_construction=()=>nativeSlot18('jobboard','review-construction');
V.bonus_service=()=>nativeSlot18('jobboard','review-service');
V.construction_review=()=>nativeSlot18('jobboard','review-construction');
V.service_review=()=>nativeSlot18('jobboard','review-service');
redirects18.construction.review=['construction','review'];
redirects18.bonus={review:['bonus','construction']};
redirects18.tools.electrical=['tools','elec'];
const siteView21=V.marketing_site;
V.marketing_site=async()=>{
 const doc=new DOMParser().parseFromString(await siteView21(),'text/html');
 doc.querySelector('[data-list18="standout-source18"]')?.remove();
 return doc.body.innerHTML+fold18('positioning-reference21','Positioning details',await safe18('marketing_standout'));
};
V.construction_kpis=async()=>{
 const {B,jobs}=await cJobs();
 const groups=[['Construction, all jobs',jobs],['Commercial construction',jobs.filter(j=>/commercial/i.test(j.dept))],['Residential construction',jobs.filter(j=>/residential/i.test(j.dept))]];
 return '<p class="muted">Job Board data '+esc(B.updatedAt||'unknown')+' · next refresh '+esc(CCSchedule21.upcoming(B.updatedAt,B.nextRefresh)||'unknown')+'</p>'+groups.map(([title,list])=>'<section class="kpi-group21"><h2>'+esc(title)+'</h2>'+cTiles(cDept(list),'Summary')+(list.length?jobRows18(list):'<p>No jobs in this group in the current source.</p>')+'</section>').join('')+'<section><h2>Full job KPI board</h2>'+nativeSlot18('jobboard','construction')+'</section>';
};
// B1: render every wrap-up section; the old regex projection stranded sections.
V.construction_week=async()=>{
 const primary='<h2>This week</h2>'+await wrap18(/./);
 if(!WR.src)return primary;
 const doc=new DOMParser().parseFromString(WR.src,'text/html');
 doc.querySelectorAll('script,style,link,meta,title,iframe,object,embed,form').forEach(n=>n.remove());
 for(const node of doc.querySelectorAll('*'))for(const a of [...node.attributes])if(/^on/i.test(a.name)||a.name==='style'||a.name==='id'||(/^(?:href|src)$/i.test(a.name)&&/^\s*(?:javascript|data):/i.test(a.value)))node.removeAttribute(a.name);
 return primary+fold18('full-wrap-reference21','Full wrap-up source',doc.body.innerHTML)+source1204('https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+enc(ROOT+'/wrapup/wrapup.html'),'Original wrap-up as emailed');
};
const freshness21=showRouteFreshness;
showRouteFreshness=function(key,reads){
 freshness21(key,reads);
 const weekday=[1,2,3,4,5],daily=[0,1,2,3,4,5,6];let rules=null,explanation='';
 if(cur.tab==='permits')rules={weekday:2,hour:5,minute:30,notBefore:'2026-12-10T00:00:00-08:00'};
 else if(key==='construction_kpis'||cur.tab==='bonus'||/^(construction|service)_review$/.test(key))rules={weekday:1,hour:16,minute:15};
 else if(/_leadtime$|^service_materials$/.test(key))rules={days:weekday,times:['06:10','14:10','21:30']};
 else if(/^service_(dispatch|jobs|agreements|quotes|callbacks)$/.test(key))rules={days:daily,times:Array.from({length:15},(_,n)=>String(n+5).padStart(2,'0')+':00')};
 else if(key==='construction_field'||key==='service_reports'||key==='construction_visits')rules={days:daily,times:['06:20','17:30']};
 else if(cur.tab==='sales')rules={days:weekday,times:['12:20','16:20']};
 else if(key==='finance_score'||/^(construction|service)_metrics$/.test(key))rules={days:daily,times:['04:30']};
 else if(cur.tab==='marketing')rules={days:weekday,times:['19:00']};
 else if(/^(construction|service)_timecards$/.test(key))explanation='The existing hourly Maintenance job reads BuildOps Dispatch and Labor initial/updated entries with linked payroll allocations. Saved report links are retained. Next check: the existing hourly PC run; no separate Claude run is scheduled.';
 else if(cur.tab==='hr')explanation='Updated when orders or account records change; no scheduled refresh is expected.';
 else if(cur.tab==='tools')explanation='Shared tool source loads when opened; address requests are processed by the PC writer. No scheduled Claude refresh.';
 else if(cur.tab==='command')explanation='Own Microsoft data refreshes while this board is open; chat lists refresh on the PC at 05:52 and 18:52 daily. Writer receipts show their own source dates.';
 else if(cur.tab==='finance')explanation='Published finance comes from the 5 AM report emails; live balances are checked while open. Consult the source timestamp if the report has not arrived.';
 else if(/construction_(week|todo)$/.test(key))explanation='Wrap-up is written in the weekday Midday shift before the 1 PM email send; the board keeps the latest completed source.';
 else explanation='This view reads existing records while open. A source without an expected schedule requires checking its producer log.';
 const feed=[...reads].map(k=>mem[k]?.v).find(v=>v?.updatedAt||v?.updated||v?.checked_at||v?.asOf||v?.scorecard_as_of||v?.source_updated_at),stamp=feed?.updatedAt||feed?.updated||feed?.checked_at||feed?.asOf||feed?.scorecard_as_of||feed?.source_updated_at;
 const line=document.createElement('p');line.className='feed-schedule21';line.textContent=rules?(stamp?'':'Source timestamp unavailable; ')+CCSchedule21.explain(stamp||rules.notBefore||new Date().toISOString(),rules):explanation;
 sourceTop18.append(line);
 const producer=cur.tab==='bonus'||/^(construction|service)_review$/.test(key)||key==='construction_kpis'?'jobboard':/^service_(dispatch|jobs|agreements|quotes|callbacks)$/.test(key)?'maint':/_(field|visits|reports)$/.test(key)&&['construction','service'].includes(cur.tab)?'fieldreports':/_leadtime$|^service_materials$/.test(key)?'leadtime':key==='finance_score'||/^(construction|service)_metrics$/.test(key)?'scorecard':key==='marketing_site'?'site':null;
 if(producer){const epoch=CCProfiles.epoch;
  data('cadence21',()=>spJSON(board('infrastructure/feed-schedules.json'),'no-store'),2).then(metadata=>{if(epoch===CCProfiles.epoch&&cur.tab+'_'+sub()===key&&line.isConnected)line.textContent=CCCadence21.describe(metadata.feeds?.[producer]);},()=>{if(line.isConnected)line.textContent+=' · Observed PC schedule is unavailable until the shared writer publishes it.';});
 }
};
const route21=go;
go=function(tab,key){if(tab==='bonus'&&key==='review')key='construction';if(tab==='construction'&&key==='actions')key='todo';return route21(tab,key);};OMNI.go=go;
const nav21=paintNav;
const badgeRoutes21={...Object.fromEntries(Object.entries(CCBadgeInventory.actionable).flatMap(([area,items])=>Object.keys(items).map(key=>[area+'_'+key,items[key]]))),construction_todo:'Open To Do items in the construction wrap-up.',sales_mightbid:'Open Might Bid items.',permits_act:'Open permits with flags.',permits_permits:'Open permits with flags.',permits_insp:'Required or scheduled inspections.',permits_review:'Permits in review, corrections or resubmittal.',service_quotes:'Quotes awaiting approval.',construction_review:'Pending exception requests for Construction.',service_review:'Pending exception requests for Service.',bonus_construction:'Pending exception requests for Construction.',bonus_service:'Pending exception requests for Service.',bonus_act:'Pending exception requests.'};
window.CCBadgeRoutes21=badgeRoutes21;
paintNav=function(){
  nav21();
  for(const b of document.querySelectorAll('#sub [data-s]')){
    const route=cur.tab+'_'+b.dataset.s,criterion=badgeRoutes21[route];
    b.querySelectorAll('.n').forEach(n=>n.remove());
    if(criterion){const n=document.createElement('span');n.className='n';n.textContent=CCLayout21.badgeText(BADGE[route]??(route==='construction_todo'?BADGE.wrap_myweek:undefined));n.title=criterion+(n.textContent==='?'?' Count unavailable; check source status.':'');b.append(n);}
  }
  for(const b of document.querySelectorAll('#tabs [data-tab]')){
    if(!b.querySelector('[data-main-label]')){
      const badge=b.querySelector('.n');
      b.innerHTML='<span class="main-icon21" aria-hidden="true">'+(icons21[b.dataset.tab]||'▦')+'</span><span data-main-label>'+esc(names18[b.dataset.tab]||b.dataset.tab)+'</span>';
      if(badge)b.append(badge);
    }
    if(b.classList.contains('on'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    const area=b.dataset.tab,key=area==='command'?'command_today':area+'_act';
    b.querySelectorAll('.n').forEach(n=>n.remove());
    if(badgeRoutes21[key]&&CCLayout21.mainCount(area,CCProfiles.allowedTab)){const n=document.createElement('span');n.className='n';n.textContent=CCLayout21.badgeText(BADGE[key]);n.title=badgeRoutes21[key]+(n.textContent==='?'?' Count unavailable; check source status.':'');b.append(n);}
  }
};
const catalog21=syncToolCatalog;
function catalogFinal21(rows){const result=CCLayout21.visibleTools(rows);if(!result.some(t=>t.id==='loadcalc'))result.push({id:'loadcalc',name:'Omni Design Load',page:'boards/loadcalc/index.html',what:'Native room-by-room engineering review; replaces the legacy HeatWise launcher.'});return result.map(t=>t.id==='rebates'?{...t,page:'boards/rebates/index.html'}:t);}
toolCatalog=catalogFinal21(toolCatalog);
syncToolCatalog=async()=>{await catalog21();toolCatalog=catalogFinal21(toolCatalog);};
DYN.tools=()=>CCLayout21.visibleTools(toolCatalog).map(t=>[t.id,t.name]);
const badgeRefresh21=bgBadges;
bgBadges=async()=>{const badgeEpoch21=CCProfiles.epoch;await badgeRefresh21();if(badgeEpoch21!==CCProfiles.epoch){Object.keys(BADGE).forEach(k=>delete BADGE[k]);paintNav();return;}
 if(CCProfiles.allowedTab('permits'))try{const {permits,insp}=await cPermits();BADGE.permits_act=BADGE.permits_permits=permits.filter(p=>p.open&&p.flags.length).length;BADGE.permits_insp=insp.filter(i=>/required|scheduled/.test(i.status||'')).length;BADGE.permits_review=permits.filter(p=>/review|correction|resubmi/i.test([p.portalStatus,p.stage,p.lastChangeNote].join(' '))).length;}catch(e){toast('Permit badge source unavailable: '+e.message);}
 if(CCProfiles.allowedTab('service'))try{BADGE.service_quotes=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/quotes.json')).map(q=>({...q,department:'Service'}))).filter(q=>!q.approvedDate&&!/approved|declined/i.test(q.status||'')).length;}catch(e){toast('Quote badge source unavailable: '+e.message);}
 if(CCProfiles.allowedTab('bonus'))try{await window.CCExceptionRequests21();}catch(e){document.body.dataset.exceptionFeed21='unavailable';}
 paintNav();
};
V.sales_act=salesNeeds1204;
W.sales_act=()=>{};
// Keep retained renderer definitions for the history audit. Navigation uses native homes.
paintNav();
