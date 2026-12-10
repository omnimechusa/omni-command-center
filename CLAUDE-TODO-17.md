# CLAUDE-TODO-17

TEAM-BOARD-CHANGES: Shared Claude outputs/boards/cc/code/addons/tools.txt now mounts all nine tools with the same native host as Command Center v49. It reads addons/native-tools17.txt and each current boards/cc/tools/<folder>/ source every open; Proposal uses boards/cc/apptools/round11/proposal.html. Lucas/Josh receive the shared loader automatically. Keep calculator code, config/rate/price files, SharePoint reads/writes and config load order intact. Do not restore cached packages, iframe tools or inner scrolling. Host source: lib/native-tools.js; reviewable add-on diff: tools/shared-tools-17.patch.

- Round 17 PR: https://github.com/omnimechusa/omni-command-center/pull/24 (OPEN, unmerged). Do not merge or deploy from this handoff.
- Upstream discrepancy: PR #23/round16/v48 is still OPEN. Round17 starts at actual origin/main 0bf344c (PR #22/v47). Resolve parent ordering during review; this task did not merge #23.
- Read-only PC export installed: C:/OmniAgent/service/jobs-index.py, Task Scheduler `Omni Service Jobs Index`, daily 6:10 AM. It uses common/bo.py credentials in memory and writes boards/service/jobs-index.json. Maintain GET-only BuildOps access.
- Service: Job/Visit Reports and Maintenance Reports. Construction: Field Reports, Daily Check-Ins, Job/Visit Reports. Keep Spend Watch dynamic tab wrappers in sync.
- Reports use exact job identities; photographs require the full BuildOps job number plus visit date. Preserve no-match/no-photo behavior. At closeout, 0 identity misses and 965 photo-less visit reports; 29 reports have exact daily-drop photos. Never copy photos.
- Automatic calculation audit records share boards/<tool>/runs.json, carry inputs/outputs/user/time and source=native-host. Preserve that schema filter in original calculator run-log consumers. Original saved runs continue through their original code.
- Screenshots and machine-readable gates: Claude outputs/cc-fixes-1204/shots-17/. All nine tools have 390/1440 before/after and full-board captures. Pipe's 2 saved runs, Save run/actuals, and Proposal navigation pass.
- No calculator/math/rate/price changes, QBO writes, BuildOps mutations, sends or live-site deployment occurred.
