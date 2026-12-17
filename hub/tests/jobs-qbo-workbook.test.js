import test from 'node:test';
import assert from 'node:assert/strict';
import {readCashWorkbook} from '../src/jobs/qbo-workbook.mjs';
import {workbook} from './fixtures/qbo-legacy28.mjs';

test('binary workbook reads cached formulas/dates/positions and never changes input bytes',async()=>{
 const bytes=await workbook(),before=Buffer.from(bytes),result=await readCashWorkbook(bytes);
 assert(bytes.equals(before));assert.equal(result.cash.remaining,250);assert.equal(result.cash.wafdCell,'P6');
 assert.equal(result.cash.days[0].entries[0].cells,'N8:P8');assert.equal(result.cash.reportDate,'2026-12-16');
 assert(result.dateCells.some(d=>d.cell==='G1'&&d.value==='2026-12-16T00:00:00.000Z'));
 assert(result.formulaCells.some(c=>c.cell==='G5'&&c.cached));
});
test('cached formula ZERO is retained; a missing cached result is never zero',async()=>{
 const zero=await readCashWorkbook(await workbook(s=>{s.getCell('H5').value={formula:'1-1',result:0};s.getCell('I5').value=300;}));
 assert.equal(zero.rows[4][7],0);assert.equal(zero.cash.approvedAP,0);
 await assert.rejects(readCashWorkbook(await workbook(s=>s.getCell('H5').value={formula:'1-1'})),/formula_cache_missing/);
});
test('missing cache in entry cells cannot silently drop or end transaction rows',async()=>{
 for(const address of ['N8','O8','P8'])await assert.rejects(readCashWorkbook(await workbook(s=>s.getCell(address).value={formula:'1+1'})),/formula_cache_missing/);
});
test('critical error cells fail closed; irrelevant missing formula cache stays null',async()=>{
 await assert.rejects(readCashWorkbook(await workbook(s=>s.getCell('P6').value={error:'#REF!'})),/error_cell/);
 const value=await readCashWorkbook(await workbook(s=>s.getCell('A20').value={formula:'1+1'}));
 assert.equal(value.rows[19][0],null);assert(value.unconsumedCacheIssues.some(c=>c.cell==='A20'));
});
test('merged followers are null like the legacy data-only reader; dates support 1904 workbook',async()=>{
 const result=await readCashWorkbook(await workbook((s,w)=>{s.mergeCells('G1:K1');w.properties.date1904=true;}));
 assert.equal(result.rows[0][7],null);assert.equal(result.cash.reportDate,'2026-12-16');assert.equal(result.date1904,true);
});
test('wrong sheet, invalid ZIP, input size and row bounds do not silently succeed',async()=>{
 await assert.rejects(readCashWorkbook(await workbook((s,w)=>w.removeWorksheet(s.id))),/sheet_missing/);
 await assert.rejects(readCashWorkbook(Buffer.from('not XLSX')),/invalid_xlsx/);
 await assert.rejects(readCashWorkbook(await workbook(),{maxBytes:1}),/size/);
 await assert.rejects(readCashWorkbook(await workbook(s=>s.getCell('A21').value='synthetic'),{maxRows:20}),/row_limit/);
});
