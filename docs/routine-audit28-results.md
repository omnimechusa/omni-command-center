# R28 To Do routine-history audit: installed audit-only amendment

**DEPLOYED; 74 focused tests PASS. To Do core remains LIVE with exactly ONE unresolved audit. Actual task-history audit remains UNVERIFIED / certified=false.**

The installed real-procedure adapter reports `supported_read_provider_unavailable`, not a misleading token-only problem. No new core judgment, model/business rerun, task fire, send, credential change, business publication, or production journal START/DONE was performed. No task action, schedule, enabled flag or job configuration was changed.

## Installed wiring

- `runner/src/todo_pipeline.py::routine_audit_status` now calls the new reader module with the actual procedure source. Its execute call supplies the already-read current procedure. No saved history JSON can certify it.
- `runner/src/routine_history28.py::audit_from_sources` extracts procedure thresholds, uses only a typed host-injected `ReadOnlyProvider`, and retains the typed audit result for annotation. No provider is silently fabricated or loaded from JSON flags.
- `runner/src/pipelines.py::execute(..., routine_provider=None)` carries that host-only provider to the source object and passes its actual typed result to publication annotation.
- `runner/src/todo_audit28.py::annotate` persists diagnostic details and preserves the approved core exception when the reader is unconfigured. Status is `unresolved - history audit not certified`, with machine-readable `supported_read_provider_unavailable`. Historical exception records remain readable, but a different audit or source blocker cannot use that exception.
- `runner/src/qualification.py` binds the new reader and host pipeline dependencies. The To Do proof received an explicit main-authorized audit-only amendment; its historical candidate/review/source receipts and original acceptance remain unchanged.
- `runner/src/run.py` formats terminal audit text from the actual unresolved-audit status. The old hardcoded needs-token/Tom-fire-token implication is gone from that path. Reply decision/release code was not changed.

The source is now connected through collection, status and annotation; it is not merely an unused parser. A supported authenticated MCP metadata read is now verified for a different cached account and partial inventory, as detailed below; no complete TCM/unified-surface provider is configured. Normal scheduled execution therefore keeps certified=false. There is no proposed Tom fire-token paste action.

## Core preservation and installation evidence

Snapshot: `C:/OmniAgent/local/routine28/deploy-20261217T090605Z`.

Installation acquired the existing `C:/OmniAgent/runner/locks/todo-done-check.lock`. Before writing, it checked expected deployed bytes, source bytes, both existing proof files and both job configurations. The snapshot preserves source/deployed module versions, original proofs, job configs and task XML. Only six audited code modules and the owned To Do proof were installed/rebound.

AST evidence confirms **all eight current helper functions** remain identical: judgment_row, batches, parsed, next_business, snapshot_rows, select, confirm and build. This includes the seven previously protected helpers. More strongly, the entire To Do module AST, including the evidence parser class and execute flow, is identical after excluding only routine_audit_status and the audit call's added procedure keyword. Model instructions, business decisions, source selection and core output construction were preserved.

The proof amendment records this exact authorization and AST evidence, module hashes, tests, zero additional model calls/decision reruns, and the unconfigured provider result. To Do retains fullProcedurePass=false, coverageComplete=false and core-judgment-with-explicit-unresolved-audit scope. Its prior candidate receipt hash, reviewer record, review source, source hashes, model and original acceptance time were preserved. Historical auditGuardAmendment evidence was not erased.

Readback in a fresh process verified current code/proof equality for BOTH existing live jobs, each original accepted candidate's immutable hash, and continued admission of those same old candidates without rerunning decisions. Lucas proof bytes were unchanged.

| Existing job | Enabled/state | Time PT | Code/proof | Historical acceptance | Task XML/config |
| --- | --- | --- | --- | --- | --- |
| todo-done-check | Enabled / Ready | 05:45 | PASS | Original candidate hash and admission PASS | Byte-identical |
| lucas-filing-backstop | Enabled / Ready | 19:10 | PASS | Original candidate hash and admission PASS | Byte-identical |

Both remain Interactive with catch-up. Source/deployed parity passed for all six installed modules. No scheduled-run completion, three-day clean history or fresh substantive review is claimed by this static amendment.

## Actual deployed unconfigured audit receipt

`actual-unconfigured-audit.private.json` was produced using the newly installed runtime modules and the actual authorized procedure through the existing Sources reader. It is an audit-only diagnostic, not a business candidate run. Its selected fields are:

```json
{
  "routineAuditCertified": false,
  "reasonCodes": ["supported_read_provider_unavailable"],
  "unresolvedAuditCount": 1,
  "actualTaskHistoryReads": 0,
  "additionalModelCalls": 0,
  "businessDecisionReruns": 0,
  "productionBusinessWrites": 0
}
```

The actual procedure raw SHA-256 remains `1841c98426fb9d35c91c422463d0f9321fd16e096ac0ac0699f5ad6a0ed23898`. The current BROKE CHECK thresholds are read from it: last-run lookback 24 hours; finished duration strictly less than 15 seconds; three consecutive Pacific short-run days removes the possible-gate marker. A configurable 1,800-second transport freshness window is separate from those procedure rules.

Every enabled-task page and each task's run-history pages must be exhausted. Request scope, cursor/task identity, payload digest, principal/source identity, authenticated supported reads and actual read time are verified by a trusted host verifier outside the data payload. Missing/repeated cursors, truncation, identity changes, invalid/future/negative times, stale or mutated collections and unknown required fields prevent certification. Explicit never-run is distinguished from unknown history; no start/finish/duration is inferred from schedules or file mtimes.

The audit returns stable per-task/day run IDs, observed short-run counts and hashes for the candidate assistant log. Repeated captures/runs on one day cannot manufacture a three-day streak. Verified execution may report genuinely broken tasks; certification never means that all tasks are healthy. Serialized JSON/model PASS flags and fixture live=false results cannot clear the source exception. This is a trusted application-host boundary, not a claim of protection against malicious Python inside that host.

## Source/auth findings retained honestly

The prior scoped search inspected eleven environment/config files, exhausted both vaults' ARM secret metadata pages and rechecked the new vault's separate data-plane names. No matching routine/history credential was found; no secret value or placeholder was fetched/created. Count-only receipts remain under `C:/OmniAgent/local/routine28/`.

The legacy per-routine bearer can fire one routine and grants no history-read capability. Creating one does not repair this audit. [Official routine API reference](https://platform.claude.com/docs/en/api/claude-code/routines-fire)

The existing installed Claude Code 2.1.330 client reported Claude.ai first-party authentication. Official docs describe its RemoteTrigger list/list_runs read actions. Two earlier bounded guarded list probes returned text rather than a verified full paginated history dataset; neither certifies this audit. No private endpoint/cookie extraction, Settings bypass, API key, new credential, task-definition edit or fire was used. Actual native response binding remains unverified; the installed adapter reports that concrete source limitation. [Official SDK contract](https://code.claude.com/docs/en/agent-sdk/typescript#remotetrigger)

No generic Tom permission/admin action is assigned. Further work is to bind a supported normal-client read result with verifiable provenance; the parser, completeness checks and real host integration are installed already.

## Tests and receipt paths

Actual focused commands used unittest discovery under runner/tests:

| Pattern | PASS |
| --- | ---: |
| test_routine_history*.py | 30 |
| test_todo_audit28.py | 7 |
| test_todo_pipeline.py | 9 |
| test_todo_publish28.py | 2 |
| test_live_admission28.py | 2 |
| test_runner.py | 24 |
| Total | 74 |

Zero failures. These are synthetic tests, including explicit host-verifier simulations; they are not live history proof. Coverage includes real procedure parsing, full pagination, provenance/freshness, unknown/never-run/running semantics, exact boundaries, gate streaks, JSON self-certification rejection, actual host handoff, core preservation, publisher CAS/order and admission safeguards.

Private snapshot receipts:

- `before.json`, source/ and deployed/: exact module preimages.
- `core-ast-proof.json`: all helper/whole-module AST checks.
- `tests.json`, test_*.log: exact test commands/counts/results.
- `actual-unconfigured-audit.private.json`: actual deployed adapter/procedure result, certified=false.
- `deployment-receipt.private.json`: module parity, both old live admissions, unchanged configs, proof hash and counts.
- `task-readback.private.json`, task-before/after-*.xml: both tasks still Ready/enabled with byte-identical XML.

A Locke handoff was written to `C:/AI/handoffs/ROUTINE28-LOCKE.md`; no direct agent-messaging tool was exposed, so private delivery is not claimed. Root reports and frozen plugin artifacts were untouched.

## Follow-on official /schedule list clue ? zero-model inspection

Main supplied the official [Manage scheduled tasks from the CLI](https://code.claude.com/docs/en/routines#manage-scheduled-tasks-from-the-cli) clue. The installed client was rechecked with ONLY `claude --help`, `claude auth --help`, and `claude auth status`. All exited zero; auth reports loggedIn=true, Claude.ai, first-party. Only those status fields were retained, never credentials/account identifiers.

Installed help advertises no top-level schedule/routine/task-history listing subcommand. The official `/schedule list` form is an in-session slash workflow, and the documentation describes asking Claude for run history. Neither this help output nor the reviewed docs establishes a direct JSON task/history collector that avoids model usage. This bounded inspection therefore did NOT execute a slash command, `claude -p`, a model prompt, a task, a fire, or a new session. It does not prove that no such capability can ever exist; it records that none was verified under this assignment's no-model constraint.

Scope remains explicit: unified Chat/Cowork cloud tasks may be covered depending on account capabilities; a missing repository is NOT grounds to exclude a task. No Code-only coverage assumption or complete enabled-task coverage claim was made. Compliance API was not substituted because task enumeration is not supplied by that surface. No cookie extraction, private Settings/API bypass, API key, credential creation, code/deployment/proof change or new token-paste action occurred. The installed audit remains certified=false with its one provider-source exception; the 74-test deployed amendment is unchanged.

Receipt: `C:/OmniAgent/local/routine28/cli-direct-read-capability.private.json`. New model sessions/task fires/task-definition changes: zero.

## Earlier zero-model MCP transport discovery: positive capability

The official `claude mcp serve` surface was inspected with normal cached-account settings. A new EMPTY child of `C:/OmniAgent/local/routine28/` was used because the parent already held evidence. Only initialize, notifications/initialized and tools/list were sent. The complete catalog contained 30 tools and exposed RemoteTrigger with action enum entries list/list_runs and trigger_id/cursor input schemas. CronList is session/local cron metadata and is not substituted for cloud-task enumeration.

No tools/call was made: zero task/history reads, writes, fires or model sessions. Owned server PID 84452 stopped after the metadata inspection. Its zero-model RemoteTrigger exposure is a concrete supported-source lead, superseding any broad inference that the MCP transport lacks that capability. Authentication success for actual task reads, account/surface scope and complete history remain unverified; the installed audit therefore remains certified=false. No source gap is declared proven from this positive catalog result.

Receipts: `C:/OmniAgent/local/routine28/mcp-capability.private.json` and `mcp-tool-schemas.private.json`. The allowed names/schema inspection is complete; no extra actual task call was attempted. [Official MCP server documentation](https://code.claude.com/docs/en/mcp#use-claude-code-as-an-mcp-server)


## Authorized actual RemoteTrigger reads: partial live evidence, NOT full certification

Normal Claude Code 2.1.330 cached-account `claude mcp serve` authenticated actual `RemoteTrigger action=list` and `action=list_runs` calls with HTTP 200, with no model prompt/session. The normal account is **Engineering, not TCM**. No login/account change, credential-store read, cookie extraction or new credential was attempted. Unspecified task surfaces cannot establish unified Chat/Cowork/Code completeness.

| Actual observed scope/result | Count / outcome |
| --- | --- |
| First task page | 20 routines; 5 enabled |
| Full task enumeration | UNVERIFIED: has_more=true, but actual next_cursor returned the same first-page task IDs |
| History lists for those five observed enabled routines | 5/5 reached explicit next_cursor=null; 8 session rows total |
| Last-run execution metadata | 2 known; 3 unknown (missing last_run is not proof of never-run) |
| Known recent failed last runs | 0 of the 2 known, both native ROUTINE_RUN_STATUS_SUCCEEDED |
| Known recent under-15-second last runs | 1: 11.161201 seconds; the other known run was 19.409154 seconds |
| Three consecutive short-day verdict | UNVERIFIED; session history omits routine fired_at/finished_at |
| Actual To Do complete audit | certified=false; no account-wide healthy/zero-failure claim |
| Model sessions / task mutations / fires / sends | 0 / 0 / 0 / 0 for these MCP reads |

The task-list response contains `data`, `has_more`, `next_cursor`. The actual list_runs response contains `data`, `next_cursor` and a remote-content caution, **without has_more**. Its retained-session rows expose id/status/created_at/last_event_at/worker_status, rather than authoritative routine execution start/finish fields. Session status `active` is NOT an unfinished routine execution, and last_event_at minus created_at is NOT a proven run duration. The two actual task last_run summaries do contain authoritative fired_at, finished_at, status and session_id. Only those two durations were calculated. No run transcripts/logs were requested.

Task cursor repeat was detected and stopped; it was never silently treated as end-of-list. No body-parameter workaround or private endpoint was invented. The installed schema documents cursor for list_runs/get_run_log, while the task list nevertheless reports has_more. This is a concrete client pagination limitation in this read, not evidence that only 20 account tasks exist. Three null/missing summaries remain unknown rather than invented never-run/success. The single observed short result is a procedure-level short-run finding (gate possible), **not a certified three-day dead task**.

Source-only adapter `runner/src/routine_native28.py` now binds native metadata to the existing typed provider/verifier seam. It normalizes native success enums/session IDs, handles the two observed pagination forms, excludes prompt/config/token-hint fields, refuses duplicate task/run IDs, and requires host-established principal and surface scope before certification reads. Unmatched session rows retain unknown execution fields. Saved JSON or a native payload flag cannot attest a live source. Eleven targeted synthetic tests cover these concrete boundaries. The adapter is deliberately NOT installed/configured for To Do while the live account, enumeration and history timing cannot satisfy the procedure. The existing deployed proof and one unresolved audit are preserved; no new code-hash amendment or model/core rerun was justified by this partial result.

Current focused rerun: **84 PASS, 1 FAIL (85 total)**. History/integration 30, native 11, audit 7, To Do core 9, publisher 2 and admission 2 all pass; controller 23/24 passes. The one current failure is `test_exact_schedules_and_only_qualified_jobs_enabled`: main-owned `jobs.json` enables ideas-judgment-r27 while `dry-run-summary.json` still reports it disabled. Neither file was changed by this audit work. Earlier installed 74/74 receipt remains historical, not the current wider test result.

Private receipts (metadata projections and hashes only; raw response bodies, prompts/configs/token hints were not persisted):

- `C:/OmniAgent/local/routine28/full-read-20261217T102705Z`: two actual list-read provenance rows and duplicate-page evidence.
- `C:/OmniAgent/local/routine28/partial-history-20261217T103314Z`: five actual history-read provenance rows, tasks/runs metadata, partial-audit.private.json, state.private.json and exact test logs/tests.private.json.
- The owned final history MCP server PID 84364 stopped; earlier shape/pagination servers also stopped. No persistent source process was installed.

This establishes a real read capability and a bounded partial finding, while leaving full TCM/account/surface audit explicitly unresolved. There is no Tom fire-token paste action and no claim of a completed healthy audit.


## Existing Engineering COO runner: do not create a duplicate

Main authorized one normal read-only RemoteTrigger get of the observed existing `[eng] COO dispatch runner (claude-eng lane)`. Actual HTTP 200 confirms **enabled=true** and exact cron `CRON_TZ=America/Los_Angeles 0 6-21 * * *`. Its selected model is `claude-opus-5-5`, not the requested Sonnet. The prompt SHA/length and rule-presence booleans were recorded, but no prompt text, credential field or raw response was saved. The prompt is not the exact dispatch README paragraph, even after whitespace normalization. Cloud-only/no-PC/no-Chrome, lane/oldest-first, weekly usage and 90% checks are present; incomplete literal rule matches do not establish semantic equivalence for every safety clause.

**Replace the obsolete create instruction with this existing-task edit:** in the Engineering account, open `[eng] COO dispatch runner (claude-eng lane)` and choose Edit; select Sonnet and replace Instructions with the exact engineering-runner paragraph in `CO/dispatch/README.md`. Keep its existing hourly 06:00-21:00 Los Angeles schedule. Do not create another runner. This worker made no task write, fire, model run or transcript read.

Private bounded verification: `C:/OmniAgent/local/routine28/engineering-runner-check-20261217T103934Z/verification.private.json`. Owned MCP server PID 97444 stopped. Main owns top REPORT/TOM and the frozen R30 report, so those were not changed here. No generic TCM authentication click is proposed: switching an account would not by itself repair the verified task-pagination and missing historical execution-time limits. No credential was overwritten.

Main subsequently confirmed Ideas enablement is intentional and Volta owns the stale dry-run summary update. The 84/85 checkpoint above is retained honestly as the observed result; this worker did not change Volta's files or rerun that suite without a new revision.
