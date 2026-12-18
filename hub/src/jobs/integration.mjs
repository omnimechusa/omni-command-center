import {buildServiceIndex} from './service-index.mjs';
import {serviceInputs} from './catalogs.mjs';
import {validateServiceIndex,validateLegacy} from './contracts.mjs';
import {qboSnapshot} from './qbo.mjs';
import {JobBlocked} from './errors.mjs';
import {renderWrapup,validatePublishedWrapup} from './wrapup.mjs';
import {readLegacySources,completeLegacyOutputs,sourceEvidencePaths,hash} from './qbo-legacy/host.mjs';
import {allQboOutputPaths} from './qbo-legacy/publication.mjs';
export const OUTPUT_ROOT='Open Construction Projects/Claude outputs';
export const paths={service:OUTPUT_ROOT+'/boards/service/jobs-index.json',qbo:OUTPUT_ROOT+'/boards/finance/qbo/live.json',margins:OUTPUT_ROOT+'/boards/finance/department-margins.json',bank:OUTPUT_ROOT+'/boards/finance/qbo/bank-accounts26.json',wrapup:OUTPUT_ROOT+'/wrapup/wrapup.html',dayplan:OUTPUT_ROOT+'/gate/dayplan.json'};
export function csvRows(source){
  const rows=[],row=[];let field='',quoted=false;
  for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){field+='"';i++;}else if(quoted||!field)quoted=!quoted;else throw new JobBlocked('scorecard_csv_invalid');}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&source[i+1]==='\n')i++;row.push(field);rows.push([...row]);row.length=0;field='';}else field+=c;}
  if(quoted)throw new JobBlocked('scorecard_csv_unclosed_quote');if(field||row.length){row.push(field);rows.push(row);}const header=rows.shift();if(!header)throw new JobBlocked('scorecard_csv_empty');return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(header.map((k,i)=>[k.replace(/^\uFEFF/,''),r[i]??''])));
}
async function scorecard(shared){const {bytes}=await shared.read(OUTPUT_ROOT+'/boards/finance/scorecard/jobs.csv');const rows=csvRows(bytes.toString('utf8'));if(rows.length&&(!Object.hasOwn(rows[0],'Job/Project #')||!Object.hasOwn(rows[0],'Report dept')))throw new JobBlocked('scorecard_csv_columns_changed');return Object.fromEntries(rows.map(r=>[r['Job/Project #']||'',r['Report dept']||'']));}
function validateQbo(live){validateLegacy('qbo-live',live);if(live?.source!=='qbo-api'||!live.ar||!live.ap||!live.pnl||!live.departmentMargins||!Array.isArray(live.cash)||!Object.hasOwn(live,'cashTotal'))throw new JobBlocked('qbo_live_contract');return live;}
export function createJobs({buildOps,qbo,shared,wrapupData,qboClock}){
  return [{id:'service-index',paths:[paths.service],async build({now}){const data=buildServiceIndex({...await serviceInputs(buildOps,await scorecard(shared),now),updatedAt:now});return {rows:data.jobs.length,outputs:[{path:paths.service,value:data,validate:validateServiceIndex}]};}},
  {id:'qbo-finance',paths:[...allQboOutputPaths,...Object.values(sourceEvidencePaths)],async build({now,qboLegacyFiles,onQboReportHeader,onQboSourceCapture,onQboLegacyDiagnostics}){
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now)).map(p=>[p.type,p.value]));
    const today=parts.year+'-'+parts.month+'-'+parts.day;
    // Fixed source preflight happens BEFORE opening the auth/refresh session.
    const sources=await readLegacySources(shared,{previousFiles:qboLegacyFiles});
    const value=await qbo.withSession(reader=>qboSnapshot(reader,{today,now,legacySources:sources,clock:qboClock,onReportHeader:onQboReportHeader}));
    const current={rows:value.live.ar.customers.length,outputs:[{path:paths.qbo,value:value.live,validate:validateQbo},
      {path:paths.margins,value:value.departmentMargins,validate:v=>{if(Object.keys(v.periods||{}).length!==3)throw new JobBlocked('qbo_margin_contract');}},
      {path:paths.bank,value:value.bankMetadata,validate:v=>{if(!Array.isArray(v.accounts))throw new JobBlocked('qbo_bank_contract');}}]};
    // Persist private immutable source evidence before the legacy gate can throw.
    await onQboSourceCapture?.({sources,snapshot:value});
    let built;
    try{built=completeLegacyOutputs(current,value.legacyPacket);}
    catch(error){if(error.qboLegacyDiagnostics)onQboLegacyDiagnostics?.(error.qboLegacyDiagnostics);throw error;}
    const workbookHash=hash(sources.workbookBytes);
    return {...built,outputs:[...built.outputs,
      {path:sourceEvidencePaths.workbook,value:sources.workbookBytes,validate:v=>{if(!Buffer.isBuffer(v)||hash(v)!==workbookHash)throw new JobBlocked('qbo_workbook_evidence_integrity');}},
      {path:sourceEvidencePaths.sources,value:{schemaVersion:1,...sources.evidence,capturedAt:value.sourceReportEvidence.capturedAt},validate:v=>{if(v.schemaVersion!==1||v.files?.length!==3||v.files.some(f=>!/^[a-f0-9]{64}$/.test(f.sha256))||v.recalculated!==false)throw new JobBlocked('qbo_source_evidence_contract');}},
      {path:sourceEvidencePaths.reports,value:value.sourceReportEvidence,validate:v=>{if(v.schemaVersion!==1||!Array.isArray(v.accounts)||!Array.isArray(v.reports)||v.reports.length<7||v.reports.some(r=>!r.name||!r.params||!r.value?.Header)||['AgedReceivables','AgedReceivableDetail','AgedPayables','BalanceSheet','ProfitAndLoss'].some(name=>!v.reports.some(r=>r.name===name)))throw new JobBlocked('qbo_report_evidence_contract');}}]};
  }},
  ...['mtw','thu','fri'].map(kind=>({id:'wrapup-'+kind,paths:[paths.wrapup],async build({now}){
    if(!wrapupData)throw new JobBlocked('wrapup_source_adapter_missing');
    const input=await wrapupData(kind,now);
    if(input.complete!==true||!input.scoreHTML||!input.sourceAsOf||!input.allSectionsVerified)throw new JobBlocked('wrapup_sources_or_scores_incomplete');
    const html=renderWrapup(input.data,{...input.links,today:now.slice(0,10),scoreHTML:input.scoreHTML,narrativeSlots:input.narrativeSlots??[{id:'heads-up',text:''},{id:'narrative',text:''}]});return {rows:input.data.jobs.length,outputs:[{path:paths.wrapup,value:html,validate:validatePublishedWrapup}]};
  }}))];
}
export function registerTimers(app,{run,jobs,schedules,enabled=[]}){
  const lookup=new Map(jobs.map(j=>[j.id,j]));
  for(const id of enabled){const job=lookup.get(id),schedule=schedules[id];if(!job||typeof schedule!=='string'||schedule.trim().split(/\s+/).length!==6)throw new JobBlocked('timer_schedule_not_verified');
    app.timer('jobs-'+id,{schedule,useMonitor:true,runOnStartup:false,handler:async(timer)=>{
      const last=timer.scheduleStatus?.last;if(!last||Number.isNaN(Date.parse(last)))throw new JobBlocked('timer_occurrence_missing');return run(job,new Date(last).toISOString());
    }});
  }
}
