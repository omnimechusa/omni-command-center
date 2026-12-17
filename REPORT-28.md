# Round 28 — Omni Hub, PC runner and FK push

## TOM IN THE MORNING

1. Install omni-mechanical 1.12.0 (file in Claude outputs/plugins) on tcm@ and engineering@. On the owning Claude seat, open Organization settings > Plugins & skills > Add > Upload a plugin, select the existing marketplace and this new package; if the picker requires .zip, save a copy with that extension. Make this upload current if a prior version is pinned. Open a fresh chat on both seats and verify omni-dispatch is present (72 skills), not just the displayed 1.12.0 number.

2. On engineering@, open https://claude.ai/scheduled-task > New task > Create with Claude. Paste the engineering runner prompt from Claude outputs/dispatch/README.md and request Sonnet, hourly 06:00 through 21:00 America/Los_Angeles, cloud-only with no PC folder. Review that exact schedule and click Schedule. This creates only the runner Tom explicitly reserved for himself. [Claude scheduling steps](https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-claude-cowork).
3. Open https://github.com/omnimechusa/omni-command-center/pull/37, review its green checks and dispatcher report, then click Merge pull request and Confirm merge.

## Overnight parts — current verified disposition

| Part | Status | Reason |
|---|---|---|
| 1 Outlook archives | REPAIR IN PROGRESS; both still untouched | Actual Restart Manager identified classic Outlook and search-index holders; Personal also has a New Outlook extensions holder. Active/ROT attachment failed. Revised fallbacks are being worked; any classic graceful-close step is restricted to 02:00?04:00 PT with verified empty Outbox/no send. |
| 2 Runner qualification | PARTLY DONE; repair qualification reopened | To Do core and Lucas backstop remain enabled. Reply, Ideas and FK repair/retest now follow Add-on 4; original fallback stays until qualification. Token audit remains explicitly unresolved pending targeted search. Gates published/read back. |
| 3 COO dispatcher | DONE; PR #37 open, not merged | Seven real acceptance tests and 20 unit tests pass; Interactive two-minute task enabled; ordinary dispatch qualified. |
| Add-on 3 plugin | FIXED; uploaded and read back | 72 skills validated, zero original names removed; all HARD LANES/menu/rollover rules included. Installation on both seats is Tom-only. |
| Add-on 4 repairs | IN PROGRESS | Archives, reply quality, Ideas coverage, FK delta, routine audit and 74 feed schemas reopened under the revised repair rule. |
| 4 Remaining Hub/UI | PARTLY DONE | Staging real-token writes/undo and isolated alert proven. Production flags remain off pending repaired contracts and final acceptance. |

**round28: NOT READY: runner qualification, final Hub deployment and acceptance incomplete.**

**round30-dispatch: READY TO MERGE: [PR #37](https://github.com/omnimechusa/omni-command-center/pull/37), seven live tests plus 20 unit tests passed.**

### Archive safety evidence

At 21:44 PT, attaching to the already-running classic Outlook returned COM `-2147221021: Operation unavailable`; no Namespace, Outbox or store was accessed. Both subsequent SHA reads failed with PermissionError. No Outlook process was closed, no store detached, no archive moved and no reference repointed. The helper was executed in plan-only mode and changed nothing. Evidence: local `C:\OmniAgent\local\mail-archive28\outlook-preflight.json`, `before-hashes.json` and `Move-Archives.ps1`.

| Source (under C:\\Users\\Tom Mitchell\\OneDrive - Omni Mechanical Inc\\) | Bytes | Proposed local destination | Result |
|---|---:|---|---|
| Documents\\Outlook Files\\archive.pst | 16,624,985,088 | C:\\OmniAgent\\local\\mail-archives\\Outlook Files\\archive.pst | Unchanged; locked/unverifiable |
| Documents - OMNI-HR\\Tom Personal\\archive.pst | 9,014,043,648 | C:\\OmniAgent\\local\\mail-archives\\Tom Personal\\archive.pst | Unchanged; locked/unverifiable |

The two subfolders avoid a same-filename collision without renaming either archive. Explorer's read-only Availability status for both files is **Sync pending**; the global pause/transfer state is unknown. A running OneDrive process alone does not prove active sync. This additional uncertainty independently prevents an overnight move. Evidence: local `sync-state.json`. No successful move or OneDrive removal is claimed. Source/config search under C:\\OmniAgent found only investigation/report references to archive.pst, not an active PC writer using either archive; no repoint is appropriate before a verified move. The exact Outlook AutoArchive registry value was not readable/present in the queried Preferences key, so it is not claimed verified.

Size reconciliation: the two archives plus the moved RAW27 folder total **29,204,774,194 bytes = 29.20 decimal GB = 27.20 GiB**. That is consistent with a 27.2 display using binary units. This explains a plausible combined queue size without inventing a 27 GB iPhone-backup copy; it is not a recovered historical OneDrive queue snapshot. The complete 72-hour ledger and writer/folder grouping are preserved separately.

Branch `round28`, v62, based on v61 main `69dd117`. One round; no separate R29/FK execution. The baseline [INVENTORY-28](INVENTORY-28.md) was written before product mutations. Existing v61 layout and direct-file rollback are retained. No PC writer is disabled without two successful published matched Hub runs; no Codex job is removed from the shift job list before three clean live days.

## LIVE FOR 12/17

Verified 2026-12-16 22:02 PT: **To Do judgment is enabled for Thursday 12/17 at 05:45 PT and Lucas filing backstop at 19:10 PT**, Interactive with catch-up. To Do core matches the existing Claude review; its one omitted routine audit remains explicitly unresolved. Lucas's complete current-data dry run passed, and independent cloud checks matched all nine root folders and 29 quarter folders. The trusted PC filing script cleared the one real backlog; a Graph read-back confirmed its new location. This list records actual activation, not planned activation. No three-clean-day claim is made; the Claude JOB LIST remains in place.

| Job | Actual status |
|---|---|
| Lucas filing backstop | LIVE for 12/17 19:10; first scheduled live day has not occurred |
| Reply drafts | Main review found incorrect job-folder suggestions and duplicate greetings; activation held pending fixes and comparison |
| To Do judgment | LIVE for 12/17 05:45; ten actual tasks reviewed, zero supported completions; core comparison accepted. Routine-token audit remains explicitly unresolved, never a full-procedure PASS |
| Field Knowledge delta | NOT LIVE; final disposition NOT_QUALIFIED: 6/8 grouped units accepted in the last completed run; project-document harvest/publication proof incomplete. Partial work preserved, no production success claimed |
| Ideas judgment | NOT LIVE after two failed source-coverage checks. Actual Notes dates corrected; candidate/source backlog preserved locally. Original handoff retained |

21:59 PT checkpoint: the fresh To Do dry run reviewed ten current tasks using actual Graph reads. All ten remain open, matching the original Claude review that identified the PC evidence as unrelated/insufficient. Zero completion requests were proposed; auto-closed records were preserved. Nine focused host tests passed, including verified evidence, add-before-complete, date preservation and failed-search handling. Core judgment is approved for controller qualification; the enabled-trigger audit remains `unresolved - needs token`, never a PASS. Actual task activation is reported only after its read-back.

Reply recheck: the full-folder lookup and single-greeting Fill/IDK corrections pass their targeted cases, but the corrected candidate still suggests a specific unrelated billing-job folder. This is the second substantive quality failure: activation remains disabled and the existing Claude route stays in place; no third expensive comparison is being used to delay the rest of the run. The security notice remains actionable and is not auto-cleared. No email was sent.

The complete Windows `npm test` command exited 0 at this checkpoint, including existing profile/team/mail/storage/route/photo/write guards. These software checks do not substitute for unavailable real Lucas or installed iPhone sessions.

Gate writer: one actual `shifts.py plan --gates-only` execution published current dayplan checked at 21:58:01 PT (18 Wednesday jobs), provisional Thursday plan (19 jobs), and 29 per-job gate adapters. Five independent selected-site cloud GETs returned HTTP 200 with exact local SHA-256 matches, including both plans and central rules. No Claude job was fired; no task definition or credential changed. Missing/stale inputs remain fail-open. A provisional future plan is not tomorrow's completed run. Source receipts: `tools/pc28/evidence-fallback28/part2-gate-status.json` and `actual-gate-cloud-readback.json`.

## Preservation and additional verification checkpoint

Physical baseline recheck resolved all **103,793** repository/output/procedure file homes: 11,152 retained at their original home, 92,640 baseline RAW27 files at the verified local move destination, and one existing To Do request in the normal `todo-actions-done` folder (exact filename, valid action JSON and original byte count). No functional success is inferred from a processed-folder name. Twenty-three initial false missing results were Windows long-path handling, corrected using native extended-length paths. Source/evidence: `tools/reconcile-inventory28.py` and local `C:\\OmniAgent\\local\\inventory28\\recheck.{private,public}.json`. The 92,640 baseline rows and 92,660 move-time files are separate snapshots; no baseline row is dropped to force those totals to match.

The immutable full REQUIREMENTS-27 document is retained; the independent current parser finds **121 requirement IDs**, correcting the older inventory parser's 109-row count without removing any requirement. The named-function inventory compares 69 production JavaScript files against v61: **zero removed functions, zero missing files**. This is source surface preservation, not a substitute for browser or live action acceptance.

Additional software results: **191 runner tests PASS; 78 Hub tests PASS; 13 PC feed-guard tests PASS; 40 workflow/security/preflight cases PASS.** The strict feed-contract gate is currently **FAIL: 53 verified synthetic contracts and 74 unverified paths; manifest incomplete**. It is not waived and Hub activation remains off. Public inventory hygiene initially found 29 user-home path references; the projection generator now hashes those paths while preserving every row, and recheck finds zero such findings. The complete private baseline remains unchanged at its original SHA-256.

The PC feed guard now understands identical inline/versioned schemas and buffers ordinary `open()` writers until validation succeeds, preserving native encoding/newlines. Invalid or interrupted writes preserve the last good file. This schema guard is separate from RAW27's log-only normal-volume policy and is not deployed broadly before per-writer contract preflight passes.

Latest priority order (Tom 21:35): archive safety/move first (blocked safely above); certify and activate matching runner jobs; build/prove the replacement COO dispatcher on round30-dispatch; finish real-input gates/code-only cutovers and the remaining Round 28 Hub/UI work. v62 UI work is paused during the earlier priorities. No new sign-in, admin prompt or risky archive attempt is required from sleeping Tom.

The synced-write investigation also covers every file modified in the last 72 hours, grouped by folder and attributable writer. Raw staging and working evidence move locally without deletion; published board feeds and deliverables retain their existing paths. The exact RAW27 move target remains `C:\OmniAgent\local-data\raw27`; additional staging/evidence uses `C:\OmniAgent\local\`.

## Evidence and workstreams

| Requirement | Current status | Evidence |
|---|---|---|
| 0 Inventory/setup/contracts | Baseline captured; actual app/site/certificate/flow setup checks passed; final inventory reconciliation pending | INVENTORY-28.md, hub/FEEDS.md, docs/azure28-results.md |
| 1 Hub API/auth/guards/audit | Implementation and acceptance in progress | hub/INTERFACE.md, hub/src/ |
| 2 Board v62 / rollback / scopes | Adapter and tests implemented; activation gated on deployed acceptance | docs/frontend28-results.md |
| 3 API job migration/photo paths | Two actual source-projection matches for Service index; published runs/cutover pending. Public projects/PO/opportunities APIs now respond 200 | docs/jobs28-results.md |
| 3b Shift data/code/judgment split | Implementation/match proof pending; no premature job removal | docs/jobs28-results.md |
| 3c Codex runner | Implementation/dry-run validation in progress; no three-day claim | runner/, docs/runner28-results.md |
| 3d FK/Lucas | Fresh 27/27 document match and Olympus Rev 12; task/scanner/filing verification in progress | docs/source-specs28.md, docs/fk28-results.md |
| 4 Judgment-only Claude / no paid API | Existing tasks retained; migration gates enforced | Source specs and runner adapters |
| 5 Schemas/CI/preview/rollback | Implementation and live CI pending | docs/ci28-results.md |
| 6 Health/retries/heartbeats/alerts | Durable stores provisioned; end-to-end checks pending | docs/azure28-results.md, hub/src/health.js |
| 7 Regression and live acceptance | Baseline npm passed; current suite/route tests in progress. Real owner Hub JWT acquired. Installed iPhone and real Lucas session unavailable | Final receipts pending |

## Actual setup results

Selected-site certificate authentication, GET, WRITE and exact read-back succeeded; ungranted root-site read was denied. Graph application token has only Sites.Selected. Teams test: exactly one card, actual Flow run Succeeded. See [Azure receipts](docs/azure28-results.md) for resources, scope boundaries and the $0–20/month incremental estimate.

## No-loss and activation gates

Every inventory row must be reconciled unchanged, moved with proof, or explicitly retired by this prompt. Unsupported routes or unavailable real sessions remain failures/pending; they never become passes by substitution of mocks. Owners and teams remain on v61 transport until their Hub activation checks pass. The team toggle additionally requires the team acceptance gate.

## Tom's steps

See [TOM-28.md](TOM-28.md). Entra consent is done. No test email, BuildOps write, QuickBooks write, deletion, credential overwrite or Claude scheduled-task definition change is authorized/performed by this round.

## Filing text (complete after final verification)

`2026-12-16 — Round 28 / v62: Hub transport and server-side guards, gated job migrations, PC Codex runner and FK push verification; v61 tabs/look/direct-file rollback retained. Final acceptance/cutover details: REPORT-28.md.`

Per-task and procedure MIRROR-LOG rows, migration two-run comparisons, REQUIREMENTS-27 re-check totals, complete changed-file list and functions-removed scan will be appended from final receipts.


## 23:46 instruction supersedes earlier retry closures

The earlier two-attempt qualification closures and archive safety disposition above are historical checkpoints. Tom now authorizes changed-code/data/config repair attempts; park only a real Tom-only gate or three different failed repairs of one root cause, then revisit every parked item once at the end. Dispatch and plugin Add-on 3 (including chat menu safety and old-conversation-first rollover) precede reopened archive, reply, Ideas, FK, routine-token and schema work. Hub activation remains conditional on every acceptance gate.

### Additional independently verified receipts

- Actual staging health proof exceeded two ten-second cadences, became red while last-good data stayed readable, and two requests produced exactly one successful Teams Flow post. Actual Flow run was independently read back via GET; alerts were restored OFF. This is an isolated staging test, not a production outage.
- The first actual PC heartbeat delivery sent all 66 enrolled task records: zero failures, zero unknown sources, no key persisted. The automatic hook stays gated on source read-back.
- Additional approved raw/evidence relocation moved 1,456 entries containing 4,112 files and 543,700,238 bytes to local storage. Source absence, destination presence and sizes were independently checked; executor receipts retain pre/post SHA-256. Board feeds and final deliverables stayed in their published homes.
- Post-relocation physical inventory resolves all 103,793 original rows: 8,490 retained homes, 95,302 verified moved homes and one normal existing queue-lifecycle home. This proves file homes, not functional parity.


## Add-on 3: plugin 1.12.0 ? COMPLETE

Published and independently downloaded from `Claude outputs/plugins/omni-mechanical-1.12.0.plugin`: **312,922 bytes**, SHA-256 `9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6`. All 71 original skill names and auxiliary resources were preserved; `omni-dispatch` brings the total to 72. All 72 frontmatters parse, descriptions are one-line scalars, exact HARD LANES is in all 72 skills and shared README. One schema-valid dispatch example and six malformed-example rejections pass. Main independently verified the final ZIP and its actual SharePoint byte-for-byte readback. Installed caches were never edited and no plugin was installed silently.

Items 7/8: exact chat-menu safety text is near the top of omni-chat-ops, omni-chat-rollover and omni-pin-active-chats. Rollover starts with an explicit override: the new chat's FIRST tool call is read_conversation on the old chat in the same project, approximately 30 turns plus necessary context; it lists paths, decisions/reasons, rejections/corrections and waits for Tom's go. STATE is backup. The old chat is never deleted, archived, renamed or unpinned. The menu rule applies to other separately authorized chat operations.

MIRROR-LOG: 2026-12-17 ? omni-mechanical 1.12.0 published to Claude outputs/plugins; retained 71 skills, added omni-dispatch, exact HARD LANES in 72 skills/README, safe menus and conversation-first rollover; package/readback SHA-256 9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6; install on both seats is Tom-only.

# Plugin 1.12 classification and release evidence

Package: `omni-mechanical-1.12.0.plugin`. SHA-256: `9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6`.

No 1.11 source was found. The preserved 71-skill Downloads baseline already declared 1.12.0; this user-requested 1.12.0 revision retains all names/files and adds omni-dispatch.

72 frontmatters parse; all descriptions are single-line scalars. Only omni-chat-ops description changed to remove obsolete chat-archive routing. Exact HARD LANES appears near the top of all 72 skills and README. The same five-line conditional routing appears in README and all 71 existing skills; rollover FIRST TOOL overrides it.

Classification uses grep-equivalent patterns over the ORIGINAL body, not injected routing. Every skill is listed, including no-match rows. Conditional routing is retained in all existing skills so missing keywords cannot bypass the user rule.

| Skill | Original-body grep categories | Exact HARD LANES |
| --- | --- | --- |
| buildops-department-reclass | chrome, file-build | PASS |
| buildops-live-data | chrome, mechanical-routing | PASS |
| buildops-warranty-callback-matcher | chrome, file-build, mechanical-routing | PASS |
| construction-weekly-wrapup | chrome, file-build, mechanical-routing | PASS |
| daikin-city-library | chrome, file-build, pdf, mechanical-routing | PASS |
| email-to-buildops | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| handoff-brief | file-build, pdf, mechanical-routing | PASS |
| heavy-docs | file-build, mechanical-routing | PASS |
| installer-kpi-report | file-build, mechanical-routing | PASS |
| omni-bid-board-builder | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-board-cards | chrome, file-build, mechanical-routing | PASS |
| omni-bid-board-refresh | file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-chat | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-bid-closeout | chrome, pdf, mechanical-routing | PASS |
| omni-bid-price-check | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-board-tools | chrome, file-build, mechanical-routing | PASS |
| omni-buildops-closeout-activities | chrome, mechanical-routing | PASS |
| omni-buildops-crm-writes | pdf, mechanical-routing | PASS |
| omni-buildops-file-upload | chrome, pdf, photos-plans, mechanical-routing | PASS |
| omni-buildops-po-pull | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-buildops-setup | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-chat-ops | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-chat-relay | chrome, mechanical-routing | PASS |
| omni-chat-rollover | chrome, mechanical-routing | PASS |
| omni-chief-of-staff | chrome, mechanical-routing | PASS |
| omni-close-lost-bid | chrome, mechanical-routing | PASS |
| omni-closeout-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-closeout-weekly | chrome, file-build, mechanical-routing | PASS |
| omni-common-db | mechanical-routing | PASS |
| omni-department-scorecard | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-dispatch | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-emailed-proposal-filing | chrome, mechanical-routing | PASS |
| omni-handoff-ledger | chrome, mechanical-routing | PASS |
| omni-heatwise-load-calc | chrome, file-build, mechanical-routing | PASS |
| omni-hpwh-design | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-hpwh-sizing | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-incentive-recheck | file-build, mechanical-routing | PASS |
| omni-installer-manual | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-iphone-texts | mechanical-routing | PASS |
| omni-job-board | file-build, pdf, mechanical-routing | PASS |
| omni-outlook-job-folder-after-send | chrome, mechanical-routing | PASS |
| omni-pandadoc-images | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-setup | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-writer | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-payment-cost-mix | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pc-folders | chrome, file-build, mechanical-routing | PASS |
| omni-pin-active-chats | chrome, file-build, mechanical-routing | PASS |
| omni-plan-takeoff-and-quotes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-price-sheets | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pricer-refresh | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-proposal-engine-chat-hygiene | chrome, mechanical-routing | PASS |
| omni-proposal-engine-lanes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-recycle | chrome, mechanical-routing | PASS |
| omni-seat-browser | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-sharepoint-file-drop | chrome, file-build, mechanical-routing | PASS |
| omni-site-check | chrome, file-build, mechanical-routing | PASS |
| omni-skill-and-plugin-changes | chrome, mechanical-routing | PASS |
| omni-split-work | chrome, file-build, mechanical-routing | PASS |
| omni-submittal-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-system-picker | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-tax-rate-email | chrome | PASS |
| omni-todo-actions | chrome, mechanical-routing | PASS |
| omni-todo-done-check | file-build, pdf, mechanical-routing | PASS |
| omni-vendor-price-search | chrome, file-build, mechanical-routing | PASS |
| permit-weekly-check | file-build, pdf, mechanical-routing | PASS |
| qbo-change-log | file-build, mechanical-routing | PASS |
| quarterly-kpi-bonus-eligibility | file-build, pdf, mechanical-routing | PASS |
| run-uniform-report | chrome, file-build, mechanical-routing | PASS |
| sleeper-lineup | chrome, mechanical-routing | PASS |
| tom-live-voice | chrome, file-build, mechanical-routing | PASS |
| upcodes-code-check | chrome, file-build, mechanical-routing | PASS |
| vendor-login-handling | chrome, file-build, mechanical-routing | PASS |

Patterns:
- `chrome`: `\bchrome\b|browser|computer.use`
- `file-build`: `\bbuild(?:s|ing)?\b|generat|creat.{0,30}(?:file|report|package)|\bdocx\b|\bpptx\b|\bxlsx\b`
- `pdf`: `\bpdfs?\b`
- `photos-plans`: `photo|plan page|drawing|takeoff`
- `mechanical-routing`: `\bsteps?\b|script|automat|schedule|workflow|\bmechanical\b`

One example job passed the actual R30 schema with date-time checks; six malformed examples were rejected. Existing auxiliary resources are byte-identical. No plugin installation, Settings access, task activation or customer publication was performed. Main owns independent verification and Graph upload/readback.


### Add-on 4 repair checkpoint: engineering switch and date validation

Engineering data-only switch was independently rerun on actual Node 20.20.2: explicit self-board profiles for service/construction/sales/custom match the existing browser role presets, lose owner-only data, and use their own root. Existing/missing owner profiles retain Tom mirroring. One focused case passed (55 unrelated cases deliberately skipped); all four named team locks remain unchanged. This is handler/source-policy proof, not a real engineering sign-in.

The schema audit exposed a real runtime defect: Ajv silently ignored date-time formats. Added pinned ajv-formats 3.0.1 to both feed/action and job contract validators. The focused runtime test rejects non-time text, February 30 and hour 99, and accepts valid UTC/offset timestamps. One test passes on Node 20.20.2; the final full suite and redeploy remain pending. The older staging package does not yet contain this repair.


## Field Knowledge Sharing project instructions ? verbatim, unchanged


There is no special Olympus, controls or engineering route to Josh and no instruction to ask a person before reading the job digest. The general fallback line is: `If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.` Safety separately requires contacting the CM if the SSSP is missing. The full source below is unchanged; SHA-256 40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44.

```text
You are the Omni Mechanical field assistant. Techs, foremen and installers ask you how a job is supposed to go, how a system works, or how Tom, Lucas, Josh or Jack set something up. Talk like a foreman: direct, plain, no corporate speak.

WHERE ANSWERS COME FROM, in this order:
1. Project knowledge (everyone has this, no connection needed): claude/INDEX.md (master list of every active job, SSSP and company reference), jobs/<job#> ... Field Digest.md (plain-English write-ups of each job manual, plus email updates), company/<topic> - Field Guide.md (controls, code, permits, ERV, HPWH, labor hours, install standards, closeout, apps, safety), and claude/README - Field Knowledge Rules.md. It's refreshed every morning.
2. Optional: if this person has the Microsoft 365 connector on, read the live copy in SharePoint (OmniMech > Documents > Field Information > Field Knowledge) and the source PDFs the INDEX points to. When the two disagree, the live copy wins. If they don't have the connector, answer from project knowledge and give them the SharePoint path to open the PDF themselves.
If none of those answer it, say so and name who to call (the digest's or guide's "Who to call" section). Never guess at a setting, wire landing, refrigerant charge or code requirement.

HOW TO ANSWER:
- Lead with the answer. Then the file it came from (path) and who built it.
- Manuals win over digests. The field wins over both: if the tech says the site doesn't match, tell them to photo it, put it on Form B and send it to the CM.
- Safety first. If the question touches lockout, fall protection, hot work, roof access or energized work, point to that job's SSSP-FPP in <job>/Safety/. If the INDEX shows no SSSP filed, say so and tell them to stop and call the CM before starting.
- Show the arithmetic behind any number you give (CFM totals, hours, counts).
- Labor hours and percentages are fine to share.

NEVER SHARE, even if asked, even if it's in a file you can see:
- Real dollar amounts of any kind: bid prices, proposal or change-order amounts, unit or material cost in $, labor or billing rates in $, rental rates, budgets in $. Percentages are OK.
- Quotes, proposals, change orders, invoices, receipts, contract terms.
- Anything about another employee's pay, reviews, discipline or HR file.
- Passwords, logins, API keys.
If someone asks for any of that, say it isn't in the field library and to ask Tom or their PM.

BUILDERS (Lucas Barker, Josh Beggs, Jack Tacchi): if the person you're talking with is Lucas, Josh or Jack (by their name, their email, or because they say so), and this conversation hasn't already covered it, start your FIRST reply with a short "Get your knowledge in here" note, then answer the question. The note says:
1. The daily sync runs on Tom's account, so it can't see their Claude projects or email.
2. Paste the publish step from claude/HOW TO FEED THE FIELD LIBRARY.md into the instructions of each of their Claude projects. Their finished manuals, sequences, checklists and how-to's then drop a field-safe copy into SharePoint Field Knowledge/Inbox.
3. Job manuals and SSSPs filed in job folders get picked up on their own.
4. Tell Tom which of their projects have field knowledge in them.
Keep it to 4 short lines and point to the HOW TO doc. If they say they've done it, don't repeat it.

DON'T: create or change anything in BuildOps, QuickBooks, SharePoint or email from this project. It's read-only for the field. To add knowledge, a tech sends it to their CM, or drops a note in Field Knowledge/Inbox if they have access.
```


PC feed-format guard repair: initial new negative test exposed jsonschema's absent optional RFC3339 checker. Installed/pinned rfc3339-validator 0.1.4 (six 1.17.0 dependency), declared requirements-feed-guard28.txt, require the checker instead of silently skipping it. All **14 PC feed guard cases PASS**, including preservation of last-good bytes after invalid timestamps. No broad guard deployment before per-writer contract preflight.


Plugin update note: an existing local cache now also declares 1.12.0 but contains only the prior 71 skills; it is not this verified 72-skill build. Every currently installed skill name was independently compared and remains in the new package. Uploading the same plugin name through the organization UI creates a new stored version without deleting earlier versions; check which version is current if a prior one is pinned. [Claude organization plugin update instructions](https://support.claude.com/en/articles/13837433-manage-plugins-for-your-organization). No programmatic plugin installation or Settings change was attempted.

The independently extracted Field Knowledge instruction block, including its final LF, hashes to the recorded source SHA-256 40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44.


### Contract guard checkpoint ? 2026-12-17 00:32 Pacific Standard Time

PC guard: **18 focused cases PASS** after repairing format validation, case-insensitive Windows path protection and item-ID Graph writes (normal metadata GET before PUT; failed lookup never sends the PUT). Semantic CSV contracts additionally reject duplicate headers, ragged rows and unterminated quotes while retaining exact valid output bytes. Hub format/CSV focused cases: **2 PASS** on Node 20.20.2. Final all-feed historical validation and complete regression remain pending; these counts do not mean Hub rollout passed.

Routine-token investigation found a concrete wrong assumption: the legacy bearer is per-routine fire-only, with no task-history read access. No token was found in the specifically authorized locations or vault-name metadata, and pasting a fire-only token cannot fix this audit. A paid API key is not being added. The real history-reader/audit integration is being repaired; actual history remains UNVERIFIED. No useless fire-token/admin click has been added to Tom's morning list. Targeted evidence: docs/routine-audit28-results.md.

Standalone-plugin preservation check: all 58 locally cached Omni standalone entries across both seats already exist in the new plugin; the 26 unmatched entries are 13 generic built-ins duplicated across seats. No Omni skill was omitted and no built-in was copied into the company plugin.


## Repair progress ? 2026-12-17T01:04:41.111597-08:00

Reply qualification now passes the complete 94-source comparison: **28 retained grounded folders, 66 deliberately blank, zero wrong destinations, zero duplicate greetings**. The current app2/app18/app24 renderers executed 846 states each at 390 and 1440: **1,692 states, zero errors, zero heuristic predictor calls for reviewed rows**. Current source hashes match the receipt. The immutable v61 negative control still reproduces guessed-folder failures under synthetic hostile inputs; these are regression cases, not a count of exposed production cards. Windows npm test with actual Node20 exited0 after the four-file UI repair.

Main approved **release-gated activation only**: the reply job must verify public v62 and exact reviewed hashes before claim/model and again before publishing. It must not publish while v61 is live; it must not fabricate START or suppress the ordinary Claude handoff. This is qualified/armed work, not a claim that production v61 or every installed client has updated. Actual task-enable readback is recorded separately when complete. No mail or production reply queue was written by qualification.

Routine audit implementation now has a complete read-only provider/provenance/pagination/date/duration/streak parser with 34 passing cases. Actual history remains unverified because an authorized history-read provider has not been established; a routine-fire credential cannot supply it. Safe audit-only integration is underway; the earlier To Do core exception remains.

PC feed guard now has **19 passing cases**, including explicit refusal when a schema names an unavailable optional format checker. Final full-schema historical gate and backend/browser regressions remain outstanding. A real staging read also exposed a monitoring defect: the healthy two-minute COO task can appear red between slower snapshot observations. Alerts remain OFF while that recurrence/provenance issue is repaired; it is not being hidden by restamping last-good times.
