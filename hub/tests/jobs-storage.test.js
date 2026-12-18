import test from 'node:test';
import assert from 'node:assert/strict';
import {azureJobAdapters} from '../src/jobs/azure-state.mjs';
import {sha256} from '../src/jobs/runtime.mjs';
function storage(){
 const records=new Map(),locks=new Set();const fail=statusCode=>Object.assign(Error('fixture'),{statusCode});
 const container={getBlockBlobClient:key=>({
  async upload(value,length,options){if(records.has(key)&&options?.conditions?.ifNoneMatch)throw fail(412);records.set(key,{data:Buffer.from(value),metadata:options?.metadata||{}});},
  async uploadData(value,options){if(records.has(key)&&options?.conditions?.ifNoneMatch)throw fail(412);records.set(key,{data:Buffer.from(value),metadata:options?.metadata||{}});},
  async downloadToBuffer(){if(!records.has(key))throw fail(404);return records.get(key).data;},
  async getProperties(){if(!records.has(key))throw fail(404);return {metadata:records.get(key).metadata};},
  getBlobLeaseClient:()=>({async acquireLease(){if(locks.has(key))throw fail(409);locks.add(key);return {leaseId:'fixture'};},async renewLease(){},async releaseLease(){locks.delete(key);}})
 })};return {records,adapters:azureJobAdapters({container,healthStore:{heartbeat:async()=>{}}})};
}
test('durable stage duplicate is idempotent; changed hash under same run is refused',async()=>{
 const {adapters}=storage(),data=Buffer.from('{"id":"actual-source"}'),batch={job:'service-index',occurrence:'schedule',runKey:'run',outputs:[{path:'Open Construction Projects/Claude outputs/boards/service/jobs-index.json',data,sha256:sha256(data)}]};
 await adapters.publisher.stage(batch);await adapters.publisher.stage(batch);
 await assert.rejects(adapters.publisher.stage({...batch,outputs:[{...batch.outputs[0],data:Buffer.from('other'),sha256:'different'}]}),/idempotency_conflict/);
 await adapters.state.put('job',{lastGood:'actual source date'});assert.deepEqual(await adapters.state.get('job'),{lastGood:'actual source date'});
});
test('two timer workers cannot acquire the same durable lease concurrently',async()=>{
 const {adapters}=storage();let entered,finish;const ready=new Promise(r=>entered=r),barrier=new Promise(r=>finish=r);
 const first=adapters.lease.runExclusive('service-index',async()=>{entered();await barrier;return 'one';});await ready;
 await assert.rejects(adapters.lease.runExclusive('service-index',async()=>{}),/already_running/);finish();assert.equal(await first,'one');
 assert.equal(await adapters.lease.runExclusive('service-index',async()=> 'after-release'),'after-release');
});
