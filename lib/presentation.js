(function () {
  'use strict';
  function badge(button, value, action) {
    let node = [...button.children].find(el => el.matches('.n,.badge'));
    if (!node) {
      node = document.createElement('span');
      node.className = button.closest('#tabs,#sub') ? 'n' : 'badge';
      button.append(node);
    }
    const count = Number.parseInt(value, 10) || 0;
    if (node.textContent !== String(count)) node.textContent = count;
    node.classList.add('cc-count');
    node.classList.toggle('cc-action', Boolean(count && action));
    node.setAttribute('aria-label', count + (count && action ? ' awaiting your action' : ' items'));
  }
  function present(root = document) {
    const mark = root.querySelector('.cc-brand-header .brand,#top .brand,.topline .brand,header .brand');
    if (mark && !mark.querySelector('.cc-logo')) {
      const logo = document.createElement('span');
      logo.className = 'cc-logo';
      logo.setAttribute('aria-hidden', 'true');
      mark.prepend(logo);
    }
    for (const el of root.querySelectorAll('.card,.tile,.panel,.kpi,.dash,.metric,.tbl,.mailbody,.reply,.tablebox')) {
      const rgb = getComputedStyle(el).backgroundColor.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
      const white = rgb && Math.min(...rgb.slice(1, 4).map(Number)) >= 238 && (rgb[4] === undefined || +rgb[4] > .85);
      el.classList.toggle('cc-watermarked', Boolean(white));
    }
    for (const el of root.querySelectorAll('.empty,.cc-empty')) {
      if (/^(?:✓\s*)?(?:all clear|nothing needs|none waiting|no .+(?:waiting|need))/i.test(el.textContent.trim())) el.classList.add('cc-clear');
    }
    for (const el of root.querySelectorAll('.v,.value,.pct,.percent,td')) {
      const match = el.textContent.trim().match(/^(-?\d+(?:\.\d+)?)\s*%$/);
      if (!match || el.querySelector('progress') || el.parentElement.querySelector(':scope > .bar,:scope > .progress')) continue;
      const progress = document.createElement('progress');
      progress.className = 'cc-percent';
      progress.max = 100;
      progress.value = Math.min(100, Math.max(0, Number(match[1])));
      progress.setAttribute('aria-hidden', 'true');
      el.append(progress);
    }
    for (const el of root.querySelectorAll('.v,.value,.amt,.number')) {
      const color = getComputedStyle(el).color;
      el.classList.toggle('cc-number', ['rgb(57, 255, 20)','rgb(255, 49, 49)','rgb(255, 204, 51)'].includes(color));
    }
  }
  window.CCPresentation = {present, badge};
})();

