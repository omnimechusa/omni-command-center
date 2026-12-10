# Command Center Round 18 · v50

Candidate: `round18`, based on `4eaa82f` (v49). Review only: no merge or website deployment. Customer records and screenshots stay in SharePoint, outside Git. Every rendered datum is numbered and fingerprinted in the private coverage evidence; calculator math and price sources remain unchanged.

| Item | Status | Result / evidence / cause |
|---|---|---|
| 0 Coverage gate first / last | DONE | `tools/coverage-18.cjs` captures the detached v49 build and newest wrapup.html against frozen private files; checks each old rendered datum, distinct wrap-up row and source link at its mapped home. Explicit replacements cover learned folder reasons, relocated catalog count and current report availability. Final counts and mapping table follow below. |
| 0 Artifact parity | DONE-WITH-REASON | Artifact 8ef19b64 Job Board: every rendered text field hashes identically in Construction, Service and Bonus at both widths (12 cases). Content: five exact record/action contracts, photo/copy preservation. Scorecard and Payment mix HTML/JS/CSS are unchanged from the existing artifact ports; the archive omits their support files, so the harness uses those ports. Coverage compares their rendered v49 data too. Fixed the Service mode race, lost grouped Lead Time controls/source labels, and missing published P&L “Every line” table. |
| 1 Main tabs / order | DONE | Command, Construction, Service, Permits, Sales, Finance, Marketing, Tools, HR, Bonus. Requested sub-tab order; legacy routes redirect. Construction's new Reports route is `reports18`, preserving old `construction/reports` links to job KPIs. |
| 1 Drawers / split views | DONE | Waiting, construction Leads and service Leads reflow the main column; state persists per drawer. Related Service and Spend Watch panels use desktop columns and mobile stacks. Browser assertions at 390/1440. |
| 2a Collapse lists | DONE | Visible summary arrows, persistent list state; Today starts open, other lists closed. |
| 2b Finished cards | DONE | Whole finished cards become one-line expandable rows; their bodies remain intact. Browser test checks the entire card. |
| 2c Source / as of | DONE | Source age/staleness and expandable source detail in the top bar; original timestamps retained. |
| 2d Active seat / switch | DONE | Current seat from active.json and signed-in identity; two-click owner switch writes/re-reads active.json. Historical conversation source seat remains identifiable. No seat switch was executed against live data. |
| 2e Needs you / Today homes | DONE | Rollups navigate to canonical homes; each department retains Needs you. Job Lead Times roll up once per job; maintenance joins Service's Today rollup. |
| 2f Today styling | DONE | Distinct section bands, accents and spacing; dark Kelly/neon green, bright refresh preserved. |
| 3a Today order | DONE | On my plate, Holding things up, Late, Today/Calendar, Tomorrow, Across the business; same-source action rollups and job-level Lead Times. |
| 3b Calendar | DONE | Organizer/required-attendee logic; following/optional events sort last at half opacity. Today and tomorrow use their actual Pacific dates. |
| 3c Email / Drafts | DONE | Own Inbox, full expandable bodies, earlier thread emails below; full recent drafts/signatures/attachment links, 14-day Drafts fold. Older drafts remain separately reachable to preserve old information. |
| 3d Replies not drafting | DONE-WITH-REASON | App reply action now creates and patches an Outlook draft and retains signature; sending endpoints are refused. Reply queue source stopped at 2026-12-08 05:24:51Z; local `Omni CC queue watch` is Disabled. PA `Assistant - Mail actions` (97ef36a9) and delegated drafter run history require Claude/Tom checks in CLAUDE-TODO-18; no external flow repair is claimed. |
| 3e Learned filing | DONE | GET-only 12-month training: 2,128 folders / 37,319 messages; sender/domain/subject map, reason and Personal football/fantasy override. `Omni Filing Learner` nightly 02:35, StartWhenAvailable. Existing guesses no longer override the learned model. |
| 3f Work / Personal | DONE-WITH-REASON | Both badges, new-chat project queue, two-line expandable human/assistant exchange, active seat. Merger preserves tuple columns 0–6 and appends exchange at 7. External exporter instructions must carry both messages; exact task trigger and installation steps in TODO. Non-owner Refresh chats queues only that person's task. |
| 3g Parking / Ideas | DONE | Business/Personal, Parked work/Ideas columns, newest first, SPDB cards, four instruction seeds, parked chats, phone .txt/.md ingest, New idea, desk-pending newchat actions. Source notes are retained. |
| 3h To Do / Waiting | DONE-WITH-REASON | Own actions only; separate Waiting drawer, first-open list creation if absent. Move retains details/due/checklists/resource links, verifies destination, then completes the retained source; no deletion. Retry test proves no duplicate. Existing cloud action writers need routing changes in TODO; no live To Do tasks were moved by testing. |
| 3i Incidents | DONE-WITH-REASON | Existing collector scanned only central logs, aborted PC evidence on mailbox failure, omitted Task Scheduler/flow export and capped at 20 KB. Repo collector scans OmniAgent recursively, scheduler results, watchdog/status and named flow failures, with cause/fix per incident and 200 KB cap. Install/export steps in TODO. |
| 3j Mgmt To Do | DONE | After incidents; All / assignee filters, original actions retained. |
| 3k Systems Review | DONE-WITH-REASON | Reads current content/findings.json and evidence/work logs. File updated 2026-12-09 16:49:40Z: two old unresolved findings are writer/card state, not an unread new file. `Omni gate systems` consumes approved findings; it does not refresh finding evidence. Badges count Tom decisions only; writer review in TODO. |
| 4a This week | DONE | Wrap-up's next-week board, who/where, coming up, readiness, heads-up and full wrap-up link; flagged work navigates through Needs you / Today. |
| 4b Construction Actions / wrap homes | DONE | Original Done/delay/assign action schema and Tom/Josh/Lucas/Crew filters; group responsibility/count metadata and done history retained. Team score/scoring in Bonus, permits in Permits, orders/equipment/Lead Times in Lead Times. |
| 4c KPIs | DONE | Existing metric cards above job rows; per-row KPI report opens the selected original full report. Service metric cards moved to Service Jobs. |
| 4d Reports split | DONE | Field Reports, Job/Visit Reports, Daily Check-Ins in requested order and separate feeds. |
| 4e One lightbox | DONE | Capture listener stops the legacy photo handler; no second image box after close. |
| 4f Lead Times | DONE | Jobs collapse to count/worst status/next date, with original controls and metadata; settled items get a deeper fold. Service uses the same grouping. |
| 4g Reports / Excel | DONE | Thursday reports and Timecard Exceptions combined; Excel attachment rendered with xlsx.mini in the report. Sample attachment browser contract passes. |
| 4h Spend Watch | DONE | Flags / purchasing split; original Tom gate, shared decisions, parent decision keys and badges pass both existing browser guards. |
| 5 Maintenance install | DONE | Absent on this PC initially. Spec §6 pull installed at C:/OmniAgent/maint/pull.py, synced OUT corrected, backup retained, three required files confirmed, hourly 05:00–19:00 task plus refresh flag polling registered. Pythonw / StartWhenAvailable; parts.json untouched. |
| 5 Shared module / Needs you | DONE | lib/maint.js: late, needs-ordering, sold-without-trips flags, badges and Today rollup. No Maintenance container tab. |
| 5 Dispatch today | DONE-WITH-REASON | GET visits on today's date, unassigned/unknown first, job/status/report fields. List endpoint supplies no assigned technician fields; the explicit feed limitation and allowed visit-detail follow-up are in TODO. |
| 5 Jobs | DONE | Repairs/diagnostics list with ID-based report opening; maintenance Late / Unscheduled / Scheduled / Skipped lanes beside it. Original Service performance details retained. |
| 5 Agreements | DONE | New <=45 days, sold/no trips, nothing ahead with history; done-quarter counts, plan percentage and agreement grouping. |
| 5 Materials | DONE | Item-level parts, 21-day order-by, separate annual drop, unknown verification, missing-list fallback, annual deduplication. Ordered PO work stays in Lead Times; no parts edits. |
| 5 Quotes | DONE-WITH-REASON | Correct live statuses are SentToCustomer / CustomerViewed, not simply Sent. Four awaiting records were read; department scope keeps three Service records. Amount uses totalAmountQuoted; oldest first. Endpoint does not supply sent date: created date is explicitly labeled as fallback. |
| 5 Callbacks / warranty | DONE-WITH-REASON | Warranty type/tag population, explicit original job/project IDs only. 83 callbacks, 58 explicit links, 17 with existing-quarter hours/cost; missing links/cost are labeled, never guessed. No rate calculation or fuzzy matching. |
| 5 Reports / Spend / Leads | DONE | Exclusive Service / Maintenance reports, shared Spend split, service-only Leads drawer. |
| 5 One jobs script / cutover | DONE | Same 675 jobs / 994 reports against independently imported original R17 schema. Photo audit: 16 service + 11 maintenance + 2 construction = 29; identity misses 0. SA identifiers now retain their suffix. Old task disabled only after audit; jobs-index.py retained as schema-only entry point and original backup. MIRROR-LOG rows in TODO. |
| 6 Permits native / contrast | DONE | Native open permit/flag/jurisdiction/link views; Permit Desk content in Portals, removed tool entries; readable foreground contrast. Same files / Weekly Permit Check contract. |
| 6 Inspections / Mohammad | DONE-WITH-REASON | Sort required-by, scheduled milestone, then expiry. Mohammad final has no required-by/date/milestone schedule; 2028-02-09 was the parent permit expiry, not an inspection deadline. Fallback is now labeled, with missing-deadline warning. Writer must supply actual needed-by date (TODO). |
| 6 Review / Portals | DONE | Review/corrections/resubmittal details and owners, jurisdiction cards with per-card refresh queue requests. Browser sign-in stays with Tom. |
| 7a Pending / Bellevue | DONE | Bellay Residence Bellevue record's estimator `proposal.sent` on 12/8 caught Lucas's sent proposal; original code only consumed Tom-derived `_sent`. CRM Proposal Sent and sent-quarter folder signals also supported, without reading an unauthorized mailbox. Browser test proves not Pending. |
| 7b Sales navigation | DONE | Pending <=7 days/overdue; Might bid with badge; Follow-ups, Submitted with CRM/Filing controls at end, On hold; construction Leads drawer. Open-jobs information preserved under Construction KPIs. |
| 8 Finance | DONE | Cash/cashflow, A/R+A/P split, P&L+2027 Plan merged with published detail retained. Scorecard and Payment mix unchanged, QBO change log retained; Tool Accounts in HR. No money formulas/rates/price edits. |
| 9a Photo error | DONE | Native content photo loader lacked the artifact's connector resource bridge. App now resolves Graph thumbnail/content URLs from the trace, with drive-item fallback; shared lightbox prevents duplicate opening. Photo/copy/other-choice contracts pass. |
| 9b Site health / Stand out | DONE | Only Tom-required checks badge; recent positioning uses its actual ref.json source timestamp, hides after 30 days, retains expandable details. |
| 9c Review emails | DONE | Delay 2 weeks retained in source store; delayed fold; edited recipient/subject/body/signature saved as draft only. |
| 9d Ideas / Systems sources | DONE | Writers are active: briefs 12/6 05:50Z, ideas/site checks 12/9 23:54Z, findings 12/9 16:49Z. Reads include current records/evidence; badges only Tom work. Old unresolved finding content needs writer review, not fabricated fresh findings. |
| 9e Leads | DONE | Last Marketing tab summarizes construction and service leads. |
| 10 Tools | DONE | Catalog JSON replaces embedded list; 13 entries, relocated boards removed from both catalog and add-on source. Shared native styles only; all 18 numeric/input/saved-record cases unchanged, zero overflow/errors. |
| 11a Profiles / roles | DONE | One URL/codebase, delegated account loads profile; missing profile gets setup screen. Tom owner profile and role presets written. Service/construction/sales/custom presets; custom tab/sub-tab and finance controls. |
| 11b Read guard | DONE | Default deny at Graph/SharePoint/URI/RPC gate; explicit finance/scorecard permissions, Tom/assistant/spend/other-people denial, route guard, known-item ID checks. Profile-scoped cache policy, epoch discard, protected Job Board projection. Unit/browser isolation tests pass. |
| 11c Own data / shared scope | DONE | Own mailbox/calendar/To Do and people/email chats/queue/parking; shared feeds filtered by department/estimator. Own queued chat refresh, signature and setup paths. |
| 11d Boards admin | DONE | Owner gear form creates role/tab/sub-tab/finance profile and returns common URL + filled prompt with Copy. No other employee profile or artifact was changed. |
| 11e Onboarding | DONE | docs/ONBOARD-TEMPLATE.md under 4,000 characters; own connector, Waiting list, cloud queue/chat tasks, plugin if available, own-folder writes, desktop/iPhone installation. |
| 11f Entra | TOM | Existing tenant authority/client ID already target Omni users; other-user assignment/consent requires admin verification. Exact conditional click path in TODO; no tenant mutation claimed. |
| 11g–h Same PWA / Tom | DONE | Same mobile/desktop profile guard; Tom retains owner access. Lucas/Josh artifact boards, team kit and live website unchanged. |
| 12 Validation | DONE | npm test; v50 shell, badges, parity inventory, CCV, Spend, Lead Times; contracts/content/photo/lists/mail/jobboard; 18 native numeric cases; pipe records, Proposal navigation, config isolation, chat/browser/finance/board/team guards; new profiles, maintenance, drawers/splits. Full 136 route-width checks and six targeted checks at 390/1440: no page errors or page overflow. Coverage runs last. |
| 12 Screenshots / delivery | DONE | Every main tab before/after at both widths in Claude outputs/cc-fixes-1204/shots-18. New HR/Permits “before” images show their v49 homes; expanded drawer/split/report evidence also included. PR to main only; no merge/deploy. |

<!-- COVERAGE-18 -->

Coverage: **100 old routes; 24387 rendered data fields; 127 distinct wrap-up rows / 717 cell fields; zero missing fields, rows or links.** Each field has a numbered SHA-256 mapping and rendered-home result in [private coverage evidence](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-18/coverage-18.json). Source values remain in the private frozen fixtures. Tables include removed routes as well as retained routes.

| v49 main / sub-tab or wrap section | Rendered field schema | Compared fields | New home(s) | Result |
|---|---|---:|---|---|
| command/today · Today | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 215 | command/today<br>command/todo<br>command/work<br>command/personal<br>command/incidents<br>command/email<br>construction/act<br>construction/checkins<br>construction/kpis<br>construction/leadtime<br>service/materials<br>permits/permits<br>permits/insp<br>sales/due<br>sales/followups<br>finance/ar<br>marketing/reviews<br>marketing/content | PASS |
| command/email · Email | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 274 | command/email | PASS |
| command/work · Work | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 79 | command/work | PASS |
| command/personal · Personal | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 7 | command/personal | PASS |
| command/incidents · Claude incidents | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 8 | command/incidents | PASS |
| command/todo · To Do | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 74 | command/todo | PASS |
| command/admin · Mgmt To Do | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 23 | command/admin | PASS |
| command/queue · Ask Claude | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 88 | command/work | PASS |
| command/timecards · Timecard Exceptions | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 17 | construction/reports18 | PASS |
| command/daily · Daily Check-ins | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 68 | construction/checkins | PASS |
| command/systems · Systems Review | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 274 | command/systems | PASS |
| command/inbox · Inbox | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 91 | command/email | PASS |
| command/drafts · Drafts | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 81 | command/email<br>overlay/older-drafts | PASS |
| command/dash · Dashboards | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 50 | command/systems | PASS |
| command/seats · Seats | identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata | 8 | command/systems | PASS |
| wrap/myweek · My week | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 532 | construction/actions<br>construction/week<br>construction/leadtime<br>permits/permits<br>bonus/review | PASS |
| wrap/al-josh · Josh's actions | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 81 | construction/actions | PASS |
| wrap/al-tom · Tom's actions | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 89 | construction/actions | PASS |
| wrap/al-lucas · Lucas's actions | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 53 | construction/actions | PASS |
| wrap/al-crew-follow-ups · Crew's actions | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 54 | construction/actions | PASS |
| wrap/next-week-on-the-board · Next week | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 69 | construction/week | PASS |
| wrap/who-is-where · Who is where | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 37 | construction/week | PASS |
| wrap/coming-up · Coming up | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 53 | construction/week | PASS |
| wrap/site-readiness · Site readiness | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 101 | construction/week | PASS |
| wrap/equipment-and-material-needs · Equipment & material | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 57 | construction/leadtime | PASS |
| wrap/orders-and-requests · Orders | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 141 | construction/leadtime | PASS |
| wrap/permits · Permits | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 50 | permits/permits | PASS |
| wrap/lead-times · Lead times | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 40 | construction/leadtime | PASS |
| wrap/heads-up · Heads up | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 8 | construction/week | PASS |
| wrap/team-score · Team score | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 24 | bonus/review | PASS |
| wrap/how-we-re-scored · How we're scored | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 18 | bonus/review | PASS |
| wrap/full · Full wrap-up | every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details | 2 | construction/week | PASS |
| construction/act · Needs you | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 148 | construction/act | PASS |
| construction/kpis · KPIs | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 47 | construction/kpis<br>service/jobs<br>bonus/review | PASS |
| construction/reports · Job KPI reports | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 313 | construction/kpis | PASS |
| construction/jobs · Job Board | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 313 | construction/kpis | PASS |
| construction/permits · Permits | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 126 | permits/permits | PASS |
| construction/insp · Inspections | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 88 | permits/insp | PASS |
| construction/leadtime · Lead Times | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 1020 | construction/leadtime | PASS |
| construction/field · Field Reports | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 243 | construction/field | PASS |
| construction/checkins · Daily Check-Ins | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 68 | construction/checkins | PASS |
| construction/thursday · Thursday Reports | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 12 | construction/reports18 | PASS |
| construction/permitdesk · Permit Desk | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 752 | permits/portals | PASS |
| construction/spflags · Spend Watch - Flags | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 1418 | construction/spend | PASS |
| construction/sprecs · Spend Watch - Purchasing recommendations | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 20 | construction/spend | PASS |
| construction/visits · Job/Visit Reports | job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions | 207 | construction/visits | PASS |
| service/act · Needs you | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 37 | service/act | PASS |
| service/jobs · Service jobs | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 814 | service/jobs | PASS |
| service/bonus · Bonus review | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 1454 | bonus/review | PASS |
| service/leadtime · Lead Times | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 318 | service/materials | PASS |
| service/spflags · Spend Watch - Flags | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 804 | service/spend | PASS |
| service/sprecs · Spend Watch - Purchasing recommendations | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 6 | service/spend | PASS |
| service/reports · Job/Visit Reports | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 732 | service/reports | PASS |
| service/maintenance · Maintenance Reports | service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions | 368 | service/reports | PASS |
| sales/act · Needs you | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 520 | sales/act | PASS |
| sales/due · Pending | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 87 | sales/due<br>sales/submitted | PASS |
| sales/submitted · Submitted | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 237 | sales/submitted | PASS |
| sales/followups · Follow-ups | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 578 | sales/followups | PASS |
| sales/crm · CRM queue | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 103 | sales/submitted | PASS |
| sales/hold · On hold | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 1 | sales/hold | PASS |
| sales/jobs · Open jobs | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 51 | construction/kpis | PASS |
| sales/filing · Filing log | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 605 | sales/submitted | PASS |
| sales/mightbid · Might bid | bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions | 1 | sales/mightbid | PASS |
| finance/act · Needs you | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 42 | finance/act<br>finance/ar<br>finance/cash | PASS |
| finance/cash · Cash | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 6 | finance/cash | PASS |
| finance/cf · Cashflow | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 77 | finance/cash | PASS |
| finance/ar · A/R | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 145 | finance/ar | PASS |
| finance/ap · A/P | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 0 | finance/ar | PASS |
| finance/pl · P&L | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 275 | finance/pl | PASS |
| finance/plan · 2027 Plan | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 182 | finance/pl | PASS |
| finance/score · Scorecard | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 1899 | finance/score | PASS |
| finance/paymix · Payment mix | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 76 | finance/paymix | PASS |
| finance/log · QBO change log | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 748 | finance/log | PASS |
| finance/tools · Tool Accounts | account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions | 28 | hr/tools | PASS |
| tools/hpwh · HPWH Sizer | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 859 | tools/hpwh | PASS |
| tools/pipe · Pipe Pricer | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 129 | tools/pipe | PASS |
| tools/plumb · Plumbing Pricer | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 231 | tools/plumb | PASS |
| tools/duct · Duct Pricer | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 185 | tools/duct | PASS |
| tools/elec · Electrical Pricer | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 126 | tools/elec | PASS |
| tools/credits · Energy Credits | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 118 | tools/credits | PASS |
| tools/heatwise · HeatWise Load Calcs | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 4 | tools/heatwise | PASS |
| tools/codes · Gas to Electric Conversion Codes | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 859 | tools/codes | PASS |
| tools/rebates · Rebates Tracker | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 3 | tools/rebates | PASS |
| tools/catalog · Proposal Catalog | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 3 | tools/catalog | PASS |
| tools/quotes · Quote Request Engine | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 3 | tools/quotes | PASS |
| tools/permits · Permit Desk | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 755 | permits/portals | PASS |
| tools/qr · Job QR Codes | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 274 | tools/qr | PASS |
| tools/leadtime · Lead-Time Log | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 3 | construction/leadtime | PASS |
| tools/jobboard · Construction Job Board | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 3 | construction/kpis | PASS |
| tools/proposal · Proposal | all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate | 273 | tools/proposal | PASS |
| marketing/act · Needs you | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 171 | marketing/act | PASS |
| marketing/content · Content queue | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 233 | marketing/content | PASS |
| marketing/site · Site health | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 153 | marketing/site | PASS |
| marketing/leads · Leads | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 0 | marketing/leads | PASS |
| marketing/reviews · Review emails | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 156 | marketing/reviews | PASS |
| marketing/ideas · Ideas | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 105 | marketing/ideas | PASS |
| marketing/systems · Systems | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 3 | marketing/systems | PASS |
| marketing/standout · How We Stand Out | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 545 | marketing/site | PASS |
| marketing/uniforms · Uniforms | week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates | 7 | hr/uniforms | PASS |
| bonus/review · Bonus review | employee/department, points/possible/percent/targets, work/job detail, recommendations, adjustments, pool and review history | 1451 | bonus/review | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 1 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 2 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 3 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 4 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 5 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 6 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 7 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 8 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 9 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 10 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 11 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 12 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 13 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / NEXT WEEK ON THE BOARD / row 14 | Cell title, text, note, chips and all original source references | 6 | construction/week | PASS |
| Wrap-Up / COMING UP / row 1 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 2 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 3 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 4 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 5 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 6 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 7 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 8 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 9 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 10 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 11 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 12 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / COMING UP / row 13 | Cell title, text, note, chips and all original source references | 5 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 1 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 2 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 3 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 4 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 5 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 6 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 7 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 8 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 9 | Cell title, text, note, chips and all original source references | 8 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 10 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 11 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 12 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 13 | Cell title, text, note, chips and all original source references | 9 | construction/week | PASS |
| Wrap-Up / SITE READINESS / row 14 | Cell title, text, note, chips and all original source references | 8 | construction/week | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 1 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 2 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 3 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 4 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 5 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 6 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 7 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 8 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 9 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 10 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 11 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 12 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 13 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 14 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 15 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 16 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 17 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 18 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / EQUIPMENT AND MATERIAL NEEDS / row 19 | Cell title, text, note, chips and all original source references | 5 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 1 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 2 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 3 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 4 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 5 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 6 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 7 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 8 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 9 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 10 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 11 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 12 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 13 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 14 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 15 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 16 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 17 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 18 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 19 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 20 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 21 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 22 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 23 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 24 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 25 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 26 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 27 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 28 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 29 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 30 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 31 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 32 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 33 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 34 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 35 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 36 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 37 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / ORDERS AND REQUESTS / row 38 | Cell title, text, note, chips and all original source references | 6 | construction/leadtime | PASS |
| Wrap-Up / PERMITS / row 1 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 2 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 3 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 4 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 5 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 6 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 7 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 8 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 9 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 10 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 11 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / PERMITS / row 12 | Cell title, text, note, chips and all original source references | 4 | permits/permits | PASS |
| Wrap-Up / LEAD TIMES / row 1 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 2 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 3 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 4 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 5 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 6 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 7 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 8 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 9 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 10 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 11 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / LEAD TIMES / row 12 | Cell title, text, note, chips and all original source references | 4 | construction/leadtime | PASS |
| Wrap-Up / HOW WE'RE SCORED / row 1 | Cell title, text, note, chips and all original source references | 5 | bonus/review | PASS |
| Wrap-Up / HOW WE'RE SCORED / row 2 | Cell title, text, note, chips and all original source references | 5 | bonus/review | PASS |
| Wrap-Up / HOW WE'RE SCORED / row 3 | Cell title, text, note, chips and all original source references | 5 | bonus/review | PASS |
| Wrap-Up / HOW WE'RE SCORED / row 4 | Cell title, text, note, chips and all original source references | 5 | bonus/review | PASS |
| Wrap-Up / HOW WE'RE SCORED / row 5 | Cell title, text, note, chips and all original source references | 5 | bonus/review | PASS |

| Artifact view | Comparison | Missing app information / fix | Result |
|---|---|---|---|
| cc/jobboard | 12 artifact/app × mode/width cases; identical rendered-field hashes | Fixed delayed Construction callback overriding Service mode; all original full reports/performance/review information retained | PASS |
| cc/scorecard | Existing artifact port assets unchanged; every v49 rendered field mapped with same data | No additional loss; full original view retained | PASS |
| cc/paymix | Existing artifact port assets unchanged; every v49 rendered field mapped with same data | No additional loss; fee and department detail retained | PASS |
| cc/content | Five independent action/record contracts plus photo/copy/other-choice checks | Added native Graph photo resource bridge; original content view and copy retained | PASS |
