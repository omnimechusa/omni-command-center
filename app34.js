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
    if (label !== 'Needs attention' && label !== 'Leads' && !id.startsWith('marketing34-') && !id.startsWith('permits34-') && !id.startsWith('uniforms34-')) return html;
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

/* Finance data comes from private JSON accessed by the signed-in board account. */
(() => {
  const routes=subsOf,home=home18,cashBefore=V.finance_cash,score=V.finance_score,paymentMix=V.finance_paymix;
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
    const names={'cash':'Cash','ar':'A/R & A/P','collections':'Collections','pl':'P&L','plan':'2027 Plan','paymix':'Payment Mix','log':'QBO change log'};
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
  V.finance_cash=async()=>{
    if(!CCProfiles.owner())return cashBefore();
    const [html,source]=await Promise.all([cashBefore(),readPrivate('ar-latest.json').catch(()=>null)]);
    const doc=new DOMParser().parseFromString(html,'text/html'),bank=source?.cash;
    // The QuickBooks register reports ledger balances. Keep Savings separate.
    const checking=[...doc.querySelectorAll('.bank-accounts26 > article')].find(node=>/checking/i.test(node.querySelector('h3')?.textContent||''));
    checking?.remove();
    const head='<article class="card"><h3>Checking account · bank balance</h3><p class="amt">'+cashLabel(bank?.wafd)+
      '</p><small>WaFd bank amount in the dated AP approval report · '+financialDate(bank?.reportDate)+'</small></article>';
    return head+doc.body.innerHTML;
  };
  V.finance_paymix=async()=>{
    const own=await paymentMix();
    if(!CCProfiles.allowedTab('finance','score'))return own;
    return own+'<section class="section31"><h2>Scorecard</h2>'+await score()+'</section>';
  };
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
    if(!id||!customer||!Number.isFinite(Date.parse(reportAt)))return false;
    const after=Date.parse(reportAt),matched=new Map();
    for(const receipt of receipts||[]){
      const on=Date.parse(receipt.confirmedAt||receipt.date);
      if(!receipt.id||receipt.status!=='cleared'||String(receipt.invoiceNumber)!==id||
       normalize(receipt.customer)!==customer||on<after||!Number.isFinite(on)||cents(receipt.appliedAmount)<=0)continue;
      matched.set(String(receipt.id),cents(receipt.appliedAmount));
    }
    return [...matched.values()].reduce((a,b)=>a+b,0)>=cents(row.open);
  }
  const loadInvoiceData=async()=>{
    const [seed,legacy,receipts,state,aggregate]=await Promise.all([
      optional('collections-invoices34.json'),readPrivate('qbo/feed.json').catch(()=>null),
      optional('collections-deposits34.json'),optional(statePath),readPrivate('ar-latest.json')
    ]);
    const fresh=[aggregate.collections,seed].filter(row=>row?.verifiedComplete).sort((a,b)=>Date.parse(b.asOf)-Date.parse(a.asOf))[0];
    const rows=fresh?.invoices||legacy?.ar?.invoices||[], at=fresh?.asOf||legacy?.asOf;
    const current=Boolean(fresh?.verifiedComplete&&Date.now()-Date.parse(at)<4*86400000);
    const open=rows.filter(row=>cents(row.open)>0).filter(row=>!exactPaid(row,at,receipts?.receipts));
    return {open,at,current,state:state?.docs||{},reconciled:rows.length-open.length};
  };
  const byDue=(a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))||String(a.num||'').localeCompare(String(b.num||''));
  const rowText=row=>'Could you confirm the payment status for invoice '+String(row.num||row.id||'')+
   ' for '+cashLabel(+row.open)+(row.due?' (due '+row.due+')':'')+'? If payment is already on the way, please share the date and reference. Thanks!';
  const draftSubject=row=>'Payment follow-up · invoice '+String(row.num||row.id||'');
  let invoiceMap=new Map();
  V.finance_collections=async()=>{
    if(!isTom())throw Error('Collections is restricted to Tom’s board.');
    const ledger=await loadInvoiceData();
    invoiceMap=new Map(ledger.open.map(row=>[invoiceId(row),row]));
    const now=Date.now();
    const cards=ledger.open.filter(row=>{
      const state=ledger.state[invoiceId(row)];
      return state?.status!=='dismissed'&&!(Date.parse(state?.until)>now);
    }).sort(byDue);
    const controls=(id,current)=>(current?'<button class="btn pri" data-x="collectionsDraft34" data-id="'+esc(id)+'">Create draft</button>':'')+
      '<button class="btn" data-x="collectionsState34" data-action="dismissed" data-id="'+esc(id)+'" aria-label="Dismiss invoice follow-up">&#215;</button>'+
      [1,3,7,14,30].map(n=>'<button class="btn" data-x="collectionsState34" data-action="snooze" data-days="'+n+'" data-id="'+esc(id)+'">'+n+' day'+(n===1?'':'s')+'</button>').join('');
    return '<h2>Collections</h2><p>Invoice detail '+financialDate(ledger.at)+'</p>'+
     (ledger.current?'':'<article class="card warn"><h3>Invoice detail needs a fresh, complete export</h3><p>Historical invoice references are shown below. Draft creation is paused.</p></article>')+
     '<div class="card-grid31">'+(cards.map(row=>{
      const id=invoiceId(row);
      return '<article class="card"><h3>'+esc(row.c||row.customer||'Customer')+'</h3>'+fact18('Invoice',row.num||row.id)+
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
    for(const h of doc.querySelectorAll('h2'))if(/Invoices by due week|Past due by customer/i.test(h.textContent)){
      if(h.nextElementSibling?.matches('table,.tbl,.tblwrap6'))h.nextElementSibling.remove();
      h.remove();
    }
    return '<section class="section31"><h2>Open invoice detail</h2><p>'+financialDate(ledger.at)+
      ' · '+ledger.reconciled+' reconciled or zero-balance rows excluded</p>'+bars('Open invoices by age',[...buckets])+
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
    const [saved,html,mail]=await Promise.all([leadSource(),previousLeads(),CCProfiles.owner()?L.leads().catch(()=>[]):[]]);
    const epoch=CCProfiles.epoch;
    const live=mail.filter(m=>m.id).map(m=>({id:m.id,title:m.subject,date:m.receivedDateTime,url:m.webLink}));
    const values=new Map(live.map(row=>[row.id,row]));
    for(const row of docsOf(saved))values.set(row.id,{...values.get(row.id),...row});
    CCProfiles.stable(epoch);
    leads34.clear();
    const ordered=[...values.values()].sort((a,b)=>Number(Boolean(a.source))-Number(Boolean(b.source))||String(b.date||'').localeCompare(String(a.date||'')));
    const cards=ordered.map(row=>{
      leads34.set(row.id,row);
      const controls=!row.source&&CCProfiles.owner()?'<div class="acts">'+sources.map(source=>
       '<button class="btn" data-x="leadSource34" data-id="'+esc(row.id)+'" data-source="'+esc(source)+'">'+esc(source)+'</button>').join('')+'</div>':'';
      return '<article class="card '+(!row.source?'warn':'')+'"><h3>'+esc(row.title||'Lead')+'</h3>'+
       fact18('Source',row.source||'Choose source')+fact18('Date',String(row.date||'').slice(0,10))+
       source1204(row.url,'Open source')+controls+'</article>';
    });
    return side('leads','Leads by source',totals(count(ordered,r=>r.source)),
      '<h2>Permanent lead list</h2>'+(cards.join('')||'<p>No lead records are published.</p>')+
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
  V.marketing_ideas=async()=>{
    const [html,research]=await Promise.all([ideas(),boardRead18('marketing/research34.json').catch(()=>null)]);
    const cards=(research?.ideas||[]).map(r=>'<article class="card"><h3>'+esc(r.title)+'</h3>'+
      fact18('Audience',r.audience)+'<p>'+esc(r.angle)+'</p>'+source1204(r.source,'Research source')+'</article>').join('');
    return (cards?'<section class="section31"><h2>Recently researched ideas</h2><small>'+esc(research.checkedAt.slice(0,10))+'</small><div class="card-grid31">'+cards+'</div></section>':'')+html;
  };
  V.marketing_systems=async()=>{
    const [html,feed]=await Promise.all([systems(),dbLoad('content','findings',5).catch(()=>({docs:{}}))]);
    const docs=docsOf(feed),parsed=new DOMParser().parseFromString(html,'text/html');
    for(const card of parsed.querySelectorAll('.card')){
      const title=card.querySelector('.t')?.textContent.trim();
      const row=docs.find(r=>(r.title||r.subject)===title);
      if(!row)continue;
      const when=row.checkedAt||row.lastVerifiedAt;
      const stamp=when?new Date(when).toLocaleString():'Not recorded';
      card.insertAdjacentHTML('beforeend',fact18('Last source recheck',stamp)+
        fact18('Fix',row.proposedFix||row.fix)+fact18('Consequence',row.consequence||row.impact));
    }
    return parsed.body.innerHTML;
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
      return drawer18('permits34-'+key,'Portals',0,portals,html);
    };
  }
  const baseSubs=subsOf;
  subsOf=function(area){
    const rows=baseSubs(area);
    if(area==='permits'&&rows.some(([key])=>key==='review'))return rows.filter(([key])=>key!=='portals');
    if(area==='bonus'&&CCProfiles.owner())return [['commissions','Commissions'],...rows.filter(([key])=>key!=='commissions').map(([key,label])=>[key,key==='review'?'Bonus':label])];
    return rows;
  };
  names18.bonus='Profit bonus and commissions';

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
    if(history)history.insertAdjacentHTML('beforebegin',counts);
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
         fact18(row.component,money(row.earned,2))+fact18('Applied',row.appliedAt)+'</article>').join('');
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
    return '<h2>Commissions</h2><p>Workbook through '+esc(feed.asOf||'date not supplied')+'</p>'+
      source1204(feed.sourceUrl,'Open commission workbook')+
      '<div class="card-grid31">'+(feed.rules||[]).map(rule=>'<article class="card"><h3>'+esc(rule.label)+'</h3><p>'+esc(rule.basis)+'</p></article>').join('')+'</div>'+
      '<p>'+(feed.limitations||[]).map(esc).join(' ')+'</p>'+paid+months;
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
    const groups={
      idea:docsOf(main).filter(row=>lane(row)==='idea'),
      parking:docsOf(main).filter(row=>lane(row)==='parking'),
      suggestion:[...saved.values()]
    };
    ideaRows.clear();
    return '<div class="acts"><button class="btn pri" data-x="idea24" data-id="">New idea</button></div><div class="ideas-columns34">'+
     Object.entries(groups).map(([group,rows])=>{
      const sorted=rows.filter(r=>!r.movedTo&&!r._deleted).sort((a,b)=>Number(Boolean(a.skippedAt))-Number(Boolean(b.skippedAt))||String(b.createdAt||b.sourceDate||'').localeCompare(String(a.createdAt||a.sourceDate||'')));
      const card=r=>{
        ideaRows.set(group+'|'+r.id,r);
        return '<article class="card"><h3>'+esc(r.title||r.name||r.text||'Idea')+'</h3>'+
         (r.text&&r.text!==r.title?'<p>'+esc(r.text)+'</p>':'')+(r.why?'<p>'+esc(r.why)+'</p>':'')+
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
