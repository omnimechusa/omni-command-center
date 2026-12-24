# Round 52 scope — 2026-12-23

Only Sales follow-up screens and their required data, action, count and release contracts may change. No live actions, sends, network, git, tests or installs in this worker. The host owns verification, review and the PR. No deletions.

1. Daily lists, data isolation, dates and seats > app31-sales.js (follow-up renderer, daily load and actions), lib/sales31.js (daily projection and validation) > Call today, Email today and the unchanged legacy list in All open bids; private invoice rows only for Tom.
2. Outcomes and safe persistence > app31-sales.js (daily saves), tools/pc31/sales_actions31.py (existing sales request validator and merger) > call outcomes and Skip persist through existing compare/version/merge/readback and attributed request paths.
3. Grouped compose > lib/sales-send31.js (existing guarded composer), app31-sales.js (editable cards and topics) > exact topic removal, guarded status reads, drafts, explicit human send and covered follow-up timestamps. Worker never invokes these live actions.
4. Real counts and grouped Needs You > app31-badges.js (count owner), app34.js (existing Needs You aggregation), app.js (paintNav optional total hook only) > one daily follow-up card, replacing only covered follow-ups. The shared navigation needs this small hook to replace the Sales primary badge without changing Service Sales subtab counts.
5. Phone > cc-ui/design39.css (Sales-only daily layout and Leads handle) > one column, 44px actions and clear Submitted button at 390px.
6. Contracts > tools/locked/round52.cjs, tools/pc31/test_sales_actions31.py, tools/locked/baseline.json, package.json (append locked command only) > synthetic behavior, concurrent saves and browser contracts for host/GitHub execution; no old test weakened. Refresh only the source hashes for files explicitly authorized above after source review; keep every old rule, source entry and assertion. The new contract covers the Round 52 behavior replacing those source snapshots.
7. Release > version.json, sw.js, index.html, manifest.webmanifest, package.json > v167 to v168 using existing version fields and asset queries only.
8. Memory > RULES.md (append Round 52 status/rules only), SCOPE-52.md > public-safe implementation and outstanding verification. Report and AUTO team-change line stay in final reply.

The exact file shape supplied in the task is authoritative for implementation; the separate money-list procedure is unavailable without network access. No public fixture contains monetary values. No dispatcher, plugin, shift, payroll, unrelated tabs or dependency changes.
