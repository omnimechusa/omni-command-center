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
      status:'new', createdAt:now, _at:now, from:'command center app', seat
    };
  }

  root.CCQueue = {update, request};
})(globalThis);
