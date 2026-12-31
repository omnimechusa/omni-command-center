'use strict';
/* app4.js: Sales & Bidding, Finance, Marketing & Systems (same cards and buttons as the desktop board), tab badges, start-up. */

/* ================= SALES & BIDDING (boards/proposal/{bids,crm,jobs,filing,followups}.json) ================= */
const SB = {lost: null, est: null};
const bAmt = b => (b.proposal && b.proposal.found && +b.proposal.amount) || null;
const bMs = b => String((b.crm && b.crm.milestone) || '');
const bWon = b => /won|sold|signed|awarded/i.test(bMs(b)), bLost = b => /lost|dead|declin/i.test(bMs(b));
const bOpen = b => b.section !== 'archived' && !bWon(b) && !bLost(b);
/* SENT CHECK (ORG-044, Tom 12/2 "there are bids there that were already sent, some today others yesterday"): bids.json only moves a bid to
   submitted on the next Bid Board refresh, hours after the send. The phone also reads your own Sent Items (a PDF sent with proposal/quote/
   pricing/bid/ROM in the email) and the "Proposal Sent" calendar entries the closeout makes, and treats a matching active bid as sent now. */
const bSec = b => b._sent && /active|bidding/.test(b.section || '') ? 'submitted' : (b.section || '');
const bSub = b => bOpen(b) && /submitted|sent/.test(bSec(b)), bPend = b => bOpen(b) && !/submitted|sent|on_hold/.test(bSec(b));
const SENT_STOP = new Set('the and for with from inc llc rebid re fw bid bids proposal hvac mechanical controls control replacement replacements project apartments apts church building seattle bellevue redmond tacoma kirkland bothell lynnwood renton everett tukwila seatac olympia woodinville silverdale issaquah mill creek'.split(' '));
const sentToks = x => [...new Set(String(x || '').toLowerCase().replace(/^\s*\d{1,2}-\d{1,2}(-\d{2,4})?\s*/, '').split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !/^\d+$/.test(w) && !SENT_STOP.has(w)))];
L.sentSignals = () => data('sentSig', async () => { const out = []; const since = new Date(Date.now() - 4 * 864e5).toISOString();
  try { const r = await g(`/me/mailFolders/sentitems/messages?$filter=sentDateTime ge ${since} and hasAttachments eq true&$top=60&$select=subject,sentDateTime,bodyPreview&$expand=attachments($select=name,contentType,isInline)`);
    (r.value || []).forEach(m => { const pdfs = (m.attachments || []).filter(a => !a.isInline && /pdf/i.test(a.contentType || a.name || ''));
      if (pdfs.length && /proposal|quote|pricing|price|bid|rom\b|estimate/i.test((m.subject || '') + ' ' + (m.bodyPreview || '') + ' ' + pdfs.map(a => a.name).join(' ')))
        out.push({at: m.sentDateTime, text: (m.subject || '') + ' ' + pdfs.map(a => a.name).join(' '), via: 'Sent Items'}); }); } catch (_) {}
  try { const c = await g(`/me/calendarView?startDateTime=${new Date(Date.now() - 14 * 864e5).toISOString()}&endDateTime=${new Date(Date.now() + 864e5).toISOString()}&$top=200&$select=subject,start`, {headers: {Prefer: 'outlook.timezone="UTC"'}});
    (c.value || []).filter(e => /proposal sent/i.test(e.subject || '')).forEach(e => out.push({at: utc(e.start.dateTime), text: e.subject, via: 'calendar'})); } catch (_) {}
  return out; }, 5);
function markSent(bids, sig) {
  // R68: the old nested scan compiled a RegExp for every bid word and mail row.
  // Match the same ASCII word boundaries and retain the first qualifying signal.
  const words=new Map();sig.forEach((signal,index)=>{for(const word of new Set(String(signal.text).toLowerCase().match(/[a-z0-9_]+/g)||[])){if(!words.has(word))words.set(word,[]);words.get(word).push(index);}});
  for(const bid of bids||[]){if(!/active|bidding/.test(bid.section||''))continue;const tokens=sentToks(bid.title||bid.sp_name);if(!tokens.length)continue;
    const need=tokens.length>=2?2:1,counts=new Map();let first=Infinity;
    for(const word of tokens)for(const index of words.get(word)||[]){const count=(counts.get(index)||0)+1;counts.set(index,count);if(count>=need&&index<first)first=index;}
    if(first!==Infinity)bid._sent=sig[first];
  }
}
{ const bids0 = L.bids; L.bids = async () => { const [bj, sig] = await Promise.all([bids0(), L.sentSignals().catch(() => [])]); markSent(Object.values((bj && bj.docs) || {}), sig); return bj; }; }
const bName = b => b.sp_name || b.title || b.id;
const bOdds = b => /likely/i.test(bMs(b)) ? .7 : /50\/50/.test(bMs(b)) ? .5 : .3;
const nrm = x => String(x || '').toLowerCase().replace(/^\s*\d{1,2}-\d{1,2}-\d{2,4}\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
async function sData() { const [bj, ch] = await Promise.all([L.bids(), L.chats().catch(() => ({chats: []})), loadSunk()]); const bids = docsOf(bj), chats=new Map();
  for(const row of ch.chats||[]){const key=nrm(row[1]);if(!chats.has(key))chats.set(key,row[0]);}
  const chatFor=b=>{const key=nrm(bName(b));return key&&chats.get(key)||'';};return {bj,bids,chatFor}; }
function sNums(bids) { const o = {}; const open = bids.filter(bOpen); const t7 = b => { const d = daysUntil(b.due); return d != null && d <= 7 && /active|bidding/.test(bSec(b)); };
  o.tomDue = open.filter(b => b.estimator === 'Tom' && t7(b)); o.allDue = open.filter(t7);
  const sub = open.filter(b => /submitted|sent/.test(bSec(b)) && bAmt(b)); o.subTotal = sub.reduce((s, b) => s + bAmt(b), 0); o.weighted = sub.reduce((s, b) => s + bAmt(b) * bOdds(b), 0);
  const since = Date.now() - 30 * 864e5; o.out30 = bids.filter(b => bAmt(b) && Date.parse(b.proposal.date || '') >= since).reduce((s, b) => s + bAmt(b), 0);
  o.follow = sub.filter(b => { const t = Date.parse(b.proposal.date || ''); return !isNaN(t) && Date.now() - t > 7 * 864e5 && !/likely|50\/50/i.test(bMs(b)); });
  const won = bids.filter(b => bWon(b) && bAmt(b)), lost = bids.filter(b => bLost(b) && bAmt(b)); o.won = won.length; o.lost = lost.length; o.wonTotal = won.reduce((s, b) => s + bAmt(b), 0);
  o.winRate = won.length + lost.length ? o.wonTotal / won.concat(lost).reduce((s, b) => s + bAmt(b), 0) : null; o.open = open; return o; }
function sBidCard(b, chat, why, mode) { const d = daysUntil(b.due), late = d != null && d < 0; const tag = d == null ? 'no due date' : late ? (-d) + 'd late' : d === 0 ? 'Due today' : 'in ' + d + 'd'; const a = bAmt(b), k = 'bid_' + b.id; const sent = b.proposal && b.proposal.date;
  return `<div class="card ${late ? 'bad' : d != null && d <= 2 ? 'flag' : ''}"><div class="row"><div><div class="t">${esc(bName(b))}</div><div class="s">${esc([b.estimator, b.gc, b.city].filter(Boolean).join(' · '))}</div></div><div class="center"><div class="amt">${mode === 'sub' ? (a ? m$(a) : '–') : b.due ? esc(dayS(b.due)) : 'No date'}</div><div class="s">${mode === 'sub' ? (sent ? 'sent ' + esc(dayS(sent)) : '') : tag}</div></div></div>
  <div>${why ? `<span class="pill y">${esc(why)}</span>` : ''}${b._sent ? `<span class="pill g">Sent ${esc(dts(b._sent.at))} (${esc(b._sent.via)}), board catching up</span>` : b.section ? `<span class="pill">${esc(b.section)}</span>` : ''}${a && mode !== 'sub' ? `<span class="pill">${m$(a)}</span>` : ''}${bMs(b) ? `<span class="pill">CRM: ${esc(bMs(b))}</span>` : ''}${mode === 'sub' ? `<span class="pill">odds ${Math.round(bOdds(b) * 100)}%</span>` : ''}${b.soldAt ? `<span class="pill g">Sold ${esc(String(b.soldAt).slice(0, 10))} · BuildOps setup queued</span>` : ''}</div>
  ${b.walk_date ? `<div class="s">Walk ${esc(b.walk_date)}</div>` : ''}${b.note ? `<div class="p muted">${esc(String(b.note).slice(0, 300))}</div>` : ''}
  <textarea data-bt="${esc(b.id)}" rows="1" placeholder="Next instruction for Claude on this bid…"></textarea>
  <div class="acts">${chat ? `<button class="btn pri" data-x="bchat" data-id="${esc(b.id)}" data-chat="${esc(chat)}">Send to bid chat ➜</button><a class="btn" href="${CHAT(chat)}" target="_blank" rel="noopener">Bid chat</a>` : `<button class="btn pri" data-x="bchat" data-id="${esc(b.id)}">Start bid chat ➜</button>`}
  ${b.soldAt ? '' : `<button class="btn" data-x="bsold" data-id="${esc(b.id)}">✓ Sold → BuildOps</button>`}${mode === 'sub' ? `<button class="btn" data-x="bfollow" data-id="${esc(b.id)}">Draft follow-up</button><button class="btn no" data-x="blost" data-id="${esc(b.id)}">Lost</button>` : ''}
  ${b.sp_url ? `<a class="btn" href="${esc(b.sp_url)}" target="_blank" rel="noopener">Folder</a>` : ''}${b.pandadoc && b.pandadoc.draft_id ? `<a class="btn" href="https://app.pandadoc.com/a/#/documents/${esc(b.pandadoc.draft_id)}" target="_blank" rel="noopener">PandaDoc</a>` : ''}
  <button class="btn" data-x="todo" data-t="${esc('Bid: ' + bName(b) + (b.due ? ' — due ' + b.due : ''))}"${b.due ? ` data-due="${esc(b.due)}"` : ''}>To Do</button>${sinkBtn(k)}</div>
  ${SB.lost === b.id ? `<div class="form"><label>Why lost<select id="lr_${esc(b.id)}"><option value="">Pick one…</option>${['Price - too high', 'Went with another contractor', 'GC lost the job', 'Project cancelled / on hold', 'Schedule / lead time', 'Scope mismatch', 'No response', 'Other'].map(r => `<option>${r}</option>`).join('')}</select></label><label>Who got it, their number, notes<input id="ln_${esc(b.id)}"></label></div><div class="acts"><button class="btn no" data-x="blostsave" data-id="${esc(b.id)}">Save lost</button><button class="btn" data-x="blostx">Cancel</button></div>` : ''}</div>`; }
const estSeg = (bids, key) => { const who = store.get(key, 'All'); const people = ['All', ...new Set(bids.map(x => x.estimator).filter(Boolean))]; return {who, html: `<div class="seg">${people.map(p => `<button class="${p === who ? 'on' : ''}" onclick="OMNI.set('${key}','${esc(p)}')">${esc(p)}</button>`).join('')}</div>`}; };
const crmCard = c => { const f = c.fields || {};
  return `<div class="card flag"><div class="row"><div><div class="t">${esc(c.title || c.id)}</div><div class="s">${esc(c.kind || '')} · ${esc(c.estimator || '')}${c.created_by ? ' · added by ' + esc(c.created_by) : ''}</div></div><span class="pill y">CRM card</span></div>
  ${tbl(null, Object.keys(f).filter(k => f[k] !== '' && f[k] != null && typeof f[k] !== 'object').map(k => [`<span class="muted">${esc(k.replace(/_/g, ' '))}</span>`, esc(k === 'amount' ? m$(+f[k]) : f[k] === true ? 'Yes' : f[k])]))}${c.why ? `<div class="p muted">${esc(c.why)}</div>` : ''}
  <div class="acts"><button class="btn pri" data-x="crm" data-a="approved" data-id="${esc(c.id)}">✓ Approve — builder enters it in BuildOps</button><button class="btn no" data-x="crm" data-a="skipped" data-id="${esc(c.id)}">Skip</button>${sinkBtn('crm_' + c.id)}</div></div>`; };
V.sales_act = async () => { const {bids, chatFor} = await sData(); const n = sNums(bids); const crm = docsOf(await dbLoad('proposal', 'crm', 5)).filter(c => c.status === 'pending'); const fil = docsOf(await dbLoad('proposal', 'filing', 15).catch(() => ({docs: {}}))).filter(f => /needs_review|needs_folder|failed/.test(f.status || ''));
  let fu = []; try { fu = fuLists(docsOf(await L.followups()), 'Tom').due; } catch (_) {}
  const it = [];
  n.tomDue.sort((a, b) => String(a.due).localeCompare(String(b.due))).forEach(b => it.push({k: 'bid_' + b.id, h: sBidCard(b, chatFor(b), 'Your bid due')}));
  crm.forEach(c => it.push({k: 'crm_' + c.id, h: crmCard(c)}));
  fu.forEach(d => it.push({k: 'fu_' + d.id, h: fuCard(d, 'Tom')}));
  n.follow.filter(b => b.estimator === 'Tom' && !fu.some(d => d.bid_id === b.id)).forEach(b => it.push({k: 'fu_' + b.id, h: `<div class="card"><div class="t">Follow up: ${esc(bName(b))}</div><div class="s">${esc(b.gc || '')} · proposal ${esc(b.proposal.date)} · ${m$(bAmt(b))} · no answer logged in ${Math.round((Date.now() - Date.parse(b.proposal.date)) / 864e5)} days</div><div class="acts"><button class="btn pri" data-x="bfollow" data-id="${esc(b.id)}">Draft follow-up email ➜</button><button class="btn" data-x="todo" data-t="${esc('Follow up ' + bName(b))}">To Do</button>${sinkBtn('fu_' + b.id)}</div></div>`}));
  fil.slice(0, 8).forEach(f => it.push({k: 'fil_' + f.id, h: `<div class="card"><div class="t">Filing needs a look: ${esc(f.subject || f.title || f.id)}</div><div class="s">${esc(f.status)} · ${esc(f.note || f.reason || '')}</div><div class="acts"><button class="btn pri" data-x="ask" data-ref="sb" data-title="Bid board fix" data-proj="Proposal Engine" data-q="${esc("Fix the filing log item '" + (f.subject || f.title || f.id) + "' (" + f.status + '): ' + (f.note || f.reason || ''))}">Have Claude fix it ➜</button>${sinkBtn('fil_' + f.id)}</div></div>`}));
  BADGE.sales_act = it.filter(x => !isSunk(x.k)).length; BADGE.sales_crm = crm.length;
  return `<div class="kpis">${kpi(n.tomDue.length, 'Your bids due ≤7 days', n.tomDue.some(b => daysUntil(b.due) <= 0) ? 'bad' : n.tomDue.length ? 'hot' : '')}${kpi(n.allDue.length, 'Pending bids due ≤7 days')}${kpi(kmoney(n.subTotal), 'Submitted, waiting')}${kpi(kmoney(n.weighted), 'Weighted pipeline')}
  ${kpi(kmoney(n.out30), 'Bid in last 30 days · plan $2.08M', n.out30 < 2083333 ? 'warn' : '')}${kpi(crm.length, 'CRM cards to approve', crm.length ? 'hot' : '')}${kpi(n.winRate == null ? '–' : Math.round(n.winRate * 100) + '%', 'Win rate ($) · ' + n.won + 'W / ' + n.lost + 'L')}${kpi(fu.length, 'Follow-ups due', fu.length ? 'warn' : '')}</div><h2>Needs you</h2>` + lanes(it, 'Nothing needs you in Sales & Bidding right now.'); };
async function sList(filter, mode, sort) { const {bj, bids, chatFor} = await sData(); const base = bids.filter(filter); const {who, html} = estSeg(base, 'bidWho'); const list = base.filter(b => who === 'All' || b.estimator === who).sort(sort);
  const tot = list.reduce((s, b) => s + (bAmt(b) || 0), 0), wk = list.filter(b => { const d = daysUntil(b.due); return d != null && d >= 0 && d <= 7; }).length, late = list.filter(b => { const d = daysUntil(b.due); return d != null && d < 0; }).length; const n = sNums(bids);
  const kp = mode === 'sub' ? `${kpi(list.length, 'Submitted, waiting')}${kpi(kmoney(tot), 'Out for decision')}${kpi(kmoney(list.reduce((s, b) => s + (bAmt(b) || 0) * bOdds(b), 0)), 'Weighted · Likely 70%, 50/50 50%, else 30%')}${kpi(n.winRate == null ? '–' : Math.round(n.winRate * 100) + '%', 'Win rate ($) · ' + n.won + 'W / ' + n.lost + 'L')}`
    : `${kpi(list.length, 'Bids')}${kpi(kmoney(tot), 'Priced so far · ' + list.filter(bAmt).length + ' with an amount')}${kpi(wk, 'Due in 7 days', wk ? 'warn' : '')}${kpi(late, 'Past due date', late ? 'bad' : '')}`;
  return staleNote(bj) + html + `<div class="kpis">${kp}</div><div class="muted">Board updated ${esc(when(bj.updatedAt))}</div>` + (cur.tab==='sales'&&window.CCUI?.salesCards68 ? CCUI.salesLanes68(list,b=>'bid_'+b.id,b=>sBidCard(b,chatFor(b),'',mode),'No bids here.') : lanes(list.map(b => ({k: 'bid_' + b.id, h: sBidCard(b, chatFor(b), '', mode)})), 'No bids here.')); }
V.sales_due = () => sList(bPend, 'pend', (a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
V.sales_submitted = () => sList(bSub, 'sub', (a, b) => String((b.proposal && b.proposal.date) || b.due || '').localeCompare(String((a.proposal && a.proposal.date) || a.due || '')));
V.sales_hold = () => sList(b => bOpen(b) && b.section === 'on_hold', 'pend', (a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
V.sales_crm = async () => { await loadSunk(); const all = docsOf(await dbLoad('proposal', 'crm', 5)); const p = all.filter(c => c.status === 'pending'), r = all.filter(c => c.status !== 'pending').sort((a, b) => String(b.decided_at || b.created_at || '').localeCompare(String(a.decided_at || a.created_at || '')));
  BADGE.sales_crm = p.length;
  return `<h2>Waiting on you<small>${p.length}</small></h2>` + lanes(p.map(c => ({k: 'crm_' + c.id, h: crmCard(c)})), 'Nothing waiting.') + `<h2>History</h2>` + r.slice(0, 80).map(c => `<div class="card"><div class="row"><div class="t">${esc(c.title || c.id)}</div><span class="pill ${c.status === 'done' ? 'g' : /fail/.test(c.status) ? 'r' : ''}">${esc(c.status)}</span></div><div class="s">${esc(c.kind || '')} · ${esc(c.estimator || '')} · ${esc(String(c.decided_at || '').slice(0, 10))}</div>${c.result ? `<div class="p muted">${esc(String(c.result).slice(0, 240))}</div>` : ''}</div>`).join(''); };
V.sales_jobs = async () => { const jobs = docsOf(await dbLoad('proposal', 'jobs', 30)); const q = store.get('sjq', 'open'); const list = jobs.filter(j => q === 'all' || !j.closed).sort((a, b) => String(b.number || '').localeCompare(String(a.number || '')));
  return `<div class="seg"><button class="${q === 'open' ? 'on' : ''}" onclick="OMNI.set('sjq','open')">Open</button><button class="${q === 'all' ? 'on' : ''}" onclick="OMNI.set('sjq','all')">All</button></div><div class="muted">${list.length} jobs</div>` + list.map(j => `<div class="card"><div class="row"><div class="t">${esc(j.number || '')} ${esc(j.title || '')}</div>${j.closed ? '<span class="pill">Closed</span>' : ''}</div><div class="s">${j.last_filed ? 'Last filed ' + esc(String(j.last_filed).slice(0, 10)) : ''}</div>${j.note ? `<div class="p muted">${esc(j.note)}</div>` : ''}${j.sp_url ? `<div class="acts"><a class="btn" href="${esc(j.sp_url)}" target="_blank" rel="noopener">Folder</a></div>` : ''}</div>`).join(''); };
V.sales_filing = async () => { const rows = docsOf(await dbLoad('proposal', 'filing', 15)).sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || ''))).slice(0, 150);
  return `<div class="muted">Newest ${rows.length} filing log lines</div>` + rows.map(f => { const bad = /needs_review|needs_folder|failed/.test(f.status || ''); const more = Object.keys(f).filter(k => typeof f[k] !== 'object' && !/^_|^id$|^ts$|^status$|^subject$|^title$/.test(k) && f[k] !== '').slice(0, 5);
    return `<div class="card ${bad ? 'flag' : ''}"><div class="row"><div class="t">${esc(f.subject || f.title || f.id)}</div><span class="pill ${bad ? 'y' : ''}">${esc(f.status || '')}</span></div><div class="s">${esc(dts(f.ts))}</div>${more.map(k => `<div class="s"><span class="muted">${esc(k.replace(/_/g, ' '))}:</span> ${esc(String(f[k]).slice(0, 160))}</div>`).join('')}
    ${bad ? `<div class="acts"><button class="btn" data-x="ask" data-ref="sb" data-title="Bid board fix" data-proj="Proposal Engine" data-q="${esc("Fix the filing log item '" + (f.subject || f.title || f.id) + "' (" + f.status + '): ' + (f.note || f.reason || ''))}">Have Claude fix it ➜</button></div>` : ''}</div>`; }).join(''); };
const btxt = id => ((document.querySelector(`[data-bt="${CSS.escape(id)}"]`) || {}).value || '').trim();
const bidById = async id => docsOf(await L.bids()).find(x => x.id === id);
X.bchat = async d => { const bid = await bidById(d.id); if (!bid) return; const txt = btxt(d.id);
  if (d.chat) { if (!txt) return toast('Type the instruction first'); await qAdd('reply', 'bid_' + d.id, bName(bid), txt, {chat: d.chat, proj: 'Proposal Engine'}); }
  else await qAdd('newchat', 'bid_' + d.id, bName(bid), (txt || 'Pick up this bid.') + ` Bid folder: ${bName(bid)} (${bid.sp_url || ''}); estimator ${bid.estimator}; GC ${bid.gc}; due ${bid.due || '?'}. Name the chat exactly the SharePoint bid folder name. Use omni-bid-chat.`, {proj: 'Proposal Engine'});
  return 'handled'; };
X.bsold = async (d, b) => { const bid = await bidById(d.id); if (!bid) return; if (!armed(b, 'sold' + d.id, 'Tap again: SOLD → BuildOps')) return; const name = bName(bid);
  await dbUpdate('proposal', 'bids', d.id, {soldAt: new Date().toISOString(), crm: Object.assign({}, bid.crm || {}, {milestone: 'Won'})}); delete mem.bids;
  await qAdd('buildops', 'sold_' + d.id, 'SOLD: ' + name, `Tom marked this bid SOLD on the Command Center (counts as his greenlight for the BuildOps writes): ${name}. Estimator ${bid.estimator || '?'}, GC/customer ${bid.gc || '?'}, city ${bid.city || '?'}, proposal ${(bid.proposal && bid.proposal.number) || ''} ${bAmt(bid) ? m$(bAmt(bid)) : ''} dated ${(bid.proposal && bid.proposal.date) || '?'}. SharePoint folder: ${bid.sp_url || 'find it in Bidding Jobs'}.
Run the omni-buildops-setup skill end to end: customer, property, project/job in BuildOps from the signed proposal/contract (ask Tom for the signed copy if it isn't in the folder or Outlook), BuildOps Files, SharePoint job folder + filing, mark the CRM opportunity Won, then the admin steps the skill lists. Log every BuildOps write. Ask Tom first before deleting anything or sending anything to the customer. Reply with the job/project number and what's left for Tom.`, {proj: 'Proposal Engine'});
  toast('Marked sold, Claude is setting it up in BuildOps'); render(); };
X.blost = async d => { SB.lost = d.id; render(); };
X.blostx = async () => { SB.lost = null; render(); };
X.blostsave = async d => { const bid = await bidById(d.id); if (!bid) return; const reason = (document.getElementById('lr_' + d.id) || {}).value || '', note = ((document.getElementById('ln_' + d.id) || {}).value || '').trim(); if (!reason) return toast('Pick why it was lost first'); const name = bName(bid);
  await dbUpdate('proposal', 'bids', d.id, {lostAt: new Date().toISOString(), lostReason: reason, lostNote: note, crm: Object.assign({}, bid.crm || {}, {milestone: 'Lost', lostReason: reason})}); delete mem.bids;
  await qAdd('buildops', 'lost_' + d.id, 'LOST: ' + name, `Tom marked ${name} LOST on the Command Center. Reason: ${reason}${note ? ' — ' + note : ''}. Estimator ${bid.estimator || '?'}, GC ${bid.gc || '?'}, proposal ${(bid.proposal && bid.proposal.number) || ''} ${bAmt(bid) ? m$(bAmt(bid)) : ''}. Do the CRM file: set the BuildOps CRM opportunity to Lost with this reason (omni-bid-board-cards lost-lead steps), file the bid folder to Didn't Get / closeout per the filing rules, move the Outlook job folder, and note it on the bid board. Log every BuildOps write.`, {proj: 'Proposal Engine'});
  SB.lost = null; toast('Marked lost, Claude is filing it in the CRM'); render(); };
X.bfollow = async d => { const bid = await bidById(d.id); if (!bid) return; await qAdd('email', 'fu_' + d.id, 'Follow up ' + bName(bid), `Draft a short follow-up email from Tom to the GC/customer on proposal ${(bid.proposal && bid.proposal.number) || ''} (${m$(bAmt(bid))}, sent ${(bid.proposal && bid.proposal.date) || '?'}) for ${bName(bid)}, GC ${bid.gc}. Find the right contact from the bid's Outlook folder. Tom's voice (tom-live-voice). Save as an Outlook DRAFT only — Tom sends it. Log the follow-up on the bid board.`, {proj: 'Proposal Engine'}); return 'handled'; };
X.crm = async d => { const p = {status: d.a, decided_at: new Date().toISOString(), decided_by: 'Tom', updated_at: new Date().toISOString()}; await dbUpdate('proposal', 'crm', d.id, p); toast(d.a === 'approved' ? 'Approved, the builder enters it on its next run' : 'Skipped'); render(); };

/* Follow-ups board (same rules as the desktop add-on: skip, snooze, next date, won, lost, relationship note) */
const FU = {lost: null};
const FSTEP = {'3': '3-day', '7': '7-day', '14': '14-day', pick: 'your pick', lost: 'relationship note'};
const fAdd = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const fDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const fLive = d => !/^(won|lost_done|replied|closed|done)$/.test(d.status || '');
function fDue(d) { const t = typeof arguments[1] === 'string' ? arguments[1] : todayYMD(); if (!fLive(d)) return false; if (d.snooze_until && d.snooze_until > t) return false; if (d.status === 'lost_note' || d.status === 'ask_next' || d.status === 'due') return true; return !!d.next_date && d.next_date <= t && d.status !== 'lost'; }
function fuLists(docs, est) { const t=todayYMD(), due=d=>fDue(d,t); const all = docs.filter(d => est === 'All' || String(d.estimator || '') === est);
  return {all, due: all.filter(due).sort((a, b) => String(a.next_date || '').localeCompare(String(b.next_date || ''))), up: all.filter(d => fLive(d) && !due(d) && d.status !== 'lost').sort((a, b) => String(a.next_date || '9').localeCompare(String(b.next_date || '9'))), done: all.filter(d => !fLive(d)).sort((a, b) => String(b._at || '').localeCompare(String(a._at || ''))).slice(0, 25)}; }
function fuCard(d, est) { const t = todayYMD(), note = d.status === 'lost_note', dr = note ? (d.relationship || {}) : (d.draft || {}), body = dr.body || '';
  const wait = d.last_touch && d.last_touch.date ? fDiff(d.last_touch.date.slice(0, 10), t) : d.sent_date ? fDiff(d.sent_date.slice(0, 10), t) : null;
  const lbl = note ? 'Relationship note (lost)' : d.status === 'ask_next' ? 'Pick the next date' : FSTEP[String(d.step)] || String(d.step || ''); const askNext = d.status === 'ask_next' || String(d.step) === '14' || String(d.step) === 'pick';
  return `<div class="card ${d.next_date && d.next_date < t ? 'bad' : 'flag'}"><div class="row"><div><div class="t">${d.job_no ? '#' + esc(d.job_no) + ' ' : ''}${esc(d.job || d.id)}</div><div class="s">${esc((d.contact && d.contact.name) || 'no contact found')}${d.company ? ' · ' + esc(d.company) : ''}${est === 'All' ? ' · ' + esc(d.estimator || '') : ''}</div></div><span class="pill y">${esc(lbl)}</span></div>
  <div class="s">Bid ${m$(d.amount)} · sent ${esc(dayS(d.sent_date) || '–')} · last touch ${esc(dayS(d.last_touch && d.last_touch.date) || '–')}${d.last_touch && d.last_touch.by ? ' (' + esc(d.last_touch.by) + ')' : ''} · <b>${wait == null ? '–' : wait} days waiting</b> · next ${note ? 'now' : esc(dayS(d.next_date) || '–')}</div>
  ${d.context ? `<div class="p muted">${esc(d.context)}</div>` : ''}${body ? `<div class="p quote">${esc(body)}</div>` : d.status === 'due' ? '<div class="s">Draft lands on the next 12:45 PM follow-ups run.</div>' : ''}${dr.thread_note ? `<div class="s">${esc(dr.thread_note)}</div>` : ''}
  <div class="acts">${dr.web_link && dr.state !== 'sent' ? `<a class="btn pri" href="${esc(dr.web_link)}" target="_blank" rel="noopener">Open draft in Outlook</a>` : ''}${body ? `<button class="btn" data-x="fucopy" data-id="${esc(d.id)}">Copy</button>` : ''}${d.contact && d.contact.email ? `<a class="btn" href="mailto:${esc(d.contact.email)}">Email</a>` : ''}
  ${note ? `<button class="btn" data-x="fu" data-a="notedone" data-id="${esc(d.id)}">Done</button>` : `<button class="btn" data-x="fu" data-a="skip" data-id="${esc(d.id)}">Skip</button><button class="btn" data-x="fu" data-a="snooze" data-id="${esc(d.id)}">Snooze 1 week</button><button class="btn pri" data-x="fu" data-a="won" data-id="${esc(d.id)}">Won</button><button class="btn no" data-x="fu" data-a="lost" data-id="${esc(d.id)}">Lost</button>`}</div>
  ${FU.lost === d.id ? `<div class="form"><label>Why lost<select id="fulr_${esc(d.id)}"><option value="">Pick one…</option>${['Chose Competitor', 'Chose Competing GC', 'Bid To High', 'Budgeting', 'Customer Cancelled Project', "GC Didn't Bid", 'Other'].map(r => `<option>${r}</option>`).join('')}</select></label><label>Who got it, their number, notes<input id="fuln_${esc(d.id)}"></label></div><div class="acts"><button class="btn no" data-x="fu" data-a="lostsave" data-id="${esc(d.id)}">Save lost</button><button class="btn" data-x="fu" data-a="lostx">Cancel</button></div>` : ''}
  ${!note && askNext ? `<div class="acts"><span class="muted">Next follow-up:</span>${[['+1 wk', 7], ['+2 wk', 14], ['+1 mo', 30], ['+2 mo', 60]].map(x => `<button class="btn" data-x="fu" data-a="pickq" data-n="${x[1]}" data-id="${esc(d.id)}">${x[0]}</button>`).join('')}<input type="date" data-fupk="${esc(d.id)}" min="${t}" style="max-width:150px"><button class="btn pri" data-x="fu" data-a="pick" data-id="${esc(d.id)}">Set date</button></div>` : ''}</div>`; }
function followupHistoryRow68(d, est, t=todayYMD()) { return `<div class="card"><div class="row"><div><div class="t">${d.job_no ? '#' + esc(d.job_no) + ' ' : ''}${esc(d.job || d.id)}</div><div class="s">${esc((d.contact && d.contact.name) || '')}${d.company ? ' · ' + esc(d.company) : ''}${est === 'All' ? ' · ' + esc(d.estimator || '') : ''}</div></div><div class="center"><div class="amt">${m$(d.amount)}</div><div class="s">${esc(FSTEP[String(d.step)] || d.status || '')}</div></div></div><div class="s">Sent ${esc(dayS(d.sent_date) || '–')} · last touch ${esc(dayS(d.last_touch && d.last_touch.date) || '–')} · next ${d.snooze_until && d.snooze_until > t ? 'snoozed to ' + esc(dayS(d.snooze_until)) : esc(dayS(d.next_date) || '–')}</div><div class="acts"><button class="btn pri" data-x="fu" data-a="won" data-id="${esc(d.id)}">Won</button><button class="btn no" data-x="fu" data-a="lost" data-id="${esc(d.id)}">Lost</button></div></div>`; }
V.sales_followups = async () => { const j = await L.followups(); const docs = docsOf(j); const est = store.get('fuWho', 'Tom'); const Lf = fuLists(docs, est), t = todayYMD(); const run = (j.docs || {})._run;
  const out = Lf.all.filter(d => fLive(d) && d.status !== 'lost_note').reduce((s, d) => s + (+d.amount || 0), 0); BADGE.sales_followups = fuLists(docs, 'Tom').due.length;
  const row = d => followupHistoryRow68(d, est, t);
  return staleNote(j) + `<div class="seg">${['Tom', 'Lucas', 'All'].map(p => `<button class="${p === est ? 'on' : ''}" onclick="OMNI.set('fuWho','${p}')">${p}</button>`).join('')}</div>
  <div class="kpis">${kpi(Lf.due.length, 'Need you today · ' + Lf.due.filter(d => d.status === 'ask_next').length + ' waiting on a next date', Lf.due.length ? 'warn' : '')}${kpi(Lf.up.length, 'Waiting on the customer')}${kpi(kmoney(out), 'Bid dollars waiting')}${kpi(esc(run && run.at ? dayS(run.at) : when(j.updatedAt)), 'Last run · 12:45 PM weekdays')}</div>
  <h2>Needs you<small>${Lf.due.length}</small></h2>${Lf.due.map(d => fuCard(d, est)).join('') || '<div class="empty">No follow-ups due. The 12:45 PM run adds anything that comes due.</div>'}
  <h2>Coming up<small>${Lf.up.length}</small></h2>${Lf.up.map(row).join('') || '<div class="empty">Nothing waiting.</div>'}${Lf.done.length ? `<details class="handled"><summary>Closed out (last ${Lf.done.length})</summary>${Lf.done.map(d => row(Object.assign({}, d, {step: d.status}))).join('')}</details>` : ''}`; };
const fuSave = async (id, p, msg) => { p._by = 'Tom'; p.updated_at = new Date().toISOString(); await dbUpdate('proposal', 'followups', id, p); delete mem.followups; if (msg) toast(msg); render(); };
X.fucopy = async d => { const x = docsOf(await L.followups()).find(v => v.id === d.id) || {}; const t = ((x.status === 'lost_note' ? x.relationship : x.draft) || {}).body || ''; try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (_) { toast("Copy didn't work: select the text and copy it"); } };
X.fu = async (ds, b) => { const a = ds.a, id = ds.id; if (a === 'lostx') { FU.lost = null; return render(); } if (a === 'lost') { FU.lost = id; return render(); }
  const d = docsOf(await L.followups()).find(x => x.id === id); if (!d) return; const sent = (d.sent_date || '').slice(0, 10);
  if (a === 'skip') { const s = String(d.step || ''); const n = s === '3' && sent ? {step: '7', next_date: noWeekend(fAdd(sent, 7)), status: 'waiting'} : s === '7' && sent ? {step: '14', next_date: noWeekend(fAdd(sent, 14)), status: 'waiting'} : {status: 'ask_next', next_date: todayYMD()};
    return fuSave(id, Object.assign({}, n, {skipped_steps: (d.skipped_steps || []).concat(s), draft: Object.assign({}, d.draft || {}, {state: 'skipped'})}), n.status === 'ask_next' ? 'Skipped. Pick the next date for this job.' : 'Skipped. Next one ' + dayS(n.next_date)); }
  if (a === 'snooze') { const s = noWeekend(fAdd(todayYMD(), 7)); return fuSave(id, {snooze_until: s, next_date: s, status: 'snoozed'}, 'Snoozed to ' + dayS(s)); }
  if (a === 'pickq' || a === 'pick') { let dt = a === 'pickq' ? fAdd(todayYMD(), +ds.n) : (document.querySelector(`[data-fupk="${CSS.escape(id)}"]`) || {}).value; if (!dt) return toast('Pick a date first'); dt = noWeekend(dt);
    return fuSave(id, {step: 'pick', custom_next: dt, next_date: dt, status: 'waiting', snooze_until: '', picks: (d.picks || []).concat({date: dt, at: new Date().toISOString()})}, 'Next follow-up ' + dayS(dt) + '. It asks again after that one.'); }
  if (a === 'notedone') return fuSave(id, {status: 'lost_done', relationship: Object.assign({}, d.relationship || {}, {state: 'done'})}, 'Done');
  if (a === 'won') { if (!armed(b, 'fuwon' + id, 'Tap again: WON')) return; if (!confirm('Confirm this bid is Won? This updates the bid and CRM and queues the BuildOps setup request.')) return;
    if (d.bid_id) { const bid = await bidById(d.bid_id) || {}; await dbUpdate('proposal', 'bids', d.bid_id, {soldAt: new Date().toISOString(), crm: Object.assign({}, bid.crm || {}, {milestone: 'Won'})}); delete mem.bids; }
    await qAdd('buildops', 'sold_' + (d.bid_id || id), 'SOLD: ' + (d.job || id), `Tom marked this ${d.bid_id ? 'bid' : 'BuildOps quote #' + (d.quote_no || '')} WON on the Follow-ups board (counts as the greenlight for the BuildOps writes): ${d.job || id}${d.job_no ? ' (#' + d.job_no + ')' : ''}. Estimator ${d.estimator || '?'}, contact ${(d.contact && d.contact.name) || '?'} ${(d.contact && d.contact.email) || ''}, ${d.company || ''}, amount ${m$(d.amount)}, sent ${d.sent_date || '?'}.
Run the omni-buildops-setup skill end to end (customer, property, project/job from the signed proposal or contract; ask for the signed copy if it isn't in the folder or Outlook), mark the CRM opportunity${d.quote_no ? ' / quote' : ''} Won, then the admin steps the skill lists. Leave the follow-up draft in Outlook alone (the owner deletes it). Log every BuildOps write. Ask first before deleting anything or sending anything to the customer. Reply with the job/project number and what's left.`, {proj: 'Proposal Engine'});
    return fuSave(id, {status: 'won', won_at: new Date().toISOString()}); }
  if (a === 'lostsave') { const reason = (document.getElementById('fulr_' + id) || {}).value || '', note = ((document.getElementById('fuln_' + id) || {}).value || '').trim(); if (!reason) return toast('Pick why it was lost first'); if (!confirm('Confirm this bid is Lost? This updates the bid and CRM and queues the closeout request.')) return;
    if (d.bid_id) { const bid = await bidById(d.bid_id) || {}; await dbUpdate('proposal', 'bids', d.bid_id, {lostAt: new Date().toISOString(), lostReason: reason, lostNote: note, crm: Object.assign({}, bid.crm || {}, {milestone: 'Lost', lostReason: reason})}); delete mem.bids; }
    await qAdd('buildops', 'lost_' + (d.bid_id || id), 'LOST: ' + (d.job || id), `Tom marked ${d.job || id}${d.job_no ? ' (#' + d.job_no + ')' : ''} LOST on the Follow-ups board. Reason: ${reason}${note ? ' — ' + note : ''}. Estimator ${d.estimator || '?'}, contact ${(d.contact && d.contact.name) || '?'}, amount ${m$(d.amount)}, sent ${d.sent_date || '?'}. Run omni-close-lost-bid: Closed Lost in BuildOps with this reason, delete the leftover follow-up activities, clear calendar/To Do, record who won. Leave the follow-up draft in Outlook alone. The relationship note is drafted by the next 12:50 PM Bid Board run (omni-bid-board-builder Step 4c); don't draft it here.`, {proj: 'Proposal Engine'});
    FU.lost = null; return fuSave(id, {status: 'lost', lost: {reason, note, at: new Date().toISOString()}, relationship: {state: 'pending'}}, 'Marked lost. Relationship note comes on the next 12:45 PM run.'); } };

/* ================= FINANCE =================
   The phone has no QuickBooks connector. Cash, A/R and A/P come from the 5 AM QuickBooks report emails (aging summaries + balance sheet),
   P&L from boards/finance/pl_class.json, cash and drafts from Alvina's AP APPROVAL REPORT. Nothing here writes to QuickBooks. */
const fChase = (c) => `Draft a collection email from Tom to ${c.name} for their open QuickBooks invoices: ${m$(c.over60)} over 60 days of ${m$(c.total)} owed (QuickBooks A/R aging summary). Pull the invoice numbers from QuickBooks A/R aging detail for this customer. Find the right AP contact (BuildOps customer, past Outlook threads). Tom's voice (tom-live-voice). Save it as an Outlook DRAFT only — do not send; Tom sends it. Reply here with the draft text and who it's addressed to.`;
function arCard(c) { const k = 'ar_' + c.name;
  return `<div class="card ${c.over60 > 0 ? 'flag' : ''}"><div class="row"><div class="t">${esc(c.name)}</div><div class="amt">${m$(c.total)}</div></div>${c.pastDue > 0 || c.over60 > 0 ? `<div class="s">${c.pastDue > 0 ? m$(c.pastDue) + ' past due' : ''}${c.over60 > 0 ? (c.pastDue > 0 ? ' · ' : '') + m$(c.over60) + ' over 60 days' : ''}</div>` : ''}
  <div class="acts">${c.total > 0 ? `<button class="btn ${c.over60 > 0 ? 'pri' : ''}" data-x="fchase" data-c="${esc(c.name)}">Draft the chase email ➜</button><button class="btn" data-x="asknow" data-title="${esc('A/R: ' + c.name)}" data-q="${esc('Which ' + c.name + ' invoices are open in QuickBooks, their due dates and days late, and the last email about payment from them?')}">Ask Claude now</button><button class="btn" data-x="todo" data-t="${esc('Chase ' + c.name + ' — ' + m$(c.over60 > 0 ? c.over60 : c.total) + (c.over60 > 0 ? ' over 60 days' : ' open'))}">To Do</button>` : `<button class="btn" data-x="todo" data-t="${esc('Apply ' + c.name + ' unapplied payment/credit ' + m$(c.total) + ' in QuickBooks')}">To Do: apply it</button>`}${sinkBtn(k)}</div></div>`; }
X.fchase = async d => { const q = await L.qbo(); const c = ((q.ar || {}).customers || []).find(x => x.name === d.c); if (!c) return; await qAdd('email', 'fin_ar_' + c.name, 'Chase ' + c.name, fChase(c), {proj: 'Org Instructions'}); toast('Queued, Claude drafts it in Outlook for you to send'); return 'handled'; };

/* QUICKBOOKS DUE-DATE FEED, NO CLAUDE (ORG-034, Tom 11/29 "make it a script not a task"): QuickBooks emails two more daily reports
   ("CC A/R Aging Detail", "CC A/P Aging Detail", 5 AM, Excel) to tcm@; the phone parses them like the aging summaries and builds the same
   feed shape as tools/qbo_feed.py. Falls back to SharePoint boards/finance/qbo/feed.json (last hand pull). */
function detailRows(rows) {
  const hi = rows.findIndex(r => r.some(c => /^due date$/i.test(String(c).trim())) && r.some(c => /^open balance$/i.test(String(c).trim())));
  if (hi < 0) return null; const h = rows[hi].map(c => String(c).trim().toLowerCase());
  const ci = re => h.findIndex(c => re.test(c)); const iDue = ci(/^due date$/), iOpen = ci(/^open balance$/), iNum = ci(/^num$|^no\.?$/), iDate = ci(/^date$/), iName = ci(/^(customer|vendor|name|customer full name|vendor display name)$/);
  const d = v => { const m = String(v || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (!m) return null; const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${String(m[1]).padStart(2, '0')}-${String(m[2]).padStart(2, '0')}`; };
  return rows.slice(hi + 1).map(r => ({due: d(r[iDue]), open: qnum(r[iOpen]), name: iName >= 0 ? String(r[iName] || '').trim() : '', num: iNum >= 0 ? String(r[iNum] || '') : '', date: iDate >= 0 ? d(r[iDate]) : ''})).filter(x => x.due && x.open != null && Math.abs(x.open) > .004);
}
function feedSide(items, key) { const t = todayYMD(), td = new Date(t + 'T12:00:00');
  const B = days => days <= 0 ? 'Current' : days <= 30 ? '1-30' : days <= 60 ? '31-60' : days <= 90 ? '61-90' : '91+';
  const wk = s => { const x = new Date(s + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x.toISOString()); };
  const rows = items.map(x => { const late = Math.round((td - new Date(x.due + 'T12:00:00')) / 864e5); return {[key]: x.name, num: x.num, date: x.date, due: x.due, open: Math.round(x.open * 100) / 100, late: Math.max(late, 0), b: B(late)}; }).sort((a, b) => a.due.localeCompare(b.due));
  const buckets = {Current: 0, '1-30': 0, '31-60': 0, '61-90': 0, '91+': 0}; rows.forEach(r => buckets[r.b] += r.open);
  const weeks = {}; rows.filter(r => r.b === 'Current').forEach(r => { const w = wk(r.due); weeks[w] = weeks[w] || {week: w, amt: 0, n: 0}; weeks[w].amt += r.open; weeks[w].n++; });
  const by = {}; rows.filter(r => r.b !== 'Current').forEach(r => { const n = r[key]; by[n] = by[n] || {name: n, amt: 0, n: 0, maxLate: 0}; by[n].amt += r.open; by[n].n++; by[n].maxLate = Math.max(by[n].maxLate, r.late); });
  const pastDue = Object.keys(buckets).filter(k => k !== 'Current').reduce((s, k) => s + buckets[k], 0);
  return {total: rows.reduce((s, r) => s + r.open, 0), buckets, pastDue, pastDueCount: rows.filter(r => r.b !== 'Current').length, dueByWeek: Object.values(weeks).sort((a, b) => a.week.localeCompare(b.week)), pastDueBy: Object.values(by).sort((a, b) => b.amt - a.amt), [key === 'c' ? 'invoices' : 'bills']: rows}; }
async function qfeedFromMail() { if (DEMO) throw new Error('demo');
  const since = new Date(Date.now() - 4 * 864e5).toISOString();
  const r = await g(`/me/messages?$filter=receivedDateTime ge ${since} and from/emailAddress/address eq 'quickbooks@notification.intuit.com'&$orderby=receivedDateTime desc&$top=40&$select=subject,receivedDateTime,hasAttachments`);
  const load = async subj => { const m = (r.value || []).find(x => (x.subject || '').trim().toLowerCase() === subj.toLowerCase() && x.hasAttachments); if (!m) return null;
    const a = await g(`/me/messages/${m.id}/attachments?$select=id,name`); const f = (a.value || []).find(x => /\.xlsx$/i.test(x.name)); if (!f) return null;
    const wb = await readXlsx(await (await g(`/me/messages/${m.id}/attachments/${f.id}/$value`, {raw: true})).arrayBuffer()); return {at: m.receivedDateTime, rows: detailRows(Object.values(wb)[0] || [])}; };
  const [ar, ap] = await Promise.all([load('CC A/R Aging Detail'), load('CC A/P Aging Detail')]);
  if (!ar || !ar.rows) throw new Error('no detail emails yet');
  const out = {asOf: ar.at, source: 'QuickBooks 5 AM detail report emails (CC A/R Aging Detail, CC A/P Aging Detail); no Claude', ar: feedSide(ar.rows, 'c')};
  if (ap && ap.rows) out.ap = feedSide(ap.rows, 'v'); return out; }
L.qfeed = () => data('qfeed', async () => { try { return await qfeedFromMail(); } catch (e) { const j = await spJSON(board('finance/qbo/feed.json')); j.source = (j.source || '') + ' [hand pull; ' + e.message + ']'; return j; } }, 30);
const plSum = (p, sec, c) => p.rows.filter(r => r.section === sec).reduce((t, r) => t + ((r.amounts || {})[c] || 0), 0);
V.finance_act = async () => { const [q, pl, plan] = await Promise.all([L.qbo().catch(() => null), L.pl().catch(() => null), L.plan().catch(() => null), loadSunk()]); const it = [], t = todayYMD();
  if (!q) it.push({k: 'qbmissing', h: `<div class="card flag"><div class="t">Waiting on the QuickBooks report emails</div><div class="s">Cash, A/R and A/P come from the 5 AM QuickBooks emails (CC A/R Aging Summary, CC A/P Aging Summary, CC Balance Sheet).</div></div>`});
  const ar = (q && q.ar) || {}, ap = (q && q.ap) || {};
  (ar.customers || []).filter(c => c.total > 0 && c.over60 > 0).sort((a, b) => b.over60 - a.over60).slice(0, 12).forEach(c => it.push({k: 'ar_' + c.name, h: `<div class="card flag"><div class="t">Chase ${esc(c.name)} — ${m$(c.over60)} over 60 days</div><div class="s">Owes ${m$(c.total)}</div><div class="acts"><button class="btn pri" data-x="fchase" data-c="${esc(c.name)}">Draft the chase email ➜</button><button class="btn" data-x="todo" data-t="${esc('Chase ' + c.name + ' — ' + m$(c.over60) + ' over 60 days')}">To Do</button>${sinkBtn('ar_' + c.name)}</div></div>`}));
  (ar.customers || []).filter(c => c.total < -1000).forEach(c => it.push({k: 'cr_' + c.name, h: `<div class="card"><div class="t">Apply ${esc(c.name)}'s unapplied payment/credit (${m$(c.total)})</div><div class="s">It's sitting in A/R unmatched, so their invoices still look unpaid. Apply it in QuickBooks (Receive payment → match the invoice).</div><div class="acts"><button class="btn" data-x="todo" data-t="${esc('Apply ' + c.name + ' unapplied payment ' + m$(c.total) + ' in QuickBooks')}">To Do</button>${sinkBtn('cr_' + c.name)}</div></div>`}));
  (ap.vendors || []).filter(v => v.over30 > 0).sort((a, b) => b.over30 - a.over30).slice(0, 8).forEach(v => it.push({k: 'apv_' + v.name, h: `<div class="card"><div class="t">Overdue bills: ${esc(v.name)} ${m$(v.over30)}</div><div class="s">Over 30 days · owes ${m$(v.total)} in all</div><div class="acts"><button class="btn" data-x="todo" data-t="${esc('Pay ' + v.name + ' ' + m$(v.over30) + ' (over 30 days)')}">To Do</button>${sinkBtn('apv_' + v.name)}</div></div>`}));
  if (ar.total && ar.over60 / ar.total > .1) it.push({k: 'trip_ar60', h: `<div class="card flag"><div class="t">AR over 60 days is ${p0(ar.over60 / ar.total)} of AR (plan: under 10%)</div><div class="s">${m$(ar.over60)} ÷ ${m$(ar.total)} = ${p0(ar.over60 / ar.total)} · owner Alvina / Joyce</div><div class="acts"><button class="btn" data-x="todo" data-t="Get AR over 60 days under 10% (now ${p0(ar.over60 / ar.total)})">To Do</button>${sinkBtn('trip_ar60')}</div></div>`});
  let revM = null, revLM = null, pace = null; const dom = +t.slice(8, 10), dim = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
  if (pl && pl.periods && pl.periods.mtd && pl.periods.lm) { revM = plSum(pl.periods.mtd, 'Income', 'Total'); revLM = plSum(pl.periods.lm, 'Income', 'Total'); pace = revM / dom * dim;
    if (revLM && pace / revLM < .85) it.push({k: 'trip_rev_' + t.slice(0, 7), h: `<div class="card flag"><div class="t">This month is pacing ${p0(pace / revLM)} of last month</div><div class="s">${m$(revM)} in ${dom} days → ${m$(pace)} pace vs ${m$(revLM)} last month (P&L by class, ${esc(pl.periods.mtd.dateRange || '')}). Plan tripwire: under 85% two months running → weekly backlog + bid review.</div><div class="acts">${sinkBtn('trip_rev_' + t.slice(0, 7))}</div></div>`}); }
  if (plan && plan.getReady) plan.getReady.filter(gr => /tom/i.test(gr[1])).forEach(gr => { const k = 'ready_' + gr[0].slice(0, 40), late = gr[2] < t; it.push({k, h: `<div class="card ${late ? 'flag' : ''}"><div class="t">2027 get-ready: ${esc(gr[0])}</div><div class="s">${esc(gr[1])} · due ${esc(gr[2])}${late ? ' · LATE' : ''} · from the 2027 Business Plan</div><div class="acts"><button class="btn" data-x="todo" data-t="${esc('2027 plan: ' + gr[0])}" data-due="${esc(gr[2])}">To Do</button>${sinkBtn(k)}</div></div>`}); });
  BADGE.finance_act = it.filter(x => !isSunk(x.k)).length; const bc = await bankCash(q); const [liveAR,sharedReport] = await Promise.all([arTotal1204(),arSource().catch(()=>null)]); const cash=sharedReport?.cash;
  return `<div class="muted">${q ? 'QuickBooks ' + esc(q.asOfText || '') + ' · emailed ' + esc(dts(q.asOf)) : ''}</div><div class="kpis">${kpi(kmoney(bc.v), bc.l)}${arTiles1204(liveAR)}${kpi(kmoney(ap.total), 'A/P we owe · ' + kmoney(pdOf(ap)) + ' past due', pdOf(ap) > 0 ? 'warn' : '')}
  ${kpi(kmoney(revM), 'Revenue this month · pace ' + kmoney(pace))}${kpi(kmoney(revLM), 'Last month')}</div>${arDetails1204(liveAR)}${cash?'<button class="card" data-x="go" data-tab="finance" data-s="cf"><b>'+esc(exactMoney1204(cash.remaining))+'</b> left after '+esc(dayS(cash.through))+' ? '+esc(cashPayroll1204(cash).label)+'</button>':''}<h2>Needs you</h2>` + lanes(it, 'Nothing needs you in Finance right now.'); };
const pdOf = o => o.pastDue != null ? o.pastDue : Object.keys(o.buckets || {}).filter(k => !/current/i.test(k)).reduce((t, k) => t + o.buckets[k], 0);
const wkLbl = w => { const d = new Date(w + 'T12:00:00'); return 'Week of ' + (d.getMonth() + 1) + '/' + d.getDate(); };
const feedAge = f => f ? 'due dates from QuickBooks ' + esc(dts(f.asOf)) : '';
const dueTables = (o, who, label) => !o ? '' : `<h2>${label} by due week<small>not yet due</small></h2>` + tbl(['Week', 'Amount', '#'], (o.dueByWeek || []).slice(0, 8).map(w => [wkLbl(w.week), m$(w.amt), w.n]))
  + `<h2>Past due by ${who}<small>${o.pastDueCount} · ${kmoney(o.pastDue)}</small></h2>` + tbl([who === 'customer' ? 'Customer / job' : 'Vendor', 'Past due', '#', 'Oldest'], (o.pastDueBy || []).slice(0, 40).map(c => [esc(c.name), m$(c.amt), c.n, c.maxLate + ' days late']));
const fAging = o => o.buckets ? tbl(Object.keys(o.buckets), [Object.values(o.buckets).map(v => kmoney(v))]) : '';
V.finance_ap = async () => { const [q, f] = await Promise.all([L.qbo(), L.qfeed().catch(() => null), loadSunk()]); const ap = q.ap || {}; const vs = ap.vendors || []; const fp = f && f.ap; const pd = pdOf(ap);
  return `<div class="muted">QuickBooks ${esc(q.asOfText || '')} · aging from the 5 AM report email${fp ? ' · ' + feedAge(f) : ''}.</div><div class="kpis">${kpi(kmoney(ap.total), 'A/P we owe')}${kpi(kmoney(pd), 'Past due · ' + (ap.total ? p0(pd / ap.total) : '–') + ' of A/P', pd > 0 ? 'warn' : '')}${kpi(kmoney(ap.over30), 'Over 30 days late', ap.over30 > 0 ? 'warn' : '')}${kpi(vs.length, 'Vendors')}</div><h2>A/P aging</h2>${fAging(ap)}`
  + dueTables(fp, 'vendor', 'Bills') + `<h2>By vendor<small>most past due first</small></h2>`
  + lanes(vs.slice().sort((a, b) => (b.pastDue || 0) - (a.pastDue || 0) || b.total - a.total).map(v => ({k: 'apv_' + v.name, h: `<div class="card ${v.over30 > 0 ? 'flag' : ''}"><div class="row"><div class="t">${esc(v.name)}</div><div class="amt">${m$(v.total)}</div></div>${v.pastDue > 0 ? `<div class="s">${m$(v.pastDue)} past due${v.over30 > 0 ? ' · ' + m$(v.over30) + ' over 30 days' : ''}</div>` : ''}<div class="acts"><button class="btn" data-x="todo" data-t="${esc('Pay ' + v.name + ' ' + m$(v.pastDue > 0 ? v.pastDue : v.total) + (v.pastDue > 0 ? ' past due' : ''))}">To Do</button>${sinkBtn('apv_' + v.name)}</div></div>`})), 'No open bills.'); };
/* Cash comes from the dated AP workbook. QuickBooks account values are book balances. */
async function bankCash(q) {
  const r = await L.apReport().catch(() => null);
  const book = q?.cash || [];
  const stale = typeof cashAge1204 === 'function' ? cashAge1204(r?.rd) : false;
  return {v:r?.wafd??null,l:'WaFd total'+(r?.rd?' · '+dayS(r.rd):''),asOf:r?.rd,stale,
    accounts:book.map(a=>({name:a.name,amount:a.balance})),book,
    bookTotal:q?.source==='qbo-api'?q.cashTotal:null,bookAsOf:q?.asOf,
    paymentsToDeposit:q?.source==='qbo-api'?q.paymentsToDeposit:null,source:q?.sourceLabel||q?.source||null};
}
const apDate = value => {
  const m=String(value||'').trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!m) return null;
  return String(+m[3]+(+m[3]<100?2000:0))+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0');
};
L.apReport = () => data('apReport', async () => {
  const wb=await readXlsx(await spBuf('Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx'));
  const rows=wb['Vendor Balance Detail']||Object.values(wb)[0]||[];
  const title=rows.find(r=>/^Omni Mechanical Inc/i.test(String(r[0])));
  const summary=rows.findIndex(r=>r.some(v=>/^APPROVED TOTALS$/i.test(String(v).trim())));
  const rd=title?.map(apDate).find(Boolean);
  const through=summary>=0?apDate(rows[summary][13]):null;
  const billHeader=rows.findIndex(r=>r.some(v=>/^pay approved$/i.test(String(v).trim())));
  const approvedRows=billHeader<0?[]:rows.slice(billHeader+1).flatMap((row,i)=>
    /^yes$/i.test(String(row[7]).trim())&&row[2]?[{row:billHeader+i+2,balance:qnum(row[5]),original:qnum(row[4])}]:[]);
  const approved=approvedRows.length&&approvedRows.every(r=>r.balance!==null)?
    approvedRows.reduce((n,r)=>n+r.balance,0):null;
  const originalApproved=approvedRows.reduce((n,r)=>n+(r.original??0),0);
  const drafts=[], accounts=[], deposits=[];
  let wafd=null;
  for (const row of rows) {
    const name=String(row[13]||'').trim(), date=apDate(row[14]), amount=qnum(row[15]);
    if (/^wafd total$/i.test(name)) wafd=amount;
    if (/^wafd.*(?:checking|savings).*\d{4}/i.test(name) && amount!==null) accounts.push({name,amount});
    if (!date || amount===null || amount<=0 || !name) continue;
    if (/deposit.*in transit|in.transit.*deposit/i.test(name)) deposits.push({name,date,amount});
    else if (!/^cash deposits?$/i.test(name)) drafts.push({name,date,amount});
  }
  return {rd,through,approved,approvedRows,originalApproved,wafd,drafts,accounts,deposits};
},30);
V.finance_cash = async () => {
  if(!CCProfiles.owner())return '';
  const snapshot=await boardRead18('finance/qbo/bank-accounts26.json');
  const list=['Checking','Savings'].flatMap(type=>CCBank26.accounts(snapshot,type).map(a=>({...a,type})));
  const total=list.length&&list.every(a=>Number.isFinite(a.amount))?list.reduce((n,a)=>n+Math.round(a.amount*100),0)/100:null;
  const stamp=dts(snapshot.asOf);
  return '<h2>QuickBooks balance, as of '+esc(stamp)+'</h2><div class="kpis">'+
    kpi(exactMoney1204(total),'Checking + savings')+kpi(exactMoney1204(snapshot.paymentsToDeposit),'Payments to deposit \u00b7 '+dts(snapshot.depositAsOf||snapshot.asOf))+
    '</div><div class="dashboard-grid24 bank-accounts26">'+list.map(a=>'<article class="card"><h3>'+esc(a.type+' \u00b7 '+a.name)+'</h3><b>'+esc(exactMoney1204(a.amount))+'</b></article>').join('')+'</div>';
};
const AP_LINK1204='https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/'+enc('Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx');
function cashPayroll1204(cash){
  if(!cash?.payrollDate||!Number.isFinite(cash.payrollBalance))return {label:'Next payroll unavailable',warn:true};
  if(cash.payrollBalance<0)return {label:'Payroll '+dayS(cash.payrollDate)+' short '+money(-cash.payrollBalance,0),warn:true};
  return {label:'Payroll covered · '+dayS(cash.payrollDate),warn:false};
}
function paymentsInfo1204(report){
  const actual=report?.balance, reference=report?.balanceReference;
  const useReference=reference?.asOf&&(!actual?.asOf||reference.asOf>=actual.asOf);
  const shown=useReference?reference:actual;
  const crossCheck=useReference&&actual?.asOf===reference.asOf&&actual.paymentsToDeposit!==reference.paymentsToDeposit?
    ' · same-date email attachment '+exactMoney1204(actual.paymentsToDeposit):'';
  return 'Payments to deposit '+exactMoney1204(shown?.paymentsToDeposit)+(shown?.asOf?' · '+dayS(shown.asOf):'')+
    crossCheck+' · received, not deposited, excluded above';
}
function cashAge1204(day){
  const t=todayYMD();
  if(!day||day>=t)return false;
  const delta=Math.floor((Date.parse(t)-Date.parse(day))/864e5);
  if(delta>7)return true;
  let business=0;
  for(let i=1;i<=delta;i++){
    const n=new Date(days1204(day,i)+'T12:00:00Z').getUTCDay();
    if(n!==0&&n!==6)business++;
  }
  return business>2;
}
V.finance_cf=async()=>{
  const cached=CCUI.cashSource;
  const cash=cached?.epoch===CCProfiles.epoch&&cached.cash?cached.cash:(await arSource().catch(()=>null))?.cash;
  if(!cash)return '<div class="empty">The AP Approval Report cash snapshot is unavailable.</div>';
  const status=cashPayroll1204(cash), stale=cashAge1204(cash.reportDate);
  return '<h2>Cashflow</h2>'+report1204(cash.reportDate,'AP Approval Report')+

    (cash.checkDifference?'<p class="card flag">P7 + P6 less '+esc(cash.days.flatMap(d=>d.entries.map(e=>e.cells)).join(', '))+' differs from G5 by '+esc(exactMoney1204(cash.checkDifference))+'</p>':'')+
    (cash.remainingDifference?'<p class="card flag">G5 less H5 differs from I5 by '+esc(exactMoney1204(cash.remainingDifference))+'</p>':'')+
    '<div class="kpis">'+kpi(exactMoney1204(cash.remaining),'After approved AP through '+dayS(cash.through),status.warn?'warn':'')+'</div>'+
    '<div class="t'+(status.warn?' warn':'')+'"'+(status.warn?' style="color:var(--warn)"':'')+'>'+esc(status.label)+'</div>'+
    ''+
    '<h2>AP workbook projection &middot; '+esc(cash.reportDate)+'</h2>'+cash.days.map(day=>'<details class="card fold"><summary>'+esc(dayS(day.date)+' · '+exactMoney1204(day.balance))+
      '</summary>'+tbl(['Charge','Date','Amount','Cells'],day.entries.map(e=>[esc(e.vendor),esc(dayS(e.date)),esc(exactMoney1204(e.amount)),esc(e.cells)])
        .concat(day.approvedAP?[['Approved AP',esc(dayS(day.date)),esc(exactMoney1204(day.approvedAP)),'H5']]:[]))+
      source1204(AP_LINK1204,'Open AP Approval Report')+'</details>').join('');
};
const plan0 = V.finance_plan;
V.finance_plan = async () => { let head = ''; try { const [p, bj, pl] = await Promise.all([L.plan(), L.bids(), L.pl().catch(() => null)]); const n = sNums(docsOf(bj)); const G = p.goal || {}, H = p.pipeline || {};
    const openAmt = n.open.filter(bAmt), openTotal = openAmt.reduce((s, b) => s + bAmt(b), 0), openW = openAmt.reduce((s, b) => s + bAmt(b) * (/likely/i.test(bMs(b)) ? .7 : /50\/50/.test(bMs(b)) ? .5 : (H.hitRate || .3)), 0);
    const revY = pl && pl.periods && pl.periods.ytd ? plSum(pl.periods.ytd, 'Income', 'Total') : null; const covered = n.wonTotal + openW;
    head = `<h2>Getting to ${kmoney(G.company)}<small>where we stand</small></h2><div class="kpis">${kpi(kmoney(revY), '2026 revenue booked YTD (P&L by class)')}${kpi(kmoney(n.wonTotal), 'Sold · ' + n.won + ' bids marked Won')}${kpi(kmoney(openW), 'Projected · ' + openAmt.length + ' open bids worth ' + kmoney(openTotal) + ' × odds')}${kpi(G.install ? p0(covered / G.install) : '–', 'Install goal covered · (sold + projected) ÷ ' + kmoney(G.install), 'hot')}
    ${kpi(kmoney(n.out30), 'Bid in 30 days · plan ' + kmoney(H.bidPerMonth) + '/mo' + (H.bidPerMonth ? ' = ' + p0(n.out30 / H.bidPerMonth) : ''), H.bidPerMonth && n.out30 < H.bidPerMonth ? 'warn' : '')}</div>`
    + (p.tripwires ? `<h2>Tripwires</h2>` + tbl(null, p.tripwires.map(tw => [esc(tw[0]), esc(tw[1])])) : '') + (p.getReady ? `<h2>Get ready for 2027</h2>` + tbl(['What', 'Who', 'Due','Status'], p.getReady.map(gr => [esc(gr[0]), esc(gr[1]), esc(gr[2]),gr[3]===true||/^(done|completed?)$/i.test(gr[3])?'Done':'Open'])) : ''); } catch (_) {}
  return head + await plan0(); };
V.finance_log = async () => { const b = docsOf(await dbLoad('qbo', 'batches', 30)).sort((a, c) => String(c.at).localeCompare(String(a.at)));
  return `<h2>Every QuickBooks write, logged</h2><div class="muted">Read-only here. Writes only ever happen batch-by-batch after the requester approves each line (qbo-change-log).</div>` + (b.map(x => `<details class="card fold"><summary><b>${esc(String(x.at || '').replace('T', ' ').slice(0, 16))}</b> · ${esc(x.by || '')} <span class="pill">${esc(x.st || '')}</span> <span class="muted">${(x.lines || []).length} lines</span></summary><div class="p muted">${esc(x.note || '')}</div>${tbl(['#', 'Action', 'Object', 'Ref', 'After', 'Status'], (x.lines || []).map(l => [esc(l.n), esc(l.act), esc(l.obj), esc(l.ref), esc(typeof l.after === 'object' ? JSON.stringify(l.after) : l.after), esc(l.st)]))}</details>`).join('') || '<div class="empty">No batches logged.</div>'); };

/* ================= MARKETING & SYSTEMS (boards/content/*.json, boards/marketing/*.json, Outlook leads) ================= */
const MK = {open: {}, typed: {}};
const mPosts = async () => {
  const source = window.CCContent33?await CCContent33.read():await dbLoad('content', 'posts', 5);
  if (source.__missing) throw new Error('The shared Content Queue is unavailable.');
  return docsOf(source).map(post => ({...post, status: String(post.status || '').trim().toLowerCase()}));
};
const mLatest = cs => cs.slice().sort((a, b) => String(b.date || b.id).localeCompare(String(a.date || a.id)))[0];
/* POST PHOTOS (12/01): same source as the desktop board. boards/content/phototrace.json maps photo key -> SharePoint file
   ({item: drive item id, or null + dir/name}). Phone pulls Graph thumbnails (small, fast), 3 at a time, cached for the session. */
const PHK = f => String(f || '').split('/').pop().replace(/\.[a-z0-9]+$/i, '').toLowerCase();
const PH = {trace: null, url: {}, bad: {}, q: [], run: 0, loading: null};
const phKeys = p => (Array.isArray(p.photos) && p.photos.length ? p.photos : (p.photo ? [p.photo] : [])).map(PHK).filter(Boolean);
function phStrip(p) { const ks = phKeys(p);
  if (!ks.length) return p.photoUrl ? `<img src="${esc(p.photoUrl)}" alt="" loading="lazy" style="max-width:100%;max-height:220px;border-radius:8px;margin-top:8px;display:block">` : (p.channel === 'Blog' ? '' : '<div class="s muted">No photo picked for this post.</div>');
  return `<div style="display:flex;gap:6px;overflow-x:auto;margin-top:8px">${ks.map(k => `<img data-ph="${esc(k)}" alt="${esc(k)}" ${PH.url[k] ? `src="${PH.url[k]}"` : ''} style="height:${ks.length > 1 ? 150 : 220}px;min-width:${ks.length > 1 ? 110 : 160}px;max-width:${ks.length > 1 ? '75%' : '100%'};object-fit:cover;border-radius:8px;background:#1b1f1c;flex:0 0 auto;cursor:zoom-in">`).join('')}</div>`; }
const phSrcPath = t => { if (!t) return null; const sharedPhoto=t.name&&t.dir?(t.dir.startsWith('Marketing/')?t.dir+'/'+t.name:t.dir.startsWith('Claude outputs/')?'Open Construction Projects/'+t.dir+'/'+t.name:'Marketing/Social Media/BuildOps Photos/'+t.dir+'/'+t.name):null; if(sharedPhoto)return spItem(sharedPhoto); if (t.item && !/\//.test(t.item)) return `/drives/${C.driveId}/items/${t.item}`; const p = t.item || (t.name ? (/^Claude outputs\//.test(t.dir || '') ? 'Open Construction Projects/' + t.dir + '/' + t.name : (t.dir ? 'Marketing/Social Media/BuildOps Photos/' + t.dir + '/' + t.name : null)) : null); return p ? spItem(p) : null; };
async function phTrace(){
 if(PH.trace&&Date.now()-PH.trace.at<120000)return PH.trace.files;
 if(!PH.loading){const epoch=CCProfiles.epoch,pending=spJSON(board('content/phototrace.json')).then(j=>{CCProfiles.stable(epoch);PH.trace={at:Date.now(),files:j?.files||{}};return PH.trace.files;}).finally(()=>{if(PH.loading===pending)PH.loading=null;});PH.loading=pending;}
 return PH.loading;
}

function phPump() { while (PH.run < 3 && PH.q.length) { const job = PH.q.shift(); PH.run++; job().catch(() => {}).finally(() => { PH.run--; phPump(); }); } }
const photoObserve33=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void phFill();},{rootMargin:'350px'}):null;
async function phFill(){
 if(DEMO)return;const imgs=[...view.querySelectorAll('img[data-ph]:not([src])')];if(!imgs.length)return;
 let trace;try{trace=await phTrace();}catch(e){for(const im of imgs)im.alt='Photo manifest unavailable. Use Refresh to retry.';return;}
 for(const im of imgs){const key=im.dataset.ph;im.width=im.width||160;im.height=im.height||110;im.loading='lazy';im.decoding='async';
  if(PH.url[key]){im.src=PH.url[key];photoObserve33?.unobserve(im);continue;}
  const box=im.getBoundingClientRect();if(photoObserve33&&(!box.width||box.bottom< -350||box.top>innerHeight+350)){photoObserve33.observe(im);continue;}
  photoObserve33?.unobserve(im);if(PH.bad[key]==='busy')continue;
  if(PH.bad[key]==='x'){if(!im.nextElementSibling?.matches('[data-x="photoRetry33"]')){const retry=document.createElement('button');retry.className='btn';retry.dataset.x='photoRetry33';retry.dataset.key=key;retry.textContent='Retry photo';im.after(retry);}continue;}
  const base=phSrcPath(trace[key]);if(!base){im.alt='Photo source missing: '+key;PH.bad[key]='x';continue;}
  PH.bad[key]='busy';const epoch=CCProfiles.epoch;
  PH.q.push(async()=>{try{let response=await g(base+'/thumbnails/0/large/content',{raw:true}).catch(()=>null);if(!response||!response.ok)response=await g(base+'/content',{raw:true});const blob=await response.blob();if(epoch!==CCProfiles.epoch){delete PH.bad[key];return;}PH.url[key]=URL.createObjectURL(blob);delete PH.bad[key];view.querySelectorAll('img[data-ph="'+CSS.escape(key)+'"]').forEach(n=>{n.src=PH.url[key];n.nextElementSibling?.matches('[data-x="photoRetry33"]')&&n.nextElementSibling.remove();});}catch(e){if(epoch!==CCProfiles.epoch){delete PH.bad[key];return;}PH.bad[key]='x';for(const n of view.querySelectorAll('img[data-ph="'+CSS.escape(key)+'"]'))n.alt='Photo unavailable: '+key+'; '+(e.status||e.message||'source read failed');void phFill();}});
 }
 phPump();
}
X.photoRetry33=(d,b)=>{delete PH.bad[d.key];PH.trace=null;b.remove();return phFill();};

new MutationObserver(() => { clearTimeout(PH.t); PH.t = setTimeout(phFill, 60); }).observe(view, {childList: true, subtree: true});
/* Tap a post photo -> full screen viewer, X (or phone Back) returns to the same spot. Shows the thumbnail at once, swaps in the full photo. */
PH.full = {};
function phView(k) { const ov = document.createElement('div'); ov.id = 'phview';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000;display:flex;align-items:center;justify-content:center;touch-action:pinch-zoom';
  ov.innerHTML = `<img alt="" style="max-width:100vw;max-height:100vh;object-fit:contain" src="${PH.full[k] || PH.url[k] || ''}"><button type="button" aria-label="Close photo" style="position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:12px;width:44px;height:44px;border-radius:22px;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:26px;line-height:44px;cursor:pointer">✕</button><div class="s" style="position:fixed;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);left:0;right:0;text-align:center;color:#bbb"></div>`;
  const y = window.scrollY, prevOv = document.body.style.overflow; document.body.style.overflow = 'hidden'; document.body.appendChild(ov);
  let closed = false; const close = fromBack => { if (closed) return; closed = true; ov.remove(); document.body.style.overflow = prevOv; window.scrollTo(0, y); window.removeEventListener('popstate', onPop); if (!fromBack && history.state && history.state.phview) history.back(); };
  const onPop = () => close(true); history.pushState({phview: 1}, ''); window.addEventListener('popstate', onPop);
  ov.querySelector('button').onclick = ev => { ev.stopPropagation(); close(false); };
  ov.onclick = ev => { if (ev.target === ov) close(false); };
  if (!PH.full[k] && !DEMO) { const cap = ov.querySelector('.s'); cap.textContent = 'Loading full photo…';
    phTrace().then(tr => { const base = phSrcPath(tr[k]); if (!base) throw new Error('no file'); return g(base + '/content', {raw: true}); }).then(r => r.blob()).then(b => { PH.full[k] = URL.createObjectURL(b); if (!closed) { ov.querySelector('img').src = PH.full[k]; cap.textContent = ''; } }).catch(() => { cap.textContent = PH.url[k] ? '' : "Couldn't load this photo."; }); } }
document.addEventListener('click', ev => { const im = ev.target.closest && ev.target.closest('img[data-ph]'); if (!im) return; ev.preventDefault(); ev.stopPropagation(); phView(im.dataset.ph); }, true);
function postCard(p) { const k = 'post_' + p.id, ed = MK.open['ed_' + p.id], rq = MK.open['rq_' + p.id]; const pend = p.status === 'pending' || p.status === 'new';
  const social=/^(facebook|instagram)$/i.test(p.channel||'');
  const delivery=social&&window.CCContentPolicy33?.delivery(p);
  const label=delivery?.kind==='published'?'Posted':delivery?.kind==='scheduled'?'Scheduled':
    delivery?.kind==='failed'?'Failed':social&&p.status==='posted'?'Publication unverified':p.status;
  return `<div class="card ${pend ? 'flag' : p.status === 'approved' ? 'good' : ''}"><div class="row"><div><div class="t">${esc(p.channel || '')} · ${esc(p.title || p.id)}</div><div class="s">${esc(p.week || '')} · goes out ${esc(dayS(p.date) || '')} ${esc(p.time || '')}${p.pillar ? ' · ' + esc(p.pillar) : ''}${p.format ? ' · ' + esc(p.format) : ''}</div></div><span class="pill ${pend ? 'y' : 'g'}">${pend ? 'Needs your OK' : esc(label)}</span></div>
  ${phStrip(p)}
  ${contentPhotoEditor9(p)}
  ${ed ? `<textarea data-mk="med_${esc(p.id)}" rows="10">${esc(MK.typed['med_' + p.id] != null ? MK.typed['med_' + p.id] : p.body || '')}</textarea>` : `<details class="fold" ${String(p.body || '').length < 500 ? 'open' : ''}><summary>Post text (${String(p.body || '').length} chars)</summary><div class="p">${esc(p.body || '')}</div></details>`}
  ${p.hashtags ? `<div class="s">${esc([].concat(p.hashtags).join(' '))}</div>` : ''}${p.tomNote ? `<div class="p muted"><b>Your last note:</b> ${esc(p.tomNote)}</div>` : ''}
  ${rq ? `<textarea data-mk="mrq_${esc(p.id)}" rows="2" placeholder="What should Claude change?">${esc(MK.typed['mrq_' + p.id] || '')}</textarea>` : ''}
  <div class="acts">${ed ? `<button class="btn pri" data-x="mpost" data-a="saveedit" data-id="${esc(p.id)}">Save edit + approve</button><button class="btn" data-x="mtog" data-o="ed_${esc(p.id)}">Cancel</button>` : rq ? `<button class="btn pri" data-x="mpost" data-a="sendreq" data-id="${esc(p.id)}">Send to Claude</button><button class="btn" data-x="mtog" data-o="rq_${esc(p.id)}">Cancel</button>`
    : `${pend ? `<button class="btn pri" data-x="mpost" data-a="approve" data-id="${esc(p.id)}">✓ Approve</button>` : ''}<button class="btn" data-x="mtog" data-o="ed_${esc(p.id)}">Edit</button><button class="btn" data-x="mtog" data-o="rq_${esc(p.id)}">Ask for changes</button>${p.status !== 'posted' ? `<button class="btn no" data-x="mpost" data-a="skip" data-id="${esc(p.id)}">✕ Reject</button>` : ''}${p.url || p.link ? `<a class="btn" href="${esc(/^http/.test(p.url || p.link) ? (p.url || p.link) : 'https://omnimechusa.com' + (p.url || p.link))}" target="_blank" rel="noopener">Open</a>` : ''}${pend ? sinkBtn(k) : ''}`}</div></div>`; }
document.addEventListener('input', ev => { const t = ev.target; if (t && t.dataset && t.dataset.mk) MK.typed[t.dataset.mk] = t.value; });
X.mtog = async d => { MK.open[d.o] = !MK.open[d.o]; render(); };
X.mpost = async d => { const id = d.id, now = new Date().toISOString(); let patch, msg;
  if (d.a === 'approve') { patch = {status: 'approved'}; msg = 'Approved'; } else if (d.a === 'skip') { patch = {status: 'skipped'}; msg = 'Rejected'; }
  else if (d.a === 'saveedit') { const v = MK.typed['med_' + id]; if (v == null) { MK.open['ed_' + id] = false; return render(); } patch = {body: v, editedByTom: true, status: 'approved'}; msg = 'Edit saved and approved'; MK.open['ed_' + id] = false; delete MK.typed['med_' + id]; }
  else { const v = (MK.typed['mrq_' + id] || '').trim(); if (!v) return toast('Type what to change'); patch = {status: 'changes', tomNote: v}; msg = 'Sent. Claude will revise it'; MK.open['rq_' + id] = false; delete MK.typed['mrq_' + id]; }
  await dbUpdate('content', 'posts', id, Object.assign(patch, {reviewedAt: now})); delete mem.posts; toast(msg); render(); return d.a === 'approve' || d.a === 'skip' ? 'handled' : undefined; };
function ideaCard(i) { const k = 'idea_' + i.id;
  return `<div class="card ${i.priority === 'high' ? 'flag' : ''}"><div class="row"><div><div class="t">${esc(i.title || i.id)}</div><div class="s">${esc(i.area || '')} · ${esc(i.priority || '')} priority${i.effort ? ' · ' + esc(i.effort) : ''} · ${esc(i.source || '')}</div></div><span class="pill ${i.status === 'question' ? 'y' : ''}">${esc(i.status || 'new')}</span></div>
  ${i.why ? `<div class="p"><b>Why</b> ${esc(i.why)}</div>` : ''}${i.action ? `<div class="p"><b>Do</b> ${esc(i.action)}</div>` : ''}${i.question ? `<div class="p"><b>Claude asks</b> ${esc(i.question)}</div>` : ''}
  <textarea data-mk="mia_${esc(i.id)}" rows="1" placeholder="Note or answer (optional)">${esc(MK.typed['mia_' + i.id] || '')}</textarea>
  <div class="acts"><button class="btn pri" data-x="midea" data-a="approved" data-id="${esc(i.id)}">✓ Approve — Claude does it</button><button class="btn no" data-x="midea" data-a="skipped" data-id="${esc(i.id)}">Skip</button><button class="btn" data-x="todo" data-t="${esc('Marketing: ' + (i.title || ''))}">To Do</button>${sinkBtn(k)}</div></div>`; }
X.midea = async d => { const note = (MK.typed['mia_' + d.id] || '').trim(); await dbUpdate('content', 'ideas', d.id, Object.assign({status: d.a, updatedAt: new Date().toISOString()}, note ? {tomNote: note, answer: note} : {})); toast(d.a === 'skipped' ? 'Skipped' : 'Approved, the next site-check run does it'); render(); return 'handled'; };
X.mq = async d => { const v = (MK.typed['mqa_' + d.id] || '').trim(); const now = new Date().toISOString(); await dbUpdate('content', 'questions', d.id, d.a === 'ans' ? {answer: v, status: 'answered', answeredAt: now} : {answer: v || "Don't know", status: 'skipped', answeredAt: now}); toast('Saved'); render(); return 'handled'; };
const openIdeas = L0 => L0.filter(i => /^(new|open|question|alert|fix)$/.test(i.status || 'new'));
L.leads = () => data('leads', async () => { const since = new Date(Date.now() - 14 * 864e5).toISOString(); const seen = new Map();
  for (const q of ['"contact form"', '"quote request"', '"service request"', '"new submission"', 'omnimechusa.com form', '"request a quote"'])
    try { const r = await g(`/me/messages?$search=${encodeURIComponent('"' + q.replace(/"/g, '\\"') + '"')}&$top=25&$select=subject,from,receivedDateTime,bodyPreview,webLink,internetMessageId,isRead`);
      (r.value || []).forEach(m => { const fa = (m.from && m.from.emailAddress) || {}; if (!m.subject || m.receivedDateTime < since) return; if (/claude|no-reply@email\.claude|invoice|statement|receipt|newsletter|webinar/i.test((fa.address || '') + ' ' + m.subject)) return; const k = m.internetMessageId || m.id; if (!seen.has(k)) seen.set(k, m); }); } catch (_) {}
  return [...seen.values()].sort((a, b) => String(b.receivedDateTime).localeCompare(String(a.receivedDateTime))); }, 10);
function leadCard(m) { const k = 'lead_' + (m.internetMessageId || m.id); const fa = (m.from && m.from.emailAddress) || {}; const who = fa.name || fa.address || '';
  return `<div class="card flag"><div class="t">${esc(m.subject || '(no subject)')}</div><div class="s">${esc(who)} · ${esc(dts(m.receivedDateTime))}${m.isRead === false ? ' · unread' : ''}</div>${m.bodyPreview ? `<div class="p muted">${esc(String(m.bodyPreview).slice(0, 400))}</div>` : ''}
  <div class="acts"><button class="btn pri" data-x="mlead" data-k="${esc(k)}" data-s="${esc(m.subject || '')}" data-f="${esc(who)}" data-id="${esc(m.id || '')}">Draft the reply ➜</button><button class="btn" data-x="mail" data-id="${esc(m.id)}">Open email</button><button class="btn" data-x="todo" data-t="${esc('Lead: ' + (m.subject || '') + ' (' + who + ')')}">To Do</button>${sinkBtn(k)}</div></div>`; }
X.mlead = async d => { await qAdd('email', 'mk_' + d.k, 'Lead reply: ' + d.s, `Draft Tom's reply to this web lead and save it as an Outlook DRAFT (do not send): from ${d.f}, subject "${d.s}"${d.id ? ', message id ' + d.id : ''}. Tom's voice (tom-live-voice). If it's spam/scam, say so instead. If it's a real job, also make the BuildOps customer/property/job per email-to-buildops only after Tom OKs.`, {proj: 'AI Branding/Online Presence Optimization'}); return 'handled'; };

/* Review emails (boards/marketing/reviews.json): Tom reviews, edits and sends each one. Same signature block as the desktop board. */
const REVFIND = "Review request finder (Tom clicked Find on his Command Center). READ-ONLY on BuildOps (buildops-live-data skill; credentials per the skill, never printed) and Outlook. NEVER send email: only write proposed drafts to SharePoint Claude outputs/boards/marketing/reviews.json ({docs:{id:{...}}}); Tom reviews and sends each one from the board. Read the file first and never change docs with status sent or cancelled. Candidates finished in the last 21 days: completed jobs, completed projects (owner/end customer with an email; skip GC-only), and maintenance-agreement visits. AGREEMENTS: only on the customer's first 3 completed maintenance visits ever and only if they have no Google review (check Outlook for Google Business Profile review notices naming them); 4th visit on, never. Skip warranty callbacks, internal jobs, no-email customers. Doc id <kind>-<number>-<visitN|1>: {kind job|project|agreement, number, name, customer, property (building type + city), contactName, email, completed, visitN, subject, body, status:'proposed', createdAt}. Subject: 'Thank you, <first name>' (or 'Thank you from Omni Mechanical' with no name). BODY = the message only, NO sign-off and NO signature (the board adds Tom's Outlook signature when it sends). Write it like a person, warm and upbeat; exclamation points are good (Tom 11/22), no em dashes, no prices. ADDRESSEE: the person who actually dealt with us on this job (the BuildOps job/visit contact; confirm in Tom's Outlook sent/received mail about that job or site, and use his mail to find the right name and address); never a generic billing inbox if a person is known; set contactSource to where you confirmed it. 5 short paragraphs separated by a blank line: 1) 'Hi <first name>,' (or 'Hello,'); 2) one or two sentences of specific thanks for exactly what we did at their place (name the site) and a hope that it is working well; 3) 'We're a small local team, and reviews from customers like you are how other <homeowners for a house, otherwise businesses> find us. If you have a minute, would you share how it went? It’s one tap and takes about 30 seconds!'; 4) the literal token {{REVIEW_LINK}} alone; 5) 'If there’s anything you’d like us to follow up on, just reply to this email. We’re happy to help.' Reply with how many you added.";
const isTomMailbox = () => !DEMO && (CCProfiles.owner()?CCOwner22.mailbox():account?.username?.toLowerCase()) === CCSignature.mailbox;
const tomSignature = CCSignature.loader({
  requireLogo:true,
  read: () => spJSON(board('cc/sig.json')),
  fallback: () => spText(board('cc/SIG-BLOCK.html')),
  graph: path => g(path, {headers: {Prefer: 'outlook.body-content-type="html"'}}),
  write: value => gw(spItem(board('cc/sig.json')) + '/content',
    {method: 'PUT', body: JSON.stringify(value)}, WRITE_SCOPES, 'Updating signature'),
  isTom: isTomMailbox
});
function revSigHtml() { return CCSignature.company(tomSignature.current()); }

async function newSignedReply(id, kind, text, scopes = MAIL_SCOPES) {
  const signature = window.CCTeamData24&&!CCProfiles.owner()?await CCTeamData24.signature():await tomSignature.load();
  const draft = await gw('/me/messages/' + encodeURIComponent(id) + '/' +
    (kind === 'replyAll' ? 'createReplyAll' : 'createReply'), {body: {}}, scopes, 'Creating Outlook draft');
  if (!draft?.id) throw new Error('Draft was not created');
  if (!text && !signature) return draft;
  const html = text ? htmlBody(signature ? CCSignature.cleanBody(text) : text) : '';
  await CCSignature.attach(signature,file=>gw('/me/messages/'+encodeURIComponent(draft.id)+'/attachments',{method:'POST',body:file},scopes,'Attaching signature logo'));
  const content = CCSignature.reply(draft.body?.content || '', html, signature);
  await gw('/me/messages/' + encodeURIComponent(draft.id), {
    method: 'PATCH', body: {body: {contentType: 'html', content}}
  }, scopes, 'Saving Outlook draft');
  return draft;
}
function revHtml(body, Lk) { body = CCSignature.cleanBody(body); if (Lk && !body.includes('{{REVIEW_LINK}}') && !body.includes(Lk)) body += '\n\n{{REVIEW_LINK}}'; const btn = /^https:\/\//i.test(Lk) ? `<p style="${mailBodyStyle};margin:16px 0"><a href="${esc(Lk)}" style="display:inline-block;background:#0B6B2F;color:#fff;text-decoration:none;font-family:Aptos,Calibri,Arial,sans-serif;font-size:12pt;font-weight:bold;padding:10px 18px;border-radius:6px;border-bottom:3px solid #39FF14">Leave a quick Google review</a></p>` : '';
  return `<div style="font-family:Aptos,Calibri,Arial,sans-serif;font-size:12pt;color:#000">` + body.split(/\n{2,}/).map(pp => pp.trim() === '{{REVIEW_LINK}}' || (Lk && pp.trim() === Lk) ? btn : `<p style="${mailBodyStyle};margin:0 0 12px">` + esc(pp).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0B6B2F">$1</a>') + '</p>').join('') + revSigHtml() + `</div>`; }
async function mRev() { const [rv, st] = await Promise.all([dbLoad('marketing', 'reviews', 5), dbLoad('marketing', 'settings', 30).catch(() => ({docs: {}}))]); return {reviews: docsOf(rv), link: String(((st.docs || {}).main || {}).reviewLink || '').trim()}; }
// R59: hashes contain opaque row ids only; keep the pending id across Microsoft sign-in.
const review59={id:null,skip:false,go:false,notice:'',result:'',busy:new Set(),submitted:new Map()};
const reviewOwner59=()=>CCProfiles.owner()&&CCOwner22.boardIdentity()===CCSignature.mailbox;
function captureReviewLink59(){
  const params=new URLSearchParams(location.hash.slice(1));
  if(!params.has('review'))return;
  review59.id=params.get('review');review59.skip=params.get('skip')==='1';review59.go=params.get('go')==='1';review59.notice='';review59.result='';review59.routed=null;
  try{sessionStorage.setItem('omni.reviewLink59',JSON.stringify({id:review59.id,skip:review59.skip,go:review59.go}));}catch{}
}
function useReviewLink59(){
  if(!account)return false;
  if(review59.id===null)try{const saved=JSON.parse(sessionStorage.getItem('omni.reviewLink59')||'null');if(saved&&typeof saved.id==='string'){review59.id=saved.id;review59.skip=saved.skip===true;review59.go=saved.go===true;}}catch{}
  if(review59.id===null)return false;
  if(!reviewOwner59()){consumeReviewApproval71(review59.id);sheet('<p>Sign in as the owner on the owner board to approve this review.</p>');review59.id=null;review59.routed=null;try{sessionStorage.removeItem('omni.reviewLink59');}catch{}return false;}
  // Apply once per addressed link, so ordinary navigation still works.
  if(review59.routed===review59.id)return false;
  review59.routed=review59.id;cur.tab='marketing';cur.sub.marketing='reviews';return true;
}
// R71: the addressed action is approval, retained only until an account is known.
// replaceState happens synchronously before any draft, claim or send request.
function consumeReviewApproval71(id){
  if(id!==review59.id)return false;
  const approved=review59.go&&!review59.skip;
  review59.go=false;review59.skip=false;
  const params=new URLSearchParams(location.hash.slice(1));params.delete('go');params.delete('skip');
  history.replaceState(null,'',location.pathname+location.search+'#'+params.toString());
  try{sessionStorage.setItem('omni.reviewLink59',JSON.stringify({id,skip:false,go:false}));}catch{}
  return approved;
}
const reviewOutside71=to=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)&&!/(?:^|@|\.)omnimechusa\.com$/i.test(to);
function reviewReady71(r){
  if(!r)return 'This review is missing.';
  if(r.status!=='proposed'||r.sentAt||r.sentTo)return r.status==='sent'||r.sentAt||r.sentTo?'This review was already sent.':'This review was already skipped or handled.';
  if(r.sendClaim71)return 'This review is already being handled. Check Outlook before trying again.';
  return '';
}
// Use the existing conditional-write/read-back owner on the existing review file.
// A submitting claim never expires: an ambiguous Outlook outcome needs human inspection.
async function reviewClaim71(id,verify,token,phase,patch){
  return CCOwnerRequests27.update(board('marketing/reviews.json'),doc=>{
    verify();const r=doc.docs?.[id];
    if(phase==='claim'){const reason=reviewReady71(r);if(reason)throw Error(reason);r.sendClaim71={token,phase:'claimed'};}
    else {
      if(r?.sendClaim71?.token!==token)throw Error('This review changed. Open it again.');
      if(phase==='release')r.sendClaim71=null;
      else if(phase==='finish'){if(r.sendClaim71.phase==='finished')return null;Object.assign(r,patch);r.sendClaim71={token,phase:'finished'};}
      else {if(r.status!=='proposed'||r.sentAt)throw Error('This review was already handled.');r.sendClaim71={token,phase};}
    }
    doc.updatedAt=new Date().toISOString();return doc;
  });
}
function reviewAll59(){
  review59.id=null;review59.routed=null;review59.notice='';review59.result='';review59.go=false;review59.skip=false;
  try{sessionStorage.removeItem('omni.reviewLink59');}catch{}
  if(new URLSearchParams(location.hash.slice(1)).has('review'))history.replaceState(null,'',location.pathname+location.search);
}
function reviewNext59(reviews){
  const next=reviews.find(r=>r.status==='proposed'&&!review59.submitted.has(r.id));
  review59.id=next?.id??'';review59.routed=review59.id;review59.skip=false;review59.notice=next?'':'No reviews waiting. 0 left.';
  cur.tab='marketing';cur.sub.marketing='reviews';
  try{sessionStorage.setItem('omni.reviewLink59',JSON.stringify({id:review59.id,skip:false}));}catch{}
  history.replaceState(null,'',location.pathname+location.search+'#review='+encodeURIComponent(review59.id));
  delete mem['db.marketing.reviews'];window.CCRouteCache33?.invalidate();
}
function revCard(r, link) {
  if(!reviewOwner59()){
    const k='rev_'+r.id,body=MK.typed['mrb_'+r.id]??r.body??'',needLink=/\{\{REVIEW_LINK\}\}/.test(body)&&!link;
    return `<div class="card flag"><div class="row"><div><div class="t">${esc(r.kind==='agreement'?'Agreement visit '+(r.visitN||''):r.kind==='project'?'Project':'Job')} ${esc(r.number||'')} &middot; ${esc(r.name||'')}</div><div class="s">${esc(r.customer||'')} &middot; ${esc(r.property||'')} &middot; finished ${esc(r.completed||'')}</div></div><span class="pill y">Review request</span></div>
    <div class="form"><label>To<input data-mk="mrt_${esc(r.id)}" value="${esc(MK.typed['mrt_'+r.id]??r.email??'')}" placeholder="To (email)"></label><label>Subject<input data-mk="mrs_${esc(r.id)}" value="${esc(MK.typed['mrs_'+r.id]??r.subject??'')}"></label></div>
    <textarea data-mk="mrb_${esc(r.id)}" rows="8">${esc(body)}</textarea>
    <details class="fold"><summary>Preview email and signature</summary><div class="mailbody">${CCSignature.preview(revHtml(body,link))}</div></details>${needLink?'<div class="p" style="color:var(--bad)">Add the Google review link at the top of this tab first.</div>':''}
    <div class="acts"><button class="btn pri" data-x="mrevsend" data-id="${esc(r.id)}">Save review draft</button><button class="btn no" data-x="mrevcancel" data-id="${esc(r.id)}">Cancel for this ${esc(r.kind||'job')}</button>${sinkBtn(k)}</div></div>`;
  }
  const focused=reviewOwner59()&&review59.id===r.id,k='rev_'+r.id;
  const body=MK.typed['mrb_'+r.id]??r.body??'',value=(key,fallback)=>MK.typed[key+'_'+r.id]??fallback??'';
  const approve='<button class="btn pri" data-x="mrevsend" data-id="'+esc(r.id)+'">Approve and send</button>';
  const skip='<button class="btn '+(focused&&review59.skip?'pri':'no')+'" data-x="mrevcancel" data-id="'+esc(r.id)+'">Skip this one</button>';
  return `<div class="card flag" data-review59="${esc(r.id)}"${focused?' data-review-focus59':''}><div class="t">${esc(r.customer||'Review request')} &middot; ${esc(r.number||'')} ${esc(r.name||'')}</div>
  <div data-review-facts59>${CCUI.bubbles([{text:r.description||r.workDone||r.summary||r.property,tone:'plain'},{text:r.completed?'Finished '+dayS(r.completed):'',tone:'info'}])}</div>
  <div class="form"><label>To<input data-mk="mrt_${esc(r.id)}" value="${esc(value('mrt',r.email))}"></label><label>Subject<input data-mk="mrs_${esc(r.id)}" value="${esc(value('mrs',r.subject))}"></label></div>
  <textarea data-mk="mrb_${esc(r.id)}" rows="8">${esc(body)}</textarea>
  <details class="fold"><summary>Preview email and signature</summary><div class="mailbody">${CCSignature.preview(revHtml(body,link))}</div></details>
  <p role="status" data-review-status59></p><div class="acts">${focused&&review59.skip?skip+approve:approve+skip}<button class="btn" data-x="mrevedit59" data-id="${esc(r.id)}">Edit</button>${focused?'':sinkBtn(k)}</div></div>`;
}
X.mrevedit59=(d,b)=>{b.closest('[data-review59]')?.querySelector('textarea')?.focus();};
X.mrevall59=()=>{reviewAll59();window.CCRouteCache33?.invalidate();render();};
async function reviewAction59(d,b,skip,fromLink=false){
  if(!reviewOwner59()||!isTomMailbox())throw Error('Sign in as Tom on the owner board first.');
  const key=CCProfiles.epoch+':'+d.id;if(b?.disabled||(!fromLink&&review59.busy.has(key)))return;
  const card=b?.closest('[data-review59]'),status=card?.querySelector('[data-review-status59]');
  let verify;
  if(!skip)verify=fromLink?CCUserSend26.reviewLink(d.id):CCUserSend26.reviewClick(b);
  else {if(fromLink)consumeReviewApproval71(d.id);const epoch=CCProfiles.epoch;verify=()=>{CCProfiles.stable(epoch);if(!reviewOwner59())throw Error('Open the owner board again.');};}
  // R71: even a repeated link must consume its URL action before the busy return.
  if(review59.busy.has(key))return;
  review59.busy.add(key);if(b)b.disabled=true;
  let sendStarted=false,sendConfirmed=false,claimed=false;const token=crypto.randomUUID();
  try{
    // Bypass the short read cache before deciding if this row may be acted on.
    delete mem['db.marketing.reviews'];
    const fresh=await mRev(),r=[...fresh.reviews,...(fresh.delayed||[])].find(x=>x.id===d.id);verify();
    // Only a fresh foreground click may retry saving an accepted-mail receipt.
    const reason=reviewReady71(r);if(reason&&(fromLink||!review59.submitted.has(d.id)))throw Error(reason);
    if(skip){if(review59.submitted.has(r.id))throw Error('This email was sent; finish its board update first.');await reviewClaim71(r.id,verify,token,'claim');claimed=true;await reviewClaim71(r.id,verify,token,'finish',{status:'cancelled',cancelledAt:new Date().toISOString()});verify();r.status='cancelled';}
    else {
      const value=(key,fallback)=>fromLink?(fallback??''):(card?.querySelector('[data-mk="'+key+'_'+CSS.escape(r.id)+'"]')?.value??MK.typed[key+'_'+r.id]??fallback??'');
      const to=String(value('mrt',r.email)).trim(),subject=String(value('mrs',r.subject)).trim(),body=CCSignature.cleanBody(value('mrb',r.body));
      if(!reviewOutside71(to))throw Error('Add a valid outside email address.');
      if(!subject||!body.trim())throw Error('Enter a subject and message.');
      if(!/^https:\/\//i.test(fresh.link))throw Error('Add the HTTPS Google review link first.');
      if(!await tomSignature.load())throw Error('Outlook signature unavailable.');verify();
      // A confirmed send whose board save failed can finish logging, never resend.
      let receipt=review59.submitted.get(r.id);
      if(!receipt){
        await reviewClaim71(r.id,verify,token,'claim');claimed=true;verify();
        const draft=await gw('/me/messages',{method:'POST',body:{subject,toRecipients:[{emailAddress:{address:to}}],body:{contentType:'HTML',content:revHtml(body,fresh.link)}}},[CCOwner22.backup()?'Mail.ReadWrite.Shared':'Mail.ReadWrite'],'Preparing review email');verify();
        if(!draft?.id)throw Error('Outlook did not confirm the draft.');
        await reviewClaim71(r.id,verify,token,'submitting');verify();
        await CCUserSend26.submitDraft(draft.id,'review:'+CCProfiles.email+'|'+r.id,verify,true,()=>{sendStarted=true;});sendConfirmed=true;verify();
        receipt={claimToken71:token,status:'sent',sentAt:new Date().toISOString(),sentTo:to,subject,body,sentFrom:'board',draftId:draft.id};review59.submitted.set(r.id,receipt);
      }else sendConfirmed=true;
      await reviewClaim71(r.id,verify,receipt.claimToken71||token,'finish',receipt);verify();r.status='sent';
    }
    if(fromLink){review59.result=skip?'Skipped this review.':'Sent to '+(r.contactName||r.firstName||r.email)+', '+(r.customer||'customer');review59.notice='';return;}
    reviewNext59(fresh.reviews);await render();
  }catch(error){
    const message=(sendConfirmed?'Outlook accepted the email. The board update needs saving; do not send again. ':sendStarted?'Send outcome needs checking in Outlook before trying again. ':'')+error.message;
    if(claimed&&!sendStarted&&!sendConfirmed)try{await reviewClaim71(d.id,verify,token,'release');}catch{}
    if(fromLink)review59.notice=message;else if(status)status.textContent=message;else toast(message);
    if(b)b.disabled=sendStarted&&!sendConfirmed;
  }finally{review59.busy.delete(key);}
}
X.mrevsend=async(d,b)=>{
  if(reviewOwner59())return reviewAction59(d,b,false);
  const {reviews,delayed=[],link}=await mRev(),r=[...reviews,...delayed].find(x=>x.id===d.id);if(!r)return;
  const value=(key,fallback)=>MK.typed[key+'_'+r.id]??fallback;
  const draft=await gw('/me/messages',{method:'POST',body:{subject:value('mrs',r.subject),body:{contentType:'HTML',content:revHtml(value('mrb',r.body),link)},toRecipients:[{emailAddress:{address:value('mrt',r.email)}}]}},['Mail.ReadWrite'],'Saving review draft');
  await dbUpdate('marketing','reviews',r.id,{draftId:draft.id,status:'drafted'});toast('Review draft saved.');render();
};
X.mrevcancel=async(d,b)=>{if(reviewOwner59())return reviewAction59(d,b,true);await dbUpdate('marketing','reviews',d.id,{status:'cancelled',cancelledAt:new Date().toISOString()});toast('Cancelled for this one');render();};
X.mrevlink = async () => { const v = ((document.getElementById('mrl') || {}).value || '').trim(); if (!/^https?:\/\//.test(v)) return toast('Paste the full https link'); await dbUpdate('marketing', 'settings', 'main', {reviewLink: v, updatedAt: new Date().toISOString()}); toast('Review link saved'); render(); };
X.mrevfind = async () => { await qAdd('fix', 'mk_revfind_' + Date.now(), 'Find review requests', REVFIND, {proj: 'AI Branding/Online Presence Optimization'}); };
V.marketing_reviews = async () => {
  if(review59.id!==null&&reviewOwner59()){
    if(review59.go||review59.skip)try{await reviewAction59({id:review59.id},null,review59.skip,true);}catch(error){consumeReviewApproval71(review59.id);review59.notice=error.message;}
    if(review59.result)return '<p role="status">'+esc(review59.result)+'</p><button class="btn" data-x="mrevall59">Close</button>';
    const all='<button class="btn" data-x="mrevall59">Show all</button>';
    if(!account)return '<p>Sign in first to open this review.</p>'+all;
    const {reviews,delayed=[],link}=await mRev(),r=[...reviews,...delayed].find(row=>row.id===review59.id);
    const left=reviews.filter(row=>row.status==='proposed'&&!review59.submitted.has(row.id)).length;
    if(!r||r.status!=='proposed')return '<p>'+esc(review59.notice||(!r?'This review is missing.':r.status==='sent'?'This review was already sent.':'This review was already skipped or handled.'))+'</p>'+all;
    await tomSignature.load().catch(()=>{});
    return (review59.notice?'<p role="status">'+esc(review59.notice)+'</p>':'')+revCard(r,link)+'<p>'+left+' left</p>'+all;
  }
  if (isTomMailbox()) await tomSignature.load().catch(() => {}); const {reviews, link} = await mRev(); await loadSunk(); const p = reviews.filter(r => r.status === 'proposed'), done = reviews.filter(r => r.status !== 'proposed').sort((a, b) => String(b.sentAt || b.cancelledAt || '').localeCompare(String(a.sentAt || a.cancelledAt || '')));
  BADGE.marketing_reviews = p.filter(r => !isSunk('rev_' + r.id)).length;
  return `<div class="card"><div class="t">Google review link</div><div class="addrow"><input id="mrl" value="${esc(link)}" placeholder="https://g.page/r/.../review"><button class="btn pri" data-x="mrevlink">Save</button></div><div class="s">Signed by the Quality Control & Customer Success Team with office contacts, not Tom’s name. Agreements: only the first 3 maintenance visits, and only if they haven't reviewed us.</div>
  <div class="acts"><button class="btn pri" data-x="mrevfind">Find finished jobs now ➜</button></div><div class="s">Claude checks BuildOps for completed jobs, projects and agreement visits and preps the emails here. Nothing is sent until you click Approve and send.</div></div>
  <h2>Ready to send<small>${p.length}</small></h2>` + lanes(p.map(r => ({k: 'rev_' + r.id, h: revCard(r, link)})), 'None waiting. Tap "Find finished jobs now".')
  + `<details class="handled"><summary>History (${done.length})</summary>${done.slice(0, 60).map(r => `<div class="card fade"><div class="row"><div class="t">${esc(r.number || '')} ${esc(r.name || '')}</div><span class="pill ${r.status === 'sent' ? 'g' : ''}">${esc(r.status)}</span></div><div class="s">${esc(r.customer || '')}${r.sentTo ? ' · to ' + esc(r.sentTo) : ''} · ${esc(String(r.sentAt || r.cancelledAt || '').slice(0, 10))}</div></div>`).join('')}</details>`; };
V.marketing_act = async () => { const [posts, ideasJ, qsJ, checksJ, rv, leads] = await Promise.all([mPosts(), dbLoad('content', 'ideas', 10), dbLoad('content', 'questions', 10).catch(() => ({docs: {}})), L.site().catch(() => ({docs: {}})), mRev().catch(() => ({reviews: [], link: ''})), L.leads().catch(() => []), loadSunk()]); const it = [];
  posts.filter(p => p.status === 'pending' || p.status === 'new').forEach(p => it.push({k: 'post_' + p.id, h: postCard(p)}));
  const c = mLatest(docsOf(checksJ)); if (c) { (c.scorecard || []).filter(s => s.status === 'fix').forEach(s => { const k = 'fix_' + c.id + '_' + s.area; it.push({k, h: `<div class="card flag"><div class="t">Site fix: ${esc(s.area)}</div><div class="s">${esc(s.note || '')} · site check ${esc(c.date || c.id)}</div><div class="acts"><button class="btn pri" data-x="ask" data-ref="mk" data-title="Marketing fix" data-proj="AI Branding/Online Presence Optimization" data-q="${esc("Fix the site-check item '" + s.area + "': " + (s.note || '') + ' (omnimechusa.com, check ' + (c.date || c.id) + '). Do safe internal fixes; anything customer-facing comes back to me first.')}">Have Claude fix it ➜</button><button class="btn" data-x="todo" data-t="${esc('Site fix: ' + s.area)}">To Do</button>${sinkBtn(k)}</div></div>`}); });
    (c.blocked || []).forEach((b, i) => { const k = 'blk_' + c.id + '_' + i; it.push({k, h: `<div class="card flag"><div class="t">Site check blocked</div><div class="p">${esc(b)}</div><div class="acts">${sinkBtn(k)}</div></div>`}); }); }
  rv.reviews.filter(r => r.status === 'proposed').forEach(r => it.push({k: 'rev_' + r.id, h: revCard(r, rv.link)}));
  docsOf(qsJ).filter(q => !q.status || q.status === 'open' || q.status === 'new').forEach(q => { const k = 'q_' + q.id; it.push({k, h: `<div class="card flag"><div class="t">Claude asks: ${esc(q.question || q.title || q.id)}</div><div class="s">${esc(q.context || q.why || '')}</div><textarea data-mk="mqa_${esc(q.id)}" rows="2" placeholder="Your answer">${esc(MK.typed['mqa_' + q.id] || '')}</textarea><div class="acts"><button class="btn pri" data-x="mq" data-a="ans" data-id="${esc(q.id)}">Save answer</button><button class="btn" data-x="mq" data-a="skip" data-id="${esc(q.id)}">Don't know</button>${sinkBtn(k)}</div></div>`}); });
  leads.slice(0, 10).forEach(m => it.push({k: 'lead_' + (m.internetMessageId || m.id), h: leadCard(m)}));
  openIdeas(docsOf(ideasJ)).filter(i => i.priority === 'high' || i.status === 'question').forEach(i => it.push({k: 'idea_' + i.id, h: ideaCard(i)}));
  BADGE.marketing_act = it.filter(x => !isSunk(x.k)).length; const K = (c && c.kpis) || {};
  return `<div class="kpis">${kpi(posts.filter(p => p.status === 'pending' || p.status === 'new').length, 'Posts to approve', 'hot')}${kpi(leads.length, 'Web leads (14 days)')}${kpi(c ? (c.scorecard || []).filter(s => s.status === 'fix').length : '–', 'Site fixes')}${kpi(K.gscClicks28 != null ? K.gscClicks28 : '–', 'Google clicks (28d)')}${kpi(K.ga4Sessions28 != null ? K.ga4Sessions28 : '–', 'GA4 sessions (28d)')}${kpi(openIdeas(docsOf(ideasJ)).length, 'Ideas waiting')}${kpi(rv.reviews.filter(r => r.status === 'proposed').length, 'Review emails to send')}</div>
  <div class="muted">Content approvals, site fixes, review emails, Claude's questions, new web leads, high-priority ideas.</div><h2>Needs you</h2>` + lanes(it, 'Nothing needs you in Marketing right now.'); };
V.marketing_content = async () => { const ps = await mPosts(); await loadSunk(); const waiting = typeof contentWaitingTom12 === 'function' ? contentWaitingTom12(ps) : ps.filter(p => (p.status === 'pending' || p.status === 'new') && !isSunk('post_' + p.id)); const pend = waiting.filter(p => p.status === 'pending' || p.status === 'new'), appr = ps.filter(p => p.status === 'approved').sort((a, b) => (a.date || '').localeCompare(b.date || '')), chg = ps.filter(p => p.status === 'changes'), posted = ps.filter(p => p.status === 'posted').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `<div class="kpis">${kpi(pend.length, 'Waiting on you', pend.length ? 'hot' : '')}${kpi(appr.length, 'Approved')}${kpi(chg.length, 'Claude is revising')}${kpi(window.CCContentPolicy33?CCContentPolicy33.summary(ps).published.filter(p=>Date.parse(p.delivery.at)>Date.now()-7*864e5).length:0, 'Verified posts last 7 days')}</div>`
  + (pend.length ? '<h2>Needs your OK</h2>' + lanes(pend.map(p => ({k: 'post_' + p.id, h: postCard(p)}))) : '<div class="empty">All clear. No posts need your approval.</div>') + (chg.length ? '<h2>Claude is revising</h2>' + chg.map(postCard).join('') : '') + (appr.length ? '<h2>Approved content</h2>' + appr.map(p=>(Date.parse(todayYMD())-Date.parse(String(p.date||'').slice(0,10))>2*864e5?'<strong class="aged41">Approved post overdue</strong>':'')+postCard(p)).join('') : '')
  + (ps.some(p => p.status === 'skipped') ? `<details class="handled"><summary>Skipped (${ps.filter(p => p.status === 'skipped').length})</summary>${ps.filter(p => p.status === 'skipped').map(postCard).join('')}</details>` : '')
  + `<details class="handled"><summary>Posted (${posted.length})</summary>${posted.slice(0, 40).map(postCard).join('')}</details>`; };
const site0 = V.marketing_site;
V.marketing_site = async () => { const base = await site0(); const all = docsOf(await L.site()).sort((a, b) => String(a.date || a.id).localeCompare(String(b.date || b.id))); const c = all[all.length - 1]; if (!c) return base;
  const lab = {gscClicks28: 'Google clicks', gscImpr28: 'Impressions', gscPos28: 'Avg position', ga4Sessions28: 'GA4 sessions', bingCites: 'Bing AI cites', indexed: 'Indexed', speedHomeMob: 'Mobile speed'};
  for(const key of Object.keys(lab))if(!all.slice(-12).some(x=>x.kpis?.[key]!=null&&x.kpis[key]!==''))delete lab[key];
  return (c.summary ? `<div class="card"><div class="t">${esc(c.title || c.date || '')}</div><div class="p">${esc(c.summary)}</div></div>` : '') + base
  + ((c.scorecard || []).length ? '<h2>Scorecard</h2>' + c.scorecard.map(s => `<div class="card ${s.status === 'fix' ? 'bad' : s.status === 'ok' ? 'good' : 'flag'}"><div class="row"><div class="t">${esc(s.area)}</div><span class="pill ${s.status === 'fix' ? 'r' : s.status === 'ok' ? 'g' : 'y'}">${esc(s.status)}</span></div><div class="s">${esc(s.note || '')}</div>${s.status === 'fix' ? `<div class="acts"><button class="btn pri" data-x="ask" data-ref="mk" data-title="Marketing fix" data-proj="AI Branding/Online Presence Optimization" data-q="${esc("Fix the site-check item '" + s.area + "': " + (s.note || '') + ' (omnimechusa.com, check ' + (c.date || c.id) + '). Do safe internal fixes; anything customer-facing comes back to me first.')}">Have Claude fix it ➜</button></div>` : ''}</div>`).join('') : '')
  + ((c.metrics || []).length ? '<h2>Metrics</h2>' + tbl(['Metric', 'Now', 'Before', 'Change'], c.metrics.map(m => [esc(m.metric), esc(m.now), esc(m.prev), esc(m.change)])) : '')
  + '<h2>Trend</h2>' + tbl(['Check'].concat(Object.values(lab)), all.slice(-12).reverse().map(x => [esc(x.date || x.id)].concat(Object.keys(lab).map(k => esc(typeof x.kpis?.[k]==='number'?x.kpis[k].toLocaleString('en-US'):(x.kpis?.[k]??''))))))
  + ((c.sources || []).length ? `<div class="muted">${c.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</div>` : ''); };
V.marketing_leads = async () => { const [leads, checksJ] = await Promise.all([L.leads(), L.site().catch(() => ({docs: {}})), loadSunk()]); const c = mLatest(docsOf(checksJ));
  return `<div class="muted">Outlook, last 14 days: contact forms, quote and service requests. Replies go out as drafts you send.</div><h2>Web leads<small>${leads.length}</small></h2>` + lanes(leads.map(m => ({k: 'lead_' + (m.internetMessageId || m.id), h: leadCard(m)})), 'No form leads in the last 14 days.')
  + (c && (c.leads || []).length ? `<h2>Leads the site check logged<small>${esc(c.date || c.id)}</small></h2>` + c.leads.map(l => `<div class="card"><div class="t">${esc(l.what || l.name || l.channel || 'Lead')}</div><div class="s">${esc([l.when, l.channel, l.verdict, l.source].filter(Boolean).join(' · '))}</div>${l.summary || l.text ? `<div class="p">${esc(l.summary || l.text)}</div>` : ''}</div>`).join('') : ''); };
V.marketing_ideas = async () => { const all = docsOf(await dbLoad('content', 'ideas', 10)); await loadSunk(); const open = openIdeas(all);
  return `<h2>Ideas waiting on you<small>${open.length}</small></h2>` + lanes(open.map(i => ({k: 'idea_' + i.id, h: ideaCard(i)})), 'None.') + `<details class="handled"><summary>All ideas (${all.length})</summary>${all.filter(i => !open.includes(i)).map(i => `<div class="card fade"><div class="row"><div class="t">${esc(i.title || i.id)}</div><span class="pill">${esc(i.status || '')}</span></div><div class="s">${esc(i.area || '')} · ${esc(i.priority || '')} · ${esc(i.source || '')}</div></div>`).join('')}</details>`; };

/* ================= dashboards: every board the desktop lists ================= */
Object.assign(DASHES, {
  'Construction': [['Job Board', 'UREWSNqroZwEJbZ3bQengX', 'Weekly job board, KPIs, Review tab exclusions'], ['Permit Desk', '3gYprmbqJCQmXFg32ktdD7', 'Permit tracker, weekly check'], ['Omni Lead-Time Log (old doc)', '9byfp1ihp7yxbHtoYkZuTm', 'Frozen 10/9; live log is Construction > Lead Times'], ['The Monroe Hub', 'GvQsbD6iJ3iuJ6SdHvNZBY', 'Monroe job hub'], ['Construction Wrap-Up (page)', 'AqGuDhSzWcWfodSUXTNTSh', 'Older wrap-up page']],
  'Sales & Bidding': [['HPWH Sizer', 'EU75rAPgszxmWcYqzp9QBr', 'Heat pump water heater sizing'], ['Pipe Pricer', 'BdTHUh41nqasmXJau3naT8', 'Pipe material + labor'], ['Plumbing Pricer', 'F2yNKJeEM4fGZTYRMB97YK', 'Sub price range'], ['Duct Pricer', 'R5LuNWXNvoAP7k975G6nhC', 'QuickTin-based duct cost'], ['Electrical Pricer', 'BzzNWWVARUM3rtn9D1JLTm', 'Apex-based electrical cost']],
  'Finance': [['Omni Department Scorecard', 'Ufoo4dhbbBEGJ3VsNspyuv', 'Department metrics'], ['Payment Cost Mix', 'DW2GVghjwD43F8i3nB3jjo', 'Card/ACH/check mix and processing cost'], ['QBO Change Log', 'VdFfd5pLWTSE6Zhc9xB7X7', 'Every QuickBooks write, logged'], ['2027 Revenue Plan', '5CBBdBHQT3muxTCpXd5dho', 'Plan sheet'], ['2027 Business Plan', '772hxWaJn6mjoW3CaFSzEV', 'Plan doc']],
  'Marketing & Systems': [['Omni Content Queue', '4dyRbZHfhxZ4t8FAckH3dn', 'Site health, content queue, Systems Review'], ['How We Stand Out', 'Dt9rksr3WEUazjjGBTUYTQ', 'Positioning'], ['Omni Fleet Hunt', 'GBUwZgLd42cbCMVufAzwaH', 'Fleet search'], ['Uniform Order', 'DmjEGWzYQApfNVmiU3Tfws', 'Uniform ordering']],
  'People & Tools': [['Installer & Helper Candidate Assessment', '93J9NaW6oJVdv7nGfka9Ls', 'Hiring assessment'], ["BuildOps API — Jack's Process", '6bVdVRFrX13WkNdaLC9BuU', 'API process'], ['BuildOps Entry Desk', 'NHGSPaFamtjWMqRdbTVNMf', 'Job/project setup queue']],
  'Other': [['Desktop Command Center', 'Ni1J4DsD6J2it5XdBC1Epi', 'Full board on claude.ai']]
});

/* ================= badges that fill in without opening each tab (light reads only) ================= */
Object.assign(BADGE, store.get('badge', {}));


async function bgBadges() { void Promise.allSettled([formsView(true,true),formsView(false,true)]).then(()=>paintNav()); try { await loadSunk();
    const ib = await L.inboxFull(); const gm = new Map(); (ib.value || []).forEach(m => { const k = normSubj(m.subject) || m.id; if (!gm.has(k)) gm.set(k, m); });
    BADGE.command_email = [...gm.entries()].filter(([k, m]) => { const at = SUNK[sunkKey('m_' + k)]; return !(at && at.slice(0, 19) >= String(m.receivedDateTime || '').slice(0, 19)); }).length; } catch (_) {}
  try { const q = await L.queue(); BADGE.command_queue = docsOf(q).filter(i => /needs you/i.test(i.status || '')).length; } catch (_) {}
  try { const main = await mainList(); const t = todayYMD(); BADGE.command_todo = ((await L.tasks(main.id)).value || []).filter(x => x.dueDateTime && x.dueDateTime.dateTime.slice(0, 10) < t).length; } catch (_) {}
  try { const M = await wrapModel(); if (M) BADGE.wrap_myweek = wMine(M).filter(a => !isSunk(wKey(a))).length; } catch (_) {}
  paintNav(); }

/* ASK CLAUDE NOW (instant answers, ORG-034 11/29/26). The phone queues kind "answer" with instant:true; the desktop board's queue kick
   (ui.txt) starts the runner within ~15-30 s and the runner answers it itself (read-only) and writes the answer into the queue item.
   The phone polls the queue file every 8 s and shows the answer here. Typical wait: 1-3 minutes. */
const ASKNOW = {};
async function askNow(text, title, proj) { text = (text || '').trim(); if (!text) return toast('Type the question first');
  const pn = PALIAS[proj] || proj || 'Org Instructions'; const id = await queueAdd({kind: 'answer', instant: true, title: title || 'Ask Claude now', text, project: pn, projectId: PROJ[pn] || PROJ['Org Instructions']});
  ASKNOW.id = id; ASKNOW.q = text; ASKNOW.t0 = Date.now(); ASKNOW.a = null; ASKNOW.st = 'new'; toast('Saved to the shared Claude queue.'); paintAsk(); pollAsk(); return id; }
async function pollAsk() { const id = ASKNOW.id; if (!id) return;
  for (let i = 0; i < 60 && ASKNOW.id === id; i++) { await new Promise(r => setTimeout(r, 8000));
    try { const j = await spJSON(board('cc/inbox.json')); mem.queue = {v: j, t: Date.now()}; const it = (j.docs || {})[id] || {}; ASKNOW.st = it.status || 'new'; ASKNOW.a = it.reply || null; ASKNOW.chat = it.newChat || null; paintAsk(); if (/done|error|needs you/i.test(ASKNOW.st)) return; } catch (_) {} } }
function askBox() { const a = ASKNOW, secs = a.t0 ? Math.round((Date.now() - a.t0) / 1000) : 0;
  return `<div id="askout">${a.id ? `<div class="card ${a.a ? '' : 'flag'}"><div class="s">You asked: ${esc(a.q)}</div>${a.a ? `<div class="p" style="white-space:pre-wrap">${esc(a.a)}</div>${a.chat ? `<div class="acts"><a class="btn" href="https://claude.ai/chat/${esc(a.chat)}" target="_blank" rel="noopener">Open the follow-up chat</a></div>` : ''}` : `<div class="p muted">${esc(a.st)} · ${secs}s · Waiting for Claude?s reply.</div>`}</div>` : ''}</div>`; }
function paintAsk() { const el = document.getElementById('askout'); if (el) el.outerHTML = askBox(); }
window.OMNI.askNow = OMNI_X.askNow = () => askNow((document.getElementById('aqtext') || {}).value, 'Ask Claude now', (document.getElementById('aqproj') || {}).value);
X.asknow = async d => { await askNow(d.q, d.title, d.proj); go('command', 'queue'); };

const PCMD = PROJ['Personal Command'] || PROJ['Personal Assistant'] || '01a06a93-c047-71c5-9040-09d973f3e27b';
V.command_personal = async () => { const ch = await L.chats(); const pid = PCMD;
  const rows = await workItems(true);
  return `<div class="muted">Personal Claude work: everything here runs in the Personal Command project, off the Work list. New personal asks start a chat there.</div>
  <h2>Start something personal</h2><div class="card"><textarea id="ptext" rows="3" placeholder="Workout plan for this week, Christmas list, dividend check, snacks..."></textarea>
  <div class="addrow"><button class="btn pri" onclick="OMNI.personalNew()">Start a Personal Command chat</button><button class="btn" onclick="OMNI.personalAsk()">Ask Claude now</button></div></div>${askBox()}
  <h2>Personal chats<small>${rows.length}</small></h2>${staleChatBanner(ch)}` + (rows.length ? rows.map(workCard).join('') : '<div class="empty">No personal chats yet.</div>')
  + `<div class="acts"><a class="btn" href="https://claude.ai/project/${pid}" target="_blank" rel="noopener">Open the Personal Command project</a></div>`; };
window.OMNI.personalNew = async () => { const t = (document.getElementById('ptext') || {}).value; if (!(t || '').trim()) return toast('Type it first');
  await queueAdd({kind: 'newchat', title: 'Personal - ' + t.trim().split(/\s+/).slice(0, 6).join(' '), text: t.trim(), project: 'Personal Command', projectId: PCMD}); toast('Queued: Claude starts it in Personal Command.'); document.getElementById('ptext').value = ''; };
window.OMNI.personalAsk = () => askNow((document.getElementById('ptext') || {}).value, 'Personal - ask now', 'Personal Command');
X.pcont = async d => { const t = prompt('Message for "' + d.n + '"'); if (!t || !t.trim()) return; await queueAdd({kind: 'reply', chat: d.u, title: d.n, text: t.trim(), project: 'Personal Command', projectId: PCMD}); toast('Queued for that chat.'); };
const queue1 = V.command_queue;
V.command_queue = async () => { const h = await queue1();
  return `<h2>Ask Claude now<small>answer right here</small></h2><div class="card"><textarea id="aqtext" rows="3" placeholder="Ask anything: what's past due for Vivmark, when did Dorse say the RTUs ship, what's on my calendar Tuesday..."></textarea>
  <div class="addrow"><select id="aqproj">${PROJECTS.map(p => `<option>${esc(p[0])}</option>`).join('')}</select><button class="btn pri" onclick="OMNI.askNow()">Ask now</button></div>
  <div class="muted">Claude answers read-only (Outlook, SharePoint, QuickBooks, BuildOps, project docs) and the answer appears here when the runner finishes. Anything that needs real work also gets its own chat.</div></div>${askBox()}` + h; };
const queue0 = V.command_queue;
V.command_queue = async () => { const h = await queue0(); try { BADGE.command_queue = docsOf(await L.queue()).filter(i => /needs you/i.test(i.status || '')).length; } catch (_) {} return h; };


/* ================= TOOLS (ORG-044, Tom 12/2 "i want tools to have their own menu at the bottom and tab system") =================
   Own bottom tab. Each pricer/tool is a sub-tab and runs inline, so the bottom menu and the tool tabs stay on screen. */
async function toolInline(key) { return mountNative17(key); }
VD.tools = async s => `<h2>${esc(s)}</h2><div id="toolin"><p id="toolstat">Loading?</p><div id="tooltabs" class="seg"></div><div id="native-tool"></div></div>`;
W.tools = () => toolInline(sub());
