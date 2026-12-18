import {JobBlocked} from './errors.mjs';
import {reportHeaderDiagnostic} from './qbo-report-headers.mjs';
export const money=value=>{if(value===null||value===undefined||value==='')return null;const text=String(value).trim().replaceAll(',','').replaceAll('$','');if(!text)return null;const n=Number(text.startsWith('(')&&text.endsWith(')')?'-'+text.slice(1,-1):text);return Number.isFinite(n)?n:null;};
// Python round(value,2): round the actual binary64 value to decimal cents, ties-to-even.
export function roundCents(value){
  if(!Number.isFinite(value))throw new JobBlocked('qbo_nonfinite_amount');
  const view=new DataView(new ArrayBuffer(8));view.setFloat64(0,Math.abs(value));const bits=view.getBigUint64(0),raw=Number((bits>>52n)&2047n),fraction=bits&((1n<<52n)-1n),mantissa=raw?fraction+(1n<<52n):fraction,exponent=(raw?raw-1023:-1022)-52;
  let numerator=mantissa*100n,denominator=1n;if(exponent>=0)numerator<<=BigInt(exponent);else denominator<<=BigInt(-exponent);
  let quotient=numerator/denominator;const remainder=numerator%denominator;if(remainder*2n>denominator||remainder*2n===denominator&&quotient%2n===1n)quotient++;
  return (value<0?-1:1)*Number(quotient)/100;
}
const round=roundCents;
const sum=(rows,key)=>round(rows.reduce((a,r)=>a+Math.max(0,money(r[key])??0),0));
const cells=row=>(row?.ColData||[]).map(c=>money(c.value));
export function extractAging(report,overdueKey){
  const columns=(report.Columns?.Column||[]).map(c=>String(c.ColTitle||'').trim()),rows=report.Rows||{},list=rows.Row||[];
  const amount=values=>[...values].reverse().find(v=>v!==null)??null;
  const buckets=values=>Object.fromEntries(values.flatMap((v,i)=>v!==null&&columns[i]&&columns[i].toLowerCase()!=='total'?[[columns[i],v]]:[]));
  const overdue=values=>round(values.reduce((total,v,i)=>total+((overdueKey==='over30'?['31','61','91']:['61','91']).some(prefix=>columns[i]?.trim().startsWith(prefix))?(v??0):0),0));
  const grand=[...list].reverse().find(r=>String(r.group||'').toLowerCase()==='grandtotal'&&r.Summary);
  let values=grand?cells(grand.Summary):cells(rows.Summary);if(!values.length&&list.length)values=cells(list.at(-1).Summary);
  const total=amount(values),people=[];
  function add(label,values){label=String(label||'').trim();const value=amount(values);if(label&&!['total','grand total'].includes(label.toLowerCase())&&value!==null)people.push({name:label,total:value,[overdueKey]:overdue(values)});}
  for(const row of list){const header=row.Header?.ColData||[];if(header.length&&row.Summary&&String(row.group||'').toLowerCase()!=='grandtotal')add(header[0].value,cells(row.Summary));else if(row.ColData)add(row.ColData[0]?.value,cells(row));}
  return {total,buckets:buckets(values),check:total===null||Math.abs(round(people.reduce((a,r)=>a+r.total,0))-total)<.01,[overdueKey]:overdue(values),[overdueKey==='over60'?'customers':'vendors']:people};
}
export function extractBalance(balance){
  const bank=[],ar=[],retainage=[];
  function walk(node,section=''){
    const header=node.Header?.ColData||[],label=String(header[0]?.value??node.group??''),here=(section+' / '+label).replace(/^[ /]+|[ /]+$/g,''),data=node.ColData||[],name=String(data[0]?.value||'').trim(),value=data.length>1?money(data.at(-1).value):null,context=(here+' / '+name).toLowerCase();
    if(String(node.type||'').toLowerCase()==='data'&&name&&value!==null&&!name.toLowerCase().startsWith('total ')){
      const row={name,balance:round(value)};if(here.toLowerCase().includes('bank accounts')||/checking|savings|bank|payments to deposit/i.test(name))bank.push(row);
      if(/accounts? receivable|a\/r/.test(context)&&!context.includes('retainage'))ar.push(row);if(context.includes('retainage'))retainage.push(row);
    }
    for(const row of node.Rows?.Row||[])walk(row,here);
  }walk(balance);
  const total=rows=>round(rows.reduce((a,r)=>a+r.balance,0));
  return {bankAccounts:bank,bookCash:total(bank.filter(r=>!r.name.toLowerCase().includes('payments to deposit'))),paymentsToDeposit:total(bank.filter(r=>r.name.toLowerCase().includes('payments to deposit'))),arAccounts:ar,netBookAR:total(ar),retainageAccounts:retainage,retainage:total(retainage)};
}
export function invoiceAging(report,today){
  const titles=(report.Columns?.Column||[]).map(c=>String(c.ColTitle||c.MetaData?.[0]?.Value||'').trim().toLowerCase());
  const index=(...names)=>titles.findIndex(t=>names.includes(t));const type=index('transaction type','type'),due=index('due date'),customer=index('customer','customer full name','customer name','name');let balance=index('open balance','balance');if(balance<0)balance=titles.length-1;
  const buckets={Current:0,'1-30':0,'31-60':0,'61-90':0,'91+':0,Unbucketed:0},customers=new Map();let total=0;
  function date(value){let s=String(value||'').trim().slice(0,10);if(/^\d{1,2}\/\d{1,2}\/(\d{2}|\d{4})$/.test(s)){let [m,d,y]=s.split('/');if(y.length===2)y=Number(y)>=69?'19'+y:'20'+y;s=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');}if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null;}
  function walk(node,inherited=''){
    const header=node.Header?.ColData||[],name=String((customer>=0&&customer<header.length?header[customer]?.value:header[0]?.value)??inherited).trim()||inherited,values=node.ColData||[];
    if(String(node.type||'').toLowerCase()==='data'&&values.length){
      const kind=String(values[type]?.value||values[0]?.value||'').trim().toLowerCase(),amount=balance>=0?money(values[balance]?.value):null;
      if(kind==='invoice'&&amount!==null&&amount>0){const deadline=date(values[due]?.value),age=deadline===null?null:(date(today)-deadline)/86400000,label=age===null?'Unbucketed':age<=0?'Current':age<=30?'1-30':age<=60?'31-60':age<=90?'61-90':'91+';total+=amount;buckets[label]+=amount;const who=String(values[customer]?.value||name).trim()||name;if(who){const row=customers.get(who)||{name:who,total:0,over60:0};row.total+=amount;if(age!==null&&age>60)row.over60+=amount;customers.set(who,row);}}
    }
    for(const child of node.Row||node.Rows?.Row||[])walk(child,name);
  }walk(report.Rows||{});
  return {invoiceDetailTotal:round(total),buckets:Object.fromEntries(Object.entries(buckets).map(([k,v])=>[k,round(v)])),over60:round(buckets['61-90']+buckets['91+']),customers:[...customers.values()].map(r=>({...r,total:round(r.total),over60:round(r.over60)}))};
}
export function attachCredits(customers,payments,credits){
  const rows=new Map(customers.map(r=>[r.name,{...r}])),byName=new Map();
  for(const [entity,key] of [...payments.map(r=>[r,'UnappliedAmt']),...credits.map(r=>[r,'Balance'])]){const amount=money(entity[key])??0,name=String(entity.CustomerRef?.name||entity.CustomerRef?.value||'').trim();if(amount>0&&name)byName.set(name,(byName.get(name)||0)+amount);}
  for(const row of rows.values()){row.credits=round(byName.get(row.name)||0);byName.delete(row.name);}
  for(const [name,value] of byName)rows.set(name,{name,total:0,over60:0,credits:round(value)});
  return [...rows.values()].sort((a,b)=>b.total-a.total);
}
export const departments=['Commercial Construction','Residential Construction','Commercial Service','Residential Service'];
export function classMargins(report,start,end){
  const header=report.Header||{};if(header.ReportBasis!=='Accrual'||header.StartPeriod!==start||header.EndPeriod!==end)throw new JobBlocked('qbo_report_basis_or_period');
  const indexes=new Map(),groups=new Map();
  for(const [i,col] of (report.Columns?.Column||[]).entries()){const name=String(col.ColTitle||col.MetaData?.find(m=>m.Name==='ColKey')?.Value||'').trim().replace('/Maintenance','');if(departments.includes(name)){if(indexes.has(name))throw new JobBlocked('qbo_duplicate_class');indexes.set(name,i);}}
  function walk(node){for(const row of node.Rows?.Row||[]){if(['Income','COGS','GrossProfit'].includes(row.group)){if(groups.has(row.group))throw new JobBlocked('qbo_duplicate_group');groups.set(row.group,row.Summary?.ColData||[]);}walk(row);}}walk(report);
  const result={};for(const dep of departments){const i=indexes.get(dep),value=group=>i===undefined?null:money(groups.get(group)?.[i]?.value),income=value('Income'),cogs=value('COGS'),gross=value('GrossProfit');if(income!==null&&cogs!==null&&gross!==null&&Math.abs(income-cogs-gross)>.02)throw new JobBlocked('qbo_gross_profit_reconciliation');const reason=i===undefined?'Department class missing':[income,cogs,gross].some(v=>v===null)?'Income, COGS or Gross Profit summary missing':null;result[dep]={income,cogs,margin_dollars:reason===null?gross:null,margin_pct:reason===null&&income!==0?round(gross/income*100):null,reason};}
  return {start,end,as_of:header.Time??null,departments:result,accounting_method:header.ReportBasis};
}
export async function qboSnapshot(reader,{today,now,legacySources,clock=()=>new Date().toISOString(),onReportHeader}){
  if(legacySources&&(!Array.isArray(legacySources.cashRows)||!legacySources.previous?.ar||!legacySources.previous?.plClass))throw new JobBlocked('qbo_legacy_preflight_required');
  const month=today.slice(0,8)+'01',year=today.slice(0,4)+'-01-01',qmonth=String(Math.floor((Number(today.slice(5,7))-1)/3)*3+1).padStart(2,'0'),quarter=today.slice(0,5)+qmonth+'-01';
  const packets=new Map();
  const report=(name,params)=>{const key=JSON.stringify([name,Object.entries(params).sort(([a],[b])=>a.localeCompare(b))]);if(!packets.has(key))packets.set(key,{name,params:{...params},value:Promise.resolve().then(()=>reader.getReport(name,params)).then(value=>{onReportHeader?.(reportHeaderDiagnostic(name,params,value));return value;})});return packets.get(key).value;},aged={report_date:today,accounting_method:'Accrual'};
  const arReport=await report('AgedReceivables',aged),detailReport=await report('AgedReceivableDetail',aged),apReport=await report('AgedPayables',aged);
  const pnl={mtd:await report('ProfitAndLoss',{start_date:month,end_date:today,summarize_column_by:'Total'}),ytd:await report('ProfitAndLoss',{start_date:year,end_date:today,summarize_column_by:'Total'})};
  const periods={};for(const [key,start] of Object.entries({mtd:month,qtd:quarter,ytd:year})){periods[key]=classMargins(await report('ProfitAndLoss',{start_date:start,end_date:today,summarize_column_by:'Classes',accounting_method:'Accrual'}),start,today);if(Object.values(periods[key].departments).some(d=>d.reason))throw new JobBlocked('qbo_department_report_incomplete');}
  const departmentMargins={asOf:now,source:'Existing QuickBooks API ProfitAndLoss; Classes; Accrual',periods};
  const sheet=extractBalance(await report('BalanceSheet',{as_of_date:today,accounting_method:'Accrual'}));
  const invoices=await reader.query('Invoice',"Balance > '0'"),payments=await reader.query('Payment',null),credits=await reader.query('CreditMemo',"Balance > '0'");
  const ar=extractAging(arReport,'over60'),ap=extractAging(apReport,'over30'),detail=invoiceAging(detailReport,today),invoiceTotal=sum(invoices,'Balance');
  Object.assign(ar,{agedGrandTotal:ar.total,invoiceTotal,unappliedPayments:sum(payments,'UnappliedAmt'),unappliedCredits:sum(credits,'Balance'),unappliedTotal:round(sum(payments,'UnappliedAmt')+sum(credits,'Balance')),buckets:detail.buckets,over60:detail.over60,invoiceDetailTotal:detail.invoiceDetailTotal,invoiceCustomers:attachCredits(detail.customers,payments,credits),netBookTotal:sheet.netBookAR,retainage:sheet.retainage,checkNetBooks:sheet.netBookAR!==null&&ar.total!==null&&Math.abs(sheet.netBookAR-ar.total)<.01,checkInvoiceDetail:Math.abs(invoiceTotal-detail.invoiceDetailTotal)<.01,checkInvoiceBuckets:Math.abs(Object.values(detail.buckets).reduce((a,b)=>a+b,0)-invoiceTotal)<.01,report:arReport});ap.report=apReport;
  // Missing bank metadata fails the candidate as a whole; it cannot silently erase the legacy sidecar.
  const accountRows=await reader.query('Account',legacySources?null:"AccountType = 'Bank'");
  if(!Array.isArray(accountRows))throw new JobBlocked('qbo_account_shape');
  const accounts=accountRows.filter(r=>r.AccountType==='Bank').map(r=>Object.fromEntries(['Id','Name','AccountType','AccountSubType','CurrentBalance','Active','CurrencyRef'].map(k=>[k,r[k]??null])));
  const result={live:{asOf:now,source:'qbo-api',ar,ap,pnl,departmentMargins,cash:sheet.bankAccounts,cashTotal:sheet.bookCash,paymentsToDeposit:sheet.paymentsToDeposit,arControlAccounts:sheet.arAccounts,retainageAccounts:sheet.retainageAccounts},departmentMargins,bankMetadata:{asOf:now,source:'qbo-api Account GET',accounts}};
  if(legacySources){
    const {requestPlan}=await import('./qbo-legacy/index.mjs');
    const raw={classes:{}},periodAsOf={};
    for(const item of requestPlan(today).reuseFromSameExistingQboSession){
      if(!item.report)continue;
      const value=await report(item.report,item.params);
      if(item.key.startsWith('classes.')){const period=item.key.slice(8);raw.classes[period]=value;periodAsOf[period]=value.Header?.Time;}
      else raw[item.key]=value;
    }
    const capturedAt=clock();
    result.legacyPacket={today,capturedAt,updatedAt:now,periodAsOf,reports:raw,accounts:accountRows,previous:legacySources.previous,cashRows:legacySources.cashRows};
    result.sourceReportEvidence={schemaVersion:1,capturedAt,reports:await Promise.all([...packets.values()].map(async p=>({...p,value:await p.value}))),accounts:accountRows,entities:{Invoice:invoices,Payment:payments,CreditMemo:credits,Account:accountRows}};
  }
  return result;
}
