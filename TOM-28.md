# Tom's remaining one-time steps - R28

## TOM IN THE MORNING

1. Install the NEW `Claude outputs/plugins/omni-mechanical-1.12.0.plugin` on tcm@ and engineering@: Claude Organization settings > Plugins & skills > Add > Upload a plugin. Open a fresh chat on each seat and confirm **72 skills including omni-dispatch**; the version number alone does not distinguish the older 71-skill package.
2. On engineering@, open https://claude.ai/scheduled-task > `[eng] COO dispatch runner (claude-eng lane)` > Edit. Choose Sonnet and paste the exact engineering-runner paragraph from `Claude outputs/dispatch/README.md`. Keep the existing hourly 06:00-21:00 Pacific schedule. Save; do not create a second task.
3. For the archives, confirm every Outlook Outbox is empty and nothing is sending; close BOTH Outlook clients normally. Pause and Quit OneDrive normally. Before reopening Outlook, Task Scheduler > Task Scheduler Library > `Omni Archive Relocation Addon4 Once` > Run. Check `C:/OmniAgent/local/mail-archive28/logon-attempt.json`: require `allArchivesComplete=true`, both matching pre/post SHA-256 receipts and `phase=complete`. If incomplete, retain everything. If complete, reopen Outlook, verify Archives in both profiles, then start/resume OneDrive.
4. Renew only the expired engineering@ Claude session: sign into engineering@ in Claude, then run `powershell -NoProfile -File C:\OmniAgent\command-center24\save-claude-session24.ps1 -Seat engineering@omnimechusa.com -Replace`. Enter that seat's Organization UUID and existing sessionKey only in the script's private prompts. Never paste either into chat, a report or a ticket. Re-run Refresh chats and confirm the engineering source succeeds.
5. Open https://github.com/omnimechusa/omni-command-center/pull/37, review the green checks and dispatcher report, then Merge pull request > Confirm merge.
6. When available for final acceptance, use a real Lucas Microsoft sign-in and the installed iPhone app to exercise the staged build. The existing fixture/touch tests do not replace those sessions. Do not turn on the production Hub or merge #38 as fully qualified while the remaining gates below are open.


Round28 remains NOT READY; production Hub flags stay OFF. No new Entra consent or QBO reconnect is requested.

Rollback: affected profile hub=off; the reviewed rollback workflow restores the previous immutable tag/package, subject to its strict isolation gates.
