/* Existing SharePoint Closeout Jobs/Items and real folder links, shared by both homes. */
'use strict';
(()=>{
 const read=()=>boardRead18('operations/closeout31.json'),past=r=>/^closed$/i.test(r.stage||'')||!!window.CCJobMoneyView31c?.rules(r).past,attention=r=>!past(r)&&(/needs closeout/i.test(r.stage||'')||(window.CCJobMoneyView31c?.missing(r)||r.missing||[]).length>0);let metrics31=null;
 const canJob34=()=>CCProfiles.owner()&&CCProfiles.email==='tcm@omnimechusa.com';
 const canItem34=()=>canJob34()||CCProfiles.profile?.dataRoot==='lucas';
 const decisionPath34=actor=>'operations/closeout-not-needed-'+actor+'34.json';
 const fileRead34=actor=>spJSON(board(decisionPath34(actor)),'no-store').catch(error=>{
  if(error.status===404||/itemNotFound|not found/i.test(error.message))return {docs:{}};
  throw error;
 });
 const itemKey34=(row,item)=>'item:'+row.id+':'+item.id;
 const missing34=row=>window.CCJobMoneyView31c?.missing(row)||row.missing||[];
 const due34=row=>Date.parse(row.closeoutDueDate||row.dueDate||row.due||'');
 function status34(row){
  const due=due34(row), stage=String(row.stage||'').toLowerCase(), now=Date.now();
  if(stage.includes('past due')||stage.includes('overdue')||due<now)return 0;
  if(stage.includes('due')||due<=now+7*86400000||stage.includes('needs closeout'))return 1;
  if(stage.includes('coming')||Number.isFinite(due))return 2;
  return 3;
 }
 function closeoutOrder34(a,b){
  const bucket=status34(a),other=status34(b);
  if(bucket!==other)return bucket-other;
  const date=row=>due34(row)||Date.parse(row.sourceModified)||0;
  return (date(a)-date(b))*(bucket<2?-1:1)||String(a.number).localeCompare(String(b.number));
 }
 const itemName=i=>[i.section||i.title,i.equipmentTag||i.equipmentName||i.tag||i.equipment||(i.id?'Item '+i.id:'')].filter((x,j,a)=>typeof x==='string'&&a.indexOf(x)===j).join(' / ');
 const control34=(label,row,item)=>'<button class="btn closeout-x34" data-x="closeoutNotNeeded34" aria-label="'+esc(label)+
   '" title="'+esc(label)+'" data-job="'+esc(row.id)+'"'+(item?' data-item="'+esc(item.id)+'"':'')+'>'+(item?'<span>'+esc(itemName(item))+' · '+esc(item.status||'Needed')+'</span> ':'')+'<b aria-hidden="true">&#215;</b></button>';
 X.closeoutNotNeeded34=async(d,b)=>{
  const epoch=CCProfiles.epoch, item=Boolean(d.item);
  if(item?!canItem34():!canJob34())throw Error('This board account cannot waive this requirement.');
  const row=(await read()).docs?.[d.job];
  if(!row || item&&!missing34(row).some(entry=>String(entry.id)===d.item))throw Error('Refresh Closeout to verify this item.');
  const id=item?'item:'+d.job+':'+d.item:'job:'+d.job;
  if(!armed(b,id,'Confirm not needed'))return;
  const actor=canJob34()?'tom':'lucas', path=spItem(board(decisionPath34(actor)));
  const identity={by:CCProfiles.email,at:new Date().toISOString()};
  const readVersion=async()=>{
   try {
    const meta=await g(path+'?$select=eTag');
    if(!meta.eTag)throw Error('SharePoint did not supply a version.');
    return {value:await fileRead34(actor),etag:meta.eTag};
   } catch(error){if(error.status===404||/itemNotFound/.test(error.message))return {value:{docs:{}},etag:null};throw error;}
  };
  await CCActionResults31.mergeCAS(readVersion,async(value,etag)=>{
   CCProfiles.stable(epoch);
   await gw(path+'/content'+(etag?'':'?@microsoft.graph.conflictBehavior=fail'),{
    method:'PUT',headers:{'Content-Type':'application/json','If-Match':etag||'0'},body:JSON.stringify({docs:value.docs}),
    ccRetryConflict33:true
   },['Files.ReadWrite.All'],'Saving closeout decision');
  },{[id]:identity});
  CCProfiles.stable(epoch);
  if(!(await fileRead34(actor)).docs?.[id])throw Error('SharePoint has not confirmed the change.');
  await render();
  return {result31:{status:'done',message:'Not needed recorded in SharePoint.'}};
 };
 function card(r,decisions={}){const percent=Number.isFinite(r.progress)?r.progress:null,missing=missing34(r).filter(item=>!decisions[itemKey34(r,item)]),documents=r.documents||[],packageLink=r.package?.url;
  return '<article class="card '+(cur.tab==='construction'&&!past(r)?['bad ','warn ','coming-up ','good '][status34(r)]:'')+(r.maintenanceNeeded?'maintenance-needed31':'')+'" data-closeout-job31="'+esc(r.id)+'"><div class="closeout-title35"><h3>#'+esc(r.number)+' '+esc(r.name)+'</h3>'+(canJob34()&&!past(r)?control34('Closeout not needed',r):'')+'</div>'+fact18('Stage',r.stage)+(percent===null?'<p>Completion percentage not supplied by the Closeout Jobs list.</p>':'<label>'+esc(Math.min(percent,100))+'% complete'+(percent>100?' <span class="pill">Over budget</span>':'')+'<progress class="closeout-progress31" max="100" value="'+Math.min(100,Math.max(0,percent))+'"></progress></label>')+'<small class="source31">Completion source: SharePoint Closeout Jobs · '+esc(r.progressAsOf?dts(r.progressAsOf):'date not supplied')+(r.progressAsOf&&Date.now()-Date.parse(r.progressAsOf)>864e5?' · The closeout list has not received a newer project percentage.':'')+'</small>'+(cur.tab==='construction'?metricsHtml(r):'')+(r.maintenanceNeeded?'<p class="bad"><b>Maintenance proposal still needed</b></p>':'')+(missing.length?'<details open><summary>Missing closeout items ('+missing.length+')</summary>'+missing.map(i=>canItem34()&&i.id?control34(itemName(i)+' is not needed',r,i):'<p>'+esc(itemName(i))+' · '+esc(i.status||'Needed')+'</p>').join('')+'</details>':'<p>No missing items in the published checklist.</p>')+'<div class="acts">'+(cur.tab==='construction'&&!past(r)?'<button class="btn pri" data-x="closeoutRun31" data-job="'+esc(r.id)+'">Run full closeout</button>':'')+(r.closeoutFolderUrl?'<a class="btn pri" href="'+esc(r.closeoutFolderUrl)+'" target="_blank" rel="noopener">Upload to this job’s Closeouts</a>':'<p>'+esc(r.folderReason||'The Closeouts folder is unavailable.')+'</p>')+(r.folderUrl?'<a class="btn" href="'+esc(r.folderUrl)+'" target="_blank" rel="noopener">Open job folder</a>':'')+'</div>'+jobStatus(r)+(documents.length?'<details'+(past(r)?' open':'')+'><summary>Closeout documents ('+documents.length+')</summary>'+documents.map(d=>'<p><a href="'+esc(d.url)+'" target="_blank" rel="noopener">'+esc(d.name)+'</a> <a href="'+esc(d.url+(d.url.includes('?')?'&':'?')+'download=1')+'">Download</a> <button class="btn" data-x="closeoutDraft31" data-job="'+esc(r.id)+'" data-doc="'+esc(d.id)+'">Email draft</button></p>').join('')+'</details>':'<p>No closeout documents are published in this job’s Closeouts folder.</p>')+(packageLink?'<a class="btn pri" href="'+esc(packageLink)+'" target="_blank" rel="noopener">View full package</a>':'<p>Full package not identified in the published folder.</p>')+'</article>';
 }
 async function page(title){
  const [feed,tom,lucas]=await Promise.all([read(),fileRead34('tom'),fileRead34('lucas')]);
  const decisions={...lucas.docs,...tom.docs},rows=CCBoard31.rows(feed);
  const active=rows.filter(r=>!past(r)&&!tom.docs?.['job:'+r.id]).sort(closeoutOrder34);
  const closed=rows.filter(past).sort((a,b)=>String(a.number).localeCompare(String(b.number)));
  const waived=rows.filter(r=>tom.docs?.['job:'+r.id]&&!past(r));
  const grid=list=>'<div class="card-grid31">'+list.map(r=>card(r,decisions)).join('')+'</div>';
  return '<h2>'+title+'</h2>'+CCService31.freshness('Closeout Jobs / Closeout Items',feed,1)+grid(active)+
   '<details><summary>Closed jobs ('+closed.length+')</summary>'+grid(closed)+'</details>'+
   (waived.length?'<details><summary>Closeout not needed ('+waived.length+')</summary>'+grid(waived)+'</details>':'');
 }
 V.service_closing=()=>page('Construction projects closing');
 function metricsHtml(row){const m=CCCloseoutPolicy31.metrics(metrics31,row.number),policy=window.CCJobMoneyView31c?.rules(row)||{},value=(r,key)=>Number.isFinite(r?.[key])?(key==='hours'?r[key]+' h':money(r[key],2)):'Not published';if(policy.tm){const supplied=window.CCJobMoneyView31c?.amounts(row)||{};return '<section class="closeout-metrics31"><h4>T&amp;M ? billed to date and cost</h4>'+fact18('Billed to date',Number.isFinite(supplied.billedToDate)?money(supplied.billedToDate,2):value(m?.actual,'revenue'))+fact18('Cost supplied by BuildOps',Number.isFinite(supplied.suppliedCost)?money(supplied.suppliedCost,2):value(m?.actual,'totalCost'))+'<p>T&amp;M: no budget is expected. Unpublished billed amounts remain unknown; no missing-budget flag. A supplied cost is not claimed as a complete cost ledger.</p></section>';}return m?'<section class="closeout-metrics31"><h4>To date / budget</h4>'+['laborCost','materialCost','hours'].map(key=>fact18({laborCost:'Labor',materialCost:'Materials',hours:'Hours'}[key],value(m.actual,key)+' / '+value(m.budget,key))).join('')+(policy.noBilling?'<p>'+esc(policy.billingReason)+'</p>':fact18('Billing percentage',Number.isFinite(m.actual.billingPct)?m.actual.billingPct+'%':'Not published by this job report; completion percentage above is not billing.'))+'<small>Job report source: '+esc(m.asOf||'date not supplied')+'</small></section>':policy.noBilling?'<p>'+esc(policy.billingReason)+' Job costs are not published in the current report.</p>':'<p>Job budget/billing report not published for this job. The closeout checklist and folder remain available.</p>';}

 function jobStatus(row){const r=[...(window.CCResults31?.records.values()||[])].filter(r=>r.handler==='closeoutRun31'&&r.data?.job===row.id).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0];return r?'<p class="closeout-result31" role="status">'+esc(r.status+': '+r.message)+'</p>'+outputLinks(r.outputs):'';}
 function outputLinks(paths=[]){return paths.filter(p=>typeof p==='string'&&p.startsWith('Open Construction Projects/Claude outputs/dispatch/artifacts/cc-closeout31-')&&!p.includes('..')&&!p.includes('\\')).map(p=>'<p><a class="btn" target="_blank" rel="noopener" href="https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+p.split('/').map(encodeURIComponent).join('/')+'">'+esc(p.split('/').pop())+'</a></p>').join('');}
 V.construction_closeout=async()=>{metrics31=await L.jobBoard().catch(()=>null);return page('Construction closeout');};
 X.closeoutRun31=async(d,b)=>{if([...CCResults31.records.values()].some(r=>r.handler==='closeoutRun31'&&r.data?.job===d.job&&r.jobId&&r.status==='waiting'))return {result31:{pending:true,message:'This closeout is already queued. Its result will appear here and in Needs You.'}};if(!armed(b,'closeout31-'+d.job,'Tap again: build full package'))return;if(!confirm('Build the complete internal closeout draft and all nine section PDFs? No documents are sent or published to customers.'))return;const row=(await read()).docs?.[d.job];if(!row)throw Error('Refresh; the Closeout Jobs row changed.');const uuid=crypto.randomUUID(),id='cc-closeout31-'+uuid,at=new Date().toISOString(),job=CCCloseoutPolicy31.job(row,CCProfiles.email,id,at),filename=CCCloseoutPolicy31.filename(job);if(CCProfiles.owner()){await gw(spItem(ROOT+'/dispatch/inbox/'+filename)+'/content',{method:'PUT',headers:{'If-None-Match':'*','Content-Type':'application/json'},body:JSON.stringify(job)},['Files.ReadWrite.All'],'Queueing the full closeout build');const proof=await spJSON(ROOT+'/dispatch/inbox/'+filename,'no-store');if(proof.id!==id)throw Error('The closeout queue did not confirm the job.');}else await CCTeamDrive27.queue('closeout-requests',{id:uuid,by:CCProfiles.email,actor:CCProfiles.profile.dataRoot,requestedAt:at,status:'pending',jobId:d.job});return {result31:{pending:true,jobId:CCProfiles.owner()?id:uuid,message:'Full closeout build queued. Waiting for the worker, not marked done.'}};};
 X.closeoutDraft31=async d=>{const feed=await read(),job=feed.docs?.[d.job],doc=job?.documents?.find(r=>r.id===d.doc);if(!doc)throw Error('This closeout document changed; refresh and select it again.');const path=CCOwner22.graphPath('/me/messages'),access=await CCAuth23.acquire(pca,account,CCOwner22.backup()?['Mail.ReadWrite.Shared']:['Mail.ReadWrite'],sessionStorage,authRedirectUri()),signature=CCProfiles.owner()?await tomSignature.load():await CCTeamData24.signature(),body={subject:'#'+job.number+' '+job.name+' — '+doc.name,body:{contentType:'HTML',content:htmlBody('Here is '+doc.name+' for '+job.name+'!')+'<p style="'+mailBodyStyle+'"><a href="'+esc(doc.url)+'">View closeout document</a></p>'+signature}};CCProfiles.assertRead(path,{method:'POST',body});const result=await fetch(GRAPH+path,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!result.ok)throw requestFailure23('POST',path,result.status,'Closeout draft could not be saved');const draft=await result.json();sheet('<h2>Draft saved in your Outlook mailbox</h2><p>Add the recipient and review the document link. Nothing was sent.</p>'+source1204(draft.webLink||'https://outlook.office.com/mail/','Open draft'));return {result31:{status:'done',message:'Closeout email draft saved; nothing sent.'}};};
 window.CCCloseout31={read,card,page,past,attention,metricsHtml,jobStatus,outputLinks};
 addEventListener('cc-closeout-result31',()=>{if(cur.tab==='construction'&&sub()==='closeout'||cur.tab==='service'&&sub()==='closing')setTimeout(()=>void render(),0);});
})();
