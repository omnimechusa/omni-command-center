'use strict';
/* app3.js: Wrap-Up tab (this week's wrap-up re-drawn natively, same parser as the desktop board) and Construction. */

/* ================= WRAP-UP ================= */
const WR = {model: null, src: null, err: ''};
const wT = s => String(s || '').replace(/\s+/g, ' ').trim();
const wBg = el => { const m = String(el && el.getAttribute && el.getAttribute('style') || '').match(/background:\s*(#[0-9a-fA-F]{3,6})/); return m ? m[1].toUpperCase() : ''; };
const wSev = bg => ({'#39FF14': 'urgent', '#B42318': 'problem', '#FFF1C2': 'warn', '#0B5D2E': 'ok', '#E3ECE6': 'info', '#E8E8E8': 'neutral', '#FFFFFF': 'outline'}[bg] || 'info');
const WCHIP = {
  urgent: 'color:var(--cc-warn);border-color:var(--cc-warn)',
  problem: 'color:var(--cc-text);border-color:var(--cc-bad)',
  warn: 'color:var(--cc-warn);border-color:var(--cc-warn)',
  ok: 'color:var(--cc-muted);border-color:var(--cc-kelly)',
  info: 'color:var(--cc-muted);border-color:var(--cc-line)',
  neutral: 'color:var(--cc-muted);border-color:var(--cc-line)',
  outline: 'color:var(--cc-text);border-color:var(--cc-faint)'
};
const wChip = c => `<span class="pill" style="${WCHIP[c.sev] || ''}">${esc(c.t)}</span>`;
function wrapParse(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); const all = [...doc.querySelectorAll('td')];
  const isH = td => /border-left:\s*8px solid #39FF14/i.test(td.getAttribute('style') || ''); const heads = all.filter(isH);
  const M = {sections: [], kpis: [], date: '', actions: [], done: {}, doneActionIds: [], who: null, heads: [], scores: [], markers: [], src: ''};
  const dl = [...doc.querySelectorAll('div,td')].find(e => e.children.length === 0 && /^Week of /i.test(wT(e.textContent))); M.date = dl ? wT(dl.textContent) : '';
  doc.querySelectorAll('div[style*="font:bold 30px"]').forEach(v => { const l = v.nextElementSibling, s = l && l.nextElementSibling; M.kpis.push({v: wT(v.textContent), l: wT(l && l.textContent), s: wT(s && s.textContent)}); });
  const pos = (a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
  const inSec = (el, i) => pos(heads[i], el) && (!heads[i + 1] || pos(el, heads[i + 1]));
  const cellOf = td => { const b = td.querySelector('b'); const chips = [...td.querySelectorAll('span[style*="inline-block"]')].map(s => ({t: wT(s.textContent), sev: wSev(wBg(s))})); const nd = td.querySelector('div[style*="#5A6B60"]');
    const c = td.cloneNode(true); c.querySelectorAll('span[style*="inline-block"],a').forEach(x => x.remove()); const n2 = c.querySelector('div[style*="#5A6B60"]'); if (n2) n2.remove();
    return {title: b ? wT(b.textContent) : '', text: wT(c.textContent), chips, note: nd ? wT(nd.textContent) : '', links: [...td.querySelectorAll('a')].map(a => ({t: wT(a.textContent), h: a.getAttribute('href') || ''}))}; };
  heads.forEach((h, i) => { const name = wT(h.textContent); const sec = {name, key: name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), caption: '', cols: [], rows: [], subs: []};
    const tb = h.closest('table'); const cap = tb && tb.nextElementSibling; if (cap && cap.tagName === 'DIV' && /#5A6B60/.test(cap.getAttribute('style') || '')) sec.caption = wT(cap.textContent);
    const tds = all.filter(td => inSec(td, i));
    sec.cols = tds.filter(td => /font:\s*bold 10px/.test(td.getAttribute('style') || '') && /background:\s*#0E1A12/i.test(td.getAttribute('style') || '')).map(td => wT(td.textContent));
    const rowsTr = [...new Set(tds.filter(td => td.getAttribute('valign') === 'top' && /border-bottom:\s*1px solid #D6E0D9/i.test(td.getAttribute('style') || '')).map(td => td.parentElement))];
    if (!/ACTION LISTS|WHO IS WHERE|TEAM SCORE/.test(name)) sec.rows = rowsTr.map(tr => [...tr.children].map(cellOf));
    sec.subs = tds.filter(td => /background:\s*#0E1A12/i.test(td.getAttribute('style') || '') && /font:\s*bold 13px/.test(td.getAttribute('style') || '')).map(td => ({name: wT(td.textContent), note: wT(td.nextElementSibling && td.nextElementSibling.textContent), el: td}));
    M.sections.push(sec);
    if (/ACTION LISTS/.test(name)) {
      doc.querySelectorAll('div[style*="border-radius:11px"]').forEach(n => { if (!inSec(n, i)) return; const tr = n.closest('tr'); const tdT = tr.querySelector('td[style*="13px/1.45"]') || tr.children[1]; if (!tdT) return;
        const c = tdT.cloneNode(true); const chip = [...c.querySelectorAll('span[style*="inline-block"]')].map(s => wT(s.textContent)); c.querySelectorAll('span[style*="inline-block"]').forEach(s => s.remove());
        const hrefs = [...tr.querySelectorAll('a')].map(a => a.getAttribute('href') || ''); const done = hrefs.find(x => /field=Status/.test(x)) || '', edit = hrefs.find(x => /EditForm\.aspx/.test(x)) || '';
        const m = done.match(/id=(\d+)/) || edit.match(/ID=(\d+)/); const ow = (done.match(/owner=(\w+)/) || [])[1] || '';
        let grp = ''; for (const s of sec.subs) if (pos(s.el, n)) grp = s.name;
        M.actions.push({n: wT(n.textContent), group: grp, owner: ow, text: wT(c.textContent), due: chip.find(x => /^DUE/.test(x)) || chip[0] || '', chips: chip, id: m ? m[1] : '', edit}); });
      tds.filter(td => td.getAttribute('colspan') === '3' && /Done since last email/i.test(td.textContent)).forEach(td => { let grp = ''; for (const s of sec.subs) if (pos(s.el, td)) grp = s.name; const completion=wT(td.textContent).replace(/^Done since last email:\s*/i, '');
        M.done[grp]=completion;
        M.doneActionIds.push(...CCOpsTodo24.completedIds(completion)); });
    }
    if (/WHO IS WHERE/.test(name)) { const ppl = tds.filter(td => /font:\s*bold 12px/.test(td.getAttribute('style') || ''));
      M.who = {days: sec.cols.slice(1), rows: ppl.map(p => { const d = []; let x = p.nextElementSibling; while (x && d.length < 7) { d.push({t: wT(x.textContent), bg: wBg(x), isNew: /border-left:\s*4px solid #39FF14/i.test(x.getAttribute('style') || '')}); x = x.nextElementSibling; } return {p: wT(p.textContent), d}; })}; }
    if (/HEADS UP/.test(name)) doc.querySelectorAll('div[style*="border-top:0"][style*="padding:9px 14px"]').forEach(d => { if (inSec(d, i)) M.heads.push(wT(d.textContent)); });
    if (/TEAM SCORE/.test(name)) { doc.querySelectorAll('div[style*="font:bold 28px"]').forEach(v => { if (!inSec(v, i)) return; const card = v.closest('td[width="33%"]') || v.closest('table'); const txt = wT(card && card.textContent); const nm = card && card.querySelector('div[style*="font:bold 10px"]'); const run = card && card.querySelector('div[style*="font:bold 20px"]');
        const tr = txt.match(/(up|down) (\d+) from (\d+)%/i); M.scores.push({who: wT(nm && nm.textContent), week: wT(v.textContent), run: wT(run && run.textContent), trend: tr ? tr[0] : (/first week scored/i.test(txt) ? 'first week scored' : '')}); });
      tds.filter(td => /font:\s*bold 13px/.test(td.getAttribute('style') || '') && !/background/.test(td.getAttribute('style') || '')).forEach(td => { const r = td.parentElement && td.parentElement.querySelector('td[align="right"]'); let grp = ''; for (const s of sec.subs) if (pos(s.el, td)) grp = s.name; M.markers.push({who: grp, m: wT(td.textContent), v: wT(r && r.textContent)}); }); }
  });
  M.sections.forEach(s => s.subs.forEach(x => delete x.el));
  const src = [...doc.querySelectorAll('div')].reverse().find(d => /^Sources:/i.test(wT(d.textContent))); M.src = src ? wT(src.textContent) : '';
  return M;
}
async function wrapModel() { const html = String(await L.wrap()); if (WR.src !== html) { WR.src = html; try { WR.model = wrapParse(html); WR.err = ''; } catch (e) { WR.model = null; WR.err = String(e.message || e); } } return WR.model; }
const wKey = a => 'wa_' + (a.id || a.text.slice(0, 40));
const WTITLE = n => ({'NEXT WEEK ON THE BOARD': 'Next week', 'WHO IS WHERE': 'Who is where', 'COMING UP': 'Coming up', 'ACTION LISTS': 'To Do', 'SITE READINESS': 'Site readiness', 'EQUIPMENT AND MATERIAL NEEDS': 'Equipment & material', 'ORDERS AND REQUESTS': 'Orders', 'PERMITS': 'Permits', 'LEAD TIMES': 'Lead times', 'HEADS UP': 'Heads up', 'TEAM SCORE': 'Team score', "HOW WE'RE SCORED": "How we're scored"}[n] || n.charAt(0) + n.slice(1).toLowerCase());
const wGrpKey = g => 'al-' + g.toLowerCase().replace(/[^a-z]+/g, '-');
const wMine = M => M.actions.filter(a => a.group === 'TOM' || (/CREW/.test(a.group) && a.owner === 'Tom'));
DYN.wrap = () => { const M = WR.model; if (!M) return [['myweek', 'My week'], ['full', 'Full wrap-up']];
  const AL = M.sections.find(x => /ACTION LISTS/.test(x.name)); const groups = AL ? AL.subs.map(g => g.name) : ['TOM', 'JOSH', 'LUCAS', 'CREW FOLLOW-UPS'];
  return [['myweek', 'My week']].concat(groups.map(g => [wGrpKey(g), (/CREW/.test(g) ? 'Crew' : g.charAt(0) + g.slice(1).toLowerCase()) + "'s To Do"]), M.sections.filter(s => !/ACTION LISTS/.test(s.name)).map(s => [s.key, WTITLE(s.name)]), [['full', 'Full wrap-up']]); };
function wActCard(a, mine) { const k = wKey(a), urgent = /TODAY/.test(a.due);
  return `<div class="card ${urgent ? 'bad' : mine ? 'flag' : ''}"><div class="t">${esc(a.text)}</div><div class="s">${esc(a.group)}${a.id ? ' · item #' + esc(a.id) : ''}</div><div>${a.chips.map(c => `<span class="pill" style="${/TODAY/.test(c) ? WCHIP.urgent : WCHIP.ok}">${esc(c)}</span>`).join('')}</div>
  <div class="acts"><button class="btn pri" data-x="wdone" data-id="${esc(a.id)}" data-t="${esc(a.text)}" data-o="${esc(a.group)}">✓ Done</button><button class="btn" data-x="wdate" data-next="1" data-id="${esc(a.id)}" data-t="${esc(a.text)}" data-o="${esc(a.group)}">Next week</button>
  <input type="date" data-wd="${esc(a.id || k)}" style="max-width:150px"><button class="btn" data-x="wdate" data-k="${esc(a.id || k)}" data-id="${esc(a.id)}" data-t="${esc(a.text)}" data-o="${esc(a.group)}">Delayed → set date</button></div>
  <div class="acts">${['Josh', 'Tom', 'Lucas'].filter(p => p.toUpperCase() !== a.group).map(p => `<button class="btn" data-x="wassign" data-p="${p}" data-id="${esc(a.id)}" data-t="${esc(a.text)}">→ ${p}</button>`).join('')}<button class="btn" data-x="todo" data-t="${esc(a.text.slice(0, 240))}">To Do</button>${sinkBtn(k)}</div></div>`; }
const wCellTxt = c => c ? [c.title, c.text, c.note, ...(c.chips || []).map(x => x.t)].filter(Boolean).join(' ') : '';
function wRows(cols, rows) {   /* a wrap-up table as cards: first cell is the title, the rest are labeled lines */
  return rows.map(r => { const c0 = r[0] || {}; return `<div class="card"><div class="t">${esc(c0.title || c0.text || '')}</div>${c0.title && c0.text && c0.text !== c0.title ? `<div class="s">${esc(c0.text.replace(c0.title, '').trim())}</div>` : ''}${(c0.chips || []).length ? '<div>' + c0.chips.map(wChip).join('') + '</div>' : ''}${c0.note ? `<div class="s">${esc(c0.note)}</div>` : ''}
    ${r.slice(1).map((c, i) => { const body = [c.title && c.title !== c.text ? '<b>' + esc(c.title) + '</b> ' : '', esc((c.text || '').replace(c.title || '\u0000', '').trim() || (c.title && c.title === c.text ? c.title : ''))].join(''); if (!body.trim() && !(c.chips || []).length && !c.note) return ''; return `<div class="p"><span class="muted">${esc(cols[i + 1] || '')}</span> ${body}${(c.chips || []).length ? ' ' + c.chips.map(wChip).join('') : ''}${c.note ? `<div class="s">${esc(c.note)}</div>` : ''}</div>`; }).join('')}
    <div class="acts"><button class="btn" data-x="todo" data-t="${esc(r.map(wCellTxt).filter(Boolean).slice(0, 3).join(' — ').slice(0, 200))}">To Do</button></div></div>`; }).join('') || '<div class="empty">Nothing in this section this week.</div>'; }
const wProblem = sec => sec ? sec.rows.filter(r => r.some(c => (c.chips || []).some(x => x.sev === 'problem' || x.sev === 'warn' || x.sev === 'outline'))) : [];
VD.wrap = async s => {
  await loadSunk(); const M = await wrapModel();
  if (s === 'full') { W.wrap = () => { const f = document.getElementById('wrapframe'); if (!f) return; f.src = URL.createObjectURL(new Blob([WR.src || ''], {type: 'text/html'})); f.onload = () => { try { f.style.height = (f.contentDocument.documentElement.scrollHeight + 20) + 'px'; } catch (_) { f.style.height = '4000px'; } }; };
    return `<div class="muted">This week's wrap-up as emailed (SharePoint wrapup.html)</div><iframe id="wrapframe" sandbox="allow-same-origin allow-popups" style="width:100%;border:0;border-radius:12px;background:#fff;min-height:70vh;margin-top:8px"></iframe>`; }
  W.wrap = null;
  if (!M) return `<div class="err">Couldn't read this week's wrap-up${WR.err ? ': ' + esc(WR.err) : ''}.</div>`;
  const mine = wMine(M); BADGE.wrap_myweek = mine.filter(a => !isSunk(wKey(a))).length;
  const sec = re => M.sections.find(x => re.test(x.name));
  if (s === 'myweek') { const others = g => M.actions.filter(a => a.group === g);
    const probs = wProblem(sec(/SITE READINESS/)).concat(wProblem(sec(/NEXT WEEK/))), ord = sec(/ORDERS/), ordP = wProblem(ord), lead = sec(/LEAD TIMES/), perm = sec(/PERMITS/);
    return `<div class="kpis">${kpi(BADGE.wrap_myweek, 'My open actions')}</div><div class="muted">${esc(M.date)}</div><h2>Your actions</h2>` + lanes(mine.map(a => ({k: wKey(a), h: wActCard(a, true)})), 'None open.') + (M.done.TOM ? `<div class="s"><b>Done since last email:</b> ${esc(M.done.TOM)}</div>` : '')
    + `<h2>Crew & site problems<small>${probs.length + M.heads.length}</small></h2>` + M.heads.map(h => `<div class="card flag"><div class="t">Heads up</div><div class="p">${esc(h)}</div><div class="acts"><button class="btn" data-x="todo" data-t="${esc(h.slice(0, 200))}">To Do</button><button class="btn pri" data-x="ask" data-ref="wrap_ask" data-title="Wrap-up follow-up" data-proj="Construction Weekly Wrap-Up" data-q="${esc('Heads up from the wrap-up: ' + h + ' — what do we do about it? Check the job and tell me.')}">Ask Claude ➜</button></div></div>`).join('')
    + probs.map(r => `<div class="card flag"><div class="t">${esc(r[0].title || r[0].text)}</div><div class="s">${r.slice(1).map(c => esc([c.text, c.note].filter(Boolean).join(' · '))).filter(Boolean).join(' | ')}</div><div>${r.flatMap(c => c.chips || []).map(wChip).join('')}</div>
      <div class="acts"><button class="btn" data-x="todo" data-t="${esc((r[0].title || r[0].text) + ': ' + r.flatMap(c => c.chips || []).map(x => x.t).join(', '))}">To Do</button><button class="btn pri" data-x="ask" data-ref="wrap_ask" data-title="Wrap-up follow-up" data-proj="Construction Weekly Wrap-Up" data-q="${esc('Site problem on ' + (r[0].title || r[0].text) + ': ' + r.map(c => [c.text, c.note, ...(c.chips || []).map(x => x.t)].join(' ')).join(' | ') + '. Sort it out with Josh and tell me what\'s needed from me.')}">Have Claude chase it ➜</button></div></div>`).join('')
    + (ordP.length ? `<h2>Orders to chase<small>${ordP.length}</small></h2>` + wRows(ord.cols, ordP) : '') + (lead ? `<h2>Lead times</h2>` + wRows(lead.cols, lead.rows) : '') + (perm ? `<h2>Permits</h2>` + wRows(perm.cols, perm.rows) : '')
    + `<h2>This week vs last</h2><div class="kpis">${M.kpis.map(k => kpi(esc(k.v), k.l + (k.s ? ' · ' + k.s : ''))).join('')}${M.scores.map(x => kpi('Week '+esc(x.week.split(' ')[0]),x.who+(x.trend?' (last week '+x.trend.split('from ').pop()+')':''))).join('')}</div>`
    + ['JOSH', 'LUCAS', 'CREW FOLLOW-UPS'].map(g => `<details class="handled"><summary>${/CREW/.test(g) ? 'Crew follow-ups' : g.charAt(0) + g.slice(1).toLowerCase() + "'s To Do"} (${others(g).length})</summary>${others(g).map(a => wActCard(a)).join('')}</details>`).join(''); }
  if (s.startsWith('al-')) { const AL = sec(/ACTION LISTS/); const g = ((AL && AL.subs) || []).find(x => wGrpKey(x.name) === s) || {name: s.slice(3).toUpperCase(), note: ''};
    const list = M.actions.filter(a => a.group === g.name), today = list.filter(a => /TODAY/.test(a.due)).length;
    return `<div class="muted">${esc(M.date)}</div><div class="kpis">${kpi(list.filter(a => !isSunk(wKey(a))).length, 'Open')}${kpi(today, 'Due today', today ? 'warn' : '')}</div><h2>${esc(/CREW/.test(g.name) ? 'Crew follow-ups' : g.name.charAt(0) + g.name.slice(1).toLowerCase() + "'s To Do")}<small>${esc(g.note || '')}</small></h2>`
    + lanes(list.map(a => ({k: wKey(a), h: wActCard(a, g.name === 'TOM' || /CREW/.test(g.name))})), 'Nothing open.') + (M.done[g.name] ? `<div class="s"><b>Done since last email:</b> ${esc(M.done[g.name])}</div>` : ''); }
  const S = M.sections.find(x => x.key === s); if (!S) return '<div class="empty">Section not in this week\'s wrap-up.</div>';
  let body;
  if (/WHO IS WHERE/.test(S.name) && M.who) body = M.who.rows.map(r => `<div class="card"><div class="t">${esc(r.p)}</div>${r.d.slice(0, M.who.days.length).map((d, i) => d.t ? `<div class="p"><span class="muted">${esc(M.who.days[i] || '')}</span> ${esc(d.t)}${d.isNew ? ' <span class="pill g">NEW</span>' : ''}</div>` : '').join('')}</div>`).join('');
  else if (/TEAM SCORE/.test(S.name)) body = `<div class="kpis">${M.scores.map(x => kpi('Week '+esc(x.week.split(' ')[0]),x.who+(x.trend?' (last week '+x.trend.split('from ').pop()+')':''))).join('')}</div>` + tbl(null, M.markers.filter(m=>m.m!==m.v).map(m => [esc(m.who), '<b>' + esc(m.m) + '</b>', esc(m.v)]));
  else if (/HEADS UP/.test(S.name)) body = M.heads.map(h => `<div class="card"><div class="p">${esc(h)}</div><div class="acts"><button class="btn" data-x="todo" data-t="${esc(h.slice(0, 200))}">To Do</button></div></div>`).join('') || '<div class="empty">No heads-up this week.</div>';
  else body = wRows(S.cols.length ? S.cols : (S.rows[0] || []).map((_, i) => 'Col ' + (i + 1)), S.rows);
  return `<h2>${esc(S.name)}</h2>${S.caption ? `<div class="muted">${esc(S.caption)}</div>` : ''}${body}`;
};
const WPROJ = {proj: 'Construction Weekly Wrap-Up'};
X.wdone = async d => { await qAdd('fix', 'wrap_done_' + (d.id || Date.now()), 'Wrap-up item done', `Mark Construction To-Dos item ${d.id ? '#' + d.id : ''} ("${d.t}", ${d.o}) as Status = Done in the SharePoint list (site OmniMech), with today's date and "Tom, from the Command Center" in Detail.`, WPROJ); return 'handled'; };
X.wdate = async d => { let dt; if (d.next) { const x = new Date(); x.setDate(x.getDate() + ((8 - x.getDay()) % 7 || 7)); dt = ymd(x); } else { dt = (document.querySelector(`[data-wd="${CSS.escape(d.k)}"]`) || {}).value; if (!dt) return toast('Pick the new date first'); dt = noWeekend(dt); }
  await qAdd('fix', 'wrap_date_' + (d.id || Date.now()), 'Wrap-up item delayed', `In the SharePoint list Construction To-Dos (site OmniMech), set item ${d.id ? '#' + d.id : ''} ("${d.t}", ${d.o}) Due Date = ${dt} and add "Delayed by Tom from the Command Center ${new Date().toLocaleDateString()}" to Detail. Use the Microsoft 365 connector / Graph (no browser).`, WPROJ); toast('New date ' + dayS(dt) + ', Claude is updating the list'); return 'handled'; };
X.wassign = async d => { await qAdd('fix', 'wrap_asg_' + (d.id || Date.now()), 'Reassign to ' + d.p, `Reassign Construction To-Dos item ${d.id ? '#' + d.id : ''} ("${d.t}") to ${d.p} in the SharePoint list, and let ${d.p} know (Teams or email draft for Tom to send).`, WPROJ); return 'handled'; };

/* ================= CONSTRUCTION ================= */
function publishDate(value,stale={}) {
  const day=String(value||'').slice(0,10),age=(Date.parse(todayYMD())-Date.parse(day))/86400000;
  return '<p class="'+(age>8?'aged41':'publish-date')+'">Data as of '+esc(day||'unknown')+'</p>'+
    Object.entries(stale||{}).map(([key,date])=>'<small class="aged41">'+esc(key)+' not refreshed since '+esc(date)+'</small>').join(' ');
}
async function cJobs() { const B = await L.jobBoard(); const t = todayYMD(); const dd = (a, b) => { const x = Date.parse(a), y = Date.parse(b || t); return isNaN(x) ? null : Math.round((y - x) / 864e5); };
  const jobs = (B.jobs || []).map(e => { const J = e.job || {}, m = J.meta || {}, r = (J.runs || []).map((run,i)=>({run,i})).sort((a,b)=>(Date.parse(b.run.capturedAt)||0)-(Date.parse(a.run.capturedAt)||0)||b.i-a.i)[0]?.run || {}, tg = r.targets || {}, a = r.actuals || {}, fr = a.fieldReports || {}; const last = (fr.dates || []).slice(-1)[0] || '';
    const o = {key: e.key, dept: e.department, status: e.status, name: m.jobName || e.key, customer: m.customer || '', crew: m.crew || '', report: e.reportUrl || '', hrsPct: tg.hours ? a.hours / tg.hours : null, costPct: tg.totalCost ? a.totalCost / tg.totalCost : null, hrs: a.hours, hrsB: tg.hours, cost: a.totalCost, costB: tg.totalCost, mPlan: tg.marginPct, mNow: a.marginPct, target: tg.targetDate || '',
      staleParts:r.staleParts||{}, lastReport: last, reportAge: last ? dd(String(last).slice(0,10),t) : null, reps: fr.submitted != null ? fr.submitted + ' of ' + fr.expected : '', captured: r.capturedAt || '', todo: ((r.notes || {}).manager || {}).areasToWorkOn || [], safety: a.safetyIncident, punch: a.punchListOpen};
    o.flags = []; if (o.status === 'Active') { if (o.hrsPct > 1.1) o.flags.push('Hours ' + p0(o.hrsPct) + ' of budget'); if (o.costPct > 1) o.flags.push('Cost ' + p0(o.costPct) + ' of budget'); if (o.target && o.target < t) o.flags.push('Past target date ' + o.target); if (o.reportAge != null && o.reportAge > 7) o.flags.push('No field report in ' + o.reportAge + ' days'); if (o.safety) o.flags.push('Safety incident'); if (o.punch) o.flags.push(o.punch + ' punch items open'); }
    return o; });
  return {B, jobs}; }
async function cPermits() { const P = await L.permits(); const portals = P.portals || {}; const t = todayYMD(); const until = s => { const x = Date.parse(s); return isNaN(x) ? null : Math.round((x - Date.parse(t)) / 864e5); };
  const permits = Object.entries(P.permits || {}).map(([id, p]) => { const o = Object.assign({id}, p, {portalUrl: (portals[p.portalId] || {}).url || '', open: !/finaled|cancelled|expired/.test(p.stage || '')}); o.flags = [];
    if (/corrections/.test(p.stage || '')) o.flags.push('Corrections requested'); if (/ready_to_issue/.test(p.stage || '')) o.flags.push('Ready to issue, pay and pull'); if (+p.feesDue > 0) o.flags.push('Fees due ' + m$(+p.feesDue));
    const ex = p.expiresDate ? until(p.expiresDate) : null; if (o.open && ex != null && ex <= 60) o.flags.push(ex < 0 ? 'EXPIRED ' + p.expiresDate : 'Expires in ' + ex + ' days (' + p.expiresDate + ')'); if (/tom submits/i.test(p.notes || '')) o.flags.push('Tom submits and pays'); return o; });
  return {P, permits, insp: Object.entries(P.inspections || {}).map(([id, i]) => Object.assign({id}, i))}; }
function cJobCard(j) { const k = 'job_' + j.key;
  return `<div class="card flag"><div class="t">${esc(j.key)} ${esc(j.name)}</div><div class="s">${esc(j.customer)} · ${esc(j.dept)} · crew ${esc(String(j.crew).slice(0, 90))}</div><div>${j.flags.map(f => `<span class="pill y">${esc(f)}</span>`).join('')}</div>
  <div class="p muted">Hours ${Math.round(j.hrs || 0)} of ${Math.round(j.hrsB || 0)} (${p0(j.hrsPct)}) · cost ${m$(j.cost)} of ${m$(j.costB)} (${p0(j.costPct)}) · margin ${P0(j.mNow)} vs ${P0(j.mPlan)} planned · reports ${esc(j.reps)}${j.lastReport ? ' · last ' + esc(j.lastReport) : ''} · target ${esc(j.target || '–')}</div>
  ${j.todo.length ? `<details class="fold"><summary>What to work on (${j.todo.length})</summary><div class="p">${j.todo.map(esc).join('\n')}</div></details>` : ''}
  <div class="acts">${j.report ? `<a class="btn" href="${esc(j.report)}" target="_blank" rel="noopener">KPI report</a>` : ''}<button class="btn pri" data-x="ask" data-ref="co" data-title="Construction follow-up" data-proj="Reports & KPIs" data-q="${esc('Job ' + j.key + ' ' + j.name + ': ' + j.flags.join('; ') + '. Find out why (BuildOps hours, field reports, POs, talk to Josh) and tell me what we do about it.')}">Have Claude dig in ➜</button><button class="btn" data-x="todo" data-t="${esc(j.key + ' ' + j.name + ': ' + j.flags.join('; '))}">To Do</button>${sinkBtn(k)}</div></div>`; }
function permitStatus(value){
 return String(value||'').split(/\s*\((?:per |not verified|internal)|\s*;\s*/i)[0].replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
}
function cPermitCard(p) { const k = 'pmt_' + p.id;
  return `<div class="card flag"><div class="t">${esc(p.project || p.id)}</div><div class="s">${esc(p.jurisdiction)} · ${esc(p.type || '')} · #${esc(p.permitNumber || '')} · ${esc(permitStatus(p.stage))}${p.lastChangeDate ? ' · changed ' + esc(p.lastChangeDate) : ''}</div><div>${p.flags.map(f => `<span class="pill y">${esc(f)}</span>`).join('')}</div>
  ${p.lastChangeNote ? `<div class="p muted">${esc(String(p.lastChangeNote))}</div>` : ''}
  <div class="acts">${p.portalUrl ? `<a class="btn" href="${esc(p.portalUrl)}" target="_blank" rel="noopener">Portal</a>` : ''}${p.url ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Permit / folder</a>` : ''}<button class="btn pri" data-x="ask" data-ref="pm" data-title="Permit follow-up" data-proj="Permit Application Agent" data-q="${esc('Permit ' + (p.permitNumber || p.id) + ' (' + p.project + ', ' + p.jurisdiction + '): ' + p.flags.join('; ') + '. Handle what you can (permit-weekly-check rules); anything that needs my payment or signature comes back to me with the exact steps.')}">Have Claude handle it ➜</button><button class="btn" data-x="todo" data-t="${esc('Permit ' + (p.permitNumber || '') + ' ' + p.project + ': ' + p.flags.join('; '))}">To Do</button>${sinkBtn(k)}</div></div>`; }
V.construction_act = async () => {
  const [jb, pm] = await Promise.all([cJobs().catch(e => ({err: e.message, jobs: []})), cPermits().catch(e => ({err: e.message, permits: [], insp: []})), loadSunk()]); const it = [];
  pm.permits.filter(p => p.open && p.flags.length).forEach(p => it.push({k: 'pmt_' + p.id, h: cPermitCard(p)}));
  pm.insp.filter(i => /required|scheduled/.test(i.status || '')).forEach(i => { const k = 'insp_' + i.id; it.push({k, h: `<div class="card"><div class="t">Inspection ${esc(i.status)}: ${esc(i.type || i.milestone || '')}</div><div class="s">${esc(i.jurisdiction || '')} · #${esc(i.permitNumber || '')}${i.date ? ' · ' + esc(i.date) : ''}</div><div class="p">${esc(String(i.notes || ''))}</div>
    <div class="acts"><button class="btn pri" data-x="ask" data-ref="pm" data-title="Permit follow-up" data-proj="Permit Application Agent" data-q="${esc('Inspection ' + (i.type || i.milestone) + ' on permit ' + i.permitNumber + ' is ' + i.status + '. Get it booked with Josh/the crew and tell me the date.')}">Have Claude book it ➜</button><button class="btn" data-x="todo" data-t="${esc('Inspection ' + (i.type || i.milestone) + ' ' + i.permitNumber)}">To Do</button>${sinkBtn(k)}</div></div>`}); });
  jb.jobs.filter(j => j.flags.length).sort((a, b) => b.flags.length - a.flags.length || (b.hrsPct || 0) - (a.hrsPct || 0)).forEach(j => it.push({k: 'job_' + j.key, h: cJobCard(j)}));
  BADGE.construction_act = it.filter(x => !isSunk(x.k)).length;
  const A = jb.jobs.filter(j => j.status === 'Active');
  return (jb.err ? `<div class="err">Job Board: ${esc(jb.err)}</div>` : '') + (pm.err ? `<div class="err">Permits: ${esc(pm.err)}</div>` : '')
  + `<div class="kpis">${kpi(A.length, 'Active jobs')}${kpi(A.filter(j => j.hrsPct > 1.1).length, 'Hours >110% of budget', A.some(j => j.hrsPct > 1.1) ? 'bad' : '')}${kpi(A.filter(j => j.costPct > 1).length, 'Cost over budget', A.some(j => j.costPct > 1) ? 'warn' : '')}${kpi(A.filter(j => j.reportAge > 7).length, 'No field report 7+ days', A.some(j => j.reportAge > 7) ? 'warn' : '')}
  ${kpi(pm.permits.filter(p => p.open).length, 'Open permits')}${kpi(pm.permits.filter(p => p.open && p.flags.length).length, 'Permits needing action', pm.permits.some(p => p.open && p.flags.length) ? 'warn' : '')}${kpi(pm.insp.filter(i => /required/.test(i.status || '')).length, 'Inspections to book')}</div>
  <div class="muted">${jb.B ? 'Job Board run ' + esc(jb.B.__folder || '') : ''}${pm.P ? ' · permits ' + esc(pm.P.updatedAt || '') : ''}</div><h2>Needs you</h2>` + lanes(it, 'Nothing needs you in Construction right now.');
};
function cDept(list) { const A = list.filter(j => j.status === 'Active'), t = todayYMD(); const sum = k => A.reduce((s, j) => s + (j[k] || 0), 0); const sh = sum('hrs'), sb = sum('hrsB'), sc = sum('cost'), scb = sum('costB');
  const avg = k => { const a = A.filter(j => j[k] != null); return a.length ? a.reduce((s, j) => s + j[k], 0) / a.length : null; };
  const rep = A.map(j => (j.reps || '').split(' of ').map(Number)).filter(x => x.length === 2 && x[1]); const rf = rep.reduce((s, x) => s + x[0], 0), re = rep.reduce((s, x) => s + x[1], 0);
  return {active: A.length, done: list.length - A.length, hrs: sh, hrsB: sb, hrsPct: sb ? sh / sb : null, cost: sc, costB: scb, costPct: scb ? sc / scb : null, mNow: avg('mNow'), mPlan: avg('mPlan'), over110: A.filter(j => j.hrsPct > 1.1).length, late: A.filter(j => j.target && j.target < t).length, rep: re ? rf / re : null, rf, re}; }
const cTiles = (k, label) => `<h2>${esc(label)}</h2><div class="kpis">${kpi(k.active, 'Active jobs · ' + k.done + ' complete')}${kpi(p0(k.hrsPct), 'Hours vs budget · ' + Math.round(k.hrs).toLocaleString() + ' of ' + Math.round(k.hrsB).toLocaleString(), k.hrsPct > 1.1 ? 'bad' : k.hrsPct > 1 ? 'warn' : '')}${kpi(p0(k.costPct), 'Cost vs budget · ' + kmoney(k.cost) + ' of ' + kmoney(k.costB), k.costPct > 1 ? 'warn' : '')}${kpi(P0(k.mNow), 'Avg margin now · plan ' + P0(k.mPlan), k.mNow != null && k.mPlan != null && k.mNow < k.mPlan ? 'warn' : '')}
  ${kpi(k.over110, 'Jobs over 110% hours', k.over110 ? 'bad' : '')}${kpi(p0(k.rep), 'Field reports filed · ' + k.rf + ' of ' + k.re, k.rep != null && k.rep < .8 ? 'warn' : '')}${kpi(k.late, 'Past target date', k.late ? 'warn' : '')}</div>`;
V.construction_kpis = async () => { const {B, jobs} = await cJobs(); const S2 = B.service || {}, R = B.review || {}, pool = B.pool || {};
  const cc = cDept(jobs.filter(j => /commercial/i.test(j.dept))), rc = cDept(jobs.filter(j => /residential/i.test(j.dept))), all = cDept(jobs);
  const sp = S2.people || [], cp = (R.people || []).filter(p => !p.former); const avgP = a => a.length ? a.reduce((s, p) => s + (p.pct || 0), 0) / a.length : null;
  return `<div class="muted">Job Board data ${esc(String(B.updatedAt || '').slice(0, 16))} · next refresh ${esc(String(CCSchedule21.upcoming(B.updatedAt,B.nextRefresh)||'unknown').slice(0,16))}</div>` + cTiles(all, 'Construction, all jobs') + cTiles(cc, 'Commercial construction') + (rc.active + rc.done ? cTiles(rc, 'Residential construction') : '')
  + `<h2>Service<small>${esc(S2.quarter || '')}</small></h2><div class="kpis">${kpi((S2.rows || []).length, 'Service calls scored · as of ' + (S2.asOf || ''))}${kpi(P0(avgP(sp)), 'Avg tech score · bar ' + P0(S2.bar), avgP(sp) < (S2.bar || 50) ? 'warn' : '')}${kpi(sp.filter(p => p.pct >= (p.bar || 50)).length + ' / ' + sp.length, 'Techs over the bar')}</div>
  <h2>Quarterly review<small>${esc(R.quarter || '')}</small></h2>${publishDate(R.asOf||B.updatedAt,B.staleParts)}<div class="kpis">${kpi(P0(avgP(cp)), 'Avg construction score · bar ' + P0((B.bars || {}).construction))}${kpi(cp.filter(p => p.pct >= (p.bar || 50)).length + ' / ' + cp.length, 'Crew over the bar')}${kpi((R.jobs || []).length, 'Jobs in the review')}${kpi(kmoney(pool.current && pool.current.field), 'Bonus pool now · ' + (pool.current ? pool.current.jobs : 0) + ' jobs · projected ' + kmoney(pool.projected && pool.projected.field))}</div>
  <div class="muted">${esc((B.bars || {}).note || '')} ${esc(pool.rule || '')}</div>`; };
const cMeter = (v, bar) => `<div class="bar ${v < bar ? 'over' : ''}"><i style="width:${Math.max(0, Math.min(100, v || 0))}%"></i></div>`;
V.construction_reports = async () => { const {jobs} = await cJobs(); const rows = jobs.filter(j => j.report).sort((a, b) => (a.status === 'Active' ? 0 : 1) - (b.status === 'Active' ? 0 : 1) || String(b.key).localeCompare(String(a.key)));
  return `<div class="muted">Each job's live KPI report (budget, progress, results; every run as a tab). ${rows.length} reports.</div>` + rows.map(j => `<div class="card ${j.flags.length ? 'flag' : ''}"><div class="row"><div class="t">${esc(j.key)} ${esc(j.name)}</div><span class="pill ${j.status === 'Active' ? 'g' : ''}">${esc(j.status)}</span></div>
    ${j.hrsPct != null ? `<div class="bar ${j.hrsPct > 1 ? 'over' : ''}"><i style="width:${Math.min(100, j.hrsPct * 100).toFixed(0)}%"></i></div><div class="s">Hours ${p0(j.hrsPct)} of budget (${Math.round(j.hrs || 0)} / ${Math.round(j.hrsB || 0)}) · cost ${p0(j.costPct)} · margin ${P0(j.mNow)} vs ${P0(j.mPlan)} plan · field reports ${esc(j.reps || '–')}</div>` : ''}
    <div class="s">${esc(j.customer)} · ${esc(j.dept)} · crew ${esc(String(j.crew || '').slice(0, 120))}</div><div class="acts"><a class="btn pri" href="${esc(j.report)}" target="_blank" rel="noopener">Open KPI report</a></div></div>`).join('') || '<div class="empty">No KPI reports yet.</div>'; };
V.construction_service = async () => { const {B} = await cJobs(); const S2 = B.service || {}, bar = S2.bar || 50;
  const rows = (S2.rows || []).map(r => Object.assign({}, r, {score: r.pos ? 100 * r.got / r.pos : null, parts: Object.entries(r.pct || {}).filter(([, v]) => v != null).map(([k, v]) => k + ' ' + Math.round(v) + '%').join(' · ')}));
  return `<h2>Techs<small>${esc(S2.quarter || '')} · bar ${P0(bar)}</small></h2>` + (S2.people || []).map(p => `<div class="card"><div class="row"><div class="t">${esc(p.emp)}</div><span class="pill ${p.pct >= bar ? 'g' : 'r'}">${P0(p.pct)}</span></div>${cMeter(p.pct, bar)}<div class="s">${p.jobs} jobs · ${Math.round(p.got)} of ${Math.round(p.pos)} pts${p.extra ? ' · +' + Math.round(p.extra) + ' extra' : ''}${p.preview_pct != null ? ' · with open jobs ' + P0(p.preview_pct) : ''}</div>${p.recs ? `<div class="p muted">Recommendations: ${esc(p.recs)}</div>` : ''}</div>`).join('')
  + `<h2>Service calls this quarter<small>${rows.length}</small></h2>` + rows.map(r => `<div class="card"><div class="row"><div><div class="t">${esc(r.key)} ${esc(r.name || '')}</div><div class="s">${esc(r.emp || '')} · ${esc(r.status || '')}</div></div><div class="amt">${P0(r.score)}</div></div>${r.desc ? `<div class="p muted">${esc(String(r.desc).slice(0, 140))}</div>` : ''}${r.parts ? `<div class="s">${esc(r.parts)}</div>` : ''}</div>`).join(''); };
V.construction_review = async () => { const {B} = await cJobs(); const R = B.review || {}, bar = (B.bars || {}).construction || 50, CO = R.changeOrders || {}; const ppl = (R.people || []).filter(p => !p.former);
  return `<div class="muted">${esc(R.note || '')} As of ${esc(R.asOf || '')}.</div><h2>Crew scores<small>${esc(R.quarter || '')}</small></h2>` + ppl.map(p => `<div class="card"><div class="row"><div class="t">${esc(p.emp)}</div><span class="pill ${p.pct >= bar ? 'g' : 'r'}">${P0(p.pct)}</span></div>${cMeter(p.pct, bar)}<div class="s">${esc(p.dept || '')} · ${Math.round(p.got || 0).toLocaleString()} of ${Math.round(p.pos || 0).toLocaleString()} pts${p.extra ? ' · +' + Math.round(p.extra) + ' extra' : ''}</div></div>`).join('')
  + `<h2>Jobs in the review<small>${(R.jobs || []).length}</small></h2>` + (R.jobs || []).map(j => { const cos = CO[j.key] || [];
    return `<details class="card fold"><summary><b>${esc(j.key)} ${esc(j.name)}</b> <span class="pill">${esc(j.dept || '')}</span> <span class="muted">${esc(j.status || '')}</span></summary><div class="p muted">${esc(String(j.desc || ''))}</div>
    ${(j.lines || []).map(l => `<div class="p"><b>${esc(l.emp)}</b> <span class="pill ${l.impact < 0 ? 'r' : 'g'}">${l.impact > 0 ? '+' : ''}${Math.round(l.impact)}</span>${l.hrs_on != null ? ' · ' + Math.round(l.hrs_on) + ' hrs on job' : ''}<div class="s">${(l.why || []).map(esc).join('<br>')}</div></div>`).join('')}
    ${cos.length ? `<div class="s" style="margin-top:8px"><b>Change orders</b></div>` + cos.map(c => `<div class="s">${esc(c.cor)} · ${esc(c.title)} · ${c.hours} hrs · ${esc(c.date)} · ${esc(c.status)}</div>`).join('') : ''}
    <div class="acts"><button class="btn" data-x="ask" data-ref="co" data-title="Construction follow-up" data-proj="Reports & KPIs" data-q="${esc('Quarterly review question on job ' + j.key + ' ' + j.name + ': check the Job Board scoring for this job and tell me if anything looks wrong.')}">Ask Claude about this job ➜</button></div></details>`; }).join(''); };
V.construction_insp = async () => { const {insp} = await cPermits(); const rank = s => /required/.test(s) ? 0 : /scheduled/.test(s) ? 1 : /partial/.test(s) ? 2 : 3;
  return `<div class="kpis">${kpi(insp.filter(i => /required/.test(i.status || '')).length, 'To book', 'hot')}${kpi(insp.filter(i => /scheduled/.test(i.status || '')).length, 'Scheduled')}${kpi(insp.length, 'All inspections')}</div>` + insp.sort((a, b) => rank(a.status || '') - rank(b.status || '') || String(b.date || '').localeCompare(String(a.date || ''))).map(i => `<div class="card ${/required/.test(i.status || '') ? 'flag' : ''}"><div class="row"><div><div class="t">${esc(i.type || i.milestone || '')}</div><div class="s">${esc(i.jurisdiction || '')} · #${esc(i.permitNumber || '')}${i.milestone && i.type ? ' · ' + esc(i.milestone) : ''}${i.date ? ' · ' + esc(i.date) : ''}</div></div><span class="pill">${esc(/scheduled/i.test(i.status)&&i.date&&i.date.slice(0,10)<todayYMD()?'Result needed':permitStatus(i.status))}</span></div>${i.notes ? `<div class="p muted">${esc(String(i.notes))}</div>` : ''}
    ${/required|scheduled/.test(i.status || '') ? `<div class="acts"><button class="btn" data-x="todo" data-t="${esc('Inspection ' + (i.type || i.milestone) + ' ' + i.permitNumber)}">To Do</button></div>` : ''}</div>`).join(''); };

/* Field Reports: boards/field/reports.json (PC job "Omni Field Reports": BuildOps daily reports + the photos already pulled) */
L.field = () => data('field', () => spJSON(board('field/reports.json')), 15);
// F40. The two grids have separate feeds. Never infer an empty grid from a failed read.
async function reportForms(area) {
  if (!CCProfiles.allowedTab(area === 'field' ? 'construction' : 'service',area === 'field' ? 'field' : 'reports')) return new Map();
  const raw = await boardRead18(area+'/forms40.json');
  if (!Array.isArray(raw?.groups)) throw Error('Forms unavailable');
  const groups = CCProfiles.filter(raw.groups).filter(g => g.forms.length || g.kpis.length);
  return new Map(groups.map(g=>[String(g.number),g]));
}
function formList(group,project,flags={},handled={}) {
  if(!group)return '';
  const items=[...group.forms,...group.kpis].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const id=encodeURIComponent(project||group.kind==='service'?group.id:group.number);
  const source='https://live.buildops.com/'+(project?'project/view/'+id+'/fieldreport?tab=forms':group.kind==='service'?'job/view/'+id:'maintenance/view/'+id+'?tab=forms-attachments');
  const rows=items.map(item=>{
    const valid=/^https:\/\/omnimechusa\.sharepoint\.com\/sites\/OmniMech\/Shared%20Documents\/Open%20Construction%20Projects\/Claude%20outputs\/boards\/reports\/files\/bo-[a-f0-9]{64}\.pdf$/.test(item.pdf||'');
    const pdf=valid?'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(item.pdf)+'">PDF</a>':item.status==='Draft'?'':'<span>PDF unavailable</span>';
    const marks=formFlags(item,group,project,flags);
    const done=handled[item.id]?.handled;
    const control=marks.some(m=>m.tone==='bad'||m.tone==='amber')?'<button class="btn" data-x="handleForm" data-id="'+esc(item.id)+'" data-undo="'+(done?'yes':'no')+'">'+(done?'Undo':'Handled')+'</button>':'';
    const facts=[{text:item.status,tone:item.status==='Submitted'?'good':'plain'},...marks];
    if(done)facts.push({text:'Handled by '+handled[item.id].by+' '+CCUI.shortDate(handled[item.id].at),tone:'good'});
    return '<div data-form-id="'+esc(item.id)+'"><b>'+esc(item.name)+'</b>'+CCUI.headerFacts({date:item.date,person:item.tech||item.updatedBy,customer:group.customer,department:group.department})+'<div class="acts">'+CCUI.bubbles(facts,true)+pdf+'<a class="btn" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Open in BuildOps</a>'+control+'</div></div>';
  }).join('');
  return '<div data-forms-for="'+esc(group.number)+'">'+rows+'</div>';
}
function formFlags(item,group,project,flags){
  function opportunity(department,quote){
    const maintenance=/maint/i.test(department);
    if(maintenance&&(project||group.activeAgreement!==false||!(group.repair||group.oneOff)))return [];
    const name=maintenance?'Maintenance':/construction|replacement/i.test(department)?'Replacement (Construction)':'Service';
    return [{text:'Opportunity: '+name+' — '+quote,tone:'opportunity'}];
  }
  const override=flags[item.id];
  if(override){
    if(/opportunity|green/i.test(override.level))return opportunity(override.department,override.quote);
    if(!/^(red|amber)$/i.test(override.level))return [];
    return [{text:override.reason+' — '+override.quote,tone:override.level.toLowerCase()==='red'?'bad':'amber'}];
  }
  const results=[];
  for(const {question='',answer='',note=''} of item.answers||[]){
    const failed=/^(fail(?:ed)?|no|needs repair|not completed)$/i.test(String(answer).trim());
    const negative=/\b(?:no (?:gas |water )?leaks?|no (?:issues|problems|repairs|damage)|not (?:needed|required|unsafe)|no signs? of|without|ruled out)\b/i;
    const problem=/\b(?:failed?|fail|needs? repair|repair (?:needed|required)|not completed|marked bad)\b/i;
    const danger=/\b(?:gas leak|CO|carbon monoxide|no (?:heat|cooling)(?: now)?|burning smell|active water damage|unsafe equipment)\b/;
    if(failed&&!/^(?:any |is there |are there )?(?:gas |water )?leaks?\??$/i.test(question.trim())){
      results.push({text:question+' — '+answer,tone:danger.test(question.replace(/\bCO\b/g,'carbon monoxide').toLowerCase())?'bad':'amber'});
    }
    for(const part of String(note).split(/[.!?\n]/).map(x=>x.trim()).filter(Boolean)){
      if(negative.test(part))continue;
      if(danger.test(part.replace(/\bCO\b/g,'carbon monoxide').toLowerCase()))results.push({text:part,tone:'bad'});
      else if(problem.test(part))results.push({text:part,tone:'amber'});
      const lead=part.match(/\b(?:recommend|quote|opportunity for|interested in)\s+(?:a |an )?(service|replacement|maintenance)\b/i);
      if(lead)results.push(...opportunity(lead[1],part));
    }
  }
  return results;
}
function formsButton(group,project){
  if(!group)return '';
  return '<button class="btn" data-x="openForms" data-area="'+(project?'construction':'service')+'" data-number="'+esc(group.number)+'">Forms ('+(group.forms.length+group.kpis.length)+')</button>';
}
async function formsView(project,countOnly=false){
  const area=project?'construction':'service',epoch=CCProfiles.epoch;
  if(!CCProfiles.allowedTab(area,'forms'))return '';
  const [groups,flags,handled,status]=await Promise.all([reportForms(project?'field':'service'),boardRead18('forms/form-flags.json').catch(()=>null),dbLoad('forms','handled',0).catch(()=>null),boardRead18('forms/pull-status.json').catch(()=>null)]);
  CCProfiles.stable(epoch);
  const states=handled?.docs||{},overrides=flags?.docs||{};
  const jobs=Array.from(groups.values(),g=>{
    const items=[...g.forms,...g.kpis],day=items.map(i=>i.date||'').sort().pop()||'';
    const marks=items.flatMap(i=>states[i.id]?.handled?[]:formFlags(i,g,project,overrides));
    return {g,day,marks,closed:g.closed||/closed|complete/i.test(status?.states?.[g.id]||g.status||'')};
  }).sort((a,b)=>b.day.localeCompare(a.day));
  CCBadges27.setCount(area,'forms',jobs.flatMap(j=>j.marks).filter(m=>['bad','amber'].includes(m.tone)).length);
  if(countOnly)return '';
  const card=({g,marks})=>'<article class="card item38" data-form-job="'+esc(g.number)+'"><h3>#'+esc(g.number)+' '+esc(g.label.replace(new RegExp('^'+g.number+'\\s*[-:–]?\\s*'),''))+'</h3>'+CCUI.bubbles(marks)+formList(g,project,overrides,states)+'</article>';
  const column=(name,rows)=>'<section><h2>'+name+'</h2>'+rows.filter(j=>!j.closed).map(card).join('')+'<details><summary>Closed jobs</summary>'+rows.filter(j=>j.closed).map(card).join('')+'</details></section>';
  const warning=status?.ok===false?CCUI.bubbles([{text:'Showing last good forms. '+status.reason,tone:'amber'}]):'';
  return warning+(project?column('Forms',jobs):'<section class="service-forms55"><h2>Service job and maintenance forms</h2>'+jobs.flatMap(({g})=>[...g.forms,...g.kpis].map(item=>({g,item}))).sort((a,b)=>String(b.item.date||'').localeCompare(String(a.item.date||''))).map(({g,item})=>'<article class="card item38" data-form-job="'+esc(g.number)+'"><h3>#'+esc(g.number)+' '+esc(g.label)+'</h3>'+CCUI.headerFacts({date:item.date,person:item.tech||item.updatedBy,customer:g.customer,department:g.department})+CCUI.bubbles([{text:g.kind==='service'?'Job form':'Maintenance form',tone:'plain'}])+formList({...g,forms:g.forms.includes(item)?[item]:[],kpis:g.kpis.includes(item)?[item]:[]},false,overrides,states)+'</article>').join('')+'</section>');
}
V.construction_forms=()=>formsView(true);
V.service_forms=()=>formsView(false);
let formJump='';
X.openForms=async(d,button)=>{
  if(!CCProfiles.allowedTab(d.area,'forms'))return;
  const epoch=CCProfiles.epoch,project=d.area==='construction';
  const [groups,flags,handled]=await Promise.all([reportForms(project?'field':'service'),boardRead18('forms/form-flags.json').catch(()=>null),dbLoad('forms','handled',0).catch(()=>null)]);
  CCProfiles.stable(epoch);
  const group=groups.get(d.number),body=document.createElement('div');
  body.innerHTML=group?formList(group,project,flags?.docs||{},handled?.docs||{}):'<p>No matching forms returned. Existing reports remain available.</p>';
  CCUI.bubbleFacts(body);CCUI.cardDialog('Forms',Array.from(body.childNodes),button);
};
W.construction_forms=W.service_forms=()=>{
  if(!formJump)return;
  const node=view.querySelector('[data-form-job="'+CSS.escape(formJump)+'"]');
  formJump='';
  if(node){const fold=node.closest('details');if(fold)fold.open=true;node.scrollIntoView({block:'center'});}
};
X.handleForm=async d=>{
  if(!CCProfiles.allowedTab(cur.tab,'forms'))return;
  await dbUpdate('forms','handled',d.id,{handled:d.undo!=='yes',by:CCProfiles.email,at:new Date().toISOString()});
  await render();
};
V.construction_field = async () => {
  const [d,forms]=await Promise.all([L.field().catch(e=>{if(missing(e))return {reports:[]};throw e;}),reportForms('field').catch(()=>null)]);
  if(!d.reports?.length) return '<div class="empty">No field reports yet.</div>';
  const noIssues=r=>/^no issues[.!]?$/i.test(String(r.text||'').trim());
  const byDay=(a,b)=>String(b.date||'').slice(0,10).localeCompare(String(a.date||'').slice(0,10))||
   Number(noIssues(a))-Number(noIssues(b))||String(b.id||'').localeCompare(String(a.id||''));
  const all=(d.reports||[]).slice().sort(byDay), media=await dbLoad('cc','fieldreports-media',5).catch(()=>({docs:{}}));
  const jobKey=r=>String(r.job_no||r.job||'?'), groups=new Map(); for(const r of all){const key=jobKey(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const photoRows=new Map(await Promise.all(all.map(async r=>[r,await fieldDropPhotos1204(r,'field')])));
  const meta=r=>CCUI.headerFacts({date:r.date,person:r.author,customer:r.customer||r.customerName,department:r.department})+CCUI.bubbles([{text:r.crew?'Crew '+r.crew:''},{text:r.hours?r.hours+' hrs':''},{text:r.weather}],true);
  const body=r=>{const day=media.docs?.[jobKey(r)+'|'+r.date];return (noIssues(r)?'<strong class="no-issues34">No issues</strong>':r.text?`<div class="p">${esc(r.text)}</div>`:'')+(globalThis.CCUI?.forms39?.(r,jobKey(r))||'')+fieldMedia1204(day,r,()=>'',photoRows.get(r)||[]);};
  const mini=r=>`<article class="previous-report" data-report-jump35="${esc(r.job||r.job_no)}" data-report-day35="${esc(String(r.date).slice(0,10))}" data-report-key27="${esc(String(r.id||jobKey(r)+'|'+r.date))}" data-report-title27="${esc((r.job_no||r.job||'Field report')+' '+r.date)}"><h3>${r.job_no?'#'+esc(r.job_no)+' ':''}${esc(r.job||'Field report')}</h3>${meta(r)}${body(r)}</article>`;
  const cards=[...groups.entries()].map(([key,reports])=>{const current=reports[0],older=reports.slice(1),first=older;
    const formGroup=forms?.get(key);forms?.delete(key);
    return {date:current.date,html:`<article class="card field-report-current" data-report-jump35="${esc(current.job||current.job_no)}" data-report-day35="${esc(String(current.date).slice(0,10))}" data-report-key27="${esc(String(current.id||jobKey(current)+'|'+current.date))}" data-report-title27="${esc((current.job_no||current.job||'Field report')+' '+current.date)}"><div class="row"><div><div class="t">${current.job_no?'#'+esc(current.job_no)+' ':''}${esc(current.job||'')}</div><div class="s">${meta(current)}</div></div></div>${body(current)}${formsButton(formGroup,true)}${older.length?`<details class="fold"><summary>Previous reports (${older.length})</summary><div data-previous-list>${first.map(mini).join('')}</div></details>`:''}</article>`};
  });
  const latest=all[0]?.date,yesterday=days1204(todayYMD(),-1),recent=days1204(todayYMD(),-10);
  const primary=cards.filter(c=>c.date>=yesterday),previous=cards.filter(c=>c.date<yesterday&&c.date>=recent),archived=cards.filter(c=>c.date<recent);
  const reports=primary.map(c=>c.html).join('')||'<p class="empty">No field reports for yesterday or today in the last PC publication. Previous job reports remain below; Omni Field Reports supplies the daily source.</p>';
  const history=(previous.length?'<details class="fold"><summary>Previous jobs from the last 10 days ('+previous.length+')</summary>'+previous.map(c=>c.html).join('')+'</details>':'')+(archived.length?'<details class="fold"><summary>Archive: older jobs ('+archived.length+')</summary>'+archived.map(c=>c.html).join('')+'</details>':'');
  return `<div class="kpis">${kpi(groups.size,'Jobs / projects')}${kpi(all.length,'Field reports')}${kpi(esc(dayS(String(d.updatedAt||'').slice(0,10))||'–'),'Pulled (PC, mornings)')}</div><h2>Field reports<small>Newest report open for each job · ${esc(latest?dayS(latest):'No reports')}</small></h2>` + reports+history;
};
