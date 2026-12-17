R28 Cloud first-claim production control plane was enabled at 05:17 PT on
2026-12-17. The existing queue-watch source and deployed broker runtime are
frozen with exact backups and unchanged task XML. This work fired no native
shift, Claude process or business job, and created no production claim.

The natural own-source Hub readback at 07:00 PT was green with actual writer
LastGood `2026-12-17T15:00:12.948213+00:00`. This proves control-plane health,
not business-source freshness or native owner E2E. LOCAL evidence:
`C:/OmniAgent/local/broker-own-heartbeat-natural28.json`.

The transport uses the deployed Graph journal auth helper, existing new-vault
certificate signing, remote ETag CAS and direct Graph request/receipt I/O.
It writes no synced journal mirror. Request identity comes exclusively from
matching Graph creator/modifier AAD IDs bound to the two approved owners.
Unknown/app-created requests are rejected. Payload identity is forbidden.

The queue hook starts an independent broker-only helper before normal queue
work and cooperatively stops it afterward. This avoids starvation during the
existing synchronous queue worker's twenty-minute wait. The helper does not
invoke Claude or business work. `--check` starts no helper. Existing bootstrap,
queue body, task actions/triggers and IgnoreNew behavior are preserved.

Fifty local focused tests pass: strict identity/schema, replay and
immutable receipts, actual shared-consumer composition with synthetic inputs,
token preservation, progress/expiry fencing and source-hook structure. These
are local Windows/PC tests, not a claim that public CI replays this PC. The
local actual Hub Health-class test also proves fresh green and unchanged
overdue LastGood red. No required public CI command was broadened.

LOCAL evidence, excluded from public Git:

- `C:/OmniAgent/local/broker-final-freeze28.json`: current nine-file runtime
  source/deployment SHA256 match, tests, rollback receipts and remaining gate.
- `C:/OmniAgent/local/cloud-claim-current28.json`: operational status history.
- `C:/OmniAgent/local/cloud-claim-actual-proof28.json`: initial actual isolated
  Graph/KV proof. One concurrent claim winner, one test START, progress renew,
  finish, preserved existing test token, changed ETag, signed immutable receipt.
  Its app-denial retest records a disabled-harness no-op and the corrected test.
- `C:/OmniAgent/local/cloud-claim-final-proof28.json`: final transport retest,
  including remotely derived capability; consult status, never assume PASS.
- `C:/OmniAgent/local/cloud-claim-install28.json`: exact source paths, backups,
  original/installed SHA256 and equal before/after task XML hashes.

The actual Graph proof uses a synthetic host identity on an isolated journal.
It is **not** positive owner-created M365 request-to-receipt proof. Main's
explicit decision permits coordinated control-plane activation after the
technical proofs and all authoritative writer/proof hooks are ready; actual
owner connector E2E stays PENDING for the natural scheduled run. This is not
a new approval gate. Existing mailgraph and tenant-subscription CLI tokens
were inspected through their normal helpers: neither has a file-write grant;
neither route attempted a write, scope request or new login.
No distributed exactly-once guarantee is claimed for independent Cloud output
uploads. Every legacy individual-procedure journal-write step is overridden
centrally by claim/renew/finish requests; no direct whole-journal upload.

The production cutover callback and source hash manifest are LOCAL
`C:/OmniAgent/local/cloud-claim-production-ready28.json`. Locke/main invoked
the production callback within the coordinated journal-seam boundary. It backed
up exact runtime/control
file originals, publishes concrete central M365 instructions with conditional
Graph writes/readback, preserves JOB LIST bytes, and enables the existing pump.
It never creates a production START or invokes a task. Consult its actual
activation receipt: `C:/OmniAgent/local/cloud-claim-production-activation28.json`.
Hub preview/deployment remains Main's independent ownership; this work changed
no Azure setting or Hub flag.

An actual read-only source/admission check bound all 29 JOB LIST entries and
19 scheduled entries for the current day. The source dayplan was stale and
remained labelled stale; the claim planner preserved truthful source fail-open
while binding jobs/dates to the current authoritative JOB LIST. Actual local
and cloud journal byte hashes matched. No claim/event was created.

Independent broker health uses fixed source ID
`pc-cloud-claim-broker28-desktop-8gpdpu7`. LOCAL parent observer state is
`C:/OmniAgent/local/cloud-claim-health28.json`; registration/collector patch
handoff is `C:/OmniAgent/local/cloud-claim-heartbeat-handoff28.json`. Existing
task cadence is 120 seconds, helper polls every 15 seconds with bounded batches,
The broker now posts ONLY its own source after an actual Graph probe/tick,
using the existing enrollment and new-KV machine key in RAM. Delivery is bounded
to the initial attempt plus three retries and a circuit; failures are explicit
`SourceJobHealthpostFAIL` and retain actual LastGood. Once its first direct POST
succeeds, the slow collector stops racing this source: 69 sources remain
enrolled, with 68 collector sources plus the broker's own source. No whole
collector was called with an empty snapshot. Queue task result 0 never supplies
broker health. This amendment changed no Azure registration/configuration.

The separate genuine ValueError was traced to an actual expired/lost-claim
renewal at `consumer28.authorize_write`. Its expected fence now becomes a signed
request denial instead of aborting the broker; unexpected errors still surface.
Expiry is rechecked at each actual CAS mutation. The same captured request was
replayed against a journal clone before/after, with zero production journal PUTs.
LOCAL receipts: `broker-renew-fence-fix28.json`, `broker-failure-replay-before28.json`
and `broker-failure-replay28.json` under `C:/OmniAgent/local/`.

Exactly one native R30 `claude-eng` ticket is queued:
`broker-owner-probe28-20261217-d9f89298`. The certificate created only the ticket;
the existing native engineering run must create the probe request and inspect
the echoed owner/server-verified receipt without calculating hashes or RSA.
Native-owner **PROBE transport E2E passed**: the actual owner-created request
binds to the signed receipt `payload`, and the existing server signer verified
its RS256 signature and canonical request digest. Creator and modifier matched
the same already-approved owner. Signed probe results confirm actual Graph
authority, no journal mutation and no local journal mirror. The envelope root
has no request ID; comparing it there was not negative E2E evidence.

The native client wrote a schema-valid R30 done result marked **failed** because
the ticket incorrectly demanded one specific approved owner while the existing
connector used another approved owner. The ticket criterion was too strict;
the unchanged broker policy was satisfied. Preserve the native result rather
than relabelling it done. No reconnection, grant or second ticket is required.
The future queue helper now uses both originally approved owner pairs and binds
the echoed owner to the same trusted Graph creator/modifier. Five local tests
cover both approved owners, a foreign creator, mismatched creator/modifier and
spoofed payload identity. The original ticket and failed done were not rewritten.
One separate `PASS_TRANSPORT_ONLY` corrected-criterion verification receipt was
published under `dispatch/test/`, referencing original done and actual signed
probe evidence by hash without raw bodies or owner identifiers. LOCAL publication
record: `C:/OmniAgent/local/broker-corrected-criterion-publication28.json`.

Queue bookkeeping is complete. The earlier unsupported native-process metadata
gate was removed: valid terminal R30 done is the job completion contract.
Fresh same-ID failed done/original hashes, positive bound owner proof and stable
ticket bytes/ETag authorized a Graph PATCH If-Match move to the existing failed
folder, with conflict behavior fail. Actual HTTP 200 and final hash/path readback
confirm the original ticket is in failed and absent from running. The original
failed done is unchanged. No delete, overwrite, process-exit claim, new ticket or
job/model rerun occurred. A separate follow-up under dispatch/test updates the
cleanup state; the earlier corrected verification is retained as historical
evidence. LOCAL receipt: `C:/OmniAgent/local/broker-terminal-cleanup28.json`.
This proves neither an engineering delegated identity nor a new production
CLAIM/RENEW/FINISH cycle. No task was fired, defined or changed and the native
model was not switched. LOCAL evidence (not public Git artifacts):
`C:/OmniAgent/local/broker-native-ticket28.json` and
`C:/OmniAgent/local/broker-native-e2e-proof28.json`. Public documentation copies
no request/done bodies, owner identifiers, signatures, or credentials.

FK remains separate: technical coverage can qualify a staged CO candidate;
full routine LIVE remains false while its exact outputs require external
`Field Information/Field Knowledge` writes prohibited by the user's 3c CO-only
boundary. An existing Claude publisher may finish under its existing procedure.
There is no authorization here to widen library writes or acquire browser auth.
