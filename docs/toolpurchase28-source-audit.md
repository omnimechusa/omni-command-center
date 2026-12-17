# Tool purchase 3b source audit

Latest bounded followup, 2026-12-17T15:44Z: **actual flow definitions establish the exact ToolAccounts binding; normal PC Graph direct-list reads remain403. Isolated private-copy Excel recalculation PASSED.** Earlier sections below retain the initial read-only checkpoint; the followup supersedes their then-unproved source binding and Excel availability-only findings. Staff-source completeness remains blocked; no synchronization, source write, flow run or model was performed.

Read-only checkpoint: 2026-12-17T15:32:38.948133+00:00. **PC HR metadata reads work; complete staff-source access is still unproved. Excel is installed.** The older two-failure terminal closure is superseded by the user's Addon4 direction; it is not a reason to abandon reader repair. No synchronization candidate, business write, model, flow/task edit or activation was performed.

## Source identity and local metadata

The actual runbook is `C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs\gate\project-docs\Tool Purchasing App Build\runbook-tool-employee-sync.md` (4621 bytes, SHA256 `8161f19ef7a63cf9169553753a56388e5cb71ef3616b8a57ee329ec6d53ac61f`). The existing task procedure is `C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs\gate\procedures\tool-purchase.txt` (3405 bytes, SHA256 `10ad8a750910e75a43b59dedd751c38313ba15bd007ccb1fd6347d205aadf544`). Runbook section2 explicitly names the **ToolAccounts SharePoint list on OMNI-HR** as account/status/balance authority. Section3 separately names Tool_Account_Master.xlsx as the formula-driven workbook to update only if changes exist. No rule or field mapping was invented or edited.

| Candidate | Bytes | Last modified UTC | SHA256 / actual access |
| --- | --- | --- | --- |
| `C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Accounting\AP\Employee Tool Purchase Assistance Program\Tool_Account_Master.xlsx` | 469664 | 2026-11-06T04:15:23+00:00 | `3ab457214834a2d63bfe9a8ca15eab235af424ae25829d9ceb6769fa9a079e1e`; local byte read/hash succeeds; before/after hash identical |
| `C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents - OMNI-HR\Payroll\TOOL ACCOUNT\Tool_Account_Master as of 2026-10-30.xlsx` | 469662 | 2026-11-04T06:45:30+00:00 | Hash not attempted: recall-on-access attribute0x400020; no hydration/download. Filename is an October snapshot, not proof of current staff authority |

The checked synced roots were `C:/Users/Tom Mitchell/Omni Mechanical Inc` and `C:/Users/Tom Mitchell/OneDrive - Omni Mechanical Inc`, with targeted Tool/Account XLSX names, then the identified Documents - OMNI-HR/Payroll/TOOL ACCOUNT directory. No exact ToolAccounts.xlsx was found in these checked roots; this is not a whole-PC/cloud absence assertion. Other inbox copies are dated payroll attachments and were not treated as authority. Only relevant filename/path, size, mtime, attributes and file hash are retained; no employee cells, balances, emails or list fields were read/logged. The earlier486-formula and absent-Separated-sheet findings are from the existing codeonly report, **not new workbook-content inspection** in this audit.

## Actual normal-PC Graph access

Used the already installed `C:/OmniAgent/common/mailgraph.py` `open_graph(dry_run=True)` with normal installed Python3.12. Ordinary noninteractive auth remained inside the existing helper; its optional trial receipt was disabled in memory as in the existing GET worker. No config/cache was opened or decrypted outside that helper, no credential/token/header/full claims were emitted or saved, no sign-in or consent/scope override. Public application ID from that normal in-memory session: `25cac8e3-91cc-41cb-9d0f-f54f8b26d102` (the existing25 PC identity). Its currently issued delegated token has **no Files.* or Sites.* scopes**. This does not assert what other permissions might already be consented on the app registration; none were requested or changed.

| Actual GET | Result | What it proves |
| --- | --- | --- |
| OMNI-HR site, select=id | HTTP200 | This PC identity can resolve HR site metadata; the Hub certificate403 is not a blanket PC access failure |
| List catalog, select=id/displayName | HTTP200, complete,0 exact ToolAccounts matches | No matching list visible in this response, not proof the list does not exist |
| List catalog including internal name/webUrl/system | HTTP200, complete,1 visible list,0 Tool/Account matches | No renamed/internal-name ToolAccounts candidate visible; no employee item fields requested |
| Default-drive search for ToolAccounts.xlsx | HTTP403 | This normal current token does not have usable search access for the requested HR source |
| Default-drive search for Tool_Account_Master | HTTP403 | Same inspected source boundary; no empty-source substitution |
| Direct metadata GET for the exact known October HR workbook path | HTTP403 | The failure is not only search-query matching; direct file metadata access also fails with this current normal token |

HR site ID actually returned: `omnimechusa.sharepoint.com,a3cf1aac-3230-439b-8ece-eebedfaf58e1,530abc1d-f47f-469d-af84-b47eecb6bbb0`. Total6 metadata-only Graph GETs. An initial invocation under the runner venv stopped locally because win32crypt was absent (zero Graph calls); correcting to the existing PC Python with msal/pywin32/requests required no dependency install or credential change. No employee item payload or workbook download was requested. The current evidence cannot distinguish an absent list from security-trimmed/inaccessible ToolAccounts authority. It does not prove all possible existing PC identities/grants fail.

## Excel and a viable automatic path

Registry App Paths resolves `C:\Program Files\Microsoft Office\Root\Office16\EXCEL.EXE`; the executable exists (81666288 bytes), file version16.0.20625.20206. Normal PC Python has win32com.client. **Excel.exe was not launched; COM was not instantiated; no workbook recalculated or saved.** LibreOffice being absent from PATH is therefore not a sufficient machine-capability blocker: installed Excel automation is a viable candidate for a later isolated private-copy recalculation test. Formula correctness, zero-error recalculation and unattended operation remain unproved. Do not silently replace the runbook's recalc acceptance with mere executable availability.

The viable automatic workbook reader is the already local, exact runbook target above, via read-only file bytes/openpyxl when a later source-content review is authorized; private-copy Excel COM can then be qualified separately. That workbook must not be relabeled the complete ToolAccounts staff/status ledger merely because it is readable. The old HR snapshot must not be substituted for the current list.

For the staff authority, the remaining gate is **an actual current complete ToolAccounts binding plus demonstrated read access through an already authorized PC transport/source**. Normal PC auth currently gives metadata only and403 for the inspected file routes; do not declare new consent unavoidable from this alone. A subsequently identified already-consented normal reader or verified current export could satisfy this gate without changing Hub. No new scope/grant/sign-in is proposed or performed. Completeness, account/status/date/balance fields and runbook equivalence must be verified before any employee comparison/publication; no synthetic data or old snapshot can qualify it.

Hub remains **Sites.Selected to OmniMech only**. No OMNI-HR Hub grant, broader scope, arbitrary proxy or application change. Existing403 evidence is retained rather than retried with expanded access. Source discovery and reader/Excel qualification remain concrete follow-up work, not a Tom policy/setup question or a closed-after-two-failures disposition. Actual lack of a Separated sheet still needs the existing writer/schema path verified before any changed candidate, not an unauthorized source edit in this audit.

Metadata receipt: `C:/OmniAgent/local/frontend/_test/toolpurchase28-source-audit/metadata.json`. Only this report and private metadata receipt were written. No source/flow/task/business-data/model changes; normal authentication maintenance stays within the pre-existing helper. No PC job launched and no local placeholder hydrated.

## Bounded followup: actual flow bindings and direct PC reads

Used the existing normal `C:/OmniAgent/fieldknowledge/flow_tom.py` API object, without executing its script entrypoint. Exactly **one** GET listed all60 flows in environment `Default-f84cdcfc-23df-4903-8720-565585fa7f8e`; filtering display names with `tool|employee|staff|account` matched four. Four definition GETs returned200. No flow was edited, invoked, tested or run; no callback was invoked. Configuration state Started is not evidence of a successful run. Full definitions, connection/auth data and callback URLs were not saved.

| Matched display name | Flow ID | Definition GET |
| --- | --- | --- |
| Tool Purchase - D - Friday balance deduction | `78e7420b-7c19-4d16-939c-c79f7d2f3418` | 200 |
| Tool Purchase - A - Construction approval | `a99d573e-55ec-4800-96e3-049a40ddcf59` | 200 |
| Tool Purchase - C - Form signed | `d1a1ff0e-635b-461f-9723-319a51e72f78` | 200 |
| Tool Purchase - B - HR verification | `6ba8d409-262f-4a37-a24e-a7c8e6577b85` | 200 |

The Friday flow's `definition/actions/Get_items` and Form signed's `definition/actions/Condition/actions/Get_items` both use SharePoint GetItems with dataset `https://omnimechusa.sharepoint.com/sites/OMNI-HR`, list **`6f0c9110-f36e-4e9b-88d5-27d96ddec3ee`**. Their account update actions reference the same list. This corroborates the runbook's HR account authority. The request list `72198ae7-a7b7-4d16-9552-307c5583b2e8` and other list `841e24e5-4e24-46b4-a0b8-f58f3cbfa743` are distinct bindings; neither was substituted for ToolAccounts. Workbook file operations use OmniMech, while account operations use OMNI-HR: the inspected evidence does not support a wrong-site-binding fix.

Using the same normal installed-Python `mailgraph.open_graph(dry_run=True)` transport, the two additional exact-ID GETs were:

| Target beneath the actual HR site ID above | Result |
| --- | --- |
| `/lists/6f0c9110-f36e-4e9b-88d5-27d96ddec3ee?$select=id,name,displayName,webUrl` | 403 |
| `/lists/6f0c9110-f36e-4e9b-88d5-27d96ddec3ee/items?$select=id&$top=200` | 403, zero pages completed; count unavailable |

Only an ID-only count traversal was attempted; no employee fields or values were requested or logged. No scope, consent, sign-in or alternate credential/cache extraction was attempted. Followup totals:5 Flow GETs and2 Graph GETs; including the initial audit,8 Graph GETs. **The source binding is now known; demonstrated read access and complete staff count are still missing.** The403s cannot establish whether the list currently exists under a different inaccessible lifecycle state, or which grant/account setting explains the denial. They do establish that this existing normal PC transport cannot presently read the flow-bound source. Hub remains Sites.Selected to OmniMech only, with no HR grant or proxy widening.

Sanitized private receipts:

- `C:/OmniAgent/local/toolpurchase28/flow-binding-metadata.json`
- `C:/OmniAgent/local/toolpurchase28/graph-exact-list-metadata.json`

## Bounded followup: isolated private-copy Excel qualification

Before launching Excel, a ZIP/XML scan of the exact local runbook workbook found33 ZIP parts,21626 formula cells, three table parts, zero external hyperlinks and no identified safety blockers. Checked for VBA/macrosheets/dialogsheets, ActiveX/embedded objects, external links, data connections/query tables/external pivot caches, automatic macro names, DDE/external-workbook references and dangerous data/code formula functions. Observed formula functions were only ABS, IF, IFERROR, INDEX, MATCH, MAX, ROUNDUP, SUM, SUMIFS and TODAY. No cell values or formula bodies were logged. Receipt: `C:/OmniAgent/local/toolpurchase28/zip-safety.json`.

The explicit user-authorized automation used installed Python/pywin32 and **DispatchEx of a separate owned Excel instance**, after consulting spreadsheet/Excel safety guidance. Only a newly created private working copy was opened writable. The original was read as bytes only and never supplied to Excel. Macros, events, link updates, alerts, interaction and visibility were disabled; no RefreshAll, external refresh, flow or model call. A parent watchdog bounded execution and checked for visible owned windows/prompts. There were no pre-existing Excel processes in either attempt; both owned instances exited, with no user Excel termination or broad process kill.

The initial attempt stopped at its calculation wait and did not save a qualified result (`excel-private-20261217T154159Z/result.json`). Its receipt records RuntimeError at calculate, without an exception reason; the first implementation had forced ForceFullCalculation=true and did not retain enough state to prove the precise failure. The bounded correction removed that forced setting, explicitly selected manual calculation for an isolated full rebuild, and recorded calculation state/timing. This second attempt passed. This is not a claim that a production writer has been integrated or qualified; the private saved workbook uses manual calculation, and future writer integration must explicitly preserve or qualify intended calculation settings.

| Actual second-attempt measurement | Result |
| --- | --- |
| Full Excel CalculateFullRebuild | 0.625 seconds; CalculationState0; seven sheets; private save confirmed |
| Formula cells before / after | 21626 /21626; Accounts486, Schedule21140 |
| Formula additions / removals / body changes | 0 /0 /0 |
| Formula-map SHA256 before / after | `0fb3bc780d6dbb2266736b95577ab38f55fd517fc4f640c33ea08b1775e986b6`, identical |
| Cached cell/formula errors before / after | 0 /0, checked from saved worksheet XML error cells |
| Requests / Ledger / Changes table XML | All three byte-identical, including identities/ranges |
| Original bytes / mtime | 469664 bytes, unchanged; mtime unchanged |
| Original SHA256 before / after | `3ab457214834a2d63bfe9a8ca15eab235af424ae25829d9ceb6769fa9a079e1e`, identical |
| Saved private copy SHA256 | `053a543167a9148b9e12c7f9cf46482459b6b627d49f6d89a76aadac6de2ec1d` |
| Owned Excel cleanup / prompt | Exited; no prompt detected; no forced termination needed |
| Disposition | PRIVATE_COPY_RECALC_PASS |

Private script and workbook copies remain only under `C:/OmniAgent/local/toolpurchase28`, outside the repository and published feeds. Successful receipt and copies: `excel-private-20261217T154407Z/result.json`, `baseline-private.xlsx`, `recalculated-private.xlsx`; current metadata pointer: `excel-qualification-latest.json`. Failed-attempt evidence is retained separately. No employee cell values or formula bodies were emitted into console/report receipts.

**Current root disposition:** LibreOffice absence is removed as a machine recalculation blocker by this actual Excel qualification. It does not solve staff authority: the exact flow-bound HR list is known but unreadable through the tested existing PC helper, and its count/completeness are unknown. No empty staff substitution, stale workbook substitution, source synchronization, live workbook save, flow/task change, new scope or model run occurred. A demonstrated existing authorized reader/current authoritative export is still required before staff comparison, plus normal changed-candidate writer/schema acceptance. The missing Separated sheet remains an integration question, not an instruction to alter this source during the audit.
