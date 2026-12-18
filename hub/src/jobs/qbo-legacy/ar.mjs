import {key,cents,dollars,day,age,blocked,grid,requireReport,timestamp} from './values.mjs';
export const BUCKETS=['Current','1-30','31-60','61-90','91+'];
export function summaryGrid(rows){
 for(let i=0;i<rows.length;i++){
  const codes=rows[i].map(key),names=['current','130','3160','6190'];if(!names.every(n=>codes.includes(n))||!codes.includes('total'))continue;
  const last=codes.findIndex(c=>['90','91','90andover','91andover','over90','over91'].includes(c));if(last<0)continue;
  const indexes=[...names.map(n=>codes.indexOf(n)),last];
  for(const row of rows.slice(i+1).reverse())if(row.slice(0,Math.min(...indexes)).some(c=>/^\s*(?:grand\s+)?total\s*$/i.test(String(c??'')))){
   const buckets=Object.fromEntries(BUCKETS.map((b,j)=>[b,cents(row[indexes[j]])??0])),reported=cents(row[codes.indexOf('total')]);
   return {total:dollars(reported??Object.values(buckets).reduce((a,b)=>a+b,0)),buckets:Object.fromEntries(Object.entries(buckets).map(([k,v])=>[k,dollars(v)]))};
  }
 }blocked('AR_summary_columns_or_total');
}
export function detailGrid(rows,asOf){
 if(!day(asOf))blocked('detail_asOf');let index=-1,codes,type;
 for(let i=0;i<rows.length;i++){const c=rows[i].map(key),t=['transactiontype','type','txntype'].map(k=>c.indexOf(k)).find(k=>k>=0);if(t!==undefined&&c.includes('openbalance')&&c.includes('duedate')){index=i;codes=c;type=t;break;}}
 if(index<0)blocked('AR_detail_columns');const open=codes.indexOf('openbalance'),due=codes.indexOf('duedate'),buckets=Object.fromEntries(BUCKETS.map(k=>[k,0])),types={};
 let credits=0,other=0,invoiceCount=0,creditCount=0,undatedCount=0;
 const creditTypes=new Set(['creditmemo','creditnote','payment','receivepayment','customerpayment','unappliedpayment','unappliedcashpayment']);
 for(const row of rows.slice(index+1)){const kind=key(row[type]),balance=cents(row[open]);if(!kind||['type','transactiontype','total','subtotal'].includes(kind)||!balance)continue;types[kind]=(types[kind]||0)+balance;
  if(['invoice','invoices'].includes(kind)&&balance>0){invoiceCount++;const dueDate=day(row[due]);let bucket='Unbucketed';if(!dueDate)undatedCount++;else{const days=age(asOf,dueDate);bucket=BUCKETS[days<=0?0:days<=30?1:days<=60?2:days<=90?3:4];}buckets[bucket]=(buckets[bucket]||0)+balance;}
  else if(creditTypes.has(kind)){credits+=balance;creditCount++;}else other+=balance;
 }
 if(!invoiceCount&&!creditCount&&!Object.keys(types).length)blocked('AR_detail_no_classified_transactions');const total=Object.values(buckets).reduce((a,b)=>a+b,0);
 return {total:dollars(total),buckets:Object.fromEntries(Object.entries(buckets).map(([k,v])=>[k,dollars(v)])),credits:dollars(credits),other:dollars(other),net:dollars(total+credits+other),invoiceCount,creditCount,undatedCount,byType:Object.fromEntries(Object.entries(types).map(([k,v])=>[k,dollars(v)]))};
}
export function balanceGrid(rows){
 const result={};for(const row of rows)for(let i=0;i<row.length-1;i++){
  const label=String(row[i]??'').trim().replace(/^\d+\s+/,'');
  for(const [field,pattern] of Object.entries({retainage:/^(?:accounts? receivable\s*[-:]?\s*)?retainage(?:\s+receivable)?$/i,bookAR:/^(?:total\s+)?accounts?\s+receivable(?:\s*\(a\/r\))?$/i,paymentsToDeposit:/^(?:payments to deposit|undeposited funds)$/i}))
   if(pattern.test(label)){const n=row.slice(i+1).map(cents).find(v=>v!==null);if(n!==undefined)result[field]=dollars(n);}
 }return result;
}
export function projectAR({summary,detail,balance,today,capturedAt,updatedAt,previous={},cash}){
 if(!day(today))blocked('today');timestamp(capturedAt);timestamp(updatedAt);
 for(const name of ['detail','summary','balance'])if(previous[name]?.receivedAt&&Date.parse(previous[name].receivedAt)>Date.parse(capturedAt))blocked('newer_AR_last_good_'+name);
 const wrap=value=>({asOf:today,receivedAt:capturedAt,...value});
 const out={...structuredClone(previous),updatedAt,source:'QuickBooks API reports; legacy finance projection'};
 out.detail=wrap(detailGrid(grid(requireReport(detail,'AgedReceivableDetail',today)),today));
 out.summary=wrap(summaryGrid(grid(requireReport(summary,'AgedReceivables',today))));
 out.balance=wrap(balanceGrid(grid(requireReport(balance,'BalanceSheet',today))));
 if(out.detail.asOf===out.summary.asOf)out.summaryDifference=dollars(cents(out.detail.net)-cents(out.summary.total));
 if(cash!==undefined)out.cash=structuredClone(cash);return out;
}
