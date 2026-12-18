# Tom's remaining one-time steps - R28

## TOM NOW

1. Install the NEW `Claude outputs/plugins/omni-mechanical-1.12.0.plugin` on tcm@ and engineering@: Claude Organization settings > Plugins & skills > Add > Upload a plugin. Open a fresh chat on each seat and confirm **72 skills including omni-dispatch**; the version number alone does not distinguish the older 71-skill package.
2. On engineering@, open https://claude.ai/scheduled-task > `[eng] COO dispatch runner (claude-eng lane)` > Edit. Choose Sonnet and paste the exact engineering-runner paragraph from `Claude outputs/dispatch/README.md`. Keep the existing hourly 06:00-21:00 Pacific schedule. Save; do not create a second task.
3. For the archives, confirm every Outlook Outbox is empty and nothing is sending; close BOTH Outlook clients normally. Pause and Quit OneDrive normally. Before reopening Outlook, Task Scheduler > Task Scheduler Library > `Omni Archive Relocation Addon4 Once` > Run. Check `C:/OmniAgent/local/mail-archive28/logon-attempt.json`: require `allArchivesComplete=true`, both matching pre/post SHA-256 receipts and `phase=complete`. If incomplete, retain everything. If complete, reopen Outlook, verify Archives in both profiles, then start/resume OneDrive.
4. Do not merge PR38 yet. The latest team browser sweep still has page/migration failures and the production Hub package is being verified. When REPORT-28 says READY TO MERGE, open PR38 > Merge pull request > Confirm merge. No Lucas password, stand-in sign-in or physical-iPhone test is requested.

Engineering session renewal and PR37 merge are completed. Both-seat chats are live on v61. All six production seats remain on v61 with Hub off; team rollout follows the verified release and Tom's merge.

Rollback: profile hub=off; reviewed workflow_dispatch restores the previous immutable tag/package subject to its guards.
