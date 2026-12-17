# Round30 COO dispatcher

Standalone implementation of `ROUND30-SPEC.md`. The existing PC task runs `run_task30.py`; it does not build or schedule the engineering runner. R28 source files remain untouched.

The wire contract requires an object `brief`, explicit model, conditional `needs_tom`, and canonical SharePoint paths in `done.outputs`. Labels and URLs are report metadata, not output paths. `dispatch-README.md` includes both requested schema literals, the safety block and engineering prompt verbatim. `schema.json` validates each job/receipt; malformed files are quarantined with explicit receipts.

Workers use the existing ChatGPT login through native Codex, a separate process, workspace-write permissions, restricted network and no interactive approval. The full safety block precedes the brief. Host code stages named inputs, validates output allowlists, publishes verified drafts and owns notifications. No arbitrary Graph/Key Vault helper is given to the worker. This is an instruction/host-guard boundary with normal Codex filesystem semantics, **not a claim that all outside-workspace reads are OS-denied**. See [the optional diagnostic method](READ-SCOPE-DIAGNOSTIC.md).

Stable files must be at least ten seconds old and byte-identical on reread before a native move. Lane locks serialize jobs independently; the shared runner startup byte lock covers initialization only. Original jobs move into done/failed separately from receipts; filename collisions never overwrite either. Logs include actual start time. The 30-minute limit owns/kills only its child tree; the qualification override is one minute. Failed receipts carry up to twenty available JSON-escaped log lines while keeping summaries under ten physical lines. Logs and actual receipts remain private.

`prepare30.ps1` backs up config/code/XML and upgrades the existing disabled task. It installs only the schema dependency into the assigned runtime's `vendor30`; it does not modify another runner environment, enroll credentials, create another task, or enable the task. It reuses existing local selected-site, common guard, Key Vault and startup-lock helpers.

Offline tests:

```powershell
python -m pip install -r tools/dispatch30/requirements-unit.txt
python -B -m unittest discover -s tools/dispatch30 -p test_round30.py
```

Twenty offline tests pass. All seven actual functional tests pass after bounded corrections. Nine actual Teams post actions succeeded, including both mutually exclusive payload branches. Test sources were moved to `_to_delete`, never deleted. The T1 canonical-path second run and explicit historical receipt amendments preserve originals; T3's wording amendment is not another mail test or Teams send. Full private evidence is in the PC runtime and `Claude outputs/dispatch/REPORT-round30.md`; sanitized results are in [REPORT-round30.md](../../REPORT-round30.md).

`qualify_live.py`, `remediate_live.py` and the amendment/report tools are explicitly invoked operational tools, never run by import or CI. Do not rerun them casually: actual terminal test events send authorized Teams lines. CI runs offline tests only and uploads no private artifacts.

External API-provider routing remains OFF. The gpt lane uses a low-cost model actually tested on the existing ChatGPT plan; no paid API key is used. Tom may create the separately specified engineering runner from the README prompt; there is no engineering task implementation here. PRs are reviewed separately and never merged by this agent.
