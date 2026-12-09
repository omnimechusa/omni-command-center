# REPORT-17 ? v49

Date: 2026-12-09. Branch: round17. PR: https://github.com/omnimechusa/omni-command-center/pull/24 (OPEN, unmerged).

## Base and safety

- DONE: first Git status checked; no leftover merge/rebase existed. Unrelated dirty checkout was preserved and an isolated worktree created at C:/OmniAgent/work/round17 from current origin/main, 0bf344c.
- EXACT UPSTREAM PRECONDITION EXCEPTION: GitHub PR #23 (round16/v48) is OPEN with no merge commit. Current origin/main ends at PR #22/v47. It is impossible to start after #23 while also using current origin/main and leaving PRs unmerged. Round 17 uses current origin/main. No PR was merged; the PR description calls this out for the reviewer.
- DONE: index queries, manifest icon queries, sw.js SHELL/asset queries, and package.json bumped to v49.
- DONE: QBO untouched; BuildOps only read with the existing C:/OmniAgent/common/bo.py helper (normal authentication token exchange plus GET data requests). No mail/messages sent, content published, live-site deployment, photo copies, calculator edits, math/rate/price file changes, or open editors.

## 1. Native tools

DONE: Duct, Electrical, Plumbing, Pipe, Energy Credits, HPWH, Permit Desk, QR Codes and Proposal use lib/native-tools.js directly in page flow. Tool iframe construction and cached apptools loaders were removed. Responsive host CSS uses app styles and card/input/btn/t6/pill classes; the page scrolls. Mobile tables become labelled rows. Dense tables receive full-width cards; no nested scroll surface.

DONE: each open reads current SharePoint boards/cc/tools/<folder>/index.html.txt and dependency .txt files with no-store. Proposal reads boards/cc/apptools/round11/proposal.html and its permit runtime dependency. No calculator source is checked into this release. A TEMP-only runtime-source mutation/reopen test proves updates appear without a release.

DONE: original calculator scripts, config-before-app ordering, database reads/writes, saved runs, and Proposal tool navigation remain intact. Host fixes include transport.readUri, collection.doc paths, SPDB tab callbacks, subscription notifications, and original deferred script execution. Deferred config globals are scoped per mount so a slow response cannot supply another tool's prices; tools/test-native-config.cjs passes the out-of-order response regression. Generic automatic audit records are excluded from original typed run-log consumers to preserve their schema; original saved records are unchanged.

DONE: every calculation/input/output change appends inputs, full output text, user and ISO time into boards/<tool>/runs.json. Isolated board tests observed all nine files being written with all required fields. Test writes use TEMP overlays, never production run data.

DONE: numeric gate: all 18 tool/viewport cases match every numeric token and dollar string, plus default input values. Pipe has 2 original saved runs; both saved-run logs match at both widths. Other tools have 0 original saved runs in the current store. Pipe Save run and actual-cost update parity also pass.

Final numeric diffs: NONE for all nine tools at 390 and 1440. Initial host/test failures were fixed and retried: Permit Desk raised `Cannot read properties of undefined (reading 'readUri')`; Pipe raised `SPDB.announceTabs is not a function`; old dependency guard requested `ins-ductjs.txt` rather than `ins-duct.js.txt`. Initial CSS overflow in Permit Desk/QR and dense Plumbing/Duct tables was removed in the host only. No math changed to make a gate pass.

DONE: synced boards/cc/code/addons/tools.txt uses the same current host, loaded from addons/native-tools17.txt. Lucas/Josh loader fixtures pass all 18 cases. tools/shared-tools-17.patch records the shared add-on diff for review. TEAM-BOARD-CHANGES is in CLAUDE-TODO-17.md.

DONE: shots-17 contains every tool's <tool>-390-before.png, <tool>-1440-before.png, matching -after.png, and real board -board-after.png. Pipe saved-run captures are separate. Source, actual-board, and team-loader results are in native-parity-17.json, board-17.json and team-board-17.json. Real source/output details remain in private TEMP storage referenced by the result JSON.

## 2. Report tabs

- DONE: Service has Job/Visit Reports and Maintenance Reports. Field Reports removed from app6.js and its Service alias removed.
- DONE: Construction has Field Reports, Daily Check-Ins and Job/Visit Reports. Existing KPI and Thursday report types retain their separate tabs.
- DONE: explicit job type owns each visit report exactly once. Service/maintenance split follows the scorecard's BuildOps department/serviceAgreementId/job-type rules; department labels reuse the scorecard export by exact job number, with raw BuildOps department fallback.
- DONE: field reports remain grouped by project. Visit reports group by exact BuildOps job. Daily check-ins group by their exact project title. The newest report is open, previous reports are collapsed, 7 shown before +30 more. Exact matching photos remain on their report card.
- DONE: dynamic Spend Watch routes preserve all new report tabs. Actual-board captures verified 310 Service job groups, 150 Maintenance groups, 48 Construction visit groups, 19 project field groups and 44 check-in groups at both widths. All routes resolve to their requested view.

## 3. Jobs index and service photos

DONE: tools/service-jobs-index.py is installed as C:/OmniAgent/service/jobs-index.py. Task Scheduler `Omni Service Jobs Index` is Ready; daily at 6:10 AM, StartWhenAvailable, interactive user, 30-minute limit. The reproducible installer is tools/install-service-jobs-index.ps1.

DONE: first successful read-only export wrote boards/service/jobs-index.json with 672 jobs, 1103 visits and 994 visit-report links. Each job carries jobNumber, jobId, department, normalized jobType, original BuildOps job type, customer, property, visitDates and reportIds. Visit PDFs remain original source links; no photo files or PDF copies are made.

DONE: report identity joins use exact jobId/jobNumber/reportId or a unique explicit projectId; ambiguous identities are rejected. Current feed exports exact visit job IDs, removing the old need to guess a BuildOps job number from a project label. Photo filenames must match full jobNumber and visit date. No partial, fuzzy or date-only matching.

| Type | Reports joined | With matching photos | Photo-less |
| --- | ---: | ---: | ---: |
| Service | 561 | 16 | 545 |
| Maintenance | 274 | 11 | 263 |
| Construction visits | 159 | 2 | 157 |

Unmatched job identities: 0. Project-only rows in this new visit feed: 0. Total photo-less visit reports: 965. These stay photo-less. Details: shots-17/photo-audit-17.json. Counts reflect the existing daily manifest folders; no archive/date-only fallback was introduced.

## 4. Closeout

DONE: npm test, including the new exact identity/photo/tab guard, passes. 18 Python gate tests pass.

DONE: parity-contracts, parity-content, parity-lists, parity-photo, parity-mail and parity-jobboard all exit 0. Current-source native/tools gate passes 18/18; both entry points run the same comprehensive suite. Pipe persistence and Proposal-to-Electrical navigation pass. Actual board and shared team-loader checks pass. Existing mail guard retains its prior Thursday attachment limitation (`no exported attachment bytes`); that unrelated external attachment is not claimed as verified.

DONE: git diff --check passes. Private data and screenshots are outside Git. REPORT-17.md and CLAUDE-TODO-17.md are saved here and in the PR. PR remains open and unmerged.
