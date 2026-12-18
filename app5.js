/* December 4 operations views. Data writes stay in the explicitly named board files or Outlook Drafts. */
'use strict';

const lookupAge = value => value ? esc(dts(value)) : 'unavailable';
let report1204 = (value, label) => '<div class="s">' + esc(label) + ' · as of ' + lookupAge(value) + '</div>';
const days1204 = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0,10); };
const due1204 = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '').slice(0,10)) ? String(value).slice(0,10) : '';
const safeLink1204 = value => /^https:\/\//i.test(String(value || '')) ? String(value) : '';
const source1204 = (url, label='Open source') => safeLink1204(url) ? '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : '';

async function pageItems1204(first) {
  const values = [];
  let url = first;
  while (url) {
    const response = await g(url);
    values.push(...(response?.value || []));
    url = response?.['@odata.nextLink'];
  }
  return values;
}

L.todoBoard1204 = () => data('todoBoard1204', async () => {
  try {
    const lists = await pageItems1204('/me/todo/lists');
    const groups = await Promise.all(lists.map(async list => ({
      list, tasks: await pageItems1204('/me/todo/lists/' + encodeURIComponent(list.id) + '/tasks?$filter=status ne \'completed\'&$top=100')
    })));
    return {source:'Live Microsoft To Do', asOf:new Date().toISOString(), lists:groups};
  } catch (_) {
    const snapshot = await spJSON(ROOT + '/assistant/todo-snapshot.json');
    return {...snapshot, source:'To Do snapshot'};
  }
}, 2);
function todoGroup1204(data) {
  const groups = data.lists || [], picked = store.get('todoList', '');
  return groups.find(g => g.list.id === picked) ||
    groups.find(g => g.list.displayName?.toLowerCase() === C.todoMain.toLowerCase()) ||
    groups.find(g => g.list.wellknownListName === 'defaultList') || groups[0];
}
V.command_todo = async () => {
  const data = await L.todoBoard1204(), choice = todoGroup1204(data), today = todayYMD();
  const tasks = (choice?.tasks || []).filter(task => task.status !== 'completed').sort((a,b) =>
    (due1204(a.dueDateTime?.dateTime) || 'z').localeCompare(due1204(b.dueDateTime?.dateTime) || 'z'));
  const overdue = tasks.filter(task => {const due=due1204(task.dueDateTime?.dateTime);return due && due<today;}).length;
  return report1204(data.asOf, data.source) + '<div class="kpis">' + kpi(overdue,'Overdue',overdue?'bad':'') + kpi(tasks.length,'Open') +
    '</div><div class="seg">' + (data.lists || []).map(({list}) => '<button class="' + (list.id === choice?.list.id?'on':'') +
      '" data-x="todoList1204" data-id="' + esc(list.id) + '">' + esc(list.displayName) + '</button>').join('') + '</div>' +
    (choice ? '<div class="card"><div class="addrow"><input id="newTask" placeholder="Add a task"><input id="newDue" type="date" value="'+noWeekend(today)+'"><button class="btn pri" data-x="tadd" data-list="'+esc(choice.list.id)+'">Add</button></div></div>' : '') +
    (tasks.map(task => {
      const due=due1204(task.dueDateTime?.dateTime),list=esc(choice.list.id),id=esc(task.id);
      return '<article class="card todo"><button class="check" aria-label="Done" data-x="tdone11" data-list="'+list+'" data-id="'+id+'"></button><div class="grow"><div class="t">'+esc(task.title)+'</div><div class="s">'+(due?'Due '+esc(dayS(due)):'No due date')+'</div>'+
        (task.body?.content?'<div class="p muted">'+esc(task.body.content)+'</div>':'')+
        '<div class="acts"><input type="date" value="'+esc(due)+'" data-td="'+id+'"><button class="btn" data-x="tdate" data-list="'+list+'" data-id="'+id+'">Set date</button><button class="btn" data-x="tpush" data-list="'+list+'" data-id="'+id+'" data-n="1">+1 day</button><button class="btn" data-x="tpush" data-list="'+list+'" data-id="'+id+'" data-n="7">+1 week</button></div></div></article>';
    }).join('') || '<div class="empty">All clear.</div>');
};
X.todoList1204 = d => { store.set('todoList',d.id);render(); };

L.inboxFull = () => data('inboxFull', async () => {
  const fields='subject,from,receivedDateTime,isRead,bodyPreview,webLink,internetMessageId,conversationId';
  const [mail, drafted] = await Promise.all([
    pageItems1204('/me/mailFolders/inbox/messages?$top=100&$orderby=receivedDateTime desc&$select=' + fields),
    dbLoad('cc','replyq',3).then(docsOf).catch(()=>[])
  ]);
  const ids = new Set(mail.flatMap(m=>[m.id,m.internetMessageId].filter(Boolean)));
  for (const d of drafted) {
    if (!['open','error','new'].includes(d.status) || d.needsReply === false || !d.msgId ||
        ids.has(d.msgId) || (d.imid && ids.has(d.imid)) || due1204(d.received) !== todayYMD()) continue;
    mail.push({id:d.msgId,internetMessageId:d.imid||d.msgId,subject:d.subject,receivedDateTime:d.received,
      bodyPreview:d.summary,from:{emailAddress:{name:d.fromName,address:d.from}},webLink:d.webLink});
    ids.add(d.msgId); if(d.imid)ids.add(d.imid);
  }
  return {value:mail};
},2);

function openBid1204(b) {
  if (!bOpen(b) || b._deleted || b.past || b.didnt_bid || b.lostAt || b.soldAt || b._sent ||
      b.proposal?.sent_at || b.proposal?.sentAt || /^(sent|confirmed sent|submitted)$/i.test(b.sent_check?.result||'') ||
      isSunk('bid_'+b.id)) return false;
  return /^(active|bidding)$/.test(bSec(b));
}
async function todayCounts1204() {
  const today=todayYMD(), end=days1204(today,7);
  const [bids,todos,follow,mail] = await Promise.all([
    L.bids().then(docsOf).catch(()=>null),L.todoBoard1204().catch(()=>null),
    dbLoad('proposal','followups',5).then(docsOf).catch(()=>null),L.inboxFull().catch(()=>null)
  ]);
  const open=(bids||[]).filter(openBid1204);
  const window=open.filter(b=>due1204(b.due)>=today && due1204(b.due)<=end);
  const past=v=>{const day=due1204(v);return day && day<today;};
  return {bids:bids?window.length:null,mine:bids?window.filter(b=>/^tom(?:\s|$)/i.test(String(b.estimator||''))).length:null,
    dueBids:window.sort((a,b)=>due1204(a.due).localeCompare(due1204(b.due))),
    lateBids:bids?open.filter(b=>past(b.due)).length:null,
    lateTodo:todos?todos.lists.flatMap(g=>g.tasks||[]).filter(x=>x.status!=='completed'&&past(x.dueDateTime?.dateTime)).length:null,
    lateFollow:follow?follow.filter(x=>!x._deleted&&!/^(won|lost|lost_done|replied|closed|done)$/.test(x.status||'')&&past(x.next_date)).length:null,
    mail:mail?mail.value.filter(m=>m.receivedDateTime && ymd(m.receivedDateTime)===today).length:null};
}
const fieldRows1204=new Map();
V.command_today = async () => {
  await loadSunk();
  const [stats,checks,cal,lead,actions]=await Promise.all([todayCounts1204(),L.checkins().catch(()=>[]),L.calendar().catch(()=>({value:[]})),leadAlertCard(),
    dbLoad('cc','field-actions',2).catch(()=>({docs:{}}))]);
  const total=[stats.lateBids,stats.lateTodo,stats.lateFollow].every(n=>n!==null)?stats.lateBids+stats.lateTodo+stats.lateFollow:null;
  const today=todayYMD();
  fieldRows1204.clear();
  const mail=checks[0];
  const rows=mail?parseCheckins(mail).filter(c=>c.flags.length).map((row,i)=>{
    const id=String(mail.id||mail.receivedDateTime)+'-'+i; const state=actions.docs?.[id]||{};
    fieldRows1204.set(id,{row,mail,state});
    return state.status==='done'?'':'<button class="card flag" style="display:block;width:100%;text-align:left" data-x="fieldOpen1204" data-id="'+esc(id)+'">'+
      '<div class="t">'+esc(state.title||row.title)+'</div><div class="s">'+esc(row.by)+' · '+esc(row.flags.map(x=>x.label).join(', '))+'</div></button>';
  }).filter(Boolean):[];
  return '<h2>Today</h2><div class="kpis">'+kpi(stats.bids===null?'–':stats.mine+'/'+stats.bids,'Bids due in 7 days · Tom / everyone','hot')+
    kpi(total??'–','Past due'+(total===null?' · source unavailable':' · '+[stats.lateBids,stats.lateTodo,stats.lateFollow].join(' + ')),total?'bad':'')+
    kpi(stats.mail??'–','Emails today','hot')+'</div>'+lead+'<h2>Calendar</h2>'+
    ((cal.value||[]).filter(e=>evOn(e,today)).map(e=>'<article class="card"><div class="t">'+esc(e.subject)+'</div><div class="s">'+
      esc(e.isAllDay?'All day':time(utc(e.start?.dateTime))+' – '+time(utc(e.end?.dateTime)))+
      (e.location?.displayName?' · '+esc(e.location.displayName):'')+'</div></article>').join('')||'<div class="empty">Nothing on the calendar today.</div>')+
    '<h2>Field needs you</h2>'+(rows.join('')||'<div class="empty">Nothing needs you.</div>')+
    (stats.dueBids.length?'<h2>Bids due in 7 days</h2>'+stats.dueBids.map(bidCard).join(''):'');
};
X.fieldOpen1204=d=>{
  const current=fieldRows1204.get(d.id);if(!current)return;
  const {row,mail,state}=current;
  sheet('<h2>'+esc(row.title)+'</h2>'+checkinCard(row)+'<label>Edit title<input id="field-title-1204" value="'+esc(state.title||row.title)+'"></label>'+
    '<label>Draft reply<textarea id="field-reply-1204" placeholder="Your draft reply…"></textarea></label><div class="acts">'+
    '<button class="btn pri" data-x="fieldDraft1204" data-id="'+esc(d.id)+'">Create Outlook draft</button>'+
    '<button class="btn" data-x="fieldSave1204" data-id="'+esc(d.id)+'">Save item</button><button class="btn" data-x="fieldDone1204" data-id="'+esc(d.id)+'">Mark done</button>'+
    source1204(mail.webLink||row.f?.webLink||row.f?.jobLink)+'</div>');
};
X.fieldSave1204=async d=>{await dbUpdate('cc','field-actions',d.id,{title:$('#field-title-1204').value.trim()});$('#sheet').hidden=true;render();};
X.fieldDone1204=async d=>{await dbUpdate('cc','field-actions',d.id,{status:'done'});$('#sheet').hidden=true;render();};
X.fieldDraft1204=async d=>{
  const msg=fieldRows1204.get(d.id)?.mail, comment=$('#field-reply-1204').value.trim();
  if(!msg?.id||!comment)return toast('Enter a reply and make sure the source email is available.');
  await newSignedReply(msg.id, 'reply', comment, ['Mail.ReadWrite']);
  $('#sheet').hidden=true;toast('Draft saved in Outlook.');
};

L.incidents = () => dbLoad('cc','incidents-feed',2).then(docsOf);
const fixed1204 = row => row.status==='fixed' && Number.isFinite(Date.parse(row.fixedAt||row.judgedAt)) && Date.now()-Date.parse(row.fixedAt||row.judgedAt) <= 7*864e5;
V.command_incidents = async () => {
  const [items,decisions] = await Promise.all([L.incidents(),dbLoad('cc','incidents-decisions',2)]);
  const approval=items.filter(x=>x.status==='needs-tom'&&!decisions.docs?.[x.id]?.choice), fixed=items.filter(fixed1204);
  const pending=items.filter(x=>!x.status||x.status==='unjudged');
  const card=(x,act=false)=>'<article class="card'+(act?' flag':'')+'"><div class="t">'+esc(x.subject||x.system)+'</div><div class="s">'+
    esc(x.system)+' · '+esc(dts(x.lastSeen))+' · '+esc(x.count)+' occurrences</div><div class="p">'+esc(x.errorLine)+'</div>'+
    (act?'<div class="p"><b>Proposed fix</b> '+esc(x.recommendation||x.proposedFix||'Waiting for details')+'</div><div class="acts">'+
      ['approve','not-now'].map(choice=>'<button class="btn'+(choice==='approve'?' pri':'')+'" data-x="incident1204" data-choice="'+choice+
      '" data-id="'+esc(x.id)+'">'+(choice==='approve'?'Approve':'Not now')+'</button>').join('')+source1204(x.link)+'</div>':'')+'</article>';
  return '<h2>Needs Tom</h2>'+(approval.map(x=>card(x,true)).join('')||'<div class="empty">No approvals waiting.</div>')+
    '<details class="handled"><summary>Fixed by Claude (last 7 days) · '+fixed.length+'</summary>'+fixed.map(x=>card(x)).join('')+'</details>'+
    '<details class="handled"><summary>Not judged yet · '+pending.length+'</summary>'+pending.map(x=>card(x)).join('')+'</details>';
};
X.incident1204=async d=>{if(!['approve','not-now'].includes(d.choice))return;
  await dbUpdate('cc','incidents-decisions',d.id,{choice:d.choice,decidedAt:new Date().toISOString()});toast('Decision saved.');render();};

const reviewWaiting1204=x=>/^(proposed|needs approval|needs-approval|needs-tom)$/i.test(x.status||'')||(x.status==='new'&&!!x.needsTom);
const review1204=()=>data('findings',()=>spJSON(board('content/findings.json')),10);
const priorSystems1204=V.command_systems;
V.command_systems=async()=>{const report=await review1204();const cards=docsOf(report);const asOf=report.updatedAt||cards.map(x=>x._at||x.updatedAt||'').sort().at(-1);
  return report1204(asOf,'Systems Review')+await priorSystems1204();};
V.marketing_systems=async()=>{
  const [site,posts]=await Promise.all([L.site().catch(()=>({docs:{}})),mPosts().catch(()=>[])]);
  const latest=mLatest(docsOf(site));
  const open=posts.filter(x=>/^(new|pending)$/i.test(x.status||'')).length;
  const siteFailures=siteFailures1204(latest);
  return '<h2>Marketing systems</h2><div class="kpis">'+kpi(open,'Posts waiting on Tom')+kpi(siteFailures===null?'–':siteFailures,'Website failures',siteFailures?'bad':'')+
    '</div><div class="acts"><button class="btn pri" data-x="go" data-tab="marketing" data-s="content">Content queue</button><button class="btn" data-x="go" data-tab="marketing" data-s="site">Site health</button></div>'+
    (latest?report1204(latest._at||latest.date,'omnimechusa.com checks'):'<div class="empty">Website checks are unavailable.</div>');
};
function siteFailures1204(site){
  const checks=site?.checks?.items||site?.checks||site?.siteChecks;
  if(Array.isArray(checks))return checks.filter(x=>x.ok===false||/^(failed|error|down)$/i.test(x.status||'')).length;
  if(site?.ok===false)return 1;
  if(Array.isArray(site?.issues)&&Array.isArray(site?.blocked))return site.issues.length+site.blocked.length;
  return null;
}
const leadSearch1204=L.leads;
L.leads=async()=> (await leadSearch1204()).filter(m=>{
  const subject=String(m.subject||''), preview=String(m.bodyPreview||'');
  return /(?:website|contact|quote|service)\s+form.*(?:submit|submission|entry|message)|(?:submit|submission|entry).*(?:website|contact|quote|service)\s+form/i.test(subject)||
    (/omnimechusa\.com/i.test(subject+' '+preview)&&/(?:^|\n)\s*(?:name|email|phone)\s*:/i.test(preview));
});
V.marketing_leads=async()=>{
  const leads=await L.leads();
  await loadSunk();
  return '<h2>Web Leads</h2>'+(leads.map(m=>{
    const sender=m.from?.emailAddress||{}, preview=String(m.bodyPreview||'');
    const value=label=>preview.match(new RegExp('(?:^|\\\\n)'+label+'\\\\s*:\\\\s*([^\\\\n]+)','i'))?.[1]?.trim()||'';
    const name=value('(?:full )?name')||sender.name||'Unspecified';
    const contact=value('email|phone')||sender.address||'';
    const page=value('source page|page url|referrer');
    return '<article class="card flag"><div class="t">'+esc(name)+'</div><div class="s">'+esc(contact)+' · '+esc(dts(m.receivedDateTime))+
      ' · '+(isSunk('lead_'+(m.internetMessageId||m.id))?'Handled':'Open')+'</div><div class="p">'+esc(value('message|request|comments')||preview||m.subject)+'</div>'+
      (page?'<div class="s">Source page '+esc(page)+'</div>':'')+'<div class="acts"><button class="btn pri" data-x="leadDraft1204" data-id="'+esc(m.id)+'">Draft reply</button>'+
      source1204(m.webLink)+'</div></article>';
  }).join('')||'<div class="empty">No recent web leads.</div>');
};
X.leadDraft1204=async d=>{await newSignedReply(d.id, 'reply', '', ['Mail.ReadWrite']);toast('Draft saved in Outlook.');};

const wrapView1204=VD.wrap;
const wrapStamp1204=()=>data('wrapStamp',()=>g(spItem(ROOT+'/wrapup/wrapup.html')+'?$select=lastModifiedDateTime'),10);
VD.wrap=async tab=>{
  const [result,model,metadata]=await Promise.all([wrapView1204(tab),wrapModel().catch(()=>null),wrapStamp1204().catch(()=>null)]);
  const asOf=metadata?.lastModifiedDateTime;
  return (asOf?report1204(asOf,'SharePoint wrap-up'):model?.date?'<div class="s">'+esc(model.date)+'</div>':'')+result;
};
V.construction_reports=async()=>{
  const bundle=await cJobs(), rows=bundle.jobs.filter(j=>j.hrs!=null||j.hrsB!=null||j.report);
  return '<h2>Installer KPI reports</h2><div class="s">Job Board publish · '+esc(bundle.B?.__folder||'latest')+'</div>'+
    (rows.map(j=>'<details class="card fold"><summary>Open KPI report · '+esc(j.key+' '+j.name)+'</summary><div class="s">'+esc(j.status)+' · '+esc(j.crew||'')+'</div>'+
      tbl(['Measure','Actual / plan'],[['Hours',esc(j.hrs??'–')+' / '+esc(j.hrsB??'–')+' · '+p0(j.hrsPct)],['Cost',kmoney(j.cost)+' / '+kmoney(j.costB)],
        ['Margin',P0(j.mNow)+' / '+P0(j.mPlan)],['Field reports',esc(j.reps||'–')],['Target',esc(j.target||'–')]])+'</details>').join('')||'<div class="empty">No KPI reports in the published data.</div>');
};

const salesNeeds1204=V.sales_act;
TABS.sales=TABS.sales.filter(([key])=>key!=='bidboard');
const toolDefault = window.CC_TOOL_CATALOG;
let toolCatalog = toolDefault;
DYN.tools = () => toolCatalog.map(tool => [tool.id, tool.name]);
async function syncToolCatalog() {
  try {
    const shared = await spJSON(board('cc/tools/catalog.json'));
    if (!Array.isArray(shared) || !shared.length || new Set(shared.map(x => x.id)).size !== shared.length ||
        !shared.every(x => /^[a-z0-9]+$/.test(x.id) && typeof x.name === 'string')) return;
    toolCatalog = shared;
    for (const [id,name] of [['qr','QR Codes']]) if(!toolCatalog.some(t=>t.id===id))toolCatalog.push({id,name,page:'runtime'});
    if (cur.tab === 'tools') paintNav();
  } catch (_) { /* The checked-in catalog is available offline. */ }
}
const inlineToolKeys = {elec: 'electrical'};
V.sales_act=salesNeeds1204;
W.sales_act=()=>{};
VD.tools = async id => {
  const tool = toolCatalog.find(item => item.id === id);
  if (!tool) return '';
  const href = tool.ext || tool.full;
  const external = href && /^https:\/\//i.test(href) ? source1204(href, 'Open full page') : '';
  return '<div class="kpis">' + kpi((DYN.tools?.()||[]).length, 'Tools available') + '</div>' + `<h2>${esc(tool.name)}</h2><div class="acts">${external}${tool.chat ? '<button class="btn" data-x="go" data-tab="command" data-s="queue">Ask Claude</button>' : ''}</div>` +
    (tool.page ? `<div id="toolin" data-k=""><p id="toolstat" class="s" role="status">Loading…</p><div id="tooltabs" class="seg"></div><div id="native-tool"></div></div>` : '');
};
W.tools = () => mountNative17(sub());

const badgesOld1204=bgBadges;
let badgeMutationTimer10=0;
function badgeMutation10(){clearTimeout(badgeMutationTimer10);badgeMutationTimer10=setTimeout(()=>{for(const key of Object.keys(mem))delete mem[key];if(typeof bgBadges==='function')void bgBadges();},850);}
const graphRead10=g;
g=async function(path,opt={}){const result=await graphRead10(path,opt);if(opt.method&&opt.method!=='GET'){if(/\/me\/todo\//.test(path))delete mem.todoBoard1204;badgeMutation10();}return result;};
const graphWrite10=gw;
gw=async function(path,opt,scopes,what){const result=await graphWrite10(path,opt,scopes,what);badgeMutation10();return result;};
document.addEventListener('click',event=>{if(event.target.closest('[data-x],button.check'))badgeMutation10();},true);
$('#refresh').onclick=()=>{for(const key of Object.keys(mem))delete mem[key];render();void bgBadges();};
async function salesBadge1204(){
  const [bids,crm,follow,filing]=await Promise.all([L.bids().then(docsOf),dbLoad('proposal','crm',5).then(docsOf),
    L.followups().then(docsOf),dbLoad('proposal','filing',15).then(docsOf)]);
  const stats=sNums(bids), due=fuLists(follow,'Tom').due;
  const pending=crm.filter(x=>x.status==='pending');
  const ids=[...stats.tomDue.map(x=>'bid_'+x.id),...pending.map(x=>'crm_'+x.id),...due.map(x=>'fu_'+x.id),
    ...stats.follow.filter(x=>x.estimator==='Tom'&&!due.some(d=>d.bid_id===x.id)).map(x=>'fu_'+x.id),
    ...filing.filter(x=>/needs_review|needs_folder|failed/.test(x.status||'')).slice(0,8).map(x=>'fil_'+x.id)];
  BADGE.sales_act=ids.filter(id=>!isSunk(id)).length;
  BADGE.sales_crm=pending.length;
  BADGE.sales_followups=due.length;
}
async function constructionBadge1204(){
  const [jobs,permits]=await Promise.all([cJobs().then(x=>x.jobs).catch(()=>[]),cPermits()]);
  const active=permits.permits.filter(p=>p.open&&p.flags.length);
  BADGE.construction_permits=active.length;
  BADGE.construction_insp=permits.insp.filter(i=>/required|scheduled/.test(i.status||'')).length;
  const ids=[...active.map(p=>'pmt_'+p.id),...permits.insp.filter(i=>/required|scheduled/.test(i.status||'')).map(i=>'insp_'+i.id),
    ...jobs.filter(j=>j.flags.length).map(j=>'job_'+j.key)];
  BADGE.construction_act=ids.filter(id=>!isSunk(id)).length;
  const [lead, alerts]=await Promise.all([L.lead(),L.leadAlerts().catch(()=>null)]);
  for (const boardName of ['construction', 'service']) {
  BADGE[boardName+'_leadtime']=leadTimes.alertsFor(leadTimes.rowsFrom(lead, boardName),alerts||{}).filter(a=>a.severity==='red'||a.severity==='amber').length + leadTimes.reviewCount(leadTimes.rowsFrom(lead,boardName));
  }
}
bgBadges=async function(){
  await badgesOld1204();
  const results=await Promise.allSettled([
    workItems(false),workItems(true),L.incidents(),dbLoad('cc','incidents-decisions',2),review1204(),mPosts(),L.leads(),mRev(),L.site(),
    L.todoBoard1204(),salesBadge1204(),constructionBadge1204(),L.inboxFull(),L.queue(),L.mgmt(),savedReports9('timecard'),
    savedReports9('daily'),L.checkins().catch(()=>[]),dbLoad('cc','field-actions',2),pageItems1204('/me/mailFolders/drafts/messages?$top=100&$select=id'),
    L.qbo().catch(()=>null),L.plan().catch(()=>null),L.pl().catch(()=>null),dbLoad('proposal','crm',5),dbLoad('proposal','filing',15),L.bids().then(docsOf),L.followups().then(docsOf),
    dbLoad('content','ideas',10),dbLoad('content','questions',10),todayCounts1204(),wrapModel().catch(()=>null),dbLoad('cc','replyq',3)
  ]);
  const [work,personal,incidents,decisions,systems,posts,leads,reviews,site,todo,_sales,_construction,inbox,queue,mgmt,timecards,daily,checkins,fieldActions,drafts,qbo,plan,pl,crm,filing,bids,follow,ideas,questions,todayStats,wrap,replyq]=results.map(r=>r.status==='fulfilled'?r.value:null);
  if(work)BADGE.command_work=work.filter(w=>w.active&&w.s==='you'&&!w.sunk).length;
  if(personal)BADGE.command_personal=personal.filter(w=>w.active&&w.s==='you'&&!w.sunk).length;
  if(incidents&&decisions)BADGE.command_incidents=incidents.filter(i=>i.status==='needs-tom'&&!decisions.docs?.[i.id]?.choice).length;
  if(systems)BADGE.command_systems=docsOf(systems).filter(reviewWaiting1204).length;
  if(posts)BADGE.marketing_content=posts.filter(p=>(p.status==='needs channel'||p.status==='waiting on Meta token')||p.metaStatus==='failed'||(/^(new|pending)$/i.test(p.status||'')&&!isSunk('post_'+p.id))).length;
  if(leads)BADGE.marketing_leads=leads.filter(l=>!isSunk('lead_'+(l.internetMessageId||l.id))).length;
  if(reviews)BADGE.marketing_reviews=reviews.reviews.filter(r=>r.status==='proposed'&&!isSunk('rev_'+r.id)).length;
  if(site){const failures=siteFailures1204(mLatest(docsOf(site)));if(failures!==null)BADGE.marketing_site=failures;}
  if(todo)BADGE.command_todo=(todoGroup1204(todo)?.tasks||[]).filter(t=>{
    const due=due1204(t.dueDateTime?.dateTime);
    return t.status!=='completed'&&due&&due<todayYMD();
  }).length;
  if(inbox){
    BADGE.command_inbox=inbox.value.filter(m=>m.isRead===false).length;
    const byIm=new Map(docsOf(replyq||{}).filter(d=>d.imid).map(d=>[d.imid,d]));
    const groups=new Map();
    for(const m of inbox.value){const key=normSubj(m.subject)||('_'+(m.internetMessageId||m.id));const list=groups.get(key)||[];list.push(m);groups.set(key,list);}
    BADGE.command_email=[...groups.entries()].filter(([key,arr])=>{arr.sort((a,b)=>String(b.receivedDateTime).localeCompare(String(a.receivedDateTime)));const top=arr[0],d=byIm.get(top.internetMessageId)||{};const status=d.status||'new';return status!=='sent'&&!arr.slice(1).every(x=>(byIm.get(x.internetMessageId)||{}).status==='sent')&&!isSunk('m_'+key);}).length;
  }
  if(queue)BADGE.command_queue=docsOf(queue).filter(i=>/needs you|error/i.test(i.status||'')).length;
  if(mgmt){const open=mgmt.filter(x=>!/completed|duplicate|by design|won't fix/i.test(x.Status||'')&&/tom/i.test(String(x._who||x.AssignedTo||'')));BADGE.command_admin=open.length;}
  if(timecards){const reviewed=store.get('timecardReviewed10',{});BADGE.command_timecards=timecards.slice(0,12).filter(x=>!reviewed[x.id]).length;}
  if(daily&&checkins){const states=fieldActions?.docs||{},mail=checkins[0];BADGE.command_daily=mail?parseCheckins(mail).filter((x,i)=>x.flags.length&&states[String(mail.id||mail.receivedDateTime)+'-'+i]?.status!=='done').length:0;}
  if(drafts)BADGE.command_drafts=drafts.length;
  if(todayStats){const n=(todayStats.bids||0)+(todayStats.lateBids||0)+(todayStats.lateTodo||0)+(todayStats.lateFollow||0);BADGE.command_today=n;BADGE.__urgent_command_today=!!((todayStats.lateBids||0)+(todayStats.lateTodo||0)+(todayStats.lateFollow||0));}
  if(wrap)BADGE.wrap_myweek=wMine(wrap).filter(a=>!isSunk(wKey(a))).length;
  if(todo){const tasks=todoGroup1204(todo)?.tasks||[];BADGE.command_todo=tasks.filter(t=>t.status!=='completed'&&due1204(t.dueDateTime?.dateTime)&&due1204(t.dueDateTime.dateTime)<todayYMD()).length;}
  if(bids){const rows=Array.isArray(bids)?bids:docsOf(bids),open=rows.filter(openBid1204),today=todayYMD(),end=days1204(today,7),due=open.filter(b=>due1204(b.due)>=today&&due1204(b.due)<=end),late=open.filter(b=>due1204(b.due)&&due1204(b.due)<today);BADGE.sales_due=due.length+late.length;BADGE.__urgent_sales_due=late.length>0;BADGE.sales_hold=rows.filter(b=>bOpen(b)&&b.section==='on_hold'&&!isSunk('bid_'+b.id)).length;}
  if(follow)BADGE.sales_followups=fuLists(Array.isArray(follow)?follow:docsOf(follow),'Tom').due.length;
  if(crm)BADGE.sales_crm=docsOf(crm).filter(x=>x.status==='pending').length;
  if(filing)BADGE.sales_filing=docsOf(filing).filter(x=>/needs_review|needs_folder|failed/.test(x.status||'')).length;
  if(qbo){const ar=qbo.ar||{},ap=qbo.ap||{};BADGE.finance_ar=(ar.customers||[]).filter(x=>x.total>0&&x.over60>0).length;BADGE.finance_ap=(ap.vendors||[]).filter(x=>x.over30>0).length;
    let n=BADGE.finance_ar+BADGE.finance_ap+(ar.customers||[]).filter(x=>x.total < -1000).length;
    if(ar.total&&ar.over60/ar.total>.1)n++;
    if(pl?.periods?.mtd&&pl?.periods?.lm){const rev=plSum(pl.periods.mtd,'Income','Total'),prev=plSum(pl.periods.lm,'Income','Total'),dom=+todayYMD().slice(8),dim=new Date(+todayYMD().slice(0,4),+todayYMD().slice(5,7),0).getDate();if(prev&&rev/dom*dim/prev<.85)n++;}
    BADGE.finance_act=n+(plan?.getReady||[]).filter(x=>/tom/i.test(x[1])).length;BADGE.finance_plan=(plan?.getReady||[]).filter(x=>/tom/i.test(x[1])&&x[2]<todayYMD()).length;}
  if(ideas)BADGE.marketing_ideas=openIdeas(docsOf(ideas)).filter(x=>x.priority==='high'||x.status==='question').length;
  if(questions){const n=docsOf(questions).filter(x=>!x.status||/^(open|new)$/i.test(x.status)).length;BADGE.marketing_act=(BADGE.marketing_content||0)+(BADGE.marketing_leads||0)+(BADGE.marketing_reviews||0)+(BADGE.marketing_site||0)+(BADGE.marketing_ideas||0)+n;}
  if(checkins?.length){const states=fieldActions?.docs||{},mail=checkins[0];BADGE.construction_checkins=mail?parseCheckins(mail).filter((x,i)=>x.flags.length&&states[String(mail.id||mail.receivedDateTime)+'-'+i]?.status!=='done').length:0;}
  const per=await cPermits().catch(()=>null);if(per)BADGE.construction_permitdesk=per.permits.filter(p=>p.open&&p.flags.length).length;
  BADGE.tools_permits=BADGE.construction_permitdesk||0;
  BADGE.marketing_systems=docsOf(systems||{}).filter(reviewWaiting1204).length;
  paintNav();
};
const navPaint1204=paintNav;
paintNav=function(){
  navPaint1204();
  const inventoryTabs=Object.assign({},TABS,{tools:subsOf('tools')});
  const inventory=CCBadgeInventory.build(inventoryTabs);
  for(const button of document.querySelectorAll('#tabs button')){
    const tab=button.dataset.tab,entries=inventory.filter(x=>x.section===tab&&x.actionable);
    let sum=entries.reduce((n,x)=>n+(Number(BADGE[x.source])||0),0);
    let waits=entries.some(x=>Number(BADGE[x.source])>0&&BADGE['__urgent_'+x.source]!==false);
    if(tab==='wrap'&&WR.model){const action=WR.model.sections.find(x=>/ACTION LISTS/.test(x.name));for(const lane of action?.subs||[]){if(lane.name==='TOM'||/CREW/.test(lane.name)){const count=WR.model.actions.filter(a=>a.group===lane.name&&(lane.name==='TOM'||a.owner==='Tom')&&!isSunk(wKey(a))).length;sum+=count;waits=waits||count>0;}}}
    window.CCPresentation.badge(button,sum,waits);
    button.dataset.badgeSource=entries.length?'inventory':'informational';
    if (tab === cur.tab) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  for(const button of document.querySelectorAll('#sub button')){
    const item=inventory.find(x=>x.section===cur.tab&&x.key===button.dataset.s);
    let value=item?.actionable?(Number(BADGE[item.source])||0):0;
    let urgent=!!(item?.actionable&&value>0&&BADGE['__urgent_'+item.source]!==false);
    if(cur.tab==='wrap'&&/^al-/.test(button.dataset.s)){
      const group=WR.model?.sections.find(x=>/ACTION LISTS/.test(x.name))?.subs.find(x=>wGrpKey(x.name)===button.dataset.s)?.name;
      const tomLane=group==='TOM'||/CREW/.test(group||'');
      value=group&&tomLane?WR.model.actions.filter(a=>a.group===group&&(group==='TOM'||a.owner==='Tom')&&!isSunk(wKey(a))).length:0;
      urgent=value>0;
      button.dataset.badgeSource=tomLane?'wrap-actions':'informational';
    }
    window.CCPresentation.badge(button,value,urgent);
    if(!(cur.tab==='wrap'&&/^al-/.test(button.dataset.s)))button.dataset.badgeSource=item?.actionable?'inventory':'informational';
    if (button.dataset.s === sub()) button.setAttribute('aria-current','page');
  }
};
setInterval(()=>{if(!document.hidden&&(account||DEMO))void bgBadges();},120000);

let down1204=null, refreshing1204=false;
function pullBlocked1204(target){
  return !!target?.closest?.('input,select,textarea,iframe,aside,[role="dialog"],#sheet,#cc-lightbox')||
    [...document.querySelectorAll('#sheet:not([hidden]),#cc-lightbox:not([hidden]),#toolbox:not([hidden]),.drawer-panel18:not([hidden])')].some(node=>node.getClientRects().length);
}
window.addEventListener('touchstart',event=>{
  down1204=null;
  if(event.touches.length!==1||refreshing1204||window.scrollY>1||liveBusy()||pullBlocked1204(event.target))return;
  const {clientX,clientY}=event.touches[0];
  down1204={clientX,clientY};
},{passive:true});

window.addEventListener('touchmove',event=>{
  if(!down1204)return;
  if(event.touches.length!==1||window.scrollY>1||pullBlocked1204(event.target)){down1204=null;return;}
  const {clientX,clientY}=event.touches[0],dx=Math.abs(clientX-down1204.clientX),dy=clientY-down1204.clientY;
  if(dx>50||dy<0){down1204=null;return;}
  if(dy>10&&dy>dx&&event.cancelable)event.preventDefault();
},{passive:false});

window.addEventListener('touchcancel',()=>{down1204=null;},{passive:true});
window.addEventListener('touchend',async event=>{
  const start=down1204;down1204=null;
  if(start===null||refreshing1204||window.scrollY>1)return;
  const {clientX,clientY}=event.changedTouches[0];
  if(clientY-start.clientY<72||Math.abs(clientX-start.clientX)>50)return;
  refreshing1204=true;
  const refresh=$('#refresh');
  refresh.classList.add('spin');
  try{
    await refresh.onclick?.call(refresh,event);
    $('#stamp').textContent='Updated '+time(new Date());
  } finally {refreshing1204=false;refresh.classList.remove('spin');}
},{passive:true});


const arSource=()=>data('ar-latest',()=>spJSON(board('finance/ar-latest.json')),2);
const exactMoney1204=value=>Number.isFinite(value)?money(value,2):'Unavailable';
async function arTotal1204(){
  const [report,q]=await Promise.all([arSource().catch(()=>null),L.qbo().catch(()=>null)]);
  if(q?.source==='qbo-api'&&Number.isFinite(q.ar?.invoiceTotal))return {total:q.ar.invoiceTotal,invoiceTotal:q.ar.invoiceTotal,
    buckets:q.ar.buckets,over60:q.ar.over60,credits:q.ar.unappliedTotal,netBookTotal:q.ar.netBookTotal,
    agedGrandTotal:q.ar.agedGrandTotal,retainage:q.ar.retainage,checkNetBooks:q.ar.checkNetBooks,
    invoiceDetailTotal:q.ar.invoiceDetailTotal,customers:q.ar.customers,asOf:q.asOf,source:'QuickBooks live API'};
  if(!report)return null;
  const detail=report.detail;
  const latest=detail?.asOf&&(!report.summary?.asOf||detail.asOf>=report.summary.asOf)?detail:null;
  return {...latest,balance:report.balance||report.balanceReference,summary:report.summary};
}
function arTiles1204(ar) {
  return (kpi(exactMoney1204(ar?.invoiceTotal??ar?.total),'All unpaid invoices')+
    kpi(exactMoney1204(ar?.credits),'Unapplied payments/credits')+
    kpi(exactMoney1204(ar?.netBookTotal??ar?.summary?.total),'Net A/R (books)')+
    kpi(exactMoney1204(ar?.retainage??ar?.balance?.retainage),'Retainage'))
    .replace(/class="v"/g,'class="v" style="font-size:14px;white-space:nowrap;letter-spacing:-.04em"');
}
function arDetails1204(ar){
  const lines=[['Current','Current'],['1-30','1-30'],['31-60','31-60'],['61-90','61-90'],['91+','91+']];
  if(ar?.buckets?.Unbucketed!=null)lines.push(['Unbucketed','Unbucketed']);
  return (ar?.buckets?tbl(['Invoice age','Open invoice balance'],lines.map(([label,key])=>[label,esc(exactMoney1204(ar.buckets[key]))])):'')+
    (ar?.source==='QuickBooks live API'?'<div class="s">A/R account matches Aged Receivables: '+
      (ar.checkNetBooks?'yes':'<span style="color:var(--warn)">no — reconcile the Balance Sheet to Aged Receivables</span>')+
      ' · detail invoice rows '+esc(exactMoney1204(ar.invoiceDetailTotal??ar.total))+'</div>':'')+
    (ar?.asOf?'<div class="s">As of '+esc(dts(ar.asOf))+'</div>':'');
}
V.finance_ar=async()=>{
  const ar=await arTotal1204();
  return '<div class="kpis">'+arTiles1204(ar)+'</div>'+
    (ar?.asOf?report1204(ar.asOf,'QuickBooks A/R Aging Detail'):
      '<div class="empty">A current Aging Detail attachment is required to total unpaid invoices.</div>')+arDetails1204(ar);
};

const fieldDropManifests15=new Map();
async function fieldDropPhotos1204(report,mode='field'){
  const visitRelation=value=>{
    const aliases=[value?.visit_id,value?.visitId].filter(id=>typeof id==='string'&&id.trim());
    return {id:aliases[0],conflict:new Set(aliases).size>1};
  };
  const targetVisit=visitRelation(report);
  if(mode==='service'&&targetVisit.conflict)return [];
  // Prefer the report's exact exported URLs; no manifest round trip is needed.
  const direct=(report?.photos||[]).flatMap(photo=>{try{const relation=visitRelation(photo);if(mode==='service'&&(relation.conflict||(targetVisit.id&&relation.id&&targetVisit.id!==relation.id)))return [];const u=new URL(photo.webUrl||photo.url||photo.fullUrl);if(u.hostname!=='omnimechusa.sharepoint.com')return [];const path=decodeURIComponent(u.pathname).split('/Shared Documents/')[1];return path?[{name:photo.name||path.split('/').pop(),reportId:String(report.id),fullPath:path,thumbnailPath:path,fullUrl:'',webUrl:u.href,photoScope:mode==='service'&&targetVisit.id&&relation.id===targetVisit.id?'visit':'report'}]:[];}catch{return [];}});
  if(direct.length)return direct;

  const day=String(report?.date||'').slice(0,10), job=String(report?.job_no||report?.job||'').trim().toUpperCase();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!job)return [];
  if(!fieldDropManifests15.has(day))fieldDropManifests15.set(day,spJSON('Marketing/Social Media/BuildOps Photos/'+day+'/manifest.json','no-store').catch(error=>({photos:[],sourceFailure:error.message||'Photo export is unavailable'})));
  const manifest=await fieldDropManifests15.get(day), id=String(report?.id||'');
  const matched=(manifest?.photos||[]).flatMap(photo=>{
    const file=String(photo.file||'').split(/[\\/]/).pop(), f=file.match(/^(\d{4}-\d{2}-\d{2})_(\d+)_fr_(.+)_(\d{2})\.jpg$/i), s=file.match(/^(\d{4}-\d{2}-\d{2})_(SA\d+-\d+|\d+)_svc_(\d{2})\.jpg$/i);
    // Daily-drop names retain the first six characters of the full BuildOps report UUID.
    const photoVisit=visitRelation(photo);
    let photoScope='report';
    if(mode==='service'){
      if(photoVisit.conflict)return [];
      // A report record ID is not a visit ID. Compare only explicit source relations.
      if(targetVisit.id&&photoVisit.id){
        if(targetVisit.id!==photoVisit.id)return [];
        photoScope='visit';
      }else if(id&&typeof photo.reportId==='string'&&photo.reportId===id){
        photoScope='report';
      }else{
        if(!s||s[1]!==day||s[2]!==job)return [];
        photoScope='job-day';
      }
    }else if(!f||f[1]!==day||f[2]!==job||!id||!id.toLowerCase().startsWith(f[3].toLowerCase()))return [];
    const path='Marketing/Social Media/BuildOps Photos/'+day+'/'+file;
    return [{name:file,reportId:id,fullPath:path,thumbnailPath:path,fullUrl:'',webUrl:'',photoScope}];
  });
  if(manifest.sourceFailure)matched.sourceFailure='Marketing/Social Media/BuildOps Photos/'+day+'/manifest.json: '+manifest.sourceFailure+'; Omni field report media has not supplied a readable manifest.';return matched;
}
function fieldMedia1204(day, report, fallback, dropPhotos=null) {
  const texts=(day?.texts||[]).map(m=>'<div class="card"><div class="s">'+esc(m.sender)+' · '+esc(dts(m.time))+'</div><div class="p">'+esc(m.text)+'</div></div>');
  const candidates=[...(day?.photos||[]).filter(p=>p.reportId===String(report.id)),...(dropPhotos||[])],seen=new Set(),unique=candidates.filter(p=>{const key=p.fullPath||p.fullUrl||p.name;if(seen.has(key))return false;seen.add(key);return true;});
  const photos=unique.map(p=>
    '<button class="btn" data-x="fieldPhoto1204" data-path="'+esc(p.fullPath||'')+'" data-url="'+esc(p.fullUrl||'')+
    '" aria-label="Enlarge '+esc(p.name)+'">'+(p.thumbnailPath?'<img data-field-thumb="'+esc(p.thumbnailPath)+'" alt="'+esc(p.name)+
      '" style="display:block;height:80px;max-width:140px;object-fit:cover">':esc(p.name))+'</button>');
  return (texts.length?'<h3>Crew texts</h3>'+texts.join(''):'')+
    (photos.length?'<div class="seg" style="flex-wrap:nowrap;overflow:auto">'+photos.join('')+'</div>'+(unique.some(p=>p.photoScope==='job-day')?'<small class="source-age27">Job/day photos from the BuildOps photo export. This source does not identify an individual visit; these are not claimed to belong to this visit alone.</small>':''):(dropPhotos?.sourceFailure?'<small class="source-age27">BuildOps photo export / '+esc(report.date||'date unavailable')+': the report photo manifest could not be read. Existing exported reports remain available.</small><details class="reference27"><summary>Photo source details</summary>'+esc(dropPhotos.sourceFailure)+'</details>':fallback(report)||'<small>No photos exported for this report. Source: Omni field report media / '+esc(report.date||'date unavailable')+'.</small>'));
}
const fieldImages1204=new Map();
const fieldObserver1204=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue;
    fieldObserver1204.unobserve(target);
    const path=target.dataset.fieldThumb;
    if(!fieldImages1204.has(path))fieldImages1204.set(path,spBuf(path).then(b=>URL.createObjectURL(new Blob([b],{type:'image/jpeg'}))).catch(()=>null));
    fieldImages1204.get(path).then(url=>{if(url)target.src=url;else{target.hidden=true;target.parentElement.insertAdjacentHTML('beforeend','<small>Photo source unavailable: '+esc(path)+'. Last exported report retained; check Microsoft file permission or the PC photo export.</small>');}});
  }
});
W.construction_field=()=>view.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
X.fieldPhoto1204=async d=>{
  const buttons=[...view.querySelectorAll('[data-x="fieldPhoto1204"]')],selected=buttons.find(b=>b.dataset.path===d.path&&b.dataset.url===d.url)||buttons.find(b=>b.dataset.path===d.path);
  const group=selected?.closest('[data-report-key27],.card')||view,rows=[...group.querySelectorAll('[data-x="fieldPhoto1204"]')].map(b=>b.dataset);
  if(!rows.length)rows.push(d);
  const items=rows.map(r=>({alt:'Field report photo',...(r.path?{load:async()=>URL.createObjectURL(new Blob([await spBuf(r.path)]))}:{src:r.url})}));
  CCPhotoLightbox.openGroup(items,Math.max(0,rows.findIndex(r=>r.path===d.path&&r.url===d.url)));
};

const startApp33=()=>window.CCBoot33=boot().then(()=>{if(account||DEMO)void bgBadges();});if(document.readyState==='complete')startApp33();else document.addEventListener('DOMContentLoaded',startApp33,{once:true});

/* Timestamp the actual backing source named in each tab. Manual catalogs do not expire. */
const routeSources = {
  command: ['To Do snapshot', ROOT + '/assistant/todo-snapshot.json', 24],
  wrap: ['Wrap-up', ROOT + '/wrapup/wrapup.html', 24 * 8, true],
  construction: ['Permit data', C.paths.permits, 48],
  sales: ['Bid Board', board('proposal/bids.json'), 48],
  finance: ['A/R report', board('finance/ar-latest.json'), 48],
  marketing: ['Content queue', board('content/posts.json'), 48],
  tools: ['Tools catalog', board('cc/tools/catalog.json'), Infinity, true]
};
function showRouteSource(tab) {
  if (!window.CCFreshness || !routeSources[tab]) return;
  const [label, path, maxHours, fileTime] = routeSources[tab];
  let line = view.querySelector(':scope > .cc-route-source');
  if (!line) {
    line = document.createElement('div');
    line.className = 'cc-route-source cc-source-status';
    line.textContent = label + ' · Checking source';
    view.prepend(line);
  }
  const node = line;
  const probe = fileTime ? () => g(spItem(path) + '?$select=lastModifiedDateTime') : () => spJSON(path, 'no-store');
  data('routeSource.' + tab, probe, 2).catch(() => null).then(row => {
    if (!node.isConnected || cur.tab !== tab) return;
    const health = CCFreshness.describe(row?.asOf || row?.ranAt || row?.updatedAt || row?.updated || row?.lastModifiedDateTime,
      Date.now(), maxHours);
    node.dataset.ccFreshness = health.state;
    node.textContent = label + ' · ' + health.text;
    if (health.time) node.title = health.time;
  });
}

/* Shared actions for the installed desktop and phone. */
X.mgmtstatus9 = async d => {
  if (!/^\d+$/.test(d.id) || !['New','In progress','Blocked'].includes(d.status)) return;
  const site = await L.mgmtSite();
  await gw('/sites/' + site.id + '/lists/' + MGMT.list + '/items/' + d.id + '/fields',
    {method:'PATCH',body:{Status:d.status}}, ['Sites.ReadWrite.All'], 'Updating management status');
  delete mem.mgmt;
  toast('Status saved');
  render();
};

const timecardsBefore9 = V.command_timecards;
const reportFolder9 = ROOT.replace(/^\/+/,'') + '/boards/reports/files/';
async function savedReports9(kind) {
  const result = await dbLoad('reports','items',2);
  return docsOf(result).filter(row => row.kind === kind)
    .sort((a,b) => String(b.received).localeCompare(String(a.received)));
}
function reportCards9(rows, limit, reviewTimecards = false) {
  const reviewed=store.get('timecardReviewed10',{});
  return rows.slice(0,limit).map((row, index) => {
    const local = String(row.file || '').replace(/^\/+/,'');
    const href = /^https:\/\//i.test(String(row.webUrl)) ? row.webUrl : '';
    return '<details class="card fold"' + (index === 0 ? ' open' : '') + '><summary>' +
      esc(row.subject || row.kind) + '</summary><div class="s">' + esc(dts(row.received)) +
      (row.from ? ' · ' + esc(row.from) : '') + '</div>' +
      (row.text ? '<p class="p" style="white-space:pre-wrap">' + esc(row.text) + '</p>' : '') +
      '<div class="acts">' + (local.startsWith(reportFolder9) ?
        '<button class="btn" data-x="sheet9" data-path="' + esc(local) + '">Show sheet</button>' : '') +
      (href ? source1204(href,'Open file') : '') + (reviewTimecards?(reviewed[row.id]?'<span class="pill g">Reviewed</span>':'<button class="btn" data-x="timecardReview10" data-id="'+esc(row.id)+'">Mark reviewed</button>'):'') + '</div></details>';
  }).join('');
}
V.command_daily = async () => {
  const rows = await savedReports9('daily').catch(() => []);
  if (!rows.length) return V.construction_checkins();
  const received = rows.some(row => ymd(row.received) === todayYMD());
  return '<div class="kpis">' + kpi(received ? 'In' : 'Not yet','Today’s check-in',received ? 'good' : 'warn') +
    kpi(rows.length,'Saved check-ins') + '</div>' + reportCards9(rows,30);
};
V.command_timecards = async () => {
  const rows = await savedReports9('timecard').catch(() => []);
  return rows.length ? '<h2>Saved timecard exceptions</h2>' + reportCards9(rows,12,true) : timecardsBefore9();
};
X.timecardReview10=d=>{const state=store.get('timecardReviewed10',{});state[d.id]=new Date().toISOString();store.set('timecardReviewed10',state);badgeMutation10();render();};
X.sheet9 = async d => {
  const path = d.path;
  if (!path.startsWith(reportFolder9) || path.split('/').includes('..')) return;
  await loadXlsx();
  const book = XLSX.read(await spBuf(path), {type:'array'});
  const name = book.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(book.Sheets[name], {header:1,defval:'',raw:false});
  sheet('<h2>' + esc(name) + '</h2>' + (rows.length ? tbl(rows[0].map(esc),
    rows.slice(1,201).map(row => row.map(esc))) : '<p class="s">This sheet is empty.</p>'));
};

X.toolchat9 = async d => {
  const tool = toolCatalog.find(item => item.id === d.id);
  const input = document.getElementById('cc-tool-question');
  const value = input?.value.trim();
  if (!tool?.chat || !value) return toast('Enter the job or tool question first.');
  await qAdd('newchat','tool_' + tool.id + '_' + Date.now(),tool.name,tool.chat + value,{proj:'Proposal Engine'});
  input.value = '';
  go('command','queue');
};
const toolView9 = VD.tools;
VD.tools = async id => {
  const original = await toolView9(id);
  if (!toolCatalog.find(item => item.id === id)?.chat) return original;
  return original.replace('<button class="btn" data-x="go" data-tab="command" data-s="queue">Ask Claude</button>','') +
    '<div class="card"><label for="cc-tool-question">Job or tool question</label><textarea id="cc-tool-question" rows="2"></textarea>' +
    '<div class="acts"><button class="btn pri" data-x="toolchat9" data-id="' + esc(id) + '">Ask Claude</button></div></div>';
};
const scoreBefore9 = V.finance_score;
V.finance_score = async () => {
  const [markup,rows] = await Promise.all([scoreBefore9(),L.score()]);
  const trend = new Map();
  for (const row of rows) {
    if (row.part !== 'Total' || !row.period) continue;
    const record = trend.get(row.period) || {title:row.period_label || row.period,amount:0};
    record.amount += num(row.revenue);
    trend.set(row.period, record);
  }
  const values = [...trend.values()];
  if (values.length < 2) return markup;
  const max = Math.max(1,...values.map(x => x.amount));
  return markup + '<h2>Revenue by reported period</h2><div class="card"><div class="cc-score-spark" aria-hidden="true">' +
    values.map(x => '<span style="height:' + Math.max(0,Math.round(x.amount/max*100)) + '%"></span>').join('') +
    '</div>' + tbl(['Period','Revenue'], values.map(x => [esc(x.title),kmoney(x.amount)])) + '</div>';
};


const contentPhotoManifest9 = () => data('contentPhotos9', () => spJSON(board('content/photofiles.json')), 10);
const contentPhotoOpen9 = new Set();
function contentPhotoEditor9(post) {
  if (!['pending','new','approved'].includes(post.status) || post.scheduledIn) return '';
  const id = esc(post.id);
  if (!contentPhotoOpen9.has(post.id)) {
    return '<button class="btn" data-x="photoedit9" data-id="' + id + '">Photos and schedule</button>';
  }
  const selected = [...(Array.isArray(post.photos) ? post.photos : []),post.photo].filter(Boolean);
  return '<div class="card"><div class="form"><label>Date<input type="date" data-content-date value="' +
    esc(post.date || '') + '"></label><label>Time (Pacific)<input data-content-time placeholder="7:00 AM" value="' +
    esc(post.time || '') + '"></label><label>Photos<select multiple size="6" data-content-photos>' +
    contentPhotoFiles9.map(name => '<option' + (selected.includes(name) ? ' selected' : '') + '>' + esc(name) + '</option>').join('') +
    '</select></label></div><div class="acts"><button class="btn pri" data-x="photosave9" data-id="' + id +
    '">Save photos and schedule</button><button class="btn" data-x="photoedit9" data-id="' + id + '">Close</button></div></div>';
}
let contentPhotoFiles9 = [];
X.photoedit9 = async d => {
  if (contentPhotoOpen9.has(d.id)) contentPhotoOpen9.delete(d.id);
  else {
    const manifest = await contentPhotoManifest9();
    contentPhotoFiles9 = (Array.isArray(manifest.files)?manifest.files:Object.keys(manifest.files||{}).map(name=>name+'.jpg')).filter(name => typeof name === 'string' &&
      /^[\w.-]+\.(?:jpe?g|png|webp|gif)$/i.test(name)).sort();
    if (!contentPhotoFiles9.length) throw new Error('The approved photo library is unavailable.');
    contentPhotoOpen9.add(d.id);
  }
  render();
};
X.photosave9 = async (d, button) => {
  if (DEMO) throw new Error('Saving content requires a signed-in Microsoft account.');
  const form = button.closest('.card');
  const date = form.querySelector('[data-content-date]').value;
  const time = form.querySelector('[data-content-time]').value.trim();
  const photos = [...form.querySelector('[data-content-photos]').selectedOptions].map(option => option.value);
  if (time && !/^(?:[1-9]|1[0-2]):[0-5]\d [AP]M$/i.test(time)) return toast('Enter a Pacific time like 7:00 AM.');
  if (photos.some(name => !contentPhotoFiles9.includes(name))) return;
  await dbWrite('content','posts',(docs,now) => {
    const post = docs[d.id];
    if (!post || !['pending','new','approved'].includes(post.status) || post.scheduledIn) {
      throw new Error('This post has changed or is already scheduled. Refresh before editing.');
    }
    docs[d.id] = {...post,date,time,photos,photo:photos[0] || '',photoUrl:'',_at:now};
  });
  delete mem.posts;
  contentPhotoOpen9.delete(d.id);
  toast('Photos and schedule saved');
  render();
};
