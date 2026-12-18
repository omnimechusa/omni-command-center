# Addon4 archive fallback checkpoint

The 2026-12-17 **02:00:05 to 02:00:16 PST** window attempt finished **BLOCKED**, with both PSTs untouched. `window-attempt.json` records each exact file failure; `addon4-window-result.json` confirms original files present and canonical destinations absent, without content hashing. The approved **Omni Archive Relocation Addon4 Once** interactive least-privilege logon task is registered and was not started. Classic attach still returned MK_E_UNAVAILABLE, so empty Outbox/nothing-sending proof failed. OUTLOOK + SearchProtocolHost still hold both files; Personal additionally has olkexthost. New Outlook was not closed, OneDrive/indexing not paused, and no process was killed. All four original profile bindings/names remain unchanged.

Installed/source archive worker SHA256 `579df6255ae08e6068edc9858d255eea2ab520980e564edfde77d4cac6eef25b`; **17/17 nonlive tests PASS**. One-time fallback remains pending; completion is not claimed. Its logon trigger does not guarantee execution before automatic Outlook/OneDrive startup.

Canonical exact mapping, retaining both filenames:

| Source under `C:/Users/Tom Mitchell/OneDrive - Omni Mechanical Inc/` | Destination |
|---|---|
| `Documents/Outlook Files/archive.pst` | `C:/OmniAgent/local/mail-archives/outlook-files/archive.pst` |
| `Documents - OMNI-HR/Tom Personal/archive.pst` | `C:/OmniAgent/local/mail-archives/omni-hr-tom-personal/archive.pst` |

Immediate route A was freshly evaluated and blocked per file (`addon4-helper-ready.json`). Outlook Files has OUTLOOK PID53752 and SearchProtocolHost PID36024; Personal additionally has olkexthost PID8052. Both reject exclusive read-open and show Sync pending; global OneDrive pause remains unknown, not inferred from process existence. Parent evidence: OUTLOOK/olkexthost were launched by svchost, olk by explorer, SearchProtocolHost by SearchIndexer. All relevant processes/probe are native x64, same session 1 and medium integrity RID8192. No bitness/elevation/session mismatch was demonstrated. Classic OUTLOOK has no main window.

Current independent investigations are preserved, not collapsed into the old COM error:

1. `holders-20261217T080040Z.json` and newer holders receipts: actual Restart Manager holder names plus zero-byte exclusive-read failure.
2. `stores-active-20261217T080202Z.json`: existing-app attach returns MK_E_UNAVAILABLE; `stores-rot-20261217T080203Z.json`: no existing Outlook ROT object. No new Outlook instance was launched.
3. `profile-pst-metadata-readonly.json` and `extended-mapi-readonly.json`: restricted PST-path/display-name/service-ID queries found **both files in both profiles** (`Outlook` and `NewOutlook-ProfileForPstFiles-Iter1`), original display name **Archives** in all four actual MAPI sections. The default provider-section open first denied access; the documented read-only MAPI_FORCE_ACCESS flag resolved it without MAPI_MODIFY, provider logon or profile changes. Initial Python IID-conversion probe errors were implementation corrections, not counted as independent safety repairs.

The existing `Move-Archives.ps1` plan now shows the same canonical folders. Its old Apply route is explicitly superseded so it cannot move files while leaving only one AutoArchive preference repointed. Its before-code copy is local; no source PST copy was made.

At the allowed window, the installed helper evaluates distinct operational strategies:

- **A:** repeat current holder/exclusive-open checks; an offline configured binding is repointed, not confused with an active holder. No inferred not-attached status from a failed COM lookup.
- **B:** existing Classic attachment only, all sending-account Outboxes empty on two observations, and actual nothing-sending proof (existing offline state, or read-only MAPI transport status with no outbound-active/flush/failure). No Work Offline toggle, Send/Receive call, GUI forcing or kill. Recheck 02:00-04:00 immediately before `Quit()`. Wait for graceful exit only. If this helper actually closed Classic, restore it unless a moved/unrepointed archive makes reopening unsafe; that condition is logged.
- **C:** inspect actual other holders. Never stop/pause New Outlook or its extension host mid-send. Native Windows Search pause is attempted only if it supports Pause and is the only useful remaining class of holder, with Resume in finally. Current WSearch reports CanPauseAndContinue=false, so Stop-Service/kill/unsupported OneDrive switches are not silently substituted. Failed checks are recorded separately for each source.
- **D:** only after A/B/C outcomes still leave files incomplete, register `Omni Archive Relocation Addon4 Once`: current-user InteractiveToken, least privilege, no password, no start now, no existing task/schedule edits. On the next logon the worker requires clients absent before doing any move and rechecks before/after hashing. If clients already started, it refuses safely rather than claiming startup order was guaranteed. The one attempt disables only this task afterward; blocked/incomplete relocation exits failure, never false DONE. This subsequently created task is separately inventoried: 67 actual tasks plus the observer, 68 sources. The older 66-task checkpoint is retained as historical evidence.

Every actual move uses the exact fixed pair, rejects unsupported links/junctions/nonresident files/overwrite/cross-volume fallback, and holds a read+delete handle denying other data readers/writers. Stream SHA256 is recorded before a same-volume literal native rename and verified again afterward through the same protected file identity; source-absent/target-present/file-ID/byte checks must agree. There is no whole-source backup, recursive copy, merge, cleanup delete or automatic rollback. The user's authorized robocopy /MOV alternative is not needed by this same-volume implementation.

Fresh profile-path/name/service checks run before hashing and again before renaming. A fresh Restart Manager query immediately before rename must show no holder except this worker's own protected lease. The journal backs up only the four whitelisted original path/name/service bindings. After verified bytes, supported MAPI ConfigureMsgService repoints only the matched existing service in each profile, preserves the actual original display name, and reads path/name back. After repoint, fresh whitelisted enumeration must find zero old-source bindings and the exact complete destination binding set across both profiles. Only an exact existing ArchiveFile preference is additionally changed. A failed/uncertain move or repoint is preserved in its journal and blocks unsafe reopening; it is not reported complete or repaired by an overwrite. New Outlook is not programmatically closed. First-open application verification remains separate from profile-property verification.

Evidence/results: `window-attempt.json` (A/B/C + fallback), `move-1.json`, `move-2.json` (pre/post SHA and repoint), `logon-attempt.json`, `helper-error.json`, local stdout/stderr. `window-control.json` with cancel:true gracefully cancels a waiting helper before actions; it does not close Outlook. The waiting helper was refreshed through that cancellation path, completed its window attempt at 02:00:16 PST, and exited. It is not still running or waiting.

API references: [PST path property](https://learn.microsoft.com/en-us/office/client-developer/outlook/mapi/pidtagpstpath-canonical-property), [read-only provider-section access](https://learn.microsoft.com/en-us/office/client-developer/outlook/mapi/imsgserviceadmin-openprofilesection), [profile administration without provider logon](https://learn.microsoft.com/en-us/office/client-developer/outlook/mapi/imsgserviceadminiunknown), [existing service configuration](https://learn.microsoft.com/en-us/office/client-developer/outlook/mapi/imsgserviceadmin-configuremsgservice), [actual transport status flags](https://learn.microsoft.com/en-us/office/client-developer/outlook/mapi/pidtagstatuscode-canonical-property).

PST sync gate remains fail-closed under the original restriction: OneDrive process presence plus unknown pause state is unsafe, not proof of paused sync. The helper does not pause OneDrive. Before rename it also requires current process-state evidence. Historical helper PID98368 failed on BOM-prefixed control JSON before actions; the parser now accepts UTF-8-sig and the replacement watcher finished with empty stderr. Historical error evidence is retained.

Post-window read-only verification: `post-window-profile-verification.json` confirms both original sections per file (four total) still point to the exact original paths, all display names Archives. `logon-task-registration-readback.json` verifies Ready/Interactive/Limited, LastResult267011 (never run), no hard termination. New task coverage is separately recorded in `C:/OmniAgent/raw27-fix/writer-coverage-archive67-delta.json`; the prior66 audit is historical, not silently overwritten. Heartbeat enrollment delta is `C:/OmniAgent/runner/evidence28/heartbeat28/observer/archive-task-delta/`: current67 tasks plus one observer, total68 sources.


## Later read-only revisit: 06:29 PST, December 17

Receipt: `C:/OmniAgent/local/mail-archive28/revisit-final28/disposition.json`. The complete earlier 02:00 evidence remains intact; `root-report-source.json` now adds this result under `laterReadOnlyRevisit`.

Both original files remain and both canonical destinations are absent. Outlook Files remains held by **OUTLOOK 53752** and **SearchProtocolHost 36024**. Personal remains held by **olkexthost 8052**, **OUTLOOK 53752**, and **SearchProtocolHost 36024**. Restart Manager succeeded; zero-byte exclusive read-open failed for each. Shell metadata still says **Sync pending**; global pause/active-transfer state remains unknown, not inferred from a live process.

Fresh read-only MAPI property queries confirm all **four** original Classic/New profile path bindings and **Archives** display names. No provider logon, Outbox/message access, profile mutation, content hash, move, client close, index/sync pause, or task invocation occurred. This is outside the authorized 02:00–04:00 Classic-close window. The fallback task remains **Ready**, result **267011 (never run)**, Interactive/Limited, StartWhenAvailable, without hard termination. Its earlier safe manual/logon instructions below remain applicable; no new settings or schedule changes were made.

The per-file later disposition is **REMAINS_IN_PLACE_LOCKED_SAFETY_GATES_FAILED**, with pre/post hashes still null because hashing/movement is not safe. The holder probe's old plugin-priority label is obsolete context, explicitly ignored in this later receipt; it is not the reason for retaining the files.

## Root report source: actual 02:00 attempt

Machine-readable complete source: `C:/OmniAgent/local/mail-archive28/root-report-source.json`. It contains exact canonical source/destination paths, per-file A/B/C evidence, after-Classic recheck, all four fresh MAPI bindings, XML verification and null pre/post hashes. PST hashes are **unavailable because safety gates prevented hashing**, not because a new hash attempt failed.

| File | Route A: actual failed gates at 02:00 |
|---|---|
| `Documents/Outlook Files/archive.pst` | Restart Manager: OUTLOOK PID53752 and SearchProtocolHost PID36024; exclusive read-open rejected; Outlook/New clients remain; OneDrive present with unverified global pause. |
| `Documents - OMNI-HR/Tom Personal/archive.pst` | Restart Manager: olkexthost PID8052, OUTLOOK PID53752 and SearchProtocolHost PID36024; exclusive read-open rejected; Outlook/New clients remain; OneDrive present with unverified global pause. |

**A:** Queried actual holders, attempted zero-byte exclusive read-open, checked clients/sync. No content read/hash/move. Both source files remain; both canonical targets are absent.

**B:** At02:00:09 attempted existing Classic GetActiveObject. It returned MK_E_UNAVAILABLE (-2147221021), so Outbox counts and nothing-sending state were unavailable, not proved nonempty. No Quit call was made. New Outlook was not closed; Classic evidence cannot prove New Outlook's own sending safety.

**C:** Requeried actual holders and assessed whether supported indexing pause could safely help. Outlook/New holders still remained, so no pause was attempted. Earlier service metadata independently showed Windows Search CanPauseAndContinue=false; no Stop-Service/process kill was substituted. No OneDrive pause operation was performed.

**D:** Registered the approved single logon fallback after these outcomes. XML: `logon-task.readback.xml`; raw-node/effective property verification: `logon-task-xml-verification.json`. LogonTrigger, InteractiveToken, effective RunLevel0/limited, StartWhenAvailable=true, AllowHardTerminate=false, ExecutionTimeLimit=PT0S, IgnoreNew, effective AllowDemandStart=true and TriggerEnabled=true. Some XML default properties are omitted; the effective values above were independently read from the existing task COM definition. Task Ready, last result267011/never run. It has not been started manually. No existing task definition/Startup setting was changed.

Separate context checks were read-only: matching64-bit/session/integrity excluded those mismatch hypotheses; ROT enumeration found no existing Outlook object; read-only extended MAPI established both archives in both profiles. These are distinct investigations, not a claim that repeated identical COM failures were three repairs. Post-window read-only MAPI verified all four original paths and Archives display names unchanged.

## Minimal supported morning attempt

1. Save work. Personally verify **both Classic and New Outlook** have empty Outboxes and nothing sending, then close both normally. Do not terminate processes. If a client cannot close normally or sending is uncertain, leave the PSTs in place.
2. Pause OneDrive through its supported tray menu. **Current helper caveat:** it cannot verify the global paused state and therefore still refuses a running OneDrive process. For this unchanged helper's supported path, also use OneDrive's normal **Quit OneDrive** command after pausing. This changes no Startup setting and is not a kill. If OneDrive remains running or a holder remains, the helper refuses safely. Indexing may also retain a holder; no unsupported stop is authorized.
3. Before reopening either Outlook, manually run the existing **Omni Archive Relocation Addon4 Once** task once in Task Scheduler, or use `Start-ScheduledTask -TaskPath '\' -TaskName 'Omni Archive Relocation Addon4 Once'`. Manual start is allowed by the actual task and helper. This route does not call Classic Quit and may run outside 02:00-04:00. Do not run the superseded Move-Archives.ps1 Apply route.
4. Check `logon-attempt.json`: require allArchivesComplete=true and both `move-1.json`/`move-2.json` phase=complete, equal pre/post SHA256, exact canonical targets, both profiles repointed with original Archives names and no old-source path bindings. A failure means stop and retain files/journal, not copy/delete/overwrite or repeated blind runs. The one attempt disables only this fallback task afterward. If it is already disabled or has a previous attempt receipt, inspect that result rather than blindly re-enabling or rewriting the task.
5. After complete receipts, reopen the previously used clients and verify their Archives stores, then launch/resume OneDrive normally. Application-first-open verification is separate from property/hash proof.

Alternative: sign out/sign in without launching Outlook, allowing the same one-time logon task to attempt first. **No guarantee** it outruns automatic Outlook/New Outlook/OneDrive Startup; if they start first the task refuses. No new Startup ordering/settings changes were made or proposed as proof.

Heartbeat inventory after task creation: **67 actual tasks + independent observer = 68 sources**. Main reports stage4 deployed/warm200 and the earlier 67-source registration (66 tasks + observer) complete. Main owns the next merge/registration/manual sender, using `--observer --metadata C:/OmniAgent/runner/evidence28/heartbeat28/observer/archive-task-delta`. That directory's `HUB_SOURCE_DEFINITIONS.delta.json` contains only the added archive definition; main combines it with the full observer definitions into `HUB_SOURCE_DEFINITIONS.merge.json` and verifies68 before registering. `HUB_MACHINE_SOURCES.merge.json` and `heartbeat28-config.stage.prepared.json` already contain the identical68 IDs. No unenrolled archive source was sent by this worker; current manual68-source delivery/readback is not yet claimed.

## Exact profile binding coverage

Fresh post-window read-only verification found the following original sections; each currently retains display name **Archives** and its original source path. Both bindings for a file must be repointed/verified after its future move; default Classic Namespace alone is insufficient.

| Source | Profile | Section UID |
|---|---|---|
| Outlook Files | `Outlook` | `115f6b2093be374a99fc3f5fa066f76a` |
| Outlook Files | `NewOutlook-ProfileForPstFiles-Iter1` | `9ebc949a0635bc4e881a4ff3192abc50` |
| Personal | `Outlook` | `95bfd9fc3f57eb42aa5c68379d86ba61` |
| Personal | `NewOutlook-ProfileForPstFiles-Iter1` | `031e6c3ae276cd49bcfbd1c83819647e` |

These are PST path/display-name/service-identity metadata only. No credential values, profile blobs, provider logon, new profile or source PST copies were used. Supported ConfigureMsgService future writes remain limited to these exact original services; a failed repoint leaves the move journal incomplete and blocks unsafe reopening.
