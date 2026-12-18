# Cloud first-claim handoff — interface only, not deployed

CURRENT 04:41 PT: Graph CAS source and inactive Croot helpers now exist. See C:/OmniAgent/local/graph-journal-current28.json and graph-journal-interface28.json for the concrete API. Source storage/publisher and generated runtime21 seams are tested but NOT deployed. Production/test config remains disabled at last read. The earlier local-only description below records the pre-cutover baseline, not the new helper implementation. No production Graph CAS/request E2E is claimed. Main/Dewey own one quiescent complete cutover; never install hooks early. Scheduler PT5M is an independently verified mandatory runtime cutover issue; five pure planner tests pass and no task setting has been changed.


The current runner implements local cross-process locking plus filesystem compare/retry. Equality between the local and SharePoint journal is a synchronization observation, not a distributed first-claim guarantee. No Graph ETag transport is installed by this worker.

## Actual integration points

- `runner/src/storage.py:update(path, mutate, default=None)` reads local bytes, runs the mutator, rereads local bytes and atomically replaces the local file under a local lock. It has no cloud revision or HTTP conditional request.
- `consumer28.claim_occurrence()` and `finish_occurrence()` each finish with `update(path, merge)`. Their existing occurrence/first-claim/lease and failed-to-Claude logic should remain the decision functions; replace only the journal transaction boundary after coordination.
- `reply_release28.blocked_handoff()` also uses `storage.update`. It must participate in the same authoritative journal protocol, preserving an existing Claude claim and never synthesizing START.
- `shifts.py` imports `storage.update` for dispatcher state. `fallback_pc_slots28.journal_action()` reaches the same consumer for actual job claims. A PC-only backend change would leave the other writer outside the concurrency boundary.
- `publish.py` currently authorizes against journal bytes read from the local path. Cloud first-claim deployment must also specify how those claim/lease checks obtain fresh authoritative state; first claim alone is not proof of distributed publication safety.

## Proposed host interface for Main/Dewey review

```text
read_authoritative() -> {
  document, revision, contentSha256, resourceIdentity
}

transact(expectedRevision, expectedContentSha256, mutate) -> {
  committedRevision, committedContentSha256, result
}
```

The host obtains a fresh authoritative snapshot, evaluates the existing pure claim/finish mutator against that snapshot, and conditionally commits only if that exact cloud revision is still current. A conflict must discard the attempted mutation, reread and rerun the same decision using the same run/claim identity. The losing claimant receives the current disposition and must not invoke its model or publish. Bound retries; transport failure means unavailable, never a successful local-only fallback.

This describes a required atomic operation, not an invented deployed HTTP endpoint. Main/Dewey must identify and prove the selected Graph-ETag or broker operation and its conditional semantics before deployment. The existing GET-only source bridge does not establish write/claim capability and must not be silently widened. No new credentials/scopes or auth UI are proposed.

## Renewal contract needed by the runtime owner

```text
renew_current_claim(
  occurrence, claimId, actor,
  completedProgressSequence, completedProgressDigest,
  requestedLeaseSeconds, immutableOverallDeadline
) -> {
  renewed, occurrence, claimId, leaseUntil,
  committedRevision, completedProgressSequence
}
```

Run this decision inside the same authoritative transaction as first-claim/finish. Require the latest matching claimId/owner, a working status, an unexpired existing lease and overall deadline, and a strictly newer completed-progress sequence. Do not revive an expired claim, renew a handed-off/terminal claim or extend beyond the original overall deadline. An idempotent retry of the same sequence may return its already-committed result without extending the lease again. Return confirmed authoritative revision/readback, not a local optimistic timestamp.

The host supervisor will request renewal only after trusted host source completion or accepted typed model-result progress. It will not renew from timer ticks, token streaming, a merely running PID, log growth, unchanged cached sources or an unvalidated model message. Timers enforce inactivity/hard deadlines and cancel work; they do not generate progress. The candidate process cannot publish business outputs. Lost, expired, rejected or uncertain renewal fences source continuation and publication; no local renewal fallback. Existing prepublication claim authorization needs the same authoritative backend.

Coordination status: runtime owner is preparing an independent supervisor and fixture tests. Shared `run.py`/`consumer28.py` integration and deployment must be coordinated with Main/Dewey/Volta; no cloud transport or production renewal is being installed by that preparation. The literal `renew_current_claim` name above is the requested interface, not a claim that an endpoint already exists.

Preserve the full fresh authoritative document and every unrelated field. Claim/terminal operations may append only their legitimate occurrence events; never replace cloud history from a stale local copy or rewrite previous rows. Read back the committed revision/content before returning claim success. Update a local mirror only as a cache after confirmed cloud commit; failure to mirror must never resurrect write authority or undo another writer's event.

## Required proof before coordinated cutover

1. Use an isolated explicit fixture resource, never the production journal, to show two clients reading one revision: exactly one conditional mutation commits, and the loser rereads the winner. No production/scheduled START for this test.
2. Prove conflict retries preserve unrelated rows/fields and an existing Claude claim, and transport errors never fall back to local success.
3. Prove idempotent retry after an uncertain response with the same run/claim identity; no duplicate START or duplicate action.
4. Route PC claim, terminal/handoff, central Claude claim and dispatcher updates through the same authoritative transaction boundary. Keep original PT occurrence identity and existing first-claim recovery behavior.
5. Capture pre/post authoritative revision and content hashes plus actual local mirror readback. Do not infer mutual exclusion from a one-time equality check or assume another writer is paused.
6. Verify prepublication claim/lease validation against the authoritative store and report remaining multi-file WAL/conditional-write limitations honestly. Do not claim a multi-file distributed transaction.

The current release gate must remain independent: public v61 leaves ordinary Claude 05:30 work eligible and PC ineligible. Keep the task armed; do not invent a START or a completed occurrence while transport/release checks are unavailable. Any change to certified host code requires the explicit proof amendment and coordination already used for the wire-only amendment.

## Completed wire gate handoff

Authority: `C:/OmniAgent/runner/proofs/main-reply-wire-hashes28.json`.

Deployment snapshot: `C:/OmniAgent/runner/snapshots/reply-wire-binding-20261217-030823/`.

Amendment/readback: `C:/OmniAgent/runner/proofs/reply-wire-amendment28.json` and `reply-wire-amendment-readback28.json`.

All four approved public Git-blob LF byte streams pass simulated v62; one-byte/CRLF/BOM/whitespace alterations are rejected. Raw working-tree QA hashes are retained and UI bytes were not changed. Six release tests and six installed central-routing cases passed. Actual public v61 remained closed; central PC eligibility was false and the ordinary Claude 05:30 job remained pending with zero reservations. No model, business-output write, task change, Git write or journal transport deployment was performed for this handoff.
