# Round 70 scope
R70-1 > `cc-ui/design39.js` (sizing watcher only), `tools/locked/round70.cjs`, `package.json`, `RULES.md`, version pins > nothing changes on screen. Pages stop measuring their own cards over and over.

R70-2 > `cc-ui/design39.js` (render wrapper), `cc-ui/core.js` (Sales list marker) > no blank page during a background refresh.

R67-1 > `cc-ui/finance.js` > a P&L for picked months no longer says its comparison is missing; that line shows only on periods that have one.

R69-1 > `lib/lead-sources.js` > section counts on Marketing > Leads count the leads only, and the two count lists carry no zero badge.
