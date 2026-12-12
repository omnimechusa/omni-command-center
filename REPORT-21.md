# Round 21 - current implementation and release report

## 12/11 resumed work and login repair

Production Pages now runs v53 from login-only PR #28 (main commit 76670fc). Its deployed startup and canonical Microsoft return URL were verified in a clean browser. Failed callback errors are visible; silent token failures no longer trigger automatic redirects; explicit retry recovers unfinished interactions. Real account completion remains interactive and has not been claimed.

This unfinished Round 21 branch now includes that production repair and advances to v54 so its later release cannot overwrite the fix or reuse an older cache. Full repository tests and desktop/mobile auth browser checks pass after integration. Earlier v51 production/v52 candidate descriptions below are historical; the broader Round 21 features remain unreleased in PR #27. The remaining calculator, real-person sign-in, shift-handshake, and source/procedure blockers below remain open.

**Candidate, not a completed production release.** Code is on task/round21-final (Command Center) and task/round21-loadcalc (omni-builds). Round 20 jobs were not redone. No new scheduled Claude run, public load-calculator release or task retirement has occurred. Live operational publications are identified in the work-order section below; the app remains a candidate. The remaining work below is not marked done by preview tests.

## 12/11 work order - live progress

Item 1 verified first: the existing cutover repair is installed. `Omni COM cutover check` is a daily 07:30 Pacific task, with no 10-minute repetition. The repeated message came from a stale HTML file in the watched outbox for Power Automate `Claude Outbox - email Tom`. It was already quarantined at 12:18; the watched outbox now has no HTML messages. Routine cutover email is disabled; status/log and board-readable incident status are live. The default task has no --email-digest flag. The state receipt contains last_sent_date and canonical last_blocked_hash; opt-in eligibility follows the requested new-day OR changed-set rule. No new digest is scheduled. Twelve notification/cutover tests pass. A read-only cutover check passed; it did not retire or delete source code. The sibling repair covers fallback alerts, Spend Watch health, content watchdog, AI dispatcher alerts, PC watchdog and Job Board error callers. Mailbox search at 13:03 Pacific found the latest matching email sent at 12:14:10 and received at 12:14:17, before the 12:18 repair; no newer match was returned. The cloud flow definition/run history itself was not changed. The live incidents feed contains three cutover-related cards.

**dayplan.json is now LIVE**, published and read back on 12/11 at 12:56 Pacific:

`SYNC/Open Construction Projects/Claude outputs/gate/dayplan.json`

Absolute path: `C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/gate/dayplan.json`.

Top-level schema: `{date: YYYY-MM-DD, checked_at: ISO-with-offset, timezone: America/Los_Angeles, shifts: {morning: 05:30, midday: 12:50, evening: 19:00}, jobs: Job[]}`. Each Job has `{job, shift, has_work, items[], anchor_time}` plus source gate name, reason, blocked, cadence days and optional deadline/anchor rank/item-count/truncation/source timestamp. Friday's live plan has seven due jobs. Existing gate files remain the authority; stale/broken gates fail open. This is plan publication only: no Claude trigger fired, no old task reactivated and no journal completion fabricated. Automatic refresh is LIVE: Windows task `Omni shift dayplan`, daily 05:25, 12:45 and 18:55 Pacific; its real scheduled action completed with result 0 at 13:00:28. `C:/OmniAgent/shifts/` contains the script, config, README and log. `gate/shift-journal.json` is initialized to `{days:{}}`; no completion was fabricated.

Item 2 is live on the PC: reviewed, hash-checked patches are installed in the EXISTING Maintenance and QBO writers, with prior scripts retained. Maintenance has published `boards/dispatch/week.json`, `boards/timecards/people.json`, `boards/metrics/departments.json` and the guarded team projection. The source proof matched the supplied assignment and all four duration/payroll pairs. The app code shows initial versus updated timestamps, exact linked allocations, and Dispatch scheduled windows; only an unresolved manager name is labeled unavailable. Current data passed six operating-view checks at desktop and mobile. The native app itself is still the combined R21 candidate; GitHub Pages main remains v51. No partial app deployment is claimed.

QBO's installed extension completed cleanly at 13:00:44 and published `boards/finance/department-margins.json`: MTD, QTD and YTD for all four departments, with period dates and Accrual basis reconciled. Owner Metrics reads all twelve current margin results. Team Finance still excludes P&L under its exact Scorecard + Payment Mix guard. Until a period has this valid export it remains unavailable with the real source date; November is never relabeled December. Existing schedules are unchanged. The existing Maintenance task then completed a FULL source pull (not a cache skip): started 13:10:02, Dispatch/Labor capture logged 13:12:08, shared publication logged 13:12:09, Task Scheduler result 0. Live verification rechecked all FIVE supplied dispatch windows and all FOUR supplied payroll pairs. `C:/OmniAgent/round21-proof/buildops-fields/verification-live.json` records the live source digest and checks.

Item 4 retirement ledger - these are evidence decisions, not permission requests. No deletion was performed. Machine-readable candidates are in `claude/RETIREMENT-CANDIDATES-21.json`.

| Old task/artifact | Replacement proof | Safe to retire now? |
|---|---|---|
| Claude Feature Watch, trig_01TZrpXfC1NNB7JeYCzNBo3T | Two real PC runs 13:01:38 / 13:01:42: 17 matches then zero duplicates; preserved state; file/board only. Windows action also succeeded at 13:03:42, result 0. Weekly PC schedule Monday 11:17, next Dec 14. | **YES.** Retire the old Claude task; Codex has not deleted it. |
| Chat-list task, trig_017XtbvGC8xWuFnj38jSLu8v | Existing Round20 log: auth_expired; .env seat credentials missing; previous 47-chat files preserved; no schedule/two good runs | NO - real authentication/proof failure, not approval |
| Tool Purchase, trig_01Mzf2hjLDfSMmLqMucL6fse | Existing log: required runbook-tool-employee-sync.md missing; no invented rules | NO - authoritative procedure absent |
| Olympus, trig_01Knfw8ZFDRvNoaQQNwKwKV9 | Existing log: auth_expired, 37 unresolved mail items, zero cells changed | NO - clean mechanical/judgment handoff not proved |
| Folder Sync upload portion | Existing log: full queue validated, 20 uploads planned, 132 remote-only reviews, no upload because transport unverified | NO - upload transport still unproved; keep Manual change judgment |
| Tom/Lucas Bid Board refresh | Exact refresh/cards skills remain unexported; PC readiness guard refuses to invent status/filing rules | NO - replacement is not implemented |
| Queue runner judgment task | Shared trigger-ID repair installed and repeat was a no-op; mechanical drain itself lacks a completed proof | KEEP - answer/newchat/fix/buildops/ask still need Claude |
| Six individual gated jobs / standalone Pricer | Live dayplan and journal foundation proved; three shift prompts/trigger+journal handshake not installed | NO - plan publication alone does not prove execution |
| Permit artifact publishing step | Native candidate renders, but retirement across live team views/prompt consumer paths is not fully proved | NO - keep publisher until that production parity is proved; portal judgment stays |
| Engineering-owned Job Board artifact publisher | Candidate native KPI views pass; engineering-side publisher/source-consumer retirement not proved | NO - do not retire the PC KPI data source |
| Bid Board artifact / obsolete proposal tool pages | Native Sales/shared-tool code prepared; combined R21 app/shared-payload cutover not complete | NO additional deletion now; proposal catalog DATA stays |
| HeatWise | Temperature pair passes; five complete project re-runs and +/-10% sign-off remain incomplete | NO - retain all projects |
| LeadTime recipient-switch Claude task | Existing PC one-off is Ready for Mon Dec 14 05:45, before 06:10 digest; no early switch performed | Not proved yet - future one-off. Existing tests asserting tcm@ are reported below, not edited |
| Proposal Engine drift check | PC port explicitly withdrawn | KEEP on Claude in Tuesday Morning |

LeadTime handover evidence: existing schedule uses LIMITED because HIGHEST registration was denied in Round20. It is Ready at the correct date/time with -Apply. Old-recipient assertions remain in test_revg.py:32 and test_finish_rollup.py:31-34; do not edit them after Monday's switch to hide the mismatch.

Feature Watch is installed at `C:/OmniAgent/feature-watch/`. Its three-source/two-search procedure, state, log and findings are real, not synthetic test outputs. Per this work order's sibling rule it publishes files/board status and sends NO email. The watched outbox remains untouched. These changes add PC tasks only; no scheduled Claude run was added, enabled, fired, parked or deleted.

## Board and tool changes implemented

- Desktop icon/label sidebar; mobile bottom bar. Page, section, card and header levels use distinct backgrounds. Primary content opens; secondary references collapse; one-section views have no collapse control. Finished cards retain their content.
- Command Email opens the complete Inbox and follows every nextLink. The former reader stopped at its first $top=100 page; the condensed view also emphasized reply work. Those restrictions are removed.
- Construction KPIs show all 78 source jobs in per-job boards, with 156 grouped cards and the full native KPI view. Summaries select the latest captured run. Construction and Service have Review. Bonus has separate Construction and Service tabs. Uniforms stays in HR.
- Exception grants persist only in Tom's Bonus view, after storage succeeds. Other surfaces submit an own-folder request. One PC aggregator merges requests with Tom's decisions without granting anything. Team boards never write shared bonus data.
- One shared native tool shell removes tool-owned CSS/frames, nested cards and iframes. Nine real tool pages pass mounting checks. Proposal, proposal catalog and quote request engine are removed from active navigation/catalog/payloads; old pages are deletion candidates. boards/proposal/catalog.json remains DATA. Every person gets every surviving tool.
- One canonical packages/incentives serves Rebates and load-calc next steps. Server-only optional DSIRE_API_KEY; no key in browser code or purchased subscription. Missing key uses maintained federal/state/utility/grant sources and labels utility coverage partial. Census lookup, address cache, search/sort and conditional equipment/utility recommendations are implemented; no guaranteed total is invented. Deprecated NREL DSIRE is not used.

## Dispatch, Time Cards and Metrics - Tom's 23:05 correction

Both week grids use PEOPLE down the left and Sunday-Saturday Pacific days across the top. The new verified Dispatch source contributes 71 current-week events (43 Construction and 28 Service), all with employee assignments. Service Today stays above its week grid; existing Construction planning stays below it. Cards show scheduled start/end, job numbers/names and source details. No report author is used as an assignee.

Time Cards now reads the Labor service's initial and updated start/end timestamps, source duration, linked payroll allocations and managedByEmployeeId. Latest card opens; ten previous cards remain selectable. It shows CLOCKED ORIGINAL beside CHANGED TO, with a CHANGED marker and minute delta, exact payroll allocation and its variance message, scheduled event window, and used hours. Employee/dispatch-event/project/job identifiers must agree for a scheduled-window join. Seven historical rows refer to events now assigned to a different employee; these are flagged without attributing another technician's schedule. No linked event is described as missing source fields or silently counted as zero. Original saved worksheets/report links remain accessible.

The private source proof covers 14 people and 1,657 finished entries across the history window; 181 entries have changed timestamps. Sixty-two changed historical rows have a manager ID outside the returned employee roster, so only that editor name is unavailable. Names resolve for the supplied verification examples. A changed timestamp is not a claim that every adjustment was a human edit: BuildOps rounding can also affect values. The source's record-update timestamp is labeled as such.

Metrics uses existing Finance Scorecard billings and billed/field hours at MTD/QTD/YTD, commercial/residential splits, and Payment Mix fees/source windows. Efficiency is weighted billed hours / field hours. Current owner margin values are now populated by the validated live department export for all twelve MTD/QTD/YTD combinations; a missing or invalid period remains unavailable. The actual legacy Finance dates/ranges remain visible, including November. Old numbers are never relabeled as current. Team Metrics fetches only a separate Scorecard/Payment Mix projection; owner P&L values and raw reports are denied to teams.

The installed Maintenance hook now reuses the existing bo credentials/session to read the captured Dispatch/Labor endpoints, then publishes the same four shared display files. The employee roster supplies the common ID/name space; existing Scorecard catalogs supply project/department labels. Labor requires dateStart/dateEnd ISO parameters and a maximum 31-day window; the adapter uses bounded 28-day requests and complete pagination. Requests expose no rates, GPS or credentials to boards. No new process schedule or Claude run is added. The existing-writer patches are installed and publishing live shared files; native UI release remains the combined R21 candidate.

## BuildOps verification - resolved from the 12/11 network export

EXPORT-buildops-network-1211.md supplied the real service hosts and schemas. Existing PC credentials successfully authenticated to edge.live.buildops.com and labor.live.buildops.com. The provided technician/job/window matched Monday Dec 7, 7:00-11:00; all four supplied recorded-duration/payroll pairs matched (6.23/6.25, 0.03/0.00, 8.00/8.10, 8.35/8.25). Verification evidence and all real customer/employee records remain outside git.

The captured JSON has no separate variance boolean: the adapter compares the linked source duration and payroll-hour duration exactly, with no threshold, and reproduces the UI's allocation-variance wording. Raw initial/updated timestamps and elapsed hours are retained separately; seconds explain small differences from the UI's displayed minute/net-hour values. The older public report is not used for this comparison. The old probe remains refused and points to the new adapter.

Private display projection ran cleanly; immediate repeat changed zero files. Both dispatch and Time Cards views passed desktop/mobile route checks. Retained reviewed exporter bundle: C:/OmniAgent/round21-proof/exporter-candidates-dispatch-labor. Earlier local-only/wider-probe stages are superseded and must not be installed. The verified existing writer patches and file-only PC schedules are now live as documented above; no Claude schedule was changed.

## Existing QuickBooks exporter extension

The existing qbolive client privately returned MTD/QTD/YTD ProfitAndLoss by Classes for all four departments. All twelve combinations reconciled Income - COGS = Gross Profit. Period and Accrual basis are validated; the existing live MTD/YTD reports also use Accrual. Existing OAuth/report functions and credentials were reused. The proof necessarily rotated/persisted the existing refresh token once; no credential was displayed, logged or copied into git.

The prepared patch adds departmentMargins to the existing snapshot and atomically publishes finance/department-margins.json from that same token session. AR/AP/cash and existing P&L fields remain. No separate QBO pull or schedule is added. The patch has now published the current export, and owner Metrics read back all twelve results.

An existing defect was found in C:/OmniAgent/qbolive/qbolive.py: run() catches errors, overwrites good data with a needs-setup stub and exits 0. The candidate preserves good data, logs failure and exits 2 for auth expiration or 1 for other errors. Tests cover preservation and the original snapshot contract.

Active exporter candidates contain the QBO extension plus verified Dispatch/Labor capture and display projections inside existing Maintenance, under C:/OmniAgent/round21-proof/exporter-candidates-dispatch-labor. Installed-source hashes must still match before rollout. Earlier local-only stages are superseded.

## Team configurations and entry links

All five boards use one app. Each configured teammate has their own identity/dataRoot; Command reads their own Microsoft mail/To Do and own chat files, never Tom's. Everyone gets Construction, Service, Permits, Finance (exactly Scorecard + Payment Mix), Tools, HR and Bonus. Lucas also gets Sales/Marketing. Disallowed tabs are not rendered and their feeds are denied. No QuickBooks or Credit Karma connector is declared for a team board. Team writes are restricted to their own area.

| Person | Verified sign-in | Same-app entry path after v52 deployment |
|---|---|---|
| Lucas | lucas.barker@omnimechusa.com | ?person=lucas |
| Josh | josh.beggs@omnimechusa.com | ?person=josh |
| Jack | jack@omnimechusa.com | ?person=jack |
| Tim | timmitchell@omnimechusa.com | ?person=tim |

The registered app host is https://omnimechusa.github.io/omni-command-center/ (Pages main/root, currently v51). The v52 configurations are NOT deployed or authenticated as those four users yet; these are not claimed as four published boards. No artifact kit is needed. Four plain-language own-writer prompts are in claude/TEAM-SETUP-PROMPTS.md.

## Names and badge groups

| Prior collision | Final active name |
|---|---|
| Construction Actions / To Do | To Do; old actions bookmarks remain redirects only |
| Payment mix / Payment Cost Mix / Payment Mix | Payment Mix in navigation, native headings and accessibility labels |
| Bonus review / area drop-down | Bonus Construction and Service tabs; operating areas retain Review |

An active-label sweep covers navigation, headings, badge descriptions and toasts. Legacy actions bookmarks and external source/API identifiers remain compatibility aliases; they are not active UI names. For Tom, count-capable main tabs are Command, Construction, Service, Permits, Sales, Finance, Marketing and Bonus; slots include real zero values; unknown counts show '?' and are cleared on identity changes. Team boards have Command, Construction, Service, Permits and Bonus counters, with Lucas also Sales/Marketing. Team Finance is informational (Scorecard + Payment Mix), so it has no aggregate slot. Tools and HR have no aggregate slot.

Actionable sub-tabs retain their registry criteria. New count groups include operating Review (pending requests), Time Cards (people with cards), Service Dispatch (today's Service visits), Quotes (awaiting approval), permit flags/inspections/review, and both Bonus areas. Informational tabs such as This week, KPIs, Field Reports, Job/Visit Reports, Metrics, Scorecard, Payment Mix, financial references and tool/HR pages have no empty slot. Feed failure is not proof of a zero count; live acceptance remains required.

## Freshness and source inventory

REGRESSIONS-21.md contains the before/after navigation/data-view inventory and dropping commits. Examined range: R17 4eaa82f through R18 aeb7729/acc50bb to R19 ee28c97. Retained history shows a condense regression, not a literal revert; older unretained rewrites cannot be ruled out. Lost reachable views were restored or given documented homes.

Refresh render sites require the next time to be later than both the source and current clock, including PST/PDT tests. Job Board uses the observed Monday 16:15 cadence when old metadata is invalid. Permit source explains the next Tuesday shift (first after rebuild: Dec 15). Cache read time is labeled Read. New operating views name their real source instead of the old Construction-wide Permit label. Full feed-by-feed cadence acceptance is still pending.

## Runs/week - planned, not realized by this candidate

| Work | Before supplied | Intended after |
|---|---:|---|
| Chat list | 14 | Round 20 PC; not redone |
| Olympus | 5 | Round 20 PC; judgment only when unresolved |
| Tool Purchase | 1 | Round 20 PC |
| Folder uploads | M/W/F; manual judgment separate | Round 20 PC uploads; Manual watch in Evening |
| Queue runner | Click-fired | Round 20 mechanical pre-pass; judgment only boots Claude |
| Bid refresh | 10 stated; Tom/Lucas duplicate scans described | One PC writer; exact refresh/cards skills pending next session |
| Proposal drift | 1 standalone | KEEP on Claude inside Tuesday Morning; PC port withdrawn |
| Feature Watch | 1 | PC live, two correct real outputs + scheduled action proved; old Claude task safe to retire |
| Other judgment work | Separate sessions | 15 weekday shifts + Sunday Evening maximum, gated; one remainder retry only |
| Whole system | 111 supplied | About 52; about 39 if Tom trims Heartbeat |

The 111/52/39 figures are Tom's planning baseline, not a reconciled trigger inventory. Do not count duplicate Bid refresh descriptions twice. No realized R21 boot reduction is claimed before cutover.

The dayplan reuses existing gates. Drift is explicitly weekly scheduled work in Tuesday Morning, without inventing a gate. Systems is Tuesday Evening; site Chrome and Manual watch are M/W/F; Sunday Pricer is inside Evening. Wrap-up writes run first before 13:00; the builder cannot start before 12:50 after the 12:20 refresh. Journal/failure isolation and once-only unstarted remainder dispatch are implemented. Claude must author/install the three prompts and remove superseded schedules. Quarterly financing, button rerun, click queue and Duet remain separate. Intentionally disabled schedules before Friday 20:00 are not reactivated by this work.

## Load calculator milestone and limits

The Rev A spec is saved byte-for-byte; its SHA256 guard passes. Valence's 50/60 F pair reproduces 80.7/109 MBH. The private app and shared core provide editable indoor design temperatures, envelope/air/component calculations, supplied-coefficient RTS convolution, and branded PDF. These are not a complete validated residential standard or commercial envelope-response implementation. No licensed table is reproduced and output is never labeled Manual J.

SQLite/Prisma now stores immutable allowlisted inputs, engine-versioned results, exact PDF bytes/digest and estimator confirmations. Identical input/variant/version reuses the result/PDF; SQL triggers reject changes. Each successful private calculation generates its PDF before committing. PDF sections follow Inputs, Method, Results, Next step, with entered inputs and assumptions visible and ESTIMATE in the header.

Handoff requires estimator name, bid reference and reviewed:true. An unconfirmed HTTP request returned 400; repeated confirmations reused the original record. The JSON retains ESTIMATE and the PDF digest. It does NOT yet attach to or change a live bid. Input edits clear result/review; late old-input responses are discarded. Public mode forces lite regardless of body variant and denies private artifacts/confirmations. Owner/financial/unknown fields are stripped before storage. Data/generated SDK stay outside git; dev/start bind 127.0.0.1. A synthetic two-page PDF was visually checked. The shared native core/report bundle was regenerated from canonical source.

Still incomplete: Mode A Census/county/footprint/NOAA/vintage pipeline, complete procedure validation, native-board/server persistence integration, actual bid attachment, sourced equipment ranges and the five-job +/-10% parity/sign-off. HeatWise and every legacy project remain. Mode C was not started. No fake variance or sign-off was supplied.

| Legacy parity project | Status | Variance / sign-off |
|---|---|---|
| Valence Warehouse | Spec temperature-rescaling pair passes; full project re-run pending | Not supplied; no full-project sign-off |
| Pulse Warehouse | Inputs and re-run pending | Not supplied |
| Velocity Pickleball | Inputs and re-run pending | Not supplied |
| Encounter Church | Inputs and re-run pending | Not supplied |
| Molly Moons | Inputs and re-run pending | Not supplied |

The acceptance threshold is +/-10%; no project or HeatWise data was deleted.

**Tom decisions:** ASHRAE Climatic Design Data license ($2,000 one-time as supplied by Tom), ACCA standard purchase, and 30-minute ODbL/RCW attorney review before anything public. Until licensed weather is available, computed conditions must retain their NOAA label. **DSIRE subscription - decide**; optional coverage, not a blocker.

## Artifact-only code and handover

- Active retired Bid Board artifact references are removed. Claude must replace the two live prompt filing_rules pointers with docs.filing_rules in proposal/meta.json.
- app5.js VD.tools still contains full-page compatibility links for surviving calculators; these are not authority to retire their data.
- Shared tools.txt retains older presentation compatibility code while the obsolete blob/iframe hook is removed.
- Old proposal runtime is a deletion candidate; proposal catalog DATA is excluded.
- app18.js retains renderer definitions and redirect aliases for migration/source inventory.
- Permit publisher and engineering-owned Job Board publisher retirement remain gated on native data/render verification and Claude prompt edits. Keep the PC KPI source writer. Wrap-up HTML and all emails, including Friday, keep running.

CLAUDE-TODO-21.md covers prompt/task edits, three shift prompts, engineering-seat work and the MIRROR-LOG row. TEAM-BOARD-CHANGES.md records shared changes. Remaining acceptance includes production deployment, actual four-person sign-in, scheduler/watchdog integration and real-run/retirement proofs. No deletes were performed.

## Verification

121 repository tests passed with one existing skip; 37 PC contracts passed; TypeScript passed. Board guards passed. The full 71-route desktop audit passed before the latest source-layout refinement; all six affected routes passed again at desktop and 390px mobile. Nine real native tools pass. Private HTTP checks verify saved PDF digest/idempotence, explicit confirmation and public boundaries. Synthetic checks are not substitutes for Tom's known BuildOps examples or five-project engineering parity.
