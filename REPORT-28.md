# Round 28 - Add-on5, restarted 12/17 14:33 PT

## TOM NOW

1. Merge [PR38](https://github.com/omnimechusa/omni-command-center/pull/38) ONLY after this report says READY TO MERGE. No one needs to supply a Lucas password or sign in for him.
2. Remaining non-release operator steps are retained below; engineering@ session renewal and PR37 merge are already completed by Tom.

## TEAM NOW - drafts only; do not send until the rollout announcement

Production remains v61 for all six existing seats. Nobody has been flipped or marked as a successful PRODUCTION v62 rollout. Staging flags are on only for acceptance. Tom's latest instruction replaces the real-person/physical-iPhone gate with operator-run real-data staging plus emulator checks; there is no Lucas sign-in request.

| Existing seat | One-time step AFTER rollout | Short draft from Tom (Tom sends) | Current state |
|---|---|---|---|
| Tom/tcm@ | Sign out/in on PC and iPhone, then close/reopen the app (about1 minute). | My board is ready for v62 after the merge and verified rollout. | v61; Hub off |
| engineering@ backup | Sign out/in on PC and iPhone using engineering@; it still views Tom's board. | The backup seat is updated; please reopen and use engineering@ as before. | v61; Hub off |
| Lucas | Sign out/in on PC and iPhone, then reopen the app (about1 minute). | Lucas, your board update is ready. Please sign out/in once on PC and iPhone, then reopen it. Your access stays the same. | v61; Hub off |
| Josh | Same one-minute PC/iPhone sign out/in. | Josh, the board update is ready. Please sign out/in once on PC and iPhone and reopen it. Your tabs and access are unchanged. | v61; Hub off |
| Jack | Same one-minute PC/iPhone sign out/in. | Jack, your board is updated. Sign out/in once on PC and iPhone, then reopen it; your access is unchanged. | v61; Hub off |
| Tim | Same one-minute PC/iPhone sign out/in. | Tim, your board update is ready. Sign out/in once on PC and iPhone and reopen it; your access stays the same. | v61; Hub off |

No availability was invented and no messages were sent to team members. Post-merge per-person flag/undo checks pass; rollout is still gated by the acceptance failures below.

## Add-on5 current checkpoint - 12/17 16:35 PT

**READY TO MERGE: NO.** Chats are live; profile rollout is held. No production profile changed and PR38 remains unmerged. This checkpoint supersedes the historical morning waiting table below: a real Lucas sign-in and a physical iPhone are not release gates under Tom's14:41 instruction.

| Check | Current result | Evidence |
|---|---|---|
| Four real stored team profiles: permissions, Construction/Service writes and exact undo | PASS85 checks | local addon5/team-api.json |
| Owner-only profile flag change, exact read-back/undo for all four profiles | PASS | addon5/profile-flag-live.json |
| Current repaired-source Chromium browser sweep | NOT READY; Lucas132, Josh106, Tim106 route/width checks completed; Jack stopped after53 phone routes at a policy-mode mismatch | addon5/kept-server/*/run.log; complete receipts for Lucas/Josh/Tim |
| iPhone WebKit emulation |12 route/width checks; photo native tap/next/close, blue refresh stops, bottom tabs/header PASS;5 route checks still fail | addon5/kept-server/webkit-lucas/team-live-addon5.json |
| Browser exceptions / page-width overflow |0 JavaScript exceptions and0 document overflow in the three completed Chromium receipts and WebKit receipt | addon5/kept-server/classified-summary.json |
| Page/source failures retained | Lucas37, Josh26, Tim22 route checks have errors; WebKit5. Includes deliberately unavailable personal Graph and unverified first-login settings, plus source/loading waits. These are not reclassified as passes. | Full per-route receipts retain exact source/error text |
| Production backend package | PASS backend only after repair; authenticated owner and three live sources200, unauthenticated401 and production acceptance override403. Timers off; profiles untouched. | addon5/production-deploy.json |
| Regression suites | Windows npm PASS; Hub211 PASS; runner543 PASS;176 JSON+12 artifact contracts PASS; workflow187 PASS | addon5/final-*.log |

The operator-owned Hub token tests real server-side team locks and shared operating data. It cannot supply another person's personal Graph token. Browser personal mail/To Do/calendar requests are explicitly aborted rather than replaced with owner data or fixtures; auto migration is disabled in this operator-only harness to avoid copying the operator's drive into a team board. Consequently this run does not certify a normal signed-in team's first-login migration. Migration/unit checks and safe-fallback tests remain separate evidence. The normal product retains its existing Microsoft sign-in and automatic migration/fallback path. This is an acceptance coverage gap, not a request for Lucas or Tom to sign in for someone else.

The WebKit real-photo open/next/close test passed. The first parallel Chromium sweep had two missing-thumbnail checks and one timeout. Root cause in the acceptance harness: native navigation continued before the previous asynchronous render finished. The corrected harness tracks active renders and waits between native tab taps. A focused Lucas Chromium rerun now passes actual photo open/next/close (1 /8), blue refresh stops, safe header and bottom navigation. The real390px Field Reports screenshot was viewed and shows loaded thumbnail strips. The rerun retains first-login state errors and one desktop thumbnail loading check; those remain FAIL. The precise shared-thumbnail guard now returns a real25,798-byte JPEG as Lucas; JSON and photo writes stay blocked.

## Add-on5 A - real-data checks and repair status

The selected-site live roster contains exactly the six seats above; no board was created. Actual staging operator token is tcm@; the server resolves the real stored team profile, enforces its exact permissions and records the real operator separately from the effective profile. Production refuses this acceptance header.

**85 live API checks PASS across Lucas/Josh/Jack/Tim**, including both Construction and Service Done/date/assignee changes, reload/read-back, correct actor and exact audited undo. The previously absent Service state was initialized EMPTY only in staging after undo; no test row remains and no production business file changed. Sensitive finance, owner chats/mail lists, assistant files, Bonus and other people's state are refused. Scorecard/Payment Mix remain the two explicitly granted Finance pages.

Lucas initial real-data browser pass:132 route/width captures, zero JavaScript exceptions. Failures are retained, not relabeled: un-migrated personal settings, a live Follow-ups integer job-number contract mismatch, and expected personal Graph unavailability in an owner-operated test. All four profile browser/emulator passes are being completed against repaired source. No owner personal data or fixture inbox replaces a team member's.

Root repairs implemented: automatic first-sign-in migration preserving exact original bytes (including missing own folders), own-profile-only rollback and a118-asset pinned v61 shell, and the precise integer job-number schema extension. Focused migration/core tests69 PASS, frontend guards PASS, fallback byte/asset checks PASS and workflow187 PASS. Fresh deployment and live rechecks are still required; no readiness claim yet.

### Production host repair and release disposition

PASS backend-only deployment of immutable CI72bee4c package (SHA256 a9972367048fefe77027cf5bf0279500938f8c341c4d08c6d5715b1309d180f3). The production host still had legacy `WEBSITE_CONTENTAZUREFILECONNECTIONSTRING`, `WEBSITE_CONTENTSHARE` and content-share validation settings, while the working staging host uses an external immutable package with managed identity. First attempts retained that mount and failed host startup; their settings were reverted automatically. The repaired deployment matches the working staging pattern: retires those three obsolete mount configuration entries, sets an explicit unique production host ID, uses the existing managed identity and exact package URL, and leaves all timers/alerts disabled. No storage account, share, blob, file, credential key, resource or profile was deleted, rotated or created. Prior settings stayed only in process memory for failure rollback. [Microsoft's supported external-package storage configuration](https://learn.microsoft.com/en-us/azure/azure-functions/storage-considerations) supports the managed-identity package pattern without Azure Files.

Live verification: no-token health401; actual tcm@ profile200 with writeMode production; service/jobs-index.json200 (628,426 bytes), leadtime/items.json200 (399,863 bytes), proposal/followups.json200 (148,390 bytes); production staging-acceptance header403. The separate trigger-sync request returned400 during startup; that is retained in the receipt, not described as a successful sync. The HTTP function subsequently registered and served the live checks. Timers remain disabled and no timer readiness is claimed.

A separate live read of all six production profile files returned200, with Hub flag absent/off and all role/tab locks retained. **No rollout occurred.** PR38 stays draft/NOT READY: remaining page/first-login coverage failures plus the previously unqualified FK/publisher/API-output parity gates remain. The installed runner/PC sources are retained; no unqualified replacement is switched on. These are not replaced with a request for Lucas's password or a human-iPhone acceptance gate.

Latest checkpoint npm test PASS on Windows after the harness/report changes. Existing full Hub211, runner543, contracts176 JSON+12 artifact and workflow187 passes remain valid for unchanged product source72bee4c. The fixed harness additionally proves Chromium and WebKit native photo taps, refresh stopping and safe header/bottom tabs; the full multi-profile browser run remains FAIL as documented. All receipts/screenshots stay outside sync under C:/OmniAgent/local/addon5/.

## Add-on5 C - CHATS LIVE (12/17 14:50 PT)

PASS. Fresh real GET export and exact SharePoint read-back:55 chats,41 tcm@ and14 engineering@; all55 retain full exchanges and real Created timestamps. Engineering's previous403 was the source failure; Tom renewed the credential14:20 and the normal export cadence had not run again yet. A fresh export succeeded for both seats. Work previously exposed that failure only on Today, and offered no seat/sort/search controls. Work and Personal now show named-seat error banners (including both-seat failure status), All/tcm@/engineering@ filters, newest-updated default, Created/Name/Project sorts, search and per-browser saved choices. Every card retains its seat.

Both390/1440 real-data browser runs PASS, including the visible failure banner and zero page errors/overflow. Filtered Work cards:13 engineering,34 tcm;All52 includes existing work overlays. Full feed counts remain55. Current npm suite PASS,14 new control checks PASS and four actual feed contracts PASS. Screenshots were viewed and are local private evidence under `C:/OmniAgent/local/addon5/`.

Per Tom's explicit **ship this live immediately** instruction, only the isolated owner chat change was published to existing v61/main at664487c; v62 Hub rollout was not shipped or enabled, and PR38 was not merged. Main's npm/browser checks and Pages deployment PASS. Independent public read-back confirms the new module, filter UI and index include; version remains61. The same reviewed change is retained in round28. Existing team locks have no Work/Personal tab, so team profiles receive no new chat data or tab.

TEAM-BOARD-CHANGES draft line: **2026-12-17 - Owner Work/Personal now load both Claude seats with visible seat errors, saved filters/search/sort. Shared code updated; Lucas/Josh/Jack/Tim access locks remain unchanged and expose no owner chat list.**

## Add-on5 latest acceptance decision (Tom14:41)

This supersedes the earlier LUCAS NOW sign-in checklist and 5b sequential rollout. Operator-run, real-data staging acceptance uses the existing signed-in owner token, resolves each existing team profile through the real Hub server path, and applies that profile's guards. Server audit identifies both the true operator and effective team profile. It never forges a Lucas Microsoft token. Physical iPhone/real-team sign-in gates are replaced by the requested WebView/emulator checks. Personal Graph data remains account-bound: no owner's mailbox is substituted for a team member's. Production rollout remains off until the gate is ready and Tom merges38.

# Round 28 - current overnight disposition

## Other operator steps

1. Install the NEW `Claude outputs/plugins/omni-mechanical-1.12.0.plugin` on tcm@ and engineering@: Claude Organization settings > Plugins & skills > Add > Upload a plugin. Open a fresh chat on each seat and confirm **72 skills including omni-dispatch**; the version number alone does not distinguish the older 71-skill package.
2. On engineering@, open https://claude.ai/scheduled-task > `[eng] COO dispatch runner (claude-eng lane)` > Edit. Choose Sonnet and paste the exact engineering-runner paragraph from `Claude outputs/dispatch/README.md`. Keep the existing hourly 06:00-21:00 Pacific schedule. Save; do not create a second task.
3. For the archives, confirm every Outlook Outbox is empty and nothing is sending; close BOTH Outlook clients normally. Pause and Quit OneDrive normally. Before reopening Outlook, Task Scheduler > Task Scheduler Library > `Omni Archive Relocation Addon4 Once` > Run. Check `C:/OmniAgent/local/mail-archive28/logon-attempt.json`: require `allArchivesComplete=true`, both matching pre/post SHA-256 receipts and `phase=complete`. If incomplete, retain everything. If complete, reopen Outlook, verify Archives in both profiles, then start/resume OneDrive.
4. COMPLETED BY TOM 14:20 PT; exporter verification in progress. Previously required: renew only the expired engineering@ Claude session: sign into engineering@ in Claude, then run `powershell -NoProfile -File C:\OmniAgent\command-center24\save-claude-session24.ps1 -Seat engineering@omnimechusa.com -Replace`. Enter that seat's Organization UUID and existing sessionKey only in the script's private prompts. Never paste either into chat, a report or a ticket. Re-run Refresh chats and confirm the engineering source succeeds.
5. COMPLETED: Tom merged dispatcher PR37; round28 now includes that main commit and both ignore policies.

## Wrap-up requested by Tom, 12/17 08:15 PT

Final scope: finish the FK timeout/runtime repair and preview deployment repair, run the full suites once, update this report and stop. **No new Lucas sign-in, installed-iPhone or QBO-parity work is started.** Those are WAITING, not passed. Production Hub remains OFF and round28 remains NOT READY.

| Waiting gate | Status |
|---|---|
| Real Lucas Microsoft session / Hub acceptance | WAITING; no fixture is promoted to real sign-in |
| Installed iPhone PWA acceptance | WAITING; 390px emulation is not installed-iPhone proof |
| QBO parity / accounting cutover | WAITING; no additional parity runs or accounting task changes |
| FK full103 semantic qualification | NOT QUALIFIED: all103 readers complete;36/36 mail decisions accepted; manual64 fact-audit batches29 PASS/35 FAIL; old66 audit branch13 PASS/27 FAIL among40 validated decisions,24 unattempted and2 native results not adjudicated. No false full merge/parity pass; job disabled. Normal composition/revision cap600s and FK-only idle660/lease900/renewal660 repair are in source; six-hour job deadline and other four policies unchanged. Actual normal-caller retest completed in128.031s, exit0, no timeout and zero tool events. Its semantic guard rejected obsolete active instructions; runtime repair PASS is not content qualification. Zero active calls/controllers remain. |
| New publisher guard/ACK PC deployment | HELD; source contract/ACK tests pass, but multi-ADD availability preflight can leave an earlier prepared control WAL before a later probe failure. No business writes occur; no installation or live acceptance is claimed. |
| Controlled ACK test | NOT STARTED: zero ADD/COMPLETE files and zero test tasks; current PC authentication lacks the required Tasks permission. No cleanup needed, no new credential/scope work under wrap-up. |

Final local sweep: **Windows npm PASS; Hub203 PASS; runner543 PASS with zero failures/errors/skips;176 JSON +12 artifact contracts PASS; workflow187 PASS after one targeted stale-assertion repair.** Tests were run on Node20.20.2/Python3.12. The portable runner used a freshly built, source-bound public sealed runtime, not private business inputs or installed-machine fallbacks. Full-run receipt: `C:/OmniAgent/local/wrap28/final-suite-status.json`.

**Final preview repair PASS (08:52 PT):** [hosted full checks50104650626](https://github.com/omnimechusa/omni-command-center/actions/runs/50104650626) and [preview deployment50104650473](https://github.com/omnimechusa/omni-command-center/actions/runs/50104650473) both succeeded at exact code revision `14e31449d2b9483357abc7454f03b4f5b2aaff5f`. Independent HTTP read-back confirms `/version.json`=62, `/release28.json` has that exact commit and `kind=preview`, config targets the staging Hub, and unauthenticated `/v1/health` returns401. [Open preview](https://victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net). The PR comment links the four owner/Lucas synthetic390/1440 screenshot diffs; these are fixtures, not real sign-ins. Production GitHub Pages/Hub activation is unchanged. Any later report-only commit does not change these deployed code bytes; its automatic checks are separate. No skipped gate is a pass.

## LIVE FOR 12/17 - actual status, not a scheduled-run claim

| Job | Current disposition |
|---|---|
| Reply drafts | Qualified on all 94 records: zero wrong folders, zero double greetings; 1,692 actual browser Fill/IDK states pass. Task is armed 05:40/12:55/19:05 PT. **Actual 05:40 exited release-gated without a claim or model:** public Pages remains v61. It admits only v62 and the four exact reviewed renderer hashes. No task-enable click is needed after a qualified release. |
| To Do judgment | Enabled 05:45 PT. **Actual morning run failed** a host check on an already-closed/no-action item. Twelve recorded decisions replay successfully after the narrow installed repair; zero actions, all 70 queue rows retained, no publisher WAL or production transaction. The actual occurrence remains failed -> Claude handoff, never PC DONE. Routine-history audit remains explicitly uncertified. |
| Ideas judgment | Enabled 19:15 PT. Actual qualified publication: 39 Ideas, one existing From others item, five Suggested; 37 reviewed inputs cover all 23 original Claude-baseline inputs. Full historical archive remains incomplete; mail/Teams limitations are explicit. Its first scheduled live evening has not occurred. |
| Lucas filing backstop | Enabled weekdays 19:10 PT; trusted actual filing/read-back and nine root/29 quarter folder comparisons passed. First scheduled live evening has not occurred. Existing filing task also has the approved 12:10/16:10 triggers. |
| Field Knowledge delta | Held. Timeout/runtime source repair completed; the 103-unit semantic candidate remains NOT QUALIFIED using exact source/context bindings; whole-routine publication is not certified. External Field Information outputs also remain outside the PC runner's CO-only write boundary. No fake LIVE or three-day credit. |
| Gate/code data writers | Actual gate/data artifacts published and exact Graph read-backs verified. Source staleness stays fail-open. All 29 Claude JOB LIST occurrences remain; no whole-job retirement without required match proof/three clean live days. |

## Merge and production decision

**round30-dispatch - READY TO MERGE: [PR #37](https://github.com/omnimechusa/omni-command-center/pull/37).** Seven actual end-to-end tests and 20 unit tests passed; existing Interactive two-minute dispatcher is enabled. Its exact PR head checks are green. No merge performed.

**round28 - NOT READY: [draft PR #38](https://github.com/omnimechusa/omni-command-center/pull/38).** Remaining gates include complete real-producer validation, full FK qualification, API migration parity/cutover, remaining real-account staging acceptance, real Lucas and installed-iPhone acceptance. Production Hub and team flags remain **OFF**. The deployed PC coordination/control plane is separately qualified and live; it is not full Hub rollout.

## Latest verified software and live evidence

Checkpoint 2026-12-17 final wrap; later worker receipts supersede only the named scope when explicitly recorded.

| Check | Actual result and limit |
|---|---|
| Windows `npm test` | PASS, full command exited 0. |
| Runner unit suite | **543 PASS**, 166.511 seconds; synthetic/recorded-source tests, no real model calls from the suite. |
| Hub Node20 suite | **203 PASS**, zero failures/skips. |
| Strict contracts | **176 JSON feed contracts + 12 artifact contracts PASS**, 199 registered identifiers, zero missing/invalid/unverified/bypassed contracts. This is not a claim every live producer passed. |
| Actual current/history schemas | Original 74 live feeds and 3,372 historical copies examined; one genuinely corrupt retained history copy is rejected. Actual candidate/preflight discrepancies and source metadata are tracked separately in the contract reports. |
| Workflow helpers | **187 PASS**. Board guards green at c3351d6; the previous hosted full-runner gate failed on 27 C-to-D synthetic atomic moves and two installed-source reads, plus one old installed-source skip. Those roots and the actual public sealed-runtime integration are repaired: final local runner543 passes with zero skips. The exact-head hosted rerun exposed one LF/CRLF checkout-only byte assertion among543 tests; exact canonical LF digest plus full AST binding now passes the targeted seven-case retest. No production code/guard changed. Final exact-code hosted full checks and preview both PASS at14e3144. Earlier ed95fe1 green checks remain historical. |
| Route/screenshots | 294 owner/Lucas-fixture views and 162 source-clean real-TCM-Hub-JWT views; personal Graph/MSAL injected. Contact sheets viewed. Focused trusted-touch/Health/photo checks pass. No real Lucas/installed-iPhone claim. |
| Preservation | All original 121 REQUIREMENTS-27 rows retained; separate per-row recheck in REQUIREMENTS-28-RECHECK.md. All 69 baseline JS files and 1,720 named bindings retained; three bindings added, zero removed. Routes 292 -> 294, no loss, owner Health only. |
| Physical inventory | 103,793 homes resolved: 8,490 retained, 95,302 verified moved, one existing queue lifecycle destination, zero missing. |
| Real staging writes | Actual TCM Microsoft JWT: settings save/reload/stale-ETag conflict/restore, Gensco 862434097 OK and exact undo; ten Lead Times actions and exact undo. All mutations in isolated staging overlay. |
| API migrations | Two distinct real Service-index shadow publications match the active PC producer's 690 jobs/1,020 reports except truthful exporter timestamp. QBO real five-output shadow publication succeeds, but strict old-PC business parity still fails; no PC accounting task disabled. |
| Public deployment | Preview workflow is being exercised against actual OIDC/ARM. Actual v62 preview deployed/read back at https://victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net. Exact identity binding, explicit staging isolation, case-normalized ARM IDs and actual-host validation repaired. The new quota/host helper passes real ARM metadata. Final hosted workflow50104650473 PASS at14e3144; independent version/revision/config/401 read-back PASS. No production deployment. |

Management To Do/Uniforms source discovery: the existing Power Automate **CC List Bridge** (`4394958a-1a1a-4019-9bd4-128fc3085940`) is Started, runs every ten minutes 06:00-19:50 Pacific, and explicitly applies `_q`/`_new`, reads Joyce's list and writes all three CO mirrors. Actual 06:30/06:40/06:50 runs succeeded. No duplicate bridge, personal-site grant or Flow modification was needed. A new live Management action is not inferred from a quiet successful sync.

Failure accounting was also repaired: the actual To Do failure used 12 calls / 290,448 reported tokens. One idempotent append-only correction retains the original failed row and counts its elapsed runtime once. No models or live job were repeated.

## One line per overnight part / reopened item

| Part or item | Disposition | Proof / remaining reason |
|---|---|---|
| RAW27 find/stop/move | FIXED | 92,660 files / 3,565,745,458 bytes moved locally, no deletion; texts output paths/shapes preserved and fresh actual run. RAW27-FIX.md contains cause, guard tests and sweep. |
| Synced 72-hour size ledger | FIXED | Two PSTs plus RAW27 total 29,204,774,194 bytes = 27.20 GiB; this reconciles a plausible display, not a recovered historical queue snapshot. Additional staging/evidence moves retain hashes/receipts. |
| Outlook archives | PARKED, real safety gate | Both attached to two Outlook profiles; Classic COM unavailable, so empty Outboxes/no-send unproved; holders remain. No hash/move success claimed. Approved once-only Interactive fallback registered. Read-only final revisit is separate. |
| Runner reply repair | FIXED/RELEASE-GATED | Literal job-number witness for billing/vendor mail; low confidence blank, not guessed. Exact reviewed UI release gate prevents v61 recreating the bad guess. |
| Runner Ideas coverage | FIXED to baseline, archive partial | Covers/beats all current Claude-baseline sources; fixed Notes dates. Missing Teams scope and partial older-mail/archive coverage explicitly retained. |
| Runner To Do failure | FIXED forward, actual run remains FAILED | Already-closed review guard repaired and installed; actual twelve-decision replay passes, no writes or live repeat. |
| Routine token/history | PARKED, engineering integration gap | A fire-only bearer cannot read history. Actual Engineering metadata read is partial; no complete TCM/paginated history provider is certified. No invented token-paste instruction or health pass. |
| FK technical delta | RUNTIME REPAIRED; CONTENT NOT QUALIFIED | Normal600-second caller completed in128.031s with zero tool events. Semantic guard correctly rejected FK_obsolete_active_instruction_retained. Complete103 readers and original failed audits are retained; no deployment/publication, zero active calls. |
| FK project push / scanner / filing | FIXED named checks | Fresh 66 job/company documents and all27 waiting documents match; prior67 receipt includes INDEX separately. Olympus26136 Rev12. LDS26154 source-root/Controls Manuals miss fixed. Double-mail allegation resolved against actual message identity/flow behavior; no test email. |
| COO dispatcher | FIXED | R30 report, seven real acceptance tests, Interactive catch-up task, two lanes plus untouched claude-eng lane; no mail sent. |
| Plugin1.12 Add-on3 | FIXED, Tom installation pending | 72 frontmatters validate, original71 names retained, HARD LANES/menu safety/old-chat-first rollover, validated dispatch example, package uploaded/read back. Full changed-skill list remains below. |
| Shared PC contracts | PREPARED, broad activation withheld | Immutable standalone Node/Python runtime and real writer preflight; actual candidate mismatches are repaired before any broad blocking deployment. RAW27 normal-volume warnings remain log-only. |
| Cloud journal coordination | DEPLOYED; actual native owner PROBE transport PASS | Graph ETag/CAS authoritative append/read-back, strict actual-owner metadata, signed receipts and progress leases. Genuine native request/RS256/digest bindings pass. Original native result failed an invented engineering-only test criterion; it is retained unchanged, with a separate corrected two-approved-owner verification. This proves probe transport, not a new full claim/renew/finish cycle. |
| PC runtime limits | FIXED | Only ExecutionTimeLimit changed for five runner tasks: Reply2h3m, ToDo1h3m, Ideas4h3m, FK6h3m, Lucas18m. Triggers/actions/Interactive/catch-up/battery preserved; progress, idle and overall limits are independent. |
| Engineering profile-only switch | PASS software, four team locks unchanged | Both mirrored-owner and configured independent-board cases tested; actual legacy profile has no unsafe dataRoot. No live profile changed. |
| Complete source catalog | PARTIAL metadata | 211 unique concrete paths, 739 source references retained;176+12 payload contracts pass. Twenty-seven rows still carry two writer/27 cadence flags, being traced to actual producers rather than guessed. |
| Full Hub | NOT READY/OFF | Real staging evidence above; remaining final gates are not waived. No source migrated off PC without the required actual matching production runs. |

## R28 phase acceptance

| Spec | Result | Evidence |
|---|---|---|
| 0 Inventory/setup/selected-site certificate/Teams | PASS setup; contract metadata qualification partial | INVENTORY-28.md, hub/FEEDS.md, docs/azure28-results.md. Existing resources reused; no duplicate platform. |
| 1 Hub token/profile/guards/audit | PASS implementation and named staging tests; production held | hub/INTERFACE.md, Hub tests and actual staging receipts. Sites.Selected only; Key Vault nonexportable certificate, managed identity; exact site boundary verified. |
| 2 Board v62 flag/scopes/rollback | PASS software; activation held | docs/frontend28-results.md, REQUIREMENTS-28-RECHECK.md. Existing routes/look/direct-file rollback retained; personal Graph stays browser-side. |
| 3 API jobs/photos | PARTIAL, not cut over | docs/jobs28-results.md, docs/qbo-legacy28-integration-results.md, docs/pc28-photo-report-clue.md. Public projects/PO/opportunities actually answer200; do not label them categorically browser-only. Exact photo API identity/path parity not proven; old pull remains. |
| 3b Code-only/jobs/gates | PARTIAL | docs/shift-code28-results.md. 17 artifacts/20 exact cloud read-backs; five data components match twice, whole-job published matches0. All29 job entries retained. |
| 3c Codex runner | PARTIAL LIVE, exact status above | docs/runner28-results.md and runner/. No paid Claude API. Numeric model-price catalog unavailable; cheapest-plan-model not falsely certified. |
| 3d FK push/Lucas | PASS named push/filing/scanner results; FK full delta held | docs/fk28-results.md, docs/fkdelta-addon4-results.md, source hashes below. |
| 4 Judgment-only shifts | PARTIAL, no premature retirement | Existing Claude tasks unchanged; procedures only edited where authorized. Three clean live days not yet elapsed. |
| 5 Contracts/CI/preview/rollback | Software PASS; actual preview repair ongoing | docs/ci28-results.md, docs/preview28-live-results.md. OIDC, no stored deployment secret; production Pages URL unchanged. Actual rollback swap not executed. |
| 6 Health/retries/alerts | PASS named staging alert/health tests; own broker heartbeat now green | Actual69-source collector delivery plus actual independent broker self-delivery/read-back; writer LastGood and observer remain separate. No false success from task exit0. Staging alerts off after bounded proof. |
| 7 Live/no-loss acceptance | PARTIAL | Actual owner staging writes, broad route fixtures and original requirements retained; real Lucas/iPhone and migration/live gates remain unverified. |

Incremental Azure estimate: **$0-20/month**, not a spending cap; existing roughly $15/month platform reused. User-required Node20 is used, with lifecycle limitation documented. No new paid Claude API or optional model service enabled.

## Task/procedure mirror changes and filing line

The complete current source list is [FILES-CHANGED-28.md](FILES-CHANGED-28.md), with zero deleted paths; named-function evidence is [frontend preservation](docs/frontend28-preservation-receipt.json). Task/source read-backs are linked from the component reports. No Claude scheduled-task definition was edited. No PC API task was disabled prematurely. Named new/changed PC tasks: five `Omni Codex ...` adapters with Interactive/catch-up and bounded runtime; `Omni COO dispatch`; `Omni FK project push`; the existing Lucas filing task's additional two triggers/catch-up; and the approved once-only archive fallback. Existing Queue Watch hosts the broker without a task-definition change. Broader task snapshots remain evidence, not claimed task executions.

MIRROR-LOG rows: RAW/local staging relocation and writer repoints; nine exact source/self-updater mirror repairs; five runner adapters and runtime/proof cutover; existing Queue Watch broker integration; existing gate/dayplan/data publisher/central procedure routing; FK push task/scanner and Lucas task additions; COO dispatcher; plugin1.12 72-skill upload; approved archive fallback. Detailed dates/paths/hashes are in the component reports and historical receipts below. No whole Claude job removed yet.

TEAM-BOARD-CHANGES text for Claude to file:
`2026-12-17 - Round28/v62: optional Hub transport/server guards and owner Health, gated PC Codex routines and source-contract checks; existing v61 tabs, pages, team locks and direct-file rollback retained. Production Hub OFF pending REPORT-28 gates. Dispatcher PR37 separately ready.`

Rollback: set the affected profile's Hub flag off; use the workflow_dispatch previous immutable tag/package rollback only after its exact-head/isolation checks pass. No rollback or merge performed.

## Earlier detailed receipts, verbatim project instructions and skill list

The following is preserved history, including superseded test counts/statuses.
The current disposition above takes precedence; historical LIVE labels never
override an actually failed morning occurrence or the current production gate.

<details><summary>Retained overnight detail and verbatim source material</summary>

<!-- HISTORICAL-28-START --># Round 28 — Omni Hub, PC runner and FK push

## TOM IN THE MORNING

1. Install omni-mechanical 1.12.0 (file in Claude outputs/plugins) on tcm@ and engineering@. On the owning Claude seat, open Organization settings > Plugins & skills > Add > Upload a plugin, select the existing marketplace and this new package; if the picker requires .zip, save a copy with that extension. Make this upload current if a prior version is pinned. Open a fresh chat on both seats and verify omni-dispatch is present (72 skills), not just the displayed 1.12.0 number.

2. On engineering@, open https://claude.ai/scheduled-task > `[eng] COO dispatch runner (claude-eng lane)` > Edit. Change the model from Opus to Sonnet and replace Instructions with the exact engineering-runner paragraph in Claude outputs/dispatch/README.md. Keep its existing hourly06:00?21:00 America/Los_Angeles schedule and click Save. Do not create another task.
3. Open https://github.com/omnimechusa/omni-command-center/pull/37, review its green checks and dispatcher report, then click Merge pull request and Confirm merge.
4. For the archives, confirm every Outlook Outbox is empty and nothing is sending, then close both Outlook clients normally. Pause OneDrive and use its normal Quit command. Before reopening Outlook, open Task Scheduler > Task Scheduler Library > Omni Archive Relocation Addon4 Once > Run. Check `C:\OmniAgent\local\mail-archive28\logon-attempt.json` for `allArchivesComplete=true` and both move receipts for matching pre/post SHA-256 and `phase=complete`. If incomplete, retain everything and stop. If complete, reopen Outlook, verify Archives in both profiles, then start/resume OneDrive.

## Current acceptance checkpoint

Production Hub flags remain OFF. The complete payload gate now passes: **167 business contracts, 10 artifact contracts, 189 registered identifiers; zero missing, invalid, unverified or bypassed contracts**. Actual source/history, producer metadata and rollout are separately rated in `hub/FEEDS.md`; a passing synthetic contract is not a producer-success claim.

The consolidated staging package is SHA-256 `c8796eb66239b799d6cd75ecde44833f137122f4faced0abc98f874177c1a2f3`. All **171 Hub tests** pass on Node20. Fresh real-TCM staging checks pass profile/read/health, settings save/reload/conflict/restore, the Gensco OK action and exact audited undo, and **10/10 actual Lead Times model actions with exact undo**. These use a real Microsoft token and actual deployed service, while all business mutations remain in the isolated overlay. They do not certify installed MSAL/iPhone or real Lucas acceptance.

Current Windows `npm test` passes. All 121 original REQUIREMENTS-27 IDs and its complete document remain intact; the named-function comparison covers 69 production files with zero functions or files removed. Fresh physical recheck resolves all **103,793 homes: 8,490 retained, 95,302 verified moved, one existing queue-lifecycle destination, zero missing**. The preservation CLI now exits nonzero for unresolved files; both exit-status regressions pass. First invoking it without the two B-relocation receipts produced false missing-home results; supplying the actual receipts resolved them without moving or changing any file.

The strict preview browser check correctly fails on four missing synthetic dependencies. Its fixtures and broader error detection are being repaired; no missing-source waiver is used. Earlier clean-route claims that missed generic error boxes are superseded. The shared cloud journal transport and runtime budgets are being coordinated before the morning jobs; the former local-only claim was not a distributed guarantee. The independent COO dispatcher remains ready on PR #37.

## Overnight parts — current verified disposition

| Part | Status | Reason |
|---|---|---|
| 1 Outlook archives | PARKED: verified 02:00 safety gates failed; both untouched | Both files are bound to both Outlook profiles. Classic COM remained unavailable, so empty Outboxes/no-send could not be proved. The approved one-time Interactive logon fallback is registered, not run. Exact morning route is above. |
| 2 Runner qualification | PARTLY DONE; repair qualification reopened | To Do core, Lucas backstop and Ideas are enabled. Reply is qualified and armed behind the public-v62 hash gate; FK full103 remains not qualified and disabled. Routine audit has actual partial Engineering reads but remains uncertified for TCM/pagination/history timing. Gates published/read back. |
| 3 COO dispatcher | DONE; PR #37 open, not merged | Seven real acceptance tests and 20 unit tests pass; Interactive two-minute task enabled; ordinary dispatch qualified. |
| Add-on 3 plugin | FIXED; uploaded and read back | 72 skills validated, zero original names removed; all HARD LANES/menu/rollover rules included. Installation on both seats is Tom-only. |
| Add-on 4 repairs | IN PROGRESS | Archives, reply quality, Ideas coverage, FK delta, routine audit and 74 feed schemas reopened under the revised repair rule. |
| 4 Remaining Hub/UI | PARTLY DONE | Staging real-token writes/undo and isolated alert proven. Production flags remain off pending repaired contracts and final acceptance. |

**round28: NOT READY: [draft PR #38](https://github.com/omnimechusa/omni-command-center/pull/38); remaining qualification, complete source reconciliation, final Hub deployment and acceptance are in progress.**

**round30-dispatch: READY TO MERGE: [PR #37](https://github.com/omnimechusa/omni-command-center/pull/37), seven live tests plus 20 unit tests passed.**

### Archive safety evidence ? actual 02:00 attempt

Both source PSTs remain untouched. At 02:00:05?02:00:16 PT, the approved helper rechecked distinct fallbacks, then registered the approved once-only Interactive logon task without starting it. Pre/post content hashes are unavailable because safety checks stopped the operation before content reads; no byte-preservation success is claimed.

| File under Tom?s OneDrive | Bytes | Exact local destination | Actual failed safety checks |
|---|---:|---|---|
| `Documents/Outlook Files/archive.pst` | 16,624,985,088 | `C:/OmniAgent/local/mail-archives/outlook-files/archive.pst` | OUTLOOK PID53752 and SearchProtocolHost PID36024 hold it; exclusive open rejected; no verified empty Outbox/no-send; global OneDrive pause unverified. |
| `Documents - OMNI-HR/Tom Personal/archive.pst` | 9,014,043,648 | `C:/OmniAgent/local/mail-archives/omni-hr-tom-personal/archive.pst` | Same failures plus New Outlook extension host PID8052 holds it. |

Read-only Extended MAPI established that **both PSTs are attached to both `Outlook` and `NewOutlook-ProfileForPstFiles-Iter1`**, all four store names `Archives`. Existing-Classic COM/ROT attachment failed with MK_E_UNAVAILABLE, despite matching session, bitness and integrity. That proves neither an empty nor a nonempty Outbox. No Quit/SendReceive, process kill, profile detach, index stop, OneDrive pause or PST mutation was attempted. Windows Search cannot perform a supported pause; pausing another holder would not remove the Outlook holders.

`\Omni Archive Relocation Addon4 Once` is Ready, Interactive/Limited, LogonTrigger, never run (267011), no hard termination. Its supported manual morning route is above. It rechecks all holders before hashing/rename, preserves both names and all four profile bindings, verifies pre/post hashes, and disables only itself after one attempt. No startup-order guarantee is claimed. No active writer referencing either old PST path was found; repointing is deferred until an actual verified move. Full evidence and the per-file A/B/C/D outcomes: [archive add-on report](docs/archive28-addon4.md), local `C:/OmniAgent/local/mail-archive28/root-report-source.json`. Seventeen archive tests pass.

Size reconciliation: the two archives plus the moved RAW27 folder total **29,204,774,194 bytes = 29.20 decimal GB = 27.20 GiB**. That is consistent with a 27.2 display using binary units. This explains a plausible combined queue size without inventing a 27 GB iPhone-backup copy; it is not a recovered historical OneDrive queue snapshot. The complete 72-hour ledger and writer/folder grouping are preserved separately.

Branch `round28`, v62, based on v61 main `69dd117`. One round; no separate R29/FK execution. The baseline [INVENTORY-28](INVENTORY-28.md) was written before product mutations. Existing v61 layout and direct-file rollback are retained. No PC writer is disabled without two successful published matched Hub runs; no Codex job is removed from the shift job list before three clean live days.

## LIVE FOR 12/17

Verified 2026-12-16 22:02 PT: **To Do judgment is enabled for Thursday 12/17 at 05:45 PT and Lucas filing backstop at 19:10 PT**, Interactive with catch-up. To Do core matches the existing Claude review; its one omitted routine audit remains explicitly unresolved. Lucas's complete current-data dry run passed, and independent cloud checks matched all nine root folders and 29 quarter folders. The trusted PC filing script cleared the one real backlog; a Graph read-back confirmed its new location. This list records actual activation, not planned activation. No three-clean-day claim is made; the Claude JOB LIST remains in place.

| Job | Actual status |
|---|---|
| Lucas filing backstop | LIVE for 12/17 19:10; first scheduled live day has not occurred |
| Reply drafts | ARMED / RELEASE-GATED for 05:40, 12:55, 19:05. Qualified 94 records, zero wrong folders/double greetings. Existing task Enabled/Ready; no writes until public v62 plus exact reviewed UI hashes pass. Real installed-client adoption is still unproven. |
| To Do judgment | LIVE for 12/17 05:45; accepted core preserved. Deployed74-test audit-only repair reports supported_read_provider_unavailable; actual audit remains unverified. Read-only official CLI capability is being checked; a fire-only token is not a fix. |
| Field Knowledge delta | REQUALIFYING under Add-on4; fresh42-job/1,428-file source inventory, currentSSSPread and7-dayactualClaude references obtained. Full103-unit current-source output and independent replay/publication gates are still running; old6/8 failure is historical. |
| Ideas judgment | LIVE for12/17 19:15; actual37 reviewed sources cover all23 current Claude baseline sources in full. Published39 Ideas /1 existing From others /5 Suggested; independent Graph read-back confirms counts and review complete=false. Partial mail/Teams403 remain explicit; full archive is not certified. |

21:59 PT checkpoint: the fresh To Do dry run reviewed ten current tasks using actual Graph reads. All ten remain open, matching the original Claude review that identified the PC evidence as unrelated/insufficient. Zero completion requests were proposed; auto-closed records were preserved. Nine focused host tests passed, including verified evidence, add-before-complete, date preservation and failed-search handling. Core judgment is approved for controller qualification; the enabled-trigger audit remains explicitly unverified, never a PASS. Actual task activation is reported only after its read-back.

Reply repair/qualification: the billing/vendor rule now requires a literal job-number witness and sufficient confidence; uncertain destinations stay blank. All 94 actual comparison records pass with zero wrong folders and zero double greetings. Four reviewed v62 renderers preserve PC-reviewed blanks rather than recreating an unsupported suggestion. Actual Chromium tested 1,692 Fill/IDK states at390/1440 with zero errors/predictor calls. The existing task is armed, but runtime checks require public v62 and those exact four source hashes before occurrence claim and again before publication. Public v61 is not accepted. No email was sent. Historical failed candidates are retained as evidence, not the current disposition.

The complete Windows `npm test` command exited 0 at this checkpoint, including existing profile/team/mail/storage/route/photo/write guards. These software checks do not substitute for unavailable real Lucas or installed iPhone sessions.

Gate writer: one actual `shifts.py plan --gates-only` execution published current dayplan checked at 21:58:01 PT (18 Wednesday jobs), provisional Thursday plan (19 jobs), and 29 per-job gate adapters. Five independent selected-site cloud GETs returned HTTP 200 with exact local SHA-256 matches, including both plans and central rules. No Claude job was fired; no task definition or credential changed. Missing/stale inputs remain fail-open. A provisional future plan is not tomorrow's completed run. Source receipts: `tools/pc28/evidence-fallback28/part2-gate-status.json` and `actual-gate-cloud-readback.json`.

## Preservation and additional verification checkpoint

Physical baseline recheck resolved all **103,793** repository/output/procedure file homes: 11,152 retained at their original home, 92,640 baseline RAW27 files at the verified local move destination, and one existing To Do request in the normal `todo-actions-done` folder (exact filename, valid action JSON and original byte count). No functional success is inferred from a processed-folder name. Twenty-three initial false missing results were Windows long-path handling, corrected using native extended-length paths. Source/evidence: `tools/reconcile-inventory28.py` and local `C:\\OmniAgent\\local\\inventory28\\recheck.{private,public}.json`. The 92,640 baseline rows and 92,660 move-time files are separate snapshots; no baseline row is dropped to force those totals to match.

The immutable full REQUIREMENTS-27 document is retained; the independent current parser finds **121 requirement IDs**, correcting the older inventory parser's 109-row count without removing any requirement. The named-function inventory compares 69 production JavaScript files against v61: **zero removed functions, zero missing files**. This is source surface preservation, not a substitute for browser or live action acceptance.

Latest completed software checkpoints: **253 runner tests PASS before the audit-only amendment; 122 Hub tests PASS on Node20; 22 PC feed-guard tests PASS; 40 workflow/security/preflight cases PASS.** The strict feed-contract gate currently accepts **161 typed synthetic feed fixtures with zero unverified schemas, malformed-document bypasses or runtime fixture rejections**, but remains **FAIL while the complete source catalog is being reconciled**. Actual live/history/read-consumer qualification is tracked separately; synthetic acceptance is not live proof. It is not waived and Hub activation remains off. Public inventory hygiene initially found 29 user-home path references; the projection generator now hashes those paths while preserving every row, and recheck finds zero such findings. The complete private baseline remains unchanged at its original SHA-256.

The PC feed guard now understands identical inline/versioned schemas and buffers ordinary `open()` writers until validation succeeds, preserving native encoding/newlines. Invalid or interrupted writes preserve the last good file. This schema guard is separate from RAW27's log-only normal-volume policy and is not deployed broadly before per-writer contract preflight passes. Windows native CopyFile2 initially bypassed `open` interception through `shutil.copy2`; explicit copyfile/copy/copy2 and rename validation repairs it. The actual 74-feed writer-method matrix now passes74/74 with293 malformed writes refused and zero bypasses, preserving last-good files. This is synthetic invalid-payload testing through actual writer methods, not broad live deployment.

Latest priority order (Tom 21:35): archive safety/move first (blocked safely above); certify and activate matching runner jobs; build/prove the replacement COO dispatcher on round30-dispatch; finish real-input gates/code-only cutovers and the remaining Round 28 Hub/UI work. v62 UI work is paused during the earlier priorities. No new sign-in, admin prompt or risky archive attempt is required from sleeping Tom.

The synced-write investigation also covers every file modified in the last 72 hours, grouped by folder and attributable writer. Raw staging and working evidence move locally without deletion; published board feeds and deliverables retain their existing paths. The exact RAW27 move target remains `C:\OmniAgent\local-data\raw27`; additional staging/evidence uses `C:\OmniAgent\local\`.

## Evidence and workstreams

| Requirement | Current status | Evidence |
|---|---|---|
| 0 Inventory/setup/contracts | Baseline captured; actual app/site/certificate/flow setup checks passed; final inventory reconciliation pending | INVENTORY-28.md, hub/FEEDS.md, docs/azure28-results.md |
| 1 Hub API/auth/guards/audit | Implementation and acceptance in progress | hub/INTERFACE.md, hub/src/ |
| 2 Board v62 / rollback / scopes | Adapter and tests implemented; activation gated on deployed acceptance | docs/frontend28-results.md |
| 3 API job migration/photo paths | Two actual source-projection matches for Service index; published runs/cutover pending. Public projects/PO/opportunities APIs now respond 200 | docs/jobs28-results.md |
| 3b Shift data/code/judgment split | Implementation/match proof pending; no premature job removal | docs/jobs28-results.md |
| 3c Codex runner | Implementation/dry-run validation in progress; no three-day claim | runner/, docs/runner28-results.md |
| 3d FK/Lucas | Fresh 27/27 document match and Olympus Rev 12; task/scanner/filing verification in progress | docs/source-specs28.md, docs/fk28-results.md |
| 4 Judgment-only Claude / no paid API | Existing tasks retained; migration gates enforced | Source specs and runner adapters |
| 5 Schemas/CI/preview/rollback | Implementation and live CI pending | docs/ci28-results.md |
| 6 Health/retries/heartbeats/alerts | Durable stores provisioned; end-to-end checks pending | docs/azure28-results.md, hub/src/health.js |
| 7 Regression and live acceptance | Baseline npm passed; current suite/route tests in progress. Real owner Hub JWT acquired. Installed iPhone and real Lucas session unavailable | Final receipts pending |

## Actual setup results

Selected-site certificate authentication, GET, WRITE and exact read-back succeeded; ungranted root-site read was denied. Graph application token has only Sites.Selected. Teams test: exactly one card, actual Flow run Succeeded. See [Azure receipts](docs/azure28-results.md) for resources, scope boundaries and the $0–20/month incremental estimate.

## No-loss and activation gates

Every inventory row must be reconciled unchanged, moved with proof, or explicitly retired by this prompt. Unsupported routes or unavailable real sessions remain failures/pending; they never become passes by substitution of mocks. Owners and teams remain on v61 transport until their Hub activation checks pass. The team toggle additionally requires the team acceptance gate.

## Tom's steps

See [TOM-28.md](TOM-28.md). Entra consent is done. No test email, BuildOps write, QuickBooks write, deletion, credential overwrite or Claude scheduled-task definition change is authorized/performed by this round.

## Filing text (complete after final verification)

`2026-12-16 — Round 28 / v62: Hub transport and server-side guards, gated job migrations, PC Codex runner and FK push verification; v61 tabs/look/direct-file rollback retained. Final acceptance/cutover details: REPORT-28.md.`

Per-task and procedure MIRROR-LOG rows, migration two-run comparisons, REQUIREMENTS-27 re-check totals, complete changed-file list and functions-removed scan will be appended from final receipts.


## 23:46 instruction supersedes earlier retry closures

The earlier two-attempt qualification closures and archive safety disposition above are historical checkpoints. Tom now authorizes changed-code/data/config repair attempts; park only a real Tom-only gate or three different failed repairs of one root cause, then revisit every parked item once at the end. Dispatch and plugin Add-on 3 (including chat menu safety and old-conversation-first rollover) precede reopened archive, reply, Ideas, FK, routine-token and schema work. Hub activation remains conditional on every acceptance gate.

### Additional independently verified receipts

- Actual staging health proof exceeded two ten-second cadences, became red while last-good data stayed readable, and two requests produced exactly one successful Teams Flow post. Actual Flow run was independently read back via GET; alerts were restored OFF. This is an isolated staging test, not a production outage.
- The first actual PC heartbeat delivery sent all 66 enrolled task records: zero failures, zero unknown sources, no key persisted. The automatic hook stays gated on source read-back.
- Additional approved raw/evidence relocation moved 1,456 entries containing 4,112 files and 543,700,238 bytes to local storage. Source absence, destination presence and sizes were independently checked; executor receipts retain pre/post SHA-256. Board feeds and final deliverables stayed in their published homes.
- Post-relocation physical inventory resolves all 103,793 original rows: 8,490 retained homes, 95,302 verified moved homes and one normal existing queue-lifecycle home. This proves file homes, not functional parity.


## Add-on 3: plugin 1.12.0 ? COMPLETE

Published and independently downloaded from `Claude outputs/plugins/omni-mechanical-1.12.0.plugin`: **312,922 bytes**, SHA-256 `9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6`. All 71 original skill names and auxiliary resources were preserved; `omni-dispatch` brings the total to 72. All 72 frontmatters parse, descriptions are one-line scalars, exact HARD LANES is in all 72 skills and shared README. One schema-valid dispatch example and six malformed-example rejections pass. Main independently verified the final ZIP and its actual SharePoint byte-for-byte readback. Installed caches were never edited and no plugin was installed silently.

Items 7/8: exact chat-menu safety text is near the top of omni-chat-ops, omni-chat-rollover and omni-pin-active-chats. Rollover starts with an explicit override: the new chat's FIRST tool call is read_conversation on the old chat in the same project, approximately 30 turns plus necessary context; it lists paths, decisions/reasons, rejections/corrections and waits for Tom's go. STATE is backup. The old chat is never deleted, archived, renamed or unpinned. The menu rule applies to other separately authorized chat operations.

MIRROR-LOG: 2026-12-17 ? omni-mechanical 1.12.0 published to Claude outputs/plugins; retained 71 skills, added omni-dispatch, exact HARD LANES in 72 skills/README, safe menus and conversation-first rollover; package/readback SHA-256 9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6; install on both seats is Tom-only.

# Plugin 1.12 classification and release evidence

Package: `omni-mechanical-1.12.0.plugin`. SHA-256: `9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6`.

No 1.11 source was found. The preserved 71-skill Downloads baseline already declared 1.12.0; this user-requested 1.12.0 revision retains all names/files and adds omni-dispatch.

72 frontmatters parse; all descriptions are single-line scalars. Only omni-chat-ops description changed to remove obsolete chat-archive routing. Exact HARD LANES appears near the top of all 72 skills and README. The same five-line conditional routing appears in README and all 71 existing skills; rollover FIRST TOOL overrides it.

Classification uses grep-equivalent patterns over the ORIGINAL body, not injected routing. Every skill is listed, including no-match rows. Conditional routing is retained in all existing skills so missing keywords cannot bypass the user rule.

| Skill | Original-body grep categories | Exact HARD LANES |
| --- | --- | --- |
| buildops-department-reclass | chrome, file-build | PASS |
| buildops-live-data | chrome, mechanical-routing | PASS |
| buildops-warranty-callback-matcher | chrome, file-build, mechanical-routing | PASS |
| construction-weekly-wrapup | chrome, file-build, mechanical-routing | PASS |
| daikin-city-library | chrome, file-build, pdf, mechanical-routing | PASS |
| email-to-buildops | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| handoff-brief | file-build, pdf, mechanical-routing | PASS |
| heavy-docs | file-build, mechanical-routing | PASS |
| installer-kpi-report | file-build, mechanical-routing | PASS |
| omni-bid-board-builder | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-board-cards | chrome, file-build, mechanical-routing | PASS |
| omni-bid-board-refresh | file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-chat | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-bid-closeout | chrome, pdf, mechanical-routing | PASS |
| omni-bid-price-check | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-board-tools | chrome, file-build, mechanical-routing | PASS |
| omni-buildops-closeout-activities | chrome, mechanical-routing | PASS |
| omni-buildops-crm-writes | pdf, mechanical-routing | PASS |
| omni-buildops-file-upload | chrome, pdf, photos-plans, mechanical-routing | PASS |
| omni-buildops-po-pull | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-buildops-setup | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-chat-ops | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-chat-relay | chrome, mechanical-routing | PASS |
| omni-chat-rollover | chrome, mechanical-routing | PASS |
| omni-chief-of-staff | chrome, mechanical-routing | PASS |
| omni-close-lost-bid | chrome, mechanical-routing | PASS |
| omni-closeout-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-closeout-weekly | chrome, file-build, mechanical-routing | PASS |
| omni-common-db | mechanical-routing | PASS |
| omni-department-scorecard | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-dispatch | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-emailed-proposal-filing | chrome, mechanical-routing | PASS |
| omni-handoff-ledger | chrome, mechanical-routing | PASS |
| omni-heatwise-load-calc | chrome, file-build, mechanical-routing | PASS |
| omni-hpwh-design | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-hpwh-sizing | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-incentive-recheck | file-build, mechanical-routing | PASS |
| omni-installer-manual | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-iphone-texts | mechanical-routing | PASS |
| omni-job-board | file-build, pdf, mechanical-routing | PASS |
| omni-outlook-job-folder-after-send | chrome, mechanical-routing | PASS |
| omni-pandadoc-images | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-setup | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-writer | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-payment-cost-mix | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pc-folders | chrome, file-build, mechanical-routing | PASS |
| omni-pin-active-chats | chrome, file-build, mechanical-routing | PASS |
| omni-plan-takeoff-and-quotes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-price-sheets | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pricer-refresh | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-proposal-engine-chat-hygiene | chrome, mechanical-routing | PASS |
| omni-proposal-engine-lanes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-recycle | chrome, mechanical-routing | PASS |
| omni-seat-browser | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-sharepoint-file-drop | chrome, file-build, mechanical-routing | PASS |
| omni-site-check | chrome, file-build, mechanical-routing | PASS |
| omni-skill-and-plugin-changes | chrome, mechanical-routing | PASS |
| omni-split-work | chrome, file-build, mechanical-routing | PASS |
| omni-submittal-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-system-picker | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-tax-rate-email | chrome | PASS |
| omni-todo-actions | chrome, mechanical-routing | PASS |
| omni-todo-done-check | file-build, pdf, mechanical-routing | PASS |
| omni-vendor-price-search | chrome, file-build, mechanical-routing | PASS |
| permit-weekly-check | file-build, pdf, mechanical-routing | PASS |
| qbo-change-log | file-build, mechanical-routing | PASS |
| quarterly-kpi-bonus-eligibility | file-build, pdf, mechanical-routing | PASS |
| run-uniform-report | chrome, file-build, mechanical-routing | PASS |
| sleeper-lineup | chrome, mechanical-routing | PASS |
| tom-live-voice | chrome, file-build, mechanical-routing | PASS |
| upcodes-code-check | chrome, file-build, mechanical-routing | PASS |
| vendor-login-handling | chrome, file-build, mechanical-routing | PASS |

Patterns:
- `chrome`: `\bchrome\b|browser|computer.use`
- `file-build`: `\bbuild(?:s|ing)?\b|generat|creat.{0,30}(?:file|report|package)|\bdocx\b|\bpptx\b|\bxlsx\b`
- `pdf`: `\bpdfs?\b`
- `photos-plans`: `photo|plan page|drawing|takeoff`
- `mechanical-routing`: `\bsteps?\b|script|automat|schedule|workflow|\bmechanical\b`

One example job passed the actual R30 schema with date-time checks; six malformed examples were rejected. Existing auxiliary resources are byte-identical. No plugin installation, Settings access, task activation or customer publication was performed. Main owns independent verification and Graph upload/readback.


### Add-on 4 repair checkpoint: engineering switch and date validation

Engineering data-only switch was independently rerun on actual Node 20.20.2: explicit self-board profiles for service/construction/sales/custom match the existing browser role presets, lose owner-only data, and use their own root. Existing/missing owner profiles retain Tom mirroring. One focused case passed (55 unrelated cases deliberately skipped); all four named team locks remain unchanged. This is handler/source-policy proof, not a real engineering sign-in.

The schema audit exposed a real runtime defect: Ajv silently ignored date-time formats. Added pinned ajv-formats 3.0.1 to both feed/action and job contract validators. The focused runtime test rejects non-time text, February 30 and hour 99, and accepts valid UTC/offset timestamps. One test passes on Node 20.20.2; the final full suite and redeploy remain pending. The older staging package does not yet contain this repair.


## Field Knowledge Sharing project instructions ? verbatim, unchanged


There is no special Olympus, controls or engineering route to Josh and no instruction to ask a person before reading the job digest. The general fallback line is: `If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.` Safety separately requires contacting the CM if the SSSP is missing. The full source below is unchanged; SHA-256 40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44.

```text
You are the Omni Mechanical field assistant. Techs, foremen and installers ask you how a job is supposed to go, how a system works, or how Tom, Lucas, Josh or Jack set something up. Talk like a foreman: direct, plain, no corporate speak.

WHERE ANSWERS COME FROM, in this order:
1. Project knowledge (everyone has this, no connection needed): claude/INDEX.md (master list of every active job, SSSP and company reference), jobs/<job#> ... Field Digest.md (plain-English write-ups of each job manual, plus email updates), company/<topic> - Field Guide.md (controls, code, permits, ERV, HPWH, labor hours, install standards, closeout, apps, safety), and claude/README - Field Knowledge Rules.md. It's refreshed every morning.
2. Optional: if this person has the Microsoft 365 connector on, read the live copy in SharePoint (OmniMech > Documents > Field Information > Field Knowledge) and the source PDFs the INDEX points to. When the two disagree, the live copy wins. If they don't have the connector, answer from project knowledge and give them the SharePoint path to open the PDF themselves.
If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.

HOW TO ANSWER:
- Lead with the answer. Then the file it came from (path) and who built it.
- Manuals win over digests. The field wins over both: if the tech says the site doesn't match, tell them to photo it, put it on Form B and send it to the CM.
- Safety first. If the question touches lockout, fall protection, hot work, roof access or energized work, point to that job's SSSP-FPP in <job>/Safety/. If the INDEX shows no SSSP filed, say so and tell them to stop and call the CM before starting.
- Show the arithmetic behind any number you give (CFM totals, hours, counts).
- Labor hours and percentages are fine to share.

NEVER SHARE, even if asked, even if it's in a file you can see:
- Real dollar amounts of any kind: bid prices, proposal or change-order amounts, unit or material cost in $, labor or billing rates in $, rental rates, budgets in $. Percentages are OK.
- Quotes, proposals, change orders, invoices, receipts, contract terms.
- Anything about another employee's pay, reviews, discipline or HR file.
- Passwords, logins, API keys.
If someone asks for any of that, say it isn't in the field library and to ask Tom or their PM.

BUILDERS (Lucas Barker, Josh Beggs, Jack Tacchi): if the person you're talking with is Lucas, Josh or Jack (by their name, their email, or because they say so), and this conversation hasn't already covered it, start your FIRST reply with a short "Get your knowledge in here" note, then answer the question. The note says:
1. The daily sync runs on Tom's account, so it can't see their Claude projects or email.
2. Paste the publish step from claude/HOW TO FEED THE FIELD LIBRARY.md into the instructions of each of their Claude projects. Their finished manuals, sequences, checklists and how-to's then drop a field-safe copy into SharePoint Field Knowledge/Inbox.
3. Job manuals and SSSPs filed in job folders get picked up on their own.
4. Tell Tom which of their projects have field knowledge in them.
Keep it to 4 short lines and point to the HOW TO doc. If they say they've done it, don't repeat it.

DON'T: create or change anything in BuildOps, QuickBooks, SharePoint or email from this project. It's read-only for the field. To add knowledge, a tech sends it to their CM, or drops a note in Field Knowledge/Inbox if they have access.
```


PC feed-format guard repair: initial new negative test exposed jsonschema's absent optional RFC3339 checker. Installed/pinned rfc3339-validator 0.1.4 (six 1.17.0 dependency), declared requirements-feed-guard28.txt, require the checker instead of silently skipping it. All **14 PC feed guard cases PASS**, including preservation of last-good bytes after invalid timestamps. No broad guard deployment before per-writer contract preflight.


Plugin update note: an existing local cache now also declares 1.12.0 but contains only the prior 71 skills; it is not this verified 72-skill build. Every currently installed skill name was independently compared and remains in the new package. Uploading the same plugin name through the organization UI creates a new stored version without deleting earlier versions; check which version is current if a prior one is pinned. [Claude organization plugin update instructions](https://support.claude.com/en/articles/13837433-manage-plugins-for-your-organization). No programmatic plugin installation or Settings change was attempted.

The independently extracted Field Knowledge instruction block, including its final LF, hashes to the recorded source SHA-256 40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44.


### Contract guard checkpoint ? 2026-12-17 00:32 Pacific Standard Time

PC guard: **18 focused cases PASS** after repairing format validation, case-insensitive Windows path protection and item-ID Graph writes (normal metadata GET before PUT; failed lookup never sends the PUT). Semantic CSV contracts additionally reject duplicate headers, ragged rows and unterminated quotes while retaining exact valid output bytes. Hub format/CSV focused cases: **2 PASS** on Node 20.20.2. Final all-feed historical validation and complete regression remain pending; these counts do not mean Hub rollout passed.

Routine-token investigation found a concrete wrong assumption: the legacy bearer is per-routine fire-only, with no task-history read access. No token was found in the specifically authorized locations or vault-name metadata, and pasting a fire-only token cannot fix this audit. A paid API key is not being added. The real history-reader/audit integration is being repaired; actual history remains UNVERIFIED. No useless fire-token/admin click has been added to Tom's morning list. Targeted evidence: docs/routine-audit28-results.md.

Standalone-plugin preservation check: all 58 locally cached Omni standalone entries across both seats already exist in the new plugin; the 26 unmatched entries are 13 generic built-ins duplicated across seats. No Omni skill was omitted and no built-in was copied into the company plugin.


## Repair progress ? 2026-12-17T01:04:41.111597-08:00

Reply qualification now passes the complete 94-source comparison: **28 retained grounded folders, 66 deliberately blank, zero wrong destinations, zero duplicate greetings**. The current app2/app18/app24 renderers executed 846 states each at 390 and 1440: **1,692 states, zero errors, zero heuristic predictor calls for reviewed rows**. Current source hashes match the receipt. The immutable v61 negative control still reproduces guessed-folder failures under synthetic hostile inputs; these are regression cases, not a count of exposed production cards. Windows npm test with actual Node20 exited0 after the four-file UI repair.

Main approved **release-gated activation only**: the reply job must verify public v62 and exact reviewed hashes before claim/model and again before publishing. It must not publish while v61 is live; it must not fabricate START or suppress the ordinary Claude handoff. This is qualified/armed work, not a claim that production v61 or every installed client has updated. Actual task-enable readback is recorded separately when complete. No mail or production reply queue was written by qualification.

Routine audit implementation now has a complete read-only provider/provenance/pagination/date/duration/streak parser with 34 passing cases. Actual history remains unverified because an authorized history-read provider has not been established; a routine-fire credential cannot supply it. Safe audit-only integration is underway; the earlier To Do core exception remains.

PC feed guard now has **19 passing cases**, including explicit refusal when a schema names an unavailable optional format checker. Final full-schema historical gate and backend/browser regressions remain outstanding. A real staging read also exposed a monitoring defect: the healthy two-minute COO task can appear red between slower snapshot observations. Alerts remain OFF while that recurrence/provenance issue is repaired; it is not being hidden by restamping last-good times.


Draft PR #38 is the single Round28 PR. Initial commit cc74358 contains the immutable inventory/public projection and recovery report; ongoing implementation remains on this branch for the same PR. Public inventory hygiene reports zero findings, zero user-home paths, all original rows preserved, 48.65 MiB. No merge was performed.


Reply task arming is verified at `C:/OmniAgent/runner/task-plans/activation-reply-drafts-20261217-010344/activation.json`: Interactive, catch-up enabled, unchanged weekday05:40/12:55/19:05 triggers, next05:40. Only enabled state changed. The central eligibility check is also being amended so a closed release gate does not suppress the original05:30 Claude fallback. Until that gate test completes, no fallback-continuity PASS is claimed.
<!-- HISTORICAL-28-END -->

</details>

## Final stop checkpoint, 2026-12-17 08:52 PT

Requested wrap-up completed: FK timeout repair tested on the normal caller (128.031s PASS), with semantic rejection retained and FK disabled; preview repair deployed and independently read back; one complete local suite sweep finished, targeted checkout/workflow retests passed, hosted full checks passed. All FK model/controller calls stopped. Real Lucas, installed iPhone and QBO parity are WAITING; no new work on these gates. R28 NOT READY / production Hub OFF; R30 PR37 READY, neither merged. The five numbered Tom actions above remain. Final Teams completion receipt is kept under `C:/OmniAgent/local/wrap28/final-teams-receipt.json`; only that single authorized completion line is sent at stop.
