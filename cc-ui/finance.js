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
    const payroll = (data.paymentEvidence || []).filter(r => Number.isFinite(r.paid) && r.period);
    const asOf = new Date(day(data.asOf) + 'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric'});
    const amount = n => Number.isFinite(n) ? usd(n) : '\u2014';
    const quarterPurchases = purchases.filter(r => r.paidDate.slice(0,7)>=quarterStart && r.paidDate<=todayYMD());
    const tiles = Stats([
      StatTile(amount(backOwed ?? completeTotal(ledger.map(x=>x.owed))), backOwed == null ? 'Job balances owed ? '+asOf : 'Total back owed'),
      StatTile(amount(completeTotal(prior.map(row => row.earned))), monthLabel(last)+' commissions'),
      StatTile(amount(paidThisQuarter ?? completeTotal(quarterPurchases.map(r=>r.paid))), paidThisQuarter==null?'Quarter payments ? purchases only':'Paid this quarter'),
      StatTile(amount(next ? total(projections.filter(row => row.month === next).map(row => row.amount)) : null),
        next ? 'Next projection ? ' + monthLabel(next) : 'Next projection')
    ].join(''));
    const terms = data.programRules || {};
    const rates = [['Standard',terms.salesStandard],['Competitive',terms.salesCompetitive],['Finder',terms.finder],['Manager',terms.salesManager]].filter(([,n])=>Number.isFinite(n));
    const more = (rates.length ? fold('Commission rates',Stats(rates.map(([k,n])=>StatTile(Number((n*100).toFixed(3))+'%',k)).join(''))) : '') +
      (ledger.length ? fold('Job balances ? '+asOf,DataTable(['Job','Department','Paid','Owed'],ledger.map(x=>[textCell(x.job),textCell(x.department),amount(x.paid),amount(x.owed)]))) : '') +
      (purchases.length || payroll.length ? fold('Payments by person',DataTable(['Person','Date or period','Payment','Paid'],[...purchases,...payroll].map(x=>[textCell(x.payee),textCell(x.paidDate||x.period),x.period?'Payroll':'Purchase',amount(x.paid)]))) : '');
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
      return fold(monthLabel(month), rows.length
        ? DataTable(['Person', 'Owed', 'Paid', 'Back owed', 'Jobs'], rows)
        : '<p>Awaiting this month\u2019s calculations.</p>', month === current || month === last);
    }).join('');

    return tiles + '<p>\u2014 means the amount is still pending. Payments without a job match are listed separately.</p>' + more + '<h2>Commissions</h2>' + history + (projections.length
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
      const names = [...new Set(rows.flatMap(row => Object.keys(row.amounts || {})))];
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
      return fold(label + (range ? ' · ' + range : ''), Grid(chart('Department revenue', revenue) +
        chart('Department gross profit', gross)) + (rows.length
        ? sections(rows, group => DataTable(header, group.map(row => [
          textCell(lineName(row)) + mark(row), ...columns.map(col => usd(row.amounts?.[col]))
        ]))) : '<p>No activity published for this period.</p>'), open);
    };

    const indexes = [mtd, lm, ytd].map(rows => new Map(rows.map(row => [rowKey(row), row])));
    const union = [...new Map([...ytd, ...lm, ...mtd].map(row => [rowKey(row), row])).values()];
    const comparison = sections(union, group => DataTable(['Account', 'This month', 'Last month', 'YTD'], group.map(row => {
      const values = indexes.map(index => index.get(rowKey(row)));
      return [textCell(lineName(row)) + (values.some(issue) ? ' <strong>Negative balance</strong>' : ''),
        ...values.map(value => usd(company(value)))];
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
    for (const table of root.querySelectorAll('table')) {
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
  V.finance_cash = async () => {
    const [html, report] = await Promise.all([previousCash(), arSource().catch(() => null)]);
    const root = parse(html);
    const cash = report?.cash;
    const date = day(cash?.reportDate);
    if (date && cashAge1204(date)) {
      for (const node of root.querySelectorAll('.card.flag')) {
        if (/AP report is older than/i.test(node.textContent)) node.remove();
      }
    }
    const tiles = financeFrames(root);
    const stale = date && cashAge1204(date) ? FixIt(
      'Alvina’s AP approval report was last updated ' + date + '. Cashflow will update after the report is rerun.',
      source1204(AP_LINK1204, 'Open AP approval report')
    ) : '';
    return (tiles ? Stats(tiles) : '') + stale + root.innerHTML;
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
