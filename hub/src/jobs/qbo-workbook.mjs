// Cached-cell XLSX reader only. No calculation, writes, links, auth or transport.
import {JobBlocked} from './errors.mjs';
import {projectCash,CASH_SOURCE} from './qbo-legacy/cash.mjs';
const SHEET='Vendor Balance Detail';
const key=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const unavailable=Object.freeze({cachedValueUnavailable:true});

export async function readCashWorkbook(bytes,{maxBytes=32*1024*1024,maxRows=20000}={}){
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>maxBytes)throw new JobBlocked('qbo_cash_workbook_size');
 const {default:ExcelJS}=await import('exceljs');
 const book=new ExcelJS.Workbook();
 try{await book.xlsx.load(bytes);}catch{throw new JobBlocked('qbo_cash_workbook_invalid_xlsx');}
 const sheet=book.getWorksheet(SHEET);
 if(!sheet)throw new JobBlocked('qbo_cash_workbook_sheet_missing');
 if(sheet.rowCount>maxRows)throw new JobBlocked('qbo_cash_workbook_row_limit');
 const bad=new Map(),formulas=[],dates=[],rows=[];
 function value(cell){
  // openpyxl data_only=True returns None for merged followers.
  if(cell.isMerged&&cell.master.address!==cell.address)return null;
  let v=cell.value;
  if(v&&typeof v==='object'&&('formula' in v||'sharedFormula' in v)){
   // ExcelJS's public value object omits a cached zero/false/empty string.
   // Its result accessor retains the actual cached model value.
   const cached=cell.result;
   formulas.push({cell:cell.address,cached:cached!==undefined&&cached!==null});
   if(cached===undefined||cached===null){bad.set(cell.address,'formula_cache_missing');return unavailable;}
   v=cached;
  }
  if(v instanceof Date){
   if(!Number.isFinite(v.getTime())){bad.set(cell.address,'date_invalid');return unavailable;}
   dates.push({cell:cell.address,value:v.toISOString(),numberFormat:cell.numFmt??null});return new Date(v);
  }
  if(v&&typeof v==='object'){
   if(v.error){bad.set(cell.address,'error_cell');return unavailable;}
   if(Array.isArray(v.richText))return v.richText.map(r=>r.text??'').join('');
   if(typeof v.text==='string')return v.text;
   bad.set(cell.address,'unsupported_cached_type');return unavailable;
  }
  if(typeof v==='number'&&!Number.isFinite(v)){bad.set(cell.address,'nonfinite_cell');return unavailable;}
  return v===undefined?null:v;
 }
 for(let r=1;r<=sheet.rowCount;r++)rows.push(Array.from({length:16},(_,c)=>value(sheet.getCell(r,c+1))));
 const find=predicate=>{const i=rows.findIndex(predicate);if(i<0)throw new JobBlocked('qbo_cash_workbook_template_missing');return i;};
 const payments=find(r=>key(r[13])==='paymentsthru'),balance=find(r=>key(r[6])==='bankbalance'&&key(r[7])==='approvedtotals'),wafd=find(r=>key(r[13])==='wafdtotal');
 const heading=rows.findIndex((r,i)=>i>wafd&&key(r[14])==='date'&&['amt','amount'].includes(key(r[15])));
 if(heading<0)throw new JobBlocked('qbo_cash_workbook_template_missing');
 const consumed=new Set();
 const requireCell=(r,c)=>{const address=sheet.getCell(r+1,c+1).address;consumed.add(address);if(bad.has(address))throw new JobBlocked('qbo_cash_workbook_'+bad.get(address));};
 for(const [r,c] of [[0,6],[payments+1,13],[balance+1,6],[balance+1,7],[balance+1,8],[wafd,15]])requireCell(r,c);
 for(let r=heading+1;r<rows.length;r++){
  for(const c of [13,14,15])requireCell(r,c);
  if(!rows[r][13]&&!rows[r][14]&&!rows[r][15])break;
 }
 // Gaps outside the actual consumed template are absence, never invented zero.
 for(const row of rows)for(let c=0;c<row.length;c++)if(row[c]===unavailable)row[c]=null;
 const cash=projectCash(rows);
 return {rows,cash,source:CASH_SOURCE,sheet:SHEET,date1904:book.properties.date1904===true,
  formulaCells:formulas,dateCells:dates,unconsumedCacheIssues:[...bad].filter(([address])=>!consumed.has(address)).map(([cell,reason])=>({cell,reason}))};
}
