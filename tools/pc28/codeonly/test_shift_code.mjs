import test from 'node:test';
import assert from 'node:assert/strict';
import {folderPlan,kpiDuplicates,recoverFolderQueue,uploadPlan,manualChanges} from '../../../hub/src/jobs/shift-code/folders.mjs';
import {employeePlan} from '../../../hub/src/jobs/shift-code/employees.mjs';
import {revisionPlan,verifyMirror} from '../../../hub/src/jobs/shift-code/drift.mjs';
import {recordMove,gcFixed,bidRefreshDraft} from '../../../hub/src/jobs/shift-code/bids.mjs';
import {lastFieldDay,closeoutDataPlan} from '../../../hub/src/jobs/shift-code/closeout.mjs';
import {artifact,hash} from '../../../hub/src/jobs/shift-code/common.mjs';
import {fixedEven,scorePerson} from '../../../hub/src/jobs/shift-code/scores.mjs';
import {fillNarrative} from '../../../hub/src/jobs/shift-code/wrapup.mjs';
import {jobs3b,judgment3b,retirementStatus,rosterDisposition} from '../../../hub/src/jobs/shift-code/dispositions.mjs';
import {readFileSync} from 'node:fs';
import {fieldKnowledgeWorkPlan} from '../../../hub/src/jobs/shift-code/field-knowledge.mjs';
const now='2026-12-17T06:00:00Z',today='2026-12-16';
const source=rows=>({checkedAt:now,complete:true,rows});
const employee=(firstName,lastName,email)=>({firstName,lastName,email});
const account=(id,name,email,status='Active',extra={})=>({id,EmployeeName:name,Email:email,AccountStatus:status,Balance:0,WeeklyRate:50,HRFolder:'',...extra});
function employees(rows,accounts){return {employees:{...source(rows),activeOnly:true,totalCount:rows.length},accounts:source(accounts),today,now};}

test('folder legacy names, sizes, unknown sizes and same ISO-week dupes preserve output',()=>{
 const files=[['KPI Reports/2026-12-14 report.pdf','2026-12-14 report.pdf',10,1797200000],['KPI Reports/2026-12-15 report.pdf','2026-12-15 report.pdf',11,1797300000],['Safety/A.pdf','A.pdf',5,1797300000]];
 assert.deepEqual(kpiDuplicates(files),['KPI Reports/2026-12-14 report.pdf']);
 const tied=[['KPI Reports/a.pdf','2026-12-14 report.pdf',1,1797200000],['KPI Reports/z.pdf','2026-12-14 report.pdf',1,1797200000]];
 assert.deepEqual(kpiDuplicates(tied),['KPI Reports/z.pdf']);
 const p=folderPlan({folders:{'9260001':['9260001 Job']},files:{'9260001 Job':files},attachments:{'9260001':[{name:'Safety - A.pdf',file:'',size:null}]},asOf:now,localComplete:true,remoteComplete:true});
 assert.equal(p.counts.missing,2);assert.equal(p.counts.deleteCandidates,1);assert.equal(p.counts.buildopsAttachments,1);assert.equal(p.counts.sizeKnown,false);
 assert.throws(()=>folderPlan({folders:{x:[]},files:{},attachments:{},localComplete:true,remoteComplete:false}),/incomplete/);
 const unmatched=folderPlan({folders:{'9260002':['9260002 Job']},files:{},attachments:{},localComplete:true,remoteComplete:true,unmatchedReasons:{'9260002':'no BuildOps job'}});
 assert.equal(unmatched.counts.matched,0);assert.deepEqual(unmatched.unmatchedFolders,['9260002 Job (no BuildOps job)']);
 assert.throws(()=>folderPlan({folders:{'9260002':['9260002 Job']},files:{},attachments:{},localComplete:true,remoteComplete:true}),/coverage_missing/);
});
test('full folder queue cannot silently treat cap as total',()=>{
 const a={id:'9260001/A.pdf',kind:'attachment_missing',version:12},b={id:'9260001/B.pdf',kind:'attachment_remote_only',version:13};
 const gate={complete:true,items:[a],truncated:true,item_count:2};
 assert.deepEqual(recoverFolderQueue(gate,[a,b]),[a,b]);assert.throws(()=>recoverFolderQueue(gate,[a]),/does_not_match/);
 const plan=uploadPlan({gate,pendingWork:[a,b],local:{complete:true,files:{[a.id]:{isFile:true,size:12,path:'X:/Job/A.pdf'}},duplicates:{'9260001':[]}}});
 assert.equal(plan.uploads.length,1);assert.equal(plan.reviews.length,1);assert.equal(plan.uploads[0].destination,'job attachment');
});
test('employee new hire fields, exact HR suffix, permanent exceptions and no live writes',()=>{
 const p=employees([employee('Ada','Example','ADA@example.test'),employee('Sarah','Bilderback','sarah@example.test')],[]);
 p.hrFolders={complete:true,rows:['123 ADA EXAMPLE']};const plan=employeePlan(p);
 assert.equal(plan.operations.length,1);assert.equal(plan.operations[0].fields.Cap,750);assert.equal(plan.operations[0].fields.WeeklyRate,50);assert.equal(plan.operations[0].fields.HRFolder,'123 ADA EXAMPLE');
 assert.equal(plan.flags[0].kind,'permanent_separation_still_active_in_BuildOps');assert.equal(plan.transport,'draft_only_no_list_or_workbook_publication');
});
test('employee deactivation waits14days including zero; reactivation precedes separation',()=>{
 const p=employeePlan(employees([], [account(1,'Ex, A','a@example.test'),account(2,'Ex, B','b@example.test','Deactivated',{DeactivatedDate:'2026-12-02',Balance:'100.50'})]));
 assert.equal(p.nextAccounts[0].AccountStatus,'Deactivated');assert.equal(p.nextAccounts[1].AccountStatus,'Separated');assert.equal(p.separated[0].BalanceAtSeparation,'100.50');
 assert.equal(p.workbook.appendSeparated[0].FinalCheckAction,'Take $100.50 from final paycheck(s) - confirm with payroll');
 const back=employeePlan(employees([employee('A','Ex','a@example.test')],[account(1,'Ex, A','a@example.test','Deactivated',{DeactivatedDate:'2026-01-01'})]));
 assert.equal(back.nextAccounts[0].AccountStatus,'Active');assert.equal(back.nextAccounts[0].DeactivatedDate,null);
});
test('employee incomplete/ambiguous email cannot mass deactivate; Separated stays separated',()=>{
 const p=employees([],[]);p.employees.complete=false;assert.throws(()=>employeePlan(p),/incomplete/);
 const duplicate=employees([employee('A','Ex','a@example.test'),employee('B','Ex','A@example.test')],[]);assert.throws(()=>employeePlan(duplicate),/duplicate/);
 const p2=employeePlan(employees([employee('A','Ex','a@example.test')],[account(1,'Ex, A','a@example.test','Separated')]));assert.equal(p2.changed,false);
});
test('drift uses separate live instructions and history; baseline never advanced by polling',()=>{
 const files=[{id:'live',role:'live_project_instructions',sha256:'a'.repeat(64)},{id:'history',role:'change_note_history',sha256:'b'.repeat(64)}];
 const args={source:{complete:true,checkedAt:now,coverage:['all project docs'],files},job:'pe-drift',now};
 const first=revisionPlan(args);assert.equal(first.has_work,true);assert.equal(revisionPlan({...args,baseline:first.nextBaseline}).has_work,false);
 assert.equal(revisionPlan(args).has_work,true);assert.throws(()=>revisionPlan({...args,source:{...args.source,files:files.slice(1)}}),/distinct_required/);
 assert.throws(()=>revisionPlan({...args,now:'invalid'}),/stale/);
 const baseline=structuredClone(first.nextBaseline);baseline.files.live.role='other';assert.equal(revisionPlan({...args,baseline}).has_work,true);
});
test('mirror integrity checks real bytes against producer manifest, not semantic drift',()=>{
 const raw='actual bytes';const p=verifyMirror({manifest:{ok:true,checkedAt:now,projects:[{project:'P',ok:true,missing:['optional-alias.md'],files:[{file:'P/A.md',sha256:hash(raw)}]}]},contents:{'P/A.md':raw},now});
 assert.equal(p.ok,true);assert.match(p.scope,/not_semantic/);
 assert.equal(p.missingReferences.length,1);assert.equal(p.coversOnlyManifestListedFiles,true);
});
test('bid previous-date list and dict shape preserved, fixed GC dates never rolled',()=>{
 const a=recordMove({prev_dates:[],dates:{outlook:'old'}},'2026-12-14',now,'PC');assert(Array.isArray(a.prev_dates));
 const b=recordMove({prev_dates:{custom:'keep'},dates:{todo:'old'}},'2026-12-14',now,'PC');assert.equal(b.prev_dates.custom,'keep');assert.equal(b.prev_dates.todo,'old');assert.equal(b.date_moves.length,1);
 assert.equal(gcFixed({due_source:'gc'}),true);
 const p=bidRefreshDraft({scan:{asOf:now,outlookAvailable:true,people:{tom:{duePush:[{bid_id:'b',oldDue:'2026-12-14',newDue:'2026-12-17'}]}}},bids:{updatedAt:'old',docs:{b:{due:'2026-12-14',due_fixed:true}}},meta:{docs:{}},now,evening:true});
 assert.equal(p.effects.length,0);assert.equal(p.outputs['boards/proposal/bids.json'].updatedAt,'old');assert.equal(p.crmWrites,false);
});
test('closeout excludes closed, protects holds/startup date and never invents percent',()=>{
 assert.equal(lastFieldDay([{date:'2026-05-01',hours:8},{date:'2026-09-01',hours:3}]),'2026-05-01');
 const p=closeoutDataPlan({source:{complete:true,checkedAt:now,jobs:[{id:'j',kind:'project',percentComplete:null,startupDate:'2026-01-01',holdUntil:'2027-01-01',visits:[{date:'2026-12-01',hours:8,timeType:'Project Visit'}]}]},now,today});
 assert.equal(p.updates[0].allowWorkItems,false);assert.equal(p.updates[0].patch.startupDate,undefined);assert.deepEqual(p.report.unknownPercent,['j']);assert.equal(p.publicationAllowed,false);
});
test('private artifact path contract rejects arbitrary targets',()=>{
 assert.throws(()=>artifact('../live.json',{}),/invalid/);assert.throws(()=>artifact('C:/live.json',{}),/invalid/);
 assert.equal(artifact('boards/proposal/bids.json',{docs:{}}).bytes>0,true);
});

test('canonical Python rounding and score totals preserve binary ties-to-even',()=>{
 assert.equal(fixedEven(2.5),'2');assert.equal(fixedEven(3.5),'4');assert.equal(fixedEven(-2.5),'-2');
 assert.equal(fixedEven(2.675,2),'2.67');assert.equal(fixedEven(1.25,1),'1.2');assert.equal(fixedEven(1.35,1),'1.4');
 const p=scorePerson({who:'Example',groups:[{done:1,of:8},{done:null,of:3},{done:0,of:0}]},{Example:[{total:50,week:'prior'}]});
 assert.equal(p.total,12);assert.equal(p.running,31);assert.equal(p.groups[1].pct,null);assert.equal(p.groups[2].pct,null);
 assert.throws(()=>fixedEven(NaN),/invalid/);
});

test('narrative patches explicit slots only and escapes inserted prose',()=>{
 const html='KEEP<!--HUB:NARRATIVE:notes:START-->old<!--HUB:NARRATIVE:notes:END-->TABLES';
 assert.equal(fillNarrative(html,{notes:'<safe> & ready'}),'KEEP<!--HUB:NARRATIVE:notes:START-->&lt;safe&gt; &amp; ready<!--HUB:NARRATIVE:notes:END-->TABLES');
 assert.throws(()=>fillNarrative(html,{missing:'x'}),/missing_or_duplicate/);
 assert.throws(()=>fillNarrative(html+html,{notes:'x'}),/missing_or_duplicate/);
});

test('retirement needs two distinct whole-job actual publications, no scoped/synthetic shortcuts',()=>{
 assert.equal(jobs3b.length,14);assert.equal(judgment3b.length,8);
 assert(jobs3b.every(j=>j.actualWholeJobPublishedMatches===0&&!j.retireJOBLIST&&!j.deploy));
 const a={job:'wrapup-mon-wed',scope:'whole_job',actualPublication:true,allFieldsCompared:true,businessFieldsMatch:true,sourceStable:true,outputPathSame:true,timeRuleSame:true,recipientSame:true,actualRunId:'a'};
 assert.equal(retirementStatus(a.job,[a,a]).eligibleForMainRetirementReview,false);
 assert.equal(retirementStatus(a.job,[a,{...a,actualRunId:'b',scope:'renderer'}]).eligibleForMainRetirementReview,false);
 assert.equal(retirementStatus(a.job,[a,{...a,actualRunId:'b',actualPublication:false}]).eligibleForMainRetirementReview,false);
 const valid=retirementStatus(a.job,[a,{...a,actualRunId:'b'}]);
 assert.equal(valid.eligibleForMainRetirementReview,true);assert.equal(valid.automaticRetirement,false);
});

test('all29 actual JOB LIST occurrences have an explicit retained disposition',()=>{
 const inventory=JSON.parse(readFileSync(new URL('./evidence/source-inventory.json',import.meta.url),'utf8'));
 assert.equal(inventory.roster.length,29);
 for(const row of inventory.roster){const result=rosterDisposition(row.job);assert.equal(result.retireJOBLIST,false);assert.equal(result.deploy,false);}
 assert.throws(()=>rosterDisposition('invented-job'),/unrecognized/);
});

test('FK filesystem-only feeds fail open; complete project/mail revisions bind to real DONE',()=>{
 const scan={asOf:now,complete:true,newJobs:[],changed:{},inbox:[]};
 assert.equal(fieldKnowledgeWorkPlan({scan,now}).has_work,true);
 assert.equal(fieldKnowledgeWorkPlan({scan,now}).complete,false);
 const args={scan,now,email:{complete:true,checkedAt:now,revisions:[]},projectDocs:{complete:true,checkedAt:now,revisions:[{id:'doc',version:'real-version'}]}};
 const first=fieldKnowledgeWorkPlan(args);assert.equal(first.has_work,true);
 const done=first.nextDONE;assert.equal(fieldKnowledgeWorkPlan({...args,done}).has_work,false);
 const changed=structuredClone(args);changed.projectDocs.revisions[0].version='new-version';assert.equal(fieldKnowledgeWorkPlan({...changed,done}).has_work,true);
 assert.equal(fieldKnowledgeWorkPlan({...args,done,now:'2027-01-01T00:00:00Z'}).has_work,true);
});
