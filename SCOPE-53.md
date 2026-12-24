# Round 53 scope — 2026-12-23
Source: CODEX-ROUND53.md supplied in dispatcher brief. Local source work only; host owns git, installs, execution of tests, screenshots, review and PR.

| Item | Files / functions permitted | Visible change |
| --- | --- | --- |
| 1 | cc-ui/core.js: CardFrame, frameCards, ItemCard; cc-ui/board.js: frames/cardFacts; cc-ui/design39.js: cards/decorate; cc-ui/design39.css: shared frame regions | One fixed frame per section; two-line titles, fixed facts and notes, pinned footer; full notes and folds in existing sheet without changing geometry. Tables, charts, schedule, Tools calculators and real email reader excluded. |
| 2 | app17.js: strip/visitReports17/showReportBody; app5.js: fieldMedia1204/fieldPhoto1204; app3.js: field report cards; cc-ui/core.js: PhotoBox; cc-ui/design39.css: photo grids | Report grids use two columns at 900+, one below; three photo columns, one scrolling row, all images and coverage-aware empty boxes. All previous reports available in dialog. |
| 3 | cc-ui/core.js: bubbles/frame facts/notes labels; cc-ui/board.js: cardFacts; cc-ui/email.js: inboxCard/emailFrames; cc-ui/design39.js: card conversion | Individual short facts and email summaries/suggested answers become bubbles. Preserve prose, message body and inputs. |
| 3b | lib/tool-catalog.js: fallback; lib/native-tools.js: mount/decorate; tools/locked/frame.cjs: expected tools | Crane Pricer row; native A–G sections retain individual card surfaces. Native host added because it owns tool rendering; no math/data edits. |
| 4 | tools/locked/round53.cjs (new contract); package.json: test:locked/version; tools/locked/round50.cjs and tools/locked/contracts.cjs only if an assertion explicitly enforces replaced height/photo rules; tools/locked/baseline.json | Synthetic browser contract at 1440/1024/390, both themes, report fixtures and named page kinds. No unrelated test changes. Baseline refresh only changed existing entries. |
| 4.6 | version.json, sw.js, index.html, manifest.webmanifest, package.json, lib/update25.js BUILD, cc/lib/ccv.js VER, app17.js shared21 query, tools/test-round25.cjs | Raise v168 to v169 in release owners. |
| Ledger | SCOPE-53.md, RULES.md | Retain history, mark superseded content-height/two-photo rules, document implementation and unverified host work. |

No deletes, external writes, sends, git, network, test runs or installations. No separate deliverables. Existing AGENTS.md already contains section 6 and stays unchanged.

Item 2 addendum: app31-pages.js photoStrip is the other shared photo renderer used when report photos appear on named card pages. Use CCUI.PhotoBox and retain the existing photo viewer/lazy loading. Item 4 addendum: lib/layout21.js is permitted only if a layout schema constant exists; no unrelated preference reset is planned.

Item 1/2 addendum: app3.js X.openForms opens the same read-only form list in the existing sheet; app17.js construction_checkins lists complete history in the shared fold. These are named Forms/Previous reports behavior, not new navigation or data work.
Item 4 addendum: tools/locked/round51.cjs has a source-token assertion requiring morePhotos, which R53 section 2 explicitly removes. Replace only that token with CCUI.PhotoBox; preserve its coverage, viewport and native-tool assertions. tools/locked/round50.cjs similarly replaces only the i<4 / Not pulled yet photo tokens with PhotoBox / Photos not pulled yet. New round53 browser checks enforce complete photo membership.
Layout schema note: lib/storage23.js is not changed. Its current migration clears saved subtabs and drawers; R53 explicitly locks navigation and existing page behavior. No card dimensions are stored there.

Item 1 addendum: app3.js cPermitCard, construction_act inspection card, construction_jobs description and permits_insp notes retain full source text instead of pre-render text slices. Shared fixed notes/See more owns overflow; no records, ordering or action payloads change.

## Source self-review and host handoff
Status: blocked on host verification/publication. No test, browser, git, network or install commands were run by this worker. No page is certified done.

| Named area / page kinds | Authored coverage | Still required from host |
| --- | --- | --- |
| Construction Field Reports, Job/Visit Reports | Actual renderer functions with synthetic reports and all six photo counts | Execute contract; open full routes and compare desktop/phone with v168 and the required historical baseline |
| Service Visit Reports, Maintenance Reports | Actual renderer functions with synthetic reports and all six photo counts | Execute contract; verify coverage wording and actual forms dialog |
| Construction Forms, To Do, Daily Check-Ins, KPI reports, Permits, Materials, Closeout | Shared owner fixtures for each named kind | Full renderer integration, data-preservation and screenshot comparison |
| Service Dispatch cards, Quotes, Agreements, Callbacks, Forms, Materials | Shared owner fixtures for each named kind | Full renderer integration; preserve schedule/table exclusions |
| Command Needs You, To Do, Work, Personal, Incidents, Ideas/Parking, Systems, Email cards | Shared owner fixtures for each named kind; message/input preservation checks | Full route review, conversation behavior and actual email metadata integration |
| Sales and all Marketing page kinds | Shared owner fixtures by page kind | Full renderer integration, existing column counts and controls |
| HR, Permits, Finance, Bonus cards | Shared owner fixtures by page kind; tables excluded | Full renderer integration including authorized private owner views; no private data in public evidence |
| Crane Pricer | Catalog/frame entries and synthetic A-G native section check | Inspect live source markup, execute native test and confirm unchanged calculator behavior |

| Prove-it item | Source result | Verification status |
| --- | --- | --- |
| 1-4 | Shared frame, dialogs, lossless notes, complete photo boxes and bubble checks authored | Unexecuted; complete page-renderer integration remains open |
| 5 | Only R50 four-photo token pair and R51 morePhotos token replaced; ledger identifies supersession | Both suites pending host |
| 6 | Nine version owners changed to v169; baseline refresh limited to changed entries | Host release review pending |
| 7 | Browser tests use page.route and https://board.example/ before sessionStorage | Unexecuted |
| Visual comparison, every route at 1440/390 | No screenshots produced, no live or historical version fetched | Pending host; no visual difference has been certified |
| One PR against main | Worker has no git/network authority | needs_tom: after host checks, click GitHub Compare & pull request, select main as the base, then click Create pull request |

NOT ASKED FOR: no unrelated repair attempted. Existing layout-schema migration resets subtabs/drawers and remains untouched to preserve R53 navigation scope; the conflict with R27-A5 is recorded OPEN in R53-4E. Complete business-data reconciliation, protected systems and live publishing are outside this worker's authority.

## Finish by the board chat, 2026-12-23
Added from Tom's 5:18 PM note: every text line on a card in a bubble (cc-ui/core.js noteBubbles, cc-ui/design39.css), equal height by the tallest card instead of fixed 400 to 720 px heights, Lexend titles (fonts/). lib/tool-catalog.js and tools/locked/frame.cjs were put back to main. tools/test-photo-compatibility27.cjs only gained the PhotoBox stand-in. All checks were run after these edits.
