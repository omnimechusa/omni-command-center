# Tom's remaining one-time steps - R28

## TOM IN THE MORNING

1. Install omni-mechanical 1.12.0 (file in Claude outputs/plugins) on tcm@ and engineering@. On the owning Claude seat, open Organization settings > Plugins & skills > Add > Upload a plugin, select the existing marketplace and this new package; if the picker requires .zip, save a copy with that extension. Make this upload current if a prior version is pinned. Open a fresh chat on both seats and verify omni-dispatch is present (72 skills), not just the displayed 1.12.0 number.

2. On engineering@, open https://claude.ai/scheduled-task > `[eng] COO dispatch runner (claude-eng lane)` > Edit. Change the model from Opus to Sonnet and replace Instructions with the exact engineering-runner paragraph in Claude outputs/dispatch/README.md. Keep its existing hourly06:00?21:00 America/Los_Angeles schedule and click Save. Do not create another task.
3. Open https://github.com/omnimechusa/omni-command-center/pull/37, review its green checks and dispatcher report, then click Merge pull request and Confirm merge.
4. For the archives, confirm every Outlook Outbox is empty and nothing is sending, then close both Outlook clients normally. Pause OneDrive and use its normal Quit command. Before reopening Outlook, open Task Scheduler > Task Scheduler Library > Omni Archive Relocation Addon4 Once > Run. Check `C:\OmniAgent\local\mail-archive28\logon-attempt.json` for `allArchivesComplete=true` and both move receipts for matching pre/post SHA-256 and `phase=complete`. If incomplete, retain everything and stop. If complete, reopen Outlook, verify Archives in both profiles, then start/resume OneDrive.

Round28 remains NOT READY while repaired contracts and final acceptance are unfinished; no round28 merge click is offered yet. No new Entra consent, private-key handling or QBO reconnect is requested without an actual missing-permission/token result.

Rollback: flip the affected live profile hub flag to off; the board retains its direct-file path. The code rollback workflow takes the previous immutable release tag and approved Hub package.
