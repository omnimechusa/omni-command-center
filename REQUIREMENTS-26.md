# Requirements 26 - v60 acceptance matrix

Source precedence: Tom later > earlier; Tom > Claude; Round 26 > older round prompts. Both source transcripts were indexed before edits; hashes/counts are in [source-inventory.json](docs/evidence-26/source-inventory.json). The first-deliverable 2057-clause table is preserved in authenticated SharePoint at cc-fixes-1204/REQUIREMENTS-26-source-inventory.md. It contains private conversation material and is not published in this public repository.

**85 PASS / 36 FAIL across 121 explicit acceptance rows. FAIL includes blocked or unverified requirements; it does not always mean absent code.** These are not claimed to exhaust every uncanceled historical request: G4 remains FAIL. A rendered route alone is never evidence that every action or source is correct.

All digest/add-on rows below are dated **2026-12-15**. H rows capture additional historical requests from the private transcripts; exact original dates remain in that clause inventory. Wording is shortened, not a verbatim transcript.

| ID | Date | Tom's words in short | v60 home | PASS/FAIL | Test / screenshot / limitation |
| --- | --- | --- | --- | --- | --- |
| A1 | 2026-12-15 | Saved sub-tab not in current list is dropped | All navigation / app18 + app25 | PASS | Nine saved-version browser migrations; invalid owner Command feeds remains Today |
| A2 | 2026-12-15 | Clicking a sidebar tab never leaves that tab | All registered routes | PASS | 278 route captures; owner alias/registered-route tests |
| A3 | 2026-12-15 | Admin opens only from the gear | Owner gear > Admin | PASS | Owner and four-team visible-route walks; owner Admin separately captured |
| A4 | 2026-12-15 | Reset route subs and old list/drawer preferences once | lib/storage23.js schema 60 | PASS | v50-v58 migration tests and actual browser reloads |
| A5 | 2026-12-15 | Every future layout change bumps schema | README / storage23.js | PASS | Documented version 60 contract |
| B1 | 2026-12-15 | Main content opens by default | All main/sub pages | PASS | 278 initial-state captures; primary details assertions |
| B2 | 2026-12-15 | Only drafts, settled, history, archive, CRM, filing, reference start closed | layout21 / app24 folds | PASS | Secondary classification tests and route inspection |
| B3 | 2026-12-15 | Single-section Field Reports and Bonus have no collapse arrow | Field Reports / Bonus | PASS | Browser captures and single-page presentation code |
| B4 | 2026-12-15 | Finished and answered cards become a whole-card Done group | Work/Personal; other list families | FAIL | Chat behavior implemented; not uniformly proven for every other list family |
| B5 | 2026-12-15 | Use To Do, never Actions | Visible navigation and wrap-up action lists | PASS | WTITLE and current nav labels; generic action controls retain their verb |
| B6 | 2026-12-15 | Newest good refresh in small top bar | app24 freshness24 | PASS | Monotonic successful fetch time per seat; cached/native route retains it; sidebar browser checks |
| B7 | 2026-12-15 | Every actionable sub-tab has a bubble, summed to Today | Badge authority and Today | FAIL | Unknown/raw counts suppressed and major action counts implemented; exhaustive every-sub-tab action parity remains unproven |
| B8 | 2026-12-15 | Brighter cards, white inputs, green blocks and oval subs, blue refresh | round24.css and retained R22 shell | PASS | 1440/390 route captures and 36 zoom/rail cases |
| B9 | 2026-12-15 | Larger desktop sidebar labels and icons | round24.css | PASS | 17px labels / 25px icons; desktop layout proof |
| B10 | 2026-12-15 | 3-24 full lion logo, OMNI MECHANICAL and faint watermark | Header brand lockup / existing watermark | PASS | Full lockup asset, desktop/phone captures |
| B11 | 2026-12-15 | Phone header, bottom icon bar and same pages | Responsive shell | PASS | 390 route sweep; 1440 parity |
| B12 | 2026-12-15 | Pull down to refresh | Existing phone shell | PASS | 390px owner/team touch sequence clears route reads, renders once, stops spinner and ignores horizontal swipe. Physical installed-phone session is not claimed. |
| B13 | 2026-12-15 | Photos open in one viewer with arrows/swipe | lib/lightbox.js / Field photo loader | PASS | Browser arrow/swipe/Escape test; zero additional windows; synthetic PNG transport fixture |
| B14 | 2026-12-15 | Typing in any box survives refresh | lib/compose26.js | PASS | Stable message-ID and seat/route keys, page reload, native Shadow scope, quota and sensitive-field tests |
| B15 | 2026-12-15 | Show current Claude seat; account switch in two clicks | Header account menu / chat cards | PASS | Source seat labels and retained R23 account menu; screenshots are software sessions |
| B16 | 2026-12-15 | Stale source, date and reason; no invented values | Per-source cards / Admin feeds | FAIL | Chat seat dates preserved; stale feeds retained; some legacy aggregate/quote presentation still needs semantic source review |
| C01 | 2026-12-15 | Owner Command has exactly seven named pages | Command Today/Email/Work/Personal/To Do/Mgmt To Do/Incidents | PASS | Owner route inventory |
| C02 | 2026-12-15 | No Queue, Ask Claude, Wrap-Up or Admin pages in Command | Command / side panel / gear | PASS | Owner navigation and saved-route tests |
| C03 | 2026-12-15 | Today is colored dashboard boxes with top four and inside scroll | Command > Today | PASS | 1440/390 capture; bounded box CSS |
| C04 | 2026-12-15 | Today boxes appear in Tom's order | Command > Today | PASS | app24 Today builder; screenshots |
| C05 | 2026-12-15 | Followed calendar events last and faded | Today calendar | FAIL | Retained calendar logic; followed/optional edge case not verified against a real seat |
| C06 | 2026-12-15 | Bids mine/others; field today/tomorrow reason; lead count/top four | Today boxes | PASS | Today filters and grouped lead-alert rollup; source-date limits preserved |
| C07 | 2026-12-15 | Every Today item opens its exact item and old items clear | Today/deep links | FAIL | Routes render; exhaustive exact-item clicking/automatic expiry not proven for every box |
| C08 | 2026-12-15 | Email counts today/yesterday and 7/30-day weekday averages | Today email statistics | PASS | Real GET-only 47-day count history; Pacific/DST tests |
| C09 | 2026-12-15 | Email is whole Inbox, no grouping, day newest and within-day oldest | Command > Email | PASS | Full paginated PC Inbox input; 51-message real owner GET proof; flat card/date ordering |
| C10 | 2026-12-15 | Full email body and earlier chain collapsed at bottom | Email cards | PASS | Rendered body and prior-chain details; owner capture |
| C11 | 2026-12-15 | Reply already filled in Tom's voice, full signature/options | Email cards / replyq / sig | PASS | Real GET 03:55Z: 40 current threads, 29 filled suggestions and 11 explicit no-reply decisions. Existing drafts preserved; actual voice profile reviewed; signature/options and readable fill-in browser proof at 1440/390. Zero mail writes; recurring shift publication remains E3 FAIL. |
| C12 | 2026-12-15 | Fill-in and IDK use no brackets, add To Do | Email reply helper | FAIL | Existing helper retained; complete live missing-fact/To Do persistence test not performed |
| C13 | 2026-12-15 | Send only when Tom clicks; Reply all primary | Foreground Send modal / lib/user-send26.js | PASS | Three intercepted account mocks; scripted clicks blocked; no boot Send scope, no automatic retry |
| C14 | 2026-12-15 | Send acceptance and mailbox permissions work live | Email / Graph | FAIL | No real mail sent under R26 no-sends rule; Mail.Send/Shared send grants not asserted |
| C15 | 2026-12-15 | Drop, predicted File with sticky search, Delete confirmation | Email card controls | PASS | Existing controls retained; subject/thread/drafter/learner priority and input identity tests |
| C16 | 2026-12-15 | Drafts button, last two weeks, full message/signature/attachments | Email > Drafts button | PASS | Owner GET export has six recent drafts; retained renderer; no Drafts main/sub tab |
| C17 | 2026-12-15 | Real reply backlog, never imply full draft coverage | Email writer receipt and details | PASS | replymeta.docs.status: 25/143 checked, six drafted, incomplete; remaining prose shown |
| C18 | 2026-12-15 | Work/Personal full bubbles, grouped by project | Command > Work/Personal | PASS | Real tcm export, retained ENG rows, full-text renderer and captures |
| C19 | 2026-12-15 | Reply newest chat in its own project; one card per thing across seats | Chat queue / uniqueChats | FAIL | Exact normalized project/title deduplication passes; renamed handoff topics have no proven cross-seat identity mapping |
| C20 | 2026-12-15 | Answered chats move down; archive and Done groups | Work/Personal | PASS | Moving-to-next-step and whole-card secondary groups |
| C21 | 2026-12-15 | Right panel New chat/project, Queue and Ask Claude | Work/Personal right panel | PASS | Visible panel asserted at both widths; mobile flows below content |
| C22 | 2026-12-15 | Both Claude seats export current full messages | PC chat exporter | FAIL | tcm 46 current conversations; engineering 403, 45 last-good rows retained with source date |
| C23 | 2026-12-15 | To Do only Tom Current To Do, urgent first, Waiting right | Command > To Do | PASS | Owner list selector removed; duplicate upcoming add input removed; Waiting drawer retained |
| C24 | 2026-12-15 | Live owner To Do writes persist | Command > To Do | FAIL | PC proof registration's To Do GET is 403; app real sign-in/write not exercised; separate team overlay persistence passes |
| C25 | 2026-12-15 | Mgmt To Do assignee sort buttons | Command > Mgmt To Do | PASS | Assignee chips in both-width captures |
| C26 | 2026-12-15 | Incidents merge problems needing Tom with clear actions | Command > Incidents | PASS | Engineering session incident has broke/impact/tried plus repair/not-now/source controls; empty state implemented |
| C27 | 2026-12-15 | Incidents approve fix reaches Claude conversation | Queue / PC watcher | FAIL | Request context/routing implemented; background task launcher is not executing, delivery not proven |
| C28 | 2026-12-15 | Ideas Business/Personal, parked left, ideas right, newest/project picker | Ideas main tab | PASS | Retained R23/R24 layout and project picker; no badge |
| C29 | 2026-12-15 | Ideas ingest parking doc, To Do, notes, email, texts | Existing Omni Parking Ingest | FAIL | Existing source adapters retained; current manual run reports two readable sources, not proof of all five source families |
| C30 | 2026-12-15 | Construction exact twelve pages | Construction owner navigation | PASS | 276-route inventory; legacy Reports access preserved inside Time Cards |
| C31 | 2026-12-15 | This week dispatch above wrap-up planning and full wrap link | Construction > This week | PASS | Dispatch matrix restored above existing planning sections |
| C32 | 2026-12-15 | Construction To Do Tom/Josh/Lucas/Crew filters | Construction > To Do | PASS | Shared operating projection and visible person chips |
| C33 | 2026-12-15 | KPIs cards/table and full report/job boards in app | Construction > KPIs | PASS | Inline native report and current list routes render; source itself is old as noted below |
| C34 | 2026-12-15 | Field yesterday open, five previous/job, recent ten-day history | Construction > Field Reports | PASS | Current/previous/archive partition; crew/media index refreshed: 111 job-days, 669 photos, 513 thumbs |
| C35 | 2026-12-15 | Every Lead Times status/date/push button saves and reloads | Construction/Service > Lead Times | FAIL | Controls and state paths preserved; real tcm writes/readback not performed |
| C36 | 2026-12-15 | Lead Times grouped by job, settled nested deeper | Construction/Service > Lead Times | PASS | Orphan summary tables removed; job/secondary groups retained |
| C37 | 2026-12-15 | Time Cards latest and last ten/person, original/edit/schedule/visit/Excel | Construction/Service > Time Cards | PASS | Actual Dispatch/Labor projection plus saved Thursday/exception Excel reports retained inline; no synthetic original-punch claim |
| C38 | 2026-12-15 | Spend Watch flags left, recommendations right | Construction/Service > Spend Watch | PASS | Split view and existing numeric/source gates retained; fresh manual Spend run |
| C39 | 2026-12-15 | Service exact owner pages, enlarged today/week grid | Service owner navigation / Dispatch | PASS | Owner route inventory and screenshots |
| C40 | 2026-12-15 | Repairs left/maintenance right; Materials lead times/parts split | Service > Jobs / Materials | PASS | Split views; team scoring-derived empty-zero summary removed |
| C41 | 2026-12-15 | Quotes awaiting approval contain actual pending approvals only | Service > Quotes awaiting approval | PASS | Positive approval predicate shared by view/badge. NoReviewNeeded or sent-only is not pending; other source records preserved in closed Reference. Ten unit cases and actual-source owner/Lucas captures at both widths. |
| C42 | 2026-12-15 | Service Leads right panel | Service side drawer | PASS | Retained R18 drawer visible in captures |
| C43 | 2026-12-15 | Permits four pages, inspections soonest, portal Refresh | Permits | PASS | Date sorting and per-card refresh routes retained; live portal logins still needed |
| C44 | 2026-12-15 | Sales exact owner six pages, no Open jobs/Bid Board | Owner Sales | PASS | Owner route inventory; team existing granted Sales sub-tabs left under D's lock |
| C45 | 2026-12-15 | Sent by anyone removes Pending; Sold action | Sales > Pending | FAIL | R18 sent-proof logic and Sold retained; uncapped live cross-mailbox sent detection not proved |
| C46 | 2026-12-15 | Follow-ups all actions, reason to CRM, back to January | Sales > Follow-ups | FAIL | Existing controls preserved; live CRM outcome write intentionally not performed under no BuildOps writes |
| C47 | 2026-12-15 | Submitted CRM/Filing buttons; On hold current only/Not bidding | Sales > Submitted / On hold | PASS | Retained buttons and live-folder filter; empty On hold gives stated reason |
| C48 | 2026-12-15 | Finance full Scorecard/Payment Mix/Cash/Savings/ARAP/PL/plan | Finance all original/restored pages | FAIL | Real Checking and Savings account subtypes/balances now load via QBO Account GET and display separately; AR/AP/PL/full pages retained. Historical detailed 2027 target and period assumptions still being reconciled, so aggregate Finance acceptance remains unverified. |
| C49 | 2026-12-15 | Marketing seven pages, photos/count/site fixes/delay/Meta | Marketing | FAIL | All pages retained, Meta link and 52 missing trace mappings fixed; real end-to-end photo and all action acceptance incomplete |
| C50 | 2026-12-15 | Tools native/unified; remove Proposal/Catalog/Quote Request | Tools | PASS | Eleven active routes; retired catalog preserved but hidden; native numeric gate 18/18 |
| C51 | 2026-12-15 | Job QR typeahead, construction before service, no download approval | Tools > Job QR Codes | PASS | Actual shared QR source/job names: name/number filtering, Construction before Service, both tool-decoded PNG sizes download without approval. Synthetic code stays in isolated own-folder memory; no redirects or public codes changed. |
| C52 | 2026-12-15 | HR Uniforms and Tool accounts | Owner HR | PASS | Both routes render; team has Uniforms only |
| C53 | 2026-12-15 | Bonus owner two tabs, no outer collapse, exceptions persist | Bonus | FAIL | Owner-only tabs/source render and own team request schema/aggregation tested; live owner exception save not exercised |
| D1 | 2026-12-15 | Four team grants exactly 12/15 lock, Lucas Sales/Marketing extra | roles/teams/profiles and guards | PASS | All four exact top/sub/Today route walks; owner-only data refusals |
| D2 | 2026-12-15 | No Bonus/Ideas/Work/Spend/Admin visible to team | All team navigation and deep routes | PASS | Guard unit suite and four complete browser walks |
| D3 | 2026-12-15 | Own mail/To Do/calendar; shared Field/Tools/Portals | Team Command and operating data | PASS | Own-source guard tests; shared real sources; personal Graph rows explicitly synthetic |
| D4 | 2026-12-15 | Real Lucas token acceptance | Installed app | FAIL | No recorded Lucas token available; no real team sign-in claimed |
| D5 | 2026-12-15 | New board creates link/setup prompt, no Bonus setup instruction | Gear > Admin > Boards / templates | PASS | Existing setup builder reads ONBOARD-TEMPLATE; exact add-on wording added to both templates |
| D6 | 2026-12-15 | Construction/Service Done/date/assignment persists, actor Lucas | Shared operating To Do state | PASS | Browser overlay write/reload test attributed lucas; not a real SharePoint token write |
| E1 | 2026-12-15 | Every source refreshes logged off or exact block reported | Feed/task audit | FAIL | Manual writer successes do not prove background execution; scheduler stopped before process launch |
| E2 | 2026-12-15 | Reply drafts in all three shifts; preserve existing rules | gate/procedures/reply-drafts24.txt | PASS | Existing Morning/Midday/Evening job list already present; appended full-Inbox/resume/backlog procedure |
| E3 | 2026-12-15 | Reply drafts actually cover every Inbox thread | replyq/replymeta | FAIL | Latest real receipt incomplete, 25/143 checked; next existing Evening shift 19:00 PT |
| E4 | 2026-12-15 | Use PC where possible, no extra Claude run | Existing Parking Ingest hook and manual writers | PASS | GET-only reply input/counts/photos/reports/chat/exception modules; no new scheduled task/run |
| E5 | 2026-12-15 | At most one problem email/day; problem-only auto-file | common/job_notifications + narrow filing hook | PASS | Global reserved-attempt cap tests; safe self-notice classifier tests; zero selected/moved/sent in live check |
| E6 | 2026-12-15 | No sends, BuildOps/QBO writes, public publish or data deletes | Whole run | PASS | Only accounting/BuildOps reads; no mail sends; Job Board full writer deliberately not invoked because it uploads BuildOps PDFs |
| E7 | 2026-12-15 | No credential or Claude scheduled task changes | Whole run / add-on | PASS | Saved seats only read; no task definition changes; only existing reply procedure text appended |
| F1 | 2026-12-15 | Jobsite Phase 2 all tests pass, ready 26119 preview | Separate jobsite-1213 / REPORT-jobsite | FAIL | 18 PASS, two gate FAIL, nine BLOCKED; plugin 1.0.5 re-upload and private tests required |
| F2 | 2026-12-15 | Jobsite pages unpublished and agent disabled | Production/readback | PASS | 26119 published=false; task disabled; five /c/ destinations unchanged |
| F3 | 2026-12-15 | Native CDN flush and cached-correct redirect exit zero | Jobsite endpoint / redirect-agent probe | PASS | Authenticated flush and read-only installed-sticker probe pass |
| G1 | 2026-12-15 | npm test on Windows | C:/AI/round26 | PASS | Full chained suite exit 0, including new migration/compose/PC tests |
| G2 | 2026-12-15 | Owner/Lucas 1440/390 every main/sub screenshot and view | Private shots-26 | PASS | 276 captures including Admin; contact-sheet review, critical full-size checks; software sessions, not real MSAL |
| G3 | 2026-12-15 | Real installed app signed as tcm/engineering/Lucas | Tom's installed app | FAIL | Isolated Edge PWA update verified; authenticated installed-app acceptance not available through current UI tool |
| G4 | 2026-12-15 | Every historical request semantically audited, nothing missed | Private source inventory / this matrix | FAIL | All 447 Tom and 17 other human messages read in full; 1978 Tom clauses carry parent-review candidate dispositions. Independent clause acceptance/later-conflict adjudication for all 2057 clauses remains unfinished |
| G5 | 2026-12-15 | One PR, report, changes line, no merge | round26 / REPORT-26 | PASS | PR opened as draft because mandatory live gates remain; changes line included for Claude to file |
| X1 | 2026-12-15 | Dispatch detail include technicians, primary then extras | tools/dispatch19.py + board_views projection | PASS | Six dispatch/flow tests; four live detail reads, four assigned, zero unknown/failures; canonical names survive UI overlay |
| X2 | 2026-12-15 | Remove Bonus from setup prompts | ONBOARD-TEMPLATE / TEAM-SETUP-PROMPTS | PASS | Exact instruction: Bonus is not part of your board. Skip it and do not mention it. |
| X3 | 2026-12-15 | Repair stopped PC scheduler and prove next good task write | All 58 matched Omni tasks | FAIL | Password logon, scheduler service running, launch returns no instance; history disabled/access denied; no credential changes |
| X4 | 2026-12-15 | Engineering 403: give exact renewal clicks, do not fix credentials | REPORT-26 only Tom section | PASS | Both org/account GETs 403; exact engineering-only save-session command supplied |
| X5 | 2026-12-15 | Email real draft backlog from replymeta | Email writer receipt | PASS | Current real receipt: 40/40 checked, 29 drafted, 11 explicit no-reply, complete=true; source as-of retained, not an assertion about later mail |
| H1 | 2026-12-11T03:35 (source H374; Tom message 360) | Replace HeatWise with real native load calc | Tools > Omni Design Load | FAIL | Old visible route retired and bookmark routed to native calculator; standards/address-inference acceptance remains pending, explicitly labeled preview |
| H2 | 2026-11-21T17:12; 11/24T23:12; 12/11T03:35 | Real agency/address rebates search, not invented award values | Tools > Rebates Tracker | FAIL | Existing address/equipment/agency/utility filters and PC request path retained; current award eligibility not independently validated |


R26 add-ons 2 and 3 (2026-12-15), with live acceptance and runtime blockers retained:

| ID | Date | Tom's words in short | v60 home | PASS/FAIL | Test / screenshot / limitation |
| --- | --- | --- | --- | --- | --- |
| ADD6 | 2026-12-15 | 15-minute GET classifier, compact packets, no draft cap, real counts | Email / existing PC Parking Ingest / reply-drafts24 | FAIL | Manual Graph run: 324 received today, 1 auto-cleared today, 29 current suggested threads, 0 waiting; zero Graph writes. Dec14/15 replay recorded. Runtime cadence blocked by existing PC task launch failure. |
| ADD7 | 2026-12-15 | Nightly project runbooks in SharePoint, procedure reads those copies | gate/project-docs; permit-check, sop-sync, pe-drift | FAIL | 8 source files copied and local SHA/readback verified. Existing silent Files.Read.All token fails invalid_grant; no new consent attempted. Remote SharePoint landing and nightly logged-off launch remain unproved. |
| ADD8 | 2026-12-15 | Fresh plan for 12/16 without stale day rules | gate/dayplans/2026-12-16.json linked by current dayplan | FAIL | 14 Wednesday jobs are staged/read back at gate/dayplans/2026-12-16.json with real generation time and provisional gates. Root dayplan remains today to preserve tonight; the requested 12/16 active root and normal 05:25 activation are not proved. |
| ADD9a | 2026-12-15 | Never block own Graph mailbox because of saved route | profiles18 own-resource guard before route validation | PASS | 106 new all-four-profile boundary/scope checks; own /me and exact /users/self allowed on obsolete Admin route; Tom mailbox denied. |
| ADD9b | 2026-12-15 | Team scopes are personal Microsoft + read-only shared files | auth23 teamReadScopes/teamFileWrite | PASS | Path-specific Mail.ReadWrite, Tasks.ReadWrite, Calendars.Read, Files.Read.All or Sites.Read.All. Optional own-file write is narrow Files.ReadWrite, silent only; no broad write or admin redirect. Shared operating changes use own requests and a PC projector. |
| ADD9c | 2026-12-15 | Operating Review back for all teams; keep Metrics/Time Cards | Construction / Service > Review | PASS | 278 owner/Lucas page checks; four profiles grant both Review routes. Operating records only; Bonus fields stripped; completed jobs are reference history. |
| ADD9d | 2026-12-15 | Dashboards back in Tools, no owner finance for teams | Tools > Dashboards | PASS | Internal authorized dashboard links; team gets Scorecard/Payment Mix only. All four profiles retain tools grant. |
| ADD9e | 2026-12-15 | Shared tool paths; test every active tool for every team | profiles18 scoped path; tools native shell | PASS | 91 owner/team render cases; 12 active routes exercised for each of lucas/josh/jack/tim, 13 catalog entries inventoried. Retired tools remain retired under R26. |
| ADD9f | 2026-12-15 | Permits stale source/date/why | Permit cards / shared source-status26 | PASS | Journal confirms 12/15 05:54 permit-check failed reading cross-project runbooks. Small card-level status names writer and retained data; no team gate-folder access granted. |
| ADD9g | 2026-12-15 | Team mail/To Do/calendar load live on open and refresh | team-finish26 personal memory invalidation / Graph loaders | FAIL | Code uses Graph, no per-person feed/schedule, and simulated browser coverage passes. No recorded Lucas token or real installed Microsoft sign-in available; real Graph acceptance is unverified. |
| ADD9h | 2026-12-15 | No Bonus on any team board | roles / profiles / read guard / navigation | PASS | 376 guard assertions, four exact route/Today walks; no Bonus tab or bonus-data reads. Operating Review is separate from owner scoring. |
| ADD10 | 2026-12-15 | Dayplan derives jobs/days/order from bottom JOB LIST | shift_rules26 parser / existing PC dayplan writer | PASS | Wednesday exact ordered 4 morning + 5 midday + 5 evening. Includes daily permits/folder watch, midday/evening bid refresh; tests cover Thu pair, quarterly fifth and Sunday range. |

Additional uncanceled history found by full-message review (source IDs refer to the private 464-message inventory):

| ID | Date | Tom's words in short | v60 home | PASS/FAIL | Test / screenshot / limitation |
| --- | --- | --- | --- | --- | --- |
| H3 | 2026-11-23T02:14 | Department P&L periods, efficiency and specific 2027 sales/install assumptions | Finance > P&L / Plan | FAIL | Source H041: specific salesperson/Tom/Lucas targets, monthly installation ramp and department-transfer assumptions require explicit plan reconciliation; exact values remain in the private source. No QBO writes or invented plan values. |
| H4 | 2026-11-22 through 12/04 | Review requests: completed jobs/projects, no existing review, first three maintenance visits, generic company signature | Marketing > Review emails | FAIL | Source H035-H052/H171: later friendly voice wins; recipient eligibility, CTA/signature exclusions and operating delay require end-to-end writer acceptance. No request sent. |
| H5 | 2026-12-09 through 12/10 | Complete maintenance parts/cadence, purchases win, no-filter exceptions, future contracts | Service > Materials | FAIL | Source H328/H335/H337/H338. Real parts data exists: 27 agreements, 25 with items. Not falsely declared missing; complete source/cadence reconciliation not proved. |
| H6 | 2026-12-09T05:33 | Job/Visit reports retain previous reports with more history | Construction / Service > Job/Visit Reports | FAIL | Source H313. Current/previous report folds render; requested full history retention and 7-plus-30-more retrieval not independently verified. |
| H7 | 2026-12-15T03:05 | Collect CC bug reports without losing them | Command > Incidents / Email source | PASS | Source H419/H420 plus full Claude reply context: existing CC bug category/subject, not a new bug workflow. GET-only projection, exact matching and newest-thread tests; actual Inbox currently has zero matching reports, not invented entries. |
| H8 | 2026-11-21T05:07 | Identify what moves read USPS Informed Delivery messages | Email operations | FAIL | Source H001. Responsible rule/flow has not been verified; no mailbox rule or credential changed. |
| H9 | 2026-12-15 | Keep shared Service Job/Visit and Maintenance Reports for team grants | Service > Job/Visit Reports / Maintenance Reports | PASS | Four roles/profiles and live sync copies restored; owner/Lucas routes at both widths pass. Real reports render; photo transport and actual Microsoft sign-in remain separate failures. |
