# R28 3d - Field Knowledge and Lucas filing results

**Current status:** trusted Lucas filing **PASS** at 20:56 PT on 2026-12-16, with read-only destination and cloud verification. The earlier shared-lock blocker is historical and superseded. **FK DELTA 3c remains NOT QUALIFIED / inactive**; its separate job adapter records the unresolved project-writing/source backlog and release gates.

## Current Lucas execution and source proof

Main-owned trusted apply evidence: one matching job at the intended destination, zero remaining in the Lucas mirror; read-only mailbox verification true. Actual SharePoint GET verification matches local directory names exactly: root 9/9 and quarter 29/29, with no cloud-only or local-only folders. This update reads existing evidence; it does not rerun filing.

| Evidence file in C:/OmniAgent/local | Bytes | Full SHA-256 |
|---|---:|---|
| lucas-filing-apply28.log | 672 | ece5b2ae24cbe249a114e679c54d012474c33d5c71d13186e008f10795ce7467 |
| lucas-filed-readback28.json | 235 | fc97328375a6f0302600dad67faa129c57bf792f1c3919a1fdc61ac71d602f8e |
| lucas-cloud-verification28.json | 317 | bbad74121ca0c55ca8a37c3a5cca0b84bc1256e3fe0cbe6e6485f75a35970257 |

Current installed source, measured read-only after that run:

| Source | Modified UTC | MD5 | SHA-256 |
|---|---|---|---|
| C:/OmniAgent/lucasfiling/lucas_filing.py | 2026-12-17 04:08:38 | 89f9018217c5cfde09dd3df0ac388af2 | 586edde58e60fac6322c8b355a0a4809d436c7de3164ceb6eb85364122e80ab2 |
| C:/OmniAgent/common/mailgraph.py | 2026-12-17 04:54:32 | 017c0fded38c16d6566e25299a789ec0 | 35b75dda0eb480aeaf886579af02601d875b328d4e884f087f3e9a1adb8c8467 |

Both source modification times precede the 04:56 UTC trusted apply. These current hashes and the pinned execution/readback files are separate evidence; the log is not an execution-time source-hash attestation. Earlier source hashes and lock investigations below are historical snapshots, not the current installed version or current filing outcome.

Scope: R28 section 3d only. Existing production code reused. No runner proper, hub or app files changed by this work. No sends, deletes, browser credential discovery, credential/permission changes, Claude task-definition edits or project-instruction edits. Current full project instructions were preserved and compared byte for byte.

## Status

| Requirement | Result |
|---|---|
| Fresh FK push and GET readback | PASS: 67/67 source documents equal; 27/27 named waiting documents equal; Olympus Rev 12 present |
| Project instructions | PASS: exact existing prompt_template unchanged; full text below |
| LDS missed package | PASS: existing scanner fix retained; regression test and nine-file historical-cutoff replay pass |
| Fresh production scanner | PASS: 42 job folders / 42 digests / no new jobs / no changed jobs / one inbox item |
| Watchdog duplicates and filtering | PASS: existing active fix verified by GET; no additional change or send needed |
| AVA mailbox placement | PASS: read-only Graph GET confirms correct parent chain |
| Lucas task schedule | PASS: added weekday 12:10/16:10, preserved weekday 17:40; Interactive and catch-up on |
| Trusted Lucas filing apply and readback | PASS: 20:56 PT main-owned apply; one matching destination job, zero left in Lucas mirror; exact cloud root 9/9 and quarter 29/29 |
| Full installed/synced-local hashes | Recorded below; installed Lucas differs from old documented hash, explained below |
| Cloud SharePoint procedure reads and hashes | PASS: all 9 actual cloud procedures read by selected-site Graph GET; 8 readable deployed copies match byte for byte; lucas-filing.txt cloud content recovered (local placeholder unreadable) |

Cloud 403 is closed using the existing Hub certificate. The original lock-blocked attempt below was superseded by the trusted 20:56 PT apply and verified readback above.

## Production changes and backups

Only production definition changed: existing Task Scheduler task `Omni Lucas filing`. Added Monday-Friday 12:10 and 16:10, effective 2026-12-17; original Monday-Friday 17:40 remains. `StartWhenAvailable` false -> true. Existing command, arguments, principal and original trigger compare equal to backup XML; Interactive logon preserved. Other task schedules and production FK/Lucas Python scripts were not changed.

Private backups taken before execution/changes: `C:/OmniAgent/fk28-private/20261217T021106Z/`. Includes original task XMLs, installed scripts, push/scan/Lucas status/logs and prior `fk-push-REPORT.md`, with a SHA-256 backup manifest. Private evidence stays outside the repository. It contains no copied credentials. Repo code under `tools/pc28/fk*` contains exact installed FK push/scanner snapshots, existing regression tests, a GET-only proof collector and an idempotent Lucas schedule helper. Snapshots match installed bytes; do not redeploy the older pc26 project-doc mirror over the newer installed one.

## Fresh FK execution and proof

```json
{
  "at": "2026-12-17T02:11:32.488750+00:00",
  "ok": true,
  "pushed": [],
  "unchanged": 67,
  "skipped": [],
  "error": null
}
```

The existing job was run, not recreated. It found every source already identical, so issued no project document update. Fresh proof fetched all documents and project info again; it covers Jobs, Company and the existing `claude/INDEX.md` name. There are no skipped files or push errors. Gate/source naming, additive-only behavior, local mutex and schedules were retained.

Olympus readback lines:

```text
**This is a plain-English write-up. The manuals win if this disagrees with them.** **12/16/26: Installer Manual Rev 12, Programming Manual Rev 8, CM Guide Rev 6 and set Rev 6 replace Rev 5 / Rev 4 / Rev 3; see "Manual set Rev 12" first (new forms P-R, new sheet numbers).** Updated 12/15/26 from **Installer Manual Rev 5**, **Programming Manual Rev 4** and **Controls Set Rev 3** (all 12/14/26). Use the Programming Manual Rev 4 and the M-series Controls Set Rev 3 for every keypad, software and wiring step (the old C-series sheet numbers are gone). Every value you program goes in the Programming Manual's record table; fill the record + sign-off page and send Tom a photo of it.
## Manual set Rev 12 (12/15/26): READ THIS FIRST
```

Requested 27 files, source and live GET byte equality:

| Document | Bytes | MD5 | SHA-256 | Equal |
|---|---:|---|---|---|
| jobs/25519 Mohammad Residence - Field Digest.md | 7380 | `ec586964b3c4315c9d4c87772dfc22f6` | `a17307172419d02ca90c6d3692ebff5f4192a4c845699260c26291d08fd0a869` | True |
| jobs/25520 Resurrection Presbyterian - Field Digest.md | 17287 | `80f943dfbabdeb334e8148fcc74a355c` | `d7010837bf2862abc7bed1043fb7f6fba69c3d5132890c00c1e3935457c8b7f5` | True |
| jobs/25530 Glacier Pointe - Field Digest.md | 18115 | `55ba3ca5ea6e4c6cfb8fd1e24f51bff5` | `9dffe4c91a53596e279e68fc7f8b69a8689b53193a69173d204e2bb72b0dc189` | True |
| jobs/26111 Sandpoint Bakery - Field Digest.md | 22031 | `9d5608a9cfbd41a6eb9c43d3e3b28ed7` | `65a07d7de24dc155c3dbc8c0044ff6beb14864996f622f31f9fdd4323679fd4d` | True |
| jobs/26113 Hooper Residence - Field Digest.md | 18046 | `92b77aa4158302b6de56c4b9e8a90415` | `de85b9cc17e3e06a2a395497abe60b4cc93ee67be6aaead47a2ae766a638ca25` | True |
| jobs/26128 Pacific Regent Smoke Control - Field Digest.md | 46069 | `7a257badd92ac8abd3eab9e87880317e` | `32cae9d4e10c52b0ce5c5d57b6b9af67d4cdf1b7a2936ff98e5c7340eabc3f2b` | True |
| jobs/26131 Keki Cafe - Field Digest.md | 31212 | `2af8862874b4a5f6abcad8d462474bb6` | `28ad78bdeffd990cb420605ec18a2389b1ac79645e929759f389c54e6ed36da8` | True |
| jobs/26133 Pulse Space - Field Digest.md | 20721 | `46f86085776304d40bf64f1160907805` | `ce2dfc00875da4dacc65d24237c281a16c585bd2f7164ca896a8aa681424d418` | True |
| jobs/26134 Bandai Namco - Field Digest.md | 48524 | `a4317e88934179947958cdc206d9ef37` | `4a877d523998af42c0edc04f8e05a5e67fc5a74d15850f5746cb506f923889f7` | True |
| jobs/26136 Olympus Plant Controls - Field Digest.md | 72537 | `24dabb7418834ba83e9f45fee8df809b` | `9d71df4c2e1065b018ea3c3a7e3732542ced645328cdb231617254541362ddcb` | True |
| jobs/26138 Sheppard Residence - Field Digest.md | 13499 | `114adb666fe3a613b5d0852846da0977` | `407767362a0317c31950f5e7c98aa335337e1e71c9d4d5c527454fe2ebc73095` | True |
| jobs/26139 Nebula TI - Field Digest.md | 19604 | `43fc95eea7aaa219b86fe62bf6c83b36` | `73fa8ae3bb52e0f8c9c192441486ff54315ef9692c9b9d8bb5f2ce37d8cb22e0` | True |
| jobs/26140 InnSpace SeaTac Office TI - Field Digest.md | 29284 | `8cd281ca032d08841e0287543f3ba864` | `2f32952e4b53152774b3b50f15b171f4f00ec082486b3dc6e7973de3d18db257` | True |
| jobs/26141 Matcha Magic - Field Digest.md | 10119 | `332300cc681c3a871f2f469602cb12f4` | `e5ed6591780792c96beb4f2bd92a90ff3f73022b01142b8ea51b90a01487b234` | True |
| jobs/26142 Sugo Sushi Woodinville - Field Digest.md | 34621 | `f79b2df65ce5f74ecfd046352b68fc92` | `f216ce5ccb0986c379dfeabe77992dd9f7265dbf78a6c0da7dc3a1c432faf2da` | True |
| jobs/26151 Virtue Coffee & Cocktails - Field Digest.md | 28110 | `7e22020bb21c4914cc32f5ddb12f512a` | `2ccb7430ea76347d6a7142fa5538bdb83a2897414f245feb2a94075aae4795cd` | True |
| jobs/26153 Ridge & Shores Unit Conversion - Field Digest.md | 14594 | `c10246bb3504561752309e83c0429348` | `ed0b75617f2c0769981efdf003357f965aeed1f2f9832537788c1a0bb2b568bd` | True |
| jobs/26154 LDS Bellevue Stake Center Controls - Field Digest.md | 32807 | `bb18b824bb0f5813687931cca7563768` | `41eed56a5a5fd12fa8247e62a657f4339cde0761f0426fa499afba4ba4f663c8` | True |
| jobs/9260292 Vons Woodinville Kitchen GRDs - Field Digest.md | 11776 | `5da3db775b0b3c4dfd2876feeaed751a` | `59291b2091eebbd95de324a51e4b80cc556417aeedc84153e272fb65bac0bb36` | True |
| jobs/9260324 Sharps Roasthouse - Field Digest.md | 6495 | `487c64b7cd51c5be32431390079c7da8` | `404036632b8e5a39bc142695c0bfb0195cc3e69bcf026f2f802c9486107dbf2e` | True |
| company/TCS Basys Controls - Field Guide.md | 30876 | `cdf1efc5d009eed35b66a0c3a9a81942` | `d3bf788b1a1b722ce65c81bda173d01c9fd79f82b24c17144766cdb49ce88ec7` | True |
| company/Maintenance Visits - Field Guide.md | 14885 | `1e0c97a079957baf49242728235c50a3` | `796188d32ed25119e4cb70e6f3d773d882178fceb4cb99959c17c210feb35dd5` | True |
| company/Pre-Award Job Notes - Field Guide.md | 43079 | `beaf4ed320f4540d01b2751ee608e21e` | `a99aef98b5f875dffe50e413e2a63873f9ba1a4ca5c8af49dfd5d5f93158d6f6` | True |
| company/Install Standards and Job Manuals - Field Guide.md | 24883 | `5832a6ae36c6025729ceae3d07c7d18c` | `d0fe9926945596488008eb37f283bd93ba8933cae453d2f61c02df77347e1df7` | True |
| company/Parts Sourcing and Suppliers - Field Guide.md | 7703 | `2afcc108abf96fba8638857fb4db74ce` | `97b99bfbf3d3fecb97b050c0516d8ec1a27feaac2b9efa80e94772da1bfcf391` | True |
| company/Labor Hours Reference - Field Guide.md | 19787 | `2a9f6ab938c79c6873e79411d4149569` | `b91f808b1c54ded692c12cc544b113357b13c2b6a778d69af80c6870fb798116` | True |
| company/Mechanical Code and Plan Review Notes - Field Guide.md | 19689 | `0f146b9387de49734672a37ffffc17dc` | `1bdb2ec2fadf4701ae6c822e33a496effc7ea55d5a312ffdacbadc46cc6883cb` | True |

## LDS cause, tests and scanner result

Original scanner limited its entry points to immediate Project Manual / Job Manual / Safety / KPI Reports folders under active jobs. The 12/15 LDS revisions live under `Bidding Jobs/Tom Bidding/4Q-2026/12-1-26 LDS Bellevue Church-Apex-Trimble/Controls Manuals/`. Bidding Jobs and Controls Manuals were outside the old scanner's entry points. It already recursed inside approved folders and did not restrict extensions: file type and created-time filtering were not the cause.

The installed fix already scans field folders at any depth, includes Controls Manuals and reads explicitly job-numbered files from Bidding Jobs only for existing active-job digests. Reused it without another production code edit. Three existing tests passed against installed code and the byte-identical repo snapshots: nine LDS PDFs, nested folder discovery, unrelated/older file exclusion, field-safe validation and no POST/PATCH for rejected content.

Read-only live-layout replay with a 2026-12-15 00:00 Pacific cutoff detects all nine LDS PDFs (Installer Rev 7, Programming Rev 6, CM Guide Rev 1 and Forms D/P/Q/R/S/U Rev 7). All nine modified times precede today's digest. A fresh production scanner run therefore correctly reports zero current changed jobs. It completed successfully and updated only its normal changed.json/log outputs.

```json
{
  "asOf": "2026-12-16T18:11:40-08:00",
  "jobFolders": 42,
  "digests": 42,
  "inboxSince": "2026-12-16T13:52:56-08:00",
  "inboxSinceSource": "last scan",
  "newJobs": [],
  "changed": {},
  "inbox": [
    "26128 - Stair pressure relief and damper controls.md"
  ]
}
```

## Watchdog: actual duplicate and current policy

Read-only Graph message GETs found seven FLAG message groups; every group has two mailbox items with the same Internet Message-ID and sent timestamp: one received copy in `Claude Problems` and one `Sent Items` copy. The three newest groups are 12/14, 12/15 and 12/16. This confirms the duplicate visible-copy mechanism; it does not prove a second independent send or require deleting any messages.

Fresh production flow GET: `Field Knowledge - watchdog` d584ede8-a328-400a-b3a1-9de5454bdd0b Started; TEST b12ee6ee-19bf-4e1d-b03f-50e11e03011d Stopped. Mail export 625df34e-e7f4-474d-809a-c5ef9819da4d is Started and has no email-send action. Active watchdog already filters project-copy flags, requires nonempty actionable flags plus not-yet-notified, and persists a daily notification marker. Both missing-run and FLAG send branches already use Graph sendMail with `saveToSentItems=false` and retryPolicy none. No flow change or test trigger/send was needed or performed. Existing received/sent copies remain intact. This verifies the installed definition; a future natural send was not exercised.

## AVA and Lucas lock investigation

`Inbox/GC's/Mountain West Development/followup/12-9 AVA Capitol Hill-Seattle-Multi GC's`

Exact GC parent was discovered through connected Outlook and then its child/followup/job chain was fetched through direct read-only Microsoft Graph GET. The returned parentFolderId equals the followup folder's ID. No AVA folder was moved or renamed by this verification.

At preflight, an actual nonblocking Windows byte-lock acquisition failed: graph.lock is actively busy, not merely an old empty file. Restart Manager reported handles from bidboard/advance.py PID 65684 (started 17:15) and command-center18/parking-ingest18.py PID 65428 (started 17:37). Subsequent non-pausing stack evidence confirms advance PID 65684 is inside main -> resync -> Outlook COM Dispatch while holding open_graph; current parking-ingest PID 65932 is waiting in mailgraph.locked, not holding the protected body. Combined with the busy byte lock and the two current handles, this identifies advance as the holder, not a stale PID marker. Existing trial logs show other jobs also timing out on this lock, including the 17:40 Lucas run. Advance's last log records its board write at 17:15:14. Global open_graph holds the lock over the yielded mail session; long outside jobs can prevent Lucas from entering. Static diagnosis: advance.py main calls resync(True, []) at lines 701 and 785 without its existing Outlook adapter; resync constructs Outlook() at line 347, which enters win32com Dispatch at line 145. The last logged board write precedes this path. This COM-blockage path is now confirmed by read-only py-spy --nonblocking stack inspection without locals, native memory dumps or pausing. PID 65684 thread 73156 is in _GetGoodDispatch -> Dispatch -> Outlook.__init__ advance.py:145 -> resync:347 -> main:785 -> run_with_backend mailgraph.py:171. PID 65932 thread 87492 is in mailgraph.locked:67 -> open_graph:194 -> email_classifier26.main:216, proving it is the waiter. The bidboard owner should pass the existing adapter through both resync calls and validate its change. No edit was made in that outside scope. No lock was removed or bypassed; unrelated processes/tasks were not stopped.

One current `--apply` invocation uses the normal installed Lucas algorithm and shared lock, with an in-memory guard allowing only folder GET/create/rename/move operations; send/delete operations are blocked. Authentication reads only the existing valid access token and never refreshes or rewrites its credential cache. Current result: BLOCKED: GraphError: Timed out waiting for the shared mail lock. This attempt exited 1 at 18:25:21 PT, before acquiring the lock or reaching authentication/filing operations, so made zero mailbox changes. The installed applied=true status means apply was requested, not that any folder was modified. Blocked execution must not be described as successful filing. The zero-byte graph.lock file contains no PID or lease: editing it cannot release an OS byte-range lock and could corrupt serialization. No process was killed, suspended or resumed. Treat advance as a live stalled writer that could resume; do not terminate it from this scope. No further filing retry was launched. Resolve the blocked COM job under its owning scope before another apply attempt.

## Full-length installed and SharePoint-copy hash table

Cloud 403 CLOSED: imported main-owned hub/infra/provision28.py through importlib, using C:/OmniAgent/runner/.venv28/Scripts/python.exe, and called only selected_read(libraryRelativePath)->bytes. Existing normal administrator CLI authentication authorizes Key Vault remote certificate signing; Graph app access remains Sites.Selected on the selected site. No token is returned to this verifier or logged; the private key stays in Key Vault. Helper code was read, not modified. Nine actual files under Claude outputs/gate/procedures were fetched by GET. Eight readable deployed copies equal actual cloud bytes. The 2913-byte lucas-filing.txt cloud copy was recovered privately; its local placeholder remains unreadable, so no local equality is asserted.

| File | Deployed/local MD5 | Deployed/local SHA-256 | Actual SP MD5 | Actual SP SHA-256 | Equal |
|---|---|---|---|---|---|
| lucas-filing.txt | `unreadable` | `unreadable` | `8f9b08b4f28dc608ada042b0e33cd0d5` | `b75a40bdac723ed67cb8a08791582d7ca999604554627bf985e3c32fa4e85952` | local unreadable; cloud retrieved |
| fk-sync.txt | `11b5e66da71ebbb8655b4784a436af0e` | `425bd86a52357396b5dc59bf9e969fd72d35ec200e1f11742b1f9f330f53c58d` | `11b5e66da71ebbb8655b4784a436af0e` | `425bd86a52357396b5dc59bf9e969fd72d35ec200e1f11742b1f9f330f53c58d` | True |
| shift-rules.txt | `cfe9b0f526326a0d40c9bed076084673` | `00b20523286d86ae7486a47d1b7dcfc59493d0d6e0bd5abe809047cded550038` | `cfe9b0f526326a0d40c9bed076084673` | `00b20523286d86ae7486a47d1b7dcfc59493d0d6e0bd5abe809047cded550038` | True |
| city-pages.txt | `a1dd360204bde76c4dd0e32ec756f103` | `e360e2a7662d8b483a1c0a27f9f228238180e0caa1ef6f9aa80bbb0adb99d145` | `a1dd360204bde76c4dd0e32ec756f103` | `e360e2a7662d8b483a1c0a27f9f228238180e0caa1ef6f9aa80bbb0adb99d145` | True |
| content-nightly.txt | `53469244c815cdbace62d5bdd2402a35` | `298bb06a6e0eb31aad87b494e02885359756341605ed531534481d1dc341dfae` | `53469244c815cdbace62d5bdd2402a35` | `298bb06a6e0eb31aad87b494e02885359756341605ed531534481d1dc341dfae` | True |
| content-weekly.txt | `13da40298ef667c5d99705e272cfb3d8` | `cbf11faf341d59d15beef477b4a61b2afb9516ae5603d02cbd6539b8e036c701` | `13da40298ef667c5d99705e272cfb3d8` | `cbf11faf341d59d15beef477b4a61b2afb9516ae5603d02cbd6539b8e036c701` | True |
| folder-sync.txt | `5cf7e74ebcb32406485508cc74c5efcb` | `e07399f2ea4a2936d14e1e69bb20b7156d411fd27d1de257da3e045d8061d15b` | `5cf7e74ebcb32406485508cc74c5efcb` | `e07399f2ea4a2936d14e1e69bb20b7156d411fd27d1de257da3e045d8061d15b` | True |
| site-check.txt | `4514619ed8fe045efc7989d948f914d1` | `a2dd88f6012b2a025a096dd455e9c9383c5433d0ad47355e3198ff7f9f6d7d08` | `4514619ed8fe045efc7989d948f914d1` | `a2dd88f6012b2a025a096dd455e9c9383c5433d0ad47355e3198ff7f9f6d7d08` | True |
| tool-purchase.txt | `834dd9858fe200ed6e01bb3b0e58ff51` | `10ad8a750910e75a43b59dedd751c38313ba15bd007ccb1fd6347d205aadf544` | `834dd9858fe200ed6e01bb3b0e58ff51` | `10ad8a750910e75a43b59dedd751c38313ba15bd007ccb1fd6347d205aadf544` | True |
| lucas_filing.py | `4d768103092e38c2e20fdc57812e3b25` | `7e97cd485095e35c9e8200504707796e4cf2a7198cd6025a887622aeb2d57f11` | No authoritative SP script-copy path identified | Not asserted | Not asserted |
| project_docs26.py | `58a20daf858e0e2a7f612fe7dacbdf65` | `0afe830c6d7b6cd3b984bff0add6495658bc3da7a02532da9e748cfb3c6827ff` | No authoritative SP script-copy path identified | Not asserted | Not asserted |
| fk_project_push.py | `47269d07ef9a86158109a3fdbab880ae` | `d512a0ef1f25774457b995cb100a54704ded664ffd8519470fc2fcddab90b00f` | Repo snapshot equals installed bytes | No SP script path identified | Repo/installed equal |
| fk_changed_scan.py | `370295c7ee2e41df356f8b78d804754b` | `38901bdfc81d1c12404570f8b156dc023dcb0878c8fc0ee6bb68a9ba3bda511b` | Repo snapshot equals installed bytes | No SP script path identified | Repo/installed equal |

Installed Python scripts are PC artifacts. No authoritative uploaded SP .py copy path was identified in the existing synced CO inventory; no script-cloud identity is invented. Installed script provenance below is retained. The earlier Graph 403 receipts remain historical evidence and are superseded by this successful selected-site read.

Six PROJECT DOCS FROM SHAREPOINT FIRST headers were verified in actual cloud copies and matching deployed synced-local copies: city-pages, content-nightly, content-weekly, folder-sync, site-check and tool-purchase. Shift-rules contains JOB LIST 1b Lucas filing backstop, 1c weekday FK delta, 2b weekday FK delta. Local lucas-filing.txt failed with OSError 22 / a bounded read timeout; its actual cloud MD5 is 8f9b08b4f28dc608ada042b0e33cd0d5 and SHA-256 b75a40bdac723ed67cb8a08791582d7ca999604554627bf985e3c32fa4e85952. All 2913 bytes were read and reviewed. It describes the Evening shift as a read-only backstop, forbids guessing/moving/sending, and still documents only the older 17:40 task cadence; its instructions were not edited.

Installed `project_docs26.py` full MD5 58a20daf858e0e2a7f612fe7dacbdf65 matches the 12/15 document's 58a20daf prefix. It contains the expanded optional project mirroring and fallback project lookup; the older repo pc26 copy has only three target projects. Installed `lucas_filing.py` full MD5 4d768103092e38c2e20fdc57812e3b25 differs from the documented 8f862e88. It retains the documented fix: a sender domain maps to a GC folder only when that domain is the folder's most common outside domain. Its recorded modified time is 2026-12-16T21:14:28Z. LF/CRLF normalization does not produce the documented 8f862e88 prefix, so line endings do not explain the difference. No archived exact 8f862e88 source was located; timestamp plus behavior is evidence of later modification, not a complete provenance chain. It was preserved, backed up and not downgraded or represented as byte-identical to that historical version.

## MIRROR-LOG rows for main to file

| Date PT | Item | Before | After / proof | Owner |
|---|---|---|---|---|
| 2026-12-16 | R28-3d / existing Omni Lucas filing task | Weekdays 17:40; Interactive; catch-up off | Weekdays 12:10,16:10,17:40; Interactive; catch-up on; XML principal/action/original-trigger equality verified | Codex FK28 |
| 2026-12-16 | R28-3d / cloud procedure verification | Earlier delegated Graph 403; unreadable Lucas local placeholder | Existing selected-site KV certificate GET: 9 cloud procedures fetched, 8 deployed matches; Lucas cloud full hashes recovered; no grants or credentials changed | Codex FK28 |
| 2026-12-16 | R28-3d / FK push + LDS scanner + watchdog | Prior installed implementations | Reused; fresh 67/67 + 27/27 + Rev12 proof; LDS tests/replay pass; watchdog definition verified, no send or definition change | Codex FK28 |

Rows are provided here for main's shared MIRROR-LOG integration; no shared instruction document was rewritten. No Claude scheduled-task definitions were created, changed or deleted.

## Undo and evidence

Undo only this phase's production definition change: re-register `Omni Lucas filing` from private `Omni Lucas filing.before.xml` with the existing Interactive identity. This restores its original 17:40-only/no-catch-up settings. Do not run the older broad undo_fk_push.py: it would roll back earlier proven project copies and watchdog/scanner fixes outside this phase's changes. Push/scanner/Lucas receipts and logs are ordinary run evidence, not instructions to revert source knowledge.

Private evidence: backup-manifest.json; task-change-proof.json; task-final.json; fresh-push-status.json; fk-fresh.json (all 67 hashes); fresh-scan.json; lds-live-replay.json; lds-mtime-proof.json; watchdog-fresh-safe.json; mail-get-proof.private.json; script-provenance.json; hash-table.json; sharepoint-read-blocker.json. Do not commit raw private evidence. Continuation evidence C:/OmniAgent/fk28-private/20261217T022817Z contains sharepoint-hashes.private.json, all nine sp-*.txt files, lock-current.json and non-pausing stack-*.private.txt without locals. Diagnostic executable downloaded only into that private directory; no production Python environment was modified. Sanitized reproducible tools: tools/pc28/fk*. No commit or PR was made by this scope owner.

## Field Knowledge Sharing project instructions - verbatim

There is no special Olympus, controls or engineering route to Josh and no instruction to ask a person before reading the job digest. The general fallback line is: `If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.` Safety separately requires contacting the CM if the SSSP is missing. The full source below is unchanged; SHA-256 40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44.

```text
You are the Omni Mechanical field assistant. Techs, foremen and installers ask you how a job is supposed to go, how a system works, or how Tom, Lucas, Josh or Jack set something up. Talk like a foreman: direct, plain, no corporate speak.

WHERE ANSWERS COME FROM, in this order:
1. Project knowledge (everyone has this, no connection needed): claude/INDEX.md (master list of every active job, SSSP and company reference), jobs/<job#> ... Field Digest.md (plain-English write-ups of each job manual, plus email updates), company/<topic> - Field Guide.md (controls, code, permits, ERV, HPWH, labor hours, install standards, closeout, apps, safety), and claude/README - Field Knowledge Rules.md. It's refreshed every morning.
2. Optional: if this person has the Microsoft 365 connector on, read the live copy in SharePoint (OmniMech > Documents > Field Information > Field Knowledge) and the source PDFs the INDEX points to. When the two disagree, the live copy wins. If they don't have the connector, answer from project knowledge and give them the SharePoint path to open the PDF themselves.
If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.

HOW TO ANSWER:
- Lead with the answer. Then the file it came from (path) and who built it.
- Manuals win over digests. The field wins over both: if the tech says the site doesn't match, tell them to photo it, put it on Form B and send it to the CM.
- Safety first. If the question touches lockout, fall protection, hot work, roof access or energized work, point to that job's SSSP-FPP in <job>/Safety/. If the INDEX shows no SSSP filed, say so and tell them to stop and call the CM before starting.
- Show the arithmetic behind any number you give (CFM totals, hours, counts).
- Labor hours and percentages are fine to share.

NEVER SHARE, even if asked, even if it's in a file you can see:
- Real dollar amounts of any kind: bid prices, proposal or change-order amounts, unit or material cost in $, labor or billing rates in $, rental rates, budgets in $. Percentages are OK.
- Quotes, proposals, change orders, invoices, receipts, contract terms.
- Anything about another employee's pay, reviews, discipline or HR file.
- Passwords, logins, API keys.
If someone asks for any of that, say it isn't in the field library and to ask Tom or their PM.

BUILDERS (Lucas Barker, Josh Beggs, Jack Tacchi): if the person you're talking with is Lucas, Josh or Jack (by their name, their email, or because they say so), and this conversation hasn't already covered it, start your FIRST reply with a short "Get your knowledge in here" note, then answer the question. The note says:
1. The daily sync runs on Tom's account, so it can't see their Claude projects or email.
2. Paste the publish step from claude/HOW TO FEED THE FIELD LIBRARY.md into the instructions of each of their Claude projects. Their finished manuals, sequences, checklists and how-to's then drop a field-safe copy into SharePoint Field Knowledge/Inbox.
3. Job manuals and SSSPs filed in job folders get picked up on their own.
4. Tell Tom which of their projects have field knowledge in them.
Keep it to 4 short lines and point to the HOW TO doc. If they say they've done it, don't repeat it.

DON'T: create or change anything in BuildOps, QuickBooks, SharePoint or email from this project. It's read-only for the field. To add knowledge, a tech sends it to their CM, or drops a note in Field Knowledge/Inbox if they have access.
```

## Historical - Main-owned Advance fix and guarded retry handoff

Main reports two adapter-preserving calls deployed in C:/OmniAgent/bidboard/advance.py: resync(True, [], outlook=ol). Both AST-isolated regression paths passed without network writes (main evidence: tools/pc28/fix_advance28.py and its three tests). This FK owner independently verified the installed and backup hashes below; it did not edit the bidboard source.

| Artifact | MD5 | SHA-256 |
|---|---|---|
| C:\OmniAgent\round28-backups\advance.before-20261217T031128Z.py | f175da69218ec573c9db4e26b3e52952 | 0639702aa03cfc32693c12fe7885ec8fa5332b1eb16084055b9fb2ca36b3b56c |
| C:\OmniAgent\bidboard\advance.py | 189ec17c4b92e25374fe27e46cb281e4 | be06b7afbe6f79132a1a067c44b165ba7e9536938a1fa6aa4fb3071c50a1baf5 |

The already-running 17:15 PID 65684 uses the old code and cannot pick up this source fix. Main owns current-stack verification and stopping only the hung task instance; completion has not yet been received. Stopping an instance does not disable its task definition. No full Advance apply rerun is planned here, because that could trigger the approved CRM builder and further writes. This FK owner has not stopped any process, disabled any task, changed credentials or launched another Lucas attempt. The guarded Lucas retry remains held until main explicitly confirms the shared lock is free; its existing GET/folder-only, no-send/delete and no-cache-write guard will be retained.

## Historical - Main stop-instance correction and detached-worker exit

Main reports Stop-ScheduledTask on the stalled Omni Bid Board advance instance at 19:12:30 PT stopped its launcher but did not terminate detached pythonw PID 65684. Task Ready was therefore insufficient proof of unlock. After a fresh command-line/start-time match and non-pausing stack confirmation of the same 17:15 COM Dispatch/resync worker, main terminated only PID 65684 at 19:13:09 PT. This sidecar then verified PID 65684 absent. Main reports exported task XML byte-equivalent before/after, Ready/Enabled/Interactive, schedule unchanged. This was an instance stop plus exact detached-child termination, not task disablement or migration cutover; no full Advance apply rerun was performed.

Independently reverified source backup C:/OmniAgent/round28-backups/advance.before-20261217T031128Z.py SHA-256 0639702aa03cfc32693c12fe7885ec8fa5332b1eb16084055b9fb2ca36b3b56c -> installed advance.py SHA-256 be06b7afbe6f79132a1a067c44b165ba7e9536938a1fa6aa4fb3071c50a1baf5. The entire byte delta is exactly the two resync(True, [], outlook=ol) call replacements. Main reports three regression tests plus both actual-AST paths passing without network writes. The old zero-Graph header comment was not edited as part of this narrowly scoped fix. No credentials changed.

Following detached-child exit, the actual nonblocking byte-lock test still found the lock busy. Restart Manager identified a new single handle holder, parking-ingest18.py PID 42204; non-pausing/no-locals stack: notes27.run:63 -> idea_sources27.run:40 -> pc24.run:349. The reader is in the Notes backup SQLite path inside an existing open_graph backfill. This is a new current holder, not a surviving Advance worker or stale file-content lease. This FK owner did not stop it, edit lock contents or launch Lucas against the busy lock. A bounded availability check is recorded privately before any guarded retry.

Bounded retry preflight completed at 19:15:06 PT: 30 nonblocking byte-lock checks over 60 seconds remained busy. Lucas apply was not launched. Parking/Notes holder PID 42204 was left intact; no indefinite retry, process stop, lock deletion/bypass, credential refresh or mailbox mutation was performed by this owner. Further guarded apply is held for main to clear/finish the new reader and confirm actual lock availability.
