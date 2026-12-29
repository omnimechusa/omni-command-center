'use strict';
/* app6.js (Tom 12/6/26 1:20 AM, ORG-058). Loads last; overrides earlier views where noted.
   1. Today = at a glance across every section: what's late, due today/tomorrow or holding something up, each row taps to its page.
   2. Auto-clear: Command stops asking about old things (incidents, Ask-Claude items, field flags) once they're older than AGE_DAYS.
   3. Badges on Work, Personal and To Do.
   4. Construction > Job KPI reports / Job Board run the desktop board's own Job Board code (full report per job, same styling).
   5. New master tab Bonus Review (both departments). Service tab gets the service things (Service job board, lead times, bonus review).
   6. Every follow-up card gets every next-date choice. */

const AGE_DAYS = 4;                       /* Command "needs you" items older than this stop asking (they move to an Older fold) */
const ageDays6 = v => { const t = Date.parse(v || ''); return isNaN(t) ? null : (Date.now() - t) / 864e5; };
const fresh6 = v => { const a = ageDays6(v); return a === null || a <= AGE_DAYS; };
const tmrw6 = () => days1204(todayYMD(), 1);

/* ---------- tabs ---------- */
TABS.construction = TABS.construction.filter(([k]) => k !== 'service' && k !== 'review');
TABS.service = [['act', 'Needs you'], ['jobs', 'Service jobs'], ['bonus', 'Bonus review'], ['leadtime', 'Lead Times'], ['reports', 'Job/Visit Reports'], ['maintenance', 'Maintenance Reports']];
TABS.bonus = [['review', 'Bonus review']];

/* ---------- 4. desktop board views in the app ---------- */
async function kpiPicker6() {
  let jobs = [];
  try { jobs = (await cJobs()).jobs; } catch (_) {}
  const L = jobs.slice().sort((a, b) => (a.status === 'Active' ? 0 : 1) - (b.status === 'Active' ? 0 : 1) || String(a.key).localeCompare(String(b.key)));
  if (!L.length) return '';
  const opt = j => '<option value="' + esc(j.key) + '">' + esc(j.key + ' ' + (j.name || '')) + (j.flags && j.flags.length ? ' ⚠' : '') + '</option>';
  const act = L.filter(j => j.status === 'Active'), rest = L.filter(j => j.status !== 'Active');
  return '<label class="kpipick6">Job<select data-kpipick6>' + '<optgroup label="Active (' + act.length + ')">' + act.map(opt).join('') + '</optgroup>' +
    (rest.length ? '<optgroup label="Complete (' + rest.length + ')">' + rest.map(opt).join('') + '</optgroup>' : '') + '</select></label>';
}
document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-kpipick6]'); if (s) X.kpiPick6({k: s.value}); });
X.kpiPick6 = d => { if (!CCV.call('jobboard', 'pickJob', d.k)) toast('The Job Board is still loading'); document.querySelector('#view .ccpage')?.scrollIntoView({behavior: 'smooth'}); };
V.construction_reports = async () => ccvSlot('jobboard', 'construction');   /* the board's own PROJECT / JOB picker opens each job's full report */
V.construction_jobs = async () => ccvSlot('jobboard', 'construction');
V.service_jobs = async () => ccvSlot('jobboard', 'service');
V.bonus_review = async () => ccvSlot('jobboard', 'review');
V.service_bonus = async () => '<div class="s" style="margin:0 0 8px">Pick <b>Service</b> in the list switch to see the service techs.</div>' + ccvSlot('jobboard', 'review');

V.finance_score = async () => ccvSlot('scorecard', 'scorecard', {dash: {summary: {path: 'boards/finance/scorecard/summary.csv', fmt: 'csv'}, openwork: {path: 'boards/finance/scorecard/openwork.csv', fmt: 'csv'},
  projects: {path: 'boards/finance/scorecard/projects.csv', fmt: 'csv'}, nonbilled: {path: 'boards/finance/scorecard/nonbilled.csv', fmt: 'csv'}, jobs: {path: 'boards/finance/scorecard/jobs.csv', fmt: 'csv'}, days: {path: 'boards/finance/scorecard/days.json', fmt: 'json'},
  paymix: {path: 'boards/finance/paymix-pc.json', fallback: 'boards/finance/paymix.json', fmt: 'json'}}});
V.finance_paymix = async () => ccvSlot('paymix', '', {dash: {mix: {path: 'boards/finance/paymix-pc.json', fallback: 'boards/finance/paymix.json', fmt: 'json'}, days: {path: 'boards/finance/paymix-days.json', fmt: 'json'}}});

/* Service > Needs you: service job flags + service lead-time alerts */
V.service_act = async () => {
  await loadSunk();
  const [jb, lead, alerts] = await Promise.all([cJobs().catch(() => ({jobs: []})), L.lead().catch(() => null), L.leadAlerts().catch(() => null)]);
  const jobs = jb.jobs.filter(j => /service/i.test(j.dept || '') && j.flags.length && !isSunk('job_' + j.key));
  const al = lead ? leadTimes.alertsFor(leadTimes.rowsFrom(lead, 'service'), alerts || {}).filter(a => a.severity === 'red' || a.severity === 'amber') : [];
  const rows = lead ? Object.fromEntries(leadTimes.rowsFrom(lead, 'service').map(r => [r.id, r])) : {};
  return '<div class="kpis">' + kpi(jobs.length, 'Service jobs flagged', jobs.length ? 'bad' : '') + kpi(al.length, 'Service lead-time alerts', al.length ? 'bad' : '') + '</div>' +
    '<h2>Service jobs</h2>' + (jobs.map(j => '<button class="card flag glance6" data-x="go6" data-t="service" data-s="jobs"><div class="t">' + esc(j.key + ' ' + j.name) + '</div><div class="s">' +
      esc(j.flags.join(' · ')) + '</div></button>').join('') || '<div class="empty">No service job flags.</div>') +
    '<h2>Parts holding service up</h2>' + (al.map(a => { const r = rows[a.itemId] || {}; return '<button class="card bad glance6" data-x="go6" data-t="service" data-s="leadtime"><div class="t">' +
      esc(r.item || 'Item') + '</div><div class="s">' + esc([r.job, r.vendor, LEAD_RULE6[a.rule] || a.rule, a.date].filter(Boolean).join(' · ')) + '</div></button>'; }).join('') || '<div class="empty">Nothing late.</div>');
};
X.go6 = d => go(d.t, d.s);

/* ---------- 2. auto-clear old Command items ---------- */
{ const inc0 = L.incidents; L.incidents = async () => (await inc0()).map(x => x.status === 'needs-tom' && !fresh6(x.lastSeen || x.firstSeen) ? Object.assign({}, x, {status: 'auto-cleared'}) : x); }
{ const q0 = L.queue; L.queue = async () => { const j = await q0(); const out = Object.assign({}, j, {docs: {}});
    Object.entries(j.docs || {}).forEach(([k, v]) => { out.docs[k] = v && /needs you/i.test(v.status || '') && !fresh6(v.updatedAt || v.createdAt) ? Object.assign({}, v, {status: 'older'}) : v; }); return out; }; }

/* ---------- 1. Today at a glance ---------- */
const LEAD_RULE6 = {LATE_TO_ORDER: 'late to order', PAST_DUE: 'delivery past due', WILL_MISS_NEED_DATE: 'will miss the need date'};
const SEC6 = {command: 'Command', wrap: 'Wrap-Up', construction: 'Construction', service: 'Service', bonus: 'Bonus', sales: 'Sales', finance: 'Finance', marketing: 'Marketing', tools: 'Tools'};
function when6(d) { const t = todayYMD(); if (!d) return ''; if (d < t) { const n = -daysUntil(d); return n + 'd late'; } if (d === t) return 'Today'; if (d === tmrw6()) return 'Tomorrow'; return dayS(d); }
function row6(it) {
  const tag = it.due ? when6(it.due) : (it.tag || '');
  const cls = it.lvl === 'late' ? 'bad' : it.lvl === 'hold' ? 'flag' : it.lvl === 'today' ? 'hot' : '';
  return '<button class="card glance6 ' + cls + '" data-cc-section="' + it.sec + '" data-x="go6" data-t="' + it.sec + '" data-s="' + esc(it.sub || '') + '">' +
    '<div class="row"><span class="sec6">' + esc(SEC6[it.sec] || it.sec) + '</span>' + (tag ? '<span class="when6 ' + cls + '">' + esc(tag) + '</span>' : '') + '</div>' +
    '<div class="t">' + esc(it.t) + '</div>' + (it.why ? '<div class="s why6">' + esc(it.why) + '</div>' : '') + '</button>';
}
const commandDay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
const commandMD=day=>String(day).slice(5,10).split('-').map(Number).join('/');
async function taskSources(){
 const read=name=>data('command.source.'+name,()=>spJSON(ROOT+'/assistant/'+name+'.json','no-store'),1).catch(()=>null);
 const [kinds,history,queue]=await Promise.all(['todo-kinds','todo-history','todo-donecheck-queue'].map(read));
 return {ideas:new Set((kinds?.tasks||[]).filter(r=>r.kind==='idea').map(r=>r.taskId)),history:history?.tasks||{},queue:new Map((queue?.tasks||[]).map(r=>[r.taskId,r]))};
}
function taskInfo(t,sources){
 const h=sources.history[t.id],q=sources.queue.get(t.id);
 const due=t.dueDateTime?.dateTime?.slice(0,10)||'';
 const original=(h?.originalDue||h?.history?.find(x=>x.from)?.from||q?.originalDue||due).slice(0,10);
 const evidence=q?.pcEvidence?.find(x=>x.kind==='sent-contact'&&x.when>t.createdDateTime);
 return {id:t.id,title:t.title,due,original,created:t.createdDateTime,idea:sources.ideas.has(t.id),evidence};
}
function commandEvent(text,today){
 if(/\b(?:must|still|need to|send|deliver|get|follow up|submit|prepare)\b/i.test(text)&&/\b(?:plan|report|proposal|bid|quote|paperwork|invoice|agreement|contract|submittal)\b/i.test(text))return '';
 const m=/\b(?:site\s+)?(?:walk(?:through)?|visit|meeting|rsvp)\b(?:\s+(?:on|for|by|is|at|due|scheduled|mon\w*|tue\w*|wed\w*|thu\w*|fri\w*|sat\w*|sun\w*)|[\s:,-]){0,12}(\d{1,2})\/(\d{1,2})(?:\/(\d\d(?:\d\d)?))?(?![\d/])/i.exec(text);
 if(!m)return '';
 const date=(m[3]?m[3].padStart(4,'20'):today.slice(0,4))+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0');
 if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!m[3]&&Math.abs(Date.parse(date)-Date.parse(today))>180*864e5)return '';
 return date;
}
async function glance6() {
  const t = todayYMD(), tm = tmrw6(), soon = d => d && d <= tm;
  const S = p => p.then(v => v, () => null);
  const [bids, follow, todo, checks, cal, lead, alerts, pm, inc, dec, q, work, personal, mail, posts, revs, ar, jb] = await Promise.all([
    S(L.bids().then(docsOf)), S(L.followups().then(docsOf)), S(L.todoBoard1204()), S(L.checkins()), S(L.calendar()), S(L.lead()), S(L.leadAlerts()), S(cPermits()),
    S(L.incidents()), S(dbLoad('cc', 'incidents-decisions', 2)), S(L.queue()), S(workItems(false)), S(workItems(true)), S(L.inboxFull ? L.inboxFull() : L.inbox()),
    S(mPosts()), S(mRev()), S(arSource()), S(cJobs())]);
  const it = [];
  /* To Do */
  const kinds=todo&&CCProfiles.owner()?await taskSources():null;
  if (todo) (todoGroup1204(todo)?.tasks || []).filter(x => x.status !== 'completed'&&!kinds?.ideas.has(x.id)).forEach(x => { const d = due1204(x.dueDateTime?.dateTime); if (soon(d))
    it.push({sec: 'command', sub: 'todo', t: x.title, due: d, lvl: d < t ? 'late' : d === t ? 'today' : 'tom'}); });
  /* Calendar */
  ((cal && cal.value) || []).filter(e => evOn(e, t) || evOn(e, tm)).forEach(e => it.push({sec: 'command', sub: 'today', t: e.subject, tag: (evOn(e, t) ? 'Today' : 'Tomorrow') + ' · ' + (e.isAllDay ? 'all day' : time(utc(e.start?.dateTime))),
    why: e.location?.displayName || '', lvl: evOn(e, t) ? 'today' : 'tom', cal: 1}));
  /* Bids due today/tomorrow or late and not sent */
  (bids || []).filter(openBid1204).forEach(b => { const d = due1204(b.due); if (!d || !soon(d)) return;
    it.push({sec: 'sales', sub: 'act', t: bName(b), due: d, why: [b.estimator, b.gc, b.city].filter(Boolean).join(' · ') + (b.walk_date ? ' · walk ' + b.walk_date : ''), lvl: d < t ? 'late' : d === t ? 'today' : 'tom'}); });
  /* Follow-ups due */
  if (follow) { const due = fuLists(follow, 'Tom').due; if (due.length) it.push({sec: 'sales', sub: 'followups', t: due.length + ' bid follow-up' + (due.length > 1 ? 's' : '') + ' to send',
    why: due.slice(0, 3).map(d => d.job || d.id).join(' · ') + (due.length > 3 ? ' +' + (due.length - 3) + ' more' : ''), tag: 'Due', lvl: 'today'}); }
  /* Field flags: newest check-in email only, and only if it's from the last 2 days */
  const m0 = (checks || [])[0];
  if (m0 && (ageDays6(m0.receivedDateTime) ?? 99) <= 2) parseCheckins(m0).filter(c => c.flags.length).forEach(c => c.flags.forEach(f => {
    const hold = /Holdup|Materials|Safety/.test(f.label);
    it.push({sec: 'construction', sub: 'checkins', t: c.title + ' — ' + f.label, why: (f.detail || 'No detail given in the check-in') + (c.by ? ' (' + c.by + ')' : ''), tag: hold ? 'Holding up' : 'Field', lvl: hold ? 'hold' : 'today'}); }));
  /* Lead times holding jobs up */
  if (lead) ['construction', 'service'].forEach(bd => { const rows = Object.fromEntries(leadTimes.rowsFrom(lead, bd).map(r => [r.id, r]));
    leadTimes.alertsFor(Object.values(rows), alerts || {}).filter(a => a.severity === 'red' || a.severity === 'amber').forEach(a => { const r = rows[a.itemId] || {};
      it.push({sec: bd, sub: 'leadtime', t: (r.item || 'Item') + (r.job ? ' — ' + r.job : ''), why: [LEAD_RULE6[a.rule] || a.rule, r.vendor, r.neededBy ? 'needed ' + dayS(r.neededBy) : ''].filter(Boolean).join(' · '),
        tag: 'Holding up', lvl: 'hold'}); }); });
  /* Permits + inspections (grouped so one busy page can't bury the rest) */
  if (pm) { const pf = pm.permits.filter(p => p.open && p.flags.length && !isSunk('pmt_' + p.id));
    const pt = p => (p.project || p.permitNumber || p.id) + (p.permitNumber && p.project ? ' · ' + p.permitNumber : '');
    const urgent = pf.filter(p => /EXPIRED|Corrections|Fees|Ready to issue/.test(p.flags.join(' ')));
    urgent.forEach(p => it.push({sec: 'construction', sub: 'permits', t: pt(p), why: p.flags.join(' · ') + (p.jurisdiction ? ' · ' + p.jurisdiction : ''), tag: 'Permit', lvl: 'hold'}));
    const rest = pf.filter(p => !urgent.includes(p)); if (rest.length) it.push({sec: 'construction', sub: 'permits', t: rest.length + ' more permit' + (rest.length > 1 ? 's' : '') + ' to watch', why: rest.slice(0, 3).map(p => (p.project || p.permitNumber) + ': ' + p.flags[0]).join(' · '), tag: 'Permits', lvl: ''});
    const bk = pm.insp.filter(i => /required/.test(i.status || '')); if (bk.length) it.push({sec: 'construction', sub: 'insp', t: bk.length + ' inspection' + (bk.length > 1 ? 's' : '') + ' to book',
      why: [...new Set(bk.map(i => i.jurisdiction).filter(Boolean))].slice(0, 4).join(' · '), tag: 'To book', lvl: ''}); }
  /* Construction jobs off the rails */
  if (jb) { const bad = jb.jobs.filter(j => j.status === 'Active' && j.flags.length && !isSunk('job_' + j.key)); if (bad.length) it.push({sec: 'construction', sub: 'act', t: bad.length + ' active jobs flagged',
    why: bad.slice(0, 3).map(j => j.key + ' ' + j.name + ': ' + j.flags[0]).join(' · '), tag: 'Jobs', lvl: ''}); }
  /* Finance */
  const bk = ar && ar.detail && ar.detail.buckets; if (bk) { const o60 = (+bk['61-90'] || 0) + (+bk['91+'] || 0); if (o60 > 0) it.push({sec: 'finance', sub: 'ar', t: kmoney(o60) + ' in A/R is 60+ days past due', why: 'Collections · total unpaid ' + kmoney(+ar.detail.total || 0), tag: 'A/R', lvl: ''}); }
  /* Marketing */
  if (posts) { const n = posts.filter(p => /^(new|pending)$/i.test(p.status || '') && !isSunk('post_' + p.id)).length; if (n) it.push({sec: 'marketing', sub: 'content', t: n + ' posts to approve', tag: 'Approve', lvl: ''}); }
  if (revs && revs.reviews) { const n = revs.reviews.filter(r => r.status === 'proposed' && !isSunk('rev_' + r.id)).length; if (n) it.push({sec: 'marketing', sub: 'reviews', t: n + ' review emails ready to send', tag: 'Send', lvl: ''}); }
  /* Claude */
  if (inc) { const n = inc.filter(x => x.status === 'needs-tom' && !dec?.docs?.[x.id]?.choice); if (n.length) it.push({sec: 'command', sub: 'incidents', t: n.length + ' Claude fix' + (n.length > 1 ? 'es' : '') + ' waiting on you', why: n.map(x => x.subject || x.system).slice(0, 2).join(' · '), tag: 'Approve', lvl: 'today'}); }
  if (work) { const n = work.filter(w => w.active && w.s === 'you' && !w.sunk); if (n.length) it.push({sec: 'command', sub: 'work', t: n.length + ' work item' + (n.length > 1 ? 's' : '') + ' need you', why: n.slice(0, 3).map(w => w.n).join(' · '), tag: 'Work', lvl: 'today'}); }
  if (personal) { const n = personal.filter(w => w.active && w.s === 'you' && !w.sunk); if (n.length) it.push({sec: 'command', sub: 'personal', t: n.length + ' personal item' + (n.length > 1 ? 's' : ''), why: n.slice(0, 2).map(w => w.n).join(' · '), tag: 'Personal', lvl: ''}); }
  if (mail && mail.value) { const n = mail.value.filter(m => !m.isRead && ymd(m.receivedDateTime) === t).length; if (n) it.push({sec: 'command', sub: 'email', t: n + ' unread email' + (n > 1 ? 's' : '') + ' today', tag: 'Email', lvl: ''}); }
  return it;
}
V.command_today = async () => {
  await loadSunk();
  const it = await glance6(), t = todayYMD();
  const late = it.filter(x => x.lvl === 'late'), hold = it.filter(x => x.lvl === 'hold'), today = it.filter(x => x.lvl === 'today' && !x.cal), tom = it.filter(x => x.lvl === 'tom' && !x.cal),
    cal = it.filter(x => x.cal), other = it.filter(x => !x.lvl);
  const bySec = {}; it.filter(x => !x.cal).forEach(x => { bySec[x.sec] = (bySec[x.sec] || 0) + 1; });
  const tiles = Object.keys(SEC6).filter(s => bySec[s]).map(s => '<button class="tile6" data-cc-section="' + s + '" data-x="go6" data-t="' + s + '" data-s=""><b>' + bySec[s] + '</b><span>' + esc(SEC6[s]) + '</span></button>').join('');
  const blk = (h, L) => L.length ? '<h2>' + h + '<small>' + L.length + '</small></h2>' + L.map(row6).join('') : '';
  return '<div class="kpis">' + kpi(late.length, 'Late', late.length ? 'bad' : '') + kpi(hold.length, 'Holding things up', hold.length ? 'warn' : '') + kpi(today.length, 'Due today', today.length ? 'hot' : '') + kpi(tom.length, 'Tomorrow') + '</div>' +
    (tiles ? '<div class="tiles6">' + tiles + '</div>' : '') +
    blk('Late', late) + blk('Holding things up', hold) + blk('Today', today) + blk('Calendar', cal) + blk('Tomorrow', tom) + blk('Also on your plate', other) +
    (!it.length ? '<div class="empty">Nothing needs you today.</div>' : '');
};

/* ---------- 3. badges on Work, Personal, To Do (+ Service and Bonus master tabs) ---------- */
{ const bg0 = bgBadges; bgBadges = async function () {
  await bg0();
  const S = p => p.then(v => v, () => null);
  const [work, personal, todo, lead, alerts, jb] = await Promise.all([S(workItems(false)), S(workItems(true)), S(L.todoBoard1204()), S(L.lead()), S(L.leadAlerts()), S(cJobs())]);
  const live = L => L ? L.filter(w => w.active && /^(you|claude|wait)$/.test(w.s) && !w.sunk).length : 0;
  if (work) BADGE.command_work = live(work);
  if (personal) BADGE.command_personal = live(personal);
  if (todo) BADGE.command_todo = (todoGroup1204(todo)?.tasks || []).filter(x => { const d = due1204(x.dueDateTime?.dateTime); return x.status !== 'completed' && d && d <= todayYMD(); }).length;
  if (lead) BADGE.service_leadtime = leadTimes.alertsFor(leadTimes.rowsFrom(lead, 'service'), alerts || {}).filter(a => a.severity === 'red' || a.severity === 'amber').length + leadTimes.reviewCount(leadTimes.rowsFrom(lead, 'service'));
  if (jb) BADGE.service_act = jb.jobs.filter(j => /service/i.test(j.dept || '') && j.flags.length && !isSunk('job_' + j.key)).length + (BADGE.service_leadtime || 0);
  try { const rows = await glance6(); BADGE.command_today = rows.filter(x => x.lvl === 'late' || x.lvl === 'hold' || (x.lvl === 'today' && !x.cal)).length;
    BADGE.__urgent_command_today = rows.some(x => x.lvl === 'late' || x.lvl === 'hold' || (x.lvl === 'today' && !x.cal)); } catch (_) {}
  paintNav();
}; }

/* ---------- 6. every follow-up card gets every next-date choice ---------- */
{ const fu0 = fuCard; fuCard = function (d, est) {
  let h = fu0(d, est);
  if (d.status === 'lost_note' || h.includes('data-a="pickq"')) return h;
  const t = todayYMD();
  const pick = '<div class="acts"><span class="muted">Next follow-up:</span>' + [['+1 wk', 7], ['+2 wk', 14], ['+1 mo', 30], ['+2 mo', 60]].map(x => '<button class="btn" data-x="fu" data-a="pickq" data-n="' + x[1] + '" data-id="' + esc(d.id) + '">' + x[0] + '</button>').join('') +
    '<input type="date" data-fupk="' + esc(d.id) + '" min="' + t + '"><button class="btn" data-x="fu" data-a="pick" data-id="' + esc(d.id) + '">Set date</button></div>';
  return h.replace(/<\/div>\s*$/, pick + '</div>');
}; }

/* the saved route may be one of the new master tabs (app.js checks TABS before this file adds them) */
{ const r = store.get('route', null); if (r && TABS[r.tab] && r.tab !== cur.tab && (r.tab === 'bonus' || r.tab === 'service')) cur.tab = r.tab; }

/* ---------- Finance build-out (Tom 12/6: "Finance is nowhere near built out") ---------- */
const sortTbl6 = (id, cols, rows) => { const s = store.get('sort6.' + id, {k: cols[1][0], d: true});
  const r = rows.slice().sort((a, b) => { const x = a[s.k], y = b[s.k]; const v = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? '')); return s.d ? -v : v; });
  return '<div class="tblwrap6"><table class="t6"><thead><tr>' + cols.map(c => '<th data-x="sort6" data-id="' + id + '" data-k="' + c[0] + '">' + esc(c[1]) + (s.k === c[0] ? (s.d ? ' ▼' : ' ▲') : '') + '</th>').join('') +
    '</tr></thead><tbody>' + r.map(x => '<tr>' + cols.map(c => '<td>' + (c[2] ? c[2](x[c[0]], x) : esc(x[c[0]] ?? '')) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; };
X.sort6 = d => { const s = store.get('sort6.' + d.id, {}); store.set('sort6.' + d.id, {k: d.k, d: s.k === d.k ? !s.d : true}); render(); };
V.finance_ar = async () => {
  const [ar, q, f] = await Promise.all([arTotal1204(), L.qbo().catch(() => null), L.qfeed().catch(() => null), loadSunk()]);
  const qa = (q && q.ar) || {}, cust = (qa.invoiceCustomers || qa.customers || []).filter(c => c.total || c.credits);
  const source = q ? `<div class="muted">${esc(q.sourceLabel || q.source || 'QuickBooks report')} | ${esc(dfmt(q.asOf || ar?.asOf,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</div>` : '';
  return source + '<div class="kpis">' + arTiles1204(ar) + '</div>' +
    (ar?.asOf ? report1204(ar.asOf, ar.source==='QuickBooks live API'?'QuickBooks live API':'QuickBooks A/R Aging Detail') : '') + arDetails1204(ar) +
    (cust.length ? '<h2>By customer<small>' + cust.length + ' · tap a header to sort</small></h2>' + sortTbl6('arc', [['name', 'Customer'], ['total', 'Open invoices', v => m$(v)], ['credits', 'Credits', v => m$(v)], ['over60', 'OVER 60', v => v ? '<b class="neg6">' + m$(v) + '</b>' : '–']],
      cust) : '<div class="empty">The by-customer list comes from the 5 AM QuickBooks A/R Aging Summary email.</div>') +
    '';
};
{ const pl0 = V.finance_pl; V.finance_pl = async () => { const h = await pl0(); let j = null, q = null, api18=''; try { [j, q] = await Promise.all([L.pl().catch(() => null), L.qbo().catch(() => null)]); } catch (_) {}
  if (q?.source === 'qbo-api' && q.pnl) { const rows = report => { const out=[]; const walk=rs=>{ for (const r of (rs||[])) { const cells=r.ColData || r.Header?.ColData || r.Summary?.ColData || []; if (cells.length) out.push('<tr>'+cells.map((c,i)=>'<td>'+esc(c.value||'')+'</td>').join('')+'</tr>'); walk(r.Rows?.Row); } }; walk(report?.Rows?.Row); return out.join(''); }; const t=report=>'<div class="tblwrap6"><table class="t6">'+rows(report)+'</table></div>'; api18='<div class="muted">QuickBooks live API | '+esc(dfmt(q.asOf,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</div><h2>Month to date</h2>'+t(q.pnl.mtd)+'<h2>Year to date</h2>'+t(q.pnl.ytd)+h; }
  if (!j || !j.periods) return api18||h;
  const P = j.periods, keyOf = r => (r.code ? r.code + ' ' : '') + r.name, tot = r => r && r.amounts ? +r.amounts.Total || 0 : null;
  const map = k => Object.fromEntries((P[k]?.rows || []).map(r => [r.section + '|' + keyOf(r), tot(r)]));
  const M = map('mtd'), Lm = map('lm'), Y = map('ytd'); const keys = [...new Set([...Object.keys(Y), ...Object.keys(Lm), ...Object.keys(M)])];
  const SEC = ['Income', 'Cost of Goods Sold', 'Expenses', 'Other'];
  const rows = SEC.map(sec => { const ks = keys.filter(k => k.startsWith(sec + '|')); if (!ks.length) return '';
    const sum = o => ks.reduce((s, k) => s + (o[k] || 0), 0);
    return '<tr class="sec6"><td colspan="4">' + esc(sec) + '</td></tr>' + ks.map(k => '<tr><td>' + esc(k.split('|')[1]) + '</td><td>' + m$(M[k] || 0) + '</td><td>' + m$(Lm[k] || 0) + '</td><td>' + m$(Y[k] || 0) + '</td></tr>').join('') +
      '<tr class="sum6"><td>Total ' + esc(sec) + '</td><td>' + m$(sum(M)) + '</td><td>' + m$(sum(Lm)) + '</td><td>' + m$(sum(Y)) + '</td></tr>'; }).join('');
  return (api18||h) + '<h2>Every line<small>' + esc(P.mtd?.dateRange || 'this month') + ' · last month · year to date</small></h2><div class="tblwrap6"><table class="t6"><thead><tr><th>Account</th><th>This month</th><th>Last month</th><th>YTD</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}; }
