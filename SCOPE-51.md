# Round 51 · main d2aaa8f · v166
PC paths below are under C:/OmniAgent. Evidence stays under local/proof/51. Only the requested review samples and final report go to Omni Board Private.

|Items|Files and functions|Visible change|
|---|---|---|
|A1|private/buildops-forms40/forms_refresh.py read_forms, refresh, app3.js formsView, app34.js Needs|Separate slow and signed-out states, count real forms and show one login request only if signed out.|
|A2–3 B1–3|incidents/repair_requests.py tick and receipt, incidents/pull_incidents.py sources, app24.js systemCard24, cc-ui/board.js and lib/board31.js routing|Plain names and effects, receipt-aware approvals, next shift and outcome, technical details collapsed. Read broker receipts only unless a failure is observed.|
|A4–5|runner/src/ideas_pipeline.py, ideas_inputs28.py, qualification.py, reply_quality.py, reply_pipeline.py|Review available sources, record missing Teams, require quoted facts and questions in private samples. Keep reply automation off.|
|C1–6 J1–3|app34.js, app24.js, app27.js, app31-shell.js, app35.js, app2.js, app18.js, cc-ui/board.js, cc-ui/design39.css, lib/board31.js Needs, badges, email and waiting|Only Tom actions, consistent mail count, clear reasons and controls, stacked waiting input.|
|D E1–4|cc-ui/core.js shortDate and bubbles, cc-ui/board.js, design39.js, design39.css, ops.js, finance.js, app3.js, app17.js, app21.js, app31-pages.js, app35.js, app4.js, app5.js|Calendar dates in visible text, compact facts in named views, no repeated shells or internal chip numbers.|
|F1–7|app3.js, app17.js, app27.js, app31-timecards.js, app34.js, app35.js, cc-ui/ops.js, design39.css, maint/pull.py photo_index|Separate closed KPIs and old orders, judge lunches by day, resize gallery, align forms and explain missing photos.|
|G1–2 H1–3|app4.js, app5.js, app6.js, app22.js, app24.js, app31-pages.js, app34.js, app35.js, cc-ui/finance.js, board.js, design39.css|Explain balances without changing totals, separate headings, surface verified contacts or contact lookup and greet by first name.|
|I1–5|app3.js, app4.js, app5.js, app6.js, app27.js, app31-pages.js, app34.js, app35.js, tools/pc31/ideas_pipeline31.py, cc-ui/design39.css|Plain marketing availability, filtered ideas and dates, latest portal checks and readable light boxes.|
|K|app.js render, app17.js, app24.js, app27.js, app31-pages.js, app34.js, app35.js, cc-ui/board.js|First screen and incremental display on measured routes only.|
|L1–3|RULES.md, manager-kpis/manager_kpis.py compute and sales, cc-ui/finance.js|Account for old gaps, use actual marker records, retain three confirmed deadlines.|
|L4–8|tools/locked/round51.cjs, baseline.json, package.json, TEAM-BOARD-CHANGES.md, REPORT-51.md, index.html, lib/update25.js, manifest.webmanifest, sw.js, app17.js, cc/lib/ccv.js, version.json, tools/test-round25.cjs|Lock requirements, prove isolation and release v167.|
F2-3 lib/timecards31.js owns worked spans and time group identities. E3 app31-closeout.js owns the chip fallback. F1 app18.js jobRows18 and cc-ui/ops.js own source status and budget evidence. F2 tools/test-timecards31.cjs replaces the missing-duration lunch assumption with explicit 30-minute evidence.
H app31-sales.js and cc-ui/email.js own editable contact fields and composer actions. I1 app.js owns health tiles. I4 app18.js owns portal consolidation. D and G design39.js decorates generated text and side navigation.
F6 tools/test-photo-compatibility27.cjs supplies a fixed Pacific day to the existing report fixture.
E1 app31-service.js is the shared warranty card owner. F5 app5.js owns Field Report media and full-screen viewer. L4 the locked runner validates all rendered dates against private captures where available.
F3 maint/buildops_ui.py and its tools/pc27/buildops_ui.py mirror project a safe event type from the existing non-visit event ID. Backfill event_type only in maint/ui-fields.json and boards/timecards/people.json.
