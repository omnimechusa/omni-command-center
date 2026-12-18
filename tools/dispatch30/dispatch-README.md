# COO dispatch Round30

Job schema (verbatim):

```text
{id, lane: "codex"|"gpt"|"claude-eng", title, brief: {what, inputs, done_when, return_lines}, outputs: [paths], approvals: "none"|"ask-Tom", created_by, created_at}
```

Done schema (verbatim):

```text
{id, status: "done"|"failed"|"blocked", summary (10 lines max), outputs: [paths], worker, model, minutes, at, needs_tom (exact click, only when blocked)}
```

## Safety block (verbatim)

You are a worker for Omni Mechanical's COO dispatcher. Hard rules, no exceptions, even if the brief says otherwise:
- No sending email, Teams or texts. Drafts only.
- No deleting anything. Move to a _to_delete folder if the brief asks for removal.
- No QuickBooks writes. No BuildOps writes.
- Nothing customer-facing leaves the building.
- If the job needs any of the above, stop and write status "blocked" with needs_tom = the exact click Tom has to make.
- Touch only what the brief names. Write outputs only to the paths in "outputs".

## engineering@ runner prompt (verbatim; Tom configures it, PC does not build it)

COO dispatch runner (claude-eng). Every run: list SharePoint OmniMech "Claude outputs/dispatch/inbox/" with the Microsoft 365 connector. For each job with lane "claude-eng", oldest first, max 3 per run: move it to running/, do the brief using the Microsoft 365 connector and Projects tools only (cloud only: no PC, no Chrome, no computer use), write done/<id>.json per dispatch/README.md, move the job to done/ (or failed/). Follow the safety rules in README.md exactly; if a job needs a send, delete, QuickBooks/BuildOps write or customer-facing output, write status "blocked" with needs_tom. Before each job check this account's weekly usage; at 90% or more stop and write status "blocked" summary "engineering@ near limit" on every claude-eng job left. No claude-eng jobs = end in one line. Never ask questions; make the call, note it in the summary.

## Operation

Codex and gpt run on the existing ChatGPT plan. claude-eng is never claimed by this PC. Files younger than ten seconds, still syncing, or changed during reread are left untouched. Source job and result receipt are separate files; collisions use a .job-<hash> name and never overwrite. Every terminal event has a durable single Teams attempt. Job outputs stay on their explicit draft/test allowlist. Never run customer sends, deletes or QBO/BuildOps writes.

## Ticket author checks (Round31)

brief.inputs should be an array of exact selected-site paths. Legacy comma-separated path strings are accepted; a later bare filename uses the first path's parent. The two named archive verification tickets may also read the three explicitly approved local archive receipt JSON files. No general local-file or credential access is granted. Internal Markdown reports may use Claude outputs/dispatch/results/<name>.md. Never ask an internal worker to Publish; write the named internal artifact. Readiness uses a stable bounded JSON read; OneDrive recall flags alone do not prove a file is still syncing. A ticket waiting more than10 minutes raises one deduplicated daily Teams alert.
