# R28 source discovery and FK / runner inventory

Read-only FIRST inventory handoff, 2026-12-16. Working branch round28 tracking origin/main (v61 context). Writes in this pass are restricted to this document and runner/evidence28. No production scripts, task definitions, project documents/instructions, data or credentials were changed; no job was invoked, mail sent or item deleted. Existing auth clients were used for GET discovery. No browser credential discovery was used. Evidence files are local/private working evidence and should not be published wholesale.

## Source authority

Primary saved TCM organization: Org Instructions project document API. All five requested documents were retrieved and read in full, including the full FK spec. Current CODEX-round28-omni-hub-1216.md also retrieved and read: R29 runner and standalone FK spec are merged into R28, not separate rounds. Private source receipt records original project/name, byte length and SHA-256. Files contain the exact API content encoded UTF-8, without newline normalization. The three requested verbatim blocks below passed credential-pattern screening and content review; no secret values found. Their exact files remain authoritative if Markdown rendering alters whitespace.

| Source | Bytes | SHA-256 |
|---|---:|---|
| prompt_template | 3567 | `40427fbd96a2be45ec6fa7db8425224dac258f5344af89db4d6c9f1bedaf3e44` |
| claude/OPEN-ITEMS-usage-cc-1216.md | 4857 | `e9d585af99be7adc10b2d547a9fb22455d9a086a6daca6896cf116be7ca1e200` |
| claude/CODEX-round29-pc-job-runner-1216.md | 2944 | `78bd9e74838293f5b49298e91b306db53c8626c064e0e65601467ec39aea8ea5` |
| claude/CODEX-fk-project-push-1216.md | 3510 | `7e96a956bcaa37fa5f0af3801ec22a19a3a6cff8f4f7b37a32f9dc7037467ec8` |
| claude/FIX-1215-why-tasks-fail.md | 3708 | `0ba5d690a1e80420b2cd8fcdc5ef9bd3aff32719d941d9167b85a245328b9109` |
| claude/STATE-open-weight-offload.md | 1634 | `d411e6a4aa6d686c3a73137088f2de9bf733ccb6879bcad6bc97b0f45a100b46` |

## Fresh findings

- Live project name: Field Knowledge Sharing. Instructions field: prompt_template. No specific Olympus/controls/engineering routing to Josh, and no instruction to call a person before reading the job digest. Project knowledge is first; calling a person is the fallback after sources fail, with a separate safety/SSSP rule.
- Fresh GET vs local UTF-8 bytes: all 66 Jobs/Company documents match. All 27 named waiting documents match (waiting27-fresh.private.json). INDEX is outside that 66-file comparison; the older local receipt claims 67/67 including INDEX, which is historical evidence rather than fresh proof here.
- Olympus jobs/26136 digest includes ?Manual set Rev 12?. LDS jobs/26154 digest exists both locally and in the live project.
- LDS nine revised PDFs are in Bidding Jobs/Tom Bidding/4Q-2026/12-1-26 LDS Bellevue Church-Apex-Trimble/Controls Manuals/. Installer Rev 7, Programming Rev 6, CM Guide Rev 1, six Form PDFs Rev 7 are present. Original scanner only inspected approved immediate child folders under Open Construction Projects and excluded Bidding Jobs; Controls Manuals was not approved. File extensions were unrestricted and accepted folders already recursed: location/whitelist caused the miss. Deployed scanner already includes nested field folders, Controls Manuals and numbered existing-job files under Bidding Jobs. No new fix or scanner rerun performed here.
- Existing watchdog code/receipts identify production flow d584ede8-a328-400a-b3a1-9de5454bdd0b and a stopped TEST flow b12ee6ee-19bf-4e1d-b03f-50e11e03011d. Existing report attributes duplicate visible mail to Inbox/Sent Items copies of one message, not two production runs. Existing modified flow filters project-copy flags, keeps actionable flags, persists a daily notified marker and uses sendMail with saveToSentItems=false. The saved verification says send actions skipped; no send test performed here. Fresh GET confirms production watchdog Started, TEST Stopped, mail-export Started with no send action; both production email branches use saveToSentItems=false. Safe evidence: watchdog-live-safe.private.json. Historical duplicate-message claims are not fresh mailbox proof.
- Lucas task remains Interactive, weekday 17:40 only, StartWhenAvailable=false; latest result=1. Current status/log: 2026-12-17T01:40:00Z failure ?Timed out waiting for the shared mail lock?. Missing 12:10 and 16:10 triggers/catch-up remain implementation work. Do not launch the filing script even as a dry run during inventory: its logging writes production files.
- AVA actual mailbox placement has not been independently verified in this pass. Historical report is insufficient to assert Mountain West > Follow Up placement.

## Task snapshot

Full relevant task inventory (actions, triggers, last/next runs, results, logon and catch-up): tasks.private.json.

| Task | Logon | Catch-up | Last result | Triggers |
|---|---|---|---:|---|
| Omni FK mail prefilter | Interactive | True | 0 | 2026-12-03T05:20:00-08:00  |
| Omni FK project push | Interactive | True | 0 | 2026-12-16T06:30:00-08:00 ; 2026-12-16T13:45:00-08:00 ; 2026-12-16T20:00:00-08:00  |
| Omni FK project push watcher | Interactive | True | 0 | 2026-12-16T00:00:00-08:00 PT15M |
| Omni Lucas filing | Interactive | False | 1 | 2026-12-07T17:40:00  |
| OmniAgent FK change scan | Interactive | True | 0 | 2026-11-21T05:15:00-08:00  |

## File MD5 and procedure deployment

Full 56-file local inventory, script docstrings/functions, sizes, MD5 and SHA-256: inventory.private.json. Includes fieldknowledge, lucasfiling and shifts; C:/OmniAgent/runner did not exist at discovery. Hashes establish identity, not version ordering.

| Deployed file | MD5 |
|---|---|
| C:\OmniAgent\fieldknowledge\fk_changed_scan.pre-push.py | `3defe39dbf2c411c32fe3d1903d426c4` |
| C:\OmniAgent\fieldknowledge\fk_changed_scan.py | `370295c7ee2e41df356f8b78d804754b` |
| C:\OmniAgent\fieldknowledge\fk_project_push.py | `47269d07ef9a86158109a3fdbab880ae` |
| C:\OmniAgent\lucasfiling\lucas_filing.py | `4d768103092e38c2e20fdc57812e3b25` |
| C:\OmniAgent\shifts\project_docs26.py | `58a20daf858e0e2a7f612fe7dacbdf65` |

Deployed lucas_filing.py differs from documented 8f862e88; code retains the dominant-outside-sender domain mapping described by the fix, but no claim of ?newer? is made without provenance. project_docs26.py matches documented 58a20daf prefix and includes the expanded optional project mirroring. The repository pc26 copy has the older three-project target list; do not overwrite the installed version with it.

| Synced procedure | MD5 / read status | PROJECT DOCS FROM SHAREPOINT FIRST |
|---|---|---|
| bid-builder.txt | 5b0b2f529bf7f7172228eae0408ee09a | False |
| bid-refresh.txt | 45fdc566d60358f6b1dc3e5cc8556cc7 | False |
| city-pages.txt | a1dd360204bde76c4dd0e32ec756f103 | True |
| closeout-builder.txt | 3ebad883e12c647604a1414f24335471 | False |
| closeout-weekly.txt | 0bcd5ba80106680730528400ad8a0688 | False |
| content-nightly.txt | 53469244c815cdbace62d5bdd2402a35 | True |
| content-weekly.txt | 13da40298ef667c5d99705e272cfb3d8 | True |
| fk-sync.txt | 11b5e66da71ebbb8655b4784a436af0e | False |
| folder-sync.txt | 5cf7e74ebcb32406485508cc74c5efcb | True |
| ideas27.txt | 72fd2ec0ad9f483cf6c8651ee86d21c5 | False |
| lucas-filing.txt | 5-second read timeout; no hash asserted | unverified |
| pe-drift.txt | 1def4d7dcf7bbd5716d13bb431f86f6a | False |
| permit-check.txt | 711234275b57764e14cbc1acc196e7f2 | False |
| pricer.txt | 7b40de2b410e4e6b3a5fe0d8321f6bef | False |
| quarterly-financing.txt | f4d45ca526798bf41c06fe25dd4024c0 | False |
| queue-runner.txt | 5a590a84f73514588d1c5ef8065b199e | False |
| reply-drafts24.txt | de3ce58b1942c9e117695b28bddd1d04 | False |
| shift-rules.txt | cfe9b0f526326a0d40c9bed076084673 | False |
| site-check.txt | 4514619ed8fe045efc7989d948f914d1 | True |
| site-rerun.txt | 609c029bdf44a6c9362f94c04c2e27c1 | False |
| sop-sync.txt | f81377fc722f6fa716a7d366c8dcea51 | False |
| systems-cards.txt | 2c71ec7a07697210865f5ea7dc369dc4 | False |
| todo-done-check.txt | 459dfff9a2cadc3ce469750b6bf2d47c | False |
| tool-purchase.txt | 834dd9858fe200ed6e01bb3b0e58ff51 | True |
| wrapup-fri.txt | b96cfc24401d23aefe756d7ba0a3ac3c | False |
| wrapup-mtw.txt | 291ac1f62e4bef47174b8064b01795fe | False |
| wrapup-thu.txt | e3b7232555d07b1368056ad61247ae3c | False |

Six matching headers verified: city-pages, content-nightly, content-weekly, folder-sync, site-check and tool-purchase. lucas-filing.txt could not be read within the bounded attempt (an earlier attempt returned OSError 22); no content/hash is asserted. Readable procedure hashes are synced-copy hashes; equality to separately uploaded project copies is not yet proven. shift-rules JOB LIST lines verified: 1b Lucas filing backstop (lucas-filing.txt), 1c weekday FK delta (fk-sync.txt DELTA), 2b weekday FK delta (fk-sync.txt DELTA); matching text is captured in inventory.private.json.

## Runner plan for main delegation only

1. Reuse existing FK push and scanner; validate current behavior instead of recreating jobs. Existing push tasks: Interactive/catch-up, 06:30, 13:45, 20:00 and PT15M watcher, local mutex, field-safe per-write gate, additive only. Preserve source prefix naming and project instructions.
2. Resolve Lucas lock failure and provenance before adding 12:10/16:10/catch-up to existing task. Read-only AVA folder-tree verification remains required. Do not run the admin repair script or flip logon to Password.
3. Runner adapters: reply-drafts24 (weekdays 05:40/12:55/19:05), FK DELTA (weekdays 12:55/19:05), Lucas backstop (weekdays 19:10), To Do judgment (weekdays 05:45), ideas27 (daily 19:15), then chat-list/folder-sync. No production runner created in inventory. Keep procedure files intact for adapters; preserve live voice/signature for drafts, journal shapes and usage.csv. Existing Graph auth until Hub app-only access is live. Cheapest passing model must be established by dry-run evidence; open-weight flag stays off.
4. Before implementation, settle journal recovery semantics: spec says started/done/failed all suppress shifts for today yet also says failed jobs fall back to Claude. Define an explicit handoff/retry that cannot duplicate work or silently suppress recovery. Concurrent journal append must preserve other writers; timezone/date, abandoned started entries and shared Graph lock contention need review.
5. Prove runner outputs in _test copies against last Claude outputs; preserve originals until semantic match. Keep shift JOB LIST until three clean live days per runner job. Main must reconcile separate 3b two-run cutovers with 3c three-day runner cutovers. No task/send/write deployment in this phase.

## Verbatim requested sources

### CODEX-fk-project-push-1216.md

```text
CODEX: FIELD KNOWLEDGE INTO THE CREW'S PROJECT EVERY SHIFT, NO CLAUDE (Tom 12/16/26 1:12 PM). One run, no questions, stop when proved.

WHY: Quentin asked his Field Knowledge Sharing chat about Olympus (26136) and it sent him to Josh. The SharePoint library is current: Field Information/Field Knowledge/Jobs/26136 Olympus digest got "Manual set Rev 12" on 12/16. But the claude.ai project "Field Knowledge Sharing" that the crew's chats read hasn't been written since the shifts moved to Org Instructions. Claude can't write another project from a shift, and JavaScript on claude.ai is blocked. The 12/16 run log lists 27 docs waiting: jobs 25519, 25520, 25530, 26111, 26113, 26128, 26131, 26133, 26134, 26136, 26138, 26139, 26140, 26141, 26142, 26151, 26153, 26154, 9260292, 9260324; company TCS Basys Controls, Maintenance Visits, Pre-Award, Install Standards, Parts Sourcing, Labor Hours, Mechanical Code. Tom has also been getting a "Field Knowledge: FLAG" email every day since 12/10 over the same thing.

1. NEW PC JOB C:\OmniAgent\fieldknowledge\fk_project_push.py (stdlib + the saved Claude session credential that the chat exporter and shifts\project_docs26.py already use; never print it).
   - Source: synced SharePoint ...\OmniMech - Documents\Field Information\Field Knowledge\Jobs\*.md -> project doc "jobs/<file name>"; Company\*.md -> "company/<file name>"; INDEX.md -> "INDEX.md". Match the existing doc names in the project exactly (GET the docs list first; keep whatever prefix style is already there).
   - GET project "Field Knowledge Sharing" docs. For each source file: if a doc with that file_name exists and its content differs, PATCH it. If it's missing, POST it. NEVER DELETE. Skip identical ones.
   - Field-safe gate before every write: no "$" followed by digits, no passwords, keys or tokens. A file that fails is skipped and listed.
   - Write Open Construction Projects\Claude outputs\gate\fk-push-status.json {at, ok, pushed[], unchanged, skipped[{file, why}], error}. The shift fk-sync audit reads this file.
   - Task Scheduler "Omni FK project push", Interactive (same as the other Omni tasks), daily 6:30 AM, 1:45 PM and 8:00 PM, plus a 15-minute watcher that runs it when any Jobs/Company file mtime is newer than the last push. StartWhenAvailable on. graph.lock not needed (no Graph).
   - Run it NOW and prove: GET the project docs back and show jobs/26136 contains "Manual set Rev 12", and all 27 waiting docs above match SharePoint byte for byte.
2. GET the Field Knowledge Sharing project instructions and report them word for word in the report. If they route Olympus, controls or engineering questions to Josh, or tell the chat to ask a person before reading the job digest, list those lines. Do NOT edit them; Tom decides.
3. CHANGE-SCAN MISS: fieldknowledge\fk_changed_scan.py did not list 26154 LDS on 12/16 05:15. LDS got Installer Manual Rev 7, Programming Rev 6, CM Guide Rev 1 and Forms P-R Rev 7 on 12/15. Find why (subfolder depth? file types? mtime vs created? name pattern?), fix it, add a test with the LDS folder layout, and re-run it once.
4. FK watchdog email: the daily 7:45 AM "Field Knowledge: FLAG" mail should only go out for a FLAG Tom can act on. A flag the PC push owns (project copy) is not one. Find the sender (Power Automate flow or PC script) and apply that rule. It sends 2 copies each morning: fix that too.
5. Write C:\OmniAgent\fk-push-REPORT.md: files pushed, proof lines, instructions text, scan fix, watchdog fix, one-line undo.
```

### OPEN-ITEMS-usage-cc-1216.md

```text
# Open items - usage, Command Center, Lucas filing (one list, 12/16/26 3 PM)
Owner chat: "Command Center - v60 fix list + Lucas sign-in" (tcm@). Sources: the Usage burn chat (ad4e0041), the Bid filing chat (c1b20ffd), AUDIT-usage-burn-1216, FIX-1215, CODEX R27/R27-addon1/R28/R29, CODEX-fk-project-push, STATE-ORG-062-1216. Read in full 12/16 (chats by Haiku helpers, docs here).
Where it lands: **R28** = in the one Codex prompt (claude/CODEX-round28-omni-hub-1216.md) | **PLAY** = claude/USAGE-PLAYBOOK.md | **TOM** = Tom's click list | **DONE**.

| # | Item | Owner | Status | Lands in |
|---|---|---|---|---|
| 1 | Round 27 add-on 1 (feed compatibility, phone taps, live acceptance, READY TO MERGE line) | Codex | running | finish, then merge PR #36 (TOM) |
| 2 | Omni Hub (app-only Graph, BuildOps API, photos to the same folders, feed contract, previews, Health, PC jobs off) | Codex | prompt ready | R28 |
| 3 | Round 29 PC job runner (codex exec, ChatGPT plan): reply drafts, FK delta, Lucas filing backstop, To Do judgment, ideas judgment, chat-list refresh, folder-sync uploads | Codex | written, not sent | merged into R28 section 3c |
| 4 | FK project push (fk_project_push.py, "Omni FK project push" task, fk-push-status.json, proof 26136 Rev 12) | Codex | written, not pasted | merged into R28 section 3d (no separate paste) |
| 5 | FK change scan missed 26154 LDS 12/15 revisions | Codex | open | R28 3d |
| 6 | FK watchdog sends the FLAG email twice each morning | Codex | open | R28 3d |
| 7 | Report Field Knowledge Sharing project instructions verbatim (Josh routing check), no edits | Codex | open | R28 3d |
| 8 | Lucas filing extra runs 12:10 and 4:10 PM weekdays (only 5:40 PM today) | Codex | open | R28 3d (Interactive logon, no admin) |
| 9 | Confirm AVA folder now in Mountain West > followup | Claude | half done | R28 3d check (read-only) |
| 10 | Verify uploads: lucas-filing.txt, shift-rules 1b/1c/2b, 6 procedure headers, fk-sync.txt; deployed PC hashes | Codex | unverified | R28 3d (hash table) |
| 11 | Fold MIRROR-LOG-row-ORG-054b into MIRROR-LOG.md (+ all *-row-* files) | Claude (engineering@) | open | archive pass (DELEGATE-ARCHIVE-1216) |
| 12 | Shift models: list_triggers 2:35 PM shows Morning, Midday, Evening ALL still claude-opus-5-5 (the "changed to Sonnet / Opus 5" didn't stick) | TOM | open | TOM 1 |
| 13 | Paste account instructions on tcm@ and engineering@ (text in the Usage burn chat, last turns) | TOM | waiting | TOM 2 |
| 14 | Duet Heartbeat 28/wk -> 3x weekdays (15/wk) | TOM | open | TOM 3 |
| 15 | Disconnect unused connectors (Credit Karma, Adobe, Canva, Gmail) | TOM | disputed (Tom: doesn't matter) | dropped: small effect, Tom's call stands |
| 16 | Rebuild 4 tasks with trimmed connectors | Claude | open | dropped with 15 (models set by Tom's click instead) |
| 17 | Turn off duplicate standalone skills: upcodes-code-check, qbo-change-log, heavy-docs, handoff-brief (all in the plugin) | TOM | open | TOM 5 |
| 18 | Proposal Engine step cuts written into skills | Claude | DONE 12/16 | plugin 1.11.0 (omni-proposal-engine-lanes + a lanes line in 10 PE skills); Tom saves it (TOM 4) |
| 19 | Shorten setup: plugin descriptions; omni-handoff-ledger no longer loads on every Org Instructions chat | Claude | DONE 12/16 | plugin 1.11.0 |
| 20 | Archive old CODEX/HANDOVER/TAKEOVER/STATE/row docs out of Org Instructions (298 docs) | engineering@ copies to SharePoint; deletes = TOM yes | sent to engineering@ | DELEGATE-ARCHIVE-1216 + TOM 6 |
| 21 | Routing cloud-only work to engineering@ (Haiku helper, Incognito, stop at 90%) | Claude | DONE as process | PLAY section 4; first use = item 20 |
| 22 | ONE plan + ONE Codex prompt + USAGE-PLAYBOOK | Claude | DONE 12/16 | this list, R28, PLAY |
| 23 | Check tomorrow's shift journal (U2/U3/U5 notes, run times vs 18-19 min) | Claude | open | PLAY weekly measure, first check 12/17 |
| 24 | Can Sonnet handle the shift work? / open-weight tier | Claude | open | R28 3c: each runner job dry-runs vs Claude output first; open-weight flag off by default |
| 25 | engineering@ per-chat step count | TOM optional | open | PLAY weekly measure |
| 26 | Lucas sign-out/in once v61 is live; Lucas out 12/18-1/3 | TOM -> Lucas | open | after merge |
| 27 | BuildOps runner re-login | TOM | DONE 12/16 | - |
| 28 | Entra: all 12 Command Center scopes granted | TOM | DONE 12/16 | - |
| 29 | Hub setup clicks (Owner check, Omni Hub app, consents, site grant, Teams webhook, setup.txt) | TOM | open | claude/TOM-STEPS-hub-1216.md |
| 30 | "1 user has elevated access in your tenant" warning in Azure | TOM | open, low | TOM 7 (look later) |
| 31 | Lam's Seafood: files itself on send (multi-GC rule) | script | auto | nothing to do |
| 32 | fix-pc-tasks-1215.ps1 (admin) | - | superseded by the no-admin fix | don't run; never flip tasks back to Password |
```

### fk-prompt_template.private.md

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
