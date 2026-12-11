# Round 21 final + add-ons B/C/D — candidate report, 2026-12-10

**Not shipped as a complete round.** Work is isolated on `task/round21-final` (Command Center) and `task/round21-loadcalc` (omni-builds). No production board, shared tool, scheduled task or Claude trigger has been changed by this round. Round 20 jobs remain in place. No new scheduled Claude run was added.

## Implemented and verified in candidates

- Source-based pre/post inventory and git investigation: see REGRESSIONS-21.md. The examined history supports a condense regression, not a literal revert.
- Primary-open lists; single-section pages have no collapse control; finished cards retain their body. Desktop icon + label sidebar and mobile bottom navigation pass browser checks.
- Email opens the full Inbox and follows every nextLink. The previous full-inbox reader stopped at the first `$top=100` page; the condensed Email page emphasized reply work. Both restrictions are removed.
- Construction KPIs render the real 78-job source as per-job cards in all/commercial/residential groups plus the native full KPI board. Summaries now select the latest captured run instead of blindly selecting the first.
- Construction and Service both expose Review. Bonus has separate Construction and Service tabs. Uniforms remains inside HR.
- Exception grants exist only in Tom's Bonus view and commit visible state after the storage write succeeds. Other review surfaces offer a request. The PC aggregator reads requests from each person's own folder, merges Tom's decisions and publishes one shared request feed without modifying grant data. A browser test saves/reopens an exception using a private overlay, not live data; worker tests prove dry-run preservation and repeat-run idempotence.
- All four profile factories include Construction, Service and Permits; Lucas also has Sales/Marketing. Finance is exactly Scorecard + Payment Mix. Tools ignore former per-board allowlists. Own mail/chat/To Do paths and shared-write denial have regression tests. The generic board-creation UI no longer offers full team Finance.
- Shared tool candidates include tools.txt, one native-shell runtime, a cleaned catalog, Rebates and Omni Design Load. Nine real tool sources mount without tool-authored CSS, iframes or nested card frames. Retired tool pages are deletion candidates only; `boards/proposal/catalog.json` remains data. These files are not yet deployed.
- One canonical incentive service in omni-builds; board assets are generated copies. Server-only optional DSIRE_API_KEY; unset key selects maintained federal/state/utility/grant sources and explicitly says utility coverage is partial. Search/sort/equipment/utility recommendations and per-address request/cache paths exist. Utility account eligibility is not inferred from a county boundary.
- Load core, private Next.js app, calculation endpoint and Playwright branded PDF endpoint. Twenty-five core/weather/spec/incentive tests pass, including the spec's first Valence pair (50 F → 80.7 MBH, 60 F → 109 MBH). PDF generated via HTTP and visually inspected. This does **not** establish complete standards compliance or five-project parity.
- PC dayplan, job journal, fail-open gate evaluation, anchored ordering, durable dispatch intent and one ended-shift remainder retry. One shared PC tick processes address/exception requests and the plan. Existing Round 20 trigger transport is reused. Scripts have dry-run modes; nothing has been scheduled.

## Naming collisions fixed

| Prior names for one concept | Final active name / route |
|---|---|
| Construction Actions vs Command To Do | To Do; construction/todo. Old actions bookmarks redirect; source collection keys remain compatible. |
| Bonus review vs Construction/Service list switch | Bonus > Construction and Bonus > Service; operating areas also have Review. |
| Payment mix vs Payment Mix | Payment Mix in active navigation. |

Broader prose/code-name sweep is still pending. Do not read this table as a completed audit of every notification template.

## Badge groups

Count-capable main tabs: Command, Construction, Service, Permits, Sales, Finance, Marketing and Bonus; their count slots include zero. Tools and HR have no aggregate count slot.

Actionable sub-tabs retain their existing registry criteria. Newly completed count groups are Construction/Service Review (pending requests), Time Cards (people with available cards), Service Dispatch (today visits from both service departments), Service Quotes (awaiting approval), Permits flags/inspections/review, and both Bonus review tabs (pending requests). Count bubbles always render for those routes, including zero.

Informational sub-tabs have no slot: This week, KPIs, Field Reports, Job/Visit Reports, Metrics, Scorecard, Payment Mix, QBO log, cash/P&L references, tools/calculators and HR reference views. Reports is no longer navigation; its content homes are recorded below and in REGRESSIONS-21.md. Badge criteria are encoded in CCBadgeRoutes21 rather than an empty placeholder on every tab. Counts for unloaded feeds remain a live acceptance concern; a bubble is not proof of feed health.

## Freshness audit

Both production `nextRefresh` render sites were identified: app3.js and cc/jobboard/view.js. The candidate shared helper requires next_refresh to be strictly later than updatedAt and derives a weekly Pacific occurrence when source metadata is invalid. The actual PC Job Board weekly trigger is Monday 16:15. Tests cover the inverted example and PST/PDT boundaries. Cache-read timestamps are labelled Read, rather than represented as source-generation time. The Permit line explains its next scheduled Tuesday morning run; with the Dec 10 rebuild floor it correctly says Tue Dec 15. Full feed-by-feed expected-cadence coverage remains pending.

## Runs/week — planned, not yet realized

| Work | Supplied before | Intended after | Current R21 rollout |
|---|---:|---|---|
| Chat list | 14 | 0 scheduled Claude | Round 20; unchanged here |
| Olympus | 5 | 0 mechanical; judgment only if unresolved | Round 20; unchanged here |
| Tool Purchase | 1 | 0 | Round 20; unchanged here |
| Folder uploads | M/W/F; judgment watch separate | PC uploads; manual watch inside Evening | Round 20 port not redone |
| Queue runner | Click-driven | Claude only for judgment items | Round 20 port not redone |
| Bid refresh | 10 stated in Round 21; two-person duplication also described | 0 scheduled Claude refreshes | Prompts received; actual refresh/card skills pending next session; not replaced |
| Proposal drift | 1 standalone | Tuesday Morning shift job; no separate boot | PC port WITHDRAWN by Tom 22:15; no document exports required |
| Feature watch | 1 | 0 | Exact port + real-network dry-run complete; two real outputs pending |
| Individual judgment jobs | Numerous individual sessions | 15 weekday shifts + 1 Sunday Evening maximum, fewer if genuinely empty | PC candidate only; Claude must author/install prompts |
| Whole system | 111 supplied baseline | Approximately 52; approximately 39 if Tom trims Heartbeat | **No realized reduction claimed by R21** |

The 111/52/39 numbers are Tom's planning estimates, not an authenticated task inventory. Do not sum the two-seat Bid refresh description into the supplied baseline twice. Retries are exceptional, once-only, and add a boot only for documented unstarted remainder.

## Incomplete work / external inputs

Received: verbatim spec and task-prompt export. Remaining export: bid refresh/cards skills (next session per D4a). Tom withdrew the PC drift port at 22:15; no drift source export is requested. Claude project reference documents are not repository files; no further disk search is being made. Team identities and Systems shift are resolved; no kit export is needed.

Still to implement/accept: actual bid-diff application port, live feature-watch acceptance, full feed cadence/badge/name sweep, live exception aggregation, all shared-file deployment and scheduler acceptance runs, complete Mode A county/footprint/climate/vintage pipeline, validated procedure implementations, immutable result records, five-project variance table, four same-app team entry links and verified sign-in acceptance. None of those are represented as completed.

**Tom decisions:** ASHRAE Climatic Design Data licence ($2,000 one-time per Tom), ACCA standard purchase, 30-minute ODbL/RCW attorney review before anything public ships. **DSIRE subscription — decide**; optional for expanded coverage, not a blocker for fallback operation. No subscription was purchased and no key was placed in browser code.

## Existing broken behavior found

- R18 kept render functions but stranded/reframed data through redirects and selective wrap-up projection. Restoring a function alone did not restore the page; a legacy construction/review redirect was still sending the new Review page away and was repaired.
- KPI summary used the first historical run; native board uses the latest.
- Job Board refresh metadata can point earlier than the data timestamp.
- Exception controls changed memory even when there was no ready storage, producing apparent success followed by loss on reload.
- Existing `C:/OmniAgent/bidboard/advance.py:818-820` logs a crash and exits 0; `scan.py:576` prints OK even with nonempty problems. These source findings are recorded, not silently changed as part of redoing Round 20.
- NOAA reports ISD was superseded and stopped updating in August 2025. A new fetcher must use the historical archive deliberately, not request nonexistent 2026 ISD observations. [NOAA service notice](https://www.nesdis.noaa.gov/news/service-location-change-integrated-surface-data-global-hourly).

## Artifact-only code remaining (9e)

- `app5.js:VD.tools` still offers full-page links for surviving calculators; these are legacy compatibility links, not proof those artifacts may be retired.
- Shared tools.txt contains prior presentation compatibility code; its obsolete blob-iframe presentation hook is removed in the candidate, while the rest is retained to avoid another styling regression.
- Old proposal runtime `boards/cc/apptools/round11/proposal.html` is a retirement candidate, not deleted. The proposal catalog data file is explicitly excluded.
- `app18.js` retains old renderer definitions and redirect aliases for inventory/migration. This round removes active legacy Bid Board artifact references from the tool catalog; Claude must update the two filing_rules prompt pointers.
- Native permit publisher retirement and engineering-owned Job Board publication task retirement remain gated on render/data verification and Claude's prompt edits. Wrap-up HTML generation and emails stay running.

This list is provisional pending the final retired-artifact reference sweep.


## Add-ons C and D ? candidate verified, not production release

D cancels artifact-kit copies. `lib/teams21.js` is the single per-person configuration, now pinned to the four D1 Microsoft addresses. App sign-in chooses the matching configuration before shared reads; an explicit `?person=` mismatch fails closed. All four get Construction, Service and Permits, Tools, HR and Bonus; Lucas also Sales and Marketing. Finance stays exactly Scorecard + Payment Mix. Uniforms stays inside HR. No per-person source files or branches.

Construction This week now starts with the dispatch week matrix and retains its prior content. Service Dispatch starts with larger Today cards for both Service departments, then the week matrix. Both operating areas have Metrics and Time Cards. Latest time cards open directly; previous ten are selectable below each person. Reports navigation is replaced only after its old content inventory and new homes were recorded in REGRESSIONS-21.md. Service visit/photo/history remains under Jobs; Construction Thursday operations emails remain an owner-only secondary reference under This week.

One PC projection module in **omni-builds/tools/pc21/board_views.py**, included in the shared writer, reads existing local exports. It makes zero BuildOps/Finance API calls and creates no Claude schedule. A reviewed dry-run found 26 current-week visits, four Finance departments and ten timecard people. Private preview output was generated twice only under C:/OmniAgent/round21-proof; no production feed was overwritten.

**Genuine source gaps:** all 26 current-week visits lack confirmed assignees in the existing feed, so their cards appear in an explicit Assignment not provided row. Saved timecards contain neither original clock punches/manual-edit audit history nor per-person scheduled hours; those comparisons show unavailable. Finance P&L MTD covers November, not current December, and has no QTD export. Those eight department/period margin combinations stay unavailable. YTD margins retain their November source range/date. Payment Mix has only its existing aggregate window, not MTD/QTD/YTD fee history. No amount, person assignment, manual edit or report match is inferred.

Billing efficiency uses billed hours / field hours, weighted across departments; gross margin uses Finance Income minus Cost of Goods Sold and the matching Income denominator. Exact job/day/author matches provide timecard visit-report links; unmatched rows retain the original workbook link.

Verification: all 71 current navigation routes passed the real-source desktop audit with zero defects; seven affected routes also passed at 390px mobile with no route errors or page overflow. Unit guards cover weighted metrics, missing periods, explicit assignees, timecard scope, and strict D1 identity matching. PC suite: 25 tests passed after the 22:15 follow-up. Shared board suite passed; existing four browser suites passed. Source labels on the new pages now name their actual backing feed instead of the former main-tab Permit label.

**Systems decision resolved:** Tuesday Evening with gate/systems.json; site Chrome and Manual watch remain M/W/F. Existing Systems gate production must move before the evening shift so the two-hour freshness rule remains useful; this is a rollout edit, not a new gate. Sunday Pricer remains inside Evening only. **No new scheduled Claude run was added.**

The bid refresh/cards rules are explicitly pending next session per D4(a); no inferred port has replaced them. D4(b) is now resolved: keep drift checking on Claude in Tuesday Morning; the PC prototype is a withdrawn refusal stub, never scheduled. The feature watcher now implements the exported three configured URLs (two resolve to the same canonical feed), two official-source searches, exact care filters and preserved state. Its real-network dry-run found 13 matching new notices; no email or live cutoff/state change occurred. Two correct real outputs are still required before retiring its Claude task.

DSIRE subscription ? decide. It remains optional for expanded utility coverage; no browser key or subscription purchase. ASHRAE purchase, ACCA standard and attorney review remain Tom decisions as listed above. Full load-calc Phase 1, production rollout and acceptance remain incomplete; this candidate is not represented as shipped.


## Tom 22:15 answers - implemented follow-up, not production rollout

**Drift check PC port withdrawn.** The job is due in Tuesday Morning, using the authoritative Proposal Engine project documents directly. No substitute export cache, new gate file or extra Claude schedule was created. Feature Watch remains a PC port with its existing acceptance gate.

Read C:/OmniAgent/maint/pull.py and service/jobs-index.py first. They use common/bo.py; maint already publishes the full raw visit records, so no current assignee field is being discarded by that projection. Live GET /v1/visits and GET /v1/visits/{id} returned no assigned technician field. The linked /technicians and /assignments routes returned 404. Existing report endpoint GET /v1/reports/timesheets returned 769 entries across the last 90 days, carrying actualStartTime/actualEndTime and nullable actualStartTimeOverride/actualEndTimeOverride. Every override was null. It returned neither editor identity, edit timestamp nor per-person scheduled duration. GET /v1/timesheets returned 404. This is not proof that nobody edited time; original punches and assignment semantics remain unverified. Known visit and known-edit examples/API documentation have been requested. All related UI fields remain unavailable pending the required proof.

`omni-builds/tools/pc21/buildops_fields.py` adds monthly, bounded 90-day timesheet reads through the EXISTING bo.get auth/client; excludes pay/labor rates, cost and unrelated notes; never retries 401/403; privately captures candidates. `patch_existing_exports.py` prepares a patch to the existing hourly maint script, consuming its already-fetched visits rather than scanning a second catalog. No separate schedule is introduced and nothing is installed yet.

**Margin pull gap solved in private proof.** Existing qbolive MTD/YTD reports are Accrual; the extension preserves that basis. The existing OAuth/report client returned MTD, QTD and YTD Classes P&L for all four departments. All twelve department/period combinations reconciled Income - COGS = Gross Profit; report period and basis are validated. Private preview Metrics now has current margins for all periods. Live files still retain their actual prior source until the existing writer patch is deployed with the complete release. The patch adds departmentMargins to the snapshot and atomically publishes finance/department-margins.json from that same session; no separate QBO auth or scheduled pull.

**Additional broken behavior found:** C:/OmniAgent/qbolive/qbolive.py run() catches errors, overwrites the good snapshot with a needs-setup stub and exits 0. The candidate patch preserves good files, logs one failure and exits 2 for auth expiration or 1 for other failures. Tests verify preservation and exit codes.

**Team read guard correction:** owner Metrics reads the complete normalized department projection. Team Metrics fetches a different shared projection containing only Scorecard and Payment Mix values; P&L margin values and raw reports are never fetched. Direct team reads of the full metrics projection are denied. This preserves D's explicit Finance allowlist even though Tom's Metrics now includes P&L-derived margins.

Validation: 25 PC contracts pass, including report date/basis/reconciliation, missing values, one-call auth failure, private candidate writes, existing-writer failure preservation, Tuesday drift placement and strict team projection privacy. Current-margin Construction/Service preview routes pass mobile checks. No accounting record changed, no mail was sent, no new Claude run was added and no production feed/script/schedule was deployed. The private QBO proof necessarily refreshed and persisted the existing OAuth token once through the existing client; no credential was displayed or copied into git.

All Claude schedules that could fire before Friday 20:00 Pacific are intentionally disabled per Tom. This is recorded as coordination state, not used as a reason to skip rollout safeguards or reactivate anything.
