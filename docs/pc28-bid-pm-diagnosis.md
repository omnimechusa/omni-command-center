# Bid Board PM: read-only diagnosis

Confirmed existing blocking chain, not a new run: Task Scheduler's live instance uses launcher PID43424, created **2026-12-15 21:17:15 PST**. It waits for child scan.py PID39800, created one second later. Windows Wait Chain Traversal confirms child thread48584 is blocked in **COM on Classic OUTLOOK PID53752, thread42420**. No cycle was detected; this is not a proven cyclic deadlock. Wait metadata is a current sample, not proof that the call remained blocked continuously for the process's whole lifetime. No process memory/locals, object names, credentials or browser session were read; no debug privilege was enabled.

The task's LastRun/last-attempt field is **2026-12-16 16:05 PST**, not the live processes' creation time. LastTaskResult2147946720 is **0x800710E0**, Windows text **The operator or administrator has refused the request**. It is not scan.py's completed exit code, proof of a Graph403, or proof of browser-auth failure. Task execution limit is PT72H and MultipleInstances=IgnoreNew. These settings permit the old instance to remain and prevent overlapping instances, but the exact cause of the later refused launch is unproved: Task Scheduler Operational history is disabled. The probe did not enable it or change the task.

Current scan.py and mailgraph.py on-disk modifications postdate the old processes (2026-12-16 20:07 and20:54 PST). Current scan.py retires its Classic fallback and routes new execution through Graph-only policy; updating source files does not hot-replace already loaded Python code. The current old worker has pythoncom312.dll loaded and its native wait is COM to Outlook. Browser sign-in/consent is **not established as necessary**. No request to Tom to repair auth is justified by this evidence.

Shared status.json reports successful scan at2026-12-16T20:05:52Z (12:05 PST),51.6seconds, with board copy. Shared scan-graph.log last write is20:12:04Z. The AM/PM tasks share these outputs: their freshness cannot prove that this live PM instance completed. No private job/message subjects are copied into this document. Existing log fallback lines are not assigned to this old instance without an instance marker.

Actual staging Health readback correctly reports **running-unverified**, sourceTask Running/result2147946720, writerLastGood:null, cadence:null (calendar cadence not invented), observer green/current, processHealthy:null. The observer being healthy does not make the job or its business feed fresh. Registered executionDeadlineSeconds is null; the Scheduler's generic72-hour limit is not silently promoted into a meaningful healthy job deadline.

Safe boundary: no task End/Run, process kill, mailbox/BuildOps/QBO write, notification or Outlook close was performed. Do not replay scan as a diagnostic: its normal non-read-only tail can call bidmail.run(True), which is an existing mailbox-mutating path. Existing Classic recovery still needs the authorized graceful-close/empty-Outbox/nothing-sending conditions; no closure was attempted by this read-only investigation. Existing old COM work may outlive source changes, so archive holder gates remain necessary. No claim is made that an untested recovery would succeed.

Evidence under `C:/OmniAgent/local/bid-pm-diagnosis28/`:

- `scheduler-processes.json`: actual instance, process creation/parent/name/source references, task settings/code and disabled-history status; no command lines persisted.
- `wait-chain.json`: exact native thread/process/COM chain; no object names/process dump/privilege adjustment.
- `health.private.json`: actual filtered staging API response, not a fixture.
- `summary.json`: machine-readable conclusions and explicit unknowns.

Native API/limitations: [GetThreadWaitChain](https://learn.microsoft.com/en-us/windows/win32/api/wct/nf-wct-getthreadwaitchain), [WAITCHAIN_NODE_INFO](https://learn.microsoft.com/en-us/windows/win32/api/wct/ns-wct-waitchain_node_info). Wait information is dynamic; no unsupported browser/auth diagnosis is inferred from it.

Guard consequence: deployed entrypoint hooks are present, but this already-running process predates the source updates. Whether it loaded any earlier scoped guard is unverified. File edits do not retrofit its interpreter. Safely ending/replacing it or injecting new runtime code is outside this read-only task; no such action occurred. Current source classification is not evidence that this old instance is guarded.
