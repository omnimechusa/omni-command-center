> Historical proposal. Superseded by [installed results](fallback-gates28-results.md) and the new source adapters/central integration.

# PC fallback gates: code-only proposal, awaiting RAW27 completion

No deployment, live publication, PC job execution, task definition change, Claude trigger, credential access or R28 UI change occurred. All changes/evidence stay in tools/pc28. Existing source files were read only; no source copies, recursive scans, RAW27 reads, phone database reads or hydration of offline inputs occur in the candidate.

## Result and current limit

All 29 shift/job entries from the current full JOB LIST are represented. The actual old parser emits 26; its silent omissions are midday--field-knowledge-delta, evening--lucas-filing, evening--field-knowledge-delta. Numbered letters now preserve the 2 -> 2b -> 3 and 1 -> 1b -> 1c -> 2 order. Thursday closeout-weekly precedes closeout-builder in the same shift; Thursday/Friday wrapups stay first in EVENING. Nothing in NOT SCHEDULED is added.

Twelve focused tests pass. Two independently collected repo candidates each match the original unchanged PC make_plan/gate_status/applicable functions on every compared field and array position for December 16, 17 and 23. The original functions were compiled in memory with file reads replaced by the same candidate gate snapshots; no live entrypoint, lock, journal or publication function ran. This is code-only differential proof, NOT two scheduled PC/cloud runs or live quota savings.

Between candidate runs: 138 raw observation-clock differences, zero other differences. Every raw path is retained in verification.json; timestamps were not rewritten to claim byte identity.

Current reads return 28 source_missing_stale_incomplete_or_unproven, 1 source_reports_pending_work. All 29 gates therefore currently have has_work=true. Missing/full-source coverage, stale source gates, or an unacknowledged change cannot be relabeled empty to save quota. Twenty-two entries lack a verified full-source adapter (including mandatory calendar jobs); seven can consult existing legacy gate files, subject to real freshness/completeness. Mandatory permit checks, quarterly financing and wrapups never skip solely because content hashes are unchanged. No quota reduction is claimed yet.

## Design and fail-open behavior

- parse_rules reads the last JOB LIST from the full current shift-rules file. Full rules and JOB LIST hashes are separate; changes anywhere in rules or procedure content re-arm work. Day/month rules, procedures, mode wording, shift/order and existing configuration fields remain attached. Unknown numbered entries or duplicate identities reject the candidate; retain the last-good live plan, whose existing stale-plan fail-open still applies.
- Every (shift,job) gets gate/fallback28/<shift>--<job>.json. Freshness is 0 <= age < 2 hours. Missing, malformed, future, stale, blocked, incomplete, unverified coverage or duplicate source IDs => has_work=true. Future previews keep the actual generation/check time and are provisional with all jobs fail-open.
- Real fixed-path bounded file contents feed SHA256; mtime is used only to detect concurrent mutation, never as completeness proof. Source failures or >2 MB inputs fail open. Existing authoritative gate payloads exclude only their top-level checked_at from their input hash; all work records, truncation, other timestamps and flags remain hashed. Hints are explicitly not complete source coverage. No arbitrary file roots/API paths or task invocation switches.
- A complete source reporting pending work remains true. A poll cannot consume work or advance a baseline. Only an explicit DONE receipt for the same day, shift/job and exact input fingerprint permits inputs_unchanged_since_done; started/failed, old-day, another shift or another fingerprint does not. Changed, removed or newly empty complete input sets change the hash and re-arm the job. Existing started/done/failed journal replay protection remains separately authoritative; no automatic retry is added.
- prepare_publication returns 29 bounded gate artifacts plus current dated plan, provisional next-day plan and gate/dayplan.json (32 artifacts total). It performs zero writes and changes no receipts. The current plan includes the same nextDayPlan reference/hash layout as the existing publisher. Gates and future plan would be written before replacing dayplan.json last, using the existing atomic writer/lock.

## Calendar coverage: every roster entry

**December 17, 2026 is Thursday.** Wednesday coverage is explicitly checked for December 16 and the next Wednesday, December 23. Thursday has 19 due jobs; Wednesday has 18. Every non-due entry is retained in this audit with its exact rule rather than silently omitted.

| Shift / job | Day rule | Wed 12/16 | Thu 12/17 | Wed 12/23 | Source policy |
| --- | --- | --- | --- | --- | --- |
| morning--field-knowledge-sync | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| morning--todo-done-check-judgment | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| morning--reply-drafts-morning | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| morning--permit-check | Mon-Fri | due | due | due | mandatory calendar; source failures stay visible |
| morning--sop-sync | Tue | not due | not due | not due | bounded hints; full coverage unproven => fail open |
| morning--pe-drift | Tue | not due | not due | not due | bounded hints; full coverage unproven => fail open |
| morning--closeout-weekly | Thu | not due | due | not due | existing closeout gate + procedure hash |
| morning--closeout-builder | Thu | not due | due | not due | existing closeout gate + procedure hash |
| morning--quarterly-financing | Jan/Apr/Jul/Oct 5th | not due | not due | not due | mandatory calendar; source failures stay visible |
| midday--wrapup-mon-wed | Mon/Tue/Wed | due | not due | due | mandatory calendar; source failures stay visible |
| midday--bid-refresh | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| midday--bidboard-builder | Mon-Fri | due | due | due | existing bidboard gate + procedure hash |
| midday--field-knowledge-delta | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| midday--reply-drafts-midday | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| midday--city-pages | Wed | due | not due | due | bounded hints; full coverage unproven => fail open |
| evening--wrapup-thu | Thu | not due | due | not due | mandatory calendar; source failures stay visible |
| evening--wrapup-fri | Fri | not due | not due | not due | mandatory calendar; source failures stay visible |
| evening--bid-refresh-evening | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| evening--lucas-filing | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| evening--field-knowledge-delta | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| evening--reply-drafts-evening | Mon-Fri | due | due | due | bounded hints; full coverage unproven => fail open |
| evening--content-nightly | Sun-Thu | due | due | due | existing content gate + procedure hash |
| evening--folder-manual-watch | Mon-Fri | due | due | due | existing folder-sync gate + procedure hash |
| evening--site-check-chrome | Mon/Wed/Fri | due | not due | due | bounded hints; full coverage unproven => fail open |
| evening--systems-review | Tue | not due | not due | not due | existing systems gate + procedure hash |
| evening--tool-purchase | Thu | not due | due | not due | bounded hints; full coverage unproven => fail open |
| evening--content-weekly | Fri | not due | not due | not due | bounded hints; full coverage unproven => fail open |
| evening--pricer | Sun | not due | not due | not due | existing pricer gate + procedure hash |
| evening--ideas-judgment-r27 | Mon-Sun | due | due | due | bounded hints; full coverage unproven => fail open |

## Proposed deployment after main declares RAW27 complete (NOT performed)

1. Main reviews the candidate, source-coverage table and both code-only receipts. Capture exact before-edit copies/hashes of C:/OmniAgent/shifts/{shifts.py,shift_rules26.py,dayplan26.py} and config into main-approved LOCAL backup storage; record the deployed module hash. No synced/raw/phone source copy and no task change. Current inspected PC planner hash is c0ab894ec9e78f9fedff5fbed7d80e75d52d9b8a85031bc00bec94b0944503c9.
2. Reuse the existing **Omni shift dayplan** task and its current 05:25, 12:45, 18:55 PT triggers. Install the reviewed candidate helper under C:/OmniAgent/shifts. Main source integration: delegate rule parsing to parse_rules; call prepare_publication under the existing plan lock; retain project-doc mirroring/error handling; publish returned gate and dated-plan artifacts atomically, then dayplan.json last. Dispatch/retry continue using the existing journal and three Claude shifts. No new scheduled Claude/Windows task, definition edit or procedure rewrite.
3. Resolve source coverage per job before any quota skip. Existing six gate types remain existing producers, not tasks launched by this module. Open portals, full Inbox/thread coverage, live project-doc revision checks, employee sync and idea-review inputs are not proven complete by a small hint file. RAW27 stays excluded until main supplies a reviewed bounded completion/status feed from its local-cache fix.
4. Existing journal entries do not prove the new input fingerprint. Main must wire explicit start/done fingerprint receipts in the existing journal/PC completion path; do NOT manufacture them from a recent timestamp or an old done entry. Until that handshake is demonstrated, no inputs-unchanged skip is earned. Receipts remain local at a main-approved path and polling never updates them. Keep original journal no-replay/approval/safety rules.
5. After main authorizes publication, compare the actual published dayplan/gates against the corrected JOB LIST and two actual existing-task runs. Those live proofs are still zero. Verify all 29 identities, 19 Thursday due jobs, Wednesday FIRST wrapup/city-pages/site-check, current/future date semantics, array order and stale/missing fail-open readback. Only then assess measured quota reduction. Do not use these code-only matches as actual deployment/cutover proof.

## Reproduce without live writes

```powershell
C:/OmniAgent/runner/.venv28/Scripts/python.exe -B -m unittest discover -s tools/pc28 -p test_fallback_gates28.py -q
C:/OmniAgent/runner/.venv28/Scripts/python.exe -B tools/pc28/fallback_gates28.py --output tools/pc28/evidence-fallback28/candidate-run1.json
C:/OmniAgent/runner/.venv28/Scripts/python.exe -B tools/pc28/fallback_gates28.py --output tools/pc28/evidence-fallback28/candidate-run2.json
C:/OmniAgent/runner/.venv28/Scripts/python.exe -B tools/pc28/verify_fallback28.py
```

Candidate CLI refuses output outside repo tools/pc28/evidence-fallback28. It has no live publish/run mode. Verification and candidates contain only gate decisions, path references, procedure/roster metadata and hashes, not mail/text/phone record contents or credentials.

## Reviewable files and hashes

| File | SHA256 |
| --- | --- |
| fallback_gates28.py | 57d67e9365f04c224dfeab9d0eb915c7a389cb25f1ffb3f4feb956d3c9029664 |
| test_fallback_gates28.py | 3fac19d8b937a778adedeb2d58a99fd841567199ebde4fd450654bf62f163527 |
| verify_fallback28.py | 968e4852280ef9467f6a80f7978c5c970596b302c479ce7840c6ac6d233e21ac |
| evidence-fallback28/candidate-run1.json | 4c759d56f162437e9efeb6420ec82095273e4528bc822b73c40dcd684dc329de |
| evidence-fallback28/candidate-run2.json | cf2b890ecf0e362c77c747457ff0d42dd1cb675d48f0efc8ee66dc2f76f3de31 |
| evidence-fallback28/verification.json | a98c2b8114f83ebb93bf343e63392f5c13bed545f72b349464b3e7afef0541a3 |
