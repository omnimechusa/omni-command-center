# Round 50 scope from main 07d2826 v165
PC paths below start at C:/OmniAgent. No changes to other routes, order, counts or palettes.
|Item|Files and functions|Visible change|
|---|---|---|
|A1-5 B1-3|cc-ui/core.js, design39.js, board.js, finance.js, ops.js, core.css, design39.css, review.css, card and bubble renderers|Compact wrapping facts and dated due states on named cards only. Preserve mail, chat, tables, lists and long text.|
|C1-3|app2.js, app3.js, app4.js, app24.js, app34.js, cc-ui/board.js, design39.js, design39.css, Needs and task rows|Full-width items, title then inline controls and facts.|
|D1-3|ops24.js, app24.js, app34.js, cc-ui/board.js, ops.js, design39.js, design39.css, task, material and route renderers|Shared task lines and compact orders. Service daily links open visits.|
|E1-3|PC maint/buildops_ui.py calendar_extras, cc-ui/ops.js, design39.js dispatch|Holiday cards by person in both calendars. Retain header only above grid.|
|F1-4 G1-7|PC private/buildops-forms40/pull.py, allprojects.py, maintenance.py, download.py, report refresh and manifest indexing, ops24.js, app24.js, app34.js, cc-ui/ops.js, board.js, design39.js, design39.css report and form views|Lazy photos and verified coverage, job links to sorted Forms tabs, flags, badge and Handled history.|
|H1-4 I1-4|PC finance-data/commissions43.py history, payouts.py publication, cc-ui/finance.js, design39.css summary and marker cards|Exact history, retained rows with warning, projections separate from owed, compact cards and marker details.|
|J1-4|PC manager-kpis/manager_kpis.py bid evidence, cc-ui/finance.js markers|Show send source, latest deadlines and empty weeks.|
|K1-6|PC incidents/pull_incidents.py, runner/src/cloud_claim_schema28.py, cloud_claim_broker28.py, qualification review and requests, app2.js, app3.js, app4.js, app24.js incident actions|Persistent approval state and receipt-based recovery with times.|
|L1-3|PC command-center24/pc24.py parking, tools/pc24.py, app24.js, cc-ui/board.js|Preserve taps and show distinct active ideas with facts.|
|M1-6|tools/locked/round50.cjs and directly superseded assertions, package.json, RULES.md, TEAM-BOARD-CHANGES.md, private REPORT-50.md|Lock changes, compare routes and validate team isolation before v166.|
E and D3 also require tools/pc27/buildops_ui.py (deployed pull source) and app31-service.js (Today and Service navigation). I4 replaces the progress assertion in tools/locked/manager.cjs.
C3 requires round37.css for the existing task disclosure divider and app35.js for the move control. D3/G require app35.js, lib/profiles18.js, app.js and app3.js for navigation, profile permissions and existing forms.
F/G require PC maint/pull.py to refresh the index, app17.js for visit groups, app5.js for viewer scope and app27.js for lazy image loading. L uses app18.js and app27.js for idea rows.
F extends tools/test-photo-compatibility27.cjs with the shared UI and photo-index fixture for existing lazy metadata checks.
D3/G2 update tools/locked/frame.cjs expected menu sequence, lib/teams21.js team navigation and tools/locked/forms.cjs fixtures. M updates tools/locked/baseline.json only after rule review.
G2 also updates tools/test-ui38.cjs tab expectations. G7 app4.js refreshes form counts.
K1-5 use PC cc-queue-wake/cc_queue_watch.py for the fixed watcher loop, runner/src/cloud_claim_transport28.py for authoritative plan resolution and the nine 12/22 records in boards/cc/inbox.json for honest closure. E filters Office/Overhead to regular dispatch staff per Tom follow-up.
K5 restore missing pywin32 runtime for existing shift owner checks in runner/.venv28 (same version as working PC Python). M4 tests in tools/test-team-access24.cjs now require Finance denial for Lucas and Josh.
M4 align boards/people/lucas.barker@omnimechusa.com.json and boards/people/josh.beggs@omnimechusa.com.json with Finance denial. K2/3 runner/src/cloud_claim_worker28.py is the continuously waking PC loop for fixed receipt checks.
M4 tests in tools/test-round21.cjs require explicit denials for Lucas and Josh while retaining the team operations projection.
M4 update tools/test-restore22.cjs to assert the same two Finance denials. K2 independent PC incidents/repair_requests.py and one-minute recurring task, isolated from the broker.
G1 PC private/buildops-forms40/forms_refresh.py reuses captured query templates, writes status and job state separately from retained rows. M6 index.html, sw.js, lib/update25.js, manifest.webmanifest, version.json and tools/test-round25.cjs carry v166.
M6 cc/lib/ccv.js native view uses the same shell asset version.
