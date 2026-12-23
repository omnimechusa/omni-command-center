/* R31 Sales: existing construction views, consolidated Service sales, guarded own-mail compose. */
'use strict';
(() => {
 const P=CCSalesPolicy31,old={...V},lower=[['followups','Follow-ups'],['due','Active bids'],['mightbid','Might bid'],['submitted','Submitted'],['hold','On hold']],pending=new Map();
 const canEdit=()=>P.canEdit(CCProfiles.profile,CCProfiles.email),buttons=new Set(['fu','sact','bid','bact','biddone','sold24','salesSend31','salesDraft31']);
 function guard(){if(!canEdit())throw Error('Sales is view only for this account. Tom, Jack and Lucas can edit.');}
 const previousSubs=subsOf;subsOf=function(tab){if(tab==='sales')return [['act','Needs you'],['construction','Construction'],['service','Service']];return (previousSubs(tab)||[]).filter(([key])=>tab!=='service'||!['jobs','agreements','quotes'].includes(key));};
 function configure(){
  TABS.sales=subsOf('sales');if(Array.isArray(TABS.service))TABS.service=TABS.service.filter(([key])=>!['jobs','agreements','quotes'].includes(key));
  for(const role of ['sales','construction','service'])if(CCProfiles.roles[role]){CCProfiles.roles[role].tabs.sales=[...TABS.sales.map(r=>r[0])];CCProfiles.roles[role].tabs.service=CCProfiles.roles[role].tabs.service?.filter(k=>!['jobs','agreements','quotes'].includes(k));}
 }
 const home=home18;home18=function(tab,key){if(tab==='sales'&&lower.some(([s])=>s===key)){store.set('salesPage31',key);return [tab,'construction'];}if(tab==='sales'&&['construction','service'].includes(key))return [tab,key];if(tab==='service'&&['jobs','agreements','quotes'].includes(key))return ['sales','service'];return home(tab,key);};CCHomes18.resolve=home18;
 const configured=window.CCTeamConfigure24;window.CCTeamConfigure24=function(...a){const result=configured?.(...a);configure();return result;};
 const beforeWrite=dbWrite;dbWrite=async function(key,col,mutate){
  if(key!=='proposal'||CCProfiles.owner())return beforeWrite(key,col,mutate);guard();
  if(!['bids','followups'].includes(col))throw Error('This Sales update needs Tom. Your request has not been applied.');
  const before=await dbLoad(key,col,0),docs=structuredClone(before.docs||{});await mutate(docs,new Date().toISOString());const operations=P.changed(before.docs||{},docs);if(!operations.length)return before;
  const request={id:crypto.randomUUID(),by:CCProfiles.email,actor:CCProfiles.profile.dataRoot,requestedAt:new Date().toISOString(),status:'pending',collection:col,operations};
  await CCTeamDrive27.queue('sales-requests',request);for(const op of operations)pending.set(op.id,request.id);toast('Sales request saved; waiting for the shared writer.');return {docs,__pendingSales31:request.id};
 };
 const originalFu=X.fu;X.fu=async function(d,b){
  guard();
  if(d.a==='won'){
   if(!armed(b,'sales-won31-'+d.id,'Tap again: WON'))return;if(!confirm('Mark this work Won? This saves Sales state; no BuildOps write is made.'))return;
   const row=P.rows(await L.followups()).find(r=>r.id===d.id);if(!row)return;
   if(row.bid_id){const bid=await bidById(row.bid_id)||{};await dbUpdate('proposal','bids',row.bid_id,{soldAt:new Date().toISOString(),crm:{...(bid.crm||{}),milestone:'Won'}});delete mem.bids;}
   await dbUpdate('proposal','followups',d.id,{status:'won',last_touch:{date:new Date().toISOString(),by:CCProfiles.email},_by:CCProfiles.email});delete mem.followups;toast('Won saved. BuildOps has not been changed.');return render();
  }
  return originalFu(d,b);
 };
 const fuOld=fuCard;fuCard=function(row,est){
  const doc=new DOMParser().parseFromString(fuOld(row,est),'text/html'),card=doc.body.firstElementChild;if(!card)return doc.body.innerHTML;
  card.dataset.followup31=row.id;card.querySelector('.p.quote')?.remove();
  const evidence=[['Bid contact',row.contact?.email],['Bid thread',row.thread?.contact?.email],['BuildOps',row.buildOpsContact?.email],['Job folder',row.folderContact?.email],['Saved draft',row.draft?.to]].find(([,v])=>typeof v==='string'&&/^[^@\s]+@[^@\s]+$/.test(v));
  const contact=evidence?.[1]||'';
  if(contact)card.dataset.contactSource=evidence[0];
  const subject=P.body(row)&&![row.folderName,row.job].some(n=>n&&row.draft?.subject?.includes(n))?row.draft?.subject||'':'';
  card.insertAdjacentHTML('beforeend','<section class="followup-compose31"><label>To<input id="followup-to31-'+esc(row.id)+'" data-followup-to31="'+esc(row.id)+'" value="'+esc(typeof contact==='string'?contact:'')+'" type="email"></label><label>Subject<input id="followup-subject31-'+esc(row.id)+'" data-followup-subject31="'+esc(row.id)+'" value="'+esc(subject)+'"></label><label>Follow-up email<textarea id="followup-body31-'+esc(row.id)+'" class="followup-edit31" data-followup-body31="'+esc(row.id)+'">'+esc(P.body(row))+'</textarea></label><div class="followup-signature31" data-followup-signature31>Signature loads from your own mailbox.</div><div class="acts"><button class="btn pri" data-x="salesSend31" data-id="'+esc(row.id)+'">Send follow-up</button><button class="btn" data-x="salesDraft31" data-id="'+esc(row.id)+'">Save draft</button></div><p class="followup-result31" role="status">'+(pending.has(row.id)?'Request saved; waiting for the shared writer.':'')+'</p></section>');
  if(!P.body(row)&&canEdit())card.querySelector('.followup-compose31 .acts')?.insertAdjacentHTML('afterbegin','<button class="btn" data-x="threadDraft44" data-id="'+esc(row.id)+'">Have Claude draft it</button>');
  return doc.body.innerHTML;
 };
 V.sales_construction=async()=>{
  const saved=store.get('salesPage31','followups'),selected=lower.some(([key])=>key===saved)?saved:'followups';
  return '<div class="seg sales-pages31">'+lower.map(([key,label])=>'<button class="btn '+(selected===key?'on':'')+'" data-x="salesPage31" data-page="'+key+'">'+label+'</button>').join('')+'</div>'+await (selected==='followups'?leadDrawer18('construction',await V.sales_followups()):old['sales_'+selected]());
 };
 X.salesPage31=async d=>{store.set('salesPage31',d.page);await render();return {result31:{status:'done',message:'Opened '+(lower.find(([k])=>k===d.page)?.[1]||'Sales')+'.'}};};
 const part=(id,title,body)=>'<section class="section31" data-sales-section31="'+id+'"><h2>'+title+'</h2>'+body+'</section>';
 const safe=async fn=>{try{const doc=new DOMParser().parseFromString(await fn(),'text/html');for(const d of [...doc.querySelectorAll('.drawer-shell18')].reverse()){const main=d.querySelector(':scope > .drawer-main18');if(main)d.replaceWith(...main.childNodes);}return doc.body.innerHTML;}catch(e){return CCError24(e);}};
 V.sales_service=async()=>{
  const feed=await boardRead18('maint/quotes.json'),rows=CCMaint.docs(feed).filter(r=>!/cancel|declin|sold|complete/i.test(r.status||'')&&!/approv/i.test(r.status||''));
  const drafts=rows.map(r=>'<article class="card"><h3>'+esc(r.jobName||r.customIdentifier||r.title||r.customerPropertyName||'Service quote')+'</h3>'+fact18('Customer',r.customerName)+fact18('Status',r.status)+fact18('Scope',r.description||r.issueDescription||'No scope published')+source1204(r.webUrl||r.url,'Open quote')+'</article>').join('')||'<p>No active draft quotes in the published source.</p>';
  const main=part('bids','Active bids / draft quotes / maintenance bidding',drafts)+part('approvals','Quotes awaiting approval',await safe(old.service_quotes))+part('sold','Sold work','<div class="two31"><section><h3>Jobs</h3>'+await safe(old.service_jobs)+'</section><section><h3>Agreements</h3>'+await safe(old.service_agreements)+'</section></div>');return leadDrawer18('service',main);
 };
 V.sales_act=async()=>{
  if(CCProfiles.owner())return old.sales_act();
  if(!canEdit())return '<h2>Needs you</h2><p>Nothing needs you in Sales. Your seat can view Construction and Service sales.</p><button class="btn" data-x="go" data-tab="sales" data-s="construction">Construction sales</button><button class="btn" data-x="go" data-tab="sales" data-s="service">Service sales</button>';
  const name=CCProfiles.profile.name,rows=P.rows(await L.followups()).filter(r=>String(r.estimator||'').toLowerCase()===String(name).toLowerCase()&&fDue(r));
  return '<h2>Needs you</h2>'+(rows.map(r=>fuCard(r,name)).join('')||'<p>No Sales follow-ups need '+esc(name)+' today.</p>');
 };
 const priorFollow=old.sales_followups;V.sales_followups=async()=>{
  const source=await L.followups(),selected=store.get('fuWho',CCProfiles.owner()?'Tom':CCProfiles.profile.name),groups=fuLists(P.rows(source),selected),original=new DOMParser().parseFromString(await priorFollow(),'text/html'),closed=[...original.querySelectorAll('details')].find(d=>/Closed out/.test(d.querySelector('summary')?.textContent||''));
  BADGE.sales_followups=fuLists(P.rows(source),CCProfiles.owner()?'Tom':CCProfiles.profile.name).due.length;
  const crm=docsOf(await dbLoad('proposal','crm',5).catch(()=>({docs:{}}))).filter(x=>x.status==='done'&&x.bid_id&&x.fields);
  const active=groups.all.filter(row=>fLive(row)&&row.status!=='lost').map(row=>{
    const matches=crm.filter(x=>x.bid_id===row.bid_id).map(x=>x.fields);
    const contacts=new Map(matches.filter(x=>x.contact?.email).map(x=>[x.contact.email.toLowerCase(),x.contact]));
    const amounts=new Set(matches.map(x=>Number(x.amount)).filter(n=>Number.isFinite(n)&&n>0));
    const job=String(row.job||'').split(' ').map(word=>{
      if(!/^boiler control/i.test(String(row.job).split(word).pop().trim())||!/^owner direct:/i.test(row.company||''))return word;
      const similar=String(row.company||'').split(/\W+/).find(w=>w.length>=8&&w.length===word.length&&
        [...w].filter((c,i)=>c.toLowerCase()!==word[i].toLowerCase()).length===1&&w.slice(0,4)===word.slice(0,4));
      return similar||word;
    }).join(' ');
    return {...row,job,amount:row.amount||(amounts.size===1?[...amounts][0]:null),
      contact:row.contact?.email?row.contact:contacts.size===1?[...contacts.values()][0]:row.contact};
  });
  active.sort((a,b)=>String(b.sent_date||b._at||'').localeCompare(String(a.sent_date||a._at||''))||
    String(b.next_date||'').localeCompare(String(a.next_date||'')));
  const months=new Map();for(const row of active){const month=String(row.sent_date||row._at||'').slice(0,7)||'No sent date';if(!months.has(month))months.set(month,[]);months.get(month).push(row);}
  const list=[...months].map(([month,rows])=>'<div class="sales-month37"><h3>'+esc(/^\d{4}-\d{2}$/.test(month)?new Date(month+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}):month)+'</h3>'+rows.map(row=>fuCard(row,selected)).join('')+'</div>').join('');
  return '<div class="kpis">'+kpi(active.length,'Open follow-ups')+kpi(groups.due.length,'Due now')+
    kpi(groups.up.length,'Waiting on the customer')+'</div><div class="seg">'+
    ['Tom','Lucas','Jack','All'].map(name=>'<button class="btn '+(name===selected?'on':'')+'" data-x="salesWho31" data-person="'+name+'">'+name+'</button>').join('')+
    '</div><h2>Follow-ups</h2><div class="sales-followups37">'+(list||'<p>No open follow-ups.</p>')+'</div>'+(closed?.outerHTML||'');
 };
 X.salesWho31=async d=>{store.set('fuWho',d.person);return render();};
 let signatureKey='',signature='';const signatureLoads=new Map();
 async function loadSignature(){const key=CCProfiles.cacheKey,epoch=CCProfiles.epoch;if(!signatureLoads.has(key))signatureLoads.set(key,(CCProfiles.owner()?tomSignature.load():CCTeamData24.signature()).catch(()=>''));const value=await signatureLoads.get(key);CCProfiles.stable(epoch);signatureKey=key;signature=value;return value;}

 async function decorate(){
  if(cur.tab!=='sales')return;const epoch=CCProfiles.epoch;
  if(signatureKey!==CCProfiles.cacheKey)await loadSignature();
  if(epoch!==CCProfiles.epoch)return;
  for(const box of view.querySelectorAll('[data-followup-signature31]'))box.innerHTML=(signature?CCSignature.preview(signature):'')||'<small>Your saved signature could not be read. Check the signature in Outlook before sending.</small>';
  if(!canEdit()){
   for(const b of view.querySelectorAll('button'))if(!['go','salesPage31','salesWho31','drawer18','fucopy','salesDetail24'].includes(b.dataset.x)&&!b.closest('.seg,.toolbar')){b.disabled=true;b.title='View only: Tom, Jack and Lucas manage Sales.';}
   for(const f of view.querySelectorAll('.followup-compose31 input,.followup-compose31 textarea'))f.readOnly=true;
  }
  if(sub()==='service')for(const key of ['jobs','agreements','quotes'])W['service_'+key]?.();
 }
 const previous=render;render=async function(...args){configure();await previous(...args);configure();await decorate();};window.CCSales31={canEdit,guard,old,configure,pending,loadSignature,signature:()=>signatureKey===CCProfiles.cacheKey?signature:''};configure();
})();
