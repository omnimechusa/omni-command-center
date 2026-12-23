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
      read:async p=>{try{return await spText(ROOT+'/'+p,'no-store');}catch(error){if(!/^boards\/cc\/tools\/(?:rebates|loadcalc)\//.test(p)||!/404|itemNotFound/.test(error.message||''))throw error;const response=await fetch('shared21/'+p+'?v=167');if(!response.ok)throw error;return response.text();}},write:(path,content)=>rpcOp('write',{path,content}),
      user:account?.username||account?.name||'Unknown',userRoot:CCProfiles.owner()?null:(CCProfiles.profile?.dataRoot||'people/'+CCProfiles.email),styles,drive:C.driveId,openTool:key=>go('tools',key==='electrical'?'elec':key),
      tabs:(items,select)=>{const tabs=document.getElementById('tooltabs');if(!tabs||!host.isConnected)return;tabs.innerHTML=items.map(t=>`<button class="btn" data-native-tab="${esc(t.key||t.id)}">${esc(t.label||t.name)}</button>`).join('');tabs.querySelectorAll('[data-native-tab]').forEach(b=>b.onclick=()=>select(b.dataset.nativeTab));},error:e=>toast(e.message)
    });if(!host.isConnected)return;if(id==='codes')document.querySelector('#tooltabs [data-native-tab="codes"]')?.click();if(originalLayout){
      const root=host.shadowRoot||host;
      const light=color=>{const channels=color.match(/^rgb\((.+)\)$/)?.[1].split(',').map(Number);return channels&&Math.min(...channels)>150};
      for(const box of root.querySelectorAll('*')){
        if(!light(getComputedStyle(box).backgroundColor))continue;
        for(const line of [box,...box.querySelectorAll('*')]){
          if(light(getComputedStyle(line).color)&&!line.closest('button'))line.style.setProperty('color','black','important');
        }
      }
    }
    host.dataset.nativeReady27='1';if(status)status.textContent='';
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
  const [index,forms,media]=await Promise.all([L.serviceIndex17(),reportForms(kind==='construction'?'field':'service').catch(()=>null),boardRead18('service/report-photos.json').catch(()=>null)]);
  function strip(paths,checked=false,job=false,day=""){
    const files=(paths||[]).filter(path=>/^(?:Archive\/20\d\d-\d\d|20\d\d-\d\d-\d\d)\/[^/\\:]+\.(?:jpe?g|webp|png)$/i.test(path));
    if(!files.length)return job?'':CCUI.bubbles([{text:checked?'No photos in BuildOps':Date.parse(todayYMD())-Date.parse(String(day).slice(0,10))>172800000?'No visit coverage in the photo archive':'Not pulled yet',tone:'plain'}]);
    return '<div data-report-key27>'+CCUI.bubbles([{text:(job?'Job photos':'Photos')+' ('+files.length+')'}])+files.map((file,i)=>{
      const path=esc('Marketing/Social Media/BuildOps Photos/'+file);
      return '<button class="btn" data-x="fieldPhoto1204" data-path="'+path+'" '+(i>=4?'hidden':'')+' aria-label="Enlarge photo '+(i+1)+'">'+(i<4?'<img width="72" height="72" loading="lazy" data-field-thumb="'+path+'" alt="Photo '+(i+1)+'">':'')+'</button>';
    }).join('')+(files.length>4?'<button class="btn" data-x="morePhotos">'+CCUI.bubbles([{text:'+'+(files.length-4)+' more'}])+'</button>':'')+'</div>';
  }
  X.morePhotos=(d,b)=>b.parentElement.querySelector('[data-x="fieldPhoto1204"][hidden]')?.click();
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
    const visit=report.visitId||report.visit_id||report.id;
    const photos='<div data-visit-photos27="'+esc(JSON.stringify({id:report.id,visit_id:report.visit_id,visitId:report.visitId,date:report.date,job_no:job.jobNumber}))+'">'+strip(media?.visits?.[visit],media?.checked?.includes(visit),false,report.date)+'</div>';
    const content=`${CCUI.bubbles([{text:CCUI.shortDate(report.date)},{text:report.author||'Technician unavailable',tone:'plain'}])}${(kind==='service'||kind==='maintenance'||kind==='construction')?visitFacts(report):noIssues(report)?'<strong class="no-issues34">No issues</strong>':report.text?`<div class="p">${esc(report.text)}</div>`:''}${(report.url?source1204(report.url,'Open visit report'):'')+(globalThis.CCUI?.forms39?.(report,job.jobNumber)||'')+(job.jobId?source1204('https://live.buildops.com/job/view/'+encodeURIComponent(job.jobId),'Open job in BuildOps'):'')}${photos}`;
    cards.set(report,content);if(!groups.has(job.jobId))groups.set(job.jobId,{job,reports:[]});groups.get(job.jobId).reports.push(report);
  }
  window.CC_REPORT_AUDIT17=window.CC_REPORT_AUDIT17||{};window.CC_REPORT_AUDIT17[kind]={unmatched,total:[...groups.values()].reduce((n,g)=>n+g.reports.length,0)};
  const olderBatches=new Map();X.moreVisits17=async(d,b)=>{const remaining=olderBatches.get(d.key)||[],batch=remaining.splice(0,30);b.closest('details').querySelector('[data-previous-list]').insertAdjacentHTML('beforeend',batch.map(r=>`<article class="previous-report" data-report-jump35="${esc(jobKey(r))}" data-report-day35="${esc(String(r.date).slice(0,10))}">${cards.get(r)}</article>`).join(''));if(!remaining.length)b.remove();else b.textContent='+30 more ('+remaining.length+' remaining)';view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));};
  const html=[...groups.values()].map(({job,reports},position)=>{const [current,...older]=reports;const formGroup=forms?.get(job.jobNumber);forms?.delete(job.jobNumber);olderBatches.set(job.jobId,older.slice(7));const body= `<article class="card visit-report35" data-report-jump35="${esc(job.property||job.jobNumber)}" data-report-day35="${esc(String(current.date).slice(0,10))}"><div class="row"><b>#${esc(job.jobNumber)} ${esc(job.property||job.customer||'')}</b><span class="pill">${esc(job.department)}</span></div><div class="s">${esc(job.customer||'')}</div>${strip(media?.jobs?.[job.jobNumber],false,true)}${cards.get(current)}${formGroup?formsButton(formGroup,kind==='construction'):''}${older.length?`<details class="fold"><summary>Previous reports (${older.length})</summary><div data-previous-list>${older.slice(0,7).map(r=>`<article class="previous-report" data-report-jump35="${esc(jobKey(r))}" data-report-day35="${esc(String(r.date).slice(0,10))}">${cards.get(r)}</article>`).join('')}</div>${older.length>7?`<button class="btn" data-x="moreVisits17" data-key="${esc(job.jobId)}">+30 more (${older.length-7} remaining)</button>`:''}</details>`:''}</article>`;
    if(position<16||kind==='construction')return body;
    const split=body.indexOf('>')+1;
    return body.slice(0,split)+'<template data-visit-body>'+body.slice(split,-10)+'</template></article>';
  }).join('');
  return `<h2>${kind==='maintenance'?'Maintenance Reports':kind==='service'?'Visit Reports':'Job/Visit Reports'}</h2>`+
    (html?'<div class="visit-grid37">'+html+'</div>':'<div class="empty">No visit reports available.</div>');
}
V.service_reports=()=>visitReports17('service');V.service_maintenance=()=>visitReports17('maintenance');V.construction_visits=()=>visitReports17('construction');
function showReportBody(card){
 const template=card.querySelector(':scope>template[data-visit-body]');
 if(!template)return;
 template.replaceWith(template.content);
 card.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
 card.classList.add('item38','frame39');
}
const reportViewport=typeof IntersectionObserver==='undefined'?{observe:showReportBody}:new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){reportViewport.unobserve(entry.target);showReportBody(entry.target)}
},{rootMargin:'800px'});
for(const route of ['service_reports','service_maintenance','construction_visits'])W[route]=()=>{
 view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
 view.querySelectorAll('template[data-visit-body]').forEach(t=>reportViewport.observe(t.parentElement));
};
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
