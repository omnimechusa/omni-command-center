# Omni Command Center

2026-12-13 — Round 22 v55 candidate restores v49 navigation/header and old route
homes over R21, adds owner recovery and Tom's two-seat data identity, source
freshness, profile diagnostics and the existing-job To Do mirror hook. See
[REPORT-22](../REPORT-22.md) and [restore matrix](restore-22.md). Real-owner
sign-in/installed-app proof and exact-text review remain open; R21 blockers are
unchanged. This branch is review-only, not a production deployment.

ORG-059 (2026-12-08): Work/Personal merge deterministic inbox runner results by UUID and poll every 15 seconds while idle. Shared desktop deployment updates the existing `boards/cc/code/addons/ui.txt` via `tools/deploy-chats059.py`. Refresh uses the signed-in Claude Code Remote connector once per 10-minute browser cooldown, then polls metadata every 30 seconds for six minutes. Pages cannot call that connector directly and shows the desktop requirement. Run `npm test` and `npm run dev`; see REPORT-1208.md for evidence and outstanding live acceptance.

Round 12 v39 was merged to main after integrating SPEND-01. Current changes target freshness, photo viewing, Service job reports, Lead Times completion, Follow-up decisions, live Outlook bid-folder state, and Content Queue count consistency. Round 12 Lighthouse, screenshot, test, and remaining-input evidence is in the SharePoint closeout report at Claude outputs/cc-fixes-1204/REPORT-12.md.

The GitHub Pages app serves the phone and installed Chrome desktop layouts from one build. SharePoint and Microsoft Graph provide data using the signed-in user?s permissions.

- Round 9 adds the wide layout, branded card types, Service Lead Times, and versioned install shell.
- Round 10 inventories every live section and sub-tab, including dynamic Tools and Wrap-Up routes for Tom-action badges. Background readers update both navigation levels; successful writes and local review actions refresh the badges without a reload.
- Queue writes use the shared SharePoint inbox. The independent PC watch is token-free; it now uses Claude Code CLI under the signed-in account; the cloud task stays as backup.
- The app exposes the full Content Queue, Site Health and Systems views. Parity actions and accepted source changes are listed in docs/parity-1206.md.
- [Round 9 screenshot index](../review/round9/README.md)
- [Round 10 badge screenshots and fixture](../review/round10/README.md)

- Round 11 starts the artifact parity matrix and adds the artifact QBO log, the embedded tools bridge and Lead Times source labels. See [parity status](parity-1206.md).

- 2026-12-06 | ORG-058 Round 11 continuation: verified live pipe config and two saved runs at both widths, added Meta receipt display, installed token-free queue watch, and created/read back six WordPress drafts. Runner pickup, Meta Planner and full action acceptance remain open.

- 2026-12-06 | Queue watch now claims pending/new requests and runs Claude Code Sonnet from C:\OmniAgent, holding watch.lock for the entire run with a 20-minute timeout. Live harmless date request completed under engineering@. Physical phone/Graph-upload acceptance remains separate from the tested 390px app UI plus real synced inbox transport.

- 2026-12-07 | ORG-058 Round 11 final: v37 completes the user-action parity inventory and real-file/temp-write harness at 390/1440. Restored Proposal's Electrical tool and native calculator links, shared management/uniform mirror writes and assignment, formatted XLSX dates, immediate full-view subscriptions, scalar Content briefs and labelled check-in exports. Photo/Content/Wrap-Up/follow-up/list/pipe record contracts are captured privately. Meta waits explicitly for missing credentials; no false posted receipts. Queue and six existing WordPress drafts left unchanged, watcher read-checked. PR #12 merge authorized by Tom; final deployment evidence is in SharePoint REPORT-11.md. This supersedes the earlier open implementation notes; remaining manual checks are Meta setup and signed-in report attachment access.


## SPEND-01 ? Spend Watch (2026-12-07)
Tom-only Construction Spend Watch and Purchasing recommendations read private boards/spend feeds. Decisions persist without removing evidence; 14-day snoozes expire. Ask buyer queues an Outlook draft, never a send. PC job uses its own read-only BuildOps pull, QBO emailed CSV, AP PDFs and common/mailgraph; no external accounting writes. Run `node tools/test-spend.cjs`; existing source guards still apply. Private data/screenshots remain outside Git.


## SPEND-R2 ? precision and history (2026-12-08)
Spend Watch uses current, per-rule history, and doubtful-invoice groups from the same private feed. Bulk history review stores one history-ok decision per actual flag key. Confirmed overhead exempts all four purchase-control rules while storage reviews remain visible. Recommendation headlines show both trip scenarios and first-year/later-year net ownership savings. Run `node tools/test-spend.cjs`; `node tools/spend-local.cjs` uses real private feeds with TEMP-only decisions and drafts. Private round-2 screenshots stay in spendwatch-send/shots-round2.

ORG-059 gatekeeper lives at C:/OmniAgent/gate/gate.py, with versioned sources in tools/gate. Eight new Windows task entries run deterministic checks; existing Claude schedules remain unchanged. Existing Graph and BuildOps helpers provide auth, with no printed secrets. Only an existing configured routine may be fired. Config paths/trigger IDs and the inherited routine-fire token are required; missing sources block. Per-check atomic snapshots, locks, work fingerprints, and durable fire intents prevent automatic duplicates. Source/schedule details and receipt recovery are in tools/gate/README.md. Installation-day checks do not establish one-week proof; no Claude task is yet eligible for Manual.

## Round 13 (v41)
Finance can prefer a fresh (<2 hour) QuickBooks API snapshot and fall back to report emails. The PC-side reader is GET-only for accounting reports and is gated on local credentials. Lead Time manual Delivered/Cancelled states persist through nonterminal BuildOps refreshes. Round 13 native-tool exact parity and Job Board parity remain open; tools remain framed pending verified parity.

## Round 14 (v44)
QuickBooks aging parsing now reads grand-total and per-customer/vendor Summary rows, and BalanceSheet Bank Accounts, with redacted saved-report tests. Finance labels fresh live API cash and displays account balances. The Duct native prototype now waits for SharePoint pricing configuration before calculating; its default probe matches the framed page. Tools remain framed until three real saved-run cases per tool can be compared to the cent. Job Board parity now loads the private 2026-12-07 fixture through the artifact's actual board initialization at 390px and 1440px. Evidence and remaining input steps are in SharePoint Claude outputs/cc-fixes-1204/REPORT-14.md and CLAUDE-TODO-14.md.

## Round 15 (v47)
Finance uses the AP report's WaFd cash headline beside live QuickBooks book cash and Payments to deposit. The live Finance view distinguishes open-invoice A/R, unapplied payments/credits, book A/R, retainage, and invoice-only aging. BuildOps field and service report views group history by job, default to the newest report, and use daily-drop manifest references for photos. The Job Board report selector also defaults to the newest run and places older runs in a collapsed, paged Previous reports list. Exact native-tool parity and the signed-in mail attachment fixture remain incomplete; itemized results and next steps are recorded in Round 15 closeout.
The branch was created from v45; origin/main advanced to v46 during the required pre-push rebase, so the Round 15 cache/version refs were advanced to v47 to avoid serving edited files under the already-used v46 cache key.

ORG-059 Round 2 (2026-12-08) supersedes the eight-gate fire plan: six work-file-only checks publish Claude outputs/gate/<check>.json, capped at 30 items, ten minutes before verified Pacific Claude starts. No Claude transport/token loading remains. SOP/Proposal retired. Failed checks publish has_work:true/complete:false; pending changes latch for two hours. Claude tasks keep schedules and need the first-step fresh-false/no-message guard. Closeout mapping/inbox remain blocked; watcher audited, untouched. See REPORT-1208.md Round 2 and tools/gate/README.md.

ORG-059 queue worker decision (2026-12-08T18:08:36-08:00): Windows task Omni CC queue watch is Disabled, retained with all files. The scheduled tcm@ queue runner trig_01DjbbHTUGKKGN2Zadw4G26E is the designated sole queue worker and was left unchanged.

## SPEND-R2C - department views (2026-12-08)
Construction and Service each have Tom-only Spend Watch Flags and Purchasing recommendations, independent badges, and a collapsed shared Unassigned group. The PO job/project wins over buyer defaults; no-PO items use people-roles department data. Both views share decisions and the Amazon recommendation. Storage is excluded. Data files stay private. Run `node tools/spend-departments-local.cjs` with the existing local Playwright module path for read-only real-data rendering and TEMP-only shared-decision tests at 390/1440 plus the artifact. Version v43; the legacy artifact Service section is registered in its top navigation when absent.
ORG-059-R3 (2026-12-08): Closeout now reads both job and project catalogs using page_size only; mapped OPEN->READY transitions, exact _inbox folder mtime changes, and Closed Jobs exclusions. Mapping-version-3 first run baselines entity maps without backlog; only inbox contributes initial work. BuildOps client declaration order and unknown OPEN project statuses are audited. Work-file mode and existing schedules remain unchanged. See REPORT-1208.md Round 3.

## SPEND-R2D (2026-12-08)
Spend Watch honors the original parent decision key on department-split aggregate cards, and shows unresolved-department recommendations in a collapsed group on both tabs. The backend assigns departments from exact BuildOps job/project evidence, not people defaults. Tabs, Tom-only access and draft-only actions are unchanged. The private-data harness also verifies aggregate actions write the existing parent key. Shell v45; existing runtime FILES covers the modified scripts. Tests: npm test; node tools/spend-departments-local.cjs with the local Playwright module path. Private captures: spendwatch-send/shots-round2d.
ORG-059 correction (2026-12-08T21:55:03-08:00): project On Hold is explicitly OPEN, overriding its declaration position, matching the job rule. Config/audit updated; one live work-file rerun succeeded unblocked.

## ORG-049 Needs review ? 2026-12-07
Shared phone/desktop Lead Times can confirm, dismiss, or correct the numbered job on extracted needs. Source quotes and links remain visible; unreviewed candidates never generate alerts. Verification: `node tools/test-leadtime-needs.cjs` and private `tools/leadtime-needs-local.cjs` (real files, temp writes).

## ORG-049 finish roll-up (2026-12-08)
PR13 rebased onto current main; Needs confirmation, dismissal, exact numbered-job correction and provenance coexist with existing manual complete/cancel controls. npm test now includes the Needs review model. Cache v46. The private PC scanner uses100 sources per nightly batch; Rev H/H2 mail/vendor/non-billable rules and Tom-only recipients are preserved. Private acceptance: leadtime-send/shots-finish-1208.


## Round 21 candidate index
REPORT-21.md, REGRESSIONS-21.md, CLAUDE-TODO-21.md and TEAM-BOARD-CHANGES.md track this unreleased candidate. app21.js/app21c.js and shared libraries implement native UI; same-app team configuration is lib/teams21.js. Canonical engineering/incentive/PC code is in omni-builds, not per-board copies.

22:15 follow-up: drift remains a Tuesday Morning Claude job; no PC port or source exports. Existing-writer QBO margin retrieval is proved privately; BuildOps assignment/manual-audit verification remains pending. Team Metrics cannot fetch the owner P&L projection.

22:50 degraded board: jobs down the left until verified people arrive; Time Cards retains full cards and totals; current margins stay unavailable until an actual department export exists. Route A/B waits for Tom without blocking these views. R21-STORE private API persistence/confirmation is verified; native-board integration is still pending.

Board guards now run on Windows CI on source/contract changes, including the strict next-refresh invariant and team boundaries. Draft review: https://github.com/omnimechusa/omni-command-center/pull/27; companion https://github.com/omnimechusa/omni-builds/pull/1.
