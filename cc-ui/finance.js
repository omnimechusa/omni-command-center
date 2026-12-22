'use strict';

(() => {
  const { StatTile, Stats, Grid, ItemCard, DataTable, FixIt } = CCUI;
  const usd = value => Number.isFinite(value) ? money(value, 2) : 'Unavailable';
  const day = value => String(value || '').slice(0, 10);
  const period = value => /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value || '');
  const monthLabel = value => new Intl.DateTimeFormat('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(value + '-01T12:00:00Z'));
  const fold = (label, body, open = false) =>
    '<details class="section31"' + (open ? ' open' : '') + '><summary>' + esc(label) + '</summary>' + body + '</details>';
  const textCell = value => esc(String(value ?? ''));
  const total = values => values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100;
  const completeTotal = values => values.length && values.every(Number.isFinite) ? total(values) : null;
  const parse = html => new DOMParser().parseFromString(html, 'text/html').body;

  const previousRoutes = subsOf;
  const previousHome = home18;
  subsOf = function (area) {
    const rows = previousRoutes(area);
    if (area !== 'finance') return rows;
    const withScore = CCProfiles.allowedTab(area, 'score') && !rows.some(([key]) => key === 'score')
      ? [...rows.slice(0, CCProfiles.owner() ? 1 : 0), ['score', 'Scorecard'], ...rows.slice(CCProfiles.owner() ? 1 : 0)]
      : rows;
    return [...withScore.filter(([k])=>k==='score'),...withScore.filter(([k])=>k!=='score')].map(([key,label])=>[key,key==='pl'?'P&L':key==='plan'?'2027 Plan':label]);
  };
  home18 = function (area, key) {
    if (area === 'finance' && key === 'score') return [area, key];
    return previousHome(area, key);
  };
  CCHomes18.resolve = home18;

  // Payment Mix used to carry a second Scorecard. Preserve its native controls.
  const previousPaymix = V.finance_paymix;
  V.finance_paymix = async () => {
    const root = parse(await previousPaymix());
    for (const child of root.children) {
      if (child.matches('section') && child.firstElementChild?.textContent.trim() === 'Scorecard') child.remove();
    }
    return root.innerHTML;
  };


  // Owner-only. Keep signed download links, evidence and scores out of board caches.
  const privateOwner=()=>CCProfiles.owner()&&CCProfiles.email===CCOwner22.tom&&CCOwner22.boardIdentity()===CCOwner22.tom;
  const grade=n=>n>=90?'neon':n>=80?'green':n>=70?'amber':'red';
  const pct=n=>Math.round(n*10)/10+'%';
  const mean=nums=>nums.reduce((a,b)=>a+b,0)/nums.length;
  X.retryPrivateDrive=()=>render();
  const driveIssue=e=>privateOwner()?'<p role="alert">'+esc(e.message||String(e))+' <button class="btn" data-x="retryPrivateDrive">Retry</button></p>':'';
  async function managers(){
    if(!privateOwner())return null;
    const epoch=CCProfiles.epoch;
    const item=await g('/me/drive/root:/Omni%20Board%20Private/manager-kpis.json?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!item?.['@microsoft.graph.downloadUrl'])throw Error('Graph did not return a download link for Manager KPIs.');
    const url=new URL(item['@microsoft.graph.downloadUrl']);
    if(url.protocol!=='https:'||!url.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected drive');
    const response=await fetch(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('OneDrive download failed (HTTP '+response.status+')');
    const data=await response.json();
    CCProfiles.stable(epoch);
    return privateOwner()&&Array.isArray(data?.people)?data:null;
  }
  function marker(m){
    const bar='<progress max="100" value="'+Number(m.score)+'"></progress>';
    return '<details class="manager-marker" data-grade="'+grade(m.score)+'"><summary>'+esc(m.title)+' <strong>'+m.n+' of '+m.d+' · '+pct(m.score)+'</strong>'+bar+'</summary>'+
      (m.average!=null?'<p>'+m.average.toFixed(1)+' business days ahead · '+m.measured+' of '+m.d+' timed</p>':'')+
      (m.before?.length?'<p>Day before · '+esc(m.before.join(', '))+'</p>':'')+
      m.rows.map(r=>'<p>'+esc(r.label)+' · '+esc(r.ok===false?'Missed · ':r.ok?'Met · ':'')+esc(r.detail)+'</p>').join('')+'</details>';
  }
  function personCard(p,data){
    const hist=data.history.filter(x=>Number.isFinite(x.scores[p.key]));
    const points=hist.map((x,i)=>[4+192*i/Math.max(1,hist.length-1),44-x.scores[p.key]*0.4]);
    const trend=points.length?'<svg role="img" aria-label="Closed weeks" viewBox="0 0 200 48"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+points.join(' ')+'"/>'+points.map(([x,y],i)=>'<circle fill="currentColor" cx="'+x+'" cy="'+y+'" r="3"><title>'+esc(hist[i].end)+' · '+pct(hist[i].scores[p.key])+'</title></circle>').join('')+'</svg>':'';
    const checked=p.markers.filter(m=>m.d>0);
    const score=checked.length?mean(checked.map(m=>m.score)):null;
    return '<article class="card manager-person"><h3>'+esc(p.name)+'</h3><small>'+esc(p.role)+'</small>'+
      (score==null?'':'<div class="manager-score" data-grade="'+grade(score)+'">'+pct(score)+'</div>')+
      '<p>Week · '+checked.length+' of '+(checked.length+p.pending.length)+' checked</p>'+
      checked.map(marker).join('')+(p.pending.length?'<small>Still to come this week: '+esc(p.pending.join(', '))+'</small>':'')+
      '<p>Running average · '+(hist.length?pct(mean(hist.map(x=>x.scores[p.key])))+' · ':'')+hist.length+' of '+data.history.length+' closed weeks</p>'+trend+'</article>';
  }
  function timingTile(title,values,detail){
    if(!values?.length)return '';
    const periods=['This month','Last month'];
    function summarize(list){
      return periods.map((label,i)=>{
        const nums=list.filter(x=>x.period===i).map(x=>x.days).sort((a,b)=>a-b);
        const n=nums.length;
        if(!n)return '<p>'+label+' · No verified sends</p>';
        return '<p>'+label+' · '+mean(nums).toFixed(1)+' days average · '+mean([nums[Math.floor((n-1)/2)],nums[Math.floor(n/2)]]).toFixed(1)+' median · '+n+' of '+list.length+'</p>';
      }).join('');
    }
    return '<article class="card"><h3>'+esc(title)+'</h3>'+summarize(values)+(detail?[...new Set(values.map(v=>v.owner))].map(owner=>{
      const rows=values.filter(x=>x.owner===owner);
      return fold(owner,summarize(rows)+rows.map(x=>'<p>'+esc(x.label+' · '+x.source+' · '+x.start+' to '+x.sent+' · '+x.days.toFixed(1)+' days')+'</p>').join(''));
    }).join(''):'')+'</article>';
  }
  CCUI.salesTiming=async key=>{
    if(!privateOwner())return '';
    let data;try{data=await managers();}catch(e){return driveIssue(e);}
    return timingTile(key==='construction'?'Time to propose':'Time to quote',data?.timing?.[key],false);
  };
  X.managerCutoff=async d=>{
    if(!privateOwner()||!/^[\w-]+$/.test(d.job))return;
    const input=document.getElementById('cutoff-'+d.job);
    if(!input?.value||!input.reportValidity())return;
    const status=input.parentNode.querySelector('output');
    try{
      await g('/me/drive/root:/Omni%20Board%20Private/cutoff-'+d.job+'-'+input.value.slice(0,7)+'.json:/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({job:d.job,date:input.value,source:'Owner entry'})});
      status.textContent='Saved for the next refresh';
    }catch{status.textContent='Could not save. Try again.';}
  };
  V.bonus_managers=async()=>{
    if(!privateOwner())return '';
    let data;try{data=await managers();}catch(e){return driveIssue(e);}
    if(!data)return '<p>Waiting for private Manager KPIs.</p>';
    return '<section class="manager-kpis"><h2>Team score</h2><p>'+esc(day(data.start)+' to '+day(data.end))+' · Wednesday 10:30 AM Pacific · Data as of '+esc(day(data.updated))+'</p>'+
      '<div class="manager-grid">'+data.people.map(p=>personCard(p,data)).join('')+'</div>'+
      fold("How we're scored",'<p>Each checked marker has equal weight. Only complete, closed weeks affect the running average.</p>'+data.rules.map(x=>'<p>'+esc(x)+'</p>').join(''))+
      timingTile('Time to propose',data.timing.construction,true)+timingTile('Time to quote',data.timing.service,true)+
      (data.bids?.length?fold('Bids out on time',data.bids.map(x=>'<p>'+esc(x.label+' · '+x.detail)+'</p>').join('')):'')+
      (data.excluded?.length?fold('Over 90% billed - excluded',data.excluded.map(x=>'<p>'+esc(x.label+' / '+x.detail)+'</p>').join('')):'')+
      (data.cutoffs?.length?fold('Progress billing',data.cutoffs.map(x=>'<p>'+esc(x.job+' · '+x.name+' · ')+(x.date?esc(x.date+' · '+x.source):'<label>Cutoff needed <input type="date" id="cutoff-'+esc(x.job)+'"></label> <button class="btn" data-x="managerCutoff" data-job="'+esc(x.job)+'">Save</button><output></output>')+'</p>').join('')):'')+'</section>';
  };
  async function privateCommissions(year){
    if(!CCProfiles.owner()||CCProfiles.email!==CCOwner22.tom||CCOwner22.boardIdentity()!==CCOwner22.tom)return null;
    const epoch=CCProfiles.epoch;
    // The browser must not forward a Graph bearer to a redirected content URL.
    const item=await g('/me/drive/root:/Omni%20Board%20Private/payroll-'+year+'.json?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!item?.['@microsoft.graph.downloadUrl'])throw Error('Graph did not return a download link for payroll.');
    const download=new URL(item['@microsoft.graph.downloadUrl']);
    if(download.protocol!=='https:'||!download.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected private drive');
    const response=await fetch(download.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('OneDrive download failed (HTTP '+response.status+')');
    const data=await response.json();
    CCProfiles.stable(epoch);
    if(!Array.isArray(data?.payslips)||!data.meta?.pulled||data.meta.expected!=null&&Number(data.meta.expected)!==data.payslips.length)throw Error('Incomplete payroll');
    const ids=new Set();
    const slips=data.payslips.filter(x=>x.type==='COMMISSION').map(x=>{
      if(!x.id||ids.has(x.id)||!Number.isFinite(x.gross)||!x.employee||!x.pay_date)throw Error('Invalid commission record');
      ids.add(x.id);
      return {payee:x.employee,paid:x.gross,paidDate:x.pay_date,period:x.period_begin+' to '+x.period_end};
    });
    return {slips,asOf:data.meta.pulled};
  }
  V.bonus_commissions = async () => {
    if (!CCProfiles.owner()) throw Error('Commissions is restricted to the owner board.');
    const data = await boardRead18('bonus/commissions34.json');
    const current = todayYMD().slice(0, 7);
    const date = new Date(current + '-01T12:00:00Z');
    const quarterStart = current.slice(0, 5) + String(Math.floor(date.getUTCMonth() / 3) * 3 + 1).padStart(2, '0');
    date.setUTCMonth(date.getUTCMonth() - 1);
    const last = date.toISOString().slice(0, 7);
    const entries = (data.commissionEntries || []).filter(row => period(row.month) && row.month <= current);
    const months = [...new Set([current, last, ...(data.coverageMonths || []), ...entries.map(row => row.month)])]
      .filter(month => period(month) && month <= current).sort().reverse();
    const prior = entries.filter(row => row.month === last);
    const projections = (data.projections || []).filter(row =>
      period(row.month) && row.month > current && Number.isFinite(row.amount))
      .sort((a, b) => a.month.localeCompare(b.month));
    const next = projections[0]?.month;

    // Partial ledgers and undated payroll evidence cannot establish company-wide balances.
    const coverage = data.reconciledCoverage || {};
    const backOwed = coverage.backOwedThrough === current && entries.length &&
      entries.every(row => Number.isFinite(row.earned) && Number.isFinite(row.paid))
      ? total(entries.map(row => Math.max(0, row.earned - row.paid))) : null;
    const paidThisQuarter = coverage.paidThrough === todayYMD()
      ? total(entries.filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.paidDate || '') &&
        row.paidDate.slice(0, 7) >= quarterStart && row.paidDate <= todayYMD() && Number.isFinite(row.paid))
        .map(row => row.paid)) : null;
    const ledger = data.jobPaidSnapshots || [];
    const purchases = (data.commissionPurchases39 || []).filter(r => Number.isFinite(r.paid));
    let source,issue;try{source=await privateCommissions(current.slice(0,4));}catch(e){issue=driveIssue(e);}
    const payroll=source?.slips||[];
    const asOf = new Date(day(data.asOf) + 'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric'});
    const amount = n => Number.isFinite(n) ? usd(n) : '\u2014';
    const quarter=payroll.filter(r=>r.paidDate.slice(0,7)>=quarterStart && r.paidDate<=todayYMD());
    const tiles = Stats([
      StatTile(amount(backOwed ?? completeTotal(ledger.map(x=>x.owed))), backOwed == null ? 'Job balances owed as of '+asOf : 'Total back owed'),
      StatTile(amount(completeTotal(prior.map(row => row.earned))), monthLabel(last)+' commissions'),
      StatTile(amount(source?total(quarter.map(r=>r.paid)):null),'Gross commissions paid this quarter'),
      StatTile(amount(next ? total(projections.filter(row => row.month === next).map(row => row.amount)) : null),
        next ? 'Next projection - ' + monthLabel(next) : 'Next projection')
    ].join(''));
    const terms = data.programRules || {};
    const rates = [['Standard',terms.salesStandard],['Competitive',terms.salesCompetitive],['Finder',terms.finder],['Manager',terms.salesManager]].filter(([,n])=>Number.isFinite(n));
    const more = (rates.length ? fold('Commission rates',Stats(rates.map(([k,n])=>StatTile(Number((n*100).toFixed(3))+'%',k)).join(''))) : '') +
      (ledger.length ? fold('Job balances as of '+asOf,DataTable(['Job','Department','Paid','Owed'],ledger.map(x=>[textCell(x.job),textCell(x.department),amount(x.paid),amount(x.owed)]))) : '') +
      (payroll.length ? fold('Payments by person',DataTable(['Person','Date or period','Payment','Paid'],payroll.map(x=>[textCell(x.payee),textCell(x.paidDate+' / '+x.period),'Commission',amount(x.paid)]))) : '');
    const history = months.map(month => {
      const people = new Map();
      for (const row of entries.filter(item => item.month === month)) {
        const name = String(row.payee || '').trim();
        const payee = /^tom(?: mitchell)?$/i.test(name) ? 'Tom Mitchell' : name || 'Unassigned';
        if (!people.has(payee)) people.set(payee, []);
        people.get(payee).push(row);
      }
      const rows = [...people].sort(([a], [b]) => a.localeCompare(b)).map(([name, jobs]) => {
        const owed = completeTotal(jobs.map(row => row.earned));
        const paid = completeTotal(jobs.map(row => row.paid));
        const jobRows = jobs.map(row => [
          textCell([row.job, row.jobName].filter(Boolean).join(' ')),
          textCell(row.component), amount(row.earned), amount(row.paid), textCell(day(row.paidDate))
        ]);
        return [textCell(name), amount(owed), amount(paid),
          amount(owed === null || paid === null ? null : Math.max(0, owed - paid)),
          fold('Jobs (' + jobs.length + ')', DataTable(['Job', 'Item', 'Owed', 'Paid', 'Paid date'], jobRows))
        ];
      });
      const checks=payroll.filter(r=>r.paidDate.startsWith(month));
      const gross=checks.length?'<h4>Gross commissions by pay date</h4>'+DataTable(['Person','Pay date','Period','Gross'],checks.map(r=>[textCell(r.payee),textCell(r.paidDate),textCell(r.period),amount(r.paid)])):'';
      return fold(monthLabel(month), gross+(rows.length
        ? DataTable(['Person', 'Owed', 'Paid', 'Back owed', 'Jobs'], rows)
        : '<p>Job calculations pending for '+monthLabel(month)+'.</p>'), month === current || month === last);
    }).join('');

    const freshness='<p class="'+(Date.parse(day(data.asOf))<Date.now()-7*864e5?'aged41':'')+'">Job balances as of '+esc(day(data.asOf))+'</p>';
    const paidNote=source?'<p>'+payroll.length+' commission payslips through '+esc(source.asOf)+'. Purchases excluded from payroll totals.</p>':issue||'';
    const pending=purchases.length?fold('Unmatched purchases ('+purchases.length+')',DataTable(['Payee','Purchase date','Amount'],purchases.map(x=>[textCell(x.payee),textCell(x.paidDate),amount(x.paid)]))):'';
    return tiles + publishDate(data.asOf) + freshness + paidNote + pending + '<p>\u2014 means the amount is still pending. Payments without a job match are listed separately.</p>' + more + '<h2>Commissions</h2>' + history + (projections.length
      ? '<h2>Projections</h2>' + Grid(projections.map(row => ItemCard({
        title: String(row.payee || 'Commission projection'),
        description: monthLabel(row.month),
        body: Stats(StatTile(amount(row.amount), 'Projected')) + '<p>' + textCell(row.job) + '</p>'
      })).join('')) : '');
  };

  function chart(title, values) {
    const available = values.filter(([, amount]) => Number.isFinite(amount));
    if (!available.length) return '';
    const scale = Math.max(...available.map(([, value]) => Math.abs(value)), 1);
    return ItemCard({ title, body: DataTable(['Department', 'Amount', 'Relative size'], available.map(([name, amount]) => [
      textCell(name), usd(amount), '<meter min="0" max="100" value="' + Math.abs(amount) / scale * 100 +
        '" aria-label="' + esc(name) + '"></meter>'
    ])) });
  }

  V.finance_pl = async () => {
    if (!CCProfiles.owner()) throw Error('P&L is restricted to the owner board.');
    const report = await L.pl();
    const periods = report?.periods;
    if (!periods) return ItemCard({ title: 'Department P&L unavailable' });
    const rowsOf = key => periods[key]?.rows || [];
    const cols = rows => {
      const names = [...new Set(rows.flatMap(row => Object.keys(row.amounts || {})))].filter(k=>!/\(deleted\)/i.test(k)||rows.some(r=>Number(r.amounts?.[k])));
      const depts = names.filter(name => !/^(?:total|unspecified|not specified)$/i.test(name));
      return [...depts, names.find(name => /^(?:unspecified|not specified)$/i.test(name)) || 'Unspecified',
        names.find(name => /^total$/i.test(name)) || 'Total'];
    };
    const company = row => Object.entries(row?.amounts || {}).find(([key]) => /^total$/i.test(key))?.[1];
    const lineName = row => [row.code, row.name].filter(Boolean).join(' ');
    const rowKey = row => JSON.stringify([row.section, row.code || row.name]);
    const issue = row => Boolean(row && /^(?:income|revenue|cost of goods sold|expenses)$/i.test(row.section) &&
      Object.values(row.amounts || {}).some(amount => Number.isFinite(amount) && amount < 0));
    const mark = row => issue(row) ? ' <strong>Negative balance</strong>' : '';
    const sections = (rows, render) => [...new Set(rows.map(row => row.section))].map(section =>
      '<h3>' + textCell(section) + '</h3>' + render(rows.filter(row => row.section === section))).join('');
    const mtd = rowsOf('mtd');
    const lm = rowsOf('lm');
    const ytd = rowsOf('ytd');
    const periodView = (key, label, open) => {
      const rows = rowsOf(key);
      const columns = cols(rows);
      const departments = columns.slice(0, -2);
      const sum = (section, col) => {
        const amounts = rows.filter(row => row.section === section).map(row => row.amounts?.[col]).filter(Number.isFinite);
        return amounts.length ? total(amounts) : null;
      };
      const revenue = departments.map(name => [name, sum('Income', name)]);
      const gross = revenue.map(([name, income]) => [name, income === null ? null :
        income - (sum('Cost of Goods Sold', name) ?? 0)]);
      const header = ['Account', ...columns.slice(0, -2), 'Unspecified', 'Total'];
      const range = periods[key]?.dateRange;
      return fold(label + (range ? ' · ' + range : ''), '<p>QuickBooks recognized revenue &middot; '+esc(range||'selected reporting period')+'</p>'+Grid(chart('Department revenue', revenue) +
        chart('Department gross profit', gross)) + (rows.length
        ? sections(rows, group => DataTable(header, group.map(row => [
          textCell(lineName(row)), ...columns.map(col => usd(row.amounts?.[col])+(row.amounts?.[col]<0?' <strong>Negative balance</strong>':''))
        ]))) : '<p>No activity published for this period.</p>'), open);
    };

    const indexes = [mtd, lm, ytd].map(rows => new Map(rows.map(row => [rowKey(row), row])));
    const union = [...new Map([...ytd, ...lm, ...mtd].map(row => [rowKey(row), row])).values()];
    const comparison = sections(union, group => DataTable(['Account', 'This month', 'Last month', 'YTD'], group.map(row => {
      const values = indexes.map(index => index.get(rowKey(row)));
      return [textCell(lineName(row)),
        ...values.map(value => usd(company(value))+(company(value)<0?' <strong>Negative balance</strong>':''))];
    })));

    const income = rows=>completeTotal(rows.filter(row=>row.section==='Income').map(company));
    const totals39=Stats([[mtd,'This month'],[lm,'Last month'],[ytd,'Year to date']].map(([rows,label])=>StatTile(usd(income(rows)),label+' revenue')).join(''));
    return totals39+'<h2>Profit &amp; loss</h2>' + periodView('mtd', 'Month to date', false) +
      periodView('ytd', 'Year to date', true) + periodView('lm', 'Last month', false) +
      fold('Every account · This month, last month and YTD', comparison);
  };

  // Keep legacy data retrieval and event delegates while replacing the outer finance frames.
  function financeFrames(root) {
    for (const node of root.querySelectorAll('[style]')) node.removeAttribute('style');
    for (const node of root.querySelectorAll('.report1204,.report-asof1204,.source-age24')) {
      if (!node.querySelector('button,a,input,select')) node.remove();
    }
    const tiles = [];
    for (const group of root.querySelectorAll('.kpis')) {
      if (group.closest('details')) continue;
      for (const tile of group.children) {
        const value = tile.querySelector('.v')?.textContent.trim();
        const label = tile.querySelector('.l')?.textContent.trim();
        if (value && label) tiles.push(StatTile(value, label));
      }
      group.remove();
    }
    for (const table of root.querySelectorAll('table:not(.aging-mini)')) {
      const heads = [...table.querySelectorAll('thead tr')];
      if (heads.length !== 1 || table.querySelector('[rowspan],[colspan],th[data-x]:not([data-x="sort6"])')) continue;
      const sort = [];
      const headers = [...heads[0].cells].map((cell, index) => {
        if (cell.dataset.x === 'sort6') sort.push({index, id: cell.dataset.id, key: cell.dataset.k});
        return cell.textContent.trim();
      });
      const rows = [...table.tBodies].flatMap(body => [...body.rows]).map(row => [...row.cells].map(cell => cell.innerHTML));
      const updated = parse(DataTable(headers, rows));
      const newTable = updated.querySelector('table');
      if (!newTable) continue;
      for (const {index, id, key} of sort) {
        const cell = newTable.tHead?.rows[0]?.cells[index];
        if (!cell) continue;
        const control = document.createElement('button');
        control.type = 'button';
        Object.assign(control.dataset, {x:'sort6', id, k:key});
        control.textContent = cell.textContent;
        cell.replaceChildren(control);
      }
      const wrapper = table.parentElement;
      const host = wrapper?.matches('.review-scroll31,.tblwrap6,.table-scroll,.table-wrap') &&
        wrapper.children.length === 1 ? wrapper : table;
      host.replaceWith(...updated.children);
    }
    for (const node of [...root.querySelectorAll('div.card,article.card')].reverse()) {
      if (node.querySelector('.card') || node.closest('[data-ccv]')) continue;
      const heading = node.querySelector(':scope > h3,:scope > .t,:scope > .row > .t');
      if (!heading) continue;
      const title = heading.textContent.trim();
      const tone = node.matches('.bad,[data-tone35="red"]') ? 'red' : node.matches('.flag,.warn') ? 'amber' : '';
      heading.remove();
      const actions = node.querySelector(':scope > .acts');
      const actionHtml = actions?.innerHTML;
      actions?.remove();
      node.replaceWith(...parse(ItemCard({ title, tone, body:node.innerHTML, actions:actionHtml })).children);
    }
    return tiles.join('');
  }

  const previousAR = V.finance_ar;
  V.finance_ar = async () => {
    const root = parse(await previousAR());
    const tiles = financeFrames(root);
    const invoiceParts = [...root.children].filter(node => node.matches('section,details') &&
      /^(?:Open invoice detail|Latest published Aging Detail email)$/.test(node.firstElementChild?.textContent.trim() || ''));
    for (const invoice of invoiceParts) invoice.remove();
    for (const vendor of root.querySelectorAll('h2')) {
      if (!/^By vendor/i.test(vendor.textContent.trim())) continue;
      const vendorCards = [];
      while (vendor.nextElementSibling?.matches('.item38')) {
        vendorCards.push(vendor.nextElementSibling.outerHTML);
        vendor.nextElementSibling.remove();
      }
      if (vendorCards.length) vendor.after(...parse(Grid(vendorCards.join(''))).children);
      const handled = vendor.parentElement.querySelector(':scope > details.handled');
      if (handled) {
        const cards = [...handled.querySelectorAll(':scope > .item38')];
        if (cards.length) {
          handled.append(...parse(Grid(cards.map(card => card.outerHTML).join(''))).children);
          cards.forEach(card => card.remove());
        }
      }
    }
    const invoices = invoiceParts.map(node => {
      const label = node.firstElementChild.textContent.trim();
      node.firstElementChild.remove();
      return fold(label, node.innerHTML);
    }).join('');
    return (tiles ? Stats(tiles) : '') + root.innerHTML + invoices;
  };

  const previousCash = V.finance_cash;
  const pacific43=value=>value?new Date(value).toLocaleString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'short',timeStyle:'short'}):'unknown';
  const oldAP=ymd=>{
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
    let count=0;
    for(let t=Date.parse(ymd)+864e5;t<=Date.parse(today)&&count<2;t+=864e5)if(![0,6].includes(new Date(t).getUTCDay()))count++;
    return count>1;
  };
  async function ownerData(file){
    if(!privateOwner())return null;
    const epoch=CCProfiles.epoch;
    const meta=await g('/me/drive/root:/Omni%20Board%20Private/'+file+'?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!meta?.['@microsoft.graph.downloadUrl'])throw Error('No OneDrive download link');
    const url=new URL(meta['@microsoft.graph.downloadUrl']);
    if(url.protocol!=='https:'||!url.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected private drive');
    const res=await fetch(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('OneDrive returned HTTP '+res.status);
    const result=await res.json();CCProfiles.stable(epoch);return result;
  }
  let lastAP;
  async function currentAP(){
    const epoch=CCProfiles.epoch;
    try{
      const path=spItem('Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx');
      const info=await g(path+'?$select=lastModifiedDateTime,eTag',{cache:'no-store'});
      const response=await g(path+'/content',{cache:'no-store',raw:true});
      const bytes=await response.arrayBuffer();await loadXlsx();
      const sheet=XLSX.read(bytes,{type:'array',sheetRows:83}).Sheets['Vendor Balance Detail'];
      const num=k=>{const n=sheet[k]?.v;if(!Number.isFinite(n))throw Error('Missing AP cell '+k);return Math.round(n*100)};
      const iso=k=>{const cell=sheet[k];return typeof cell?.v==='number'?new Date(Math.round(cell.v-25569)*864e5).toISOString().slice(0,10):apDate(cell?.w)};
      const reportDate=iso('G1'),through=iso('N4');
      if(!reportDate||!through||!/^wafd total$/i.test(String(sheet.N7?.v).trim()))throw Error('Missing dated WaFd summary');
      const entries=[];let sum=0;
      for(let i=9;i<=83;i++){
        const date=iso('O'+i);
        if(!date||date>through||!sheet['P'+i]?.v)continue;
        const n=num('P'+i);sum+=n;
        entries.push({date,vendor:String(sheet['N'+i]?.v||''),amount:n/100,cells:'N'+i+':P'+i});
      }
      const pay=entries.filter(e=>e.date>=reportDate&&/direct deposit\s*\(pr\)|pr\s*941/i.test(e.vendor));
      const payrollDate=pay.map(x=>x.date).sort()[0];
      const remaining=num('I5')/100,approvedAP=num('H5')/100;
      const cash={wafd:num('P7')/100,through,reportDate,cashAfterCharges:num('G5')/100,remaining,approvedAP,
        checkDifference:(num('P7')+(sheet.P6?.v?num('P6'):0)-sum-num('G5'))/100,remainingDifference:(num('G5')-num('H5')-num('I5'))/100,
        payrollDate,payroll:pay.filter(e=>e.date===payrollDate).reduce((a,e)=>a+Math.round(e.amount*100),0)/100,
        payrollBalance:payrollDate?(num('P7')-entries.reduce((a,e)=>a+(e.date<=payrollDate?Math.round(e.amount*100):0),0))/100:null,
        days:[{date:through,balance:remaining,entries,approvedAP}],savedAt:info.lastModifiedDateTime,readAt:new Date().toISOString()};
      CCProfiles.stable(epoch);lastAP={epoch,cash};return {cash};
    }catch(error){
      CCProfiles.stable(epoch);
      const previous=lastAP?.epoch===epoch?lastAP.cash:null;
      const file=await ownerData('cash-2026.json').catch(()=>null);
      CCProfiles.stable(epoch);
      return {cash:previous&&(!file?.cash||previous.readAt>=file.cash.readAt)?previous:file?.cash,reason:error.message};
    }
  }
  V.finance_cash = async () => {
    if(!privateOwner())return previousCash();
    const epoch=CCProfiles.epoch;
    const result=await currentAP();
    const cash=result.cash||(await arSource().catch(()=>null))?.cash;
    CCProfiles.stable(epoch);
    CCUI.cashSource={epoch,cash};
    const root=parse(await previousCash());
    CCProfiles.stable(epoch);
    const tiles=financeFrames(root);
    const date=day(cash?.reportDate);
    const stamp='<p class="'+(oldAP(date)?'ap-aged':'ap-fresh')+'">Alvina updated: '+esc(pacific43(cash?.savedAt))+' PT &middot; Board read it: '+esc(pacific43(cash?.readAt))+' PT &middot; '+esc(date)+'</p>';
    const issue=result.reason?'<p role="alert">'+esc((cash?'Last good report retained. ':'')+result.reason)+'</p>':'';
    return stamp+issue+(tiles?Stats(tiles):'')+root.innerHTML;
  };

  for (const route of ['finance_plan', 'finance_log']) {
    const previous = V[route];
    V[route] = async () => {
      const root = parse(await previous());
      const tiles = financeFrames(root);
      return (tiles ? Stats(tiles) : '') + root.innerHTML;
    };
  }
})();
