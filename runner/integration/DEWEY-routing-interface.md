Shared routing/consumer contract for Dewey/main (runner owner implements consumer28.py):

- CO `gate/pc-codex-routing.json`: `{version:1,jobs:{<canonical name>:{enabled:true,certified:true,proofSha256:<64hex>,enabledAt:<UTC ISO>,graceSeconds:300}}}`.
- Only entries with BOTH flags and proof identity reserve work. No reservation for disabled/uncertified jobs or occurrences before enabledAt; weekday jobs do not reserve weekends.
- `delegation(document, occurrence, now, routing)` returns `delegated_awaiting_PC` before due+grace, or `PC_missed_start_recovery_due` afterward when no actual journal event exists. It never writes a row.
- `remaining_jobs(plan,journal,shift,routing)` omits only reserved certified jobs, includes pending original-occurrence recovery labels exactly once, and retains all other jobs normally.
- `pending_handoffs(journal,now,routing)` carries PC failures/expired claims and observed missed starts to an existing Claude shift, as `pc-handoff:<original PT date>|<job>|<slot>`. Missing PC heartbeat/start does not fabricate a PC started event.
- `claim_occurrence(..., actor='claude', routing=routing)` rejects early original-job claims while delegated. A recovery label can be claimed once; it keeps original schedule identity but actual current at/date. PC claims only at real work start.
- Current proposed central launcher and exact patch are `shifts.py.proposed` / `shifts-central-consumer.patch`. Routing-only rule diff is `shift-rules-routing.patch`. No individual procedure or Claude task definition changes requested.
- Four new delegation tests pass in `runner/tests/test_delegation28.py`: only enabled+certified defer, no fabricated started row, due actual PC claim, missed grace recovery original slot once, and failed PC alias deduplication.
- Still integrate the connector-facing trusted claim consumer bridge with the SAME token/atomic update functions. No claim of remote Claude pickup before that bridge is reachable. Existing test_central28.py executes proposed local handler against fixture journals.
- Do not edit main's todo_pipeline.py, Volta's ideas_pipeline.py, Galileo's fk_pipeline.py, or runner run.py dispatch while integrating gates. Coordinate any central code merge by checking integration-source-hashes.json first.
