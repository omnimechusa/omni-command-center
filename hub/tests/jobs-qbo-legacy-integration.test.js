import test from 'node:test';
import assert from 'node:assert/strict';
import {createJobs} from '../src/jobs/integration.mjs';
import {createRunner} from '../src/jobs/runtime.mjs';
import {allQboOutputPaths} from '../src/jobs/qbo-legacy/publication.mjs';
import {legacyPaths} from '../src/jobs/qbo-legacy/index.mjs';
import {sourceEvidencePaths} from '../src/jobs/qbo-legacy/host.mjs';
import {CASH_SOURCE} from '../src/jobs/qbo-legacy/cash.mjs';
import {JobBlocked} from '../src/jobs/errors.mjs';
import {reader,shared,workbook,now,rawTime} from './fixtures/qbo-legacy28.mjs';

async function setup(options={}){
 const files=options.shared??await shared(),source=options.reader??reader();let sessions=0;
 const qbo={withSession:async callback=>{sessions++;return callback(source);}};
 const job=createJobs({qbo,shared:files,qboClock:options.clock??(()=>now)}).find(j=>j.id==='qbo-finance');
 return {job,files,source,get sessions(){return sessions;}};
}
test('actual job builds five native finance paths plus private source evidence in one existing session',async()=>{
 const h=await setup(),before=[...h.files.files].map(([p,f])=>[p,f.bytes.toString('base64')]);
 const built=await h.job.build({now});
 assert.equal(h.sessions,1);assert.equal(built.legacyCoverage.complete,true);
 assert.deepEqual(built.outputs.slice(0,5).map(o=>o.path),allQboOutputPaths);
 assert.equal(built.outputs.length,8);for(const output of built.outputs)output.validate(output.value);
 const ar=built.outputs.find(o=>o.path===legacyPaths.ar).value,pl=built.outputs.find(o=>o.path===legacyPaths.plClass).value;
 assert.equal(ar.cash.remaining,250);assert.deepEqual(ar.unrelated,{keep:true});assert(ar.balanceReference.source.includes('SYNTHETIC'));
 assert.equal(pl.periods.lm.dateRange,'November 2026');assert.equal(pl.periods.lm.asOf,rawTime);
 const calls=h.source.calls.filter(c=>c.name);assert.equal(new Set(calls.map(c=>JSON.stringify(c))).size,calls.length);
 assert.deepEqual(h.source.calls.filter(c=>c.entity==='Account'),[{entity:'Account',where:null}]);
 assert.deepEqual([...h.files.files].map(([p,f])=>[p,f.bytes.toString('base64')]),before);
 const evidence=built.outputs.find(o=>o.path===sourceEvidencePaths.sources).value;
 assert.equal(evidence.files.find(f=>f.path===CASH_SOURCE).lastModifiedDateTime,'2026-12-16T11:12:13.140-08:00');
 assert.equal(evidence.recalculated,false);
 const raw=built.outputs.find(o=>o.path===sourceEvidencePaths.reports).value;
 assert(raw.reports.every(p=>p.value.Header.Time===rawTime));assert(raw.accounts.some(a=>a.AcctNum==='4000'));
});
test('missing sources, invalid prior JSON and missing critical cached cells fail BEFORE opening session',async()=>{
 for(const path of [legacyPaths.ar,legacyPaths.plClass,CASH_SOURCE]){
  const files=await shared();files.files.delete(path);const h=await setup({shared:files});
  await assert.rejects(h.job.build({now}));assert.equal(h.sessions,0);
 }
 const files=await shared();files.files.get(legacyPaths.plClass).bytes=Buffer.from('not json');
 const invalid=await setup({shared:files});await assert.rejects(invalid.job.build({now}),/prior_json_invalid/);assert.equal(invalid.sessions,0);
 const cache=await setup({shared:await shared({bytes:await workbook(s=>s.getCell('G5').value={formula:'1+1'})})});
 await assert.rejects(cache.job.build({now}),/formula_cache_missing/);assert.equal(cache.sessions,0);
});
test('failed legacy reconciliation cannot stage or advance lastGood even with truthy check objects',async()=>{
 const source=reader({changeReport:(v,{name,params})=>{if(name==='ProfitAndLoss'&&params.summarize_column_by==='Classes')v.Rows.Row.at(-1).Summary.ColData[1].value='999';return v;}});
 const h=await setup({reader:source}),state=new Map([['jobs/qbo-finance',{lastGood:'2026-12-15T20:00:00Z'}]]);let stages=0;
 const run=createRunner({lease:{runExclusive:async(k,fn)=>fn()},state:{get:async k=>state.get(k),put:async(k,v)=>state.set(k,v)},health:{record:async()=>{}},publisher:{stage:async()=>{stages++;}},sleep:async()=>{},now:()=>new Date(now)});
 const result=await run(h.job,'fixture');assert.equal(result.status,'failed');assert.equal(stages,0);
 assert.equal(state.get('jobs/qbo-finance').lastGood,'2026-12-15T20:00:00Z');assert.equal(h.sessions,1);
});
test('missing real report timestamp is rejected, never replaced by a capture timestamp',async()=>{
 const source=reader({changeReport:(v,{name,params})=>{if(name==='ProfitAndLoss'&&params.summarize_column_by==='Classes')delete v.Header.Time;return v;}});
 const h=await setup({reader:source});await assert.rejects(h.job.build({now}),/timestamp_required/);
});
test('legacy account IDs use actual Account numbers from the complete source, not fabricated labels',async()=>{
 const source=reader({changeReport:(v,{name,params})=>{if(name==='ProfitAndLoss'&&params.summarize_column_by==='Classes')v.Rows.Row[0].Rows.Row[0].ColData[0]={id:'sales',value:'Sales'};return v;}});
 const h=await setup({reader:source}),built=await h.job.build({now});
 assert.equal(built.outputs.find(o=>o.path===legacyPaths.plClass).value.periods.mtd.rows[0].code,'4000');
 source.query=async(entity)=>entity==='Account'?[]:entity==='Invoice'?[{Balance:100}]:[];
 await assert.rejects(h.job.build({now}),/account_number_source_missing/);
});
test('January caches coincident MTD/QTD/YTD reports and reads real prior-year last month',async()=>{
 const date='2027-01-05',stamp=date+'T20:00:00.000Z';
 const bytes=await workbook(s=>{for(const c of ['G1','N3','O8'])s.getCell(c).value=new Date(date+'T00:00:00Z');s.getCell('O9').value=new Date('2027-01-08T00:00:00Z');});
 const source=reader({businessDate:date,changeReport:v=>{v.Header.Time='2027-01-05T12:00:00-08:00';return v;}});
 const h=await setup({shared:await shared({bytes}),reader:source,clock:()=>stamp}),built=await h.job.build({now:stamp});
 for(const output of built.outputs)output.validate(output.value);
 const classes=source.calls.filter(c=>c.name==='ProfitAndLoss'&&c.params.summarize_column_by==='Classes');
 assert.equal(classes.length,2);assert(classes.some(c=>c.params.start_date==='2026-12-01'&&c.params.end_date==='2026-12-31'));
 assert.equal(built.outputs.find(o=>o.path===legacyPaths.plClass).value.periods.lm.dateRange,'December 2026');
});
test('legacy output validators reject later stale/check mutation before any publisher call',async()=>{
 const h=await setup(),built=await h.job.build({now}),output=built.outputs.find(o=>o.path===legacyPaths.plClass);
 const bad=structuredClone(output.value);bad.periods.mtd.check.ok=false;
 assert.throws(()=>output.validate(bad),/pl_not_reconciled/);
 bad.periods.mtd.check.ok=true;bad.periods.mtd.stale=true;assert.throws(()=>output.validate(bad),/pl_not_reconciled/);
});
