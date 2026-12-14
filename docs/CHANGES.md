# Command Center changes

- 2026-12-13 | Round 22 / v55 | Restored v49 shell/owner route visibility, old
  Finance/Sales/Command/Wrap-Up/report entry points, Sales alerts/catalog/source
  dates, two-seat owner data identity, shared mailbox grant diagnostics, queued
  backup To Do and file-only mirror publication. Added per-feed stale labels,
  390/430/1440 evidence and restore matrix. See REPORT-22 for unresolved acceptance;
  no merge, business-system writes or schedule changes.

- 2026-12-08 | ORG-059-J1 | Added UUID-based inbox chat merging, 15-second idle Work/Personal reads, one-shot desktop chat refresh with persistent cooldown and bounded metadata polling; updated the existing shared desktop add-on and v41 shell. Synthetic transport tests pass; actual Claude task-fire acceptance is pending authenticated access.

- 2026-12-06 | ORG-054 Round 9. Unified the Pages layout for phones and desktops, extended shared board actions, made queue writes conflict-aware, and refreshed the install shell and lion artwork.
- 2026-12-06 | ORG-054 Round 10. Added an actionable-subtab inventory with background badge counts, section totals, write-triggered refresh, and a timecard review action. Added a badge-inventory guard and 390px/1280px screenshot fixtures.
- 2026-12-06 | ORG-058 Round 11. Added the artifact QBO log, restored private tool package reads, surfaced Lead Times source freshness, and displayed social posts needing a publishing channel.

- 2026-12-06 | ORG-058 Round 11 continuation: verified live pipe config and two saved runs at both widths, added Meta receipt display, installed token-free queue watch, and created/read back six WordPress drafts. Runner pickup, Meta Planner and full action acceptance remain open.

- 2026-12-06 | ORG-058: replaced the unconfigured runner path with Claude Code CLI, accepted engineering login, added account logging/whole-run locking/timeout, and cleared old claims on app replies. Live date request completed; five isolated watcher tests pass.

- Queue view now checks for updated worker results every 15 seconds while idle, preserving unsent request/reply text. The standard refresh cadence elsewhere is unchanged.

- 2026-12-07 | ORG-058 Round 11 final: v37 completes the user-action parity inventory and real-file/temp-write harness at 390/1440. Restored Proposal's Electrical tool and native calculator links, shared management/uniform mirror writes and assignment, formatted XLSX dates, immediate full-view subscriptions, scalar Content briefs and labelled check-in exports. Photo/Content/Wrap-Up/follow-up/list/pipe record contracts are captured privately. Meta waits explicitly for missing credentials; no false posted receipts. Queue and six existing WordPress drafts left unchanged, watcher read-checked. PR #12 merge authorized by Tom; final deployment evidence is in SharePoint REPORT-11.md. This supersedes the earlier open implementation notes; remaining manual checks are Meta setup and signed-in report attachment access.

- 2026-12-07 | Restored To Do Add/Done/date controls that a later read-only view had hidden; task writes invalidate the live/snapshot aggregate before redraw. Corrected the shared file-copy name argument.

- 2026-12-07 | Round 12 merged from `round12` as v39 after integrating SPEND-01; added per-view source/freshness detail and route refresh, shared image lightbox, manual Lead Times completion/cancellation audit, Service Job Reports, confirmed Follow-up outcomes, live Outlook folder checks for On Hold/Might Bid, and unified Content Queue waiting logic. Public-site Lighthouse was run read-only; 390px/1440px before/after screenshots captured; source guards and parity actions pass, except Job Board parity needs a restored artifact source export.

- 2026-12-07 | Job Board Update this job/all preserves updateRequests and adds a tracked inbox request through the existing queue. Phone header gives the visible build tag room by hiding the redundant clock below 450px.


## SPEND-01 ? Spend Watch (2026-12-07)
Tom-only Construction Spend Watch and Purchasing recommendations read private boards/spend feeds. Decisions persist without removing evidence; 14-day snoozes expire. Ask buyer queues an Outlook draft, never a send. PC job uses its own read-only BuildOps pull, QBO emailed CSV, AP PDFs and common/mailgraph; no external accounting writes. Run `node tools/test-spend.cjs`; existing source guards still apply. Private data/screenshots remain outside Git.

- 2026-12-08 | Link and logo (v40): manifest icons were still ?v=31, so installed apps kept the old cached icon; now ?v=40 with the shell. Added a link preview (og/twitter tags + icons/og-card.png 1200x630 lion card) so a texted or pasted link shows the Omni logo and title, plus a 32px favicon.


## SPEND-R2 ? precision and history (2026-12-08)
Spend Watch uses current, per-rule history, and doubtful-invoice groups from the same private feed. Bulk history review stores one history-ok decision per actual flag key. Confirmed overhead exempts all four purchase-control rules while storage reviews remain visible. Recommendation headlines show both trip scenarios and first-year/later-year net ownership savings. Run `node tools/test-spend.cjs`; `node tools/spend-local.cjs` uses real private feeds with TEMP-only decisions and drafts. Private round-2 screenshots stay in spendwatch-send/shots-round2.

- 2026-12-08 | ORG-059-J2 | Added eight deterministic Python gate functions, private atomic state/logging, unchanged-work suppression and uncertain-fire locks; installed eight Windows check entries. BuildOps read auth verified. Tests cover no-work suppression, one-shot fire and source diffs. Missing task IDs/transport credentials and closeout/SOP/Proposal mappings remain explicit blockers; no Claude schedule changed.

- 2026-12-08 | Round 13 branch v41: added PC-only read-only QBO reporting client and Finance freshness fallback, manual Lead Time reconciliation preservation, v41 cache/version refs, and privacy-safe parity harness updates. Native tools remain framed because exact output comparison found a dollar-output mismatch; Job Board artifact parity is still blocked by fixture initialization. No production/live-site changes.

- 2026-12-08 | ORG-059-R2 | Replaced task firing with six work-file gates, removed SOP/Proposal registrations/functions, installed confirmed schedules minus ten minutes, added capped atomic/fail-open publication and event retention, audited BuildOps status values and existing CLI queue watcher without changing it. Ten gate tests and board guards pass; Claude guard edits and Closeout mapping remain with Tom.

- 2026-12-08 | v42: Finance only uses the QuickBooks API snapshot when AR, AP and cash all parsed; otherwise the 5 AM emails stay in charge (first live run had blank totals).
- 2026-12-08T18:08:36-08:00 | ORG-059 | At Tom's explicit direction, disabled (did not delete) Omni CC queue watch; retained its files and left the scheduled tcm@ queue runner unchanged. Verified Windows task state Disabled.

## SPEND-R2C - department views (2026-12-08)
Construction and Service each have Tom-only Spend Watch Flags and Purchasing recommendations, independent badges, and a collapsed shared Unassigned group. The PO job/project wins over buyer defaults; no-PO items use people-roles department data. Both views share decisions and the Amazon recommendation. Storage is excluded. Data files stay private. Run `node tools/spend-departments-local.cjs` with the existing local Playwright module path for read-only real-data rendering and TEMP-only shared-decision tests at 390/1440 plus the artifact. Version v43; the legacy artifact Service section is registered in its top navigation when absent.
- 2026-12-08 | Round 14: Corrected QBO summary-row and Bank Accounts parsing in the PC reader, verified redacted report tests and a live GET-only snapshot, and fixed Finance live cash labeling/account balances. Fixed the Duct native prototype config race; exact default probe matches, but native switching awaits three real saved cases per tool. Job Board harness now loads the private dated fixture through real artifact startup at 390px/1440px. Current upstream main is v43, so Round 14 advances the shell to v44.
- 2026-12-08 | ORG-059-R3 | Implemented Tom's job/project readiness rules, page_size-only reads, _inbox folder mtime diff, Closed Jobs exclusions and versioned baseline. Unknown project statuses stay OPEN and are audited; no Claude tasks/schedules changed. Added Closeout baseline/transition/reopen/folder/exclusion/pagination tests.

- 2026-12-09 | Round 15 (v47) | Finance now separates AP-report WaFd cash, QuickBooks book cash, payments to deposit, open-invoice A/R, unapplied credits, net book A/R and retainage. Field and service reports group prior history under collapsed per-job lists and match daily-drop photo references. Job Board latest run remains selected by default, with paged older runs under Previous reports. Finance capture and QuickBooks redacted-fixture tests pass; native-tool full parity and signed-in mail attachment export remain open. Origin main advanced to v46 during rebase, so cache refs advanced to v47. See REPORT-15.md and CLAUDE-TODO-15.md.

## SPEND-R2D (2026-12-08)
Spend Watch honors the original parent decision key on department-split aggregate cards, and shows unresolved-department recommendations in a collapsed group on both tabs. The backend assigns departments from exact BuildOps job/project evidence, not people defaults. Tabs, Tom-only access and draft-only actions are unchanged. The private-data harness also verifies aggregate actions write the existing parent key. Shell v45; existing runtime FILES covers the modified scripts. Tests: npm test; node tools/spend-departments-local.cjs with the local Playwright module path. Private captures: spendwatch-send/shots-round2d.
- 2026-12-08T21:55:03-08:00 | ORG-059-R3-HOLD | Corrected project On Hold to OPEN via explicit override; verified the audit and one live rerun unblocked. No baseline reset or Claude task changes; 18 gate tests pass.

## ORG-049 Needs review ? 2026-12-07
Shared phone/desktop Lead Times can confirm, dismiss, or correct the numbered job on extracted needs. Source quotes and links remain visible; unreviewed candidates never generate alerts. Verification: `node tools/test-leadtime-needs.cjs` and private `tools/leadtime-needs-local.cjs` (real files, temp writes).

## ORG-049 finish roll-up (2026-12-08)
PR13 rebased onto current main; Needs confirmation, dismissal, exact numbered-job correction and provenance coexist with existing manual complete/cancel controls. npm test now includes the Needs review model. Cache v46. The private PC scanner uses100 sources per nightly batch; Rev H/H2 mail/vendor/non-billable rules and Tom-only recipients are preserved. Private acceptance: leadtime-send/shots-finish-1208.


## 2026-12-10 ? R21 candidate, not released
Added source-based regression inventory, primary-open native UI repairs, shared tools, exception ownership, same-app team configurations and C dispatch/metrics/timecards. Existing report content retained in documented homes. No new scheduled Claude run or production task/file change. Full acceptance limitations are in REPORT-21.md.

22:15: applied Tom's drift-port withdrawal, verified existing-client current class margins, staged existing exporter patches, and tightened team Metrics to the Scorecard/Payment Mix allowlist. 25 PC contracts pass. No production deployment or added Claude schedule.

22:50: implemented job-based week grids, whole-card jobs/hours and explicit margin/source limits. Stopped further BuildOps investigation and withdrew the wider Maintenance candidate. Regenerated shared engineering bundle from canonical core; private immutable-result milestone verified with 121 repository tests (one skip), 25 PC tests, HTTP and visual PDF checks. No production rollout/new Claude run.

Added push/PR Board guards workflow (no cron, no Claude) so next-refresh, naming/catalog, team scope and existing board contracts are exercised in CI as well as locally.

Main badge availability now follows the person's actual counter source: team Finance (Scorecard/Payment Mix only) has no misleading aggregate zero bubble. Browser checks cover all four identities at desktop/mobile, and the portable role guard covers this policy in CI.

2026-12-11 checkpoint: unknown badge counts show ? rather than a fabricated zero; identity changes clear old counts and late old-identity badge refreshes are discarded. Job Board next-refresh labels now select a future occurrence relative to both source time and the current clock, with a regression guard.
