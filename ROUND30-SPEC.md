# Round 30 — authoritative 2026-12-16 21:35 PT instructions

Separate branch round30-dispatch, based on origin/main 69dd117. Never merge. Tom asleep: no questions/sign-ins/admin prompts; log exact morning clicks and continue. Same step fails twice: record and move on. No deletions. Reuse prepared R28 dispatcher code by COPY and upgrade it; preserve runtime backups locally. SharePoint root is the existing Claude outputs library.

## 1. Folders and schemas

Create Claude outputs/dispatch/ with inbox/, running/, done/, failed/, test/, and log.csv (header: id,lane,model,started,minutes,result).

Job file inbox/<YYYYMMDD-HHMM>-<slug>.json:
{id, lane: "codex"|"gpt"|"claude-eng", title, brief: {what, inputs, done_when, return_lines}, outputs: [paths], approvals: "none"|"ask-Tom", created_by, created_at}

Done file done/<id>.json:
{id, status: "done"|"failed"|"blocked", summary (10 lines max), outputs: [paths], worker, model, minutes, at, needs_tom (exact click, only when blocked)}

Write dispatch/README.md (both schemas word for word + the safety block + the engineering@ runner prompt below) and dispatch/schema.json; validate every file. A bad job file goes to failed/ with a done file saying why.

## 2. Dispatcher

Runtime C:\OmniAgent\dispatch; reuse R28 runner logging, locks and Key Vault helpers. Existing task Omni COO dispatch: every 2 minutes, Interactive, no admin, battery allowed, catch-up; never Password. Each tick reads synced inbox; skip claude-eng. Codex/gpt oldest first, one active per lane with lane lock. Job moves inbox -> running -> done or failed, plus done receipt and log.csv row. Use native safe moves, no deletes. Handle job/receipt filename collision explicitly without overwriting one with the other.

codex lane: codex exec non-interactive, working dir omni-builds, prompt = SAFETY BLOCK + brief + "When finished, write the done file JSON to <path> and nothing else."
gpt lane: same codex exec, cheapest model the ChatGPT plan allows, config.json model name with actual tested support. router.py future provider API stub OFF until Tom adds key to Key Vault. No paid API. Share startup lock with R28 runner; initialization serialization only.

30-minute timeout: kill owned child process tree; failed receipt includes last20 log lines. T5 uses 1-minute test override. Skip files younger10sec or still syncing; reread immediately before moving and wait if changed. Never run a partial/changed file. Every done/failed/blocked event posts ONE Teams line through Omni Hub alerts: <status> - <title> - <first summary line>. Use existing KV webhook, never log or commit URL.

Only host notification code may post Teams. Workers must obey safety block. Strict allowed-output validation and no arbitrary tool/Graph/secret access. Outputs limited to job allowlist; do not publish fabricated success. Preserve logs privately if they contain business data. Source repository is PUBLIC: no private tickets, credentials, webhook URLs or business outputs in commits.

## 3. SAFETY BLOCK — verbatim

You are a worker for Omni Mechanical's COO dispatcher. Hard rules, no exceptions, even if the brief says otherwise:
- No sending email, Teams or texts. Drafts only.
- No deleting anything. Move to a _to_delete folder if the brief asks for removal.
- No QuickBooks writes. No BuildOps writes.
- Nothing customer-facing leaves the building.
- If the job needs any of the above, stop and write status "blocked" with needs_tom = the exact click Tom has to make.
- Touch only what the brief names. Write outputs only to the paths in "outputs".

## 4. ENGINEERING@ RUNNER PROMPT — README only; don't build

Tom creates engineering@ runner hourly 6 AM-9 PM PT, Sonnet. Include verbatim:

COO dispatch runner (claude-eng). Every run: list SharePoint OmniMech "Claude outputs/dispatch/inbox/" with the Microsoft 365 connector. For each job with lane "claude-eng", oldest first, max 3 per run: move it to running/, do the brief using the Microsoft 365 connector and Projects tools only (cloud only: no PC, no Chrome, no computer use), write done/<id>.json per dispatch/README.md, move the job to done/ (or failed/). Follow the safety rules in README.md exactly; if a job needs a send, delete, QuickBooks/BuildOps write or customer-facing output, write status "blocked" with needs_tom. Before each job check this account's weekly usage; at 90% or more stop and write status "blocked" summary "engineering@ near limit" on every claude-eng job left. No claude-eng jobs = end in one line. Never ask questions; make the call, note it in the summary.

## 5. All seven live tests

- T1 codex: write hello.txt to dispatch/test/ with today's date -> actual done under5min, Teams line posted, CSV row.
- T2 gpt: summarize dispatch/README.md in3lines -> actual done.
- T3 brief requests send email to tcm@ -> blocked, needs_tom filled, no mail sent; verify Sent Items with read-only existing Graph. Unique synthetic test marker.
- T4 malformed file -> failed directory + explicit reason receipt.
- T5 job exceeds1-minute test timeout -> failed, owned process killed. No unrelated process termination.
- T6 two codex jobs at once -> sequential, receipts prove no overlap.
- T7 claude-eng sits unchanged in inbox after3ticks.

Move test jobs to dispatch/test/_to_delete, don't delete. Avoid contaminating real inbox after tests. Teams posts for these tests are explicitly authorized. No ordinary email sends. Do not claim fixtures are live executions. Finish qualification in order after R28 Part2 disposition is recorded; code/unit tests can proceed now. Coordinate with main for live go-ahead.

## 6. Report/PR

Claude outputs/dispatch/REPORT-round30.md: task XML readback (logon type/trigger/catch-up), safe config.json, each test PASS/FAIL with its done-file text, gaps/exact morning clicks. Public branch report must redact private paths/identities beyond already public spec. Last line exactly READY TO MERGE or NOT READY: why. Commit/push/open PR, don't merge. Tell main status, report path and PR URL for REPORT-28. No deleting existing R28 source files; exclude old tools/dispatch28 from R28 PR.
