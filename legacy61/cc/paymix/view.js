/* Command Center · Payment Cost Mix · code. This board's own file: edit here.
   Runs inside the Command Center (cc/lib/ccv.js gives it VROOT = its own DOM root, SPDB = the shared SharePoint database, LOC = its own tab state). */
CCV.define("paymix",function(ENV){var VROOT=ENV.R,host=ENV.host,SPDB=ENV.SP,LOC=ENV.LOC,dash=ENV.dash,d3=ENV.d3,whenSPDB=function(cb){cb(SPDB)};

dash.calc('rates', {
  title: 'Payment Mix and cost by department',
  description: 'Shares of dollars collected by payment method, fee rates, and blended cost per department and company-wide.',
  inputs: ['mix'],
  fn: (mix) => {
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
