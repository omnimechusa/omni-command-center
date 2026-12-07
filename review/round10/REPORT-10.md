# ORG-054 Round 10 | Command Center badge inventory | 2026-12-06

Branch `round10` is based on `main`. This report is prepared for the single unmerged PR. The badge inventory now provides a numeric source for each listed actionable sub-tab before it is opened. Informational tabs state why they have no badge. Counts use existing SharePoint, Microsoft Graph, Outlook, report and lead-time reads, with new readers only where the prior background pass had none.

## Inventory

| Section | Sub-tab | Actionable count or informational reason | Badge source |
| --- | --- | --- | --- |
| Command | Today (`today`) | Actionable: Today: late or holding items plus due-today items from the cross-section glance (bids, To Dos, follow-ups, lead alerts and flagged field check-ins). | `BADGE.command_today` |
| Command | Email (`email`) | Actionable: Email: unreplied threads in the existing reply queue. | `BADGE.command_email` |
| Command | Work (`work`) | Actionable: Work: active items assigned to Tom. | `BADGE.command_work` |
| Command | Personal (`personal`) | Actionable: Personal: active items assigned to Tom. | `BADGE.command_personal` |
| Command | Claude incidents (`incidents`) | Actionable: Claude incidents: unresolved decisions waiting on Tom. | `BADGE.command_incidents` |
| Command | To Do (`todo`) | Actionable: To Do: open tasks past due or due today in Tom’s selected list. | `BADGE.command_todo` |
| Command | Mgmt To Do (`admin`) | Actionable: Mgmt To Do: open items assigned to Tom. | `BADGE.command_admin` |
| Command | Ask Claude (`queue`) | Actionable: Ask Claude: queue items in a needs-you/error state. | `BADGE.command_queue` |
| Command | Timecard Exceptions (`timecards`) | Actionable: Timecard Exceptions: saved exception reports pending review. | `BADGE.command_timecards` |
| Command | Daily Check-ins (`daily`) | Actionable: Daily Check-ins: latest flagged check-in items not marked done. | `BADGE.command_daily` |
| Command | Systems Review (`systems`) | Actionable: Systems Review: findings marked proposed/needs approval. | `BADGE.command_systems` |
| Command | Inbox (`inbox`) | Actionable: Inbox: unread inbox messages. | `BADGE.command_inbox` |
| Command | Drafts (`drafts`) | Actionable: Drafts: unsent drafts awaiting review. | `BADGE.command_drafts` |
| Command | Dashboards (`dash`) | Informational: Dashboard is a read-only summary; its actions are counted at their owning tab. | No badge |
| Command | Seats (`seats`) | Informational: Seat configuration is reference/status; no pending Tom action is represented here. | No badge |
| Wrap-Up | My week (`myweek`) | Actionable: My week: open action-list rows for Tom. | `BADGE.wrap_myweek` |
| Construction | Needs you (`act`) | Actionable: Needs you: active job, permit, inspection and lead-time exceptions. | `BADGE.construction_act` |
| Construction | KPIs (`kpis`) | Informational: Published operational metrics; follow-up work is in Needs you. | No badge |
| Construction | Job KPI reports (`reports`) | Informational: Published job KPI reports; the view has no Tom decision state. | No badge |
| Construction | Job Board (`jobs`) | Informational: Job directory and status; flags are surfaced in Needs you. | No badge |
| Construction | Permits (`permits`) | Actionable: Permits: open permits with flags. | `BADGE.construction_permits` |
| Construction | Inspections (`insp`) | Actionable: Inspections: required or scheduled inspections. | `BADGE.construction_insp` |
| Construction | Lead Times (`leadtime`) | Actionable: Lead Times: red/amber open alerts on this board. | `BADGE.construction_leadtime` |
| Construction | Field Reports (`field`) | Informational: Field reports are a chronological record; flagged check-ins are counted in Daily Check-Ins. | No badge |
| Construction | Daily Check-Ins (`checkins`) | Actionable: Daily Check-Ins: flagged check-in items not marked done. | `BADGE.construction_checkins` |
| Construction | Thursday Reports (`thursday`) | Informational: Saved reports are informational records; exceptions are counted in Timecard Exceptions. | No badge |
| Construction | Permit Desk (`permitdesk`) | Actionable: Permit Desk: open permit records with flags. | `BADGE.construction_permitdesk` |
| Service | Needs you (`act`) | Actionable: Needs you: flagged service jobs and red/amber service lead-time alerts. | `BADGE.service_act` |
| Service | Service jobs (`jobs`) | Informational: Service job details; flagged service jobs are surfaced in Needs you. | No badge |
| Service | Bonus review (`bonus`) | Informational: Service bonus scorecard; no separate Tom approval queue. | No badge |
| Service | Lead Times (`leadtime`) | Actionable: Lead Times: red/amber open alerts on this board. | `BADGE.service_leadtime` |
| Service | Field Reports (`field`) | Informational: Service field reports are records; flagged check-ins are counted in Daily Check-Ins. | No badge |
| Sales | Needs you (`act`) | Actionable: Needs you: unsunk bid, CRM, follow-up and filing exceptions. | `BADGE.sales_act` |
| Sales | Pending (`due`) | Actionable: Pending: bids due in the next seven days or overdue. | `BADGE.sales_due` |
| Sales | Submitted (`submitted`) | Informational: Sent bids are historical; chase dates are counted in Follow-ups. | No badge |
| Sales | Follow-ups (`followups`) | Actionable: Follow-ups: due follow-up rows assigned to Tom. | `BADGE.sales_followups` |
| Sales | CRM queue (`crm`) | Actionable: CRM queue: pending decisions. | `BADGE.sales_crm` |
| Sales | On hold (`hold`) | Actionable: On hold: open bids explicitly in the on-hold section. | `BADGE.sales_hold` |
| Sales | Open jobs (`jobs`) | Informational: Open job directory; no pending Tom decision state. | No badge |
| Sales | Filing log (`filing`) | Actionable: Filing log: needs-review, needs-folder, or failed rows. | `BADGE.sales_filing` |
| Finance | Needs you (`act`) | Actionable: Needs you: overdue A/R, overdue A/P, finance tripwires, and Tom’s late plan tasks. | `BADGE.finance_act` |
| Finance | Cash (`cash`) | Informational: Cash balance is informational; finance risks are surfaced in Needs you. | No badge |
| Finance | Cashflow (`cf`) | Informational: Cash-flow projection is informational; finance risks are surfaced in Needs you. | No badge |
| Finance | A/R (`ar`) | Actionable: A/R: customers with balances over 60 days. | `BADGE.finance_ar` |
| Finance | A/P (`ap`) | Actionable: A/P: vendors with bills over 30 days. | `BADGE.finance_ap` |
| Finance | P&L (`pl`) | Informational: Published P&L is informational; revenue tripwires are surfaced in Needs you. | No badge |
| Finance | 2027 Plan (`plan`) | Actionable: 2027 Plan: Tom’s late get-ready tasks. | `BADGE.finance_plan` |
| Finance | Scorecard (`score`) | Informational: Scorecard is informational. | No badge |
| Finance | Payment mix (`paymix`) | Informational: Payment mix is informational. | No badge |
| Finance | QBO change log (`log`) | Informational: QBO change log is an audit history. | No badge |
| Finance | Tool Accounts (`tools`) | Informational: Account reference view; no pending Tom decision state. | No badge |
| Tools | HPWH Sizer (`hpwh`) | Informational: Sizing calculator; no saved approval or review queue in this tool. | No badge |
| Tools | Pipe Pricer (`pipe`) | Informational: Pipe calculator; no record is waiting for Tom in this tool. | No badge |
| Tools | Plumbing Pricer (`plumb`) | Informational: Plumbing calculator; no record is waiting for Tom in this tool. | No badge |
| Tools | Duct Pricer (`duct`) | Informational: Duct calculator; no record is waiting for Tom in this tool. | No badge |
| Tools | Electrical Pricer (`elec`) | Informational: Electrical calculator; no record is waiting for Tom in this tool. | No badge |
| Tools | Energy Credits (`credits`) | Informational: Energy-credit reference; no saved approval queue in this tool. | No badge |
| Tools | HeatWise Load Calcs (`heatwise`) | Informational: External load calculator; records remain in its own workflow. | No badge |
| Tools | Gas to Electric Conversion Codes (`codes`) | Informational: Code reference tool; no saved approval queue in this tool. | No badge |
| Tools | Rebates Tracker (`rebates`) | Informational: Rebate lookup; no saved approval queue in this tool. | No badge |
| Tools | Proposal Catalog (`catalog`) | Informational: Proposal catalog reference; approvals are counted in Sales. | No badge |
| Tools | Quote Request Engine (`quotes`) | Informational: Quote request helper; quote decisions are counted in Sales. | No badge |
| Tools | Permit Desk (`permits`) | Actionable: Permit Desk: open permits with flags. | `BADGE.tools_permits` |
| Tools | Lead-Time Log (`leadtime`) | Informational: Lead-time lookup; actionable alerts are counted in Construction and Service. | No badge |
| Tools | Construction Job Board (`jobboard`) | Informational: Construction job board link; flagged jobs are counted in Construction. | No badge |
| Marketing | Needs you (`act`) | Actionable: Needs you: unsunk content approvals, site fixes, reviews, leads, questions, and high-priority ideas. | `BADGE.marketing_act` |
| Marketing | Content queue (`content`) | Actionable: Content queue: posts pending Tom’s approval. | `BADGE.marketing_content` |
| Marketing | Site health (`site`) | Actionable: Site health: failed checks or scorecard fixes. | `BADGE.marketing_site` |
| Marketing | Leads (`leads`) | Actionable: Leads: recent unsunk web leads. | `BADGE.marketing_leads` |
| Marketing | Review emails (`reviews`) | Actionable: Review emails: proposed drafts awaiting review. | `BADGE.marketing_reviews` |
| Marketing | Ideas (`ideas`) | Actionable: Ideas: high-priority or question-status ideas. | `BADGE.marketing_ideas` |
| Marketing | Systems (`systems`) | Actionable: Systems: findings awaiting Tom. | `BADGE.marketing_systems` |
| Marketing | How We Stand Out (`standout`) | Informational: Positioning reference page. | No badge |
| Marketing | Uniforms (`uniforms`) | Informational: Uniform ordering reference page. | No badge |
| Bonus | Bonus review (`review`) | Informational: Bonus Review is a scorecard view; it has no separate Tom approval state. | No badge |

### Dynamic Wrap-Up routes

The live Wrap-Up document currently exposes Tom, Josh and Lucas action lanes. Tom actions and crew follow-ups assigned to Tom are counted; Josh and Lucas lanes are delegated work and informational. My week independently counts Tom-owned actions. Other score, schedule, readiness and full-document routes are informational.

| Sub-tab | Actionable count | Badge source |
| --- | --- | --- |
| Tom's actions (`al-tom`) | Open TOM-owned action rows | `WR.model.actions`, owner TOM |
| Josh's actions (`al-josh`) | Informational: this lane is delegated to Josh | No Tom badge |
| Lucas's actions (`al-lucas`) | Informational: this lane is delegated to Lucas | No Tom badge |

### Dynamic Tools catalog

The runtime catalog replaces the fallback Tools list. All catalog entries were classified; Permit Desk is actionable and reads the Construction permit exception source. The other entries link to calculators or reference pages, so they have no Tom-action queue.

| Tool | Actionability |
| --- | --- |
| HPWH Sizer (`hpwh`) | Informational: Sizing calculator; no saved approval or review queue in this tool. |
| Pipe Pricer (`pipe`) | Informational: Pipe calculator; no record is waiting for Tom in this tool. |
| Plumbing Pricer (`plumb`) | Informational: Plumbing calculator; no record is waiting for Tom in this tool. |
| Duct Pricer (`duct`) | Informational: Duct calculator; no record is waiting for Tom in this tool. |
| Electrical Pricer (`elec`) | Informational: Electrical calculator; no record is waiting for Tom in this tool. |
| Energy Credits (`credits`) | Informational: Energy-credit reference; no saved approval queue in this tool. |
| HeatWise Load Calcs (`heatwise`) | Informational: External load calculator; records remain in its own workflow. |
| Gas to Electric Conversion Codes (`codes`) | Informational: Code reference tool; no saved approval queue in this tool. |
| Rebates Tracker (`rebates`) | Informational: Rebate lookup; no saved approval queue in this tool. |
| Proposal Catalog (`catalog`) | Informational: Proposal catalog reference; approvals are counted in Sales. |
| Quote Request Engine (`quotes`) | Informational: Quote request helper; quote decisions are counted in Sales. |
| Permit Desk (`permits`) | Actionable: Permit Desk: open permits with flags. |
| Lead-Time Log (`leadtime`) | Informational: Lead-time lookup; actionable alerts are counted in Construction and Service. |
| Construction Job Board (`jobboard`) | Informational: Construction job board link; flagged jobs are counted in Construction. |

## Behavior and verification

- Each actionable sub-tab receives its own count badge. Zero hides the pill badge. The parent section count is the sum of the displayed actionable sub-tab counts; aggregate "Needs you" tabs can overlap their detail tabs, so the section sum is a navigation total, not a unique-record total. Red marks outstanding Tom action; near-term due badges stay neutral when not overdue.
- The background pass reuses the existing email, To Do, work, incidents, findings, content, review, lead-time, permit, bid, finance and report sources. It refreshes at the normal interval and on manual refresh. Successful Graph writes, queue writes and action clicks invalidate cached badge sources and repaint the nav without a page reload.
- Timecard exception reports have a "Mark reviewed" action. Its acknowledgement is stored locally in this browser, so it does not synchronize across Tom's devices.
- `node tools/test-badge-inventory.cjs` passed: 75 live sub-tabs, 14 catalog tools, actionable source declarations, informational reasons, and dynamic Wrap-Up/Service/Bonus coverage.
- Browser fixture `node review/round10/capture.cjs` passed at 390 x 844 and 1280 x 900. The timecard badge changed from 1 to hidden after the review action without a reload.
- Screenshots use synthetic demo data: [phone-390.png](review/round10/phone-390.png), [desktop-1280.png](review/round10/desktop-1280.png). They validate badge presentation, not live mailbox or SharePoint counts.

## Remaining acceptance

- Sign in on Tom's installed app and compare the background counts with live To Do, mail, management, QBO, lead-time and construction sources.
- Decide whether timecard review acknowledgements should be stored in a shared list instead of this browser’s local storage.
- Review and merge the Round 10 PR; this change has not been merged.

