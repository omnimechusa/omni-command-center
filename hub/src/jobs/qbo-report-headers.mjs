// Bounded metadata only. Never retain report rows, customers, accounts or auth.
const names=new Set(['AgedReceivables','AgedReceivableDetail','AgedPayables','BalanceSheet','ProfitAndLoss']);
const type=value=>value===null?'null':Array.isArray(value)?'array':typeof value;
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const time=value=>typeof value==='string'&&value.length<=40&&/^\d{4}-\d\d-\d\dT[0-9:.]+(?:Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value));
function field(h,key,allowed){
 const present=h!==null&&typeof h==='object'&&Object.hasOwn(h,key),value=present?h[key]:undefined;
 return {present,type:present?type(value):'absent',value:present&&allowed(value)?value:null,valid:present&&allowed(value)};
}
export function reportHeaderDiagnostic(name,params,report){
 const h=report?.Header,request={};
 for(const key of ['report_date','as_of_date','start_date','end_date'])if(Object.hasOwn(params,key))request[key]=date(params[key])?params[key]:null;
 for(const key of ['accounting_method','summarize_column_by'])if(Object.hasOwn(params,key))request[key]=['Accrual','Cash','Classes','Total'].includes(params[key])?params[key]:null;
 const options=Array.isArray(h?.Option)?h.Option:[];
 return {requestedReport:names.has(name)?name:null,request,headerType:type(h),
  reportName:field(h,'ReportName',v=>names.has(v)),endPeriod:field(h,'EndPeriod',date),startPeriod:field(h,'StartPeriod',date),
  reportBasis:field(h,'ReportBasis',v=>['Accrual','Cash','None'].includes(v)),time:field(h,'Time',time),
  optionType:type(h?.Option),optionCount:options.length,reportDateOptions:options.filter(o=>o?.Name==='report_date').slice(0,4).map(o=>({type:type(o.Value),value:date(o.Value)?o.Value:null})),
  noReportDataOptions:options.filter(o=>o?.Name==='NoReportData').slice(0,4).map(o=>({type:type(o.Value),value:['true','false',true,false].includes(o.Value)?o.Value:null}))};
}
