# Shared change ledger — Round 21 final + B, 2026-12-10

All lines below are **candidate-only**, not deployment claims. Published private board links remain pending the kit export and verified identities.

| Date | Shared change | Source / destination | Validation |
|---|---|---|---|
| 2026-12-10 | Primary-open hierarchy; preserve finished cards; complete Inbox | app18.js, lib/layout21.js | Browser defaults and uncapped pagination tests |
| 2026-12-10 | Desktop icon/label sidebar; distinct levels; wrap long evidence/portal text | app21.js, round21.css | Desktop/mobile checks; two overflow routes repaired |
| 2026-12-10 | Per-job KPIs, latest run, Construction/Service Review, two Bonus tabs | app3.js, app21.js, cc/jobboard/view.js | 78-job source check; private persistence test |
| 2026-12-10 | Uniforms remains under HR; final allocation all operating areas | lib/teams21.js, lib/profiles18.js | Four profile-boundary tests |
| 2026-12-10 | Team Finance limited to Scorecard + Payment Mix; no shared writes | profiles18.js, app18.js, app.js | Guard tests; explicit dated override |
| 2026-12-10 | Exception requests own folder; one PC aggregation; Tom grants after save | app21.js, jobboard view, tools/pc21/exception_requests.py | Dry-run/idempotence/ownership tests; live release pending |
| 2026-12-10 | Remove retired tools from active catalog, preserve proposal data | shared21/boards/cc/tools/catalog.json, shared tools.txt | Syntax/catalog checks; deletion candidates only |
| 2026-12-10 | One native tool shell, no tool-owned frames/CSS, own-area audit writes | lib/tool-shell21.js, lib/native-tools.js → native-tools21.txt | Nine real sources mount; no iframe/nested card checks |
| 2026-12-10 | Native Rebates and Omni Design Load pages for every board | shared21/boards/cc/tools/{rebates,loadcalc}/ | Candidate browser checks; full Phase 1 acceptance pending |
| 2026-12-10 | Shared incentive implementation; optional server-only DSIRE key | omni-builds/packages/incentives; generated CC bundle | Missing-key/owner/auth/ended-credit tests |
| 2026-12-10 | Honest next-refresh arithmetic and permit next-run explanation | lib/schedule21.js, app3.js, jobboard view | Source-before-next invariant and DST tests |
| 2026-12-10 | One dayplan/journal/shared PC tick; Sunday Pricer inside Evening | tools/pc21 | Anchoring/gate/retry tests; not scheduled |

No individual board receives a tool-only patch. The release payload targets the shared tools.txt, shared runtime and shared tool folders. Team boards must read those common files after publication.

| 2026-12-10 C | Dispatch week matrices + Service Today; Finance-backed Metrics; Time Cards replacing Reports with documented retained report homes | app21c.js, lib/operations21.js; omni-builds/tools/pc21/board_views.py | Seven desktop/mobile routes passed; missing source fields explicit; no new pull/run |
| 2026-12-10 D | Same app, four exact identity configurations; no kit copies; Systems Tuesday Evening | lib/teams21.js, app.js; omni-builds/tools/pc21/shifts-config.json | Identity mismatch fails closed; dated team Finance guard retained; Tuesday shift guard passes |

| 2026-12-10 22:15 | Team Metrics projection restricted to Scorecard + Payment Mix; owner projection can use P&L margins | app21c.js, profiles18.js; omni-builds/tools/pc21/board_views.py | Full-feed team GET denied; unexpected/P&L fields stripped and tested |

| 2026-12-10 22:50 | Jobs-by-day dispatch default with verified-person flag; full Time Cards and total hours; current margins withheld until published | app21c.js, operations21.js, board_views.py | Real-source desktop/mobile checks; no API/export route built or new schedule |
| 2026-12-10 | Canonical core/report bundle regenerated with engine version and complete PDF input tables | shared loadcalc/core.js.txt from omni-builds | Nine native tool checks passed; server persistence remains private preview |

| 2026-12-10 | Aggregate badges respect configured counter sources; team Finance is informational | layout21.js, app21.js | Four-identity desktop/mobile checks and role-policy guard passed |

| 2026-12-10 23:05 | Person dispatch restored; Sunday?Saturday Pacific week; unknown assignments explicitly unavailable pending UI-source proof | app21c.js, operations21.js, board_views.py | Supersedes the by-job fallback; no new schedule or production deployment |

| 2026-12-11 | Verified person dispatch and initial/updated Time Cards; allocated-hours variance, event schedule, manager lookup; source labels updated | app21.js, app21c.js, buildops_ui.py, board_views.py | 71 assigned events; 14 people; real examples reproduced; desktop/mobile pass; no new schedule |

| 2026-12-11 work order | Live shared Dispatch/Time Cards/department Metrics feeds; file-only dayplan refresh and Feature Watch; no team P&L exposure | Existing Maintenance/QBO plus PC dayplan/feature-watch jobs | Guarded owner/team projections; zero new Claude runs; native app release still pending |

- 2026-12-18 R34 A: Shared board and phone shell consolidate refreshes, show return-route snapshots while sources load, use the MSAL persistent cache, and defer Email drafts and conversation filing lookups until requested.
- 2026-12-18 R34 B: Shared page design adds higher-contrast controls, status borders, job-number emphasis, section jumps, wider desktop pages and accessible drawers on desktop and phone.
- 2026-12-18 R34 C: Shared Command moves To Do first, groups Needs You by board, places request outcomes at the bottom of Needs You, and expires three-day check-in attention bubbles.
- 2026-12-18 R34 D: Shared Construction and Service dispatch use the current visit and material feeds, report facts are labelled, warranty sorts by date and separates older jobs, and Lucas and Josh are excluded from listed time cards.
- 2026-12-18 R34 E: Construction and Service Sales show follow-ups first in two desktop columns, keep Leads available, and retain each existing source section and action on one page.
- 2026-12-18 R34 F: Owner Finance shows bank-sourced checking, separate plan and Collections, an invoice table with payment evidence checks, and class P&L with charts. Scorecard and Payment Mix share a page and the change log stays last.
- 2026-12-18 R34 G: Marketing shares the requested page ordering and status sidebars, shows platform-specific confirmed content, and keeps a private lead list with source assignment.
- 2026-12-18 R34 H: Shared Permits portals drawers, HR order-cost view, private Commissions, three Ideas columns and Tom’s approved signature picture on board drafts.
- 2026-12-18 R34 I: Shared Tools add pressure-specific gas lookup, duct slide sizing, geometry, fitting estimates, consistent tool controls, and internal SharePoint build requests.
- 2026-12-18 R34 56: Shared Construction Materials opens with one expanded group and loads owner spending when expanded.
- 2026-12-18 R34 50: Shared Service Sales adds source-labeled BuildOps CRM+ agreement stages and qualified PandaDoc document status when available.
- 2026-12-18 R34 52: Owner Finance reconciles verified bank deposits against exact invoices in both Collections and A/R and shows the data date.
- 2026-12-18 R34 54: Shared PO displays show source-confirmed BuildOps type labels, including in Materials and PO details.
- 2026-12-18 R34 53: Owner Commissions shows historical calculations and source-labeled payroll or pending ACH evidence in the private board.
- 2026-12-18 R34 J: Omni Mechanical plugin 1.14.0 adds the secure vendor sign-in workflow and December 18 chat changeover rules.
- 2026-12-18 R34 19: Shared construction To Do reads explicit task completions in the current Weekly Wrap-Up and retains published actions and manual corrections.
- 2026-12-18 R35 0: Restore Sales destinations, the Permits Portals tab and Finance invoice details. Restore the Bonus name and isolate legacy calculators from Round 34 layout styles.
- 2026-12-18 R35 1: Shared card contrast, button affordances, whole-card states and job number styling. Review design stays frozen.
- 2026-12-18 R35 2: The left section menu contains pages and jump targets. Existing right drawers reserve space and stay below the header. Native view mounts preserve the selected destination.
- 2026-12-18 R35 3: Needs You and To Do lead Command. Email and chat jump lists, management task people and a private bid-reference shelf preserve the original destinations.
- 2026-12-18 R35 4: Shared Dispatch and report presentation, inline job KPI report, PO and timecard readability, and owner Finance billing isolation.
- 2026-12-18 R35 5: Show commission totals per person and month, native uniform tables and simpler portal cards. Finance checks the dated QuickBooks bank-feed observation.
- 2026-12-18 R35 6: Recover returning Microsoft sessions and bring service agreement source status into the shared board. Plugin 1.16.0 preserves the installed 1.15.0 base.
- 2026-12-18 R35 A1–A3: Show verified Meta publication and scheduling, dated QuickBooks bank-feed observations, and service-agreement customer follow-up cards across the shared board.
- 2026-12-18 R35 A1 follow-up: Put missed approved Facebook posts into upcoming daily schedule slots and retain their verified Meta dates on the shared board.
- 2026-12-18 R35 resume2: Stop Instagram publishing pending API schedule support; keep verified Facebook schedule receipts in shared Marketing.

- 2026-12-22 R50 shares compact operational cards, holiday rows and Forms with Lucas and Josh. Both profiles exclude Finance, Bonuses and private pay data.
2026-12-23 R51 · Shared date, card and report updates. Lucas and Josh retain restricted routes without Finance or payroll.
