(function (root) {
  'use strict';
  async function update({read, save, confirm}, mutate) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const {version, document} = await read();
      if (!version || !document?.docs || typeof document.docs !== 'object' || Array.isArray(document.docs)) {
        throw new Error('Could not read the existing Claude queue. Nothing was written.');
      }
      const draft = structuredClone(document);
      const id = mutate(draft.docs);
      if (!id || !draft.docs[id]) throw new Error('The queue request changed. Reload and try again.');
      draft.updatedAt = new Date().toISOString();
      if (!await save(version, draft)) continue;
      const saved = await confirm();
      const item = draft.docs[id], latest = saved?.docs?.[id];
      if (!latest || latest._deleted || latest.createdAt !== item.createdAt ||
          (latest._at !== item._at && latest.status === item.status)) {
        throw new Error('SharePoint did not confirm this queue request. Refresh before retrying.');
      }
      return saved;
    }
    throw new Error('The queue changed during this request. Refresh and try again.');
  }

  function request(item, seat, now) {
    return {
      kind:'ask', ref:'', title:'', text:'', ...item,
      status:item.deferUntilDesk?'desk-pending':'new', createdAt:now, _at:now, from:'command center app', seat
    };
  }

  root.CCQueue = {update, request};
})(globalThis);

/* ORG-059: deterministic chat list and one-shot refresh, shared with desktop ui.txt. */
(function (root) {
  'use strict';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const chatId = id => UUID.test(id) || /^cse_[A-Za-z0-9_-]+$/.test(id);
  const canonical = id => UUID.test(id) ? id.toLowerCase() : id;
  function merge(chats, queue) {
    const rows = (Array.isArray(chats) ? chats : []).filter(r => Array.isArray(r) && chatId(r[0]));
    const docs = Array.isArray(queue) ? queue : Object.values(queue?.docs || {});
    for (const doc of docs) {
      if (!doc || doc._deleted || doc._mergedInto || !chatId(doc.newChat || '')) continue;
      rows.push([canonical(doc.newChat), doc.title || '(untitled)', doc.project || doc.proj || '',
        doc.doneAt || doc.finishedAt || doc.createdAt || '', doc.seat || '']);
    }
    const stamp = row => Date.parse(String(row[3] || '').length === 16 ? row[3] + 'Z' : row[3]) || 0;
    const seen = new Set();
    return rows.sort((a,b) => stamp(b) - stamp(a)).filter(row => {
      const id = canonical(row[0]);
      if (seen.has(id)) return false;
      seen.add(id); return true;
    });
  }
  const TRIGGER = 'trig_017XtbvGC8xWuFnj38jSLu8v';
  const KEY = 'chatRefresh059';
  function refresh(io) {
    let busy = false, polling = false;
    const now = io.now || Date.now;
    const state = () => io.get(KEY, {}) || {};
    const disabled = () => busy || now() - (state().started || 0) < 600000;
    const label = () => disabled() ? 'refreshing - started ' + new Date(state().started || now())
      .toLocaleTimeString('en-US', {hour:'numeric',minute:'2-digit'}) : 'Refresh chats';
    async function start() {
      if (disabled()) return false;
      busy = true;
      try {
        if (io.ready) await io.ready();
        const baseline = await io.meta();
        if (!baseline?.updated) throw new Error('Could not read chat refresh status. Refresh was not started.');
        // Save before the network call. An uncertain response must never cause an automatic second fire.
        const saved = {started:now(), baseline:baseline.updated, pending:true};
        io.set(KEY, saved); io.changed();
        const result = await io.fire(TRIGGER, 'Refresh the Command Center chat list for both seats on Tom\'s PC. Requested from Work. Include both the last human message and last assistant reply for each chat. Preserve tuple columns 0-6 and append column 7 as {human,assistant}; pass this through tools/chats_merge.py. Never send mail.');
        if (result?.isError) throw new Error('The task connector rejected the refresh.');
        return true;
      } finally { busy = false; io.changed(); }
    }
    async function poll() {
      const saved = state();
      if (polling || !saved.pending || now() - saved.started > 360000) return;
      polling = true;
      try {
        const meta = await io.meta();
        if (meta?.updated && meta.updated !== saved.baseline) {
          await io.reload();
          // Preserve a newer request made in another tab.
          if (state().started === saved.started) io.set(KEY, {...saved,pending:false});
          io.changed();
        }
      } catch (_) { /* Keep polling until the six-minute limit; never fire here. */ }
      finally { polling = false; }
    }
    return {start,poll,disabled,label};
  }
  root.CCChats = {merge,refresh,TRIGGER};
})(globalThis);
