import {folderPlan,kpiDuplicates,recoverFolderQueue,uploadPlan,manualChanges} from '../../../hub/src/jobs/shift-code/folders.mjs';
import {employeePlan} from '../../../hub/src/jobs/shift-code/employees.mjs';
import {verifyMirror,revisionPlan} from '../../../hub/src/jobs/shift-code/drift.mjs';
import {bidRefreshDraft,recordMove} from '../../../hub/src/jobs/shift-code/bids.mjs';
import {wrapupDraft} from '../../../hub/src/jobs/shift-code/wrapup.mjs';
import {closeoutDataPlan,lastFieldDay} from '../../../hub/src/jobs/shift-code/closeout.mjs';
import {fieldKnowledgeWorkPlan} from '../../../hub/src/jobs/shift-code/field-knowledge.mjs';
import {scorePerson} from '../../../hub/src/jobs/shift-code/scores.mjs';
let text='';for await(const c of process.stdin)text+=c;
try{
 const {mode,input,options={}}=JSON.parse(text);let result;
 switch(mode){
  case 'folder':result=folderPlan(input);break;
  case 'kpi':result=kpiDuplicates(input);break;
  case 'folder-queue':result=recoverFolderQueue(input.gate,input.pendingWork);break;
  case 'upload-plan':result=uploadPlan(input);break;
  case 'manual-delta':result=manualChanges(input);break;
  case 'employees':result=employeePlan(input);break;
  case 'mirror':result=verifyMirror(input);break;
  case 'drift':result=revisionPlan(input);break;
  case 'fk':result=fieldKnowledgeWorkPlan(input);break;
  case 'bids':result=bidRefreshDraft(input);break;
  case 'record-move':result=recordMove(input.bid,input.oldDue,input.stamp,input.by);break;
  case 'wrapup':result=wrapupDraft(input,options).html;break;
  case 'wrapup-data':result={html:wrapupDraft(input,options).html,scores:input.scores.map(person=>scorePerson(person,input.score_history||{}))};break;
  case 'closeout':result=closeoutDataPlan(input);break;
  case 'last-field-day':result=lastFieldDay(input,options);break;
  default:throw Error('fixed_projection_mode_required');
 }
 process.stdout.write(JSON.stringify({ok:true,result}));
}catch(error){process.stdout.write(JSON.stringify({ok:false,error:error.code||error.message||error.name}));process.exitCode=2;}
