(function (root) {
  'use strict';
  const icons = {command:'◎', wrap:'☰', construction:'⚒', sales:'✎', finance:'$', marketing:'✦', tools:'⚙'};
  const cards = '.card,.kpi,.tile,.dash,.metric,.panel';
  const actionLabels = /^(approve|reply(?: all)?|send|review|resolve|fix|assign|check|record|mark|add|save|draft|open|run|edit|start|confirm|apply|pay|queue|create|acknowledge|complete)\b/i;
  const negative = /^(delete|reject|cancel|remove|skip|dismiss|undo|void|file|archive|drop)\b/i;
  const actionState = /\b(needs? (?:you|tom|approval|your (?:approval|attention|ok)|action)|waiting on (?:you|tom)|past due|overdue|payroll short)\b/i;
  const waitingState = /\b(due soon|waiting|pending|follow[- ]?up|scheduled|due today|upcoming)\b/i;
  const topButtons = '#tabs button, #top:not(header) button';
  const subButtons = '#sub button, #subs button';
  const primaryCandidates = '.btn.pri,.btn.go,.btn.primary,.btn.cc-primary,[data-primary]';
  const infoKeys = new Set(['inbox','drafts','dash','seats','kpis','jobs','reports','cash','pl','ar','ap','plan','score','paymix','tools','log','standout','uniforms','posted','history','calendar']);
  function section(label) {
    const value = String(label || '').toLowerCase();
    return value.match(/command|today|wrap|construction|sales|bids?|finance|marketing|tools/)?.[0]
      .replace('today','command').replace(/^bids?$/,'sales') || '';
  }

  function labelWithoutBadge(button) {
    return [...button.childNodes].filter(node => node.nodeType !== 1 || !node.matches('.n,.badge,i'))
      .map(node => node.textContent).join('').trim();
  }

  function badge(button, value, action) {
    let node = [...button.children].find(el => el.matches('.n,.badge'));
    const count = Number(value);
    if (!Number.isFinite(count) || count <= 0) {
      if (node) {
        node.hidden = true;
        node.removeAttribute('aria-label');
      }
      return;
    }
    if (!node) {
      node = document.createElement('span');
      node.className = button.closest('#tabs,#sub') ? 'n' : 'badge';
      button.append(node);
    }
    if (node.textContent !== String(count)) node.textContent = count;
    node.hidden = false;
    node.classList.add('cc-count');
    node.classList.toggle('cc-action', Boolean(action));
    node.setAttribute('aria-label', count + (action ? ' awaiting your action' : ' items'));
  }

  function desktopNav() {
    const selected = [...document.querySelectorAll(topButtons)].find(button => button.matches('.on,[aria-selected="true"],[aria-current="page"]'));
    const current = section(selected?.dataset.ccSection || selected?.dataset.tab || (selected && labelWithoutBadge(selected)));
    if (current) document.body.dataset.ccSection = current;
    document.querySelectorAll('#top:not(header),#subs').forEach(el => el.classList.add('cc-nav'));
    document.querySelectorAll(topButtons).forEach(button => {
      const name = labelWithoutBadge(button);
      const key = section(button.dataset.tab || name);
      button.dataset.ccSection = key || 'wrap';
      button.dataset.ccIcon = icons[key] || '•';
      if (name && !button.getAttribute('aria-label')) button.setAttribute('aria-label', name);
      if (name && !button.title) button.title = name;
    });
    document.querySelectorAll(topButtons + ',' + subButtons).forEach(button => {
      const node = [...button.children].find(el => el.matches('.n,.badge'));
      if (!node) return;
      const label = labelWithoutBadge(button);
      const isTop = button.closest('#top');
      const action = actionState.test(label) || node.matches('.cc-action,.red,.hot,[data-action="true"]') ||
        (isTop && !node.classList.contains('cc-count') && /command|construction|sales|finance|marketing/i.test(label) && !node.matches('.info,[data-info="true"]'));
      badge(button, Number.parseInt(node.textContent, 10), action);
    });
  }

  function desktopBrand(main) {
    let header = document.querySelector('.cc-brand-header,.topline,header:has(.brand),header:has(h1),header');
    if (!header) {
      header = document.createElement('header');
      main.before(header);
    }
    header.classList.add('cc-brand-header');
    let brand = header.querySelector('.brand');
    if (!brand) {
      brand = document.createElement('div');
      brand.className = 'brand';
      brand.innerHTML = '<span class="cc-brand-title">Command Center</span>';
      header.prepend(brand);
    }
    if (!brand.querySelector('.cc-brand-lockup')) {
      brand.querySelector('.cc-logo')?.remove();
      const logo = document.createElement('span');
      logo.className = 'cc-brand-lockup';
      logo.setAttribute('role','img');
      logo.setAttribute('aria-label','Omni Mechanical');
      brand.prepend(logo);
    }
    if (!document.querySelector('.cc-brand-footer')) {
      const footer = document.createElement('footer');
      footer.className = 'cc-brand-footer';
      footer.innerHTML = '<span class="cc-brand-mark" aria-hidden="true"></span><span>Omni Mechanical - built in-house</span>';
      main.after(footer);
    }
  }

  function surface(card) {
    if (card.matches('[data-cc-light],.cc-watermarked,.mailbody')) return;
    const match = getComputedStyle(card).backgroundColor.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
    if (match && Math.min(...match.slice(1, 4).map(Number)) >= 238 && (match[4] === undefined || +match[4] > .85)) {
      card.dataset.ccLight = '';
      card.classList.add('cc-watermarked');
    }
  }

  function state(card) {
    const labels = [...card.querySelectorAll(':scope > .pill,:scope > .chip,:scope > .row .pill,:scope > .top .pill,:scope > .cardhead .chip,:scope > .l,:scope > small')];
    const text = labels.map(el => el.textContent).join(' ');
    const value = card.querySelector(':scope > .v,:scope > b,:scope > .value');
    if (card.matches('.kpi,.metric,.tile,.dash') && /^0(?:[.,]0+)?\s*%?$/.test(value?.textContent.trim() || '')) return 'info';
    if (card.matches('.you,.bad,.danger,.needs-you,.p-you,[data-needs-tom="true"]') || actionState.test(text)) return 'action';
    if (card.matches('.flag,.warn,.waiting,.soon,.p-wait') || waitingState.test(text)) return 'waiting';
    return 'info';
  }

  function actionStyle(card) {
    const actions = [...card.querySelectorAll('.acts > :is(button,a),.actions > :is(button,a)')]
      .filter(button => button.closest(cards) === card && !negative.test(button.textContent.trim()) && !button.hidden);
    const primary = actions.find(button => button.classList.contains('cc-primary')) ||
      actions.find(button => button.matches(primaryCandidates)) ||
      actions.find(button => actionLabels.test(button.textContent.trim()));
    card.querySelectorAll('.cc-primary').forEach(button => {
      if (button.closest(cards) === card && button !== primary) button.classList.remove('cc-primary');
    });
    if (primary) {
      primary.classList.add('cc-primary');
      /* Keep the visual order and keyboard order the same. Never move a focused action. */
      if (primary.parentElement.lastElementChild !== primary && !primary.matches(':focus-within') &&
          !primary.parentElement.contains(document.activeElement)) primary.parentElement.append(primary);
    }
  }

  function present(main = document.getElementById('view') || document.getElementById('main') || document.querySelector('main')) {
    if (!main) return;
    const body = document.body;
    const desktop = main.id !== 'view' && !body.classList.contains('cc-phone');
    body.classList.add('cc-design', desktop ? 'cc-desktop' : 'cc-phone');
    if (desktop) {
      main.classList.add('cc-main','cc-flow-grid');
      desktopBrand(main);
      desktopNav();
    }
    const containers = [...main.querySelectorAll(cards)];
    const siblings = new Map();
    const whiteSelector = '.mailbody,.reply,.tbl,.tablebox,.cc-watermarked';
    for (const element of [...containers, ...document.querySelectorAll(whiteSelector)]) surface(element);
    for (const card of containers) {
      const parent = card.parentElement;
      const index = siblings.get(parent) || 0;
      siblings.set(parent,index + 1);
      card.classList.add('cc-card');
      card.toggleAttribute('data-cc-alt', Boolean(index % 2));
      const next = state(card);
      if (card.dataset.ccState !== next) card.dataset.ccState = next;
      actionStyle(card);
    }
    for (const button of main.querySelectorAll(':scope > .acts > .btn.pri,:scope > .acts > .btn.go')) {
      if (!button.previousElementSibling?.classList.contains('cc-primary')) button.classList.add('cc-primary');
    }
    const metrics = main.querySelector('.kpis,.metrics,.stats');
    if (metrics) metrics.classList.add('cc-layout-metrics');
    const values = main.querySelectorAll('.kpi .v,.metric>b,.dash>.v,.dash>.value,.tile>.v,.stat>.value');
    const hero = [...values].find(node => /^\s*[−+–-]?\s*[$£€]?\s*\d[\d,.]*(?:\s*(?:[%KMB]|\/\s*\d+))?\s*$/i.test(node.textContent));
    for (const node of main.querySelectorAll('.cc-hero')) if (node !== hero) node.classList.remove('cc-hero');
    if (hero) {
      hero.classList.add('cc-hero');
      hero.parentElement.classList.add('cc-layout-metric');
    }
    for (const el of main.querySelectorAll('.empty,.cc-empty')) {
      if (/^(?:✓\s*)?(?:all clear|nothing needs|none waiting|no .+(?:waiting|need))/i.test(el.textContent.trim())) el.classList.add('cc-clear');
    }
    for (const el of main.querySelectorAll('.v,.value,.pct,.percent,td')) {
      const match = el.textContent.trim().match(/^(-?\d+(?:\.\d+)?)\s*%$/);
      if (!match || el.querySelector('progress') || el.parentElement.querySelector(':scope > .bar,:scope > .progress')) continue;
      const progress = document.createElement('progress');
      progress.className = 'cc-percent';
      progress.value = Math.min(100, Math.max(0, Number(match[1])));
      progress.max = 100;
      progress.setAttribute('aria-hidden','true');
      el.append(progress);
    }
    for (const el of main.querySelectorAll('a,span,b,small,button,i,.v,.value,.amt')) {
      const css = getComputedStyle(el);
      const isNeon = css.color === 'rgb(57, 255, 20)';
      if (isNeon && (parseFloat(css.fontSize) < 16 || el.closest('.cc-watermarked,[data-cc-light]'))) el.classList.add('cc-small-neon');
    }
  }

  function watchDesktop() {
    const main = () => document.getElementById('main') || document.querySelector('main');
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; present(main()); });
    };
    new MutationObserver(update).observe(document.body,{childList:true,subtree:true,characterData:true});
    document.addEventListener('click',event => {
      if (event.target.closest('#top,#subs')) update();
    });
    update();
  }

  document.addEventListener('load', event => {
    const frame = event.target;
    if (!frame.matches?.('iframe[src^="blob:"]')) return;
    const inner = frame.contentDocument;
    if (!inner?.body || inner.getElementById('cc-tool-watermark')) return;
    const win = frame.contentWindow;
    const bg = win.getComputedStyle(inner.body).backgroundColor;
    const fg = win.getComputedStyle(inner.body).color;
    const white = /^rgb\\(25[0-5], 25[0-5], 25[0-5]\\)$/.test(bg);
    const darkInk = Math.max(...(fg.match(/\\d+/g) || []).slice(0,3).map(Number)) < 80;
    if (!white && !(bg === 'rgba(0, 0, 0, 0)' && darkInk)) return;
    const watermark = getComputedStyle(document.documentElement).getPropertyValue('--cc-watermark');
    const css = inner.createElement('style');
    css.id = 'cc-tool-watermark';
    css.textContent = 'body{background-image:'+watermark+';background-repeat:no-repeat;'+
      'background-position:right 16px bottom 16px;background-size:72px auto;padding-bottom:76px}';
    inner.head.append(css);
  }, true);

  root.CCPresentation = {present, badge, infoKeys, watchDesktop};
})(globalThis);
