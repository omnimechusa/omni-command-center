import test from 'node:test';
import assert from 'node:assert/strict';
import {Health} from '../src/health.js';
import {MemoryPersistence} from '../src/store.js';
import {createAlertDispatcher} from '../src/alerts.js';
import {BOARDS} from '../src/config.js';
const owner={email:'tcm@omnimechusa.com',role:'owner',finance:true};
const task={taskName:'\\Omni COO dispatch',state:'Ready',result:0};
function fixture(definition={}){
 let time='2026-12-17T08:48:09Z';const persistence=new MemoryPersistence(),now=()=>new Date(time);
 const health=new Health({persistence,now,sources:{coo:{path:null,cadenceSeconds:120,cadenceVerified:true,writer:'Real Task Scheduler metadata fixture',...definition}}});
 return {health,persistence,now,setTime:value=>{time=value;},record:(extra={})=>health.record('coo',{ok:true,at:time,rows:null,lastWriterRun:'2026-12-17T08:47:25Z',lastWriterGood:'2026-12-17T08:47:25Z',sourceTask:task,...extra}),row:async()=> (await health.overview(owner)).sources.find(row=>row.id==='coo')};
}
test('actual COO false-red timestamps become awaiting observation without changing overdue/cadence/LastGood',async()=>{
 const f=fixture();await f.record();f.setTime('2026-12-17T08:52:49Z');const row=await f.row();
 assert.equal(row.status,'awaiting-observation');assert.equal(row.overdue,true);assert.equal(row.cadenceSeconds,120);assert.equal(row.writerLastGood,'2026-12-17T08:47:25Z');assert.equal(row.lastRun,'2026-12-17T08:47:25Z');assert.equal(row.lastHeartbeat,'2026-12-17T08:48:09Z');assert.equal(row.observation.completionDueAt,'2026-12-17T08:49:25.000Z');assert.equal(row.observation.observedAfterDue,false);assert.equal(row.observation.observerCadenceSeconds,null);assert.equal(row.observation.processHealthy,null);assert.equal((await f.health.overview(owner)).red,0);
});
test('a later actual observation confirms a missed completion; only then may the real dispatcher reserve/deliver',async()=>{
 const f=fixture();await f.record();f.setTime('2026-12-17T08:52:49Z');let calls=0;
 const alert=createAlertDispatcher({alertsEnabled:true,keyVaultUrl:'https://fixture.vault.azure.net/',alertSecretName:'teams-alert-webhook'},{persistence:f.persistence,now:f.now,secretClient:{getSecret:async()=>({value:'https://fixture.logic.azure.com/notify'})},fetcher:async()=>{calls++;return {ok:true};}});
 assert.equal((await alert(await f.row())).status,'not_due');assert.equal(calls,0);
 f.setTime('2026-12-17T08:53:09Z');await f.record();const row=await f.row();assert.equal(row.status,'red');assert.equal(row.observation.observedAfterDue,true);assert.equal(row.lastGood,'2026-12-17T08:47:25Z');assert.equal((await alert(row)).status,'sent');assert.equal(calls,1);assert.equal((await alert(row)).status,'already_attempted');assert.equal(calls,1);
});
test('file-source freshness retains existing red rules even if task metadata is supplied',async()=>{
 const f=fixture({path:BOARDS+'/service/jobs-index.json'});await f.record();f.setTime('2026-12-17T08:52:49Z');const row=await f.row();assert.equal(row.status,'red');assert.equal(row.overdue,true);assert.equal(row.observation,undefined);
});
test('an actual failed task is red immediately, even when its expected completion was not yet due',async()=>{
 const f=fixture();await f.record({ok:false,error:'Task failed with result 1.',sourceTask:{...task,result:1}});assert.equal((await f.row()).status,'red');
});
test('Running is never green from an old success; process health requires fresh observation plus a real deadline',async()=>{
 const f=fixture();await f.record({lastWriterGood:'2026-12-17T08:40:00Z',sourceTask:{...task,state:'Running',result:267009}});f.setTime('2026-12-17T08:52:49Z');let row=await f.row();assert.equal(row.status,'running-unverified');assert.equal(row.observation.processHealthy,null);assert.equal(row.lastGood,'2026-12-17T08:40:00Z');
 const bounded=fixture({observerCadenceSeconds:300,executionDeadlineSeconds:1200});bounded.setTime('2026-12-17T08:51:00Z');await bounded.record({lastWriterGood:'2026-12-17T08:40:00Z',sourceTask:{...task,state:'Running',result:267009}});bounded.setTime('2026-12-17T08:52:49Z');row=await bounded.row();assert.equal(row.status,'running');assert.equal(row.observation.processHealthy,true);assert.equal(row.observation.executionDeadlineAt,'2026-12-17T09:07:25.000Z');assert.equal(row.overdue,true);assert.equal(row.lastGood,'2026-12-17T08:40:00Z');
 bounded.setTime('2026-12-17T09:10:00Z');row=await bounded.row();assert.equal(row.status,'running-unverified');assert.equal(row.observation.processHealthy,null);
 await bounded.record({lastWriterGood:'2026-12-17T08:40:00Z',sourceTask:{...task,state:'Running',result:267009}});row=await bounded.row();assert.equal(row.status,'red');assert.equal(row.observation.processHealthy,false);
});
test('disabled task history is retained without claiming an active writer or healthy completion',async()=>{
 const f=fixture({optional:true});await f.record({sourceTask:{...task,state:'Disabled'}});f.setTime('2026-12-17T09:52:49Z');const row=await f.row();assert.equal(row.status,'disabled');assert.equal(row.writerLastGood,'2026-12-17T08:47:25Z');assert.equal(row.observation.processHealthy,null);
});
test('observer interval comes from two actual observations and duplicate retries do not invent a new interval',async()=>{
 const f=fixture();await f.record();f.setTime('2026-12-17T08:53:09Z');await f.record();await f.record();const row=await f.row();assert.equal(row.observation.previousObservedAt,'2026-12-17T08:48:09Z');assert.equal(row.observation.observedIntervalSeconds,300);assert.equal(row.writerLastGood,'2026-12-17T08:47:25Z');
});
test('observer/deadline configuration cannot use guessed zero or invalid durations',()=>{
 for(const definition of [{observerCadenceSeconds:0},{executionDeadlineSeconds:-1},{observerCadenceSeconds:'300'}])assert.throws(()=>fixture(definition),error=>error.code==='source_config');
});

test('independent Scheduler observer goes red and alerts when collection stops; task timestamps and cadence remain intact',async()=>{
 let time='2026-12-17T08:48:09Z';const persistence=new MemoryPersistence(),now=()=>new Date(time);
 const health=new Health({persistence,now,sources:{observer:{path:null,cadenceSeconds:300,cadenceVerified:true,writer:'Parking PT5M trigger, successful registry publication tail'},coo:{path:null,cadenceSeconds:120,cadenceVerified:true,writer:'Scheduler task',observerSourceId:'observer'}}});
 await health.record('coo',{ok:true,at:time,lastWriterRun:'2026-12-17T08:47:25Z',lastWriterGood:'2026-12-17T08:47:25Z',sourceTask:task});
 await health.record('observer',{ok:true,at:time,lastWriterRun:time,lastWriterGood:time,rows:66});
 time='2026-12-17T08:52:49Z';let rows=(await health.overview(owner)).sources;let coo=rows.find(r=>r.id==='coo');assert.equal(coo.status,'awaiting-observation');assert.equal(coo.observation.observerStatus,'green');assert.equal(rows.find(r=>r.id==='observer').status,'green');
 time='2026-12-17T08:58:10Z';rows=(await health.overview(owner)).sources;coo=rows.find(r=>r.id==='coo');const observer=rows.find(r=>r.id==='observer');assert.equal(observer.status,'red');assert.equal(observer.cadenceSeconds,300);assert.equal(coo.observation.observerStatus,'red');assert.match(coo.observation.reason,/observer is unavailable/);assert.equal(coo.status,'awaiting-observation');assert.equal(coo.lastGood,'2026-12-17T08:47:25Z');assert.equal(coo.cadenceSeconds,120);
 let sends=0;const alert=createAlertDispatcher({alertsEnabled:true,keyVaultUrl:'https://fixture.vault.azure.net/',alertSecretName:'teams-alert-webhook'},{persistence,now,secretClient:{getSecret:async()=>({value:'https://fixture.logic.azure.com/notify'})},fetcher:async()=>{sends++;return {ok:true};}});assert.equal((await alert(coo)).status,'not_due');assert.equal((await alert(observer)).status,'sent');assert.equal(sends,1);assert.equal((await alert(observer)).status,'already_attempted');
});

test('linked observer failure cannot leave a running task process-health green',async()=>{
 let time='2026-12-17T08:48:09Z';const persistence=new MemoryPersistence(),now=()=>new Date(time);const health=new Health({persistence,now,sources:{observer:{path:null,cadenceSeconds:300,cadenceVerified:true,writer:'Collector'},coo:{path:null,cadenceSeconds:120,cadenceVerified:true,writer:'Task',observerSourceId:'observer',observerCadenceSeconds:900,executionDeadlineSeconds:1800}}});
 await health.record('observer',{ok:true,at:time});await health.record('coo',{ok:true,at:time,lastWriterRun:time,lastWriterGood:'2026-12-17T08:40:00Z',sourceTask:{...task,state:'Running',result:267009}});time='2026-12-17T08:54:00Z';const row=(await health.overview(owner)).sources.find(r=>r.id==='coo');assert.equal(row.status,'running-unverified');assert.equal(row.observation.observerStatus,'red');assert.equal(row.observation.processHealthy,null);
});

test('observer link must be registered, independently timed and cannot form a cycle',()=>{
 for(const sources of [{coo:{path:null,cadenceSeconds:120,writer:'Task',observerSourceId:'missing'}},{observer:{path:null,cadenceSeconds:null,writer:'Unknown'},coo:{path:null,cadenceSeconds:120,writer:'Task',observerSourceId:'observer'}}])assert.throws(()=>new Health({persistence:new MemoryPersistence(),sources}),error=>error.code==='source_config');
});
