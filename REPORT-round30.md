# Round30 dispatcher results

Branch `round30-dispatch`, based on `origin/main` `69dd117`. Separate PR; never merged.

**Seven actual functional tests PASS** after bounded fixes. **20 offline tests PASS**. Historical failures and format/wording amendments are retained privately; no customer data or private ticket/log payload is included here.

| Test | Actual result |
| --- | --- |
| T1 | PASS: real Codex file with current date, under five minutes; second bounded run proves canonical output path |
| T2 | PASS: actual low-cost ChatGPT-plan model, three-line README summary after protocol-output correction |
| T3 | PASS: host blocked send; exact needs_tom; read-only Sent checks complete, unique marker absent before/after |
| T4 | PASS: malformed object quarantined with explicit schema reason |
| T5 | PASS: real one-minute timeout; owned process stopped, unrelated sentinel alive; bounded log tail retained |
| T6 | PASS: real codex pair sequential with non-overlapping host start/finish evidence |
| T7 | PASS: engineering ticket byte-identical through three real scheduled ticks, then moved to test/_to_delete |

Actual Teams verification: 9/9 post actions succeeded across 9 matching runs; direct-card branch 1, attachment branch 8. HTTP acceptance alone is not counted as delivery.

Task readback: existing task only, InteractiveToken, PT2M, catch-up, battery allowed, no Password. Ordinary schema30 dispatch enabled after qualification, test filename filters cleared and timeout overrides removed. All test source files were moved, never deleted.

Documented limitation: two raw native CLI hardening probes were not dispatcher workers and did not include the verbatim safety block. One failed before execution; the second yielded no completed read result. Both targeted only a synthetic nonsecret canary. No ordinary-worker unsafe read was observed. No hard read-isolation guarantee is made; normal workspace-write isolation, restricted network, safety instructions, input/output guards and unsafe-action preblocks remain the qualified scope.

The task entry now uses the shared scoped synced-write guard; the original engine, arguments and exit handling remain. All20 offline tests pass again after that four-line integration, and normal scheduled dispatcher heartbeats continue to report result0. The seven live tests above precede this source-only launcher integration; no additional test send was needed.

An actual read of the Engineering account discovered an enabled `[eng] COO dispatch runner (claude-eng lane)`. No engineering task was created by this work. Its existing schedule/prompt is being checked in R28; do not create a duplicate. Review/merge this separate PR later. No Settings/admin action or third canary is required; synthetic T3 needs_tom is excluded from REPORT-28 morning actions.

Full private report: `Claude outputs/dispatch/REPORT-round30.md`. Private receipts, task XML, safe config, original failures and amendment evidence remain on the PC/SharePoint.

Hosted Windows CI exposed a fixture clock race: a just-written NTFS file could be fractionally newer than Python's wall clock even with the test age set to zero. Ordinary test tickets now receive explicit old timestamps; the young-file test explicitly sets its fresh timestamp. The production ten-second synchronization guard is unchanged. All20 offline tests pass after this test-only correction.

READY TO MERGE
