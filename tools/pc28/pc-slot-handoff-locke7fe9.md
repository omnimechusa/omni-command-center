# Locke7fe9 ? certified PC slot / Claude handoff integration

Installed central owner: this worker. Runner consumer/registry/task/proofs remain Locke-owned and were not edited. No direct agent-message channel is available in this session; this shared handoff records the exact installed contract for Locke/main review. No peer acknowledgement is claimed.

## Installed now

- C:/OmniAgent/shifts/shifts.py SHA256 7f4c4eb7f1039f127b8549e3528cbe0cdbc476befd119d07dca249b76bc90426.
- New fallback_pc_slots28.py SHA256 fc3565b8ffbaae3427bde58a6da3f2c8d7f7ca97c068798c52c94b0501fabd22.
- Updated fallback_integration28.py supports both old snapshots and shared occurrence event receipts. Original completed journal stamps remain unbound.
- Exact before-edit central backup: C:\OmniAgent\round28-backups\pc-slots28-20261217T044130115211Z\shifts.py. Before SHA256 7560b27cc6fc7da3b6b120587ddcc04158f9c6bbbc37c4f6e05f9bb25d0038a2. Integration helper original is backed up in the same directory; slot-installation-receipt.json lists both paths/hashes.
- Existing task and synced-I/O bootstrap retained. No job/task enabled, task definitions edited, model selected, credential read/changed, runner source edited, source sent or business output published.

## Admission and scheduling contract

Admission rereads actual runner/jobs.json, exact normal Task Scheduler enabled/action/job/times metadata, and the runner-owned job proof. Required: job.enabled=true; actual one-action task enabled and targeting the same fixed run_job.ps1 -Job; no blockers; approvedModel; proof job/model match plus substanceMatch/qualityAcceptance/realInputsReviewed=true and sourceHashes. A disabled or uncertified job acquires no routing ledger record and its ordinary Claude/source gate is not suppressed. Task/proof absence and invalid metadata fail open.

Slots match consumer28.SLOTS: reply 05:40 / 12:55 / 19:05; To Do 05:45; FK delta 12:55 / 19:05; Lucas 19:10; Ideas 19:15. Default grace is ten minutes (job fallbackGraceMinutes may bound it to 1?30). Thus the 05:30 / 12:50 / 19:00 Claude starts defer certified PC work until 05:50 / 13:05 / 19:15 for replies and 05:55 for To Do.

The source has_work remains untouched. Routing fields: dispatchState=delegated-awaiting-PC, claude_has_work=false, delegatedOccurrence, pcSlot, pcGraceUntil. Both current dayplan and per-job fallback gate receive those fields. The local C:/OmniAgent/shifts/pc-delegations28.json ledger records only original occurrence/certificate/deadline/procedure/observation metadata; it is NOT a journal START, claim or completed job. No ledger is created merely for disabled jobs. Normal plan task publishes it only when there is an actual eligible delegation.

## Shared journal / actual starts

Central remaining() now calls the existing runner consumer through the slot filter, preserving first-claim/slot/date semantics and legacy no-replay rules. Central dispatch reserves only dispatcher state through the SAME storage.update cooperative lock as the runner; whole-file journal overwrite was removed. No jobs are claimed at shift fire. Actual journal START rechecks routing and returns code 3 with no journal write before the PC deadline. A real Claude START uses consumer28.claim_occurrence and returns a claimId; DONE/FAILED require --claim-id and consumer28.finish_occurrence. Explicit START captures complete fresh input fingerprints only after obtaining the real claim. Recovery of an old occurrence is never rebound to a new source/date/slot.

After slot+grace, failed PC or missing verified completion becomes pc-handoff:<original-date>|<canonical-job>|<original-slot>, carried into an existing retry/next shift. Fresh heartbeats with an unexpired bounded lease keep the PC running; stale/missing heartbeat or expired lease allows recovery. A liveVerified PC DONE suppresses only that occurrence. A missed-job observation is appended ONLY when Claude actually attempts the recovery START; it is status=handoff, observationOnly=true, never a fake started row. This revokes late PC write authority through the existing latest-event protocol. The actual Claude claim then uses the exact original occurrence and may recover once. A failed Claude recovery is not automatically replayed.

The existing dispatcher message now explicitly describes delegated-awaiting-PC / claude_has_work=false and requires the shared first-claim route; it still invokes only the original shift transport. JOB LIST, procedures and scheduled Claude definitions were not removed or edited. Next-day plans remain provisional; real admission and source checks happen on the actual day.

## Locke/common writer coordination required before enabling

The common connector-facing Claude bridge MUST use the same first-claim/returned-claimId handler (central shifts.py journal --phase started; --phase done/failed --claim-id). Direct connector journal writes do not obtain this authority or create fingerprint receipts. Preserve gateInput28 on completion. Use pending pc-handoff labels exactly, rather than recomputing a current slot. Keep the three-clean-live-date cutover requirement; this routing is not removal of a procedure. Do not apply the old shifts-central-consumer.patch blindly: its behavior is now merged with the corrected 29-entry planner, gate adapters, guard and central receipt binding. All runner-owned sources remain byte-untouched by this worker.

## Proof and actual current state

44 unique focused tests pass: 40 test_fallback* tests plus 4 central slot tests. Includes morning/midday/evening pre-slot deferral; disabled/no-proof admission; no source-false or journal START during deferral; exact grace boundary; fresh heartbeat versus expired lease; failed/missing PC; cross-day original occurrence; actual central START/claim-ID completion; no automatic replay; shared journal shapes and fingerprint binding. Journal/claim tests use isolated temporary fixtures only.

Actual installed dry run returned 0: 18 current jobs; 0 eligible PC jobs; 0 delegated jobs. The live jobs registry and all five actual Codex tasks are disabled/unapproved, so nothing is falsely skipped/reserved and no quota saving from delegation is claimed yet. Ordinary actual queue/source adapters remain active (including four unresolved replies rather than seventeen already-completed packets).

Evidence: evidence-fallback28/slot-installed-current-dryrun.json (real read-only admission/plan); slot-window-proof.json (explicitly synthetic certificates/timing); slot-installation-receipt.json (exact backups and installed hashes). No actual live claim, journal mutation, delegation ledger, task invocation, business publication or synthetic certification was produced by this verification.
# Addon4 urgent reply release admission — DEPLOYED

Dewey installed only `C:/OmniAgent/shifts/fallback_pc_slots28.py` from the tested repo helper. Locke's `consumer28.py`, `reply_release28.py` and `run.py` were not edited. No fallback source touch is pending from Dewey.

Actual read-only `check_release` reports v61, allowed=false. Certified/Enabled remains a factual separate flag; eligibility is false. Both 05:30 simulation and actual published 12/17 dayplan keep original morning reply Claude-eligible, exclude reply from shared PC routing and create no START/claim. Closed/missing/GET-error readiness cannot reserve 05:40. Existing stale no-event reservations do not generate fake missed-PC handoffs; real events/claims retain their original protection.

14 routing tests PASS. Exact before backup and source hashes: `evidence-fallback28/release-routing-installation.json`. Existing task XML before/after hashes match. Actual writer `plan --gates-only` ran once; journal hash unchanged. Initial cloud read observed sync lag (preserved in `release-routing-publication.json`); subsequent GET-only verification in `release-routing-cloud-recheck.json` proves all3 HTTP200 exact matches: current plan, dated plan and morning reply gate. No second writer run, procedure/definition edit, Claude fire or release/installed-client adoption claim. Normal 05:25 writer rechecks actual release again; no prediction of Morning deployment is made.

