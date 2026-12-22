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
- 5b-f. qbolive/qbolive.py snapshot passes the existing read-only API session to finance-data/cash43.py. Only private cash-2026.json gets the daily bridge and AP evidence.
- 6-9. Backup and run evidence stays in private proof43. Only the already named operational scripts may change, plus corresponding private receipts. No signed qualification or authority files are replaced without source verification.
## Ownership verified before edits
- 2. app18.js inboxFull and app24.js command_email carry uniqueBody into the existing Email card. app2.js and app5.js request it on their inbox paths. Email history and image handling remain in cc-ui/email.js. No reply or read-state writes.
- 3 and 5. PC files finance-data/commissions43.py and cash43.py will use existing source readers. app4.js finance_cash owns the old workbook flag and payroll wording. No changes to shared financial data files.
- 6. app24.js command_incidents owns the incident details. Recheck its existing source first.
- 7. runner/src/cloud_claim_transport28.py owns the two refusal reasons. runner/src/cloud_claim_heartbeat28.py and runner/src/cloud_claim_watch_hook28.py are the existing checks for broker work. gate/pricer-state.json stores pending work. Claude outputs/boards/cc/tools/duct/index.html.txt owns the displayed rate date, which is currently the general edit time.
- 8. runner/src/run.py, qualification.py, runtime_budget28.py and runner/jobs.json own renewal, evidence validation, release hashes and job budgets. Only the two named jobs are in scope.
- 10. app27.js and app18.js construct the To Do reference tiles. Only the schedule paragraph may leave its tile.

7a-e. shifts/dayplan26.py maintains dated owner requests under Tom's local AppData/Local/OmniJobBoard/owner43. Require the Windows token and file owner to be Tom. Existing broker transport reads only matching local requests and the authoritative journal. runner/src/cloud_claim_worker28.py poll interval for claim replies only. Existing cc/incidents-feed.json supplies watchdog and confirmed resolutions, without changes to cc/inbox.json.

4. The literal palette search also finds cc-ui/core.css cc-ui/design39.css cc/content/view.css cc/jobboard/view.css cc/lib/dash.js cc/paymix/view.css cc/qbo/view.css cc/scorecard/view.css round10.css round24.css round6.css styles.css. Change only the ten specified shades, and dark text on their fills. cc-ui/design39.js tiles applies meaning at its existing number decoration step.

10a. cc-ui/ops.js todoFrames owns the final comparison row and discards the source wrapper. Place the schedule immediately after Stats here. Preserve app27.js.

## Round 45 on v161 · 2026-12-21
- A/B. cc-ui/finance.js private reads, commission and bonus tables and cards, app34.js owner tabs, cc-ui/design39.css pay tables. PC finance-data/commissions43.py refresh and private payout calculation, private OneDrive inputs and outputs only.
- C. tools/pc27/buildops_ui.py and PC maint/buildops_ui.py collect, maint/board_views.py build, cc-ui/ops.js calendar and app21c.js matrix, cc-ui/design39.css calendar controls. Seven weeks and non-billable entries in the calendar only.
- D. app.js task date parser and addTask, app2.js tadd, app5.js and team24.js add rows, cc-ui/design39.css date preview. Show interpreted date before Add.
- E. app2.js htmlBody, app4.js revHtml, app31-closeout.js link, app19.js request. Only new body text styling.
- F. cc-ui/email.js message label and waiting logic, PC runner/src/reply_pipeline.py and ideas_pipeline.py sample preparation. Private samples, no production activation.
- Proof and release. RULES.md, tools/locked/{baseline.json,frame.cjs,finish.cjs,round45.cjs}, index.html, sw.js, manifest.webmanifest, cc/lib/ccv.js, app17.js, lib/update25.js, package.json, version.json, tools/test-round25.cjs for build number. Private proof45 and report.

B add-on 1. Normal Christmas row and card splits. F5. app24.js inbox grouping, lib/command24.js and lib/mailstats26.js waiting counts. D. Shared input delegation covers every newTask row.

G. cc-ui/design39.js and design39.css desktop frame, columns44 and separator controls, lib/storage23.js preference retention. F5 actual PC and tools/pc26/email_classifier26.py classify. A7 PC finance-data/cash43.py vendor query inside existing read.

C4. app.js rememberDOM33 skips the dispatch calendar so only a same-page refresh retains navigation.
