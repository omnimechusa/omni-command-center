/* Command Center · Payment Cost Mix · code. This board's own file: edit here.
   Runs inside the Command Center (cc/lib/ccv.js gives it VROOT = its own DOM root, SPDB = the shared SharePoint database, LOC = its own tab state). */
CCV.define("paymix",function(ENV){var VROOT=ENV.R,host=ENV.host,SPDB=ENV.SP,LOC=ENV.LOC,dash=ENV.dash,d3=ENV.d3,whenSPDB=function(cb){cb(SPDB)};

// Any dates (Tom 12/29/26). paymix-days.json is the same payments and the same department and fee rules, kept by day.
const iso64 = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(d);
const span64 = () => { const p = dash.params() || {}, t = iso64(new Date()), y = +t.slice(0, 4), m = +t.slice(5, 7), day = (yy, mm, dd) => new Date(Date.UTC(yy, mm, dd)).toISOString().slice(0, 10), q = Math.floor((m - 1) / 3) * 3;
  if (p.period === 'custom') { let a = p.from || t.slice(0, 8) + '01', b = p.to || t; return a > b ? [b, a] : [a, b]; }
  return { this_month: [t.slice(0, 8) + '01', t], last_month: [day(y, m - 2, 1), day(y, m - 1, 0)], last_quarter: [day(y, q - 3, 1), day(y, q, 0)], last_year: [y - 1 + '-01-01', y - 1 + '-12-31'] }[p.period] || null; };
// R67-1: a display filter over daily receipts, never an interpolation of period totals.
const MP67=window.CCUI?.monthPicker;
const months67=()=>{const d=raw67('days'),available=d.status==='ok'?MP67.days(d.data):[];return MP67.keys(dash.params().months||MP67.saved('paymix',available,available.slice(-1))).filter(m=>available.includes(m));};
const raw67=dash.data;
MP67?.bind(VROOT,'paymix',months=>dash.setParams({period:'months',months}));
dash.onData(()=>{const d=raw67('days'),sel=VROOT.getElementById('period64');if(!MP67||!sel||d.status!=='ok')return;const available=MP67.days(d.data);if(!available.length)return;if(!sel.querySelector('[value=months]')){const o=document.createElement('option');o.value='months';o.textContent='Custom months';sel.append(o);}
 let box=VROOT.getElementById('months67');if(!box){box=document.createElement('div');box.id='months67';sel.closest('.range-bar64').after(box);}box.hidden=dash.params().period!=='months';MP67.update(box,'paymix',available,months67());sel.value=dash.params().period||'ytd';
});
{ const plain = dash.data; let memo = [];
  dash.data = (id) => { const d = plain(id), months = dash.params().period==='months'?months67():null, s = id === 'mix' && (months ? ['',''] : span64()); if (!s) return d; const D = plain('days'); if (D.status !== 'ok') return { status: D.status, data: [] };
    if(months&&!months.length)return {status:'ok',data:[]};
    const k = months ? 'months:'+months.join(',') : s.join() ; if (memo[0] !== k || memo[1] !== D.data) { const f = D.data, rows = f.departments.map((department, i) => { const r = { department }; f.cols.forEach((c, n) => { r[c] = f.days.filter((x) => x[1] === i && (months ? MP67.includes(months,x[0]) : x[0] >= s[0] && x[0] <= s[1])).reduce((t, x) => t + Math.round(x[n + 2]*100), 0)/100; }); r.collected = Math.round((r.card + r.payabli_ach + r.bank_ach + r.check_other)*100)/100; return r; }); memo = [k, f, { status: 'ok', data: rows }]; }
    return memo[2]; }; }
VROOT.querySelectorAll('#period64').forEach((x) => x.addEventListener('change', () => dash.setParams({ period: x.value })));
VROOT.querySelectorAll('#from64,#to64').forEach((i) => i.addEventListener('change', () => { if (i.value) dash.setParams({ [i.id === 'from64' ? 'from' : 'to']: i.value }); }));
dash.onData(() => { const p = dash.params() || {}, box = VROOT.getElementById('range64'); if (!box) return; box.hidden = p.period !== 'custom'; const s = span64(); if (s && p.period === 'custom') [['from64', s[0]], ['to64', s[1]]].forEach(([id, v]) => { const i = VROOT.getElementById(id); i.max = iso64(new Date()); if (VROOT.activeElement !== i) i.value = v; }); });
dash.draw('asof64', (el) => { const d = dash.data('days'), f = (x) => d3.timeFormat('%b %-d, %Y')(d3.timeParse('%Y-%m-%d')(x)); el.textContent = dash.params().period==='months'?MP67.label(months67()):d.status === 'ok' ? 'Payments through ' + f(d.data.to) : ''; });

dash.calc('rates', {
  title: 'Payment Mix and cost by department',
  description: 'Shares of dollars collected by payment method, fee rates, and blended cost per department and company-wide.',
  inputs: ['mix'],
  fn: (mix) => {
    if(!mix.length)return [];
    const rows = mix.map((r) => ({...r}));
    const tot = {department: 'Company'};
    for (const k of ['collected', 'card', 'payabli_ach', 'bank_ach', 'check_other', 'card_fees', 'ach_fees']) tot[k] = rows.reduce((s, r) => s + (+r[k] || 0), 0);
    rows.push(tot);
    const pct = (a, b) => (b ? a / b : null);
    return rows.map((r) => {
      const c = +r.collected, card = +r.card, pach = +r.payabli_ach, bach = +r.bank_ach, free = +r.check_other;
      const cf = +r.card_fees, af = +r.ach_fees, paid = card + pach;
      return {
        department: r.department, collected: c,
        card_share: pct(card, c), card_cost: pct(cf, card),
        ach_share: pct(pach + bach, c), ach_cost: pct(af, pach + bach),
        free_share: pct(free, c), paid_share: pct(paid, c),
        blended_paid: pct(cf + af, paid), blended_all: pct(cf + af, c),
      };
    });
  },
});

window.pmFmt = {
  pct: (v) => (v == null ? '—' : (v * 100).toFixed(2) + '%'),
  usd: (v) => (v == null ? '—' : '$' + d3.format(',.0f')(v)),
};

window.pmRow = (dept) => {
  const r = dash.data('rates');
  return r.status === 'ok' && r.data ? r.data.find((x) => x.department === dept) : null;
};

for (const [name, dept, field] of [
  ['rs-all', 'Residential Service', 'blended_all'], ['rs-paid', 'Residential Service', 'paid_share'], ['co-all', 'Company', 'blended_all'],
  ['t-cc', 'Commercial Construction', 'blended_all'], ['t-rc', 'Residential Construction', 'blended_all'],
  ['t-cs', 'Commercial Service', 'blended_all'], ['t-rs', 'Residential Service', 'blended_all'],
  ['p-cc', 'Commercial Construction', 'blended_paid'], ['p-rc', 'Residential Construction', 'blended_paid'],
  ['p-cs', 'Commercial Service', 'blended_paid'], ['p-rs', 'Residential Service', 'blended_paid'],
]) {
  dash.draw(name, (el) => {
    const r = window.pmRow(dept);
    el.textContent = r ? window.pmFmt.pct(r[field]) : '—';
    el.classList.toggle('dash-skeleton', dash.data('rates').status === 'loading');
  });
}

dash.draw('rows', (tb) => {
  const r = dash.data('rates');
  tb.replaceChildren();
  if (r.status !== 'ok' || !r.data) return;
  const f = window.pmFmt;
  for (const x of r.data) {
    const tr = document.createElement('tr');
    if (x.department === 'Company') tr.className = 'total';
    const cells = [x.department, f.usd(x.collected), f.pct(x.card_share), f.pct(x.card_cost), f.pct(x.ach_share), f.pct(x.ach_cost), f.pct(x.free_share), f.pct(x.paid_share), f.pct(x.blended_paid), f.pct(x.blended_all)];
    cells.forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i >= 7) td.className = 'key'; tr.append(td); });
    tb.append(tr);
  }
});

window.pmSeries = [
  {key: 'card', label: 'Card', color: 'var(--omni-kelly)'},
  {key: 'payabli_ach', label: 'Payabli ACH', color: 'var(--omni-neon)'},
  {key: 'bank_ach', label: 'Bank ACH (free)', color: 'var(--omni-mid)'},
  {key: 'check_other', label: 'Check / cash / other (free)', color: 'var(--omni-gray)'},
];

dash.draw('legend', (el) => {
  el.replaceChildren(...window.pmSeries.map((s, i) => { const sp = document.createElement('span'); sp.style.setProperty('--sw', s.color); sp.textContent = s.label; return sp; }));
});

dash.draw('mixchart', (el) => {
  const m = dash.data('mix');
  el.replaceChildren();
  if (m.status === 'error') { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Failed to load'; el.append(p); return; }
  if (m.status !== 'ok' || !m.data.length) { el.textContent = '—'; return; }
  const rows = m.data.map((r) => {
    const tot = +r.collected || 1; let x = 0;
    return {dept: r.department, total: +r.collected, segs: window.pmSeries.map((s, i) => { const v = +r[s.key] || 0; const seg = {...s, i, v, x0: x / tot, x1: (x + v) / tot}; x += v; return seg; })};
  });
  const W = el.clientWidth || 600, narrow = W < 520;
  const labW = narrow ? 0 : 170, bh = 26, gap = narrow ? 34 : 18, top = 4;
  const H = top + rows.length * (bh + gap) + 24;
  const x = d3.scaleLinear([0, 1], [labW, W - 8]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`)
    .attr('role', 'img').attr('aria-label', 'Share of dollars collected by payment method for each department');
  svg.append('g').selectAll('line').data([0, .25, .5, .75, 1]).join('line')
    .attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top).attr('y2', H - 20).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').attr('transform', `translate(0,${H - 18})`).selectAll('text').data([0, .25, .5, .75, 1]).join('text')
    .attr('x', (d) => x(d)).attr('y', 12).attr('text-anchor', (d) => (d === 0 ? 'start' : d === 1 ? 'end' : 'middle')).text((d3.format('.0%')));
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  const g = svg.append('g').selectAll('g').data(rows).join('g')
    .attr('transform', (d, i) => `translate(0,${top + i * (bh + gap) + (narrow ? 16 : 0)})`);
  g.append('text').attr('class', 'lbl').attr('x', narrow ? x(0) : 0).attr('y', narrow ? -5 : bh / 2 + 4).text((d) => d.dept);
  g.selectAll('rect').data((d) => d.segs.map((s) => ({...s, dept: d.dept, total: d.total}))).join('rect')
    .attr('x', (s) => x(s.x0)).attr('width', (s) => Math.max(0, x(s.x1) - x(s.x0))).attr('height', bh)
    .style('fill', (s) => s.color)
    .on('pointerenter pointermove', (ev, s) => {
      const [px, py] = d3.pointer(ev, el);
      tip.style('display', null).text(`${s.dept} · ${s.label}: $${d3.format(',.0f')(s.v)} (${((s.x1 - s.x0) * 100).toFixed(1)}%)`);
      const tw = tip.node().offsetWidth;
      tip.style('left', Math.min(Math.max(0, px + 12), el.clientWidth - tw) + 'px').style('top', (py + 14) + 'px');
    })
    .on('pointerleave', () => tip.style('display', 'none'));
});


});
