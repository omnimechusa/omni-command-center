# Round 68 scope (R68-1)

R68-1 > app4.js (fuLists, follow-up history row owner, sList); app31-sales.js (openBids, card decoration); lib/sales31.js (Pacific formatter); lib/project-finder.js (list production); cc-ui/core.js (Sales list batching, framing); cc-ui/board.js (scoped frames); cc-ui/design39.js (scoped card polish and Sales sizing); app35.js (scoped polish) > Only the selected Sales sub-page builds cards. Remove the duplicate discarded follow-up render, index CRM once, generate and decorate cards in small yielding batches, retain every existing card, control, filter, count and fold. Layout and words stay as approved. Shared changes are restricted to the Sales batching path.

R68-1 > tools/locked/round68.cjs (new fake browser contract) > Fake-only timing and card/action/filter/count census at 1440 and 390, navigation cancellation, history and repeated polish checks. No picture files. Host executes checks.

R68-1 > package.json > Append only the Round 68 command to test:locked.

R68-1 > RULES.md > Append R68-1 at the byte end; preserve every existing byte.

## Verification handoff
Worker is forbidden to run git, tests, installs or network by the dispatcher. Host must run the new check, npm test and test:locked, compare the previous build at 1440 and 390 on every route, confirm RULES.md has additions only, and create the draft PR with measured before/after results. No timing or test success is claimed before execution. Version owners and existing locked checks remain untouched.

## NOT ASKED FOR
No unrelated fixes are authorized.
R68-1 scope addition before editing: app18.js (service_jobs repair cards) and app34.js (simple, customerCards, fromPending) own the Service Sales lists. Apply the same Sales-only batch helper there so the 713-job fixture also avoids eager DOM construction; preserve non-Sales output.

R68-1 scope addition before editing: app4.js markSent and sData index the existing fake mail signals and chat title lookups once, preserving the first matching signal. tools/locked/baseline.json may update only SHA values for changed authorized source owners, preserving every old rule and association.

R68-1 scope addition before editing: app24.js V.sales_act is the owner Sales Needs You renderer; app8.js V.sales_hold and V.sales_mightbid own the live-folder bid lists. Batch their card generation without changing source selection or actions.

## Source review and host gates
The duplicate discarded legacy page, repeated CRM scans, per-bid/per-mail RegExp construction and eager card production are the identified source causes. Source syntax checks passed for the edited JavaScript and the new contract. The new browser contract has not been executed. Measured previous-build timings require the host to set ROUND68_BEFORE_ROOT to its previous checkout; without that the contract labels its comparison as an eager reference.

| Comparison | 1440 | 390 |
| --- | --- | --- |
| Sales Needs You, six Construction lists and six Service lists | Host pending | Host pending |
| All other routes, preserved appearance | Host pending | Host pending |
| Usable within 1500 ms and tasks at most 200 ms | Host pending | Host pending |
| Complete cards/actions/filters/count census, Show more, route cancellation | Authored, host pending | Authored, host pending |

Host must run node tools/locked/round68.cjs, npm test and npm run test:locked, inspect real native jobboard integration, record true before/after numbers and complete route pictures outside the repository. Host must inspect git diff main -- RULES.md for additions only before publication. No PR or push performed by this worker. The existing source-lock SHA entries were refreshed only for authorized changed owners; no existing locked executable or rule hash was edited. No old-check conflict is certified absent until the host runs the suites.
