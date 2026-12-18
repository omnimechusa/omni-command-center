/* CCV HOST (Tom 12/6/26: "This needs to be 100% of the artifact's stuff including stylings since it's replacing the artifact now").
   Runs the desktop board's own views (cc/<name>/view.{html,css,js}: Job Board + every job's full KPI report + Review, Scorecard,
   Payment cost mix, Content Queue) inside the app, unchanged, through the same two host APIs the artifact gave them:
   window.SPDB (the shared SharePoint database) and window.CC.ccDirect() (plain SharePoint reads/writes).
   Transport is the app's own Microsoft 365 sign-in (rpcOp / dbLoad / dbWrite in app.js + app2.js). */
'use strict';
(function () {
  const ROOT_PATH = 'Open Construction Projects/Claude outputs';
  const errMsg = e => String((e && (e.message || e.code)) || e || 'error');
  /* readUri: same text the claude.ai connector returns (a folder = "name (folder, N bytes) file:///drive/id" lines).
     The connector can't read .js, so views ask for a .txt twin; Graph can read the .js itself, so fall back to it. */
  async function readUri(uri) {
    uri = String(uri).replace(/\/+$/, '');
    try { return await rpcOp('readUri', {uri}); }
    catch (e) {
      const m = String(uri).match(/^(file:\/\/\/[^/]+\/.+)\.txt$/);
      if (m && /404|itemNotFound/i.test(errMsg(e))) return rpcOp('readUri', {uri: m[1] + '.js'});
      throw e;
    }
  }
  const transport = {
    readUri,
    read: (path) => rpcOp('read', {path}),
    write: (path, content) => rpcOp('write', {path, content}),
    list: (path) => rpcOp('list', {path}),
    copy: (itemId, parentId, name) => rpcOp('copy', {itemId, parentId, newName:name})
  };
  /* Firestore-like subset over boards/<board>/<collection>.json {updatedAt, docs:{id:{...}}} */
  const listeners = new Map();
  function watch(key, tick) {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(tick);
    return () => { listeners.get(key).delete(tick); if (!listeners.get(key).size) listeners.delete(key); };
  }
  async function notify(key) { await Promise.all([...(listeners.get(key) || [])].map(tick => tick())); }
  function open(boardKey) {
    const load=col=>boardKey==='content'&&col==='posts'&&window.CCContent33?CCContent33.read():dbLoad(boardKey,col,1);
    const subs = [];
    const snap = (j) => ({missing: !!(j && j.__missing), docs: Object.entries((j && j.docs) || {}).filter(([id, v]) => id[0] !== '_' && !v._deleted).map(([id, v]) => ({id, data: () => v, exists: true}))});
    async function save(col, fn) { const result = await dbWrite(boardKey, col, fn); await notify(boardKey + '/' + col); return result; }
    function collection(col) {
      const api = {
        async get() { return snap(await load(col)); },
        onSnapshot(cb, onErr) {
          let stop = false; const tick = async () => { if (stop) return; try { cb(snap(await load(col))); } catch (e) { onErr && onErr(e); } };
          tick(); const unwatch = watch(boardKey + '/' + col, tick); const t = setInterval(tick, 120000); subs.push(t); return () => { stop = true; unwatch(); clearInterval(t); };
        },
        doc: (id) => docRef(col + '/' + id),
        add: async (v) => { const id = Math.random().toString(36).slice(2, 12); await save(col, (d, now) => { d[id] = Object.assign({}, v, {_at: now}); }); return {id}; },
        orderBy() { return api; }, limit() { return api; }, where() { return api; }
      };
      return api;
    }
    function docRef(p) {
      const i = p.lastIndexOf('/'), col = p.slice(0, i), id = p.slice(i + 1);
      return {
        id,
        async get() { const j = await dbLoad(boardKey, col, 1); const v = (j.docs || {})[id]; return {id, exists: !!v, data: () => v}; },
        set: (v) => save(col, (d, now) => { d[id] = Object.assign({}, v, {_at: now}); }),
        update: (v) => save(col, (d, now) => { d[id] = Object.assign({}, d[id] || {}, v, {_at: now}); }),
        delete: () => save(col, (d, now) => { d[id] = {_deleted: true, _at: now}; }),
        onSnapshot(cb, onErr) {
          let stop = false;
          const tick = async () => { if (stop) return; try { const j = await dbLoad(boardKey, col, 2); const v = (j.docs || {})[id]; cb({id, exists: !!v && !v._deleted, data: () => v}); } catch (e) { onErr && onErr(e); } };
          tick(); const unwatch = watch(boardKey + '/' + col, tick); const t = setInterval(tick, 120000);
          return () => { stop = true; unwatch(); clearInterval(t); };
        }
      };
    }
    return {collection, doc: docRef, transport, migrateFrom: async () => null};
  }
  window.SPDB = {DRIVE: C.driveId, ROOT_PATH, open, direct: transport};
  /* window.CC: what the views ask of the old board shell */
  window.CC = Object.assign(window.CC || {}, {
    ccDirect: () => ({read: (p) => rpcOp('read', {path: p}), write: (p, t) => rpcOp('write', {path: p, content: t}), readUri, copy: transport.copy,
      list: (p) => rpcOp('list', {path: p})}),
    st: {mcp: null},
    toast: (m) => toast(m),
    errMsg,
    render: () => {}
  });
  /* keep a live view alive across the app's redraws (render() swaps #view's HTML; CCV re-mounts the same host) */
  window.ccvSlot = (name, tab, opt) => window.CCV ? CCV.slot(name, tab, opt) : '<div class="loading">Loading…</div>';
})();
