R28 first-claim file RPC: production control plane enabled 2026-12-17 05:17 PT

Use the SharePoint connector's existing native file operations, through an
already available wrapper. Do not invent a new endpoint, task, token or login.
The connector operation IDs below are concrete. Positive native owner-created
request/receipt E2E remains PENDING the queued existing engineering run; it is
not an additional approval gate or evidence of business-source freshness.

Site (`dataset`): `https://omnimechusa.sharepoint.com/sites/OmniMech`.
Library: `Shared Documents`.

Central 3c overrides all legacy individual-procedure journal instructions:
**Any step saying append/write/upload gate/shift-journal.json uses
claim/renew/finish receipt protocol instead. Never write the journal directly
or upload a whole copy.** All other individual rules remain exact; the five
individual procedure files are untouched. Cloud coordination writes only
fixed `requests/<UUID>.json` files and polls receipts; Cloud never writes
receipts or journal copies.

1. Read the authoritative current gate/dayplan and unchanged JOB LIST. Preserve
   its exact job, shift and original scheduled PT occurrence. No arbitrary job
   names or invented occurrences. The server binds its own current JOB LIST,
   job/date and recovery entries; missing/stale source work fails open without
   inventing source freshness. All 29 Cloud jobs remain eligible by actual schedule;
   five PC adapters share their canonical occurrences, not a separate journal.
2. Generate a new canonical lowercase UUID `requestId`. Use SharePoint
   `CreateFile(dataset,folderPath,name,body)` exactly once, never overwrite.
   Production `folderPath` is
   `/Shared Documents/Open Construction Projects/Claude outputs/dispatch/claims28/requests`.
   The isolated test folder is supplied by the LOCAL current-state receipt;
   do not send test claims into production. `name` is `<requestId>.json`.
3. Poll SharePoint `GetFileContentByPath(dataset,path,inferContentType=false)`
   at `/Shared Documents/<same broker namespace>/receipts/<requestId>.json`.
   A 404 is pending, never permission to work. Poll boundedly for four minutes
   using the existing run's wait support. On timeout/invalid/denied receipt,
   stop: do not create START, bypass the broker, write journal locally or publish.
4. Check the immutable receipt's request ID, operation, namespace, verified actor,
   claim and result against the request. Require the canonical request digest
   to be present as server audit evidence; do NOT compute or independently
   compare SHA256 in the native client. A
   payload that merely says `processed` is insufficient. The server signs via
   the existing new-vault RSA key and verifies readback. Native client-side
   cryptographic verification is not claimed. Main authorizes coordinated
   activation after the technical proofs/all PC seams; actual native owner
   connector E2E is PENDING until the natural scheduled run, not a new gate.

Probe body (no work and no journal mutation):

```json
{"schemaVersion":1,"requestId":"<canonical UUID>","op":"probe"}
```

Claim body:

```json
{"schemaVersion":1,"requestId":"<new UUID>","op":"claim","job":"<exact actual JOB LIST entry>","scheduledDate":"YYYY-MM-DD","shift":"morning","occurrence":"<canonical original occurrence>","leaseSeconds":900}
```

The server derives the occurrence with the shared consumer. Ordinary jobs use
`date|canonical-job|shift`; five PC-bound jobs use their original PC slot. Reply
aliases collapse to `reply-drafts`, `todo-done-check` to
`todo-done-check-judgment`, and `lucas-filing-backstop` to `lucas-filing`.
PC recovery labels preserve the full `pc-handoff:<original occurrence>`.
The caller does not supply a journal path, owner identity or routing policy.

Only begin after confirmed `result.claimed=true`, with returned `claimId`,
`claimToken`, `leaseUntil` and `immutableOverallDeadline`. Store the capability
only within this run; never put it in logs or general business outputs. Lease
is at most 900 seconds; the server-issued overall deadline cannot be extended.

Renew with a new UUID only after a genuinely completed source/tool step or
validated result; never from time, token streams, PID/log growth or unchanged
cached work. Copy the original claim fields and occurrence. Add:

```json
{"op":"renew","claimId":"<returned>","claimToken":"<returned>","leaseSeconds":900,"completedProgressSequence":1,"completedProgressWitness":{"tool":"read_resource","source":"Open Construction Projects/Claude outputs/gate/dayplan.json","resultRef":"step:completed-dayplan-read"},"completedWorkKind":"completed-source","immutableOverallDeadline":"<exact original returned value>"}
```

This fragment is merged with `schemaVersion`, a new `requestId`, `job`,
`scheduledDate`, `shift`, `occurrence`. Sequence must equal prior+1 and digest
must change. Native Cloud supplies an actual completed-step witness; the broker
canonicalizes and computes its SHA256. No native calculator is required.
Witness fields are exactly `tool`, `source`, `resultRef`; use an allowed tool,
bounded drive-relative source/message identifier and a completed result/step
identifier, never a raw body, arbitrary URL/command, timer, PID, logs or stream.
Duplicate/nonadjacent witness replay is rejected. Legacy code/PC requests may
continue supplying `completedProgressDigest` unchanged. Allowed work kinds: `completed-source`, `validated-result`,
`completed-unit`. Retry an uncertain request with the SAME UUID/body; an
idempotent retry never extends the lease again. A new UUID cannot replay old
progress. Stop source continuation and ALL publication before lease expiry if
renewal is lost, rejected, uncertain or unavailable. Never revive expired work.

Before each permitted business-output write, require current confirmed lease
ownership, an unexpired lease and the original overall deadline. Stop before
publication if authority is lost or uncertain. Publish under the live claim,
then finish AFTER confirmed publication. Finish revokes continuation: never
finish first and then publish. Independent native connector uploads are not
server-fenced by this broker; multiple Cloud outputs are not atomic. On a
partial output or uncertain finish, report confirmed results and stop, without
blind upload replay or an exactly-once/atomic-multioutput claim.

Finish with a new UUID, the same occurrence and returned claim capability,
`op:"finish"`, `status:"done"` or `"failed"`, and a bounded nonsecret `reason`.
Do not use routine completion to claim an external publication that policy
blocked. A normal actionable FLAG may be valid output; technical qualification
and full routine activation remain distinct.

References: [SharePoint connector operations](https://learn.microsoft.com/en-us/connectors/sharepointonline/)
and [Graph fail-on-conflict upload sessions](https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession?view=graph-rest-1.0).
