// Host-selected source preflight and completeness enforcement; no auth/session.
import {createHash} from 'node:crypto';
import {JobBlocked} from '../errors.mjs';
import {readCashWorkbook} from '../qbo-workbook.mjs';
import {CASH_SOURCE} from './cash.mjs';
import {legacyPaths} from './index.mjs';
import {prepareAllQboOutputs,allQboOutputPaths} from './publication.mjs';
export const sourceEvidencePaths={workbook:'jobs-evidence/qbo-finance/ap-approval-source.xlsx',
 sources:'jobs-evidence/qbo-finance/source-provenance.json',reports:'jobs-evidence/qbo-finance/raw-qbo-reports.json'};
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
function jsonFile(file){
 try{const value=JSON.parse(file.bytes.toString('utf8').replace(/^\uFEFF/,''));if(!record(value))throw Error();return value;}
 catch{throw new JobBlocked('qbo_legacy_prior_json_invalid');}
}
export async function readLegacySources(shared,{previousFiles}={}){
 if(typeof shared?.read!=='function')throw new JobBlocked('qbo_legacy_shared_reader_missing');
 const files={};
 for(const path of [legacyPaths.ar,legacyPaths.plClass]){
  const file=previousFiles?.get(path)??await shared.read(path);
  if(!Buffer.isBuffer(file?.bytes))throw new JobBlocked('qbo_legacy_prior_bytes_missing');
  files[path]=file;
 }
 const previous={ar:jsonFile(files[legacyPaths.ar]),plClass:jsonFile(files[legacyPaths.plClass])};
 if(!record(previous.plClass.periods))throw new JobBlocked('qbo_legacy_prior_pl_periods_missing');
 const workbook=await shared.read(CASH_SOURCE);
 const decoded=await readCashWorkbook(workbook?.bytes);
 const describe=(path,file)=>({path,sha256:hash(file.bytes),bytes:file.bytes.length,eTag:file.meta?.eTag??null,
  lastModifiedDateTime:file.meta?.lastModifiedDateTime??null});
 return {previous,cashRows:decoded.rows,workbookBytes:workbook.bytes,
  evidence:{files:[...Object.entries(files).map(([path,file])=>describe(path,file)),describe(CASH_SOURCE,workbook)],
   workbook:{sheet:decoded.sheet,date1904:decoded.date1904,formulaCells:decoded.formulaCells,dateCells:decoded.dateCells,
    unconsumedCacheIssues:decoded.unconsumedCacheIssues},recalculated:false}};
}
export function completeLegacyOutputs(existing,packet){
 const result=prepareAllQboOutputs(existing,packet);
 if(result.legacyCoverage.complete!==true||result.legacyBlockers.length){
  const error=new JobBlocked('qbo_legacy_sources_or_reconciliation_incomplete');
  const coverageKeys=['ARDetail','ARSummary','balance','PLClass','cashWorkbook','lastGoodCashPreserved','paymixIsQbo','complete'];
  const allowed=/^(?:PL_(?:mtd|lm|ytd)_(?:report_missing|report_older_than_36h|reconciliation_failed)|AP_approval_workbook_not_supplied_cash_last_good_only)$/;
  const pl=result.outputs.find(o=>o.path===legacyPaths.plClass)?.value;
  error.qboLegacyDiagnostics={schemaVersion:1,blockers:result.legacyBlockers.map(b=>allowed.test(b)?b:'unrecognized_legacy_blocker'),
   coverage:Object.fromEntries(coverageKeys.map(k=>[k,typeof result.legacyCoverage[k]==='boolean'?result.legacyCoverage[k]:null])),
   periods:Object.fromEntries(['mtd','lm','ytd'].map(k=>{const p=pl?.periods?.[k];return [k,{present:Boolean(p),stale:p?.stale===true,checkOK:typeof p?.check?.ok==='boolean'?p.check.ok:null,
    rows:Array.isArray(p?.rows)?p.rows.length:null,classes:Array.isArray(p?.classes)?p.classes.length:null,
    mismatchColumns:p?.check?.mismatch?Object.keys(p.check.mismatch).length:null,
    classesMinusTotalNonzero:Number.isFinite(p?.check?.classesMinusTotal)?p.check.classesMinusTotal!==0:null,
    netIncomeColumns:p?.check?.netIncome?Object.keys(p.check.netIncome).length:null}];}))};
  throw error;
 }
 if(result.outputs.length!==allQboOutputPaths.length||new Set(result.outputs.map(o=>o.path)).size!==allQboOutputPaths.length
  ||allQboOutputPaths.some(path=>!result.outputs.some(o=>o.path===path)))throw new JobBlocked('qbo_legacy_five_outputs_required');
 for(const output of result.outputs){
  const previous=output.validate;
  output.validate=value=>{
   previous?.(value);
   if(output.path===legacyPaths.plClass)for(const period of ['mtd','lm','ytd'])if(value.periods?.[period]?.check?.ok!==true||value.periods[period].stale)throw new JobBlocked('qbo_legacy_pl_not_reconciled');
   if(output.path===legacyPaths.ar&&(!record(value.cash)||!Number.isFinite(value.detail?.net)||!Number.isFinite(value.summary?.total)))throw new JobBlocked('qbo_legacy_ar_cash_contract');
  };
 }
 return result;
}
