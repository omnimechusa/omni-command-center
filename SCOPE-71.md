# Round 71 scope - 2026-12-30

1 > app4.js: review link capture, sign-in continuation, focused review renderer and reviewAction59; lib/user-send26.js: review-only link approval capability > go=1 and skip=1 consume their address action before work, reuse the existing review path, show a plain result with Close or the existing review with a reason. Conditional claims on the existing review record prevent concurrent/repeated sends; ambiguous sends retain their claim. Team boards do not act on go=1. Ordinary review links still ask. Signature and message owners stay unchanged.
2 > cc/scorecard/view.js: non-billed reason projection > PTO and Holiday appear once each per department next to each other, outside folded reasons. Existing period, day and custom-month totals are unchanged.
Checks > tools/locked/round71.cjs (new only): fake review transport/auth/conditional storage and Scorecard fixtures at 1440 and 390; package.json: append exactly the new command to test:locked; tools/locked/baseline.json only if changed-owner fingerprints require it.
Memory > RULES.md: append R71-1 and R71-2 only; retain every original byte.

Host gates: run the new fake check, npm test and npm run test:locked; compare all routes against the previous build at 1440 and 390; review and open the PR. The worker is prohibited from running git, tests, installs or network. No live send, external write, sign-in, deletion, version change or picture file is authorized.

Old-check fixture conflict: tools/locked/round59.cjs setup at lines 59-61 supplies dbUpdate only and no conditional-write owner; its review fixtures need the new conditional claim fake before they can exercise Round 71. Round 71 forbids editing that existing check. Host must name this conflict in the PR. round60.cjs already allows appended commands and has no suffix conflict.

NOT ASKED FOR: no unrelated corrections.
## R71-1 review correction - 2026-12-30
1 > app4.js: reviewAction59 and reviewClaim71 > Consume repeated go/skip links before returning for an in-flight action; reject automatic receipt finalization on terminal or claimed rows; make an already finished claim a no-op. The first result and recorded receipt survive repeat links and redraws without another finish write. Plain-link manual receipt recovery remains available.
Memory > RULES.md: append a corrective status entry only, preserving all existing bytes, including R71-1 and R71-2.
Preservation > tools/locked/baseline.json: update only the app4.js source fingerprint after the R71-1 correction.
Existing tools/locked/round71.cjs remains untouched under the explicit existing-check prohibition. Its fake cases cover refresh, reopening the original link, back, concurrent tabs and double click. No fixtures were executed. Host should also inspect duplicate link entry during an in-flight request and unchanged receipt/version after terminal re-entry.