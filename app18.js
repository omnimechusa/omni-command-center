/* Round 18: original data, actions and calculations at their new homes. */
'use strict';
const old18={...V},wire18={...W},dynamic18={...VD};
window.CCProfileChanged=()=>{Object.keys(mem).forEach(k=>delete mem[k]);Object.keys(BADGE).forEach(k=>delete BADGE[k]);SUNK={};RQ.folders=null;CCProfiles.resetRoute();window.CCV?.reset();window.__BOARD__=null;};
const indexRead18=L.serviceIndex17;
L.serviceIndex17=async()=>{const value=await indexRead18(),jobs=CCProfiles.filter(value.jobs||[]),ids=new Set(jobs.map(j=>j.jobId));return {...value,jobs,reports:(value.reports||[]).filter(r=>ids.has(r.jobId))};};
const leadRead18=L.lead;
L.lead=async()=>{const value=await leadRead18();if(CCProfiles.owner())return value;const docs=value.docs||{},allowed=new Set(CCProfiles.profile?.dataScope?.departments||[]);return {...value,docs:Object.fromEntries(Object.entries(docs).filter(([,v])=>!allowed.size||[...allowed].some(d=>String(v.department||v.board||'').toLowerCase().includes(d.toLowerCase()))))};};
const jobBoardRead18=L.jobBoard;
L.jobBoard=async()=>{const value=await jobBoardRead18();if(CCProfiles.owner())return value;return {...value,jobs:CCProfiles.filter(value.jobs||[])};};
const qboRead18=L.qbo;
const reviewRead18=mRev;
mRev=async()=>{const value=await reviewRead18();return {...value,reviews:value.reviews.filter(r=>!r.delayUntil||Date.parse(r.delayUntil)<=Date.now()),delayed:value.reviews.filter(r=>Date.parse(r.delayUntil)>Date.now())};};
L.qbo=async()=>{try{return await qboRead18();}catch(e){const last=await spJSON(board('finance/qbo/live.json'));if(!Number.isFinite(last.ap?.total)||!Number.isFinite(last.ar?.total)||!Array.isArray(last.cash))throw e;return {...last,sourceLabel:'QuickBooks API · last successful pull',__stale:when(last.asOf)};}};
const main18=['command','construction','service','permits','sales','finance','marketing','tools','hr','bonus'];
const names18={command:'Command',construction:'Construction',service:'Service',permits:'Permits',sales:'Sales',finance:'Finance',marketing:'Marketing',tools:'Tools',hr:'HR',bonus:'Bonus'};
const nav18=CCProfiles.roles.owner.tabs;
const labels18={command:['Today','Email','Work','Personal','Parking lot / Ideas','To Do','Claude incidents','Mgmt To Do','Systems Review'],
construction:['Needs you','This week','To Do','KPIs','Field Reports','Job/Visit Reports','Daily Check-Ins','Lead Times','Reports','Spend Watch'],
service:['Needs you','Dispatch today','Jobs','Agreements','Materials','Quotes awaiting approval','Callbacks & warranty','Reports','Spend Watch'],
permits:['Permits','Inspections','Review','Portals'],sales:['Needs you','Pending','Might bid','Follow-ups','Submitted','On hold'],
finance:['Needs you','Cash & cashflow','A/R & A/P','P&L & 2027 Plan','Scorecard','Payment Mix','QBO change log'],
marketing:['Needs you','Content queue','Site health','Review emails','Ideas','Systems','Leads'],hr:['Uniforms','Tool Accounts'],bonus:['Bonus review']};
for(const key of Object.keys(TABS))delete TABS[key];
for(const tab of main18)TABS[tab]=(nav18[tab]||[]).map((key,i)=>[key,labels18[tab]?.[i]||toolCatalog.find(t=>t.id===key)?.name||key]);
for(const tab of Object.keys(DYN))delete DYN[tab];
const removedTools18=new Set(['permits','leadtime','jobboard','dash']);
const cleanCatalog18=rows=>CCProfiles.profile&&!CCProfiles.owner()?rows.filter(x=>!x.ownerOnly):rows.filter(x=>!removedTools18.has(x.id));
toolCatalog=cleanCatalog18(toolCatalog);
const syncCatalog18=syncToolCatalog;
syncToolCatalog=async()=>{await syncCatalog18();toolCatalog=cleanCatalog18(toolCatalog);};
DYN.tools=()=>toolCatalog.filter(t=>CCProfiles.allowedTab('tools',t.id)).map(t=>[t.id,t.name]);
const redirects18={
 command:{inbox:['command','email'],drafts:['command','email'],queue:['command','work'],dash:['command','systems'],seats:['command','systems'],daily:['construction','checkins'],timecards:['construction','reports18']},
 construction:{reports:['construction','kpis'],jobs:['construction','kpis'],service:['service','jobs'],review:['bonus','review'],permits:['permits','permits'],insp:['permits','insp'],permitdesk:['permits','portals'],thursday:['construction','reports18'],spflags:['construction','spend'],sprecs:['construction','spend']},
 service:{leadtime:['service','materials'],maintenance:['service','reports'],bonus:['bonus','review'],spflags:['service','spend'],sprecs:['service','spend']},
 sales:{crm:['sales','submitted'],filing:['sales','submitted'],jobs:['construction','kpis'],bidboard:['sales','act']},
 finance:{cf:['finance','cash'],ap:['finance','ar'],plan:['finance','pl'],tools:['hr','tools']},
 marketing:{uniforms:['hr','uniforms'],standout:['marketing','site']},
 tools:{permits:['permits','portals'],leadtime:['construction','leadtime'],jobboard:['construction','kpis'],dash:['command','systems']}};
function home18(tab,key){
 if(tab==='wrap')return /^al-|^myweek$/.test(key)?['construction','todo']:/team-score|how-we/.test(key)?['bonus','review']:/permit/.test(key)?['permits','permits']:/equipment|orders|lead-times/.test(key)?['construction','leadtime']:['construction','week'];
 return redirects18[tab]?.[key]||[tab,key];
}
window.CCHomes18={resolve:home18};
const savedRoute18=store.get('route',null);
if(savedRoute18){const [tab,key]=home18(savedRoute18.tab,savedRoute18.sub?.[savedRoute18.tab]||'');if(TABS[tab])cur={...savedRoute18,tab,sub:{...savedRoute18.sub,[tab]:key}};}
const subs18=subsOf;
subsOf=tab=>(subs18(tab)||[]).filter(([key])=>CCProfiles.allowedTab(tab,key));
const go18=go;
go=function(tab,key){[tab,key]=home18(tab,key||'');if(!CCProfiles.allowedTab(tab,key||undefined))return toast('This page is not in your board profile.');go18(tab,key);};
OMNI.go=go;
const safe18=async key=>{try{return await (old18[key]||(()=>''))();}catch(e){return err(e);}};
// Tom 2026-12-10: primary starts open; secondary alone starts collapsed. New state namespace discards the R18 regression.
const fold18=(id,title,html,open)=>`<details class="list18" data-list18="${esc(id)}"${store.get('list21.'+id,open??!CCLayout21.secondary(id))?' open':''}><summary>${esc(title)}</summary><div class="list-body18">${html}</div></details>`;
const nativeSlot18=ccvSlot;
ccvSlot=(name,tab,opt)=>{const html=nativeSlot18(name,tab,opt);if(name==='paymix'||name==='jobboard'&&tab==='construction')return html;const title={qbo:'QBO change log',scorecard:'Scorecard',paymix:'Payment Mix',content:'Full content queue',jobboard:tab==='review'?'Bonus review details':'Service performance'}[name]||name;return fold18('native-view18/'+name+'/'+(tab||''),title,html);};
const split18=(left,right)=>`<div class="split18"><section>${left}</section><section>${right}</section></div>`;
function drawer18(id,label,count,body,main){
 const open=innerWidth>=1100&&store.get('drawer39.'+id,true);
 return `<div class="drawer-shell18 ${open?'drawer-open18':''}" data-drawer18="${id}"><div class="drawer-main18">${main}</div><button class="drawer-edge18 btn" data-x="drawer18" aria-controls="drawer-panel18-${esc(id)}" data-id="${id}" aria-expanded="${open}">${esc(label)} ${label==='Leads'?'':'<b>'+count+'</b>'} ${open?'▸':'◂'}</button><aside id="drawer-panel18-${esc(id)}" class="drawer-panel18"${open?'':' hidden'} aria-label="${esc(label)}"><div class="drawer-head33"><h2>${esc(label)}</h2><button class="btn" data-x="drawerClose33" aria-label="Close ${esc(label)}">Close</button></div>${body}</aside></div>`;
}
function setDrawer33(host,open){if(!host)return;const button=host.querySelector('.drawer-edge18'),panel=host.querySelector('.drawer-panel18');host.classList.toggle('drawer-open18',open);panel.hidden=!open;button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-controls',panel.id);const tail=button.lastChild;if(tail?.nodeType===3)tail.data=tail.data.replace(/[\u25b8\u25c2]$/,open?'\u25b8':'\u25c2');if(innerWidth>=1100)store.set('drawer39.'+host.dataset.drawer18,open);if(open)panel.querySelector('[data-x="drawerClose33"]')?.focus({preventScroll:true});else button.focus({preventScroll:true});}
X.drawer18=({id},button)=>setDrawer33(button.closest('[data-drawer18]'),button.getAttribute('aria-expanded')!=='true');
X.drawerClose33=(_,button)=>setDrawer33(button.closest('[data-drawer18]'),false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const host=document.activeElement?.closest?.('.drawer-open18');if(host){e.preventDefault();setDrawer33(host,false);}}});
const boardRead18=(path,key=path)=>data('r18.'+key,()=>spJSON(board(path),'no-store'),2);
const maint18=async()=>{const [skips,history]=await Promise.all(['skips','schedule-history'].map(k=>spJSON(board('maint/'+k+'.json'),'no-store').catch(e=>{if(!missing(e)&&!DEMO)throw e;return {docs:{}}})));const [trips,agreements,status,parts]=await Promise.all(['trips','agreements','status','parts'].map(x=>boardRead18('maint/'+x+'.json').catch(()=>null)));const rows=CCProfiles.filter(CCMaint.docs(trips).map(t=>({...t,history:history?.docs?.[t.id],skip:skips?.docs?.[t.id],department:t.department||'Maintenance'})));
 BADGE.service_todo=CCMaint.cycles(rows).active.filter(t=>t.color!=='green').length;
 window.CCBadges27?.counts.set('service_todo',BADGE.service_todo);
 return {trips:rows,agreements:CCProfiles.filter(CCMaint.docs(agreements).map(a=>({...a,department:'Maintenance'}))),status,parts};};
const fact18=(label,value)=>value==null||value===''?'':`<div class="s"><b>${esc(label)}</b> ${esc(typeof value==='object'?JSON.stringify(value):String(value))}</div>`;
function trip18(t){return `<article class="card ${t.lane==='late'?'bad':''}" data-id="${esc(t.id)}"><div class="t">${esc(t.job||'')} · ${esc(t.agreement||t.property||'Maintenance')}</div>${['agreementNo','plan','kind','customer','property','status','lane','next','last','due','quarter'].map(k=>fact18(k,t[k])).join('')}<details><summary>Visits (${t.visits?.length||0}) & purchase orders (${t.pos?.length||0})</summary>${(t.visits||[]).map(v=>`<div class="p">${Object.entries(v).map(([k,v])=>fact18(k,v)).join('')}</div>`).join('')}${(t.pos||[]).map(p=>`<div class="p">${Object.entries(p).map(([k,v])=>fact18(k,v)).join('')}</div>`).join('')}</details></article>`;}
function agreement18(a){return `<article class="card ${a.noTripsEver?'bad':a.nothingAhead?'flag':''}"><div class="t">${esc(a.no||'')} · ${esc(a.name||'Agreement')}</div>${Object.entries(a).filter(([k])=>!['id','name'].includes(k)).map(([k,v])=>fact18(k,v)).join('')}</article>`;}
function maintNeeds18(m){const f=CCMaint.flags(m.trips,m.agreements);return fold18('maint-late','Maintenance needs attention ('+f.late.length+')',f.late.map(trip18).join(''))+fold18('maint-order','Needs ordering ('+f.ordering.length+')',f.ordering.map(trip18).join(''))+fold18('maint-sold','Sold, nothing scheduled ('+f.sold.length+')',f.sold.map(agreement18).join(''));}
X.maintRefresh18=async()=>{await rpcOp('write',{path:'boards/maint/refresh.json',content:JSON.stringify({requestedAt:new Date().toISOString(),by:account?.username})});toast('Maintenance refresh requested.');};
V.service_dispatch=async()=>{const rows=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/visits.json')).map(v=>({...v,department:v.departmentName||''}))).filter(v=>/Service|Maintenance/i.test(v.departmentName||'')).filter(v=>{const ts=v.scheduledFor;const d=typeof ts==='number'?ymd(ts>1e11?ts:ts*1000):String(ts||'').slice(0,10);return d===todayYMD();}).sort((a,b)=>Number(!!(a.technicianId||a.technicianName))-Number(!!(b.technicianId||b.technicianName)));return '<h2>Dispatch today</h2>'+rows.map(v=>`<article class="card"><div class="t">${esc(v.visitNumber||v.id)}</div>${fact18('Assigned to',v.technicianName||v.technicianId||'Assignment not supplied by feed')}${['jobId','scheduledFor','status','technicianName','technicianId','technicianReport','notes','techReport'].map(k=>fact18(k,v[k])).join('')}</article>`).join('');};
V.service_agreements=async()=>{const m=await maint18(),done=m.trips.filter(t=>t.inThisQ&&t.lane==='done'),plan=m.trips.filter(t=>t.inThisQ&&!['skipped','canceled'].includes(t.lane));return '<button class="btn" data-x="maintRefresh18">Refresh maintenance</button>'+split18(
 fold18('new-agreements','New agreements',m.agreements.filter(a=>a.isNew).map(agreement18).join(''))+fold18('sold-agreements','Sold, nothing scheduled',m.agreements.filter(a=>a.noTripsEver).map(agreement18).join(''))+fold18('nothing-ahead','Nothing ahead',m.agreements.filter(a=>a.nothingAhead&&!a.noTripsEver).map(agreement18).join('')),
 '<h2>Done this quarter</h2>'+kpi(done.length,`${plan.length?Math.round(done.length/plan.length*100):0}% of ${plan.length} planned trips`)+m.agreements.filter(a=>a.doneThisQ).map(a=>fold18('done-agreement-'+a.id,a.name+' ('+a.doneThisQ+')',done.filter(t=>t.agreementId===a.id).map(trip18).join(''))).join(''));};
const quoteDate18=q=>{const v=q.sentDate||q.audit?.createdDateTime||q.createdDateTime||q.audit?.createdDate||q.createdDate;return typeof v==='number'?new Date(v>1e11?v:v*1000).toISOString():v||'';};
V.service_quotes=async()=>{
 const all=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/quotes.json')).map(q=>({...q,department:'Service'}))),rows=all.filter(CCMaint.awaitingApproval).sort((a,b)=>String(quoteDate18(a)).localeCompare(String(quoteDate18(b))));
 const card=q=>'<article class="card"><div class="t">'+esc(q.quoteNumber||q.number||q.name||q.id)+'</div>'+fact18('Amount',money(q.totalAmountQuoted??q.totalPrice??q.totalCost??q.total))+fact18('Status',q.internalApprovalStatus||q.status||'Not supplied')+fact18(q.sentDate?'Sent':'Created',quoteDate18(q))+'<div class="acts"><button class="btn" data-x="todo" data-t="'+esc('Review service quote '+(q.quoteNumber||q.number||q.id))+'">Add to my To Do</button>'+(q.webLink||q.url?'<a class="btn" href="'+esc(q.webLink||q.url)+'" target="_blank" rel="noopener">Open quote</a>':'')+'</div><details><summary>Source details</summary>'+Object.entries(q).filter(([k])=>!['audit','lines'].includes(k)).map(([k,v])=>fact18(k,v)).join('')+'</details></article>';
 BADGE.service_quotes=rows.length;
 return '<h2>Quotes awaiting approval</h2>'+(rows.map(card).join('')||'<p class="empty">No quotes explicitly awaiting approval in the current source.</p>')+fold18('quote-reference26','Other quotes / reference ('+(all.length-rows.length)+')',all.filter(q=>!CCMaint.awaitingApproval(q)).map(card).join(''));
};
V.service_callbacks=async()=>{const rows=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/callbacks.json')).map(j=>({...j,department:j.departments?.[0]?.name||'Service'})));return '<h2>Callbacks & warranty</h2>'+rows.map(j=>`<article class="card"><div class="t">${esc(j.customIdentifier||j.id)} · ${esc(j.jobName||j.customerPropertyName||'')}</div>${fact18('Original job',j.originalJobId||j.originalNumber||'Needs explicit original job ID')}${fact18('Original project',j.originalProjectId)}${fact18('Relationship',j.identityStatus)}${fact18('Callback hours',j.callbackHours??'Not in current scorecard export')}${fact18('Callback cost',j.callbackCost==null?'Not in current scorecard export':money(Number(j.callbackCost),2))}${fact18('Period',j.costPeriod)}${fact18('Status',j.status)}</article>`).join('');};
async function wrap18(pattern){const m=await wrapModel();if(!m)return '<div class="empty">Wrap-up unavailable.</div>';return (await Promise.all(m.sections.filter(s=>pattern.test(s.name)).map(async s=>`<section data-wrap-section18="${esc(s.key)}">${await dynamic18.wrap(s.key)}</section>`))).join('');}
V.construction_week=async()=>'<h2>This week</h2>'+await wrap18(/NEXT WEEK|WHO IS WHERE|COMING UP|SITE READINESS|HEADS UP/)+`<p>This week's wrap-up as emailed (SharePoint wrapup.html)</p><a class="btn" href="https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/${enc(ROOT+'/wrapup/wrapup.html')}" target="_blank" rel="noopener">Full wrap-up</a>`;
V.construction_todo=async()=>{const m=await wrapModel(),who=store.get('actionWho18','All'),groups=['All','Tom','Josh','Lucas','Crew'];if(!m)return '<div class="empty">No To Do list available.</div>';return `<h2>Construction To Do</h2><div class="muted">${esc(m.date)}</div><div class="kpis">${kpi(wMine(m).filter(a=>!isSunk(wKey(a))).length,'My open To Do items')}${kpi(m.actions.filter(a=>!isSunk(wKey(a))).length,'Open')}${kpi(m.actions.filter(a=>/TODAY/.test(a.due)).length,'Due today')}</div><div class="seg">${groups.map(x=>`<button class="${x===who?'on':''}" data-x="set" data-k="actionWho18" data-v="${x}">${x}</button>`).join('')}</div>`+
 fold18('action-groups18','To Do counts and responsibilities',((m.sections.find(s=>/ACTION LISTS/.test(s.name))||{}).subs||[]).map(g=>{const list=m.actions.filter(a=>a.group===g.name);return '<div class="card"><b>'+esc(g.name)+'</b>'+fact18('Responsibilities',g.note)+kpi(list.filter(a=>!isSunk(wKey(a))).length,'Open')+kpi(list.filter(a=>/TODAY/.test(a.due)).length,'Due today')+'</div>';}).join(''))+m.actions.filter(a=>who==='All'||(who==='Crew'?/CREW/.test(a.group):a.group===who.toUpperCase()||a.owner===who)).map(a=>wActCard(a,a.group==='TOM')).join('')+
 Object.entries(m.done).map(([group,text])=>fold18('done-actions-'+group,'Done since last email · '+group,'<b>Done since last email:</b> '+esc(text))).join('')+fold18('wrap-kpi18','This week vs last',m.kpis.map(k=>kpi(esc(k.v),k.l+(k.s?' · '+k.s:''))).join(''));};
V.construction_checkins=async()=>{const saved=await savedReports9('daily').catch(()=>[]);return await safe18('construction_checkins')+(saved.length?fold18('saved-daily18','Saved daily check-ins',reportCards9(saved,30)):'');};
W.construction_checkins=wire18.construction_checkins;
async function timecards18(){const rows=await savedReports9('timecard').catch(()=>[]);if(!rows.length)return safe18('command_timecards');return '<h2>Timecard Exceptions</h2>'+rows.map(r=>`<details class="card" data-timecard18><summary>${esc(r.subject||r.fileName||'Timecard report')}</summary>${fact18('Received',dts(r.received))}${fact18('From',r.from)}<div data-sheet18="${esc(r.id)}" data-path="${esc(r.file||'')}"><button class="btn" data-x="inlineSheet18" data-id="${esc(r.id)}">Open Excel table</button></div>${r.text?fold18('report-context-'+r.id,'Report context',esc(r.text)):''}<button class="btn" data-x="timecardReview10" data-id="${esc(r.id)}">Mark reviewed</button>${source1204(r.webUrl,'Open file')}</details>`).join('');}
V.construction_reports18=async()=>await safe18('construction_thursday')+await timecards18();
X.inlineSheet18=async d=>{const host=view.querySelector(`[data-sheet18="${CSS.escape(d.id)}"]`);if(!host||host.dataset.loaded)return;const file=host.dataset.path;if(!file.startsWith(reportFolder9)||file.split('/').includes('..'))return;host.textContent='Loading table…';const book=await readXlsx(await spBuf(file));host.innerHTML=Object.entries(book).map(([name,rows])=>'<h3>'+esc(name)+'</h3>'+tbl(rows[0]||[],rows.slice(1).map(r=>r.map(esc)))).join('');host.dataset.loaded='true';};
document.addEventListener('toggle',event=>{if(event.target.matches?.('[data-timecard18]')&&event.target.open){const host=event.target.querySelector('[data-sheet18]');if(host)void X.inlineSheet18({id:host.dataset.sheet18}).catch(e=>host.textContent=e.message);}},true);
V.construction_spend=async()=>split18(await spendFlagsView('Construction'),await spendRecsView('Construction'));
V.service_spend=async()=>split18(await spendFlagsView('Service'),await spendRecsView('Service'));
V.service_reports=async()=>split18(await safe18('service_reports'),await safe18('service_maintenance'));
W.service_reports=()=>{wire18.service_reports?.();wire18.service_maintenance?.();};
async function metricSections18(){const doc=new DOMParser().parseFromString(await safe18('construction_kpis'),'text/html'),parts={construction:'',service:'',bonus:''};let kind='construction';for(const n of [...doc.body.childNodes]){if(n.nodeName==='H2'){if(/^Service/.test(n.textContent))kind='service';else if(/Quarterly review/.test(n.textContent))kind='bonus';}parts[kind]+=n.outerHTML||esc(n.textContent);}return parts;}
V.construction_kpis=async()=>{const p=await metricSections18();return p.construction+await safe18('construction_jobs')+fold18('sales-job-status18','Proposal / job records',await safe18('sales_jobs'));};
W.construction_kpis=()=>wire18.construction_jobs?.();
V.service_jobs=async()=>{const m=await maint18(),p=CCProfiles.owner()?await metricSections18():{service:''},jobs=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/service-jobs.json')).map(j=>({...j,department:j.departments?.[0]?.name||'Service'}))).filter(j=>!/complete|closed|cancel/i.test(j.status||'')&&!j.serviceAgreementId&&!/maintenance|membership/i.test(j.jobTypeName||'')),active=m.trips.filter(t=>t.inThisQ&&['late','unscheduled','scheduled'].includes(t.lane));return split18(p.service+fold18('service-active18','Service jobs · repairs & diagnostics ('+jobs.length+')',jobs.map(j=>`<article class="card"><div class="t">${esc(j.customIdentifier||j.id)} · ${esc(j.jobName||j.issueDescription||j.customerPropertyName||'')}</div>${['status','customerName','customerPropertyName','jobTypeName','issueDescription'].map(k=>fact18(k,j[k])).join('')}<button class="btn" data-x="jobReports18" data-id="${esc(j.id)}">Job / visit reports</button>${!CCProfiles.owner()?`<button class="btn" data-x="requestException26" data-job="${esc(j.customIdentifier||j.id)}">Request exception</button>`:''}</article>`).join(''))+await safe18('service_jobs'),
 '<h2>Maintenance trips this quarter</h2>'+['late','unscheduled','scheduled'].map(l=>fold18('trips-'+l,l.charAt(0).toUpperCase()+l.slice(1)+' ('+active.filter(t=>t.lane===l).length+')',active.filter(t=>t.lane===l).map(trip18).join(''))).join('')+fold18('trips-skipped','Skipped ('+m.trips.filter(t=>t.lane==='skipped').length+')',m.trips.filter(t=>t.lane==='skipped').map(trip18).join('')));};
W.service_jobs=wire18.service_jobs;
V.bonus_review=async()=>{const p=await metricSections18();return '<p>Pick <b>Service</b> in the list switch to see the service techs.</p>'+await safe18('bonus_review')+p.bonus;};
W.bonus_review=wire18.bonus_review;
V.finance_cash=async()=>await safe18('finance_cash')+fold18('cashflow18','Cashflow',await safe18('finance_cf'));
V.finance_ar=async()=>split18(await safe18('finance_ar'),await safe18('finance_ap'));
V.finance_pl=async()=>await safe18('finance_pl')+fold18('plan18','2027 Plan',await safe18('finance_plan'));
V.hr_tools=old18.finance_tools;W.hr_tools=wire18.finance_tools;
V.hr_uniforms=old18.marketing_uniforms;W.hr_uniforms=wire18.marketing_uniforms;
V.sales_submitted=async()=>await safe18('sales_submitted')+fold18('crm18','CRM queue',await safe18('sales_crm'))+fold18('filing18','Filing log',await safe18('sales_filing'));
W.sales_submitted=()=>{wire18.sales_submitted?.();wire18.sales_crm?.();wire18.sales_filing?.();};
V.permits_permits=async()=>await safe18('construction_permits')+await wrap18(/PERMITS/);
V.permits_insp=old18.construction_insp;
const permitState56=p=>String(p.status||p.portalStatus||p.stage||'').replaceAll('_',' ').toLowerCase();
const permitRank56=p=>{
 const status=permitState56(p);
 if(/fail/.test(status))return 0;
 if(/correction/.test(status)&&!/review/.test(status))return 1;
 if(/correction|review|scheduled|idle|required|due/.test(status))return 2;
 if(/passed|issued|rough.in/.test(status))return 3;
 return 4;
};
const permitCanceled56=(p,P)=>{
 const job=P.jobs?.[p.jobId||p.buildopsJobId||p.jobNumber]||{};
 return p.jobCanceled===true||/cancelled|canceled/i.test(String(p.buildopsJobStatus||p.jobStatus||p.buildops?.status||job.status||''));
};
async function permitModel56(){
 const P=await L.permits(),permits=Object.entries(P.permits||{}).map(([id,p])=>({id,...p})).filter(p=>!permitCanceled56(p,P));
 const ids=new Set(permits.map(p=>p.id)),numbers=new Set(permits.map(p=>p.permitNumber));
 const insp=Object.entries(P.inspections||{}).map(([id,i])=>({id,...i})).filter(i=>!permitCanceled56(i,P)&&(!i.permitId||ids.has(i.permitId))&&(!i.permitNumber||numbers.has(i.permitNumber)||!i.permitId));
 return {P,permits,insp};
}
function inspectionCard56(i){
 const rank=permitRank56(i),tone=rank<2?'bad':rank===2?'flag':rank===3?'good':'';
 return '<article class="card '+tone+'" data-inspection56="'+esc(i.id)+'"><h3>'+esc(i.project||i.type||i.milestone||'Inspection')+'</h3>'+CCUI.bubbles([{text:permitStatus(i.status),tone:rank<2?'bad':rank===2?'amber':rank===3?'good':'plain'},{text:i.date||i.requiredBy,tone:'info'},{text:i.permitNumber},{text:i.jurisdiction}])+'<p>'+esc(i.notes||i.reason||'')+'</p><button class="btn" data-x="todo" data-t="'+esc('Inspection '+(i.type||i.milestone||'')+' '+(i.permitNumber||''))+'">To Do</button></article>';
}
window.CCPermits56={model:permitModel56,rank:permitRank56,canceled:permitCanceled56,inspectionCard:inspectionCard56};
V.permits_review=async()=>{const {permits,insp}=await permitModel56();return '<h2>Plan review / corrections / resubmittal</h2>'+insp.filter(i=>permitRank56(i)===0).sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(inspectionCard56).join('')+permits.filter(p=>/review|correction|resubmi/i.test(permitState56(p))).sort((a,b)=>permitRank56(a)-permitRank56(b)).map(p=>cPermitCard({...p,flags:p.flags||[],portalUrl:p.portalUrl||''}).replace('class="card flag"','class="card '+(permitRank56(p)<2?'bad':'flag')+'"')).join('');};

V.permits_portals=async()=>{
 const p=await L.permits();
 const checkedPortal=(id,x)=>[x.lastChecked,...Object.values(p.permits||{}).filter(r=>r.portalId===id).map(r=>r.lastChecked),...Object.values(p.inspections||{}).filter(r=>r.portalId===id).map(r=>r.lastChecked)].filter(t=>Number.isFinite(Date.parse(t))).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
 const portalState=v=>/^error/i.test(v)?"Couldn't check":/^expired/i.test(v)?'Expired':/login|sign.in/i.test(v)?'Needs login':String(v).replaceAll('_',' ');
 return '<h2>Jurisdiction portals</h2><div class="portal-grid35">'+[...Object.entries(p.portals||{}).map(([id,x])=>[id,{...x,lastChecked:checkedPortal(id,x)}]).sort((a,b)=>String(a[1].lastChecked||'').localeCompare(String(b[1].lastChecked||''))).reduce((map,pair)=>{
  const [id,x]=pair,key=String(x.jurisdiction||id).toLowerCase().replace(/\(.*?\)|city of|accela|\bdls\b/g,'').replace(/\W/g,'');
  return map.set(key,pair);
 },new Map()).values()].map(([id,x])=>
  '<article class="card"><h3>'+esc(x.jurisdiction||String(id).replaceAll('-',' '))+'</h3>'+
  (x.loginStatus?'<span class="pill">'+esc(portalState(x.loginStatus))+'</span>':'')+
  fact18('Last checked',x.lastChecked?dts(x.lastChecked):null)+
  '<div class="acts">'+source1204(x.url,'Open portal')+'<button class="btn" data-x="portalRefresh18" data-id="'+esc(id)+'">Check status</button></div></article>').join('')+'</div>'+fold18('permit-desk18','Permit Desk records','<p>Embedded Permit Desk unavailable.</p>'+source1204('https://claude.ai/artifact/3gYprmbqJCQmXFg32ktdD7','Open full page'));
};
W.permits_portals=wire18.construction_permitdesk;
X.portalRefresh18=async d=>{delete mem.permits;const p=await L.permits();toast((p.portals?.[d.id]?.jurisdiction||d.id)+' refreshed');render();};

// Group the existing lead-time markup without changing status/order calculations.
async function groupedLead18(dept){
 const [lead,alerts]=await Promise.all([L.lead(),L.leadAlerts().catch(()=>({}))]),rows=leadTimes.rowsFrom(lead,dept),groups=new Map();
 rows.forEach(r=>{const key=r.job||r.project||'Unassigned';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);});
 const all=await renderLeadTimes(dept),doc=new DOMParser().parseFromString(all,'text/html');
 const nodes=[...doc.querySelectorAll('tr[id]')].filter(n=>!n.id.startsWith('olt-today-'));
 if(!nodes.length)return fold18('lead-'+dept,'Lead times by job',all);
 const summaryDoc=doc.cloneNode(true);summaryDoc.querySelectorAll('tr[id]').forEach(n=>n.remove());
 // Item rows belong to their job below. Do not leave empty source tables and
 // orphaned job headings ahead of the real, actionable groups.
 summaryDoc.querySelectorAll('tr.olt-group').forEach(n=>n.remove());
 for(const table of summaryDoc.querySelectorAll('table'))if(!table.querySelector('tbody tr')){const wrapper=table.closest('.olt-scroll')||table,heading=wrapper.previousElementSibling;if(heading?.matches('h2,h3'))heading.remove();wrapper.remove();}
 return fold18('lead-controls-'+dept,'Lead Times filters',summaryDoc.body.innerHTML)+[...groups].map(([job,items])=>{
  const issues=leadTimes.alertsFor(items,alerts),worst=issues.some(a=>a.severity==='red')?'Late':issues.length?'Needs attention':'On track',dates=items.map(x=>x.eta||x.neededBy).filter(Boolean).sort();
  const body=items.map(r=>{const row=nodes.find(n=>n.querySelector('[data-id]')?.dataset.id===r.id);return row?'<div class="olt-scroll"><table>'+row.outerHTML+'</table></div>':`<article class="card"><div class="t">${esc(r.item)}</div>${Object.entries(r).map(([k,v])=>fact18(k,v)).join('')}</article>`;});
  const settled=items.map((r,i)=>({r,h:body[i]})).filter(x=>/delivered|closed|cancel|settled/i.test(x.r.status||x.r.stage||''));
  return fold18('lead-'+dept+'-'+job,job+' · '+items.length+' items · '+worst+(dates[0]?' · next '+dates[0]:''),body.filter((_,i)=>!settled.some(x=>x.r===items[i])).join('')+fold18('settled-'+dept+'-'+job,'Settled ('+settled.length+')',settled.map(x=>x.h).join('')));
 }).join('');
}
V.construction_leadtime=async()=>await groupedLead18('construction')+await wrap18(/ORDERS|EQUIPMENT|LEAD TIMES/);
function revealLead18(){const id=store.get('lead-job18',''),job=id&&[...view.querySelectorAll('[data-list18]')].find(d=>d.dataset.list18===id);if(job){job.open=true;job.scrollIntoView({block:'start'});store.set('lead-job18','');}const row=view.querySelector('.olt-highlight');if(row){let d=row.closest('details');while(d){d.open=true;d=d.parentElement?.closest('details');}row.scrollIntoView({block:'center'});}}
W.construction_leadtime=()=>{wire18.construction_leadtime?.();revealLead18();};
V.service_materials=async()=>{
 const m=await maint18(),focus=CCMaint.focus;CCMaint.focus=null;
 const trips=focus?m.trips.filter(t=>t.id===focus):m.trips;
 const parts=CCMaint.parts(trips,m.parts,todayYMD()),annual=store.get('annualParts18','trip')==='annual';
 const right=parts===null?'<div class="muted">Item parts list is not available yet. Showing trip-level needsOrder flags.</div>'+trips.filter(t=>t.needsOrder).map(trip18).join(''):
 '<div class="seg"><button class="btn" data-x="set" data-k="annualParts18" data-v="trip">Per-trip items</button><button class="btn" data-x="set" data-k="annualParts18" data-v="annual">Annual filter drop</button></div>'+parts.filter(p=>focus||p.annual===annual).map(p=>`<article class="card"><div class="t">${esc(p.job)} · ${esc(p.item)}</div>${Object.entries(p).map(([k,v])=>fact18(k,v)).join('')}${p.verify?'<b>Verify on next trip</b>':''}</article>`).join('');
 return split18(await groupedLead18('service'),'<h2>Maintenance · needs ordering</h2>'+(focus?trips.map(trip18).join(''):'')+right);
};
W.service_materials=()=>{wire18.service_leadtime?.();revealLead18();};
V.service_act=async()=>{const m=await maint18(),base=await safe18('service_act');BADGE.service_act=CCMaint.needs(m.trips,m.agreements)+(BADGE.service_leadtime||0);return base+maintNeeds18(m);};

// Work/Personal use the same active seat and include both sides of the exchange.
const workCard18=workCard;
workCard=function(w){const r=workCard18({...w,seat:SEAT.primary})+(w.seat&&w.seat!==SEAT.primary?'<div class="s">Conversation source seat: '+esc(w.seat)+'</div>':'');const tuple=mem.chats?.v?.chats?.find(c=>c[0]===w.chat),exchange=tuple?.[7]||{};
 const human=exchange.human||exchange.lastHuman||w.last?.h,assistant=exchange.assistant||exchange.lastAssistant||w.last?.a;
 return r.replace('<textarea',`${human||assistant?`<details class="chat-exchange18"><summary>Latest conversation</summary>${human?`<div class="chat-preview18"><b>You</b> ${esc(human)}</div>`:''}${assistant?`<div class="chat-preview18"><b>${esc(SEAT.primary)}</b> ${esc(assistant)}</div>`:''}</details>`:''}<textarea`);
};
const newChat18=personal=>`<details class="new-chat18"><summary class="btn">New chat</summary><textarea id="new-chat18" rows="3" placeholder="What would you like to work on?"></textarea>${personal?'':`<select id="new-project18">${PROJECTS.filter(p=>!isPersonalChat('',p[0],'')).map(p=>`<option>${esc(p[0])}</option>`).join('')}</select>`}<button class="btn pri" data-x="newChat18" data-personal="${personal}">Queue new chat</button></details>`;
X.newChat18=async d=>{const text=document.getElementById('new-chat18')?.value.trim();if(!text)return;const project=d.personal==='true'?'Personal Assistant':document.getElementById('new-project18')?.value||'Org Instructions';await queueAdd({kind:'newchat',title:text.split(/\s+/).slice(0,9).join(' '),text,project,projectId:PROJ[project]||PCMD});toast('New chat queued.');render();};
V.command_work=async()=>newChat18(false)+await safe18('command_work')+fold18('queue18','Queue activity',await safe18('command_queue'));
V.command_personal=async()=>newChat18(true)+await safe18('command_personal');

// Draft replies retain signatures and never call a send endpoint.
X.rqreply=async d=>{const c=RQ.cards[d.c],text=document.querySelector(`[data-rqt="${CSS.escape(d.c)}"]`)?.value.trim();if(!c||!text)return toast('Type a reply first');const draft=await newSignedReply(c.gid,d.kind,text,['Mail.ReadWrite']);await rqSave(c,{draftId:draft.id,status:'open',draft:text,draftedAt:new Date().toISOString()});toast('Reply draft saved in Outlook.');};
OMNI.sendDraft=async id=>OMNI.mail(id);
const sendReply18=OMNI.sendReply;
OMNI.sendReply=(id,kind,now,button)=>sendReply18(id,kind,false,button);
const refreshChats18=X.refreshChats;
X.refreshChats=async()=>{if(CCProfiles.owner())return refreshChats18();await queueAdd({kind:'refresh-chats',title:'Refresh my chats',text:'Refresh my chat list, including my last message and Claude reply, into my own profile folder.'});toast('Chat refresh queued for your board task.');};
X.mrevsend=async d=>{const {reviews,delayed,link}=await mRev(),r=[...reviews,...delayed].find(x=>x.id===d.id);if(!r)return;const value=(key,fallback)=>MK.typed[key+'_'+r.id]??fallback;const draft=await gw('/me/messages',{method:'POST',body:{subject:value('mrs',r.subject),body:{contentType:'HTML',content:revHtml(value('mrb',r.body),link)},toRecipients:[{emailAddress:{address:value('mrt',r.email)}}]}},['Mail.ReadWrite'],'Saving review draft');await dbUpdate('marketing','reviews',r.id,{draftId:draft.id,status:'drafted'});toast('Review draft saved.');render();};
X.reviewDelay18=async d=>{const until=new Date(Date.now()+14*864e5).toISOString();await dbUpdate('marketing','reviews',d.id,{delayUntil:until});render();};
V.marketing_reviews=async()=>{const {delayed,link}=await mRev(),html=await safe18('marketing_reviews')+(delayed.length?fold18('delayed-reviews18','Delayed review emails',delayed.map(r=>fact18('Delayed until',dayS(r.delayUntil))+revCard(r,link)).join('')):'');return html.replace(/(<button[^>]+data-x="mrevcancel"[^>]+data-id="([^"]+)"[^>]*>)/g,`<button class="btn" data-x="reviewDelay18" data-id="$2">Delay 2 weeks</button>$1`);};

L.inboxFull=()=>data('inboxFull',()=>CCLayout21.allPages('/me/mailFolders/inbox/messages?$top=100&$orderby=receivedDateTime desc&$select=id,internetMessageId,subject,from,receivedDateTime,isRead,uniqueBody,bodyPreview,body,conversationId,parentFolderId,webLink,hasAttachments',g),2);
L.drafts=()=>data('drafts',()=>g('/me/mailFolders/drafts/messages?$filter=createdDateTime ge '+new Date(Date.now()-14*864e5).toISOString()+'&$top=100&$select=id,subject,body,bodyPreview,toRecipients,createdDateTime,lastModifiedDateTime,webLink,hasAttachments&$expand=attachments($select=id,name,contentType)'),2);
const cleanMail=html=>sanitize(html);
async function drafts18(){const d=await L.drafts();return (d.value||[]).filter(m=>Date.parse(m.createdDateTime||m.lastModifiedDateTime||m.receivedDateTime)>=Date.now()-14*864e5).map(m=>`<article class="card"><div class="t">${esc(m.subject)}</div>${fact18('To:',(m.toRecipients||[]).map(x=>x.emailAddress?.name&&x.emailAddress?.address?x.emailAddress.name+' <'+x.emailAddress.address+'>':x.emailAddress?.name||x.emailAddress?.address).join(', '))}${fact18("Preview",m.bodyPreview)}<div class="mailbody">${cleanMail(m.body?.content||'')}</div>${(m.attachments||[]).map(a=>`<a class="btn" target="_blank" rel="noopener" href="https://outlook.office.com/mail/deeplink/compose/${encodeURIComponent(m.id)}">${esc(a.name)}</a>`).join('')}${source1204(m.webLink,'Open draft')}</article>`).join('')||'<div class="empty">No drafts in the last 14 days.</div>';}
V.command_email=async()=>{
 filingMap18=await boardRead18('cc/filing-map.json').catch(()=>null);
 const html=await safe18('command_email'),drafts=await drafts18().catch(e=>err(e)),messages=(await L.inboxFull()).value||[];
 const doc=new DOMParser().parseFromString(html,'text/html');
 for(const card of doc.querySelectorAll('[data-card]')){const context=RQ.cards[card.dataset.card],source=messages.find(m=>m.internetMessageId===context?.imid);if(!source)continue;const body=card.querySelector('.fold .quote');if(body){const old=body.innerHTML;body.innerHTML=cleanMail(source.body?.content||source.bodyPreview||'')+(old?'<details><summary>Drafting context</summary>'+old+'</details>':'');}const thread=card.querySelector('.thr');if(thread){const details=doc.createElement('details');details.innerHTML='<summary>Earlier emails in this thread</summary>';thread.before(details);details.append(thread);const earlier=messages.filter(m=>m.id!==source.id&&((m.conversationId&&m.conversationId===source.conversationId)||normSubj(m.subject)===normSubj(source.subject)));for(const m of earlier)details.insertAdjacentHTML('beforeend',`<article><b>${esc(m.from?.emailAddress?.name||'')}</b> ${esc(m.subject)}<p>${esc(m.bodyPreview||'')}</p>${fact18("Preview",m.bodyPreview)}<div class="mailbody">${cleanMail(m.body?.content||'')}</div></article>`);}}
 const inbox=messages.map(m=>`<article class="card inbox21"><div class="row"><b>${esc(m.subject||'(no subject)')}</b>${m.isRead?'':'<span class="pill">Unread</span>'}</div><div class="s">${esc(m.from?.emailAddress?.name||m.from?.emailAddress?.address||'')} · ${esc(dayS(m.receivedDateTime))}</div><p>${esc(m.bodyPreview||'')}</p><div class="acts">${source1204(m.webLink,'Open email')}</div></article>`).join('')||'<div class="empty">Your inbox is empty.</div>';
 return fold18('inbox21','Inbox ('+messages.length+')',inbox,true)+fold18('drafts18','Drafts · last 14 days',drafts,false)+fold18('reply-queue21','Reply work',doc.body.innerHTML,false);
};
let filingMap18=null;
window.CCOriginalPredictor24=fpPredict;
fpPredict=function(folders,subject,from){
 const model=filingMap18?.mapping;if(!model)return null;
 const sender=String(from||'').toLowerCase(),features=['sender:'+sender,'domain:'+sender.split('@').pop(),...fpWords(subject).map(w=>'keyword:'+w)];
 if(/\b(?:fantasy|nfl|pro football|sleeper|lineup)\b/i.test(subject+' '+sender)){
  const folder=(folders||[]).find(f=>/^personal$/i.test(f.displayName||f.name||f.path));if(folder)return {folder:{id:folder.id,name:folder.path||folder.displayName||folder.name},why:'Personal · pro football / fantasy mail',close:false,alts:[]};
 }
 const hits=features.map((key,index)=>({key,index,hit:model[key]})).filter(x=>x.hit?.folderId);
 hits.sort((a,b)=>(a.index<2?0:1)-(b.index<2?0:1)||(b.hit.count/b.hit.total)-(a.hit.count/a.hit.total)||b.hit.count-a.hit.count);
 const best=hits[0];if(!best)return null;
 return {folder:{id:best.hit.folderId,name:best.hit.folderName},why:best.hit.reason+' ('+best.key+')',close:false,alts:hits.slice(1,3).map(x=>({id:x.hit.folderId,name:x.hit.folderName,path:x.hit.folderName}))};
};
const rqCard18=rqCard;
rqCard=function(c,key,rest){if(String(c.draftedBy||'').startsWith('pc-codex/'))return rqCard18(c,key,rest);const learned=fpPredict(FOLDERS_NOW(),c.subject,c.from);if(!c.folder?.id){c.folder=learned?.folder||{};c.folderWhy=learned?.why||'';}c.alts=c.alts?.length?c.alts:learned?.alts||[];return rqCard18(c,key,rest);};

// A distinct waiting list; others' actions never become Tom's work rows.
const otherAction18=t=>/^(?:Jack|Josh|Lucas|Tim|Liz|Crew|Paul|Dillon|Brian|Kaydin|Quentin|Roland)\b\s+(?:to\b|needs? to\b|will\b|must\b)/i.test(t||'');
L.todoBoard1204=()=>data('todoBoard1204',async()=>{const list=await mainList();if(!list)return {lists:[],source:'Live Microsoft To Do',asOf:new Date().toISOString()};return {source:'Live Microsoft To Do',asOf:new Date().toISOString(),lists:[{list,tasks:(await L.tasks(list.id)).value||[]}]};},2);
async function waiting18(create=false){let lists=(await L.lists()).value||[],list=lists.find(x=>x.displayName==='Waiting on others');if(!list&&create){list=await g('/me/todo/lists',{method:'POST',body:{displayName:'Waiting on others'}});delete mem.lists;}return list;}
const addTodo18=todoAdd;
todoAdd=async function(title,due,listId){if(otherAction18(title)&&(!listId||listId===(await mainList())?.id))listId=(await waiting18(true)).id;return addTodo18(title,due,listId);};
X.waitingCreate18=async()=>{await waiting18(true);render();};
V.command_todo=async()=>{const original=await safe18('command_todo'),doc=new DOMParser().parseFromString(original,'text/html'),list=await waiting18(true).catch(()=>null),tasks=list?(await L.tasks(list.id)).value||[]:[],source=(todoGroup1204(await L.todoBoard1204())?.tasks||[]).filter(t=>otherAction18(t.title));
 doc.querySelectorAll('.card').forEach(c=>{if(otherAction18(c.querySelector('.t')?.textContent))c.remove();});
 const content=[...tasks,...source].map(t=>`<article class="card"><div class="t">${esc(t.title)}</div>${fact18('Person',(t.title.match(/^(\w+)/)||[])[1])}${fact18('Due',t.dueDateTime?.dateTime?.slice(0,10))}${fact18('Details',t.body?.content)}${source.includes(t)?`<button class="btn" data-x="moveWaiting18" data-id="${esc(t.id)}">Move to Waiting on others</button>`:''}</article>`).join('')||'<div class="empty">Nothing waiting.</div>';
 return drawer18('waiting','Waiting on others',tasks.length+source.length,list?content:'<button class="btn" data-x="waitingCreate18">Create Waiting on others</button>'+content,fold18('my-todo18','My actions',doc.body.innerHTML));
};
X.moveWaiting18=async d=>{const main=await mainList(),waiting=await waiting18(true),original=((await L.tasks(main.id)).value||[]).find(t=>t.id===d.id);if(!original||!otherAction18(original.title))return;
 const origin='/me/todo/lists/'+encodeURIComponent(main.id)+'/tasks/'+encodeURIComponent(original.id),marker='Source task: '+original.id;
 const existing=((await L.tasks(waiting.id)).value||[]).find(t=>t.body?.content?.includes(marker));
 const payload={};for(const key of ['title','importance','dueDateTime','startDateTime','recurrence','isReminderOn','reminderDateTime','categories'])if(original[key]!=null)payload[key]=original[key];
 payload.body={contentType:original.body?.contentType||'text',content:(original.body?.content||'')+'\n\n'+marker};
 const copied=existing||await g('/me/todo/lists/'+encodeURIComponent(waiting.id)+'/tasks',{method:'POST',body:payload});
 const target='/me/todo/lists/'+encodeURIComponent(waiting.id)+'/tasks/'+encodeURIComponent(copied.id);
 // Preserve all checklist/resource children before retiring the source task.
 for(const collection of ['checklistItems','linkedResources']){
  const [oldRows,newRows]=await Promise.all([g(origin+'/'+collection),g(target+'/'+collection)]),used=new Set();
  for(const item of oldRows.value||[]){const fields=collection==='checklistItems'?['displayName','isChecked']:['applicationName','displayName','externalId','webUrl'],body=Object.fromEntries(fields.filter(k=>item[k]!=null).map(k=>[k,item[k]]));
   const match=(newRows.value||[]).findIndex((x,i)=>!used.has(i)&&fields.every(k=>x[k]===item[k]));if(match>=0)used.add(match);else await g(target+'/'+collection,{method:'POST',body});
  }
 }
 const confirmed=await g(target);if(confirmed.title!==original.title||!confirmed.body?.content?.includes(marker))throw Error('The waiting task could not be confirmed. The original is still open.');
 await g(origin,{method:'PATCH',body:{status:'completed'}});delete mem['tasks.'+main.id];delete mem['tasks.'+waiting.id];delete mem.todoBoard1204;toast('Moved to Waiting on others. Original retained in completed tasks.');render();
};
async function leads18(dept){const rows=await L.leads();return rows.filter(m=>{const text=[m.subject,m.bodyPreview].join(' ');return dept==='service'?/\bservice|repair|maintenance|diagnos/i.test(text):!/\bservice|repair|maintenance|diagnos/i.test(text);});}
async function leadDrawer18(dept,main){try{const rows=await leads18(dept);return drawer18(dept+'-leads','Leads',rows.length,rows.map(leadCard).join(''),main);}catch(e){return drawer18(dept+'-leads','Leads',0,err(e),main);}}
for(const tab of ['sales','service'])for(const [key] of TABS[tab]){const original=V[tab+'_'+key];if(original)V[tab+'_'+key]=async()=>leadDrawer18(tab==='sales'?'construction':'service',await original());}
V.marketing_leads=async()=>'<h2>Sales + Service leads</h2>'+split18(fold18('construction-leads','Construction', (await leads18('construction')).map(leadCard).join('')),fold18('service-leads','Service',(await leads18('service')).map(leadCard).join('')));

L.calendar=()=>data('cal',()=>{const start=new Date();start.setHours(0,0,0,0);const end=new Date(start);end.setDate(end.getDate()+2);return g('/me/calendarView?startDateTime='+start.toISOString()+'&endDateTime='+end.toISOString()+'&$top=200&$orderby=start/dateTime&$select=id,subject,start,end,location,isAllDay,webLink,isOrganizer,organizer,attendees,responseStatus',{headers:{Prefer:'outlook.timezone="UTC"'}});},2);
const following18=e=>{const me=CCProfiles.owner()?CCOwner22.boardIdentity():account?.username?.toLowerCase(),mine=(e.attendees||[]).filter(a=>a.emailAddress?.address?.toLowerCase()===me);if(e.isOrganizer||e.organizer?.emailAddress?.address?.toLowerCase()===me||mine.some(a=>a.type==='required'))return false;return ['none','notResponded'].includes(e.responseStatus?.response)||mine.some(a=>a.type==='optional');};
async function needsRows18(){
 const rows=[];rows.errors=[];
 for(const tab of ['construction','service','permits','sales','finance','marketing']){
  if(!CCProfiles.allowedTab(tab))continue;
  const key=tab==='permits'?'permits':'act';
  let raw;try{raw=tab==='permits'?await V.permits_permits():await safe18(tab+'_act');}catch(error){rows.errors.push(error);continue;}
  const doc=new DOMParser().parseFromString(raw,'text/html'),cards=[...doc.querySelectorAll('.card.flag,.card.bad,.card.you,.glance6')],unique=cards.filter(c=>!cards.some(p=>p!==c&&p.contains(c)));
  if(unique.length)rows.push({sec:tab,sub:key,t:unique.length+' '+names18[tab]+' items need you',why:unique.slice(0,2).map(c=>c.querySelector('.t')?.textContent||'').join(' · '),lvl:'',tag:'Needs you'});
 }
 if(CCProfiles.allowedTab('service'))try{const m=await maint18(),f=CCMaint.flags(m.trips,m.agreements);for(const [key,list] of Object.entries(f))if(key!=='ordering'&&list.length)rows.push({sec:'service',sub:key==='sold'?'agreements':key==='ordering'?'materials':'todo',t:list.length+' maintenance '+({late:'visits needing attention',ordering:'orders to place',sold:'agreements without visits'}[key]),lvl:key==='late'?'late':'hold',tag:'Maintenance'});}catch(error){rows.errors.push(error);}
 return rows;
}
async function today18(){
 const all=CCProfiles.owner()?await glance6().catch(()=>[]):[],extra=await needsRows18();
 // Existing granular lead alerts are replaced by one job rollup.
 const rows=all.filter(x=>!x.cal&&x.sub!=='leadtime'&&!(x.sec==='command'&&x.sub==='todo'&&otherAction18(x.t)));
 const [lead,alerts]=await Promise.all([L.lead().catch(()=>null),L.leadAlerts().catch(()=>({}))]);
 if(lead)for(const dept of ['construction','service'].filter(t=>CCProfiles.allowedTab(t))){
  const groups=new Map(),items=leadTimes.rowsFrom(lead,dept),lookup=new Map(items.map(x=>[x.id,x]));
  for(const alert of leadTimes.alertsFor(items,alerts).filter(a=>['red','amber'].includes(a.severity))){const r=lookup.get(alert.itemId);if(!r)continue;const key=r.job||'Unassigned';if(!groups.has(key))groups.set(key,{ids:new Set(),red:false,rules:new Set()});const g=groups.get(key);g.ids.add(r.id);g.red||=alert.severity==='red';g.rules.add(LEAD_RULE6[alert.rule]||alert.rule);}
  for(const [job,g] of groups)rows.push({sec:dept,sub:dept==='service'?'materials':'leadtime',jobKey:job,t:job+' · '+g.ids.size+' lead-time items · '+(g.red?'Late':'Needs attention'),why:[...g.rules].join(' · '),lvl:'hold'});
 }
 for(const row of extra)if(!rows.some(x=>x.sec===row.sec&&x.sub===row.sub&&x.t===row.t))rows.push(row);
 const seen=new Set(),deduped=rows.filter(r=>{[r.sec,r.sub]=home18(r.sec,r.sub);const k=[r.sec,r.sub,r.t].join('|');if(seen.has(k)||!CCProfiles.allowedTab(r.sec,r.sub))return false;seen.add(k);return true;});
 const grouped=new Map();
 for(const r of deduped){
  const isLead=r.t.includes('lead-time items'),key=isLead?[r.sec,r.sub,r.t].join('|'):[r.sec,r.sub,r.lvl||'other'].join('|');
  if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(r);
 }
 const unique=[...grouped.values()].map(group=>group.length===1?group[0]:({...group[0],t:group.length+' '+(TABS[group[0].sec]?.find(([k])=>k===group[0].sub)?.[1]||names18[group[0].sec])+' actions',why:group.map(x=>x.t).slice(0,3).join(' · ')+(group.length>3?' · +'+(group.length-3)+' more':'')}));
 let calendarError23;const calendar=(await L.calendar().catch(error=>{calendarError23=error;return {value:[]};})).value||[],events=calendar.sort((a,b)=>Number(following18(a))-Number(following18(b))||String(a.start?.dateTime).localeCompare(String(b.start?.dateTime)));
 const eventCard18=e=>`<a class="card ${following18(e)?'following18':''}" href="${esc(e.webLink||'#')}" target="_blank" rel="noopener"><div class="t">${esc(e.subject)}</div>${fact18(e.isAllDay?'All day':'Time',e.isAllDay?dayS(evStart(e)):day(utc(e.start?.dateTime))+' '+time(utc(e.start?.dateTime)))}${fact18('Location',e.location?.displayName)}${following18(e)?'<span class="s">Following / optional</span>':''}</a>`;
 const cal=events.filter(e=>evOn(e,todayYMD())).map(eventCard18).join(''),tomorrowCal=events.filter(e=>evOn(e,tmrw6())&&!evOn(e,todayYMD())).map(eventCard18).join('');
 BADGE.command_today=unique.filter(r=>['hold','late','today'].includes(r.lvl)).length;
 return '<div class="today18">'+fold18('today-plate','On my plate',unique.filter(r=>r.lvl==='today').map(row6).join('')||'<div class="empty">Nothing due now.</div>',true)+
 fold18('today-hold','Holding things up',unique.filter(r=>r.lvl==='hold').map(row6).join('')||'<div class="empty">Nothing held up.</div>',true)+
 fold18('today-late','Late',unique.filter(r=>r.lvl==='late').map(row6).join('')||'<div class="empty">No late items.</div>',true)+
 fold18('today-calendar','Today / Calendar',calendarError23?err(calendarError23):cal||'<div class="empty">No events.</div>',true)+
 fold18('today-tomorrow','Tomorrow',(tomorrowCal+unique.filter(r=>r.lvl==='tom').map(row6).join(''))||'<div class="empty">Nothing due tomorrow.</div>',true)+
 fold18('today-other','Across the business',(extra.errors||[]).map(err).join('')+(unique.filter(r=>!r.lvl).map(row6).join('')||'<div class="empty">All clear.</div>'),true)+'</div>';
}
V.command_today=today18;

const bids18=L.bids;
L.bids=async()=>{const payload=await bids18();for(const b of Object.values(payload.docs||{})){
 let proof=null;
 if(b.proposal?.sent)proof={via:'Estimator sent record',at:b.proposal.sent.date||b.proposal.sent,text:b.proposal.sent.subject||b.proposal.file};
 else if((b.crm?.activities||[]).some(a=>/proposal sent/i.test(a.name||a.title||a.type||''))||/proposal sent/i.test(b.crm?.milestone||''))proof={via:'CRM Proposal Sent activity',at:b.updated_at};
 else if(/\/(?:[1-4]Q-20\d\d|20\d\d-Q[1-4]|sent)(?:\/|$)/i.test(decodeURIComponent(b.sp_url||'')))proof={via:'Quarter/sent folder',at:b.updated_at};
 if(proof)b._sent=proof;
 }if(!CCProfiles.owner())payload.docs=Object.fromEntries(CCProfiles.filter(Object.entries(payload.docs||{}).map(([id,b])=>({id,...b}))).map(b=>[b.id,b]));return payload;};
const openBid18=openBid1204;
openBid1204=b=>!b._sent&&openBid18(b);
const inspectionDate18=(i,p)=>({date:i.requiredBy||i.requiredByDate||i.neededBy||i.milestoneScheduledDate||p.milestones?.[i.milestone]?.scheduledDate||(/scheduled|completed/i.test(i.status||'')?i.date:'')||'',
 source:i.requiredBy||i.requiredByDate||i.neededBy?'required by':i.milestoneScheduledDate||p.milestones?.[i.milestone]?.scheduledDate?'scheduled milestone':/scheduled|completed/i.test(i.status||'')&&i.date?'booked inspection':'not scheduled'});
V.permits_insp=async()=>{const {P,insp}=await permitModel56(),past=i=>/^scheduled$/i.test(i.status)&&i.date&&String(i.date).slice(0,10)<todayYMD(),rank=i=>past(i)?1:permitRank56(i),tone=i=>rank(i)<2?'bad':rank(i)===2?'flag':rank(i)===3?'good':'';return '<h2>Inspections</h2><div class="kpis">'+kpi(insp.filter(i=>rank(i)===0).length,'Failed')+kpi(insp.filter(i=>/required/.test(i.status||'')).length,'To book')+kpi(insp.filter(i=>/scheduled/.test(i.status||'')&&!past(i)).length,'Scheduled')+kpi(insp.filter(past).length,'Result needed')+'</div>'+insp.map(i=>({...i,when18:inspectionDate18(i,P.permits?.[i.permitId]||{})})).sort((a,b)=>rank(a)-rank(b)||String(a.when18.date||'9999').localeCompare(String(b.when18.date||'9999'))).map(i=>`<article class="card ${tone(i)}" data-inspection56="${esc(i.id)}"><div class="t">${esc(i.project||i.type||i.milestone||'Inspection')}</div>${fact18('Type',i.project?i.type:'')}${fact18('Jurisdiction',i.jurisdiction)}${fact18('Permit',i.permitNumber)}${fact18('Milestone',i.milestone)}${fact18('Status',past(i)?'Result needed':permitStatus(i.status))}${/scheduled|completed|pass|fail/i.test(i.status||'')?fact18('Date',i.date):''}${fact18(i.when18.source,i.when18.date||'No confirmed inspection date')}${i.when18.source==='permit expiry'&&i.status==='required'?'<b>Required · inspection deadline not supplied</b>':''}${fact18('Notes',i.notes||i.reason)}<button class="btn" data-x="todo" data-t="${esc('Inspection '+(i.type||i.milestone)+' '+i.permitNumber)}">To Do</button></article>`).join('');};

const parkedCard18=c=>`<article class="card"><div class="t">${esc(c.title||c.name||'Idea')}</div>${fact18('Added',c.createdAt||c.updatedAt)}${fact18('Source',c.source||(c.chat?'Claude chat':'Saved idea'))}<div class="p">${esc(c.text||c.body||'')}</div><button class="btn" data-x="parkChat18" data-id="${esc(c.id)}">Open chat in Claude</button>${c.chat?source1204(CHAT(c.chat),'Existing chat'):''}</article>`;
let parkingRows18=[];
V.command_parking=async()=>{
 const personal=store.get('parkingKind18','business')==='personal',items=CCMaint.docs(await boardRead18(CCProfiles.owner()?'parking/items.json':'cc/parking.json').catch(()=>({docs:{}}))),chats=(await L.chats().catch(()=>({chats:[]}))).chats;
 parkingRows18=[...items,...chats.filter(c=>c[5]==='parked'||c[7]?.parked).map(c=>({id:c[0],chat:c[0],title:c[1],createdAt:c[3],kind:isPersonalChat(c[1],c[2],c[5])?'personal':'business',lane:'parked',text:c[7]?.human||''}))];
 const rows=parkingRows18.filter(c=>(c.kind==='personal')===personal).sort((a,b)=>String(b.createdAt||b.updatedAt).localeCompare(String(a.createdAt||a.updatedAt)));
 const finishedParking27=c=>/^(done|closed|completed)\b/i.test(c.status||'')||/^[\s*#>_`]*(done|closed|completed)\b/i.test(c.title||'');
 return '<div class="parking18"><div class="seg">'+['business','personal'].map(k=>`<button class="btn" data-x="set" data-k="parkingKind18" data-v="${k}">${k==='business'?'Business':'Personal'}</button>`).join('')+'</div>'+split18('<h2>Parked work</h2>'+(rows.filter(c=>c.lane==='parked'&&!finishedParking27(c)).map(parkedCard18).join('')||'<p>No open parked work in this category.</p>'),'<h2>Ideas</h2><button class="btn" data-x="idea18">New idea</button>'+(rows.filter(c=>c.lane!=='parked'&&!finishedParking27(c)).map(parkedCard18).join('')||'<p>No open ideas in this category. Completed items remain in Done below.</p>'))+(rows.some(finishedParking27)?'<details class="reference27"><summary>Done ('+rows.filter(finishedParking27).length+')</summary>'+rows.filter(finishedParking27).map(parkedCard18).join('')+'</details>':'')+'</div>';
};
X.idea18=async()=>{const text=prompt('New idea');if(!text?.trim())return;const key=CCProfiles.owner()?'parking':'people/'+CCProfiles.email;await dbUpdate(key,CCProfiles.owner()?'items':'parking','idea-'+crypto.randomUUID(),{title:text.split('\n')[0],text,kind:store.get('parkingKind18','business'),lane:'idea',createdAt:new Date().toISOString(),by:account?.username});render();};
X.parkChat18=async d=>{const card=parkingRows18.find(c=>c.id===d.id);if(!card)return;await queueAdd({kind:'newchat',title:card.title,text:card.text||card.title,project:card.kind==='personal'?'Personal Assistant':'Org Instructions',projectId:card.kind==='personal'?PCMD:PROJ['Org Instructions'],deferUntilDesk:true,source:'parking',chatContext:card.chat||''});toast('Queued for the next desk session.');};

const systemsRead18=async()=>{const report=await boardRead18('content/findings.json');const rows=CCMaint.docs(report);BADGE.command_systems=rows.filter(reviewWaiting1204).length;return {report,rows};};
V.command_systems=async()=>{const {report,rows}=await systemsRead18();mem.findings={v:report,t:Date.now(),maxAgeMin:2};return '<h2>Systems Review</h2>'+await safe18('command_systems')+fold18('systems-evidence18','Evidence and work logs',rows.map(x=>`<article class="card"><div class="t">${esc(x.title||x.id)}</div>${['evidence','firstStep','workLog','tomNote','source','foundAt'].map(k=>fact18(k,x[k])).join('')}</article>`).join(''))+fold18('systems-reference18','Dashboards & seat reference',await safe18('command_dash')+await safe18('command_seats'));};
const incidents18=L.incidents;
L.incidents=async()=>{const rows=await incidents18();return rows.map(x=>({...x,cause:x.cause||x.errorLine||'Source reports an execution failure',proposedFix:x.proposedFix||x.recommendation||'Check the named job status and its latest run; repair the failed dependency, then rerun read-only.'}));};
V.command_incidents=async()=>{const items=await L.incidents(),html=await safe18('command_incidents');return html+fold18('incident-causes18','Cause and fix for every incident',items.map(x=>`<article class="card"><div class="t">${esc(x.subject||x.system)}</div>${fact18('Cause',x.cause)}${fact18('Proposed fix',x.proposedFix)}</article>`).join(''));};
V.command_admin=async()=>{const rows=await L.mgmt(),who=store.get('mgmtWho18','All'),people=['All',...new Set(rows.map(x=>x._who).filter(Boolean))],html=await safe18('command_admin'),doc=new DOMParser().parseFromString(html,'text/html');
 if(who!=='All')doc.querySelectorAll('.card').forEach(c=>{if(!c.textContent.includes(who))c.remove();});
 const learned=CCProfiles.owner()?(/^Last learned:\s*(\d{4}-\d\d-\d\d)/i.exec(await spText(ROOT+'/tom-voice-profile.md','no-store').catch(()=>''))||[])[1]:null;
 const voice=CCProfiles.owner()?'<p class="'+(!learned||Date.parse(todayYMD())-Date.parse(learned)>7*864e5?'flag':'muted')+'">Last learned: '+esc(learned||'unavailable')+(learned&&Date.parse(todayYMD())-Date.parse(learned)>7*864e5?' · Over 7 days old':'')+'</p>':'';
 return voice+'<div class="seg">'+people.map(p=>`<button class="btn" data-x="set" data-k="mgmtWho18" data-v="${esc(p)}">${esc(p)}</button>`).join('')+'</div>'+doc.body.innerHTML;};
V.marketing_systems=async()=>await safe18('marketing_systems')+fold18('marketing-findings18','Current findings', (await systemsRead18()).rows.map(x=>`<article class="card"><div class="t">${esc(x.title||x.subject||x.id)}</div>${Object.entries(x).filter(([k])=>k!=='id').map(([k,v])=>fact18(k,v)).join('')}</article>`).join(''));
V.marketing_site=async()=>{const site=await L.site(),important=await L.ref().catch(()=>null),metadata=await g(spItem(board('marketing/ref.json'))+'?$select=lastModifiedDateTime').catch(()=>null),stamp=important?.docs?.standOut?._at||important?.updatedAt||metadata?.lastModifiedDateTime||'';
 BADGE.marketing_site=CCMaint.docs(site).filter(x=>x.needsTom&&x.status!=='fixed').length;
 const recent=stamp&&Date.now()-Date.parse(stamp)<30*864e5,points=(important?.docs?.standOut?.standOut||[]).filter(x=>x.p?.length);
 return await safe18('marketing_site')+(recent?fold18('standout18','How we stand out · recent highlights',points.slice(0,3).map(x=>`<article class="card"><div class="t">${esc(x.h||x.title||x.subject||x.id)}</div>${fact18('Point',(x.p||[]).join(' '))}</article>`).join('')+fold18('standout-source18','Positioning details',await safe18('marketing_standout'))):'');};


const source18=showRouteSource,fresh18=showRouteFreshness;
let sourceTop18=document.createElement('div');sourceTop18.id='source-top18';sourceTop18.className='source-top18';document.querySelector('.topright').prepend(sourceTop18);
function moveSources18(){for(const n of view.querySelectorAll('.s,.muted'))if(/^(?:QuickBooks.*(?:emailed|API)|Job Board run|As of )/.test(n.textContent.trim()))n.classList.add('source-fragment18');for(const n of view.querySelectorAll('.cc-route-asof,.cc-route-source,.source-fragment18')){if(n.classList.contains('cc-route-source')){sourceTop18.append(n);continue;}let detail=sourceTop18.querySelector('[data-source-details18]');if(!detail){detail=document.createElement('details');detail.dataset.sourceDetails18='';detail.innerHTML='<summary>Source details</summary>';sourceTop18.append(detail);}detail.append(n);}}
report1204=(value,label)=>'<span class="source-fragment18">'+esc(label)+' · as of '+lookupAge(value)+'</span>';
routeSources.permits=['Permit data',C.paths.permits,48];
routeSources.service=['Maintenance pull',board('maint/status.json'),2];
routeSources.hr=['Uniform orders',board('uniform/lines.json'),24];
showRouteSource=tab=>{if(!CCProfiles.owner())return;source18(tab);moveSources18();};
showRouteFreshness=(key,reads)=>{fresh18(key,reads);moveSources18();};
const seatRefresh18=refreshSeat;
refreshSeat=async function(){await seatRefresh18();if(!CCProfiles.owner()&&CCProfiles.profile?.claudeSeat)SEAT={primary:CCProfiles.profile.claudeSeat};const b=document.getElementById('seatbadge');if(b){b.textContent=SEAT.primary;b.onclick=()=>{let menu=document.getElementById('seat-switch18');if(menu)return menu.remove();menu=document.createElement('div');menu.id='seat-switch18';menu.innerHTML=`<div class="s">Microsoft: ${esc(account?.username||CCProfiles.email)}</div><button class="btn" data-x="seatSwitch18">Change to ${/engineering/.test(SEAT.primary)?'tcm@':'eng@'}</button>`;document.body.append(menu);};}return SEAT;};
X.seatSwitch18=async()=>{if(!CCProfiles.owner())return;const next=/engineering/.test(SEAT.primary)?'tcm@':'engineering@';await rpcOp('write',{path:'boards/cc/active.json',content:JSON.stringify({...SEAT,primary:next,since:new Date().toISOString(),by:account?.username})});delete mem.seat;document.getElementById('seat-switch18')?.remove();await refreshSeat();render();};
const renderBase18=render;
render=async function(){
 // Tom 12/15 (Lucas bug): a sub saved from an older layout (e.g. Construction > Review) must not
 // redirect the whole tab away. Drop a saved sub that is no longer on this tab before redirecting.
 const want18=cur.tab,saved18=cur.sub[want18];
 if(CCProfiles.profile&&saved18&&TABS[want18]&&!(subsOf(want18)||[]).some(([k])=>k===saved18))delete cur.sub[want18];
 const [tab,key]=home18(cur.tab,cur.sub[cur.tab]||'');cur.tab=tab;if(key)cur.sub[tab]=key;
 if(!CCProfiles.profile)return renderBase18();
 if(!CCProfiles.allowedTab(tab,key||undefined)&&tab!==want18&&CCProfiles.allowedTab(want18)&&subsOf(want18)?.length){cur.tab=want18;cur.sub[want18]=subsOf(want18)[0][0];return render();}
 if(!CCProfiles.allowedTab(tab,key||undefined)){const first=main18.find(t=>CCProfiles.allowedTab(t));if(!first){view.innerHTML='<div class="empty">No tabs are enabled. Ask Tom to update your profile.</div>';return;}cur.tab=first;cur.sub[first]=subsOf(first)[0]?.[0]||'';return render();}
 sourceTop18.innerHTML='';CCProfiles.setRoute(tab,key||undefined);await renderBase18();moveSources18();present18();
};
function present18(){
 if(CCProfiles.owner()&&window.CCPresent24)return window.CCPresent24();
 view.classList.toggle('permit18',cur.tab==='permits');
 // Tom 2026-12-10 supersedes ORG-062 A.2: finished primary cards remain cards.
 const headings=[...view.querySelectorAll('h2,h3')].filter(h=>!h.closest('.list18,.list21-static,aside,.card,summary,.today18'));
 for(const heading of [...view.querySelectorAll('h2,h3')]){
  if(headings.length===1||heading.closest('.list18,.list21-static,aside,.card,summary,.today18'))continue;
  const parent=heading.parentElement,id=cur.tab+'/'+sub()+'/'+heading.textContent.replace(/\d+/g,'').trim();
  const details=document.createElement('details');details.className='list18';details.dataset.list18=id;
  details.open=store.get('list21.'+id,!CCLayout21.secondary(id));
  const summary=document.createElement('summary');summary.append(...heading.childNodes);details.append(summary);
  const content=document.createElement('div');content.className='list-body18';let next=heading.nextSibling;
  while(next&&!/^H[23]$/.test(next.nodeName)){const sibling=next.nextSibling;content.append(next);next=sibling;}
  details.append(content);parent.replaceChild(details,heading);
 }
 const top=[...view.querySelectorAll('details.list18')].filter(n=>!n.parentElement.closest('details.list18'));
 if(top.length===1&&!CCLayout21.secondary(top[0].dataset.list18)){
  const d=top[0],section=document.createElement('section'),title=document.createElement('h2');section.className='list21-static';title.textContent=d.querySelector(':scope > summary')?.textContent||'';
  section.append(title);const body=d.querySelector(':scope > .list-body18');if(body)section.append(...body.childNodes);d.replaceWith(section);
 }
 for(const button of view.querySelectorAll('button')){
  if(button.dataset.x==='rqreply')button.textContent=button.dataset.kind==='replyAll'?'Draft reply all':'Draft reply';
  if(button.dataset.x==='mrevsend')button.textContent='Save review draft';
  if(button.getAttribute('onclick')?.includes('OMNI.sendDraft'))button.textContent='Open draft';
 }
}
document.addEventListener('toggle',e=>{const id=e.target.dataset?.list18;if(id)store.set('list21.'+id,e.target.open);},true);
const badges18=bgBadges;
bgBadges=async function(){if(!CCProfiles.profile)return;if(CCProfiles.owner())await badges18().catch(()=>{});
 try{const [work,personal]=await Promise.all([workItems(false),CCProfiles.allowedTab('command','personal')?workItems(true):[]]);BADGE.command_work=work.filter(w=>w.active&&w.s==='you'&&!w.sunk).length;BADGE.command_personal=personal.filter(w=>w.active&&w.s==='you'&&!w.sunk).length;}catch(_){}
 if(CCProfiles.allowedTab('service')){const m=await maint18();BADGE.service_act=CCMaint.needs(m.trips,m.agreements)+(BADGE.service_leadtime||0);}
 if(CCProfiles.allowedTab('sales')){const bids=CCMaint.docs(await L.bids().catch(()=>({docs:{}})));BADGE.sales_due=bids.filter(b=>openBid1204(b)&&b.due&&daysUntil(b.due)<=7).length;BADGE.sales_mightbid=bids.filter(b=>b.might_bid||b.mightBid||b.section==='might_bid').length;}
 if(CCProfiles.allowedTab('marketing')){
  const [site,findings,ideas]=await Promise.all([L.site().catch(()=>({docs:{}})),review1204().catch(()=>({docs:{}})),dbLoad('content','ideas',2).catch(()=>({docs:{}}))]);
  BADGE.marketing_site=CCMaint.docs(site).filter(x=>x.needsTom&&!/done|fixed|closed|skipped/.test(x.status||'')).length;
  BADGE.marketing_systems=CCMaint.docs(findings).filter(reviewWaiting1204).length;
  BADGE.marketing_ideas=CCMaint.docs(ideas).filter(x=>(x.needsTom||x.status==='question')&&!/done|fixed|closed|skipped/.test(x.status||'')).length;
 }
 delete BADGE.command_parking;paintNav();
};
async function boardsAdmin18(){
 if(!CCProfiles.owner())return;
 const files=await rpcOp('list',{path:'boards/people'}).catch(()=>[]);
 const profiles=await Promise.all((files||[]).filter(f=>f.name?.endsWith('.json')&&f.name!=='roles.json').map(f=>spJSON(board('people/'+f.name)).catch(()=>null)));
 sheet('<h2>Boards</h2>'+profiles.filter(Boolean).map(p=>`<div class="card"><b>${esc(p.name)}</b> ${esc(p.email)} · ${esc(p.role)}</div>`).join('')+
 '<h2>New board</h2><input id="board-name18" placeholder="Name"><input id="board-email18" type="email" placeholder="name@omnimechusa.com"><select id="board-role18">'+Object.keys(CCProfiles.roles).filter(k=>k!=='owner').map(k=>'<option>'+k+'</option>').join('')+'</select><label>Finance access<select id="board-finance18"><option value="scorecard-payment-mix">Scorecard + Payment Mix</option></select></label><div id="board-tabs18"></div><button class="btn pri" data-x="createBoard18">Create board & setup prompt</button>');
 const select=document.getElementById('board-role18'),update=()=>{document.getElementById('board-tabs18').innerHTML=main18.map(t=>`<fieldset><legend><label><input type="checkbox" data-profile-tab18="${t}" ${CCProfiles.roles[select.value].tabs[t]?'checked':''}>${names18[t]}</label></legend>${(nav18[t]||[]).map((key,i)=>'<label><input type="checkbox" data-profile-sub18="'+key+'" data-main18="'+t+'" '+(CCProfiles.roles[select.value].tabs[t]?.includes(key)?'checked':'')+'>'+esc(labels18[t]?.[i]||toolCatalog.find(x=>x.id===key)?.name||key)+'</label>').join('')}</fieldset>`).join('');};select.onchange=update;update();
}
X.createBoard18=async()=>{
 if(!CCProfiles.owner())return;const email=document.getElementById('board-email18').value.trim().toLowerCase(),name=document.getElementById('board-name18').value.trim(),role=document.getElementById('board-role18').value;
 if(!/^[a-z0-9._+-]+@omnimechusa\.com$/.test(email)||!name)return toast('Enter an Omni email and name.');
 const preset=CCProfiles.roles[role],tabs={};for(const checkbox of document.querySelectorAll('[data-profile-tab18]:checked')){const tab=checkbox.dataset.profileTab18;const selected=[...document.querySelectorAll('[data-profile-sub18]:checked')].filter(x=>x.dataset.main18===tab).map(x=>x.dataset.profileSub18);if(selected.length)tabs[tab]=selected;}
 // Tom 2026-12-10 add-on B: team Finance has exactly these two views, including newly created profiles.
 const finance='scorecard-payment-mix';tabs.finance=['score','paymix'];tabs.tools=['*'];
 const profile={...preset,name,email,role,tabs,finance,todoList:name+' Current To Do',mailbox:'self',claudeSeat:email,dataScope:{departments:role==='service'?['Service','Maintenance']:['construction','sales'].includes(role)?['Construction']:[],estimator:role==='sales'?name:''},created:new Date().toISOString(),by:account.username};
 await rpcOp('write',{path:'boards/people/'+email+'.json',content:JSON.stringify(profile,null,2)});
 const template=await (await fetch('docs/ONBOARD-TEMPLATE.md')).text(),prompt=template.replaceAll('{{name}}',name).replaceAll('{{email}}',email).replaceAll('{{role}}',role).replaceAll('{{url}}',location.origin+location.pathname);
 sheet('<h2>'+esc(name)+' board</h2><p>'+esc(location.origin+location.pathname)+'</p><textarea id="setup-prompt18" rows="16">'+esc(prompt)+'</textarea><button class="btn" data-x="copySetup18">Copy setup prompt</button>');
};
X.copySetup18=async()=>{await navigator.clipboard.writeText(document.getElementById('setup-prompt18').value);toast('Copied.');};
// Block background/legacy sends; only a foreground one-use lease can authorize Send.
const network18=window.fetch.bind(window);
window.fetch=async(input,options={})=>{const url=String(typeof input==='string'?input:input.url);if(url.startsWith(GRAPH)||/public-api.*buildops|quickbooks\.api/i.test(url)){const path=url.startsWith(GRAPH)?url.slice(GRAPH.length):url;CCProfiles.assertRead(path,options);}return network18(input,options);};
window.CC.contentPhoto=async(id,size)=>{
 const trace=await phTrace().catch(()=>({})),record=Object.values(trace).find(r=>r.item===id),path=CCCommand24.photoPath(record);
 const bases=[/^[0-9A-Z]{34}$/i.test(id)?'/drives/'+C.driveId+'/items/'+id:null,path?spItem(path):null].filter(Boolean);
 for(const base of bases)for(const suffix of ['/thumbnails/0/'+(size<=420?'medium':'large')+'/content','/content'])try{
  const response=await g(base+suffix,{raw:true}),blob=await response.blob();
  if(!blob.size||/text\/html|application\/json/i.test(blob.type))continue;
  return URL.createObjectURL(blob);
 }catch(_){}
 throw Error('The exact SharePoint photo could not be read. Use Change photo to choose its current source.');
};

// Older drafts remain reachable separately; the Drafts button stays at 14 days.
async function olderDrafts18(){
 const cutoff=new Date(Date.now()-14*864e5).toISOString();
 const value=await g('/me/mailFolders/drafts/messages?$filter=createdDateTime lt '+cutoff+'&$top=100&$orderby=createdDateTime desc&$select=id,subject,body,bodyPreview,toRecipients,createdDateTime,lastModifiedDateTime,receivedDateTime,webLink,hasAttachments&$expand=attachments($select=id,name,contentType)');
 return '<h2>Older drafts</h2>'+(value.value||[]).filter(m=>{const date=Date.parse(m.createdDateTime||m.lastModifiedDateTime||m.receivedDateTime);return !Number.isFinite(date)||date<Date.parse(cutoff);}).map(m=>`<article class="card"><div class="t">${esc(m.subject)}</div>${fact18('To:',(m.toRecipients||[]).map(x=>x.emailAddress?.name||x.emailAddress?.address||'').join(', '))}${fact18("Preview",m.bodyPreview)}<div class="mailbody">${sanitize(m.body?.content||'')}</div>${(m.attachments||[]).map(a=>`<button class="btn" data-x="draftAttachment18" data-message="${esc(m.id)}" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join('')}${source1204(m.webLink,'Open draft')}</article>`).join('');
}
X.olderDrafts18=async()=>sheet(await olderDrafts18());
X.wrapSource18=()=>sheet('<h2>Source link pending</h2><p>The wrap-up did not provide a working source link. Construction actions can still be updated here.</p><button class="btn" data-x="go" data-tab="construction" data-s="actions">Construction actions</button>');
X.jobReports18=async d=>{const index=await L.serviceIndex17(),job=(index.jobs||[]).find(j=>String(j.jobId)===d.id);if(!job)return toast('No indexed visit reports for this job.');const reports=(index.reports||[]).filter(r=>String(r.jobId)===d.id);sheet('<h2>#'+esc(job.jobNumber)+' · Job / visit reports</h2>'+reports.map(r=>'<article class="card">'+fact18('Date',r.date)+fact18('Author',r.author)+fact18('Report',r.text)+source1204(r.url,'Open report')+'</article>').join(''));};
X.draftAttachment18=async d=>{const response=await g('/me/messages/'+encodeURIComponent(d.message)+'/attachments/'+encodeURIComponent(d.id)+'/$value',{raw:true});const url=URL.createObjectURL(await response.blob());window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);};
const emailView18=V.command_email;
V.command_email=async()=>await emailView18()+fold18('inbox-message-index18','Inbox message previews',(await L.inbox()).value.map(m=>'<article class="card">'+fact18('From',m.from?.emailAddress?.name)+fact18('Subject',m.subject)+fact18('Preview',m.bodyPreview)+'<button class="btn" data-x="mail" data-id="'+esc(m.id)+'">Open message</button></article>').join(''))+'<button class="btn" data-x="olderDrafts18">Older drafts archive</button>';
for(const [view18,url18] of [['construction_leadtime','https://claude.ai/artifact/9byfp1ihp7yxbHtoYkZuTm'],['construction_kpis','https://claude.ai/artifact/UREWSNqroZwEJbZ3bQengX']]){const original18=V[view18];V[view18]=async()=>await original18()+'<p>'+source1204(url18,'Open full page')+'</p>';}
const financeNeeds18=V.finance_act;
V.finance_act=async()=>await financeNeeds18()+fold18('finance-source-history18','Report sources','Cash, A/R and A/P come from the 5 AM QuickBooks emails (CC A/R Aging Summary, CC A/P Aging Summary, CC Balance Sheet). Current API balances are shown when available.');
const todoView21=V.construction_todo;
V.construction_todo=async()=>{const stamp=await wrapStamp1204().catch(()=>null);return (stamp?.lastModifiedDateTime?report1204(stamp.lastModifiedDateTime,'SharePoint wrap-up'):'')+await todoView21();};
const originalRow18=row6;
const jobRows18=jobs=>'<div class="job-list18">'+jobs.map(j=>`<article class="card" data-job-status="${esc(j.status)}" data-hours-over="${j.hrsB!=null&&j.hrs>j.hrsB}" data-cost-over="${j.costB!=null&&j.cost>j.costB}"><div class="row"><div class="t">#${esc(j.key)} · ${esc(j.name)}</div><span class="pill">${esc(j.status)}</span></div>${fact18('Customer',j.customer)}${fact18('Crew',j.crew)}${fact18('Hours / budget',[j.hrs??'—',j.hrsB??'— budget'].join(' / '))}${fact18('Cost / budget',[j.cost,j.costB].filter(x=>x!=null).map(x=>money(x)).join(' / '))}${fact18('Target',j.target?new Date(j.target.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—')}${fact18('Last report',j.lastReport)}${fact18('Flags',[...(j.flags||[]),...Object.entries(j.staleParts||{}).map(([k,v])=>k+' not refreshed since '+v)].join(' · '))}<button class="btn" data-x="kpiPick6" data-k="${esc(j.key)}">Job KPI report</button>${!CCProfiles.owner()?`<button class="btn" data-x="requestException26" data-job="${esc(j.key)}">Request exception</button>`:''}</article>`).join('')+'</div>';
V.construction_kpis=async()=>{const p=await metricSections18(),{jobs}=await cJobs();return p.construction+fold18('construction-job-list18','Jobs ('+jobs.length+')',jobRows18(jobs))+fold18('selected-job-report18','Selected job KPI report',await safe18('construction_jobs'))+fold18('sales-job-status18','Proposal / job records',await safe18('sales_jobs'))+source1204('https://claude.ai/artifact/UREWSNqroZwEJbZ3bQengX','Open full page');};
const pickJob18=X.kpiPick6;
X.kpiPick6=d=>{const report=view.querySelector('[data-list18="selected-job-report18"]');if(report)report.open=true;return pickJob18(d);};
const serviceJobRows18=V.service_jobs;
V.service_jobs=async()=>{const doc=new DOMParser().parseFromString(await serviceJobRows18(),'text/html'),list=doc.querySelector('[data-list18="service-active18"] .list-body18');list?.classList.add('job-list18');return doc.body.innerHTML;};
row6=it=>originalRow18(it).replace('data-x="go6"',`data-x="go6"${it.jobKey?' data-job="'+esc(it.jobKey)+'"':''}`);
X.go6=d=>{if(d.job)store.set('lead-job18','lead-'+d.t+'-'+d.job);return go(d.t,d.s);};
