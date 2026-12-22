# Round 43 scope | 2026-12-21 | baseline 7979d7f v156

Only listed behavior changes. PC paths below start at C:/OmniAgent. Evidence including captures stays under the owner's Omni Board Private/proof43. All existing files get verified sibling backups under codex-backup-20261221-r43 before edits.

|Item|Files and owners|Visible effect|
|---|---|---|
|Scope and 11|SCOPE-43.md, AGENTS.md section 6, RULES.md ledger, tools/locked/baseline.json rule and owner checks, tools/locked/finish.cjs and manager.cjs regression checks|None. Reports in Claude outputs/REPORT-43.md and Omni Board Private/REPORT-43.md. No sensitive values in shared files.|
|1, then 2–10 release metadata only|index.html, sw.js, manifest.webmanifest, cc/lib/ccv.js, app17.js, lib/update25.js, package.json, version.json, tools/test-round25.cjs via build_piece31|Build number and cache keys only. No dependency change.|
|1a–d|cc-ui/finance.js managers, privateCommissions, bonus_managers, bonus_commissions, salesTiming. tools/locked/manager.cjs and finish.cjs drive stubs|The existing two private reports load or show their real error and Retry. Existing timing numbers appear only when authorized.|
|2a–e|app35.js firstQuery, app.js mail load and sanitize, cc-ui/email.js message rendering and attachment lifetime, cc-ui/design39.css email paper and expansion only|Newest message and lazy inline images, one folded history under it, Show all at the requested height. Original reply source unchanged.|
|3|finance-data/commissions43.py read-only calculation and private commissions-2026.json. cc-ui/finance.js bonus_commissions, cc-ui/design39.css commission bars only|Four totals, one card per person, departmental split, monthly bars, period details, mismatches and one rate table. Old dated job balances folded last.|
|4|cc-ui/design39.css palette and value selectors, cc-ui/design39.js number classification, cc-ui/core.js StatTile, tools/test-ui38.cjs palette check only where superseded|Only yellow and semantic numeric colors change. Keep orange and dimensions.|
|5|qbolive/qbolive.py scheduled refresh, finance-data/cash43.py read-only AP and QuickBooks bridge, private cash-2026.json, cc-ui/finance.js finance_cash|Cash summary and dated bank reconciliation with transaction evidence and explicit unexplained residual.|
|6|incidents/pull_incidents.py incident refresh, existing incident data, app35.js incident rendering|Healthy entries disappear, open ones show check time.|
|7a–e|shifts/dayplan26.py and shifts/shifts.py scheduling and watchdog, runner/src/cloud_claim_broker28.py and cloud_claim_plan28.py refusal, expiry and eligibility, gate/shift-journal.json and dated dayplans, incidents/pull_incidents.py|Single-use owner requests from the PC, overdue carry-forward, explicit outcomes and missing receipts in Incidents.|
|7f|gate/gate.py pricer scan, pricer-data/pricer_data.py rate timestamp, existing gate/pricer.json|Full unread invoice queue with metadata. Duct update date reflects only real rate changes.|
|8|runner/src/reply_release28.py, reply_pipeline.py, ideas_pipeline.py, cloud_claim_worker28.py dependency validation, evidence, timeout and renewal|Existing PC jobs get accurate receipts. No send or UI changes.|
|9|shifts/project_docs26.py registry and copy filters, existing gate/project-docs tree and manifest|Only approved safe docs and missing list. No UI change.|
|10|Construction To Do renderer in app35.js. Metrics read only|Schedule becomes a full-width line below the same number tiles. No Metrics edit.|
|11|Private proof43 scripts, logs, captures, v156 reference extraction and both reports|Evidence only. Compare every route at both widths before each merge, then inspect the deployed site.|

## 5a and 5g separate delivery
- qbolive/qbolive.py run and shifts/shifts.py run invoke finance-data/cash43.py during real pulls and dayplans. Existing triggers are unchanged. Read Alvina's workbook directly into private cash-2026.json with save/read times and last good fallback.
- cc-ui/finance.js finance_cash reads the live file at refresh and the private PC snapshot as fallback. app4.js finance_cf takes the same current information. Display saved and read times, a one-business-day freshness warning, and retained balance with failure reason. cc-ui/design39.css supplies the single neon token for the new warning. tools/locked/finish.cjs verifies these contracts.

5g requires the explicit #F2FF1A token before 4. tools/test-ui38.cjs permits it solely as that token, keeps all other palette restrictions, and verifies a single definition.

## December 21 add-ons and file-level ownership
- 3b. finance-data/commissions43.py and cc-ui/finance.js privateCommissions and bonus_commissions use only COMMISSION payslips, unify Tom's two names and keep Tim distinct. Update an open half period from fresh payroll only.
- 7f. The reader needs a durable version receipt. Claude outputs/gate/procedures/pricer.txt describes how to acknowledge actually read versions in gate/pricer-read.json. gate/gate.py merges those with gate/pricer-state.json and publishes all pending names, dates, vendors and paths. Existing gate.log receives the normal run result.
- 12. pricer-data/pricer_data.py map_spec, build_sku_map, top_up_sku_map, pipe_pull and Claude outputs/pricer-data/pipe/sku-map.json, boards/pipe/config.json. Adjust only the three valve rates, middle connector and first insulation mapping. Keep the latter price pending both variants. Adjacent two concerns are report-only.
- 13 and 7f. Claude outputs/boards/duct/config.json docs.prices._at returns to December 9. The Duct tool mutate routine and gate/procedures/pricer.txt preserve the date on unchanged rates.
- 5b?f. qbolive/qbolive.py snapshot passes the existing read-only API session to finance-data/cash43.py. Only private cash-2026.json gets the daily bridge and AP evidence.
- 6?9. Backup and run evidence stays in private proof43. Only the already named operational scripts may change, plus corresponding private receipts. No signed qualification or authority files are replaced without source verification.
