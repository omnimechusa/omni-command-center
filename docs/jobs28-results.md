# R28 jobs migration results (implementation and verification)


## Current live proof: two real published cloud candidates match the active PC producer

Both actual cloud runs returned HTTP 200, persisted native candidate/reference/full-diff artifacts, passed Blob readback, and were independently downloaded through the newly authorized normal admin Blob reader with every SHA256 checked. Actual candidate values were compared against the real **Omni Maintenance Pull** producer file, not the disabled standalone Service Jobs Index task and not a recomputed fixture.

| Cloud operation | Actual candidate updatedAt UTC | Candidate SHA256 | PC source | Raw differences | Business differences / array order |
| --- | --- | --- | --- | --- | --- |
| 0c1f43ed-eba1-4f03-8533-6da0582b2ef6 | 2026-12-17T03:09:14.084Z | 91fedb7d1f402988d8d01cf66dfdf7bcd472d4e0f755168a93376456c409821f | Active producer 03:05:36.676913Z | 1: $.updatedAt | 0; 690 jobs + 1020 reports, original order identical |
| jobsworker-service-shadow-20261217-2 | 2026-12-17T03:23:38.354Z | 5c86f176aac0416c720f3f05eae2d0ae9f2e9bd4698f7a6d7b5919e3f09e9a55 | Independent unchanged PC API/data execution 03:27:05.155675Z | 1: $.updatedAt | 0; 690 jobs + 1020 reports, original order identical |

First manifest: jobs-runs/service-index/210cb4b5ca5534a7502329aa39033df2168285d30ddc80ef8e0b808420452f1f/manifest.json. Second manifest: jobs-runs/service-index/ded65f2f3dda00738ee5f710aea9bcbc3626d79303997473eff8228d50675d0b/manifest.json. These are distinct actual cloud executions/publications, not an HTTP replay counted twice. A replay of the second operation was used only to save its completed receipt, not to claim another run.

Private exact PC snapshot retained at C:/OmniAgent/runner/evidence28/live-hub/pc-service-index-d9b4d10743edf1b79b4149a5b82fc3b54070cc45f157db829c763d693332cf86.private.json; SHA256 d9b4d10743edf1b79b4149a5b82fc3b54070cc45f157db829c763d693332cf86, 657368 bytes. Producer scripts and the normal output were not modified. Second actual receipt saved at C:/OmniAgent/runner/evidence28/live-hub/service-index-jobsworker-service-shadow-20261217-2.private.json. It retains every server-reported failed legacy-cloud comparison.

**Critical distinction:** the server's default SharePoint baseline is stale at 2026-12-16T16:15:33.341386Z, 688 jobs/1018 reports. Both stored comparisons to that stale file correctly remain false (11140 business positional diffs). Downloaded native candidates contain the two real newer jobs and reports and changed visit facts that match the active PC producer; nothing was removed, reordered, filled or excluded to manufacture a match. The only separated metadata is actual exporter updatedAt, retained in the raw diff. This proves current producer compatibility, not SharePoint transport recovery. The UI's old file/sync boundary remains an independent open problem until main publishes through the approved Hub production path after its acceptance gates.

No automatic cutover is enabled. The first compares to the real scheduled Maintenance producer output at 03:05:36.676913Z; the second is additionally verified against an independent actual API-only execution of the unchanged PC pipeline at 03:27:05.155675Z. The independent execution made complete real GET catalog reads and nine successful technician detail reads, wrote only private proof and is explicitly NOT a scheduled PC task run. No task disable is justified by calling it a second scheduled run. Main retains the stage-to-production decision and requires two subsequent production matches before disabling any specific legacy writer; the multi-output Maintenance task itself must remain while other outputs/browser steps still depend on it.


## CORE HANDOFF NOW: owner-only manual cloud shadow proof

**Current core hook is compatible now:** runtime calls `invoker({job:'service-index',operationId})` after authenticating the owner, enforcing cfg.manualJobs, and persisting its actor-bound prepared audit. The worker overload verifies that exact unique prepared owner audit (digest, who, actor, path, status) through persistence.operation; it never accepts an actor from JSON. It uses `manual-<operationId>` as deterministic occurrence. No core edit is required for this overload. Main may deploy and POST `{job:'service-index',operationId:'r28-cloud-shadow-1'}` / a second distinct operationId now with real owner JWT and HUB_MANUAL_JOB_IDS=['service-index']; timers remain off.

`hub/src/jobs/index.js` now exports **createJobInvoker(cfg, runtime)**. No timer/production enablement is needed. It returns callable `invoke('service-index', occurrence, {profile, operationId})` and **invoke.action(profile, input)**. Core can construct it from `{persistence, store}` and inject the callback into the existing actions route:

```js
const jobInvoke = createJobInvoker(cfg, {persistence, store});
// In authenticated POST /v1/actions/job-run only:
return jobInvoke.action(profile, input);
// input = {jobId:'service-index', occurrence:'r28-cloud-shadow-1', operationId:'unique-id'}
```

Jason/core owns actions/app/runtime/index edits and deployment; this worker did not edit them. Hook must pass its authenticated resolved profile, never profile/actor from request JSON. Invoker repeats isOwner, staging-only, exact single job allowlist, bounded occurrence/operationId and strict envelope checks. Every accepted request is reserved/audited by actual actor through runtime.persistence before API work. Timers remain disabled. Unknown jobs, arbitrary API paths, output paths, caller-supplied code/config/actors and production mode are refused.

Actual runtime managed-identity SecretClient + BuildOps adapter, paged APIs, **actual PC dispatch19 technician enrichment**, shared Scorecard CSV and the full Blob lease/checkpoint/publisher path are used. Each candidate and its real current PC reference plus full all-fields diff are durably published into shadow storage and read back/hash-verified. Result returns manifestKey, per-output blobKey/path/hash, readBackVerified, persisted health, exactMatch and businessFieldsMatch, raw diff counts/first 40 paths and the full diff artifact reference. Raw updatedAt differences are preserved: businessFieldsMatch separates exporter updatedAt only and is NOT exactMatch. PC file before/after hashes must be stable for a valid matched comparison. The candidate keeps its truthful current timestamp.

**Current live preflight/proof:** staging advertises the service-index manual hook and two distinct real-owner executions have published and passed artifact readback, as recorded above. Earlier capability/403 checks below are historical observations, superseded by those verified publications and the authorized container-scoped Blob reader. No cutover is automatic; main owns stage/production activation and the subsequent two production comparisons.


Scope: hub/src/jobs/**, hub/tests/jobs*, tools/pc28 API migration utility, this document. No PC source, task, procedure, jobsite, credential, infrastructure or business record mutated. Core/infrastructure is owned by main. Hub flags/cutover remain off. No sends.

## Actual API checks (2026-12-17 UTC)

Normal C:/OmniAgent/common/bo.py GET helper: jobs 200 (690 records), visits 200 (1129); projects 200; purchase-orders 200; customers/properties/quotes/assets 200; **opportunities 200**. Therefore projects, PO and CRM opportunities must NOT be described as categorically private/browser-only. Further per-field suitability and completeness proof is still required. /v1/crm and /v1/crm/opportunities were 404; the correct tested CRM catalog is /v1/opportunities.

Photo investigation: /v1/attachments, /v1/photos, /v1/job-attachments, /v1/visit-attachments, /v1/jobs/{id}/attachments, /v1/jobs/{id}/photos and /v1/visits/{id}/attachments returned 404; jobs include=attachments/allAttachments and expand=allAttachments returned 400. visits/{id}?include=attachments returned 200 but no attachment field was returned: HTTP success is not attachment proof. Swagger candidate returned 403; openapi.json 404. No proven public attachment route yet; do not disable the existing photo writer. Developer documentation is invite-gated; public marketing statements do not prove a particular attachment endpoint. [BuildOps Dev Center](https://developer.buildops.com/), [BuildOps integration description](https://trust.buildops.com/faq?s=0r8u58aq95kunqgehawi).

## Service-index actual source comparisons

Ported the exact existing C:/OmniAgent/service/jobs-index.py build schema (null fields, department classification, America/Los_Angeles dates, report IDs/text, field ordering and paths) to service-index.mjs. No inferred visit alias was added to this legacy output. Each independent actual API snapshot was passed to both the Python legacy builder and Node Hub builder with the same comparison timestamp. No live outputs were written.

| Comparison | UTC checked | Jobs / visits / reports | Python projection SHA256 | Hub projection SHA256 | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-17T02:15:11.041150Z | 690 / 1129 / 1020 | 91f3592e090bc6b23a154eab3667197d1550733150b859c81eaaa32bd3bda596 | 91f3592e090bc6b23a154eab3667197d1550733150b859c81eaaa32bd3bda596 | exact JSON value match |
| 2 | 2026-12-17T02:15:23.954956Z | 690 / 1129 / 1020 | f0c17298e5eaa91d8d9c0d8a8eff95d036446e47ead56f4c6ac0da47d2c5a410 | f0c17298e5eaa91d8d9c0d8a8eff95d036446e47ead56f4c6ac0da47d2c5a410 | exact JSON value match |

Legacy source SHA256 6cdef7efb9ccea3bfa9ccb40b50b1515a8b2ab589e60027a4acf3524aa67d09d. Hashes use canonical JSON sorted keys, ASCII escapes, compact separators. Run timestamps differ intentionally. **These are two real-source projection comparisons, not two successful published Hub runs matched against independently scheduled PC outputs. Cutover is NOT authorized by these comparisons.**

## Integration contract for main

Jobs are ESM modules with no automatic Azure registration. createRunner needs distributed lease.runExclusive(key, callback), durable state.get/put, health.record and publisher.stage. stage receives {job, occurrence, runKey, outputs:[{path,data:Buffer,sha256}]}; it MUST write isolated staging artifacts, not production. runKey is a deterministic idempotency key. Scheduled occurrence must come from scheduled timer occurrence, not Date.now on retries. Service-index output is Open Construction Projects/Claude outputs/boards/service/jobs-index.json. Explicit schedule/registration is added in the jobs tree; main owns importing it.

external-readers.mjs consumes SecretClient/config via managed identity in runtime only. Secret names are the user-provided names; no values copied out. BuildOps auth POST is isolated from public GETs. QBO uses a distributed qbo-token-refresh lease, persists rotated token ONLY to Key Vault before accounting GETs, and defaults blocked until main explicitly coordinates overlap with the still-running PC process (which does not share the Hub lock). No QBO refresh was run locally. Never invoke PC qbolive.snapshot: it mutates PC .env.



## Actual legacy photo recovery proof

No new parallel photo process was launched. The preflight found existing parent/child photo_pull.py processes started at 18:20:02 PT despite the scheduler task displaying Ready, and refused the requested duplicate launch. That existing scheduled run subsequently ended normally. No process was stopped, task definition changed, PC source edited or credentials changed. This worker read back the resulting files; it did not initiate any send. Existing source provenance patch remains intact.

- Normal daily folder: Marketing/Social Media/BuildOps Photos/2026-12-16/.
- Manifest pulledAt: 2026-12-17T02:26:04.057544Z; 374 photos, all newThisRun; 132 field-report, 242 service; 10 contact sheets; problems=[] (0).
- All 374 manifest image paths exist and all 374 JPEGs decode; missing=0, invalid=0. LastGood state advanced from 2026-12-12T02:20:02Z to 2026-12-17T02:20:03Z. The legacy lastOk stamp is run-start time, not completion time; manifest time supplies the later actual assembly time.
- Manifest SHA256: dec5057fd973b6b6d2d136fb340772a510a608fb9c98613425c0e732d6469240. One actual decoded image SHA256: 7e3cf70686e40bf7126267bad1c6a06a3a4ef79307c8ffefd1e07bc94ac9c79d. Private job/filename/attachment values are omitted here.
- Explicit visit_id/visitId rows: **0**. Therefore one-visit actual photo attribution remains unproven; job/day/report source galleries are preserved. This is successful normal legacy photo recovery, NOT an API-only photo migration match.
- Additional requested candidates /v1/job-reports, /v1/job-reports/attachments and /v1/reports returned 404. No returned attachment links were found in the tested public job/visit responses. A 200 without attachment fields was not counted as success.

## Implemented modules

- service-index.mjs: exact legacy builder port; contracts.mjs validates the legacy envelope/row keys with no new schema fields. catalogs.mjs refuses incomplete, duplicate or unstable paging; no silent truncation. Shared Scorecard CSV is read from Open Construction Projects/Claude outputs/boards/finance/scorecard/jobs.csv using the selected-site Graph adapter.
- external-readers.mjs: runtime managed-identity SecretClient factory using main cfg.keyVaultUrl; existing exact KV secret names only; constrained BuildOps GET and separate auth POST; QBO refresh under a distributed qbo-token-refresh lease, rotated token saved only to Key Vault before any accounting GET. No file/PC credential store code and no accounting write surface. QBO refresh defaults blocked until main explicitly coordinates PC overlap; Hub lease alone does not lock the still-running PC.
- qbo.mjs: legacy AR/AP aging, invoice-only buckets, unapplied payments/credits, book cash vs payments-to-deposit, control accounts/retainage, MTD/YTD P&L, MTD/QTD/YTD class margin reconciliation and typed bank sidecar. Includes Python-compatible binary64 cents rounding rather than approximate Math.round. Actual QBO API run remains blocked on coordinated runtime execution; no local token refresh was performed.
- photos.mjs: exact daily/archive path/name helpers, explicit visit-only provenance, append/renumber manifest logic, near-duplicate hash logic with unsafe 64-bit JSON number refusal, and legacy media-index shape/text preservation. Actual service batch requires proven public attachment source and a byte-compatible Pillow image adapter; these are deliberately NOT falsely supplied. Real photo filenames, EXIF orientation, Pillow bilinear hash, JPEG85 optimize, sharpness, numbered contact sheets, thumbnail source mtime_ns and PC text content cannot be replaced with guessed equivalents. Construction attachment discovery remains unported because no public field-report attachment route was proven.
- runtime.mjs + azure-state.mjs: monitored occurrence idempotency, durable completed-run state, isolated artifact manifests, existing storage container reuse, distributed renewable Blob lease, three bounded retries/backoff, immutable staged bytes across retries, exact artifact/hash conflict checks, last-good retention and sanitized failure health. No alerts/sends are issued here; main owns the one-per-day Teams policy. Lease fencing guards are checked before staged/state writes. A failed heartbeat after durable success is retried separately rather than undoing good state.
- shifts.mjs: concrete complete-source fingerprint delta, stale/missing/incomplete fail-open has_work gates, and Pacific dayplan construction preserving existing days/months/month_day/shift order. Includes explicit job split metadata and the judgment-gate list. It does not infer new mail/list facts or claim full bid/closeout/employee syncing from metadata alone.
- wrapup.mjs + wrapup-style.json: full existing newsletter table/section renderer port (all board, grid, upcoming, action-list, readiness, needs, orders, permits, leads, notes, rubric and source sections), retaining LISTS markers and live/expired/old/future/moved task rules. Safe link generation has no signed URLs or unresolved placeholders. Score HTML is a separate required proven input before publication; no scores or narrative are fabricated. The live source acquisition/judgment and score renderer integration remain incomplete. Existing Claude remains responsible until actual matches.
- integration.mjs + index.js: createJobs and registerJobs(app,cfg,{persistence,shared,...}) handoff. Only isolated shadow mode is allowed; zero timers enabled by default. Main passes existing persistence.overlayBlobs and selected-site shared.read. Schedules and enabled IDs must be explicit; useMonitor=true/runOnStartup=false. Current timer candidates: service-index, qbo-finance, wrapup-mtw/thu/fri. No automatic photo or judgment gate timer is enabled without verified source mappings.

## Earlier verification checkpoint (superseded by current 33-test result below)

`node --test hub/tests/jobs*.test.js`: 19 passed (17 projection/runtime tests plus two Azure durable-stage/lease tests). Coverage includes exact key/null/time handling; catalog paging refusal; three retries with immutable stage bytes; durable duplicate suppression and lastGood; production-path allowlists; health failure; cutover rejection for mere fixture/projection runs; KV-only refresh persistence/GET ordering; refusal after KV persistence failure; no-credential-output API route restrictions; finance distinctions; legacy photo names/manifest ordering/precision; unproven photo source refusal; media text preservation; fail-open gates; Pacific dayplan; full legacy sections/markers/stale data; configured-only timer registration and CSV parsing.

`py tools/pc28/api_migration28.py --projection-checks`: legacy Python vs Node synthetic differential matches for QBO pure parsers and exact cents rounding; full wrapup table fixture byte-identical at 22,633 bytes; all-section/moved/old/future/expired fixture byte-identical at 31,173 bytes. Renderer source SHA256 37119755c3cd9e415667cd96a8177dec87f82f64b261a740a98c3da56b81d8bc. These are labeled synthetic fixtures, not live wrapup outputs or send acceptance. The two actual service source comparisons above are separate and remain un-published.

## Migration/shift proof ledger and blockers

| Job family | Existing execution retained | Code built | Actual published matching Hub runs | Blocker / next step |
| --- | --- | --- | --- | --- |
| Service jobs index | PC Maintenance Pull remains | Exact builder + GET adapters + staging timer | 0 (two independent actual-source projection comparisons pass) | Main wires/deploys monitored staging timer; compare two actual published runs against the real PC snapshots. |
| Projects / POs / opportunities | Existing PC writers remain | Constrained paged GET adapter | 0 | Field-level legacy output projections/parity still needed; API availability is confirmed, so browser-only blanket labels removed. |
| Photos/media | Existing PC + browser run retained and recovered | Legacy names/index/manifest helpers; source/codec gates | 0 | Proven public attachment endpoint + complete attachment coverage + exact Pillow-compatible media processing and PC text/mtime metadata. 374 real photos verified; no visit IDs. |
| QBO finances / quarterly financing data | Existing QBO PC task remains | Exact accounting GET projections + KV-only refresh adapter | 0 | Main coordinates still-running PC refresh and runtime KV lock, then executes/readbacks two staged snapshots. No send route added. |
| Wrapup mtw/thu/fri | Existing Claude/Power Automate timing and recipient unchanged | Full legacy table renderer; publication guard requires verified score/source inputs | 0 | Real data acquisition, narrative marked-slot mapping, existing score renderer integration and two actual complete output matches pending. |
| Bid refresh scan/due/alert; lucas-filing; closeout; tool-purchase | Existing PC/Claude retained | Source delta/gate primitives only; not claimed as complete migrations | 0 | Exact source/action schemas, restricted mailbox application policy where needed, judgment/approval boundaries and actual matches. No mail moves or sends attempted. |
| folder-manual-watch, fk delta, sop-sync, pe-drift | Existing routines retained | Exact file fingerprint/change detection | 0 | Main supplies complete selected-site source mappings and compares actual deltas. No procedures/project uploads changed by this worker. |
| Judgment gates (permit/bid/content/city/site/systems/pricer) | Existing stale/missing gate runs remain | Fail-open gate/dayplan builders | 0 | Per-job approved real input mappings and coverage proofs pending; metadata primitives alone do not establish no work. |

Before/after Claude minutes/day are not measured here and are not invented. No JOB LIST removal, procedure edit, PC source mutation, task disable or production cutover was performed. No new infrastructure, credential extraction, mailbox application permission, live BO/QBO write or jobsite change occurred. Main retains all cutover/flag/infrastructure ownership.

## Current-file contract checks and final integration note

Versioned draft-07 schemas live under hub/src/jobs/schemas/v1 (service-index, photo-manifest, fieldreports-media, qbo-live). AJV validates candidates before staging; schema metadata is not injected into v61 output payloads. Current real files validated successfully, with no private values logged:

| Contract | Current file SHA256 | Valid |
| --- | --- | --- |
| service-index | 57bb24a0ebfe6656fb426ce85c3c4caf927a6a6057ab208c33a70f574364f1f2 | yes |
| photo-manifest | dec5057fd973b6b6d2d136fb340772a510a608fb9c98613425c0e732d6469240 | yes |
| fieldreports-media | e1fc106c41c5d84e8554e599bfb3c8e3532947b44c813cc96dd79abc63114bba | yes |
| qbo-live | 44c04493249e1146caf0bf73fbb1562ee6814a226b110b6597d36ace924f788d | yes |

These are sequential current-file reads while PC jobs remain active, not an atomic business snapshot. --current-contracts rechecks without logging bodies or changing credentials. --projection-checks invokes only pure legacy functions, never PC QBO snapshot/auth. The API utility requires exactly one explicit mode; it never defaults to running a photo pull.

Main integration entry is hub/src/jobs/index.js: registerJobs(app,cfg,{persistence,shared:runtime.store,enabled,schedules,qboPCOverlapApproved}). Pass cfg from core, runtime.persistence from core, and existing Azure container via persistence.overlayBlobs. Main owns its import, exact existing cadence mapping, slot enablement and deployment. Publisher currently writes immutable shadow run artifacts and manifests under jobs-runs in the existing container; it does not alter production Graph or automatically overlay the UI feed. No actual deployed timer run is claimed by this worker. This is a concrete staging implementation, not evidence that all listed jobs have migrated.

Wrapup timer candidates default two empty marked narrative slots (heads-up, narrative); they remain blocked unless real complete source inputs and score HTML are supplied. Base renderer output is byte-identical in the compared fixtures; marker comments add no visible redesign. Gates/dayplan builders exist but no gate timer is enabled without approved real input mapping. Health treats missing/malformed/future lastGood as red, retains firstFailureAt, and does not make a first failure immediately alert-eligible; main still owns daily alert deduplication/sending.

Final worker disposition: code/tests and actual read-only evidence delivered; **0 actual published Hub-vs-PC matching runs, 0 cutovers, 0 task disables, 0 procedure removals**. Legacy photo recovery is proven at the image/file level; explicit visit attribution/API-only photo migration remains unproven. Remaining integration and source blockers are listed above without substituted data.

## Exact PC writer/cadence mapping verified during live integration

Source writer is C:/OmniAgent/maint/pull.py, inside the existing **Omni Maintenance Pull** task. It calls dispatch19.enrich_visits(visits, bo.get) before service/jobs-index.py.build; that enrichment is now ported into dispatch-enrichment.mjs and used by the cloud serviceInputs adapter. Only explicit GET /v1/visits/{id}?include=technicians supplies assignees; author/audit/timesheets are not guessed. Its actual target is Open Construction Projects/Claude outputs/boards/service/jobs-index.json. Related legacy outputs remain boards/maint/{trips,agreements,quotes,service-jobs,visits,callbacks,status}.json; they have not been switched by the service-index-only manual job.

Task read-only trigger inspection: daily hour anchors 05:00 through 19:00 PT (15 triggers), plus 05:05 PT repeat PT5M tick trigger. pull.py --tick skips when status.ranAt is under one hour and refresh.json has not changed. The five-minute trigger therefore is not evidence of a fresh full index every five minutes. New Hub timer remains disabled; no replacement cadence is invented. QBO task: weekday Monday-Friday 06:00 local repeating PT30M, plus Saturday/Sunday 06:00 local; repetition duration/day interval must be retained from the actual task when main configures it. All task definitions were read only.

Current worker tests: **24 pass** including strict owner/manual allowlist, actual current core callback prepared-audit verification, full Azure artifact readback/checkpoint/heartbeat path using test storage, replay/duplicate handling, and the PC dispatch enrichment. These integration tests are fixtures and do not substitute for the two actual cloud published runs.

The disabled **Omni Service Jobs Index** task is a separate unused task (State Disabled; historical LastTaskResult 267011). It is NOT the active PC baseline to disable or use as never-run evidence. Active writer mapping remains Omni Maintenance Pull -> maint/pull.py -> dispatch19.py enrichment -> service/jobs-index.py build -> existing boards/service/jobs-index.json. No task state was changed.

Additional concrete PC API projections are now ported in maintenance.mjs: trips/agreements and service quote filtering preserve the actual Maintenance Pull formulas and legacy null/empty-string/quarter/PO/overdue semantics. Pure extracted original Python source vs Node fixture comparison passes. These are not manually enabled or claimed published; service-index stays the only manual allowlisted job until its cloud proof completes.

QBO permission update acknowledged: main granted SecretsOfficer scoped only to new-vault qbo-refresh-token; other secret reads remain SecretsUser. No QBO refresh has been run by this worker. Actual refresh remains gated on main's short, verified PC-idle/due-time coordination (the existing PC task repeats every 30 minutes and does not honor the Hub Blob lease). The Hub adapter serializes all Hub refresh/report sessions and persists a rotated token to KV before reports, never to PC .env. No token-validity assumption is counted as a successful request.

The cloud-service-run utility uses the same existing TCM tenant-only Azure CLI auth route as test-hub28-live.cjs, keeps the token in memory, follows no redirects, verifies the actual token owner/audience/scope/lifetime, and preflights /v1/me manualJobs before a fixed POST /v1/actions/job-run. It cannot choose an API URL/job/actor/output path. Azure Functions host.json has routePrefix="", so correct endpoint is /v1/actions/job-run (no /api prefix). Initial preflight route mismatch was corrected without sending a job POST. Current blocker is the deployed package lacking manualJobs capability; staging write mode itself is true.

## Fresh actual PC-writer reference after enrichment (2026-12-17 02:54 UTC)

A separate normal-common-bo.py API read obtained 690 jobs and 1129 visits. The actual PC dispatch19 enrichment made nine successful detail GETs (failed=0). Comparing that exact legacy PC pure pipeline to Node enrichment + service builder returned exact equality on the same inputs. Comparing against the real existing boards/service/jobs-index.json returned **businessFieldDifferenceCount=0**, **allFieldDifferenceCount=1**, sole path **$.updatedAt**. PC exporter timestamp: 2026-12-17T02:00:35.880202+00:00; fresh candidate timestamp: 2026-12-17T02:54:35.812167+00:00. Exact raw match=false is retained honestly; no source timestamp was overwritten just to make it pass. This is independent actual-source reference preparation, not a published cloud run.

The 26 jobs tests now pass, including the actual core callback shape and durable readback/audit path. Service implementation is frozen for main packaging; no timer/production flag or infrastructure changed by this worker. Live preflight still requires the redeployed core exposing manualJobs before the fixed utility POST can run.

## Bounded deeper photo API investigation (normal bearer GET only)

No browser credentials/profile hooks/cache extraction, BO writes or file downloads were used in this investigation. Existing photo state contributed one real attachment ID as metadata only; values were not logged. The current public visit response sample contained 100 records, no explicit jobReportId/reportId/techReportId/technicianReportId field, and only techReport among media-like fields. A techReport URL was a Cloudinary raw PDF resource, not a returned photo/attachment collection. Only the host and sanitized resource shape were inspected; UUIDs/file names/query values were omitted.

| Candidate route | Actual result |
| --- | --- |
| /v1/files, /v1/documents, /v1/file-attachments, /v1/job-report-attachments (page 0, size 1) | 404 each |
| /v1/files/{existing-attachment-id}, /v1/file-attachments/{existing-attachment-id} | 404 each |
| /swagger.json, /v1/openapi.json | 404 each with existing normal API bearer |
| /api-json, /swagger-json | 403 each with existing normal API bearer |
| /v1/job-reports/{existing-field-report-id}/attachments and same report include=attachments | 404 each; a known field report ID is not assumed to be a job-report ID/type |
| /v1/visits/{existing-visit-id}?include=photos | 200 but only techReport PDF field, no attachments/photos collection |

This establishes **only the tested route/field results**, not that all public photo APIs are closed. There is still no proven complete public attachment collection from which to reproduce the 374 actual legacy photos. A 200 without photo/attachment fields is not counted. Further probes require a new actual resource link/schema clue or approved developer reference, rather than unbounded route guessing.

Exact source hashes for current PC writer mapping: maint/pull.py 97cc0f543f1592730753d10f199a6b1d1dfaccb062a96f3d430c39eb835906d3; maint/dispatch19.py 9da42a79c597b0c8482104051f08e98a94951ac96908a8a68412fbba99280a24; service/jobs-index.py 6cdef7efb9ccea3bfa9ccb40b50b1515a8b2ab589e60027a4acf3524aa67d09d. Maintenance task action was read-only verified as pythonw.exe referencing maint/pull.py with --tick. The adjacent maint/service-jobs-index.py does not exist, so the actual fallback schema source is the service/jobs-index.py file above. All action arguments were omitted from logs.

Broader Maintenance candidate is exposed as createMaintenanceCandidate in maintenance.mjs, but NOT enabled/registered on the owner manual route. It performs real complete paged GETs of jobs, visits, agreements, agreement types, purchase-orders and quotes; applies current explicit technician enrichment and actual PC trip/agreement/quote/service-job formulas; stages the exact existing four output paths/envelopes. It deliberately does not replace callbacks (requires real quarter cost/link sources), raw enriched visit sidecar (scheduledLocal exactness), status/projections or browser-only portions. Therefore service-index or this partial candidate passing cannot authorize disabling the multi-output Omni Maintenance Pull task. No unsupported feed is emptied, relabeled migrated or fabricated.

## Latest live capability/idle check before manual publication

Both configured hosts were checked read-only with the existing TCM Hub-audience CLI token (never printed/stored): staging host /v1/me returned 200, staging=true, manualJobs=[]; root host /v1/me returned 503. Thus the deployed staging package now has the current core capability field, but manual service-index is not yet enabled there. No job-run POST has been emitted by this worker because preflight refuses that state. Main-owned pending setting is staging HUB_MANUAL_JOB_IDS=["service-index"]; HUB_TIMERS_ENABLED stays false and no production/cutover setting changes are requested. After activation, the fixed command is `py tools/pc28/api_migration28.py --cloud-service-run jobsworker-service-shadow-20261217-1` and a second distinct operationId ending -2. It returns only bounded published receipts/hash/diff metadata.

QBO idle evidence at 2026-12-16T19:04:23-08:00: Omni QBO live Ready, LastResult 0, last run 19:00:01 PT, next run 19:30 PT, matching qbolive.py processes=0; current PC live.json asOf=2026-12-17T03:00:14Z. This read-only observation is not an approved future refresh window and does not establish copied refresh-token validity. No QBO refresh was attempted. Main still coordinates actual runtime permission/window before any QBO accounting session.

Latest jobs unit count is 27, including the broader maintenance candidate's exact legacy path/cadence-related date behavior. Service invoker code remains stable for packaging; no job/task/procedure was cut over.

## First actual cloud publication: durable success, comparison failure retained

Actual owner operation 0c1f43ed-eba1-4f03-8533-6da0582b2ef6 returned HTTP 200, staged/published=true, attempt=1, readBackVerified=true. Private original receipt: C:/OmniAgent/runner/evidence28/live-hub/service-index-0c1f43ed-eba1-4f03-8533-6da0582b2ef6.private.json. Manifest key jobs-runs/service-index/210cb4b5ca5534a7502329aa39033df2168285d30ddc80ef8e0b808420452f1f/manifest.json. Candidate raw SHA256 91fedb7d1f402988d8d01cf66dfdf7bcd472d4e0f755168a93376456c409821f; saved reference SHA256 2e9fc048f3a4a02a012fde56f91efc9e8a50f221b3a776d68c89319b6bca315a; full diff SHA256 4810ad327df1c543cc7e21dea3dcaed349546b929e2d2086a9ac5e3fb70e0eaf. Candidate bytes=626276, saved reference bytes=624834, full diff bytes=612373.

**Comparison failed honestly:** exact=false, businessFieldsMatch=false, all-field diffs=11141, business diffs=11140, PC-stable-during-run=true. Cloud reference updatedAt=2026-12-16T16:15:33.341386+00:00, candidate=2026-12-17T03:09:14.084Z. This is one actual published cloud run and zero accepted cloud matches; it must not be converted to a PASS by ignoring changed records or sorting away evidence.

Actual owner Hub GETs of the selected-site service-index and its stat confirmed the cloud file itself is stale: raw file lastModified=2026-12-16T16:15:33Z; its drive matches v61 config exactly. Current local writer file updatedAt=2026-12-17T03:05:36.676913+00:00. Keyed comparison of cloud reference vs local actual PC: 688 vs 690 jobs (2 local-only, no cloud-only), 1018 vs 1020 reports (2 local-only, no cloud-only). All matched report rows are identical. Only one matched job has changed reportIds/visitDates. Arrays differ in order, so inserted records amplify raw positional diff counts; no order normalization has been applied to candidate or acceptance. A sync boundary, not a wrong drive, is established. Two normal OneDrive processes are present; process presence alone does not establish working upload sync, and no client restart/credential/cache manipulation was attempted.

**Historical pre-role-propagation observation, now resolved:** reading saved private candidate/reference blobs through the normal administrator AzureCliCredential returned 403. The current CLI principal is omuser03 in Omni Platform; main can grant that principal Storage Blob Data Reader scoped to the existing private hub-staging container. This worker has not altered RBAC or used account keys/SAS/credential extraction. Candidate-vs-current-local actual comparison is pending that legitimate artifact read. Existing source-comparison proof is not substituted for the missing saved candidate read.

## Verified second independent PC source execution and paired cloud evidence

Private verification receipt: C:/OmniAgent/runner/evidence28/live-hub/service-index-producer-comparisons.private.json. It pairs two distinct actual cloud publications with (1) the scheduled active Maintenance producer file and (2) an independent actual GET-only PC data execution, preserving every raw diff path. Both pairs have jobs=690/reports=1020, all IDs and array order identical, business differences=[], and raw diff paths exactly [$.updatedAt]. Neither actual payload was sorted, trimmed, seeded or time-rewritten.

Independent PC execution ran 2026-12-17T03:26:47.065459Z?03:27:05.161562Z through the original bo helper, original dispatch19 and original service/jobs-index build, with actual current Scorecard CSV and complete API totals verified. Snapshot: C:/OmniAgent/runner/evidence28/live-hub/pc-api-source-b83cffa0e4fcd94ab0988b5d0171d5b05c8b87c17b5fbaabb42e5a74fcbe1b48.private.json; SHA256 b83cffa0e4fcd94ab0988b5d0171d5b05c8b87c17b5fbaabb42e5a74fcbe1b48. Its metadata receipt sits beside it. It did not write production output, invoke a PC scheduled task, change any script/task/credential or send anything. This supplies a second real source execution, not a second claim about the same snapshot.

The actual cloud Scorecard input was also retrieved through the real owner Hub API and is byte-identical to the local PC CSV: SHA256 4fcb8ff791080b5b8a9cd4de339aa19be6695418ea94f3777d75b81b07de8a11, 425 effective department-map entries, no missing/extra/differing mappings. Thus that dependency is not causing the stale service-index reference.

## Optional strict PC producer-reference upload (not activated by this worker)

To make the server's own comparison refer to the actual producer while retaining stale SharePoint evidence, invoker supports optional pcReference with exact raw base64 bytes/SHA256, capture time, fixed Maintenance task name and reviewed maint/pull.py hash. It validates the unchanged legacy schema, hash/byte identity, <=5-minute capture age and <=2-hour producer age, and saves the exact bytes as a fourth immutable shadow artifact. Stale SharePoint source and its full old comparison remain separately in the diff artifact. It never changes the native candidate, sorts arrays, rewrites time, updates production or authorizes cutover. A PC capture is owner-attested, schema/hash/freshness verified; remote process-execution attestation is NOT claimed.

Main/core may optionally activate this transport with its own reviewed envelope additions: allow pcReference in the existing owner-only job-run envelope; include `|<pcReference.sha256>` in the core operation digest only when present; pass pcReference to jobInvoker; advertise capabilities.pcProducerReferenceUpload=true. The worker verifies that conditional actor-bound audit digest. Fixed collector command is `py tools/pc28/api_migration28.py --cloud-service-with-pc-reference <new-operation-id>`; it refuses before POST until that capability is advertised. No caller-selectable source/output/API/actor paths are accepted. This is optional proof transport, not a claim that global OneDrive upload has recovered.

QBO now also preserves PC Pacific business date at UTC evening boundaries, blank monetary values remain null, and invalid calendar due dates remain unbucketed. Fixture regression coverage confirms those without any refresh. QBO still awaits main's explicit actual idle-window orchestration; no QBO token/API session has run here.

## QBO next-step callable prepared, still not invoked

createQboJobInvoker is exported and the existing createJobInvoker router delegates only the fixed qbo-finance object when core permits it. It has NOT been enabled or called against real QBO. Main/core must explicitly allow that known job in the existing owner/staging/manualJobs guard, set HUB_MANUAL_JOB_IDS accordingly, and supply all server-owned coordination gates: HUB_SERVICE_INDEX_SHADOW_PROOF_APPROVED=1; HUB_QBO_PC_OVERLAP_APPROVED=1; HUB_QBO_PC_IDLE_APPROVED_AT=<actual approved interval start>; HUB_QBO_PC_IDLE_UNTIL=<before next PC QBO trigger, with safety margin>. The interval is bounded to <=25 minutes and must have >2 minutes remaining. No caller-supplied approval, actor, path, credentials or API is accepted.

It verifies the actual core prepared owner audit, reuses distributed job + qbo-token-refresh locks and runtime MI SecretClient, persists rotated token ONLY to KV, performs actual accounting GETs, validates and publishes the existing live/margins/bank files plus three real reference snapshots and full diffs to shadow Blob, reads every artifact back, records checkpoint/health/audit and returns bounded receipts. Its raw diff retains every field. Only explicitly enumerated exporter/report-generation time paths are classified as metadata; report period boundaries, due dates, balances, names, source records and array order remain business fields. No money tolerance or sorting normalization is introduced. No production write, PC credential edit, send, task disable or cutover can be triggered by this callable.

This is ready for main's explicit approved idle window after the normal 19:30 PC run; no permission/timing condition is inferred from an older Ready observation. Actual QBO proof remains zero until those coordinated calls occur.


## Latest authorized artifact reinspection and tests

Both published operations were re-downloaded using normal AzureCliCredential with the container-scoped Storage Blob Data Reader grant. Native candidate and saved reference hashes verified for each. The current real PC producer file remained stable across each inspection at SHA256 d9b4d10743edf1b79b4149a5b82fc3b54070cc45f157db829c763d693332cf86. Each candidate matches all business fields and original array order (690 jobs/1020 reports); each raw comparison retains exactly $.updatedAt. The stale-cloud reference still differs by two jobs/two reports and one existing job's visitDates/reportIds. No production repair, task change, account key, secret export or business write was performed.

Optional producer-upload evidence now explicitly returns pcStableDuringRun=null, producerSnapshotImmutable=true and a separate cloudReferenceStableDuringRun observation. An immutable captured upload does not prove that its live PC source remained unchanged while the cloud job ran. Existing actual Graph-reference runs retain their real before/after stability checks.

`node --test --test-reporter=dot hub/tests/jobs*.test.js`: 33 passed. Includes owner/coordination gating before QBO secret access, full raw finance diffs, and truthful producer-upload stability metadata. Actual QBO sessions remain unexecuted pending main's bounded coordinated idle window and deployed manual allowlist. Production publications=0; task disables=0.
