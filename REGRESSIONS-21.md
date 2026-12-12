# Round 21 source audit — 2026-12-10

## Add-on C: inventory BEFORE removing the Reports tabs

Construction Reports (`app18.js:V.construction_reports18`) currently combines Sigma Thursday report emails (`app.js:V.construction_thursday`) with saved timecard exports and inline Excel tables. Saved timecards move to the new Time Cards view. Other Sigma report emails move to a secondary Thursday operations reference under Construction > This week, retaining their Open report / Email links in Tom's own view. Team boards do not gain access to Tom's mailbox.

Service Reports (`app18.js:V.service_reports`) combines service Job/Visit Reports and Maintenance Reports from `app17.js:visitReports17`, including the latest report per job, photographs, older-report history and report links. That complete renderer moves to a secondary report-history section under Service > Jobs. Time Cards additionally links exact matching job/day/person visit reports. None of the report history or photos is retired with the generic Reports navigation item.

The existing timecard exports contain work date, employee code/name, duration, action start/end, approval status, tech action and project number. They contain no original-versus-edited audit trail and no per-person scheduled hours. Those fields must say unavailable; elapsed timestamps are not proof that a row was clocked rather than edited. The source currently has eight saved weekly exports, newest received November 19. A last-10 selector must show only the history actually present.

The existing visit feed contains 1,113 visits; 1,101 have no assignment fields and the twelve enriched visits report assignment unknown. A person/day grid must retain an explicit unknown-assignment lane rather than invent technicians from report authors or audit users. Existing job/index data supplies job/report joins where exact identifiers match. Tom 23:05 authorizes verified UI-source fields in the existing hourly Maintenance pull; no new scheduled Claude run is allowed.

Status: candidate branch; restoration and browser verification remain in progress. This is a source inventory, not a claim of deployment.

## History examined

Compared `4eaa82f` (R17 merge, 2026-12-09 18:21 Pacific), `aeb7729` (R18 merge, 2026-12-10 00:02; implementation `acc50bb`), and `ee28c97` (R19 merge, 02:16). R17 is an ancestor of R19. No revert commit appears in this range; the retained origin/main reflog records fast-forward updates. There is no evidence here of an older branch replacing newer work. This cannot prove that a remote rewrite never occurred outside the retained reflog.

R18 changed navigation and wrapped retained renderers. No named V renderer disappeared between the two production snapshots. Retained source does not establish that a view remains reachable or renders its children: the KPI shells and selective wrap-up projection require separate checks.

## Confirmed regressions and conflicts

| Finding | Source / introducing change | Candidate status |
|---|---|---|
| Primary lists start collapsed; finished cards get moved into collapsed details | R18 `app18.js`, `fold18` and `present18` (`acc50bb`) | Primary-open rules and removal of finished-card folding implemented; synthetic desktop/mobile checks passed |
| Desktop lacks the former persistent icon sidebar | R18 navigation in `app18.js` | Sidebar restored in `app21.js` / `round21.css`; final screenshot check pending |
| Email renders reply work instead of the complete inbox | R18 `V.command_email`, `L.inboxFull` in `app18.js` | Full inbox first, paging through every nextLink; previous first-page request used `$top=100` |
| Construction KPI groups lack visible per-job boards | R18 final `V.construction_kpis` in `app18.js:427`; original per-job renderer remains available | Repair in progress; no publisher retirement authorized by this audit |
| Construction and Service lack Review navigation | R18 `TABS` rebuild / owner profile map | Repair in progress |
| Exception checkbox changes memory before verifying persistence | `cc/jobboard/view.js:626` | Repair in progress; controls must be withheld when storage cannot be owned |
| Job Board nextRefresh predates updatedAt | `app3.js:156`, `cc/jobboard/view.js:1514`, source metadata | Repair and invariant test pending; actual PC weekly trigger is Monday 16:15 |
| Partial wrap-up projection can strand dynamic sections | R18 `wrap18`, `home18`, `V.construction_week` (`acc50bb`) | Every dynamic section must be accounted for before completion |

Uniforms already exists under HR in current source. Add-on B correctly overrides the earlier missing-Uniforms description; no Uniforms main tab will be created. All four team profiles now include Construction, Service and Permits. Source readers use `boards/proposal/bids.json` and related shared files; no `C.json` exists in the inspected live proposal directory. The refresh port must preserve the actual contract rather than invent that file.

The following generated appendix enumerates every tab/sub-tab and named data-view definition in both production snapshots. Navigation removals are not automatically data losses: the redirect table in `app18.js` accounts for Inbox/Drafts, CRM/filing, permits, finance cashflow/plan, and HR relocation. Browser checks must establish that the destinations still contain each data view.

# Source inventory: 4eaa82f → ee28c97

| Main tab | Before sub-tabs | Current production sub-tabs |
|---|---|---|
| command | today (“Today”), email (“Email”), work (“Work”), personal (“Personal”), incidents (“Claude incidents”), todo (“To Do”), admin (“Mgmt To Do”), queue (“Ask Claude”), timecards (“Timecard Exceptions”), daily (“Daily Check-ins”), systems (“Systems Review”), inbox (“Inbox”), drafts (“Drafts”), dash (“Dashboards”), seats (“Seats”) | today (“Today”), email (“Email”), work (“Work”), personal (“Personal”), parking (“Parking lot / Ideas”), todo (“To Do”), incidents (“Claude incidents”), admin (“Mgmt To Do”), systems (“Systems Review”) |
| wrap | myweek (“My week”) |  |
| construction | act (“Needs you”), kpis (“KPIs”), reports (“Job KPI reports”), jobs (“Job Board”), permits (“Permits”), insp (“Inspections”), leadtime (“Lead Times”), field (“Field Reports”), checkins (“Daily Check-Ins”), thursday (“Thursday Reports”), permitdesk (“Permit Desk”), visits (“Job/Visit Reports”) | act (“Needs you”), week (“This week”), actions (“Actions”), kpis (“KPIs”), field (“Field Reports”), visits (“Job/Visit Reports”), checkins (“Daily Check-Ins”), leadtime (“Lead Times”), reports18 (“Reports”), spend (“Spend Watch”) |
| service | act (“Needs you”), jobs (“Service jobs”), bonus (“Bonus review”), leadtime (“Lead Times”), reports (“Job/Visit Reports”), maintenance (“Maintenance Reports”) | act (“Needs you”), dispatch (“Dispatch today”), jobs (“Jobs”), agreements (“Agreements”), materials (“Materials”), quotes (“Quotes awaiting approval”), callbacks (“Callbacks & warranty”), reports (“Reports”), spend (“Spend Watch”) |
| sales | act (“Needs you”), due (“Pending”), submitted (“Submitted”), followups (“Follow-ups”), crm (“CRM queue”), hold (“On hold”), jobs (“Open jobs”), filing (“Filing log”), mightbid (“Might bid”) | act (“Needs you”), due (“Pending”), mightbid (“Might bid”), followups (“Follow-ups”), submitted (“Submitted”), hold (“On hold”) |
| finance | act (“Needs you”), cash (“Cash”), cf (“Cashflow”), ar (“A/R”), ap (“A/P”), pl (“P&L”), plan (“2027 Plan”), score (“Scorecard”), paymix (“Payment mix”), log (“QBO change log”), tools (“Tool Accounts”) | act (“Needs you”), cash (“Cash & cashflow”), ar (“A/R & A/P”), pl (“P&L & 2027 Plan”), score (“Scorecard”), paymix (“Payment mix”), log (“QBO change log”) |
| tools | qr (“QR Codes”), proposal (“Proposal”), hpwh (“HPWH Sizer”), pipe (“Pipe Pricer”), plumb (“Plumbing Pricer”), duct (“Duct Pricer”), elec (“Electrical Pricer”), credits (“Energy Credits”), heatwise (“HeatWise Load Calcs”), codes (“Gas to Electric Conversion Codes”), rebates (“Rebates Tracker”), catalog (“Proposal Catalog”), quotes (“Quote Request Engine”), permits (“Permit Desk”), leadtime (“Lead-Time Log”), jobboard (“Construction Job Board”) | proposal (“Proposal”), hpwh (“HPWH Sizer”), pipe (“Pipe Pricer”), plumb (“Plumbing Pricer”), duct (“Duct Pricer”), elec (“Electrical Pricer”), credits (“Energy Credits”), heatwise (“HeatWise Load Calcs”), codes (“Gas to Electric Conversion Codes”), rebates (“Rebates Tracker”), catalog (“Proposal Catalog”), quotes (“Quote Request Engine”), qr (“QR Codes”) |
| marketing | act (“Needs you”), content (“Content queue”), site (“Site health”), leads (“Leads”), reviews (“Review emails”), ideas (“Ideas”), systems (“Systems”), standout (“How We Stand Out”), uniforms (“Uniforms”) | act (“Needs you”), content (“Content queue”), site (“Site health”), reviews (“Review emails”), ideas (“Ideas”), systems (“Systems”), leads (“Leads”) |
| bonus | review (“Bonus review”) | review (“Bonus review”) |
| permits |  | permits (“Permits”), insp (“Inspections”), review (“Review”), portals (“Portals”) |
| hr |  | uniforms (“Uniforms”), tools (“Tool Accounts”) |

## Every named data view

| View | Before definition | Current definition |
|---|---|---|
| bonus_review | app6.js:36 | app18.js:98 |
| command_admin | app7.js:97 | app18.js:298 |
| command_daily | app5.js:540 | app5.js:540 |
| command_dash | app.js:792 | app.js:810 |
| command_drafts | app.js:760 | app.js:778 |
| command_email | app2.js:163 | app19.js:33 |
| command_inbox | app.js:366 | app.js:381 |
| command_incidents | app5.js:141 | app18.js:297 |
| command_parking | absent | app18.js:284 |
| command_personal | app4.js:520 | app18.js:150 |
| command_queue | app4.js:537 | app4.js:537 |
| command_seats | app.js:807 | app.js:825 |
| command_systems | app5.js:160 | app18.js:294 |
| command_timecards | app5.js:547 | app5.js:547 |
| command_today | app6.js:128 | app18.js:266 |
| command_todo | app5.js:40 | app18.js:196 |
| command_work | app2.js:397 | app18.js:149 |
| construction_act | app3.js:134 | app3.js:134 |
| construction_actions | absent | app18.js:423 |
| construction_checkins | app17.js:54 | app18.js:82 |
| construction_field | app3.js:182 | app3.js:182 |
| construction_insp | app3.js:176 | app3.js:176 |
| construction_jobs | app6.js:34 | app6.js:34 |
| construction_kpis | app3.js:153 | app18.js:426 |
| construction_leadtime | app.js:940 | app18.js:129 |
| construction_permitdesk | app7.js:105 | app7.js:105 |
| construction_permits | app.js:443 | app.js:458 |
| construction_reports | app6.js:33 | app6.js:33 |
| construction_reports18 | absent | app18.js:85 |
| construction_review | app3.js:169 | app3.js:169 |
| construction_service | app3.js:165 | app3.js:165 |
| construction_spend | absent | app18.js:88 |
| construction_thursday | app.js:435 | app.js:450 |
| construction_visits | app17.js:52 | app17.js:52 |
| construction_week | absent | app18.js:78 |
| construction_wrap | app.js:584 | app.js:599 |
| finance_act | app4.js:190 | app18.js:421 |
| finance_ap | app4.js:210 | app4.js:210 |
| finance_ar | app6.js:185 | app18.js:101 |
| finance_cash | app6.js:208 | app18.js:100 |
| finance_cf | app4.js:293 | app4.js:293 |
| finance_log | app7.js:104 | app7.js:104 |
| finance_paymix | app6.js:42 | app6.js:42 |
| finance_pl | app6.js:195 | app18.js:102 |
| finance_plan | app4.js:309 | app4.js:309 |
| finance_score | app6.js:39 | app6.js:39 |
| finance_tools | app.js:532 | app.js:547 |
| hr_tools | absent | app18.js:103 |
| hr_uniforms | absent | app18.js:104 |
| marketing_act | app7.js:144 | app7.js:144 |
| marketing_content | app8.js:17 | app8.js:17 |
| marketing_ideas | app4.js:478 | app4.js:478 |
| marketing_leads | app5.js:184 | app18.js:221 |
| marketing_reviews | app4.js:445 | app18.js:161 |
| marketing_site | app4.js:468 | app18.js:302 |
| marketing_standout | app.js:683 | app.js:700 |
| marketing_systems | app5.js:162 | app18.js:301 |
| marketing_uniforms | app7.js:92 | app7.js:92 |
| permits_insp | absent | app18.js:280 |
| permits_permits | absent | app18.js:107 |
| permits_portals | absent | app18.js:110 |
| permits_review | absent | app18.js:109 |
| sales_act | app17.js:18 | app17.js:18 |
| sales_bidboard | app.js:617 | app.js:632 |
| sales_crm | app4.js:75 | app4.js:75 |
| sales_due | app4.js:72 | app4.js:72 |
| sales_filing | app4.js:80 | app4.js:80 |
| sales_followups | app4.js:123 | app4.js:123 |
| sales_hold | app8.js:63 | app8.js:63 |
| sales_jobs | app4.js:78 | app4.js:78 |
| sales_kit | app.js:614 | app.js:629 |
| sales_mightbid | app8.js:65 | app8.js:65 |
| sales_submitted | app4.js:73 | app18.js:105 |
| service_act | app6.js:45 | app18.js:139 |
| service_agreements | absent | app18.js:71 |
| service_bonus | app6.js:37 | app6.js:37 |
| service_callbacks | absent | app18.js:76 |
| service_dispatch | absent | app19.js:36 |
| service_jobs | app6.js:35 | app18.js:430 |
| service_leadtime | app.js:941 | app.js:959 |
| service_maintenance | app17.js:52 | app17.js:52 |
| service_materials | absent | app18.js:132 |
| service_quotes | absent | app18.js:75 |
| service_reports | app17.js:52 | app18.js:90 |
| service_spend | absent | app18.js:89 |

Dynamic view families before: wrap, tools. Current: wrap, tools.

Native data views before: jobboard/construction, jobboard/service, jobboard/review, scorecard/scorecard, paymix/, qbo/log, content/queue. Current: jobboard/construction, jobboard/service, jobboard/review, scorecard/scorecard, paymix/, qbo/log, content/queue.

Unresolved source expressions: {"before":[],"now":[]}.

Definitions removed: . Navigation removals/relocations: command/queue, command/timecards, command/daily, command/inbox, command/drafts, command/dash, command/seats, wrap/myweek, construction/reports, construction/jobs, construction/permits, construction/insp, construction/thursday, construction/permitdesk, service/bonus, service/leadtime, service/maintenance, sales/crm, sales/jobs, sales/filing, finance/cf, finance/ap, finance/plan, finance/tools, tools/permits, tools/leadtime, tools/jobboard, marketing/standout, marketing/uniforms.



## Add-on C implementation verification

Both Reports navigation entries are now replaced by Time Cards after the inventory above was recorded. No source data was removed. Construction Thursday email reports moved to an owner-only secondary reference in This week; Service job/visit/maintenance reports, photos and older history remain under Jobs. Exact timecard report links supplement those homes. Dispatch matrices were added above existing content; Service Today is above the week matrix. Both departments now have Finance-backed Metrics. Seven affected routes passed desktop and mobile route/overflow checks.

The prior Construction-wide source label always referenced Permit data, even on unrelated sub-tabs. New operating views now label the actual visit, Finance or saved-timecard source. Missing technician assignments, manual-edit history, scheduled hours and current MTD/QTD P&L are feed limitations, not silently removed views; they are explicit in REPORT-21.md.

Add-on D supersedes the kit method. Team configurations use this same app; no artifact-era kit, Uniforms main tab or copied team implementation is being restored.


22:15 source follow-up: wider private API reads confirm the assignee/edit-audit gap is in the current public responses, not a hidden local mapping. QBO Classes MTD/QTD/YTD retrieval now succeeds privately. Existing qbolive failure behavior overwrites a good snapshot and reports success; the candidate patch preserves it and returns non-zero. No live feed was replaced.


22:50 degraded source contract: dispatch now groups by job while preserving an explicit verified-person flag; original Construction This week content remains below it. Time Cards retains whole cards/jobs and totals rather than dropping rows from other departments. Unsupported time comparisons and unpublished current margins remain unavailable with source dates. The current-week visit export has Service records only; Construction planning remains visible and no visit is invented.

Next-refresh display was also audited relative to the current clock: a value can be later than source time yet already past. All three current render sites now use the upcoming occurrence; the shared helper retains the expected-missed-run explanation separately. Unknown counts display ? and identity switches discard old counters.

23:05 supersedes the 22:50 fallback: person rows restored as the default; Sunday?Saturday Pacific week boundaries tested. Real verification examples supplied outside git. Assignments and clocked/allocated comparison remain visibly unavailable pending actual UI response verification, not deemed absent from BuildOps. Preserve the source variance flag; editor identity/time is a separate optional Audit detail.

12/11 source proof resolves the Dispatch/Time Cards source gap: 71 current-week assigned events, 14 people and initial/updated timestamps with payroll allocations. Actual UI service endpoints verified using existing PC credentials; supplied technician/window and all four source/payroll pairs reproduced. Original report links remain. Only unresolved manager names are labeled unavailable; historical assignment mismatches are flagged. No source field, tolerance or assignment is invented. Earlier unavailable/by-job notes above are historical and superseded. Desktop/mobile render checks pass.

Dispatch grid visual inspection also found inherited no-wrap table styles let visit text spill into adjacent day cells. Fixed shared grid wrapping, kept time/job/name primary, made long visit descriptions secondary details, and added card-content overflow to the route audit. Dispatch Today retains full details.

12/11 work-order acceptance: Dispatch/Labor and QBO feeds now publish live from the existing PC tasks. Six operating views were rechecked against those LIVE files at desktop and mobile with no route or card-overflow defects. Native app Pages main is still v51; the combined R21 UI release remains pending.
