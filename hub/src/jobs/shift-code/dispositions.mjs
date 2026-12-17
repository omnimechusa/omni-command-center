/** Complete 3b scope; this catalogue does not register timers or retire work. */
export const jobs3b=[
 ['bid-refresh-evening','bids','draft date/alert reconciliation','C:/OmniAgent/bidboard/scan.py; advance.py','mail-folder/date evidence and external calendar/ToDo effects remain read-only plans'],
 ['bid-refresh','bids','scan/due/alert half only','C:/OmniAgent/bidboard/scan.py; advance.py','card/CRM judgment retained'],
 ['lucas-filing','existing-PC','reuse qualified fixed runner/backstop','C:/OmniAgent/lucasfiling/lucas_filing.py','mail moves excluded here; existing qualified runner owns execution'],
 ['folder-manual-watch','folders','complete queue/KPI/manifest change planning','C:/OmniAgent/foldersync/folder_sync.py; foldersync_upload.py','upload queue != manual watch; CONFIRMED/LIKELY/CONFLICT classification and full sources remain required'],
 ['closeout-weekly','closeout','closed/hold/startup/page-percent data plan','omni-closeout-weekly; closeout_refresh.py and closeout_browser.js','actual source scripts/list bindings/page percent needed for full projection'],
 ['closeout-builder','closeout','read-only package input/data plan','omni-closeout-package; auto-close-procedure.md','PDF template, actual supplied-equipment sections and link/bookmark proof required'],
 ['tool-purchase','employees','full mirrored runbook employee transitions + XLSX private draft','gate/project-docs/Tool Purchasing App Build/runbook-tool-employee-sync.md','OMNI-HR ToolAccounts GET/list permission and full source; recalc zero-error and Separated sheet binding required'],
 ['quarterly-financing','source-gap','retain real customer-financing portal procedure','gate/procedures/quarterly-financing.txt','financing-plans.md and current GreenSky/Optimus/EGIA evidence unavailable; cannot substitute QBO totals for customer-plan math'],
 ['field-knowledge-delta','drift','complete revision/changed-file detector','C:/OmniAgent/fieldknowledge/fk_changed_scan.py','mail/project/field source coverage must be complete; runner FK semantic digest/publication stays separate'],
 ['sop-sync','drift','complete revisions gate; fixes remain judgment','gate/project-docs/BuildOps Entry & Admin/runbook-sop-sync.md','STATE/all setup docs/skills/memory and acknowledged baseline required'],
 ['pe-drift','drift','live-instruction versus history roles/revisions','gate/project-docs/Proposal Engine/project-info.json','semantic rule conflict/fix remains judgment; history is not live instructions'],
 ['wrapup-mon-wed','wrapup','exact canonical full HTML + score math + marked narrative slots','wrapup/project-docs/newsletter-render.py.md; score-render.py.md','fresh complete narrative/data sourcing; Mon-Wed ready14:15 existing send14:30 unchanged'],
 ['wrapup-thu','wrapup','same renderer; original Thursday timing/recipient','gate/procedures/wrapup-thu.txt','source narrative/meeting facts and original send route retained'],
 ['wrapup-fri','wrapup','same renderer; full Friday data/score output','gate/procedures/wrapup-fri.txt','full refresh/meeting facts; existing send route retained'],
].map(([job,module,implemented,legacy,remaining])=>({job,module,implemented,legacy,remaining,actualWholeJobPublishedMatches:0,retireJOBLIST:false,deploy:false}));
export const judgment3b=['permit-check','bidboard-builder','content-nightly','content-weekly','city-pages','site-check-chrome','systems-review','pricer'];
export const remainingJudgment=['field-knowledge-sync','reply-drafts-morning','reply-drafts-midday','reply-drafts-evening','todo-done-check-judgment','ideas-judgment-r27'];
export function rosterDisposition(job){
 const code=jobs3b.find(row=>row.job===job);
 if(code)return {...code,category:'3b_code_or_explicit_source_gap'};
 if(judgment3b.includes(job))return {job,category:'3b_judgment_with_existing_source_gate',retireJOBLIST:false,deploy:false};
 if(remainingJudgment.includes(job))return {job,category:'retained_judgment_or_other_owner_PC_runner',retireJOBLIST:false,deploy:false};
 throw new Error('unrecognized_JOB_LIST_entry');
}
export function retirementStatus(job,receipts){
 const unique=new Map();
 for(const r of receipts||[])if(r.job===job&&r.scope==='whole_job'&&r.actualPublication===true&&r.allFieldsCompared===true&&r.businessFieldsMatch===true&&r.sourceStable===true&&r.outputPathSame===true&&r.timeRuleSame===true&&r.recipientSame===true&&r.actualRunId)unique.set(r.actualRunId,r);
 return {job,actualDistinctMatchedPublications:unique.size,eligibleForMainRetirementReview:unique.size>=2,automaticRetirement:false,procedureEdits:0,taskChanges:0};
}
