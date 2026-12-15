# Round 24 — v57 candidate

Draft PR [#31](https://github.com/omnimechusa/omni-command-center/pull/31). Branch `round24`, based on main `d5ee357` (v56). Built on **DESKTOP-8GPDPU7**, December 14, 2026 PT. **Not merged or deployed.** This report distinguishes software verification from authenticated acceptance. Remaining live acceptance failures are listed below; this is not a claim that every Tom rule passed.

## What changed

- Replaced the R18 Inbox wrapper with the reply queue, full suggested-reply fields, signature, thread grouping, filing suggestions and in-place actions. Preserved the draft-only R19 Power Automate route; no send endpoint was added.
- Today is a colored box grid; Work/Personal show complete message exchanges when exported, chat actions and a project drawer. Ideas has the same project picker. Wrap-Up navigation is redistributed; Admin holds the internal pages. Removed unknown badges and the overdue-feed line from Today.
- Fixed Lead Times token acquisition to reuse already-granted `Files.ReadWrite.All`, then attempt the narrower delegated `Files.ReadWrite` permission with one guarded interactive approval. Removed the timestamp-only no-op comparison that could discard edits made within the same clock tick. The save still uses an ETag upload session and read-back.
- Restored real Job Board loading: the newest directory may contain only `status.json`; the loader now walks back to a nonempty `board-data.txt`/`.js` publication. It no longer treats a status-only directory as a board.
- Repaired content-photo paths and authenticated image loading. All native tools retain their calculation code; their shared host now contains its own scrolling instead of widening the page. White entry boxes replace the old dark/gray entry rules.
- Applied the four-person access lock to the presets, actual profiles, boot and later wrappers. Stale profile files cannot restore Bonus, scoring Review, owner finance or another person's folder. Lucas's configured list is Tasks. Team first writes create their own folder; their list picker persists to their settings. Team Email uses the same reply queue with their own `/me` mailbox, folders and signature. Shared Field Reports, photos and tool assets are readable; the remaining Tom/finance/assistant/other-person boundaries stay closed.
- Extended the existing PC Parking Ingest hook with GET-only saved-report import, additional idea sources, a scoring-free team wrap-up projection, two-seat chat export and a guarded deferred-request release step. No new scheduled Claude run was created or fired. The existing content-push `--schedule` entry now routes to the existing Meta adapter; its Meta settings are missing, so no social post was published.

## Live proof and limits

The existing **self-only** Inbox message was used for a draft test instead of sending a new test email. The R19 request received a Power Automate `drafted` receipt at **2026-12-15 05:40:36Z**. A subsequent Graph GET verified `isDraft`, only self recipients and Tom's complete signature. [Receipt](docs/draft-proof24.json). The browser two-tap/request/receipt path also passed in an isolated temporary overlay: [software proof](docs/evidence-24/draft24-software.json). Agent email sends: **0**. The new suggested reply shown in the screenshot is one grounded bootstrap suggestion; it is labeled as such, not presented as a completed Claude shift.

The report importer performed real Outlook GETs, imported **73** matching daily/Thursday/timecard messages and retained **81** report records including the original eight. Excel attachments are saved and rendered as tables. A second real pass found the same 73 messages and added zero duplicates. Original source dates remain on each report. Two eligible self/flagged idea emails were added. Four initially overbroad Sent-mail candidates were withdrawn with audit notes after tightening the self-addressed test; source emails were untouched.

Resolved by add-on #3 at 2026-12-15 08:29:39Z: both credentials Tom saved were read unchanged; 63 chats and full latest messages exported successfully. The missing-session statement in the original run is superseded. Scheduled completion remains unproved.

The existing `\Omni Parking Ingest` task has Password logon. At 23:02 PT it still reported last run **19:37:43**, result **0**, and **40 missed runs**. An explicit Start request did not produce a new completion. Adding the requested daily trigger times failed with **0x8007052e**; the task definition was not replaced. This does not establish that its stored password is wrong; updating the registration requires credentials. The PC importer was verified by direct runs, but its next scheduled completion is unproved. The prepared local credential script preserves the actions/triggers and adds the three chat times. Windows also returned no console-input timestamp during the desktop-observation probe; deferred requests remain pending in that case, with an explicit Start now action available in Work/Personal.

This tool session has no supported installed-app/browser interaction control. The recorded delegated PC Graph account is **tcm@ only**, with mail/calendar permissions rather than the Command Center's Files/Tasks token. Therefore real installed-app tcm@/team sign-in screenshots and real Lead Times/To Do write acceptance were **not performed**. The screenshots below are clearly labeled software checks; no team credential or session was invented.

## Tests and screenshots

- `npm test`: PASS on Windows, including R17–R23 checks, R24 behavior/auth tests, **340 per-profile access-boundary assertions**, persisted role/profile comparisons and **10 PC-writer tests**.
- Owner browser: **23 route/viewport cases**, 1440×900 and 390×844, no page errors, rendered source-error cards or document overflow. Uses real synced sources plus an earlier bounded, read-only tcm@ Graph export; writes use a temporary overlay.
- Team browser: **40 views / 4 profiles**; exact main tabs, own reply-queue UI, shared Field Reports, native Pipe tool, persisted list choice and first-write folders; no page errors or overflow. Personal Graph rows are synthetic. This is not recorded-token or real sign-in acceptance.
- Lead Times: **9 upload-session/edit/read-back cases** in the isolated overlay: date, +1/+7/+14/+30, owner, status, Order complete and Cancelled. [Result](docs/evidence-24/lead24-software.json). This is not a live SharePoint edit.
- Numeric gate: **18/18** comparisons, nine real native tool sources at 390/1440; numbers, inputs and saved records unchanged; no overflow or page errors. [Result](docs/evidence-24/tools-parity.json).
- Owner exception save/reopen regression: PASS using a private overlay. R24 collapse/unknown-badge desktop and phone regressions: PASS. Existing Meta missing-config/no-Buffer tests: PASS (2 tests).

All captures are in SharePoint `Claude outputs/cc-fixes-1204/shots-24/`. The repository is PUBLIC: board images remain in authenticated SharePoint, linked below; only test metadata is committed. **Software evidence, not installed-app screenshots:**

| View | 1440 | 390 |
|---|---|---|
| Today | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-today.png) | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-390-command-today.png) |
| Email, filled suggestion/signature | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-email.png) | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-390-command-email.png) |
| Work | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-work.png); full live human and assistant bubbles after the successful two-seat export | — |
| Personal | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-personal.png); same live-message limit | — |
| To Do | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-todo.png) | — |
| Ideas picker | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-ideas-parking.png) | — |
| Lead Times | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-construction-leadtime.png); overlay write only | — |
| Bonus | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-bonus-construction.png) | — |
| Sales | [Screenshot](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-sales-act.png) | — |
| Team Email / tab list | [Lucas policy + synthetic own mail](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-team-lucas-command-email.png) | — |
| Team Field Reports | [Real shared source](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-team-lucas-construction-field.png) | — |
| Team tool | [Real Pipe source](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-team-lucas-tools-pipe.png) | — |

## Feed continuity

The full before/after table and badge audit are generated below from the saved pre-round inventory and verified outputs. A new file modification time is never used to claim a new business-source date. In particular the wrap-up link repair did not create a new week, and one reply suggestion did not complete the Inbox backlog.

**12 tracked outputs: 2 verified manual imports (persistent schedule pending), 1 already current, 3 partial repairs, 2 blocked chat outputs, 3 pending shift outputs, 1 event journal.** Admin registry check at 23:17 PT: 105 sources, 57 overdue. After registering 11 new R24 status/profile/projection sources, the 23:37 PT registry check reported 116 sources and 59 overdue. None of those totals is shown on Today.

| File | Last write before (UTC) | Last write after / source (UTC) | Writer | Status / proof / next eligible write |
|---|---|---|---|---|
| boards/cc/replyq.json | 2026-12-08T05:25:03+00:00 | 2026-12-15T05:40:40.444044+00:00; source 2026-12-15T05:40:40.426070+00:00 | Morning/Midday/Evening Reply drafts; PC queue watch on click | PARTIAL: One grounded bootstrap reply added; full backlog not drafted yet; Tue 12/15 05:30 PT, then 12:50 / 19:00 |
| boards/cc/replymeta.json | 2026-12-08T05:26:02+00:00 | 2026-12-15T05:40:40.457099+00:00; source 2026-12-15T05:40:40.426070+00:00 | Same Reply drafts job | PARTIAL: complete=false; one thread checked, no fake completed shift; Tue 12/15 05:30 PT |
| boards/cc/chats.json | 2026-12-11T02:54:19+00:00 | 2026-12-15T08:29:39.823369+00:00; source 2026-12-15T08:29:39.823369+00:00 | Omni Parking Ingest / chat_export24.py, both seats | VERIFIED_MANUAL: 63 chats (18 tcm, 45 engineering); 63 human / 61 assistant messages; two human-only latest exchanges; both credentials unchanged; Existing PC schedule completion remains unproved; no task changes this add-on |
| boards/cc/chats-meta.json | 2026-12-11T02:54:18+00:00 | 2026-12-15T08:29:39.823369+00:00; source 2026-12-15T08:29:39.823369+00:00 | Same PC two-seat exporter | VERIFIED_MANUAL: 63 chats (18 tcm, 45 engineering); 63 human / 61 assistant messages; two human-only latest exchanges; both credentials unchanged; Existing PC schedule completion remains unproved; no task changes this add-on |
| boards/reports/items.json | 2026-11-26T06:54:07+00:00 | 2026-12-15T07:01:55.212898+00:00; source 2026-12-15T07:01:55.205816+00:00 | Omni Parking Ingest / pc24.py Outlook GET importer | VERIFIED_MANUAL: 73 matching messages / 81 rows; repeat run added zero. Scheduled completion still unproved; Manual real GET + read-back at 2026-12-15 07:01Z; scheduled five-minute hook after credential repair |
| boards/qbo/batches.json | 2026-11-26T04:26:22.065650+00:00 | 2026-11-26T04:26:22.065650+00:00; source 2026-11-26T04:23:34Z | omni-common-db authorized batch journal; Tuesday systems-review audit | EVENT_LOG: No new authorized QBO batch. Corrected cadence to on change; original event date retained; Tue 12/15 19:00 PT audit; actual write only on a legitimate batch, no QBO write by agent |
| boards/content/findings.json | 2026-12-10T08:14:58+00:00 | 2026-12-10T08:14:58+00:00; source 2026-12-10T08:14:44Z | Existing systems-review / systems-cards.txt and source drift checks | PENDING: No new approved-finding execution performed; existing source timestamp retained; Tue 12/15 19:00 PT, existing gate applies |
| boards/content/posts.json | 2026-12-15T02:41:12+00:00 | 2026-12-15T02:41:12+00:00; source 2026-12-15T02:41:00.000Z | Existing content-nightly / content-nightly.txt; Meta adapter for approved posts | CURRENT: Already wrote 12/14 18:41 PT before this round; Meta settings missing, no publishing test; Tue 12/15 19:00 PT content check; publisher remains blocked until configured |
| boards/content/ideas.json | 2026-12-09T23:55:07+00:00 | 2026-12-09T23:55:07+00:00; source 2026-12-09T23:54:51.000Z | Existing content-nightly / content-nightly.txt | PENDING: Last-good ideas retained, no new Claude run fired; Tue 12/15 19:00 PT, existing content gate applies |
| permits/desk-data.json | 2026-12-04T22:16:22+00:00 | 2026-12-04T22:16:22+00:00; source 2026-12-04T22:20:00Z | Morning permit-check / permit-check.txt | PENDING: Portal source remains old; no unverified scheduled/passed inspection date published; Tue 12/15 05:30 PT; reconcile Mohammad calendar/portal evidence |
| wrapup/wrapup.html | 2026-12-07T18:37:34.703242+00:00 | 2026-12-15T05:48:57.834658+00:00; source Business week Dec7; link repair only | Midday wrapup-mon-wed / wrapup-mtw.txt (Thu/Fri variants preserved) | PARTIAL: 181 real action-link repairs; business week remains Dec7. Team-safe projection has no scoring tail; Tue 12/15 12:50 PT eligible publication |
| boards/parking/items.json | 2026-12-15T03:37:43.430114+00:00 | 2026-12-15T07:01:55.811548+00:00; source 2026-12-15T07:01:55.809536+00:00 | Existing Omni Parking Ingest, R23 doc sync + R24 idea sources | VERIFIED_MANUAL: Two eligible ideas; original records retained. Scheduled completion still unproved; Manual GET/ingest/read-back 2026-12-15 07:01Z; then existing five-minute task after credential repair |

Writer/procedure edits, with originals under `C:\OmniAgent\round24-backups`:

1. Added `gate/procedures/reply-drafts24.txt`; it requires `tom-live-voice` and `tom-voice-profile.md`, original schemas, all missing Inbox drafts, folder suggestions, merge-before-write and read-back. No sending.
2. Appended its hook and PC writer-ownership rules to `gate/procedures/shift-rules.txt`. Added Morning/Midday/Evening reply jobs to `gate/dayplan.json` and the PC shift config. Existing shift tasks and other job rules were kept.
3. Appended the zero-placeholder/link gate to `wrapup-mtw.txt`, `wrapup-thu.txt` and `wrapup-fri.txt`. Repaired **181** existing `ZZLINKZZ` action prefixes without changing any action ID, field, value or assignee; **0** placeholders remain. GET navigation opens the actual Construction To Do row without mutating it.
4. Registered the new R24 status, project, projection and profile sources in the PC Feeds catalog; corrected QBO batches to an on-change event journal (no business timestamp changed). Appended the Mohammad date/source reconciliation to `permit-check.txt`. The 2028 gas-permit expiry is not an inspection deadline. A real Graph GET found “Mohammad Final” on **August 31, 2026, 08:00 PT**, but later permit evidence still says final not scheduled/completed. The two permits are distinct. No passed status or new current inspection date was invented; the next permit check must reconcile them.
5. PC additions are in `C:\OmniAgent\command-center24\`; the existing `command-center18\parking-ingest18.py` hook and `contentpush\contentpush.py` were backed up before edits. First-write team folders are created by the signed-in person's token, not by a new Claude writer.

## Badge audit

No unknown-value question-mark bubble is rendered. Ideas has no badge. Admin feed counts never contribute to Today. Finance's restricted team pages have no main attention badge. **Original December 14 capture: 0 due pending bids + 87 due/late Tom follow-ups + 3 unresolved Tom decisions = 90.** The add-on recapture is after midnight December 15; date-based counts advance with the day and its current counts are in the badge evidence. The Sales main badge now uses Tom's actionable pending bids + due/late follow-ups + unresolved Tom decisions, rather than all bids. A large overdue follow-up backlog is retained rather than hidden; its exact split is in the evidence below. Bonus counts pending owner exception requests only; no team Bonus badge or route exists.

| Badge | What it counts |
|---|---|
| Command / Today | Deduplicated due/late/needs-you actions rolled up from the visible departments, own Email/To Do, waiting chats, Systems decisions and job-page attention; no overdue feeds |
| Email | Un-sunk Inbox threads requiring reply or filing, not unread messages |
| Work / Personal | Active chats waiting on Tom; moving/done/archived chats excluded |
| To Do | Tom's open due-today/late actions; Waiting on others excluded |
| Construction Needs you | Operational flagged jobs, permits and required/scheduled inspection actions at their existing source |
| Construction To Do | Open operating wrap-up actions; exact original item routes retained |
| Lead Times / Materials | Red/amber item alerts at the source; Today groups these by job |
| Service Needs you / Quotes | Outstanding maintenance/agreements/parts flags and quotes awaiting a decision, using existing R18 guards |
| Sales Needs you | Tom's due pending bids + due follow-ups + unresolved Tom decisions; sent proposals excluded from Pending |
| Sales Pending / Might bid / Follow-ups | Tom's due pending bids; undecided Might bid records; due follow-ups respectively |
| Permits / Inspections / Review | Flagged open permits; required/scheduled inspections; review/correction/resubmittal records |
| Finance Needs you | Existing owner Finance action flags; no owner financial data exposed to teams |
| Marketing Site / Ideas / Systems | Checks needing Tom, open questions needing Tom, and actionable findings; raw healthy checks/content volume excluded |
| Bonus Construction / Service | Pending exception requests for that area; owner only |
| Metrics / Time Cards / HR / Tools | No new volume or unknown badges added; existing explicit actionable inventory preserved |

[Captured badge counts](docs/evidence-24/badge-audit.json). The Windows CI job installs the same openpyxl 3.1.5 used for the verified Excel conversion tests. The existing `lib/badge-inventory.js` and `CCBadgeRoutes21` remain the criterion inventory for unchanged routes.

## Every Tom rule

PASS means the stated implementation/evidence below was verified; FAIL explicitly includes an unavailable live dependency or required acceptance proof. Passing software checks do not turn the separate real sign-in requirement into a PASS.

**Totals: 72 rules; 61 PASS / 11 FAIL (including five add-on rows below).**

| Rule | Status | Where / requirement | Evidence or blocker |
|---|---|---|---|
| G1 | PASS | Freshness/source boxes and identity plumbing leave tab tops | Compact header stamp; source banners removed by app24/team24. |
| G2 | PASS | Collapsible lists; Today open; finished whole cards | R24 collapse browser regression; Email explicitly stays open under B1. |
| G3 | PASS | Action badges only; no unknown bubbles | Numeric/unknown cleanup plus captured criteria/count audit; stale backlog retained. |
| G4 | PASS | White entry boxes, red badges, blocks/ovals, blue refresh, bright green shell and logo | 390/1440 software screenshots; numeric tool gate unchanged. |
| G5 | PASS | Plain-English findings with Fix, Dismiss, Snooze, source and folded diagnostics | app24 error/system/card actions; project routing retains source context. |
| G6 | FAIL | In-place actions on every list item | Mail/To Do/chat/lead actions implemented; comprehensive live action acceptance unavailable, not claimed. |
| G7 | PASS | Feeds, Seats, Dashboards, Systems logs in owner Admin | Command and Tools plumbing routes removed from visible navigation; exact team main-tab tests. |
| COMMAND | PASS | Today, Email, Work, Personal, To Do, Mgmt To Do in order | Owner registered navigation in app24; team own-calendar access is the explicit add-on exception. |
| A1 | PASS | Today box grid and all named categories | Desktop/mobile dashboard renders; optional calendar entries faded/last; Systems only when needed. |
| A2 | PASS | Top four visible; internal scrolling; exact item navigation | Fixed-height boxes and openItem24 item/deep-link highlighting; software views. |
| A3 | PASS | Department Needs you remains and rolls into Today | Existing department renderers plus needs24 and Sales rollup. |
| A4 | PASS | Today badge counts due/late/needs-you, never feeds | Unique action union; overdue-feed headline absent; badge audit. |
| B1 | PASS | Reply queue is Email body; All inbox chip; Drafts button/14 days | 34 reply fields and 34 signatures in software export; uncapped Inbox retained. |
| B2 | PASS | Thread cards, neon day breaks, day/order rules, body and prior Inbox rows | Conversation-ID groups; newest days, ascending time inside each day; single prior-message controls. |
| B3 | PASS | Suggested text/options/questions, signature, draft-only two-tap Reply/Reply all and Save draft | Live self-only R19 drafted receipt and signature GET proof; no sends. Installed-app click acceptance remains TEST2 FAIL. |
| B4 | FAIL | Empty reply field plus Have Claude draft it and response polling | Request and poll are implemented; first new Claude response after this round is not yet verified. |
| B5 | PASS | Drop to bottom resurfaces on newer mail; two-tap Delete | Existing sunk/date and armed delete handlers retained in the restored cards. |
| B6 | PASS | Suggested filing + full picker; mark-read/thread move; precedence; rlearn | Pure precedence tests, Inbox excluded as a filing suggestion, original predictor restored; no customer mail filing was executed. |
| B7 | PASS | Email To Do action, no weekend date | Existing in-card task action and tested workday normalization retained. |
| B8 | PASS | Email badge counts actionable threads, not unread messages | Thread grouping/sunk predicate; count evidence and criterion audit. |
| W1 | PASS | Full last human/assistant bubbles and all reply/decision/archive/drop actions | Live two-seat exporter plus Work/Personal browser bubbles: 63 human / 61 assistant messages, no truncation; two human-only exchanges. |
| W2 | FAIL | PC two-seat chat export, Credential Manager, schedule/refresh and expiry card | Both saved sessions now read successfully and full messages export; existing task scheduled completion and daily trigger registration remain unproved; no task changes allowed this add-on. |
| W3 | FAIL | New-chat drawer, actual projects, now/next-desk and per-card status | Real projects now export from both seats; drawer and requests work in software. Logged-off return/desk release remains unverified. |
| W4 | PASS | Current seat wherever a seat is shown | Seat preserved on exported projects, new requests and existing-chat replies; team chip uses current Microsoft identity. |
| T1 | PASS | Own due/late first, upcoming after; Waiting on others drawer; no source headline | Owner To Do grouping and live-action handlers; software render, source cleanup. |
| T2 | FAIL | Persistent live tcm@ To Do edits; Mgmt assignee sort/chips | Existing Graph actions and assignee presentation retained; no real Tasks token/write acceptance in this session. |
| I1 | PASS | Ideas project picker for existing/new ideas, deferred desk queue | Picker screenshot and queue schema; explicit Start now available while automatic release is blocked. |
| I2 | PASS | Parking doc, phone notes, tagged To Do, self/flagged idea mail, self-texts; source labels | Existing ingest extended, exact self-text matching tests, two verified email ideas; persistent task issue separately D3/W2. |
| WRAP-HOMES | PASS | Remove Wrap-Up main; one home for actions/week/orders/permits/score; Full wrap-up link | R24 section-filtered fold-out tables; actions/person chips in Construction To Do; score only in Bonus. |
| WRAP-LINKS | PASS | Repair 181 placeholders and keep real row actions | 181 prefixes repaired with original IDs/fields/values intact; zero placeholders; GET never mutates. |
| C1 | PASS | Exact 13 Construction sub-tabs and report moves | app24 navigation; daily check-ins/exception reports in Construction; legacy aliases retained. |
| C2 | FAIL | All Lead Times edits save for tcm@ with valid consent and read-back | 9 isolated upload/read-back cases pass; actual installed-app Files token/write acceptance unavailable. |
| C3 | PASS | KPIs cards/list; bonus review in Bonus; Spend flags/recommendations one view | Existing shared KPI/spend renderers retained; layout/software and regression checks. |
| S1 | PASS | Preserve maintenance/dispatch/jobs/agreement/material/quote/callback/spend/metrics/cards/review; add Lead Times/Leads | Owner routes retained; native Service lead and existing drawer; team scoring Review removed by explicit add-on. |
| S2 | PASS | Fix Bonus Service Job Board not_found | All publish folders searched for actual nonempty board-data; status-only Dec14 folder skipped; real-source software render. |
| P1 | PASS | Permits/Inspections/Review/Portals; chronological inspections; readable portal refresh controls | Original permit actions plus date-priority fix, no expiry-as-inspection-date; software source render. |
| P2 | FAIL | Resolve Mohammad final date | False permit-expiry deadline removed. Aug31 calendar and later not-finaled permit evidence conflict; next permit writer must reconcile, no date invented. |
| P3 | PASS | Refresh button per portal card | Existing portalRefresh18 retained and visible; it reloads the published portal feed, not an unauthorized portal submission. |
| SL1 | PASS | Sales order/Needs/Pending/Might bid/Follow-ups/Submitted/Open jobs/On hold; Leads drawer | Owner route order plus restored jobs route; source render and badge audit. |
| SL2 | PASS | Bellevue sent detection; CRM queue/Filing buttons at Submitted end | Verified _sent proposal takes priority; stale matching meta alerts excluded; CRM/Filing/Catalog/source controls kept. |
| F | PASS | Keep Finance, drop nothing | Existing Cash/A-P/Plan views and aliases retained; restricted team boundary tests remain closed. |
| M1 | PASS | Marketing order, content photo fix and Site/Stand Out highlights | Owner order; authenticated photo path repair; existing Stand Out in Site. |
| M2 | PASS | Review emails Delay 2 weeks; Ideas/Systems/Leads last; action-only site badge | R18 delay handler retained; marketing-only Systems findings; no global internal log tab here. |
| M3 | PASS | Social workflow uses Meta Business Suite, no new Buffer build | Planner button and existing task --schedule to Meta adapter; no provider call in this run; missing Meta config remains a blocker. |
| TL | PASS | One native tool style; numeric gate unchanged | 18/18 native tool comparisons, scoped overflow fix; all current tool asset paths allowed to every profile. |
| HR-BONUS | PASS | Preserve owner HR/Bonus with action badges | Owner exception save/reopen passes; no team Bonus/scoring data or controls. |
| D1 | FAIL | Reply drafts flow in all three shifts, Tom voice, schemas and existing queue watch | Procedure/job hooks saved, one real bootstrap suggestion and draft receipt; full missing-Inbox drafting awaits next shift. |
| D2 | PASS | Fresh chat list plus complete last messages | 2026-12-15 08:29:39Z manual two-seat export; 18 tcm + 45 engineering, UTF-8 credentials unchanged. |
| D3 | FAIL | Saved-report importer running and scheduled logged-off | 73 real messages imported, 81 rows, XLSX tables and repeat dedup verified; existing task hook deployed, next scheduled completion not proved. |
| D4 | PASS | Identify/confirm QBO/content/permit/wrap writers; prove write or report timed pending | Full before/after and next-window table below; none of the pending source writes falsely marked complete. |
| D5 | PASS | No 49-feeds-overdue Today line; owner Admin only | Today and exact team Admin denial tests; Admin Feeds retained. |
| TEST1 | PASS | npm test on Windows; update obsolete tab expectations | Full suite plus exact team policy tests; R21 layout expectations updated for R24 rules. |
| TEST2 | FAIL | Real installed-app tcm@ desktop/phone and real Lead Times write screenshots | 20+ software route captures are separate evidence; native sign-in/control tool unavailable, Files/Tasks token unavailable. |
| TEST3 | PASS | Every Tom rule with location, PASS/FAIL and evidence | This matrix plus five add-on rows and source/evidence tables; failures explicit. |
| TEST4 | PASS | v57, shell-only FILES and shared change notice | All shell query/native versions aligned; four new shell assets only; dated SharePoint notice. |
| SHIP1 | PASS | Branch round24 from d5ee357; v57 output | Git base and version checks; no merge. |
| SHIP2 | PASS | Root REPORT-24.md, evidence and source continuity | This report, authenticated SharePoint captures and committed test metadata. |
| SHIP3 | PASS | Preserve R17-R23 guards/features and open blockers | Existing npm/regression suites; no source-dependent R21 blocker relabeled done. |
| SHIP4 | PASS | No BuildOps/QBO/mail send writes or scheduled Claude task changes | GET-only PC importer; draft-only Mail actions; procedure/job-list edits only; no run fired by agent. |
| TEAM1 | PASS | Each team mailbox uses /me and same reply queue; Tom paths blocked | Per-person boundary tests and synthetic-own-mail browser cards; real team token acceptance separately FAIL. |
| TEAM2 | PASS | Shared Field Reports/service index/photos for operating roles | All four guard tests; four real shared Field Reports software views. |
| TEAM3 | PASS | Inline shared tools and add-on source paths allowed for every person | All named tool guards, shared21 path tests, four native Pipe views; shared writes still refused. |
| TEAM4 | PASS | Owner-only Bonus, scoring Review, exceptions and team-score data | Exact main sets, path denials, recursive native projection (including Service scoring, points, pool and scoring PDFs) and team-safe wrap-up; owner regression retained. |
| TEAM5 | PASS | Configured/default To Do list, persisted own picker; Lucas Tasks | Four list-selection cases; all four first-write/list-choice browser cases. |
| TEAM6 | PASS | Create personal folders with own token on first write; Work says unavailable plainly | Narrow folder-create guard and four software first writes; no new per-person Claude writer. |
| TEAM7 | PASS | Exact locked tabs/presets/four profiles/setup checklists | 340 boundary assertions; roles.json and all four real SharePoint profiles updated with backups; Lucas alone Sales/Marketing. |
| TEAM-TEST | FAIL | Real team sign-in or recorded-token screenshots | Only tcm@ recorded PC Graph account available; software team screenshots are labeled synthetic-personal-data evidence. |

## Required local actions and pending work

1. **PC schedule:** in an elevated PowerShell on this PC, run `& 'C:\OmniAgent\command-center24\enable-pc24.ps1'`. Enter Tom's Windows password in the local credential dialog (not the PIN). It preserves the task actions and existing triggers, keeps the five-minute hook and adds **05:52 / 12:52 / 18:52 PT**. Verify a new Task Scheduler completion and `boards/cc/pc-status24.json` afterward; the old result 0 is insufficient.
2. **Claude seats:** no renewal needed now. Tom's two saved credentials are unchanged and the manual export passed. For a later intentional renewal only, run `& 'C:\OmniAgent\command-center24\save-claude-session24.ps1' -Seat '<seat email>' -Replace`; secrets are prompted locally and never logged.
3. **Files permission only if still requested:** the code first reuses existing consent. If Microsoft requires approval, use the app's single account-picker consent redirect. If tenant policy requires an admin: Entra admin center → App registrations → Omni Command Center (`14c75dde-8270-473c-a47a-14094eedd3e2`) → API permissions → Add a permission → Microsoft Graph → Delegated → `Files.ReadWrite` → Grant admin consent. Switch account back to tcm@ afterward. No new consent is claimed necessary when the existing `Files.ReadWrite.All` token works. [API permission reference](https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession?view=graph-rest-1.0).
4. **Meta:** no publishing test was run. Use Marketing → Open Meta Business Suite → Planner, or configure the existing adapter's `META_PAGE_ID` / `META_PAGE_TOKEN` (and its required platform settings) outside git. The remaining Meta acceptance blocker is not marked complete.
5. **Real acceptance:** complete the installed-app tcm@ screens and actual Lead Times/To Do save/read-back, then use an actual team sign-in for Email / Field Reports / a Tool / no-Bonus navigation. No supported native interaction tool or recorded team token was available in this run.

Next eligible shift windows, **Tuesday December 15 PT**, without changing or firing scheduled Claude tasks: **05:30** Reply drafts + permit-check; **12:50** Reply drafts + wrapup-mon-wed + bidboard-builder (its existing gate applies); **19:00** Reply drafts + content-nightly + systems-review (existing gates apply). A planned window is not proof of a successful write. QBO batches remains an event journal: no new authorized batch means no new batch timestamp.

Shared change notice: one dated R24 line in SharePoint `Claude outputs/claude/TEAM-BOARD-CHANGES.md`. Shared profiles and checklists were updated in place with backups. All R22 restore documentation remains; legacy navigation resolves to its current home. R21 source-dependent dispatch/time comparison/margin and other open blockers were not relabeled as completed.

## Add-ons #3 and #4 ? December 15, 2026 PT

Both requested bug groups are implemented on the same v57 branch; nothing was merged. No scheduled task was changed, started or re-registered during this add-on. No credential was written or replaced.

| Rule | Status | Evidence |
| --- | --- | --- |
| ADD3-CRED: UTF-8 native credential writers, unchanged saved credentials, fresh two-seat full-message export | PASS | 10 PC tests, native read-only credential comparison and metadata proof. |
| ADD3-HEADER: Newest successful fetch in header; stale dates/reasons only on source cards | PASS | Controlled 2019/2020 source dates with newer fetch timestamps; Today live header and card footers. |
| ADD3-HOLD: Holding things up titles do not overlap at 1440/390 | PASS | All Holding rows fixed-height with 18px title line-height, two title lines and separate reason/source tracks; screenshots. |
| ADD4-OPS: Lucas shared operating To Do Done/date/assignment persist and retain guards | PASS | 340 boundary checks; Lucas Done survives browser reload and records actor lucas; Service state contract; isolated TEMP writes, not real sign-in. |
| ADD4-SIDEBAR: Collapse/expand navigation; content/toasts clear sidebar at desktop widths and zoom | PASS | 36 owner/Lucas layouts at 1280/1440/1700, zoom 100/125/150 emulated; remembered rail and blocked-storage handling. |

Credential bug: pywin32 rejected a bytes CredentialBlob. Both writer paths now use a shared ctypes CredWriteW helper that stores raw UTF-8, refuses replacement by default, and migrates legacy configuration only when CredRead reports not found (1168). Existing unreadable credentials are never overwritten. A second live bug was fixed: Claude returned an empty legacy text field with full text in content blocks; the exporter now uses those content blocks. Full selected-branch exchanges are preserved. Export: **18 tcm + 45 engineering; 63 nonempty human messages, 61 nonempty assistant messages; two legitimate latest human-only exchanges; longest assistant reply 11,905 characters**, as of **2026-12-15 08:29:39Z (00:29 PT)**. Credential bytes were compared privately before/after and are unchanged. [Metadata](docs/chat-export24-addon3.json).

Shared To Do bug: the old buttons queued owner-oriented Claude instructions, while the team guard correctly refused shared writes. Buttons now write a narrow operating state overlay: `boards/construction/todo-state.json` and `boards/service/todo-state.json`. Only status/date/assignee plus audit metadata are accepted. Date and reassignment handlers retain the same visible actions; own To Do and Drop keep the existing personal paths. Done is excluded on the next render and after reload. The test uses a published Construction item, synthetic Lucas identity, real profile guard, and isolated TEMP persistence: Next week ? Josh ? Done, actor `lucas`, by `lucas.barker@omnimechusa.com`. Service uses its own operating-state overlay and the same validated save/read-back contract; the software check proves Construction completion does not leak into Service and Service completion is applied there. No Service items were invented or changed live. This overlay is the Command Center operating state; the original SharePoint list and business systems are not rewritten. ETag/first-create preconditions, conflict retry and identity epoch checks protect saves.

Consent: these saves reuse the existing `Files.ReadWrite.All` token first, then existing `Files.ReadWrite`, then one guarded account-picker redirect. Both existing-grant cases and no-loop fallback pass. **The actual app tenant grant could not be inspected with the available token, so missing admin consent is not claimed.** Only if approval is still required: Entra admin center ? App registrations ? app `14c75dde-8270-473c-a47a-14094eedd3e2` ? API permissions ? Microsoft Graph / Delegated ? check Granted status for `Files.ReadWrite.All`. If absent, Add a permission ? Microsoft Graph ? Delegated permissions ? `Files.ReadWrite.All` ? Add permissions ? Grant admin consent for Omni Mechanical ? confirm, then Switch account back to Lucas/tcm. The narrow `Files.ReadWrite` fallback is also supported by the [Graph content upload API](https://learn.microsoft.com/graph/api/driveitem-put-content). Actual user access to the shared library remains required. No live team token/save acceptance was performed.

Sidebar: one CSS width variable controls navigation and content inset, 210px expanded / 72px icon rail. The toggle is accessible and its device preference survives reload; blocked/quota storage continues normally. Toasts are measured into the main content rectangle and dialogs clear the rail. **36 layouts passed**: owner + Lucas ? 1280/1440/1700 ? 100/125/150% zoom ? expanded/collapsed. Zoom is software viewport/device-scale emulation, not a native installed-app zoom claim. At CSS widths under 900px the existing phone bar applies.

Freshness: header now uses the maximum successful fetch timestamp, independent of source business dates; no stale source date is used as board freshness. Stale dates/reasons appear on their own cards. Holding titles use two 18px lines with separate summary/source rows; all Holding rows have non-overlapping geometry at both requested widths.

Authenticated SharePoint screenshots (private board contents are not committed to this public repo):

- [Work, full live exchange](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-work.png).
- [Personal, full live exchange](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-live-1440-command-personal.png).
- [Holding at 1440](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon3-holding-1440.png).
- [Holding at 390](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon3-holding-390.png).
- [Lucas Done persisted after reload](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon4-lucas-done.png).
- [Lucas 1700 / 125% expanded](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon4-lucas-1700-125-expanded.png).
- [Lucas 1700 / 125% rail](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon4-lucas-1700-125-collapsed.png).
- [Owner 1700 / 125% expanded](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon4-owner-1700-125-expanded.png).
- [Owner 1700 / 125% rail](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-24/software-addon4-owner-1700-125-collapsed.png).

Validation: npm test PASS on Windows; **340** team boundary assertions; **10** PC unit tests; **23** owner views, **40** team views, **36** sidebar/zoom layouts; no page errors or horizontal overflow. Newest-fetch controlled timestamp and real Holding geometry assertions pass. See [test summary](docs/evidence-24/test-summary.json), [operating/sidebar proof](docs/evidence-24/ops-sidebar24-software.json), and [test output](docs/evidence-24/npm-test.txt). Real installed-app sign-in, actual tenant grant verification and scheduled task completion remain unverified, explicitly unchanged from prior blockers. Code backups: `C:\OmniAgent\round24-backups\addons34-before`; deployed exporter/helper under `C:\OmniAgent\command-center24`. No credential backups were made.
