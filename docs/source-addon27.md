# Round27 addon1: source-limited audit

Current as of 2026-12-16. This addon changes only the source runner, its self-update source, the authorized app5/app17 reader path, tests and audit artifacts. A report line was explicitly requested in the follow-up. Other working-tree changes were left alone. No sends, new scopes/consent, task changes, credential replacement/harvesting, historical manifest edits or BuildOps business writes occurred.

## E2: actual login and source limits

`py tools/pc27/photo_refresh27.py --check-login` returned `ok=false`, `needsSignIn=true` at 21:07 UTC: stored runner signed out; owner login required. No interactive login or photo main was run. After Tom signs in, the user has already authorized the read-only photo pull; no additional approval is required. No real new photo or true visit success is claimed.

The check uses the existing runner browser helper headlessly and its boolean session predicate, disables process closing/profile-lock deletion, suppresses underlying stdout/stderr, closes its context and prints only sanitized status. It does not invoke photo main, catalog reads, credential loader, mail, backfill or shared status writer. Browser profile runtime files may change normally. Existing full-pull mode still writes exports/state/status; it was not invoked.

Writer: only explicit nonblank attachment `visitId`/`visit_id` enters service `visit_id`; conflicting aliases yield null, missing IDs yield null. Construction rows yield null because that collected source has no visit relation. No visit is inferred from job, date, attachment ID, report ID or PDF. Existing manifests remain untouched. Whether actual BuildOps attachments expose either visit field remains unproven while signed out.

Reader: `app17.js` propagates only source `report.visit_id` and `report.visitId` into lazy photo JSON. Its `id` remains a report-record ID and is never promoted to a visit ID. `app5.js` compares true visit aliases on both target and photo. Conflicting aliases fail closed; known visit mismatches are excluded before any report/job-day fallback. Equal known visits produce visit scope. Exact `photo.reportId === report.id` produces separate report scope. If the target visit is unknown and no exact report relation is available, exact service filename job/date matching retains a gallery labeled job/day, including photos that carry their own visit ID. Such photos are not claimed to belong to this report's visit. Construction filename/report matching is preserved. Direct report photo URLs remain report-scoped unless both sides explicitly identify the same visit; explicit conflicts/mismatches are excluded there too.

## Persistent writer deployment and backups

Installed runner: `%LOCALAPPDATA%/OmniJobBoard/photo_pull.py`. Shared self-update source: `%USERPROFILE%/Omni Mechanical Inc/OmniMech - Documents/Marketing/Social Media/BuildOps Photos/_script/photo_pull.py`.

Applied the same three fail-closed source substitutions to the shared upstream source after capturing an exact pre-edit byte backup. Checked the reviewed old hash immediately before replacement; no differing user source was overwritten. The actual upstream file used LF, not CRLF: all 458 LF endings remain exact (0 CRLF before/after). Installed CRLF and shared LF sources match after newline normalization. A future self-update copying the current shared source therefore preserves effective writer code. The updater and photo main were not invoked. The reviewed helper is idempotent, and tests also verify preservation when applying it to CRLF source.

| File | Role | SHA-256 |
| --- | --- | --- |
| `%LOCALAPPDATA%/OmniJobBoard/photo_pull.py` | installed patched runner | `2f3c5c03766dcd5e276d5c470be5d1a65abf5406e2812fc0c39e7d15f71873ba` |
| `C:/OmniAgent/round27-backups/photo_pull.pre-addon27.reconstructed-20261216T211440Z.py` | reconstructed original by exact reverse of three reviewed replacements; not a captured pre-edit backup | `0e0a5fe26838f38287974b2bb0c35f23185f28ca62c5dc082eb4227d436e2408` |
| `C:/OmniAgent/round27-backups/photo_pull.installed-addon27-20261216T211440Z.py` | byte-identical snapshot of live patched runner | `2f3c5c03766dcd5e276d5c470be5d1a65abf5406e2812fc0c39e7d15f71873ba` |
| `C:/OmniAgent/round27-backups/photo_pull.upstream-before-addon27-20261216T211914Z.py` | genuine exact BEFORE-edit upstream backup | `7cee2510a42a765ec0f43013a95095dfb78e75d5f991a444337fb2e2aa3327ce` |
| `%USERPROFILE%/Omni Mechanical Inc/OmniMech - Documents/Marketing/Social Media/BuildOps Photos/_script/photo_pull.py` | deployed shared self-update source | `fe5de503feaba877ffbd4318667e59415f88f16ceb159a728588a2fff708f70e` |

The installed-original rollback file is honestly reconstructed by reversing exactly three substitutions; it is not a captured original backup. Its text matched the pre-edit upstream after newline normalization. The genuine upstream backup above was captured before the shared edit and has its exact original bytes. Earlier installed snapshots also remain under `%LOCALAPPDATA%/OmniJobBoard/backups/source-addon27-20261216T211348Z/`.

Public source diff: `tools/pc27/photo-provenance27.patch` (SHA-256 `b9439462fd7f6e00e8f003348be6e663f58fbca6ef30835a62b461971e492c24`). It contains only the three writer substitutions, using the upstream source's LF endings. The idempotent helper `tools/pc27/photo_provenance27.py` refuses unrecognized source shapes. Machine-readable deployment inventory: `docs/evidence-27/source-addon27-deployment.json`; local upstream receipt sits beside the exact upstream backup. Earlier local receipts describe their own earlier snapshots.

Requested report line: shared self-update source now retains explicit visit provenance, with exact upstream before-edit backup/hash and effective-source comparison; app17/app5 distinguish report IDs from visit IDs. Fixture checks pass; actual BuildOps photo export remains blocked. No acceptance rating was upgraded.

## J1: current PC25cac Graph scope

The existing report identifies PC25cac as the PC Scripts registration used by `C:/OmniAgent/common/mailgraph.py`, separate from Command Center. `tools/pc27/teams_scope27.py` calls its normal `_token(interactive=False)` helper with the unchanged scope list. Only current `scp` metadata is emitted, with no token, private claims, account identifiers or cache contents logged/saved. Any ordinary silent refresh/cache persistence remains inside that normal helper. No new scope or interactive flow was requested.

Observed current `scp`: `Calendars.ReadWrite Mail.Read.Shared Mail.ReadWrite Mail.Send Mail.Send.Shared User.Read email openid profile`. No `Chat.Read`, `Chat.ReadWrite` or `Chat.Read.All` is present. This establishes the current delegated token's permissions, not a directory-wide consent inventory.

| Endpoint | Current Microsoft v1.0 documentation |
| --- | --- |
| `GET /me/chats` | Delegated work/school: `Chat.ReadBasic`, `Chat.Read`, or `Chat.ReadWrite`. |
| `GET /me/chats?$expand=messages` | Messages expansion is not supported/documented here. Supported expansions: members and lastMessagePreview. |
| `GET /chats/{id}/messages` | Least delegated permission: `Chat.Read`; higher delegated: `Chat.ReadWrite`. Application permissions are separate: resource-specific `ChatMessage.Read.Chat`, or broader `Chat.Read.All`/`Chat.ReadWrite.All`. |

Exact missing least-privilege permission for the existing delegated PC workflow: **Microsoft Graph delegated `Chat.Read` on PC25cac**, usable in the normal helper's token. `Chat.ReadBasic` alone does not authorize message-body collection. Application `Chat.Read.All` is not a delegated `scp` substitute; `/me` requires a signed-in user. No alternate application auth route was introduced, Teams GET was skipped at the failed permission gate, and `assistant/teams-new.json` is absent. No grant was changed/requested.

Microsoft documentation checked 2026-12-16: [list chats](https://learn.microsoft.com/en-us/graph/api/chat-list?view=graph-rest-1.0), [list messages in a chat](https://learn.microsoft.com/en-us/graph/api/chat-list-messages?view=graph-rest-1.0).

## Other current source availability

| Requirement | Observed local/synced source | Remaining gap |
| --- | --- | --- |
| H1 | Quarter matcher CSV and callback projection each contain 17 rows. Hours/cost fields populated for 17, original numbers for 14, named tech for 16, elapsed days for 5. | Missing relationships/dates remain missing. Populated fields are not independent business-accuracy verification. |
| I2 | 16 portal records: 4 lastChecked=2026-12-16; 12 older, spanning 2026-10-12 through 2026-11-24. | No live portal verification or date advancement. |
| J3/J4 | From-others and suggested27 output files absent; existing parking items/raw metadata present. | No actual judged outputs substituted or fabricated. |

Raw manifest metadata at inspection: Parking lot 1 complete; recent texts 196 complete; Apple Notes 365 incomplete; full text backup 437872 complete as of 2026-12-05; full chat history 625 complete; shared project documents 1991 complete; Inbox 114 complete; Sent 24095 complete; all-folder mail 24932 incomplete; Calendar 1623 complete; all-list To Do 936 complete as of 2026-12-16 20:30 UTC; Teams 0 incomplete. These are exporter flags/counts, not independent content or judgment acceptance. No private source bodies copied here.

## Changes and validation

Changes: installed/shared photo runner (three provenance substitutions); app5 reader; app17 source alias propagation; photo_refresh27 login-check mode; photo_provenance27 helper/public diff; teams_scope27 metadata tool; test_source_addon27.py and test-photo-compatibility27.cjs; this document and deployment receipt; local exact backups/receipts; requested report note. No unrelated changes, task/auth configuration, historical manifests or business records edited.

Seven addon Python tests pass, including exact upstream backup/hash, LF/CRLF preservation, self-update source equivalence, explicit/missing/conflicting source visit IDs, temporary manifest preservation and normal-helper-only sanitized scope output. The compatibility test executes installed writer functions with mocked source/image transport, consumes their temporary manifest through actual app17 lazy metadata and app5 reader, and covers both target/photo aliases, unrelated report/visit IDs, unknown-target fallback, report scope, mismatches and alias conflicts. Standalone compatibility, R17 regression and R27 unit suites pass. Tests require the local installed runner, Node and the recorded upstream backup. The existing manifest function emits unclosed-file ResourceWarnings during temporary-file tests; assertions pass.

No live BuildOps photo main or self-update execution was used as verification. E2/J1/H1/I2/J3/J4 source blockers remain open. App source changes are in the workspace; no site/app release was published.

Public patch verification also passed: applying it to the genuine upstream backup in a temporary directory with `git -c core.autocrlf=false apply` reproduces the exact deployed upstream SHA-256. Disabling Git newline conversion is necessary for byte identity on this Windows configuration; the byte-preserving deployment helper itself does not convert line endings.
