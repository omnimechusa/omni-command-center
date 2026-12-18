# Source mirror reconciliation: PASS

Completed **nine reviewed code-only conditional PUTs**, preserving every previous remote byte and eTag under `C:/OmniAgent/raw27-fix/legacy-phone28/mirror/reconcile-nine28/remote-old/` and prepared.json. Fresh pre-PUT SHA/eTag checks matched the preserved snapshots, If-Match guarded each PUT, and per-file GET bytes/SHA matched the exact reviewed deployed file. No accounting data, business feed, credential file or task definition was written. Eighteen old/new CODE files passed the credential-shape scan with zero findings; no auth/env files were scanned or values logged. Five focused safety tests pass.

Both affected tasks were Ready, with no matching runner/photo consumer processes, before preparation, before each PUT and after the nine promotions. No job was invoked/restarted and none was stopped. Each installed/local-source CODE mtime was aligned to the **actual returned Graph fileSystemInfo.lastModifiedDateTime**, with exact before/after nanoseconds and SHA recorded. No invented/future timestamp or installed byte change. All21 current source members are checked against the updater's >1second comparison; current source-newer members: **0**.

Independent subsequent selected-site GETs: **21/21 sources match installed and local-source bytes**, including the nine repaired mirrors. The existing managed assistant_tools.py remains exact without a PUT. Nine append-only MIRROR-LOG rows were CAS-written/read back remotely and appended locally, preserving existing rows. Remote and local MIRROR-LOG hashes agree in the journal.

Exact receipts:

- `C:/OmniAgent/raw27-fix/legacy-phone28/mirror/reconciliation-final.json`: final gate/counts, no-current-restart comparison.
- `reconcile-nine28/prepared.json`: original remote metadata/eTags, old code backups, reviewed payload hashes and original local metadata.
- `reconcile-nine28/credential-shape-scan.json`:18 CODE scans, zero findings, no values logged.
- `reconcile-nine28/journal.json`: nine conditional writes, exact readbacks, real server timestamps, before/after SHA/mtime and MIRROR-LOG proof.
- `updater-remote-readback.json`: independent21-member remote/local/installed comparison, all equal.
- `source-continuity.before-reconcile.json` and `updater-remote-readback.before-reconcile.json`: historical failed gate retained.

| Promoted code member | Exact server filesystem modified time | SHA256 |
|---|---|---|
| `photo_pull.py` | `2026-12-17T12:03:29Z` | `15f81a7fc2d53e36e496572019fdba8d6386522b17835865aa248a83fc8d2921` |
| `runner.py` | `2026-12-17T12:03:35Z` | `d54ae2954c286474ba3fdcecc00ff32a3f72d54c8a4113e60321114b4baec33f` |
| `tools/audit.py` | `2026-12-17T12:03:42Z` | `161451697850907895123c90d0706bc0d691bb0475f42e58bf1992eebfd4aef4` |
| `tools/crew.py` | `2026-12-17T12:03:48Z` | `87011acb565c119508b015139748ded061c8288ec3116d606133549f1db1dc74` |
| `tools/pool.py` | `2026-12-17T12:03:55Z` | `959fe3fae920e90383b964aedaad936d344e5dc7c8ef7805179d7c166e42d5ba` |
| `tools/quarterly_kpi.py` | `2026-12-17T12:04:03Z` | `ee670c300ed8a0ebff3e3cc0a8f065b6bb09cfd9526f2c443511303b7ed77281` |
| `tools/service.py` | `2026-12-17T12:04:10Z` | `071b3d7789a221fae1f115e14752de7c0e3c47eabafd14a9d6a10794d4b5ec33` |
| `tools/svc_reports.py` | `2026-12-17T12:04:17Z` | `87b438f109d8674d4cacf6ff4f08766cb0c0cd8131c26bff72a976f8514a6e67` |
| `tools/visit_reports.py` | `2026-12-17T12:04:24Z` | `5d891010b7516b89c9022cebc4f415fb5582663678ad1606b99d6382e4985d15` |

The first apply stopped before any PUT because the scan receipt used Windows backslashes and the comparison used forward slashes. The path comparison was corrected, the scan/hash proof retained and fresh CAS checks repeated. That zero-write stop remains in journal.stops. No concurrent edit was overwritten.

This closes the known stale mirror/reinstall-source gap; it does not retrofit old Bid PM interpreters or sandbox arbitrary future edits/OS commands. Guard retention still matters when intentionally changing these authoritative source files.

## Initial managed-reader and self-updater audit

Actual selected-site Graph readback at 2026-12-17T11:35:28.382Z; existing remote Key Vault signing and normal Azure CLI credential, no browser/profile/auth contents logged. No Hub/Azure config or business feed changed.

## Exact managed phone reader: PASS

Selected-site `Open Construction Projects/Claude outputs/assistant/tools/assistant_tools.py` bytes already equal the deployed managed source and tested repo review copy: **3deb429afdff54e0cdebeb4cb35f114c6d186d67fec8aa7b5dd8a3a3d3cbe89a**,8084bytes. First GET and independent second GET match; selected drive verified. **No PUT was necessary or performed**. This is remote byte proof, not inference from the paused local sync copy. Receipt: `C:/OmniAgent/raw27-fix/legacy-phone28/mirror/result.json`.

## Historical audit before reconciliation: nine continuity gaps

Static source graph review found two actual self-updaters: installed OmniJobBoard runner.py and photo_pull.py. Both copy files from their synced source folder when source mtime is newer by more than one second and restart. Runner also copies every member of its source tools folder. The obsolete phone self-upgrade code is gone; no self-updater was found for the B local raw helper modules in the reviewed actual source graph. No updater was executed.

Queried all21 code members over selected-site Graph:21/21 GET200,21 remote hashes equal their local synced source copies, but only12 match installed runtime code. The nine below lack the guard marker present in the installed code. They are not ordinary inherited-helper false positives: each has a real installed/source difference. Current source mtimes are older than installed+1second, so these copies are not currently selected by the updater. Future source promotion/reinstall still risks losing the guard.

| Exact selected-site source | Installed SHA256 | Remote SHA256 | Different top-level functions/classes |
|---|---|---|---|
| `Marketing/Social Media/BuildOps Photos/_script/photo_pull.py` | `15f81a7fc2d53e36e496572019fdba8d6386522b17835865aa248a83fc8d2921` | `fe5de503feaba877ffbd4318667e59415f88f16ceb159a728588a2fff708f70e` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/runner.py` | `d54ae2954c286474ba3fdcecc00ff32a3f72d54c8a4113e60321114b4baec33f` | `6ccabdea75ca75db5f87fd6f91c17b0296a56c62aab05376b53a00170bca1a50` | main, send_mail |
| `Accounting/Tom/JobBoard Runner/tools/audit.py` | `161451697850907895123c90d0706bc0d691bb0475f42e58bf1992eebfd4aef4` | `a1127c842d5e7a6ae471a4f349ad51c0d0d5310cc8b9977581db6b45a051eeda` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/crew.py` | `87011acb565c119508b015139748ded061c8288ec3116d606133549f1db1dc74` | `8c60f0b9232c71538e647cd3617d68137a8962c23703fde505c8e7d778477849` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/pool.py` | `959fe3fae920e90383b964aedaad936d344e5dc7c8ef7805179d7c166e42d5ba` | `b81f7c890049482ba8832e51bc14c3f42fe2d67b859ae1534e450dfa95247a37` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/quarterly_kpi.py` | `ee670c300ed8a0ebff3e3cc0a8f065b6bb09cfd9526f2c443511303b7ed77281` | `a36f84a1774c60e531d8af3e7421bad008000608681eb8f3482c700d934531a3` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/service.py` | `071b3d7789a221fae1f115e14752de7c0e3c47eabafd14a9d6a10794d4b5ec33` | `b32f8ffb09c2cdc83d94d3873553861d963ff487215ea5f939197e7138f12892` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/svc_reports.py` | `87b438f109d8674d4cacf6ff4f08766cb0c0cd8131c26bff72a976f8514a6e67` | `9867c602cb7ef32016d0bacd46aea3f0a99f270fd5ce731c5467fc417aa15a5f` | none; bootstrap/module-level difference |
| `Accounting/Tom/JobBoard Runner/tools/visit_reports.py` | `5d891010b7516b89c9022cebc4f415fb5582663678ad1606b99d6382e4985d15` | `840de0f87490ba9bc010f20ba96a89e4f07086e48931d8ea47c2686c1bd60a89` | none; bootstrap/module-level difference |

The installed runner additionally differs in main/send_mail behavior, so blindly accepting the older remote source could revert more than the guard. Preserve the current installed features when promoting sources; do not run the normal writer as an audit. At the initial audit no additional source file was PUT; the subsequent nine-file authorization and verified promotion are recorded above. The managed-reader path required no PUT.

Evidence: `updater-source-map.json`, `updater-remote-readback.json`, `source-continuity.json` under `C:/OmniAgent/raw27-fix/legacy-phone28/mirror/`. The last file contains exact nine-file conditional promotion candidates with old eTags, remote/current hashes, byte totals and compile-only review. At that initial audit the source continuity gate was not PASS. It is now resolved by the exact authorized reconciliation and independent readback above. This is separate from installed entrypoint coverage and old in-flight Bid PM runtime coverage.

No credential/profile file was manually inspected, and no token or auth body was exposed in logs. Authentication used the existing approved SDK/CLI credential and remote signer in memory. No job, mail send, QBO/BuildOps mutation, task-definition change or business-feed write occurred.
