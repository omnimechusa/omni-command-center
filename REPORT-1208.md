# REPORT-1208 - ORG-059 - 2026-12-08

**Latest: Round 3 Closeout is configured, baselined and verified unblocked.**

**Current status: Round 2 below supersedes the Round 1 firing/auth/eight-gate plan. Six work-file gates are installed and enabled ten minutes before the verified Claude starts. No Claude tokens or task firing are used.**

Job 1's chat UI is shipped to Command Center main (commit 4c77238, v41) and the existing shared desktop add-on. Job 2's eight deterministic checks and Windows entries are installed. **Live task firing and full acceptance remain incomplete:** this PC has no configured routine-fire credentials, the eight gate task IDs were not supplied, several sources need identification, and signed-in desktop acceptance could not be performed. No Claude/Anthropic request or Claude CLI run was started by this work. Existing Claude schedules were not changed.

## Exact task-fire paths found

1. The exported Tom desktop board at `boards/cc/code/artifact-8ef19b64-export-1206.zip`, member `artifact-8ef19b64/index.html`, uses the signed-in artifact MCP capability. Its `fireRunner(why)` calls:

   ```js
   await st.mcp.callTool('Claude Code Remote', 'fire_trigger', {
     trigger_id: 'trig_01DjbbHTUGKKGN2Zadw4G26E',
     text: 'Tom just queued from his Command Center (...). Process every status-new inbox item now.'
   }, {cache:false});
   ```

   Authentication belongs to the signed-in Claude artifact host's Claude Code Remote connector. There is no token in board code and no separately exposed HTTP connector URL in the exported source. `inboxAdd` persists the item in the shared SharePoint `boards/cc/inbox.json` through SPDB, then calls the fire function. The original fire function coalesces runner starts over a 45-second window.

2. The desktop shortcut **Omni PC Check.lnk** is in `C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Desktop`. It targets `C:\Users\Tom Mitchell\AppData\Local\Microsoft\WindowsApps\Claude_pzs8sxrjxfjjc\claude-desktop.exe` with `--artifact-app=95222c1d6953613da1a54bc36b633717`. It is a Claude desktop artifact app, not an independent Python tray daemon. Its internal source/fire implementation was not available in the supplied repo/export; I cannot claim its exact internal call was verified. No credentials were extracted from Claude/browser caches.

3. The **current standalone web board** does not call Claude Code Remote when queuing. `app.js:queueAdd -> queueWrite` writes SharePoint inbox.json using the signed-in Microsoft account, conflict-aware Graph upload sessions and a read-back confirmation. The PC Windows task **Omni CC queue watch** currently runs `C:\OmniAgent\cc-queue-wake\cc_queue_watch.py --once` every two minutes. Since December 6 that script claims inbox items and starts `claude -p` via the signed-in Claude Code account. This is different from the requested existing-scheduled-task fire path. I did not run or modify it, and did not insert a live test item that might cause that CLI watcher to execute.

4. An **older, unconfigured PC helper** remains at `C:\OmniAgent\cc-queue\cc_queue_wake.py` (also versioned as `tools/cc_queue_wake.py`). Its endpoint is:

   `POST https://api.anthropic.com/v1/claude_code/routines/{existing_trigger_id}/fire`

   JSON body: `{text: <short work list>}`. Auth: `Authorization: Bearer <OMNI_CC_TCM_ROUTINE_TOKEN>`, with `Content-Type: application/json`, `anthropic-version: 2023-06-01`, `anthropic-beta: experimental-cc-routine-2026-04-01`. The old helper uses `OMNI_CC_TCM_ROUTINE_ID` / `OMNI_CC_ENGINEERING_ROUTINE_ID` and corresponding TOKEN environment variables. All four were absent in this session; neither cc-queue nor cc-queue-wake has a `.env` file. The gate reuses its NoRedirect helper and endpoint/header convention, never follows redirects and never retries a fire. **Endpoint/auth acceptance has not been proven live.** An artifact connector session is not automatically usable by scheduled Python.

The older phone-kick block in shared ui.txt also references historical runner IDs. It and the existing CLI watcher were preserved. A confirmed PC fire bridge should be reconciled with these existing paths before any broader runner changes.

## Job 1 changes and delivery

- Existing `lib/queue.js` now exposes the shared deterministic chat merge and refresh controller. Existing `app2.js` uses them; no new chat feed/data file or server was created.
- Merge includes every live inbox doc with a valid newChat UUID, title=title, project=project (proj fallback), time=doneAt (finishedAt/createdAt fallbacks for the installed watcher). It sorts newest first and deduplicates UUID case-insensitively. Same-title chats with different UUIDs remain distinct. It preserves the existing Work/Personal classification and project grouping.
- Idle Work/Personal checks inbox.json every 15 seconds; typing and unsent instructions suppress redraw. A runner result no longer waits for a chat-list refresh. Chat input reads are deterministic and never start Claude.
- Desktop Work's **Refresh chats** calls the same signed-in `Claude Code Remote.fire_trigger` connector with `trig_017XtbvGC8xWuFnj38jSLu8v`, once per accepted press. A persistent browser cooldown disables it for 10 minutes and shows `refreshing - started h:mm`. Same-origin browser tabs serialize requests when Web Locks is available. Every 30 seconds for up to six minutes it compares chats-meta.json.updated and reloads chats on change. Polls never fire a task. Lost responses retain cooldown; there is no automatic fire retry.
- Standalone GitHub Pages has no Claude connector. Its button explicitly tells the user to open Work in the signed-in Claude desktop board. A standalone authenticated fire bridge remains a gap; no secret or fake successful dispatch was added.
- `python tools/deploy-chats059.py` appended the helper and desktop adapter to the **existing** SharePoint `boards/cc/code/addons/ui.txt`. This is the shared auto-loaded route for all board copies that use that add-on. Original backup: `C:\OmniAgent\gate-backups\org059-ui-before.txt`. No per-seat fork was added. **Tom/Lucas/Josh loading and signed-in behavior still need actual verification**; I could not inspect each live copy.
- Shell advanced to v41 so installed web apps can receive the updated code. GitHub main was pushed; live Pages index, app2.js and lib/queue.js returned HTTP 200 with v41/CCChats markers. Work checkout: `C:\OmniAgent\work\org059`, branch ORG-059. Existing unrelated round13 edits and Proposal Engine merge conflicts were left untouched.

## Job 2 changes and delivery

Installed `C:\OmniAgent\gate\gate.py`, `config.json`, `README.md`, private per-check state/locks, and `gate.log`. Versioned source, installer, config example and tests are under `tools/gate` in Command Center.

Each invocation writes one JSON log line with check/time/mode/status, count/hash when available, and a sanitized error class. It never logs credentials, raw exception bodies, or customer work lists. A missing/stale source is **blocked**, not no_work. On first successful file/transition scan, **baseline** means the starting list was saved, not that historical work was done.

Before a live fire, it saves an atomic durable fire_intent. A confirmed receipt saves the work fingerprint/snapshot; unchanged work is suppressed. A timeout, HTTP error, crash or lost receipt blocks further fires until the actual Claude run history is reviewed. No blind fire retry is possible. Work lists contain a capped set of work IDs/categories and are appended only when firing an existing task.

| Check | Deterministic source / rule | Initial result / remaining setup |
| --- | --- | --- |
| Bidboard | scan.py --dry-run with Graph backend; Tom's new/moved/date-changed bids, due changes, changed board rows, ready filing, approved CRM with no writes, follow-ups dated today | Observe run completed with 21 work items; task ID/auth still needed |
| Closeout | Existing common/bo.py GET job list, prior status map, inbox metadata diff | Blocked: inbox paths and exact Work Complete/startup field/values needed. Public API auth returned HTTP 200; Complete was observed but not assumed equivalent |
| Folder sync | Existing folder_sync.py folder filters and authenticated GET-only BuildOps attachment helper; bidirectional names/sizes diff plus KPI duplicate candidates | Observe run found 152 differences. Existing helper uses its Job Board browser profile because its Public API lacks job attachment listing. Task ID/auth needed; no upload/delete |
| SOP | Fresh complete mirrored list of project and setup-skill names+updated_at, compared with saved list | Blocked: no identified non-Claude document-index source. Does not call a Claude project API |
| Proposal | SHA-256 of actual instructions and MASTER files | Blocked: actual paths needed |
| Systems | boards/content/findings.json with exact status approved | Observe found 3 cards; real scheduler invocation blocked on missing task ID |
| Pricer | Existing Accounting/AP/INVOICES/ENTERED and pricer-data/inbox metadata diff; configurable extra source roots | Baseline saved; real scheduler invocation returned no_work, exit 0, no fire |
| Content | posts needing fixes/scheduling, notes on unfinished posts, unfinished reply/comment cards | Observe found 10 work items; task ID/auth needed |

All eight Windows entries are installed under **Omni gate ...**, using existing pythonw.exe and Tom's interactive logon. They require the PC awake/signed in; StartWhenAvailable catches missed starts; IgnoreNew prevents overlapping instances. New entries only; existing jobs unchanged.

| Windows check | Pacific schedule |
| --- | --- |
| Omni gate bidboard | Weekdays 12:50 / 16:50 |
| Omni gate closeout | Thursday 18:00 |
| Omni gate folder-sync | Monday / Wednesday / Friday 21:05 |
| Omni gate sop | Tuesday 08:00 |
| Omni gate proposal | Wednesday 08:00 |
| Omni gate systems | Tuesday 08:10 |
| Omni gate pricer | Sunday 17:45 |
| Omni gate content | Weekdays 19:00 |

Only Bidboard/Content exact times were supplied. Other times are initial deterministic check times; Folder/Pricer follow existing PC collectors. Config has null trigger IDs for all eight, so no work-bearing check can fire until confirmed existing IDs/auth are supplied. No Claude schedules were changed.

## Tests and acceptance limits

- `npm test`: PASS (chat merge/controller, v41 shell, badge inventory, parity inventory, CCV subscriptions, Spend Watch guards, 11 Python gate tests).
- `npm run dev`: starts the static dev server; HTTP 200 on http://127.0.0.1:8765. README updated with run steps.
- `node tools/test-chats-browser.cjs`: PASS in an isolated headless browser with **fixture** data and an intercepted connector. A simulated fix runner result appears on the next 15-second poll. One click requests exactly the correct refresh trigger once; cooldown disables the button; metadata completion does not issue another fire. Zero page errors. Fixture screenshot inspected at `C:\OmniAgent\gate-backups\org059-chat-fixture.png`.
- Gate unit tests: no-work never fires; unchanged work fires once; ambiguous receipt blocks automatic retries; observe mode preserves pending work; missing source/auth blocks; closeout transitions/new files; bidirectional folder diffs; Proposal content revision; fresh complete SOP index; exact existing endpoint/payload with no real request.
- Real Windows Task Scheduler invocation of Pricer: no_work, LastTaskResult 0. Systems: blocked/missing task ID, LastTaskResult 2. This verifies scheduler execution/logging and no-work suppression, not a full live firing path.
- Actual Bidboard scan completed in observe mode with 21 work items; no fire. All eight initial checks wrote one line each (five source reads completed or established a baseline; three source configurations blocked).
- No real fix item was queued and no actual refresh task was fired. Therefore the two live Job 1 acceptance checks remain **UNPROVEN**. The computer-use skill was read, but its required node_repl tool is not exposed here; no alternate Windows UI automation was used.
- Installation-day/manual/observe runs do not prove logs at every scheduled time or a week of live behavior. The gates explicitly report blocked sources rather than claiming a clean day.

## What Tom must click / supply

1. Reload the signed-in desktop Command Center copies for Tom, Lucas and Josh. Confirm each loads the shared ui.txt add-on and Work shows Refresh chats. Standalone Pages should show v41 after rollout; its Refresh action currently directs to desktop.
2. In a signed-in desktop board, queue one harmless **fix** item titled `ORG-059 runner test`, text: `Runner test only. Do not change customer data or call another task. Create the normal result chat and post its newChat link and doneAt to this item.` Use the existing scheduled-task runner fire path. Verify that after that runner finishes, its chat appears in Work within a minute, with no chat-refresh run. Do not use the unrelated CLI watcher as proof of the requested scheduled-task behavior.
3. Press **Refresh chats once** on that desktop Work tab. Confirm exactly one new run of `trig_017XtbvGC8xWuFnj38jSLu8v` in Claude task history, the 10-minute disabled label, and a list reload after chats-meta.updated changes. Do not press again to retry an uncertain receipt.
4. Supply the eight existing task trigger IDs and the existing authenticated Python-compatible fire configuration. Configure credentials locally through the established secure mechanism; do not paste secrets into this report/chat/Git. Populate `C:\OmniAgent\gate\config.json` with IDs and confirmed source paths. No API token was fabricated or taken from app caches.
5. Confirm the closeout inbox/status mapping; the SOP project+skills source/index; and the actual Proposal Engine instructions/MASTER files. Questions are recorded in STATE.md. For SOP index schema and receipt recovery, use `C:\OmniAgent\gate\README.md`.
6. Open Task Scheduler > Task Scheduler Library > **Omni gate ...** to review schedules and Last Run Result. Inspect `C:\OmniAgent\gate\gate.log`. `python C:\OmniAgent\gate\gate.py --check <name> --observe` is a no-fire verification run.
7. **Tasks eligible to switch to Manual today: none.** No gate has a proven live week or confirmed live fire receipt. The earliest possible date is seven days after each gate is fully configured and live; December 15 only applies if that actually begins December 8. Keep schedules unchanged until the check covers every planned slot for a week, missing-source errors are resolved, and actual fire receipts have been reconciled. Only Tom changes Claude schedules.

## Org Instructions line for Tom to paste

`2026-12-08 | ORG-059 | AUTO: Shared Command Center Work/Personal merges inbox newChat results without a Claude refresh; desktop Work adds one-shot Refresh chats with a 10-minute cooldown. Eight PC work gates are installed. THEM: verify Tom/Lucas/Josh copies and live acceptance, supply existing trigger IDs/auth and remaining source mappings; keep Claude schedules until each gate proves a live week.`

## Handoff / rollback

Read STATE.md and tools/gate/README.md. Do not clear a fire_intent without checking the real run history. Private runtime data stays under C:\OmniAgent\gate, never Git. Shared desktop backup is C:\OmniAgent\gate-backups\org059-ui-before.txt; compare against later edits before restoring. Unregister only the eight Omni gate entries to remove gates; do not change other OmniAgent jobs. Revert ORG-059 Git commits and bump shell version for a web rollback.

Report delivery: same report is copied to C:/AI/omni-builds/REPORT-1208.md and the requested SharePoint Claude outputs/codex/REPORT-1208.md. The tracked source copy is in the ORG-059 worktree.


## Round 2 - December 8, 2026 - work-file fallback

Tom confirmed **no API token option** and selected work-file fallback for every remaining gate. The gatekeeper's HTTP/routine-fire transport and token lookup have been removed. It cannot start Claude. Existing Graph and BuildOps source authentication remains in the established helpers. No Claude/browser cache was read, no Claude task was modified, and no token was printed or written to Git/report.

### Configuration and schedules applied

Four confirmed tcm@ IDs are recorded as metadata in config.json: bidboard `trig_018xvtCv23Vpok4WgAerGf8S`, closeout `trig_015vLFduDz3weUe4UQmKcxWe`, systems `trig_01Boc9mCV4fgMFJuLDamhSo4`, pricer `trig_01R7nASS43K9zeQj6PA1HTmb`. Folder Sync and Content IDs remain null, as requested. IDs and tokens are not needed to publish work files.

**Omni gate sop** and **Omni gate proposal** were unregistered. Their Python functions, CLI choices, config entries and installer schedules were removed. Historical log/lock files were retained. The six remaining entries are enabled and explicitly run `--mode work-file`.

All task start times below were verified by Tom from tcm@ Scheduled on December 8. Windows trigger times and weekday masks were read back and checked programmatically, including both Bidboard starts. All are America/Los_Angeles; the installer verifies the PC's Pacific zone and calculates minus ten minutes, including previous-day rollover if needed.

| Gate | Claude task starts | Windows gate checks |
| --- | --- | --- |
| bidboard | Weekdays 12:50 PM / 4:50 PM | Weekdays **12:40 PM / 4:40 PM** |
| closeout | Thursday 9:02 AM | Thursday **8:52 AM** |
| folder-sync | Monday/Wednesday/Friday 9:23 PM | Monday/Wednesday/Friday **9:13 PM** |
| systems | Tuesday 2:45 PM | Tuesday **2:35 PM** |
| pricer | Sunday 7:40 PM | Sunday **7:30 PM** |
| content | Weekdays 7:00 PM | Weekdays **6:50 PM** |

The earlier provisional schedules in Round 1 are historical and no longer installed. Existing Claude schedules are unchanged. **Do not switch these tasks to Manual in fallback mode**: their scheduled startup must read the work file. This fallback reduces the work body; it still pays the Claude startup cost.

### Work files and actual checks

Each check atomically writes:

`C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs\gate\<check>.json`

The required fields are `checked_at`, boolean `has_work`, and `items` capped at 30. Successful output also includes item_count, truncated and complete. checked_at is UTC ISO 8601, written after checking finishes. The files contain private source IDs/paths only in the synced operational folder, never Git. The gate records one sanitized line per invocation in C:\OmniAgent\gate\gate.log.

If a source is missing/invalid or a check fails, the file is freshly overwritten with **has_work:true**, complete:false, blocked:true and a sanitized error. This means work is **unknown; do not skip**. It prevents a previous fresh false result hiding a failed check. Snapshots are saved only after successful publication. Pending event-based changes remain visible for two hours, preventing a second pre-run check from erasing changes before Claude reads them. An --observe diagnostic does not publish or consume state.

Manual work-file check results on December 8:

| Check | Result | Published item count |
| --- | --- | --- |
| bidboard | Work found | 21 |
| closeout | **Blocked**, has_work:true | 0, complete:false; inbox/status config unresolved |
| folder-sync | Differences found | 30 of 152, truncated:true |
| systems | Approved cards found | 3 |
| pricer | New/changed source found | 1 |
| content | Fix/scheduling/comment work found | 10 |

All six files were read back and validated: required types, at most 30 items, and timestamps less than two hours old. A real Task Scheduler invocation of **Omni gate systems** also completed successfully after the switch. No check started a Claude run.

### Closeout: actual BuildOps status values

Using existing C:\OmniAgent\common\bo.py, a paginated, read-only Public API GET returned **668 jobs, HTTP 200**. The exact observed `status` values and counts were:

| Value | Jobs |
| --- | ---: |
| Canceled | 58 |
| Closed | 245 |
| Complete | 259 |
| In Progress | 13 |
| On Hold | 1 |
| Open | 21 |
| Overdue | 3 |
| Scheduled | 8 |
| Skipped | 47 |
| Unscheduled | 13 |

Neither literal Work Complete nor startup appeared in that field. **No equivalence was inferred and no trigger status was selected.** Closeout remains blocked pending Tom's choice of field/values and the actual closeout inbox path. Audit summary (no customer records) is saved at C:\OmniAgent\gate\closeout-status-audit.json.

### Omni CC queue watch audit - unchanged

- Current CLI `auth status` reports **loggedIn:true**, account **engineering@omnimechusa.com**, authMethod claude.ai, subscriptionType team. This was a read-only CLI status command, not a `claude -p` run. The retained log's account entries also name engineering@.
- The retained C:\OmniAgent\cc-queue-wake\watch.log evidences **three distinct launched/completed CLI process runs** since December 6: matching claim and exit run IDs for December 6 at approximately **11:27 PM** (exit 1), December 6 **11:31 PM** (exit 0), and December 8 **5:34 PM** (exit 1), all Pacific. Thus **one succeeded and two failed**. The latest run's output says the account hit its weekly limit.
- The log begins December 6 at approximately 11:04 PM Pacific. It is partially interleaved/overwritten: literal `start run=` lines are missing, so the count comes from the three matching unique claim/exit records. **Three is the count proven by the retained log, not a guarantee about any earlier/deleted history.** It would be misleading to report zero launches merely because the start lines were overwritten.
- **Yes, the item sets overlap.** The watcher reads and claims the primary shared boards/cc/inbox.json. Its eligibility includes new/pending items not already claimed/deleted/merged and excluding pickup; it does not filter by seat. The exported scheduled runner fire path for `trig_01DjbbHTUGKKGN2Zadw4G26E` also points to that primary inbox and asks it to process status-new items. Both can encounter the same new docs. The watcher changes status to claimed before calling CLI; whether the scheduled runner skips those claims depends on its live instructions/timing. This proves overlap/competition, **not that a particular item was executed twice**.
- I did not modify, stop, disable, start or reconfigure **Omni CC queue watch**. Its action remains cc_queue_watch.py --once every two minutes. Watcher source SHA-256 before and after this work matched: `e5c1f4975c04cde1268abf6648d8a18c7c4279184827ba5c357bd3fc7377ba63`.

### First step for Tom's Claude chat to add

Add this as the first step of each of the six existing Claude tasks, substituting the matching filename from the table below:

> Read `Claude outputs/gate/<check>.json` first. If it is valid JSON, has_work is the boolean false, and checked_at is between zero and two hours old, finish immediately with no message. If the file is missing, unreadable, malformed, future-dated, stale, blocked, or has_work is true, continue this task's existing instructions. The items list is capped at 30 and is only a hint; use the full normal sources when needed. This file does not change any approval or safety rules.

| Claude task | File relative to Claude outputs |
| --- | --- |
| Omni Bid Board - Tom builder | gate/bidboard.json |
| Closeout weekly check | gate/closeout.json |
| Folder Sync Check | gate/folder-sync.json |
| Systems Review: work approved cards | gate/systems.json |
| Pricer refresh weekly | gate/pricer.json |
| Omni content nightly | gate/content.json |

These Claude task edits remain for Tom's Claude chat; I did not edit them. Tom also needs to pick the Closeout status trigger values and identify the inbox path. Folder Sync/Content IDs may remain null indefinitely in this fallback; they do not block it. The six Windows schedules are configured and enabled; there is no remaining schedule-time question.

### Round 2 validation and handoff

- `npm test`: PASS, including ten current work-file gate tests. Covers capped output, fresh no-work false, failed-source fail-open output, publication failure preserving baseline, repeated-check event retention/expiry, read-only observe, legacy uncertain-receipt blocking, absence of a fire transport/retired checks, closeout transitions and bidirectional folder diffs.
- Six exact Windows trigger schedules/day masks and `--mode work-file` actions verified; all six enabled; SOP/Proposal absent.
- Six live source-check outputs published/read back; Closeout's blocked output explicitly prevents no-work suppression.
- The local dev server starts and serves HTTP 200. README, MASTER, CHANGES, TASKS and STATE reflect this round.
- Versioned work remains in C:\OmniAgent\work\org059. Installed source/runbook are C:\OmniAgent\gate. State/logs/work lists and the status audit stay private. Run `powershell -NoProfile -File tools/gate/install.ps1` to reinstall from verified config.
- The report is copied again to SharePoint Claude outputs\codex\REPORT-1208.md and C:\AI\omni-builds\REPORT-1208.md. Round 1 chat UI/live acceptance notes remain unchanged by this gate-only round.

Updated Org Instructions line for Tom to paste if useful:

`2026-12-08 | ORG-059 Round 2 | Six PC gates now publish capped, fresh work files ten minutes before verified Claude task starts; SOP/Proposal gates retired. No Claude tokens/firing. Add the fresh-false/no-message first step to the six scheduled tasks; retain schedules. Closeout awaits Tom's status mapping/inbox. Queue watcher audited and left unchanged.`


## Queue worker decision - 2026-12-08T18:08:36-08:00

Tom explicitly directed disabling the Windows task **Omni CC queue watch** so the scheduled tcm@ queue runner remains the one queue worker. Disabled that exact Windows task with Disable-ScheduledTask and read it back as **Disabled**. The task was not deleted, and its action/settings and all files under C:/OmniAgent/cc-queue-wake were retained. The task was Ready before the change; no running task needed stopping. No Claude task was edited or fired. The scheduled tcm@ queue runner trig_01DjbbHTUGKKGN2Zadw4G26E remains unchanged. This decision supersedes the earlier instructions to leave the Windows watcher enabled/unchanged.


## Round 3 - Closeout job/project mapping and baseline - 2026-12-08

Implemented Tom's pasted Round 3 instructions for Closeout only. The named Org Instructions file was not present in the synced folder; Tom supplied its complete text in this conversation. No Claude task or gate schedule was changed. No Claude task was fired.

### Confirmed mapping and read-only sources

- Jobs READY: **Complete, Closed, Canceled, Skipped**. Jobs OPEN: **Open, In Progress, Overdue, Scheduled, On Hold, Unscheduled**. Unknown job values stay OPEN and are audited. Only a previously observed OPEN to READY transition creates entity work. READY-to-READY changes do not create work; READY-to-OPEN reopening updates the saved map without creating work.
- Projects: recorded the project's status declaration from BuildOps' own published client, module 525256. The declaration order is **Bid, Accepted, Work in Progress, Work Complete, Closed, Void, On Hold**. Positions from Work Complete onward are READY; Work in Progress and earlier are OPEN. Tom explicitly specified **Canceled=READY**, so it is an explicit override rather than an invented position in the declaration. No Canceled project was returned by the API.
- Evidence: [BuildOps published client status declaration](https://live.buildops.com/static/js/main.f41a5706.js). Source URL, module identifier and SHA-256 are stored in the private config/audit. This is the client's declaration order, not alphabetical sorting or API row arrival order. In that declaration On Hold follows Work Complete; it therefore maps READY for projects under Tom's positional rule (zero observed). Job On Hold remains OPEN under Tom's separate job rule.
- Both /v1/jobs and /v1/projects are fully paginated with **page_size=100**, through existing common/bo.py auth/GET. There is **no limit fallback**. Missing/repeated/incomplete pages block safely.
- Inbox is exactly `Open Construction Projects/Claude outputs/_inbox`. Recursively compares **folder modification times**, not existing file content timestamps. New or more recently modified folders create inbox work. On the first run existing inbox folders are conservatively treated as pending inbox work; historical job/project status backlogs are suppressed.
- Excludes records whose exact job/project number is filed under `Open Construction Projects/Closed Jobs`, explicit source folder links under that tree, and jobs whose source parent/project IDs link to an excluded project. No fuzzy name matching. The baseline excluded **13 jobs and 34 projects** using this rule.

### Actual project statuses/counts in BuildOps declaration order

| Position | Project status | Count | Classification |
| --- | --- | ---: | --- |
| 1 | Bid | 0 | OPEN |
| 2 | Accepted | 0 | OPEN |
| 3 | Work in Progress | 35 | OPEN |
| 4 | Work Complete | 48 | READY |
| 5 | Closed | 10 | READY |
| 6 | Void | 3 | READY |
| 7 | On Hold | 0 | READY by position |

Unplaceable value: **blank / empty string: 312 projects, treated as OPEN**. No other unplaceable project value was observed. Total: **408 projects**. Canceled is an explicit Tom-approved READY override outside the observed declaration; count **0**. Unknown values do not block the gate and never get guessed into READY.

Job audit read **668 jobs**, with the same ten observed status labels from Round 2. Both job and project counts, declaration source/order, unknown values, exclusion counts and baseline flag are written to `C:/OmniAgent/gate/closeout-status-audit.json`. Private runtime config and state retain source identifiers; no customer records or inbox folder names are committed to Git.

### Baseline and verification

First live run used mapping version 3, saved both maps and the inbox folder snapshot, and suppressed all historical job/project transitions. It read 668 jobs and 408 projects; after exclusions the state retains 655 jobs and 374 projects. There were **336 inbox folders**, so baseline has_work was true from **inbox only**, with items capped at 30. Assertions checked all saved pending work kinds: **zero job/project backlog items**. The baseline audit/state/work-file evidence is retained privately as `C:/OmniAgent/gate/round3-baseline-*.json`.

The gate's existing two-hour event retention prevents an immediate repeat from clearing those inbox items before the scheduled Claude task reads them. Therefore has_work may remain true on the verification run even when no new entity transitions occurred; true means inbox work is pending, not that the check is blocked.

Verification rerun completed successfully in work-file mode. Read back `gate/closeout.json`: **complete:true; blocked and error fields absent; has_work:true; item_count:336; items:30; truncated:true**. checked_at: `2026-12-09T03:41:51+00:00`. Saved job and project maps matched the baseline (zero new entity transitions); all retained work remained inbox-folder work. The audit now records baseline_only:false. **Closeout is no longer blocked.**

`npm test` passes, including 17 gate tests; `npm run dev` starts and serves HTTP 200. The installed gate/runbook match versioned sources. No other gate behavior, Windows schedule, Claude task, or queue worker was changed. Round 3 report copies are delivered to SharePoint Claude outputs/codex/REPORT-1208.md and C:/AI/omni-builds/REPORT-1208.md.

Reopening also clears a retained readiness event within the shared two-hour window, so an OPEN job/project cannot remain queued merely because it was READY on the prior check. An end-to-end work-file test verifies Complete -> Open clears that event and saves OPEN.

Final readback after the additional verification: checked_at `2026-12-09T03:44:29+00:00`, complete:true, blocked/error absent. Baseline migration also discards any legacy retained readiness backlog; its regression test passes. All 17 current gate tests pass.


## Round 3 correction - project On Hold = OPEN - 2026-12-08T21:55:03-08:00

At Tom's direction, project **On Hold is explicitly OPEN**, the same as jobs. Added project_open_overrides=[On Hold] in runtime/example config; this overrides the positional project rule and supersedes the earlier Round 3 table/text marking On Hold READY. The audit now reports On Hold as OPEN (observed project count 0). No baseline reset.

Reran Closeout **exactly once** in work-file mode. Readback: complete:true, blocked/error absent, has_work:true, item_count:1; checked_at `2026-12-09T05:54:34+00:00`. Work item categories: closeout_inbox_folder. No Claude task or schedule changed. Tests pass, including 18 gate tests and project On Hold -> Work Complete readiness followed by reopening to On Hold without work. Dev server starts and returns HTTP 200. Updated report copied to SharePoint codex folder.
