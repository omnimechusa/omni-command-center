# R28 QBO legacy integration: source ready

**Current software tests: 171/171 PASS under actual Node 20.20.2. Actual-source offline construction PASS; strict older-snapshot parity remains FAIL in four of five files.** Main owns deployment and every PC-idle read window. Stage 6 live-confirmed the aging-header repair; diagnostic 7 retained a verified complete private capture before the next PL failure. Current TOTAL/Python-sum repairs are proven offline on that actual capture and await main's next live build. No complete live two-run acceptance is claimed.

The existing QBO job now builds the two legacy outputs (ar-latest.json and pl_class.json) alongside live.json, department-margins.json and bank-accounts26.json. It retains all 17 original pure-port test cases, adds concrete root regressions, and includes the reviewed aging-header and TOTAL/Python-float compatibility repairs. The original README documents the current source/live/parity outcomes and Addon 4 retry rule. The host supplies the existing selected-site reader and existing QBO session client; there is no second authentication path. Source contracts and root job profiles were not edited.

## Changes

- `hub/src/jobs/qbo-workbook.mjs`: read cached values from the fixed AP Approval workbook and Vendor Balance Detail sheet with pinned exceljs 4.4.0. Never evaluate/recalculate formulas or substitute invented zero. Cached zero/false/empty-string results are preserved. Required consumed cells with missing cache/error values block the job; unused cache gaps remain explicit metadata. Merged followers, dates/number formats and workbook date system are retained consistently with the legacy reader.
- `hub/src/jobs/qbo-legacy/host.mjs`: preflight the actual workbook and prior legacy files BEFORE entering the existing QBO session. Preserve byte hashes and raw eTag/lastModifiedDateTime strings. Reuse the pure projections, enforce all five exact unique output paths, full source coverage and reconciled/nonstale class periods.
- `hub/src/jobs/qbo.mjs`: optional legacy packet uses the same injected session, caches equivalent report requests, adds the prior-month class report and fully paginated account query, and preserves source report Header.Time strings. Existing three-output default remains compatible when no legacy packet is supplied.
- `hub/src/jobs/integration.mjs`: connect actual shared-reader preflight, snapshot building and complete legacy projection; retain three private workbook/provenance/raw-report artifacts.
- `hub/src/jobs/qbo-invoker.mjs`: capture all five existing reference files, map candidates by canonical path, compare all five, and retain ORIGINAL reference bytes rather than reserializing JSON. Recheck workbook bytes before staging; changed source blocks without repeating the QBO session. Duplicate/readback validation requires all five comparisons and all 14 artifacts.
- `hub/package.json` / lock: add pinned exceljs 4.4.0. Main corrected the Windows Node 20 test command to use the test directory; that correction is preserved.

Fixed cash source remains `Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx`. Existing finance file paths and pure projection shapes are unchanged. Workbook cash is not replaced with QBO bank totals. Source timestamps remain raw evidence and business-period timestamp differences remain visible to all-field comparison. No PC producer is imported/executed, no workbook is written and no old source file is removed.

## Validation and limits

Meaningful new synthetic tests cover cached formula behavior/date/merged-cell handling, preflight failure before session use, shared session/report reuse and account pagination, five-output completeness, invalid/missing sources, exact source timestamp preservation, raw reference BOM/whitespace preservation, workbook change during run, missing/readback-corrupt artifacts and duplicate comparison integrity. The old 17 pure-port tests also pass. The initial integration suite totaled 141; main added the app-guard test (142), and seven header-repair tests now bring the complete suite to 149, with zero failures/skips.

Final exact command (cwd hub, executable actual Node 20.20.2):

```text
node --test tests/ src/jobs/qbo-legacy/projections.test.mjs
```

Private immutable diagnostic checkpoint: `C:/OmniAgent/local/qbo28/build-20261217T095818Z/`. The final directory-command log and receipt are `hub-node20-final-directory-tests.log` and `hub-node20-final-directory-tests.private.json`; the owned source/hash/freeze receipt is `qbo-source-ready.private.json`. The earlier explicit-file 141-pass command is retained separately, not confused with the later Windows-compatible command.

Eight original qbo-legacy executable/test/catalog files still match their initial before hashes; the original README is current, and values.mjs has the authorized aging-header validator repair. The original 17 projection tests remain unchanged. The new source snapshot lists every changed/new integration file plus package/lock/test files. No raw business data is in these public tests or this document. Private runtime evidence must remain private and must not become Actions artifacts. The build packager was inspected but not run: its shared latest-package pointer is owned by main's concurrent deployment.

**Remaining live proof:** main builds/deploys this revision, approves an actual PC-idle QBO read window, runs the owner-authorized shadow invocation, and reviews all five real comparisons plus source/readback receipts. Actual workbook/source availability was reported by main; exact native projection parity is not asserted from synthetic tests. Automatic cutover stays false and productionWrites remains false. No QBO credential refresh is authorized merely by this source-ready result.

Final freeze: no executable changes remain owned by this worker. Main added qbo-finance to the outer app.js job-run allowlist with its own security test; main owns that change and the stage 5 build. Packaging may proceed while the contract manifest is being resolved, but Hub rollout remains gated on its resolution. No QBO session is started by this handoff. Addon 4 retries use three DIFFERENT failed fixes for one root cause or a genuine Tom-only gate, with one revisit at the end; the old two-failure stop rule is superseded.


## Repair checkpoint: actual aging report omits ReportBasis

Main's first real stage 5 run reached QBO authenticated GETs and normal KV token rotation, then failed with one JobBlocked attempt and no publication. This source worker made no live call or refresh. Private actual failed checkpoint: C:/OmniAgent/local/qbo-shadow28/first-job-checkpoint.private.json. Main's actual existing PC header capture is actual-existing-report-headers.private.json in the same directory.

The defect was the universal Accrual requirement. Actual AR/AP aging headers omit ReportBasis; the official [AR Aging Summary](https://developer.intuit.com/app/developer/qbo/docs/api/accounting/all-entities/aragingsummary) and [AP Aging Summary](https://developer.intuit.com/app/developer/qbo/docs/api/accounting/all-entities/apagingsummary) examples confirm this structural omission. The repair accepts absent basis only for fixed aging identities with exact EndPeriod and one matching report_date option. Explicit Cash/null/invalid basis, wrong names/dates and missing BalanceSheet/P&L basis remain blocked. Raw source headers are not normalized or fabricated.

New qbo-report-headers.mjs captures bounded metadata before validation. qboSnapshot reports every fetched header through the host callback; integration carries it, and the QBO-specific private state adapter retains it on failure without touching shared runtime logic or publishing candidates. Requested identity/date fields and actual allowed header names/dates/basis/time/presence/types are retained; business rows, arbitrary option values and auth material are excluded. Unknown values become validity/type diagnostics. The failed-build regression verifies one attempt, zero staged batches, no lastGood advancement and no sentinel data leakage.

Repair evidence, before snapshots, actual source-evidence hash and final exact 149-pass command/log are under the current private pointer C:/OmniAgent/local/qbo28/current-header-repair.txt. Current hashes are in qbo-legacy28-source-freeze.json. Earlier 141/142 checkpoints remain historical; the first actual run is not relabelled PASS. Source repair is ready for main's next build; no second actual run occurs until main's approved idle window.


## Stage 6: precise blockers and private offline source capture

Main's actual stage 6 run passed all ten report-header checks, including the no-basis AR detail header, then stopped once before publication at qbo_legacy_sources_or_reconciliation_incomplete. The basis defect is live-confirmed repaired; the new root is **NOT yet identified**. Its old checkpoint contains ten bounded headers but neither exact legacy blockers nor a complete raw input capture. Those omitted inputs cannot be reconstructed retrospectively from that checkpoint, and it has not been rewritten. No TOTAL/Total adapter or P&L money/period/tolerance change was added on speculation; pl-class.mjs remains unchanged.

The current source now captures before completeLegacyOutputs can throw. QBO-only private checkpoint fields are qboLegacyDiagnostics (exact known blocker codes, boolean coverage, period presence/stale/check booleans, row/class/net-income-column/mismatch counts and nonzero delta flag) and qboSourceCapture (containerName, immutable manifest key/hash, eight artifacts and verified-readback flag). These diagnostic fields contain no money, business names or auth content. The generic HTTP error remains bounded. Other projection exceptions still retain their header diagnostics and error code; a complete source-read snapshot is only claimed after qboSnapshot has completed its existing reads.

The private capture uses only the already configured private Blob container and identity. It writes eight fixed artifacts with ifNoneMatch='*' and exact byte readback, then an immutable manifest: all FIVE original PC JSON references byte-for-byte, AP workbook bytes, raw QBO report bodies/accounts/entity-query results, and source/capture dates/provenance. Report Header metadata is preserved for reproduction; **HTTP/auth headers, tokens, readers/session clients and secrets are never part of the capture input**. No container/resource is created. Conflicting content/readback failure is JobBlocked, stops at one attempt and does not repeat auth. Capture goes under jobs-source-captures/qbo-finance/, independent of board/candidate staging. A legacy failure does not publish a board, stage a candidate batch, advance lastGood or mark an occurrence complete. The existing successful 14-artifact output publication remains unchanged.

Raw data and any copied manifests remain PRIVATE, never Git/Actions artifacts. The checkpoint says which existing private container holds the manifest. Main may download that manifest plus its eight artifacts through the normal existing Blob reader, storing each by its manifest name in one private local directory. Then run:

```text
node tools/replay-qbo-capture28.mjs PRIVATE_DIRECTORY/manifest.json CHECKPOINT_MANIFEST_SHA256 PRIVATE_DIRECTORY/replay.private.json
```

The tool verifies the checkpoint's manifest digest, exact artifact inventory, every byte count/hash, reparses the ORIGINAL workbook caches and original JSON reference bytes, and replays qboSnapshot/legacy projections with in-memory captured reports/entities only. It performs zero network/QBO/auth calls and imports no PC producer. The output file is created once, outside the public repo; stdout contains only status/blocker codes. An unchanged synthetic reconciliation failure reproduces the exact blocker/coverage/period diagnostics. No source date, raw Header, amount or array order is normalized away.

Current validation: **48/48 focused QBO/legacy tests PASS under Node 20.20.2**. The wider checkpoint was 151 PASS / 1 FAIL (152 total), in concurrently owned core.test.js:162, dynamic photo contract enforcement; that contract/manifest work was left to its owner. Earlier 141/142/149 passing checkpoints remain historical. New tests cover private capture before a three-period reconciliation failure, exact blocker replay with zero new reader sessions, source/manifest tamper refusal, immutable conflict with one attempt and no publication, and successful five-output offline replay.

This is **capture/diagnostic readiness**, not a claimed fix for the unknown actual reconciliation root. Main owns the next build, manifest gate, rollout and bounded PC-idle window. The source worker has made zero QBO calls/refreshes. Once the actual private bundle exists, the root can be repaired and retested OFFLINE before any further normal-session read. No extra auth run was initiated to investigate the hypothesis.


## Final captured-source root repair and strict parity outcome

**Current software validation: 171/171 complete Hub tests PASS on Node 20.20.2; zero skips/failures. Actual-source offline construction: PASS. Strict old-snapshot parity: FAIL in four of five files; no live two-run acceptance or cutover certification.**

The downloaded eight-artifact bundle was verified against manifest SHA256 `24e8ea99e867fe942572e9101c3d9f97a9b2a6c31ceb241470eaa4c58f6f12d8`. Authentic before replay reproduced all three PL blockers. The actual Classes reports use TOTAL in every period, while legacy output requires Total. The shared repair canonicalizes only that reserved API header, retains all other labels/array order/raw evidence, rejects ambiguous duplicate total columns and uses the actual reserved key in direct parser calls. The subsequent Python 3.12 float-sum compatibility repair preserves cancellation/signed-zero behavior without changing rounding, reconciliation tolerances, dates or financial values. The changes were independently replayed; they were not overwritten by competing expected-block edits.

All three periods now reconcile with zero mismatch columns and zero classes-minus-total delta. Row counts are 48/60/87; class counts 5/5/9. The native output retains canonical Total amounts/check keys. New synthetic tests independently cover compensated cancellation and preservation of other class labels, deleted-label suffixes, ordered rows, raw report data and explicit zero values. Existing TOTAL/real-discrepancy/duplicate-column regressions remain in the pure-port suite.

The original installed PC named pure functions were AST-extracted into isolated memory-only oracles. No producer module was imported, no producer/main/task was executed, no auth/env/refresh/writer function was loaded and no network call occurred. On the SAME captured reports/entities/workbook, the original live reconstruction helpers, margin parser, bank projection and AR/detail/summary/balance/cash helpers match with **zero field differences**. All three PL pure-parser outputs on the same API-derived worksheet grids now also match with zero differences, including signed zero. Earlier one-signed-zero-difference evidence remains preserved historically. This proves the pure-port behavior on those inputs; it does not claim that API grids are identical to the original memorized XLSX representation.

The current strict older-reference diff is fully classified, without suppressing any entry:

| Category | Business-field differences |
| --- | ---: |
| Captured date / source provenance changes | 27 |
| AP aging bucket/raw-cell changes across actual Dec 16 to Dec 17 report date | 14 |
| Unresolved PL display / ordered-row / inherited-code representation | 1,734 |
| Total | 1,775 |

The original comparator separately excludes 14 exporter/generation timestamp entries; the untouched all-field ledger totals **1,789**. File-level business counts are live 23, margins 3, bank 0, AR 8, PL 1,741. These supersede the earlier 1,776/1,790 counts by exactly the repaired signed-zero check entry; that entry was fixed in software, not ignored by the comparator. The 27 date/provenance entries remain counted as business differences under the existing policy.

AP open total, over-30 total and every vendor balance are unchanged; the captured reports genuinely have different dates and aging-cell distribution. AR's eight differences are source/date fields, with zero same-source numeric/structure oracle differences. No report date or source stamp was relabelled to match the older file.

For P&L, a diagnostic-only label comparison explains Not specified/Not Specified capitalization and the API's literal `(deleted)` suffix on retired classes. After that NON-ACCEPTANCE alignment, every prior row is present in original relative order, all matched monetary values and all net-income values agree, and the extra API rows (12 MTD, 10 last-month, 12 YTD) are all zero-valued. Two row codes differ (one MTD, one YTD): actual API-derived grid parsing leaves them empty where the older XLSX representation caused inherited codes. These differences are retained as unresolved legacy representation parity; the diagnostic mapping was NOT added to production code or acceptance. No class was renamed, zero row hidden or old code copied from a baseline to manufacture a match.

The actual existing mtd/lm/ytd XLSX files were read with cached values only. Original pure parse reproduces each captured prior JSON period exactly. These are genuinely the older memorized-report inputs. Their structural parent-header cells differ from API zero-valued Header cells; a blanket zero-to-blank/drop rule is not supported, because one matching last-month XLSX header explicitly contains a real zero. Accordingly, no guessed structural-row filtering/inheritance rewrite was made. Snapshot parity remains FAIL rather than using a date waiver, money tolerance, arbitrary class normalization or row deletion.

Private, read-only/offline receipts are in `C:/OmniAgent/local/qbo-shadow28/attempt-20261217T115344Z-00b4bc/capture/`: authentic replay-before, actual-pc-pure-oracle-final, same-source-pc-oracles, existing-xlsx-header-oracle, independent-five-output-final and complete-difference-ledger `.private.json` files. Full business values, raw source documents, oracle outputs and diff details stay private. No such payload was copied into the repository or Actions artifacts.

**Freeze / remaining proof:** the demonstrated construction/numeric compatibility defects are repaired and source-tested. No new account/amount/date algorithm change is justified by these captures. Main owns any fresh build/idle window; a patched live shadow can prove construction/publication, but the unchanged strict two-match migration gate must remain FAIL until the real source-representation differences are resolved. No QBO authentication/GET/refresh or PC writer was invoked by this worker during offline repair. No schema/contract source was edited.
