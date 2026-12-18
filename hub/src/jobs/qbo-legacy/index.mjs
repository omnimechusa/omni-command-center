// Candidate-only adapter. Inputs are host-supplied captured GET/workbook data.
// No auth/session client, filesystem, publisher, timers or business mutations.
import {projectAR} from './ar.mjs';
import {projectCash} from './cash.mjs';
import {projectPL,periodPlan} from './pl-class.mjs';
import {allFieldDiff} from '../comparison.mjs';
export const ROOT='Open Construction Projects/Claude outputs/boards/finance/';
export const legacyPaths={ar:ROOT+'ar-latest.json',plClass:ROOT+'pl_class.json'};
export function requestPlan(today){
 const dates=periodPlan(today);
 return {reuseFromSameExistingQboSession:[
  {key:'arSummary',report:'AgedReceivables',params:{report_date:today,accounting_method:'Accrual'}},
  {key:'arDetail',report:'AgedReceivableDetail',params:{report_date:today,accounting_method:'Accrual'}},
  {key:'balance',report:'BalanceSheet',params:{as_of_date:today,accounting_method:'Accrual'}},
  ...Object.entries(dates).map(([period,{start,end}])=>({key:'classes.'+period,report:'ProfitAndLoss',params:{start_date:start,end_date:end,summarize_column_by:'Classes',accounting_method:'Accrual'}})),
  {key:'accounts',query:'Account',where:null,allPagesRequired:true}],
  nonQboDependencies:[{source:'Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx',sheet:'Vendor Balance Detail',purpose:'cash window; never replace with QBO cash totals'}],
  writesAllowed:false,credentialOperation:false};
}
export function buildLegacyCandidates(input){
 const blockers=[];let cash;
 if(input.cashRows)cash=projectCash(input.cashRows);else blockers.push('AP_approval_workbook_not_supplied_cash_last_good_only');
 const ar=projectAR({summary:input.reports.arSummary,detail:input.reports.arDetail,balance:input.reports.balance,today:input.today,
  capturedAt:input.capturedAt,updatedAt:input.updatedAt,previous:input.previous?.ar,cash});
 const pl=projectPL({reports:input.reports.classes,today:input.today,updatedAt:input.updatedAt,asOf:input.periodAsOf,accounts:input.accounts,previous:input.previous?.plClass});
 blockers.push(...pl.blockers);
 return {outputs:[{path:legacyPaths.ar,value:ar},{path:legacyPaths.plClass,value:pl.value}],
  coverage:{ARDetail:true,ARSummary:true,balance:true,PLClass:!pl.blockers.length,cashWorkbook:cash!==undefined,
   lastGoodCashPreserved:cash===undefined&&Boolean(input.previous?.ar?.cash),paymixIsQbo:false,complete:blockers.length===0},
  blockers,publicationAuthorized:false,productionWrites:false,credentialReadOrRefresh:false};
}
export function compareLegacy(reference,candidate){
 // Preserve raw source/received timestamps, every amount, date and array order.
 // Nothing is silently normalized away for acceptance.
 const differences=allFieldDiff(reference,candidate);
 return {exactMatch:differences.length===0,differences,automaticCutoverAllowed:false};
}
