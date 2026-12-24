# Round 56 scope | 2026-12-23

Base supplied: v173. Host confirms newest main ancestry. Worker uses full local paths only; no git, tests, installs, network, sends, sign-ins, deletes, QuickBooks writes or BuildOps writes. No private records or real amounts belong in this checkout.

| Item | Files / owning functions | Visible change |
| --- | --- | --- |
| 1, 2 | cc-ui/finance.js: finance routes, finance_pl, personCard, payCards, bonus_bonuses, bonus_commissions, cash renderers | One period picker including prior year; matching margin and overhead cards; clear missing-data dates; narrow cash cards; uniform commission facts; eligible bonus shares, private payout history and named manager tables. |
| 3 | app31-pages.js: marketing_site; app33-content.js: content renderer and postCard; app34.js: marketing ideas/systems | Six health cards with numbers; full-width complete post previews, closed publishing status and failures; repair/request actions and idea decisions. |
| 4 | app18.js: permits_insp, permits_review; app31-pages.js: permits_permits; app27.js: permit counts; app34.js: Needs You permit extraction | Failed inspections precede waiting and passed; cancellations disappear from active lists; failed inspections on Needs You. |
| 5 | cc-ui/design39.css and cc-ui/design39.js: tools navigation | Centered wrapping tool rows, two across on phones; calculator behavior unchanged. |
| 6 | cc-ui/finance.js: guarded private HR read/save and routes; app35.js: HR menu | Empty-safe HR pages, private guarded saves, shared library/form links and read-only manager scores. Uniforms and Tool accounts remain first. |
| 7 | app35.js: dispatchWithCalendar | Saved wrap-up due dates, delays and totals with date; emails, warranty and closeout unchanged. |
| 7b | app24.js: Admin work queue; cc-ui/finance.js: Admin QBO log route | Owner work-in-line page, active-only refresh, ordered priority save with version/readback; Admin waiting count. |
| 1-7b | cc-ui/design39.css: named page styles | Round 55 frames and semantic outlines retained within named areas. |
| 8 | tools/locked/round56.cjs (new), package.json test:locked; tools/locked/baseline.json | New synthetic contract; old locked scripts remain unchanged. |
| 8 | version.json, sw.js, index.html, manifest.webmanifest, package.json, lib/update25.js, cc/lib/ccv.js, app17.js, tools/test-round25.cjs | Only release/version tokens advance v173 to v174. Additional owners required by the existing release contract. |
| 8 | SCOPE-56.md; RULES.md additions only | Public-safe implementation and missing-data ledger; no old RULES line edits. |

## DATA NEEDED

Private runtime sources are unavailable to this offline worker. Host must verify period export coverage, eligibility/history schemas, HR library links, saved wrap-up and dispatch file shapes against real private files. Missing input must remain visible on its page.

## TESTS TO CHANGE

Existing locked files remain untouched. Host must reconcile existing Finance multi-period markup, commission Building wording, manager-marker markup, Finance QBO-log navigation and tool single-row expectations where Round 56 replaces them. Preserve all unrelated assertions and the earlier SCOPE-55 conflict list.

## Review gates

Host owns npm test, npm run test:locked, real page review, every-route comparison with v173 at 1440 and 390 in both themes, privacy review and one PR against main. These gates are unverified here.

## NOT ASKED FOR

No unrelated fixes authorized.

## Source review and remaining work | 2026-12-23

Status: blocked for release. Local source edits are authored; no runtime, layout or data acceptance is claimed. Syntax-only parsing succeeded before the final documentation/hash refresh. Neither test suite was run.

| Item | Change / rule | Remaining evidence or work |
| --- | --- | --- |
| 1 | Unified P&L periods and ratios, cash headlines, semantic Finance facts, Admin log / R56-1 | Confirm actual period row schema and coverage. The old renderer consumed only mtd, lm and ytd and reported empty rows without a cause. The offline checkout cannot establish why the producer omitted today's MTD data. |
| 2 | Ordered company/person commission cards, named manager tables, eligibility redistribution and complete private history reader / R56-2A through R56-2C | Verify every private file against the schemas below; prior-year payroll absence is explicit. Manager targets absent from the private marker remain missing. |
| 2 | Bonus Review / R56-2D | NOT DONE: native roster filtering and the Left / last-day annotation require cc/jobboard/view.js, outside the prompt's named owner list. No presentation-only patch is used to pretend that this fixes pool math or restores excluded hours. Existing native Review is preserved. |
| 3 | Complete post rows, publication failures in Incidents, request actions, idea decisions and six numbered health cards / R56-3 | Host checks all channel-specific previews, existing photo editor, real metrics keys and repair request receipts. Missing metric fields remain missing. |
| 4 | Failed-first inspection/permit ordering, direct Needs You failures, explicit canceled job exclusion / R56-4 | Historical omission mechanism found: Needs You selected flagged cards, while the newer permit renderer produced unflagged cards. The particular failed inspection and live BuildOps cancellation join still need private-feed evidence. |
| 5 | Three centered desktop tool rows, two columns on phone / R56-5 | Host checks actual menu count, row clearance and calculators at both widths. |
| 6 | Eleven HR pages, private file compare/save/read-back, masked numbers, checklist owners/dates, private library links / R56-6A | Host checks real records and library shapes. Uniforms and Tool accounts owners are preserved. |
| 6 | Everyone-readable HR library/training/survey / R56-6B | Routes are exposed, but current team Graph guards can reject the private library. NOT DONE: an approved private sharing transport/read grant is needed; personnel file access has not been widened. Manager scores are read-only and have no record-creation action. |
| 7 | Dated saved-JSON wrap-up projection on both week pages / R56-7 | NOT VERIFIED: confirm the producer's actual path and schema. The reader currently requests wrapup/wrapup.json and reports a missing dependency if unavailable. It never reconstructs totals from email HTML. |
| 7b | Work in line, versioned priority save/read-back, open-only refresh and waiting count / R56-7B | Verify dispatch folder schemas, worker flags and the dispatcher consuming priority.json. The count refreshes when Work in line is read; no background queue polling is added. |
| 8 | New round56.cjs and v174 release owners / R56-8A | Contract authored and syntax parsed, not executed. Existing locked files are untouched except baseline.json. Host owns both suites and one PR. |

### Required private runtime shapes (public-safe field descriptions only)

- P&L retains periods.mtd/lm/ytd and can add qtd/lq/ly. Each period supplies dateRange, rows with section/name/code and department amounts including Total; previousPeriod may identify its actual comparison. Missing periods require a QuickBooks department P&L export for the exact range shown by the picker, including prior-calendar-year coverage. Export all detail accounts, costs of jobs and overhead, plus comparison periods.
- bonus-eligibility.json: people with name, optional lastDay/hireDate/eligible, and groups containing field, sales or management for any pool redistribution. Source quarterly rows need quarterEnd or end, reconciled pools and candidate sums. Settled payments remain unchanged. Missing group membership blocks redistribution rather than transferring money across pools.
- bonus-history.json: payments with payoutId (or date/type/coverage grouping), datePaid, covers, type, person and amountCents. Every saved payment is retained, including Christmas.
- HR private files accept records arrays; people.json can also seed a people array. No record is added to this repository. Dates use ISO storage; birthdays use MM-DD. Checklist dates use each step name with a matching Owner field. hr-library.json provides links, crewSurvey, surveyResults and upwardFeedback HTTPS links.
- wrapup/wrapup.json: dated jobs with department, dueDates and delayed; department totals are whitelisted to job, visit and hour counts. Confirm this contract with the existing email producer before accepting item 7.

### Exact old-check conflicts for board chat

| File and line | Replaced expectation |
| --- | --- |
| tools/locked/round55.cjs:18 | Version pinned to v173; Round 56 requires v174. |
| tools/locked/round45.cjs:52 | Requires the literal Building label; Round 56 names Month to date instead. |
| tools/locked/manager.cjs:75 | Requires marker bubbles and the old running-history markup; Round 56 requires a named manager table and one quiet none-due line. |

Keep the earlier SCOPE-55.md incompatibility list. These are source-reviewed conflicts, not executed failures. Never edit unrelated assertions or loosen a test to pass.

### Required v173 comparison table

Every entry below is pending host browser comparison at 1440 and 390, in light and dark. A source review is not a screenshot or data PASS.

| Routes | 1440 vs v173 | 390 vs v173 | Authorized difference |
| --- | --- | --- | --- |
| Command today, todo, email, work, personal, incidents, admin | Pending | Pending | Items 3, 4 and 6 for new failures/due license only; other content unchanged |
| Construction week, todo, materials, field, visits, checkins, forms, timecards, closeout, warranty, kpis, metrics, review | Pending | Pending | Item 7 on week only |
| Service dispatch, todo, materials, reports, maintenance, forms, timecards, callbacks, metrics, review | Pending | Pending | Item 7 on dispatch only |
| Sales act, construction, service and every existing submenu | Pending | Pending | None |
| Finance score, cash, ar, collections, pl, plan, paymix; Admin qbo | Pending | Pending | Item 1 |
| Bonus commissions, bonuses, managers, review | Pending | Pending | Item 2; native Review remains incomplete |
| Marketing site, content, systems, ideas, reviews, leads | Pending | Pending | Item 3 on the first four only |
| Permits review, insp, permits and portals drawer | Pending | Pending | Item 4 on the three lists only |
| Tools all existing tools | Pending | Pending | Item 5 menu rows only |
| HR uniforms, tools and all eleven new pages | Pending | Pending | Item 6 new pages only |
| Ideas parking, others | Pending | Pending | None |
| Admin feeds, boards, work | Pending | Pending | Item 7b work page and count |

needs_tom: In board chat, authorize the Bonus Review native owner and an approved team private-library transport; provide the runtime source contracts above. After the host's tests, review and comparisons are clean, GitHub > Compare & pull request > base main > Create pull request. No PR was opened by this offline worker.

## Review corrections | 2026-12-23

The supplied review specifically names two Round 56 failures. This addendum authorizes their owning code; all other reviewed behavior and the v174 release remain unchanged.

| Item | Files / owning functions | Exactly what changes |
| --- | --- | --- |
| 2 / R56-2D | cc/jobboard/view.js: Review eligibility loading, rvScores, personCard and renderReview | Necessary native owner added because Review computes its own pool membership. Read the existing guarded private eligibility source; exclude ineligible quarter-end people from the Review pool count and hypothetical exclusions. Retain every job line and its hours; gray departed people with Left and last day. Missing file preserves current membership with a visible notice. |
| 2 / R56-2D | cc-ui/finance.js: CCFinance56Bonus private eligibility reader | Expose only the existing Tom-guarded read function to the native Review owner; no new storage or access grant. |
| 7b | app24.js: workFront56 | Existing files use their real eTag with If-Match. First creation uses the Graph content upload conflictBehavior=fail option without a fabricated eTag; a concurrent creator fails rather than overwrites. Keep version, owner guards and read-back. |
| 8 | tools/locked/round56-review.cjs (new); package.json test:locked | Add actual-owner contracts for Review membership, preserved job facts, missing data, first-create request, concurrent create/update rejection and read-back. Register before existing round56 contract so new coverage runs even while its old assertion remains pending. |
| 8 | tools/locked/baseline.json | Refresh only hashes for changed existing source owners. |
| 8 | SCOPE-56.md and RULES.md additions | Record these review corrections and remaining host gates; no existing ledger line changes. |

### TESTS TO CHANGE (review corrections)

Existing tools/locked/round56.cjs:19 requires the rejected literal If-Match fallback of 0. The host must replace only that obsolete source assertion with the first-create and existing-eTag contract after reviewing this correction. This worker must not edit that existing locked file. New round56-review.cjs adds coverage without loosening old checks.

The earlier R56-2D NOT DONE row and native-owner authorization request above are historical and replaced by this addendum. No second version bump: this is a correction to the existing v174 Round 56 implementation.
### Review-correction source report | 2026-12-23

| Item | Rule | Source result | Host verification |
| --- | --- | --- | --- |
| 2 | R56-2E (replaces R56-2D OPEN status) | Native Review uses guarded private eligibility for actual and hypothetical pool counts. Keeps all job facts and points, gray Left/date labels, and unchanged membership with a missing-data notice. | New synthetic contract authored, not run; actual private roster and both widths pending. |
| 7b | R56-7C | First upload omits If-Match and uses Graph fail-on-conflict creation. Existing-file updates require the real eTag. Both paths retain version and read-back. | Real g/gw transport contract authored for create/update races and unconfirmed read-back, not run. Live Graph acceptance pending. |
| 8 | R56-8D and R56-8E | New contract registered, old locked files untouched, changed source hashes refreshed. Four edited JavaScript files passed syntax-only parsing. Release remains v174. | Host must reconcile the listed round56.cjs line 19 assertion and run both suites. No test or route is marked PASS here. |

The previous comparison table remains pending; only Bonus Review and Admin Work in line have new visible behavior in this correction. No unrelated finding was fixed. Remaining private sharing/source gates above are unchanged and were not re-reviewed.

status: blocked (host verification and PR pending).
needs_tom: In the host review workflow, approve the targeted TESTS TO CHANGE correction to tools/locked/round56.cjs line 19; have the host run npm test and npm run test:locked, verify the two corrected pages and live Graph behavior, and complete the pending release checks. After clean review: GitHub > Compare & pull request > base main > Create pull request. This worker opened no PR.
