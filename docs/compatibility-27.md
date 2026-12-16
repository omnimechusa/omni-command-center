# Round27 additive compatibility audit

Baseline: `5edb09b1cb2eadbaf6e7c31beba724a314bf285d` (v60). Audit date: 2026-12-16. Writers and browser remain live. No application/report files were edited by this audit. The two writer repairs below were subsequently selected within the user-authorized repair scope and deployed; the only separate local metadata operation was the recorded OneDrive pin diagnostic. No task definitions, credentials, mail sends, conflict restores or deletes were performed.

## Results and causal classification

1. **Fixed and deployed: dispatch fallback loses visible scope.** `tools/pc26/board_views.py:dispatch_projection` replaced `job_name = jobName || issueDescription` with a property title plus new `job_scope`. Without `C:/OmniAgent/maint/ui-fields.json`, no `readable_dispatch27` overlay runs. v60 `app21c.js:visitCard21` reads `job_name` and `description`, never `job_scope`, so scope disappears without any exception. Repair: append original `issueDescription` to original visit `description`, deduplicating exact strings; retain `job_scope`. Output remains `boards/dispatch/week.json` with `visits[]`, unchanged IDs/types/assignments. This was a content regression, not an observed refresh error.

2. **Fixed and deployed: newly reachable null-property crash.** The new `buildops_ui.py:normalize_dispatch` fallback evaluated `job.get('property',{}).get('companyName')` for a job with no name/property-name, nonempty scope, and `property: null`. Before R27, nonempty `issueDescription` short-circuited that access. R27 raised `AttributeError: 'NoneType' object has no attribute 'get'`. `collect()` therefore returned no complete result, and `run()` never atomically replaced `C:/OmniAgent/maint/ui-fields.json`. This can leave dispatch **and timecards** stale, because both share that cache. Repair: `(job.get('property') or {}).get('companyName')`; scope remains in description and the final title remains `Job #...`. No current-feed browser error was attributed to this conditional defect.

3. **Observed owner Email failure: local OneDrive availability, not demonstrated schema/Graph failure.** Exact source: `Open Construction Projects/Claude outputs/boards/cc/replyq.json`, local prefix `C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/`. Node reads returned `UNKNOWN`; Python returned `OSError: [Errno 22] Invalid argument` **before JSON parsing**. Current file length 395880 bytes; recorded mtime 2026-12-16 21:04:14 UTC. Packet file length 13196 also failed Python reads. Initial independently observed attributes were 4199968 (`0x401620`, Archive/Sparse/ReparsePoint/Offline/RecallOnDataAccess); later Python stat recorded `0x400020`, demonstrating metadata changed during investigation. These flags support a local hydration/provider issue; they do not prove its underlying cause or remote state.

   Current parity bootstrap catches that local exception and returns synthetic HTTP 403. v60 `g → requestFailure23 → CCOwner22.mailError → data → Promise.all → CCError24` consequently renders “SharePoint feed could not refresh.” **That 403 is mock translation, not an actual Graph response.** Schema of the current reply queue could not be established. No conflict content was read/restored. Pinning exact `replyq.json` with `attrib +p -u` returned 0, changed attributes to `0x480020`, preserved length/mtime, and two subsequent Python reads still failed. This was an agent-selected reversible local hydration diagnostic within the requested refresh diagnosis, suggested by the coordinating agent, not an explicit user pin instruction. Remote Graph availability remains unverified; local diagnosis remains OneDrive blocked.

4. **Discarded startup race, not feed incompatibility.** Initial owner Today captured “Account or profile changed; the previous read was discarded” during demo boot/profile switch. After waiting for boot and explicitly settling the selected profile's Today render, owner/Lucas Today both rendered with zero captured errors. Do not classify those initial epoch guards as writer regressions.

   Writer replacement check: `apply_reply_suggestions26.py` imports `operating_requests26.write`, which writes a UUID temporary file then calls `os.replace`; its `replyq.json` update therefore uses atomic replacement. `pc24.py.write` similarly writes `.r24.tmp` then replaces its target. Atomic replacement prevents a partial local JSON write by those helpers; it does not establish that OneDrive has hydrated the resulting current file, provide a distributed merge lock, or identify which other writer created a conflict copy. No causal conclusion about conflict provenance is supported by this audit.

5. **Separate new-feature producer mismatch, not a v60 regression.** `operating_sources27.py` scans `pos.get('docs',{}).values()` for `sourcePoId`, but the deployed PO export is `{updatedAt,source,items:[...]}`. Thus that branch cannot contribute PO links. `C:/OmniAgent/leadtime/po-ids27.json` remains an independent fallback. v60 does not read `po-links27.json`; this mismatch cannot explain its refresh panels. The coordinating agent subsequently fixed and deployed this additive v61 producer: it now reads current `items[]` and legacy `docs`, retaining ambiguity rejection. Six PC tests pass, including a current-items/legacy-docs/conflicting-ID regression. One normal projector pass succeeded; backup/hash/readback are in `evidence-27/po-link-deployment.json`. This does not alter v60 source contracts.

## Browser baseline and exact coverage

`tools/audit-v60-browser27.cjs` serves an isolated `git archive 5edb09b` under `%TEMP%/round27-compat-base60`, sets `CC_APP_ROOT` to that directory, and imports the **current** `tools/parity-local.cjs` bootstrap. Chromium uses current synced company feeds; network outside localhost is blocked. Mail/calendar/To Do responses are empty synthetic values. All mutation operations are blocked. There is no live auth. No buttons/actions/sends are exercised.

The original full sweep covered **141 enumerated routes: owner 81, Lucas 60**, at 1440px. **One visible refresh failure: owner command/email. Zero pageerrors.** Owner/Lucas dispatch, metrics, timecards, lead times, callbacks and uniforms rendered. The sweep includes shared tool routes and redirects. It does not establish real Microsoft authorization, mailbox correctness, mobile layout, or dynamic pages that were not reached. Static optional asset/page misses and caught fallbacks are retained as evidence but are not counted as causal refresh failures.

The settled recheck covered owner/Lucas `command/today` and `command/email`: Today passed for both, Lucas Email passed, owner Email retained the same local replyq-read failure. The initial full results are preserved separately. The coordinating agent separately reported 290 PASS / 2 FAIL (both owner Email); that is not relabeled as this audit's independently executed 141-route run.

Static source inventory covers **70 production non-vendored JS/HTML files**, **258 conservative literal references**, and **235 complete wrapper/callsite lines** at v60, retaining `file`, `line`, expression and dynamic source. It includes inactive/legacy/config/write references deliberately; it is not an assertion that every literal is a feed read. The browser expands computed/scoped paths: **547 unique read/mirror paths**, each mapped to exact owner/Lucas routes. Of these, 229 were locally readable with file/JSON shapes, 318 returned local read errors. Many are optional dated photo manifests or caught alternative JobBoard filenames. They are not 318 broken routes.

Every exact observed path, consumer-route mapping, length/hash or read failure and JSON shape is in `evidence-27/compatibility-audit.json:browserObservedPaths`. Full baseline callsites/literals cover unobserved dynamic branches; no claim of exhaustive execution over arbitrary record actions, permissions, future data or offline native tools is made.

## Existing outputs affected by deployed changes

`B` below means `C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/`. Shapes describe public contracts; full observed keys/types/counts are in the evidence, without private text values.

| Exact output under B | Shape required by v60 | Producer/change and verdict |
|---|---|---|
| `dispatch/week.json` | `{version,week_start,week_end,person_layout_ready,source_updated_at,visits:[{id,job_id,job_number,job_name,department,scheduled_local,people:[{id,name}],description,report_links:[]}],unknown_assignments,source}` | board_views + UI overlay; 59 current visits; two conditional regressions repaired; current v60 reads render |
| `timecards/people.json` | `{people:[{id,name,cards:[{id,period_start,period_end,rows:[]}]}],source_reports,source_updated_at,comparison_ready,limitations,source}` | 13 people; no row-shape change; UI collection crash could prevent refresh |
| `metrics/departments.json` | `{departments:{department:{periods:{mtd,qtd,ytd},cost_to_get_paid}},scorecard_as_of,missing,payment_meta,method}` | Four departments; projection formulas unchanged; renders |
| `metrics/team-departments.json` | Same department/period structure, P&L margins withheld | Team allowlist/withholding unchanged; renders |
| `leadtime/items.json` | `{docs:{id:row},updatedAt}` with v60 `etaAskedAt:string` | Merge now preserves newest parsed timestamp plus actor/day; 438 rows including tombstones. Existing v60 timestamp remains usable; extra fields ignored |
| `leadtime/pos.json` | `{updatedAt,source,items:[{po,...}]}` | `sourcePoId` added per item; v60 does not consume new ID field; additive |
| `uniform/lines.json` | `{docs:{id:{EmployeeName,Department,GarmentType,Color,Size,Length,Quantity,OrderDate,...}},updatedAt}` | New validated requests append compatible fields. Current parity maps Graph uniform lists to this mirror. Real v60 uses Graph list access; a local mirror append alone does not establish successful list synchronization |
| `construction/todo-state.json`, `service/todo-state.json` | `{docs:{itemId:{status,due,assignee,_at,actor,revision,...}},updatedAt,...}` | Existing R26 projector reused; no new shape; currently absent files are caught defaults, not refresh causes |
| `jobboard/exception-requests.json` | `{requests:[{id,job,requested_by,requested_at,status,...}],updatedAt,rejectedFiles}` | Existing R26 projector/readback reused; no new shape; existing decisions preserved |
| `parking/items.json` | `{docs:{id:{title,text,kind,lane,createdAt,...}},updatedAt}` | Evening procedure explicitly retains old docs/kind/lane/IDs; 14 current docs including tombstones; v60 owner Ideas reads it |
| `cc/chats.json` and legacy chat metadata | Existing positional chat arrays, not full-history objects | New `chat-history27` path does not replace legacy chat exports; current 62 arrays remain compatible |

`claude/PARKING-LOT.md` (relative to Claude outputs, outside B) is the existing private source document replaced from the exact project document when available. It remains Markdown; v60 parking rows are not parsed from that Markdown by the browser. No private text is included here.

## New outputs: additive, not v60 refresh dependencies

| Relative to Claude outputs | Shape / producer |
|---|---|
| `assistant/notes-new27.json` | `{asOf,source,complete,notes:[{id,title,text,sourceLink,backupAsOf}],errors}` or explicit incomplete fallback; texts hook |
| `assistant/texts-all27.json` | `{source,complete,messages:[{id,isFromMe,from,text,time,backupAsOf,sourceLink}],backupAsOf}`; raw SMS staging |
| `boards/cc/chat-history27/index.json` | `{updatedAt,writer,states,chats:{hash:metadata},documents:{hash:metadata},complete}` |
| `boards/cc/chat-history27/<hash>.json`, `doc-<hash>.json` | `{seat,sourceLink,updatedAt,title,payload}` / `{seat,project,raw}`; complete trees/docs in separate paths |
| `boards/parking/raw27/index.json` | Schema 2 `{items:{id:metadata},indexes:[{source,count,pages,firstPage}],sources,continuationPending,...}`; items is a 100-record window |
| `boards/parking/raw27/index-<sourcehash>-<page>.json` | `{source,items:{id:metadata},next}` linked pages |
| `boards/parking/raw27/batch-<hash>.json` | `{source,records:{recordKey:rawRecord}}` |
| `boards/parking/raw27/progress27.json` | `{updatedAt,partial,sources,newMetadataRecords,note}` |
| `.pc27/raw-metadata27.json.gz` in nonlive roots; `C:/OmniAgent/parking27/raw-metadata27.json.gz` live | compressed complete raw metadata state; no v60 reader |
| `boards/parking/from-others27.json`, `suggested27.json`, `review27.json` | Procedure-written `{docs:{...}}` idea feeds / `{examinedIds,remainingCount,sourceCoverage,complete,...}` receipt; preserve old `parking/items.json` separately |
| `boards/operations/drive-requests27.json` | `{docs:{person/requestId:{status,kind,actor,...}},sources,updatedAt,writer}` |
| `boards/<person>/{ops-requests,exception-requests}/<uuid>.json` | Existing request shapes copied to existing R26 projectors; v60 per-person paths unchanged |
| `boards/maint/callback-links27.json` | `{docs:{callbackId:{originalNumber,originalJobId,relationship,linkedAt}},updatedAt}`; no replacement of v60 callbacks |
| `boards/leadtime/job-status27.json` | `{checkedAt,asOf,sourceUpdatedAt,writer,jobs:{jobId:{status,job,recordType}}}` |
| `boards/leadtime/po-links27.json` | `{checkedAt,asOf,writer,docs:{po:{id,url}}}`; mismatch described above |
| `boards/maint/callback-matches27.json` | `{updatedAt,sourceUpdatedAt,asOf,writer,docs:{id:match},sourceAvailable,byTech,techSource,method}` |
| `boards/field/source-status27.json` | `{checkedAt,source,writer,needsSignIn,ok,reason?,lastGoodAsOf?}`; does not replace old photo manifests |

`pc24.py` adds state keys and synchronous source stages, with exception guards; existing report/reply/chat outputs and formats are retained. Unbounded full-history retrieval can prolong this writer run; no duration-based starvation regression was established. `full_history27` uses existing stored sessions internally, but this audit never invoked it or opened credential contents. `photo_refresh27` was inspected only; concurrent agents were editing that module, so it was not executed/deployed by this audit.

All remaining v60 feed families (Finance CSV/QBO/P&L/AR/paymix/plan; proposals; permit desk; reports/files; field/photo manifests; spend; JobBoard dated publish; infrastructure schedules/registry; profiles/roles; content/site/reviews/ref; tools configs/runs/native HTML; queue/work/incidents/reply metadata; personal assistant snapshots/wrapup) have no shape-changing writer delta in the reviewed R27 patch/modules. Their exact concrete paths, computed-path source lines and browser outcomes are retained in the two inventories rather than inferred from optional-file existence. Native tool dynamic resources and real personal Graph are explicit coverage limits.

## Deployment and verification

At 2026-12-16 21:12:51 UTC, only `C:/OmniAgent/maint/board_views.py` and `C:/OmniAgent/maint/buildops_ui.py` were replaced, after syntax compilation and exact-file backups. Backups: `C:/OmniAgent/round27-backups/compatibility-20261216T211251307383Z/{board_views.py,buildops_ui.py}`. Exact before/after SHA256 values are in `evidence-27/compatibility-deployment.json`. Review sources: `tools/pc26/board_views.py`, `tools/pc27/buildops_ui.py`; updated `tools/pc27/deployment.patch` retains exact zero-context diffs against original pre-R27 backups. The original deployment receipt remains historical; normalized line-ending comparison showed all original installed files matched it before this repair.

Three nonlive tests pass: fallback scope rendered through v60 description; null property normalizes without abort and retains scope; newest Asked timestamp remains compatible. Tests extract pure functions only; they do not import/authenticate/run deployed writers. Production assertions require fixed behavior.

Existing maintenance command: `python -B C:/OmniAgent/maint/pull.py --tick`. Inspected paths use catalog GETs and the existing read-only Dispatch search, no BuildOps business writes, sends or task changes. Actual run at 21:13:23 UTC returned exit 0: `projected 4 shared views from existing files; 0 changed; ...; 0 API pulls`, then `skipped_fresh; verified Dispatch/Labor and shared views; no new schedule`. It did not force API collection, mutate JSON, or modify task definitions. Browser sweep preceded the two-code-line repair; current feeds were unchanged by the verification tick, and fixed edge behavior was verified with pure-function fixtures.

Evidence and reproducible tools:

- `docs/evidence-27/compatibility-audit.json`: static baseline file/callsite inventory, original receipt comparisons, 21 highlighted feed shapes, 547 browser-observed exact paths/shapes/read errors.
- `docs/evidence-27/compatibility-browser-v60.json`: independent full 141-route baseline, exact read operations, exceptions/stacks and visible refresh panels.
- `docs/evidence-27/compatibility-browser-v60-recheck.json`: four settled Today/Email reruns.
- `docs/evidence-27/compatibility-replyq-local.json`: local attributes, error codes, exact pin operation and before/after checks; no queue contents.
- `docs/evidence-27/compatibility-deployment.json`: exact live file paths/backups/hashes.
- `docs/evidence-27/compatibility-verification.json`: final three-test output, both live deployed hashes rechecked, observed maintenance tick result.
- `tools/audit_compatibility27.py`, `tools/audit-v60-browser27.cjs`, `tools/audit-replyq-local27.py`, `tools/test_compatibility27.py`: audit/recheck tools. Hydration script intentionally changes pin metadata if explicitly run. `tools/fix-compatibility27.py` records the one-time authorized deployment implementation; do not rerun as an audit command.

Remaining blocker: owner Email source cannot be parsed locally until current replyq availability recovers. No conflict-copy replacement, native auth, real Graph permission claim, or schema guess was used to hide this blocker.


## Later recovery, 13:33 PT

The current reply queue and packet file became locally readable. The reply queue is valid `{seededFrom,updatedAt,docs}` JSON with 264 records; both carry source timestamp 21:22:55Z. This later version is not the unreadable earlier byte version. No conflict copy was restored and pinning is not proven causal. `evidence-27/replyq-recovery.json` retains hashes and the actual checks. A subsequent settled v60 owner/Lucas Today/Email recheck has zero captured errors; the final v61 full sweep has 292 PASS / zero failures. The initial failed full run and local hydration evidence are retained. This is local compatibility proof, not live Graph authentication acceptance.
