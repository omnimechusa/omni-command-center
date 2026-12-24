# Round 55 scope | 2026-12-23

Base: supplied checkout version 172. Newest main cannot be independently checked: worker may not use git or network. Host must confirm ancestry before applying these edits. No tests, installs, network, external writes, sends, sign-ins or deletions by this worker. Existing locked checks remain untouched except baseline.json.

| Item | Files and owning functions | Exact visible change |
| --- | --- | --- |
| 1, 2, 4, 5 | cc-ui/core.js: CardFrame, frameCards, sizeCards, syncPhotos, bubbles; cc-ui/design39.css: existing card, fact, fold and grid rules; cc-ui/design39.js: shared decoration, render gate and route-cache invalidation | Title and ordered header facts; one wrapping secondary fact row; notes, photos and one footer; content-height stacked cards, balanced grids, semantic colors and caret folds; bounded list rendering. |
| 2 | sw.js: navigation fetch; lib/update25.js: boot/update; app34.js: saved views; index.html: initial shell | Current shell only on boot; no restored stale HTML or mid-read version replacement. |
| 3 | lib/chat-history.js: conversation and safe text rendering; app24.js: fallback chat text; cc-ui/design39.css: chat message styles | Readable Claude-style headings, lists, links, quotes, code and real tables using text nodes; remove only tool/unsupported noise. |
| 3 | app31-sales.js: dailyHtml, callCard, sales_followups, sales_act, decorate, sBidCard metadata adapter; app34.js: command_today; app31-badges.js: daily summary | Tom's daily calls precede Command on Needs You; completed fold, closed email fold; no daily outreach panel or summary in Sales. Existing CCDailySales52 reads, saves and permissions remain owners. |
| 3 | lib/sales31.js: display deduplication; app3.js: bid renderer | Same normalized name and due date show once without altering stored records. |
| 3 | cc-ui/email.css, cc-ui/email.js: incoming message layout; cc-ui/design39.css: email sizing | Short messages fit; long messages have one complete message scroll area with reply/actions below. |
| 4, 5 | app31-shell.js, app31-service.js, app18.js, cc-ui/board.js, app35.js: route order; cc-ui/ops.js: check-in metadata; app3.js: Forms list and Field Reports; app5.js, app17.js: report metadata | Construction Forms after Daily Check-Ins; one chronological Service Forms column with type facts; shared report layout. |
| 6 | app31-sales.js: submenu navigation; app34.js: constructionPages, sales_service; cc-ui/design39.js: tab-bar decoration; cc-ui/design39.css: submenu | Joined Sales Construction/Service submenu in a second tab-bar row at every width; the existing panels start below that row, with the main header unchanged. Render only selected Service list and retain all existing lists. |
| 7 | tools/locked/round55.cjs (new), package.json: test:locked; tools/locked/baseline.json | Synthetic routed-origin contracts for new rules, no old locked check edits. |
| 7 | version.json, sw.js, index.html, manifest.webmanifest, package.json, lib/update25.js BUILD, cc/lib/ccv.js VER, app17.js shared21 query, tools/test-round25.cjs pinned version | Raise version 172 to 173 in each release owner. |
| 7 | RULES.md: additions and superseded statuses; SCOPE-55.md | Public-safe rule ledger, semantic color table, exact old-check conflicts and unverified host review. |

## Verification and review

Worker must not run tests or open network routes. Host owns npm test, npm run test:locked, actual route opens at 1440/1024/390 in both themes, screenshots against v172, CPU slowdown measurements, clean review and one PR against main. No page is certified done until opened by those tests.

## TESTS TO CHANGE

These are source-review findings, not executed failures. Existing files are unchanged. Board chat must update the replaced expectations, preserving their other data and privacy assertions.

| Existing check | Exact line | Round 55 replacement |
| --- | --- | --- |
| tools/locked/round53.cjs | 106 | Equal height is per visible row; stacked content fits itself. |
| tools/locked/round53.cjs | 108 | Six desktop report cards now use three and three; the former unconditional two-column expectation conflicts. |
| tools/locked/round53.cjs | 110 | Stacked report photo boxes expand with content; side-by-side photo boxes retain their photo region. |
| tools/locked/round53.cjs | 140 | Notes and headings remain readable prose; they are no longer all bubbles. |
| tools/locked/round53.cjs | 142 | Folds are native full-width controls with carets, rather than data-card-fold53 sheet triggers. |
| tools/locked/round53.cjs | 152 | Stacked notes are complete inline; a hidden See more button is no longer clicked. |
| tools/locked/round52.cjs | 53 | Its isolated UI harness needs the existing sBidCard/bName owners now used for metadata, and CCOwner22.tom plus boardIdentity for the Tom-only panel. |
| tools/locked/round52.cjs | 69 | Daily outreach cards moved from Sales to Command Needs You; test their original actions there. |
| tools/locked/round52.cjs | 70 | The Sales All open bids wrapper is replaced by the existing list directly; daily groups live on Command. |
| tools/locked/round52.cjs | 71 | Private invoice rendering is tested in Tom's Command panel, never Sales. |
| tools/locked/round52.cjs | 72 | The submenu lives in #sub, outside #view; keep phone button and overlap checks against that owner. |
| tools/locked/round52.cjs | 88 | Team Sales has no daily panel. Keep separate policy checks for Lucas' original return-date rule. |
| tools/locked/round52.cjs | 89 | Verify private panel absence for team/view-only boards; retain readonly delivery checks at their existing owners. |
| tools/locked/round52.cjs | 90 | Holiday policy remains tested independently; Sales no longer renders the daily outreach message. |
| tools/locked/round52.cjs | 91 | A missing daily file is reported on Command; the ordinary Sales list stays available. |
| tools/locked/forms.cjs | 6 | The isolated CCUI fixture must supply headerFacts while retaining all form inventory/PDF assertions. |
| tools/test-update25-browser.cjs | 33 | Its historical automatic upgrade fixture must exercise the new boot gate instead of expecting mid-read navigation. |
| tools/test-update25-browser.cjs | 40 | An active reader remains on the current version until next navigation; no live-page reload is triggered by focus. |

All existing locked files other than baseline.json remain untouched. The new contract is tools/locked/round55.cjs. These replacements require board-chat coordination under the prompt; this worker cannot make the aggregate locked suite pass by editing the old checks.

## NOT ASKED FOR

No unrelated repairs authorized.


## Source review and host handoff | 2026-12-23

| Item | Authored behavior | Rule | Verification status |
| --- | --- | --- | --- |
| 1 | Shared title/header facts, short facts, prose notes, photo region, one bottom action container, semantic outlines, native folds and balanced rows | R55-1A through R55-1F | Source reviewed; browser unverified |
| 2 | First forty framing, cached fragment retention, batched geometry, boot version gate and no worker-driven active-page navigation | R55-2A through R55-2B | Source reviewed; speed unmeasured |
| 3 | Command daily panel, Sales removal, bid display deduplication, safe chat formatting and one incoming email scroll area | R55-3A through R55-3D | Source reviewed; browser/data unverified |
| 4 | Forms tab after Daily Check-Ins and explicit report/check-in metadata | R55-4A | Source reviewed; browser unverified |
| 5 | Combined chronological Service Forms with type facts and existing record controls | R55-5A | Source reviewed; browser/data unverified |
| 6 | Attached Sales submenu and selected Service list rendering | R55-6A through R55-6B | Source reviewed; browser unverified |
| 7 | v173 owners, new contract registered, dated ledger and scoped hash refresh | R55-7A through R55-7C | Authored; both suites, host review and PR pending |

### Every-route comparison table

No route has been opened by this worker: browser execution and network are reserved for the host. This table is a pending comparison inventory, not a visual or data PASS.

| Area | Routes to open and compare against v172 | 1440 | 390 |
| --- | --- | --- | --- |
| Command | Needs You, To Do, Email, Work, Personal, Incidents and every other allowed Command route | Not run | Not run |
| Construction | Dispatch, To Do, Materials, Field Reports, Job/Visit Reports, Daily Check-Ins, Forms, Time Cards, Closeout, Warranty, KPIs, Metrics, Review | Not run | Not run |
| Service | Dispatch, To Do, Materials, Visit Reports, Maintenance Reports, Forms, Time Cards, Warranty, Metrics, Review | Not run | Not run |
| Sales | Needs You, Construction and all five submenu lists, Service and all six submenu lists | Not run | Not run |
| Other shared-card areas | Every allowed Finance, Marketing, Permits, HR, Bonus, Ideas and Tools route | Not run | Not run |

The host must additionally open 1024, both themes, and measure every actual route with 600 synthetic records at four-times CPU slowdown. The new contract exercises actual report, Forms, daily Command and Service Sales owners, but uses shared-owner fixtures for other routes and stubs unchanged legacy Sales list functions. That is incomplete full-route integration coverage and must not be reported as completed acceptance.

### Not done and why

- Newest main ancestry: cannot be confirmed without the git/network operations reserved for the host. Supplied checkout says v172; it was not replaced or fetched.
- Test execution and clean review: expressly assigned to the host. Existing replaced checks listed above are expected to need board-chat changes before the combined suite can pass.
- Actual route screenshots and performance results: not run under the worker restriction. No speed claim, screenshot comparison, clean review or page completion is asserted.
- Full-route fixture integration: the new shared-owner cases do not prove every complete page renderer. The host must fill that coverage before accepting all routes.
- Pull request: no git/network or external publication by the worker. Host must open one PR against main after its checks and review.

### NOT ASKED FOR

The legacy first-render pipeline still lives in app.js, outside the Round 55 source allowlist. This round uses its existing route-cache invalidation API and the named shared render owner, leaving that source untouched. No unrelated repair was attempted.


Final static review also preserves date inputs and other nonbutton footer controls when merging action rows; keeps cached lazy fragments attached to their sentinel; scopes photo regions to their own card; places Call today before the top tiles on Needs You; and sizes only the new Sales submenu row and its dependent gutters. These are within items 1, 2, 3 and 6 above. No runtime result is implied.


The source handoff is v173. Only the predeclared source owners, release files, SCOPE-55.md, RULES.md, the new round55.cjs, and changed baseline hashes were written. No old locked check was changed, no file was removed, and no test, install, git or network command was run. Acceptance is incomplete until the host closes the verification and integration gaps above.
