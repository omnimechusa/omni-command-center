// Synthetic financial data only. Never reads an actual workbook or service.
import ExcelJS from 'exceljs';
import {departments} from '../../src/jobs/qbo.mjs';
import {CASH_SOURCE} from '../../src/jobs/qbo-legacy/cash.mjs';
import {legacyPaths} from '../../src/jobs/qbo-legacy/index.mjs';
export const today='2026-12-16',now='2026-12-16T20:00:00.000Z';
export const rawTime='2026-12-16T12:00:00.123-08:00';
export async function workbook(change=()=>{}){
 const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Vendor Balance Detail');
 const cells={G1:new Date(today+'T00:00:00Z'),N2:'Payments Thru',N3:new Date(today+'T00:00:00Z'),G4:'Bank Balance',H4:'Approved Totals',
 G5:{formula:'400-100',result:300},H5:50,I5:{formula:'G5-H5',result:250},N6:'WAFD Total',P6:400,O7:'Date',P7:'Amt',
 N8:'SYNTHETIC Vendor',O8:new Date(today+'T00:00:00Z'),P8:100,N9:'Direct Deposit (PR)',O9:new Date('2026-12-18T00:00:00Z'),P9:70};
 for(const [address,value] of Object.entries(cells))sheet.getCell(address).value=value;
 for(const cell of ['G1','N3','O8','O9'])sheet.getCell(cell).numFmt='yyyy-mm-dd';
 change(sheet,book);return Buffer.from(await book.xlsx.writeBuffer());
}
function table(name,columns,rows,end=today){return {Header:{ReportName:name,ReportBasis:'Accrual',EndPeriod:end,Time:rawTime},Columns:{Column:columns.map(ColTitle=>({ColTitle}))},Rows:{Row:rows.map(row=>({type:'Data',ColData:row.map(value=>({value:String(value)}))}))}};}
export function reader({businessDate=today,changeReport=v=>v}={}){
 const calls=[];
 return {calls,async getReport(name,params){
  calls.push({name,params:structuredClone(params)});let value;
  if(name==='AgedReceivables'||name==='AgedPayables'){
   value=table(name,['Customer','Current','1-30','31-60','61-90','91 and over','Total'],[],businessDate);
   const row=label=>[label,100,0,0,0,0,100].map(v=>({value:String(v)}));
   value.Rows.Row=[{type:'Data',ColData:row('SYNTHETIC Counterparty')},{group:'GrandTotal',Summary:{ColData:row('TOTAL')}}];
  }
  else if(name==='AgedReceivableDetail')value=table(name,['Transaction Type','Due Date','Open Balance','Customer'],[['Invoice',businessDate,100,'SYNTHETIC Customer']],businessDate);
  else if(name==='BalanceSheet')value=table(name,['Account','Total'],[['1200 Accounts Receivable',100],['Retainage',40],['Undeposited Funds',5],['Checking',400]],businessDate);
  else if(name==='ProfitAndLoss'){
   value=table(name,['',...departments,'Total'],[],params.end_date);value.Header.StartPeriod=params.start_date;
   const cells=(label,n)=>[{value:label},...departments.map(()=>({value:String(n)})),{value:String(n*4)}];
   value.Rows.Row=[{group:'Income',Summary:{ColData:cells('Total Income',100)},Rows:{Row:[{type:'Data',ColData:cells('4000 Sales',100)}]}},
    {group:'COGS',Header:{ColData:[{value:'Cost of Goods Sold'}]},Summary:{ColData:cells('Total COGS',20)},Rows:{Row:[{type:'Data',ColData:cells('5000 Labor',20)}]}},
    {group:'GrossProfit',Summary:{ColData:cells('Gross Profit',80)}},{group:'NetIncome',Summary:{ColData:cells('Net Income',80)}}];
   // Section headers are consumed by the legacy parser; summary groups by margins.
   value.Rows.Row[0].Header={ColData:[{value:'Income'}]};
  }else throw Error('Unexpected report');
  return changeReport(value,{name,params});
 },async query(entity,where){
  calls.push({entity,where});
  if(entity==='Account')return [{Id:'bank',Name:'Checking',AccountType:'Bank',AcctNum:'1000',CurrentBalance:400},
   {Id:'sales',Name:'Sales',AccountType:'Income',AcctNum:'4000'}].filter(a=>!where||a.AccountType==='Bank');
  if(entity==='Invoice')return [{Balance:100}];
  if(entity==='Payment'||entity==='CreditMemo')return [];
  throw Error('Unexpected entity');
 }};
}
export async function shared({bytes,changeRead}={}){
 bytes??=await workbook();
 const files=new Map([
  [legacyPaths.ar,{bytes:Buffer.from(JSON.stringify({detail:{},summary:{},balance:{},balanceReference:{source:'SYNTHETIC old reference'},unrelated:{keep:true}})),meta:{eTag:'old-ar',lastModifiedDateTime:'2026-12-16T01:02:03.400Z'}}],
  [legacyPaths.plClass,{bytes:Buffer.from(JSON.stringify({periods:{}})),meta:{eTag:'old-pl',lastModifiedDateTime:'2026-12-15T22:00:00Z'}}],
  [CASH_SOURCE,{bytes,meta:{eTag:'workbook-etag',lastModifiedDateTime:'2026-12-16T11:12:13.140-08:00'}}]
 ]),reads=[];
 return {files,reads,async read(path){reads.push(path);if(!files.has(path))throw Error('Missing fixture source');const file=files.get(path);return changeRead?changeRead(path,file,reads):{bytes:Buffer.from(file.bytes),meta:{...file.meta}};}};
}
