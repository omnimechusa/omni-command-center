# Round 59 scope

Source: supplied CODEX-ROUND59.md, including the 2026-12-28 addendum. Code and fake checks only; host owns git, execution of tests, screenshots, installs and the review PR. No network, mailbox access, sends, external writes, sign-ins or deletion by this worker.

1 > app4.js (review card, actions and renderer), app18.js (remove replaced review draft override and draft label), app.js (review hash capture/use during render, boot and hash changes), cc-ui/email.js (review composer context), lib/user-send26.js (shared guarded draft submission used by Reply and reviews) > Tom's board opens one addressed review, exposes Approve and send / Skip this one / Edit / Show all, retains typed words and signature, advances after confirmed action with remaining count, and explains terminal/missing/signed-out states. Opening never sends. No other route layout changes.
2 > lib/native-tools.js (SPDB capability), app17.js (native mount IO) > Tom-only queueTask whitelists title/text/project, bounds lengths, queues kind buildops through existing queueAdd and awaits its SharePoint confirmation. No visual change, no direct queue-file tool path.
3 > cc-ui/core.js (shared footer naming), cc-ui/design39.js (shared icon conversion) > Each shared square action retains a meaningful title and aria-label through repeated decoration. No icon, order, color or layout change.
1/2/3 checks and records > tools/locked/round59.cjs (new fake-only contract), tools/locked/baseline.json (hashes of changed owners only), package.json (append exactly the round59 invocation to test:locked), RULES.md (append R59-B1/B2/B3 only), SCOPE-59.md (this scope and host handoff).

1 additional required owner > lib/auth23.js (explicit delegated send scopes allowlist) > The existing Reply transport requests Mail.Send/Mail.Send.Shared on the human send click, but this allowlist currently rejects them. Permit those two existing-transport scopes for the named review send; no boot request or consent flow is added. Existing checks remain unchanged.

Preserve version 185 everywhere, all existing locked checks, every previous ledger line, R58-2 approve colors and the single R59-A1 Waiting on your OK list. No dependencies or new override assets.

Host gates: run npm test and npm run test:locked; compare every route with v185 at 1440 and 390 and revert any difference outside items 1-3; review fake acceptance results and open one PR. No execution or visual acceptance is claimed by the worker.

NOT ASKED FOR: historical locked-check conflicts documented by earlier scopes remain untouched. No unrelated repair is authorized.

## Worker handoff

Authored the three items and the new fake contract. Refreshed only the named source hashes in the allowed baseline. The new contract also pins the original package content after removal of its one permitted suffix, the original ledger prefix, every existing locked file except baseline.json, the unified Content queue owner and unchanged release assets. No existing check was edited or run. The existing standalone Mail.Send rejection remains; only the shared foreground transport opts into its paired mail scopes.

| Area | Rule | v185 comparison at 1440 | v185 comparison at 390 |
| --- | --- | --- | --- |
| Review emails and addressed links | R59-B1 | Host pending | Host pending |
| Native tool queue capability | R59-B2 | Host pending; no visual change intended | Host pending; no visual change intended |
| Shared square action names | R59-B3 | Host pending; attributes only | Host pending; attributes only |
| Every other route | Preservation scope | Host pending; must match | Host pending; must match |

Outstanding host work: run both suites including round59.cjs, inspect the real routed pages and complete the comparisons above, then open one review PR. Do not certify acceptance or merge from this worker's source inspection. No git, test runner, install, network, mailbox, send, external write, sign-in or deletion was performed.
