# Handoff to Jason / agent 4fa4

Ownership transferred: shared I/O guard and every-writer integration/coverage. Runner agent resumes 3c. No agent messaging tool is exposed here; this shared file is the handoff.

Installed shared module: `C:/OmniAgent/common/synced_io_guard.py`.
Repo source: `tools/pc28/synced_io_guard.py`.
Exact deployed/repo SHA-256: `e792c36de3c6c8716a2e69d68541951763a6ee4321709e095a96868a1fd7bdd0`.

```python
from synced_io_guard import Guard
with Guard(job='actual-job-name', redirect_artifacts=True).install():
    run_existing_writer()
```

Normal published feeds: >500 NEW files or >200 MiB measured per run => LOG ONLY with job/path. Raw/cache/backup copies into sync fail before destination creation. Explicit adjacent staging/backup redirects go under `C:/OmniAgent/synced-io/<job>/{temp,backups}/<run-id>`. TEMP/TMP/TMPDIR are scoped to that job and restored. Log: `C:/OmniAgent/logs/synced-io-guard.jsonl`. No global Python instrumentation.

Performance patch INSTALLED: opening wraps only actual synced streams; local gzip/cache streams stay native. Synced streams cache their normalized key once. Local os.open descriptors never enter accounting; os.write caches only synced descriptors. Existing loaded processes were not killed or changed. 13 tests pass, including 10,000 tiny gzip writes with accounting/path checks patched to raise if called.

Tests: `python -B -m unittest discover -s tools/pc28 -p test_synced_io_guard.py`. All fixtures stay under C:/OmniAgent/synced-io-guard-tests, no cleanup/deletes or live business output copies. Byte limit test uses simulated accounting metadata; 501-small-files test creates actual fixture files. Do not call these real normal-job trip observations.

Only actual installed entry hook: `C:/OmniAgent/command-center18/parking-ingest18.py`. A bootstrap before its existing __main__ body enters Guard and reexecutes only the same entry with an in-process marker. Original business body and main-owned pc24/idea_sources27/raw_state27 are untouched. Exact patch and before/after hashes: `parking-launcher-guard.patch`, `parking-launcher-before.json`. Code-only local backup location is in that JSON. No task definition was changed by this agent. Main ran parking once, reported exit0/PC ok, final 1 new file / 3,508,901 published bytes / 17 paths; NO warning. Main subsequently restored its task; do not run another copy.

Other files READY BUT NOT INTEGRATED/SMOKE-TESTED:
- `synced_io_guard.cjs`: createGuard(job,{syncRoots?,localRoot?,python?,modulePath?}); check, record, writeFileSync, copyFileSync, copyTreeSync (whole tree preflight). Explicit adapter, not a global Node monkeypatch.
- `synced_io_guard.ps1`: New-SyncedIoGuard28, Invoke-SyncedIoPolicy28, Copy-SyncedGuarded28, Write-SyncedGuardedBytes28. Explicit file adapter; recursive copy deliberately requires a manifest. These two files are repo-only, not installed under common yet.
- `synced_io_launcher.py`: Python command()/CLI wrapper around the same guard; repo-only, not wired to tasks.

Coverage: `synced_io_coverage.py` produced `synced-io-coverage.json`: 65 Omni task action entries, 152 static immediate-code writer candidates, only parking confirmed guarded. No recursive raw/data scan. IMPORTANT inventory parser currently adds spurious duplicate relative paths for some absolute arguments and misses CMD inline cd/py entries. Fix that before claiming precise every-writer coverage. All uncovered task entries/candidate write call line numbers are present. Raw task arguments are read in memory then discarded; output keeps paths only, no credential values.

Next suggested integration: explicitly bootstrap Python entrypoints (after docstring/future imports), preserve every business body and task definition; central run_graph_job needs protection in its CHILD process, not only its parent launcher. Many tasks bypass it. Do not overwrite main's raw modules or re-create cloud raw index. Node/PS subprocess/native writes require their own adapters even when called from guarded Python; currently not covered. Direct os-level native extensions/subprocesses and arbitrary noncooperating writers are not guaranteed.

Main owns RAW27-FIX.md. All normal jobs remain under main control; no full-output jobs or extra parking run by this agent. User's task-definition-review requirement still applies to any definition edits.
