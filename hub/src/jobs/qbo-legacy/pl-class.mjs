import {roundCents} from '../qbo.mjs';
import {blocked,timestamp,key,day} from './values.mjs';
const sections={income:['Income',1],costofgoodssold:['Cost of Goods Sold',-1],expenses:['Expenses',-1],expense:['Expenses',-1],otherincome:['Other',1],otherexpense:['Other',-1],otherexpenses:['Other',-1]};
const account=/^\s*(\d{3,6}(?:[.\-]\d+)?)\s+(.*)$/;
function num(v){if(v===null||v===undefined||v==='')return null;let s=String(v).trim().replace(/[$,]/g,'');if(/^\(.*\)$/.test(s))s='-'+s.slice(1,-1);const n=Number(s);return Number.isFinite(n)?n:null;}
// Match the installed Python 3.12 parser's builtin sum(float values), including
// cancellation and signed zero; do not change money rounding or tolerances.
// https://github.com/python/cpython/blob/3.12/Python/bltinmodule.c
export function pythonFloatSum(values){let total=0,correction=0;for(const value of values){const next=total+value;correction+=Math.abs(total)>=Math.abs(value)?(total-next)+value:(value-next)+total;total=next;}return correction&&Number.isFinite(correction)?total+correction:total;}
export function parseClassRows({columns,rows,dateRange}){
 if(!Array.isArray(columns)||columns.filter(c=>c.toLowerCase()==='total').length!==1||columns.length!==new Set(columns).size)blocked('PL_class_columns');
 const classes=columns.filter(c=>c.toLowerCase()!=='total'),out=[],sums={};let section=null,sign=1,stack=[],net={};
 for(const row of rows){const text=String(row.label??'').trim();if(!text)continue;const low=text.toLowerCase(),amounts=Object.fromEntries(columns.map((n,i)=>[n,num(row.values?.[i])])),has=Object.values(amounts).some(v=>v!==null),lvl=row.indent||0;
  if(sections[key(low)]&&!has){[section,sign]=sections[key(low)];stack=[];continue;}
  if(low.startsWith('net income')){net=Object.fromEntries(Object.entries(amounts).map(([n,v])=>[n,v||0]));continue;}
  if(/^(?:gross profit|net operating income|net other income|net income|total\b)/i.test(low)){
   if(low.startsWith('total for'))stack=stack.filter(s=>s[0]<lvl);continue;
  }
  if(section===null)continue;stack=stack.filter(s=>s[0]<lvl);const match=text.match(account),code=match?.[1]??stack.at(-1)?.[1]??'',name=match?match[2].trim():text;
  if(!has){stack.push([lvl,code]);continue;}
  const a=Object.fromEntries(Object.entries(amounts).map(([n,v])=>[n,roundCents(v||0)]));out.push({code,name,section,amounts:a});for(const [n,v] of Object.entries(a))sums[n]=(sums[n]||0)+sign*v;
 }
 const bad=Object.fromEntries(Object.keys(net).filter(n=>Math.abs((sums[n]||0)-net[n])>1).map(n=>[n,[roundCents(sums[n]||0),roundCents(net[n])]]));
 const tot=columns.find(c=>c.toLowerCase()==='total')??null,delta=tot?roundCents(pythonFloatSum(classes.map(c=>sums[c]||0))-(sums[tot]||0)):null;
 return {dateRange,classes,rows:out,check:{netIncome:Object.fromEntries(Object.entries(net).map(([n,v])=>[n,roundCents(v)])),mismatch:bad,classesMinusTotal:delta,ok:Object.keys(net).length>0&&!Object.keys(bad).length&&(delta===null||Math.abs(delta)<=1)}};
}
export function classReportRows(report,accounts=[]){
 // QBO JSON uses TOTAL; the original PC Excel projection publishes Total.
 // Normalize that known wire header only, retaining every class name/order.
 const columns=(report?.Columns?.Column||[]).slice(1).map(c=>String(c.ColTitle||c.MetaData?.find(m=>m.Name==='ColKey')?.Value||'').trim()).map(title=>title.toLowerCase()==='total'?'Total':title);
 const index=new Map(accounts.map(a=>[String(a.Id),a])),rows=[];
 // A report row can lack an own number while Account.ParentRef explicitly
 // identifies a numbered ancestor. Use that source chain, never prior output
 // or zero-valued report headers, to supply the inherited code.
 function inheritedNumber(id){
  let current=index.get(String(id));if(!current)blocked('PL_account_number_source_missing');
  const visited=new Set();
  while(current){
   const identity=String(current.Id);if(visited.has(identity))blocked('PL_account_parent_cycle');visited.add(identity);
   if(current.AcctNum!==undefined&&current.AcctNum!==null&&String(current.AcctNum).trim()!=='')return String(current.AcctNum);
   const parent=current.ParentRef?.value;
   if(parent===undefined||parent===null||String(parent)==='')return null;
   current=index.get(String(parent));if(!current)blocked('PL_account_parent_source_missing');
  }
  return null;
 }
 function append(cells,indent){if(!cells?.length)return;let label=String(cells[0].value??'');const id=cells[0].id;
  if(id&&!account.test(label)){const number=inheritedNumber(id);if(number)label=number+' '+label;}
  rows.push({label,values:columns.map((_,i)=>cells[i+1]?.value??null),indent});
 }
 function walk(node,indent=0){append(node.Header?.ColData,indent);append(node.ColData,indent);for(const r of node.Row||node.Rows?.Row||[])walk(r,indent+1);append(node.Summary?.ColData,indent);}
 walk(report.Rows||{});return {columns,rows};
}
export function periodPlan(today){
 if(!day(today))blocked('PL_today');const y=Number(today.slice(0,4)),m=Number(today.slice(5,7)),previous=new Date(Date.UTC(y,m-1,0)),last=previous.toISOString().slice(0,10);
 return {mtd:{start:today.slice(0,8)+'01',end:today},lm:{start:last.slice(0,8)+'01',end:last},ytd:{start:today.slice(0,4)+'-01-01',end:today}};
}
export function dateRange(start,end){
 const fmt=s=>new Date(s+'T00:00:00Z').toLocaleString('en-US',{month:'long',timeZone:'UTC'}),a=Number(start.slice(8)),b=Number(end.slice(8));
 if(start.slice(0,7)===end.slice(0,7)){const last=new Date(Date.UTC(Number(end.slice(0,4)),Number(end.slice(5,7)),0)).getUTCDate();return a===1&&b===last?fmt(start)+' '+end.slice(0,4):`${fmt(start)} ${a}-${b}, ${end.slice(0,4)}`;}
 return `${fmt(start)} ${a}-${fmt(end)} ${b}, ${end.slice(0,4)}`;
}
export function projectPL({reports,today,updatedAt,asOf,accounts=[],previous={}}){
 timestamp(updatedAt);const periods={},plan=periodPlan(today),blockers=[];
 for(const [k,p] of Object.entries(plan)){
  const r=reports?.[k];if(!r){if(previous.periods?.[k])periods[k]={...structuredClone(previous.periods[k]),stale:true};blockers.push('PL_'+k+'_report_missing');continue;}
  const sourceTime=timestamp(asOf?.[k]);if(Date.parse(updatedAt)-Date.parse(sourceTime)>36*3600000){if(previous.periods?.[k])periods[k]={...structuredClone(previous.periods[k]),stale:true};blockers.push('PL_'+k+'_report_older_than_36h');continue;}
  if(r.Header?.ReportName!=='ProfitAndLoss'||r.Header.ReportBasis!=='Accrual'||r.Header.StartPeriod!==p.start||r.Header.EndPeriod!==p.end)blocked('PL_report_basis_period');
  const value=parseClassRows({...classReportRows(r,accounts),dateRange:dateRange(p.start,p.end)});periods[k]={...value,asOf:sourceTime};if(!value.check.ok)blockers.push('PL_'+k+'_reconciliation_failed');
 }
 return {value:{updatedAt,source:'QuickBooks API ProfitAndLoss by Classes; legacy finance projection',periods},blockers};
}
