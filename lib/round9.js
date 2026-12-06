(function (root) {
  'use strict';
  const symbols = {money:'$', schedule:'◷', alerts:'!', content:'✦', tools:'⚒'};
  const defaults = {construction:'schedule', service:'schedule', sales:'schedule', wrap:'schedule',
    finance:'money', marketing:'content', tools:'tools', command:'alerts'};
  function present(main, tab, page) {
    if (!main) return;
    for (const card of main.querySelectorAll('.cc-card')) {
      const caption = card.querySelector(':scope > :is(.l,.t,h3),:scope > .row > .t');
      const label = caption?.textContent.trim() || '';
      const numeric = card.querySelector(':scope > .v');
      let kind = defaults[tab] || 'alerts';
      if (/cash|revenue|billing|balance|margin|payable|receivable|overhead|profit/i.test(label)) kind = 'money';
      else if (/alert|past due|exception|incident|needs you|awaiting approval/i.test(label)) kind = 'alerts';
      else if (/calendar|scheduled|delivery|due in|time slot|appointments|bids due/i.test(label)) kind = 'schedule';
      else if (tab === 'command' && page === 'dash') kind = 'tools';
      card.dataset.ccKind = kind;
      card.dataset.ccKindIcon = symbols[kind];
      if (!numeric) continue;
      if (card.matches('.bad,.danger,.red') || numeric.matches('.bad,.neg,.dn')) numeric.dataset.ccNumber = 'bad';
      else if (card.matches('.good,.ok,.pos') || numeric.matches('.good,.pos,.up')) numeric.dataset.ccNumber = 'good';
    }
  }
  root.CCRound9 = {present};
})(globalThis);
