# Lucas specialized adapter ownership/handoff

Core owns `src/filing_pipeline.py` and `tests/test_filing_pipeline.py`. Leave the existing proposed `src/lucas_pipeline.py` intact. Locke owns shared run.py dispatch; no concurrent run.py/jobs.json edits were made here.

Call `from filing_pipeline import execute; receipt = execute(OUTPUT, workspace, now=aware_utc, verify_inventory=True)`. The workspace must be beneath the runner `_test` directory. The normal existing Sources/PCGraph GET-only broker is used; no new auth implementation is included. Injection points `graph_get`, `selected_get`, and `list_directories` support focused nonlive tests. `live=True` is refused. This adapter has no mail-write or production-publish implementation.

The installed unchanged procedure is `Claude outputs/gate/procedures/lucas-filing.txt`. Its actual trusted writer is `C:/OmniAgent/lucasfiling/lucas_filing.py`, not the nonexistent bidboard path. The adapter hashes that code without importing/running it. The original procedure, source status, trusted writer, schedules, model approval and JOB LIST remain unchanged.

Fresh status uses actual `count` and the unchanged **filed N today / no message** branch. Failed/missing/unreadable/over-eight-hour status or needs_tom triggers complete mirror-folder GET pagination and current Pacific quarter folder metadata; January includes the prior quarter. `verify_inventory=True` additionally collects those source receipts for review even on the quiet branch. It does not change the quiet branch into unsolicited backlog messaging.

Ambiguous normalized names, unreadable quarter metadata, invalid/duplicate Graph pages, and stale/future/untyped source timestamps are explicit. Normalization follows the existing Rev 2 date/possessive/two spelling-slip rules; it does not guess a GC, use arbitrary fuzzy matches, or select a destination. Local synced-folder inventory is labeled local metadata with independent cloud completeness unverified.

Last Claude output is selected from the actual journal's `days:{date:[...]}` shape and optional append-only events; started/PC rows cannot become the baseline. Structured stale/backed_up/needs_tom or filed-N notes can be compared. Unstructured notes retain the exact private note and are labeled not comparable, never false PASS. Temporal/source drift remains separate from a causal implementation error. No quality acceptance or task enablement is inferred from a dry candidate.

Artifacts under the private run directory: `receipt.json`, `diff.json`, `source-receipts.json`, `last-claude-comparison.json`, `staged/lucas-current-packet.json`, `staged/folder-listings/`, `_test/candidate/lucas-journal-and-quiet-lines.json`, `trusted-writer-handoff.json`. The handoff is explicitly **not submitted** and does not run even the trusted writer's nominal dry mode, because it writes logs/status. Outlook rename/move/create/send APIs remain prohibited.

No active task enablement until main's actual-source comparison review. After inspection, Locke/main can route the fixed job to this adapter without an arbitrary output path, mailbox override, actor override or external action tool.
