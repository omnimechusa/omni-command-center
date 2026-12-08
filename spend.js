/* Spend Watch is explicitly restricted to Tom's board/account. No remote mail sends. */
'use strict';
const spendAllowed=()=>OmniSpend.allowed('8ef19b64',account?.username);
const spendPaths=name=>board('spend/'+name+'.json');
async function spendLoad(){
  if(!spendAllowed())throw new Error('Spend Watch is available only on Tom’s board.');
  return data('spendWatch',async()=>{
    const [flags,recs,decisions,status,overhead]=await Promise.all(['flags','recs','decisions','status','overhead-vendors'].map(name=>spJSON(spendPaths(name))));
    return {handled:[...(flags.handled||[]),...(flags.flags||[]).filter(f=>OmniSpend.active(decisions.keys?.[f.key]||decisions.docs?.[f.key]))],flags:OmniSpend.flags(flags,decisions).filter(f=>f.ruleId!=='C1'||!(overhead.confirmed||[]).includes(f.vendor)),recs:OmniSpend.recs(recs,decisions),decisions,status,overhead};
  },1);
}
const spendMoney=value=>value==null?'$ unknown':money(value,2);
function spendFlagCard(f){
  return '<article class="card"><div class="t">'+esc(f.ruleId+' · '+f.vendor+' · '+f.docNo)+'</div><div class="s">'+esc(f.date+' · '+f.buyer+' · '+f.buyerEvidence)+'</div><div class="v bad">'+spendMoney(f.difference)+'</div><div class="p">'+esc(f.arithmetic)+'</div><div class="s">Should cost: '+spendMoney(f.shouldCost)+' · '+esc(f.shouldCostSource||'No supported benchmark')+'</div>'+(f.links?.receipt?'<button class="btn" data-x="spendSource" data-path="'+esc(f.links.receipt)+'">Open receipt</button>':'')+(f.links?.po?'<button class="btn" data-x="spendPO" data-po="'+esc(f.links.po)+'">View PO record</button>':'')+Object.entries(f.links||{}).filter(([,href])=>/^https:\/\//i.test(href)).map(([label,href])=>source1204(href,label)).join('')+'<div class="acts">'+[['ok','OK'],['not_ok','Not OK'],['snooze14d','Snooze 14 days'],['draft','Ask buyer — draft only']].map(([action,label])=>'<button class="btn" data-x="spendAction" data-action="'+action+'" data-key="'+esc(f.key)+'">'+label+'</button>').join('')+'</div></article>';
}
V.construction_spflags=async()=>{
  const state=await spendLoad();
  return report1204(state.status.updatedAt,'Spend Watch · '+(state.status.sources?.qbo?.source||'QBO source unavailable'))+'<h2>Spend flags</h2>'+['Overcost','Waste','Employee purchase'].map(category=>{const rows=state.flags.filter(f=>f.category===category);return '<h3>'+esc(category)+' <span class="n">'+rows.length+'</span></h3>'+(rows.map(spendFlagCard).join('')||'<div class="empty">All clear.</div>');}).join('')+(state.handled.length?'<details class="handled"><summary>Handled ('+state.handled.length+')</summary>'+state.handled.map(f=>'<article class="card"><div class="t">'+esc(f.ruleId+' ? '+f.vendor+' ? '+f.docNo)+'</div><p>'+esc(f.arithmetic)+'</p></article>').join('')+'</details>':'');
};
V.construction_sprecs=async()=>{
  const state=await spendLoad();
  return report1204(state.status.updatedAt,'Purchasing recommendations')+['Vendors','Stock lists','Rentals','Cards and limits','PO rules','Tools'].map(category=>{const rows=state.recs.filter(r=>r.category===category),newCount=rows.filter(r=>r.status==='new').length;return '<h3>'+esc(category)+(newCount?' <span class="n">'+newCount+'</span>':'')+'</h3>'+rows.map(r=>'<article class="card"><div class="t">'+esc(r.title)+'</div><div class="p">'+esc(r.change)+'</div><b>'+spendMoney(r.monthly)+'/mo · '+spendMoney(r.annual)+'/yr</b><div class="p">'+esc(r.math)+'</div><div class="s">'+esc(r.evidence)+' · '+esc(r.status)+'</div><div class="acts">'+[['approved','Approve'],['dismissed','Dismiss'],['later','Later']].map(([action,label])=>'<button class="btn" data-x="spendRec" data-action="'+action+'" data-id="'+esc(r.id)+'">'+label+'</button>').join('')+'</div></article>').join('');}).join('');
};
async function spendWrite(name,mutate){
  if(!spendAllowed()||DEMO)throw new Error('A signed-in Tom account is required.');
  let document;try{document=await spJSON(spendPaths(name),'no-store');}catch(error){if(!missing(error))throw error;document={docs:{}};}
  mutate(document);document.updatedAt=new Date().toISOString();
  await gw(spItem(spendPaths(name))+'/content',{method:'PUT',body:JSON.stringify(document)},WRITE_SCOPES,'Saving Spend Watch');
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
  const state=await spendLoad(),flag=state.flags.find(f=>f.key===d.key);if(!flag)throw new Error('Refresh this flag.');
  if(d.action==='draft'){
    await spendWrite('draft-requests',document=>{document.docs||={};document.docs[crypto.randomUUID()]={flagKey:flag.key,status:'pending',createdAt:new Date().toISOString(),buyer:flag.buyer,subject:'Spend Watch - '+flag.ruleId+' '+flag.vendor,body:flag.arithmetic+'\n\nPlease review this purchase. Buyer: '+flag.buyer};});
    toast('Outlook draft requested. Nothing will be sent.');return;
  }
  await spendWrite('decisions',document=>{document.keys||={};document.docs||={};const decision={status:d.action,at:new Date().toISOString(),who:account.username};document.keys[d.key]=decision;document.docs[d.key]=decision;});
  toast('Decision saved.');
};
X.spendOverhead=async d=>{if(!confirm('Confirm '+d.vendor+' as recurring overhead without a PO?'))return;await spendWrite('overhead-vendors',document=>{document.confirmed=[...new Set([...(document.confirmed||[]),d.vendor])];document.newSinceConfirmation=(document.newSinceConfirmation||[]).filter(vendor=>vendor!==d.vendor);});};
X.spendRec=async d=>{
  await spendWrite('decisions',document=>{document.recommendations||={};document.recommendations[d.id]=d.action;});toast('Recommendation saved.');
};
async function spendBadges(){
  if(!spendAllowed()){delete BADGE.construction_spflags;delete BADGE.construction_sprecs;return;}
  try{const state=await spendLoad();BADGE.construction_spflags=state.flags.length;BADGE.construction_sprecs=state.recs.filter(r=>r.status==='new').length;paintNav();}catch(_){/* unavailable is shown in the view, never a fabricated zero */}
}
const spendBaseTabs=TABS.construction;
const spendPriorDynamic=DYN.construction;
DYN.construction=()=>[...(spendPriorDynamic?.()||spendBaseTabs),...(spendAllowed()?[['spflags','Spend Watch'],['sprecs','Purchasing recommendations']]:[])];
CCBadgeInventory.actionable.construction.spflags='Unresolved purchasing flags on Tom’s board.';
CCBadgeInventory.actionable.construction.sprecs='New purchasing recommendations waiting on Tom.';
const spendBaseNav=paintNav;
paintNav=function(){
  const original=TABS.construction;try{TABS.construction=DYN.construction();spendBaseNav();}finally{TABS.construction=original;}
};
const spendBaseBadges=bgBadges;
bgBadges=async function(){await spendBaseBadges();await spendBadges();};
if(account)void spendBadges();
