# Round 21 - current implementation and release report

**Candidate, not a completed production release.** Code is on task/round21-final (Command Center) and task/round21-loadcalc (omni-builds). Round 20 jobs were not redone. No new scheduled Claude run, production feed deployment, public load-calculator release or task retirement has occurred. The remaining work below is not marked done by preview tests.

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

Metrics uses existing Finance Scorecard billings and billed/field hours at MTD/QTD/YTD, commercial/residential splits, and Payment Mix fees/source windows. Efficiency is weighted billed hours / field hours. All current margin values remain unavailable until the normalized department export actually publishes valid MTD/QTD/YTD results. The actual legacy Finance dates/ranges remain visible, including November. Old numbers are never relabeled as current. Team Metrics fetches only a separate Scorecard/Payment Mix projection; owner P&L values and raw reports are denied to teams.

The candidate Maintenance hook now reuses the existing bo credentials/session to read the captured Dispatch/Labor endpoints, then publishes the same four shared display files. The employee roster supplies the common ID/name space; existing Scorecard catalogs supply project/department labels. Labor requires dateStart/dateEnd ISO parameters and a maximum 31-day window; the adapter uses bounded 28-day requests and complete pagination. Requests expose no rates, GPS or credentials to boards. No new process schedule or Claude run is added. The candidate is staged, not installed.

## BuildOps verification - resolved from the 12/11 network export

EXPORT-buildops-network-1211.md supplied the real service hosts and schemas. Existing PC credentials successfully authenticated to edge.live.buildops.com and labor.live.buildops.com. The provided technician/job/window matched Monday Dec 7, 7:00-11:00; all four supplied recorded-duration/payroll pairs matched (6.23/6.25, 0.03/0.00, 8.00/8.10, 8.35/8.25). Verification evidence and all real customer/employee records remain outside git.

The captured JSON has no separate variance boolean: the adapter compares the linked source duration and payroll-hour duration exactly, with no threshold, and reproduces the UI's allocation-variance wording. Raw initial/updated timestamps and elapsed hours are retained separately; seconds explain small differences from the UI's displayed minute/net-hour values. The older public report is not used for this comparison. The old probe remains refused and points to the new adapter.

Private display projection ran cleanly; immediate repeat changed zero files. Both dispatch and Time Cards views passed desktop/mobile route checks. Active staged exporters: C:/OmniAgent/round21-proof/exporter-candidates-dispatch-labor. Earlier local-only/wider-probe stages are superseded and must not be installed. No production feed or schedule was changed.

## Existing QuickBooks exporter extension

The existing qbolive client privately returned MTD/QTD/YTD ProfitAndLoss by Classes for all four departments. All twelve combinations reconciled Income - COGS = Gross Profit. Period and Accrual basis are validated; the existing live MTD/YTD reports also use Accrual. Existing OAuth/report functions and credentials were reused. The proof necessarily rotated/persisted the existing refresh token once; no credential was displayed, logged or copied into git.

The prepared patch adds departmentMargins to the existing snapshot and atomically publishes finance/department-margins.json from that same token session. AR/AP/cash and existing P&L fields remain. No separate QBO pull or schedule is added. Live current margins stay unavailable until this patch publishes the actual export.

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
| Feature Watch | 1 | PC candidate; two correct real outputs still required |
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

121 repository tests passed with one existing skip; 36 PC contracts passed; TypeScript passed. Board guards passed. The full 71-route desktop audit passed before the latest source-layout refinement; all six affected routes passed again at desktop and 390px mobile. Nine real native tools pass. Private HTTP checks verify saved PDF digest/idempotence, explicit confirmation and public boundaries. Synthetic checks are not substitutes for Tom's known BuildOps examples or five-project engineering parity.
