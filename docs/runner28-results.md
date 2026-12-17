# R28 runner results

## Failure usage accounting amendment

Future controller failures collect model/token metadata only from that invocation's private runtime receipts. A configured model name no longer implies invocation; incomplete attempts remain explicitly unknown/partial. Errors after usage was already recorded do not bill the same elapsed time or tokens twice. Twelve new accounting regressions pass; the final full runner suite passes451 tests, zero errors, in78.546 seconds.

The natural05:45 failure's12 receipts were checked against their original CLI completion metadata: gpt-5.6-luna,290448 input/output tokens and135.906 model seconds. One idempotent USAGE_CORRECTION row now references the original failed row. All original CSV bytes remain intact; its178.219-second elapsed runtime is counted once, and the logical failure outcome is unchanged. The six-column CSV shape is preserved. Corrections are metadata, not extra job executions; use failure_usage28.reconciled_rows for logical per-run/model attribution.

The accounting-only controller/helper/binding change was snapshotted and deployed under all five job locks after quiescence checks. All four qualified proof bindings match and every task XML is byte-identical before/after. Model selection, prompts, procedures, source judgments, typed contracts, publisher behavior, leases and schedules are unchanged. No model or live job was repeated; the natural05:45 run still has no PC DONE credit. Source is frozen for Main's follow-up commit.

## Natural 05:45 To Do failure and narrow host repair

The12/17 natural To Do attempt exited2 and recorded an authoritative failed/Claude-handoff occurrence after one genuine progress renewal. Twelve model calls completed with zero tool events. No final candidate, publisher WAL or production occurrence transaction existed. This remains a failed natural run, not LIVE completion credit. Its historical fallback usage row incorrectly labels the model not_invoked; the append-only accounting correction above now supplies the verified model/token facts without rewriting that row.

Root cause was host validation:11 decisions correctly remained OPEN; the twelfth reviewed an already-PC-closed item with no clear next step. The host incorrectly demanded the reason wording required for a new completion. The repair logs that already-closed/no-action review without re-closing anything or inventing a next step. New completions still require confirmed evidence and next-step accounting; partial completion still requires a concrete remainder.

A private Windows-spawned replay reproduced the old failure and passed with the repair using the same12 reconstructed prompts, recorded responses and exact original Graph packet bytes: zero new model/network calls, zero actions, all70 queue rows and autoClosed retained, and unrelated fields unchanged. The routine-history audit remains explicitly unresolved; fullProcedurePass is false. All434 runner tests pass, including four new regressions. The fix and only the To Do code binding were snapshotted and installed under its job lock. The other three proof files and the entire task XML are unchanged. No live rerun or business publication occurred. Main owns the source follow-up commit.

## 05:17 PT coordinated control-plane deployment

Graph-authoritative journal storage/publisher/runtime21 seams, source GET helper, per-job supervisor, progress-based renewable PC leases, and expanded mechanical proof bindings are deployed and read back. The production journal's pre/post raw SHA256 is identical; no production START, journal PUT, model call or business job was created by deployment. Fresh installed storage and runtime21 remote reads pass, and the normal local dayplan read is unchanged. Native Cloud-owner connector E2E remains pending the natural05:30 run; no forced Cloud run or sign-in was attempted. Hub flags were not changed.

Both central health copies have the same tested deadline/progress predicate:14 existing central regressions and7 new cases pass, preserving legacy claims and release-closed Claude eligibility. Exact Scheduler XML comparisons confirm only ExecutionTimeLimit changed: Reply2h3m, To Do1h3m, Ideas4h3m, Field Knowledge6h3m and Lucas18m. InteractiveToken, IgnoreNew, catchup, battery policy, task enabled states, actions and triggers are preserved. Existing FK qualification remains held; a larger deadline does not enable it. Actual exported deadline facts are stored for the existing observer; no successful observer delivery is inferred.

Complete local backups, source/proof hashes, task before/after XML and authoritative-read evidence are in the private authority-runtime snapshot/readback. Main owns Git follow-up commits. Final validation after deployment passes400 runner tests, zero errors, in59.667 seconds, plus14 central regressions. The production journal remains byte-identical after testing and all four deployed qualification bindings match. Actual public61 keeps Reply ineligible; a read-only05:30 routing rehearsal with that actual policy leaves Claude eligible and creates zero reservations. This is not an actual Cloud run or native-owner E2E claim. Source is frozen.

## 04:57 PT control-plane/runtime checkpoint

The final current runner suite passes **389 tests, zero errors**, in63.212 seconds, including actual Windows-spawned controller fixtures, concurrent HTTP ETag claims, preserved external appends, progress-only renewals, lost-lease publication refusal, delayed-network expiry, and Scheduler deadline guards. No real model or business job was invoked. This supersedes earlier test counts below.

The production journal's fresh read-only cloud/local baseline matched exactly. New Graph-authoritative storage/publisher/runtime21 seams and per-job supervision are source-frozen but not yet installed at this checkpoint. Deployment uses one backed-up quiescent boundary, expanded mechanical proof bindings, and the existing broker activation callback; it never creates a production START or rewrites the synced journal mirror. Native Cloud-owner connector E2E remains pending its actual scheduled run and is not an additional approval requirement.

All five actual task definitions still exported PT5M before cutover. Tested target limits, including180 seconds of bounded startup, are Reply7380s, Field Knowledge21780s, Ideas14580s, To Do3780s and Lucas1080s. Only ExecutionTimeLimit will change; triggers/actions/InteractiveToken/IgnoreNew/catchup/battery settings are preserved and read back. The old central two-minute heartbeat/30-minute ceiling has been flagged to its owner for compatibility with progress-renewed longer jobs. No installed longer-runtime or task-limit result is claimed yet.

The selected-source GET adapter now has an installed standalone helper using the existing KV signer, without a mutable repository runtime dependency. Its actual immutable-source read matched the previous helper byte for byte; the source hook awaits the same coordinated deployment. Source/model/procedure/typed-quality decisions and the four approved Reply UI blobs remain unchanged.

## Current independent status after normal-controller verification

Actual config:4 enabled/1 held (Lucas and To Do previously live; Reply and Ideas enabled/armed; Field Knowledge disabled). The former2-live/1-armed/2-held headline is obsolete. Reply's current substantive94-source approval and enabled gpt-6-luna config are preserved; productionUIAccepted=false and exact public version/hash release gate remain authoritative. Public server/version statements below are historical readbacks, not a fresh check during MAIN's consolidated-deployment hold.

Ideas real cloud publication39/1/5,37 examined, complete=false is verified. The normal controller's publish-then-fail partial-archive defect is repaired/installed/hash-bound. Actual controller replay accounted96.251s in its unchanged240s budget/300s lease, done/exit0/no handoff. All unprocessed36678 IDs at that snapshot remain pending. The full real source scan ran; only one actual recorded GPT6 case was injected as fresh in private copies, with its original whole-call30.157s charged conservatively. No new AI/live occurrence/journal was created. A normal scheduled19:15 occurrence has not yet been observed. Current evidence: C:/OmniAgent/local/runner/_test/ideas28-controller-after-fix01/production-proof-readback.json and ideas28-controller-transport-binding/binding.json.60 Ideas plus65 shared tests pass. Public summary and job docs now reflect actual enabled/model/proof state.

Frontend has since fixed optional first-write404 state versus real403/later-loss errors; the earlier294-route fixture0-source-error claim is invalidated because its detector missed generic error boxes. That old screenshot/receipt is retained; corrected local all-route/actual-four-script boot/screenshot qualification is in progress, with explicit false-negative/403 controls. The four frozen Reply source files remain unchanged. MAIN confirmed consolidated staging warm; fresh actual-owner and local fixture sweeps are running with broader source-error and asynchronous-readiness inspection. Root npm test passed: C:/OmniAgent/local/frontend/_test/npm-test-final-health28.log.

The exact eight team legacy collection policy is now APPLIED to hub/src/actions.js under MAIN's later explicit authorization. Native chats arrays/last-reply dictionaries are preserved without fabricated top-level timestamps. All four teams plus fallback actor root pass40 imports/40 updates/40 denials and seven new actual core tests. Owner exports are unchanged and no wildcard/live migration/team rollout was added. The earlier63/64 photo-contract assertion is historical and superseded by MAIN's consolidated171 Node20 tests plus167+10 contract checks; it is not a current blocker. Independent seven migration tests and40/40/40 policy checks passed again against applied source.

## Historical release/source receipts retained below

03:08 Pacific binding-only amendment: Main's `main-reply-wire-hashes28.json` separately binds unchanged CRLF working-tree QA bytes and exact staged public Git-blob bytes. The deployed gate now hashes downloaded bytes directly, with no newline/whitespace/BOM normalization, against `publicGitBlobSHA256`; raw `workingTreeSHA256` remains QA evidence. All four approved staged LF assets pass simulated v62 admission; a one-byte alteration fails. Six release tests additionally reject CRLF/BOM/trailing-space changes; six installed central-routing cases pass. Fresh actual public v61 readback remains PC-ineligible with ordinary Claude 05:30 pending and zero reservations. Snapshot/amendment: `C:/OmniAgent/runner/snapshots/reply-wire-binding-20261217-030823/amendment.json`; readback: `C:/OmniAgent/runner/proofs/reply-wire-amendment-readback28.json`. No UI/source judgment was changed or rejudged, no task setting changed, and no model/business write ran. The reply proof also records exact equivalence for the pre-existing one-line To Do audit-summary controller change; its code was not edited here. All three deployed job code bindings verify, and both peer proofs stayed unchanged during this amendment.

The full 94-source regression retains 28 source-backed suggestions and leaves 66 below confidence, with zero wrong folders and zero duplicate greetings. All accepted draft bodies, gists and reply obligations are preserved; 41 reply bodies have zero unfinished text, added signoffs or corporate filler. Main repaired app2/app18/app24/command24. Actual source functions execute through Chromium DOMParser and card rendering: 282 legacy grouping/Fill states plus 1,692 app2/app18/app24 states at 390/1440 pixels, zero errors and zero PC-row heuristic predictor calls. This is isolated renderer proof, not a full app boot or real installed iOS acceptance; the separately assigned booted-app check remains distinct.

Private receipt/full comparison: `C:/OmniAgent/runner/_test/reply94-addon4-20261217-005028/receipt.json`, `qualification-review.json`, `quality-review94.private.json`, and `current-wrapper-browser.private.json`. They bind the 76 actual last-Claude reference rows, 18 current full-source reviewed rows, prior real gpt-6 adjudications, implementation hashes and exact approved signature. No additional model calls were made. Latest-queue private merge: 18 records against 289, zero CAS conflicts, all unrelated records preserved; latest folder inventory has 2,147 entries. The actual controller publisher also rejects newly arrived mail before committing any candidate file. No production queue was written. Reply qualification is saved to `C:/OmniAgent/runner/proofs/reply-drafts.json`; deployed and repository code hashes match. Owned reply modules and the narrow reply-only controller/release binding were snapshotted before deployment; no To Do/Lucas pipeline modules or their qualification proofs were changed by this owner.

Production v61 has no consumed provenance/opt-out field that can safely suppress all history/model/predictor fallbacks. Its immutable source negative control reproduces 658 failures under explicitly hostile synthetic heuristic inputs; these are regression cases, not claims of 658 actual exposed user cards. No fake folder ID, Inbox sentinel, subject rewrite or suppressed source was published. A read-only release gate requires public version >=62 and exact reviewed hashes for all four files before START/claim/model and again before publication. A due refusal appends actual failed/handoff only, preserves existing claims, and permits one ordinary Claude recovery; tests verify no fabricated START. Installed-client adoption is not inferred from public asset availability. Main conditionally approved arming; this owner has enabled the existing task and has not merged the PR.

Arming readback: `C:/OmniAgent/runner/snapshots/reply-arm-20261217-010217/armed-readback.json`; activation XML/readback: `C:/OmniAgent/runner/task-plans/activation-reply-drafts-20261217-010344/activation.json`. Main approval `C:/OmniAgent/runner/proofs/main-reply-conditional-review28.json` binds the exact 94-source receipt SHA and four reviewed UI hashes. Before arming, own modules/config/proofs/task XML and all three latest queue files were snapshotted locally. Reply task readback is Interactive, catch-up enabled, 05:40/12:55/19:05 weekdays; next run 2026-12-17 05:40 Pacific. Only Settings.Enabled changed (Windows omits the true default from exported XML); all other task content is equivalent. Lucas and To Do complete task XMLs, proof bytes, and current code bindings remained unchanged/valid at arming. The original metadata-only central admission was insufficient and is superseded by Dewey's installed release-aware admission below. No new task, procedure edit, production queue write, forced job/model execution, journal START, scheduled success, or three-day credit was created by arming. The optional owner routing JSON is absent; no new routing file was needed.

Dewey subsequently installed release-aware central admission and published/read back the corrected dayplan. Independent installed-source probe: `C:/OmniAgent/runner/_test/reply-central-release-admission28/actual-installed-v61-readback.json`. Actual public v61 yields eligible=false while certifiedEnabled=true; task remains armed. A pure 05:30 routing check keeps `reply-drafts-morning` pending for Claude with source has_work=true, claude_has_work=true, zero PC reservations and zero journal writes. All six independent cases pass against the installed file, including closed release with a previously reserved future ledger and open release with normal 05:40 reservation. Dewey's cloud recheck confirms the dayplan and morning fallback artifact match corrected local hashes. No Claude firing/token use was performed. The earlier proposed patch is superseded by his installed owner fix; no runner module or qualification hash changed for this correction.

Validation: full runner suite 253 PASS, including five release-gate tests and the actual-controller new-mail CAS regression. Feed guard: 17 PASS. CI installs `tools/pc28/requirements-feed-guard28.txt`. Lorentz owns routine audit/provider work; the existing To Do core-only unresolved-audit exception remains unchanged by this owner.

## December 17 schedules

| Existing task | Pacific schedule | Current state |
|---|---|---|
| Omni Codex lucas-filing-backstop | Weekdays 19:10 | Enabled / Ready; actual manual live acceptance completed |
| Omni Codex reply-drafts | Weekdays 05:40, 12:55, 19:05 | Enabled / Ready; ARMED / RELEASE-GATED, gpt-6-luna; v61 blocked, automatic schedule after matching v62 deployment |
| Omni Codex todo-done-check | Weekdays 05:45 | Enabled / Ready; main accepted core; exactly one routine audit remains unresolved - needs token |
| Omni Codex field-knowledge-delta | Weekdays 12:55, 19:05 | Disabled; specialized adapter exists, source/publication qualification remains with its owner |
| Omni Codex ideas-judgment-r27 | Daily 19:15 | Disabled; specialized adapter exists, corrected note dates and incremental record qualification remain with its owner |

Only the authorized Enabled setting changed for qualified tasks; Actions/Triggers/Principals were verified unchanged. Lucas and To Do remain Interactive with catch-up and their existing schedules. JOB LIST removal requires all required scheduled occurrences on three clean live Pacific dates; the manual acceptance does not count.

## Actual Lucas live proof

Main approved complete current source facts and independent semantic match, including selected-site root 9 / quarter 29 exact set verification. Main separately performed the trusted filing APPLY; the 3c runner itself performs read-only source verification and journal-only publication.

- Task enabled at 21:01 Pacific; Actions/Triggers/Principals XML unchanged.
- Actual runner acceptance: `C:/OmniAgent/runner/_test/20261216-210145-lucas-filing-backstop-7a689edb/receipt.json`.
- Actual occurrence: `2026-12-16|lucas-filing|manual-acceptance@21:01:45`.
- Claim ID: `7a689edbc751466f9766f1011bdf207c`.
- Production journal contains actual pc-codex started and done with liveVerified=true and source audit; healthy quiet summary remains empty.
- This is not a claim that the next scheduled 12/17 occurrence has already run.

## Corrected reply candidate: NOT approved for activation

Private review pack:

- `C:/OmniAgent/runner/_test/reply-corrected18-20261216-213805/quality-review-current18.private.md` (52,557 bytes).
- Same directory: `quality-review-current18.private.json`, `actual-app-fill-idk.private.json`, `receipt.json`, `summary.json`, `source-packets/`, `previews/`, `_test/candidate/boards/cc/`.

The pack contains all 18 full newest bodies, prior decisions, corrected folder paths/reasons, proposed drafts/questions, actual app Fill/IDK outputs, and pointers to complete privately retained threads. It merged 18 candidate records with zero record CAS conflicts. This is candidate generation, not quality acceptance: qualityAcceptance=false and substanceMatch=false. The earlier 94 adjudications are not presented as a quality PASS.

Corrections use the full 2,141-folder index. Main passed four individually reviewed filing repairs: exact job-folder evidence, verified contractor root, a new residential-lead category and Command Center training. Customer/project identities remain in the private review packet. Single-question anchors/Fill/IDK replace the whole reply body; tests execute the actual app2.js rqFill code, with no UI edits.

The SharePoint DLP notification becomes an open actionable owner/security review, not Personal/FYI auto-clear. Candidate public body fields are sanitized, outbound draft disabled, and exposure remains unconfirmed. Private source bodies are not included in this public report.

The original NEXIO message and PDF were retrieved through existing GET-only Graph and visually inspected. The printed January 19 & 20, 2026 conflicts with the December 2026 thread; the new draft gives the supported training/schedule/location and flags that date/year uncertainty. It does not invent 2027 or ask Tom known flyer facts.

The exact approved 5,639-character signature is preserved (SHA256 `55321c910438bbe58397a5a137b65c8ec38135df663edc403534415974113511`). The approved source has no image, which is source fidelity, not a qualification blocker.

One targeted gpt-6-luna correction completed in 17.672 seconds with zero tool events. The first attempt failed the CLI input ceiling because identical thread data appeared twice; it was preserved privately. The corrected prompt supplies the complete thread once with an explicit context reference, without truncating source content. No paid API/new credential was used. The normal model catalog has no numeric cost metadata: cheapest model remains unknown.

## Shared host safety and To Do exception

All five specialized adapters dispatch through pipelines.py. Model receives staged data only, readonly JSON schema output; host validates and publishes only authorized CO paths. Local raw resolver maps legacy raw27 metadata to C:/OmniAgent/local-data/raw27; there is no cloud raw fallback. Existing GET transport preserves UTF-8 and normal OAuth cache maintenance, without new credentials or interactive login.

Live publication now requires qualification.apply to return true; model/candidate flags alone cannot bypass it. Real host receipts identify live versus dry-run. Reply code qualification binds the new source-aware filing and evidence modules as well as the pipeline.

User 21:35 override is implemented in todo_audit28.py and the shared adapter, without editing main-owned todo_pipeline.py: only the missing enabled-task run-history audit is reported as `unresolved - needs token`. The candidate log and live terminal sourceAudit carry that explicit status and TOM IN MORNING action. complete remains false for the omitted audit; coreComplete may be true only if all other blockers are absent. Any other missing source/action proof still blocks.

TOM IN MORNING: authorized auth owner restores the existing routine-history credential through approved Key Vault setup, then reruns the enabled-task last-run/duration audit. Existing transport setting name is `OMNI_CC_TCM_ROUTINE_TOKEN`; no new secret outside Key Vault. A verified routine-token secret name has not been supplied, and no additional discovery was attempted. No credential was read or changed.

To Do publisher orders ADD remainder before COMPLETE, then log/pending/queue last. Occurrence+decision filenames and durable WAL prevent blind duplicate ADD after uncertain publication, including across later occurrences. Failed PC occurrences explicitly hand off the original slot to the existing Claude consumer; central hooks are installed and owned by Dewey. No fake started row is used for reservation.

## Validation and deployment

- Full runner suite: 176 PASS before the new audit/lifecycle tests.
- New audit/lifecycle tests: 6 PASS; they prove the explicit exception and that false host qualification prevents publishing despite candidate PASS flags.
- Focused reply regression suite: 31 PASS, including actual app Fill/IDK, source-aware job folders, original flyer GET identity and security sanitization.
- Existing runner plus audit tests: 28 PASS.
- Source and deployed imports pass; Lucas existing code/proof binding remains unchanged.

Nine owned host/source modules deployed after snapshot and dry tests. Snapshot: `C:/OmniAgent/runner/snapshots/reply-source-and-todo-audit-20261216-214410`. No production business outputs, credentials, task definitions, mail state or Outlook UI were changed by this deployment. No new normal PC job was launched. Other agents' specialized modules/common guard/central consumer hooks were not overwritten.

Coordination handoff: `runner/integration/MAIN-current18-and-audit-override28.json`. Raw full source/model outputs remain private under C:/OmniAgent/runner/_test. Hub heartbeat URL remains unset until the real deployed interface is supplied.


## Main final disposition and To Do activation (22:04 Pacific)

Historical 22:04 disposition, superseded by Addon 4 and the current qualification above: Main rejected two unsupported destinations. The original failure receipt remains preserved at C:/OmniAgent/runner/proofs/reply-quality-hold28.json. No extra model cycle was used for the later source-policy repair/revalidation.

Main independently accepted all 10 final To Do decisions against original Claude 06:30 review: ten false PC mail matches correctly remain OPEN, zero actions, autoClosed/unrelated rows preserved, pending all checked, fresh source inputs. Main signed-off receipt C:/OmniAgent/runner/proofs/main-todo-core-review28.json binds five exact SHA256 sources; all five verified.

Host replay used the saved complete actual GET responses without repeating network/model calls and reproduced the exact candidate queue. Controller receipt: C:/OmniAgent/runner/_test/todo-controller-qualified-20261216-220128-9bd007/receipt.json. Proof: C:/OmniAgent/runner/proofs/todo-done-check.json. Code and full skill hashes match the deployment. Proof explicitly records qualityScope=core-judgment-with-explicit-unresolved-audit, fullProcedurePass=false, coverageComplete=false, one unresolved audit, never a full-procedure PASS. Wrapper recognizes both old blocker and new unresolvedChecks/routineAuditCertified shapes and appends the explicit audit/morning line.

Existing Omni Codex todo-done-check was enabled at 22:02; Ready, weekdays 05:45 PT, Interactive, catch-up, existing -Live action. Actions/Triggers/Principals XML unchanged. Next run 2026-12-17 05:45 PT. Activation receipt: C:/OmniAgent/runner/task-plans/activation-todo-done-check-20261216-220209/activation.json. No manual production journal started/done was invented and no scheduled run/three-day credit claimed. Central readback recognizes Lucas and To Do certified_enabled; reply/FK/Ideas remain unadmitted.

Current host audit/lifecycle/publisher suite: 10 PASS. Main's final 10 model calls are logged once to usage.csv. The overlapping controller dry run was stopped when main announced its final run; its three completed model calls are separately logged as interrupted, with only known completed model runtime/tokens, and never qualify. No additional model call after core acceptance.

Final task readback: C:/OmniAgent/runner/task-plans/final-readback28.json. Machine-readable overall disposition: C:/OmniAgent/runner/part2-disposition28.json and runner/integration/part2-disposition28.json. No PST move, mail mutation, Outlook UI, credential change, paid API or new task.


## Final audit-only safety amendment

History JSON presence no longer sets routineAuditCertified. Missing, malformed, stale, placeholder and plausible self-labelled PASS data all remain explicitly unresolved because actual enabled-task enumeration/provenance/freshness and run-length/dead-run checks are not implemented. This audit exception never certifies task health. The authorized static change was snapshotted, tested and deployed under the To Do job lock; the enabled proof carries an explicit auditGuardAmendment. Seven core helper ASTs and the entire execute flow excluding audit-status handling are unchanged. No real model run was repeated. Focused audit/core/lifecycle/publisher checks: 20 PASS.

README, job adapter notes and sanitized dry-run-summary.json now report LIVE_2_HELD_3. Old disabled-only deployment receipts are labelled historical. Original staging scripts intentionally refuse enabled configurations and are not instructions to overwrite the live deployment. One-off repair inputs with business-specific IDs/folders and source-bearing acceptance handoffs are excluded from the public source bundle.


## Final runner validation and public-source audit

**191 tests PASS, 0 failures, 0 errors, 0 skips; 44.485 seconds; zero real model calls.** This replaces the earlier 176-plus-focused counts as the final complete runner result. The initial stdin test launcher failed two Windows multiprocessing spawn fixtures; a proper guarded file/module launch passed all tests without a production code change. Both the original harness failure and final raw log are retained privately under C:/OmniAgent/runner/_test/final-runner-suite28.

The public-eligible runner bundle audit covered 85 files: no forbidden private artifact path, full approved signature/live voice match, or staged private business path. Private source-bearing handoff and one-off repair inputs are ignored. Raw voices/signatures, real packets, model logs, actual proof objects, snapshots, task XML and test outputs remain excluded. Unit schedule checks now use sanitized public status; runtime admission still verifies actual private proofs. Main owns staging/commit, and this worker has performed neither.

Cheap-model audit: the normal existing catalog still lacks numeric cost metadata. Actual gpt-5.6-luna Lucas/To Do quality proof is recorded; no cheapest-model assertion or extra benchmark. Procedures/skills are unchanged and fully read by host adapters; model prompts mark connector/Skill text as reference and repeat the authoritative no-tools contract before/after. CLI app/browser/action features and web search remain disabled; all tool-event attempts are rejected. Empty model cwd was verified. Source starts remain actual occurrence claims, never reservation fiction.

Known limits remain explicit: built-in discovery may be advertised despite disabled app/action features; system-skill installation can warn AccessDenied; per-call timeout cleanup is not a universal global deadline across every specialized source adapter; local CAS/locks are not distributed ETags. No actual auth UI or iOS installed acceptance is asserted.

Historical 22:15 writeback: source/deployed summaries said LIVE_2_HELD_3. The latest disposition is at the top: reply now qualifies for patched v62 but remains Disabled with a real public-release gate, rather than permanently closed after the two historical failures. No scheduled reply occurrence or three-day credit is claimed. Lorentz owns subsequent audit-provider qualification.
