# Round 31

## TOM NOW

1. To send Sales follow-ups directly: Entra admin center > Identity > Applications > App registrations > Omni Command Center (14c75dde-8270-473c-a47a-14094eedd3e2) > API permissions > Add a permission > Microsoft Graph > Delegated permissions > Mail.Send and Mail.Send.Shared > Add permissions > Grant admin consent for Omni Mechanical Inc. The app asks for these only after your confirmed Send click. Drafts work without them. If engineering@ must send as Tom, Exchange admin must also grant Send As (FullAccess alone does not grant it).
2. After merging PR39: repository Settings > Pages > Build and deployment > Branch: main, /(root) > Save. Until then the existing live URL serves the tested release-round31 branch; no PR was merged.
3. GitHub > profile picture > Settings > Notifications > Actions: enable failed-workflow notifications only. In omnimechusa/omni-command-center > Watch, choose Participating and @mentions.

Tom accepted the archive work at18:55 PT and is letting Outlook finish loading. Both Archives remain attached. All archive monitoring stopped; no further archive action or reader switch is requested.

**READY TO MERGE: NO - work in progress.** Branch round31 from main664487c; Round28 PR38 remains unmerged. First qualified piece shipped v63; Sales ships v64. Each later qualified piece advances the integer version so installed apps can detect it. No actual sends, deletes, QuickBooks or BuildOps writes are performed. User-clicked send/approval features are implemented behind confirmation only.

Spec SHA256: eae2ad14767e72b66e342823c67024d2bef9b3d4d9f695d1efcf14fbafff04f7.

## Requirement audit

| ID | Section | Request | Status / evidence |
|---|---|---|---|
| R31-1 | 0. FIX TODAY'S PROBLEMS FIRST | Read Claude outputs/codex/TRIAGE-1217.md (or Claude outputs/TRIAGE-1217.md) - today's automation emails/alerts and scheduled-task health, grouped. Fix every item in "real problems". Report each. | IN PROGRESS |
| R31-2 | 0. FIX TODAY'S PROBLEMS FIRST | GitHub CI on omni-command-center was red all day: 23 failure emails 02:45-14:50 (R28 preview x11 incl. 6 straight on ed95fe1, R28 checks/contracts-guards-browser x9, Board guards x2, Round30 dispatcher contracts x1). Pull the real error from each failed Actions run log, fix, get #38 and main green, and confirm the post-merge main is green after #37's squash. | IN PROGRESS |
| R31-3 | 0. FIX TODAY'S PROBLEMS FIRST | The COO dispatch job inbox/20261217-1425-archive-verify.json sat untouched for 2+ hours. Root-cause (OneDrive was force-quit ~2 PM for the archive move - check sync, then the dispatcher), fix so a stuck inbox raises a Teams alert after 10 min, then run that job. | PASS ? original rejections have exact done reasons and accepted Teams HTTP202; linked resubmission done in 3.62 minutes; all four cloud artifacts read back byte-identical. |
| R31-4 | 0. FIX TODAY'S PROBLEMS FIRST | Outlook (New Outlook) keeps closing while it loads the moved 16.6 GB archive.pst (10-20% done). Diagnose from Event Viewer/Outlook logs read-only. Write Tom the safest option under TOM NOW (likely: remove both Archives from New Outlook for now - files stay in C:\OmniAgent\local\mail-archives - and open them only when needed). Don't change his Outlook yourself. | PARKED / FAIL ? superseded by31b: keep attached. Native mail counts match; repeated WebView OOM; memory and cache trials fail stability; final hashes differ from move receipts. |
| R31-5 | 2. FULL BOARD AUDIT (every page, every tab, every button, both PC 1440 and phone 390) | Every page: data current (show "as of" time on each section; flag anything older than its source cadence), nothing blank that should have data, every button does what it says. Old/finished items drop to a Past/Old section or tab automatically, not left in the main list. | IN PROGRESS |
| R31-6 | 2. FULL BOARD AUDIT (every page, every tab, every button, both PC 1440 and phone 390) | Strip junk fields from cards (customerId, tripId, raw JSON like lastSeen {"po":...}, booleans like verify false/annual false/isNew true). Each card leads with a plain one-line "what this is / what to do" headline, then only the facts that matter, human-formatted (dates, "last ordered PO 11296 on 10/14"). | IN PROGRESS |
| R31-7 | 2. FULL BOARD AUDIT (every page, every tab, every button, both PC 1440 and phone 390) | Site Health: currently blank/partial and hard to read. Make it complete, current, and plain: green/amber/red per source with last good time and what's wrong in words. Same for the Scorecard: explain what each number means in a subtext line; remove Payment Mix from the scorecard (it has its own tab). | IN PROGRESS |
| R31-8 | 2. FULL BOARD AUDIT (every page, every tab, every button, both PC 1440 and phone 390) | Write the audit table into REPORT-31 (page, tab, issue, fix, retest result). | IN PROGRESS |
| R31-9 | 3. NAVIGATION / TAB ORDER (all boards) | Action tabs toward the front, information tabs further back. Dispatch is tab #2 on both Service and Construction. Tools is always the last tab. | IN PROGRESS |
| R31-10 | 3. NAVIGATION / TAB ORDER (all boards) | Remove the Dashboards tab entirely; first confirm every old dashboard's info lives somewhere in the Command Center and add anything missing. | IN PROGRESS |
| R31-11 | 3. NAVIGATION / TAB ORDER (all boards) | Permits: remove from Tools (one place only). Redesign Permits as a board of cards (job, permit #, status, next inspection) - click an active card to open full detail. Apply the same "useful and functional" check to any other wall-of-data tab. | IN PROGRESS |
| R31-12 | 3. NAVIGATION / TAB ORDER (all boards) | Leads sidebar: only on Sales/Marketing pages, not every page. Restore the other sidebars Tom asked for per page (check prior specs in the repo/REPORT history for what each page's sidebar was supposed to hold; if unclear, a per-page "needs attention" sidebar). | IN PROGRESS |
| R31-13 | 3. NAVIGATION / TAB ORDER (all boards) | Needs You: stays a top tab, combines everything for that person; each person's Needs You in every area shows ONLY things that actually need them. | IN PROGRESS |
| R31-14 | 4. SALES RESTRUCTURE | Sales gets two sub-headings: Construction and Service. Clicking one shows its pages as a lower tab row (or top-of-page tabs). | PASS software; live Send awaits narrowly scoped admin consent (TOM NOW); Piece2 evidence below |
| R31-15 | 4. SALES RESTRUCTURE | Everyone can see the Sales tabs; view-only for everyone except Tom, Jack and Lucas. | PASS software; live Send awaits narrowly scoped admin consent (TOM NOW); Piece2 evidence below |
| R31-16 | 4. SALES RESTRUCTURE | Follow-ups: not a reminder list. Each follow-up card has a prewritten follow-up email (Tom's live voice, from the bid/proposal context) that the user can edit and send from the card on the phone app and desktop (user-clicked send through their own mailbox; confirm dialog). Log the send and set the next follow-up date per the follow-up rules. | PASS software; live Send awaits narrowly scoped admin consent (TOM NOW); Piece2 evidence below |
| R31-17 | 5. SERVICE BOARD | Merge Materials, Lead Times and Spend Watch into one cohesive Materials page (what to order / what's coming / what we're spending, with the lead-time and spend-watch info intact). | IN PROGRESS |
| R31-18 | 5. SERVICE BOARD | Reports (field, visit, maintenance - every department): show the photos from the report on the card/detail. Service reports must be current (same data-pull freshness as the others) and dated on every card. | IN PROGRESS |
| R31-19 | 5. SERVICE BOARD | Dispatch Today (Service and Construction): not cards - an expanded day view of the calendar. | IN PROGRESS |
| R31-20 | 5. SERVICE BOARD | Warranty tab: keep the top cards, but the job list becomes three columns: On repair / On agreement / On project/construction, each sorted. The top drop-downs split out per column. Top cards and By technician: show Month / Quarter / Year (either "12 / 31 / 140" with a subtext saying "month / quarter / year", or separate cards - pick the clearer one at 390 and 1440). | IN PROGRESS |
| R31-21 | 5. SERVICE BOARD | New board "Construction projects closing": actively-closing jobs at top; then all jobs with a % complete bar, red when they need closeout, highlight when the maintenance proposal is still needed; an Upload button on each card that files the upload into that job's correct closeout folder. Closed jobs in a drop-down under the list. Closed cards link each closeout doc and the full package (view / download / email - email opens a draft only). | IN PROGRESS |
| R31-22 | 6. CONSTRUCTION BOARD | Closeout tab: jobs sorted closest-to-closeout first; per job billing % plus labor, materials and hours to date vs budget; flags for every missing closeout item we already watch (finals, as-builts, O&Ms, warranties, etc.); an Upload link on the card that files into the right closeout folder; a "Run full closeout" button that starts the established closeout process (omni-closeout-package flow: build every section + full PDF, warranties for everything Omni furnished) through COO dispatch and reports back on the card. Closed jobs in a drop-down underneath; closed cards link each doc and the full package (view / download / email draft). | IN PROGRESS |
| R31-23 | 6. CONSTRUCTION BOARD | Warranty tab: one card per construction warranty call: job name + number, the issue, what the tech notes say happened on each visit, total warranty cost, and the job metrics without vs with the warranty cost. Keep the two top drop-downs specific to construction warranty. | IN PROGRESS |
| R31-24 | 6. CONSTRUCTION BOARD | Combine Spend Watch and Lead Times into one page here too. | IN PROGRESS |
| R31-25 | 7. FINANCE / BILLING | Wherever billing is shown, add a card: total billings current month and previous month, and cash received current month and previous month (QBO reads only). | IN PROGRESS |
| R31-26 | 8. TIME CARDS (Service and Construction) | Show only that department's people (construction in Construction, service in Service, Hook in both). | IN PROGRESS |
| R31-27 | 8. TIME CARDS (Service and Construction) | One row per job per person per day with clock-in/out times in the row. Anomalies in red, missed lunches in amber. | IN PROGRESS |
| R31-28 | 8. TIME CARDS (Service and Construction) | Approve button for Josh and Jack on the time card page (their own sign-in; writes the approval through BuildOps' supported API if it has one - if not, record the approval in SharePoint, mark it, and tell Tom what's missing). | IN PROGRESS |
| R31-29 | 9. BONUS / REVIEW (phone) | The phone app turned the people table at the top into cards; Tom hates it. Find a better phone layout (e.g. compact sticky-first-column table with horizontal scroll, or a ranked list with the key numbers inline). Same for Review if it has the same pattern. | IN PROGRESS |
| R31-30 | 10. CONTENT QUEUE + NEEDS YOU PICTURES | Content Queue isn't showing all images; Needs You items with pictures don't show them. Show every image (thumbnails, tap to open full size) on both. | IN PROGRESS |
| R31-31 | 11. MARKETING / WEBSITE | Rename "Ideas" in Website to "Online presence work / ideas". | IN PROGRESS |
| R31-32 | 11. MARKETING / WEBSITE | Marketing systems: badge every item (status + what it needs). Audit everything in that area and fix what's broken - list each fix. | IN PROGRESS |
| R31-33 | 12. UNIFORMS + MERCHOLOGY | Uniforms: add a drop-down showing the last order period (and older periods). | IN PROGRESS |
| R31-34 | 12. UNIFORMS + MERCHOLOGY | We're likely using Merchology. Add a button on the uniform card: "Build Merchology cart" from the current or any past order list - a script that signs in with Tom's saved browser session (or asks Tom to sign in once), searches each item/size/qty/decoration and adds it to the cart, then stops at the cart (never checks out or pays). Pricing reference: the AI Branding Claude project's Merchology pricing work - if you can't reach it, use the item list on the card and list unmatched items. Write the result (added / not found / price mismatches) back on the card. | IN PROGRESS |
| R31-35 | 13. DUCT PRICER | Codex built a duct pricer update in another session adding CaptiveAire double-wall grease duct estimating. Find it (branch/PR/local worktree), merge it into the shared tool files (Claude outputs/boards/cc/code/addons/tools.txt + boards/cc/tools/<folder>/) so every board gets it, test it, and add the TEAM-BOARD-CHANGES line. | IN PROGRESS |
| R31-36 | 14. GITHUB / EMAIL NOISE | Cut the automated GitHub/CI emails: consolidate workflows, stop success emails, run heavy checks only on PR ready-for-review/merge, not every push. Under TOM NOW put the exact GitHub notification settings clicks (Actions: failures only; repo watch: Participating and @mentions) and the same for any Power Automate/Teams alert flows that email on success. | IN PROGRESS |
| R31-37 | 15. SCHEDULE SWEEP + MORE OFF AI | Sweep every PC task and every Claude scheduled task's recent runs (TRIAGE-1217.md has the Claude list): what ran, what failed, what's stale. Fix what's broken. | IN PROGRESS |
| R31-38 | 15. SCHEDULE SWEEP + MORE OFF AI | Then for every Claude job still in the shift JOB LIST: can it move to code/Hub/PC runner? Move every one that can (same match-proof rules as R28: two matched runs before retiring the Claude side). Report Claude steps/week before vs after. | IN PROGRESS |
| R31-39 | 15. SCHEDULE SWEEP + MORE OFF AI | Confirm the usage-reduction pieces are actually live: dispatch both lanes, engineering@ runner hourly, plugin 1.12.0 HARD LANES loaded on both seats, shifts on Sonnet/Opus 5/Sonnet, Duet heartbeat cadence. One table. | IN PROGRESS |
| R31-40 | 16. TEAM ROLLOUT | Everything above ships to Tom's board; anything a team board should get goes to Lucas/Josh boards too with the TEAM-BOARD-CHANGES text line (AUTO / COPY / THEM). Keep every access lock. | IN PROGRESS |

## Round31b overrides (12/17 17:23 PT)

Outlook archives stay attached, must independently match every folder/item count and remain stable30 minutes; final PST hashes compare with a fresh pre-repair baseline. Current New Outlook logs prove renderer OUT_OF_MEMORY at16:52:52, not a proven damaged PST. The cached index reports both stores Complete (1,163/1,013 folders and14,178/7,147 items), but this is not yet independent proof. The first read-only parser attempt is blocked by file sharing while New Outlook is open. Investigating that safely; no file detached, moved or repaired in place.

Every click must report to the person's Needs You with Done retention4 days and unfinished amber/red results. Approve is available to every timecard viewer, attributed to the signed-in approver; Josh and Tim are designated approvers, replacing Jack. Merchology includes all garments/decorations and proof IDs, with two color choices for Tom. Read both Merchology source docs again before cart construction.

### Archive repair checkpoint17:46 PT

Read-only PST parser0.1.1, source pinned locally from abrignoni/pstprobe, opens the files rb through mmap.ACCESS_READ to retain Outlook's range locks. All1,163 work and1,013 HR/personal indexed mail folders match their PST contents-table counts exactly (14,178 and7,147 items); zero parser errors. The PSTs also contain25 unindexed builtin/nonmail folders each;1,089 items are in Calendar/United States holidays, matching New Outlook's documented PST calendar limitation. Nothing was detached or discarded.

Root cause: repeated WebView2 RENDER_PROCESS_EXITED / OUT_OF_MEMORY (-536870904), including a live17:34:20 reproduction with the renderer near4GB. App-specific policy-key write was refused (no change made); MSIX activation discarded a process environment-variable attempt. A normal close left New Outlook in the background; no process was killed. With Outbox confirmed zero viaGET only, Restart Manager targeted only the observed New Outlook PID with RmShutdownOnlyRegistered and no force, returned0 and exited cleanly. The next launch used documented --edge-webview-switches; the actual Outlook process and WebView browser now confirm max-old-space-size=8192. This is a performance-only per-app switch; other browsers, accounts, auth and privacy/security settings are unchanged. A user-invoked Start menu launcher preserves that invocation. Thirty-minute stability, final PST counts and hashes are in progress; no completed repair claim yet.

### Updated Round31b17:51 requirements

PO descriptions are required in every PO surface: short real BuildOps line-item descriptions with quantities, job/vendor/number and existing totals retained, expandable full lines, memo only when no lines exist. Merchology colors are DECIDED: Safety Green where offered (otherwise flag), Black beanies, Charcoal/Green caps. Do not ask Tom these colors again. Match old artwork/proofs from Accounting Clothing Proofs, Forms PRF JPGs, UNIFORM REQUESTS and Uniform App Images.

### Live checkpoint18:06

Main664487c and PR38ab116dd current checks/preview are green;19 failed runs24 attempts were read from actual logs and retained locally. Source31 consolidates Board/dispatcher automatic checks and skips draft heavy checks. The 30-minute post-repair console watch PASS (zero new visible console windows); all67 Omni task actions now use the hidden entrypoint, original triggers/principals retained, allInteractive, nativePython andCMDexit7 propagation PASS. Actual scheduledchild failures will be audited separately; no claim every67 task ran during that window.

Archive memory-headroom trial FAILED at17:56:56 despite the actual8192flag. Never call it repaired or ask Tom to pin it. A safe closed-app cache repair is queued locally, not a scheduled task; current Outbox-safe graceful close returned351, no force used. Only disposable WebView caches will be moved, with backups; PST/index/auth/settings stay. NewOutlook remains attached to both archives. Mail-folder independent countsPASS;30-minute post-repair stability and finalhashes remain open.

The original14:25 and17:10 rejected dispatcher jobs have exact reason receipts in cloud done/ (Graph200 verified), despite earlier sync lag. Both failed because inputs was a string. Source31 accepts legacy path strings plus arrays, allows resultsMD, and adds ten-minute deduplicated stuck alerts. The user-requested17:10 brief is queued as linked immutable attempt ...-2-r31, preserving both rejected source/receipt files. Results and actual notification receipt are pending.

## Current operating limits (Tom, 12/17 evening)

STATUS-31.md is the current progress record (maximum 20 lines). Rewrite at each part start/end and at least every 15 minutes while active. Targeted tests only after individual changes; full suites once per part; screenshots only changed pages at 1440 and 390. Maximum three fixes per problem, then park and move on. Stop at 40% of remaining weekly usage if measurable. The available goal/budget tool currently returns null for goal, remainingTokens and completionBudgetReport, so no weekly percentage is available; do not claim that cutoff is being measured. Current estimate: approximately 15% verified; 12â€“24 working hours remain, low confidence based on unimplemented feature groups and live-data checks, subject to the usage cutoff.

Archive update 18:30 PT: the 8 GB WebView memory-flag trial failed and is not a qualified fix. At 18:11 PT, after a natural Outlook exit and an empty-Outbox check, five disposable WebView cache directories were moved without deletion into C:\OmniAgent\local\round31\outlook-cache-backups\20261218T021103Z\. Both Archives, mail indexes and authentication data were preserved. Normal Outlook restarted; its 30-minute observation remains in progress. Final hashes/counts still required. No archive-stability PASS claimed.

## Outlook archive part â€” PARKED / stability FAIL (18:33 PT)

Both archive mail indexes are complete, and the independent read-only PST reader matches all 1,163 work and 1,013 HR indexed mail folders, with 14,178 and 7,147 mail items respectively and zero reader errors. There are also 506 work and 583 HR calendar items in the native PSTs; these are outside New Outlook's indexed mail folders, not missing mail. Final counts were repeated after the latest crash, with no size/mtime change during enumeration. No PST bytes were written by these diagnostics.

The installed New Outlook build 1.2026.1207.200 repeatedly exits with `COREWEBVIEW2_PROCESS_FAILED_REASON_OUT_OF_MEMORY`. Attempts: (1) per-user WebView memory policy was denied, so no policy change applied; (2) a process-scoped 8 GB V8 trial was confirmed active but failed after about 12 minutes; (3) five disposable WebView cache directories were preserved by moving them to the local backup, but a normal restart failed again at 18:32:37 PT after about 21 minutes. The 30-minute stability requirement FAILS. Further trials are parked under Tom's maximum-attempt rule. No archive was detached and the live mailbox was not changed. Outlook closed itself; it was not force-killed. The unqualified experimental launcher shortcut was moved out of Start Menu into the local evidence folder so it is not presented as a working fix.

Best interim option, for Tom to choose: read the local PSTs with classic Outlook while keeping their New Outlook attachments unchanged. In classic Outlook: File > Open & Export > Open Outlook Data File, then choose `C:\OmniAgent\local\mail-archives\outlook-files\archive.pst` and the HR archive at `C:\OmniAgent\local\mail-archives\omni-hr-tom-personal\archive.pst`. This does not establish that New Outlook can never support them; this build has failed the requested test. No reader/profile switch was made for Tom. Native calendar/contact support differs in New Outlook: [Microsoft's PST guidance](https://support.microsoft.com/en-us/outlook/export-emails-contacts-and-calendar-items-to-outlook-using-a-pst-file).

Final SHA-256 computation is running. Earlier current hashes differed from move-time receipts after Outlook opened the stores; no claim of unchanged move-time hashes is made. Final hashes and exact comparison will be added when the read-only run ends. Evidence stays local under `C:\OmniAgent\local\round31\`.

## Current targeted checks

Action-result helper: 9 PASS, including unresolved results staying out of Done, failures overriding prior successful writes, queued jobs requiring completion evidence, four-day Done expiry, owner/team identity separation and conflict retry preserving concurrent records. UI integration remains unqualified and unwired.

PO-description helper: 6 PASS for quantity/line preservation, plain-text memo fallback, missing-source honesty, complete expandable text, invalid quantities and nested line collections. Actual BuildOps GET read found 1,964 POs; the list returned empty lines for every PO. A sampled detail GET also returned empty lines; `include=lines` returned HTTP 400. Some POs have no memo either. This is source evidence, not a completed PO surface implementation. Existing writer fields/paths have not been changed by this investigation.

## Archive part final evidence (18:34 PT)

Final hashes were read with `rb + mmap.ACCESS_READ`; size and mtime were stable during both hashes. Work: `441d733c12b6faf845608e4292113562769dbb59659dd131b19d5bc18a08d249` (16,624,985,088 bytes). HR: `bf29dfabdb08cac666da9edd4652a00687ffc16875b8e7ffcf8a11993faccee2` (9,014,043,648 bytes). They differ from the move-time and prior restart fingerprints; the requested unchanged-byte gate is NOT passed. The reader still matches every indexed mail folder/item with zero errors. Opening a PST can change metadata, but that is not asserted as proven explanation for every changed byte. No script wrote PST bytes or changed the live mailbox. Native totals include the 1,089 calendar items outside New Outlook's mail index.

## Dispatcher part final evidence (18:35 PT)

The original two rejected jobs each have an exact validator reason in `done/<id>.json`, `model:not-run`, and a Teams notification accepted with HTTP202. Linked retry `20261217-1710-archive-verify-2-r31` completed as `pc-archive-verifier / plain-code-read-only` in 3.62 minutes; original histories were preserved. The two rejection receipts, successful retry receipt and Markdown artifact were read from Graph with HTTP200 and match the local bytes exactly. Receipts: local `dispatch-notification-proof31.json` and `dispatch-final-readback31.json`.

This part's suite ran once: 24 tests, 23 passed and one Windows separator mismatch failed. Fixed path normalization without widening the allowed read/write destinations, then reran only that failed test: PASS. The other 23 results remain applicable. The fixed engine was deployed only after confirming the installed file matched the tested base; old source preserved at `C:\OmniAgent\local\round31\dispatch-before\engine30-pre-posix-183544.py`. No business data or credentials changed.

## Usage budget now measurable (18:46 PT)

A read-only Codex app-server `account/rateLimits/read` returned a 10,080-minute weekly window at 75% used, with 25% remaining. This is the first measurable baseline; consumption before this reading cannot be reconstructed from the tools previously checked. Forty percent of the remaining allowance is 10 percentage points, so the run's cutoff is **85% weekly used** against this baseline. The local budget receipt is `C:\OmniAgent\local\round31\usage-budget31.json`. Check during the run and at part boundaries; on reaching the cutoff, stop new work and write the exact unfinished item into STATUS-31.md and this report. No model run or credential change was needed to read usage. This supersedes the earlier statement that usage was unavailable.

## Tom's 18:55 priority override ? current instructions

The weekly-usage stop is cancelled: finish the entire round correctly and quickly. Archives are DONE per Tom; leave both attached and let Outlook finish loading. I stopped only my own archive monitor, without touching Outlook. Earlier failed stability/hash diagnostics remain in the evidence record but are no longer active gates or reasons for more archive work. No new30-minute watches or historical rechecks.

Finish the recent scheduled-job failures already found, then work in this exact order: (1) Needs You click-results, tab order, sidebar/button look; (2) Sales restructure/follow-up emails; (3) PO descriptions; (4) Service Materials/photos/Dispatch/warranty/Projects Closing; (5) Construction Closeout/Warranty; (6) Finance billing; (7) time cards; (8) everything else. Publish each qualified piece to the live board. Targeted tests per change, full suite once per part, one1440/390 screenshot pair per changed page. STATUS remains limited to20lines and15-minute freshness.

Recent repair proof: the scheduled photo launcher null-argument bug is fixed and its self-spawn no longer opens a minimized console in hidden-task mode; genuine child exit codes are retained. Photo contexts use headless mode for hidden scheduled runs. The real safe acceptance pull finished18:54:14 with154new usable photos (32field-report,122job-attachment) and no mail sends or deletions, using existing output paths. The six-project runbook mirror refreshed17files; all17plus its manifest match SharePoint byte-for-byte. The Lead Times source scanner handled100records despite the known oversized-PDF limit; no new model call was needed, and a final feed publish is not claimed by this scanner-only check. Nightly To Do's final-JSON publication now passes the unchanged raw-copy guard, but its next scheduled full run is02:05; no extra business actions were issued merely to test the publisher.

This PC-repair part's full local suite ran once after the targeted changes:9pc31checks+4launcherchecks=13PASS. The native Claude full-history integration remains unverified as R28 already established: a per-routine fire token cannot read history. Do not ask Tom to paste that token as a false fix. No deeper history investigation will be started.

## Recent scheduled-job repair part ? closed with explicit pending items (18:59 PT)

| Recent failure | Root cause / disposition | Repair or next result |
|---|---|---|
| Photo pull12/17 | Launcher null arguments failed before execution; legacyCMD spawned a minimized console and lost the Python exit code | Fixed all three; scheduled photo context is headless. Real acceptance18:50?18:54:154new usable photos,0mail sends,0deletions, original folders/manifests. PASS. |
| Lead Times Needs12/16 | Oversized permitPDF raised an uncaughtpypdf limit error | Isolate the bad source, retain its old hash, name the warning, continue. Real scanner completed100records/1086hash entries. Core fix PASS; normal full producer's next run21:30PT remains pending. |
| Nightly To Do12/17 | Final typedJSON was being copied from a temp path, correctly refused as a raw-copy source | Publish only validated final history/actionJSON atomically. Raw-copy protection unchanged. Targeted guarded-publication checks PASS; next normal full producer02:05PT pending. No blind live rerun that deletes/replays pending requests. |
| SOP/Permit/Proposal project docs12/15 | Cross-project reads unavailable to the cloud shift | Refreshed all required runbooks with existing PC reader;17files plus manifest are exact on SharePoint. Source repair PASS; next applicable normal shift performs the judgment. |
| Content/city-pages12/15?16 | Missing AI Branding runbook copies | All six marketing runbooks now present and verified on SharePoint. Source repair PASS; Evening19:00PT is next normal eligible run. |
| Closeout-weekly12/17 | Cloud job tried to read PC-only closeout scripts | Keep failed record; the new Closeout page/dispatch step below provides the proper PC execution path. No unsupported cloud execution claimed. |
| Reply-drafts PC12/17 | Deliberate pre-v62release gate while PR38 remains unmerged | Safe handoff is working; morning Claude run handled22packets. Do not bypass the release gate or call this an authentication failure. |
| To Do judgment12/17 | Candidate did not account for the required next step | Candidate rejected and handed back rather than inventing or replayingADD decisions. Actual new successful judgment remains unverified. |
| Round20watchdog | Old dispatcher was never activated; legacy per-chat logs and native duration telemetry are absent | Its return1 is a report of unresolved coverage, not proof that every PC job crashed. Native full-history source remains unverified after the earlier R28integration investigation; per-routine fire tokens cannot read it. PARKED; no deeper digging per18:55instruction. |
| Ideas/Lucas backstop never-run status | Newly scheduled jobs had not reached their first due time | Not counted as an execution failure; normal19:15/19:10PT windows remain scheduled, with existing release gates. |

All67PC tasks remain Interactive. Scheduler history was disabled, so it cannot retroactively supply missing run internals. Existing receipts/journal were used instead:103entries across the last three days, including failed/handoff records. This is not represented as complete native-history verification. No task definition, credential or Claude model was changed during these repairs. The9pc31+4launcher part suite passed once. There will be no additional long watches or historical rechecks.

## Piece1 ? qualified for incremental live publication

Needs You now starts with Done (newest first, four-day display expiry) and then unfinished results with an Open item/finish button. Records are scoped to the actual signed-in person; the two owner seats share Tom's board identity. Accepted writes, queued work and failures remain distinct. Worker/mail/operating receipts and exact source-state checks can complete a result without another user click. The old shared writers are observed as well as direct Graph writes; queued jobs are not marked done merely because their request file saved. Team receipt projections contain only that person's minimal result fields; other people's result files and shared writes are refused.

Tab changes preserve renderers and route IDs: Needs You first where registered, Dispatch second on Construction/Service, action pages before reports/information, Tools last. The duplicate Tools Dashboards and Permit Desk tabs are removed from navigation; old links resolve to existing homes. All10current dashboard launch-card destinations are still registered and callable. Compact desktop navigation retains text labels; its toggle is now a small button. Body controls use compact Omni colors; phone header/bottom bar and blue refresh stay.

Validation:10targeted result checks;20per-person receipt access boundaries; minimal-PC-projection privacy check; owner/Lucas software browser runs at1440and390 with actual shared synced sources, recorded owner read exports and isolated write overlays. Confirmed reload persistence, worker-source auto-completion, a real legacy Spend OK handler in the overlay, and touchscreen save targets clear of header/bottom bar. This is software acceptance, not a claim of a new real MSAL sign-in or installed-iPhone session. One screenshot pair was captured and visually inspected: [1440](cc-fixes-1204/shots-31/piece1-needs-you-1440.png), [390](cc-fixes-1204/shots-31/piece1-needs-you-390.png).

The once-per-part Windows test script exercised55stages. Version assertions and one portable import were repaired; execution resumed at failed/unrun stages rather than repeating passed suites. Details are local piece1-npm-test.log, piece1-suite-resume.log and piece1-collector-retest.log. Newer legacy-click integration changes received their targeted browser pass.

Publication plan: use a separate stable release branch for passed pieces so the single Round31review PR remains unmerged. The existing GitHub Pages URL stays the same. Pages supports a selectable publishing branch ([GitHub publishing-source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)). Preserve the original main/root Pages setting for rollback. Publication remains pending until remote build/version read-back succeeds. No function was removed in Piece1; the two duplicate navigation entries were explicitly removed by R31 while their actual content homes were retained.

### Files changed through Piece1

- .github/workflows/board-guards.yml
- .github/workflows/dispatch30.yml
- REPORT-31.md
- STATUS-31.md
- app17.js
- app27.js
- app31-results.js
- app31-shell.js
- cc/lib/ccv.js
- index.html
- lib/action-results31.js
- lib/profiles18.js
- lib/update25.js
- manifest.webmanifest
- package.json
- round24.css
- round31.css
- shell31.css
- sidebar24.js
- sw.js
- tools/dispatch30/archive31.py
- tools/dispatch30/dispatch-README.md
- tools/dispatch30/engine30.py
- tools/dispatch30/host.py
- tools/dispatch30/schema.json
- tools/dispatch30/test_round30.py
- tools/pc27/team_requests27.py
- tools/pc31/action_receipts31.py
- tools/pc31/leadtime_needs31.py
- tools/pc31/nightly_todo31.py
- tools/pc31/photo_pull31.py
- tools/pc31/po_description31.py
- tools/pc31/rollover_publish31.py
- tools/pc31/test_action_receipts31.py
- tools/pc31/test_po_description31.py
- tools/pc31/test_rollover_publish31.py
- tools/pc31/test_source_isolation31.py
- tools/round31/Install-HiddenTasks31.ps1
- tools/round31/audit_ci31.py
- tools/round31/audit_tasks31.ps1
- tools/round31/hidden_launch31.py
- tools/round31/photo_acceptance31.py
- tools/round31/photo_pull_scheduled31.cmd
- tools/round31/publish31.py
- tools/round31/resume-suite31.cjs
- tools/round31/sitecustomize.py
- tools/round31/status31.py
- tools/round31/test_hidden_launch31.py
- tools/round31/usage31.py
- tools/test-action-results31.cjs
- tools/test-ops-sidebar24-browser.cjs
- tools/test-piece31-shell.cjs
- tools/test-round25.cjs
- tools/test-round26.cjs
- tools/test-team-results31.cjs
- version.json

Functions removed: **none**. Existing department renderers and data fields remain; only the two explicitly redundant tool navigation entries were hidden and redirected.


## Piece1 publication and Piece2 Sales ? 12/17 20:04 PT

PR: https://github.com/omnimechusa/omni-command-center/pull/39 (draft, not merged). Piece1 v63 is LIVE: public version/index/results/shell files match release commit ea2b0e3 exactly. To honor Tom's ship-as-passing instruction, Pages serves release-round31/root on the same URL; its former main/root configuration is backed up locally. Restore main/root after Tom merges PR39.

Piece2 qualified locally for v64: Sales > Needs you / Construction / Service; existing Construction sales pages remain in the lower row (Active bids, Might bid, Follow-ups, Submitted, On hold). Service sales includes active/draft quotes, every awaiting-approval quote, Jobs and Agreements together, one Leads drawer. Old Service Jobs/Agreements/Quotes deep links resolve here. All four existing team seats can view Sales; only owners, Jack and Lucas may mutate it. Other finance/Bonus/personal-source locks remain enforced (376 assertions).

Every active follow-up, including Coming up, has editable recipient/subject/prewritten body, own-mailbox signature, Save draft and Send confirmation. Trusted second click plus one-use account/epoch/path-bound lease is required. A send outcome is never retried automatically. A confirmed send records actor/mailbox/message/step, advances 3/7/14-day cadence, and offers a log-only recovery button if shared logging fails. A missing email address stays visibly editable rather than being invented.

Read-only Entra verification: Mail.Send (e383f46e-2787-4529-855e-0e479a3ffac0) and Mail.Send.Shared (a367ab51-6b49-43bf-a716-a1fb06d2a174) are NOT configured in this registration; direct sends remain dependent on the exact admin clicks in TOM NOW. No additional scope is requested at sign-in, and no real email was sent for acceptance.

Team Sales changes use immutable own-drive requests restricted to Jack/Lucas and existing bids/followups rows/allowed fields. PC collector applies with ETag conflict protection and readback, preserving unrelated concurrent edits. Follow-up producer now includes board_sent_steps when calculating next steps, preventing another user's logged send from being undone by its next run. Three deployed PC files have byte backups under C:/OmniAgent/local/round31/sales-before/20261217-200331; triggers and schedules unchanged.

Proof: tools/test-sales31.cjs PASS; five Sales server tests PASS including conflict/reload/readback; all55 existing npm stages covered once with failed-only resume (the obsolete R26 Sales assertion was updated); owner/Lucas/Jack/Josh/Tim browser acceptance PASS at1440/390 using real shared files with isolated writes and intercepted mail. Screenshots: cc-fixes-1204/shots-31/piece2-sales-1440.png and piece2-sales-390.png. This is software evidence, not a claim of real-user sign-in or real delivery. Removed functions: none; old renderers/actions remain callable behind new homes.

TEAM-BOARD-CHANGES (AUTO): 2026-12-17 ? R31 Sales shared by all existing seats; edit limited to Tom/backup, Jack and Lucas. Finance/Bonus/personal locks unchanged. Shared producer preserves board-logged follow-up sends; no manual team copies.


## Piece3 PO descriptions ? qualified 12/17 20:10 PT

Sales v64 is LIVE: public version/index/Sales policy/composer match commit0b4305b exactly. Existing four team profiles and roles.json were merged in place, with readback, only for new Sales homes and relocated Service pages; every other role/access field is unchanged.

Fresh read-only BuildOps pull:1,964 POs,1,727 actual descriptions/memos,237 with neither description nor line contents. All1,964 API rows have an empty lines array; GET detail also returns empty, /lines and /line-items404, include=lineItems400 Unknown query parameter. The app uses the PO memo where lines are absent, as Tom specified; missing contents get a clear source explanation, never a fabricated item. Public API reference is invite-gated: https://developer.buildops.com/docs/buildops-public-api .

New operations/po-descriptions31.json is an explicit nonfinancial projection (PO#, description, full description, quantity/text lines and source reason). The team gets GET only; it contains no totals/prices/buyers/raw backup data. All existing PO amounts/job/vendor/actions stay where they were. Truncated contents expand in place on PO lists, Spend flags/source sheets and cards referencing that PO. Existing lead-time and Spend normalizers now preserve the additive fields, and the current Lead Times PO refresh ran successfully with1,964 rows; writer paths/shapes/schedules remain compatible. Backups: C:/OmniAgent/local/round31/po-before/.

Tests: six parser cases PASS; owner/Lucas real-source browser checks PASS at1440/390; all57 current npm stages PASS in one pass. Source and cloud projection bytes match (437KB); scheduled refresh uses the existing Lead Times task, no task added or rescheduled. Screenshots: shots-31/piece3-po-1440.png and piece3-po-390.png. No BuildOps/QBO/mail writes. 237 PO descriptions remain source-limited; they need the buyer to fill the actual PO description in BuildOps, not another blind refresh.


## Piece4 Service ? qualified 12/17 20:25 PT

PO v65 is LIVE (public version/index/app31-purchases match7634b0c). Service v66 consolidates ordering, incoming POs and owner-only Spend in Materials, with old Lead Times/Spend deep links resolving to it; their existing actions remain. Leads is confined to Sales/Marketing. Dispatch now has a time-axis day calendar with technician columns above the existing week grid; Construction Dispatch gets the same day view. Visit click retains the full existing detail/actions sheet.

Warranty uses three independent columns (repair / agreement / project-construction), each with search/status filters. Month/Quarter/Year are actual scorecard CSV windows:0 /17 /65 callbacks; excluded install rows remain excluded. Hours and costs come from the same CSVs; by-tech actual work attribution uses their period windows. Missing files are unavailable, not zero. Cards retain original-job linking and existing Ask/Dismiss/Snooze/source controls. A phone overflow found in the initial cost summary was repaired into explicit period cells.

Projects Closing is real data: all128 Closeout Jobs and1,461 Closeout Items read with Graph pagination; all128 job folders and Closeouts folders verified.44 active jobs (13 Needs Closeout first),84 closed underneath; actual percentages, missing checklist items, maintenance-proposal highlight, correct Upload-folder links, document view/download/email-draft controls. No cover/title sheet is misidentified as a full package;1 full package is currently unambiguously named. Some source percentages exceed100 and were last updated12/3: those actual source values and dates remain visible with the reason; this round does not silently invent newer progress.

Reports retain per-card dates and the shared thumbnail/viewer paths. Real source browser pass found554 service report blocks with55 visible photo elements and279 maintenance blocks with7; Construction142 report blocks have no exported photos on the initially visible reports and show that source reason. Earlier real photo pull published154 photos. Direct report.photos is now retained in the lazy-loader packet as well as manifest matching.

Source writer installed into the EXISTING Omni CC Parking Ingest task with an hourly due check; task schedule/logon unchanged. New outputs: boards/maint/warranty31.json and boards/operations/closeout31.json, both verified byte-for-byte in SharePoint. Runtime check caught that the task's system Python lacks the Azure SDK; fixed with a stable C:/OmniAgent/common/selected_token31.py helper using the existing SDK venv and nonexportable Key Vault certificate through a hidden, captured in-memory pipe. No secret, certificate or credential was changed/exported, and no provision script/worktree dependency remains for these producers. System-Python real selected-site list GET now PASS. The same fix covers Jack/Lucas Sales request writes.

Tests: two source tests PASS (excluded-row/unknown-period and real-folder/package/percentage contracts); owner/Lucas browser checks PASS for8 changed routes at1440/390;58 existing test stages PASS once. Screenshot pairs under shots-31/piece4-<area>-<page>-1440/390.png. Screenshot review repaired reappearing legacy Service tabs and false collapsible technician headers. Human presentation now hides raw IDs/booleans/JSON fields and shows last ordered PO/date plainly. No runtime function removed: original renderers/actions retained in CCService31.old/CCSales31.old.

TEAM-BOARD-CHANGES (AUTO):2026-12-17 ? Service Materials/Dispatch/Warranty and shared Projects Closing now use the same dated operating data on all existing boards; owner Spend/finance/Bonus remain private. No new board or task.

Screenshot review found Construction Job/Visit Reports was reading only Commercial Construction service jobs (latest12/4), omitting real project visit reports. Fixed its home to lead with the current field/project export and keep the old Service-job history underneath; both shared photo wire paths remain. Dispatch calendar event text is anchored at its start time, including all-day construction visits.


## Piece5 Construction ? qualified 12/17 20:46 PT

Service v66 LIVE: public assets match f4b6d97. Construction v67 adds Closeout and construction-only Warranty, and merges the existing Lead Times and owner Spend renderers into Materials. Dispatch remains second; old routes resolve to their new homes. A real team render test caught and fixed the old team configurator re-adding Lead Times after the merge. Other existing tabs remain available.

Closeout reuses the128-job verified source. Per-job labor/material/hours actual-vs-budget come from the existing Job Board report, with its own captured date. A missing report is stated, not replaced with zeros. Billing percentage is explicitly unavailable where the report does not publish it; list completion is never presented as billing. Source investigation: current Job Board and raw projects have no billing percentage/contract amount for these rows; live BuildOps GET /v1/projects/<id>200 also provides no budget/cost/contract fields. Some archived jobs have no current Job Board budget. These are source-limited fields, not a fabricated PASS.

Construction Warranty has only project/construction calls, two construction-specific filters, issue/visit notes, actual Month/Quarter/Year call costs, and base-job cost/hours versus this separate warranty's YTD costs where an original report is linked. Both as-of dates are shown; no lifetime total is implied. Manual original-job links are now joined immediately on screen and preserved by the source projector, fixing a new-view stale-link risk found during integration.

Run full closeout: confirmed owner request writes one immutable COO ticket; team requests go through the existing private outbox and validated PC adapter, attributed to the actual seat. A queue ACK stays Waiting. Only the dispatcher completion changes it to Done; a failed/blocked job shows the reason. Results and approved internal artifact links appear on the card and Needs You and refresh when the worker finishes. Existing source/Upload links use the exact verified job Closeouts folder; no business-system write or email send.

Found and mirrored the real CloseOut Documents project: exact build standard, scripts, manufacturer rules and current state (14 source files), plus a separately versioned1.12.0 plugin skill copy;15 cloud byte readbacks PASS. Existing nightly project-doc mirror now includes these14 names, preserving its other targets/rules. No Claude task definition changed. Final-document scan now includes99 Final Package rather than checking only the Closeouts root.

Proof: closeout policy test PASS (fullPDF+9 section PDFs, no invented metrics), two request lifecycle/identity tests PASS, owner/Lucas browser routes Materials/Closeout/Warranty at1440/390 PASS using real shared inputs and a recorded real12/17 Job Board read; overlay writes only.59 existing npm stages covered once with failed-only resume; an obsolete seven-file mirror assertion was updated to check the exact requested source paths including the new Closeout runbooks.

One REAL internal draft acceptance is queued (not complete): cc-closeout31-3de853e2-0551-4730-ab9b-11aeeaeb8dbe, existing job26105 iSmash. Actor is codex-round31-acceptance, not a pretend human click.11 named outputs, contract/host path checks PASS, exact SharePoint request readback PASS. Work stays in the dispatch draft allowlist; no customer send, deletion or QBO/BuildOps write. Completion will be checked while the remaining parts proceed.

TEAM-BOARD-CHANGES (AUTO):2026-12-17 ? shared Construction Closeout/Warranty/Materials added on existing team boards; all other main-tab and finance/Bonus/personal access locks retained. Team builds are private identity-checked requests; completed PDFs remain internal drafts.


### Live closeout filename repair ?20:50 PT
The first real acceptance failed safely before execution: installed dispatcher requires YYYYMMDD-HHMM-slug.json, while the new producers used the plain job ID as filename. Both owner and team producers now use the correct timestamped filename while retaining the immutable job ID for done receipts. Added policy tests and validated against the ACTUAL installed engine30.py filename expression. Owner/Lucas Closeout browser checks re-pass; no full-suite repeat for this targeted fix. Follow-up acceptance: cc-closeout31-3a032e85-13ae-41ff-a2a4-ec459de68046 (queued, not complete). v68 is this corrective shell build; the failed ticket and reason are preserved.


## Piece6 Finance billing ? qualified12/17 20:55 PT

Owner-only company monthly card is added to every Finance page and Construction/Service Metrics, Construction KPIs/Closeout where billing is shown. Existing calculations/data stay intact. Four unit cases PASS: year boundary, paid invoices included, payments+direct sales, duplicates/future/missing amounts. Browser:13 owner routes at1440/390 PASS, Lucas Scorecard/Payment Mix have no card and make ZERO requests for the private cash feed. A duplicate-card race during overlapping renders was fixed and re-tested.61 existing suites PASS once.

Real existing Omni QBO Live job ran successfully at20:50 PT. All accounting requests are GET; normal existing OAuth refresh uses the same job lock. Current12/1-12/17: invoice billings$62,939.79 (45 invoices), customer cash$315,978.06 (38 payments). Previous11/1-11/30: billings$364,873.19 (52 invoices), cash$232,359.29 (35 payments). No SalesReceipts in either returned period. Gross invoice totals include tax; customer cash is Payment+SalesReceipt totals before fees, not all bank deposits or net revenue. All pages state the basis and cutoff.

Existing QBO source remains compatible: only an additive billing31Status is added. New boards/finance/billing31.json is858 bytes and verified exact in SharePoint. An INDEPENDENT read of existing finance/qbo/live.json reports20:50:53 with monthlyStatus ok20:50:41, proving normal publication is working. Existing schedule unchanged; last-good monthly totals are preserved if a later query fails. Backups: C:/OmniAgent/local/round31/billing-before/20261217-205031. Screenshots: shots-31/piece6-<area>-<page>-1440/390.png. No QBO accounting write and no send.

TEAM-BOARD-CHANGES (AUTO):2026-12-17 ? monthly company cash/billings card remains owner-only; existing team Scorecard and Payment Mix are unchanged.

## Piece7 — Time Cards (v70,12/17 21:21 PT)

PASS software: real roster refreshed21:05:58,13 employees; department titles determine each board, Hook appears in both, administrative staff excluded. Daily job rows show original and edited clocks, used/allocated/scheduled hours, red anomalies and amber possible missed-lunch evidence. Josh and Tim are designated approvers; every permitted viewer can approve. Actor and source version are saved in the shared approval register; later source edits require review again. Team requests use their own OneDrive and the narrow validated collector, with ETag conflict handling and read-back. BuildOps payroll is unchanged: a supported approval endpoint is unverified, so the UI states SharePoint only.

Evidence: timecards31 policy test,3 server tests, all62 existing regression stages PASS once; owner/Lucas/Josh/Jack/Tim browser pass on both departments,1440/390, actual refreshed source and isolated approval writes. Owner/Lucas approve then reload persists; no real employee was approved by this test. Screenshot pair: shots-31/piece7-construction-timecards-{1440,390}.png and service equivalent.

Construction full-closeout acceptance reached a genuine source block after3.54 minutes: job26105 needs the installed thermostat option/model and PCB manufacturer/part confirmed against the3/20 and6/23 change orders. It did not invent equipment or generate unsupported warranties. Partial build report is in dispatch/artifacts/cc-closeout31-3a032e85-13ae-41ff-a2a4-ec459de68046/build-report.md. The request and blocked receipt are preserved; no duplicate rerun until the missing facts arrive.

## Piece8a — Permits, marketing and phone tables (v71)

PASS actual-source software runs owner/Lucas at1440/390: Permits job cards show number/status/next inspection and open full details; existing fees/logins/actions remain in Reference. Site health shows each check with green/amber/red, explanation and last-check time; full original metrics/trends/fix actions retained. Every marketing system finding has status and next action. Website Ideas label is Online presence work / ideas. Bonus and Review keep real tables with a sticky first column and horizontal scrolling on phones, including asynchronous native views.

Photo renderer now unions every photos/images/photo/photoUrl field without duplicate keys and uses the one shared viewer, including the old Content Queue photo handler. Current manifest has193 mappings;9 post-photo references have no mapping, named as a source limitation rather than invented images. Remaining thumbnail source repair is in progress. Scorecard Payment Mix duplicate tab removed; Payment Mix remains its own Finance page, with scorecard metric definitions added. Email foreground Send now requests its missing send scope only after explicit confirmation; no email sent. Generic Sales follow-up fallback now names the proposal rather than this one; substantive existing drafts retained.

Tests: pages31 unit PASS, changed-page browser PASS, all64 existing npm stages PASS once. Screenshots: shots-31/piece8-{permits-permits,marketing-site,marketing-systems,marketing-content,construction-review,service-review,bonus-construction,bonus-service}-{1440,390}.png. These are software sessions using actual shared files, not human MSAL/iPhone acceptance.
