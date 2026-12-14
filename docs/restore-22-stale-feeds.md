# R22 feed freshness

Observed 2026-12-14T07:01:28.333Z. Browser fetch time is not producer freshness. Last good source data is retained. An unverified producer/cadence is identified explicitly below. Claude scheduled jobs remain disabled per Tom’s 12/13 instruction; resumption is Tue Dec 15 at 08:00 PT. No schedule was changed. The PC job names below were checked against the local task/action inventory; the numerical cadence is the display policy, not proof of a successful writer run.

46 stale/unverified feeds out of 105 observed sources.

| Feed | As of | Cadence, hours | Writer |
|---|---|---|---|
| assistant/todo-snapshot.json | 2026-12-14T06:30:08.6420193Z | 0.5 | Power Automate: Assistant - To Do snapshot |
| boards/cc/chatnames.json | 2026-11-29T23:00:00Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/cc/chats-meta.json | 2026-12-11T02:53:49.392624+00:00 | 13 | PC chat-list producer (05:52 / 18:52); Claude chat task disabled |
| boards/cc/chats.json | 2026-12-11T02:54:19.000Z | 13 | PC chat-list producer (05:52 / 18:52); Claude chat task disabled |
| boards/cc/fieldreports-media.json | 2026-12-12T18:00:06.903946+00:00 | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/cc/inbox.json | 2026-12-09T01:34:07.408711+00:00 | 1 | PC: Omni CC queue watch; judgment work needs Claude |
| boards/cc/incidents-decisions.json | 2026-12-10T04:00:06.791Z | 1 | PC: Omni incidents pull |
| boards/cc/incidents-feed.json | 2026-12-12T18:30:01Z | 1 | PC: Omni incidents pull |
| boards/cc/replymeta.json | 2026-12-08T05:25:58Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/cc/rlearn.json | 2026-11-25T03:39:04.377Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/cc/SIG-BLOCK.html | 2026-12-05T05:42:28.135Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/cc/work.json | 2026-12-04T08:41:07.430Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/content/findings.json | 2026-12-10T08:14:44Z | 24 | Producer unverified — inspect source writer log; daily freshness check |
| boards/content/ideas.json | 2026-12-09T23:54:51.000Z | 24 | Claude: Marketing / Evening shift, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/content/phototrace.json | 2026-12-02T03:45:00Z | 24 | Existing photo provenance publisher; exact writer task unverified |
| boards/content/posts.json | 2026-12-11T19:49:24.000Z | 24 | Claude: Marketing / Evening shift, disabled since Dec 10; PC content push/watchdog do not author these feeds |
| boards/content/questions.json | 2026-12-11T19:49:24.000Z | 24 | Claude: Marketing / Evening shift, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/field/reports.json | 2026-12-12T14:21:53Z | 1 | PC: Omni Field Reports / Omni field report media |
| boards/finance/ar-latest.json | 2026-12-12T13:20:04.978285+00:00 | 24 | PC: finance-data/ar_latest.py (daily report ingestion) |
| boards/finance/paymix-pc.json | 2026-12-07T13:30:34.645Z | 24 | PC: OmniAgent paymix |
| boards/finance/pl_class.json | 2026-11-26T05:50:00-08:00 | 24 | PC: finance-data/plclass.py (published class P&L) |
| boards/finance/qbo/live.json | 2026-12-14T03:10:55Z | 2 | PC: Omni QBO live |
| boards/finance/scorecard/jobs.csv | 2026-12-12T12:32:14.879Z | 24 | PC: OmniAgent scorecard |
| boards/finance/scorecard/nonbilled.csv | 2026-12-12T12:32:14.874Z | 24 | PC: OmniAgent scorecard |
| boards/finance/scorecard/openwork.csv | 2026-12-12T12:32:14.863Z | 24 | PC: OmniAgent scorecard |
| boards/finance/scorecard/projects.csv | 2026-12-12T12:32:14.869Z | 24 | PC: OmniAgent scorecard |
| boards/finance/scorecard/summary.csv | 2026-12-12T12:32:14.857Z | 24 | PC: OmniAgent scorecard |
| boards/leadtime/alerts.json | 2026-12-11T22:10:00.843Z | 12 | PC: Omni Lead Times / Afternoon / Needs |
| boards/leadtime/items.json | 2026-12-11T22:10:00.843Z | 12 | PC: Omni Lead Times / Afternoon / Needs |
| boards/marketing/ref.json | 2026-11-22T03:48:07.520Z | 24 | Claude: Marketing / Evening shift, disabled since Dec 10; PC content push/watchdog do not author these feeds |
| boards/marketing/reviews.json | 2026-11-24T00:23:15Z | 24 | Claude: Marketing / Evening shift, disabled since Dec 10; PC content push/watchdog do not author these feeds |
| boards/metrics/departments.json | 2026-12-12T12:30:01.380778Z | 24 | PC: Omni Maintenance Pull + OmniAgent scorecard + Omni QBO live |
| boards/proposal/bids.json | 2026-12-12T01:15:07Z | 24 | PC: Omni Bid Board scan AM / PM + advance |
| boards/proposal/catalog.json | 2026-12-11T16:40:00Z | 24 | Claude: Bid Board / Follow-ups, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/proposal/crm.json | 2026-12-12T01:15:07Z | 24 | Claude: Bid Board / Follow-ups, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/proposal/filing.json | 2026-12-11T15:35:00Z | 24 | Claude: Bid Board / Follow-ups, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/proposal/followups.json | 2026-12-12T02:20:12.357Z | 24 | Claude: Bid Board / Follow-ups, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/proposal/jobs.json | 2026-11-25T02:57:52.124Z | 24 | PC: Omni Bid Board scan AM / PM + advance |
| boards/proposal/meta.json | 2026-12-11T20:15:00Z | 24 | Claude: Bid Board / Follow-ups, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| boards/qbo/batches.json | 2026-11-26T04:23:34Z | 24 | Existing QBO change-log exporter; exact writer task unverified |
| boards/reports/items.json | 2026-11-26T06:54:06Z | 24 | Existing report-mail importer (saved Daily / Thursday / Timecard reports) |
| boards/spend/flags.json | 2026-12-12T06:41:38-08:00 | 24 | PC: Omni Spend Watch / health |
| boards/spend/recs.json | 2026-12-12T06:41:38-08:00 | 24 | PC: Omni Spend Watch / health |
| boards/spend/status.json | 2026-12-12T06:41:39-08:00 | 24 | PC: Omni Spend Watch / health |
| permits/desk-data.json | 2026-12-04T22:20:00Z | 24 | Claude: Permit Desk, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
| wrapup/wrapup.html | 2026-12-07T18:37:34.703Z | 24 | Claude: Construction Weekly Wrap-Up / Midday shift, disabled since Dec 10; resumes Tue Dec 15 08:00 PT |
