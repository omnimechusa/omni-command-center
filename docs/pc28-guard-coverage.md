# Final current-task writer coverage

Checkpoint 2026-12-17T08:51:20.689758+00:00. Scheduler queried all 96 folders / 274 tasks. Joined against the actual heartbeat snapshot: **66 Omni tasks**, plus **one separate legacy Codex-resume task** referencing OmniAgent. No unresolved entries.

The 66 are not called 66 business-feed writers. Their current states are {"Ready": 60, "Running": 1, "Disabled": 5}; disabled/nonwriter/helper roles remain explicit in the per-task rows. There are 190 source nodes and 172 Python sources. The task split is:

- **63 tasks** reach guarded Python entries, **50 unique entry scripts**. Ordinary in-process imports inherit that scope. The five Codex tasks share runner/src/run.py's real job_guard; its local disabled/error receipts are not a synced business publisher.
- **Two native-only tasks** have explicit named-sink integration: Site Check and AI Agents. LeadTime Recipient Switch also has a native plan within its Python-reaching chain, so it is not double-counted here.
- **Historical legacy local-parts candidate** at the08:51 checkpoint (closed by the subsequent integration below): `C:/Users/Tom Mitchell/Apple/MobileSync/split-texts.ps1`, reached through the existing split-texts-hidden.vbs action. It writes unsynced texts-parts outside C:/OmniAgent and has old Remove-Item/self-upgrade/request consumers. It was not run/repointed at that earlier checkpoint. The later targeted move and guarded repoint are documented below; it is not a current open candidate.

The extra non-Omni resume task has a fixed-log/TMP native plan, separately counted. Every task/entry/helper/child-callsite is listed in `writer-coverage-final66.json` and the full `all-writer-coverage.json`.

Closed in this checkpoint, with current before/after hashes and code-only backups in `guard-final-install.json`:

- `C:/OmniAgent/dispatch/run_task30.py` and matching `C:/AI/round30-dispatch/tools/dispatch30/run_task30.py`: explicit tested bootstrap only; original task args/status/body retained. Imported engine/host modules inherit; existing final Graph publication destination checks and normal-volume accounting remain. Include this source-only hook in the coordinator's R30 follow-up PR.
- `C:/AI/run-agents.ps1`: exact queue/status/file/log destinations preflighted; original UTF8 serialization/final paths kept. Adjacent temp/backup files are now local; child exit code preserved after accounting. External agent command behavior is still not globally protected.
- `C:/OmniAgent/resume-round10-revf-0330.ps1`: fixed local log preflight and local child TMP; arbitrary resumed-agent operations are still outside the named-sink guarantee.
- Managed synced nightly_todo.py remains explicitly hooked. Parking/pc24/raw_state code was not changed by this coverage checkpoint.

Concrete remaining boundaries, **allWritersProtected=false**:

- Historical phone gap: subsequently closed by the exact integration below, with no remaining unguarded known phone writer.
- Arbitrary native/model-generated commands launched by run-agents or the resumed Codex session are not an OS sandbox. Their fixed launcher sinks are now integrated; the broader claim is deliberately false.
- R30 native Codex writes declared local sandbox artifacts; host validates/publishes exact outputs. A Python parent hook does not instrument native child internals.
- Runner Graph child is GET-only/private stdout plus existing auth-cache maintenance. Ordinary auth/import helpers and stdin/stdout leadtime-model27.cjs do not need recursive bootstraps. Native SQLite reads use mode=ro; R30's writable DB is fixed by current config to C:/OmniAgent/dispatch/round30-state, outside sync. Unrelated native writes beyond reviewed sinks remain a scope limit.

No unguarded Python task entry and no unresolved **known synced named sink** remains in the reviewed 66. This statement is narrower than global protection of every future executable. New metadata heartbeat helpers write only fixed runner-local state/spool. The archive-maintenance watcher subsequently completed its02:00 attempt blocked and registered the explicitly approved one-time logon fallback; see the current67-task delta below.

Policy: normal **>500 new files or >200,000,000 decimal bytes is LOG ONLY**. Raw/cache/backup destinations/copies into sync are refused before creation; local job temp/backup redirection preserves final feed paths and bytes.

Validation: **14 shared guard + 10 bootstrap + 5 existing native adapter + 6 actual-launcher-function checks PASS**. All **172** discovered Python sources compile without importing/executing jobs; the old paymix.py invalid-escape SyntaxWarning is nonfatal and unrelated. Native prepared sources parse. Synthetic checks cover exact bytes/schema, zero import effects, args/SystemExit, child exit 7 preservation, local explicit-dir tempfile+atomic replacement, raw refusal, 501 normal files and simulated decimal-byte LOG ONLY. No business job/task/auth operation ran for these tests.

Actual-volume evidence is separated in `writer-normal-run-observation.json`: **0 attributed nonfixture normal threshold trips** in the inspected log, 634 nonfixture scope finishes across 18 distinct labels. A finally-block scope finish is not task exit-0 proof, not every scheduled job ran in this observation window, and independent process run IDs are not summed. Reported photo374/~117MB is below both limits. Chat2641/~90MB could exceed 500 only if one initial full export; no such attributed trip is claimed. A 72-hour ledger is not one run.

No task definition/schedule, credential, business data or normal-job invocation changed in this coverage checkpoint. Main owns RAW27-FIX.md/report generator; this file and the machine JSON supply its refreshed evidence.

## Current67-task delta after the02:00 window

`C:/OmniAgent/raw27-fix/writer-coverage-archive67-delta.json` adds **Omni Archive Relocation Addon4 Once** to the historical66-task inventory. Its entrypoint is `C:/OmniAgent/local/mail-archive28/archive_fallback28.py`, exact source counterpart `tools/pc28/archive_fallback28.py`, SHA256 `579df6255ae08e6068edc9858d255eea2ab520980e564edfde77d4cac6eef25b`. This is an explicit native exact-pair maintenance guard, not a claim that the shared Python hook intercepts native MoveFileEx. Seventeen synthetic tests pass; current actual window attempt made zero PST moves/hashes.

Guard coverage includes both fixed PST pairs, fresh client/Restart Manager/exclusive-open checks, unknown-sync fail-closed behavior, same-volume protected-handle pre/post SHA and identity, no overwrite/copy/delete fallback, complete original bindings across both Classic and New profiles, supported exact-service repoint/readback and unsafe-reopen suppression. Logon fallback is Interactive/Limited, no hard termination, manual Run allowed, one attempt then disables itself. It was registered after failed safety checks and has not run. Task XML/readback and all per-file failures are in `docs/archive28-addon4.md` and its linked local receipts. This authorized new task is separate from the earlier statement that the66-task integration checkpoint changed no task definitions.

**Current count67, allWritersProtected=false.** The arbitrary native/agent boundaries remain. The legacy phone gap was subsequently closed as documented below; adding controlled integrations does not turn the global sandbox claim true. Main owns registration of67 task sources + the independent observer =68; no unenrolled archive heartbeat was sent.

Fresh current reconciliation (`writer-coverage-current67.json`, 2026-12-17T10:24:54Z): all-folder read-only Task Scheduler snapshot contains exactly the original66 task keys plus the Archive fallback, no missing/unexpected task keys and no metadata errors. All67 source IDs are enrolled; the only additional68th ID is the independent observer. Classification remains63 guarded-Python tasks +2 native named-sink tasks +1 legacy outside-C phone candidate +1 explicit native archive-maintenance task. Source-entry details come from the original per-task graph plus the exact archive delta; this metadata reconciliation does not pretend to rescan every helper or prove every job ran. `allWritersProtected=false` remains deliberate.

## Concrete phone gap closed after the67-task reconciliation

See [pc28-legacy-phone.md](pc28-legacy-phone.md) and `C:/OmniAgent/raw27-fix/legacy-phone28/install.json`. Actual five-file working move COMPLETE:1,164,243,247 bytes, each pre/postSHA and identity verified. Guarded producer and exact live reader repoint installed, old request compatibility read-only/acknowledged locally, no deletes/self-upgrade/task changes. Fifteen synthetic/native-wrapper tests pass; no live split or other business job was run. Task XML SHA before/after identical.

Current reviewed classification is **64 guarded-Python task chains +2 native named-sink tasks +1 explicit archive-maintenance task=67**, no remaining concrete legacy phone candidate. `writer-coverage-current67.json` carries the installed hashes/receipt reference. Historical66-source graph/counts remain historical. **allWritersProtected=false** denotes arbitrary external/native/model-generated command scope limits and old in-flight runtime coverage that source-file updates cannot establish, not the closed phone writer. No claim that every normal job has executed successfully is added.

Deployed entrypoint coverage versus live old processes: Bid PM launcher43424/worker39800 started2026-12-16T05:17Z, before the later entrypoint/source changes. Their guard loading is unverified; current guard files cannot retrofit an existing Python interpreter. Current native wait confirms COM on Outlook. No kill, task End or runtime injection was performed/authorized by the read-only diagnosis, so no all-running-process protection claim is made. This is a concrete live-instance limitation with source/process-time evidence, separate from the closed phone path. See [pc28-bid-pm-diagnosis.md](pc28-bid-pm-diagnosis.md).

Remote-source continuity follow-up: [pc28-source-mirror.md](pc28-source-mirror.md) proves the managed phone reader already equals selected-site SharePoint bytes (no PUT needed), and now records the authorized nine-CODE-source reconciliation. All21 remote/installed/local-source hashes match; actual server mtimes prevent identical-code self-restart. Old snapshots remain preserved; no business writer was run.

Final remote continuity closure: nine code-only CAS PUTs/readbacks completed; all21 remote updater members independently match installed and local source bytes. Reader unchanged/no PUT. Before/after real server mtime/SHA, quiescence, credential-shape scan and nine MIRROR-LOG rows are in `mirror/reconciliation-final.json` and `mirror/reconcile-nine28/journal.json`. This closes the concrete stale-source gap while retaining the unrelated old in-flight Bid PM and arbitrary-native scope limits.
