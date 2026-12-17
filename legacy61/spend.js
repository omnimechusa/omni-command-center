/* Spend Watch is explicitly restricted to Tom's board/account. No remote mail sends. */
'use strict';
const spendAllowed=()=>OmniSpend.allowed('8ef19b64',CCProfiles.owner()?CCOwner22.boardIdentity():account?.username);
const spendPaths=name=>board('spend/'+name+'.json');
async function spendLoad(){
  if(!spendAllowed())throw new Error('Spend Watch is available only on Tom’s board.');
  return data('spendWatch',async()=>{
    const [flags,recs,decisions,status,overhead]=await Promise.all(['flags','recs','decisions','status','overhead-vendors'].map(name=>spJSON(spendPaths(name))));
    return {...OmniSpend.buckets(flags,decisions,Date.now(),overhead),recs:OmniSpend.recs(recs,decisions),decisions,status,overhead};
  },1);
}
const spendMoney=value=>value==null?'$ unknown':money(value,2);
function spendFlagCard(f){
  return '<article class="card"><div class="t">'+esc(f.ruleId+' · '+f.vendor+' · '+f.docNo)+'</div><div class="s">'+esc((f.dept||'Unassigned')+' / '+f.date+' · '+f.buyer+' · '+f.buyerEvidence)+'</div><div class="v bad">'+spendMoney(f.difference)+'</div><div class="p">'+esc(f.arithmetic)+'</div><div class="s">Should cost: '+spendMoney(f.shouldCost)+' · '+esc(f.shouldCostSource||'No supported benchmark')+'</div>'+(f.links?.receipt?'<button class="btn" data-x="spendSource" data-path="'+esc(f.links.receipt)+'">Open receipt</button>':'')+(f.links?.po?'<button class="btn" data-x="spendPO" data-po="'+esc(f.links.po)+'">View PO record</button>':'')+Object.entries(f.links||{}).filter(([,href])=>/^https:\/\//i.test(href)).map(([label,href])=>source1204(href,label)).join('')+'<div class="acts">'+[['ok','OK'],['not_ok','Not OK'],['snooze14d','Snooze 14 days'],['draft','Ask buyer — draft only']].map(([action,label])=>'<button class="btn" data-x="spendAction" data-action="'+action+'" data-key="'+esc(f.key)+'">'+label+'</button>').join('')+'</div></article>';
}
function spendHistory(state,dept,unassigned=false){
  if(!state.history.length)return '';
  const rules=[...new Set(state.history.map(row=>row.ruleId))].sort();
  return '<details data-spend-history><summary>'+esc(state.historyLabel)+' ('+state.history.length+')</summary>'+rules.map(rule=>{
    const rows=state.history.filter(row=>row.ruleId===rule);
    return '<details><summary>'+esc(rule)+' ('+rows.length+')</summary><button class="btn" data-x="spendHistory" data-rule="'+esc(rule)+'" data-dept="'+esc(dept)+'" data-unassigned="'+unassigned+'">Mark history reviewed ('+rows.length+')</button>'+rows.map(spendFlagCard).join('')+'</details>';
  }).join('')+'</details>';
}
async function spendFlagsView(dept){
  const state=OmniSpend.department(await spendLoad(),dept);
  return report1204(state.status.updatedAt,'Spend Watch')+((state.overhead.newSinceConfirmation||[]).length?'<details><summary>Recurring overhead awaiting confirmation ('+state.overhead.newSinceConfirmation.length+')</summary>'+state.overhead.newSinceConfirmation.map(vendor=>'<div class="card">'+esc(vendor)+'<button class="btn" data-x="spendOverhead" data-vendor="'+esc(vendor)+'">Confirm recurring overhead</button></div>').join('')+'</details>':'')+'<h2>'+esc(dept)+' Spend Watch - Flags ('+(state.flags.length+state.unassigned.flags.length)+')</h2>'+['Overcost','Waste','Employee purchase'].map(category=>{const rows=state.flags.filter(f=>f.category===category);return '<h3>'+esc(category)+' ('+rows.length+')</h3>'+(rows.map(spendFlagCard).join('')||'<div class="empty">All clear.</div>');}).join('')+spendHistory(state,dept)+spendUnassigned(state,dept)+(state.doubtful.length?'<details data-spend-doubtful><summary>Match doubtful - check the doc ('+state.doubtful.length+')</summary>'+state.doubtful.map(spendFlagCard).join('')+'</details>':'')+(state.handled.length?'<details class="handled"><summary>Done / handled ('+state.handled.length+')</summary>'+state.handled.map(f=>'<article class="card"><div class="t">'+esc(f.ruleId+' - '+f.vendor+' - '+f.docNo)+'</div><p>'+esc(f.arithmetic)+'</p></article>').join('')+'</details>':'');
};
X.spendHistory=async d=>{
  const state=OmniSpend.department(await spendLoad(),d.dept),rows=(d.unassigned==='true'?state.unassigned.history:state.history).filter(row=>row.ruleId===d.rule);
  if(!rows.length||!confirm('Mark '+rows.length+' '+d.rule+' history items reviewed?'))return;
  await spendWrite('decisions',document=>{document.keys||={};document.docs||={};for(const row of rows){const decision={status:'history-ok',category:'history-ok',at:new Date().toISOString(),who:account.username};document.keys[row.key]=decision;document.docs[row.key]=decision;}});
  toast('History marked reviewed.');
};
function spendRecCard(r){
  return '<article class="card"><div class="t">'+esc(r.title)+'</div><div class="p">'+esc(r.change)+'</div><b>'+esc(r.moneyHeadline||(spendMoney(r.monthly)+'/mo / '+spendMoney(r.annual)+'/yr'))+'</b><div class="p">'+esc(r.math)+'</div><div class="s">'+esc(r.evidence)+' / '+esc(r.status)+'</div><div class="acts">'+[['approved','Approve'],['dismissed','Dismiss'],['later','Later']].map(([action,label])=>'<button class="btn" data-x="spendRec" data-action="'+action+'" data-id="'+esc(r.id)+'">'+label+'</button>').join('')+'</div></article>';
}
async function spendRecsView(dept){
  const state=OmniSpend.department(await spendLoad(),dept);
  const unknown=state.unassigned.recs;
  return report1204(state.status.updatedAt,dept+' Spend Watch - Purchasing recommendations')+['Vendors','Stock lists','Rentals','PO rules','Tools'].map(category=>{const rows=state.recs.filter(r=>r.category===category),n=rows.filter(r=>r.status==='new').length;return '<h3>'+esc(category)+(n?' <span class="n">'+n+'</span>':'')+'</h3>'+rows.map(spendRecCard).join('');}).join('')+(unknown.length?'<details data-spend-unassigned-recs><summary>Unassigned recommendations ('+unknown.length+')</summary>'+unknown.map(spendRecCard).join('')+'</details>':'');
}
async function spendWrite(name,mutate){
  if(!spendAllowed()||DEMO)throw new Error('A signed-in Tom account is required.');
  let document;try{document=await spJSON(spendPaths(name),'no-store');}catch(error){if(!missing(error))throw error;document={docs:{}};}
  mutate(document);document.updatedAt=new Date().toISOString();
  await gw(spItem(spendPaths(name))+'/content',{method:'PUT',body:JSON.stringify(document)},WRITE_SCOPES,'Saving Spend Watch');
  const confirmed=await spJSON(spendPaths(name),'no-store');
  if(JSON.stringify(confirmed)!==JSON.stringify(document))throw Error('SharePoint has not confirmed this Spend Watch change. Refresh before retrying.');
  delete mem.spendWatch;await spendBadges();render();
}
X.spendSource=async d=>{
  if(!spendAllowed())throw new Error("Tom?s board only.");
  const marker='OmniMech - Documents\\',index=d.path.indexOf(marker);
  if(index<0)throw new Error('Source is outside the shared library.');
  const relative=d.path.slice(index+marker.length).replaceAll('\\','/');
  if(relative.split('/').some(part=>part==='..'||part==='.'))throw new Error('Invalid source path.');
  const meta=await g(spItem(relative)+'?$select=webUrl');
  if(!/^https:\/\//i.test(meta.webUrl||''))throw new Error('SharePoint did not return an openable source URL.');
  sheet('<a class="btn pri" href="'+esc(meta.webUrl)+'" target="_blank" rel="noopener">Open SharePoint source</a>');
};
X.spendPO=async d=>{
  if(!spendAllowed())throw new Error("Tom?s board only.");
  const data=await spJSON(spendPaths('buyers')),row=(data.buyers||[]).find(row=>row.po===d.po);
  if(!row)throw new Error('This exact PO is absent from the current snapshot.');
  sheet('<h2>BuildOps PO '+esc(row.po)+'</h2><p>'+esc(row.vendor)+' ? '+esc(row.job||'Job not resolved')+'</p><p>'+spendMoney(row.total)+' ? '+esc(row.date)+'</p><p>Buyer: '+esc(row.buyer)+' ? '+esc(row.evidence)+'</p><p>Read-only source snapshot. No accounting change is made.</p>');
};
X.spendAction=async d=>{
  const state=await spendLoad(),flag=[...state.flags,...state.history,...state.doubtful].find(f=>f.key===d.key);if(!flag)throw new Error('Refresh this flag.');
  if(d.action==='draft'){
    await spendWrite('draft-requests',document=>{document.docs||={};document.docs[crypto.randomUUID()]={flagKey:flag.key,status:'pending',createdAt:new Date().toISOString(),buyer:flag.buyer,subject:'Spend Watch - '+flag.ruleId+' '+flag.vendor,body:flag.arithmetic+'\n\nPlease review this purchase. Buyer: '+flag.buyer};});
    toast('Outlook draft requested. Nothing will be sent.');return;
  }
  await spendWrite('decisions',document=>{document.keys||={};document.docs||={};const decision={status:d.action,at:new Date().toISOString(),who:account.username};const key=flag.decisionKey||flag.key;document.keys[key]=decision;document.docs[key]=decision;});
  toast('Decision saved.');
};
X.spendOverhead=async d=>{if(!confirm('Confirm '+d.vendor+' as recurring overhead without a PO?'))return;await spendWrite('overhead-vendors',document=>{document.confirmed=[...new Set([...(document.confirmed||[]),d.vendor])];document.newSinceConfirmation=(document.newSinceConfirmation||[]).filter(vendor=>vendor!==d.vendor);});};
X.spendRec=async d=>{
  await spendWrite('decisions',document=>{document.recommendations||={};document.recommendations[d.id]=d.action;});toast('Recommendation saved.');
};
async function spendBadges(){
  if(!spendAllowed()){for(const section of ['construction','service'])for(const sub of ['spflags','sprecs'])delete BADGE[section+'_'+sub];return;}
  try{const all=await spendLoad(),construction=OmniSpend.department(all,'Construction'),service=OmniSpend.department(all,'Service');
    BADGE.construction_spflags=construction.flags.length+construction.unassigned.flags.length;
    BADGE.construction_sprecs=[...construction.recs,...construction.unassigned.recs].filter(r=>r.status==='new').length;
    BADGE.service_spflags=service.flags.length+service.unassigned.flags.length;
    BADGE.service_sprecs=[...service.recs,...service.unassigned.recs].filter(r=>r.status==='new').length;
    paintNav();}catch(_){/* The view reports unavailable sources. */}
}
function spendUnassigned(state,dept){
  const u=state.unassigned,total=['flags','history','doubtful','handled'].reduce((n,key)=>n+u[key].length,0);
  if(!total)return '';
  return '<details data-spend-unassigned><summary>Unassigned ('+u.flags.length+' current; '+total+' total)</summary><p class="s">Shared on both departments. A decision here applies everywhere.</p>'+u.flags.map(spendFlagCard).join('')+spendHistory({...u,historyLabel:state.historyLabel},dept,true)+(u.doubtful.length?'<details><summary>Match doubtful ('+u.doubtful.length+')</summary>'+u.doubtful.map(spendFlagCard).join('')+'</details>':'')+(u.handled.length?'<details><summary>Done / handled ('+u.handled.length+')</summary>'+u.handled.map(spendFlagCard).join('')+'</details>':'')+'</details>';
}
const spendOriginalTabs={},spendOriginalDynamic={};
for(const [section,dept] of [['construction','Construction'],['service','Service']]){
  V[section+'_spflags']=()=>spendFlagsView(dept);
  V[section+'_sprecs']=()=>spendRecsView(dept);
  spendOriginalTabs[section]=TABS[section];spendOriginalDynamic[section]=DYN[section];
  DYN[section]=()=>[...(spendOriginalDynamic[section]?.()||spendOriginalTabs[section]),...(spendAllowed()?[['spflags','Spend Watch - Flags'],['sprecs','Spend Watch - Purchasing recommendations']]:[])];
  CCBadgeInventory.actionable[section].spflags='Unresolved department purchasing flags, including shared Unassigned items on Tom board.';
  CCBadgeInventory.actionable[section].sprecs='New department purchasing recommendations waiting on Tom.';
}
const spendBaseNav=paintNav;
paintNav=function(){
  const construction=TABS.construction,service=TABS.service;
  try{TABS.construction=DYN.construction();TABS.service=DYN.service();spendBaseNav();}
  finally{TABS.construction=construction;TABS.service=service;}
};
const spendBaseBadges=bgBadges;
bgBadges=async function(){await spendBaseBadges();await spendBadges();};
if(account)void spendBadges();
