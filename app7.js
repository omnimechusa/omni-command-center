'use strict';

/* Artifact Wrap-Up tables expose a filter, sortable columns and source links. */
const wrapRowsNative11 = wRows;
const wrapTableState11 = {};
wRows = function (cols, rows) {
  const key = sub() + ':' + cols.join('|'), state = wrapTableState11[key] || {column:null, descending:false};
  const ordered = rows.slice().sort((a, b) => {
    if (state.column === null) return 0;
    const compare = wCellTxt(a[state.column]).localeCompare(wCellTxt(b[state.column]));
    return state.descending ? -compare : compare;
  });
  return `<section data-wrap-table11><div class="toolbar"><input data-wrap-filter11 placeholder="Filter this section" aria-label="Filter wrap-up rows"><span class="muted">${rows.length} rows</span></div>` +
    `<div class="acts">${cols.map((column, index) => `<button class="btn" data-x="wrapSort11" data-table="${esc(key)}" data-column="${index}">${esc(column)}${index === state.column ? state.descending ? ' ▼' : ' ▲' : ''}</button>`).join('')}</div>` +
    '<div data-wrap-rows11>' + ordered.map(row => {
      const links = row.flatMap(cell => cell.links || []).filter(link => /^https?:\/\//i.test(link.h));
      return '<div data-wrap-row11>' + wrapRowsNative11(cols, [row]) +
        (links.length ? '<div class="acts">' + links.map(link => `<a class="btn" href="${esc(link.h)}" target="_blank" rel="noopener noreferrer">${esc(link.t || 'Open source')}</a>`).join('') + '</div>' : '') + '</div>';
    }).join('') + '</div></section>';
};
X.wrapSort11 = ({column, table}) => {
  const key = table, previous = wrapTableState11[key];
  wrapTableState11[key] = {column:Number(column), descending:previous?.column === Number(column) && !previous.descending};
  render();
};
document.addEventListener('input', event => {
  if (!event.target.matches('[data-wrap-filter11]')) return;
  const needle = event.target.value.trim().toLocaleLowerCase();
  event.target.closest('[data-wrap-table11]').querySelectorAll('[data-wrap-row11]').forEach(row => {
    row.hidden = !row.textContent.toLocaleLowerCase().includes(needle);
  });
});

/* Round 11 artifact views. Keep approvals and writes on their existing routes. */
V.finance_log = async () => ccvSlot('qbo', 'log');
V.construction_permitdesk = async () => `<div id="toolin" data-k="">
  <p id="toolstat" class="s" role="status">Loading Permit Desk…</p>
  <div id="tooltabs" class="seg"></div>
  <iframe id="toolframe" class="toolin" title="Permit Desk"></iframe>
</div>`;
W.construction_permitdesk = () => toolInline('permits');

const existingToolInline11 = toolInline;
toolInline = async key => {
  if (key !== 'proposal') return existingToolInline11(key);
  const frame = document.getElementById('toolframe');
  const status = document.getElementById('toolstat');
  if (!frame) return;
  try {
    const [shell, permits] = await Promise.all([
      data('tool.proposal.shell', () => spText(board('cc/apptools/round11/proposal.html')), 15),
      data('tool.proposal.permits', () => spText(board('cc/apptools/round11/proposal-permits.js')), 5),
    ]);
    const marker = '<!-- OMNI_PERMITS_RUNTIME -->';
    if (!shell.includes(marker)) throw new Error('The Proposal package is missing its permit source marker.');
    if (!frame.isConnected) return;
    const escaped = permits.replace(/<\/script/gi, '<\\/script');
    const html = shell.replace(marker, () => '<script>' + escaped + '</script>');
    const url = URL.createObjectURL(new Blob([html], {type:'text/html'}));
    frame.addEventListener('load', () => URL.revokeObjectURL(url), {once:true});
    toolFrame = frame;
    frame.src = url;
    if (status) status.textContent = '';
  } catch (error) {
    if (status?.isConnected) status.textContent = error.message;
  }
};

function blockedChannels11(posts) {
  return posts.filter(post => post.status === 'needs channel' || post.metaStatus === 'failed');
}

function metaReceipts11(posts) {
  const social = posts.filter(post => /^(facebook|instagram)$/i.test(post.channel || ''));
  if (!social.length) return '';
  return '<h2>Meta publishing status</h2>' + social.map(post => {
    const state = post.metaStatus || (String(post.scheduledIn || '').startsWith('meta:') ? 'scheduled' : post.status === 'posted' ? 'posted (queue receipt)' : 'not scheduled');
    return `<article class="card"><div class="t">${esc(post.title || post.id)}</div><div class="s">${esc(post.channel)} · ${esc(state)}</div>${post.metaReason ? `<p>${esc(post.metaReason)}</p>` : ''}</article>`;
  }).join('');
}

function channelCards11(posts) {
  const blocked = blockedChannels11(posts);
  if (!blocked.length) return '';
  return '<h2>Needs channel</h2>' + blocked.map(post => `<article class="card flag">
    <div class="t">${esc(post.title || 'Approved post')}</div>
    <div class="s">${esc(post.channel)} · ${esc(post.date || 'No date')}</div>
    <p>${esc(post.scheduleNote || 'Configure this publishing channel.')}</p>
    <button class="btn" data-x="go" data-tab="marketing" data-s="content">Open Content Queue</button>
  </article>`).join('');
}

const marketingNeeds11 = V.marketing_act;
V.marketing_act = async () => {
  const html = await marketingNeeds11();
  return channelCards11(await mPosts()) + html;
};

const contentQueue11 = V.marketing_content;
let detailedContent11 = false;
X.contentLayout11 = ({mode}) => {
  detailedContent11 = mode === 'artifact';
  render();
};
window.CC.requestContentWork = (action, detail) => {
  if (!['rerun', 'approved-finding'].includes(action)) throw new Error('Unknown content request');
  const title = action === 'rerun' ? 'Run the site check' : 'Work the approved systems finding';
  return queueAdd({kind:'ask', title, text:title + '. ' + detail,
    project:'AI Branding/Online Presence Optimization'});
};
window.CC.listContentPhotos = async path => {
  if (!/^Marketing\/Social Media\/BuildOps Photos(?:\/[\da-z-]+)*$/i.test(path)) throw new Error('Invalid photo folder');
  const rows = await pageItems1204(spItem(path) + '/children?$select=name,id,size,folder,file&$top=200');
  return rows.map(item => ({name:item.name,id:item.id,size:item.size,type:item.folder?'folder':'file'}));
};
window.CC.contentPhoto = async (id, size) => {
  if (DEMO || !/^[0-9A-Z]{34}$/.test(id)) return '';
  const thumb = size <= 420 ? 'medium' : 'large';
  const response = await g('/drives/' + C.driveId + '/items/' + id + '/thumbnails/0/' + thumb);
  return /^https:\/\//i.test(response?.url || '') ? response.url : '';
};
V.marketing_content = async () => {
  if (detailedContent11) {
    return '<button class="btn" data-x="contentLayout11" data-mode="summary">Back to queue summary</button>' +
      ccvSlot('content', 'queue');
  }
  const [html, posts] = await Promise.all([contentQueue11(), mPosts()]);
  const blocked = blockedChannels11(posts);
  const drafts = posts.filter(post => post.status === 'drafted on site');
  return '<button class="btn" data-x="contentLayout11" data-mode="artifact">Open full Content Queue</button>' +
    (blocked.length ? '<h2>Needs channel</h2>' + blocked.map(post => `<article class="card flag">
    <div class="t">${esc(post.title || 'Approved post')}</div>
    <div class="s">${esc(post.channel)} · ${esc(post.date || 'No date')}</div>
    <p>${esc(post.scheduleNote || 'Configure this publishing channel.')}</p>
    <button class="btn" data-x="retryChannel11" data-id="${esc(post.id)}">Retry after connecting</button>
  </article>`).join('') : '') + html + metaReceipts11(posts) +
    (drafts.length ? '<h2>Drafted on site</h2>' + drafts.map(postCard).join('') : '');
};

X.retryChannel11 = async ({id}) => {
  const doc = (await mPosts()).find(post => post.id === id);
  if (doc?.status !== 'needs channel' && doc?.metaStatus !== 'failed') throw new Error('This item changed. Refresh the queue.');
  await dbUpdate('content', 'posts', id, {status:'approved', metaStatus:'', metaReason:'', scheduleNote:'Ready to retry after connecting the channel.'});
  toast('Returned to the approved queue');
  render();
};
