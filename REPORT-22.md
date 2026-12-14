# Round 22 restore — v55 candidate

2026-12-13, DESKTOP-8GPDPU7. Branch `round22-restore`, based on `cf6876c`
(`task/round21-final`, v54, including login recovery #28). Reference shell:
`4eaa82f` (v49). Draft PR: [#29](https://github.com/omnimechusa/omni-command-center/pull/29). This is an unmerged review candidate, not a production deployment.

**Acceptance remains open:** real Microsoft browser sign-in as both owners, a
capture from the existing installed desktop app/real installed phone, the precise
historical engineering profile-read failure, and 116 exact-text matrix comparisons.
No claim of “zero missing fields” or completed R21 blockers is made.

## What broke: A–E

| Finding | Cause and v55 change |
|---|---|
| A. Desktop navigation | Removed the R18 `@media(min-width:900px)` rule that forced `#tabs` into a full-width row. Kept the vertical icon/label sidebar and added Wrap-Up, Permits and HR in the same navigation. No new `!important` layer was added. |
| B. Phone header | Removed the R18 wrapping/100%-basis header rule and the later conflicting R21 minimum-height declaration. The header has one row, full lion mark, title/version and blue refresh; padding includes the real safe-area inset. Tested with a simulated 44px inset as well as 390/430 widths. Sources live in the view. |
| C. Phone bottom bar/cards | Every main tab has an icon and label, badges remain, and the bar scrolls horizontally. The phone Today rollups use the flatter v49 heading/card treatment. The selected sub-tab is brought back into view. Browser captures are linked below; real installed phone acceptance is not claimed. |
| D. Owner lockout | Owner access no longer depends on a dated tab whitelist. Both owner identities have recovery profiles; a real profile is still read and takes precedence. The old swallowed profile exception is logged and displayed. Engineering follows the configured `boardOf`, mailbox and To Do mirror. |
| E1. Hidden views | Restored direct Finance Cash flow/A/P/Plan, Sales CRM/Jobs/Filing, Command Queue/Timecard Exceptions/Daily/Dashboards/Seats, Construction Jobs/Reports/Thursday, Wrap-Up My week and dynamic sections, Stand Out, Electrical, Permit Desk and Dashboards. Added back the missing Sales meta alerts, saved proposal catalog, bid source-date/notes view, detailed Today rows and Bonus summary/scoring. |
| E2. Frozen owner tabs/stale data | `owner && finance === true` can see every registered route. Browser read time is separated from producer as-of time; stale feeds retain their values and get a red tag, cadence and writer. Valid last-good QBO API data is retained after its freshness deadline instead of disappearing into an unsuccessful report fallback. |

R18's Drafts-on-Email button, Waiting/Leads drawers, collapse state, parking,
maintenance/agreements/materials/quotes/callbacks, HR Uniforms/tool accounts and
Permits homes remain. R19's draft queue/incidents, #28 recovery, R21 Dispatch,
original-vs-changed Time Cards, Metrics, Review, Bonus areas, native tool shell and
full Inbox remain. `CLAUDE-TODO-21.md` and its blockers are unchanged.

Two small availability fixes accompany restoration: owner On Hold/Might Bid reads
stop after finding their parent folders and direct children, rather than walking
the entire job-folder tree; Drafts and the older-drafts archive follow pagination.
The existing bundled R21 Rebates/Load Calc presentation is available when its
SharePoint presentation copy is absent. Calculator math, source contracts and
R21 engineering/parity sign-off remain as R21 left them.

## One board, two seats

The engineering profile in the synced library was read and inspected. It currently
has matching `email: engineering@omnimechusa.com`, `role: owner`, `finance: true`,
`boardOf: tcm@omnimechusa.com`, `mailbox: tcm@omnimechusa.com`, and
`todoList: Tom Current To Do`. This round did not edit either live owner profile.

Engineering mail/calendar requests resolve to `/users/tcm@omnimechusa.com/…`,
including continuation pages and draft operations. MSAL requests include
`Mail.ReadWrite.Shared` and `Calendars.Read.Shared`; write-scope requests for the
shared mailbox include them too. Sending endpoints remain refused. A mailbox 403
shows one grant card containing these commands; neither was executed:

```powershell
Add-MailboxPermission -Identity tcm@omnimechusa.com -User engineering@omnimechusa.com -AccessRights FullAccess -AutoMapping $false
Add-MailboxFolderPermission -Identity "tcm@omnimechusa.com:\Calendar" -User engineering@omnimechusa.com -AccessRights Reviewer
```

If the calendar entry already exists, the card describes using
`Set-MailboxFolderPermission` with the same identity/user/access. The small backup
tag says engineering is viewing Tom's board. Calendar attendee logic uses Tom's
board identity. Mail, cc files, conversations, parking, queue and owner person
paths resolve to the same board; signed-in identity is retained for authorship.

Engineering To Do reads `boards/cc/todo-mirror.json`; tcm keeps live Graph reads.
Backup add/date/check-off operations write only the existing `add`, `update`,
`complete` request schema under `assistant/todo-actions/`. Backup moves first add
the Waiting item, then require a subsequent click after a new matching mirror item
is observed before queuing completion of the retained original. The existing flow
accepts title/due on creation, so detailed bodies/checklists/resources remain in the
completed original rather than being copied to the new backup-created task. Tom's
existing direct move still copies all those fields. This limitation is documented
in README; no new unsupported `move` action was sent to the flow.

No mirror writer existed. Installed `tools/todo-mirror22.py` as
`assistant/tools/todo_mirror22.py` and added a file-only call to the **existing**
`assistant/tools/nightly_todo.py`. It publishes the existing tcm snapshot before
the old age guard, preserves source `asOf`, and preserves last good output if the
snapshot is invalid. The initial mirror was published separately, without running
rollover or queuing any task action: 21 lists, source as-of
`2026-12-14T06:00:08.6857150Z`. Backup of the installed machine job is
`C:/OmniAgent/round22-proof/backups/nightly_todo.py.before22`.

The existing machine job is nightly; the upstream Power Automate snapshot is every
30 minutes. No task/flow schedule was changed. The mirror is not described as a
30-minute publication. Other tcm lists are also accessible from the owner To Do
view. The four R21 teammate profiles, role guards and data paths remain unchanged.
README documents changing engineering's four identity/role fields to give a future
engineer their own board under the selected role preset.

## Add-on 2: why “Not set up yet” could appear despite the file

The old account block selected `r.account || activeAccount || firstAccount`, read
`boards/people/<account.username lowercased>.json`, then required the JSON `email`
to match that signed-in identity. Any read/token/JSON/identity error entered
`catch (_) { CCProfiles.set(null, account.username); }`. The renderer translated
that null profile into “Not set up yet,” regardless of whether the file existed.
Thus that card was an error fallback, not evidence that SharePoint lacked a file.

Checks performed here:

* The currently signed-in Azure CLI identity is **tcm@**, not engineering@.
  Its `/me` Graph check succeeds, but that particular CLI token has no usable
  SharePoint/To Do permissions (profile file 403, To Do 401). Those failures are not
  attributed to the engineering app session.
* The current synced engineering profile exists and its `email` matches its name.
  The file was read and JSON/identity fields checked. A synced-file read is not a
  Graph read authenticated as engineering.
* A real-origin browser using the existing dedicated browser profile reached the
  interactive sign-in screen. It supplied no authenticated app account. No
  authentication dialog, Exchange grant or credential/account switch was automated.
* Tests reproduce successful engineering file loading, HTTP 403 and
  `Profile identity mismatch`, including the exact requested file, console error,
  visible diagnostic and owner recovery after failure.

**The precise 12/13 engineering failure cannot be recovered from the old silent
catch.** No retained browser account/error/network trace establishing its status
was found. It would be inaccurate to assert historical 403, wrong identity,
missing file, stale cache or identity mismatch as proven. v55 now logs username,
status and the actual Error, displays the diagnostic on “Not set up yet” for an
unconfigured account, and shows it nonblockingly when owner recovery is active.

## Restore matrix and live-data evidence

[restore-22.md](docs/restore-22.md) has **27,342 rows**: route entries, all
**27,236 distinct fields** observed in **84,663 field occurrences**, plus explicit
static/bookmark homes. Repeated occurrences are indexed. Private field text,
customer/mail/finance values and screenshots stay outside Git; public matrix rows
carry fingerprints matching `shots-22/matrix-22-private.json`.

| Field result | Count |
|---|---:|
| Present at the intended home | 17,055 |
| Found at another clickable home | 9,719 |
| Same tokens, reformatted | 161 |
| R18/R21 freshness/action/navigation text changed | 185 |
| Exact-text comparison still requires review | 116 |

The route test verifies that every matrix row resolves to a clicked route with
nonempty current content. It does **not** convert the 116 REVIEW rows into a
zero-loss assertion. Those differences include learned filing suggestions,
different API-vs-report balances, old summary/navigation wording and legacy
Proposal/Quote text. Full details and values are in the private matrix. The
machine-readable public [evidence](docs/restore-22-evidence.json) includes route
counts, both-width overflow results and runtime source hashes.

The live audit used current synced SharePoint publications, not the old frozen R18
fixtures, plus GET-only tcm mailbox reads through the existing PC delegated sign-in.
The audit's browser account/transport is an adapter; it does not prove MSAL sign-in
as either owner. It clicked **107 current routes**, with zero page JavaScript errors
and zero page overflow at 390 or 1440. Input/control/field observations are retained
in `shots-22/audit-22.json`. Native tool display-state writes during audit went only
to the harness's isolated TEMP overlay, never to SharePoint or a business system.

## Before/after screenshots

These contain real board records and therefore live in the synced SharePoint
folder. v49 and v55 use the same audit/data procedure.

| Viewport | v49 | v55 |
|---|---|---|
| 390×844 | [Before](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v49-390x844.png) | [After](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v55-390x844.png) |
| 430×932 | [Before](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v49-430x932.png) | [After](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v55-430x932.png) |
| 1440×900 | [Before](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v49-1440x900.png) | [After](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-22/v55-1440x900.png) |

**No installed-desktop-app or real installed-phone screenshot is claimed.** The
fresh real-origin browser attempt is recorded separately as
`shots-22/real-browser-auth.{json,png}` and shows sign-in required. Available tools
did not expose a local Computer Use/node_repl runtime for capturing the existing
installed app. Plugin discovery returned cloud-browser services, not access to
this PC's existing Chrome app/session. No substitute browser capture is labeled
“installed app.” Cloud upload of locally synced evidence was not independently
verified through engineering's Graph identity.

## Feed freshness

[Every stale/unverified feed](docs/restore-22-stale-feeds.md) is listed with its
source timestamp, display cadence and writer: **46 of 105 observed sources**.
This includes stale QBO API, Scorecard/Payment Mix, Lead Times, Field Reports,
proposal/CRM/filing/follow-ups/meta, marketing, permits, saved reports and wrap-up
publications. Known PC writers are named; disabled Claude producer groups identify
the Dec 10 stop / Tue Dec 15 08:00 PT resumption supplied by Tom.

Writer/cadence identification is still unverified for photo provenance, legacy QBO
change batches and the old saved-report importer. The list says so explicitly;
their data is retained. Immutable dated photo manifests and user/configuration/
decision files have on-change cadence and are not falsely marked overdue merely
because they are old. This round did not refresh producers or change schedules.

## Verification and delivery

`npm test` passes: existing authentication, chat, shell, badge/parity inventories,
CCV, Spend Watch, Lead Times, R17, profiles, maintenance, R19, R21,
schedule/operating-view checks; 18 gate Python tests, 5 R19 Python tests and 2 new
mirror preservation tests. v55 has 82 shell cache assets, all present.

Additional passing checks:

```text
R22 browser: both complete owner navs and nonempty board renders; icons/labels;
390/430 one-row header; simulated 44px safe-area; 1440 sidebar;
backup mailbox 403 grant card; To Do queued add/date/complete.
Profile diagnostics: engineering file path/identity; 403 and mismatch logging/UI.
R21 layout/browser authentication regression checks.
R21 live KPI regression: 78 source jobs; 156 grouped cards; Review retained.
R21 native-tool regression: 9 retained sources mount in the shared shell.
Live R22 audit: 100 reference routes, 107 current routes; zero page errors/overflow.
```

To reproduce the private audit on this PC: `python tools/read-mail22.py` in one
terminal, `npm run audit:r22-live` in another, then
`node tools/build-restore22-docs.cjs`. The reference checkout defaults to
`C:/AI/round22-v49`; set `CC_V49_ROOT` if needed. Playwright was reused from
`C:/AI/codex-1/node_modules` through `NODE_PATH`; no package upgrade/install was
needed. The temporary read-only mailbox broker is stopped after verification.

No BuildOps, QBO or mail writes were executed. No task/flow schedule or Claude
scheduled run was added, enabled, fired, disabled, retired or deleted. No live
team profile, Exchange permission or Entra registration was changed. The one
installed PC code change is the authorized file-only To Do mirror hook. The v55
PR is for Claude's review; it is not merged or deployed.

Delivery receipt: the dated shared-code line was appended once to synced
`Claude outputs/claude/TEAM-BOARD-CHANGES.md` for PR #29. This report and final
`npm test` output were copied to `Claude outputs/cc-fixes-1204/` and `shots-22/`.
