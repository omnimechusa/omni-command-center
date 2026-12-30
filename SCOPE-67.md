# Round 67 scope - R67-1
Source: CODEX-ROUND67.md supplied by dispatcher; Tom 2026-12-29 23:18; review finding 2.

## Declared owners and visible changes
R67-1 > cc-ui/core.js > shared monthPicker: arbitrary month chips grouped by year, labels, quick picks, per-profile saved selection (including empty), root binding and day-membership helpers. Existing implementation retained this correction.
R67-1 > cc-ui/finance.js > plCustom64 and V.finance_pl: shared Custom months, integer-cent sums, legacy from/to support. Existing accepted implementation retained. bonusHistory56: shared payment-month picker over actual datePaid; selected-payment totals in cents; no selection has an explicit empty state. Its event binding redraws the page, never reallocates quarterly awards.
R67-1 > cc/scorecard/view.js > custom day aggregation and period binding: shared picker; selected-month membership for every daily measure and service-person detail. Existing implementation retained.
R67-1 > cc/paymix/view.js > custom day aggregation and period binding: shared picker; selected days and exact cents. Existing implementation retained.
R67-1 > app31-uniforms.js > order history: shared picker over actual OrderDate/Created; operational cart/proof/result batch remains a quarter. Existing implementation retained.
R67-1 > app27.js > leadView27 and shared-picker binding: All purchase dates / Custom months on both departments' incoming purchases. Use PO creation date, then order date or request-added date, as labelled. Filter open and closed histories, report undated purchases, preserve ordinary filters, alert counts and operational ordering reference. Clear bulk selection when the display month choice changes. Binding occurs at render because the shared core loads after this owner.
R67-1 > app31-results.js > paint and display-mode event binding: Recent results / Custom months over the same updated date printed on each receipt. Recent preserves the four-day Done rule; explicit months include older retained receipts. Month filtering does not enter record writes, statuses, polling, badges or actions. Local Done today markup stays in Recent because it has no receipt-level month attribution. Binding occurs at paint because the shared core loads later.
R67-1 > tools/locked/round67.cjs > existing fake actual-owner coverage for P&L, Scorecard, Payment Mix and Uniform history at 1440/390; preserved unchanged.
R67-1 > tools/locked/round67-history.cjs > NEW supplemental fake actual-owner browser contract at 1440/390 for adjacent, separated, cross-year and empty selections in bonus payments, purchases and Results; cents, input binding, immutable source records and quarterly allocation digest.
R67-1 > package.json > already appends node tools/locked/round67.cjs to test:locked; unchanged this correction. The brief forbids editing any existing locked executable and permits only the round67.cjs package append. Therefore the NEW supplemental contract is an explicit additional host command, not an extra package edit.
R67-1 > tools/locked/baseline.json > only hashes of app27.js, app31-results.js and cc-ui/finance.js change this correction; preserve all rule hashes and source associations.
R67-1 > RULES.md > append correction at EOF only; preserve every existing byte and line ending.
R67-1 > SCOPE-67.md > scope, selector census, corrected draft body and host gates. This replaces the prior documentation-only review response, which incorrectly excluded dated histories because they had no period dropdown.

No version, sw.js, index.html, dependencies, existing locked executable or unrelated source changes. No pictures in the repo. No deletions or external actions.

## Selector census and source evidence
Search scope: app*.js, cc-ui/*.js, lib/*.js and cc/*/view.js, plus native view markup. No live data or external source access.
- Profit & loss: finance/pl_months.json supports arbitrary months when present; missing monthly exports stay explicit. Legacy presets and from/to API remain.
- Department Scorecard: boards/finance/scorecard/days.json supports selected-day membership, including service-person hours.
- Payment Mix: boards/finance/paymix-days.json supports selected-day membership and cent totals.
- Uniform history: dated OrderDate/Created lines support month display; the cart period remains an operational batch identifier.
- Purchases: app27.js leadView27 reads L.lead and leadtime rows; its L.lead enrichment reads operations/po-descriptions31.json.poCreatedAt into creationDate. Stored orderedAt and addedAt supply the labelled fallback dates. Open and closed purchase histories support months; undated records are counted and excluded from Custom months. Operational ordering reference remains explicitly separate, with its existing actions and alerts.
- Results: app31-results.js reads cc/action-results31.json or the per-person store. completedAt or at supplies precisely the same date already printed as Updated. Retained historical Done receipts can be shown by month; source confirmation and statuses are untouched.
- Bonus payment history: bonus-history.json.payments has datePaid, person and reconciled amountCents. It supports filtering actual payments by paid month and summing selected payments. This does not claim that paid month is earned month.
- Quarterly Review: cc/jobboard/view.js BOARD.review supplies aggregate job/person/phase scores and hours. Missing file: month-attributed review score/hour export; no producer filename is supplied. A quarter's aggregate cannot establish monthly scores. Preserve its person/sort controls, cutoff, exception math and payout.
- Quarterly bonus pools and score cards: aggregate awards lack a month-attributed earned-pool/score export; no filename is supplied. Retain quarterly calculation and cards; the payment-history picker is independent.
- Time Cards: timecards/people.json identifies payroll documents/versions, and timecards/approvals31.json ties approvals to those source identities. Missing file: a combined-month document/approval-version mapping; no filename is supplied. Preserve document selectors and never combine approvals speculatively.

## Draft PR (host-owned; does not exist by this worker's action)
Title: Round 67: select groups of months across supported reports and histories

BEGIN DRAFT PR BODY

R67-1 adds one shared CCUI.monthPicker to Profit & loss, Department Scorecard, Payment Mix, Uniform history, incoming purchase history, Results and bonus payment history. Adjacent, separated and cross-year months are remembered, including an empty selection. P&L retains the old from/to API and sums selected exports in cents. Scorecard and Payment Mix aggregate only selected months' days. Payment history filters actual datePaid and totals reconciled cents.

Purchases uses recorded PO creation, order or request dates as labelled, applies membership to open and closed histories and reports undated rows. Existing operational ordering reference and alerts remain independent. Results preserves Recent's four-day Done view and offers older retained receipts under Custom months, using each receipt's printed updated date. Local Done today stays in Recent because it lacks receipt-level month attribution. Uniform history is independent of the cart batch.

Remaining data limitations:

- Job Board Review (cc/jobboard/view.js): BOARD.review is quarterly job/person/phase score/hour data. Missing file: month-attributed review score/hour export; the producer supplies no filename for one. Retain quarterly identity, scores, cutoffs, exceptions and payouts.
- Quarterly bonus pool and score cards (cc-ui/finance.js): missing month-attributed earned-pool/score export; no filename is supplied. Retain quarterly allocations. Actual payments ARE filterable by datePaid in bonus-history.json; payment months never become earned months or scoring inputs.
- Time Cards (app31-timecards.js, app21c.js): missing combined-month document/approval-version mapping for timecards/people.json and timecards/approvals31.json. Retain payroll document/version selectors and approvals.

No estimated months, version changes, dependency changes or existing locked executable edits. New tools/locked/round67-history.cjs supplements the preserved round67.cjs because existing locked executable edits are explicitly forbidden. package.json already has the sole allowed round67.cjs append; the supplemental check must be run explicitly by the host.

Verification: JavaScript syntax parsing succeeded for the three changed owners and the supplemental contract. No worker test or browser run is claimed. Host must run node tools/locked/round67.cjs, node tools/locked/round67-history.cjs, npm test and npm run test:locked; compare actual routes at 1440/390, attach evidence and verify RULES.md has only EOF additions against main. Existing checks remain untouched; name any conflicting check and its line in this PR. No existing conflict is asserted without execution.

END DRAFT PR BODY

## Host gates / status
status: blocked (release and acceptance; local source authored)
Reason: dispatcher forbids git, tests, installs and network, and explicitly assigns those operations to the host. The requested draft PR cannot be created by this worker. Copy-ready text alone is not a created PR.
needs_tom: after the host runs both Round 67 checks and both suites, verifies the ledger-only additions and reviews comparisons, open this host-prepared branch's GitHub comparison against main, select Draft pull request in the Create pull request dropdown, then click Create draft pull request with the complete body above. Return its URL.
The supplemental contract is intentionally not auto-registered in test:locked under the package/existing-check restrictions; execute its command explicitly.
RULES.md prior bytes must remain exact. No git command or comparison against main was run by this worker.

| Area | R67-1 expected difference | 1440 comparison | 390 comparison |
| --- | --- | --- | --- |
| Profit & loss | Shared months, exact selected sum, empty state | Host pending | Host pending |
| Department Scorecard | Shared months, selected days and service hours | Host pending | Host pending |
| Payment Mix | Shared months, selected-day payments and fees | Host pending | Host pending |
| Uniform history | Month display independent of cart quarter | Host pending | Host pending |
| Purchases, both departments | Optional month display of open/closed dated purchases | Host pending | Host pending |
| Results | Optional month display of retained receipt history | Host pending | Host pending |
| Bonus payment history | Paid-month display and exact selected payments | Host pending | Host pending |
| Every remaining route | No intended difference | Host pending | Host pending |

NOT ASKED FOR: no unrelated fixes.
## Round 69 (same release): sources and the lead log
- Marketing > Leads: `app34.js`, new `lib/lead-sources.js`. The lead log, counts by source and open bids without a source sit above the permanent lead list.
- Source choice on every bid and service quote card: `lib/lead-sources.js`, `app18.js`, `cc-ui/design39.css`, `index.html`, `sw.js`.
- Read access for the source file and the PC writer for team answers: `lib/profiles18.js`, `tools/pc31/sales_actions31.py` and its test.
