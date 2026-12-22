/* Round 17: runtime sources remain in SharePoint; this file owns presentation only. */
'use strict';
for (const [id,name] of [['qr','QR Codes']]) if(!toolCatalog.some(t=>t.id===id))toolCatalog.push({id,name,page:'runtime'});
async function mountNative17(id){
  const host=document.getElementById('native-tool'),status=document.getElementById('toolstat');if(!host)return;
  try{
    const originalLayout=['hpwh','codes','pipe'].includes(id);
    const sheets=[...document.querySelectorAll('link[rel="stylesheet"]')].filter(link=>
      !originalLayout||!new URL(link.href).pathname.endsWith('/round34.css'));
    const styles=(await Promise.all(sheets.map(async n=>{try{return await (await fetch(n.href)).text();}catch{return '';}}))).join('\n');
    if(!host.isConnected)return;
    await CCNativeTool.mount(id==='codes'?'hpwh':id,host,{
      read:async p=>{try{return await spText(ROOT+'/'+p,'no-store');}catch(error){if(!/^boards\/cc\/tools\/(?:rebates|loadcalc)\//.test(p)||!/404|itemNotFound/.test(error.message||''))throw error;const response=await fetch('shared21/'+p+'?v=157');if(!response.ok)throw error;return response.text();}},write:(path,content)=>rpcOp('write',{path,content}),
      user:account?.username||account?.name||'Unknown',userRoot:CCProfiles.owner()?null:(CCProfiles.profile?.dataRoot||'people/'+CCProfiles.email),styles,drive:C.driveId,openTool:key=>go('tools',key==='electrical'?'elec':key),
      tabs:(items,select)=>{const tabs=document.getElementById('tooltabs');if(!tabs||!host.isConnected)return;tabs.innerHTML=items.map(t=>`<button class="btn" data-native-tab="${esc(t.key||t.id)}">${esc(t.label||t.name)}</button>`).join('');tabs.querySelectorAll('[data-native-tab]').forEach(b=>b.onclick=()=>select(b.dataset.nativeTab));},error:e=>toast(e.message)
    });if(!host.isConnected)return;if(id==='codes')document.querySelector('#tooltabs [data-native-tab="codes"]')?.click();host.dataset.nativeReady27='1';if(status)status.textContent='';
  }catch(e){if(status)status.textContent=e.message;}
}
toolInline=async key=>mountNative17(key);
V.sales_act=salesNeeds1204;
W.sales_act=()=>{};

TABS.service=TABS.service.filter(([k])=>!['field','reports','maintenance'].includes(k)).concat([['reports','Visit Reports'],['maintenance','Maintenance Reports']]);
TABS.construction=TABS.construction.filter(([k])=>k!=='visits').map(([k,n])=>[k,k==='field'?'Field Reports':k==='checkins'?'Daily Check-Ins':n]).concat([['visits','Job/Visit Reports']]);
// Spend Watch captures the original tab arrays; extend its dynamic routes too.
for(const section of ['service','construction']){
  const previous=DYN[section];DYN[section]=()=>{
    const rows=previous?previous():TABS[section];
    return section==='service'?rows.filter(([k])=>!['field','reports','maintenance'].includes(k)).concat([['reports','Visit Reports'],['maintenance','Maintenance Reports']]):rows.filter(([k])=>k!=='visits').concat([['visits','Job/Visit Reports']]);
  };
}
delete V.service_field;delete W.service_field;
L.serviceIndex17=()=>spJSON(board('service/jobs-index.json'),'no-store');
function reportJob17(report,index){
  const ids=index.jobs||[],id=String(report.jobId||report.job_id||''),number=String(report.jobNumber||'');
  let rows=id?ids.filter(j=>String(j.jobId)===id):number?ids.filter(j=>String(j.jobNumber)===number):ids.filter(j=>(j.reportIds||[]).includes(report.id));
  if(!rows.length&&report.projectId)rows=ids.filter(j=>j.projectId&&j.projectId===report.projectId);
  return rows.length===1?rows[0]:null;
}
async function visitReports17(kind){
  const [index,forms]=await Promise.all([L.serviceIndex17(),kind==='service'&&typeof reportForms==='function'?reportForms('service').catch(()=>null):new Map()]);
  const groups=new Map();let unmatched=0;
  const noIssues=r=>/^no issues[.!]?$/i.test(String(r.text||'').trim());
  const reports=(index.reports||[]).slice().sort((a,b)=>String(b.date||'').slice(0,10).localeCompare(String(a.date||'').slice(0,10))||
   Number(noIssues(a))-Number(noIssues(b))||String(b.id||'').localeCompare(String(a.id||'')));
  const facts=[
   ['Visit description',['visitDescription','visit_description','description']],
   ['Tech description',['techDescription','technicianDescription']],
   ['Tech notes',['techNotes','tech_notes','technicianNotes','text']],
   ['Recommendations',['recommendations','recommendation']],
   ['Internal notes',['internalNotes','internal_notes']]
  ];
  const visitFacts=report=>facts.map(([label,keys])=>{
   const detail=keys.map(k=>report[k]).find(v=>typeof v==='string'&&v.trim());
   return detail?'<div class="visit-fact34"><b>'+label+'</b><span>'+esc(detail.replace(/(\$\d[\d,.]*\s+)(\d+\.\d{3,})(?=\s+(?:[a-z]+\s+)?\$)/gi,(_,cost,qty)=>cost+Number(Number(qty).toFixed(2))).replace(/\bQty\s+(\d+\.\d+)/gi,(_,qty)=>'Qty '+Number(Number(qty).toFixed(2))))+'</span></div>':'';
  }).join('');
  const jobKey=r=>reportJob17(r,index)?.property||reportJob17(r,index)?.jobNumber||r.jobNumber||'Job report';
  const cards=new Map();
  for(const report of reports){const job=reportJob17(report,index);if(!job){unmatched++;continue;}if(job.jobType!==kind)continue;
    const photos=[]; // R27 loads photo manifests only when this report becomes visible.
    const content=`<div class="s">${esc(dayS(report.date))} · ${esc(report.author||'Technician unavailable')}</div>${(kind==='service'||kind==='maintenance'||kind==='construction')?visitFacts(report):noIssues(report)?'<strong class="no-issues34">No issues</strong>':report.text?`<div class="p">${esc(report.text)}</div>`:''}${(report.url?source1204(report.url,'Open visit report'):'')+(globalThis.CCUI?.forms39?.(report,job.jobNumber)||'')+(job.jobId?source1204('https://live.buildops.com/job/view/'+encodeURIComponent(job.jobId),'Open job in BuildOps'):'')}<div data-visit-photos27="${esc(JSON.stringify({id:report.id,visit_id:report.visit_id,visitId:report.visitId,photos:report.photos||[],date:report.date,job_no:job.jobNumber,photoMode:kind==='construction'?'field':'service'}))}" class="photo-strip27"></div>`;
    cards.set(report,content);if(!groups.has(job.jobId))groups.set(job.jobId,{job,reports:[]});groups.get(job.jobId).reports.push(report);
  }
  window.CC_REPORT_AUDIT17=window.CC_REPORT_AUDIT17||{};window.CC_REPORT_AUDIT17[kind]={unmatched,total:[...groups.values()].reduce((n,g)=>n+g.reports.length,0)};
  const olderBatches=new Map();X.moreVisits17=async(d,b)=>{const remaining=olderBatches.get(d.key)||[],batch=remaining.splice(0,30);b.closest('details').querySelector('[data-previous-list]').insertAdjacentHTML('beforeend',batch.map(r=>`<article class="previous-report" data-report-jump35="${esc(jobKey(r))}" data-report-day35="${esc(String(r.date).slice(0,10))}">${cards.get(r)}</article>`).join(''));if(!remaining.length)b.remove();else b.textContent='+30 more ('+remaining.length+' remaining)';view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));};
  const html=[...groups.values()].map(({job,reports})=>{const [current,...older]=reports;const formGroup=forms?.get(job.jobNumber);forms?.delete(job.jobNumber);olderBatches.set(job.jobId,older.slice(7));return `<article class="card visit-report35" data-report-jump35="${esc(job.property||job.jobNumber)}" data-report-day35="${esc(String(current.date).slice(0,10))}"><div class="row"><b>#${esc(job.jobNumber)} ${esc(job.property||job.customer||'')}</b><span class="pill">${esc(job.department)}</span></div><div class="s">${esc(job.customer||'')}</div>${cards.get(current)}${formGroup?formList(formGroup,false):''}${older.length?`<details class="fold"><summary>Previous reports (${older.length})</summary><div data-previous-list>${older.slice(0,7).map(r=>`<article class="previous-report" data-report-jump35="${esc(jobKey(r))}" data-report-day35="${esc(String(r.date).slice(0,10))}">${cards.get(r)}</article>`).join('')}</div>${older.length>7?`<button class="btn" data-x="moreVisits17" data-key="${esc(job.jobId)}">+30 more (${older.length-7} remaining)</button>`:''}</details>`:''}</article>`;}).join('');
  return `<h2>${kind==='maintenance'?'Maintenance Reports':kind==='service'?'Visit Reports':'Job/Visit Reports'}</h2>`+
    (html?'<div class="visit-grid37">'+html+'</div>':forms?.size?'':'<div class="empty">No visit reports available.</div>')+(forms?.size===0?'':otherFormGroups(forms,false));
}
V.service_reports=()=>visitReports17('service');V.service_maintenance=()=>visitReports17('maintenance');V.construction_visits=()=>visitReports17('construction');
for(const route of ['service_reports','service_maintenance','construction_visits'])W[route]=()=>view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
V.construction_checkins=async()=>{
  const messages=await L.checkins(),seen=new Set(),groups=new Map();
  for(const message of messages.slice().sort((a,b)=>String(b.receivedDateTime||'').localeCompare(String(a.receivedDateTime||'')))){
    if(seen.has(message.subject))continue;seen.add(message.subject);
    for(const row of parseCheckins(message)){const key=row.title;if(!groups.has(key))groups.set(key,[]);groups.get(key).push({...row,received:message.receivedDateTime});}
  }
  const older=new Map(),card=r=>`<article class="previous-report"><div class="s">${esc(r.date||dayS(r.received))}</div>${checkinCard(r)}</article>`;
  X.moreCheckins17=(d,b)=>{const rows=older.get(d.key)||[];b.closest('details').querySelector('[data-previous-list]').insertAdjacentHTML('beforeend',rows.splice(0,30).map(card).join(''));if(!rows.length)b.remove();else b.textContent='+30 more ('+rows.length+' remaining)';};
  return '<h2>Daily Check-Ins</h2>'+([...groups].map(([key,rows])=>{const [current,...previous]=rows;older.set(key,previous.slice(7));return `<article class="card"><div class="s">${esc(current.date||dayS(current.received))}</div>${checkinCard(current)}${previous.length?`<details><summary>Previous reports (${previous.length})</summary><div data-previous-list>${previous.slice(0,7).map(card).join('')}</div>${previous.length>7?`<button class="btn" data-x="moreCheckins17" data-key="${esc(key)}">+30 more (${previous.length-7} remaining)</button>`:''}</details>`:''}</article>`;}).join('')||'<div class="empty">No Daily Check-In reports available.</div>');
};
