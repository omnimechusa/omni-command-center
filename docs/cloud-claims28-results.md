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

Twenty-three local focused tests pass: strict identity/schema, replay and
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
It is **not** positive owner-created M365 request-to-receipt proof. That proof,
all-authoritative-writer deployment, current release admission and the Cloud
client's trusted receipt validation must pass before production activation.
No zero-duplicate guarantee is claimed while old journal writers remain local.

FK remains separate: technical coverage can qualify a staged CO candidate;
full routine LIVE remains false while its exact outputs require external
`Field Information/Field Knowledge` writes prohibited by the user's 3c CO-only
boundary. An existing Claude publisher may finish under its existing procedure.
There is no authorization here to widen library writes or acquire browser auth.
