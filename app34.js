/* Shared controls and navigation for the public shell and installed board. */
'use strict';
(() => {
  const fixed = {
    command: ['todo', 'today', 'email', 'work', 'personal'],
    construction: ['act', 'week', 'materials', 'visits', 'field'],
    service: ['act', 'dispatch', 'materials', 'reports'],
    sales: ['act', 'followups'],
    marketing: ['site', 'content', 'systems', 'ideas', 'reviews', 'leads'],
    permits: ['review', 'insp', 'permits'],
    bonus: ['commissions', 'review']
  };
  const previousSubs = subsOf;
  subsOf = function (area) {
    const rows = previousSubs(area);
    const first = fixed[area] || [];
    const rank = key => first.includes(key) ? first.indexOf(key) : first.length;
    const notice = key => Number(BADGE[area + '_' + key]) || 0;
    return [...rows].sort(([a], [b]) => rank(a) - rank(b) || Number(notice(b)>0) - Number(notice(a)>0));
  };

  function decorate() {
    const root = view.querySelector(':scope > .drawer-shell18 > .drawer-main18') || view;


    for (const row of root.querySelectorAll('.card :is(.s,.p), .card > p')) {
      if (!row.children.length && /^no work recorded\.?$/i.test(row.textContent.trim())) row.hidden = true;
    }
    for (const heading of root.querySelectorAll('h2,h3,.t,summary,[data-job-number]')) {
      const first = heading.firstChild;
      if (first?.nodeType !== Node.TEXT_NODE) continue;
      const match = first.data.match(/^(?:Job\s+)?#\s*(?:SA[- ]?)?\d{4,9}\b/i);
      if (!match) continue;
      const number = document.createElement('span');
      number.className = 'job-number34';
      number.textContent = match[0];
      first.deleteData(0, match[0].length);
      heading.prepend(number);
    }
    for (const button of root.querySelectorAll('[data-x="error24"][data-action="fix"], [data-x="system24"][data-action="fix"], [data-x="rqdraft"]')) {
      if (!/^fix it$/i.test(button.textContent.trim())) continue;
      button.dataset.fix34 = '';
      const card = button.closest('.card');
      if (card && !card.classList.contains('fix-card34') && !card.parentElement.closest('.card, table')) {
        card.classList.add('fix-card34');
        card.parentElement.insertBefore(card, card.parentElement.querySelector(':scope > .card') || card);
      }
    }
  }

  const previousRender = render;
  render = async function (...args) {
    await previousRender.apply(this, args);
    decorate();
  };
})();

/* Command aggregates the existing role-scoped action sources. */
(() => {
  const readCleared=async()=>structuredClone((await dbLoad('cc','command-cleared',0)).docs);
  X.commandClear=async d=>{
    const saved=await readCleared();
    saved[d.key]={title:d.title,date:commandDay(),reason:'Cleared here',undo:d.undo==='yes'};
    await dbUpdate('cc','command-cleared',d.key,saved[d.key]);await render();
  };
  X.commandTask=async d=>{
    if(!CCProfiles.owner())return;
    const list=await mainList(),id=d.id;
    if(d.action==='date'){
      const date=document.getElementById('date-'+id).value;
      if(!date)return toast('Pick a date');
      return taskDate(list.id,id,date);
    }
    if(d.action==='done'){
      await g('/me/todo/lists/'+list.id+'/tasks/'+id,{method:'PATCH',body:{status:'completed'}});
      delete mem['tasks.'+list.id];
      const saved=await readCleared();saved[id]={title:d.title,date:commandDay(),reason:'Done',task:true,list:list.id};
      await dbUpdate('cc','command-cleared',id,saved[id]);
    }else if(d.action==='undo'){
      const saved=await readCleared();
      await g('/me/todo/lists/'+saved[id].list+'/tasks/'+id,{method:'PATCH',body:{status:'notStarted'}});
      delete mem['tasks.'+saved[id].list];saved[id].undo=true;await dbUpdate('cc','command-cleared',id,saved[id]);
    }else if(d.action==='move'){
      await dbUpdate('parking','items','task-'+id,{title:d.title,text:d.title,lane:'idea',kind:'business',createdAt:new Date().toISOString(),by:CCProfiles.email});
      await X.commandClear({key:id,title:d.title});return;
    }else{
      const path=ROOT+'/assistant/todo-kinds.json';
      const file=await spJSON(path,'no-store').catch(e=>{if(!missing(e))throw e;return {tasks:[]};});
      let row=file.tasks.find(t=>t.taskId===id);
      if(!row){row={taskId:id,title:d.title};file.tasks.push(row);}
      Object.assign(row,{kind:d.action,setBy:CCTeams21.ownerProfile(CCProfiles.email).name.split(' ')[0]});
      await gw(spItem(path)+'/content',{method:'PUT',body:JSON.stringify(file)},WRITE_SCOPES,'Saving');
      delete mem['command.source.todo-kinds'];
    }
    await render();
  };
  function taskCard(row){
    const id=esc(row.id),title=esc(row.title);
    const action=(key,label)=>'<button class="btn" data-x="commandTask" data-id="'+id+'" data-title="'+title+'" data-action="'+key+'">'+label+'</button>';
    const change='<label><input aria-label="Pick a date" type="date" id="date-'+id+'" value="'+esc(row.due)+'"></label>'+action('date','Set date');
    const e=row.evidence;
    return '<article class="card" data-command-task="'+id+'"><b>'+title+'</b>'+(e?CCUI.bubbles([{text:'You emailed '+e.contact+' '+CCUI.shortDate(e.localDate)}]):'')+'<div class="acts">'+
      CCUI.bubbles([{text:'since '+commandMD(row.original||row.created||commandDay()),tone:'plain'},CCUI.dueFact(row.due)],true)+action('done','Done')+(row.idea?action('do','Make it a to-do')+action('move','Move to Ideas'):change+action('idea','This is an idea'))+'</div></article>';
  }
  const renderToday=V.command_today;
  V.command_today=async function () {
    const identity=CCProfiles.epoch;
    const [html,messages,runner,formsState,repairs,lateInvoices,dailySales]=await Promise.all([renderToday(),CCProfiles.owner()?L.checkins().catch(()=>[]):[],
      CCProfiles.owner()?boardRead18('infrastructure/jobboard-login.json').catch(()=>null):null,
      CCProfiles.owner()?boardRead18('forms/pull-status.json').catch(()=>null):null,
      CCProfiles.owner()?dbLoad('cc','repair-results',0).catch(()=>null):null,
      CCProfiles.owner()?window.overdueInvoices34?.().catch(()=>[]):[],
      CCProfiles.allowedTab('sales')?window.CCDailySales52?.load().catch(()=>null):null]);
    CCProfiles.stable(identity);
    const doc=new DOMParser().parseFromString(html,'text/html');
    const previous=doc.querySelector('.dashboard24');
    if (!previous) return html;
    const now=Date.now();
    const checkins=messages.filter(m=>Date.parse(m.receivedDateTime)>now-3*86400000)
      .flatMap(m=>parseCheckins(m).map(r=>String(r.title||'')).filter(Boolean));
    const panels=new Map(main18.filter(tab=>CCProfiles.allowedTab(tab)).map(tab=>[tab,[]]));
    const seen=new Set();
    const owner=CCProfiles.owner(),today=commandDay(),tomCalls55=window.CCDailySales52?.callBoard()||false;
    const saved=owner?(await dbLoad('cc','command-cleared',0).catch(()=>null))?.docs||{}:{};
    CCProfiles.stable(identity);
    const auto={},ideas=[],plate=[];
    const clear=(key,title,text)=>{
      if(saved[key]?.undo)return false;
      const event=commandEvent(text,today);
      if(event&&event<today)auto[key]={title,date:days1204(event,1),reason:'Event passed '+commandMD(event)};
      return !!(auto[key]||saved[key]);
    };
    if(owner){
      const tasks=JSON.parse(previous.dataset.tasks||'[]');
      const rank=x=>!x.original?3:x.original===today?0:x.original<today?1:2;
      tasks.sort((a,b)=>rank(a)-rank(b)||(rank(a)===1?b.original.localeCompare(a.original):a.original.localeCompare(b.original)));
      for(const task of tasks){
        if(clear(task.id,task.title,task.title)||!task.idea&&(!task.due||task.due>today))continue;
        (task.idea?ideas:plate).push(taskCard(task));
      }
      if(plate.length)plate[0]='<h3>On my plate</h3>'+plate[0];
      panels.get('command')?.push(...plate);
    }
    const firstSeen=store.get('commandSeen46',{}),current={};
    const decorate=(key,title,source,when,html)=>{
      let hash=0;
      for(const ch of CCProfiles.cacheKey+'|'+key)hash=(Math.imul(31,hash)+ch.charCodeAt(0))>>>0;
      current[hash]=firstSeen[hash]||today;
      const date=/^\d{4}-\d\d-\d\d/.test(when||'')?when.slice(0,10):'';
      const link=new DOMParser().parseFromString(html,'text/html').body.firstElementChild;
      const reason=link.querySelector('small')?.textContent||'';
      const dateMatch=reason.match(/\b(\d{4}-\d{2}-\d{2})\b|\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/);
      const due=link.dataset.due||dateMatch?.[1]||(dateMatch?(dateMatch[4]?.padStart(4,'20')||today.slice(0,4))+'-'+dateMatch[2].padStart(2,'0')+'-'+dateMatch[3].padStart(2,'0'):/due today/i.test(reason)?today:'');
      const reasonText=reason.replace(dateMatch?.[0]||'','').replace(/\b(?:mon|tue|wed|thu|fri|sat|sun|overdue|due today|due)\b/ig,'').trim();
      link.querySelectorAll('small').forEach(n=>n.remove());
      link.classList.remove('card','btn');
      link.classList.add('needs-title');
      const facts=[{text:reasonText,tone:/late|failed|overdue/i.test(reason)?'bad':'amber'},CCUI.dueFact(due),{text:source},{text:date?'since '+commandMD(date):'first seen '+commandMD(current[hash]),tone:'plain'}];
      return '<article class="card">'+link.outerHTML+'<div class="acts">'+CCUI.bubbles(facts,true)+
        '<button class="btn" data-x="commandClear" data-key="'+esc(key)+'" data-title="'+esc(title)+'">Clear</button></div></article>';
    };
    const bidNames55=new Set();
    const countRows=(tab, rows)=>{
      for(const row of rows) {
        const due55=row.dataset.due||(row.querySelector('small')?.textContent||'').match(/\b20\d\d-\d\d-\d\d\b/)?.[0];
        if(tab==='sales'&&due55){const name=(row.querySelector('b')?.textContent||row.textContent).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');const key=name+'|'+due55;if(bidNames55.has(key))continue;bidNames55.add(key);}
        if(tomCalls55&&tab==='sales'&&row.dataset.s==='followups'&&dailySales&&window.CCDailySales52.covered(dailySales.model).has(row.dataset.ref))continue;
        if(owner){
          const s=row.dataset.s,reason=row.querySelector('small')?.textContent||'',text=row.textContent;
          const due=row.dataset.due||reason.match(/\b20\d\d-\d\d-\d\d\b/)?.[0];
          const state=repairs?.docs?.[row.dataset.ref];
          const approval=/\b(?:needs? (?:your |tom.s )?(?:approval|ok)|approve|approval required|waiting for tom)\b/i.test(text)&&!/\b(?:approved|already approved|no approval)\b/i.test(text);
          const include=tab==='command'&&s==='incidents'&&!['Running','Fixed'].includes(state?.status)||
            tab==='sales'&&(s==='due'&&due&&due<=days1204(today,3)&&due>=today||s==='followups'&&due&&due<=today)||
            tab==='permits'&&/failed|needs? (?:login|payment)|pay (?:fee|permit)|login required/i.test(text)||
            s==='act'&&approval;
          if(!include)continue;
        }
        const key=tab+'|'+(row.dataset.ref?row.dataset.s+'|'+row.dataset.ref:row.textContent.trim());
        if (!seen.has(key)) {
          seen.add(key);
          if(owner&&tab==='command'&&row.dataset.s==='todo')continue;
          const title=row.querySelector('b')?.textContent||row.textContent;
          const id=tab+'|'+row.dataset.s+'|'+(row.dataset.ref||title);
          if(owner&&clear(id,title,row.dataset.event||title))continue;
          const source=row.dataset.s==='email'?'Email':tab==='sales'?'Bid Board':row.closest('.band24-calendar')?'Calendar':['construction','service'].includes(tab)?'BuildOps':names18[tab]||tab;
          panels.get(tab)?.push(owner?decorate(id,title,source,row.dataset.created,row.outerHTML):row.outerHTML);
        }
      }
    };
    for(const row of previous.querySelectorAll('[data-x="openItem24"]')) {
      if(row.dataset.s==='checkins'&&!checkins.some(title=>row.textContent.trim().startsWith(title)))continue;
      countRows(row.dataset.tab,[row]);
    }
    if(owner)for(const invoice of lateInvoices||[]){
      const id='finance|collections|'+invoice.id;
      if(clear(id,invoice.title,''))continue;
      const link='<button data-x="openItem24" data-tab="finance" data-s="collections" data-ref="'+esc(invoice.id)+'" data-due="'+esc(invoice.due)+'"><b>'+esc(invoice.title)+'</b><small>Over 60 days late</small></button>';
      panels.get('finance')?.push(decorate(id,invoice.title,'Collections',null,link));
    }
    if(!CCProfiles.owner())countRows('command',previous.querySelectorAll('.dashboard-scroll24 > :is(article,button,a)'));
    if((formsState?.reason==='BuildOps is signed out'||!formsState&&runner?.state==='signed-out')&&!clear('runner','Job Board needs BuildOps sign-in',''))panels.get('construction')?.unshift(decorate('runner','Job Board needs BuildOps sign-in','BuildOps',formsState?.at||runner?.asOf,
      '<article class="card" data-runner-login><h3>Job Board needs BuildOps sign-in</h3><p>Run in PowerShell</p><code>py &quot;$env:LOCALAPPDATA\\OmniJobBoard\\runner.py&quot; --login</code></article>'));
    if(owner&&window.CCPermits56){
      try{const {insp}=await CCPermits56.model();for(const i of insp.filter(i=>CCPermits56.rank(i)===0)){
        const id='inspection56-'+i.id;
        panels.get('permits')?.unshift('<article class="card bad"><h3>Failed inspection</h3><p>'+esc([i.project,i.permitNumber,i.type,i.date,i.notes||i.reason].filter(Boolean).join(' · '))+'</p><button class="btn" data-x="go" data-tab="permits" data-s="insp">Open inspections</button></article>');
      }}catch(e){panels.get('permits')?.push('<p>Inspection check unavailable: '+esc(e.message)+'</p>');}
    }
    if(owner&&window.CCHR56){
      try{const file=await CCHR56.read('licenses');const licenses=file.value.records||[];
        const due=licenses.filter(r=>r.expires&&r.expires<=days1204(today,60)).sort((a,b)=>a.expires.localeCompare(b.expires))[0];
        if(due)panels.get('hr')?.unshift('<article class="card '+(due.expires<today?'bad':'flag')+'"><h3>License or certification due</h3><p>'+esc([due.person,due.license,due.expires].join(' · '))+'</p><button class="btn" data-x="go" data-tab="hr" data-s="licenses">Open licenses</button></article>');
      }catch{}
    }
    const callsPanel=tomCalls55?await window.CCDailySales52?.panel(dailySales)||'':'';
    CCProfiles.stable(identity);
    const inventory=[];
    for(const [tab,rows] of panels) {
      const name=names18[tab]||tab;
      const existing=new Set([...previous.querySelectorAll('[data-x="openItem24"][data-tab="'+tab+'"]')].map(n=>n.dataset.s));
      for(const [key,label] of subsOf(tab)) {
        if (['act','today','checkins'].includes(key) || existing.has(key)) continue;
        const count=Number(BADGE[tab+'_'+key]);
        if(owner)continue;
        if(count>0){
          const id=tab+'|group|'+key;
          if(owner&&clear(id,label,label))continue;
          const html='<button class="btn" data-x="go" data-tab="'+esc(tab)+'" data-s="'+esc(key)+'">'+esc(label)+' ('+count+')</button>';rows.push(owner?decorate(id,label,name,null,html):html);
        }
      }
      inventory.push({tab,name,rows});
    }
    if(owner)store.set('commandSeen46',current);
    const cleared=Object.entries({...auto,...saved}).filter(([,x])=>!x.undo&&x.date>=days1204(today,-6)&&x.date<=today);
    const fold=(label,rows)=>'<details><summary>'+label+' ('+rows.length+')</summary>'+rows.join('')+'</details>';
    const tail=owner?fold('Ideas',ideas)+fold('Cleared',cleared.map(([key,x])=>'<p>'+esc(x.title)+' · '+esc(x.reason)+
      ' <button class="btn" data-x="'+(x.task?'commandTask':'commandClear')+'" data-action="undo" data-undo="yes" data-key="'+esc(key)+'" data-id="'+esc(key)+'">Undo</button></p>')):'';
    if(owner)CCCommandCounts(plate.length,inventory.reduce((n,x)=>n+x.rows.length,0)+(callsPanel?(dailySales?.model.counts.calls||0)+(dailySales?.model.counts.emails||0):0),inventory.flatMap(x=>x.rows).filter(html=>html.includes('data-s="email"')).length);
    const summary='<div class="needs-summary34" aria-label="Needs You by board">'+inventory.map(({tab,name,rows})=>
      '<a class="btn" href="#needs34-'+esc(tab)+'">'+esc(name)+' <b>'+rows.length+'</b></a>').join('')+'</div>';
    const boxes='<div class="dashboard24 needs-board34">'+callsPanel+inventory.map(({tab,name,rows})=>
      '<section class="dashboard-box24" id="needs34-'+esc(tab)+'"><h2>'+esc(name)+'</h2><div class="dashboard-scroll24">'+(rows.join('')||'<p>No items awaiting you.</p>')+'</div></section>').join('')+'</div>';
    const errors=previous.querySelector('.band24-source-errors')?.outerHTML||'';
    previous.insertAdjacentHTML('beforebegin',summary+boxes+errors+tail);
    previous.remove();
    return doc.body.innerHTML;
  };
})();

/* Dispatch and warranty share one ordering policy across departments. */
function lastWarrantyDate34(row) {
  return Math.max(0,...[row.date,row.completedAt,row.closedAt,...(row.visits||[]).map(v=>v.date)]
    .map(value=>Date.parse(value)).filter(Number.isFinite));
}
function warrantyNewest34(a,b) { return lastWarrantyDate34(b)-lastWarrantyDate34(a); }
(() => {
  function dispatchCard(visit) {
    visitCard21(visit);
    const severity=visit.on_hold?'bad':visit.delayed?'warn':'';
    return '<article class="card '+severity+'"><h3><span class="job-number34">'+
      esc(visit.job_number?'#'+visit.job_number:'')+'</span> '+esc(CCRestore27.visitLabel(visit))+'</h3>'+
      '<div class="dispatch-facts34"><span>'+esc(visitWhen21(visit.scheduled_local))+'</span><span>'+esc(visit.status||'Scheduled')+'</span></div>'+
      (visit.description?'<p>'+esc(visit.description)+'</p>':'')+
      (visit.hold_reason||visit.delay_reason?'<p><b>Readiness</b> '+esc(visit.hold_reason||visit.delay_reason)+'</p>':'')+
      '<button class="btn" data-x="visit27" data-id="'+esc(visit.id)+'">Open visit</button></article>';
  }
  function area(title, rows, empty) {
    return '<section class="section31"><h2>'+title+'</h2><div class="card-grid31">'+
      (rows.map(dispatchCard).join('')||'<p>'+empty+'</p>')+'</div></section>';
  }
  async function dispatch(family) {
    const [feed,lead]=await Promise.all([opsRead21('dispatch/week.json'),L.lead().catch(()=>null)]);
    const dayOf=v=>String(v.scheduled_local||'').slice(0,10);
    const today=todayYMD(),day=new Date(today+'T12:00:00Z').getUTCDay();
    const offset=(day+6)%7;
    const shift=(date,days)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
    const start=shift(today,-offset),nextStart=shift(start,7),nextEnd=shift(start,13);
    const rolled=day===5;
    const first=rolled?nextStart:start,last=rolled?nextEnd:shift(start,6);
    const visits=[...(feed.visits||[]),...(feed.nextVisits||[])].filter(v=>CCOperations21.inFamily(v.department,family)&&dayOf(v))
      .sort((a,b)=>String(a.scheduled_local).localeCompare(String(b.scheduled_local)));
    const active=visits.filter(v=>!/^\s*(?:completed|complete|closed|cancelled|canceled|resolved)\s*$/i.test(v.status||''));
    const needs=lead?leadTimes.rowsFrom(lead,family.toLowerCase()).filter(r=>!CCRestore27.leadClosed(r)&&r.neededBy&&r.neededBy<=last):[];
    const materials='<section class="section31"><h2>Needed this week</h2><div class="card-grid31">'+
      (needs.map(row=>'<article class="card warn"><h3>'+esc(row.job||'Unassigned')+'</h3><p>'+esc(row.item||'')+'</p><p>'+
       esc(row.neededBy)+' · '+esc(row.status||'')+'</p><button class="btn" data-x="go" data-tab="'+family.toLowerCase()+
       '" data-s="materials">Open Materials</button></article>').join('')||(lead?'<p>No open material needs are dated in this range.</p>':'<p>Materials source unavailable.</p>'))+'</div></section>';
    return CCService31.freshness('dispatch/week.json',feed)+
      area('Today',visits.filter(v=>dayOf(v)===today),'No visits were scheduled for today in this department.')+
      area(rolled?'Next week':'This week',visits.filter(v=>dayOf(v)>=first&&dayOf(v)<=last),'No visits were scheduled in this range.')+
      materials+area('Site readiness',active.filter(v=>dayOf(v)>=nextStart&&dayOf(v)<=nextEnd&&(v.on_hold||v.delayed)),'No holds or delays for next week.')+
      area('Coming up',active.filter(v=>dayOf(v)>=nextStart&&dayOf(v)<=nextEnd),'No visits are scheduled for next week.');
  }
  V.construction_week=()=>dispatch('Construction');
  V.service_dispatch=()=>dispatch('Service');
  const kpis=V.construction_kpis;
  V.construction_kpis=async function () {
    const doc=new DOMParser().parseFromString(await kpis(),'text/html');
    for(const heading of doc.querySelectorAll('h2,h3,summary')) {
      if(!/^construction,?\s+all jobs$/i.test(heading.textContent.trim()))continue;
      const group=heading.closest('details,section');
      if(group)group.remove();
      else heading.remove();
    }
    return doc.body.innerHTML;
  };
})();

/* Keep the original Sales controls and organize their homes into two columns. */
(() => {
  const original=CCSales31.old;
  const constructionPages=V.sales_construction;
  const section=(title,body)=>'<section class="section31"><h2>'+title+'</h2>'+body+'</section>';
  const deferred=(title,key)=>'<details class="section31" data-sales-detail34="'+key+'"><summary>'+title+'</summary><div role="status">Loading…</div></details>';
  const layout=(a,b)=>'<div class="two31 sales-columns34"><div>'+a+'</div><div>'+b+'</div></div>';
  const strip=html=>CCService31.noLeads(html);
  const empty=message=>'<p>'+esc(message)+'</p>';
  function simple(rows,category){
    return [...rows].sort((a,b)=>String(b.sent_date||b.sentDate||b.date||'').localeCompare(String(a.sent_date||a.sentDate||a.date||''))).map(row=>{
      const name=row.job||row.jobName||row.customerPropertyName||row.name||row.quoteNumber||row.no||category;
      const number=row.jobNumber||row.job_no||row.quoteNumber||row.quote_no||row.no;
      const detail=row.description||row.issueDescription||row.summary;
      return '<article class="card"><h3>'+(number?'<span class="job-number34">'+esc('#'+number)+'</span> ':'')+
        esc(name)+'</h3>'+CCUI.headerFacts({date:row.sent_date||row.sentDate||row.date,person:row.estimator||row.author,customer:row.customerName,department:row.department})+fact18('Status',String(row.status||row.internalApprovalStatus||'').replace(/SentToCustomer/gi,'Sent to customer'))+
        fact18('Sent',row.sent_date||row.sentDate)+fact18('Origin',row.source)+
        (detail?'<p>'+esc(detail)+'</p>':'')+source1204(row.webUrl||row.url||row.thread,'Open record')+'</article>';
    }).join('')||empty('No matches.');
  }

  const views={
    due:original.sales_due,
    mightbid:original.sales_mightbid,
    submitted:original.sales_submitted,
    hold:original.sales_hold,
    jobs:original.service_jobs,
    agreements:original.service_agreements,
    approvals:original.service_quotes
  };
  document.addEventListener('toggle',event=>{
    const details=event.target, key=details.dataset?.salesDetail34, load=views[key];
    if(!details.open||!load||details.dataset.loading34)return;
    details.dataset.loading34='true';
    const epoch=CCProfiles.epoch;
    const host=details.querySelector('div[role="status"]');
    Promise.resolve().then(load).then(html=>{
      if(epoch===CCProfiles.epoch&&details.isConnected){
        host.innerHTML=strip(html);
        CCPresentation31.polish(host);
        if(!CCSales31.canEdit())for(const control of host.querySelectorAll('button[data-x]')) {
          if(!['go','salesDetail24','fucopy'].includes(control.dataset.x))control.disabled=true;
        }
        for(const name of key==='jobs'||key==='agreements'||key==='approvals'?['service_'+({approvals:'quotes'}[key]||key)]:['sales_'+key])W[name]?.();
      }
    }).catch(error=>{
      if (epoch===CCProfiles.epoch&&details.isConnected) {
        host.innerHTML=err(error);
        details.dataset.loading34='';
      }
    });
  },true);

  V.sales_construction=constructionPages;
  V.sales_service=async()=>{
    const [quoteFeed,agreementFeed,followupFeed,pipelineFeed]=await Promise.all([
      boardRead18('maint/quotes.json'),boardRead18('maint/agreements.json'),L.followups(),
      boardRead18('maint/agreement-pipeline34.json').catch(()=>null)
    ]);
    const quotes=CCMaint.docs(quoteFeed);
    const agreements=CCMaint.docs(agreementFeed);
    const keyFor=r=>String(r.job||r.jobName||r.name||r.customerPropertyName||r.id||'')
      .toLowerCase().replace(/\b(?:maintenance|membership|agreement|service|contract)\b/g,'').replace(/\W/g,'');
    const unique=rows=>{const seen=new Set();return rows.filter(row=>{
      const key=keyFor(row);
      if(!key)return true;
      if(seen.has(key))return false;
      seen.add(key);return true;
    });};
    const pipeline=unique(CCMaint.docs(pipelineFeed||{}).filter(row=>!(/draft/i.test(row.status)&&
      /\b(copy|template|untitled)\b/i.test(row.name))).sort((a,b)=>Number(a.pipeline==='bidding')-Number(b.pipeline==='bidding')));
    const folders=Object.values(pipelineFeed?.folders||{});
    const staged=key=>pipeline.filter(row=>row.pipeline===key);
    const customerCards=items=>items.map(row=>'<article class="card"'+(row.followup||row.unsentReview?' data-tone35="amber"':'')+
      '><h3>'+esc(row.name)+'</h3><span class="pill">'+esc(row.status)+'</span>'+
      (row.followup?'<span class="pill">Follow up</span>':row.unsentReview?'<span class="pill">Check whether sent</span>':'')+
      (row.sentDate?fact18('Last sent',dts(row.sentDate)):'')+(row.viewedDate?fact18('Viewed',dts(row.viewedDate)):'')+
      (row.completedDate?fact18('Signed',dts(row.completedDate)):'')+
      (row.declinedDate?fact18('Declined',dts(row.declinedDate)):'')+
      (row.sentDate?fact18('Days since sent',row.daysSince):'')+'</article>').join('');
    const pending=CCSalesPolicy31.rows(followupFeed).filter(row=>/^(?:service|maintenance|agreement)$/i.test(row.kind||''));
    const agreementRows=pending.filter(row=>row.agreementId||row.serviceAgreementId||
      /agreement/i.test([row.kind,row.job,row.summary].filter(Boolean).join(' ')));
    const sent=row=>Boolean(row.sent_date||row.sentDate)||/sent|submitted/i.test(row.status||'');
    const won=row=>/sold|won|approved|accepted|complete/i.test(row.status||'');
    const lost=row=>/lost|cancel|declin|reject|expired/i.test(row.status||'');
    const follow=rows=>rows.filter(row=>sent(row)&&!won(row)&&!lost(row));
    const quoteFollow=follow(quotes).map(q=>({...q,sentDate:quoteDate18(q)}));
    const folderFollow=folders.filter(row=>row.followup);
    const agreementFollow=unique([...follow(agreementRows),...staged('submitted')]).filter(row=>!folderFollow.some(f=>keyFor(f)===keyFor(row))&&
      !pipeline.some(p=>keyFor(p)===keyFor(row)&&['sold','lost'].includes(p.pipeline)));
    const submitted=new Set([...agreementFollow,...folderFollow,...staged('submitted')].map(keyFor));
    const bidding=unique([...agreementRows.filter(r=>!sent(r)&&!won(r)&&!lost(r)),...staged('bidding')])
      .filter(r=>!submitted.has(keyFor(r))&&!folders.some(f=>keyFor(f)===keyFor(r)));
    const fromPending=rows=>rows.map(row=>row.draft||row.contact?fuCard(row,row.estimator):simple([row],'Maintenance agreement')).join('');
    const byStage=stage=>customerCards(folders.filter(row=>row.pipeline===stage&&(stage!=='bidding'||!submitted.has(keyFor(row)))));
    const totals39=CCUI.Stats([CCUI.StatTile(quoteFollow.length,'Quote follow-ups'),CCUI.StatTile((folderFollow.length+agreementFollow.length),'Agreement follow-ups'),CCUI.StatTile(quotes.filter(row=>!sent(row)&&!won(row)&&!lost(row)).length,'Active quotes')].join(''));
    const selected=store.get('salesServicePage55','followups');
    let content;
    if(selected==='active')content=section('Active bidding jobs',simple(quotes.filter(row=>!sent(row)&&!won(row)&&!lost(row)),'Service quote'))+section('Active bidding agreements',simple(bidding,'Service agreement')+byStage('bidding'))+deferred('Quotes awaiting approval and quote reference','approvals');
    else if(selected==='jobs')content=section('Sold jobs',strip(await original.service_jobs()));
    else if(selected==='agreements')content=section('Sold agreements',simple([...agreements,...staged('sold')],'Service agreement')+byStage('sold'))+deferred('Agreement scheduling and visit history','agreements');
    else if(selected==='submitted')content=section('Submitted jobs',simple(quotes.filter(sent),'Service quote'))+section('Submitted agreements',simple(agreementFollow,'Service agreement')+byStage('submitted'));
    else if(selected==='lost')content=section('Lost',simple([...quotes,...agreementRows,...staged('lost')].filter(lost),'Service proposal')+byStage('lost'));
    else content=section('Follow-ups','<h3>Quotes</h3>'+simple(quoteFollow,'Service quote')+'<h3>Sent agreements</h3>'+(customerCards(folderFollow)+fromPending(agreementFollow)||empty('No sent or viewed agreement is in the current sources.')));
    return leadDrawer18('service',(await CCUI.salesTiming('service'))+totals39+content);

  };
})();

/* Finance data comes from private JSON accessed by the signed-in board account. */
(() => {
  const routes=subsOf,home=home18,score=V.finance_score,paymentMix=V.finance_paymix;
  const labels={mtd:'This month',lm:'Last month',ytd:'Year to date'};
  const isTom=()=>CCProfiles.owner()&&CCOwner22.boardIdentity()==='tcm@omnimechusa.com';
  const cashLabel=value=>Number.isFinite(value)?money(value,2):'Not published';
  const readPrivate=(file,age=5)=>data('finance34.'+file,()=>spJSON(board('finance/'+file),'no-store'),age);
  const previousQfeed=L.qfeed;
  L.qfeed=()=>cur.tab==='finance'?readPrivate('qbo/feed.json',30):previousQfeed();
  const optional=file=>data('finance34.'+file,async()=>{
    try { return await spJSON(board('finance/'+file),'no-store'); }
    catch(error) {
      if(error.status===404||/not found|itemNotFound/i.test(error.message))return null;
      throw error;
    }
  },5);
  const financialDate=timestamp=>timestamp?esc(String(timestamp).slice(0,10)):'Date not supplied';

  subsOf=function(area){
    const rows=routes(area);
    if(area!=='finance')return rows;
    if(!CCProfiles.owner())return rows.filter(([key])=>key!=='score');
    const order=['cash','ar','collections','pl','plan','paymix','log'];
    const names={'cash':'Cash & cashflow','ar':'A/R & A/P','collections':'Collections','pl':'P&L & 2027 Plan','plan':'2027 Plan','paymix':'Payment Mix','log':'QBO change log'};
    return order.filter(key=>key==='collections'||key==='plan'||rows.some(r=>r[0]===key)).map(key=>[key,names[key]]);
  };
  home18=function(tab,key){
    if(tab==='finance'&&key==='score')return [tab,'paymix'];
    if(tab==='finance'&&key==='act')return ['command','today'];
    if(tab==='finance'&&key==='plan'&&CCProfiles.owner())return [tab,key];
    return home(tab,key);
  };
  CCHomes18.resolve=home18;

  function bars(title,values) {
    const finite=values.filter(([,n])=>Number.isFinite(n));
    if(!finite.length)return '';
    const max=Math.max(...finite.map(([,n])=>Math.abs(n)),1);
    return '<section class="card chart34"><h3>'+esc(title)+'</h3>'+finite.map(([label,n])=>
     '<div class="chart-row34"><span>'+esc(label)+'</span><meter min="0" max="100" value="'+
      Math.round(Math.abs(n)/max*100)+'" class="'+(n<0?'negative34':'')+'" aria-label="'+esc(label)+'"></meter><b>'+
      cashLabel(n)+'</b></div>').join('')+'</section>';
  }
  function table(title,headers,lines) {
    return '<div class="review-scroll31"><table class="review-table31" data-keep-table31><caption>'+esc(title)+
     '</caption><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
     lines.join('')+'</tbody></table></div>';
  }
  V.finance_pl=async()=>{
    if(!CCProfiles.owner())throw Error('P&L is restricted to the owner board.');
    const report=await L.pl();
    if(!report?.periods)throw Error('The private department P&L feed is missing.');
    return ['ytd','mtd','lm'].map(key=>{
      const period=report.periods[key],rows=period?.rows||[];
      const classes=[...new Set(rows.flatMap(row=>Object.keys(row.amounts||{})))];
      const depts=classes.filter(c=>!/^total$|^unspecified$|^not specified$/i.test(c));
      const unknown=classes.find(c=>/^unspecified$|^not specified$/i.test(c));
      const total=classes.find(c=>/^total$/i.test(c));
      const cols=[...depts,unknown||'Unspecified',total||'Total'];
      const sections=[...new Set(rows.map(row=>row.section))];
      const values=(section,col)=>rows.filter(row=>row.section===section).reduce((n,row)=>n+(Number(row.amounts?.[col])||0),0);
      const formatted=sections.flatMap(section=>{
        const group=rows.filter(row=>row.section===section);
        return ['<tr><th colspan="'+(cols.length+1)+'" scope="colgroup">'+esc(section)+'</th></tr>',...group.map(row=>{
          const company=row.amounts?.[total||'Total'];
          const issue=/^(income|revenue)$/i.test(section)&&company<0;
          return '<tr'+(issue?' class="pl-concern34"':'')+'><th scope="row">'+esc([row.code,row.name].filter(Boolean).join(' '))+
           (issue?' <small>Negative income</small>':'')+'</th>'+cols.map(col=>'<td>'+cashLabel(row.amounts?.[col])+'</td>').join('')+'</tr>';
        })];
      });
      return '<details class="section31"'+(key==='ytd'?' open':'')+'><summary>'+labels[key]+
       ' · '+esc(period?.dateRange||'')+'</summary>'+bars('Department revenue',depts.map(c=>[c,values('Income',c)]))+
       bars('Department gross profit',depts.map(c=>[c,values('Income',c)-values('Cost of Goods Sold',c)]))+table('Profit & loss',[ 'Account',...cols],formatted)+'</details>';
    }).join('');
  };

  const statePath='collections-state34.json';
  const invoiceId=row=>[row.id||row.num,row.c||row.customer,row.date||row.issued].map(v=>String(v||'').trim()).join('|');
  const cents=value=>Number.isFinite(+value)?Math.round(+value*100):0;
  const normalize=value=>String(value||'').toLowerCase().trim().replace(/\s+/g,' ');
  function exactPaid(row, reportAt, receipts) {
    const id=String(row.num||row.id||'').trim();
    const customer=normalize(row.c||row.customer);
    const issued=Date.parse(row.date||row.issued);
    const reportDay=Date.parse(String(reportAt||'').slice(0,10));
    if(!id||!customer||!Number.isFinite(issued)||!Number.isFinite(reportDay))return false;
    const matched=new Map();
    for(const receipt of receipts||[]){
      const on=Date.parse(String(receipt.confirmedAt||receipt.date||'').slice(0,10));
      if(!receipt.id||receipt.status!=='cleared'||String(receipt.invoiceNumber)!==id||
       normalize(receipt.customer)!==customer||on<issued||on>Date.now()||!Number.isFinite(on)||cents(receipt.appliedAmount)<=0)continue;
      const amount=cents(receipt.appliedAmount),key=String(receipt.id);
      const prior=matched.get(key);
      if(prior&&(prior.amount!==amount||prior.on!==on))matched.set(key,{amount:0,on:0});
      else if(!prior)matched.set(key,{amount,on});
    }
    const entries=[...matched.values()];
    const sinceReport=entries.reduce((sum,receipt)=>sum+(receipt.on>reportDay?receipt.amount:0),0);
    const cleared=entries.reduce((sum,receipt)=>sum+receipt.amount,0),original=cents(row.original);
    return sinceReport>=cents(row.open)||(original>=cents(row.open)&&cleared>=original);
  }
  const loadInvoiceData=async()=>{
    const [seed,legacy,receipts,state,aggregate]=await Promise.all([
      optional('collections-invoices34.json'),readPrivate('qbo/feed.json').catch(()=>null),
      optional('collections-deposits34.json'),optional(statePath),readPrivate('ar-latest.json')
    ]);
    const fresh=[seed,aggregate.collections].filter(row=>row?.verifiedComplete).sort((a,b)=>Date.parse(b.asOf)-Date.parse(a.asOf))[0];
    const rows=fresh?.invoices||legacy?.ar?.invoices||[], at=fresh?.asOf||legacy?.asOf;
    const current=Boolean(fresh?.verifiedComplete&&Date.now()-Date.parse(at)<4*86400000);
    const unique=new Map();
    for(const row of rows){
      const key=JSON.stringify([row.num||row.id,normalize(row.c||row.customer).replace(/:\s*(?:sa)?\d+(?:-\d+)?$/,''),row.date,cents(row.open)]);
      if(!unique.has(key)||String(row.c).includes(':'))unique.set(key,row);
    }
    const open=[...unique.values()].filter(row=>cents(row.open)>0).filter(row=>!exactPaid(row,at,receipts?.receipts));
    return {open,at,current,state:state?.docs||{},reconciled:rows.length-open.length,bankAsOf:receipts?.updatedAt};
  };
  window.overdueInvoices34=async()=>{
    if(!isTom()||!CCProfiles.allowedTab('finance','collections'))return [];
    const ledger=await loadInvoiceData(),cutoff=days1204(todayYMD(),-60);
    if(!ledger.current)return [];
    return ledger.open.filter(r=>{
      const state=ledger.state[invoiceId(r)];
      return r.due&&r.due<cutoff&&state?.status!=='dismissed'&&!(Date.parse(state?.until)>Date.now());
    }).sort(byDue).map(r=>({id:invoiceId(r),title:'Invoice '+(r.num||r.id)+' · '+(r.c||r.customer||''),due:r.due}));
  };
  const bankReceiptStatus=ledger=>ledger.bankAsOf?'<p>Verified bank deposit reconciliation '+financialDate(ledger.bankAsOf)+'</p>':'<p>Awaiting a bank transaction export and verified invoice references. Review the bank before chasing payment.</p>';
  const byDue=(a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))||String(a.num||'').localeCompare(String(b.num||''));
  const rowText=row=>'Could you confirm the payment status for invoice '+String(row.num||row.id||'')+
   ' for '+cashLabel(+row.open)+(row.due?' (due '+CCUI.shortDate(row.due)+')':'')+'? If payment is already on the way, please share the date and reference. Thanks!';
  const draftSubject=row=>'Payment follow-up · invoice '+String(row.num||row.id||'');
  let invoiceMap=new Map();
  V.finance_collections=async()=>{
    if(!isTom())throw Error('Collections is restricted to Tom’s board.');
    const ledger=await loadInvoiceData();
    invoiceMap=new Map(ledger.open.map(row=>[invoiceId(row),row]));
    const now=Date.now();
    let lastBucket=null;
    const cards=ledger.open.filter(row=>{
      const state=ledger.state[invoiceId(row)];
      return state?.status!=='dismissed'&&!(Date.parse(state?.until)>now);
    }).sort(byDue);
    const controls=(id,current)=>(current?'<button class="btn pri" data-x="collectionsDraft34" data-id="'+esc(id)+'">Create draft</button>':'')+
      '<button class="btn" data-x="collectionsState34" data-action="dismissed" data-id="'+esc(id)+'" aria-label="Dismiss invoice follow-up">&#215;</button>'+
      [1,3,7,14,30].map(n=>'<button class="btn" data-x="collectionsState34" data-action="snooze" data-days="'+n+'" data-id="'+esc(id)+'">'+n+' day'+(n===1?'':'s')+'</button>').join('');
    return '<h2>Collections</h2><p>Invoice detail '+financialDate(ledger.at)+'</p>'+bankReceiptStatus(ledger)+
     (ledger.current?'':'<article class="card warn"><h3>Invoice detail needs a fresh, complete export</h3><p>Historical invoice references are shown below. Draft creation is paused.</p></article>')+
     '<div class="card-grid31">'+(cards.map(row=>{
      const id=invoiceId(row),bucket=row.b||'Other';
      const heading=bucket===lastBucket?'':'<h3 class="collection-age">'+esc(bucket==='Current'?bucket:bucket+' days past due')+'</h3>';
      lastBucket=bucket;
      const title=String(row.c||row.customer||'Customer').replace(/:\s*((?:SA)?\d+(?:-\d+)?)$/i,' / #$1').replace(/:/g,' / ');
      const contact=row.billingRecipient||row.billingContact||row.contact||{};
      return heading+'<article class="card" data-contact-source="Invoice billing contact" data-recipient="'+esc(contact.email||'')+'" data-given="'+esc(contact.firstName||contact.first||'')+'"><h3>'+esc(title)+'</h3>'+fact18('Invoice',row.num||row.id)+
       fact18('Open',cashLabel(+row.open))+fact18('Due',row.due)+'<label>Subject<input data-collections-subject34 value="'+esc(draftSubject(row))+
       '"></label><label>Draft<textarea data-collections-body34 rows="4">'+esc(rowText(row))+'</textarea></label><div class="acts">'+controls(id,ledger.current)+'</div></article>';
     }).join('')||'<p>No open collection cards in the current data.</p>')+'</div>';
  };
  X.collectionsDraft34=async(d,button)=>{
    if(!isTom())throw Error('Collections is restricted to Tom’s board.');
    const ledger=await loadInvoiceData(),row=ledger.open.find(v=>invoiceId(v)===d.id);
    if(!ledger.current||!row)throw Error('Refresh Collections; this invoice is no longer confirmed open.');
    const card=button.closest('.card'),subject=card.querySelector('[data-collections-subject34]').value.trim();
    const body=card.querySelector('[data-collections-body34]').value.trim();
    if(!subject||!body)throw Error('Enter a subject and message.');
    const signature=await tomSignature.load();
    if(!signature)throw Error('Tom’s signature is not available.');
    const message={subject,body:{contentType:'HTML',content:htmlBody(body)+signature}};
    const result=await gw('/me/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:message},
     [CCOwner22.backup()?'Mail.ReadWrite.Shared':'Mail.ReadWrite'],'Saving a collection draft');
    if(!result?.id)throw Error('Outlook did not confirm the draft.');
    sheet('<h2>Draft saved</h2><p>Check the recipient and payment status before sending.</p>'+
     source1204(result.webLink||'https://outlook.office.com/mail/deeplink/compose/'+encodeURIComponent(result.id),'Open draft'));
    return {result31:{status:'done',message:'Collection draft saved for review.'}};
  };
  X.collectionsState34=async(d,button)=>{
    const epoch=CCProfiles.epoch,days=Number(d.days);
    if(!isTom()||!invoiceMap.has(d.id)||!['dismissed','snooze'].includes(d.action)||
      d.action==='snooze'&&![1,3,7,14,30].includes(days))throw Error('Refresh Collections before changing this card.');
    const path=spItem(board('finance/'+statePath));
    const row={status:d.action,at:new Date().toISOString(),until:d.action==='snooze'?new Date(Date.now()+days*86400000).toISOString():null};
    const read=async()=>{
      try {
        const meta=await g(path+'?$select=eTag'),value=await g(path+'/content');
        if(!meta.eTag)throw Error('SharePoint did not supply a version.');
        return {value:typeof value==='string'?safeJSON(value):value,etag:meta.eTag};
      }catch(error){if(error.status===404||/itemNotFound/.test(error.message))return {value:{docs:{}},etag:null};throw error;}
    };
    await CCActionResults31.mergeCAS(read,async(value,etag)=>{
      CCProfiles.stable(epoch);
      await gw(path+'/content'+(etag?'':'?@microsoft.graph.conflictBehavior=fail'),{
       method:'PUT',headers:{'Content-Type':'application/json','If-Match':etag||'0'},body:value,ccRetryConflict33:true
      },['Files.ReadWrite.All'],'Saving collection card');
    },{[d.id]:row});
    delete mem['finance34.'+statePath];
    await render();
    return {result31:{status:'done',message:d.action==='dismissed'?'Collection card dismissed.':'Collection card snoozed.'}};
  };
  const arBefore=V.finance_ar;
  V.finance_ar=async()=>{
    if(!isTom())return arBefore();
    const [html,ledger]=await Promise.all([arBefore(),loadInvoiceData()]);
    const buckets=new Map();
    const lines=ledger.open.slice().sort(byDue).map(row=>{
      const label=row.b||'Not aged';
      buckets.set(label,(buckets.get(label)||0)+Number(row.open));
      return '<tr><td>'+esc(row.c||row.customer)+'</td><td>'+esc(row.num||row.id)+'</td><td>'+
       esc(row.due)+'</td><td>'+esc(label)+'</td><td>'+cashLabel(+row.open)+'</td></tr>';
    });
    const doc=new DOMParser().parseFromString(html,'text/html');
    return '<section class="section31"><h2>Open invoice detail</h2><p>Separate collections snapshot · '+financialDate(ledger.at)+
      ' · '+ledger.reconciled+' reconciled or zero-balance rows excluded</p>'+bankReceiptStatus(ledger)+''+
      table('Invoice detail',['Customer','Invoice','Due','Age','Open'],lines)+'</section>'+doc.body.innerHTML;
  };
  const changed=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){invoiceMap.clear();return changed?.apply(this,args);};
})();

/* Source and status panels for Marketing. */
(() => {
  const routes=subsOf;
  subsOf=function(area){
    const rows=routes(area);
    return area==='marketing'?rows.map(([key,label])=>[key,key==='ideas'?'Marketing ideas':label]):rows;
  };
  const side=(id,title,body,html)=>drawer18('marketing34-'+id,title,0,body,html);
  const entries=rows=>Object.entries(rows).sort((a,b)=>b[1]-a[1]);
  const count=(rows,field)=>rows.reduce((out,row)=>{
    const key=field(row)||'Unspecified';
    out[key]=(out[key]||0)+1;
    return out;
  },Object.create(null));
  const totals=object=>'<dl class="counts34">'+entries(object).map(([key,n])=>'<dt>'+esc(key)+'</dt><dd>'+esc(n)+'</dd>').join('')+'</dl>';

  const previousContent=V.marketing_content;
  V.marketing_content=async()=>{
    const [html,posts]=await Promise.all([previousContent(),mPosts()]);
    const doc=new DOMParser().parseFromString(html,'text/html'),existing=doc.querySelector('.content-status33');
    const status=CCContentPolicy33.summary(posts);
    const group=posts.reduce((map,row)=>(map.add(row.channel||'Unknown'),map),new Set());
    const weekStart=days1204(todayYMD(),-((new Date(todayYMD()+'T12:00:00Z').getUTCDay()+6)%7));
    const end=days1204(weekStart,6);
    const week=posts.filter(p=>p.date&&p.date>=weekStart&&p.date<=end);
    const latest=[...group].map(platform=>{
      const recent=status.published.find(p=>p.channel===platform);
      const metrics=posts.filter(p=>p.channel===platform);
      const engage=metrics.filter(p=>Number.isFinite(p.likes)||Number.isFinite(p.comments)||Number.isFinite(p.engagement));
      const of=key=>engage.reduce((n,p)=>n+(Number(p[key])||0),0);
      return '<article class="card"><h3>'+esc(platform)+'</h3><p>'+ (recent?
        esc(dts(recent.delivery.at))+' '+source1204(recent.delivery.url,'View last post'):
        'No verified publication')+'</p><small>'+ (engage.length?esc(of('likes')+' likes · '+of('comments')+' comments'):'Engagement not published')+'</small></article>';
    }).join('');
    const list=week.map(post=>{
      const state=CCContentPolicy33.delivery(post);
      const label=state.kind==='published'?'Posted':state.kind==='failed'?'Failed':'To post';
      return '<li><b>'+esc(label)+'</b> · '+esc(post.channel||'')+' · '+esc(post.date)+' · '+esc(post.title||'Untitled')+'</li>';
    }).join('');
    const panel=(existing?.outerHTML||'')+latest+
      '<details><summary>This week’s posts ('+week.length+')</summary><ul>'+list+'</ul></details>';
    existing?.remove();
    return side('content','Content status',panel,doc.body.innerHTML);
  };

  const previousSite=V.marketing_site;
  V.marketing_site=async()=>{
    const doc=new DOMParser().parseFromString(await previousSite(),'text/html');
    const card=doc.querySelector('.website-status33');
    if(!card)return doc.body.innerHTML;
    const panel=card.outerHTML;
    card.remove();
    return side('website','Website status',panel,doc.body.innerHTML);
  };
  const previousReviews=V.marketing_reviews;
  V.marketing_reviews=async()=>{
    const [html,source]=await Promise.all([previousReviews(),mRev()]);
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const note of doc.querySelectorAll('.card .s,.card .p')){
      if(/^\s*(?:source unavailable|draft not found)\s*$/i.test(note.textContent))note.hidden=true;
    }
    const site=row=>{
      if(row.site||row.platform)return row.site||row.platform;
      try{return new URL(row.reviewLink||source.link||'').hostname;}
      catch{return '';}
    };
    return side('reviews','Review counts',totals(count(source.reviews,site)),doc.body.innerHTML);
  };

  const sources=['Website','Referral','Google','Facebook','Instagram','LinkedIn','Phone','Email','Other'];
  const leadPath='marketing/leads34.json';
  const leadSource=()=>data('leads34',async()=>{
    try {return await spJSON(board(leadPath),'no-store');}
    catch(error){if(error.status===404||/itemNotFound|not found/i.test(error.message))return {docs:{}};throw error;}
  },5);
  const previousLeads=V.marketing_leads;
  const leads34=new Map();
  V.marketing_leads=async()=>{
    const [saved,html,mail,history]=await Promise.all([leadSource(),previousLeads(),CCProfiles.owner()?L.leads().catch(()=>[]):[],L.site().catch(()=>null)]);
    const received=new Map();
    for(const check of docsOf(history||{}))for(const lead of check.leads||[]){
      if(lead.what&&lead.when&&!received.has(lead.what))received.set(lead.what,lead.when+(/week|yesterday|today/i.test(lead.when)?' (reported '+check.date+')':''));
    }
    const epoch=CCProfiles.epoch;
    const live=mail.filter(m=>m.id).map(m=>({id:m.id,title:m.subject,date:m.receivedDateTime,url:m.webLink}));
    const values=new Map(live.map(row=>[row.id,row]));
    for(const row of docsOf(saved))values.set(row.id,{...values.get(row.id),...row,date:row.date||row.receivedDateTime||row.receivedAt||values.get(row.id)?.date||mail.find(m=>m.subject&&m.subject===row.title)?.receivedDateTime});
    CCProfiles.stable(epoch);
    leads34.clear();
    const ordered=[...values.values()].filter(row=>!/\[TEST\]/i.test(String(row.title||''))&&
      !/^(?:test|testing|sample)(?:\s|$)/i.test(String(row.title||'')))
      .sort((a,b)=>Number(Boolean(a.source))-Number(Boolean(b.source))||String(b.date||'').localeCompare(String(a.date||'')));
    const cards=ordered.map(row=>{
      leads34.set(row.id,row);
      const controls=!row.source&&CCProfiles.owner()?'<div class="acts">'+sources.map(source=>
       '<button class="btn" data-x="leadSource34" data-id="'+esc(row.id)+'" data-source="'+esc(source)+'">'+esc(source)+'</button>').join('')+'</div>':'';
      return '<article class="card '+(!row.source?'warn':'')+'"><h3>'+esc(row.title||'Lead')+'</h3>'+
       fact18('Source',row.source||'Choose source')+fact18('Received',String(row.date||'').slice(0,10)||received.get(row.title)||'')+
       source1204(row.url,'Open source')+controls+'</article>';
    });
    return side('leads','Leads by source',totals(count(ordered,r=>r.source)),
      '<h2>Permanent lead list</h2><div class="lead-grid37">'+(cards.join('')||'<p>No lead records are published.</p>')+'</div>'+
      '<details><summary>Existing inbox lead views</summary>'+html+'</details>');
  };
  X.leadSource34=async(d,b)=>{
    if(!CCProfiles.owner()||!sources.includes(d.source)||!leads34.has(d.id))throw Error('Refresh Leads to verify this record.');
    const row={...leads34.get(d.id),source:d.source,sourceUpdatedAt:new Date().toISOString()};
    const epoch=CCProfiles.epoch,path=spItem(board(leadPath));
    const read=async()=>{
      try{
        const meta=await g(path+'?$select=eTag'),value=await g(path+'/content');
        if(!meta.eTag)throw Error('SharePoint did not supply a lead-list version.');
        return {value:typeof value==='string'?safeJSON(value):value,etag:meta.eTag};
      }catch(error){if(error.status===404||/itemNotFound/.test(error.message))return {value:{docs:{}},etag:null};throw error;}
    };
    await CCActionResults31.mergeCAS(read,async(value,etag)=>{
      CCProfiles.stable(epoch);
      await gw(path+'/content'+(etag?'':'?@microsoft.graph.conflictBehavior=fail'),{
       method:'PUT',headers:{'If-Match':etag||'0','Content-Type':'application/json'},body:value,ccRetryConflict33:true
      },['Files.ReadWrite.All'],'Saving lead source');
    },{[d.id]:row});
    delete mem.leads34;
    await render();
    return {result31:{status:'done',message:'Lead source saved.'}};
  };
  const changed=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){leads34.clear();return changed?.apply(this,args);};
})();

(() => {
  const ideas=V.marketing_ideas,systems=V.marketing_systems;
  const marketingIdeas56=new Map();
  const ideaActions56=(id,kind)=>'<div class="acts">'+[['do','Do it'],['later','Not now'],['drop','Drop']].map(([action,label])=>'<button class="btn" data-x="marketingIdea56" data-id="'+esc(id)+'" data-kind="'+kind+'" data-action="'+action+'">'+label+'</button>').join('')+'</div>';
  V.marketing_ideas=async()=>{
    const [html,research,decisions]=await Promise.all([ideas(),boardRead18('marketing/research34.json').catch(()=>null),dbLoad('content','research-decisions56',1).catch(()=>({docs:{}}))]);
    marketingIdeas56.clear();
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const button of doc.querySelectorAll('[data-x="midea"]')){
      if(button.dataset.a!=='approved')continue;
      const card=button.closest('.card'),id=button.dataset.id;
      if(card){card.querySelector('.acts')?.remove();card.insertAdjacentHTML('beforeend',ideaActions56(id,'content'));}
    }
    const cards=(research?.ideas||[]).map((r,i)=>{
      const id=String(r.id||'research-'+i);marketingIdeas56.set(id,r);
      const decision=decisions.docs?.[id];
      if(decision?.source===r.source&&['later','drop','do'].includes(decision.action))return '';
      return '<article class="card"><h3>'+esc(r.title)+'</h3>'+fact18('Audience',r.audience)+'<p>'+esc(r.angle)+'</p><small>'+source1204(r.source,'Research')+'</small>'+ideaActions56(id,'research')+'</article>';
    }).join('');
    return (cards?'<section class="section31"><h2>Recently researched ideas</h2><small>'+esc((research.checkedAt||'').slice(0,10))+'</small><div class="card-grid31">'+cards+'</div></section>':'')+doc.body.innerHTML;
  };
  X.marketingIdea56=async d=>{
    if(!CCProfiles.owner()||!['do','later','drop'].includes(d.action))throw Error('Refresh Marketing ideas.');
    const row=d.kind==='research'?marketingIdeas56.get(d.id):docsOf(await dbLoad('content','ideas',0)).find(r=>r.id===d.id);if(!row)throw Error('Idea changed. Refresh.');
    if(d.action==='do')await queueAdd({kind:'newchat',ref:d.id,title:row.title||'Marketing idea',text:[row.title,row.angle||row.why,row.action,'Source: '+(row.source||'Source not on file'),'Draft internal work only. No posts, emails, customer-facing publication, QuickBooks or BuildOps writes.'].filter(Boolean).join('\n'),project:'AI Branding/Online Presence Optimization',projectId:PROJ['AI Branding/Online Presence Optimization']||'',seat:SEAT.primary,when:'now'});
    if(d.kind==='research')await dbUpdate('content','research-decisions56',d.id,{action:d.action,source:row.source||'',by:CCProfiles.email,at:new Date().toISOString()});
    else await dbUpdate('content','ideas',d.id,{status:d.action==='do'?'approved':d.action==='drop'?'skipped':'deferred',updatedAt:new Date().toISOString()});
    window.CCRouteCache33?.invalidate();await render();
  };
  V.marketing_systems=async()=>{
    const [html,feed]=await Promise.all([systems(),dbLoad('content','findings',5).catch(()=>({docs:{}}))]);
    const docs=docsOf(feed),parsed=new DOMParser().parseFromString(html,'text/html');
    const resolved=parsed.createElement('details');resolved.className='systems-resolved37';
    const resolvedTitle=parsed.createElement('summary');resolved.append(resolvedTitle);
    const decisions=[];
    for(const card of parsed.querySelectorAll('.card')){
      const title=card.querySelector('.t')?.textContent.trim();
      const row=docs.find(r=>(r.title||r.subject)===title);
      if(!row)continue;
      const status=card.querySelector('.system-status31'),pill=status?.querySelector('.pill');
      if(status&&pill)status.replaceChildren(pill);
      for(const p of card.querySelectorAll('p'))if(/^(?:What it affects:\s*The source named above|Already tried:\s*No repair attempt|Approve the repair to queue)/i.test(p.textContent.trim()))p.remove();
      const fix=row.proposedFix||row.fix||row.recommendedHome,consequence=row.consequence||row.impact||row.why;
      if(fix||consequence){const extra=(fix?fact18('Fix',fix):'')+(consequence?fact18('Consequence',consequence):'');
        const actions=card.querySelector(':scope > .acts');if(actions)actions.insertAdjacentHTML('beforebegin',extra);else card.insertAdjacentHTML('beforeend',extra);}
      if(!/^(?:done|skipped|resolved)$/i.test(row.status||'')){
        if(fix&&!card.querySelector('[data-action="fix"],[data-x="marketingSystem56"]'))card.insertAdjacentHTML('beforeend','<button class="btn" data-x="marketingSystem56" data-id="'+esc(row.id)+'">Request fix</button>');
        if(!fix)card.insertAdjacentHTML('beforeend','<p>A specific repair is missing. Review this problem in Incidents.</p><button class="btn" data-x="go" data-tab="command" data-s="incidents">Open Incidents</button>');
      }
      if(/^(?:done|skipped|resolved)$/i.test(row.status||'')){
        card.querySelectorAll('[data-action="fix"],[data-action="dismiss"],[data-action="snooze"]').forEach(button=>button.remove());
        resolved.append(card);
      }else if(/needs (?:a )?decision/i.test(card.textContent))decisions.push(card);
    }
    for(const card of decisions.reverse())card.parentElement?.prepend(card);
    if(resolved.children.length>1){resolvedTitle.textContent='Resolved and skipped ('+(resolved.children.length-1)+')';parsed.body.append(resolved);}
    return parsed.body.innerHTML;
  };
})();

(() => {
 X.marketingSystem56=async d=>{
  const row=docsOf(await dbLoad('content','findings',0)).find(r=>r.id===d.id),fix=row?.proposedFix||row?.fix||row?.recommendedHome;
  if(!row||!fix)throw Error('This repair needs review in Incidents.');
  await CC.requestContentWork('approved-finding',(row.title||row.subject||'Marketing system')+': '+fix+'. Internal drafts only; no publication.');toast('Repair requested.');
 };
 const incidents=V.command_incidents;
 V.command_incidents=async()=>{
  const html=await incidents();if(!CCProfiles.owner())return html;
  const findings=docsOf(await dbLoad('content','findings',5)).filter(r=>!/^(done|fixed|closed|resolved|skipped)$/i.test(r.status||'')&&!(r.proposedFix||r.fix||r.recommendedHome));
  return findings.map(r=>'<article class="card bad"><h3>'+esc(r.title||r.subject||'Marketing system problem')+'</h3><p>'+esc(r.why||r.impact||r.reason||'Specific repair missing')+'</p><p>Tom needs to identify a repair before this can be queued.</p></article>').join('')+html;
 };
})();

/* People and permits reuse the same board shell. */
(() => {
  const permitPortal=V.permits_portals;
  for(const key of ['review','insp','permits']){
    const renderPage=V['permits_'+key];
    if(!renderPage||!permitPortal)continue;
    V['permits_'+key]=async()=>{
      const [html,portals]=await Promise.all([renderPage(),permitPortal().catch(err)]);
      return drawer18('permits34-'+key,'Portals',(portals.match(/<article\b/g)||[]).length,portals,html);
    };
  }
  const baseSubs=subsOf;
  subsOf=function(area){
    const rows=baseSubs(area);
    if(area==='bonus'&&CCProfiles.owner())return [['commissions','Commissions'],['bonuses','Bonuses'],...rows.filter(([key])=>key!=='commissions'&&(key!=='managers'||(CCProfiles.email===CCOwner22.tom&&CCOwner22.boardIdentity()===CCOwner22.tom))).map(([key,label])=>[key,key==='review'?'Bonus':label])];
    return rows;
  };
  names18.bonus='Bonus';

  const uniformPage=V.hr_uniforms;
  V.hr_uniforms=async()=>{
    const [html,source]=await Promise.all([uniformPage(),L.uniLines()]);
    const rows=[...(source.live||[]),...(source.arch||[])].filter(CCPages31.realUniform);
    const now=new Date(),current=now.getFullYear()*4+Math.floor(now.getMonth()/3);
    function periodIndex(value){
      const match=String(value).match(/(20\d\d)[^0-9]*Q?([1-4])\b/i);
      if(match)return +match[1]*4+Number(match[2])-1;
      const reverse=String(value).match(/Q([1-4])[^0-9]*(20\d\d)/i);
      return reverse?+reverse[2]*4+Number(reverse[1])-1:null;
    }
    function cost(group) {
      const explicit=group.map(row=>Number(row.OrderCost??row.ExtendedCost));
      const actual=group.length&&group.every((row,index)=>Number.isFinite(explicit[index])&&explicit[index]>=0);
      if(actual)return {n:explicit.reduce((n,v)=>n+v,0),label:'Published order cost'};
      const estimate=CCUniform31.plan(group,'reference').lines;
      return estimate.length&&estimate.every(line=>Number.isFinite(line.referencePrice))?
        {n:estimate.reduce((n,line)=>n+line.quantity*line.referencePrice,0),label:'Catalog estimate before decoration and tax'}:null;
    }
    const previous=rows.filter(r=>periodIndex(CCPages31.period(r))===current-1);
    const carried=previous.length?previous:rows.filter(r=>periodIndex(CCPages31.period(r))===current-2);
    const last=cost(previous),base=cost(carried);
    const estimate=base?base.n*(previous.length?1:2):null;
    const panel='<article class="card"><h3>Prior quarter</h3>'+fact18('Cost',last?money(last.n,2):'No published order cost')+
      (last?'<small>'+esc(last.label)+'</small>':'')+'</article><article class="card"><h3>Next quarter</h3>'+
      fact18('Projected',estimate===null?'No usable cost reference':money(estimate,2))+
      (base?'<small>'+esc(base.label+(previous.length?'':' · includes one missed quarter'))+'</small>':'')+'</article>';
    const doc=new DOMParser().parseFromString(html,'text/html'),history=doc.querySelector('[data-uniform-period31]')?.closest('label');
    const counts='<div class="kpis">'+kpi(rows.length,'Recorded order lines')+kpi(new Set(rows.map(CCPages31.period)).size,'Order periods')+'</div>';
    const byPerson39=(group,label)=>{
      const sorted=[...group].sort((a,b)=>String(a.EmployeeName).localeCompare(String(b.EmployeeName)));
      const combined=new Map();
      for(const row of sorted){
        const key=[row.EmployeeName,row.GarmentLabel||row.GarmentType,row.Color,row.Size,row.Length].join('|').trim().toLowerCase();
        const item=combined.get(key)||{...row,Quantity:0};
        item.Quantity+=Number(row.Quantity??1);combined.set(key,item);
      }
      const lines=[...combined.values()].map(r=>[String(r.EmployeeName||'').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()),r.GarmentLabel||r.GarmentType,r.Color,[r.Size,r.Length].filter(Boolean).join(' '),r.Quantity??1].map(v=>esc(String(v??''))));
      return '<h2>'+label+'</h2>'+(lines.length?CCUI.DataTable(['Person','Item','Color','Size','Qty'],lines):'<p>No orders this quarter.</p>');
    };
    const lastPeriod=Math.max(...rows.map(r=>periodIndex(CCPages31.period(r))).filter(v=>v!=null&&v<current));
    const active=rows.filter(r=>periodIndex(CCPages31.period(r))===current);
    const lastRows=rows.filter(r=>periodIndex(CCPages31.period(r))===lastPeriod);
    doc.body.insertAdjacentHTML('afterbegin',counts+byPerson39(active,'Current order by person')+byPerson39(lastRows,'Last order by person'));
    return drawer18('uniforms34-cost','Quarter costs',0,panel,doc.body.innerHTML);
  };

  V.bonus_commissions=async()=>{
    if(!CCProfiles.owner())throw Error('Commissions is restricted to the owner board.');
    const feed=await boardRead18('bonus/commissions34.json');
    const entries=feed.commissionEntries||[],pay=feed.jobPaidSnapshots||[];
    const monthly=new Map();
    const first=String(feed.coverageMonths?.[0]||todayYMD()).slice(0,7);
    const cursor=new Date(first+'-01T12:00:00Z'),through=new Date();
    through.setUTCMonth(through.getUTCMonth()+3);
    for(let i=0;i<120&&Number.isFinite(cursor.getTime())&&cursor<=through;i++){
      monthly.set(cursor.toISOString().slice(0,7),[]);
      cursor.setUTCMonth(cursor.getUTCMonth()+1);
    }
    for(const row of entries)if(monthly.has(row.month))monthly.get(row.month).push(row);
    const months=[...monthly].reverse().map(([period,rows])=>{
      const depts=[...new Set(rows.map(row=>row.department||'Unspecified'))];
      const body=depts.map(name=>{
        const cards=rows.filter(row=>row.department===name).map(row=>
         '<article class="card"><h3>'+esc(row.payee)+'</h3>'+fact18('Job',row.job)+fact18('Invoice',row.invoice)+
         fact18(row.component,money(row.earned,2))+fact18('Customer funds received',row.appliedAt)+
         fact18('Commission status',row.paymentStatus)+fact18('Scheduled ACH date',row.scheduledAt)+fact18('Source',row.evidence)+'</article>').join('');
        return '<section><h3>'+esc(name)+'</h3>'+cards+'</section>';
      }).join('');
      return '<details class="section31"'+(rows.length?' open':'')+'><summary>'+esc(period)+(rows.length?' · '+rows.length+' sourced components':'')+'</summary>'+
       (body?'<div class="two31">'+body+'</div>':'<p>No calculated entries were published for this month.</p>')+'</details>';
    }).join('');
    const paid='<details class="section31"><summary>QuickBooks payments shown in the worksheet · by job</summary>'+
      '<p>These are dated source snapshots. The export does not assign each payment to a payee or a paid period.</p>'+
      '<div class="card-grid31">'+pay.map(row=>'<article class="card"><h3><span class="job-number34">'+esc('#'+row.job)+'</span></h3>'+
       fact18('Department',row.department)+fact18('Paid by job',Number.isFinite(row.paid)?money(row.paid,2):'Not published')+
       fact18('Owed by job',Number.isFinite(row.owed)?money(row.owed,2):'Not published')+
       fact18('Balance at worksheet date',Number.isFinite(row.owed)&&!row.sourceConflict?money(row.owed-row.paid,2):'Cannot reconcile')+
       (row.sourceConflict?'<p>Conflicting job totals in the workbook.</p>':'')+'</article>').join('')+'</div></details>';
    const evidence=feed.paymentEvidence||[];
    const payHistory=evidence.length?'<section class="section31"><h3>Payment evidence</h3><div class="two31">'+
      evidence.map(row=>'<article class="card"><h3>'+esc(row.payee)+'</h3>'+fact18('Status',row.status)+
       fact18('Job',row.job)+fact18('Period',row.period)+fact18('Paid date',row.paidAt)+
       fact18('Paid amount',Number.isFinite(row.paid)?money(row.paid,2):null)+
       fact18('Scheduled amount',Number.isFinite(row.scheduled)?money(row.scheduled,2):null)+
       fact18('Scheduled ACH date',row.scheduledAt)+fact18('Source',row.source)+'</article>').join('')+'</div></section>':'';
    return '<h2>Commissions</h2><p>Latest calculated workbook through '+esc(feed.asOf||'date not supplied')+'</p>'+
      source1204(feed.sourceUrl,'Open commission workbook')+
      '<div class="card-grid31">'+(feed.rules||[]).map(rule=>'<article class="card"><h3>'+esc(rule.label)+'</h3><p>'+esc(rule.basis)+'</p></article>').join('')+'</div>'+
      '<p>'+(feed.limitations||[]).map(esc).join(' ')+'</p>'+payHistory+paid+months;
  };

  const ideaGroups={idea:'Ideas',parking:'Parked',suggestion:'Suggested'};
  const itemCol=lane=>lane==='suggestion'?'suggested27':'items';
  const ideaRows=new Map();
  V.ideas_parking=async()=>{
    if(!CCProfiles.owner())throw Error('Ideas is restricted to its existing board profile.');
    const [main,suggestions,source]=await Promise.all([
      dbLoad('parking','items',2),dbLoad('parking','suggested27',2),
      boardRead18('parking/suggestions-source34.json').catch(()=>({docs:{}}))
    ]);
    const saved=new Map([...docsOf(source),...docsOf(suggestions)].map(row=>[row.id,row]));
    const lane=row=>row.lane==='idea'?'idea':'parking';
    const lot=new Set();
    const items=docsOf(main).filter(row=>{
      if(/^(DONE|DECISION)\b/i.test(String(row.title||row.name||'').replace(/^[#*\s]+/,'')))return false;
      if(row.source!=='claude/PARKING-LOT.md')return true;
      const title=String(row.title||'').replace(/[*#]+/g,'').trim();
      if(!/^(IDEA|PARKED)\b/i.test(title))return false;
      const key=/\bomni hub\b/i.test(title)?'omni hub':title.toLowerCase().replace(/\W/g,'');
      if(lot.has(key)||row.movedTo||row._deleted||/^(done|completed|closed)$/i.test(row.status||''))return false;
      lot.add(key);return true;
    });
    const groups={
      idea:items.filter(row=>lane(row)==='idea'),
      parking:items.filter(row=>lane(row)==='parking'),
      suggestion:[...saved.values()]
    };
    ideaRows.clear();
    return '<div class="acts"><button class="btn pri" data-x="idea24" data-id="">New idea</button><button class="btn" data-x="personalIdeas" aria-pressed="false">Personal</button></div><div class="ideas-columns34">'+
     Object.entries(groups).map(([group,rows])=>{
      const sorted=rows.filter(r=>!r.movedTo&&!r._deleted).sort((a,b)=>Number(Boolean(a.skippedAt))-Number(Boolean(b.skippedAt))||String(b.createdAt||b.sourceDate||'').localeCompare(String(a.createdAt||a.sourceDate||'')));
      const card=r=>{
        ideaRows.set(group+'|'+r.id,r);
        const clean=s=>{
          const text=String(s||'').replace(/^At .{1,50}?, the source recorded:\s*/i,'').replace(/Later completion has not been verified\.?/ig,'').trim();
          if(r.source==='claude/PARKING-LOT.md')return text.replace(/\*\*|##/g,'').trim();
          if(!/apple|notes/i.test(r.source||''))return text;
          const terms=String(r.title||'').toLowerCase().match(/[a-z]{4,}/g)||[];
          return text.split(/\n+|\s+[•·]\s+/).filter((line,i)=>!i||terms.some(t=>line.toLowerCase().includes(t))).join(' ');
        };
        return '<article class="card"><h3>'+esc(clean(r.title||r.name||r.text||'Idea'))+'</h3>'+
         CCUI.bubbles([{text:r.source,tone:'plain'},{text:CCUI.shortDate(r.sourceDate||r.createdAt,true)},{text:r.kind||'business',tone:'plain'},{text:r.status||ideaGroups[group],tone:'plain'}],true)+
         (r.text&&r.text!==r.title?'<p>'+esc(clean(r.text))+'</p>':'')+(r.why?'<p>'+esc(clean(r.why))+'</p>':'')+
         source1204(r.sourceLink,'Open source')+'<div class="acts">'+(group==='suggestion'?
          '<button class="btn" data-x="ideaAction34" data-group="suggestion" data-action="keep" data-id="'+esc(r.id)+'">Keep</button>':'')+
         ['done','skip','delete'].map(action=>'<button class="btn" data-x="ideaAction34" data-action="'+action+
          '" data-group="'+group+'" data-id="'+esc(r.id)+'">'+({done:'Done',skip:'Skip',delete:'Delete'}[action])+'</button>').join('')+'</div></article>';
      };
      const live=sorted.filter(row=>!/^done|dismissed|kept$/i.test(row.status||''));
      const done=sorted.filter(row=>!live.includes(row));
      return '<section class="section31"><h2>'+ideaGroups[group]+'</h2>'+(live.map(card).join('')||'<p>No open items.</p>')+
       (done.length?'<details><summary>Completed ('+done.length+')</summary>'+done.map(card).join('')+'</details>':'')+'</section>';
     }).join('')+'</div>';
  };
  X.personalIdeas=(_,button)=>{
    const on=button.getAttribute('aria-pressed')!=='true';
    button.setAttribute('aria-pressed',String(on));button.classList.toggle('pri',on);
    const match=node=>/\b(personal|deodorant|headphones|call [a-z]+$)\b/i.test(node.textContent.trim());
    for(const card of view.querySelectorAll('.ideas-columns34 .card')){
      const lines=[...card.querySelectorAll('li')],found=lines.some(match);
      card.hidden=on&&!match(card)&&!found;
      for(const line of lines)line.hidden=on&&found&&!match(line);
      if(on&&found)for(const fold of card.querySelectorAll('details'))fold.open=true;
    }
  };
  X.ideaAction34=async(d,b)=>{
    const row=ideaRows.get(d.group+'|'+d.id);
    if(!CCProfiles.owner()||!row||!['done','skip','delete','keep'].includes(d.action))throw Error('Refresh Ideas to verify this record.');
    const at=new Date().toISOString(),collection=itemCol(d.group);
    if(d.action==='delete'){
      if(!armed(b,'idea-move34-'+d.id,'Confirm move'))return;
      await dbUpdate('parking','_to_delete',d.group+'-'+d.id,{...row,archivedAt:at,originalCollection:collection});
      await dbUpdate('parking',collection,d.id,{...row,movedTo:'parking/_to_delete',archivedAt:at});
    }else if(d.action==='keep'&&d.group==='suggestion'){
      await dbUpdate('parking','items','r34-kept-'+d.id,{...row,lane:'idea',status:'Parked',keptAt:at});
      await dbUpdate('parking',collection,d.id,{...row,status:'kept',keptAt:at});
    }else await dbUpdate('parking',collection,d.id,{...row,...(d.action==='done'?{status:'Done',doneAt:at}:{skippedAt:at})});
    await render();
    return {result31:{status:'done',message:d.action==='delete'?'Moved to _to_delete.':'Idea updated.'}};
  };
  const change=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){ideaRows.clear();return change?.apply(this,args);};
})();

/* The original Outlook picture is stored only in private SharePoint. */
(() => {
  const signatureLoad=tomSignature.load.bind(tomSignature);
  const signatureCurrent=tomSignature.current.bind(tomSignature);
  let pictureHtml='',signatureEpoch=-1,previewSource='',previewUrl='';
  const signature34=async()=>{
    const epoch=CCProfiles.epoch;
    const [html,picture]=await Promise.all([signatureLoad(),data('signaturePicture34',()=>spJSON(board('cc/sig-picture34.json')),1440).catch(()=>null)]);
    CCProfiles.stable(epoch);
    if(picture&&/^image\/(?:png|jpeg)$/.test(picture.mime)&&/^[A-Za-z0-9+/=]+$/.test(picture.body)&&
       picture.body.length<350000&&Number.isInteger(picture.width)&&picture.width>0&&picture.width<=240&&
       Number.isInteger(picture.height)&&picture.height>0&&picture.height<=400){
      pictureHtml='<p><img data-omni-signature34="yes" alt="Omni Mechanical" style="display:block" width="'+picture.width+
       '" height="'+picture.height+'" src="data:'+picture.mime+';base64,'+picture.body+'"></p>';
      signatureEpoch=epoch;
    }
    return html+(signatureEpoch===epoch?pictureHtml:'');
  };
  tomSignature.load=signature34;
  tomSignature.current=()=>signatureCurrent()+(signatureEpoch===CCProfiles.epoch?pictureHtml:'');
  const prior=gw;
  const picturePattern=/(<img\b[^>]*data-omni-signature34="yes"[^>]*\bsrc=")data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)(")/i;
  const previousSanitize=sanitize;
  sanitize=function(html){
    const marker=picturePattern.exec(String(html||''));
    if(!marker)return previousSanitize(html);
    if(previewSource!==marker[3]){
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewSource=marker[3];
      previewUrl=URL.createObjectURL(new Blob([Uint8Array.from(atob(previewSource),c=>c.charCodeAt(0))],{type:marker[2]}));
    }
    return previousSanitize(String(html).replace(picturePattern,'$1'+previewUrl+'$4'));
  };
  const profileChange=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    previewSource='';previewUrl='';pictureHtml='';signatureEpoch=-1;
    return profileChange?.apply(this,args);
  };
  gw=async function(path,options,...args){
    const method=String(options?.method||'POST').toUpperCase();
    if(!CCProfiles.owner()||!/^\/(?:me|users\/[^/]+)\/messages(?:\/[^/?]+)?(?:\?|$)/i.test(path)||
       !['POST','PATCH'].includes(method))return prior.call(this,path,options,...args);
    let value=options?.body;
    if(typeof value==='string'){try{value=JSON.parse(value);}catch{return prior.call(this,path,options,...args);}}
    const marker=picturePattern.exec(value?.body?.content||'');
    if(!marker)return prior.call(this,path,options,...args);
    const cid='omni-signature-'+crypto.randomUUID();
    const inline={'@odata.type':'#microsoft.graph.fileAttachment',contentId:cid,isInline:true,
       name:'omni-signature.'+(marker[2]==='image/png'?'png':'jpg'),contentType:marker[2],contentBytes:marker[3]};
    if(method==='PATCH'){
      const identity=CCProfiles.epoch;
      const draft=await g(path.split('?')[0]+'?$select=isDraft');
      CCProfiles.stable(identity);
      if(draft?.isDraft!==true)throw Error('Outlook did not confirm this message is a draft.');
      await prior.call(this,path.split('?')[0]+'/attachments',{method:'POST',body:inline},...args);
      CCProfiles.stable(identity);
    }
    const body={...value,body:{...value.body,content:value.body.content.replace(picturePattern,'$1cid:'+cid+'$4')}};
    if(method==='POST')body.attachments=[...(body.attachments||[]),inline];
    return prior.call(this,path,{...options,body},...args);
  };
})();

/* Field calculators and internal build requests share the regular Tools shell. */
(() => {
  const toolNames=[['gas34','Gas pipe sizer'],['ductulator34','Ductulator'],['geometry34','Geometry'],['fittings34','Duct fittings'],['buildfile34','Build and file']];
  const routes=subsOf,previous=VD.tools,calcs=CCFieldCalcs34,toolNav=DYN.tools;
  DYN.tools=()=>{const rows=toolNav();return rows.concat(toolNames.filter(([id])=>!rows.some(r=>r[0]===id)));};
  const seattle='https://www.seattle.gov/documents/Departments/SDCI/Codes/FuelGasCode/2021SFGCChapter4.pdf';
  const field=(label,name,value,step='any')=>'<label>'+label+'<input type="number" min="0.001" required step="'+step+'" name="'+name+'" value="'+value+'"></label>';
  const choice=(label,name,values)=>'<label>'+label+'<select name="'+name+'">'+values.map(([key,text])=>'<option value="'+key+'">'+text+'</option>').join('')+'</select></label>';
  const shell=(title,help,form)=>'<section class="section31 field-tool34"><h2>'+title+'</h2><p>'+help+
   '</p><form data-calc34="'+form.key+'"><div class="field-grid34">'+form.fields+'</div><button class="btn pri" type="submit">Calculate</button>'+
   '<output class="calc-output34" aria-live="polite"></output></form></section>';
  const approvals='<label class="field-check34"><input type="checkbox" name="confirmed" required> These conditions match the design.</label>';
  function gasPage(){
   const table=(id,title,help)=>shell(title,help,{
    key:id,fields:field('Developed design length (ft)','length',40)+field('Demand (CFH at 0.60 specific gravity)','flow',120)+approvals
   });
   return '<h2>Gas pipe sizer</h2><p>Reference sizing for Schedule 40 steel pipe and natural gas. Use the design length required by the selected sizing method. Confirm available pressure, regulator layout, gas properties, allowable loss, and local requirements before installation.</p>'+
    source1204(seattle,'Seattle Fuel Gas Code, Chapter 4')+
    '<div class="two31">'+table('gas-low','Less than 2 psi','Table 402.4(2). 0.5 in. w.c. allowable drop.')+
    table('gas-two','2 psi','Table 402.4(5). 1.0 psi allowable drop in a qualifying distribution section with the required regulators.')+'</div>'+
    shell('Water pipe velocity','Use the actual inside diameter. The output is velocity, and does not size a system for friction or pressure.',{key:'water',fields:field('US gallons per minute','gpm',10)+field('Inside diameter (in)','diameter',1)});
  }
  function slider(name,text,min,max,value,step=1){
   return '<label>'+text+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" required><input type="range" min="'+min+'" max="'+max+'" step="'+step+
    '" value="'+value+'" data-calc-slider34="'+name+'" aria-label="'+text+' slider"></label>';
  }
  function ductPage(){
   return '<div class="seg" role="group" aria-label="Duct cross section">'+[['round','Round'],['rect','Rectangular'],['flex','Flex'],['oval','Flat oval']]
    .map(([id,title])=>'<button class="btn" data-x="ductShape34" data-shape="'+id+'" aria-pressed="'+(ductShape===id)+'">'+title+'</button>').join('')+'</div>'+
    shell('Ductulator','Slide or enter airflow and size. The result separates FPM and straight-run static pressure loss. Fittings, equipment and installed flex conditions require their own data.',
    {key:'duct',fields:slider('cfm','Airflow (CFM)',10,12000,500)+slider('width',ductShape==='round'||ductShape==='flex'?'Inside diameter (in)':'Width (in)',2,96,10,.25)+
     (['rect','oval'].includes(ductShape)?slider('height','Height (in)',2,96,8,.25):'')+
     field('Run length (ft)','length',100)+(ductShape==='flex'?'<label>Manufacturer rating (in. w.c. per 100 ft at this flow/size)<input type="number" name="rated" min="0" step="any"></label>':'')});
  }
  function geoPage(){
   const blocks=[
    ['angle','Angle and slope',field('Rise','a',3)+field('Run','b',4)],
    ['circle','Circle',field('Radius','a',6)],
    ['square','Square',field('Side','a',6)],
    ['triangle','Triangle',field('Side A','a',3)+field('Side B','b',4)+field('Side C','c',5)]
   ];
   return '<div class="two31">'+blocks.map(([key,title,fields])=>shell(title,'Use a consistent length unit. Area will use the square of that unit.',{key,fields})).join('')+'</div>';
  }
  const fittingPage=()=>shell('Duct fittings','Estimate centered fitting dimensions and sheet area for quoting. Confirm seams, allowances and shop tolerances with QuickTin.',{
    key:'fitting',fields:choice('Fitting','kind',[['straight','Rectangular straight'],['transition','Centered rectangular transition'],['elbow','90° elbow']])+
    field('Inlet width (in)','width',12)+field('Inlet height (in)','height',8)+field('Outlet width (in, transition)','width2',10)+
    field('Outlet height (in, transition)','height2',6)+field('Length or elbow centerline radius (in)','length',18)
   })+'<button class="btn" data-x="go" data-tab="tools" data-s="duct">Open QuickTin Duct Pricer</button>';
  let ductShape='round';
  X.ductShape34=d=>{if(['round','rect','flex','oval'].includes(d.shape)){ductShape=d.shape;return render();}};
  document.addEventListener('input',event=>{
    const slider=event.target.closest('[data-calc-slider34]');
    if(slider){slider.parentElement.querySelector('input[name="'+slider.dataset.calcSlider34+'"]').value=slider.value;return;}
    const node=event.target;
    const paired=node.form?.querySelector('[data-calc-slider34="'+CSS.escape(node.name||'')+'"]');
    if(paired)paired.value=node.value;
  });
  document.addEventListener('submit',event=>{
    const form=event.target,mode=form.dataset?.calc34;
    if(!mode)return;
    event.preventDefault();
    const input=new FormData(form),n=key=>input.get(key)===''||input.get(key)==null?NaN:Number(input.get(key));
    const output=form.querySelector('output'), fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:3});
    let values;
    if(mode.startsWith('gas-')){
      if(input.get('confirmed')!=='on')return;
      const size=calcs.gas(mode.slice(4),n('length'),n('flow'));
      if(!size||size.reason){output.textContent=size?.reason||'Enter valid positive inputs.';return;}
      values={'Table size':size.diameter+' in','Length row':size.length+' ft','Table capacity':fmt.format(size.capacity)+' CFH'};
    }else if(mode==='duct'){
      const r=calcs.duct(ductShape,n('cfm'),n('width'),n('height'),n('length'),n('rated'));
      if(r)values={'Velocity':fmt.format(r.velocity)+' FPM','Area':fmt.format(r.area)+' sq ft',
       'Friction rate':r.rate===null?'Enter a manufacturer rating':fmt.format(r.rate)+' in. w.c. per 100 ft',
       'Straight-run loss':r.loss===null?'Not calculated':fmt.format(r.loss)+' in. w.c.'};
    }else if(mode==='water'){
      const speed=calcs.water(n('gpm'),n('diameter'));
      if(speed!==null)values={'Velocity':fmt.format(speed)+' ft/s'};
    }else if(mode==='fitting')values=calcs.fitting(input.get('kind'),n('width'),n('height'),n('width2'),n('height2'),n('length'));
    else values=calcs.geometry(mode,n('a'),n('b'),n('c'));
    output.innerHTML=values?Object.entries(values).map(([key,value])=>fact18(key,typeof value==='number'?fmt.format(value):value)).join(''):
     '<p>Enter valid dimensions for this shape.</p>';
  });
  const builders={
   controls:{label:'Controls drawings / project builder',skill:'omni-plan-takeoff-and-quotes',reference:'controls-set-gen/README.md'},
   manual:{label:'Project manual',skill:'omni-installer-manual',reference:'job-manuals/Job Manual SOP.md'},
   closeout:{label:'Closeout package',skill:'omni-closeout-package',reference:'dispatch/README.md'}
  };
  let jobs34=new Map();
  function resultLink(file,id){
   if(typeof file!=='string'||!file.startsWith(ROOT+'/dispatch/artifacts/'+id+'/')||file.includes('..')||file.includes('\\'))return '';
   const url='https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+file.split('/').map(encodeURIComponent).join('/');
   return '<p>'+source1204(url,'Open '+esc(file.split('/').pop()))+'</p>';
  }
  const renderBuild=async()=>{
   if(!CCProfiles.owner())return '<h2>Build and file</h2><p>Tom’s board can submit internal engineering build requests.</p>';
   const data=await L.jobBoard();
   const jobs=(data.jobs||[]).filter(row=>row.key||row.number||row.jobNumber).sort((a,b)=>String(a.key||a.number||a.jobNumber).localeCompare(String(b.key||b.number||b.jobNumber),'en',{numeric:true}));
   jobs34=new Map(jobs.map(row=>[String(row.key||row.number||row.jobNumber),row]));
   const recent=[...CCResults31.records.values()].filter(r=>r.handler==='buildFile34'&&r.jobId).sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,20);
   const ledger=recent.map(r=>'<article class="card"><h3>'+esc(r.title)+'</h3>'+fact18('Status',r.status)+
    '<button class="btn" data-x="buildReceipt34" data-id="'+esc(r.jobId)+'">Check result</button></article>').join('');
   return '<h2>Build and file</h2><p>Internal engineering artifacts are filed to the job request’s private SharePoint output folder.</p><div class="card-grid31">'+
    Object.entries(builders).map(([key,task])=>'<article class="card"><h3>'+esc(task.label)+'</h3><label>Job<select data-builder-job34><option value="">Choose a job</option>'+
    [...jobs34].map(([id,r])=>'<option value="'+esc(id)+'">'+esc('#'+id+' '+(r.name||r.jobName||r.job?.meta?.jobName||''))+'</option>').join('')+
    '</select></label><label>Notes<textarea data-builder-notes34 rows="4" maxlength="2000"></textarea></label><button class="btn pri" data-x="buildFile34" data-build="'+key+'">Build</button></article>').join('')+
    '</div><h2>Recent requests</h2>'+ledger;
  };
  X.buildFile34=async(d,button)=>{
   const task=builders[d.build],card=button.closest('.card'),jobNo=card?.querySelector('[data-builder-job34]')?.value;
   const epoch=CCProfiles.epoch,row=jobs34.get(jobNo);
   if(!CCProfiles.owner()||!task||!row)throw Error('Select an available job on Tom’s board.');
   const notes=String(card.querySelector('[data-builder-notes34]').value||'').trim().slice(0,2000);
   const title=task.label+' #'+jobNo+' '+String(row.name||row.jobName||'').slice(0,120);
   const id='r34-build-'+crypto.randomUUID(),folder=ROOT+'/dispatch/artifacts/'+id;
   const base=ROOT+'/plugin/omni-mechanical-1.13.0.plugin';
   const spec={id,lane:'claude-eng',title,brief:{
    what:'Use '+task.skill+' and the supplied procedure to prepare '+title+'. File internal output to SharePoint only. No email, Teams, text, deletion, customer-facing output, QuickBooks writes, or BuildOps writes. Read the matching verified job source and keep actual supplied inputs and design assumptions explicit. '+(notes?'Operator notes: '+notes:''),
    inputs:[base,ROOT+'/'+task.reference,ROOT+'/dispatch/README.md'],
    done_when:'A verified internal artifact for the selected job is filed to the output folder and the dispatcher result links to it.',
    return_lines:8
   },outputs:[folder+'/'],approvals:'none',created_by:CCProfiles.email,created_at:new Date().toISOString()};
   const path=spItem(ROOT+'/dispatch/inbox/'+id+'.json')+'/content?@microsoft.graph.conflictBehavior=fail';
   await gw(path,{method:'PUT',headers:{'If-Match':'0','Content-Type':'application/json'},body:spec},['Files.ReadWrite.All'],'Queueing the internal build');
   CCProfiles.stable(epoch);
   const receipt=await spJSON(ROOT+'/dispatch/inbox/'+id+'.json','no-store').catch(()=>null);
   if(receipt?.id&&receipt.id!==id)throw Error('Dispatch intake returned the wrong request ID.');
   sheet('<h2>Build queued</h2><p>'+esc(title)+'</p><p>Track it under Recent requests.</p>');
   return {result31:{pending:true,jobId:id,message:'Engineering build queued for '+jobNo+'.'}};
  };
  X.buildReceipt34=async d=>{
   if(!CCProfiles.owner()||!/^r34-build-[0-9a-f-]{36}$/.test(d.id))throw Error('Build request identity is invalid.');
   const receipt=await spJSON(ROOT+'/dispatch/done/'+d.id+'.json','no-store').catch(error=>{
    if(error.status===404||/itemNotFound/.test(error.message))return null;
    throw error;
   });
   if(!receipt){sheet('<h2>Awaiting engineering</h2><p>No terminal receipt has been written yet.</p>');return;}
   if(receipt.id!==d.id)throw Error('The dispatcher result belongs to another request.');
   sheet('<h2>'+esc(receipt.status)+'</h2><p>'+esc(String(receipt.summary||''))+'</p>'+
    (receipt.needs_tom?'<p>'+esc(receipt.needs_tom)+'</p>':'')+(receipt.outputs||[]).map(p=>resultLink(p,d.id)).join(''));
  };
  subsOf=function(tab){
    const rows=routes(tab);
    return tab==='tools'?rows.concat(toolNames.filter(([id])=>!rows.some(r=>r[0]===id))):rows;
  };
  const custom={gas34:gasPage,ductulator34:ductPage,geometry34:geoPage,fittings34:fittingPage,buildfile34:renderBuild};
  VD.tools=async id=>custom[id]?custom[id]():previous(id);
  const before=CCNativeTool.mount;
  CCNativeTool.mount=async function(id,host,options){
    const result=await before.call(this,id,host,options);
    const root=host?.shadowRoot;
    if(root&&!root.querySelector('[data-tools-style34]')){
      const style=document.createElement('style');style.dataset.toolsStyle34='';
      style.textContent='label{line-height:1.45} :is(input,select,textarea){box-sizing:border-box;max-width:100%} :is(button,.btn){min-height:36px} summary{cursor:pointer} :is(.row,.acts){gap:8px}';
      root.append(style);
    }
    return result;
  };
  const changed=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){jobs34.clear();return changed?.apply(this,args);};
})();
