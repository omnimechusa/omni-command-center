# Round 60 scope — 2026-12-28
Only CODEX-ROUND60.md items 1–4 are authorized. Fake data only. No version change or live service actions. This follow-up starts from the merged v185 implementation.

| Item | Files / functions | Screen change |
| --- | --- | --- |
| 1 | app34.js / V.command_today; app31-sales.js / dailyHtml; cc-ui/design39.css / Needs You and outreach rules | Equal number tiles, slim Next steps before full-width calls (six then Show all), waiting areas sorted by count in two columns with full-width odd last, zero areas in one closed fold, nonempty source/results/Done folds last. |
| 2 | app34.js / itemCard; app31-sales.js / callCard; cc-ui/core.js / CardFrame, noteBubbles; cc-ui/design39.css / action buttons | Shared bubbles on Needs You facts, labelled dates, one person/company title, named phone bubbles, single tinted spoken text, consistent right-aligned square icons and Clear. |
| 3 | app35.js / targets, jumpMenu, buildNav; cc-ui/design39.css / jump rail | One unwrapped main-section row with red count, no nested folds or arrows, one collapse control, current-section tracking across pages. |
| 4 | app24.js / sourceFailures60, retrySources60, command_today; app34.js / source fold placement; cc-ui/core.js / sizeCards; cc-ui/design39.css / shared card sizing | One refresh warning with Retry all and closed everyday-name Details rows; source failures never count as work; content-sized grid cards cannot retain stale measured heights. |
| Checks | tools/locked/round60.cjs (new), package.json (append exactly one command), tools/locked/baseline.json (changed-source hashes only if required) | Fake actual-owner checks at 1440, 1024, 390. Existing checks untouched. |
| Memory | RULES.md (additions/status changes), SCOPE-60.md | R60-1 through R60-4, replacement status and honest host gates. |

## Follow-up verification

The v184 checks in round55.cjs line 109 and round57.cjs lines 30 and 133 expected the old placement, final script suffix and empty Finance box. The v185 merge already updated those checks. This follow-up only refreshes reviewed source hashes in baseline.json.

| Surface | 1440 | 390 | Rule |
| --- | --- | --- | --- |
| Calls | Three columns under Next steps | One column under Next steps | R60-1 |
| Caller continuation and phone links | Outlined and named | Outlined and named | R60-2 |
| Section list | Four separate counts in the ten-call fixture | Collapsed behind Jump | R60-3 |
| Expanded sources | Separate groups fit their rows | Rows wrap within each group | R60-4 |

Run node tools/test-needs-you.cjs for the current comparison, or pass a v184 checkout path for the original. Set CC_CAPTURE=1 to write pictures. It uses local owners, intercepted requests and synthetic records at 1440, 1024 and 390. Pictures are in docs/needs-you. The source checks exercise app.js saved reads and app24.js retries. They verify an individual retry, a group retry, mixed causes and minutes, and recovery. No claim of live data parity.
