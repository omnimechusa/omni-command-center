# Round 60 scope — 2026-12-28
Only CODEX-ROUND60.md items 1–4 are authorized. Fake data only. No version change, git, tests, installs, network, deletes or external writes. Host owns execution, screenshots, comparison and PR creation.

| Item | Files / functions | Screen change |
| --- | --- | --- |
| 1 | app34.js / V.command_today; app31-sales.js / dailyHtml; cc-ui/design39.css / Needs You and outreach rules | Equal number tiles, slim Next steps before full-width calls (six then Show all), waiting areas sorted by count in two columns with full-width odd last, zero areas in one closed fold, nonempty source/results/Done folds last. |
| 2 | app34.js / itemCard; app31-sales.js / callCard; cc-ui/core.js / CardFrame, noteBubbles; cc-ui/design39.css / action buttons | Shared bubbles on Needs You facts, labelled dates, one person/company title, named phone bubbles, single tinted spoken text, consistent right-aligned square icons and Clear. |
| 3 | app35.js / targets, jumpMenu, buildNav; cc-ui/design39.css / jump rail | One unwrapped main-section row with red count, no nested folds or arrows, one collapse control, current-section tracking across pages. |
| 4 | app24.js / sourceFailures60, retrySources60, command_today; app34.js / source fold placement; cc-ui/core.js / sizeCards; cc-ui/design39.css / shared card sizing | One refresh warning with Retry all and closed everyday-name Details rows; source failures never count as work; content-sized grid cards cannot retain stale measured heights. |
| Checks | tools/locked/round60.cjs (new), package.json (append exactly one command), tools/locked/baseline.json (changed-source hashes only if required) | Fake actual-owner checks at 1440, 1024, 390. Existing checks untouched. |
| Memory | RULES.md (additions/status changes), SCOPE-60.md | R60-1 through R60-4, replacement status and honest host gates. |

## Host gates and known old-check conflicts
- tools/locked/round57.cjs line 30 requires test:locked to end in round57.cjs; Round 60 explicitly appends round60.cjs. Leave it untouched and report this conflict in the PR.
- Existing R55-8A compact call/Next steps placement is superseded by R60-1; identify any conflicting existing check without changing it.
- Host must execute npm test and npm run test:locked, inspect before/after at 1440 and 390 and all requested fake scenarios, attach pictures and open one PR. No acceptance or screenshots are certified by this worker.

## NOT ASKED FOR
Startup speed, sign-in alarm and full page-by-page work belong to Rounds 61–62.

Scope addition before edit: app31-results.js / section and paint is the actual owner of Results that need finishing and Done. Item 1 requires nonempty closed folds and item 2 shared result bubbles; preserve its polling, data and actions.

Existing conflict: tools/locked/round55.cjs line 109 requires the compact call card, one-card width and Next steps below calls. R60-1 explicitly supersedes all three; leave the check unchanged and name it in the PR.

## Worker handoff
Source and fake checks authored; no suites or browser captures executed. The shared board decorator tags homogeneous groups as grid38: the existing CCUI.balanceCards owner now preserves the named call and area column owners. Baseline updates accept changed source hashes only and preserve all existing locked contracts.

| Comparison gate | 1440 | 390 | Rule |
| --- | --- | --- | --- |
| Needs You order, cards and folds | Host before/after pictures pending | Host before/after pictures pending | R60-1, R60-2 |
| Shared side list | Host before/after pictures pending | Host before/after pictures pending | R60-3 |
| Source failure stack / expanded content | Host fake captures pending | Host fake captures pending | R60-4 |

Status: blocked on host verification and the requested PR. Host must run npm test and npm run test:locked, preserve and report the two named old-contract conflicts, review and attach before/after pictures, then prepare the branch. needs_tom: On GitHub's prepared PR page, choose main as the base, attach the reviewed 1440/390 comparisons and click Create pull request. No PR was opened by this offline worker.
