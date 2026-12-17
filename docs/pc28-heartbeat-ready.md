Current coordinator handoff (2026-12-17, after02:23 PST): **67 actual tasks + one independent observer =68 sources**. Main completed full68-source merge/registration, installed active config and activated all proof/hook flags. Worker readback of local receipts/config independently confirms68 unique IDs and all flags true. Main manual receipt at10:22:17Z accounts for68 sources: **6 sent +62 unchanged,0 failed,0 unenrolled,0 snapshot errors, keyPersisted=false**. Main actual API receipt shows observer green/rows67, COO green with actual10:21:25Z LastGood, and never-run Archive unknown. Natural proof is now separate and complete: launch02:27:48 PST, finish02:28:04,68 sent/0 failed/0 unenrolled/0 snapshot errors/keyPersisted=false. Actual filtered API: observer green/rows67, COO green with actual02:27:25 LastGood unchanged from Scheduler provenance, Archive never-run unknown. Receipt `observer/archive-task-delta/natural-health-readback.private.json`; probe `tools/pc28/verify_natural_observer28.py` made GETs only and triggered no sender/job/config change.

Main receipts: `observer/archive-task-delta/cloud-registration.json`, `manual-health-readback.private.json`, `activation.json`. This worker changed no cloud settings or active config during verification.

Exact current metadata directory: `C:/OmniAgent/runner/evidence28/heartbeat28/observer/archive-task-delta/`.

- `HUB_SOURCE_DEFINITIONS.delta.json`: only archive source `pc-omni-archive-relocation-addon4-once-b3ead3f4`, cadence:null, linked to `pc-scheduler-observer-desktop-8gpdpu7`.
- `HUB_SOURCE_DEFINITIONS.merge.json`: main creates this by merging the full observer definitions and that delta, retaining all68 IDs before registration. The delta alone is not a full definitions replacement.
- `HUB_MACHINE_SOURCES.merge.json`: full68-ID enrollment for this machine; preserve other machines/cloud definitions.
- `heartbeat28-config.stage.prepared.json`: matching68-ID local stage config. SHA256 `f5393292f1b9d5747fe855d3de9c919adc7eb360b34d71dafe169b9a075e06d8` at worker handoff; main may update under its ownership.
- `task-snapshot.private.json` / `handoff.json`: actual67-task snapshot, counts and provenance. Archive task is an on-logon one-time task, not an invented recurring cadence.

Worker verified config/enrollment equality68 with unique IDs; no cloud or active-config mutation followed that validation. The added archive ID was not sent unenrolled. Collector code is installed with backward-compatible natural66-source success evidence in `observer/natural-backward-compatible-proof.json`; manual68-source actual delivery/readback is recorded above; the successful next natural proof is recorded above.

The older installation and66-source proof below are historical, with their own timestamps. They do not override the current count/status above. Original stage hook activation and later270-second jitter correction were authorized and actually observed; old installation-default false flags below describe initial setup only.

# PC task heartbeat collector handoff

Initially installed disabled. Main then registered the sources and delivered 66/66 manually; after plugin completion the user authorized staging activation. The local staging hook is now active and natural schedule readbacks match all 66. No Azure setting or production hook was changed by this worker. Hub observation logic was subsequently corrected for package 4; see core28-ready.md.

Fresh real snapshot: 2026-12-17T07:16:56.247663+00:00, machine `DESKTOP-8GPDPU7`. **66 tasks / 66 source IDs**, all five Codex jobs, zero task metadata errors. `Get-ScheduledTask` queried all folders; selection matches `Omni` or `R30` in task folder/name. Against the earlier 65-task snapshot the only addition is `\Omni COO dispatch`; the five Codex jobs were already included. A separate R30/webhook/Flow/Teams/intake task-name scan returned none. R30 cloud workflows therefore have no invented Task Scheduler row.

Main's registration inputs, all under `C:/OmniAgent/runner/evidence28/heartbeat28/`:

- `task-snapshot.private.json`: actual task folder/name, LastRun, LastTaskResult, State, next run/missed runs and trigger metadata; no Actions/Arguments/credentials inspected.
- `heartbeat-preview.private.json`: exact proposed body shapes with rows:null, actual lastWriterRun, observed lastWriterGood or null, sourceTask result/state. Preview only, not a delivery receipt.
- `HUB_SOURCE_DEFINITIONS.json`: 66 task IDs, path:null (no guessed feed path), exact writer, optional disabled state, nine verified unbounded repetition cadences and 57 null calendar/windowed/unknown cadences.
- `HUB_MACHINE_SOURCES.merge.json`: this machine's source enrollment and existing Key Vault secret NAME only. Main must merge, preserving other machine/source definitions.
- `registration-handoff.json`, `source-map.json`, `deployment-receipt.json`: counts, hashes, stable folder+name source-ID mapping, installed files and activation sequence.

Installed code: `C:/OmniAgent/runner/heartbeat28.py`, `.ps1`, `heartbeat_hook28.py`, `prepare_heartbeat28.py`; existing `.venv28/Scripts/python.exe` dependencies verified without requesting credentials. Installed/repository bytes match for these four files and `C:/OmniAgent/feed-health23/feed_registry23.py`. Code-only originals are under the evidence folder's `code-before/`. Stage config is `C:/OmniAgent/runner/heartbeat28-config.stage.json`, with hookEnabled/registrationVerified/manualDeliveryVerified all false at installation. No key is stored in config, headers/logs/state/spool; runtime retrieves the existing enrolled key with existing Azure CLI authentication into memory only.

The optional hook runs only after successful atomic `feeds23.json` publication. It starts the hidden helper asynchronously, never changes feed JSON/return/exit on collector failure, and adds no Task Scheduler task/trigger. Local 270-second launch debounce (five-minute schedule jitter tolerance) + an OS collector lease prevent launch storms/overlap. The collector never calls feed_registry/publish or this hook, so there is no publish/heartbeat feedback loop. The hook also requires both registration and manual-delivery proof flags before it can launch.

Delivery: initial attempt plus **three bounded retries** (1/2/4 seconds) for transient errors; no redirects, no implicit requests netrc/environment credentials, no 401/403 retries. Auth failure or three exhausted source failures opens a per-pass circuit; default delivery budget is 90 seconds. Key-fetch failures and undelivered/current metadata are spooled locally. Next scheduled snapshot uses current facts rather than replaying an obsolete old task state. Unenrolled new tasks are explicitly spooled/listed, never sent as an unauthorized source. LastWriterGood is from a completed terminal result-0 run or a previously observed success; running/queued/never-run does not invent one. Source dates stay separate from collector time. These are scheduler completion checks, not independent certification of each business feed's content/quality.

Local outputs after collection/activation: `heartbeat-state28.json`, `heartbeat-spool28/<sourceId>.json`, `heartbeat-last28.json`, `heartbeat-launch28.json`, `heartbeat-process28.log`, all under `C:/OmniAgent/runner`. No business/source copies or outputs are written.

Main's manual sender, after exact source registration:

```powershell
powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -File C:\OmniAgent\runner\heartbeat28.ps1 -Config C:\OmniAgent\runner\heartbeat28-config.stage.json
```

After the actual API/provenance and loop-guard review, main may explicitly set local registrationVerified/manualDeliveryVerified/hookEnabled true. Normal existing five-minute publication supplies recurrence; do not create a task or alter a trigger. This worker has not activated those flags or run the manual sender.

Validation: **15/15 nonlive tests PASS**, four Python modules compile, PowerShell parses and its actual read-only snapshot ran successfully. Tests exercise real publisher shape/atomic-failure isolation, running/never-run provenance, exact vs windowed/calendar cadences, 3-retry exhaustion/success, durable local spool/no-key persistence, auth circuit, unenrolled/incomplete metadata, hidden async launch, debounce/proof gate and exclusive lease. Actual cloud POST/recurring-delivery proof remains main's next gate.

Actual runtime evidence: natural-hook-proof.json plus immutable 00:18 and 00:23 server readbacks. A 297-second repeat was previously skipped by a 300-second guard; both launch and unchanged-row gates are now 270 seconds. Old task completion timestamps are never restamped. At 00:40 the actual two-minute COO task had a newer successful Scheduler run than the five-minute observer sample, proving false red; observer-vs-scheduler.private.json records four such candidates. New Hub awaiting-observation logic is locally tested 8/8, full target-Node suite119/119, but needs main staging-package deployment/readback before production alerts.

## Independent observer addendum

The dead-collector repair is prepared and backward-compatible collector code installed (`observer/collector-install.json`); active config remains unchanged. The existing 66-source hook continues. `C:/OmniAgent/runner/evidence28/heartbeat28/observer/handoff.json` provides 66 real task definitions linked to the 67th Scheduler observer, enrollment merge and prepared stage config. Expected cadence is 300 seconds from the actual Parking PT5M trigger; ignored overlaps/failed publication can delay the tail, so this is an expected observation interval, not a verified 15-minute guarantee. No observer SourceTask is fabricated. It reports actual collection completion and delivery/snapshot failures independently; business Task result failures remain their own sources.

17 collector tests and 11 Health observation tests pass; full Node20 suite122 passes. Main must merge registration, then install prepared local config and prove actual stage observer delivery before health acceptance. No new Task/trigger or production alert/timer activation is needed. Running without a registered actual deadline remains unverified; this change does not invent process deadlines.

Current remaining job finding: [Bid PM diagnosis](pc28-bid-pm-diagnosis.md). Its existing old Python scan is blocked in COM to Classic Outlook, not a proven browser-auth issue. Actual Health running-unverified and LastGood:null are honest; a healthy collector does not establish successful task/feed work. No task was stopped or replayed.
