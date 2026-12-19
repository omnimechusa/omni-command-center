/* Shared controls and navigation for the public shell and installed board. */
'use strict';
(() => {
  const nav = document.getElementById('sub');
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

  let sections = [];
  function addJump() {
    nav.querySelector('.jump-menu34')?.remove();
    if (sections.length < 2 || !sections[0].node.isConnected) return;
    const menu = document.createElement('select');
    menu.className = 'jump-menu34';
    menu.setAttribute('aria-label', 'Jump to section');
    menu.add(new Option('Jump to section', ''));
    sections.forEach(({label}, index) => menu.add(new Option(label, String(index))));
    menu.onchange = () => {
      if (menu.value === '') return;
      const {node} = sections[Number(menu.value)];
      for (let parent = node; parent && parent !== view; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
      node.scrollIntoView({block: 'start'});
      menu.value = '';
    };
    nav.prepend(menu);
  }

  function decorate() {
    const root = view.querySelector(':scope > .drawer-shell18 > .drawer-main18') || view;
    sections = [...root.querySelectorAll(':scope > details, :scope > .section31, :scope > h2, :scope > section')]
      .map(node => ({node, label: (node.matches('h2') ? node : node.querySelector(':scope > summary, :scope > h2'))?.textContent.trim()}))
      .filter(({label}) => label && label.length <= 100)
      .slice(0, 12);
    sections.forEach(({node}) => { node.dataset.jump34 = ''; });
    addJump();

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

  const draw = drawer18;
  drawer18 = function (id, label, count, body, main) {
    const html = draw(id, label, count, body, main);
    if (label !== 'Needs attention' && label !== 'Leads') return html;
    const open = store.get('drawer18.' + id, matchMedia('(min-width: 900px)').matches);
    const template = document.createElement('template');
    template.innerHTML = html;
    const shell = template.content.firstElementChild;
    shell.classList.toggle('drawer-open18', open);
    shell.querySelector('.drawer-panel18').hidden = !open;
    const toggle = shell.querySelector('.drawer-edge18');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-controls', 'drawer-panel18-' + id);
    return shell.outerHTML;
  };

  const paint = paintNav;
  paintNav = function () {
    paint();
    if (cur.tab !== 'command') nav.querySelector('[data-s="act"]')?.remove();
    addJump();
  };
  const previousRender = render;
  render = async function (...args) {
    await previousRender.apply(this, args);
    decorate();
  };
})();

/* Command aggregates the existing role-scoped action sources. */
(() => {
  const renderToday=V.command_today;
  V.command_today=async function () {
    const identity=CCProfiles.epoch;
    const [html,messages]=await Promise.all([renderToday(),CCProfiles.owner()?L.checkins().catch(()=>[]):[]]);
    CCProfiles.stable(identity);
    const doc=new DOMParser().parseFromString(html,'text/html');
    const previous=doc.querySelector('.dashboard24');
    if (!previous) return html;
    const now=Date.now();
    const checkins=messages.filter(m=>Date.parse(m.receivedDateTime)>now-3*86400000)
      .flatMap(m=>parseCheckins(m).map(r=>String(r.title||'')).filter(Boolean));
    const panels=new Map(main18.filter(tab=>CCProfiles.allowedTab(tab)).map(tab=>[tab,[]]));
    const seen=new Set();
    const countRows=(tab, rows)=>{
      for(const row of rows) {
        const key=tab+'|'+row.textContent.trim();
        if (!seen.has(key)) {
          seen.add(key);
          panels.get(tab)?.push(row.outerHTML);
        }
      }
    };
    for(const row of previous.querySelectorAll('[data-x="openItem24"]')) {
      if(row.dataset.s==='checkins'&&!checkins.some(title=>row.textContent.trim().startsWith(title)))continue;
      countRows(row.dataset.tab,[row]);
    }
    if(!CCProfiles.owner())countRows('command',previous.querySelectorAll('.dashboard-scroll24 > :is(article,button,a)'));
    const inventory=[];
    for(const [tab,rows] of panels) {
      const name=names18[tab]||tab;
      const existing=new Set([...previous.querySelectorAll('[data-x="openItem24"][data-tab="'+tab+'"]')].map(n=>n.dataset.s));
      for(const [key,label] of subsOf(tab)) {
        if (['act','today','checkins'].includes(key) || existing.has(key)) continue;
        const count=Number(BADGE[tab+'_'+key]);
        if(count>0)rows.push('<button class="btn" data-x="go" data-tab="'+esc(tab)+'" data-s="'+esc(key)+'">'+esc(label)+' ('+count+')</button>');
      }
      inventory.push({tab,name,rows});
    }
    const summary='<div class="needs-summary34" aria-label="Needs You by board">'+inventory.map(({tab,name,rows})=>
      '<a class="btn" href="#needs34-'+esc(tab)+'">'+esc(name)+' <b>'+rows.length+'</b></a>').join('')+'</div>';
    const boxes='<div class="dashboard24 needs-board34">'+inventory.map(({tab,name,rows})=>
      '<section class="dashboard-box24" id="needs34-'+esc(tab)+'"><h2>'+esc(name)+'</h2><div class="dashboard-scroll24">'+(rows.join('')||'<p>No items awaiting you.</p>')+'</div></section>').join('')+'</div>';
    const errors=previous.querySelector('.band24-source-errors')?.outerHTML||'';
    previous.insertAdjacentHTML('beforebegin',summary+boxes+errors);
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
    const today=todayYMD(),last=feed.week_end||today;
    const visits=(feed.visits||[]).filter(v=>CCOperations21.inFamily(v.department,family)&&dayOf(v))
      .sort((a,b)=>String(a.scheduled_local).localeCompare(String(b.scheduled_local)));
    const active=visits.filter(v=>!/^\s*(?:completed|complete|closed|cancelled|canceled|resolved)\s*$/i.test(v.status||''));
    const needs=lead?leadTimes.rowsFrom(lead,family.toLowerCase()).filter(r=>!CCRestore27.leadClosed(r)&&r.neededBy&&r.neededBy<=last):[];
    const materials='<section class="section31"><h2>Needed this week</h2><div class="card-grid31">'+
      (needs.map(row=>'<article class="card warn"><h3>'+esc(row.job||'Unassigned')+'</h3><p>'+esc(row.item||'')+'</p><p>'+
       esc(row.neededBy)+' · '+esc(row.status||'')+'</p><button class="btn" data-x="go" data-tab="'+family.toLowerCase()+
       '" data-s="materials">Open Materials</button></article>').join('')||(lead?'<p>No open material needs are dated in this range.</p>':'<p>Materials source unavailable.</p>'))+'</div></section>';
    return CCService31.freshness('dispatch/week.json',feed)+
      area('Today',active.filter(v=>dayOf(v)===today),'No remaining visits today.')+
      area('This week',active.filter(v=>dayOf(v)>=today&&dayOf(v)<=last),'No remaining visits in this feed week.')+
      materials+area('Site readiness',active.filter(v=>v.on_hold||v.delayed),'No active hold or delay in the feed.')+
      area('Coming up',active.filter(v=>dayOf(v)>last),'The dispatch feed has no later visits.');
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
  const section=(title,body)=>'<section class="section31"><h2>'+title+'</h2>'+body+'</section>';
  const deferred=(title,key)=>'<details class="section31" data-sales-detail34="'+key+'"><summary>'+title+'</summary><div role="status">Loading…</div></details>';
  const layout=(a,b)=>'<div class="two31 sales-columns34"><div>'+a+'</div><div>'+b+'</div></div>';
  const strip=html=>CCService31.noLeads(html);
  const empty=message=>'<p>'+esc(message)+'</p>';
  function simple(rows,category){
    return rows.map(row=>{
      const name=row.job||row.jobName||row.customerPropertyName||row.name||row.quoteNumber||row.no||category;
      const number=row.jobNumber||row.job_no||row.quoteNumber||row.quote_no||row.no;
      const detail=row.description||row.issueDescription||row.summary;
      return '<article class="card"><h3>'+(number?'<span class="job-number34">'+esc('#'+number)+'</span> ':'')+
        esc(name)+'</h3>'+fact18('Status',row.status||row.internalApprovalStatus)+
        fact18('Sent',row.sent_date||row.sentDate)+
        (detail?'<p>'+esc(detail)+'</p>':'')+source1204(row.webUrl||row.url||row.thread,'Open source')+'</article>';
    }).join('')||empty('No matching records in the current source.');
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

  V.sales_construction=async()=>{
    const followups=strip(await V.sales_followups());
    return leadDrawer18('construction',layout(section('Follow-ups',followups)+deferred('Active bids','due')+deferred('Might bid','mightbid'),
      deferred('Submitted','submitted')+deferred('On hold','hold')));
  };
  V.sales_service=async()=>{
    const [quoteFeed,agreementFeed,followupFeed]=await Promise.all([
      boardRead18('maint/quotes.json'),boardRead18('maint/agreements.json'),L.followups()
    ]);
    const quotes=CCMaint.docs(quoteFeed);
    const agreements=CCMaint.docs(agreementFeed);
    const pending=CCSalesPolicy31.rows(followupFeed).filter(row=>/^(?:service|maintenance|agreement)$/i.test(row.kind||''));
    const agreementRows=pending.filter(row=>row.agreementId||row.serviceAgreementId||
      /agreement/i.test([row.kind,row.job,row.summary].filter(Boolean).join(' ')));
    const sent=row=>Boolean(row.sent_date||row.sentDate)||/sent|submitted/i.test(row.status||'');
    const won=row=>/sold|won|approved|accepted|complete/i.test(row.status||'');
    const lost=row=>/lost|cancel|declin|reject|expired/i.test(row.status||'');
    const follow=rows=>rows.filter(row=>sent(row)&&!won(row)&&!lost(row));
    const quoteFollow=follow(quotes).map(q=>({...q,sentDate:quoteDate18(q)}));
    const agreementFollow=follow(agreementRows);
    const fromPending=rows=>rows.map(row=>row.draft||row.contact?fuCard(row,row.estimator):simple([row],'Maintenance agreement')).join('');
    const left=section('Follow-ups','<h3>Quotes</h3>'+simple(quoteFollow,'Service quote')+
      '<h3>Sent agreements</h3>'+(fromPending(agreementFollow)||empty('No agreement follow-up is identified by the available sent records.')))+
      section('Active bidding jobs',simple(quotes.filter(row=>!sent(row)&&!won(row)&&!lost(row)),'Service quote'))+
      section('Active bidding agreements',simple(agreementRows.filter(row=>!sent(row)&&!won(row)&&!lost(row)),'Service agreement'))+
      deferred('Quotes awaiting approval and quote reference','approvals');
    const right=section('Submitted jobs',simple(quotes.filter(sent),'Service quote'))+
      section('Submitted agreements',simple(agreementRows.filter(sent),'Service agreement'))+
      deferred('Sold jobs and existing job records','jobs')+
      section('Sold agreements',simple(agreements,'Service agreement'))+deferred('Agreement scheduling and visit history','agreements')+
      section('Lost',simple([...quotes,...agreementRows].filter(lost),'Service proposal'));
    return leadDrawer18('service',layout(left,right));
  };
})();
