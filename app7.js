'use strict';

/* Round 11 artifact views. Keep approvals and writes on their existing routes. */
V.finance_log = async () => ccvSlot('qbo', 'log');
V.construction_permitdesk = async () => `<div id="toolin" data-k="">
  <p id="toolstat" class="s" role="status">Loading Permit Desk…</p>
  <div id="tooltabs" class="seg"></div>
  <iframe id="toolframe" class="toolin" title="Permit Desk"></iframe>
</div>`;
W.construction_permitdesk = () => toolInline('permits');

function blockedChannels11(posts) {
  return posts.filter(post => post.status === 'needs channel');
}

function channelCards11(posts) {
  const blocked = blockedChannels11(posts);
  if (!blocked.length) return '';
  return '<h2>Needs channel</h2>' + blocked.map(post => `<article class="card flag">
    <div class="t">${esc(post.title || 'Approved post')}</div>
    <div class="s">${esc(post.channel)} · ${esc(post.date || 'No date')}</div>
    <p>${esc(post.scheduleNote || 'Connect this publishing channel in Buffer.')}</p>
    <button class="btn" data-x="go" data-tab="marketing" data-s="content">Open Content Queue</button>
  </article>`).join('');
}

const marketingNeeds11 = V.marketing_act;
V.marketing_act = async () => {
  const html = await marketingNeeds11();
  return channelCards11(await mPosts()) + html;
};

const contentQueue11 = V.marketing_content;
V.marketing_content = async () => {
  const [html, posts] = await Promise.all([contentQueue11(), mPosts()]);
  const blocked = blockedChannels11(posts);
  const drafts = posts.filter(post => post.status === 'drafted on site');
  return (blocked.length ? '<h2>Needs channel</h2>' + blocked.map(post => `<article class="card flag">
    <div class="t">${esc(post.title || 'Approved post')}</div>
    <div class="s">${esc(post.channel)} · ${esc(post.date || 'No date')}</div>
    <p>${esc(post.scheduleNote || 'Connect this publishing channel in Buffer.')}</p>
    <button class="btn" data-x="retryChannel11" data-id="${esc(post.id)}">Retry after connecting</button>
  </article>`).join('') : '') + html +
    (drafts.length ? '<h2>Drafted on site</h2>' + drafts.map(postCard).join('') : '');
};

X.retryChannel11 = async ({id}) => {
  const doc = (await mPosts()).find(post => post.id === id);
  if (doc?.status !== 'needs channel') throw new Error('This item changed. Refresh the queue.');
  await dbUpdate('content', 'posts', id, {status:'approved', scheduleNote:'Ready to retry after connecting the channel.'});
  toast('Returned to the approved queue');
  render();
};
