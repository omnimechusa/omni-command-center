// D-only audit: reuses the existing local browser transport, never native browser or live identity.
const fs0=require('node:fs'),path0=require('node:path'),os0=require('node:os'),Module=require('node:module');
process.env.CC_LIVE_SYNC='1';
const output=process.env.CC_BADGE_OUTPUT||path0.join(os0.tmpdir(),'round27-badge-cards');
let harness=fs0.readFileSync(path0.join(__dirname,'test-round27-browser.cjs'),'utf8');
const marker=' async function route(page,tab,s,person,width){';
if(!harness.includes(marker))throw Error('Existing browser harness changed; review transport before running');
harness=harness.slice(0,harness.indexOf(marker));
harness=harness.replace("await fs.mkdir(h.report,{recursive:true});",'h.report='+JSON.stringify(output)+';await fs.mkdir(h.report,{recursive:true});');
harness=harness.replace("r=>io({...r,person26:actors.get(page)||'owner'})","async r=>{if(r.op==='write'||r.op==='own-invite'||r.args?.method&&r.args.method!=='GET')throw Error('D audit blocks writes');const value=await io({...r,person26:actors.get(page)||'owner'});if(r.op==='read'&&typeof value==='string'){const sha256=require('node:crypto').createHash('sha256').update(value).digest('hex'),key=r.relative+'|'+sha256,prior=sourceReads27.get(key);sourceReads27.set(key,{path:r.relative,sha256,bytes:Buffer.byteLength(value),successfulReads:(prior?.successfulReads||0)+1});}return value;}");
harness=harness.replace('chromium.launch()', 'chromium.launch(process.env.CC_BROWSER_EXECUTABLE?{executablePath:process.env.CC_BROWSER_EXECUTABLE}:{})');
const runner=new Module(__filename,module);runner.filename=__filename;runner.paths=module.paths;
runner._compile('const sourceReads27=new Map();\n'+harness+String.raw`
 try{
 const sourceHashes=Object.fromEntries(await Promise.all(['app.js','app5.js','app27.js','app24.js','team24.js'].map(async f=>[f,require('node:crypto').createHash('sha256').update(await fs.readFile(path.join(h.app,f))).digest('hex')])));
 const rows=[];
 for(const person of (process.env.CC_BADGE_PERSON?[process.env.CC_BADGE_PERSON]:['owner','lucas'])){
 const page=await open(1440);
 await seat(page,person);await page.evaluate(async()=>{await bgBadges();await CCBadges27.refresh(true);paintNav();});
 const inventory=await page.evaluate(()=>[...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>(subsOf(n.dataset.tab)||[]).map(([key])=>({tab:n.dataset.tab,key}))));
 for(const {tab,key} of inventory){
 if(process.env.CC_BADGE_ROUTES&&!process.env.CC_BADGE_ROUTES.split(',').includes(tab+'/'+key))continue;
 const prior=await page.evaluate(async({tab,key})=>{
 const badge=CCBadges27.counts.get(tab+'_'+key)??BADGE[tab+'_'+key]??null;
 if(!['construction/field','construction/visits','service/reports','service/maintenance'].includes(tab+'/'+key))return {badge};
 try{
 const field=key==='field',index=field?null:await L.serviceIndex17();
 let rows=field?(await L.field()).reports||[]:(index.reports||[]).filter(r=>reportJob17(r,index)?.jobType===(key==='maintenance'?'maintenance':tab));
 const identity=encodeURIComponent(CCProfiles.owner()?CCOwner22.boardIdentity():CCProfiles.email),seen=new Set(store.get('viewed27.'+identity+'.'+tab+'.'+key+'.ids',[]));
 const state=field?(await dbLoad('cc','field-decisions27',0)).docs||{}:{};
 const groups=new Map();
 rows=[...rows].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.id||'').localeCompare(String(a.id||'')));
 for(const r of rows){const group=String(field?r.job_no||r.job:r.jobId);if(!groups.has(group))groups.set(group,r);}
 const expected=[...groups.values()].filter(r=>{const id=String(r.id||[r.jobId||r.job_no||r.job,r.date].join('|')),d=state[id];return Date.parse(r.date)>=Date.parse(todayYMD())-864000000&&!seen.has(id)&&!(d?.action==='dismiss'||d?.action==='snooze'&&Date.parse(d.until)>Date.now());}).length;
 return {badge,expected,groups:groups.size,records:rows.length};
 }catch(e){return {badge,error:e.message};}
 },{tab,key});
 const before=prior.badge;
 let result;
 try{result=await page.evaluate(async({tab,key})=>{
 cur.tab=tab;cur.sub[tab]=key;await render();
 const route=tab+'/'+key;let expected=null,predicate='No independent page predicate certified; source-limited',source='';
 const docs=f=>Array.isArray(f)?f:Object.entries(f?.docs||{}).filter(([id,r])=>r&&!r._deleted&&!id.startsWith('_')).map(([id,r])=>({...r,id}));
 if(route==='permits/review'){const f=await cPermits();expected=f.permits.reduce((n,p)=>n+Number(/review|correction|resubmi/i.test([p.portalStatus,p.stage,p.lastChangeNote].join(' '))),0);predicate='Plan-review/correction/resubmittal permit cards (app18 V.permits_review)';source='permits';}
 if(route==='permits/insp'){const f=await cPermits();expected=f.insp.reduce((n,p)=>n+Number(/required|scheduled/i.test(p.status||'')),0);predicate='Inspection cards with required or scheduled status; completed history excluded';source='permits';}
 if(route==='permits/portals'){const f=await L.permits();expected=Object.values(f.portals||{}).reduce((n,p)=>n+Number(!!p.needsTom),0);predicate='Portal cards whose published needsTom is true; refresh control alone is not an action predicate';source='permits';}
 if(route==='service/agreements'){const f=await maint18();expected=f.agreements.reduce((n,a)=>n+Number(!!a.noTripsEver),0);predicate='Agreements with noTripsEver; other agreement rows reference';source='maint18';}
 if(route==='service/quotes'){const f=docs(await boardRead18('maint/quotes.json'));expected=f.filter(q=>/awaiting.*approval|pending.*approval|needs.*approval/i.test([q.approvalStatus,q.status].join(' '))).length;predicate='Explicit awaiting/pending/needs approval quote status (independent regex; other statuses need review)';source='maint/quotes.json';}
 if(route==='marketing/reviews'){const f=await mRev();expected=(f.reviews||[]).filter(r=>r.status==='proposed'&&!isSunk('rev_'+r.id)).length;predicate='Proposed review cards excluding sunk records';source='content reviews';}
 if(route==='marketing/site'){const f=docs(await L.site());expected=f.filter(r=>r.needsTom&&!['done','fixed','closed','skipped'].includes(r.status)).length;predicate='Published needsTom site rows excluding settled statuses';source='site';}
 if(route==='marketing/ideas'){const f=docs(await dbLoad('content','ideas',2));expected=f.filter(r=>(r.needsTom||r.status==='question')&&!['done','closed','skipped'].includes(r.status)).length;predicate='NeedsTom/question idea cards excluding terminal statuses';source='content/ideas';}
 if(route==='finance/ar'||route==='finance/ap'){const f=await L.qbo(),ar=key==='ar';expected=(ar?f.ar?.customers||[]:f.ap?.vendors||[]).filter(r=>Number(r[ar?'over60':'over30'])>0).length;predicate=ar?'Customer rows with over60 > 0; full aging table includes reference rows':'Vendor rows with over30 > 0; full aging table includes reference rows';source='finance/qbo';}
 if(route==='finance/cash'){const f=await spJSON(board('finance/qbo/bank-accounts26.json'));expected=(f.accounts||[]).filter(a=>a.Active!==false&&typeof a.CurrentBalance==='number'&&a.CurrentBalance<0).length;predicate='Active account rows with supplied negative numeric balance';source='finance/qbo/bank-accounts26.json';}
 if(tab==='tools'&&key!=='permits'||tab==='bonus'||['metrics','timecards','kpis'].includes(key)||tab==='hr'||tab==='finance'&&['pl','score','paymix','log','cf'].includes(key)||route==='command/calendar'||route==='ideas/parking'){expected=0;predicate='Reference/calculator/history page: no pending decision predicate registered';source='reference policy';}
 if(route==='command/today'&&!CCProfiles.owner()){expected=view.querySelector('.dashboard-box24')?.querySelectorAll('article.card').length??null;predicate='team24.js On my plate due-task cards only; Email and Calendar are reference. Compare both background pre-visit and page badge';source='team24.js V.command_today';}
 if(route==='command/today'&&CCProfiles.owner()){predicate='Owner app24 Today uses a deduplicated multi-source union plus jobsite.count; legacy glance6 is not the final page predicate. Source-limited pending independent union extraction';}
 if(route==='construction/timecards'||route==='service/timecards'){expected=null;predicate='Timecard reports include Mark reviewed controls; not a reference-only page. Independent pending-review state still required';}
 if(tab==='permits'&&key==='permits'){const f=await cPermits();expected=f.permits.filter(p=>p.open&&Array.isArray(p.flags)&&p.flags.length>0).length;predicate='Open permit rows carrying at least one flag';source='cPermits page model';}
 if(tab==='sales'&&['mightbid','hold'].includes(key)){const f=await liveBidFolders12();expected=(key==='hold'?f.hold:f.maybe).filter(b=>!isSunk('bid_'+b.id)).length;predicate='Live folder matched bids excluding sunk; private mailbox fixture/source limitation';source='liveBidFolders12';}
 if(route==='command/email'){
 const inbox=await L.inboxFull(),reply=CCProfiles.owner()?docs(await dbLoad('cc','replyq',2)):[],states=new Map(reply.map(r=>[r.imid,r])),threads=new Set();
 for(const m of inbox.value||[]){const r=states.get(m.internetMessageId)||{},attention=r.needsReply!==false||!!r.draft||(r.options||[]).some(o=>o.text||o.reply||o.body)||r.needsFiling===true,k=normSubj(m.subject)||m.internetMessageId,at=SUNK[sunkKey('m_'+k)];if(attention&&!(at&&at.slice(0,19)>=String(m.receivedDateTime).slice(0,19)))threads.add(m.conversationId||m.id);}
 expected=threads.size;predicate='Distinct Inbox conversation IDs with any unsunk message needing reply/draft/options/filing; Drafts reference excluded';source='Inbox + independent replyq attention flags + sunk timestamps';
 }
 const countControls=(selector,exclude='')=>new Set([...view.querySelectorAll(selector)].filter(n=>!exclude||!n.closest(exclude)).map(n=>n.dataset.id||n.dataset.key||n.dataset.ref||n.dataset.k||n.closest('.card')||n)).size;
 const closed=r=>/^(?:(?:work|job|project|visit)\s+)?(?:complete(?:d)?|done|settled|closed|cancell?ed|received|delivered|invoiced|paid|resolved|archived)$/i.test(String(r.status||r.stage||''));
 const quiet=d=>d&&(d.action==='dismiss'||d.action==='snooze'&&Date.parse(d.until)>Date.now());
 const terminal=r=>!!r._deleted||/^(completed|done|closed|cancelled|canceled|archived|filed|sentfiled)$/i.test(r.status||r.s||'');
 const due=r=>String(r.dueDateTime?.dateTime||r.due||r.dueDate||r.next_date||'').slice(0,10);
 const set=(n,p,s)=>{expected=n;predicate=p;source=s;};
 if(route==='command/work'||route==='command/personal'){
 const all=await workItems(key==='personal'),seen=new Set(),unique=[...all].filter(w=>!['archived','done'].includes(w.s)).sort((a,b)=>String(b.up||'').localeCompare(String(a.up||''))).filter(w=>{const id=[w.p,w.n].map(v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ')).join('|');if(seen.has(id))return false;seen.add(id);return true;});
 set(unique.filter(w=>w.s==='you'&&!w.moving&&!w.sunk).length,'Distinct project/title active chat cards waiting on you, excluding moving and sunk','workItems + chat-card24');
 }
 if(route==='command/incidents')set(new Set([...view.querySelectorAll('[data-x="system24"][data-action="fix"]')].map(n=>n.dataset.ref)).size,'Rendered incident/finding/session cards carrying an Approve fix control after dismiss/snooze filtering','DOM system24 fix');
 if(route==='command/todo'){
 const list=await mainList();if(!list)throw Error('SOURCE_MISSING selected own To Do list');const tasks=(await L.tasks(list.id)).value||[];
 set(tasks.filter(t=>!terminal(t)&&(!CCProfiles.owner()||!otherAction18(t.title))&&due(t)&&due(t)<=todayYMD()).length,'Open selected-list tasks due today/past; owner excludes delegated task titles','own To Do snapshot/fixture');
 }
 if(route==='command/admin')set((await L.mgmt()).filter(r=>!/completed|duplicate|by design|won.t fix/i.test(r.Status||'')&&/tom/i.test(String(r._who||r.AssignedTo||''))).length,'Open management rows assigned to Tom; completed/duplicate/by-design/wont-fix excluded','L.mgmt');
 if(route==='ideas/others')set(docs(await dbLoad('parking','from-others27',2)).filter(r=>!(/\b(?:this is a test|test\s*(?:po|purchase order)|R23 parking feed verification|please update to prevent a void)\b/i.test([r.item,r.description,r.job,r.title,r.notes].join(' ')))&&(r.status||'New')==='New').length,'From others status New, excluding explicit test verification rows','parking/from-others27');
 if(route==='construction/todo'){
 const m=await wrapModel();if(!m)throw Error('SOURCE_MISSING wrapModel');const who=CCProfiles.owner()?'tom':String(CCProfiles.profile.name||'').split(' ')[0].toLowerCase();
 set(m.actions.filter(a=>[a.assignee||a.owner,a.group].some(v=>String(v||'').toLowerCase()===who)&&!/done/i.test(a.opsState24?.status||'')&&!isSunk(wKey(a))).length,'Current-person action rows by assignee/owner/group, excluding saved Done and sunk','wrapModel action rows');
 }
 if(route==='construction/week'||route==='service/dispatch'||route==='service/jobs'){
 const family=tab==='construction'?'Construction':'Service',feed=await opsRead21('dispatch/week.json'),state=(await dbLoad('cc','dispatch-state27',0)).docs||{};
 const visits=(feed.visits||[]).filter(v=>String(v.department||'').endsWith(family)&&!closed(v)&&v.scheduled_local?.slice(0,10)===todayYMD()&&!quiet(state[v.id])&&(!v.people?.length||v.scheduled_end_local&&Date.parse(v.scheduled_end_local)<Date.now()&&!v.end));
 if(key==='jobs'){const ids=new Set(visits.map(v=>v.job_id));set(docs(await boardRead18('maint/service-jobs.json')).filter(j=>!closed(j)&&(j.needsTom||j.flags?.length||ids.has(j.id))).length,'Open job records flagged/needsTom or joined to today unassigned/late visit jobs','maint/service-jobs + dispatch/week + dispatch-state27');}
 else set(visits.length,'Today same-family open visits with no assignment or elapsed end and no completion; dismiss/snooze excluded','dispatch/week + dispatch-state27');
 }
 if(route==='construction/checkins'){
 const messages=await L.checkins(),state=(await dbLoad('cc','field-actions',2)).docs||{},subjects=new Set(),jobs=new Map();
 for(const msg of [...messages].sort((a,b)=>String(b.receivedDateTime||'').localeCompare(String(a.receivedDateTime||'')))){if(subjects.has(msg.subject))continue;subjects.add(msg.subject);let i=0;for(const r of parseCheckins(msg)){const attention=!!(r.flags?.length||r.missing||r.needsTom),id=String(msg.id||msg.receivedDateTime)+'-'+i;if(attention)i++;if(!jobs.has(r.title))jobs.set(r.title,{attention,id});}}
 set([...jobs.values()].filter(r=>r.attention&&state[r.id]?.status!=='done').length,'Newest per-job check-in across unique subjects, flags/missing/needsTom, excluding saved Done','L.checkins parsed rows + field-actions');
 }
 if(route==='service/callbacks'){const state=(await dbLoad('cc','callback-decisions27',0)).docs||{};set(docs(await boardRead18('maint/callbacks.json')).filter(r=>!closed(r)&&!quiet(state[r.id])).length,'Open callback records excluding saved dismiss/snooze and terminal statuses; complete/closed history excluded','maint/callbacks + callback-decisions27');}
 if(route==='service/materials'){
 const m=await maint18();let n=0;
 for(const trip of m.trips.filter(t=>t.needsOrder)){if(!m.parts){n++;continue;}if(!['late','unscheduled','scheduled'].includes(trip.lane))continue;const a=m.parts.docs?.[trip.agreementId];if(!a){n++;continue;}const units=a.items?[{items:a.items}]:Array.isArray(a.units)?a.units:Object.values(a.units||{});for(const u of units)for(const item of u.items||u.lines||[])if(!item.ordered&&!item.received&&item.missing!==false&&!/annual/i.test(item.cadence||''))n++;}
 set(n,'Per-trip unreceived/unordered missing part lines on needs-order active trips; missing agreement list counts one verification card; annual excluded','maint18 trips + raw parts item lines (no CCMaint.parts)');
 }
 if(key==='timecards'&&['construction','service'].includes(tab)){
 const f=await opsRead21('timecards/people.json'),family=tab==='construction'?'Construction':'Service',seen=store.get('timecardReviewed10',{});
 set((f.people||[]).filter(p=>p.cards?.some(c=>c.rows?.some(r=>!r.department||String(r.department).endsWith(family)))&&p.cards[0]&&!seen[p.cards[0].id]).length,'People with same-family or unspecified-department timecard rows and newest card not locally reviewed','timecards/people.json + timecardReviewed10');
 }
 if(key==='review'&&['construction','service'].includes(tab)){
 if(CCProfiles.owner())set((await spJSON(board('jobboard/exception-requests.json'))).requests.filter(r=>r.status==='pending'&&String(r.review_area).toLowerCase()===tab).length,'Pending exception requests for this operating area','jobboard/exception-requests.json');
 else set(0,'Team operating scorecard and request-entry surface; no owner pending-review queue','team operating review policy');
 }
 if(key==='spend')set(new Set([...view.querySelectorAll('[data-x="spendAction"][data-action="ok"]')].filter(n=>{for(let p=n.parentElement;p&&p!==view;p=p.parentElement){if(p.matches('[data-spend-history],[data-spend-doubtful],.handled'))return false;if(p.tagName==='DETAILS'&&/^(Match doubtful|Done \/ handled)/.test(p.querySelector(':scope > summary')?.textContent||''))return false;}return true;}).map(n=>n.dataset.key)).size,'Distinct open spend flag keys with OK control; history, doubtful and handled groups excluded; unassigned flags included','DOM spendAction OK');
 if(route==='sales/followups'){
 const owner=store.get('fuWho','Tom'),rows=docs(await L.followups());
 set(rows.filter(r=>(owner==='All'||String(r.estimator||'')===owner)&&fLive(r)&&fDue(r)).length,'Current estimator due follow-up rows, open relationship/date stages, excluding terminal/snoozed','followups page model fLive/fDue');
 }
 if(route==='sales/due'){
 const rows=docs(await L.bids());
 if(CCProfiles.owner())set(rows.filter(r=>!terminal(r)&&!r._sent&&!r.sentProof18&&!r.sentProof&&!r.proposal?.sent&&(!r.section||['active','pending'].includes(r.section)||r.needsTom===true)&&(r.needsTom===true||r.needs_tom===true||r.status==='needs-tom'||due(r)&&due(r)<=todayYMD())&&(!r.estimator||/^tom|^tcm@/i.test(typeof r.estimator==='object'?r.estimator.name:r.estimator))).length,'Tom open unsent bids due or explicitly needsTom; other estimator/upcoming pending cards are reference','L.bids decision fields (independent salesNeeds predicate)');
 else set(rows.filter(b=>openBid1204(b)&&b.due&&daysUntil(b.due)<=7).length,'Team pending bids overdue or due within seven days','L.bids team pending page');
 }
 if(route==='sales/submitted')set(0,'Submitted bid history; active chase dates counted under Follow-ups','submitted reference policy');
 if(route==='finance/plan')set((await L.plan()).getReady?.filter(r=>/tom/i.test(r[1])&&r[2]<todayYMD()).length||0,'Tom get-ready plan rows with deadline before today','L.plan getReady');
 if(route==='marketing/content')set((await mPosts()).filter(p=>['needs channel','waiting on meta token'].includes(String(p.status||'').toLowerCase())||p.metaStatus==='failed'||['new','pending'].includes(String(p.status||'').toLowerCase())&&!isSunk('post_'+p.id)).length,'Needs channel/token or failed Meta plus unsunk new/pending approval cards','mPosts approval/status flags');
 if(route==='marketing/systems')set(docs(await review1204()).filter(r=>['proposed','needs approval','needs-approval','needs-tom'].includes(String(r.status||'').toLowerCase())||r.status==='new'&&r.needsTom).length,'Findings explicitly awaiting Tom approval; informational marketing finding cards excluded','review1204 decision rows');
 if(route==='marketing/leads')set(0,'Lead directory/reference; open flagged operating work lives in Needs you; no registered pending decision badge','lead reference policy');
 const business=(date,days)=>{const d=new Date(String(date).slice(0,10)+'T12:00:00Z');if(!Number.isFinite(+d))return '';const step=days<0?-1:1;for(let n=Math.abs(days);n;){d.setUTCDate(d.getUTCDate()+step);if(d.getUTCDay()!==0&&d.getUTCDay()!==6)n--;}return d.toISOString().slice(0,10);};
 async function independentLeadCount(area){
 const f=await L.lead(),today=todayYMD(),rows=leadTimes.rowsFrom(f,area),ids=[];
 for(const r of rows){
 const test=/\b(?:this is a test|test\s*(?:po|purchase order)|R23 parking feed verification|please update to prevent a void)\b/i.test([r.item,r.description,r.job,r.title,r.notes].join(' '));
 const age=Math.floor((Date.parse(today)-Date.parse(String(r.orderedAt||'').slice(0,10)))/86400000);
 if(test||closed(r)||r.deliveredAt||r.receivedAt||closed({status:r.jobStatus||r.projectStatus})||Number.isFinite(age)&&age>365&&!/\b(active|in progress|scheduled|open)\b/i.test(r.jobStatus||'')||r._mergedInto||r.status==='NEEDS REVIEW'||!['requested','ordered'].includes(r.stage)||r.etaAskedAt&&today<business(r.etaAskedDay||r.etaAskedAt,3))continue;
 const eta=String(r.eta||'').slice(0,10),need=String(r.neededBy||'').slice(0,10),placed=String(r.orderedAt||'').slice(0,10),order=r.orderByManual?String(r.orderBy||'').slice(0,10):need&&Number.isInteger(r.leadDays)&&r.leadDays>=0&&r.leadDays<=1000&&Number.isInteger(r.shipBuffer)&&r.shipBuffer>=0&&r.shipBuffer<=100?business(need,-r.leadDays-r.shipBuffer):'';
 const alert=r.stage==='requested'&&(need&&need<today||order&&order<today)||r.stage==='ordered'&&eta&&eta<today||eta&&need&&eta>need||r.stage==='ordered'&&placed&&today>=business(placed,2)&&(!r.confirmedAt||!eta&&(r.po||r.poRefs?.length))||r.followUp||r.status==='BACKORDERED'||r.stage==='requested'&&order&&today<=order&&order<=business(today,3);
 if(alert)ids.push(r.id);
 }
 return new Set(ids).size;
 }
 if(key==='leadtime'&&['construction','service'].includes(tab))set(await independentLeadCount(tab),'Distinct eligible red/amber item IDs, excluding closed/tests/old inactive jobs and three business days after Asked','L.lead records; independent calendar/rules, no alertsFor');
 if(key==='act'&&CCProfiles.owner()&&['construction','service','finance','marketing'].includes(tab)){
 const candidates=[...view.querySelectorAll('.card.flag,.card.bad,.card.you,.glance6')].filter(n=>!n.closest('.handled,.drawer-panel18,.actionable-error24')&&!n.querySelector('.actionable-error24'));
 set(new Set(candidates.filter(n=>!candidates.some(p=>p!==n&&p.contains(n))&&!!n.querySelector('.t,h3')).map(n=>n.dataset.id||n.querySelector('[data-x="sink"]')?.dataset.k||n.querySelector('[data-x="cardContext24"]')?.dataset.key||n.querySelector('.t,h3').textContent)).size,'Outermost actionable flag/bad/you/glance cards with titles, excluding source error cards; reference and maintenance summary cards excluded from owner Needs-you predicate','DOM actionable card class flags');
 }
 if(route==='construction/act'&&!CCProfiles.owner())set(countControls('[data-x="sink"][data-on="1"]','.handled'),'Unsunk construction action-card identities (permit/inspection/job), excluding Handled','DOM sink data-k and data-on');
 if(route==='service/act'&&!CCProfiles.owner()){const m=await maint18(),al=await independentLeadCount('service');set(m.trips.filter(t=>t.lane==='late').length+m.trips.filter(t=>t.needsOrder).length+m.agreements.filter(a=>a.noTripsEver).length+(al||0),'Late trips + needs-order trips + no-visit agreements + distinct service lead alerts; lead rule independently audited on leadtime row','maint18 source flags plus independently checked leadtime subpredicate');}
 if(route==='marketing/act'&&!CCProfiles.owner())set(countControls('[data-x="sink"][data-on="1"]','.handled'),'Unsunk marketing action-card identities; terminal handled section excluded','DOM sink data-k/data-on');
 if(route==='sales/act')set(new Set([...view.querySelectorAll('[data-x="fu"][data-a="skip"],[data-x="fu"][data-a="notedone"],[data-x="system24"][data-action="fix"],[data-x="sink"]')].filter(n=>!n.closest('.drawer-panel18')).map(n=>n.dataset.id||n.dataset.ref||n.dataset.k)).size,'Distinct due bid/follow-up/decision controls excluding lead drawer; inspect keyed identities if mismatch','DOM Sales Needs you controls');

 const controls=Object.fromEntries([...new Set([...view.querySelectorAll('[data-x]')].map(n=>n.dataset.x))].map(x=>[x,view.querySelectorAll('[data-x="'+CSS.escape(x)+'"]').length]));
 const actionableCards=[...view.querySelectorAll('.card.flag,.card.bad,.card.you,.glance6')].filter(n=>!n.closest('.handled,.drawer-panel18,.actionable-error24')).map(n=>({title:n.querySelector('.t,h3')?.textContent||'',id:n.dataset.id||'',controls:[...n.querySelectorAll('[data-x]')].slice(0,2).map(b=>({...b.dataset}))}));
 const debugCards=[...view.querySelectorAll('.card')].slice(0,8).map(n=>({tag:n.tagName,cls:n.className,data:{...n.dataset},title:n.querySelector('.t,h3')?.textContent?.slice(0,70),parent:n.parentElement?.closest('details')?.querySelector('summary')?.textContent?.slice(0,70)}));

 const cards=[...view.querySelectorAll('.card,[data-card],[data-report-key27],[data-callback27]')];
 const errorCards=[...view.querySelectorAll('.actionable-error24')].map(n=>n.textContent.trim().slice(0,120));
 const badge=Number(document.querySelector('#sub [data-s="'+CSS.escape(sub())+'"] > .n')?.textContent||0);
 if(route==='tools/permits'){const f=await L.permits();set(Object.values(f.portals||{}).filter(p=>p.needsTom).length,'Registered Permit Desk alias lands on permits/portals: compare alias bubble with destination actionable portal cards','L.permits portals needsTom');}
 const handledFlags=view.querySelectorAll('.handled .card.flag,.handled .card.bad,.handled .card.you').length;
 const sinkStates=Object.fromEntries(['0','1'].map(on=>[on,view.querySelectorAll('[data-x="sink"][data-on="'+on+'"]').length]));
 const cardStates=Object.fromEntries(['action','waiting','info','done'].map(state=>[state,view.querySelectorAll('.card[data-cc-state="'+state+'"]').length]));
 const dashboard=[...view.querySelectorAll('.dashboard-row24')].map(n=>({band:n.closest('.dashboard-box24')?.dataset.fold24,tab:n.dataset.tab,sub:n.dataset.s,ref:n.dataset.ref,title:n.querySelector('b')?.textContent||''}));
 if(route==='command/today'&&CCProfiles.owner()){
 const ignored=new Set(['today.calendar','today.bids','today.lead','today.hold','today.jobsite','today.incidents']),union=new Set(),wrap=await wrapModel();
 for(const r of dashboard.filter(r=>!ignored.has(r.band))){if(r.tab==='finance'&&r.sub==='ar')continue;let id;
 if(r.tab==='command'&&r.sub==='todo')id='todo:'+r.ref;
 else if(r.tab==='command'&&r.sub==='email')id='email:'+r.ref;
 else if(r.tab==='command'&&['work','personal'].includes(r.sub))id='chat:'+r.ref;
 else if(r.tab==='construction'&&r.sub==='todo'){const a=wrap?.actions.find(a=>String(a.id||a.text)===r.ref);id='wrap:'+(a?wKey(a):r.ref);}
 else if(r.tab==='sales')id=r.sub==='followups'?'followup:'+r.ref:r.sub==='act'?'sales-meta:'+r.title:'sales:'+r.ref;
 else id=r.sub==='act'||r.tab==='permits'?'needs:'+r.tab+':'+r.ref:[r.tab,r.sub,r.ref].join('|');
 union.add(id);
 }
 const state=(await dbLoad('cc','ui-decisions24',2)).docs||{},systems=[];
 for(const r of docs(await L.queue()).filter(r=>['needs you','error'].includes(r.status)))systems.push(['work',r.ref||r.id]);
 for(const r of (await L.incidents()).filter(r=>r.status==='needs-tom'))systems.push(['today',r.id]);
 for(const r of docs(await review1204()).filter(r=>['needs-tom','proposed','pending'].includes(r.status)))systems.push(['today',r.id]);
 const chatStatus=await boardRead18('cc/chat-status24.json');for(const [seat,v] of Object.entries(chatStatus.seats||{}))if(!v.ok)systems.push(['today',seat]);
 for(const [s,id] of systems)if(!quiet(state[sunkKey(id)]))union.add(['command',s,id].join('|'));
 const jobsite=await boardRead18('jobsite/needs.json');set(union.size+(Number(jobsite.count)||0),'Independent union of rendered actionable dashboard bands keyed by source identity; calendar/upcoming-bid/lead rollup and non-urgent A/R aggregate reference excluded; systems retain source route and jobsite adds published file count','DOM dashboard source identities + systems decision sources + jobsite count');
 }
 return {actionableCards,handledFlags,sinkStates,cardStates,dashboard,controls,debugCards,actual:cur.tab+'/'+sub(),badge,expected,predicate,source,domCards:cards.length,tableRows:view.querySelectorAll('tbody tr').length,actionButtons:view.querySelectorAll('button[data-x]').length,headings:[...view.querySelectorAll('h2,h3,summary')].slice(0,12).map(n=>n.textContent.trim().slice(0,100)),errorCards,reportReadReset:['construction/field','construction/visits','service/reports','service/maintenance'].includes(route),textLength:view.textContent.length};
 },{tab,key});
 }catch(e){result={expected:null,predicate:'Render/source unavailable: '+e.message.split('\n')[0],badge:null};}
 if(result.reportReadReset&&prior.expected!==undefined){result.expected=0;result.predicate='Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero';result.source='field/reports.json or serviceIndex17; local viewed27 IDs; field-decisions27';}
 if(person==='lucas'&&tab==='command'&&key==='today'&&result.expected!==null){
 result.backgroundRefresh=await page.evaluate(async()=>{
 const read=()=>Number(document.querySelector('#sub [data-s="today"] > .n')?.textContent||0);
 cur.tab='command';cur.sub.command='todo';await render();await bgBadges();const offPage=read();
 cur.sub.command='today';await render();const onPage=read();await bgBadges();const secondBackground=read();
 await Promise.all([CCBadges27.refresh(true),CCBadges27.refresh(true)]);paintNav();const forcedCollectors=read();
 return {offPage,onPage,secondBackground,forcedCollectors};
 });
 }
 const backgroundMismatch=(person==='lucas'&&tab==='command'&&key==='today'||tab==='tools'&&key==='permits')&&before!==result.expected;
 const status=result.errorCards?.length||result.predicate?.startsWith('Render/source unavailable:')?'BLOCKED_SOURCE':result.expected===null||result.actual!==tab+'/'+key&&!(tab==='tools'&&key==='permits'&&result.actual==='permits/portals')?'UNCERTIFIED':result.badge===result.expected&&!backgroundMismatch&&(!result.backgroundRefresh||Object.values(result.backgroundRefresh).every(n=>n===result.expected))&&(prior.expected===undefined||before===prior.expected)?'PASS':'FAIL';
 rows.push({person,route:tab+'/'+key,before,preVisit:prior,...result,status});console.log(person,tab+'/'+key,status,'badge='+result.badge,'predicate='+result.expected,'cards='+result.domCards);
 }
 await page.close();
 }
 const summary={rows:rows.length,pass:rows.filter(r=>r.status==='PASS').length,fail:rows.filter(r=>r.status==='FAIL').length,blocked:rows.filter(r=>r.status==='BLOCKED_SOURCE').length,uncertified:rows.filter(r=>r.status==='UNCERTIFIED').length};
 const sourceHashesAfter=Object.fromEntries(await Promise.all(Object.keys(sourceHashes).map(async f=>[f,require('node:crypto').createHash('sha256').update(await fs.readFile(path.join(h.app,f))).digest('hex')])));
 const sourceChanged=Object.keys(sourceHashes).filter(f=>sourceHashes[f]!==sourceHashesAfter[f]);
 const sourceReadHashes=[...sourceReads27.values()].sort((a,b)=>a.path.localeCompare(b.path)||a.sha256.localeCompare(b.sha256));
 const evidence={scope:'D only. Real local synced shared feeds; fake owner/Lucas software identity. Owner Graph export snapshot; Lucas Graph fixtures. No live Lucas acceptance. External network blocked; writes rejected.',at:new Date().toISOString(),sourceHashes,sourceHashesAfter,sourceChanged,sourceReadHashMeaning:'SHA-256 of actual successful text source responses served by the read-only local synced-file transport; no invented source rows, no feed edits. Binary/photo responses and synthetic Graph fixtures excluded.',sourceReadHashes,summary,rows,errors};
 await fs.writeFile(path.join(h.report,'badge-cards27.json'),JSON.stringify(evidence,null,2));
 console.log(JSON.stringify({output:h.report,...summary,sourceChanged,D:summary.fail||summary.blocked||summary.uncertified||sourceChanged.length?'FAIL':'PASS'}));
 if(summary.fail||summary.blocked||summary.uncertified||sourceChanged.length)process.exitCode=1;
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
`,__filename);
