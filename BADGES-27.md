# R27 registered-route badge audit - D / addon1

**D software audit: FULLY CERTIFIED / PASS under fake authentication for all 138 registered owner/Lucas sub-routes.**

Final independent browser run: **138 PASS, 0 concrete discrepancies, 0 BLOCKED_SOURCE, 0 UNCERTIFIED**. Process exit code **0**. Run completed 2026-12-16T22:07:13.361Z; owner 78 routes, Lucas 60. Browser page errors: 0. All five recorded application source hashes matched at the start and end of the complete sweep.[^apphashes]

| Acceptance scope | Outcome | Evidence boundary |
| --- | --- | --- |
| D software badge/card audit | FULLY CERTIFIED / PASS | All 138 registered routes, with independent predicates and real locally synced shared-feed versions; fake owner/Lucas identity. |
| Reference page zero-badge policies | PASS, 48 routes | No pending decision queue represented by those registered page policies. |
| Actionable source/page predicates | PASS, 90 routes | Count comparisons, including unread-report transitions and alias pre-navigation bubbles. |
| Real Microsoft authentication and permissions | UNVERIFIED | Existing owner GET exports/snapshots and synthetic Lucas Graph fixtures; no real MSAL session was exercised. |
| Live Lucas account acceptance | UNVERIFIED | No real Lucas sign-in, mailbox/task mutation, or acceptance claim. |

Certification applies to this registered inventory and the observed source versions, not invented records, future feed freshness, or a live Microsoft session. No source data was edited. Source-hash provenance is recorded separately from acceptance.[^feeds]

## Final current-code rerun after defensive SourceError fixes

The full independent D audit was rerun after the final app.js SourceError renderer-throw fallback card with Retry and app24.js invalid last-good-date guard, following the earlier persisted source decisions and explicit denied-source pause/manual-Retry changes. **138 PASS / 0 FAIL / 0 BLOCKED_SOURCE / 0 UNCERTIFIED; exit 0.** The five tracked application hashes remained unchanged throughout the run. This certifies D badge predicates on the final defensive code; branch-specific SourceError behavior tests are separately owned. No production files were changed by this rerun or evidence packaging. Real Microsoft/personal verification remains UNVERIFIED. The withdrawn mobile initial Done claim is not certified or reinstated by this badge audit.

## All four concrete discrepancies resolved

Lead main applied the app24.js/app27.js fixes. This D audit edited only `tools/test-round27-badge-cards.cjs` and this document; Locke's mobile app5/CSS work remains separately owned.

| Person / route | Earlier discrepancy | Final before -> after | Independent expected | Result |
| --- | --- | ---: | ---: | --- |
| owner construction/act | 2 vs 22: generic pm/co identity collapse | 22 -> 22 | 22 | PASS |
| owner finance/plan | 0 vs 4: no authoritative deadline collector | 4 -> 4 | 4 | PASS |
| owner tools/permits | 0 vs 3: alias collector absent | 3 -> 3 | 3 | PASS |
| lucas tools/permits | 7 vs 3: stale flagged-permit alias policy | 3 -> 3 | 3 | PASS |

`needs24` now excludes Handled and uses the sink key/card ID/control ID/title, removing the generic control-family collision; source-click lookup supports data-k. The new Finance/Plan and tools/permits collectors match the independently evaluated deadline and destination-portal predicates. Owner Today was rechecked against the new stable source identities and matched 306/306.

The owner Marketing predicate was corrected to count distinct unsunk **flagged** cards, excluding the unflagged reference card, as the owner's Needs You policy requires: 37/37. Team Marketing retains its registered unsunk action-card policy. This was an audit-selector correction, not a new app fix or a change to source data.

## Lucas Today refresh/race verification

Lucas pre-navigation badge 1; actionable due-task cards 1; page badge 1. Independently exercised off-page refresh, navigation to Today, a second background refresh, and two overlapping forced collectors:

| Check | Observed | Expected | Result |
| --- | ---: | ---: | --- |
| offPage | 1 | 1 | PASS |
| onPage | 1 | 1 | PASS |
| secondBackground | 1 | 1 | PASS |
| forcedCollectors | 1 | 1 | PASS |

Both `refresh(true)` calls are awaited. The fake team identity uses fixture personal Graph records and real synced shared feeds. This certifies the software collector/protection/race behavior, with real Microsoft acceptance still unverified.

## Independent audit method

The runner discovers tab DOM plus `subsOf` registration, visits every sub-route, and uses a fresh page for each person. Actual badges are measured separately from expected counts. DOM totals include reference/history cards and are diagnostic; each row below gives its actionable predicate or reference policy. Source/error and certification states remain separate: BLOCKED_SOURCE requires an actual source/render error, UNCERTIFIED means the predicate is not independently established despite any available data, FAIL means a concrete mismatch, PASS means agreement. The final run has zero in all three non-pass categories. Owner Email was readable in this run and independently compared 32 actionable conversations with badge 32; it is not classified as blocked.

Real shared files are read through the existing local browser harness with `CC_LIVE_SYNC=1`. Owner Graph uses the existing GET mail export and To Do snapshot. Lucas mail/calendar/tasks use explicit fixtures. External browser network is blocked; transport mutations are rejected. No live writes, credentials, scheduled tasks, deletes, native browser tool, or REPORT edits were used.

Independent predicates cover selected-list task deadlines; distinct actionable Inbox conversations with reply/draft/options/filing flags and sunk timestamps; current-person wrap actions; newest unique-subject/job check-ins and saved Done; today's unassigned/late visits and saved dismiss/snooze; active flagged jobs joined to visits; quote approval states; no-visit agreements; raw missing per-trip part lines (annual reference excluded); open callbacks and quiet decisions; lead-time rules and business-day quiet periods without `alertsFor`; area exception requests; newest unreviewed timecards; open spend OK keys excluding history/doubtful/handled; content and other marketing decision flags; due sales/follow-up identities; overdue finance rows; and reference-page zero policies.

Repeated maintenance trip cards appearing in both Late and Needs ordering are counted once by trip ID; distinct source cards retain their exact context keys. Owner Needs You counts distinct unsunk flagged cards. Aliases compare their own pre-navigation bubble with their canonical destination predicate; navigation correcting a bad pre-count cannot conceal a failure.

Owner Today independently unites rendered actionable source bands, preserving task/chat/wrap/sales identities, then independently reloads systems decisions and jobsite file count. Calendar, upcoming bids, grouped lead rollups and the non-urgent A/R aggregate are reference. Its expected count is not copied from BADGE/CCBadges27 or derived from the production badge refresh computation.

Unread reports are checked before and after navigation: independently group newest report per job within ten days, exclude viewed IDs and saved dismiss/snooze, compare pre-visit unread count, then require zero after successful local viewed-ID recording. Report history totals are not mistaken for pending work. Missing optional decision files follow the documented empty-decision policy; this does not certify a missing mandatory business feed.

## Reproduction

`node tools/test-round27-badge-cards.cjs` (Playwright required). This workstation used `NODE_PATH=$env:TEMP\round27-badge-deps\node_modules` and `CC_BROWSER_EXECUTABLE=$env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1255\chrome-headless-shell-win64\chrome-headless-shell.exe`. The executable override is optional when installed browser and Playwright versions match. Node syntax check passed.

Full JSON: `%TEMP%/round27-badge-cards/badge-cards27.json`. `CC_BADGE_OUTPUT` overrides the evidence directory. `CC_BADGE_PERSON` and comma-separated `CC_BADGE_ROUTES` support partial diagnostics; neither filter was set for this final full run. No partial run is represented as full certification.

## Final packaged evidence and read-only command receipt

- [Sanitized public summary: counts, current predicates, hashes](docs/evidence-27/badge-addon-summary.json)
- [Sanitized public command log](docs/evidence-27/badge-addon-command.log)
- [Exact-command artifact receipt](docs/evidence-27/badge-addon-receipt.json)

The receipt records the exact PowerShell command, working directory, observed execution session **79604**, exit **0**, five tested code hashes, artifact byte lengths and SHA-256 digests. Public logs are sanitized projections of the complete private log. Real Microsoft/personal and live Lucas acceptance remain UNVERIFIED. No app/source-data changes were made by this final D rerun or packaging.

New private copies are under synced `cc-fixes-1204/shots-27/addon-badge-evidence/private/`; prior read-only copies remain preserved:

- `badge-cards27-certified-20261216T220713Z.json` - read-only; SHA-256 `7c62363add1b6f88fd22744d4c46667d7deefaa5abbb885f1059420fefedd8ab`.
- `badge-cards27-certified-20261216T220713Z.command.log` - read-only; SHA-256 `a1b202e7d565e2951969b6d719a74b638a2c2cc578ef5726f46a10b9e28a9188`.
- `badge-cards27-certified-20261216T220713Z.receipt.json` - read-only; SHA-256 `b54937b619273d5163d2d9a547ad0e34d323fc067d9b0fe07d4b1cc5f387e8e4`.

The JSON and original UTF-16 log are byte-identical to their TEMP originals. Public artifacts allowlist counts, predicates and hashes; raw bodies, card titles, headings, message IDs, account addresses and private source paths are excluded. The main report remains separately owned.

## Every registered owner/Lucas sub-route

Before/after are measured bubble counts; `unknown` is an unpopulated pre-navigation source. Missing visible bubbles after navigation mean zero. Expected is independently calculated. C/R/B are all DOM cards / table-body rows / action buttons, including reference content. Report predicates include the independently calculated pre-visit unread expectation. Alias rows measure the actual destination and independently check the pre-navigation alias.

| Person | Route | Before -> after | Expected | C/R/B | Result | Predicate / evidence |
| --- | --- | ---: | ---: | --- | --- | --- |
| owner | command/today | 306 -> 306 | 306 | 0/0/465 | PASS | Independent union of rendered actionable dashboard bands keyed by source identity; calendar/upcoming-bid/lead rollup and non-urgent A/R aggregate reference excluded; systems retain source route and jobsite adds published file count |
| owner | command/email | 32 -> 32 | 32 | 48/435/488 | PASS | Distinct Inbox conversation IDs with any unsunk message needing reply/draft/options/filing; Drafts reference excluded |
| owner | command/work | 0 -> 0 | 0 | 58/0/351 | PASS | Distinct project/title active chat cards waiting on you, excluding moving and sunk |
| owner | command/personal | 0 -> 0 | 0 | 6/0/39 | PASS | Distinct project/title active chat cards waiting on you, excluding moving and sunk |
| owner | command/todo | 47 -> 47 | 47 | 73/0/1 | PASS | Open selected-list tasks due today/past; owner excludes delegated task titles |
| owner | command/admin | 0 -> 0 | 0 | 7/0/17 | PASS | Open management rows assigned to Tom; completed/duplicate/by-design/wont-fix excluded |
| owner | command/incidents | 3 -> 3 | 3 | 3/0/12 | PASS | Rendered incident/finding/session cards carrying an Approve fix control after dismiss/snooze filtering |
| owner | ideas/parking | 0 -> 0 | 0 | 9/0/12 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | ideas/others | 0 -> 0 | 0 | 0/0/0 | PASS | From others status New, excluding explicit test verification rows |
| owner | construction/act | 22 -> 22 | 22 | 40/0/120 | PASS | Outermost actionable flag/bad/you/glance cards with titles, excluding source error cards; reference and maintenance summary cards excluded from owner Needs-you predicate |
| owner | construction/week | 1 -> 1 | 1 | 0/47/54 | PASS | Today same-family open visits with no assignment or elapsed end and no completion; dismiss/snooze excluded |
| owner | construction/todo | 2 -> 2 | 2 | 3/0/25 | PASS | Current-person action rows by assignee/owner/group, excluding saved Done and sunk |
| owner | construction/kpis | 0 -> 0 | 0 | 156/0/156 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | construction/field | 15 -> 0 | 0 | 84/0/895 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=15 (20 job groups / 107 source reports) |
| owner | construction/visits | 0 -> 0 | 0 | 48/0/73 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=0 (48 job groups / 159 source reports) |
| owner | construction/checkins | 1 -> 1 | 1 | 47/0/156 | PASS | Newest per-job check-in across unique subjects, flags/missing/needsTom, excluding saved Done |
| owner | construction/leadtime | 89 -> 89 | 89 | 46/760/3941 | PASS | Distinct eligible red/amber item IDs, excluding closed/tests/old inactive jobs and three business days after Asked |
| owner | construction/metrics | 0 -> 0 | 0 | 2/12/8 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | construction/timecards | 12 -> 12 | 12 | 30/439/38 | PASS | People with same-family or unspecified-department timecard rows and newest card not locally reviewed |
| owner | construction/review | 0 -> 0 | 0 | 0/0/0 | PASS | Pending exception requests for this operating area |
| owner | construction/spend | 25 -> 25 | 25 | 375/0/1660 | PASS | Distinct open spend flag keys with OK control; history, doubtful and handled groups excluded; unassigned flags included |
| owner | service/act | 27 -> 27 | 27 | 41/0/176 | PASS | Outermost actionable flag/bad/you/glance cards with titles, excluding source error cards; reference and maintenance summary cards excluded from owner Needs-you predicate |
| owner | service/dispatch | 2 -> 2 | 2 | 5/4/24 | PASS | Today same-family open visits with no assignment or elapsed end and no completion; dismiss/snooze excluded |
| owner | service/jobs | 1 -> 1 | 1 | 564/0/974 | PASS | Open job records flagged/needsTom or joined to today unassigned/late visit jobs |
| owner | service/agreements | 5 -> 5 | 5 | 70/0/282 | PASS | Agreements with noTripsEver; other agreement rows reference |
| owner | service/materials | 62 -> 62 | 62 | 71/63/287 | PASS | Per-trip unreceived/unordered missing part lines on needs-order active trips; missing agreement list counts one verification card; annual excluded |
| owner | service/quotes | 0 -> 0 | 0 | 3/0/4 | PASS | Explicit awaiting/pending/needs approval quote status (independent regex; other statuses need review) |
| owner | service/callbacks | 3 -> 3 | 3 | 172/8/628 | PASS | Open callback records excluding saved dismiss/snooze and terminal statuses; complete/closed history excluded |
| owner | service/reports | 15 -> 0 | 0 | 323/0/536 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=15 (323 job groups / 578 source reports) |
| owner | service/maintenance | 9 -> 0 | 0 | 158/0/191 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=9 (158 job groups / 283 source reports) |
| owner | service/leadtime | 11 -> 11 | 11 | 9/124/798 | PASS | Distinct eligible red/amber item IDs, excluding closed/tests/old inactive jobs and three business days after Asked |
| owner | service/metrics | 0 -> 0 | 0 | 2/12/9 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | service/timecards | 12 -> 12 | 12 | 12/61/13 | PASS | People with same-family or unspecified-department timecard rows and newest card not locally reviewed |
| owner | service/review | 0 -> 0 | 0 | 0/0/1 | PASS | Pending exception requests for this operating area |
| owner | service/spend | 11 -> 11 | 11 | 213/0/913 | PASS | Distinct open spend flag keys with OK control; history, doubtful and handled groups excluded; unassigned flags included |
| owner | bonus/construction | 0 -> 0 | 0 | 5/62/8 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | bonus/service | 0 -> 0 | 0 | 5/16/8 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | sales/act | 116 -> 116 | 116 | 116/0/1040 | PASS | Distinct due bid/follow-up/decision controls excluding lead drawer; inspect keyed identities if mismatch |
| owner | sales/due | 3 -> 3 | 3 | 30/0/121 | PASS | Tom open unsent bids due or explicitly needsTom; other estimator/upcoming pending cards are reference |
| owner | sales/mightbid | 0 -> 0 | 0 | 0/0/1 | PASS | Live folder matched bids excluding sunk; private mailbox fixture/source limitation |
| owner | sales/followups | 113 -> 113 | 113 | 148/0/1098 | PASS | Current estimator due follow-up rows, open relationship/date stages, excluding terminal/snoozed |
| owner | sales/submitted | 0 -> 0 | 0 | 278/0/1177 | PASS | Submitted bid history; active chase dates counted under Follow-ups |
| owner | sales/hold | 0 -> 0 | 0 | 0/0/1 | PASS | Live folder matched bids excluding sunk; private mailbox fixture/source limitation |
| owner | finance/act | 16 -> 16 | 16 | 26/7/64 | PASS | Outermost actionable flag/bad/you/glance cards with titles, excluding source error cards; reference and maintenance summary cards excluded from owner Needs-you predicate |
| owner | finance/cash | 1 -> 1 | 1 | 4/5/5 | PASS | Active account rows with supplied negative numeric balance |
| owner | finance/ar | 10 -> 10 | 10 | 36/161/72 | PASS | Customer rows with over60 > 0; full aging table includes reference rows |
| owner | finance/pl | 0 -> 0 | 0 | 17/277/68 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | finance/score | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | finance/paymix | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | finance/log | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | finance/cf | 0 -> 0 | 0 | 2/1/4 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | finance/ap | 11 -> 11 | 11 | 36/2/72 | PASS | Vendor rows with over30 > 0; full aging table includes reference rows |
| owner | finance/plan | 4 -> 4 | 4 | 12/41/48 | PASS | Tom get-ready plan rows with deadline before today |
| owner | marketing/act | 37 -> 37 | 37 | 43/0/155 | PASS | Outermost actionable flag/bad/you/glance cards with titles, excluding source error cards; reference and maintenance summary cards excluded from owner Needs-you predicate |
| owner | marketing/content | 7 -> 7 | 7 | 114/0/379 | PASS | Needs channel/token or failed Meta plus unsunk new/pending approval cards |
| owner | marketing/site | 0 -> 0 | 0 | 30/22/117 | PASS | Published needsTom site rows excluding settled statuses |
| owner | marketing/reviews | 22 -> 22 | 22 | 23/0/90 | PASS | Proposed review cards excluding sunk records |
| owner | marketing/ideas | 1 -> 1 | 1 | 65/0/260 | PASS | NeedsTom/question idea cards excluding terminal statuses |
| owner | marketing/systems | 0 -> 0 | 0 | 5/0/20 | PASS | Findings explicitly awaiting Tom approval; informational marketing finding cards excluded |
| owner | marketing/leads | 0 -> 0 | 0 | 0/0/0 | PASS | Lead directory/reference; open flagged operating work lives in Needs you; no registered pending decision badge |
| owner | tools/hpwh | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/pipe | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/plumb | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/duct | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/elec | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/credits | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/codes | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/rebates | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/qr | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/loadcalc | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | tools/permits | 3 -> 3 | 3 | 16/0/16 | PASS | Registered Permit Desk alias lands on permits/portals: compare alias bubble with destination actionable portal cards; destination permits/portals |
| owner | tools/dash | 0 -> 0 | 0 | 10/0/10 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | permits/permits | 7 -> 7 | 7 | 50/8/188 | PASS | Open permit rows carrying at least one flag |
| owner | permits/insp | 17 -> 17 | 17 | 31/0/31 | PASS | Inspection cards with required or scheduled status; completed history excluded |
| owner | permits/review | 3 -> 3 | 3 | 3/0/9 | PASS | Plan-review/correction/resubmittal permit cards (app18 V.permits_review) |
| owner | permits/portals | 3 -> 3 | 3 | 16/0/16 | PASS | Portal cards whose published needsTom is true; refresh control alone is not an action predicate |
| owner | hr/uniforms | 0 -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| owner | hr/tools | 0 -> 0 | 0 | 19/0/76 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | command/today | 1 -> 1 | 1 | 1/0/5 | PASS | team24.js On my plate due-task cards only; Email and Calendar are reference. Compare both background pre-visit and page badge |
| lucas | command/email | 0 -> 1 | 1 | 2/0/10 | PASS | Distinct Inbox conversation IDs with any unsunk message needing reply/draft/options/filing; Drafts reference excluded |
| lucas | command/todo | 1 -> 1 | 1 | 2/0/4 | PASS | Open selected-list tasks due today/past; owner excludes delegated task titles |
| lucas | command/calendar | unknown -> 0 | 0 | 1/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | construction/act | 40 -> 40 | 40 | 40/0/120 | PASS | Unsunk construction action-card identities (permit/inspection/job), excluding Handled |
| lucas | construction/week | 1 -> 1 | 1 | 0/47/54 | PASS | Today same-family open visits with no assignment or elapsed end and no completion; dismiss/snooze excluded |
| lucas | construction/todo | 2 -> 2 | 2 | 3/0/21 | PASS | Current-person action rows by assignee/owner/group, excluding saved Done and sunk |
| lucas | construction/kpis | unknown -> 0 | 0 | 156/0/312 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | construction/field | 15 -> 0 | 0 | 84/0/844 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=15 (20 job groups / 107 source reports) |
| lucas | construction/visits | 0 -> 0 | 0 | 48/0/5 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=0 (48 job groups / 159 source reports) |
| lucas | construction/checkins | 0 -> 0 | 0 | 30/0/0 | PASS | Newest per-job check-in across unique subjects, flags/missing/needsTom, excluding saved Done |
| lucas | construction/leadtime | 89 -> 89 | 89 | 46/760/3757 | PASS | Distinct eligible red/amber item IDs, excluding closed/tests/old inactive jobs and three business days after Asked |
| lucas | construction/review | unknown -> 0 | 0 | 78/0/156 | PASS | Team operating scorecard and request-entry surface; no owner pending-review queue |
| lucas | construction/metrics | unknown -> 0 | 0 | 2/12/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | construction/timecards | unknown -> 12 | 12 | 12/60/12 | PASS | People with same-family or unspecified-department timecard rows and newest card not locally reviewed |
| lucas | service/act | 41 -> 41 | 41 | 41/0/12 | PASS | Late trips + needs-order trips + no-visit agreements + distinct service lead alerts; lead rule independently audited on leadtime row |
| lucas | service/dispatch | 2 -> 2 | 2 | 5/4/24 | PASS | Today same-family open visits with no assignment or elapsed end and no completion; dismiss/snooze excluded |
| lucas | service/jobs | 1 -> 1 | 1 | 564/0/64 | PASS | Open job records flagged/needsTom or joined to today unassigned/late visit jobs |
| lucas | service/agreements | 5 -> 5 | 5 | 70/0/2 | PASS | Agreements with noTripsEver; other agreement rows reference |
| lucas | service/materials | 62 -> 62 | 62 | 71/63/3 | PASS | Per-trip unreceived/unordered missing part lines on needs-order active trips; missing agreement list counts one verification card; annual excluded |
| lucas | service/quotes | 0 -> 0 | 0 | 3/0/4 | PASS | Explicit awaiting/pending/needs approval quote status (independent regex; other statuses need review) |
| lucas | service/callbacks | 3 -> 3 | 3 | 172/8/284 | PASS | Open callback records excluding saved dismiss/snooze and terminal statuses; complete/closed history excluded |
| lucas | service/reports | 15 -> 0 | 0 | 323/0/78 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=15 (323 job groups / 578 source reports) |
| lucas | service/maintenance | 9 -> 0 | 0 | 158/0/93 | PASS | Before visit: newest per-job report within ten days excluding viewed IDs and saved dismiss/snooze; after successful page visit: all source IDs marked viewed, unread badge zero; independent unread before=9 (158 job groups / 283 source reports) |
| lucas | service/review | unknown -> 0 | 0 | 626/0/1253 | PASS | Team operating scorecard and request-entry surface; no owner pending-review queue |
| lucas | service/metrics | unknown -> 0 | 0 | 2/12/1 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | service/timecards | unknown -> 12 | 12 | 12/61/13 | PASS | People with same-family or unspecified-department timecard rows and newest card not locally reviewed |
| lucas | service/leadtime | 11 -> 11 | 11 | 9/124/762 | PASS | Distinct eligible red/amber item IDs, excluding closed/tests/old inactive jobs and three business days after Asked |
| lucas | sales/act | 116 -> 133 | 133 | 133/0/1086 | PASS | Distinct due bid/follow-up/decision controls excluding lead drawer; inspect keyed identities if mismatch |
| lucas | sales/due | 2 -> 2 | 2 | 30/0/121 | PASS | Team pending bids overdue or due within seven days |
| lucas | sales/mightbid | 0 -> 0 | 0 | 0/0/1 | PASS | Live folder matched bids excluding sunk; private mailbox fixture/source limitation |
| lucas | sales/followups | 113 -> 113 | 113 | 148/0/1098 | PASS | Current estimator due follow-up rows, open relationship/date stages, excluding terminal/snoozed |
| lucas | sales/submitted | unknown -> 0 | 0 | 278/0/361 | PASS | Submitted bid history; active chase dates counted under Follow-ups |
| lucas | sales/hold | 0 -> 0 | 0 | 0/0/1 | PASS | Live folder matched bids excluding sunk; private mailbox fixture/source limitation |
| lucas | finance/score | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | finance/paymix | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | marketing/act | 43 -> 43 | 43 | 43/0/155 | PASS | Unsunk marketing action-card identities; terminal handled section excluded |
| lucas | marketing/content | 12 -> 12 | 12 | 119/0/216 | PASS | Needs channel/token or failed Meta plus unsunk new/pending approval cards |
| lucas | marketing/site | 0 -> 0 | 0 | 30/22/1 | PASS | Published needsTom site rows excluding settled statuses |
| lucas | marketing/reviews | 22 -> 22 | 22 | 23/0/90 | PASS | Proposed review cards excluding sunk records |
| lucas | marketing/ideas | 1 -> 1 | 1 | 65/0/4 | PASS | NeedsTom/question idea cards excluding terminal statuses |
| lucas | marketing/systems | 0 -> 0 | 0 | 5/0/20 | PASS | Findings explicitly awaiting Tom approval; informational marketing finding cards excluded |
| lucas | marketing/leads | 0 -> 0 | 0 | 0/0/0 | PASS | Lead directory/reference; open flagged operating work lives in Needs you; no registered pending decision badge |
| lucas | tools/hpwh | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/pipe | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/plumb | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/duct | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/elec | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/credits | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/codes | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/rebates | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/qr | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/loadcalc | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | tools/permits | 3 -> 3 | 3 | 16/0/16 | PASS | Registered Permit Desk alias lands on permits/portals: compare alias bubble with destination actionable portal cards; destination permits/portals |
| lucas | tools/dash | unknown -> 0 | 0 | 7/0/7 | PASS | Reference/calculator/history page: no pending decision predicate registered |
| lucas | permits/permits | 7 -> 7 | 7 | 50/8/0 | PASS | Open permit rows carrying at least one flag |
| lucas | permits/insp | 17 -> 17 | 17 | 31/0/31 | PASS | Inspection cards with required or scheduled status; completed history excluded |
| lucas | permits/review | 3 -> 3 | 3 | 3/0/9 | PASS | Plan-review/correction/resubmittal permit cards (app18 V.permits_review) |
| lucas | permits/portals | 3 -> 3 | 3 | 16/0/16 | PASS | Portal cards whose published needsTom is true; refresh control alone is not an action predicate |
| lucas | hr/uniforms | unknown -> 0 | 0 | 0/0/0 | PASS | Reference/calculator/history page: no pending decision predicate registered |

[^apphashes]: SHA-256 start/end (unchanged during the final sweep): `app.js` = `9e6cb688b042cad1539f402edd70492188e436e4b1de7ef1fac381ceebe2b7ae`; `app5.js` = `962ac9e6bfa7b1266669c92c96a887f564d4b2d672b63aba5ca198d63017e23f`; `app27.js` = `f937474a24ed30dbdf70f8e8a12ea74d07241928d0f0daaecc121e20fa128fcd`; `app24.js` = `493bc333d62ef8982fd7141ec413c250eea65b5e024d7c38b013328c7781bbf4`; `team24.js` = `576178820cd6398f3d5be3d8458633e941bd987042092fe3e81888c6d80bbbe2`. These identify tested code only.

[^feeds]: The private JSON sourceReadHashes manifest stores 104 actual successful text-source path/version hashes, byte lengths and read counts from the read-only synced-file transport. Binary/photos and synthetic Graph fixtures are excluded. These are served-text hashes (the transport can remove a BOM), not invented raw-file hashes; they prove provenance, not freshness, PLC/BuildOps acceptance or live Microsoft access. Final JSON SHA-256: `7c62363add1b6f88fd22744d4c46667d7deefaa5abbb885f1059420fefedd8ab`.
