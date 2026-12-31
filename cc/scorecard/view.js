/* Command Center · Department Scorecard · code. This board's own file: edit here.
   Runs inside the Command Center (cc/lib/ccv.js gives it VROOT = its own DOM root, SPDB = the shared SharePoint database, LOC = its own tab state). */
CCV.define("scorecard",function(ENV){var VROOT=ENV.R,host=ENV.host,SPDB=ENV.SP,LOC=ENV.LOC,dash=ENV.dash,d3=ENV.d3,whenSPDB=function(cb){cb(SPDB)};

window.OSC = window.OSC || {};
OSC.PERIODS = ['this_week','this_month','last_month','this_quarter','last_quarter','ytd','last_12','last_year','all','custom','months'];
OSC.p = () => { const v = (dash.params() || {}).period; return OSC.PERIODS.includes(v) ? v : 'ytd'; };
OSC.cur = (rows) => rows.filter((r) => r.period === OSC.p());
OSC.num = (v) => (v === null || v === undefined || v === '' ? null : +v);
OSC.fmt = (v, f) => {
  const x = OSC.num(v);
  if (x === null || isNaN(x)) return '–';
  if (f === '$0') return d3.format('$,.0f')(x);
  if (f === '%') return d3.format('.1f')(x) + '%';
  if (f === 'h0') return d3.format(',.0f')(x);
  if (f === 'h') return d3.format(',.2f')(x);
  return d3.format(',')(x);
};
OSC.where = (rows, w) => {
  const pairs = w.split('&').map((p) => p.split('=').map(decodeURIComponent));
  return rows.find((r) => pairs.every(([k, v]) => String(r[k]) === v)) || null;
};
OSC.key = (...v) => v.map((x) => encodeURIComponent(String(x))).join(',');
OSC.effColor = (e) => (e === null ? 'transparent' : e >= 75 ? 'var(--omni-neon)' : e >= 55 ? 'var(--color-warn)' : 'var(--color-bad)');
OSC.effClass = (e) => (e === null ? '' : e >= 75 ? 'ok' : e >= 55 ? 'warn' : 'bad');

// CUSTOM DATES (Tom 12/29/26). days.json holds the same hours, billed share and invoices by day, so any start and end adds up the same way.
OSC.iso = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(d);
OSC.range = () => { const p = dash.params() || {}, t = OSC.iso(new Date()); let a = p.from || t.slice(0, 8) + '01', b = p.to || t; if (a > b) [a, b] = [b, a]; return [a, b]; };
OSC.customRows = (D, a, b, known, months) => {
  const inr = (r) => months ? CCUI.monthPicker.includes(months,r[0]) : r[0] >= a && r[0] <= b, r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100, base = { period: months ? 'months' : 'custom', period_label: months ? CCUI.monthPicker.label(months) : 'Custom dates', period_start: a, period_end: b };
  if(months&&!months.length)return {summary:[],nonbilled:[],jobs:[],projects:[]};
  const T = {}, at = (s) => (T[s] ||= { f: 0, b: 0, x: 0, r: 0, jobs: 0, jobd: 0 }), U = {}, NB = {}, nb = (s, w, h) => { if (h > 0.004) { const k = s + '|' + w; NB[k] = (NB[k] || 0) + h; } };
  for (const [, i, h, bh] of D.hours.filter(inr)) { const u = D.units[i], s = at(u[0]); s.f += h; s.b += bh; const e = (U[i] ||= [0, 0]); e[0] += h; e[1] += bh;
    const how = u[12]; nb(u[0], (/arranty/.test(u[3] || '') ? 'Warranty' : u[3]) + ' – ' + (how === 'Budget' ? 'over budget' : how === '$0 billed' ? '$0 billed' : 'billed short'), h - bh); }
  for (const [, s, w, h] of D.other.filter(inr)) { at(s).f += h; nb(s, w, h); }
  for (const [, s, h] of D.excluded.filter(inr)) at(s).x += h;
  for (const [, s, v] of D.revenue.filter(inr)) at(s).r += v;
  for (const [, s, v] of D.completed.filter(inr)) { at(s).jobs++; at(s).jobd += v; }
  const summary = [];
  for (const [dep, part] of [['Commercial Service', 'Total'], ['Commercial Service', 'Agreements'], ['Commercial Service', 'Repairs'], ['Residential Service', 'Total'], ['Residential Service', 'Agreements'], ['Residential Service', 'Repairs'], ['Commercial Construction', 'Total'], ['Residential Construction', 'Total']]) {
    const t = Object.entries(T).filter(([s]) => (part === 'Total' ? s === dep || s.startsWith(dep + ' – ') : s === dep + ' – ' + part)).map(([, v]) => v), sum = (k) => t.reduce((n, v) => n + v[k], 0), f = sum('f'), bh = sum('b'), jobs = sum('jobs');
    summary.push({ ...base, department: dep, part, revenue: r2(sum('r')), jobs_completed: jobs, avg_job_price: jobs ? r2(sum('jobd') / jobs) : null, projects_completed: null, avg_project_price: null, field_hours: r2(f), billed_hours: r2(bh), nonbilled_hours: r2(f - bh), efficiency_pct: f ? r2(bh / f * 100) : null, excluded_not_billed_yet_hours: r2(sum('x')) });
  }
  const nonbilled = Object.entries(NB).map(([k, h]) => { const [s, reason] = k.split('|'), [department, part] = s.split(' – '); return { ...base, department, part: part || 'Total', reason, hours: r2(h) }; }).sort((x, y) => x.department.localeCompare(y.department) || y.hours - x.hours);
  const jobs = Object.entries(U).map(([i, [h, bh]]) => { const u = D.units[i], o = { ...base }; D.unitCols.forEach((c, k) => { o[c] = u[k]; }); return { ...o, 'Field hrs': r2(h), 'Billed hrs': r2(bh), 'Non-billed hrs': r2(h - bh) }; }).sort((x, y) => x['Report dept'].localeCompare(y['Report dept']) || y['Field hrs'] - x['Field hrs']);
  const projects = Object.entries(U).filter(([i]) => /^Project/.test(D.units[i][3] || '')).map(([i, [h, bh]]) => { const u = D.units[i], k = (known || []).find((r) => r.project === u[1]), bud = u[8] === '' ? null : +u[8], L = +u[9];
    return { ...base, project: u[1], name: u[2], department: k ? k.department : u[0], status: u[4], budget_hours: bud, lifetime_hours: L, field_hours: r2(h), billed_hours: r2(bh), billed_to_date: u[10], materials: u[11], closed: /^(Closed|Work Complete)$/.test(u[4]) ? 'yes' : 'no', over_budget_hours: bud ? r2(L - bud) : null, pct_of_budget_used: bud ? r2(L / bud * 100) : '' }; });
  return { summary, nonbilled, jobs, projects };
};
{ const plain = dash.data; let key = null, made = {};
  dash.data = (id) => { const d = plain(id); if (!['custom','months'].includes(OSC.p()) || !['summary', 'nonbilled', 'jobs', 'projects'].includes(id) || d.status !== 'ok') return d;
    const D = plain('days'); if (D.status !== 'ok') return { status: D.status, data: [] };
    const months = OSC.p()==='months'?months67():null, [a, b] = months?.length ? CCUI.monthPicker.bounds(months) : OSC.range(), k = months ? 'months:'+months.join(',') : a + b; if (!key || key[0] !== k || key[1] !== D.data) { key = [k, D.data]; const all = plain('projects'); made = { rows: OSC.customRows(D.data, a, b, all.status === 'ok' ? all.data : [], months), out: {} }; }
    return (made.out[id] ||= { status: 'ok', data: d.data.concat(made.rows[id]), columns: d.columns }); }; }
// R67-1: all custom month measures use the same membership test, including service people.
const MP67=window.CCUI?.monthPicker;
const months67=()=>{const d=dash.data('days'),available=d.status==='ok'?MP67.days(d.data):[];return MP67.keys(dash.params().months||MP67.saved('scorecard',available,available.slice(-1))).filter(m=>available.includes(m));};
MP67?.bind(VROOT,'scorecard',months=>dash.setParams({period:'months',months}));
dash.onData(()=>{const d=dash.data('days'),sel=VROOT.getElementById('period');if(!MP67||!sel||d.status!=='ok')return;const available=MP67.days(d.data);if(!available.length)return;if(!sel.querySelector('[value=months]')){const o=document.createElement('option');o.value='months';o.textContent='Custom months';sel.append(o);}
 let box=VROOT.getElementById('months67');if(!box){box=document.createElement('div');box.id='months67';sel.closest('.bar').after(box);}box.hidden=OSC.p()!=='months';MP67.update(box,'scorecard',available,months67());
});
OSC.span = () => { if(OSC.p()==='months'){const ms=months67();return CCUI.monthPicker.bounds(ms);} if (OSC.p() === 'custom') return OSC.range(); const d = dash.data('summary'), r = d.status === 'ok' && OSC.cur(d.data)[0]; return r ? [r.period_start, r.period_end] : null; };
VROOT.querySelectorAll('#from64,#to64').forEach((i) => i.addEventListener('change', () => { if (i.value) dash.setParams({ [i.id === 'from64' ? 'from' : 'to']: i.value }); }));
dash.onData(() => { const box = VROOT.getElementById('range64'); if (!box) return; box.hidden = OSC.p() !== 'custom'; const [a, b] = OSC.range(); for (const [id, v] of [['from64', a], ['to64', b]]) { const i = VROOT.getElementById(id); i.max = OSC.iso(new Date()); if (VROOT.activeElement !== i) i.value = v; } });
dash.draw('stale64', (el) => {
  const d = dash.data('days'); el.hidden = true; if (d.status !== 'ok' || !d.data.newestHours) return;
  const age = Math.round((Date.parse(OSC.iso(new Date())) - Date.parse(d.data.newestHours)) / 864e5); if (age <= 5) return;
  el.hidden = false; el.textContent = 'Job hours stop at ' + d3.timeFormat('%b %-d, %Y')(d3.timeParse('%Y-%m-%d')(d.data.newestHours)) + '. BuildOps has not handed over anything newer, so later dates show no hours here.';
});
dash.draw('service-hours64', (el) => {
  const d = dash.data('days'), span = OSC.span(); el.replaceChildren(); if(OSC.p()==='months'&&!months67().length){el.textContent='No months selected.';return;} if (d.status !== 'ok' || !span) { el.textContent = d.status === 'missing' ? 'Waiting on the next morning run.' : '—'; return; }
  const P = {}; let all = 0; for (const [, , e, h, out] of d.data.service.filter((r) => (OSC.p()==='months'?CCUI.monthPicker.includes(months67(),r[0]):r[0] >= span[0] && r[0] <= span[1]))) { const p = (P[e] ||= { h: 0, out: 0 }); p.h += h; if (out) p.out += h; all += h; }
  const scored = d3.sum(d.data.hours.filter((r) => (OSC.p()==='months'?CCUI.monthPicker.includes(months67(),r[0]):r[0] >= span[0] && r[0] <= span[1]) && /Service/.test(d.data.units[r[1]][0])), (r) => r[2]), left = d3.sum(Object.values(P), (p) => p.out), wait = all - scored - left;
  const table = document.createElement('table'); table.className = 'tbl'; const row = (cells, tag = 'td') => { const tr = document.createElement('tr'); cells.forEach((c, i) => { const x = document.createElement(tag); if (i) x.className = 'n'; x.textContent = c; tr.append(x); }); return tr; };
  const h = document.createElement('thead'); h.append(row(['Person', 'Hours on service jobs', 'In the efficiency score'], 'th')); const b = document.createElement('tbody');
  for (const [e, p] of Object.entries(P).sort((x, y) => y[1].h - x[1].h)) b.append(row([e, OSC.fmt(p.h, 'h'), p.out ? 'No, not on the service list' : 'Yes']));
  b.append(row(['Total', OSC.fmt(all, 'h'), ''])); b.lastChild.className = 'tot'; table.append(h, b); const wrap = document.createElement('div'); wrap.className = 'tablewrap'; wrap.append(table); el.append(wrap);
  const p = document.createElement('p'); p.textContent = OSC.fmt(all, 'h') + ' clocked = ' + OSC.fmt(scored, 'h') + ' scored below + ' + OSC.fmt(wait, 'h') + ' on jobs not billed yet + ' + OSC.fmt(left, 'h') + ' by people not on the service list (Dillon and Jack are).'; el.append(p);
});
VROOT.querySelectorAll('#period').forEach((sel) => sel.addEventListener('change', () => dash.setParams({ period: sel.value })));
dash.onData(() => { VROOT.querySelectorAll('#period').forEach((sel) => { if (VROOT.activeElement !== sel) sel.value = OSC.p(); }); });

dash.calc('totals', {
  inputs: ['summary'],
  title: 'All departments, by period',
  description: 'Revenue, field hours and budgeted/billed hours added across the four department totals, for each period.',
  fn: (summary) => d3.rollups(summary.filter((r) => r.part === 'Total'), (t) => {
    const field_hours = d3.sum(t, (r) => +r.field_hours), billed_hours = d3.sum(t, (r) => +r.billed_hours);
    return { revenue: Math.round(d3.sum(t, (r) => +r.revenue) * 100) / 100, field_hours: Math.round(field_hours * 100) / 100, billed_hours: Math.round(billed_hours * 100) / 100,
      efficiency_pct: field_hours ? Math.round((billed_hours / field_hours) * 10000) / 100 : null };
  }, (r) => r.period).map(([period, v]) => ({ period, ...v })),
});

;

dash.draw('val', (el) => {
  const d = dash.data(el.dataset.source);
  const base = el.dataset.base || '';
  el.dataset.where = (base ? base + '&' : '') + 'period=' + OSC.p();
  if (d.status !== 'ok' || !d.data || !d.data.length) { el.textContent = '—'; return; }
  const row = OSC.where(d.data, el.dataset.where);
  el.textContent = row ? OSC.fmt(row[el.dataset.field], el.dataset.fmt) : '–';
});

dash.draw('meter', (el) => {
  const d = dash.data('summary');
  el.dataset.where = el.dataset.base + '&period=' + OSC.p();
  el.replaceChildren();
  if (d.status !== 'ok') return;
  const row = OSC.where(d.data, el.dataset.where);
  const e = row ? OSC.num(row.efficiency_pct) : null;
  const i = document.createElement('i');
  i.style.width = (e === null ? 0 : Math.max(0, Math.min(100, e))) + '%';
  i.style.background = OSC.effColor(e);
  el.appendChild(i);
});

dash.draw('prange', (el) => {
  const d = dash.data('summary');
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const r = OSC.cur(d.data)[0];
  if (!r) { el.textContent = '—'; return; }
  const f = d3.timeFormat('%b %-d, %Y'), pr = d3.timeParse('%Y-%m-%d');
  if(OSC.p()==='months'){el.textContent=CCUI.monthPicker.label(months67());return;}
  el.textContent = f(pr(r.period_start)) + ' – ' + f(pr(r.period_end));
});

dash.draw('summary-rows', (tb) => {
  const d = dash.data('summary');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  for (const r of OSC.cur(d.data)) {
    const tr = document.createElement('tr');
    tr.className = r.part === 'Total' ? 'tot' : 'sub';
    tr.dataset.key = OSC.key(r.period, r.department, r.part);
    const cells = [[r.department, ''], [r.part, ''], [OSC.fmt(r.revenue, '$0'), 'n'], [OSC.fmt(r.avg_job_price, '$0'), 'n'], [OSC.fmt(r.avg_project_price, '$0'), 'n'],
      [OSC.fmt(r.field_hours, 'h'), 'n'], [OSC.fmt(r.billed_hours, 'h'), 'n'], [OSC.fmt(r.nonbilled_hours, 'h'), 'n'], [null, 'n'], [OSC.fmt(r.excluded_not_billed_yet_hours, 'h'), 'n']];
    cells.forEach(([txt, cls], i) => {
      const td = document.createElement('td');
      if (cls) td.className = cls;
      if (i === 8) { const e = OSC.num(r.efficiency_pct); const s = document.createElement('span'); s.className = 'pill ' + OSC.effClass(e); s.textContent = OSC.fmt(r.efficiency_pct, '%'); td.appendChild(s); }
      else td.textContent = txt;
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
});

OSC.projRows = (tb, closed) => {
  const d = dash.data('projects');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const policy = r => window.CCJobMoneyView31c?.rules({number:String(r.project||r.name||'').match(/\b\d{5,8}\b/)?.[0],type:r.job_type||r.jobType||''})||{};
  const rows = OSC.cur(d.data).filter((r) => (r.closed === 'yes'||policy(r).past===true) === closed)
    .sort((a, b) => (OSC.num(b.over_budget_hours) ?? -1e9) - (OSC.num(a.over_budget_hours) ?? -1e9) || +b.field_hours - +a.field_hours);
  for (const r of rows) {
    const expectations=policy(r);
    const tr = document.createElement('tr');
    tr.dataset.key = OSC.key(r.period, r.project);
    const over = OSC.num(r.over_budget_hours);
    const vals = [r.name, r.department, r.status, OSC.fmt(r.budget_hours, 'h'), OSC.fmt(r.lifetime_hours, 'h'), null, r.pct_of_budget_used === '' ? '–' : OSC.fmt(r.pct_of_budget_used, '%'),
      OSC.fmt(r.field_hours, 'h'), OSC.fmt(r.billed_hours, 'h'), OSC.fmt(r.billed_to_date, '$0')];
    vals.forEach((v, i) => {
      const td = document.createElement('td');
      if (i >= 3) td.className = 'n';
      if (expectations.noBudget&&[3,5,6].includes(i))td.textContent=i===5?'No budget expected (T&M)':'Not applicable';
      else if (i === 9&&expectations.noBilling&&!Number(r.billed_to_date))td.textContent=expectations.billingReason;
      else if (i === 5) { td.textContent = over === null ? 'No budget loaded' : OSC.fmt(over, 'h'); if (over !== null && over > 0) td.classList.add('bad'); if (over === null) td.classList.add('warn'); }
      else td.textContent = v;
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
};
dash.draw('project-rows-open', (tb) => OSC.projRows(tb, false));
dash.draw('project-rows-closed', (tb) => OSC.projRows(tb, true));
dash.draw('closed-count', (el) => {
  const d = dash.data('projects');
  el.textContent = d.status === 'ok' ? String(OSC.cur(d.data).filter((r) => r.closed === 'yes'||window.CCJobMoneyView31c?.rules({number:String(r.project||r.name||'').match(/\b\d{5,8}\b/)?.[0]}).past===true).length) : '—';
});

dash.draw('overrun-chart', (box) => {
  const d = dash.data('projects');
  box.replaceChildren();
  if (d.status === 'error') { box.textContent = 'Failed to load'; return; }
  if (d.status !== 'ok') return;
  const rows = OSC.cur(d.data).filter((r) => {const p=window.CCJobMoneyView31c?.rules({number:String(r.project||r.name||'').match(/\b\d{5,8}\b/)?.[0],type:r.job_type||r.jobType||''})||{};return !p.noBudget&&!p.past&&OSC.num(r.budget_hours) && OSC.num(r.over_budget_hours) > 0;})
    .sort((a, b) => +b.over_budget_hours - +a.over_budget_hours).slice(0, 12);
  if (!rows.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No project in this period is over its budgeted hours.'; box.appendChild(p); return; }
  const W = box.clientWidth || 600, rowH = 26, top = 24, H = top + rows.length * rowH + 8;
  const svg = d3.select(box).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Budgeted versus worked hours for the projects furthest over budget');
  const tmp = svg.append('g');
  const lw = d3.max(rows, (r) => { const t = tmp.append('text').text(r.name.length > 40 ? r.name.slice(0, 39) + '…' : r.name); const w = t.node().getComputedTextLength(); t.remove(); return w; }) || 120;
  tmp.remove();
  const left = Math.min(lw + 12, W * 0.45), right = 70;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => +r.lifetime_hours) || 1]).nice().range([left, W - right]);
  svg.append('g').selectAll('line').data(x.ticks(5)).join('line').attr('x1', (t) => x(t)).attr('x2', (t) => x(t)).attr('y1', top - 6).attr('y2', H - 4).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(x.ticks(5)).join('text').attr('x', (t) => x(t)).attr('y', 12).attr('text-anchor', 'middle').text((t) => d3.format(',')(t));
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (r, i) => `translate(0,${top + i * rowH})`);
  g.append('text').attr('x', left - 8).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text((r) => (r.name.length > 40 ? r.name.slice(0, 39) + '…' : r.name));
  g.append('rect').attr('x', left).attr('y', 5).attr('height', rowH - 10).attr('width', (r) => x(+r.lifetime_hours) - left).style('fill', 'var(--cds-chart-status-critical)').style('opacity', 0.85);
  g.append('rect').attr('x', left).attr('y', 5).attr('height', rowH - 10).attr('width', (r) => x(+r.budget_hours) - left).style('fill', 'var(--omni-green)');
  g.append('text').attr('x', (r) => x(+r.lifetime_hours) + 6).attr('y', rowH / 2).attr('dy', '0.35em').text((r) => '+' + d3.format(',.0f')(+r.over_budget_hours));
  const tip = d3.select(box).append('div').attr('class', 'tip').style('display', 'none');
  g.append('rect').attr('x', 0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
    .on('pointermove', (ev, r) => {
      const [mx, my] = d3.pointer(ev, box);
      tip.style('display', null).html('');
      tip.append('div').text(r.name);
      tip.append('div').text(`Budgeted ${OSC.fmt(r.budget_hours, 'h')} · Worked ${OSC.fmt(r.lifetime_hours, 'h')} · Over ${OSC.fmt(r.over_budget_hours, 'h')}`);
      const tw = tip.node().offsetWidth;
      tip.style('left', Math.max(0, Math.min(mx + 12, box.clientWidth - tw)) + 'px').style('top', my + 12 + 'px');
    })
    .on('pointerleave', () => tip.style('display', 'none'));
});

OSC.NB = {"Commercial Construction": {"top3": [{"t": "Five projects ran 3,370 hrs past budget", "h": "≈3,370 hrs", "why": "25512 Snohomish Self Storage 1,654 hrs used on a 572 budget (289%). 25520 Resurrection Presbyterian 2,089 on 1,282 (163%). 25529 Supreme Dumpling RTC 1,193 on 400 (298%). 25528 Supreme Dumpling Tacoma 820 on 383 (214%). 25530 Glacier Pointe 1,834 on 1,344 (136%). Math: 1,079 + 699 + 672 + 430 + 490 = 3,370 hrs non-billed this year.", "fix": "Weekly hours-vs-budget check on every open project, flag at 75%, PM decision at 90% (change order, crew size, or accept the loss in writing)."}, {"t": "Overhead and no-job time", "h": "≈1,081 hrs", "why": "26003 overhead 595 hrs (nearly all Joshua Beggs), 26001 training 146, 26000 shop 114, 26501 16, 2025 projects 16, plus 193.5 hrs of regular time with no job. Math: 595 + 146 + 114 + 16 + 16 + 193.5 ≈ 1,081.", "fix": "Set a planned weekly overhead allowance for Josh; anything past it goes on the job he is running. No timesheet without a job or overhead project."}, {"t": "No cost codes on project time", "h": "most of 4,254 over-budget hrs", "why": "1,249 hrs on 25520 have no cost code; most TI hours on 25529, 25528, 25523, 25503 are \"-\". We know the job ran over, not which phase.", "fix": "Make cost code required on project timesheets and have foremen check codes every Friday. Then the Labor Report shows which phase blew up."}], "cards": {"|Project: Commercial New Con – over budget": {"what": "25512 Snohomish Self Storage 1,079 hrs (budget 572 / used 1,654; Darian Vantol 395, Jeffrey Randall 216; peaked Aug–Sep at 495 and 634 hrs/mo). 25520 Resurrection Presbyterian 699 (1,282 / 2,089; passed budget 4/22, still running, 1,249 hrs no cost code). 25530 Glacier Pointe 490 (1,344 / 1,834; passed budget 8/31).", "fixes": ["Write change orders now for any added scope on 25520 and 25530 before they close out.", "75% budget flag on every open project, reviewed weekly with the foreman and PM.", "Post-mortem 25512: crew-days and phases vs the bid, then fix the new-con bid template."]}, "|Project: Commercial TI – over budget": {"what": "16 jobs. 25529 Supreme Dumpling RTC 672 hrs (400 / 1,193, passed budget 2/11; Jeffrey Randall 356). 25528 Supreme Dumpling Tacoma 430 (383 / 820). 25523 La Parisienne 255 (477 / 821). 25503 Seattle Samosa 254 (240 / 523). 26118 Rianna 135 (319 / 454). 26134 Bandai Namco 121 (260 / 381). Most hours have no cost code.", "fixes": ["Raise restaurant TI labor on the bid sheet: these ran about 2x budget. Check the next bid against these actuals.", "Track field changes daily and price them as change orders the same week.", "Require cost codes so the next TI shows which phase is running over."]}, "|Overhead/non-billable project 26003": {"what": "Commercial Overhead Time (assigned by Tom/Josh only): 595 hrs, nearly all Joshua Beggs.", "fixes": ["Set a weekly overhead allowance for Josh (estimating, PM, ordering) and budget it in overhead.", "Time past the allowance goes on the job he is running, so it hits that job's budget.", "Review 26003 hours monthly; if it keeps growing, decide if Josh is field or office and price it that way."]}, "|Holiday / no-job time": {"what": "193.5 hrs of regular time (code 5010) with no job. Roland Gobel 24, Jeffrey Randall 20.2, others about 16.", "fixes": ["Friday timesheet review before payroll: no hours without a job or overhead project.", "Holidays go on the holiday pay code, not regular time.", "Give the crew a short list of overhead projects (shop, training) so they have somewhere right to put time."]}, "|Overhead/non-billable project 26001": {"what": "Training: 146 hrs.", "fixes": ["Set a yearly training-hours budget per tech and plan it on slow weeks.", "Tie training to a skill gap on the scorecard so it pays back.", "Track it monthly against the budget."]}, "|Overhead/non-billable project 26000": {"what": "Shop: 114 hrs, Josh 96.5.", "fixes": ["Shop prep for a specific job (prefab, staging) goes on that job.", "Keep true shop time (cleanup, van stock) on 26000 with a monthly cap.", "Review monthly."]}, "|Project: Commercial Repalcement – over budget": {"what": "5 jobs. 26145 Packard 21.5 hrs; 26125 Vons ice machines 20.8 hrs (budget 13.7 / used 34.5).", "fixes": ["Raise ice-machine swap labor: ran about 2.5x the hours bid.", "Add travel and haul-off time as their own lines on replacement bids.", "Compare the next 3 replacements vs bid to confirm the new numbers."]}, "|Proposed – over budget": {"what": "5 jobs. 925663 EQR-Odin 25.75 hrs past quote hours.", "fixes": ["Quote EQR jobs from actuals on past EQR jobs.", "Call the PM when a quoted job hits its hours so they can CO or stop.", "Review the 5 jobs at month end."]}, "|Warranty – $0 billed": {"what": "5 jobs. La Parisienne drain pan 12.5 hrs; Bell Overlake 9.25 hrs.", "fixes": ["Find why the La Parisienne drain pan failed and add the check to start-up.", "Link every warranty call to the original project so it shows on that job.", "Back-charge the vendor or sub when it was their part or work."]}, "|Overhead/non-billable project 26501": {"what": "Commercial construction non-billable: 16.25 hrs.", "fixes": ["Spell out what goes here or close it.", "Move job-specific time to the job.", "Review monthly."]}, "|Overhead/non-billable project 25505": {"what": "2025 shop project, 8 hrs still logged.", "fixes": ["Close 2025 overhead projects in BuildOps.", "Point the crew to the 2026 shop project.", "Check no other 2025 projects are open."]}, "|Overhead/non-billable project 25508": {"what": "2025 job-walk project, 8 hrs.", "fixes": ["Close it; log bid walks to the 2026 bid/overhead project.", "Track bid-walk hours per bid to see bid cost.", "Review monthly."]}, "|Time & Material – $0 billed": {"what": "1 job, 2 hrs (Jeff driving).", "fixes": ["Bill drive time on T&M jobs.", "If it was a parts run, put it on the job it served.", "Check T&M jobs for $0 before closing."]}, "|Project: Commercial TI – $0 billed": {"what": "25500 Quick Parts, 2 hrs.", "fixes": ["Put parts runs on the job the parts are for.", "Close the Quick Parts project.", "Bill parts-run time on T&M jobs."]}}}, "Commercial Service": {"top3": [{"t": "Warranty callbacks", "h": "≈171 hrs", "why": "84.5 hrs (Agreements) + 86 hrs (Repairs) = 170.5 hrs, all at $0. Vons Kirkland 43.25 (incl. 9260291: Jack Tacchi 25 hrs, job later canceled), Vons Harbor Steps 39.25 (ice machine, repeat walk-in leaks), EQR Harbor Steps 25, Sharps 19.75 (new install froze). 96 of the hours are \"Warranty On Project\".", "fix": "One root-cause visit for each repeat site (Vons Kirkland, Vons Harbor Steps, Harbor Steps) instead of more callbacks. Link every warranty call to its install."}, {"t": "Quoted jobs under-budgeted", "h": "≈210 hrs", "why": "Proposed over budget: 178 hrs on 48 repair jobs + 31.7 on 16 agreement jobs = 209.8 hrs. 9260206 Harbor Steps TXV budget 6 / used 20.75; 9260011 Centennial WSHP 3 / 12.25; 9260237 San Fermo evap 9 / 27.75. Gasket jobs keep running over.", "fix": "Quote from actuals of past jobs (TXV, evap, gaskets, WSHP). Add recovery/evac and diagnostic time as their own lines."}, {"t": "Calls billed short or $0", "h": "≈50 hrs", "why": "Billed short 21.78 (Repairs) + 9.69 (Agreements), $0 proposed 18.25 + 0.5 = 50.2 hrs. 9260266 Harbor Steps breaker 13 hrs billed $219 (needed an electrician); 9260166 Vons coolers 9 hrs billed $180; EQR Helios / Olympus / Redd Dog $0.", "fix": "Check hours vs invoice before every job closes. Stop the clock and call the office when the problem is another trade's."}], "cards": {"Repairs|Proposed – over budget": {"what": "48 jobs. 9260206 Harbor Steps TXV 14.75 over (budget 6 / used 20.75). 9260237 San Fermo evap 11.15 (9 / 27.75). 9260071 vacant retail PM 10.75 (10 / 20.75). 9260011 Centennial WSHP 9.25 (3 / 12.25). 9260261 Indus 9.25 (9 / 18.25).", "fixes": ["Quote hours from actuals on past jobs of the same kind (TXV, evap, WSHP).", "Add recovery/evac and diagnostic time as their own quote lines.", "Review the 5 biggest misses each month and update the quote numbers."]}, "Repairs|Warranty – $0 billed": {"what": "15 jobs. 9260291 Vons Kirkland 25 hrs (Jack Tacchi, job canceled). 9260203 Harbor Steps lobby 21.75. Bellevue Meadows mini-splits/ERV 5.5. San Fermo leaking after install 5.25.", "fixes": ["Find out why 9260291 burned 25 hrs and was canceled; fix whatever let that happen.", "Link each warranty call to the install job or project so it hits that job.", "Root-cause visit at Harbor Steps lobby instead of more callbacks."]}, "Agreements|Warranty – $0 billed": {"what": "19 jobs. Vons Harbor Steps ice machine 20.5 hrs; Sharps new install froze 13.5; Vons Kirkland drain line 10; repeat Vons Harbor Steps walk-in leaks.", "fixes": ["One root-cause visit on the Vons Harbor Steps walk-in leaks.", "Find why the Sharps install froze and add the check to start-up.", "Back-charge the manufacturer or installer when it is their part or work."]}, "Agreements|Proposed – over budget": {"what": "16 jobs. Gasket jobs under-budgeted again and again.", "fixes": ["Set a gasket hours number per door from actuals.", "Quote gaskets by door count on the PM visit, not as a lump.", "Check the gasket quotes vs actual at month end."]}, "Agreements|Quarterly Maintenance Member – over budget": {"what": "12 jobs. SA525505-11 Vons 7 hrs over; SA525510-3 Reuben's 6.9; CDA Buckley visits budgeted 0.25–1 hr.", "fixes": ["Re-set PM visit hours per site at renewal; 15-minute budgets are not real.", "Raise price on agreements that run over every quarter.", "Add found repairs as quotes instead of fixing on PM time."]}, "Repairs|Proposed – billed short": {"what": "9 jobs. 9260266 Harbor Steps breaker 13 hrs billed $219, needed an electrician.", "fixes": ["Stop the clock and call the office when it turns into another trade's problem.", "Check hours vs invoice before closing.", "Bill extra visits as a change to the quote."]}, "Repairs|Proposed – $0 billed": {"what": "3 jobs. EQR Helios 8.25 hrs, Olympus 5.75, Redd Dog 4.25.", "fixes": ["Invoice them or write down why they were free.", "No proposed job closes at $0 without office sign-off.", "Bill a diagnostic fee when the customer declines the quote."]}, "Repairs|Holiday / no-job time": {"what": "16 hrs with no job.", "fixes": ["Every hour on a job or overhead project.", "Holidays on the holiday pay code.", "Friday timesheet review."]}, "Repairs|Overhead/non-billable project 26503": {"what": "Commercial Service/Maintenance non-billable: 20 hrs.", "fixes": ["Spell out what goes here; most should be on a job.", "Move job time to the job.", "Review monthly."]}, "Repairs|Overhead/non-billable project 26001": {"what": "Training: 12.75 hrs.", "fixes": ["Planned training is fine; keep a yearly budget.", "Tie it to a skill gap.", "Track monthly."]}, "Agreements|Proposed – billed short": {"what": "3 jobs. 9260166 Vons coolers 9 hrs billed $180.", "fixes": ["Check hours vs invoice before closing.", "Quote Vons cooler work from actuals.", "Bill extra trips."]}, "Repairs|Time & Material – over budget": {"what": "9260146 CalPortland 7.25 hrs; worked 9.25, billed 6.25 (approved per Tom/Tim).", "fixes": ["Fine if approved; note the reason on the job.", "Connect to controls remotely or bring the laptop on the first trip to cut repeat visits.", "Set a not-to-exceed on T&M calls with the customer up front."]}, "Repairs|Overhead/non-billable project 26000": {"what": "Shop: 6 hrs.", "fixes": ["Put job prep on the job.", "Keep true shop time small.", "Review monthly."]}, "Repairs|Overhead/non-billable project 26003": {"what": "Commercial overhead: 2.5 hrs.", "fixes": ["Check why a service tech is on construction overhead.", "Use 26503 for service overhead.", "Review monthly."]}, "Repairs|Part/Equipment Pick Up – $0 billed": {"what": "2.25 hrs.", "fixes": ["Put pickups on the job the part is for.", "Bill pickup time on T&M.", "Have parts delivered to the job when the vendor can."]}, "Repairs|Marketing For Customer Retention – $0 billed": {"what": "0.75 hrs.", "fixes": ["Fine; keep it small.", "Track it to see if it brings work.", "Use the visit to sell an agreement or quote."]}, "Agreements|Proposed – $0 billed": {"what": "1 job, 0.5 hrs.", "fixes": ["Invoice or note the reason.", "No $0 close without office sign-off.", "Bill a diagnostic fee when the customer declines."]}, "Repairs|Time & Material – $0 billed": {"what": "9260140 Harbor Steps comm room, 0.5 hrs, canceled.", "fixes": ["Bill a trip charge on canceled calls.", "Confirm the call with the site before rolling.", "Put the trip-charge rule on the work order terms."]}, "Repairs|Project-related service (Costs apply to related project) – $0 billed": {"what": "9260005 EQR Venn lineset, 49.5 hrs, $0. These costs belong to the related project.", "fixes": ["LOWEST PRIORITY: can only be fixed with interdepartmental billing, which we are not ready for.", "Until then, note the related project number on each of these jobs.", "Revisit when interdepartmental billing is set up."], "low": true}}}, "Residential Construction": {"top3": [{"t": "Mohammad and Sheppard ran 1,241 hrs past budget", "h": "≈1,241 hrs", "why": "25519 Mohammad: budget 611 / used 1,552 (254%), passed budget 4/29, Roland Gobel 545 hrs. 26138 Sheppard: budget 190 / used 490 (258%) in 6 weeks at ~20 crew-hrs/day. Math: 941 + 300 = 1,241.", "fix": "Post-mortem on both: what was bid vs what was built and what changed without a change order. Reset residential new-con bid hours from these actuals."}, {"t": "Small jobs and remodels quoted too low", "h": "≈124 hrs", "why": "Proposed over 49.3 hrs (9260006 Piaseczny budget 6 / used 34.5; Porcaro 13.8; Bridenbaugh 7). Remodels over 74.85 (25525 Acheson Gould 98 / 145; 26127 Terada 40 / 70). Math: 49.3 + 74.85 = 124.2.", "fix": "Quote small jobs from actuals with a minimum; add a contingency or T&M clause on remodels."}, {"t": "Labor-only install coded as warranty", "h": "53 hrs", "why": "9260038 McKeehan: 53 hrs of a labor-only mini-split install set up as warranty, billed $0.", "fix": "Find out if it was promised free or coded wrong. Bill it if billable; warranty type only for real callbacks."}], "cards": {"|Project: Residential New Con – over budget": {"what": "25519 Mohammad 941 hrs (611 / 1,552; Roland Gobel 545). 26138 Sheppard 300 (190 / 490). 26148 Topinka 13.75 (29 / 42.75).", "fixes": ["Post-mortem on Mohammad and Sheppard: bid vs built, changes with no CO.", "Reset residential new-con bid hours from these actuals.", "75% budget flag on every open residential project."]}, "|Project: Residential Remodel – over budget": {"what": "25525 Acheson Gould 40.6 hrs (98 / 145). 26127 Terada 29.6 (40 / 70). 26112 Boyd 4.7.", "fixes": ["Add a contingency line or T&M clause for hidden conditions on remodels.", "Price changes in the field as COs the same week.", "Compare remodel bids vs actuals quarterly."]}, "|Warranty – $0 billed": {"what": "4 jobs. 9260038 McKeehan 53 hrs, labor-only install coded as warranty.", "fixes": ["Find out if McKeehan was promised free; bill it if not.", "Warranty job type only for real callbacks on our work.", "Office checks job type on new jobs at setup."]}, "|Proposed – over budget": {"what": "9260006 Piaseczny 28.5 hrs (budget 6 / used 34.5). Porcaro 13.8. Bridenbaugh 7.", "fixes": ["Quote small jobs from actuals of similar jobs.", "Set a minimum hours number on residential quotes.", "PM reviews quotes under 10 hrs before they go out."]}, "|Holiday / no-job time": {"what": "32 hrs with no job.", "fixes": ["Every hour on a job or overhead project.", "Holidays on the holiday pay code.", "Friday timesheet review."]}, "|Overhead/non-billable project 26001": {"what": "Training: 12.5 hrs.", "fixes": ["Planned training is fine; keep a yearly budget.", "Tie it to a skill gap.", "Track monthly."]}, "|Project: Residential Replacement – over budget": {"what": "1 job, 5.5 hrs.", "fixes": ["Check the replacement labor number.", "Add haul-off time on bids.", "Watch the next few."]}, "|Time & Material – over budget": {"what": "1 job, 4.25 hrs.", "fixes": ["Bill all T&M hours or note why not.", "Office checks T&M hours vs invoice before closing.", "Set a not-to-exceed with the customer up front."]}, "|Overhead/non-billable project 26000": {"what": "Shop: 3.25 hrs.", "fixes": ["Put job prep on the job.", "Keep true shop time small.", "Review monthly."]}}}, "Residential Service": {"top3": [{"t": "Repairs running over the quote", "h": "≈27 hrs", "why": "Proposed over budget 19 hrs on 9 jobs (Kimi Huston cabin 10 over) + T&M over 7.75 (Gibbons 5.75). Math: 19 + 7.75 = 26.75.", "fix": "Quote from actuals and add travel time for remote sites; bill all T&M hours."}, {"t": "Repeat warranty calls and member visits over budget", "h": "≈21 hrs", "why": "Warranty 8 hrs (Repairs) + 2.75 (Agreements); member visits over 6.25 + 3.75. Bill Tannahill thermostats \"still not working\" (5 hrs total), Sharon Macy, Nestor; Gorn 3 over. Math: 8 + 2.75 + 6.25 + 3.75 = 20.75.", "fix": "One root-cause visit at Tannahill; reset member visit hours at renewal."}, {"t": "Time not billed", "h": "≈12 hrs", "why": "T&M $0 6.75 (Schwab ice machine diagnostic) + proposed $0 4.25 + billed short 1.29 = 12.3 hrs.", "fix": "Always bill diagnostic time; no job closes at $0 without office sign-off."}], "cards": {"Repairs|Proposed – over budget": {"what": "9 jobs. Kimi Huston cabin 10 hrs over.", "fixes": ["Add travel time for remote sites to the quote.", "Quote from actuals of past jobs.", "Review the misses monthly."]}, "Repairs|Warranty – $0 billed": {"what": "3 jobs. Sharon Macy, Bill Tannahill (\"still not working\"), Nestor.", "fixes": ["One root-cause visit at Tannahill, not another callback.", "Link each warranty call to its install.", "Back-charge the manufacturer when it is a part failure."]}, "Repairs|Time & Material – over budget": {"what": "2 jobs. Gibbons 5.75 hrs.", "fixes": ["Bill all T&M time or note why not.", "Office checks T&M hours vs invoice before closing.", "Set a not-to-exceed with the customer up front."]}, "Repairs|Time & Material – $0 billed": {"what": "Schwab ice machine diagnostic, 6.75 hrs at $0.", "fixes": ["Always bill diagnostic time.", "No T&M job closes at $0 without office sign-off.", "Tell the customer the diagnostic fee before rolling."]}, "Agreements|Annual Maintenance Member – over budget": {"what": "3 jobs. Gorn 3 hrs over.", "fixes": ["Reset visit hours per home at renewal.", "Quote found repairs instead of fixing on PM time.", "Raise price on plans that run over every year."]}, "Repairs|Proposed – $0 billed": {"what": "2 jobs, 4.25 hrs.", "fixes": ["Invoice or note why it was free.", "No $0 close without office sign-off.", "Bill a diagnostic fee when the customer declines."]}, "Agreements|Biannual Maintenance Member – over budget": {"what": "2 jobs, 3.75 hrs.", "fixes": ["Reset visit hours at renewal.", "Quote found repairs separately.", "Raise price on plans that run over every year."]}, "Agreements|Warranty – $0 billed": {"what": "Tannahill thermostats, 2.75 hrs.", "fixes": ["Root-cause once with the Repairs callbacks.", "Link the call to the install.", "Back-charge the manufacturer if it is a part failure."]}, "Repairs|Proposed – billed short": {"what": "2 jobs, 1.29 hrs.", "fixes": ["Check hours vs invoice before closing.", "Bill extra trips as a change to the quote.", "Review misses monthly."]}, "Repairs|Project-related service (Costs apply to related project) – $0 billed": {"what": "9260044 McArdle, 26 hrs, $0. These costs belong to the related project.", "fixes": ["LOWEST PRIORITY: can only be fixed with interdepartmental billing, which we are not ready for.", "Until then, note the related project number on each of these jobs.", "Revisit when interdepartmental billing is set up."], "low": true}}}};
OSC.nbKey = (lab) => { const m = lab.match(/^(Agreements|Repairs): (.*)$/); return m ? m[1] + '|' + m[2] : '|' + lab; };
OSC.DEPTS = ['Commercial Service', 'Residential Service', 'Commercial Construction', 'Residential Construction'];
OSC.el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
dash.draw('nb-list', (el) => {
  const d = dash.data('nonbilled');
  el.replaceChildren();
  if (d.status !== 'ok') { el.textContent = d.status === 'error' ? 'Failed to load' : '—'; return; }
  const allRows=OSC.cur(d.data),intentional=r=>/warranty|marketing expense/i.test([r.part,r.reason].join(' '))&&/\$0|no bill|not bill|unbilled/i.test(r.reason||''),rows = allRows.filter(r=>!intentional(r)), E = OSC.el;
  const intentionalRows=allRows.filter(intentional);if(intentionalRows.length){const fold=E('details','intentional-nonbilling31'),summary=E('summary',null,'Intentionally non-billable warranty / marketing work');fold.append(summary,E('p',null,'Billing is not expected on these jobs. Recorded hours remain visible here for cost review.'));for(const r of intentionalRows)fold.append(E('p',null,r.department+' · '+r.reason+' · '+OSC.fmt(r.hours,'h')+' hours'));el.append(fold);}
  const per = (dep) => {
    const K = (OSC.NB[dep] || {}).cards || {};
    // R71: PTO/Holiday are already in field hours. Project their reasons only,
    // preferring a supplied Total over its component parts to avoid duplicates.
    const special=r=>r.reason==='PTO'||r.reason==='Holiday';
    const paid=['PTO','Holiday'].flatMap(reason=>{
      const found=rows.filter(r=>r.department===dep&&r.reason===reason);
      const totals=found.filter(r=>!r.part||r.part==='Total'),chosen=totals.length?totals:found;
      return chosen.length?[{department:dep,part:'Total',reason,hours:d3.sum(chosen,r=>+r.hours)}]:[];
    });
    let L = rows.filter((r) => r.department === dep&&!special(r));
    if (dep.endsWith('Service')) { const p = L.filter((r) => r.part && r.part !== 'Total'); if (p.length) L = p; }
    const key = (r) => (r.part && r.part !== 'Total' ? r.part : '') + '|' + r.reason;
    L = L.map((r) => ({ r, k: key(r), h: +r.hours, c: K[key(r)] })).sort((a, b) => (!!(a.c && a.c.low) - !!(b.c && b.c.low)) || b.h - a.h);
    return L.concat(paid.map(r=>({r,k:'|'+r.reason,h:+r.hours,c:null})));
  };
  el.appendChild(E('h3', 't3h', '3 biggest items to work on — every department'));
  for (const dep of OSC.DEPTS) {
    const T = (OSC.NB[dep] || {}).top3 || []; if (!T.length) continue;
    const tot = d3.sum(per(dep), (x) => x.h);
    const hd = E('div', 'nbdh'); hd.append(E('b', null, dep), E('span', 'muted', ` — ${OSC.fmt(tot, 'h')} non-billed hours`)); el.appendChild(hd);
    const g = E('div', 't3');
    T.forEach((t, i) => { const c = E('div', 't3c'); const top = E('div'); top.append(E('b', 'n', i + 1), E('b', null, t.t), E('span', 'muted', ` (${t.h})`));
      const fx = E('div', 'fx'); fx.append(E('b', null, 'Work on: '), t.fix); c.append(top, E('div', null, t.why), fx); g.appendChild(c); });
    el.appendChild(g);
  }
  for (const dep of OSC.DEPTS) {
    const L = per(dep); if (!L.length) continue;
    const hd = E('h3', 'nbdep'); hd.append(dep, E('span', 'muted', ` — ${OSC.fmt(d3.sum(L, (x) => x.h), 'h')} non-billed hours, reason by reason`)); el.appendChild(hd);
    const max = d3.max(L, (x) => x.h) || 1;
    for (const x of L) {
      const box = E('div', 'nbr' + (x.c && x.c.low ? ' low' : ''));
      const it = E('div', 'nbi'); const lab = E('div', 'lab', x.r.reason); if (x.r.part && x.r.part !== 'Total') lab.append(E('span', 'muted', ' · ' + x.r.part));
      const bar = E('div', 'bar2'); const i = E('i'); i.style.width = (x.h / max) * 100 + '%'; bar.appendChild(i);
      it.append(lab, E('div', 'val', OSC.fmt(x.h, 'h')), bar); box.appendChild(it);
      if (x.c) {
        const w = E('div', 'nbw'); w.append(E('span', 'lb', 'What the jobs show'), x.c.what); box.appendChild(w);
        const g = E('div', 'fx3');
        (x.c.fixes || []).slice(0, 3).forEach((f, k) => { const c = E('div', 'fc'); c.append(E('span', 'lb', ['Most important', 'Next', 'Then'][k]), E('b', 'n', k + 1), f); g.appendChild(c); });
        box.appendChild(g);
      }
      el.appendChild(box);
    }
  }
});

dash.draw('open-work-rows', (tb) => {
  const d = dash.data('openwork');
  tb.replaceChildren();
  if (d.status !== 'ok') { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 8; td.textContent = d.status === 'error' ? 'Failed to load' : '—'; tr.appendChild(td); tb.appendChild(tr); return; }
  for (const dep of OSC.DEPTS) {
    const L = d.data.filter((r) => r.department === dep); if (!L.length) continue;
    const pj = L.filter((r) => r.kind === 'Project'), jb = L.filter((r) => r.kind !== 'Project');
    const hr = document.createElement('tr'); hr.className = 'dh'; const ht = document.createElement('td'); ht.colSpan = 8; ht.textContent = `${dep} — ${pj.length} open projects, ${jb.length} open jobs`; hr.appendChild(ht); tb.appendChild(hr);
    for (const r of pj.concat(jb)) {
      const b = r.budget_hours === '' || r.budget_hours == null ? null : +r.budget_hours, w = +r.worked_hours || 0, over = b == null ? null : w - b;
      const cells = [[r.number], [r.name], [r.kind + ': ' + r.type + (r.part ? ' · ' + r.part : '')], [r.status], [b == null ? '–' : OSC.fmt(b, 'h'), 'n'], [OSC.fmt(w, 'h'), 'n'], [over == null ? '–' : OSC.fmt(over, 'h'), 'n' + (over > 0 ? ' bad' : '')], [OSC.fmt(+r.billed_to_date || 0, '$0'), 'n']];
      const tr = document.createElement('tr');
      for (const [v, c] of cells) { const td = document.createElement('td'); if (c) td.className = c; td.textContent = v; tr.appendChild(td); }
      tb.appendChild(tr);
    }
  }
});

OSC.jobsDept = ''; OSC.jobsMoved = false;
VROOT.querySelectorAll('#jobs-dept').forEach((s) => s.addEventListener('change', () => { OSC.jobsDept = s.value; dash.draw('job-rows'); }));
VROOT.querySelectorAll('#jobs-moved').forEach((c) => c.addEventListener('change', () => { OSC.jobsMoved = c.checked; dash.draw('job-rows'); }));
dash.draw('job-rows', (tb) => {
  const d = dash.data('jobs');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const rows = OSC.cur(d.data).filter((r) => (!OSC.jobsDept || r['Report dept'] === OSC.jobsDept) && (!OSC.jobsMoved || r['Moved?'] === 'MOVED'));
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.dataset.key = OSC.key(r.period, r['Report dept'], r['Job/Project #']);
    const vals = [r['Report dept'], r['Job/Project #'], r['Name'], r['Type'], r['Status'], r['BuildOps dept'], r['Moved?'] ? 'Yes' : '',
      OSC.fmt(r['Field hrs'], 'h'), r['Budget hrs'] === '' ? '–' : OSC.fmt(r['Budget hrs'], 'h'), OSC.fmt(r['Billed $ (gross)'], '$0'), r['Billed-hrs method'], OSC.fmt(r['Billed hrs'], 'h'), OSC.fmt(r['Non-billed hrs'], 'h')];
    vals.forEach((v, i) => {
      const td = document.createElement('td');
      if ([7, 8, 9, 11, 12].includes(i)) td.className = 'n';
      if (i === 6 && v) td.className = 'warn';
      td.textContent = v ?? '';
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  }
});

;

dash.calc('payrates', {
  title: 'Payment Mix and cost by department',
  description: 'Shares of dollars collected by payment method, fee rates, and blended processing cost per department and company-wide, this year to date.',
  inputs: ['paymix'],
  fn: (mix) => {
    const rows = mix.map((r) => ({ ...r }));
    const tot = { department: 'Company' };
    for (const k of ['collected', 'card', 'payabli_ach', 'bank_ach', 'check_other', 'card_fees', 'ach_fees']) tot[k] = rows.reduce((s, r) => s + (+r[k] || 0), 0);
    rows.push(tot);
    const pct = (a, b) => (b ? a / b : null);
    return rows.map((r) => {
      const c = +r.collected, card = +r.card, pach = +r.payabli_ach, bach = +r.bank_ach, free = +r.check_other, cf = +r.card_fees, af = +r.ach_fees, paid = card + pach;
      return { department: r.department, collected: c, card_share: pct(card, c), card_cost: pct(cf, card), ach_share: pct(pach + bach, c), ach_cost: pct(af, pach + bach),
        free_share: pct(free, c), paid_share: pct(paid, c), blended_paid: pct(cf + af, paid), blended_all: pct(cf + af, c) };
    });
  },
});
window.OSCPM = {
  pct: (v) => (v === null || v === undefined || isNaN(v) ? '–' : (v * 100).toFixed(2) + '%'),
  row: (dept) => { const r = dash.data('payrates'); return r.status === 'ok' && r.data ? r.data.find((x) => x.department === dept) || null : null; },
};
dash.draw('pm-val', (el) => {
  const w = decodeURIComponent((el.dataset.where || '').split('=')[1] || '');
  const r = OSCPM.row(w);
  el.textContent = r ? OSCPM.pct(r[el.dataset.field]) : '–';
});
dash.draw('pm-rows', (tb) => {
  tb.replaceChildren();
  const d = dash.data('payrates');
  if (d.status !== 'ok' || !d.data) return;
  for (const r of d.data) {
    const tr = document.createElement('tr');
    if (r.department === 'Company') tr.className = 'tot';
    const cells = [[r.department, ''], [OSC.fmt(r.collected, '$0'), 'n'], [OSCPM.pct(r.card_share), 'n'], [OSCPM.pct(r.card_cost), 'n'], [OSCPM.pct(r.ach_share), 'n'], [OSCPM.pct(r.ach_cost), 'n'],
      [OSCPM.pct(r.free_share), 'n'], [OSCPM.pct(r.paid_share), 'n'], [OSCPM.pct(r.blended_paid), 'n'], [OSCPM.pct(r.blended_all), 'n']];
    cells.forEach(([v, c]) => { const td = document.createElement('td'); td.textContent = v; if (c) td.className = c; tr.appendChild(td); });
    tb.appendChild(tr);
  }
});

;

window.OSCTAB = {
  show: (name, link) => {
    if (name !== 'payment-cost') name = 'scorecard';
    VROOT.querySelectorAll('[data-tab-page]').forEach((s) => { s.hidden = s.dataset.tabPage !== name; });
    VROOT.querySelectorAll('.sc-only').forEach((e) => { e.hidden = name !== 'scorecard'; });
    VROOT.querySelectorAll('.tab[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    if (link) dash.setLink(name === 'payment-cost' ? 'payment-cost' : null);
  },
};
VROOT.querySelectorAll('.tab[data-tab]').forEach((b) => b.addEventListener('click', () => OSCTAB.show(b.dataset.tab, true)));
OSCTAB.show('scorecard', false);
window.addEventListener('hashchange', () => OSCTAB.show('scorecard', false));


});
