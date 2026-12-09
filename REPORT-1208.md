# REPORT-1208 - ORG-059 - 2026-12-08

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
