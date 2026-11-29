# Omni Command Center (phone app)

Installable home-screen app (PWA) for Tom's Command Center. Plain HTML/JS, no server, no build step.
Every read uses the signed-in person's own Microsoft 365 login (Microsoft Graph, delegated).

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
