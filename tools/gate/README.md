# ORG-059 gatekeeper

Install from the Command Center checkout: `powershell -NoProfile -File tools/gate/install.ps1`. It copies gate.py and this runbook to C:/OmniAgent/gate, creates config.json only if missing, and adds eight **Omni gate ...** Task Scheduler entries. Existing jobs and Claude schedules stay unchanged. Tasks use the current user's interactive session and pythonw.exe; the PC must be awake and signed in. Missed triggers run when available; overlapping runs of the same task are ignored. Times use the PC's local Pacific zone.

| Check | Schedule |
| --- | --- |
| bidboard | Weekdays 12:50 and 16:50 |
| closeout | Thursday 18:00 |
| folder-sync | Monday/Wednesday/Friday 21:05 |
| sop | Tuesday 08:00 |
| proposal | Wednesday 08:00 |
| systems | Tuesday 08:10 |
| pricer | Sunday 17:45 |
| content | Weekdays 19:00 |

Only bidboard/content times were specified by Tom; other times are initial local check times. Folder/pricer checks follow their existing PC collectors. Schedule changes can be made in Windows Task Scheduler. No task is eligible to replace a Claude schedule until it has complete sources, configured transport, and a proven live week.

`python C:/OmniAgent/gate/gate.py --check systems --observe` performs deterministic reads and logs the result without firing or consuming pending work. Remove --observe for live operation. Tests: `python -m unittest discover -s tools/gate -p "test_*.py" -v`. Logs contain one JSON line per invocation, counts and hashes, never credentials or customer work lists. Missing/invalid sources produce **blocked**, not **no_work**. First successful transition/file-list check records **baseline**, not an assertion that historical work was processed. Persistent approved/fix cards are actionable on the first run.

Edit **C:/OmniAgent/gate/config.json** with existing trigger IDs; the eight IDs are not supplied in the request. No new Claude tasks are created. Auth uses only the existing helper C:/OmniAgent/cc-queue/cc_queue_wake.py and its process environment variable **OMNI_CC_TCM_ROUTINE_TOKEN**. No token was found/configured during this work. Never paste tokens into the board, Git, reports, or logs. The existing helper's documented routine POST endpoint is implemented with its NoRedirect opener; live authentication/endpoint acceptance remains unproven. The Claude artifact connector session cannot be borrowed by a plain scheduled Python process.

Sources:

- Bidboard: runs scan.py **--dry-run** with MAIL_BACKEND=graph (reusing common/mailgraph); captures JSON without printing it; avoids the normal bidmail tail, which can do mail work. Any scan problem blocks firing. Checks Tom's new/renamed/moved bids, due changes, changed bid rows, ready filing, approved CRM without writes, and follow-ups dated today.
- Closeout: common/bo.py reads all jobs. Configure **inbox_paths**, **status_field**, **status_values** after confirming the exact Work Complete/startup representation. The live Public API exposed `status` values such as `Complete`; equivalence to Tom's requested stages was not assumed. New entries into configured statuses and new/changed inbox files trigger work. First successful scan establishes the prior-run baseline.
- Folder sync: reuses foldersync/folder_sync.py's folder filters and authenticated **GET-only** BuildOps attachment helper. That existing helper uses the Job Board browser profile because its public API has no job attachment listing. Detects local missing files, remote-only files, size mismatches, and KPI duplicate candidates. No uploads/deletes. Incomplete job listings block. It needs the existing Job Board session signed in and its profile available.
- SOP: **document_index** must name a fresh (<24h), complete mirrored document list with `{updated, complete:true, documents:[{source:"project"|"setup-skills",name,updated_at}]}`. Both sources are required. This gate cannot read Claude project documents through a forbidden Claude API call. An existing non-Claude export/source must be identified; no exporter is invented.
- Proposal: **revision_files** must contain the actual instructions and MASTER paths. Compares SHA-256 content, ignoring timestamp-only changes. No guessed Proposal Engine files are used.
- Systems: boards/content/findings.json, exact `status:approved`.
- Pricer: existing Accounting/AP/INVOICES/ENTERED and Claude outputs/pricer-data/inbox source folders (installer defaults), metadata diff since baseline. Add any other actual quote source folders to source_paths.
- Content: boards/content/posts.json needing fixes/scheduling, live notes on unfinished posts, and unfinished replies.json comments. Does not post content or send replies.

Before POST, the gate atomically writes a **fire_intent** into its per-check state. On a confirmed response it stores the work fingerprint and snapshot. Unchanged work is suppressed. A lost response, crash, or HTTP error leaves the intent intact and blocks all automatic retries. Review the Claude task's actual run history first; if accepted, record its fingerprint as last_fired and clear the intent, or clear the intent only after proving no run started. Back up the state before manual repair. Do not blindly clear intents or delete state files: that can repeat work.

To remove this installation, unregister only the eight **Omni gate ...** tasks and archive C:/OmniAgent/gate. Restore the shared chat add-on from C:/OmniAgent/gate-backups/org059-ui-before.txt if rolling back Job 1; this would also remove later add-on edits, so compare first. Git board rollback is a revert of the ORG-059 commit, followed by a fresh shell version.

No one-week proof exists on installation day. Keep Claude schedules as-is; Tom changes schedules to Manual only after reviewing a full week of successful live check logs and actual fire receipts. **blocked**, observe runs, baseline-only runs, and synthetic tests do not prove a live gate.
