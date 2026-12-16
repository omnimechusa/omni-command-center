# Round 27 / v61 review build

Current acceptance and remaining gates: [REPORT-26.md](REPORT-26.md), [REQUIREMENTS-26.md](REQUIREMENTS-26.md). Older round notes below are historical where they conflict with this section.

Owner Command is Today, Email (whole Inbox), Work, Personal, To Do, Mgmt To Do, Incidents. Admin contains Feeds and Boards behind the owner gear. The exact 12/15 team lock is unchanged. Team members may submit only their own attributed exception request from an operating job; scoring data and decisions remain owner-only. Shared Construction/Service To Do state writes retain the existing narrow guards.

`lib/storage23.js` owns layout schema **61**. A layout change must bump that schema and test old saved route/list/drawer/fold preferences. The once-only migration resets layout keys, not typed text, accounts or data. Main content starts open; only secondary drafts/settled/history/archive/CRM/filing/reference starts closed. Refresh time tracks the latest successful read in the current seat.

Cache Storage contains shell assets only. Feed/mail/photo data stays in memory plus normal HTTP. `lib/compose26.js` stores only user-entered nonsecret text in optional sessionStorage, keyed by seat, route and stable item identity; passwords/API keys are excluded. It survives the current tab's refresh and never overwrites existing calculator nodes during unit changes.

R26's explicit human Send control supersedes older blanket draft-only UI notes: it uses only the R27 mail scope request, opens a Reply-all-default confirmation and submits only after a second trusted click. It never automatically retries or resumes after login. All shifts, queue workers, background calls and existing draft controls remain draft-only. This run sent no mail; live Send acceptance is outstanding. The once-only auth consent guard still applies. Shared Send uses the backup mailbox route; a FullAccess grant alone does not assert SendAs permission.

The existing PC Parking Ingest hook also exports paginated Inbox input/counts, report/idea sources, real photo mappings and own team exception requests. Chat export reconciles each seat independently and retains an unsuccessful seat's true source date. Do not overwrite saved credentials to fix a 403; use the explicit Tom-only renewal steps in REPORT-26. The scheduler launch failure is unresolved; manual refresh is not logged-off acceptance.

Browser tests: `npm run test:r26-browser` and `npm run test:r26-update` require the existing Playwright installation and local synced sources/private owner GET proof. They do not authenticate a Microsoft user. Windows `npm test` runs the core guard/state/PC unit suite without that live-data fixture.

Round 25 v59 is based on main v58 (`b2e39d7`), retaining its stale saved-sub-tab fix. `version.json` is checked without HTTP caching on load/focus; the worker activates immediately, removes old caches and moves older app windows to the current shell. ?Updated to vNN? appears once. Only shell assets use Cache Storage. `npm run test:r25-browser` includes a real temporary installed Edge PWA (removed afterward) and local shared-data/role tests; it does not authenticate a teammate. See [REPORT-25.md](REPORT-25.md) for live acceptance limits and the exact catalog inventory.

Team Command remains Today, Email, To Do, Calendar. Routes are checked before legacy aliases. First-use tool subfolders are created only inside the signed-in person's own board; QR publishing/PIN administration remains owner-only. The displayed tool count follows registered routes rather than retired catalog entries.

# Omni Command Center (phone app)

## R24 / v57 current behavior and access lock

Tom's Command pages are Today, Email (reply queue), Work, Personal, To Do and Mgmt To Do. Ideas is a main tab; Wrap-Up content has operating homes in Construction, Permits and Bonus. Owner Admin contains Feeds, Seats, Dashboards and systems logs. Source freshness is a compact header line.

Lucas, Josh, Jack and Tim have exactly Command, Construction, Service, Permits, Finance, Tools and HR; Lucas additionally has Sales and Marketing. Finance is only Scorecard and Payment Mix; HR is only Uniforms. Bonus and scoring Review are owner-only; an operating job may offer a self-attributed request to the owner. `lib/teams21.js`, `boards/people/roles.json` and the four email-named profiles carry the lock. Old profiles cannot elevate or remove the locked access. Team mail/calendar/To Do use `/me`; personal files are under `boards/<person>/`, created on first write with that person's token. Shared field reports, photos and tool sources are readable; shared writes, Tom's mailbox/lists, assistant files and other people's folders remain refused. Lucas uses Tasks; other team lists use their configured name if found, then Microsoft's default. The list picker persists to the person's settings file.

Refresh chats now writes a PC request, never fires a Claude task. `tools/chat_export24.py` reads both owner seats using their own Windows Credential Manager sessions, includes full last-message exchanges and preserves last-good data on expiry. Both writers use ctypes `CredWriteW` with UTF-8 bytes. Existing credentials are retained by default; renew intentionally with `save-claude-session24.ps1 -Seat <email> -Replace`; do not store cookies in git, logs or task arguments. `tools/pc24.py` extends the existing Parking Ingest task with GET-only report/idea imports and a bonus-free operating wrap-up projection for teammates. Chat expiry is shown plainly; team Work is unavailable until a per-person exporter is connected.

`npm test` includes per-profile exact-tab and guard tests. `npm run test:r24-browser` requires Playwright and the private synced test data on Tom's PC. These software checks are separate from real installed-app sign-in acceptance. See `REPORT-24.md` for evidence and remaining blockers. This candidate must be reviewed before merge.


ORG-059 local checks: `npm test` runs the dependency-free board guards. `npm run dev` serves the static app on http://127.0.0.1:8765 (Python 3 required). Use the deployed registered redirect URI for Microsoft sign-in.

Work and Personal merge `chats.json` with nondeleted inbox results carrying a valid `newChat` UUID, using `title`, `project` (or `proj`), and `doneAt` (or `finishedAt`). UUIDs are unique; names are not identifiers. Idle Work/Personal views check inbox results every 15 seconds without starting Claude.

Historical behavior before v57: Work's Refresh chats control used the desktop board's signed-in `Claude Code Remote.fire_trigger` connector for `trig_017XtbvGC8xWuFnj38jSLu8v`. It reserves a 10-minute browser cooldown before firing once, then checks `chats-meta.json.updated` every 30 seconds for at most six minutes. Reopening the page preserves cooldown. Standalone Pages has no Claude connector and explicitly directs users to the desktop board. No routine secret is embedded in browser code. `python tools/deploy-chats059.py` updates the existing shared SharePoint `ui.txt` add-on for every copy loading it, with a private backup under C:/OmniAgent/gate-backups.

Installable home-screen app (PWA) for Tom's Command Center. Plain HTML/JS, no server, no build step.
Every read uses the signed-in person's own Microsoft 365 login (Microsoft Graph, delegated).

## Sign-in recovery (v53)

Failed Microsoft returns display their error and a retry button. Expired sessions offer **Sign in again**; background reads and network failures never start automatic sign-in redirects. If a previous interaction is stuck, an explicit retry clears this application's Microsoft sign-in cache. App data and board profiles are retained. Directory, `index.html`, and legacy `next/` entries use the registered directory return URL.

`npm test` includes authentication regression checks. With Playwright available, `node tools/test-auth-browser.cjs` verifies desktop/mobile callback errors, explicit recovery, and startup with the bundled Microsoft library. Real account completion still requires the user's interactive Microsoft sign-in.

## Tabs (v8, 11/29/26: same tabs, cards and buttons as the desktop Command Center)
| Tab | Sub-tabs |
|---|---|
| Command | Today, Email (reply queue: Claude's drafts, Reply / Reply all, File, Delete, To Do), Work + next steps, Claude incidents, To Do, Mgmt To Do, Ask Claude (queue), Timecard Exceptions, Systems Review, Inbox, Drafts, Dashboards, Seats |
| Wrap-Up | My week, each person's action list (Done / new date / reassign), every wrap-up section, full wrap-up |
| Construction | Needs you, KPIs, Job KPI reports, Job Board, Service, Review, Permits, Inspections, Lead Times, Field Reports, Daily Check-Ins, Thursday Reports, Permit Desk |
| Sales | Needs you, Pending, Submitted (Sold / Lost / follow-up), Follow-ups, CRM queue, On hold, Open jobs, Filing log, Tools, Bid Board |
| Finance | Needs you, Cash, Cashflow, A/R, A/P, P&L, 2027 Plan, Scorecard, Payment mix, QBO change log, Tool Accounts |
| Marketing | Needs you, Content queue (approve / edit / ask for changes), Site health, Leads, Review emails, Ideas, Systems, How We Stand Out, Uniforms |

Data is the same store the desktop board uses: SharePoint `Claude outputs/boards/<key>/<file>.json`, the Claude queue `boards/cc/inbox.json`,
drop-to-bottom list `boards/cc/sunk.json`, plus the signed-in person's own Outlook, To Do and calendar. No QuickBooks connector on a phone:
Cash, A/R and A/P come from the 5 AM QuickBooks report emails.

## Files
- `app.js` core, sign-in, Graph, router, original views. `app2.js` shared helpers + Command. `app3.js` Wrap-Up + Construction. `app4.js` Sales, Finance, Marketing, badges, start-up.
- One tap handler: a button with `data-x="name"` runs `X.name(dataset, button, card)`.

## Setup (once)
1. Host this folder on HTTPS (GitHub Pages or any static host).
2. Microsoft Entra > App registrations > New: "Omni Command Center", single tenant, platform **Single-page application**, redirect URI = the app URL. Delegated Graph permissions: User.Read, Mail.Read, Calendars.Read, Tasks.ReadWrite, Files.Read.All, Sites.Read.All. Grant admin consent.
3. Put the Application (client) ID in `config.js` (or paste it on the app's setup screen).
4. iPhone: open the URL in Safari > Share > Add to Home Screen.

## Change things
- Paths, mail senders, links: `config.js`.
- Views: `app.js`, one `V.<tab>_<sub>` function per screen (in `app.js` to `app4.js`). Bump `?v=` in `index.html` and `SHELL` + file list in `sw.js` after edits.
- Test locally: `python3 -m http.server` in this folder, open `/?demo` (needs the git-ignored `mock.js` + `mock-data/`).


## Construction and Service Lead Times

Construction and Service use the same SharePoint boards/leadtime/items.json and alerts.json, filtered by board. They share rendering, date math, and editing rules with the desktop add-on. The phone uses the signed-in user's existing SharePoint write permission. Each edit checks the current version and confirms the saved row by reading it back. Email links select and highlight the row after sign-in. Service links include the board parameter.

Business days are Monday through Friday. A requested item needs both a needed-by date and lead days to compute its order-by date. Edits to Order by set a manual override. Use the row's calculated-date button to restore automatic calculation.

lib/leadtime.js is the shared module. lib/leadtime-desktop.js connects it to the desktop Command Center. To rebuild the desktop add-on on Tom's PC, concatenate the two files in that order into the synced boards/cc/code/addons/leadtime.txt. Keep followups.txt as the existing loader. Tom's PC runner is C:\OmniAgent\leadtime\leadtime.py.

## Shared Command Center visuals and Outlook signature

The desktop Tools and UI add-ons apply the shared presentation. The phone uses round6.css, lib/presentation.js, and lib/freshness.js, mirrored from boards/cc/code/design in SharePoint. Screens report the source timestamp and age where available. The Tools catalog lives in SharePoint at boards/cc/tools/catalog.json. lib/tool-catalog.js is the phone’s offline copy.

The signed-in Tom account checks the latest Sent Items message via delegated Microsoft Graph. Only the signature div is cached in SharePoint at boards/cc/sig.json. The exact approved HTML fallback is boards/cc/SIG-BLOCK.html and stays in SharePoint. Tom’s PC also refreshes the cache from Outlook at 5:30 AM via the Omni CC signature refresh scheduled task. The phone, desktop Review Emails view and the Bid Board follow-up worker use the same signature extractor.

The public review landing page lives at review/. The GitHub Pages production route publishes from main.


## Installed desktop app

Open the production Pages URL in Chrome and install **Omni Command Center** from the address bar or Chrome menu. The app uses the same Microsoft sign-in and preserves the same sections on mobile and desktop. At 1101px and above it opens in a wide layout. The install cache contains the current static shell.

The **Queue it** button writes `boards/cc/inbox.json` using the signed-in user's SharePoint access. The PC task **Omni CC queue watch** runs `C:\OmniAgent\cc-queue-wake\cc_queue_watch.py --once` every two minutes. It uses the signed-in Claude Code CLI account, holds a lock through each run, and times out after twenty minutes. The old cloud task stays as backup. No routine API token is required. `--check` is read-only.

[Round 9 screenshots](review/round9/README.md)

## Artifact parity review

The comparison and open gaps are in [the parity matrix](docs/parity-1206.md). Round 17 loads every tool from current private SharePoint `boards/cc/tools/<folder>/` sources on each open. Proposal uses `boards/cc/apptools/round11/proposal.html`. The native host preserves calculator source and config load order; only host layout and transport change. Real screenshots and the local demo adapter are ignored by Git. See [capture instructions](docs/parity-1206/README.md).

Round 11 PC watch uses `tools/cc_queue_watch.py` (installed under `C:\OmniAgent\cc-queue-wake`) every two minutes. It invokes the signed-in Claude Code CLI account (engineering@ is accepted), with Sonnet and acceptEdits, from C:\OmniAgent. A file lock and a 20-minute process timeout prevent overlapping runs. No routine API token or runner.json is used. Run `claude` once in PowerShell and sign in, then exit. The watcher leaves requests unclaimed when Claude Code is logged out. `--check` only inspects the shared queue. Current phone requests still use boards/cc/inbox.json; the watcher also checks collections in boards/cc/queue.

## Round 11 real-file acceptance harness

This is a static GitHub Pages app; there is no package.json or npm dev/test script. For a normal local server use `py -m http.server 8080`. Syntax checks plus the tests below are the applicable checks.

On Tom's PC, install Playwright for Node in the parent workspace and extract the private artifact export to `%TEMP%/omni-parity-1206/artifact-8ef19b64`. `node tools/parity-local.cjs` serves both surfaces, reads the synced SharePoint files at their original paths, writes only TEMP overlays, blocks remote mutations/popups, and captures 390/1440 screenshots. Private results go to `Claude outputs/cc-fixes-1204/shots-11`. A private `mail-private.json` in that folder is optional; it contains password-free Outlook exports, never credentials, and must never be copied into Git. Missing exports produce explicit unavailable-mail messages.

Independent action comparisons: `node tools/parity-contracts.cjs`, `node tools/parity-content.cjs`, `node tools/parity-lists.cjs`, `node tools/parity-pipe.cjs`, `node tools/parity-photo.cjs`, `node tools/parity-proposal.cjs`, `node tools/parity-tools.cjs`, `node tools/parity-mail.cjs`, and `node tools/parity-jobboard.cjs`. These do not send mail or publish content. The harness snapshot is bounded: it does not prove actual external delivery or replace the signed-in report-attachment check.

Run the source-only guards with `node tools/test-badge-inventory.cjs`, `node tools/test-ccv-host.cjs`, `node tools/test-parity-inventory.cjs`, `node tools/test-shell.cjs`, `py tools/test_queue_watch.py`, and `py tools/contentpush/test_meta_wait.py`.

## SPEND-01 - Spend Watch (2026-12-07)
Tom-only Construction Spend Watch and Purchasing recommendations read private boards/spend feeds. Decisions persist without removing evidence; 14-day snoozes expire. Ask buyer queues an Outlook draft, never a send. The PC job uses a read-only BuildOps pull, QBO emailed CSV, AP PDFs and common/mailgraph; no external accounting writes. Run `node tools/test-spend.cjs`; existing source guards still apply. Private data and screenshots remain outside Git.

## Round 12

Build v39 adds per-view freshness details and active refresh, a shared photo lightbox, manual Lead Times completion/cancellation, Service Job Reports, confirmed follow-up outcomes, live Outlook On Hold/Might Bid checks, and one shared Content Queue waiting filter. Round 12 comparison captures are stored outside Git in Claude outputs/cc-fixes-1204/shots-12.


## SPEND-R2 ? precision and history (2026-12-08)
Spend Watch uses current, per-rule history, and doubtful-invoice groups from the same private feed. Bulk history review stores one history-ok decision per actual flag key. Confirmed overhead exempts all four purchase-control rules while storage reviews remain visible. Recommendation headlines show both trip scenarios and first-year/later-year net ownership savings. Run `node tools/test-spend.cjs`; `node tools/spend-local.cjs` uses real private feeds with TEMP-only decisions and drafts. Private round-2 screenshots stay in spendwatch-send/shots-round2.

ORG-059 gatekeeper installation, sources, schedules, auth requirements, and recovery are documented in [tools/gate/README.md](tools/gate/README.md). Run `powershell -NoProfile -File tools/gate/install.ps1` on Tom's PC. Missing task IDs/auth/source mappings block firing. `npm test` includes the Windows Python gate tests. Optional isolated desktop browser fixture: `node tools/test-chats-browser.cjs` (uses the existing Playwright installation; set PLAYWRIGHT_NODE_PATH on another machine). See REPORT-1208.md for actual acceptance limits.


ORG-059 Round 2 supersedes the earlier gate firing plan: six **work-file-only** gates publish `Claude outputs/gate/<check>.json` ten minutes before the verified Claude task starts. No tokens or fire bridge are used. SOP/Proposal retired; existing queue watcher untouched. Reinstall with `powershell -NoProfile -File tools/gate/install.ps1`. See [current gate runbook](tools/gate/README.md) and REPORT-1208.md Round 2 for schedules, Claude first-step text and the Closeout blocker.

## SPEND-R2C - department views (2026-12-08)
Construction and Service each have Tom-only Spend Watch Flags and Purchasing recommendations, independent badges, and a collapsed shared Unassigned group. The PO job/project wins over buyer defaults; no-PO items use people-roles department data. Both views share decisions and the Amazon recommendation. Storage is excluded. Data files stay private. Run `node tools/spend-departments-local.cjs` with the existing local Playwright module path for read-only real-data rendering and TEMP-only shared-decision tests at 390/1440 plus the artifact. Version v43; the legacy artifact Service section is registered in its top navigation when absent.

## SPEND-R2D (2026-12-08)
Spend Watch honors the original parent decision key on department-split aggregate cards, and shows unresolved-department recommendations in a collapsed group on both tabs. The backend assigns departments from exact BuildOps job/project evidence, not people defaults. Tabs, Tom-only access and draft-only actions are unchanged. The private-data harness also verifies aggregate actions write the existing parent key. Shell v45; existing runtime FILES covers the modified scripts. Tests: npm test; node tools/spend-departments-local.cjs with the local Playwright module path. Private captures: spendwatch-send/shots-round2d.


Needs review acceptance: `node tools/test-leadtime-needs.cjs`; on Tom's PC, `node tools/leadtime-needs-local.cjs` reads real Lead Times JSON and writes only a TEMP overlay. Private shots go to leadtime-send/shots-finish. No customer data belongs in Git.

## ORG-049 finish roll-up (2026-12-08)
PR13 rebased onto current main; Needs confirmation, dismissal, exact numbered-job correction and provenance coexist with existing manual complete/cancel controls. npm test now includes the Needs review model. Cache v46. The private PC scanner uses100 sources per nightly batch; Rev H/H2 mail/vendor/non-billable rules and Tom-only recipients are preserved. Private acceptance: leadtime-send/shots-finish-1208.


Round 17 (v49): `node tools/parity-round17.cjs` compares current-source framed/native defaults and saved runs at 390/1440; `node tools/board-round17.cjs` checks real board routes, scrolling, runtime refresh and run audit writes. Set `CC_PARITY_OUTPUT=cc-fixes-1204/shots-17`. `parity-tools` and `parity-native-tools` use the same comprehensive gate. Screenshots and real data stay in synced SharePoint or TEMP.

`tools/service-jobs-index.py` uses the existing GET-only `C:/OmniAgent/common/bo.py` helper. Install with `tools/install-service-jobs-index.ps1`; the PC task runs at 6:10 AM. It exports the job index and visit report links, never photo copies. Report ownership uses exact job identifiers and the scorecard's department/maintenance classification. Ambiguous identities stay unmatched. `tools/shared-tools-17.patch` records the shared team-board loader change; `lib/native-tools.js` is its host source.


## Round 21 candidate

Candidate details, limits and acceptance are in REPORT-21.md; source-based view inventory is REGRESSIONS-21.md. The same app selects four team configurations by verified Microsoft identity (optional ?person= entry link); no artifact kit copies. Add-on C dispatch, metrics and Time Cards read three projections from the existing PC exports. Canonical PC sources live in omni-builds/tools/pc21. Generate private previews there before running tools/audit-routes21.cjs; that manual audit reads C:/OmniAgent/round21-proof/views for these feeds. `npm test` includes the model, identity and Finance guards; browser checks require Playwright via NODE_PATH pointing to the isolated round21-builds/node_modules.

No production rollout, new Claude schedule or task retirement is represented by the candidate tests. Missing bid skills, BuildOps source verification and remaining load-calc Phase 1 work are explicit in the report and handover.
# Round 22 restore (v55)

`round22-restore` starts at `cf6876c` (Round 21 v54, including login recovery #28).
The v49 sidebar, compact safe-area phone header and scrollable icon/label bottom
bar are restored. Source timestamps and writer names appear in the view.
Owner navigation follows the registered routes, rather than a saved tab whitelist.

Tom's two seats share one board. The signed-in identity remains the author of
actions. For an owner profile, `boardOf` selects the board data identity and
`mailbox` selects the shared mailbox/calendar. Engineering's current profile has
`boardOf` and `mailbox` set to `tcm@omnimechusa.com`, with `todoList` set to
`Tom Current To Do`. Missing owner profiles fall back to that board, so either
owner can recover access. Existing profiles take precedence over fallbacks.

To assign engineering@ to a future engineer, edit only
`boards/people/engineering@omnimechusa.com.json` in SharePoint: set `boardOf` to
`engineering@omnimechusa.com`, `mailbox` to `self`, `todoList` to the engineer's
list, and `role` to the intended non-owner role. The selected role supplies the
restricted tab/finance/department preset when engineering owns its own board.
Non-owner guards then apply, including own mailbox/To Do and the normal finance
restrictions. No code change is needed. Do not delete that profile during
the handover: a missing profile intentionally activates the owner recovery default.
Lucas, Josh, Jack and Tim retain their R21 profiles, guards and paths.

Engineering mail/calendar calls use `/users/tcm@omnimechusa.com/…` and delegated
`Mail.ReadWrite.Shared` / `Calendars.Read.Shared`. A mailbox 403 shows the Exchange
FullAccess and calendar Reviewer commands. The app never runs them and continues
to refuse sending endpoints. Engineering's direct drafts target Tom's Drafts.
Tom's R19 draft-queue path remains in place.

To Do has no delegated cross-user API. Engineering reads `boards/cc/todo-mirror.json`
and submits the existing `add`, `update`, `complete` JSON schema under
`assistant/todo-actions/`; tcm keeps live Graph reads and writes. The existing
nightly PC job publishes the mirror from the 30-minute Power Automate snapshot.
The mirror preserves the snapshot's `asOf`, and displays its age. For a backup-seat
move, the existing flow first adds the Waiting task; after the mirror confirms the
new item, click Move again to queue completion of the retained original. The old
task retains details/checklists/links in completed history. The existing flow only
supports title and due date on creation, so those details are not copied to the new
Waiting task by the backup transport. Tom's direct move retains its full R18 copy.

Run `npm test`. With Playwright available, run `npm run test:r22-browser` for owner,
team-isolation, backup 403, To Do transport and layout tests. The read-only live
audit is `npm run audit:r22-live`; it needs the detached `4eaa82f` checkout and the
local read-only mailbox broker described in REPORT-22. It writes private screenshots
and field-level evidence under SharePoint `Claude outputs/cc-fixes-1204/shots-22/`.
Adapter tests are not evidence of interactive Microsoft sign-in or an installed app.


Round 23 v56: shared mailbox scopes are requested only for backup-seat mailbox/calendar access; consent redirects once per scope set/session. Backup To Do reads assistant/todo-snapshot.json. Ideas is a main tab. Command > Systems > Feeds reports source timestamps and writer receipts. See REPORT-23.md for acceptance limits and PC changes.


Round 23 v56: shared mailbox scopes are requested only for backup-seat mailbox/calendar access; consent redirects once per scope set/session. Backup To Do reads assistant/todo-snapshot.json. Ideas is a main tab. Command > Systems > Feeds reports source timestamps and writer receipts. See REPORT-23.md for acceptance limits and PC changes.

R24 add-ons: desktop navigation has a remembered collapse toggle (optional storage). Team operating To Do changes use only `boards/construction/todo-state.json` or `boards/service/todo-state.json`, with status/date/assignee validation, actor attribution, ETag conflict handling and read-back. These overlays survive feed refreshes; they do not write BuildOps or the original SharePoint task list. Other shared writes remain denied.


R26 team completion policy: personal Email, To Do and Calendar read live from Graph on open/focus/refresh; no per-person feed writer or schedule is required. Construction/Service Review presents operating records only. Tools > Dashboards filters links through the same profile boundary as navigation. Bonus and private owner finance remain refused. Shared tool paths are never rewritten into personal folders. Optional own-file writes request Files.ReadWrite silently; team tokens never request broad all-files write consent. Operating changes are immutable requests in boards/<person>/ops-requests, applied by the existing Parking Ingest PC hook with actor validation and read-back receipts; queued is not a claim of completion. Unattended host launch and real team delegated acceptance remain report blockers.

The PC dayplan parser reads the bottom JOB LIST in SharePoint gate/procedures/shift-rules.txt for job names, days, shift and order. A provisional next-day plan is linked from tonight's current plan, retaining actual generation time and unchecked future gates. Project runbooks are copied read-only into gate/project-docs by the existing plan host; no project writes or additional Claude runs are part of that publisher. Procedure source files in tools/pc26/procedures contain additions only; preserve existing SharePoint rules when deploying them.


## R27 personal state and operating changes

Team settings and saved tool files live in each signed-in person's own OneDrive at `Apps/Omni Command Center/<email>/`, using `Files.ReadWrite`. Tool lists combine their new files with readable legacy saves. Only a separate `Requests` subfolder is shared read-only with Tom, without an invitation email; personal settings, mail and To Do are not shared. Company actions remain pending until the existing PC projector or the open owner board applies and reads back an attributed receipt. Local fallback is limited to settings, in try/catch.

Owner shared-file changes request `Files.ReadWrite.All`. The existing foreground Send control is retained with two trusted clicks; all background/draft controls remain draft-only. No `Mail.Send` scope is requested. A refused send leaves the Outlook draft and an explanation, with no new consent loop or retry. See [REPORT-27.md](REPORT-27.md) for the exact per-profile scope list, source/consent blockers, tests and unmerged acceptance gates. R26 layout and guard requirements remain in [REQUIREMENTS-26.md](REQUIREMENTS-26.md), with the new carry-forward check in [REQUIREMENTS-27.md](REQUIREMENTS-27.md).
