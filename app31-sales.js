/* R31 Sales: existing construction views, consolidated Service sales, guarded own-mail compose. */
'use strict';
(() => {
 const P=CCSalesPolicy31,old={...V},lower=[['followups','Follow-ups'],['due','Active bids'],['mightbid','Might bid'],['submitted','Submitted'],['hold','On hold'],['finder','Project Finder']],pending=new Map();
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
 const bidCard55=sBidCard;sBidCard=function(row,...args){
  const doc=new DOMParser().parseFromString(bidCard55(row,...args),'text/html'),card=doc.body.firstElementChild;if(!card)return '';
  if(row.due&&args[2]!=='sub')card.querySelector('.row>.center>.amt')?.remove();
  card.dataset.bidName55=String(bName(row)).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');card.dataset.bidDue55=String(row.due||'').slice(0,10);
  card.insertAdjacentHTML('afterbegin',CCUI.headerFacts({date:row.due,person:row.estimator,customer:row.gc||row.customer,department:row.department}));return doc.body.innerHTML;
 };
 const fuOld=fuCard;fuCard=function(row,est){
  const doc=new DOMParser().parseFromString(fuOld(row,est),'text/html'),card=doc.body.firstElementChild;if(!card)return doc.body.innerHTML;
  card.insertAdjacentHTML('afterbegin',CCUI.headerFacts({date:row.sent_date||row.next_date||row.due,person:row.estimator,customer:row.company||row.customer,department:row.department}));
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
  return await (selected==='followups'?leadDrawer18('construction',await V.sales_followups()):old['sales_'+selected]());
 };
 X.salesPage31=async d=>{store.set('salesPage31',d.page);await render();return {result31:{status:'done',message:'Opened '+(lower.find(([k])=>k===d.page)?.[1]||'Sales')+'.'}};};
 V.sales_act=async()=>{
  if(!canEdit())return '<h2>Needs you</h2><p>Nothing needs you in Sales. Your seat can view Construction and Service sales.</p><button class="btn" data-x="go" data-tab="sales" data-s="construction">Construction sales</button><button class="btn" data-x="go" data-tab="sales" data-s="service">Service sales</button>';
  const name=CCProfiles.profile.name,today=todayYMD(),rows=P.rows(await L.followups()).filter(r=>String(r.estimator||'').toLowerCase()===String(name).toLowerCase()&&fDue(r,today));
  const html=CCProfiles.owner()?await old.sales_act():'<h2>Needs you</h2>'+(CCUI.salesCards68(rows,r=>fuCard(r,name))||'<p>No Sales follow-ups need '+esc(name)+' today.</p>');
  return html;
 };
 async function openBids(){
  const source=await L.followups(),selected=store.get('fuWho',CCProfiles.owner()?'Tom':CCProfiles.profile.name),groups=fuLists(P.rows(source),selected);
  // R68: the legacy page built every due card merely to throw it away after extracting history.
  const closedRows=groups.done||[];
  const closed=closedRows.length?'<details class="handled"><summary>Closed out (last '+closedRows.length+')</summary>'+CCUI.salesCards68(closedRows,d=>followupHistoryRow68({...d,step:d.status},selected))+'</details>':'';
  BADGE.sales_followups=fuLists(P.rows(source),CCProfiles.owner()?'Tom':CCProfiles.profile.name).due.length;
  const crm=docsOf(await dbLoad('proposal','crm',5).catch(()=>({docs:{}}))).filter(x=>x.status==='done'&&x.bid_id&&x.fields);
  const crmByBid=new Map();for(const row of crm){if(!crmByBid.has(row.bid_id))crmByBid.set(row.bid_id,[]);crmByBid.get(row.bid_id).push(row.fields);}
  const active=P.displayBids(groups.all).filter(row=>fLive(row)&&row.status!=='lost').map(row=>{
    const matches=crmByBid.get(row.bid_id)||[];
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
  const list=[...months].map(([month,rows])=>'<div class="sales-month37"><h3>'+esc(/^\d{4}-\d{2}$/.test(month)?new Date(month+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}):month)+'</h3>'+CCUI.salesCards68(rows,row=>fuCard(row,selected))+'</div>').join('');
  return '<div class="kpis">'+kpi(active.length,'Open follow-ups')+kpi(groups.due.length,'Due now')+
    kpi(groups.up.length,'Waiting on the customer')+'</div><div class="seg">'+
    ['Tom','Lucas','Jack','All'].map(name=>'<button class="btn '+(name===selected?'on':'')+'" data-x="salesWho31" data-person="'+name+'">'+name+'</button>').join('')+
    '</div><h2>Follow-ups</h2><div class="sales-followups37">'+(list||'<p>No open follow-ups.</p>')+'</div>'+closed;
 }
 const outreachPath=()=>C.paths.boards+'/proposal/outreach.json',moneyPath=()=>ROOT+'/assistant/money-list.json';
 const dailyPerson=()=>CCProfiles.owner()?'Tom':({'lucas.barker@omnimechusa.com':'Lucas','jack@omnimechusa.com':'Jack'}[CCProfiles.email]||String(CCProfiles.profile?.name||'').split(' ')[0]);
 const day52=()=>P.pacificDay();
 // CALL LIST WORDS — one owner, verbatim; opening Claude never submits this.
 const CALL_LIST_WORDS61=`Build my call list for the next workday, and show it on my Command Center.

1. Use my own Outlook mail, my own calendar, my own bids and my own jobs. Never use Tom's mail.
2. Pick up to 10 people. One row per person, with everything open with them on that one row. Order: signed or verbal work waiting on something, running jobs that need an answer, live bids, then good customers I haven't talked to in 60 days or more.
3. Leave out ROMs, anyone who replied in the last 2 days, and anyone I emailed or called in the last 10 days unless they owe me an answer.
4. Each row needs a real name and a phone number you found in my mail, contacts or BuildOps. Never guess a number. No number means put "no number found".
5. If I haven't talked to them by phone in 60 days, the first call is not about money. It is thanks, how is the year ending, and what is coming in 2027.
6. Save it with the Microsoft 365 connector to SharePoint, OmniMech site, Shared Documents / Open Construction Projects / Claude outputs / boards / <my first name, lower case> / call-list.json. Make the folder if it is missing. Read the file first if it is already there, keep any results I logged, and roll the calls I didn't make to the top. Shape:
{"schemaVersion":1,"updatedAt":"<UTC time>","by":"<my name>","day":"YYYY-MM-DD","calls":[{"id":"<day>-<company>","order":1,"company":"","person":"<one name only>","phone":"","why":"<one short line>","open":[{"kind":"bid or job","ref":"","name":"","amount":null,"due":null,"note":""}],"ask":"","opener":"<one line I can say out loud>","warm":true,"rolled":false,"status":"open","outcome":null}],"emails":[]}
7. Don't send anything and don't change BuildOps. When it is saved, read it back, then tell me the names in order and ask if I want this built every weekday by 6 AM.`;
 const teamCallBoard61=()=>!CCProfiles.owner()&&Object.values(window.CCTeams21?.people||{}).some(p=>p.email===CCProfiles.email);
 const needsCallList61=own=>teamCallBoard61()&&(dailyPerson()!=='Lucas'||day52()>='2027-01-03')&&(!own||own.day<day52());
 function requestCallList61(){return '<section class="calls-panel55 dashboard-box24" data-call-today55><h2>Call today</h2><article class="card" data-build-call-list61><h3>No call list for today. Want Claude to build it?</h3><div class="acts"><button class="btn" data-x="buildCallList61">Build my call list</button></div><p data-call-list-note61>Uses your own mail and jobs.</p></article></section>';}
 // CardFrame owns the frame; the requested help line belongs below its action.
 function placeCallListNote61(){for(const card of view.querySelectorAll('[data-build-call-list61]')){const footer=card.querySelector(':scope > .card-footer53'),note=card.querySelector('[data-call-list-note61]');if(footer&&note)footer.append(note);}}
 X.buildCallList61=async()=>{
  if(!teamCallBoard61()||dailyPerson()==='Lucas'&&day52()<'2027-01-03')return;
  const filled='https://claude.ai/new?q='+encodeURIComponent(CALL_LIST_WORDS61),long=filled.length>1800;
  let copy=null;if(long)try{copy=navigator.clipboard.writeText(CALL_LIST_WORDS61);}catch(error){copy=Promise.reject(error);}
  const link=document.createElement('div');link.innerHTML=source1204(long?'https://claude.ai/new':filled,'Open Claude');link.firstElementChild.click();
  if(copy)try{await copy;toast('Paste it in');}catch{sheet('<h2>Paste it in</h2><p>Copy these words, then paste them in Claude.</p><textarea readonly>'+esc(CALL_LIST_WORDS61)+'</textarea>');}
 };
 // Everyone else has one list of their own, in their own folder, built on their own runs.
 const ownListPath=()=>C.paths.boards+'/'+CCProfiles.profile.dataRoot+'/call-list.json';
 function ownShape61(value){if(value?.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(value.day))throw Error('The daily call list could not be read.');if(value.byPerson)return value;if(!Array.isArray(value.calls)||!Array.isArray(value.emails))throw Error('The daily call list could not be read.');const name=dailyPerson();return {...value,byPerson:{[name]:{calls:value.calls.map(r=>({...r,covers:r.covers||(r.open||[]).filter(o=>o.kind!=='invoice').map(o=>({kind:o.kind,job:o.name,note:o.note||r.why,bidId:o.kind==='bid'?o.ref:'',status:''}))})),emails:value.emails}}};}
 async function ownList(){if(CCProfiles.owner()||!CCProfiles.profile?.dataRoot)return null;try{return ownShape61(await spJSON(ownListPath(),'no-store'));}catch(error){if(error.status===404)return null;throw error;}}
 let dailyState=null;const dailyEdits=new Map(),dailyBusy=new Set();
 async function loadDaily(){
  dailyState=null;
  const epoch=CCProfiles.epoch,name=dailyPerson(),own=await ownList();CCProfiles.stable(epoch);
  if(needsCallList61(own)){dailyState={epoch,account:CCProfiles.email,request61:true,model:{calls:[],emails:[],counts:{calls:0,emails:0}}};return dailyState;}
  const file=P.cleanOutreach(own||(!CCProfiles.owner()?{schemaVersion:1,day:day52(),byPerson:{}}:await spJSON(outreachPath(),'no-store')));
  CCProfiles.stable(epoch);let privateFile=null,privateError='';
  // Deliberately no shared data()/boardRead18 cache and no team request for the private file.
  if(name==='Tom'&&CCProfiles.owner())try{const value=await spJSON(moneyPath(),'no-store');if(value?.schemaVersion!==1||value.day!==file.day||!Array.isArray(value.calls)||!Array.isArray(value.emails))throw Error('Private list changed');privateFile=value;}catch{privateError='Invoice details and Tom\'s latest approvals could not be read. Refresh before saving or sending.';}
  CCProfiles.stable(epoch);const model=P.daily(file,name,day52(),privateFile||own?.byPerson?.[name],!!own);model.privateError=privateError;model.own=!!own;
  const privateBase=privateFile?{calls:structuredClone(privateFile.calls||[]).map(r=>({id:r.id,status:r.status,outcome:r.outcome})),emails:structuredClone(privateFile.emails||[]).map(r=>({id:r.id,status:r.status,draftUrl:r.draftUrl,sentAt:r.sentAt}))}:null;
  dailyState={epoch,account:CCProfiles.email,file,model,privateError,privateBase};return dailyState;
 }
 async function dailySave(list,row,patch,expectedState=dailyState){
  guard();const epoch=CCProfiles.epoch,seat=CCProfiles.email,state=expectedState;
  if(!state||state.epoch!==epoch||state.account!==seat)throw Error('The signed-in person changed. Refresh this list.');
  const name=dailyPerson(),ids=row.ids||[row.id],source=state.file.byPerson[name]?.[list]||[];
  const operations=ids.map(id=>{const previous=source.find(r=>r.id===id);if(!previous)throw Error('This row changed. Refresh the list.');const before={};for(const key of Object.keys(patch)){const exists=previous._present.includes(key);before[key]={exists,...(exists?{value:previous[key]}:{})};}return {id:list+':'+state.file.day+':'+id,patch,before};});
  if(!CCProfiles.owner()&&state.model.own){
   const fresh=await spJSON(ownListPath(),'no-store');CCProfiles.stable(epoch);if(fresh.day!==state.file.day)throw Error('The daily list changed. Refresh before saving.');
   for(const id of ids){const target=(fresh.byPerson?.[name]?.[list]||fresh[list])?.find(r=>r.id===id);if(!target)throw Error('This row changed. Refresh the list.');const before=operations.find(op=>op.id===list+':'+state.file.day+':'+id).before;for(const [key,expected]of Object.entries(before))if(Object.hasOwn(target,key)!==expected.exists||expected.exists&&JSON.stringify(target[key])!==JSON.stringify(expected.value))throw Error('A newer result is already saved. Refresh this list.');Object.assign(target,patch);}
   await CCTeamDrive27.fileWrite('call-list.json',JSON.stringify(fresh));CCProfiles.stable(epoch);return {pending:false};
  }
  if(!CCProfiles.owner()){
   const request={id:crypto.randomUUID(),by:seat,actor:CCProfiles.profile.dataRoot,requestedAt:new Date().toISOString(),status:'pending',collection:'outreach',operations};
   await CCTeamDrive27.queue('sales-requests',request);CCProfiles.stable(epoch);toast('Saved request; waiting for the shared Sales writer.');return {pending:true,id:request.id};
  }
  const merge=(doc,privateRow=false)=>{
   CCProfiles.stable(epoch);if(doc.day!==state.file.day)throw Error('The daily list changed. Refresh before saving.');
   const rows=privateRow?doc[list]:doc.byPerson?.[name]?.[list];
   for(const id of ids){const target=rows?.find(r=>r.id===id);if(!target){if(privateRow&&list==='emails')continue;throw Error('The matching row could not be read. Nothing was overwritten.');}
    const previous=source.find(r=>r.id===id),base=privateRow?state.privateBase?.[list]?.find(r=>r.id===id):previous;
    const changed=privateRow?Object.keys(patch).some(k=>JSON.stringify(target[k])!==JSON.stringify(base?.[k])):Object.entries(operations.find(o=>o.id===list+':'+state.file.day+':'+id).before).some(([k,e])=>Object.hasOwn(target,k)!==e.exists||e.exists&&JSON.stringify(target[k])!==JSON.stringify(e.value));
    if(changed)throw Error('A newer result is already saved. Refresh this list.');
    Object.assign(target,!privateRow&&list==='calls'?{status:patch.status}:patch);
   }return doc;
  };
  // Tom's call outcome belongs only in the private file; public outreach holds status.
  if(list==='calls'||list==='emails')await CCOwnerRequests27.update(moneyPath(),doc=>merge(doc,true));
  await CCOwnerRequests27.update(outreachPath(),doc=>merge(doc));
  CCProfiles.stable(epoch);return {pending:false};
 }
 function dailyEdit(row){const key=CCProfiles.cacheKey+'|'+dailyState?.model.day+'|'+row.id;if(!dailyEdits.has(key))dailyEdits.set(key,{to:row.to,subject:row.subject,body:row.body,topics:[...row.topics]});return dailyEdits.get(key);}
 const dailyButton=(x,id,label,extra='')=>'<button class="btn" data-x="'+x+'" data-id="'+esc(id)+'" '+extra+'>'+label+'</button>';
 function callCard(row){
  const done=P.callDone(row),outcome=row.outcome;
  const person=String(row.person||'').split(/,|\bthen\b|\(|\./i)[0].trim(),remainder=String(row.person||'').slice(person.length).replace(/^[,\s.]+/,'').trim();
  // Each number keeps the name written beside it; only an unnamed number belongs to the person in the title.
  const phones=[...String(row.phone||'').matchAll(/((?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4})(?:\s*\(([^)]*)\))?/g)].map(m=>({raw:m[1].trim(),label:/^(?:cell|mobile|office|direct|work|main)$/i.test(m[2]||'')||!m[2]?person.split(' ')[0]+(m[2]?' '+m[2].toLowerCase():''):m[2].trim()}));
  const phoneBubbles=phones.map(({raw,label})=>{const tel=P.phone(raw);return tel?'<a class="fact44" data-tone="plain" href="tel:'+tel+'">'+esc(label+' '+raw)+'</a>':'';}).join('')||CCUI.bubbles([{text:row.phone,tone:'plain'}]);
  const covers=row.covers.map(c=>{const follow=dailyFollowups.get(c.followupId),bid=dailyBids.get(c.bidId);return {...c,job:c.job||follow?.job||bid?.name||bid?.title||'',note:c.note||follow?.note||'',status:c.status||follow?.status||bid?.status||''};});
  const lines=[...row.invoices.map(i=>'<li>'+esc([i.ref,i.name,i.due?'Due '+i.due:'',i.note].filter(Boolean).join(' · '))+(i.amount!=null&&Number.isFinite(Number(i.amount))?' · '+esc(money(Number(i.amount),2)):'')+'</li>'),...covers.filter(c=>c.kind!=='job').map(c=>'<li>'+esc([c.job,c.note,c.status].filter(Boolean).join(' · '))+'</li>'),...covers.filter(c=>c.kind==='job').map(c=>'<li>'+esc([c.job,c.note,c.status].filter(Boolean).join(' · '))+'</li>')];
  return '<article class="card daily-call52" data-daily-call52="'+esc(row.id)+'"><h3>'+esc([person,row.company].filter(Boolean).join(' · '))+'</h3>'+phoneBubbles+(remainder?CCUI.bubbles([{text:remainder.replace(/^\(([^()]*)\)$/,'$1').replace(/^then /i,'Then '),tone:'info'}]):'')+'<div class="call-spoken60 note54" data-tone="area">'+(row.opener?'<p><b>Say:</b> '+esc(row.opener)+'</p>':'')+'<p>'+esc(row.ask||'Ask what\'s coming.')+'</p></div>'+CCUI.bubbles([{text:row.rolled?'Rolled from last time':'',tone:'amber'},{text:row.warm?'Warm call, no money talk':'',tone:'good'},{text:covers.length?'Follow-up':'',tone:'plain'},{text:row.invoices.length?'Collections':'',tone:'plain'},{text:row.pastDue?'Late money':'',tone:'bad'},...covers.filter(c=>/verbal|contract pending/i.test(c.status+' '+c.note)).map(()=>({text:'Verbal or contract pending',tone:'amber'}))])+'<ul>'+lines.join('')+'</ul>'+(done?'<p>'+esc(row.status)+'</p>':'')+(outcome?'<p>'+esc(typeof outcome==='string'?outcome:[outcome.text,outcome.date].filter(Boolean).join(' · '))+'</p>':'')+
   (canEdit()&&!done?'<div class="acts">'+dailyButton('dailyTalk52',row.id,'Talked to them')+dailyButton('dailyCall52',row.id,'Left message','data-status="left message"')+dailyButton('dailyCall52',row.id,'No answer','data-status="no answer"')+dailyButton('dailyCall52',row.id,'Move to tomorrow','data-status="moved"')+'</div>':'')+'</article>';
 }
 function emailCard(row,model){
  const edit=dailyEdit(row),editable=canEdit(),terminal=P.terminal(row.status),disabled=P.sendBlock(row,model,edit.to,emailedToday(row,model,edit.to));
  return '<article class="card daily-email52" data-daily-email52="'+esc(row.id)+'"><h3>'+esc([row.person,row.company].filter(Boolean).join(' · '))+'</h3><div class="daily-topics52">'+edit.topics.map((t,i)=>'<span class="pill">'+esc(t.label)+(editable&&!terminal?dailyButton('dailyTopic52',row.id,'×','data-index="'+i+'" aria-label="Remove '+esc(t.label)+'"'):'')+'</span>').join('')+'</div>'+
   ['to','subject','body'].map(field=>'<label>'+({to:'To',subject:'Subject',body:'Body'}[field])+(field==='body'?'<textarea':'<input type="'+(field==='to'?'email':'text')+'"')+' data-daily-field52="'+field+'" data-id="'+esc(row.id)+'" '+(!editable||terminal?'readonly':'')+(field==='body'?'>'+esc(edit[field])+'</textarea>':' value="'+esc(edit[field])+'">')+'</label>').join('')+
   '<div data-followup-signature31 class="followup-signature31">Signature loads from your own mailbox.</div><p>Jobs covered: '+esc(row.covers.map(id=>dailyFollowups.get(id)?.job||'').filter(Boolean).join(', ')||'No job names supplied')+'</p>'+
   '<p role="status" data-daily-message52>'+esc(terminal?row.status==='draft in Outlook'?'Draft is in Outlook':row.status:disabled)+'</p>'+(row.status==='draft in Outlook'?'<a class="btn" href="'+esc(/^https:\/\/outlook\.(?:office|office365)\.com\//i.test(row.draftUrl)?row.draftUrl:'https://outlook.office.com/mail/')+'" target="_blank" rel="noopener">Open Outlook draft</a>':'')+
   (editable&&!terminal?'<div class="acts">'+(disabled?'':dailyButton('dailySend52',row.id,'Send'))+dailyButton('dailyDraft52',row.id,'Save draft')+dailyButton('dailySkip52',row.id,'Skip')+'</div>':'')+'</article>';
 }
 let dailyFollowups=new Map(),dailyBids=new Map();
 const callBoard=()=>CCProfiles.owner()?tomBoard():!!CCProfiles.profile;
 const tomBoard=()=>CCProfiles.owner()&&CCProfiles.email===CCOwner22.tom&&CCOwner22.boardIdentity()===CCOwner22.tom;
 function dailyHtml(state){
  if(!callBoard()||!state||state.epoch!==CCProfiles.epoch)return '';
  if(state.request61)return requestCallList61();
  const m=state.model,finished=P.callDone,open=m.calls.filter(r=>!finished(r)),done=m.calls.filter(finished);
  if(!CCProfiles.owner()&&!m.calls.length&&!m.emails.length&&!m.nextSteps.near)return '';
  const steps=m.nextSteps;
  return '<div class="calls-stack56"><div class="next-steps56" data-next-steps56 aria-label="Next steps">'+CCUI.bubbles([{text:'Near term: '+(steps.near||'Make all calls'),tone:'plain'},{text:'Short term: '+(steps.short||'Ask every loss who won and by how much'),tone:'plain'}],true)+'</div><section class="calls-panel55 dashboard-box24" data-call-today55 data-section-name60="Call today" data-needs-count57="'+open.length+'"><h2>Call today '+CCUI.bubbles([{text:String(open.length),tone:'plain'}])+'</h2><div class="dashboard-scroll24">'+(m.stale?CCUI.bubbles([{text:'List from '+CCUI.shortDate(m.day),tone:'info'}]):'')+(state.privateError?CCUI.bubbles([{text:state.privateError,tone:'amber'}]):'')+
   '<div class="daily-calls52">'+(open.map(callCard).join('')||'<p>No calls left today.</p>')+'</div>'+'<details data-email-today55><summary>Emails to OK ('+m.counts.emails+')</summary><div class="daily-emails52">'+m.emails.map(r=>emailCard(r,m)).join('')+'</div></details><details><summary>Done today ('+done.length+')</summary><div class="daily-calls52">'+done.map(callCard).join('')+'</div></details></div></section></div>';
 }
 async function panel(state){
  if(!callBoard())return '';
  if(state?.request61)return dailyHtml(state);
  if(!state)return !CCProfiles.owner()?'':'<section class="calls-panel55 dashboard-box24" data-call-today55><h2>Call today</h2><p>The daily call list could not be read. Refresh to retry.</p><details data-email-today55><summary>Email today</summary><p>The daily email list could not be read.</p></details></section>';
  const epoch=CCProfiles.epoch;const [followups,bids]=window.CCStart61?[CCStart61.slot('call follow-ups',()=>L.followups().catch(()=>null),null),CCStart61.slot('call bids',()=>L.bids?.().catch(()=>null),null)]:await Promise.all([L.followups().catch(()=>null),L.bids?.().catch(()=>null)]);CCProfiles.stable(epoch);
  dailyFollowups=new Map(P.rows(followups).map(r=>[r.id,r]));dailyBids=new Map(P.rows(bids).map(r=>[r.id,r]));return dailyHtml(state);
 }
 V.sales_followups=()=>openBids();
 function emailedToday(row,model,to=row.to){return model.emails.some(e=>e.status==='sent'&&P.personKey(e)===P.personKey(row))||[...dailyFollowups.values()].some(f=>(f.board_sends||[]).some(s=>s.at&&P.pacificDay(s.at)===day52()&&(s.by===CCProfiles.email||CCProfiles.owner()&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(s.by)))&&((f.contact?.email||'').toLowerCase()===String(to||'').toLowerCase()||row.covers.includes(f.id)));}
 async function refreshTouches(){const epoch=CCProfiles.epoch,source=await dbLoad('proposal','followups',0);CCProfiles.stable(epoch);dailyFollowups=new Map(P.rows(source).map(r=>[r.id,r]));}
 async function dailyAction(id,fn){guard();const key=CCProfiles.cacheKey+'|'+id;if(dailyBusy.has(key))return;dailyBusy.add(key);try{return await fn();}finally{dailyBusy.delete(key);}}
 X.dailyTalk52=d=>{guard();sheet('<h2>What did they say?</h2><label>What did they say?<textarea id="daily-outcome52"></textarea></label><label>Optional date<input type="date" id="daily-date52"></label>'+dailyButton('dailyCall52',d.id,'Save','data-status="done"'));};
 X.dailyCall52=d=>dailyAction(d.id,async()=>{const oldState=dailyState,row=oldState?.model.calls.find(r=>r.id===d.id);if(!row||!P.callDone({status:d.status}))throw Error('Refresh this call list.');const outcome=d.status==='done'?{text:document.getElementById('daily-outcome52')?.value||'',date:document.getElementById('daily-date52')?.value||''}:d.status==='moved'?{text:'Move to tomorrow',date:P.nextWork(day52())}:null;await dailySave('calls',row,{status:d.status,...(outcome?{outcome}:{})},oldState);if(d.status==='done')document.getElementById('sheet').hidden=true;await render();});
 X.dailySkip52=d=>dailyAction(d.id,async()=>{const fresh=await loadDaily(),row=fresh.model.emails.find(r=>r.id===d.id);if(!row||P.terminal(row.status))return render();await dailySave('emails',row,{status:'skip'},fresh);return render();});
 X.dailyTopic52=d=>{guard();const row=dailyState?.model.emails.find(r=>r.id===d.id);if(!row||P.terminal(row.status))return;const edit=dailyEdit(row),card=view.querySelector('[data-daily-email52="'+CSS.escape(d.id)+'"]'),field=card.querySelector('[data-daily-field52="body"]'),index=Number(d.index);if(!Number.isInteger(index)||!edit.topics[index])return;const removed=P.removeTopic(field.value,edit.topics[index]);edit.body=removed.body;edit.topics.splice(index,1);field.value=edit.body;card.querySelectorAll('.daily-topics52 > .pill')[index]?.remove();card.querySelector('[data-x="dailyTopic52"][data-index="'+index+'"]')?.remove();for(const [i,b]of [...card.querySelectorAll('[data-x="dailyTopic52"]')].entries())b.dataset.index=i;if(removed.manual){field.hidden=false;field.focus();card.querySelector('[data-daily-message52]').textContent='Take this out by hand';}};
 document.addEventListener('input',event=>{const input=event.target;if(!input.dataset?.dailyField52)return;const row=dailyState?.model.emails.find(r=>r.id===input.dataset.id);if(!row)return;dailyEdit(row)[input.dataset.dailyField52]=input.value;
  if(input.dataset.dailyField52==='to'&&canEdit()&&!P.terminal(row.status)){const card=input.closest('[data-daily-email52]'),reason=P.sendBlock(row,dailyState.model,input.value,emailedToday(row,dailyState.model,input.value)),send=card.querySelector('[data-x="dailySend52"]');card.querySelector('[data-daily-message52]').textContent=reason;if(reason)send?.remove();else if(!send)card.querySelector('.acts').insertAdjacentHTML('afterbegin',dailyButton('dailySend52',row.id,'Send'));}
 });
 X.dailySend52=(d,b)=>window.CCSalesSend31.daily(d.id,false,b);
 X.dailyDraft52=(d,b)=>window.CCSalesSend31.daily(d.id,true,b);
 const covered=model=>new Set([...model.calls.flatMap(r=>r.covers.map(c=>c.followupId)),...model.emails.flatMap(r=>r.covers)].filter(Boolean));
 const summary=()=>'';
 X.dailyOpen52=()=>go('command','today');
 window.CCDailySales52={load:loadDaily,save:dailySave,state:()=>dailyState,edit:dailyEdit,person:dailyPerson,today:day52,emailedToday,html:dailyHtml,panel,callBoard,run:dailyAction,covered,summary,refreshTouches};
 const profileChanged52=window.CCProfileChanged;window.CCProfileChanged=()=>{dailyState=null;dailyEdits.clear();dailyFollowups.clear();dailyBids.clear();profileChanged52?.();};
 X.salesWho31=async d=>{store.set('fuWho',d.person);return render();};
 let signatureKey='',signature='';const signatureLoads=new Map();
 async function loadSignature(){const key=CCProfiles.cacheKey,epoch=CCProfiles.epoch;if(!signatureLoads.has(key))signatureLoads.set(key,(CCProfiles.owner()?tomSignature.load():CCTeamData24.signature()).catch(()=>''));const value=await signatureLoads.get(key);CCProfiles.stable(epoch);signatureKey=key;signature=value;return value;}
 // Tom's follow-ups and Project Finder emails carry a team name, not his (Tom 12/29/26). Everyone else keeps their own signature.
 const teamSignature=(value,team)=>value&&CCProfiles.owner()?CCSignature.company(value,team):value;
 async function loadTeamSignature(team){return teamSignature(await loadSignature(),team);}

 function signaturePreview(){try{return signature?CCSignature.preview(teamSignature(signature,'followup')):'';}catch{return '';}}
 function decorateCards(root){
  for(const box of root.querySelectorAll('[data-followup-signature31]'))box.innerHTML=signaturePreview()||'<small>Your saved signature could not be read. Check the signature in Outlook before sending.</small>';
  if(!canEdit()){
   for(const b of root.querySelectorAll('button'))if(!['go','salesPage31','salesWho31','drawer18','fucopy','salesDetail24'].includes(b.dataset.x)&&!b.closest('.seg,.toolbar')){b.disabled=true;b.title='View only: Tom, Jack and Lucas manage Sales.';}
   for(const f of root.querySelectorAll('.followup-compose31 input,.followup-compose31 textarea'))f.readOnly=true;
  }
 }
 async function decorate(){
  placeCallListNote61();
  if(cur.tab!=='sales'&&!(cur.tab==='command'&&sub()==='today'&&tomBoard()))return;const epoch=CCProfiles.epoch;
  if(signatureKey!==CCProfiles.cacheKey)await loadSignature();
  if(epoch!==CCProfiles.epoch)return;
  decorateCards(view);
  if(cur.tab==='sales'&&sub()==='service'){const key=store.get('salesServicePage55','followups');if(key==='jobs')W.service_jobs?.();if(key==='agreements')W.service_agreements?.();}
 }
 const serviceMenu=[['followups','Follow-ups'],['active','Active'],['jobs','Sold jobs'],['agreements','Sold agreements'],['submitted','Submitted'],['lost','Lost']];
 function submenu(){
  document.getElementById('sales-subnav55')?.remove();
  if(cur.tab!=='sales'||!['construction','service'].includes(sub()))return;
  const parent=document.getElementById('sub');if(!parent)return;
  const service=sub()==='service',items=service?serviceMenu:lower,selected=store.get(service?'salesServicePage55':'salesPage31','followups');
  const nav=document.createElement('nav');nav.id='sales-subnav55';nav.className='sales-subnav55';nav.setAttribute('aria-label',(service?'Service':'Construction')+' Sales');
  for(const [key,label]of items){const b=document.createElement('button');b.type='button';b.className='btn '+(key===selected?'on':'');b.textContent=label;b.dataset.x=service?'salesServicePage55':'salesPage31';b.dataset.page=key;b.setAttribute('aria-current',key===selected?'page':'false');nav.append(b);}
  parent.append(nav);requestAnimationFrame(()=>{if(!nav.isConnected)return;const selected=nav.querySelector('[aria-current=page]');if(selected)nav.scrollLeft=Math.max(0,selected.offsetLeft-nav.offsetLeft);});
 }
 X.salesServicePage55=async d=>{if(!serviceMenu.some(([key])=>key===d.page))return;store.set('salesServicePage55',d.page);return render();};
 const previous=render;render=async function(...args){configure();submenu();await previous(...args);configure();submenu();await decorate();};window.CCSales31={decorateCards,submenu,serviceMenu,canEdit,guard,old,configure,pending,loadSignature,loadTeamSignature,signature:()=>signatureKey===CCProfiles.cacheKey?signature:''};configure();
})();
