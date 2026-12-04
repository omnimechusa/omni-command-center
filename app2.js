'use strict';
/* app2.js: shared pieces for full parity with the desktop Command Center, plus the Command tab.
   Same data as the desktop board: SharePoint Claude outputs/boards/<key>/<col>.json ({docs:{id:{...}}}),
   the Claude queue boards/cc/inbox.json, and Tom's own Outlook / To Do through Microsoft Graph. */

const PROJ = {"Proposal Engine": "01a0f0cf-1a20-779d-b953-9f9a8efca7e6", "AI Branding/Online Presence Optimization": "01a0650a-182e-7260-9899-cf1f5c6d19ce", "General HVAC or Other Business Advice": "01a06900-4c91-708c-a00c-58257f6cf060", "Reports & KPIs": "01a0a70e-309a-7168-966b-1a83bcefd905", "Permit Application Agent": "01a0dbee-0adb-7221-a05d-f86398577b18", "CloseOut Documents": "01a09438-e166-763f-af11-4cb3a30603f7", "BuildOps Entry & Admin": "01a0dc0a-3f9b-728f-b7af-c1ca3fb97e4f", "Construction Weekly Wrap-Up": "01a12312-5b4f-715d-8c9c-6d1f2ff1a014", "Org Instructions": "01a123f3-23f0-74f4-ba0d-6982b034e16d", "Personal Assistant": "01a06a93-c047-71c5-9040-09d973f3e27b", "Engineering Technical": "01a06901-6822-7340-95f7-a12706cb3a6f", "HVAC Pricing Agent": "01a0563d-dee0-70db-b073-d3f393f28934"};
const PALIAS = {"Personal Command": "Personal Assistant", "General HVAC": "General HVAC or Other Business Advice", "AI Branding": "AI Branding/Online Presence Optimization", "Construction Wrap-Up": "Construction Weekly Wrap-Up"};
const PORDER = ["Proposal Engine", "AI Branding/Online Presence Optimization", "General HVAC or Other Business Advice", "Reports & KPIs", "Permit Application Agent", "CloseOut Documents", "BuildOps Entry & Admin", "Construction Weekly Wrap-Up", "Org Instructions", "Personal Assistant", "Engineering Technical", "HVAC Pricing Agent"];
PROJECTS.forEach(p => { if (!p[1]) p[1] = PROJ[p[0]] || (p[0] === 'Personal Command' ? PROJ['Personal Assistant'] : ''); });
const CHAT = id => 'https://claude.ai/chat/' + id;
const ART = id => 'https://claude.ai/artifact/' + id;
const m$ = n => n == null || isNaN(n) ? '–' : money(Math.round(n));
const p0 = n => n == null || !isFinite(n) ? '–' : Math.round(n * 100) + '%';
const P0 = v => v == null || isNaN(v) ? '–' : Math.round(v) + '%';
const dayS = s => s ? day(String(s).slice(0, 10) + 'T12:00:00Z') : '';
const dts = s => s ? dfmt(s, {weekday: 'short', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit'}) : '';
const missing = e => /404|itemNotFound/i.test(String(e && e.message || e));

/* ---------------- one database (same files the desktop board reads and writes) ---------------- */
const dbLoad = (key, col, mins = 5) => data('db.' + key + '.' + col, () => spJSON(board(key + '/' + col + '.json')).catch(e => { if (missing(e)) return {docs: {}, __missing: true}; throw e; }), mins);
const docsOf = j => Object.entries((j && j.docs) || {}).map(([id, v]) => Object.assign({}, v, {id})).filter(v => !v._deleted && v.id[0] !== '_');
async function dbWrite(key, col, fn) {
  const path = board(key + '/' + col + '.json'); let j;
  try { j = safeJSON(await spText(path)); } catch (e) { if (!missing(e)) throw e; j = {docs: {}}; }
  j.docs = j.docs || {}; const now = new Date().toISOString(); fn(j.docs, now); j.updatedAt = now;
  await gw(spItem(path) + '/content', {method: 'PUT', body: JSON.stringify(j)}, WRITE_SCOPES, 'Saving');
  const m = mem['db.' + key + '.' + col]; if (m) { m.v = j; m.t = Date.now(); }
  return j;
}
const dbUpdate = (key, col, id, patch) => dbWrite(key, col, (d, now) => { d[id] = Object.assign({}, d[id] || {}, patch, {_at: now}); });

/* ---------------- drop to bottom (shared list boards/cc/sunk.json, same keys as the desktop) ---------------- */
let SUNK = store.get('sunk', {});
const sunkKey = k => String(k || '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 140);
async function loadSunk() { try { const j = await dbLoad('cc', 'sunk', 2); SUNK = {}; Object.entries(j.docs || {}).forEach(([k, v]) => { if (v && v.at) SUNK[k] = v.at; }); store.set('sunk', SUNK); } catch (_) {} return SUNK; }
const isSunk = k => !!SUNK[sunkKey(k)];
async function setSunk(k, on) { k = sunkKey(k); const at = new Date().toISOString(); if (on) SUNK[k] = at; else delete SUNK[k]; store.set('sunk', SUNK);
  try { await dbWrite('cc', 'sunk', d => { d[k] = on ? {at} : {at: ''}; }); } catch (e) { toast("Couldn't save: " + e.message); } }
const sinkBtn = k => `<button class="btn" data-x="sink" data-k="${esc(k)}" data-on="${isSunk(k) ? 0 : 1}">${isSunk(k) ? '⤒ Back to top' : '⤓ Drop to bottom'}</button>`;
/* items = [{k, h}] -> open cards, then one closed "Handled" fold-out (same rule as the desktop board) */
function lanes(items, empty) { const up = items.filter(x => !isSunk(x.k)), dn = items.filter(x => isSunk(x.k));
  return (up.map(x => x.h).join('') || `<div class="empty">${esc(empty || 'Nothing here.')}</div>`) + (dn.length ? `<details class="handled"><summary>Handled (${dn.length}) · answered or dropped</summary>${dn.map(x => x.h).join('')}</details>` : ''); }

/* ---------------- actions: one tap handler; X[name](dataset, button, card) ---------------- */
const X = {};
document.addEventListener('click', async ev => {
  const b = ev.target.closest && ev.target.closest('[data-x]'); if (!b) return; const fn = X[b.dataset.x]; if (!fn) return;
  if (b.tagName !== 'A') ev.preventDefault();
  try { const r = await fn(b.dataset, b, b.closest('.card')); if (r === 'handled') autoSink(b); }
  catch (e) { b.disabled = false; toast(e && e.message || String(e)); }
});
function autoSink(b) { const card = b.closest('.card'); const s = card && card.querySelector('[data-x="sink"][data-on="1"]'); if (!s) return; setSunk(s.dataset.k, true); card.classList.add('fade'); s.dataset.on = '0'; s.textContent = '⤒ Back to top'; }
const ARM = {};
function armed(b, key, label) { if (ARM[key] > Date.now()) { delete ARM[key]; return true; } ARM[key] = Date.now() + 5000; const old = b.textContent; b.textContent = label || 'Tap again'; b.classList.add('arm'); setTimeout(() => { if (b.isConnected && ARM[key]) { b.textContent = old; b.classList.remove('arm'); } delete ARM[key]; }, 5000); return false; }
X.sink = async (d, b) => { const on = d.on === '1'; await setSunk(d.k, on); render(); };
X.go = async d => go(d.tab, d.s);
X.set = async d => { store.set(d.k, d.v); render(); };
X.reload = async () => { Object.keys(mem).forEach(k => delete mem[k]); render(); toast('Refreshing…'); };
X.mail = async d => OMNI.mail(d.id);

/* To Do: straight into Microsoft To Do (Tom Current To Do). Never lands on a weekend. */
const noWeekend = s => { const d = new Date(String(s).slice(0, 10) + 'T12:00:00Z'); const w = d.getUTCDay(); if (w === 6) d.setUTCDate(d.getUTCDate() + 2); if (w === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
async function mainList() { const lists = (await L.lists()).value || []; return lists.find(l => l.displayName.toLowerCase() === C.todoMain.toLowerCase()) || lists.find(l => l.wellknownListName === 'defaultList') || lists[0]; }
async function todoAdd(title, due, listId) { const list = listId ? {id: listId, displayName: 'To Do'} : await mainList(); const d = noWeekend(due && /^\d{4}-\d\d-\d\d/.test(due) ? due : todayYMD());
  await g(`/me/todo/lists/${list.id}/tasks`, {method: 'POST', body: {title: String(title).slice(0, 250), dueDateTime: {dateTime: d + 'T17:00:00', timeZone: 'Pacific Standard Time'}}});
  delete mem['tasks.' + list.id]; toast('Added to ' + list.displayName + ' · due ' + dayS(d)); }
X.todo = async d => { await todoAdd(d.t, d.due); return 'handled'; };

/* Claude's queue (boards/cc/inbox.json): same item shape the desktop board writes */
/* The queue runner starts a new chat in the item's project for kind "newchat" and sends into the chat for items that carry a chat id.
   Anything else it parks as "needs you", so work requests with no chat go in as newchat (the board's original kind is kept in "was"). */
async function qAdd(kind, ref, title, text, extra) { const e = Object.assign({}, extra || {}); const pn = PALIAS[e.proj] || e.proj; if (pn) { e.proj = pn; e.project = pn; e.projectId = PROJ[pn] || ''; }
  if (!e.chat && /^(fix|email|buildops|ask|reply|approve|reject|done|seat)$/.test(kind)) { e.was = kind; kind = 'newchat'; if (!e.projectId) { e.project = 'Org Instructions'; e.projectId = PROJ['Org Instructions']; } }
  await queueAdd(Object.assign({kind, ref, title, text: text || ''}, e)); toast("Sent to Claude's queue"); return true; }
X.ask = async d => { await qAdd(d.kind || 'fix', (d.ref || 'ph') + '_' + Date.now(), d.title || 'Follow-up', d.q, {proj: d.proj}); return 'handled'; };

/* big neon date breaks (Tom's Email tab rule) */
function dateBreak(iso) { const d = ymd(iso), t = todayYMD(), y = ymd(Date.now() - 864e5); const lab = dfmt(iso, {weekday: 'long', month: 'numeric', day: 'numeric'});
  return `<div class="dbreak ${d === t ? '' : 'past'}">${d === t ? 'TODAY' : d === y ? 'YESTERDAY' : esc(lab.split(',')[0].toUpperCase())}<small>${esc(lab)}</small></div>`; }
function withDates(list, isoOf, html) { let last = '', h = ''; list.forEach(x => { const iso = isoOf(x); const d = iso ? ymd(iso) : ''; if (d && d !== last) { h += dateBreak(iso); last = d; } h += html(x); }); return h; }
const tbl = (head, rows) => `<div class="tbl"><table>${head ? '<tr>' + head.map(c => `<th>${esc(c)}</th>`).join('') + '</tr>' : ''}${rows.map(r => '<tr>' + r.map(c => `<td>${c == null ? '' : c}</td>`).join('') + '</tr>').join('')}</table></div>`;

/* ================= COMMAND > EMAIL (the reply queue) =================
   Inbox mail joined to Claude's drafts in boards/cc/replyq.json. Reply / Reply all (tap twice), Delete (tap twice),
   File to the suggested folder or any folder, To Do, drop to bottom. Filing marks the mail read first and files every
   email of the thread that is still in the Inbox. No grouping of past emails: one row per earlier Inbox email. */
const normSubj = s => String(s || '').replace(/^\s*((re|fw|fwd|aw|wg|sv)\s*(\[\d+\])?\s*:\s*)+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
/* FILE PREDICTOR (ORG-044, Tom 12/2: "if it's saying it doesn't know on the InnSpace emails it's not trying, it's in the subject line").
   Guess the Outlook folder from the subject, the sender's company domain and any job number, against the full folder list. */
const FP_STOP = new Set('re fw fwd aw the and for with from your our you this that are was has have not but out new all any can get got per via job jobs site project projects quote quotes proposal proposals bid bids rfi rfq invoice invoices update updates meeting meetings weekly daily request requests info question questions follow up followup check in reminder thank thanks please fyi call notes note order orders estimate estimates pricing price review approval approved schedule scheduled service work repair repairs install mechanical hvac omni inc llc co company seattle tacoma bellevue redmond kirkland renton everett lynnwood bothell sent date today tomorrow time week month email emails file files attached attachment draft final revised rev change changes issue issues item items list report reports min complete completed lost past rom lot unit units part parts new old north south east west building bldg floor level phase'.split(' '));
const FP_GENERIC = /^(gmail|outlook|hotmail|yahoo|icloud|aol|live|msn|me|comcast|omnimechusa|microsoft|google|intuit|notification|mail|email|send|sharepoint|teams|zoom|docusign|buildingconnected|procore)$/i;
const FP_DEAD = /\/(lost|complete|completed|past projects|delayed|closed|archive)(\/|$)/i;
const fpWords = s => String(s || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w && (w.length >= 3 || /^\d+$/.test(w)) && !FP_STOP.has(w));
let FP_IDX = null;
function fpIndex(folders) { if (FP_IDX && FP_IDX.src === folders) return FP_IDX;
  const df = {}; const rows = folders.map(f => { const leaf = new Set(fpWords(f.name)); const anc = new Set(fpWords(String(f.path || '').split('/').slice(0, -1).join(' ')));
    const joined = String(f.name || '').toLowerCase().replace(/[^a-z0-9]/g, ''); leaf.forEach(w => df[w] = (df[w] || 0) + 1); return {f, leaf, anc, joined}; });
  return (FP_IDX = {src: folders, rows, df, n: folders.length}); }
function fpPredict(folders, subject, from) {
  if (!folders || !folders.length) return null; const X = fpIndex(folders);
  const subj = String(subject || '').replace(/^\s*((re|fw|fwd|aw)\s*:\s*)+/i, '');
  const toks = [...new Set(fpWords(subj))];
  const dom = (String(from || '').split('@')[1] || '').split('.').filter(p => p.length >= 3 && !/^(com|net|org|us|co|biz|info|mail|email|send)$/i.test(p))[0] || '';
  const domTok = dom && !FP_GENERIC.test(dom) ? dom.toLowerCase() : '';
  if (!toks.length && !domTok) return null;
  const w = t => Math.log((X.n + 1) / (1 + (X.df[t] || 0)));
  const all = [];
  for (const r of X.rows) { let s = 0, hits = [];
    for (const t of toks) { const jn = /^\d{5,7}$/.test(t);
      if (r.leaf.has(t)) { s += (jn ? 3 : 1) * w(t) * 1.6; hits.push(t); }
      else if (t.length >= 5 && r.joined.includes(t)) { s += w(t) * 1.2; hits.push(t); }   /* "InnSpace" / "Innspace" / "Inn Space" */
      else if (r.anc.has(t)) s += w(t) * 0.35; }
    if (domTok) { const pre = [...r.leaf].find(x => x.length >= 3 && (domTok.startsWith(x) || x.startsWith(domTok))), apre = [...r.anc].find(x => x.length >= 3 && (domTok.startsWith(x) || x.startsWith(domTok)));
      if (r.joined.includes(domTok) || pre) { s += w(pre || domTok) * 1.2; hits.push('@' + domTok); } else if (apre || String(r.f.path).toLowerCase().replace(/[^a-z0-9]/g, '').includes(domTok)) { s += w(apre || domTok) * 0.6; if (!hits.length) hits.push('@' + domTok); } }
    if (!hits.length) continue;
    if (FP_DEAD.test(r.f.path || '')) s *= 0.45;
    s -= String(r.f.path || '').split('/').length * 0.01;   /* tie: the shallower job folder */
    all.push({f: r.f, s, hits}); }
  all.sort((a, b) => b.s - a.s); const top = all.filter(x => x.s >= 2.2).slice(0, 3);
  if (!top.length) return null; const b = top[0], close = top[1] && top[1].s > b.s * 0.85;
  return {folder: {id: b.f.id, name: b.f.path || b.f.name}, why: 'matched ' + b.hits.join(', ') + (close ? ', close call: check it' : ''), close, alts: top.map(x => ({id: x.f.id, name: x.f.name, path: x.f.path}))};
}
L.inboxFull = () => data('inboxFull', () => g(`/me/mailFolders/inbox/messages?$top=60&$orderby=receivedDateTime desc&$select=subject,from,receivedDateTime,isRead,bodyPreview,webLink,internetMessageId,conversationId`), 2);
const RQ = {opt: {}, ans: {}, edit: {}, cards: {}, groups: {}, folders: null, fe: {}};
const FOLDERS_NOW = () => { if (RQ.folders) return RQ.folders; const c = store.get('allf', null); return c && c.day === todayYMD() && c.list && c.list.length ? (RQ.folders = c.list) : null; };
function rqTpl(c) { const o = (c.options || [])[RQ.opt[c.imid] || 0]; return o ? o.text : (c.draft || ''); }
function rqFill(c) { let t = rqTpl(c); const A = RQ.ans[c.imid] || {};
  (c.questions || []).forEach(q => { const a = A[q.id]; let rep = '___';
    if (a && a.idk) rep = q.idk || 'Let me check on that and get back to you!';
    else if (a && a.v && a.v.trim()) rep = (q.fill && q.fill.includes('{a}')) ? q.fill.replace('{a}', a.v.trim()) : a.v.trim();
    t = t.split('{{' + q.id + '}}').join(rep); });
  return t; }
function rqDraft(c) { return RQ.edit[c.imid] != null ? RQ.edit[c.imid] : rqFill(c); }
async function rqSave(c, patch) { const now = new Date().toISOString();
  await dbWrite('cc', 'replyq', d => { let id = c.rqid && d[c.rqid] ? c.rqid : Object.keys(d).find(k => d[k].imid && d[k].imid === c.imid);
    if (!id) { id = 'p' + Date.now() + Math.random().toString(36).slice(2, 5); d[id] = {imid: c.imid || '', msgId: c.gid || '', subject: c.subject || '', from: c.from || '', fromName: c.fromName || '', received: c.received || '', summary: c.preview || '', webLink: c.webLink || '', createdAt: now}; }
    Object.assign(d[id], patch, {updatedAt: now, _at: now}); c.rqid = id; }); }
function rqCard(c, key, rest) {
  const f = c.folder || {}; const qs = c.questions || [], A = RQ.ans[c.imid] || {}; const draft = rqDraft(c);
  const sent = c.status === 'sent';
  const pill = sent ? ['Replied, not filed', 'g'] : c.status === 'new' ? ['Not drafted yet', ''] : c.needsReply === false && !c.draft ? ['FYI, no reply needed', 'g'] : c.status === 'error' ? ['Last try failed', 'r'] : ['Reply drafted', 'y'];
  let h = `<div class="card ${c.status === 'error' ? 'bad' : c.isRead === false ? 'good' : ''}" data-card="${key}"><div class="row"><div><div class="t">${esc(c.subject || '(no subject)')}</div><div class="s">${esc(c.fromName || c.from)} · ${esc(dts(c.received))}${c.isRead === false ? ' · <b style="color:var(--warn)">unread</b>' : ''}</div></div><span class="pill ${pill[1]}">${pill[0]}</span></div>`;
  if (c.err) h += `<div class="p" style="color:var(--bad)">Last try failed: ${esc(c.err)}</div>`;
  if (c.gist) h += `<div class="p"><b style="color:var(--text)">Gist</b> ${esc(c.gist)}</div>`;
  h += `<details class="fold"><summary>${sent ? 'What you sent' : 'The email'}</summary><div class="p quote">${esc(sent ? (c.sentText || '') : (c.body || c.summary || c.preview || ''))}</div><div class="acts"><button class="btn" data-x="mail" data-id="${esc(c.gid)}">Open full email</button></div></details>`;
  if (!sent) {
    if (qs.length) h += `<div class="fillbox"><div class="s" style="color:var(--warn);font-weight:700">Fill in first</div>` + qs.map((q, k) => { const a = A[q.id] || {};
      return `<div class="s" style="margin-top:6px;color:var(--text)">${esc(q.ask)}</div><div class="addrow"><input data-rqa="${key}" data-k="${k}" value="${esc(a.v || '')}" placeholder="${esc(q.placeholder || 'type it here')}" ${a.idk ? 'disabled' : ''}><button class="btn ${a.idk ? 'pri' : ''}" data-x="rqidk" data-c="${key}" data-k="${k}">${a.idk ? 'IDK ✓' : 'IDK'}</button></div>`; }).join('') + `</div>`;
    if ((c.options || []).length > 1) h += `<div class="seg">${c.options.slice(0, 3).map((o, k) => `<button class="${(RQ.opt[c.imid] || 0) === k ? 'on' : ''}" data-x="rqopt" data-c="${key}" data-k="${k}">${esc(o.label || ('Option ' + (k + 1)))}</button>`).join('')}</div>`;
    h += `<textarea data-rqt="${key}" rows="${Math.min(9, Math.max(3, (draft.match(/\n/g) || []).length + 2))}" placeholder="${c.needsReply === false ? 'No reply needed. Type one if you want to send something.' : 'Your reply…'}">${esc(draft)}</textarea>`;
  }
  h += `<div class="acts">${sent ? '' : `<button class="btn pri" data-x="rqreply" data-c="${key}" data-kind="reply">Reply</button><button class="btn pri" data-x="rqreply" data-c="${key}" data-kind="replyAll">Reply all</button>`}
    ${f.id ? `<button class="btn pri" data-x="rqfile" data-c="${key}">File → ${esc(String(f.name || '').split('/').pop())}</button>` : ''}<button class="btn" data-x="rqelse" data-c="${key}">File elsewhere</button>
    ${sent ? '' : `<button class="btn no" data-x="rqdel" data-c="${key}">Delete</button>`}${c.status === 'new' ? `<button class="btn" data-x="rqdraft" data-c="${key}">Have Claude draft it</button>` : ''}
    <button class="btn" data-x="todo" data-t="${esc((c.subject || '') + ' (' + (c.fromName || c.from) + ')')}">To Do</button>${c.webLink ? `<a class="btn" href="${esc(c.webLink)}" target="_blank" rel="noopener">Outlook</a>` : ''}${sinkBtn('m_' + (normSubj(c.subject) || c.imid))}</div>`;
  if (c.folderWhy && f.id) h += `<div class="s">Suggested folder: ${esc(f.name || '')} (${esc(c.folderWhy)})</div>`;
  if ((c.alts || []).length) h += `<div class="acts">${c.alts.map(a => `<button class="btn fpick" data-x="rqpick" data-c="${key}" data-fid="${esc(a.id)}" title="${esc(a.path || '')}">File → ${esc(a.name)}</button>`).join('')}</div>`;
  h += `<div class="febox" data-fe="${key}" ${RQ.fe[c.imid] ? '' : 'hidden'}><input data-rqf="${key}" placeholder="Type part of a folder name" value=""><div class="fres" data-fr="${key}"><span class="muted">Loading your folder list…</span></div></div>`;
  if (rest && rest.length) h += `<div class="thr">${rest.map(r => `<button class="trow" data-x="mail" data-id="${esc(r.gid)}">▸ ${esc(dts(r.received))} · ${esc(r.fromName || r.from)}${r.isRead === false ? ' · <b style="color:var(--warn)">unread</b>' : ''} · ${esc((r.preview || '').slice(0, 90))}</button>`).join('')}</div>`;
  return h + `</div>`;
}
V.command_email = async () => {
  const [ib, rq, rm] = await Promise.all([L.inboxFull(), dbLoad('cc', 'replyq', 3).catch(() => ({docs: {}})), dbLoad('cc', 'replymeta', 30).catch(() => ({docs: {}})), loadSunk()]);
  const byIm = {}; docsOf(rq).forEach(d => { if (d.imid) byIm[d.imid] = d; });
  const rl = await dbLoad('cc', 'rlearn', 60).catch(() => ({docs: {}})); const learn = docsOf(rl);
  const cards = (ib.value || []).map(m => { const d = byIm[m.internetMessageId] || {}; const fa = (m.from && m.from.emailAddress) || {};
    const c = Object.assign({}, d, {rqid: d.id || '', imid: m.internetMessageId, gid: m.id, subject: m.subject, from: fa.address || d.from || '', fromName: fa.name || d.fromName || '', received: m.receivedDateTime, isRead: m.isRead, webLink: m.webLink, preview: m.bodyPreview});
    if (!d.id) c.status = 'new'; else if (!/^(open|error|sent|new)$/.test(d.status || '')) c.status = d.draft || (d.options || []).length ? 'open' : 'new';   /* back in the Inbox after being handled */
    return c; });
  const gm = new Map(); cards.forEach(c => { const k = normSubj(c.subject) || ('_' + c.imid); if (!gm.has(k)) gm.set(k, []); gm.get(k).push(c); });
  const groups = [...gm.entries()].map(([k, arr]) => { arr.sort((a, b) => String(b.received).localeCompare(String(a.received))); return {k, top: arr[0], rest: arr.slice(1)}; });
  RQ.cards = {}; RQ.groups = {}; let n = 0;
  groups.forEach(gp => { const c = gp.top;
    if (!(c.folder && c.folder.id)) { const r = gp.rest.find(x => x.folder && x.folder.id); if (r) { c.folder = r.folder; c.folderWhy = 'suggested for an earlier email in this thread'; }
      else { const pr = fpPredict(FOLDERS_NOW(), c.subject, c.from); const subjHit = pr && !pr.close && pr.why.replace(/@\S+/g, '').match(/matched\s*[a-z0-9]/i);
        const l = learn.find(x => x.sender === (c.from || '').toLowerCase());
        if (subjHit) { c.folder = pr.folder; c.folderWhy = 'guessed from the subject: ' + pr.why; }
        else if (l && l.folderId) { c.folder = {id: l.folderId, name: l.folderName}; c.folderWhy = 'where you filed this sender before'; }
        else if (pr) { c.folder = pr.folder; c.folderWhy = 'best guess: ' + pr.why; } }
      if (!c.alts) { const pr2 = fpPredict(FOLDERS_NOW(), c.subject, c.from); if (pr2) c.alts = pr2.alts.filter(a => !(c.folder && a.id === c.folder.id)); } }
    gp.key = 'e' + (n++); RQ.cards[gp.key] = c; RQ.groups[gp.key] = gp; });
  const gSunk = gp => { const at = SUNK[sunkKey('m_' + gp.k)]; return !!at && at.slice(0, 19) >= String(gp.top.received || '').slice(0, 19); };
  const work = groups.filter(gp => gp.top.status !== 'sent' || gp.rest.some(r => r.status !== 'sent')), sentG = groups.filter(gp => !work.includes(gp));
  const sec = gs => { const up = gs.filter(gp => !gSunk(gp)), dn = gs.filter(gSunk); const one = gp => rqCard(gp.top, gp.key, gp.rest);
    return withDates(up, gp => gp.top.received, one) + (dn.length ? `<details class="handled"><summary>Dropped to bottom (${dn.length})</summary>${dn.map(one).join('')}</details>` : ''); };
  if (!FOLDERS_NOW() && !RQ.fload) { RQ.fload = 1; loadFolders().then(() => { if (cur.tab === 'command' && sub() === 'email') render(); }).catch(() => {}); }
  const st = (rm.docs || {}).status || {};
  BADGE.command_email = work.filter(gp => !gSunk(gp)).length;
  const hist = docsOf(rq).filter(d => /^(filed|deleted|sentfiled)$/.test(d.status || '')).sort((a, b) => String(b.handledAt || b.updatedAt || '').localeCompare(String(a.handledAt || a.updatedAt || ''))).slice(0, 40);
  return `<div class="muted">Claude drafts new Inbox mail on its runs. Nothing sends until you tap Reply twice.${st.lastRun ? ' Last draft run ' + esc(when(st.lastRun)) + (st.lastRunBy ? ' (' + esc(st.lastRunBy) + ')' : '') + '.' : ''}</div>
  <h2>To work<small>${work.length} threads</small></h2>${sec(work) || '<div class="empty">Inbox is clear.</div>'}
  ${sentG.length ? `<h2>Replied, not filed<small>${sentG.length}</small></h2>${sec(sentG)}` : ''}
  <details class="handled"><summary>Handled (${hist.length})</summary>${hist.map(c => `<div class="card fade"><div class="t">${esc(c.subject)}</div><div class="s">${esc(c.fromName || c.from)} · ${esc({filed: 'Filed', deleted: 'Deleted', sentfiled: 'Replied + filed'}[c.status])}${c.filedTo ? ' to ' + esc(String(c.filedTo).slice(0, 70)) : ''}</div>${c.sentText ? `<div class="p muted">${esc(c.sentText)}</div>` : ''}</div>`).join('')}</details>`;
};
document.addEventListener('input', ev => { const t = ev.target; if (!t || !t.dataset) return;
  if (t.dataset.rqt) { const c = RQ.cards[t.dataset.rqt]; if (c) RQ.edit[c.imid] = t.value; return; }
  if (t.dataset.rqa) { const c = RQ.cards[t.dataset.rqa]; const q = c && (c.questions || [])[+t.dataset.k]; if (!q) return; (RQ.ans[c.imid] = RQ.ans[c.imid] || {})[q.id] = {v: t.value}; RQ.edit[c.imid] = rqFill(c); const ta = document.querySelector(`[data-rqt="${t.dataset.rqa}"]`); if (ta) ta.value = RQ.edit[c.imid]; return; }
  if (t.dataset.rqf) { folderPick(t.dataset.rqf, t.value); return; }
});
const htmlBody = t => t.split(/\n{2,}/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');
X.rqopt = async d => { const c = RQ.cards[d.c]; if (!c) return; RQ.opt[c.imid] = +d.k; RQ.edit[c.imid] = rqFill(c); render(); };
X.rqidk = async d => { const c = RQ.cards[d.c]; const q = c && (c.questions || [])[+d.k]; if (!q) return; const A = RQ.ans[c.imid] = RQ.ans[c.imid] || {}; const was = A[q.id] && A[q.id].idk; A[q.id] = was ? {v: ''} : {idk: true}; RQ.edit[c.imid] = rqFill(c); render();
  if (!was) await todoAdd((q.todo || (q.ask + ' - ' + c.subject)) + ' (' + (c.fromName || c.from) + ')'); };
X.rqreply = async (d, b) => { const c = RQ.cards[d.c]; if (!c) return; const ta = document.querySelector(`[data-rqt="${d.c}"]`); const txt = ((ta && ta.value) || '').trim();
  if (!txt) return toast('Type a reply first'); if (txt.includes('___')) return toast('Fill in the box above (or tap IDK) first');
  if (!armed(b, d.kind + c.imid, 'Tap again to send')) return;
  b.disabled = true; b.textContent = 'Sending…';
  /* make the reply draft (keeps the quoted thread), put Tom's text on top, send */
  const dr = await gw(`/me/messages/${c.gid}/${d.kind === 'replyAll' ? 'createReplyAll' : 'createReply'}`, {body: {}}, MAIL_SCOPES, 'Sending email');
  if (!dr || !dr.id) throw new Error('Draft was not created');
  const old = (dr.body && dr.body.content) || ''; const mine = `<div style="font-family:Aptos,Calibri,Arial,sans-serif;font-size:11pt">${htmlBody(txt)}</div><br>`;
  const merged = /<body[^>]*>/i.test(old) ? old.replace(/<body[^>]*>/i, m => m + mine) : mine + old;
  await gw(`/me/messages/${dr.id}`, {method: 'PATCH', body: {body: {contentType: 'html', content: merged}}}, MAIL_SCOPES, 'Sending email');
  await gw(`/me/messages/${dr.id}/send`, {}, MAIL_SCOPES, 'Sending email');
  await rqSave(c, {status: 'sent', sentText: txt, proposedText: rqFill(c), optionUsed: RQ.opt[c.imid] || 0, answers: RQ.ans[c.imid] || {}, sentAt: new Date().toISOString(), sentKind: d.kind, sentFrom: 'phone app', err: ''});
  delete RQ.edit[c.imid]; delete mem.inboxFull; toast(d.kind === 'reply' ? 'Reply sent' : 'Reply-all sent'); render(); };
X.rqdel = async (d, b) => { const c = RQ.cards[d.c]; if (!c) return; if (!armed(b, 'del' + c.imid, 'Tap again to delete')) return; b.disabled = true;
  await gw(`/me/messages/${c.gid}/move`, {body: {destinationId: 'deleteditems'}}, MAIL_SCOPES, 'Deleting');
  await rqSave(c, {status: 'deleted', handledAt: new Date().toISOString()}); delete mem.inboxFull; toast('Deleted (in Deleted Items)'); render(); };
async function rqFileTo(key, f, b) { const gp = RQ.groups[key]; if (!gp || !f || !f.id) return; if (b) { b.disabled = true; b.textContent = 'Filing…'; }
  const cards = [gp.top].concat(gp.rest); const now = new Date().toISOString(); let n = 0;
  for (const c of cards) {   /* never file unread: mark read, then move; every email of the thread still in the Inbox goes */
    if (c.isRead === false) await gw(`/me/messages/${c.gid}`, {method: 'PATCH', body: {isRead: true}}, MAIL_SCOPES, 'Filing');
    await gw(`/me/messages/${c.gid}/move`, {body: {destinationId: f.id}}, MAIL_SCOPES, 'Filing'); n++; }
  await dbWrite('cc', 'replyq', dd => { cards.forEach(c => { let id = c.rqid && dd[c.rqid] ? c.rqid : Object.keys(dd).find(k => dd[k].imid && dd[k].imid === c.imid);
    if (!id) { id = 'p' + Date.now() + Math.random().toString(36).slice(2, 5); dd[id] = {imid: c.imid || '', msgId: c.gid || '', subject: c.subject || '', from: c.from || '', fromName: c.fromName || '', received: c.received || '', summary: c.preview || '', webLink: c.webLink || '', createdAt: now}; }
    Object.assign(dd[id], {status: dd[id].status === 'sent' ? 'sentfiled' : 'filed', filedTo: f.path || f.name, handledAt: now, err: '', updatedAt: now, _at: now}); }); });
  const top = gp.top; if (top.from) { const k = 's_' + top.from.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 80); dbWrite('cc', 'rlearn', dd => { dd[k] = {sender: top.from.toLowerCase(), folderId: f.id, folderName: f.path || f.name, at: now, _at: now}; }).catch(() => {}); }
  delete mem.inboxFull; toast('Filed ' + n + ' to ' + (f.path || f.name)); render(); }
X.rqfile = async (d, b) => { const c = RQ.cards[d.c]; if (c && c.folder) await rqFileTo(d.c, c.folder, b); };
X.rqpick = async (d, b) => { const f = (RQ.folders || []).find(x => x.id === d.fid); if (f) await rqFileTo(d.c, f, b); };
X.rqelse = async d => { const c = RQ.cards[d.c]; if (!c) return; RQ.fe[c.imid] = !RQ.fe[c.imid]; const box = document.querySelector(`[data-fe="${d.c}"]`); if (box) { box.hidden = !RQ.fe[c.imid]; if (RQ.fe[c.imid]) { const i = box.querySelector('input'); i && i.focus(); } }
  await loadFolders(); folderPick(d.c, (document.querySelector(`[data-rqf="${d.c}"]`) || {}).value || ''); };
X.rqdraft = async d => { const c = RQ.cards[d.c]; if (!c) return; await qAdd('email', c.imid, 'Draft reply: ' + (c.subject || ''), `Draft Tom's reply to this Inbox email now and put it on the Command Center Email tab (boards/cc/replyq.json, same shape as the reply drafter writes: gist, options, questions, folder). From ${c.fromName || ''} <${c.from}>, subject "${c.subject}", internetMessageId ${c.imid}. Tom's voice (tom-live-voice). Do not send.`, {proj: 'Org Instructions'}); };
/* Full Outlook folder list: Claude outputs/assistant/mail-folders*.json (Power Automate, daily). Kept on the phone for the day. */
const SKIP_FOLDERS = /^(Deleted Items|Junk Email|Drafts|Outbox|Sent Items|Conversation History|Sync Issues|Conflicts|Local Failures|Server Failures|RSS Feeds|RSS Subscriptions|Calendar|Contacts|Tasks|Notes|Journal|Yammer Root|Social Activity Notifications|Quick Step Settings|ExternalContacts|Files|PersonMetadata|Recoverable Items)(\/|$)/i;
async function loadFolders() { if (RQ.folders) return RQ.folders; const c = store.get('allf', null); if (c && c.day === todayYMD() && c.list && c.list.length) return (RQ.folders = c.list);
  const raw = [];
  for (let k = 1; k <= 30; k++) { let d; try { d = await spJSON(ROOT + '/assistant/' + (k === 1 ? 'mail-folders.json' : 'mail-folders-' + k + '.json')); } catch (_) { break; } (d.value || []).forEach(v => raw.push(v)); if (!d['@odata.nextLink']) break; }
  if (!raw.length) { try { const rm = await dbLoad('cc', 'replymeta', 30); (((rm.docs || {}).folders || {}).list || []).forEach(f => raw.push({id: f.id, displayName: f.path || f.name})); } catch (_) {} }
  const by = new Map(raw.map(v => [v.id, v])); const pathOf = v => { const parts = []; let cu = v, gd = 0; while (cu && gd++ < 20) { parts.unshift(cu.displayName || ''); cu = by.get(cu.parentFolderId); } return parts.join('/'); };
  const list = [], seen = new Set(); raw.forEach(v => { if (seen.has(v.id)) return; seen.add(v.id); const path = pathOf(v); if (!path || SKIP_FOLDERS.test(path)) return; list.push({id: v.id, name: v.displayName, path}); });
  list.sort((a, b) => a.path.localeCompare(b.path)); RQ.folders = list; store.set('allf', {day: todayYMD(), list}); return list; }
function folderPick(key, q) { const box = document.querySelector(`[data-fr="${key}"]`); if (!box) return; const L0 = RQ.folders || []; const s = String(q || '').trim().toLowerCase();
  if (!s) { const c = RQ.cards[key]; const pr = c && fpPredict(L0, c.subject, c.from);
    box.innerHTML = (pr ? `<div class="s">Best guesses from the subject and sender:</div>` + pr.alts.map(f => `<button class="btn fpick" data-x="rqpick" data-c="${key}" data-fid="${esc(f.id)}">${esc(f.path)}</button>`).join('') : '') + `<span class="muted">${L0.length} folders loaded. Type part of a folder name.</span>`; return; }
  const words = s.split(/\s+/); const hits = L0.filter(f => { const t = (f.path || f.name || '').toLowerCase(); return words.every(w => t.includes(w)); });
  hits.sort((a, b) => { const an = (a.name || '').toLowerCase(), bn = (b.name || '').toLowerCase(); const as = an.startsWith(s) ? 0 : an.includes(s) ? 1 : 2, bs = bn.startsWith(s) ? 0 : bn.includes(s) ? 1 : 2; return as - bs || (a.path || '').length - (b.path || '').length; });
  box.innerHTML = hits.slice(0, 25).map(f => `<button class="btn fpick" data-x="rqpick" data-c="${key}" data-fid="${esc(f.id)}">${esc(f.path)}</button>`).join('') || `<span class="muted">No folder matches "${esc(q)}".</span>`; }

/* ================= COMMAND > WORK + next steps =================
   boards/cc/work.json (what Claude keeps current) + the chat list (boards/cc/chats.json + lastreplies.json when present).
   Every card: Approve next step, Reject / hold, Mark done, Archive, send the next instruction to its chat, or start a new chat. */
const WK = {q: '', fs: 'open'};
/* EMAILS PER DAY (Tom 11/29) — the same four numbers as the desktop board: emails RECEIVED per full
   Pacific day, every folder, leaving out anything sent by tcm@. Saved days come from the shared file
   boards/cc/mailstats.json that the board writes; the phone counts today itself and fills in any day the
   board hasn't counted yet, with Graph's $count (one call a day, no paging) and never writes the file,
   so opening the phone never asks for a write sign-in. Keep this in step with the board's own block. */
const MAIL_ME = 'tcm@omnimechusa.com';
const pacDayS = d => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Los_Angeles'}).format(d);
/* Tom 11/29 3:39 PM "ignore weekends in the averages": Sat/Sun are still counted (the yesterday tile needs them), just left out of the two averages. */
const mailWkday = ds => { const p = ds.split('-').map(Number), k = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); return k >= 1 && k <= 5; };
function pacMid(ds) { for (const o of ['-08:00', '-07:00']) { const d = new Date(ds + 'T00:00:00' + o); if (pacDayS(d) === ds && pacDayS(new Date(d - 1)) !== ds) return d; } return new Date(ds + 'T00:00:00-08:00'); }
function pacBack(n) { const b = pacMid(pacDayS(new Date())).getTime(), o = []; for (let i = 1; i <= n; i++) o.push(pacDayS(new Date(b - i * 864e5 + 432e5))); return o; }
async function mailDayCount(ds) {
  const a0 = pacMid(ds), a = a0.toISOString(), b = pacMid(pacDayS(new Date(a0.getTime() + 864e5 + 432e5))).toISOString();
  const base = `/me/messages?$count=true&$top=1&$select=id&$filter=receivedDateTime ge ${a} and receivedDateTime lt ${b}`;
  const h = {headers: {ConsistencyLevel: 'eventual'}};
  try { const r = await g(encodeURI(base + ` and from/emailAddress/address ne '${MAIL_ME}'`), h); return r['@odata.count']; }
  catch (_) { const r = await g(encodeURI(base), h); return r['@odata.count']; }
}
L.mailStats = () => data('mailStats', async () => {
  let days = {};
  try { const j = await dbLoad('cc', 'mailstats', 60); days = Object.assign({}, (((j.docs || {}).days || {}).days) || {}); } catch (_) {}
  let today = null; try { today = await mailDayCount(pacDayS(new Date())); } catch (_) {}
  const want = pacBack(30);
  let fills = 10; /* cap the per-load fill so a first open isn't 30 calls deep */
  for (const ds of want) { if (typeof days[ds] === 'number') continue; if (fills-- <= 0) break;
    try { days[ds] = await mailDayCount(ds); } catch (_) { break; } }
  const avg = n => { const w = pacBack(n).filter(mailWkday); if (!w.length || !w.every(k => typeof days[k] === 'number')) return null;
    const tot = w.reduce((s, k) => s + days[k], 0); return {v: Math.round(tot / w.length * 10) / 10, tot, n: w.length}; };
  return {today, yest: days[want[0]], a7: avg(7), a30: avg(30)};
}, 30);
const mailAvgKpis = ms => {
  if (!ms) return '';
  const n = v => v == null ? '–' : v, a = x => x ? x.v : '–', sub = x => x ? x.tot.toLocaleString() + ' \u00f7 ' + x.n + ' weekdays' : 'still counting';
  return `<div class="kpis" style="margin-top:8px">${kpi(n(ms.today), 'Emails today (so far)')}${kpi(n(ms.yest), 'Emails yesterday')}${kpi(a(ms.a7), 'Emails/weekday \u00b7 last 7 days \u00b7 ' + sub(ms.a7))}${kpi(a(ms.a30), 'Emails/weekday \u00b7 last 30 days \u00b7 ' + sub(ms.a30))}</div>`;
};

L.chats = () => data('chats', async () => { let chats = [], last = {}, meta = null, names = {};
  try { names = (await spJSON(board('cc/chatnames.json'))).names || {}; } catch (_) {}
  try { meta = await spJSON(board('cc/chats-meta.json')); } catch (_) {}
  { try { chats = await spJSON(board('cc/chats.json')); } catch (_) {} try { last = await spJSON(board('cc/lastreplies.json')); } catch (_) {} }
  (Array.isArray(chats) ? chats : []).forEach(c => { names[c[0]] = {n: c[1], p: c[2]}; });
  return {chats: chatHygiene(Array.isArray(chats) ? chats : []), last: last || {}, meta, names}; }, 10);
/* CHAT HYGIENE (ORG-044, Tom 12/2 "the work tab isn't cleaning things that get finished ... Personal has duplicate cards, only one account or chat should be active per thing"):
   one card per chat name (the newest copy wins, so a chat carried from engineering@ to tcm@ shows once), and nothing idle 14+ days. */
const CHAT_MAX_DAYS = 14;
const chatKey = n => String(n || '').toLowerCase().replace(/\[eng clone\]|\(continued[^)]*\)/g, '').replace(/^\s*(done|holding)\s*[-:]\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function chatHygiene(rows) { const cut = Date.now() - CHAT_MAX_DAYS * 864e5, seen = new Set(), out = [];
  [...rows].sort((a, b) => String(b[3] || '').localeCompare(String(a[3] || ''))).forEach(r => { const k = chatKey(r[1]) || r[0]; const t = Date.parse(String(r[3] || '').length === 16 ? r[3] + 'Z' : r[3]);
    if (seen.has(k) || (!isNaN(t) && t < cut)) return; seen.add(k); out.push(r); });
  return out; }
const chatTimestamp1204 = value => Date.parse(String(value || '').length === 16 ? value + 'Z' : value);
const chatWithin1204 = (value, hours) => { const age = Date.now() - chatTimestamp1204(value); return age >= 0 && age < hours * 36e5; };
const staleChatBanner = ch => {
  const seats = ch?.meta?.seatUpdatedAt || {};
  const stale = ['tcm@','engineering@'].filter(seat=>!chatWithin1204(seats[seat],6));
  const available=Object.keys(seats).join(' + ')||'seat sources unavailable';
  return '<div class="s">Chats as of '+esc(ch?.meta?.updated?dfmt(ch.meta.updated,{hour:'numeric',minute:'2-digit'}):'unavailable')+' ? '+esc(available)+'</div>'+
    (stale.length?'<div class="card bad"><div class="t">Chat refresh stale</div><div class="s">'+stale.map(seat=>esc(seat)+' ? '+(seats[seat]?esc(dts(seats[seat])):'no seat export')).join('<br>')+'</div></div>':'');
};
/* PERSONAL (ORG-034, Tom 11/29 6:33 PM "give me a personal tab for personal claude work in command and lets keep those chats going there"):
   personal chats live in the Personal Command project; they show on Command > Personal, never on Work. */
const PERSONAL_RE = /christmas|picks and lineups|lineup|sleeper|snacks|lifting|dividend|trading bot|workout|diet|personal/i;
function isPersonalChat(n, p, tag) { return tag === 'personal' || p === 'Personal Command' || PERSONAL_RE.test(n || ''); }
const WSTAT = {open: ['Open chat', ''], archived: ['Archived', 'g'], you: ['Needs you', 'y'], claude: ['Claude next', 'g'], wait: ['Waiting', ''], done: ['Done', 'g']};
async function workItems(personal = false) {
  const [w, ch, q] = await Promise.all([dbLoad('cc', 'work', 5), L.chats(), L.queue().catch(() => ({docs: {}})), loadSunk()]);
  const over = w.docs || {}, inbox = docsOf(q), items = [], used = new Set();
  ch.chats.forEach(([u, n, p, up, seat, tag, seats]) => { if (isPersonalChat(n, p, tag) !== personal) { used.add(u); return; } const o = over[u] || Object.entries(over).map(([id, v]) => Object.assign({id}, v)).find(v => v.chat === u);
    items.push(Object.assign({id: u, n, p: p || 'No project', s: 'open', next: '', chat: u, up, seat: (seats || [seat]).filter(Boolean).join(' + ')}, o || {},
      {active: chatWithin1204(up,24) && !!o && /^(you|claude|wait)$/.test(o.s||'') && chatWithin1204(o._at,14*24)})); used.add((o && o.id) || u); used.add(u); });
  const liveOver = v => /^(you|claude|wait)$/.test(v.s || '') && v._at && Date.now() - Date.parse(v._at) < CHAT_MAX_DAYS * 864e5;   /* a closed chat's old next-step note isn't work */
  Object.entries(over).forEach(([id, v]) => { if (used.has(id) || v._deleted || !liveOver(v)) return; const isChat = /^[0-9a-f-]{36}$/.test(id);
    const nm = ch.names[id] || ch.names[v.chat] || {};
    if(personal !== isPersonalChat(v.n||v.title||nm.n,v.p||v.proj||nm.p)) return;
    items.push(Object.assign({id, up: v._at || '', chat: isChat ? id : v.chat}, v, {n: v.n || v.title || nm.n || String(v.next || '').split(/[.;:]/)[0].slice(0, 70) || id, p: v.p || v.proj || nm.p || '', s: v.s || 'open'})); });
  const RESP = {reply: 'Sent', approve: 'Approved', reject: 'Rejected', newchat: 'Sent to a new chat', email: 'Sent', fix: 'Sent'};
  return items.map(x => { x.p = PALIAS[x.p] || x.p || x.proj || 'No project';
    const nc = inbox.filter(i => i.ref === x.id && i.newChat).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    x.live = (nc && nc.newChat) || x.chat2 || x.chat; const Lr = x.chat && ch.last[x.chat]; x.last = Lr;
    const act = [x.up, Lr && Lr.at].filter(v => v && v < '9999').sort().pop() || '';
    const r = inbox.filter(i => (i.ref === x.id || (x.chat && i.chat === x.chat)) && RESP[i.kind]).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    if (r && r.status !== 'needs you' && r.status !== 'error' && String(r.createdAt || '').slice(0, 16) > act.slice(0, 16)) { x.moving = 1; x.respKind = RESP[r.kind] + (r.status === 'done' ? ' · delivered' : ' · queued'); x.respAt = r.createdAt; }
    x.replies = inbox.filter(i => i.ref === x.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 3);
    const sk = SUNK[sunkKey(x.id)]; x.sunk = !!(sk && sk.slice(0, 16) >= act.slice(0, 16)); return x; });
}
const closedNext = v => /nothing( else)? (is )?open|^done|closed out|no action|archive unless|\bdone\b[^.]*\.\s*archive/i.test(v.next || '');
function workCard(w) { const st = w.moving ? ['Moving to next step', 'g'] : WSTAT[w.s] || [w.s, ''];
  return `<div class="card ${w.s === 'you' ? 'flag' : ''} ${w.sunk ? 'fade' : ''}"><div class="row"><div class="t">${esc(w.n)}</div><span class="pill ${st[1]}">${esc(st[0])}</span></div>${w.seat || w.up ? `<div class="s">${w.seat ? esc(w.seat) + ' chat' : ''}${w.seat && w.up ? ' · ' : ''}${w.up ? (w.active ? 'Active ? ' : 'Updated ') + esc(when(w.up.length === 16 ? w.up + 'Z' : w.up)) : ''}</div>` : ''}
  ${w.next ? `<div class="p"><b style="color:var(--text)">Next step</b> ${esc(w.next)}</div>` : ''}${w.moving ? `<div class="s">${esc(w.respKind)} ${esc(dts(w.respAt))}</div>` : ''}
  ${w.last ? `<details class="fold"><summary>Claude's last reply${w.last.at ? ' · ' + esc(dts(w.last.at + 'Z')) : ''}</summary>${w.last.h ? `<div class="s"><b>You:</b> ${esc(w.last.h)}</div>` : ''}<div class="p quote">${esc(w.last.a || '(last reply was only tool work, no text)')}</div></details>` : ''}
  ${w.replies.map(i => `<div class="p quote"><b>${esc(i.kind)}</b> ${esc(i.text || '')}${i.reply ? '\n\nClaude: ' + esc(String(i.reply).slice(0, 900)) : `\n<span class="muted">${i.status === 'new' ? 'queued, Claude picks this up on its next queue run' : esc(i.status || '')}</span>`}</div>`).join('')}
  <textarea data-wt="${esc(w.id)}" rows="2" placeholder="Next instruction for Claude on this…"></textarea>
  <div class="acts"><button class="btn pri" data-x="wsend" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.live || '')}" data-proj="${esc(w.p)}">${w.live ? 'Send to this chat ➜' : 'Send ➜'}</button>
  <button class="btn" data-x="wnew" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat || '')}" data-proj="${esc(w.p)}">New chat ➜</button>
  <button class="btn" data-x="wact" data-a="approve" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat || '')}" data-proj="${esc(w.p)}">Approve next step</button>
  <button class="btn no" data-x="wact" data-a="reject" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat || '')}" data-proj="${esc(w.p)}">Reject / hold</button>
  <button class="btn" data-x="wact" data-a="done" data-id="${esc(w.id)}" data-title="${esc(w.n)}">Mark done</button>
  ${w.chat ? `<button class="btn no" data-x="warch" data-id="${esc(w.id)}" data-title="${esc(w.n)}" data-chat="${esc(w.chat)}" data-p="${esc(w.p)}">Archive</button><a class="btn" href="${CHAT(w.live || w.chat)}" target="_blank" rel="noopener">Open chat</a>` : ''}${sinkBtn(w.id)}</div></div>`; }
V.command_work = async () => {
  const all = await workItems(); const ch = await L.chats(); const q = WK.q.toLowerCase(); const hit = w => !q || ((w.n || '') + (w.next || '') + (w.p || '')).toLowerCase().includes(q);
  const live = w => w.s !== 'archived' && !(w.s === 'open' && closedNext(w));
  const rows = all.filter(w => live(w) && (WK.fs === 'all' || (WK.fs === 'open' ? w.s !== 'done' : w.s === WK.fs)) && hit(w));
  const arch = all.filter(w => !live(w) && hit(w));
  BADGE.command_work = all.filter(w => w.active && w.s === 'you' && !w.sunk).length;
  const gp = {}; rows.forEach(w => (gp[w.p] = gp[w.p] || []).push(w)); const ga = {}; arch.forEach(w => (ga[w.p] = ga[w.p] || []).push(w));
  const pi = p => { const i = PORDER.indexOf(p); return i < 0 ? (p === 'No project' ? 999 : 500) : i; };
  const ps = [...new Set([...Object.keys(gp), ...Object.keys(ga)])].sort((a, b) => pi(a) - pi(b) || a.localeCompare(b));
  const c = s => all.filter(x => x.s === s).length;
  return `<div class="kpis">${kpi(all.filter(live).filter(x => x.s !== 'done').length, 'Open')}${kpi(c('you'), 'Needs you', c('you') ? 'hot' : '')}${kpi(c('claude'), 'Claude next')}${kpi(c('wait'), 'Waiting')}</div>
  <div class="addrow"><input id="wq" placeholder="Search…" value="${esc(WK.q)}"><select id="wfs" style="max-width:150px">${[['open', 'Open'], ['all', 'All'], ['you', 'Needs you'], ['claude', 'Claude next'], ['wait', 'Waiting'], ['done', 'Done']].map(([v, l]) => `<option value="${v}" ${v === WK.fs ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  ${staleChatBanner(ch)}<div class="muted">${ch.chats.length ? ch.chats.length + ' open chats' + (ch.meta && ch.meta.updated ? ', list updated ' + esc(when(ch.meta.updated)) : '') : 'Work list from Claude (boards/cc/work.json).'}</div>`
  + (ps.map(p => `<h2>${esc(p)}<small>${(gp[p] || []).length}</small></h2>` + (gp[p] || []).sort((a, b) => ((a.sunk ? 2 : 0) + (a.moving || 0)) - ((b.sunk ? 2 : 0) + (b.moving || 0)) || String(b.up || '').localeCompare(String(a.up || ''))).map(workCard).join('')
    + ((ga[p] || []).length ? `<details class="handled"><summary>Archived / closed in ${esc(p)} (${ga[p].length})</summary>${ga[p].map(w => `<div class="card fade"><div class="t">${esc(w.n || '(untitled)')}</div>${w.next ? `<div class="s">${esc(w.next)}</div>` : ''}${w.chat ? `<div class="acts"><a class="btn" href="${CHAT(w.chat)}" target="_blank" rel="noopener">Open chat</a></div>` : ''}</div>`).join('')}</details>` : '')).join('') || '<div class="empty">Nothing matches.</div>');
};
W.command_work = () => { const i = document.getElementById('wq'); if (i) i.oninput = () => { WK.q = i.value; clearTimeout(WK.t); WK.t = setTimeout(async () => { await render(); const n = document.getElementById('wq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); };
  const s = document.getElementById('wfs'); if (s) s.onchange = () => { WK.fs = s.value; render(); }; };
const wtxt = id => { const t = document.querySelector(`[data-wt="${CSS.escape(id)}"]`); return t ? t.value.trim() : ''; };
X.wsend = async d => { const t = wtxt(d.id); if (!t) return toast('Type the instruction first'); await qAdd('reply', d.id, d.title, t, Object.assign({proj: d.proj}, d.chat ? {chat: d.chat} : {})); render(); return 'handled'; };
X.wnew = async d => { const t = wtxt(d.id); if (!t) return toast('Type what the new chat should do first'); const all = (await Promise.all([workItems(),workItems(true)])).flat(); const w0 = all.find(x => x.id === d.id) || {}; const Lr = w0.last;
  const ctx = [w0.next ? 'Where it stood: ' + w0.next : '', Lr && Lr.h ? 'Tom last said: ' + Lr.h : '', Lr && Lr.a ? 'Claude last said: ' + Lr.a : ''].filter(Boolean).join('\n');
  await qAdd('newchat', d.id, d.title, t, Object.assign({proj: d.proj}, d.chat ? {chat: d.chat} : {}, ctx ? {context: ctx} : {})); render(); return 'handled'; };
X.wact = async d => { await qAdd(d.a, d.id, d.title, wtxt(d.id), Object.assign({proj: d.proj}, d.chat ? {chat: d.chat} : {})); if (d.a === 'done') await dbUpdate('cc', 'work', d.id, {s: 'done'}); render(); return 'handled'; };
X.warch = async (d, b) => { if (!armed(b, 'arch' + d.id, 'Tap again to archive')) return; await qAdd('archive', d.id, d.title, 'Archive this chat on ' + SEAT.primary, {chat: d.chat}); await dbUpdate('cc', 'work', d.id, {s: 'archived', n: d.title, p: d.p || 'No project', chat: d.chat}); render(); };

/* ================= COMMAND > CLAUDE INCIDENTS (last 5 days of Claude problem emails) ================= */
L.incidents = () => data('incidents', async () => { const since = new Date(Date.now() - 5 * 864e5).toISOString(); const seen = new Map();
  const add = r => (r.value || []).forEach(m => { if (!m.subject || m.receivedDateTime < since) return; const k = m.internetMessageId || m.id; if (!seen.has(k)) seen.set(k, m); });
  const sel = '$select=subject,from,receivedDateTime,bodyPreview,webLink,internetMessageId&$top=25';
  for (const q of ['"needs you"', '"need you"', '"mirror skipped"', 'BROKE', 'from:no-reply@email.claude.com', 'failed from:tcm@omnimechusa.com'])
    try { add(await g(`/me/messages?$search=${encodeURIComponent('"' + q.replace(/"/g, '\\"') + '"')}&${sel}`)); } catch (_) {}
  return [...seen.values()].sort((a, b) => String(b.receivedDateTime).localeCompare(String(a.receivedDateTime))); }, 10);
V.command_incidents = async () => { const [ms, q] = await Promise.all([L.incidents(), L.queue().catch(() => ({docs: {}})), loadSunk()]); const inbox = docsOf(q);
  const items = ms.map((m, i) => { const ref = m.internetMessageId || m.id; const k = 'inc_' + ref; const fa = (m.from && m.from.emailAddress) || {}; const rs = inbox.filter(x => x.ref === ref).slice(0, 2);
    const fix = `Fix this Claude incident. Email "${m.subject}" (${m.receivedDateTime}) said: ${(m.bodyPreview || '').slice(0, 600)}\nFind the cause, fix the task/skill/doc behind it, rerun what was missed, and tell me what you changed.`;
    return {k, h: `<div class="card flag"><div class="t">${esc(m.subject)}</div><div class="s">${esc(fa.name || fa.address || '')} · ${esc(dts(m.receivedDateTime))}</div><div class="p muted">${esc((m.bodyPreview || '').slice(0, 320))}</div>
    ${rs.map(x => `<div class="p quote"><b>${esc(x.kind)}</b> ${esc(String(x.text || '').slice(0, 200))}${x.reply ? '\n\nClaude: ' + esc(String(x.reply).slice(0, 700)) : `\n<span class="muted">${esc(x.status || '')}</span>`}</div>`).join('')}
    <textarea data-it="${i}" rows="2" placeholder="Anything to add for Claude (optional)"></textarea>
    <div class="acts"><button class="btn pri" data-x="incfix" data-i="${i}" data-ref="${esc(ref)}" data-title="${esc('Claude incident: ' + m.subject)}" data-q="${esc(fix)}">Fix it</button><button class="btn" data-x="mail" data-id="${esc(m.id)}">Open email</button><button class="btn" data-x="todo" data-t="${esc('Claude incident: ' + m.subject)}">To Do</button>${sinkBtn(k)}</div></div>`}; });
  BADGE.command_incidents = items.filter(x => !isSunk(x.k)).length;
  return `<h2>Claude incidents<small>last 5 days</small></h2>` + lanes(items, 'No Claude incidents in the last 5 days.'); };
X.incfix = async d => { const extra = ((document.querySelector(`[data-it="${d.i}"]`) || {}).value || '').trim(); await qAdd('fix', d.ref, d.title, d.q + (extra ? '\nTom adds: ' + extra : ''), {proj: 'Org Instructions'}); return 'handled'; };

/* ================= COMMAND > TIMECARD EXCEPTIONS (boards/reports/items.json, written by the "CC Reports to SharePoint" flow) ================= */
const TC = {open: {}, sheet: {}};
V.command_timecards = async () => { const j = await dbLoad('reports', 'items', 15); const Ls = docsOf(j).filter(d => d.kind === 'timecard').sort((a, b) => String(b.received || '').localeCompare(String(a.received || '')));
  if (!Ls.length) return `<div class="empty">${j.__missing ? 'No reports saved yet. The "CC Reports to SharePoint" flow fills this as the emails come in.' : 'Nothing here yet.'}</div>`;
  return `<div class="kpis">${kpi(esc(dayS(ymd(Ls[0].received))), 'Latest report')}${kpi(Ls.length, 'Saved')}</div>` + Ls.slice(0, 12).map((d, i) => { const open = TC.open[d.id] != null ? TC.open[d.id] : i === 0;
    return `<div class="card"><div class="row"><div><div class="t">${esc(d.subject || 'Weekly Timecard Exceptions')}</div><div class="s">${esc(dts(d.received))}${d.from ? ' · ' + esc(d.from) : ''}${d.fileName ? ' · ' + esc(d.fileName) : ''}</div></div><span class="pill">Timecards</span></div>
    <div class="acts"><button class="btn" data-x="tctog" data-id="${esc(d.id)}" data-o="${open ? 0 : 1}">${open ? 'Hide' : 'Show'}</button>${d.file ? `<button class="btn pri" data-x="tcsheet" data-id="${esc(d.id)}" data-f="${esc(d.file)}">Show sheet</button>` : ''}${d.webUrl ? `<a class="btn" href="${esc(d.webUrl)}" target="_blank" rel="noopener">Open file</a>` : ''}</div>
    ${open && d.text ? `<div class="p quote">${esc(d.text)}</div>` : ''}</div>`; }).join(''); };
X.tctog = async d => { TC.open[d.id] = d.o === '1'; render(); };
X.tcsheet = async d => { sheet('<div class="loading">Opening sheet…</div>'); try { const wb = await readXlsx(await spBuf(String(d.f).replace(/^\/+/, ''))); let h = '';
    for (const [sn, rows] of Object.entries(wb)) { const body = rows.filter(r => r.some(c => String(c).trim())); h += `<h2>${esc(sn)}<small>${Math.max(0, body.length - 1)} rows</small></h2><div class="tbl"><table>${body.slice(0, 400).map((r, i) => `<tr>${r.map(c => i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`; }
    sheet(h); } catch (e) { sheet(err(e)); } };

/* ================= COMMAND > TO DO: set a new date, add with a date and a list (same as the desktop tab) ================= */
V.command_todo = async () => {
  const lists = (await L.lists()).value || []; const main = await mainList(); const pick = store.get('todoList', main && main.id); const list = lists.find(l => l.id === pick) || main;
  if (!list) return '<div class="empty">No To Do lists found.</div>';
  const tasks = ((await L.tasks(list.id)).value || []).sort((a, b) => (a.dueDateTime ? a.dueDateTime.dateTime : '9').localeCompare(b.dueDateTime ? b.dueDateTime.dateTime : '9'));
  const t = todayYMD(), od = tasks.filter(x => x.dueDateTime && x.dueDateTime.dateTime.slice(0, 10) < t), td = tasks.filter(x => x.dueDateTime && x.dueDateTime.dateTime.slice(0, 10) === t);
  if (list.id === (main && main.id)) BADGE.command_todo = od.length;
  return `<div class="kpis">${kpi(od.length, 'Overdue', od.length ? 'bad' : '')}${kpi(td.length, 'Due today', td.length ? 'hot' : '')}${kpi(tasks.length, 'Open')}${kpi(esc(list.displayName), 'List')}</div>
  <div class="seg">${lists.map(l => `<button class="${l.id === list.id ? 'on' : ''}" onclick="OMNI.pickList('todoList','${l.id}')">${esc(l.displayName)}</button>`).join('')}</div>
  <div class="card"><div class="addrow"><input id="newTask" placeholder="Add a task"><input id="newDue" type="date" value="${noWeekend(t)}" style="max-width:150px"><button class="btn pri" data-x="tadd" data-list="${list.id}">Add</button></div></div>`
  + (tasks.map(x => { const due = x.dueDateTime ? x.dueDateTime.dateTime.slice(0, 10) : ''; const cls = due && due < t ? 'bad' : due === t ? 'flag' : '';
    return `<div class="card ${cls} todo"><button class="check" aria-label="Done" onclick="OMNI.done(this,'${list.id}','${x.id}')"></button><div class="grow"><div class="t">${esc(x.title)}</div><div class="s">${due ? 'Due ' + esc(dayS(due)) : 'No date'}${x.importance === 'high' ? ' · ★' : ''}</div>${x.body && x.body.content && x.body.content.trim() ? `<div class="p muted">${esc(x.body.content.trim().slice(0, 240))}</div>` : ''}
    <div class="acts"><input type="date" value="${esc(due)}" data-td="${esc(x.id)}" style="max-width:150px"><button class="btn" data-x="tdate" data-list="${list.id}" data-id="${esc(x.id)}">Set date</button><button class="btn" data-x="tpush" data-list="${list.id}" data-id="${esc(x.id)}" data-n="1">+1 day</button><button class="btn" data-x="tpush" data-list="${list.id}" data-id="${esc(x.id)}" data-n="7">+1 week</button></div></div></div>`; }).join('') || '<div class="empty">All clear.</div>');
};
async function taskDate(list, id, d) { d = noWeekend(d); await g(`/me/todo/lists/${list}/tasks/${id}`, {method: 'PATCH', body: {dueDateTime: {dateTime: d + 'T17:00:00', timeZone: 'Pacific Standard Time'}}}); delete mem['tasks.' + list]; toast('Due ' + dayS(d)); render(); }
X.tadd = async d => { const i = document.getElementById('newTask'); const t = i.value.trim(); if (!t) return toast('Type a title'); i.value = ''; await todoAdd(t, (document.getElementById('newDue') || {}).value, d.list); render(); };
X.tdate = async d => { const v = (document.querySelector(`[data-td="${CSS.escape(d.id)}"]`) || {}).value; if (!v) return toast('Pick a date'); await taskDate(d.list, d.id, v); };
X.tpush = async d => { const cur0 = (document.querySelector(`[data-td="${CSS.escape(d.id)}"]`) || {}).value; await taskDate(d.list, d.id, addDays(cur0, +d.n)); };

/* Systems Review also sits under Marketing, like the desktop board */
V.marketing_systems = () => V.command_systems();
