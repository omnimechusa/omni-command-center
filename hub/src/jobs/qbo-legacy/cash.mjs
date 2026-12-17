// The dated AP-approval cash window is a workbook projection, NOT a QBO API report.
import {key,cents,dollars,day,blocked} from './values.mjs';
export const CASH_SOURCE='Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx';
export function projectCash(rows){
 if(!Array.isArray(rows))blocked('AP_workbook_required');
 const at=(r,c)=>rows[r]?.[c],find=(p,start=0)=>{for(let i=start;i<rows.length;i++)if(p(rows[i],i))return i;blocked('AP_workbook_columns');};
 const reportDate=day(at(0,6)),head=find(r=>key(r[13])==='paymentsthru'),through=day(at(head+1,13));
 const balance=find(r=>key(r[6])==='bankbalance'&&key(r[7])==='approvedtotals');
 const [bank,approved,remaining]=[6,7,8].map(c=>cents(at(balance+1,c))),start=find(r=>key(r[13])==='wafdtotal'),wafd=cents(at(start,15));
 const header=find(r=>key(r[14])==='date'&&['amt','amount'].includes(key(r[15])),start+1),entries=[];
 for(let i=header+1;i<rows.length;i++){const row=rows[i],vendor=String(row[13]??'').trim();if(!vendor&&!row[14]&&!row[15])break;const on=day(row[14]),value=cents(row[15]);if(vendor&&on&&value!==null&&value!==0)entries.push({vendor,date:on,amount:dollars(value),cells:`N${i+1}:P${i+1}`});}
 if([reportDate,through,bank,approved,remaining,wafd].some(v=>v===null))blocked('AP_workbook_dated_cash_missing');
 const committed=entries.filter(e=>e.date<=through),payroll=[...new Set(entries.filter(e=>e.date>through&&/\bdirect deposit\s*\(pr\)|\bpr\s*941/i.test(e.vendor)).map(e=>e.date))].sort(),payrollDate=payroll[0]??null;
 const total=committed.reduce((s,e)=>s+cents(e.amount),0);let running=remaining;
 const days=[{date:through,balance:dollars(running),entries:committed,approvedAP:dollars(approved)}];
 if(payrollDate){const future=entries.filter(e=>e.date>through&&e.date<=payrollDate);for(const date of [...new Set(future.map(e=>e.date))].sort()){const dated=future.filter(e=>e.date===date);running-=dated.reduce((s,e)=>s+cents(e.amount),0);days.push({date,balance:dollars(running),entries:dated});}}
 return {source:CASH_SOURCE,sheet:'Vendor Balance Detail',reportDate,through,wafd:dollars(wafd),wafdCell:`P${start+1}`,approvedAP:dollars(approved),remaining:dollars(remaining),cashAfterCharges:dollars(bank),committedThrough:dollars(total),checkDifference:dollars(wafd-total-bank),remainingDifference:dollars(bank-approved-remaining),days,payrollDate,payrollBalance:payrollDate?dollars(running):null};
}
