# Command Center artifact parity | 2026-12-06

Baseline: artifact export 8ef19b64 and its synced add-ons; app main at 3a52728. PARTIAL includes behavior that still needs a live comparison. The source index uses code symbols and line numbers only.

| Artifact place | What it shows/does | Data source | App place | Status | Fix |
|---|---|---|---|---|---|
| Shell / Command | Today, Email, Work, Personal, To Do, drafts, incidents, daily check-ins and inbox | Outlook, Graph To Do/calendar, boards/cc | Command | PARTIAL | Compare artifact cards, shortcuts and connector actions individually |
| Wrap-Up | Action lanes, owner and date edits, full wrap-up | wrapup/wrapup.html and boards/cc | Wrap-Up | PARTIAL | Verify source counts and lane actions |
| Construction / Service | Project KPIs, job reports, Service and Bonus | Accounting/Tom/JobBoard/publish and boards/jobboard | Construction, Service, Bonus | PARTIAL | Existing Job Board CCV installed. Verify full job, review and summary views |
| Construction / Permit Desk | Jurisdiction portals, permits and inspections | permits/desk-data.json plus artifact permit stores | Construction > Permit Desk / Tools | PARTIAL | Compare live reads and add/edit actions |
| Sales / Proposal Engine | Bid pipeline, jobs, CRM, filing, catalog and rebates | boards/proposal/{bids,jobs,crm,filing,catalog,rebates,meta}.json | Sales > Needs you | PARTIAL | Restored the embedded Graph bridge. Private SharePoint HTML supplies the current app package. Proposal permit code and data load from a separate private SharePoint export at runtime |
| Finance / QuickBooks | Cash, receivables, payables and P&L | 5 AM Outlook reports, boards/finance/qbo/{feed,live}.json, boards/finance/pl_class.json | Finance | DIFFERENT | Outlook reports and SharePoint exports replace direct QuickBooks queries |
| Finance / Scorecard | Summary and open work | boards/finance/scorecard/{summary,openwork}.csv | Finance > Scorecard | PARTIAL | Existing CCV. Verify data and widget formulas |
| Finance / Payment Mix | Payment cost mix | boards/finance/paymix-pc.json or paymix.json | Finance > Payment mix | PARTIAL | Existing CCV. Verify data and widget formulas |
| Finance / QBO log | Batches | boards/qbo/batches.json; count newest 300 active records | Finance > QBO change log | SAME | Reused the artifact view and read the live synced log |
| Finance / QBO log | Lines logged | boards/qbo/batches.json; sum the lengths of the displayed batch arrays before filtering | Finance > QBO change log | SAME | Same source formula |
| Finance / QBO log | Failed lines | boards/qbo/batches.json; count lines whose st is failed | Finance > QBO change log | SAME | Same source formula |
| Finance / QBO log | Batches unwound | boards/qbo/batches.json; count batches whose st is unwound | Finance > QBO change log | SAME | Same source formula |
| Finance / QBO log | Requester selector | distinct nonempty by values, sorted | Finance > QBO change log | SAME | Reused the artifact filter |
| Finance / QBO log | Status selector | exact match to batch st | Finance > QBO change log | SAME | Reused the artifact filter |
| Finance / QBO log | Count with filters applied | number matching both selectors / full loaded count | Finance > QBO change log | SAME | Same source formula |
| Finance / QBO log | Batch disclosure and sort | batch id, at, by, st, note, uw from synced log; newest first | Finance > QBO change log | SAME | Reused the artifact disclosure |
| Finance / QBO log | Line #, Action, Record, QBO ID, Before, After, Result | lines.n, act, obj/ref, id, before, after, st/err from synced log | Finance > QBO change log | SAME | Reused the artifact table |
| Finance / QBO log | CSV download | all loaded batches and their lines | Finance > QBO change log | DIFFERENT | Browser download preserves log columns and escapes spreadsheet formulas |
| Marketing / Content Queue | Review, approval, edits, questions, photos and history | boards/content/{posts,meta,briefs,replies,questions,photofiles}.json | Marketing > Content queue | PARTIAL | Full artifact queue, Site Health and Systems mount from the app. Photos use private metadata and delegated Graph. Worker requests use Ask Claude |
| Tools / Energy Credits | Credits lookup and calculations | Embedded credits reference | Tools | PARTIAL | Check runtime route and source version |
| Tools / Pricers | Duct, electrical, plumbing and pipe inputs, rates and run history | boards/{duct,elec,plumb,pipe}/{config,runs}.json | Tools | PARTIAL | Duct, electrical, plumbing and pipe use the artifact source via private synced packages. Confirm price and run-log parity per tool |
| Tools / HPWH | Sizing, equipment, codes and design | Artifact catalog/data/code and SharePoint records | Tools | PARTIAL | Compare runtime tool and calculation inputs |
| Add-on / Follow-ups | Reply and date choices | boards/proposal/followups.json, Graph drafts | Sales > Follow-ups | PARTIAL | Verify the action and saved record for each button |
| Add-on / Lead Times | Construction and Service, alert strip, vendor filter and saved edits | boards/leadtime/{items,alerts}.json | Construction / Service > Lead Times | PARTIAL | Restored Bills as of and red failed-PO refresh timestamp. Compare row actions and status fields |
| Add-on / Field Reports | Flags, report history and actions | SharePoint field report feeds | Construction / Service > Field Reports | PARTIAL | Verify both board filters and action destinations |
| Add-on / Timecard Exceptions | Exceptions and review | SharePoint timecard report feeds | Command > Timecard Exceptions | PARTIAL | Verify review parity and persistence |
| Add-on / Mgmt To Do | Task management | SharePoint management list | Command > Mgmt To Do | PARTIAL | Compare list operations and state |
| Add-on / Uniforms | Uniform orders, reports and export | SharePoint uniform lists | Marketing > Uniforms | PARTIAL | Compare reports and download fields |
| Connector / Claude chat | Existing chat list, create and reply | Claude chat service and boards/cc/chats.json | Command > Work / Personal / Ask Claude | DIFFERENT | Use Ask Claude for requests that require the Claude account; existing chat index depends on the exporter |
| Connector / fire_trigger and inboxAdd | Wake runner and add requests | boards/cc/inbox.json and Claude runner | Command > Ask Claude | PARTIAL | Verify pending request and runner pickup |
| Connector / Outlook drafts | Create and inspect draft | Microsoft Graph delegated mailbox | Command > Drafts and Sales > Follow-ups | PARTIAL | Verify existing graph draft paths |


## Continuation verification ? Dec 6, 11:05 PM Pacific

| Artifact place | Action/data | App place | Status | Evidence or remaining reason |
|---|---|---|---|---|
| Pipe pricer | Load shared price overrides | Tools > Pipe | SAME | At both 390/1280, CFG=true, DBERR empty, OV has 121 fields from boards/pipe/config.json; baseline CFG=false and no overrides |
| Pipe pricer | Load saved run log | Tools > Pipe | SAME | RUNS.length=2 at both widths; boards/pipe/runs.json has two records |
| Pipe pricer | Price calculation, whole-piece purchases, learned factors | Tools > Pipe | SAME | Private package runs the artifact's engLS/engLP/engGS/engUG, priceOut and learn implementations |
| Pipe pricer | Apply prices / save run / enter actual | Tools > Pipe | PARTIAL | Artifact handler retained and shared SPDB write route present; production price and run changes need isolated write acceptance |
| Proposal | Permit module | Sales > Needs you | SAME | OmniPermits loads from the private SharePoint runtime module at both widths |
| Content | Queue, health and systems panels | Marketing > full Content Queue | SAME | Artifact panes opened at both widths; their original view code is retained |
| Content | Meta receipt and failure reason | Marketing > Content Queue | DIFFERENT | Added explicit metaStatus/metaReason; historical posted rows are labeled queue receipts, not independently verified Meta receipts |
| Content | Website draft receipt | Marketing > Content Queue | DIFFERENT | Six approved items created as WordPress drafts; WordPress IDs and status read back via REST |
| Wrap-Up | Table text filter, sortable columns and source links | All tabular Wrap-Up sections | SAME | Restored artifact controls; browser checks unmatched filter/reset/sort at both widths |
| Queue | PC wake without routine token | Ask Claude | SAME | Scheduled task invoked authenticated Claude Code under engineering@; real inbox date request completed in 20 seconds after claim; tested at 390px via synced-file adapter |
| Content | Photo selection and saved trace | Full Content Queue | PARTIAL | Existing photo/trace handlers preserved; signed-in Graph photo write acceptance remains unverified |

The source index below is a code navigation aid, not evidence that each listed symbol is an independently tested action. PARTIAL remains visible where acceptance is incomplete; it must not be read as SAME.

## Source index

| Artifact place | What it shows/does | Data source | App place | Status | Fix |
|---|---|---|---|---|---|
| index.html:117 | tag | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:121 | go | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:134 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:223 | toast | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:224 | setHash | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:256 | ccOpen | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:258 | textOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:259 | readPaged | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:270 | blocksJSON | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:271 | errMsg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:274 | fireRunner | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:277 | inboxAdd | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:282 | askClaude | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:289 | projOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:290 | newChatLink | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:291 | copy | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:294 | loadTodo | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:298 | loadIncidents | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:305 | loadMail | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:318 | pacMid | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:319 | mailAvgDays | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:320 | mailCountDay | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:328 | loadMailAvg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:340 | mailAvgCards | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:347 | loadWrap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:353 | todoAction | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:362 | toggleSunk | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:365 | dateBreak | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:367 | withDates | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:368 | workItems | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:384 | pIdx | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:385 | metrics | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:395 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:411 | renderInner | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:417 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:421 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:438 | liveSend | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:452 | ccInbox | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:453 | ccDirect | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:473 | dashSubs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:474 | boardView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:485 | ccSeedImport | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:503 | dashView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:509 | composer | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:513 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:514 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:515 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:516 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:519 | replies | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:520 | lastBox | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:521 | card | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:524 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:525 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:526 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:527 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:529 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:531 | workView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:536 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:539 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:542 | incView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:545 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:547 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:550 | todoView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:557 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:558 | button, input, table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:560 | assignView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:562 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:564 | splitWrap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:596 | wrapView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:598 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:603 | rqKey | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:604 | rqCards | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:621 | rqOpenCount | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:622 | folderOpts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:623 | sinkBtn, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:624 | rqCardHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:628 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:632 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:633 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:644 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:646 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:649 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:650 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:651 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:654 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:658 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:661 | rqTpl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:662 | rqFill | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:670 | rqSync | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:671 | rqQuestionsHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:675 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:676 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:678 | htmlToText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:680 | loadBodies | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:697 | loadAllFolders | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:721 | folderMatches | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:729 | folderPickHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:733 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:735 | ruleFolder | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:744 | thrCacheGet | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:745 | thrCacheSet | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:746 | thrLookup | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:755 | thrPump | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:789 | threadGroups | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:796 | effFolder | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:804 | groupHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:811 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:816 | gSunk | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:821 | dayOrder | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:822 | secHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:824 | mailView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:841 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:844 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:846 | htmlBody | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:847 | payloadOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:848 | rqSave | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:857 | rqLearn | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:862 | fileCards | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:883 | fileTargets | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:888 | rqMove | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:892 | resolveFolderLocal | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:899 | resolveFolder | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:906 | rqDraftNow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:967 | inboxView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:971 | seatsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| index.html:1040 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:16 | textOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:17 | makeDirect | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:21 | slot | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:22 | free | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:23 | rateWait | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:24 | call | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:26 | readUri | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:28 | step | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:34 | isMissing | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:35 | read | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:39 | list | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:44 | folderId | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:56 | write | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:60 | copy | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:65 | makeRpc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:68 | rpc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:73 | makeDb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:75 | file | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:76 | parse | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:77 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:78 | snap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:83 | notify | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:84 | docSnap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:85 | poll | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:86 | ensureTimer | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:87 | subscribe | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:93 | applyTo | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:95 | mutate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:108 | split | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:109 | docRef | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:115 | query | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:123 | migrateFrom | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| spdb.js:135 | getMcp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:17 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:18 | loadBoard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:23 | loadPermits | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:24 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:25 | jobs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:31 | permits | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:34 | inspections | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:35 | wrapLead | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:36 | jobCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:38 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:39 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:40 | permitCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:42 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:43 | actionView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:46 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:49 | button, summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:50 | tbl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:51 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:53 | jobsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:54 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:55 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:56 | permitsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:57 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:58 | inspView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:59 | leadView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:60 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:64 | deptKpis | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:69 | kpiTiles | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:77 | kpiView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:93 | svcView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:98 | reviewView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:101 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:102 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:103 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:104 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:106 | reportsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:110 | kpiPages | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/construction.js:111 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:25 | bodyOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:26 | qb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:32 | qbMsg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:35 | mdText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:37 | mdTables | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:38 | mdSum | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:42 | agingTree | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:53 | sumB | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:55 | plParse | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:67 | bsVal | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:68 | byCustomer | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:70 | records | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:72 | walk | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:73 | walk | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:76 | sp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:80 | csv | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:82 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:83 | loadAll | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:106 | nums | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:107 | nums0 | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:141 | raw, summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:142 | sunk | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:143 | sinkBtn, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:145 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:150 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:151 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:156 | actionView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:157 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:160 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:161 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:163 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:164 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:167 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:171 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:174 | invList | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:177 | loadBills | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:183 | arView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:184 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:186 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:188 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:189 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:191 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:192 | apView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:194 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:196 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:199 | custLine | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:201 | cashView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:204 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:211 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:223 | acctMap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:224 | plRows | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:227 | chg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:228 | effCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:229 | plView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:232 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:233 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:240 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:247 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:251 | classData | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:267 | classView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:271 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:273 | summary, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:275 | planView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:291 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:296 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:297 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:299 | scView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:306 | mixView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:312 | logView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/finance.js:314 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:11 | db | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:14 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:16 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:25 | loadLeads | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:37 | postCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:40 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:43 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:44 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:45 | ideaCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:48 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:49 | leadCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:52 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:56 | actionView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:58 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:61 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:66 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:69 | tbl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:70 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:72 | queueView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:74 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:76 | healthView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:86 | leadsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:87 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:92 | ideasView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:95 | refView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:107 | revBodyRaw | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:108 | revBody | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:112 | revSigHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:114 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:127 | revHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:131 | revSeg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:132 | revMigrate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:137 | revCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:139 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:140 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:141 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:142 | reviewsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:143 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:144 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:145 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/marketing.js:162 | savePost | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:14 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:15 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:21 | chatFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:22 | bidBtns, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:23 | bidCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:25 | crmCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:26 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:27 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:28 | nums | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:36 | actionView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:39 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:40 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:43 | tbl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:45 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:48 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:49 | estBar, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:51 | kpiRow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:53 | bidsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:56 | subView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:60 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:61 | crmView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:63 | jobsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:64 | filingView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:69 | toolsView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:70 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/sales.js:79 | mountTool | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:17 | parse | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:58 | model | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:61 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:62 | actCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:64 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:65 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:66 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:67 | tbl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:70 | button, input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:73 | myWeek | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:77 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:78 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:79 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:80 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:84 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:85 | secView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:88 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:89 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:90 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:103 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:106 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| sections/wrap.js:107 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:259 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:260 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:284 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:285 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:286 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:302 | esc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:303 | toast | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:304 | d | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:306 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:313 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:322 | tt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:323 | weekLabel | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:324 | card | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:337 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:347 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:348 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:349 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:353 | photoKey | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:354 | picBlock | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:366 | ccPhotoFiles | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:368 | ccPhotoPending | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:369 | ccPhotoUrl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:370 | ccPhotoLoad | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:377 | ccPhotoExport | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:386 | save | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:417 | renderInbox | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:430 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:431 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:432 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:437 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:450 | updQueueBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:451 | renderQs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:455 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:456 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:466 | li | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:467 | renderBrief | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:473 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:476 | renderPlan | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:478 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:480 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:485 | ccAnnounce | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:488 | setTab | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:492 | fixItems | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:498 | fixBlock | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:505 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:519 | rows, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:524 | spark | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:530 | bigChart | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:547 | kpi | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:548 | deltaChip | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:555 | renderHealth | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:599 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:600 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:607 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:608 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:609 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:611 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:612 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:629 | renderLogins | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:639 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:674 | srCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:686 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:689 | srNeedsTom | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:690 | renderSys | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:692 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/content/index.html:712 | srResolveNames | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:30 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:217 | tabs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:218 | fld, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:219 | chk, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:220 | renderRes | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:221 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:222 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:225 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:230 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:233 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:234 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:236 | renderCom | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:237 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:238 | button, input, select, table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:240 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:241 | input, table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:247 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:249 | renderRuns, button, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:250 | renderMethod | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/credits/index.html:252 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:31 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:41 | fmt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:42 | run | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:49 | go | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:99 | sizeOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:104 | lbPerFt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:105 | gaugeOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:107 | roundFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:109 | line | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:145 | price | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:196 | preset | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:236 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:237 | save | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:240 | fresh | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:244 | confPill | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:247 | draw | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:253 | lineRow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:254 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:255 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:256 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:258 | drawPrice | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:260 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:261 | button, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:262 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:263 | button, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:279 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:280 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:281 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:283 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:284 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:288 | mathText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:309 | redrawKeep | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:317 | drawLog | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:321 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:325 | drawRuns | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:327 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:328 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:330 | drawMethod | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/duct/index.html:332 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:31 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:41 | fmt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:42 | run | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:49 | go | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:69 | esc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:189 | permitFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:192 | price | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:226 | nearest | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:249 | fresh | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:252 | save | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:255 | jobFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:256 | opts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:258 | draw | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:259 | chk, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:260 | drawPrice | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:261 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:262 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:263 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:264 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:265 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:266 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:267 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:277 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:278 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:287 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:290 | scopeLines | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:291 | mathText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:297 | askText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:300 | copyTo | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:312 | redrawKeep | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:321 | drawLog | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:323 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:327 | drawRuns | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:328 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:329 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:331 | drawMethod | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:335 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/elec/index.html:336 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:163 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:164 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:165 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:166 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:175 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:176 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:177 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:178 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:182 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:183 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:184 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:185 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:189 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:190 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:191 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:192 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:193 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:194 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:196 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:199 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:201 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:203 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:206 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:207 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:208 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:209 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:210 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:212 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:215 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:216 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:220 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:221 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:222 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:224 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:225 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:227 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:229 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:231 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:232 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:233 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:234 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:235 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:236 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:237 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:238 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:249 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:254 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:269 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:270 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:271 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:274 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:293 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:294 | th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:337 | setZone | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:338 | zipZone | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:343 | seg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:349 | inputs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:366 | running | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:368 | capReq | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:371 | storage | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:372 | hForCap | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:375 | effUnit | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:377 | plan | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:392 | minAmb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:394 | chart | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:417 | calc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:442 | th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:459 | gbb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:478 | catTable | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:483 | th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/index.html:496 | show | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:325 | esc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:331 | fmtMoney | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:332 | fmtMoneySigned | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:333 | bonusTile | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:345 | fmtPctSigned | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:346 | fmtPct | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:347 | fmtDate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:348 | fmtDateShort | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:349 | daysBetween | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:350 | num | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:405 | classify | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:420 | exceeds | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:434 | pillLabel | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:437 | tile | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:456 | actualTotalCostSafe | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:468 | remainingLine | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:490 | maskFactor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:491 | maskedTarget | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:499 | maskedTotalTarget | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:547 | notesAudience | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:558 | renderNotesList | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:566 | renderPublicNotesSection | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:588 | splitReadable | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:615 | renderReadableBlock | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:625 | mathGrid | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:634 | renderNotesMathBody | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:656 | renderShell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:677 | infoCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:704 | renderTabBar | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:709 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:727 | frac | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:728 | jobPoints | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:732 | curve | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:752 | pts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:753 | row | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:780 | weightsHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:790 | pointsHtml | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:793 | cell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:818 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:826 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:832 | money | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:833 | poolBanner | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:837 | renderService | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:839 | f | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:842 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:846 | fp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:851 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:852 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:860 | summary, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:874 | jbDb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:886 | rvId | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:887 | rvDocId | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:888 | rvInit | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:906 | rvRemoved | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:911 | rvScores | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:921 | rvPoolCount | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:922 | rvSave | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:931 | rvB | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:933 | personCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:934 | f | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:955 | renderReview | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:958 | f | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:968 | lImp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:969 | jImp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:971 | jp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:978 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:979 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:980 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:982 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:987 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:990 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:994 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1042 | savePdf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1052 | pdfBtn, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1053 | wirePdfBtns | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1058 | renderDyn | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1623 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1627 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1663 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1671 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1720 | mcpReady | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1727 | updateErrorText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1737 | dbRequest | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1745 | requestUpdate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1768 | isDone | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1769 | renderPermits | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1775 | renderDirectory | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1783 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1801 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1820 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1833 | setMode | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1839 | wireModes | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1843 | announceJb | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1849 | selectJob | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1863 | expandRuns | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1873 | collapseRuns | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1886 | uriOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1887 | runJs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1890 | listIds | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1891 | folderId | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1896 | readJsLive | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1898 | ok | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1908 | loadJs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1912 | parseList | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1917 | failMsg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1918 | showFail | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1919 | loadLive | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1925 | next | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/jobboard/index.html:1939 | bootBoard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:158 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:159 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:160 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:161 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:162 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:179 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:181 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:182 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:183 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:184 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:185 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:210 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:211 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:212 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:213 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:228 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:230 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:231 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:232 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:233 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:234 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:235 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:237 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:238 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:239 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:240 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:241 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:242 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:243 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:244 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:245 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:265 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:267 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:268 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:269 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:270 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:271 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:272 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:273 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:283 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:284 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:285 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:286 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:304 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:315 | expCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:316 | pbCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:317 | srcTag | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:318 | intakeCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:327 | freshNote | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:329 | reviewsCell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:339 | banner | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:341 | renderPortals | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:345 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:354 | milestones | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:360 | renderPermits | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:374 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:389 | renderClosed | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:395 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:405 | renderInspections | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:410 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:419 | renderStamp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:420 | renderNews | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:430 | renderReviews | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:439 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:451 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:452 | setTab | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:462 | merge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:475 | announce | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:478 | errText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:479 | loadFile | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/permits/index.html:485 | slug | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:176 | eff | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:177 | sc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:178 | P | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:179 | pairPrice | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:182 | acc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:183 | insP | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:184 | wrapPer | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:185 | buyer | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:186 | engLS | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:214 | engLP | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:244 | engGS | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:269 | engUG | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:280 | priceOut | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:285 | learn | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:309 | sizeOpts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:310 | tabsBar, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:311 | ticketShell | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:312 | viewLS | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:313 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:314 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:315 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:317 | viewLP | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:318 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:319 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:320 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:322 | viewGS | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:323 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:324 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:325 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:327 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:328 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:330 | viewUG | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:331 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:332 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:334 | viewLog | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:340 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:341 | viewPR | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:342 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:344 | input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:345 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:348 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:350 | announce | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:351 | dbErrText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:353 | stale | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:354 | checkedTxt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:355 | keyList | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:356 | refreshPrompt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:357 | staleBox, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:358 | calc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:366 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:367 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:368 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:371 | ref | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:392 | validKey | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:393 | applyUpdate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:403 | saveRun | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:410 | saveAct | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/pipe/index.html:414 | resolveNames | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:31 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:41 | fmt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:42 | run | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:49 | go | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:74 | band | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:117 | escl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:136 | r50 | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:137 | compute | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:207 | money, h1 | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:208 | copyOut | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:209 | chip | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:210 | esc | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:211 | load, save | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:234 | plumbers | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:235 | seedJob | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:236 | calib | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:237 | opts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:238 | sizesFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:239 | renderPrice | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:240 | button, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:241 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:242 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:243 | input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:244 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:245 | button, input, select, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:246 | button, input, select, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:247 | button, input, select, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:252 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:253 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:263 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:264 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:269 | renderPlumbers, button, input, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:278 | renderLog, button, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:280 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:284 | renderMethod | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:285 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:286 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/plumb/index.html:289 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:239 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:240 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:241 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:242 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:243 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:244 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:245 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:246 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:247 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:248 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:249 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:267 | today | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:268 | pd | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:269 | days | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:270 | fmt | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:271 | ago | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:272 | urg | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:273 | cdText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:277 | crmPill | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:282 | bidRow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:292 | sortBids | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:294 | renderEst | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:301 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:303 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:306 | renderJobs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:308 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:319 | who | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:320 | stamp | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:321 | resolveNames | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:322 | card | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:323 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:328 | renderCrm | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:333 | renderFiling | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:336 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:354 | renderTools | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:357 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:358 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:363 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:367 | money | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:368 | renderCatalog | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:371 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:373 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:379 | renderCodes | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:385 | rbPill | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:386 | opts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:387 | renderRebates | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:395 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:396 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:397 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:398 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:399 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:401 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:410 | openRebate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:412 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:413 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:415 | saveRebate | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:425 | counts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:443 | needsYou | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:452 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:454 | parseAlert | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:473 | keepFocus | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:474 | paint | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:496 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:499 | announce | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:500 | errText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:503 | openReview | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:505 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/index.html:513 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:88 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:89 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:95 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:125 | empty | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:127 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/qbo/index.html:160 | csv | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/catalog.js:1 | File-level configuration, style or reference data | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/codes.js:35 | ensureCss | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/codes.js:37 | chips, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/codes.js:38 | hl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/codes.js:39 | draw | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/hpwh/data.js:1 | File-level configuration, style or reference data | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/codes.js:35 | ensureCss | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/codes.js:37 | chips, button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/codes.js:38 | hl | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/codes.js:39 | draw | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| boards/proposal/permits.js | Embedded permit data | Runtime SharePoint permit export required | Sales > Proposal Engine | PARTIAL | Keep this file out of the public repo |
| addons/fieldreports.txt:16 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:17 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:23 | mini, summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:24 | view | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:31 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:35 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:36 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:37 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:51 | read | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:68 | report | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:79 | summary, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/fieldreports.txt:90 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:33 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:45 | model | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:75 | payWeek | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:76 | cfRow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:84 | throughMonday | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:97 | cards | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:101 | mondayTable | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:109 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:112 | view | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:116 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:118 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:120 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:121 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:122 | summary, table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:141 | tiles | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:147 | onFinance | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:148 | restyle | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:149 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:160 | cashFix | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:189 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:198 | arView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:202 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:206 | depositLine | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:214 | cashView | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:221 | summary, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/finance.txt:226 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:20 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:25 | isDue | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:28 | nextAfterSkip | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:32 | copyText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:33 | fallback | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:34 | draftOf | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:35 | card | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:47 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:48 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:49 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:50 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:51 | button, input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:53 | lists | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:57 | view | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:59 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:63 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:64 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:66 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/followups.txt:74 | save | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:42 | addDays | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:52 | normalize | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:57 | orderBy | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:64 | liveAlerts | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:85 | alertsFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:91 | rowsFrom | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:97 | groups | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:110 | advance | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:126 | change | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:198 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:200 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:203 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:206 | statusPicker | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:207 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:211 | etaPicker | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:212 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:216 | notes | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:225 | actions | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:231 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:234 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:238 | table | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:240 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:245 | render | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:285 | th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:315 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:335 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:340 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:341 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:344 | input | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:346 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:361 | bind | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:366 | apply | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:460 | read | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:467 | refresh | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:483 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:516 | view | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:521 | redCount | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:524 | openTab | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:530 | patchConstruction | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:550 | patchService | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:563 | patchCommand | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:571 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/leadtime.txt:578 | openLink | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:20 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:29 | tCard | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:33 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:34 | todos | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:39 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:40 | button, input, select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:54 | lineRow | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:55 | uniforms | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:57 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:59 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:60 | table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:62 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:63 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:64 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:65 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:66 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:67 | select | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:68 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:70 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/mgmt.txt:73 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:14 | start | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:17 | loadSheet | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:20 | card | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:23 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:25 | empty | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:26 | daily | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:30 | thursday | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/reports.txt:35 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/sales.txt:17 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/sales.txt:18 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/sales.txt:23 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/sales.txt:30 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/sales.txt:77 | load | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:39 | view | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:43 | button | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:57 | mount | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:80 | permitBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:98 | patch | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:140 | ageText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:147 | describe | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:155 | chat | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:158 | docs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:159 | valueFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:194 | section | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:200 | labelWithoutBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:205 | badge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:227 | desktopNav | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:251 | desktopBrand | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:283 | statusNode | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:291 | readDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:304 | refreshDesktopSources | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:320 | desktopStatus | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:363 | surface | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:372 | state | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:382 | actionStyle | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:399 | present | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/tools.txt:457 | watchDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:27 | group | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:38 | summary | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:103 | ageText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:110 | describe | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:118 | chat | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:121 | docs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:122 | valueFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:157 | section | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:163 | labelWithoutBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:168 | badge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:190 | desktopNav | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:214 | desktopBrand | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:246 | statusNode | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:254 | readDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:267 | refreshDesktopSources | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:283 | desktopStatus | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:326 | surface | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:335 | state | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:345 | actionStyle | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:362 | present | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| addons/ui.txt:420 | watchDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| overlay.json:1 | block, usable, cleanBody, reply, loader, loadLeads, savePost, phListDir, phBlob, phInit, phPump, phCandidates, phManifest, phSet, save, ccFire, srResolveNames, button, input, select, summary, table, th | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/freshness.js:16 | ageText | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/freshness.js:23 | describe | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/freshness.js:31 | chat | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/freshness.js:34 | docs | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/freshness.js:35 | valueFor | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:13 | section | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:19 | labelWithoutBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:24 | badge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:46 | desktopNav | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:70 | desktopBrand | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:102 | statusNode | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:110 | readDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:123 | refreshDesktopSources | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:139 | desktopStatus | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:182 | surface | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:191 | state | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:201 | actionStyle | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:218 | present | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation-round6.js:276 | watchDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:13 | section | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:19 | labelWithoutBadge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:24 | badge | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:46 | desktopNav | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:70 | desktopBrand | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:100 | surface | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:109 | state | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:119 | actionStyle | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:136 | present | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/presentation.js:192 | watchDesktop | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/round5.css:1 | File-level configuration, style or reference data | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/round6.css:1 | File-level configuration, style or reference data | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |
| design/round6.css.bak-1206-logo.txt:1 | File-level configuration, style or reference data | See source group above | Compare the matching app route | PARTIAL | Check visibility, inputs, output and available actions |

## Queue CLI completion

The cloud queue task remains the backup. The PC task accepts pending and legacy new, claims with a run ID, invokes Sonnet/acceptEdits and writes done/needs you with reply and finishedAt. One lock spans the whole CLI lifetime; timeout kills its process tree after 20 minutes. The test used the actual 390px app queue form and real synced inbox through a local test transport; the physical phone and signed-in Graph upload were not exercised. Five isolated tests pass, including engineering login, timeout recovery/preservation, and prompt argument separation.
