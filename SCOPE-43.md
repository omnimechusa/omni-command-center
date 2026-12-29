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

## Round 46 | 2026-12-21 | v162 9b02861
- A1–7 B1–5 C1–6 cc-ui/finance.js currentAP, finance_cash, finance_ar, app4.js finance_cf, app18.js cash summary, app.js navigation retention. Dated pay breakdowns and reconciled AP, billing and private credit cards. PC finance-data/cash43.py ledger and finance46.py read-only invoice and liability extraction.
- D1–3 cc-ui/design39.js columns44 and cc-ui/design39.css panel grids and wrapping only.
- E1–8 app6.js glance6, app18.js today18, app24.js command_today, app34.js needs34, cc-ui/design39.js Command counts, PC assistant/tools/nightly_todo.py rollover evidence. Original dates, kinds, evidence, actions and cleared rows.
- F1–3 runner/jobs.json existing idea schedule, runner/src/reply_pipeline.py review, cc-ui/email.js question cards and app2.js reply request. Private samples only.
- G1–3 scheduled task audit, app18.js command_admin profile date, shifts/shift_rules26.py applicability only if missing.
- Finish SCOPE-43.md, RULES.md, tools/locked/{baseline.json,finish.cjs,round46.cjs,contracts.cjs} checks, private proof46 and REPORT-46.md. Release only index.html sw.js manifest.webmanifest cc/lib/ccv.js app17.js lib/update25.js package.json version.json tools/test-round25.cjs via build_piece31.
- H1–7 PC finance-data/cash43.py, commissions43.py and payouts.py evidence and backup paths only, tools/locked/round46.cjs sync guard, local proof under C:/OmniAgent/local/proof/46. Preserve in-use folders. Only review46 approved samples, selected captures, report and live feeds sync.
- C7–13 PC finance-data/finance46.py billing and cc-ui/finance.js invoice grouping include verified BuildOps drafts, exclude test numbers. No change to unpaid basis.
- I1–6 app35.js service_todo, app18.js maint18 and service actions, lib/maint.js classification, lib/profiles18.js scoped shared skip access, app31-service.js Materials focus, app31-badges.js service counts, PC maint/pull.py schedule history. Current visits, actions, reasons and folds only. Tests in tools/locked/round46.cjs.
- H1 H7 tools/parity-local.cjs capture root, tools/{proof33,test-design32-browser,test-email-authority32-browser,test-proof32-browser}.cjs separate read roots, tools/test-update25-browser.cjs through test-update27-browser.cjs and tools/test-qr-interactions26.cjs direct output targets. Test locations only.
- I4 team24.js CCEnsurePersonal24 must allow the one shared maintenance skip ledger through the existing board write path. Other shared permissions remain unchanged.
- E7 lib/storage23.js keep only opaque first-seen keys and dates for undated Command rows. No task or message content in settings.
- J1–7 specific replacement of G1. PC voice_learner/learn.py decide, metrics, guarded profile publication and status. Existing register-task.ps1 only after the acceptance gate.
- K1–3 cc-ui/ops.js dispatch availability only, using observed PC task timings.
- L1–3 PC incidents/pull_incidents.py receipt reconciliation before existing incident output. No schedule or business data changes.

## Round 47 | 2026-12-22
- A1–A8 and add-on 1–2,4–5 > tools/chat_export24.py fetch_seat, reconcile, run and tools/pc24.py chat timing with deployed equivalents > both open inventories persist with refresh status, only the chat cadence changes.
- B1–B5, C1–C6 and add-on 3–5 > lib/chat-jobs47.js grouping, lib/queue.js merge, lib/command24.js uniqueChats, lib/chat-controls28.js filter/sort, app2.js chats/workItems, cc-ui/design39.js workItems filter, app24.js chatCard and Work/Personal view, index.html and sw.js module loading > one line per job on these two lists with copies, counts, status, last activity and remaining work. Preserve other surfaces and badge rules.
- D,E and add-on 6 > tools/locked/round47.cjs and tools/locked/test_chat47.py, tools/test-round26.cjs duplicate expectation, package.json locked script, tools/locked/baseline.json, RULES.md > regression coverage only.
- Release > version stamps via tools/round31/build_piece31.py in index.html, sw.js, manifest.webmanifest, cc/lib/ccv.js, app17.js, lib/update25.js, tools/test-round25.cjs, package.json and version.json. No other visual changes.
- C4 and add-on 3 > lib/storage23.js preference > keep the two chat sort settings across board reloads. Startup otherwise clears those settings.

## Round 48 v2 | 2026-12-22
- A and B > app24.js chatCard and Work/Personal view, lib/chat-jobs47.js display title, lib/chat-history.js conversation reader and state, cc-ui/design39.js chat presentation, cc-ui/design39.css chat box, index.html and sw.js module loading > numbered full open cards and lazy scrollable history, keep current actions and controls.
- B through E > tools/chat_export24.py inventory, collect and run, tools/pc27/full_history27.py private history and archive journal, deployed counterparts > read-only bounded history and earlier links, archive metadata and verified task aliases. No cadence change.
- D > app24.js Work/Personal bottom and lib/chat-history.js > closed searchable archive section and status.
- F and G > tools/locked/round48.cjs and tools/locked/test_chat48.py, tools/locked/baseline.json, RULES.md, package.json > regression checks only.
- Release > version references via tools/round31/build_piece31.py in index.html, sw.js, manifest.webmanifest, cc/lib/ccv.js, app17.js, lib/update25.js, tools/test-round25.cjs, package.json and version.json. No other surface changes.

## Round 60 follow-up on v185
- 1 and 2 > app34.js, app31-sales.js, cc-ui/core.js and cc-ui/design39.css > verify order, bubble coverage, readable call details, equal rows and centered controls.
- 3 > app35.js targets and cc-ui/design39.css > verify counts, one-line sections and active location.
- 4 > app24.js sourceFailures60 and retries, app.js cached read catch, cc-ui/design39.css > group by cause and minute, preserve saved information and retry the indicated sources without overlapping cards.
- 1 through 4 > RULES.md, SCOPE-60.md, tools/test-needs-you.cjs and docs/needs-you/*.png > supplemental fake checks and visual evidence. Existing locked files, package and version stay unchanged.
