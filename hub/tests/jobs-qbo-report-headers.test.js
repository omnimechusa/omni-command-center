import test from 'node:test';
import assert from 'node:assert/strict';
import {requireReport} from '../src/jobs/qbo-legacy/values.mjs';
import {reportHeaderDiagnostic} from '../src/jobs/qbo-report-headers.mjs';
const today='2026-12-16';
// Actual PC/API header STRUCTURE only; dates synthetic, no company data.
function aging(name='AgedReceivables'){return {Header:{Time:'2026-12-16T19:30:03-08:00',ReportName:name,EndPeriod:today,SummarizeColumnsBy:'Total',Currency:'USD',Option:[{Name:'report_date',Value:today},{Name:'NoReportData',Value:'false'}]}};}

test('documented actual aging headers omit basis and preserve raw absence without fabrication',()=>{
 for(const name of ['AgedReceivables','AgedReceivableDetail','AgedPayables']){
  const value=aging(name),before=JSON.stringify(value);assert.equal(requireReport(value,name,today),value);
  assert.equal(JSON.stringify(value),before);assert.equal(Object.hasOwn(value.Header,'ReportBasis'),false);
 }
});
test('aging explicit Cash/null/unknown basis is refused even with valid identity/date',()=>{
 for(const basis of ['Cash',null,'',false,'Unknown']){
  const r=aging();r.Header.ReportBasis=basis;assert.throws(()=>requireReport(r,'AgedReceivables',today),/report_name_date_or_basis/);
 }
 const r=aging();r.Header.ReportBasis='Accrual';assert.equal(requireReport(r,'AgedReceivables',today),r);
});
test('aging missing basis requires exact independent report_date and strict name/end date',()=>{
 for(const mutate of [r=>delete r.Header.Option,r=>r.Header.Option=[],r=>r.Header.Option[0].Value='2026-12-15',r=>r.Header.Option.push({Name:'report_date',Value:today}),r=>r.Header.ReportName='AgedReceivablesDetail',r=>r.Header.EndPeriod='2026-12-15']){
  const r=aging();mutate(r);assert.throws(()=>requireReport(r,'AgedReceivables',today));
 }
 const r=aging();r.Header.ReportBasis='Accrual';r.Header.Option[0].Value='2026-12-15';assert.throws(()=>requireReport(r,'AgedReceivables',today));
});
test('BalanceSheet/P&L never inherit the aging missing-basis exception',()=>{
 for(const name of ['BalanceSheet','ProfitAndLoss']){
  const r=aging(name);assert.throws(()=>requireReport(r,name,today));r.Header.ReportBasis='Accrual';assert.equal(requireReport(r,name,today),r);
 }
});
test('header diagnostics retain exact allowed name/date/type and exclude business/auth data',()=>{
 const r=aging();r.Header.Private='SENSITIVE_SENTINEL';r.Header.Option.push({Name:'customer',Value:'SENSITIVE_SENTINEL'});r.Rows={name:'SENSITIVE_SENTINEL'};
 const diagnostic=reportHeaderDiagnostic('AgedReceivables',{report_date:today,accounting_method:'Accrual',access_token:'SENSITIVE_SENTINEL'},r);
 assert.equal(diagnostic.reportName.value,'AgedReceivables');assert.equal(diagnostic.endPeriod.value,today);assert.equal(diagnostic.reportBasis.type,'absent');assert.equal(diagnostic.reportBasis.value,null);
 assert.equal(JSON.stringify(diagnostic).includes('SENSITIVE_SENTINEL'),false);assert.equal(JSON.stringify(diagnostic).includes('access_token'),false);
 r.Header.ReportBasis={token:'SENSITIVE_SENTINEL'};r.Header.ReportName='SENSITIVE_SENTINEL';r.Header.EndPeriod='SENSITIVE_SENTINEL';
 const bad=reportHeaderDiagnostic('AgedReceivables',{},r);assert.equal(bad.reportBasis.type,'object');assert.equal(bad.reportName.value,null);assert.equal(bad.endPeriod.valid,false);assert.equal(JSON.stringify(bad).includes('SENSITIVE_SENTINEL'),false);
});
