'use strict';
const graphFreshness8=g;
g=async function(path,opt={}){
  if(activeReads1204){let label=String(path).split('?')[0];const root=label.indexOf('root:/');
    if(root>=0)label='SharePoint '+label.slice(root+6).replace(/:\/(?:content)?$/,'');
    else label=label.replace(/\/[A-Za-z0-9+_=.-]{24,}/g,'/{id}');
    activeReads1204.add('Graph:'+label);
  }
  return graphFreshness8(path,opt);
};
const contentWaitingTom12 = posts => posts.filter(p =>
  ['needs channel','waiting on Meta token'].includes(String(p.status||'').toLowerCase()) || p.metaStatus==='failed' ||
  (/^(new|pending)$/i.test(p.status||'') && !isSunk('post_'+p.id)));
const refreshBadges12 = bgBadges;
bgBadges = async function(){ await refreshBadges12(); try { await loadSunk(); BADGE.marketing_content=contentWaitingTom12(await mPosts()).length; paintNav(); } catch(_){} };
const fullContentView12=V.marketing_content;
V.marketing_content = async () => { await loadSunk(); const waiting=contentWaitingTom12(await mPosts()); BADGE.marketing_content=waiting.length; return `<div class="kpis">${kpi(waiting.length,'Waiting on Tom',waiting.length?'hot':'')}</div>`+await fullContentView12(); };
V.service_reports = async () => {
  const [d,board,media] = await Promise.all([L.field(),cJobs().catch(()=>({jobs:[]})),dbLoad('cc','fieldreports-media',5).catch(()=>({docs:{}}))]), cutoff = new Date(Date.now()-30*864e5).toISOString().slice(0,10);
  const jobNo = r => String(r.job_no||r.job||'?');
  const department = r => r.department||r.dept||board.jobs.find(j=>String(j.key)===jobNo(r))?.dept||'';
  const rows = (d.reports||[]).filter(r => String(r.date||'')>=cutoff && /residential|commercial/i.test(String(department(r))))
    .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const groups=new Map();for(const r of rows){const key=jobNo(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const photoRows=new Map(await Promise.all(rows.map(async r=>[r,await fieldDropPhotos1204(r,'service')])));
  const meta=r=>[r.customer||'Customer unavailable',r.author||r.tech||'Tech unavailable',dayS(r.date)].map(esc).join(' · ');
  const body=r=>{const key=jobNo(r)+'|'+r.date;return (r.text?`<div class="p">${esc(r.text)}</div>`:'')+fieldMedia1204(media.docs?.[key],r,()=>'',photoRows.get(r)||[]);};
  const mini=r=>`<article class="previous-report"><div class="s"><b>${esc(dayS(r.date))}</b> · ${meta(r)} · ${esc(department(r))}</div>${body(r)}</article>`;
  const moreByJob=new Map();
  X.serviceMoreReports15=async(d0,b)=>{const remaining=moreByJob.get(d0.key)||[],batch=remaining.splice(0,30),list=b.closest('details')?.querySelector('[data-previous-list]');if(list&&batch.length)list.insertAdjacentHTML('beforeend',batch.map(mini).join(''));if(!remaining.length)b.remove();else b.textContent='+30 more ('+remaining.length+' remaining)';};
  const cards=[...groups.entries()].map(([key,reports])=>{const current=reports[0],older=reports.slice(1),first=older.slice(0,7),pageKey=encodeURIComponent(key);if(older.length>7)moreByJob.set(pageKey,older.slice(7));
    return `<article class="card field-report-current"><div class="row"><div><div class="t">${current.job_no?'#'+esc(current.job_no)+' ':''}${esc(current.job||'')}</div><div class="s">${meta(current)}</div></div><span class="pill">${esc(department(current))}</span></div>${body(current)}${older.length?`<details class="fold"><summary>Previous reports (${older.length})</summary><div data-previous-list>${first.map(mini).join('')}</div>${older.length>7?`<div class="acts"><button class="btn" data-x="serviceMoreReports15" data-key="${esc(pageKey)}">+30 more (${older.length-7} remaining)</button></div>`:''}</details>`:''}</article>`;
  }).join('');
  return `<h2>Job reports<small>Residential and Commercial · last 30 days · newest first · ${rows.length}</small></h2>`+(cards||'<div class="empty">No Residential or Commercial job reports in the last 30 days.</div>');
};
W.service_reports=()=>view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
/* The Claude queue gets a short refresh cadence only while open and visible. */
setInterval(()=>{if(document.hidden||cur.tab!=='command'||sub()!=='queue')return;for(const k of routeReads1204.get('command_queue')||[])delete mem[k];void render();},15000);
async function outlookFolders12(){
  const root=await pageItems1204('/me/mailFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,parentFolderId,childFolderCount');
  const all=root.map(x=>({...x,path:x.displayName,depth:0}));
  for(let i=0;i<all.length;i++){const parent=all[i];if(parent.depth>=3||!parent.childFolderCount)continue;
    const children=await pageItems1204('/me/mailFolders/'+encodeURIComponent(parent.id)+'/childFolders?$top=100&includeHiddenFolders=true&$select=id,displayName,parentFolderId,childFolderCount');
    children.forEach(x=>all.push({...x,path:parent.path+'/'+x.displayName,depth:parent.depth+1}));
  }
  return all;
}
const normBidFolder12=s=>String(s||'').toLowerCase().replace(/^\s*\d{1,2}-\d{1,2}(-\d{2,4})?\s*/,'').replace(/[^a-z0-9]+/g,' ').trim();
async function liveBidFolders12(){
  const [folders,data]=await Promise.all([outlookFolders12(),sData()]);
  const onHold=folders.find(f=>/^on hold$/i.test(f.displayName)), might=folders.find(f=>/^might bid$/i.test(f.displayName));
  const folderFor=b=>{const names=[b.sp_name,b.title,bName(b)].map(normBidFolder12).filter(Boolean);return folders.find(f=>f.parentFolderId===(onHold?.id||might?.id)&&names.includes(normBidFolder12(f.displayName)));};
  const hold=onHold?data.bids.filter(b=>bOpen(b)&&folderFor(b)?.parentFolderId===onHold.id):[];
  const maybe=data.bids.filter(b=>bOpen(b)&&(b.might_bid===true||b.mightBid===true||b.section==='might_bid'||(might&&folderFor(b)?.parentFolderId===might.id)));
  return {folders,bids:data.bids,chatFor:data.chatFor,hold,maybe,onHold,might,folderFor};
}
function archiveDestination12(folders){
  return folders.find(f=>/^not bidding$/i.test(f.displayName))||folders.find(f=>/^closed\/not bid$/i.test(f.path))||
    folders.find(f=>/^not bid$/i.test(f.displayName)&&/^closed\//i.test(f.path))||folders.find(f=>/^not bid$/i.test(f.displayName));
}
async function disposeBid12(id, disposition){
  const bid=await bidById(id); if(!bid)return;
  const answer=disposition==='bidding'?'Move this bid to Bidding?':'Mark this bid Not bidding and move its Outlook folder to the archive?';
  if(!confirm(answer))return;
  const folders=await outlookFolders12(), names=[bid.sp_name,bid.title,bName(bid)].map(normBidFolder12).filter(Boolean);
  const source=folders.find(f=>names.includes(normBidFolder12(f.displayName))&&/^(on hold|might bid)$/i.test(folders.find(p=>p.id===f.parentFolderId)?.displayName||''));
  let destination;
  if(disposition==='not_bidding')destination=archiveDestination12(folders);
  else destination=folders.find(f=>/^(bidding|active bids?)$/i.test(f.displayName));
  if(source&&!destination)throw new Error('Could not find the approved Outlook destination folder; the bid was not changed.');
  if(source&&destination)await gw('/me/mailFolders/'+encodeURIComponent(source.id)+'/move',{method:'POST',body:{destinationId:destination.id}},MAIL_SCOPES,'Moving the bid folder');
  const update=disposition==='not_bidding'?{section:'archived',not_bidding:true,not_bidding_at:new Date().toISOString(),might_bid:false}:{section:'active',might_bid:false,mightBid:false,bidding_at:new Date().toISOString()};
  await dbUpdate('proposal','bids',id,update);delete mem.bids;toast(disposition==='not_bidding'?'Marked not bidding and archived':'Moved to Bidding');render();
}
X.bidDisposition12=async({id,kind})=>disposeBid12(id,kind);
function bidDispositionCard12(b,chatFor,kind){
  const card=sBidCard(b,chatFor(b),'', 'pend');
  const controls=kind==='hold'?`<button class="btn no" data-x="bidDisposition12" data-id="${esc(b.id)}" data-kind="not_bidding">Not bidding</button>`:
    `<button class="btn pri" data-x="bidDisposition12" data-id="${esc(b.id)}" data-kind="bidding">Bidding</button><button class="btn no" data-x="bidDisposition12" data-id="${esc(b.id)}" data-kind="not_bidding">Not bidding</button>`;
  return card.replace(/<\/div>$/,`<div class="acts">${controls}</div></div>`);
}
V.sales_hold=async()=>{const x=await liveBidFolders12();BADGE.sales_hold=x.hold.length;return `<div class="muted">Checked live in Outlook: ${esc(x.onHold?.path||'On Hold folder not found')} · ${x.hold.length} matching bids</div>`+lanes(x.hold.map(b=>({k:'bid_'+b.id,h:bidDispositionCard12(b,x.chatFor,'hold')})),'No bids are currently in the Outlook On Hold folder.');};
TABS.sales.push(['mightbid','Might bid']);
V.sales_mightbid=async()=>{const x=await liveBidFolders12();BADGE.sales_mightbid=x.maybe.length;return `<div class="muted">Flagged Might Bid in the bid board or checked live under Outlook “Might Bid” · ${x.maybe.length} bids</div>`+lanes(x.maybe.map(b=>({k:'bid_'+b.id,h:bidDispositionCard12(b,x.chatFor,'might')})),'No Might Bid opportunities.');};
