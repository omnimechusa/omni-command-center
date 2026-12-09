# ORG-059 gatekeeper - Round 2 work-file fallback

Tom confirmed that the Claude task pages have no API tokens. All six remaining gates use **work-file mode only**. This version contains no routine-fire transport, no token loader, and no Claude CLI invocation. It reuses existing Graph/BuildOps credentials only for deterministic source reads. SOP and Proposal gates are retired; the installer unregisters exactly `Omni gate sop` and `Omni gate proposal`. It never changes or stops `Omni CC queue watch` or any Claude schedule.

Run `powershell -NoProfile -File tools/gate/install.ps1` from the Command Center checkout. It installs gate.py and this runbook under C:/OmniAgent/gate, preserves existing private config/source settings, and configures each gate **10 minutes before its confirmed Claude start time**. Set each check's `claude_schedule` in C:/OmniAgent/gate/config.json to `{days:["Monday"],times:["12:50"],timezone:"America/Los_Angeles"}` using verified Claude times, then rerun the installer. It handles checks crossing midnight by moving to the previous weekday. Existing provisional entries without confirmed Claude times are disabled, rather than guessed. Tasks use pythonw.exe and Tom's interactive sign-in; the PC must be awake/signed in. The installer requires the PC's Pacific time zone and does not change it.

| Check | Confirmed Claude start (Pacific) | Gate start |
| --- | --- | --- |
| bidboard | Weekdays 12:50 / 16:50 | Weekdays 12:40 / 16:40 |
| content | Weekdays 19:00 | Weekdays 18:50 |
| closeout | Thursday 09:02 | Thursday 08:52 |
| folder-sync | Monday/Wednesday/Friday 21:23 | Monday/Wednesday/Friday 21:13 |
| systems | Tuesday 14:45 | Tuesday 14:35 |
| pricer | Sunday 19:40 | Sunday 19:30 |

`python C:/OmniAgent/gate/gate.py --check systems --mode work-file` reads sources, writes one status line to gate.log, and atomically publishes the result to:

`C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/gate/systems.json`

Replace systems with bidboard, closeout, folder-sync, pricer, or content. The JSON contains `{checked_at,has_work,items:[...up to 30],item_count,truncated,complete}`. `checked_at` is UTC ISO 8601, written after source checks finish. File publication never starts Claude. Trigger IDs in config are historical task identifiers only; no token or ID is needed for publication. Four IDs were confirmed by Tom; Folder Sync/Content IDs remain null.

A blocked/missing/failed source overwrites any previous no-work result with `{checked_at,has_work:true,items:[],complete:false,blocked:true,error:<sanitized reason>}`. This means **do not skip; work is unknown**, and never claims that an unreadable source is clean. Baselines are recorded separately from actual historical processing. Pending event-based changes remain latched for two hours so a repeated check cannot erase them before the imminent Claude task reads the file; the window does not extend on each recheck. Diagnostic `--observe` reads/logs but does not publish or consume snapshots. State is committed only after successful publication. Private runtime files and work lists must never enter Git.

Tests: `npm test`, or `python -m unittest discover -s tools/gate -p "test_*.py" -v`.

Sources remain deterministic:

- Bidboard: scan.py --dry-run, MAIL_BACKEND=graph, existing common/mailgraph auth; avoids scan.py's normal bidmail tail. Reads Tom's new/changed bids, ready filing, approved CRM with no writes, follow-ups dated today. Any scan problem blocks.
- Closeout (Round 3): reads jobs and projects through common/bo.py with strict page_size pagination. Jobs Complete/Closed/Canceled/Skipped are READY; Tom's six open statuses are OPEN. Projects use the recorded BuildOps client declaration order starting at Work Complete, with Tom's explicit Canceled=READY override; unplaced values stay OPEN and are audited. Only a previously observed OPEN to READY transition creates entity work; reopening only updates state. Initial mapping version 3 baselines entity maps, and existing inbox folders are the only initial candidates. Recursively compares folder modification times under Claude outputs/_inbox, not file contents. Skips exact job/project numbers filed under Open Construction Projects/Closed Jobs and jobs linked to excluded projects. Audit: C:/OmniAgent/gate/closeout-status-audit.json. The shared two-hour pending-event retention still applies.
- Folder sync: existing folder_sync.py's filters and authenticated GET-only attachment reader, including missing/remote-only files, size mismatches and KPI duplicate candidates. Existing Job Board profile must be signed in. No upload/delete.
- Systems: boards/content/findings.json, exact status approved.
- Pricer: existing Accounting/AP/INVOICES/ENTERED and Claude outputs/pricer-data/inbox metadata diff; source_paths can add confirmed quote folders.
- Content: unfinished fixes/scheduling/notes in posts.json and unfinished replies/comments in replies.json. No posting or sending.

## Step Tom adds to each Claude task

Read `Claude outputs/gate/<check>.json` first. If the JSON is readable, `has_work` is the boolean false, and `checked_at` is between 0 and 2 hours old, finish immediately with no message. If the file is missing, malformed, future-dated, stale, blocked, or has_work is true, continue this task's existing instructions. Items are hints, capped at 30; a truncated list is not the full work list. Do not treat a gate file as approval to change the task's existing safety/approval rules.

Keep the Claude tasks on their schedules. Work-file fallback still pays startup and reduces the work body; switching them to Manual would prevent the scheduled file check. The former 'prove a live firing week, then Manual' plan does not apply in fallback mode. No API credentials should be added for this mode.

Unregister only the six `Omni gate ...` entries to remove this fallback. Archive runtime state if needed; retain historical log/audit and the already retired SOP/Proposal artifacts. Any legacy fire_intent is preserved and results in blocked output pending receipt review.

Round 3 project status order was read from the public BuildOps client project-status declaration (URL/hash recorded in closeout config and audit). This is source declaration order, not a guessed alphabetical order. Unknown values, including blank, remain OPEN and appear in the report. No Claude task edits or calls are involved.

Tom's subsequent correction: project **On Hold is explicitly OPEN**, overriding its declaration position. Config project_open_overrides contains On Hold; it takes precedence over positional READY mapping. Jobs On Hold remains OPEN. Audit output records the override and corrected classification.
