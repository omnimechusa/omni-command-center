R28 Cloud first-claim broker is installed in the existing queue-watch source,
with exact before-edit backup and unchanged task XML. Production remains off.
No native shift, Claude process, business job or production claim was fired.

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

Thirty-three local focused tests pass: strict identity/schema, replay and
immutable receipts, actual shared-consumer composition with synthetic inputs,
token preservation, progress/expiry fencing and source-hook structure. These
are local tests, not a claim that public CI replays this PC.

LOCAL evidence, excluded from public Git:

- `C:/OmniAgent/local/cloud-claim-current28.json`: current readiness and exact
  isolated M365 request/poll contract. Test availability is distinct from prod.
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
No zero-duplicate guarantee is claimed while old journal writers remain local.

The production cutover callback and source hash manifest are LOCAL
`C:/OmniAgent/local/cloud-claim-production-ready28.json`. Locke/main calls
`tools/pc28/cloud_claim_production28.py --activate` within the coordinated
boundary after activating all journal seams. It backs up exact runtime/control
file originals, publishes concrete central M365 instructions with conditional
Graph writes/readback, preserves JOB LIST bytes, and enables the existing pump.
It never creates a production START or invokes a task. Consult its actual
activation receipt before claiming it ran. Hub rollout is independent and off.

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
and the independent collector observation policy is at most 300 seconds.
Long/missed observation is reported stale, not converted into a fresh LastGood.
Success requires actual Graph authority plus broker processing. Queue task
result 0 never supplies broker health. Azure registration and active heartbeat
configuration/collector remain unchanged pending Main after the harness freeze.

FK remains separate: technical coverage can qualify a staged CO candidate;
full routine LIVE remains false while its exact outputs require external
`Field Information/Field Knowledge` writes prohibited by the user's 3c CO-only
boundary. An existing Claude publisher may finish under its existing procedure.
There is no authorization here to widen library writes or acquire browser auth.
