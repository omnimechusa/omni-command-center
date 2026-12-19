/* Shared controls and navigation for the public shell and installed board. */
'use strict';
(() => {
  const nav = document.getElementById('sub');
  const fixed = {
    command: ['todo', 'today', 'email', 'work', 'personal'],
    construction: ['act', 'week', 'materials', 'visits', 'field'],
    service: ['act', 'dispatch', 'materials', 'reports'],
    sales: ['act', 'followups'],
    marketing: ['site', 'content', 'systems', 'ideas', 'reviews', 'leads'],
    permits: ['review', 'insp', 'permits'],
    bonus: ['commissions', 'review']
  };
  const previousSubs = subsOf;
  subsOf = function (area) {
    const rows = previousSubs(area);
    const first = fixed[area] || [];
    const rank = key => first.includes(key) ? first.indexOf(key) : first.length;
    const notice = key => Number(BADGE[area + '_' + key]) || 0;
    return [...rows].sort(([a], [b]) => rank(a) - rank(b) || Number(notice(b)>0) - Number(notice(a)>0));
  };

  let sections = [];
  function addJump() {
    nav.querySelector('.jump-menu34')?.remove();
    if (sections.length < 2 || !sections[0].node.isConnected) return;
    const menu = document.createElement('select');
    menu.className = 'jump-menu34';
    menu.setAttribute('aria-label', 'Jump to section');
    menu.add(new Option('Jump to section', ''));
    sections.forEach(({label}, index) => menu.add(new Option(label, String(index))));
    menu.onchange = () => {
      if (menu.value === '') return;
      const {node} = sections[Number(menu.value)];
      for (let parent = node; parent && parent !== view; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
      node.scrollIntoView({block: 'start'});
      menu.value = '';
    };
    nav.prepend(menu);
  }

  function decorate() {
    const root = view.querySelector(':scope > .drawer-shell18 > .drawer-main18') || view;
    sections = [...root.querySelectorAll(':scope > details, :scope > .section31, :scope > h2, :scope > section')]
      .map(node => ({node, label: (node.matches('h2') ? node : node.querySelector(':scope > summary, :scope > h2'))?.textContent.trim()}))
      .filter(({label}) => label && label.length <= 100)
      .slice(0, 12);
    sections.forEach(({node}) => { node.dataset.jump34 = ''; });
    addJump();

    for (const row of root.querySelectorAll('.card :is(.s,.p), .card > p')) {
      if (!row.children.length && /^no work recorded\.?$/i.test(row.textContent.trim())) row.hidden = true;
    }
    for (const heading of root.querySelectorAll('h2,h3,.t,summary,[data-job-number]')) {
      const first = heading.firstChild;
      if (first?.nodeType !== Node.TEXT_NODE) continue;
      const match = first.data.match(/^(?:Job\s+)?#\s*(?:SA[- ]?)?\d{4,9}\b/i);
      if (!match) continue;
      const number = document.createElement('span');
      number.className = 'job-number34';
      number.textContent = match[0];
      first.deleteData(0, match[0].length);
      heading.prepend(number);
    }
    for (const button of root.querySelectorAll('[data-x="error24"][data-action="fix"], [data-x="system24"][data-action="fix"], [data-x="rqdraft"]')) {
      if (!/^fix it$/i.test(button.textContent.trim())) continue;
      button.dataset.fix34 = '';
      const card = button.closest('.card');
      if (card && !card.classList.contains('fix-card34') && !card.parentElement.closest('.card, table')) {
        card.classList.add('fix-card34');
        card.parentElement.insertBefore(card, card.parentElement.querySelector(':scope > .card') || card);
      }
    }
  }

  const draw = drawer18;
  drawer18 = function (id, label, count, body, main) {
    const html = draw(id, label, count, body, main);
    if (label !== 'Needs attention' && label !== 'Leads') return html;
    const open = store.get('drawer18.' + id, matchMedia('(min-width: 900px)').matches);
    const template = document.createElement('template');
    template.innerHTML = html;
    const shell = template.content.firstElementChild;
    shell.classList.toggle('drawer-open18', open);
    shell.querySelector('.drawer-panel18').hidden = !open;
    const toggle = shell.querySelector('.drawer-edge18');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-controls', 'drawer-panel18-' + id);
    return shell.outerHTML;
  };

  const paint = paintNav;
  paintNav = function () {
    paint();
    if (cur.tab !== 'command') nav.querySelector('[data-s="act"]')?.remove();
    addJump();
  };
  const previousRender = render;
  render = async function (...args) {
    await previousRender.apply(this, args);
    decorate();
  };
})();

/* Command aggregates the existing role-scoped action sources. */
(() => {
  const renderToday=V.command_today;
  V.command_today=async function () {
    const identity=CCProfiles.epoch;
    const [html,messages]=await Promise.all([renderToday(),CCProfiles.owner()?L.checkins().catch(()=>[]):[]]);
    CCProfiles.stable(identity);
    const doc=new DOMParser().parseFromString(html,'text/html');
    const previous=doc.querySelector('.dashboard24');
    if (!previous) return html;
    const now=Date.now();
    const checkins=messages.filter(m=>Date.parse(m.receivedDateTime)>now-3*86400000)
      .flatMap(m=>parseCheckins(m).map(r=>String(r.title||'')).filter(Boolean));
    const panels=new Map(main18.filter(tab=>CCProfiles.allowedTab(tab)).map(tab=>[tab,[]]));
    const seen=new Set();
    const countRows=(tab, rows)=>{
      for(const row of rows) {
        const key=tab+'|'+row.textContent.trim();
        if (!seen.has(key)) {
          seen.add(key);
          panels.get(tab)?.push(row.outerHTML);
        }
      }
    };
    for(const row of previous.querySelectorAll('[data-x="openItem24"]')) {
      if(row.dataset.s==='checkins'&&!checkins.some(title=>row.textContent.trim().startsWith(title)))continue;
      countRows(row.dataset.tab,[row]);
    }
    if(!CCProfiles.owner())countRows('command',previous.querySelectorAll('.dashboard-scroll24 > :is(article,button,a)'));
    const inventory=[];
    for(const [tab,rows] of panels) {
      const name=names18[tab]||tab;
      const existing=new Set([...previous.querySelectorAll('[data-x="openItem24"][data-tab="'+tab+'"]')].map(n=>n.dataset.s));
      for(const [key,label] of subsOf(tab)) {
        if (['act','today','checkins'].includes(key) || existing.has(key)) continue;
        const count=Number(BADGE[tab+'_'+key]);
        if(count>0)rows.push('<button class="btn" data-x="go" data-tab="'+esc(tab)+'" data-s="'+esc(key)+'">'+esc(label)+' ('+count+')</button>');
      }
      inventory.push({tab,name,rows});
    }
    const summary='<div class="needs-summary34" aria-label="Needs You by board">'+inventory.map(({tab,name,rows})=>
      '<a class="btn" href="#needs34-'+esc(tab)+'">'+esc(name)+' <b>'+rows.length+'</b></a>').join('')+'</div>';
    const boxes='<div class="dashboard24 needs-board34">'+inventory.map(({tab,name,rows})=>
      '<section class="dashboard-box24" id="needs34-'+esc(tab)+'"><h2>'+esc(name)+'</h2><div class="dashboard-scroll24">'+(rows.join('')||'<p>No items awaiting you.</p>')+'</div></section>').join('')+'</div>';
    const errors=previous.querySelector('.band24-source-errors')?.outerHTML||'';
    previous.insertAdjacentHTML('beforebegin',summary+boxes+errors);
    previous.remove();
    return doc.body.innerHTML;
  };
})();
