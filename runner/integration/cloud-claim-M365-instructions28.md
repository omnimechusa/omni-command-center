R28 first-claim file RPC: concrete M365 operations (production not yet enabled)

Use the SharePoint connector's existing native file operations, through an
already available wrapper. Do not invent a new endpoint, task, token or login.
The connector operation IDs below are concrete; the deployed wrapper's exposed
tool name and a positive owner-created request remain integration proof gates.

Site (`dataset`): `https://omnimechusa.sharepoint.com/sites/OmniMech`.
Library: `Shared Documents`.

1. Read the authoritative current gate/dayplan and unchanged JOB LIST. Preserve
   its exact job, shift and original scheduled PT occurrence. No arbitrary job
   names or invented occurrences. The server admits only its own fresh dayplan
   jobs/recovery entries. All 29 Cloud jobs are eligible by actual schedule;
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
4. Require the immutable receipt's request ID, canonical request hash, namespace,
   verified actor and signature to match the request and trusted broker. A
   payload that merely says `processed` is insufficient. The server signs via
   the existing new-vault RSA key and verifies readback. Client-side trusted
   receipt verification is a remaining production integration requirement;
   native file-read alone is not cryptographic verification.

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
{"op":"renew","claimId":"<returned>","claimToken":"<returned>","leaseSeconds":900,"completedProgressSequence":1,"completedProgressDigest":"<SHA256 of actual completed-step receipt>","completedWorkKind":"validated-result","immutableOverallDeadline":"<exact original returned value>"}
```

This fragment is merged with `schemaVersion`, a new `requestId`, `job`,
`scheduledDate`, `shift`, `occurrence`. Sequence must equal prior+1 and digest
must change. Allowed work kinds: `completed-source`, `validated-result`,
`completed-unit`. Retry an uncertain request with the SAME UUID/body; an
idempotent retry never extends the lease again. A new UUID cannot replay old
progress. Stop source continuation and ALL publication before lease expiry if
renewal is lost, rejected, uncertain or unavailable. Never revive expired work.

Finish with a new UUID, the same occurrence and returned claim capability,
`op:"finish"`, `status:"done"` or `"failed"`, and a bounded nonsecret `reason`.
Do not use routine completion to claim an external publication that policy
blocked. A normal actionable FLAG may be valid output; technical qualification
and full routine activation remain distinct.

References: [SharePoint connector operations](https://learn.microsoft.com/en-us/connectors/sharepointonline/)
and [Graph fail-on-conflict upload sessions](https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession?view=graph-rest-1.0).
