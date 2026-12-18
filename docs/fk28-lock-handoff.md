# R28 3d shared-mail-lock diagnosis

## Current status after main recovery, 19:15 PT

The old Advance holder PID 65684 was terminated by main at 19:13:09 PT after verified command/start-time/stack matching. The earlier 19:12:30 task stop had stopped the launcher only, leaving this detached child. Main reports task XML byte-equivalent and schedule/Enabled/Interactive unchanged; there was no full Advance apply rerun. Both resync adapter calls are now fixed; the complete byte delta and full before/after hashes are in fk28-results.md.

The actual byte lock is now held by parking-ingest18.py PID 42204. Its sole-handle/non-pausing stack is notes27.run:63 -> idea_sources27.run:40 -> pc24.run:349: Notes backup SQLite read inside open_graph. A bounded 60-second, 30-probe availability check ended busy at 19:15:06 PT. This FK owner launched no Lucas apply and stopped no process. The old Advance-specific recovery is complete; this new reader remains a separate active blocker. Do not treat the historical PID below as still running.

## Historical diagnosis before main recovery

Confirmed 2026-12-16: graph.lock is an actively busy Windows byte-range lock, not a stale PID/lease file. Its length is zero. mailgraph.locked opens it and uses msvcrt.locking; file contents are never parsed. Editing contents cannot release the OS lock. Do not delete, truncate, replace or bypass it.

Restart Manager found two current handle holders. Read-only py-spy dump --nonblocking (without locals/native dumps or pausing) distinguishes them:

- Holder: bidboard/advance.py PID 65684, parent launcher PID 85312, started 17:15 PT. Thread 73156: _GetGoodDispatch -> Dispatch -> Outlook.__init__ (advance.py:145) -> resync (347) -> main (785) -> run_with_backend (mailgraph.py:171). It is stalled in desktop Outlook COM while open_graph holds the shared lock. Last log records the board write at 17:15:14.
- Waiter: parking-ingest18.py PID 65932. Thread 87492: locked (mailgraph.py:67) -> open_graph (194) -> email_classifier26.main (216) -> pc24.run (335). This is not the lock owner or an auth-blocked queue lease. Earlier parking PID 65428 exited; it is not the current owner.

Two non-pausing stack samples recorded the same holder/waiter distinction. No credentials, local variable values or process memory dumps were collected. Diagnostics and raw stacks remain under C:/OmniAgent/fk28-private/20261217T022817Z, outside the repo.

Code cause: Graph backend calls main(Outlook(graph=graph)) while open_graph holds graph.lock. main calls resync(True, []) at lines 701 and 785 without passing that adapter. resync constructs Outlook() at line 347, entering desktop COM. The main:785 stack confirms this exact path, rather than a merely inferred stale-lock explanation.

Owning bidboard agent should validate and pass the existing Outlook adapter to both resync calls, test Graph mode without desktop COM, and separately handle the live stuck COM process in its own scope. Treat it as a live stalled writer that may resume, not as safely disposable stale metadata. FK/Lucas owner did not modify bidboard/common/runner code, kill/suspend processes, alter lock contents or launch any further filing retry. The single guarded Lucas apply already failed before acquiring the lock and made no mailbox changes. This blocker is explicitly reported rather than retried indefinitely.
