/* Construction Closeout/Warranty and one Materials home; keep every existing renderer. */
'use strict';
(()=>{
 const old={...V};function configure(){TABS.construction=TABS.construction.filter(([k])=>!['materials','closeout','warranty','leadtime','spend'].includes(k));const at=TABS.construction.findIndex(([k])=>k==='todo');TABS.construction.splice(at<0?2:at+1,0,['materials','Materials'],['closeout','Closeout'],['warranty','Warranty']);}
 const teamConfigure=window.CCTeamConfigure24;window.CCTeamConfigure24=function(...a){const result=teamConfigure?.(...a);configure();return result;};
 const previousSubs=subsOf;subsOf=function(tab){return tab==='construction'?TABS.construction.filter(([k])=>CCProfiles.allowedTab(tab,k)):previousSubs(tab);};boardNavigation.construction=configure;const home=home18;home18=function(tab,key){if(tab==='construction'&&['leadtime','spend'].includes(key))return [tab,'materials'];if(tab==='construction'&&['materials','closeout','warranty'].includes(key))return [tab,key];return home(tab,key);};CCHomes18.resolve=home18;
 V.construction_materials=async()=>{
  const incoming=await old.construction_leadtime();
  return CCService31.section('construction-incoming','What is coming',CCService31.noLeads(incoming))+
   (CCProfiles.owner()?'<details data-construction-spend34><summary>What we are spending</summary><div role="status"></div></details>':'');
 };
 document.addEventListener('toggle',async event=>{
  const details=event.target;
  if(!details.matches?.('[data-construction-spend34]')||!details.open||details.dataset.loading||!CCProfiles.owner())return;
  const body=details.querySelector('[role="status"]'),epoch=CCProfiles.epoch;
  details.dataset.loading='true';
  body.textContent='Loading spending…';
  try {
   const content=await old.construction_spend();
   if(details.isConnected&&CCProfiles.epoch===epoch&&CCProfiles.owner()){
    body.innerHTML=CCService31.noLeads(content);
    CCPresentation31.polish(body);
    W.construction_spend?.();
    void CCPurchases31.decorate();
   }
  } catch(error) {
   if(details.isConnected&&CCProfiles.epoch===epoch)body.innerHTML=err(error);
   details.dataset.loading='';
  }
 },true);
 W.construction_materials=()=>W.construction_leadtime?.();
 V.construction_warranty=async()=>{
  const [feed,board,links]=await Promise.all([boardRead18('maint/warranty31.json'),L.jobBoard().catch(()=>null),dbLoad('maint','callback-links27',0)]),rows=CCBoard31.rows(feed).map(r=>({...r,...links.docs?.[r.id]})).filter(r=>CCService31.column(r)==='project').sort(warrantyNewest34),cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-1);
  const closed=r=>Boolean(lastWarrantyDate34(r)&&lastWarrantyDate34(r)<cutoff.getTime()),statuses=[...new Set(rows.map(r=>r.status).filter(Boolean))],state=store.get('constructionWarranty31',{}),visible=rows.filter(r=>(!state.status||r.status===state.status)&&(!state.job||r.number===state.job));
  const card=r=>{const m=CCCloseoutPolicy31.metrics(board,r.originalNumber),extra=r.periods?.year,cost=m?.actual.totalCost,hours=m?.actual.hours,comparison=m&&Number.isFinite(cost)&&Number.isFinite(extra?.cost)?fact18('Base job cost / with this warranty (YTD)',money(cost,2)+' / '+money(cost+extra.cost,2))+fact18('Base hours / with this warranty (YTD)',Number.isFinite(hours)&&Number.isFinite(extra.hours)?hours+' / '+(hours+extra.hours):'Not published')+'<small>Original job report '+esc(m.asOf)+'; warranty source '+esc(feed.periods?.year?.sourceUpdatedAt||'not published')+'. Warranty is a separate linked call; these are not claimed as lifetime totals.</small>':'<p>Without/with warranty comparison is unavailable until the original job and its cost report are linked. No original cost is invented.</p>';return CCService31.warrantyCard(r,null,feed).replace('</article>',comparison+'</article>');};
  return CCService31.warrantySummary(feed,rows)+'<h2>Construction warranty</h2><div class="seg"><label>Construction job<select data-construction-warranty31="job"><option value="">All construction warranty jobs</option>'+rows.map(r=>'<option value="'+esc(r.number)+'"'+(r.number===state.job?' selected':'')+'>#'+esc(r.number)+' '+esc(r.jobName)+'</option>').join('')+'</select></label><label>Status<select data-construction-warranty31="status"><option value="">All statuses</option>'+statuses.map(s=>'<option'+(s===state.status?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div>'+CCService31.freshness('maint/warranty31.json',feed,24)+'<div class="card-grid31">'+(visible.some(r=>!closed(r))?visible.filter(r=>!closed(r)).map(card).join(''):'<p>No open construction warranty calls match these filters. Complete and closed calls are below.</p>')+'</div><details><summary>Complete / closed ('+visible.filter(closed).length+')</summary><div class="card-grid31">'+visible.filter(closed).map(card).join('')+'</div></details>';
 };
 document.addEventListener('change',event=>{if(!event.target.matches('[data-construction-warranty31]'))return;store.set('constructionWarranty31',{...store.get('constructionWarranty31',{}),[event.target.dataset.constructionWarranty31]:event.target.value});render();});const before=render;render=async function(...a){configure();await before(...a);configure();paintNav();};window.CCConstruction31={old,configure};configure();
})();
