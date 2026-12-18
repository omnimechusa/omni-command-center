import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createJobInvoker} from '../src/jobs/invoker.mjs';
import {buildServiceIndex} from '../src/jobs/service-index.mjs';
import {enrichVisits,assignment} from '../src/jobs/dispatch-enrichment.mjs';
import {compareLegacy} from '../src/jobs/comparison.mjs';
import {paths} from '../src/jobs/integration.mjs';
const owner={role:'owner',finance:true,email:'tcm@omnimechusa.com'},now='2026-12-17T02:00:00.000Z';
function context(){
 const blobs=new Map(),operations=new Map(),heartbeats=[];let apiReads=0;
 const error=statusCode=>Object.assign(Error(),{statusCode});
 const container={getBlockBlobClient:key=>({async upload(value,len,options){if(blobs.has(key)&&options?.conditions?.ifNoneMatch)throw error(412);blobs.set(key,{data:Buffer.from(value),metadata:options?.metadata||{}});},async uploadData(value,options){if(blobs.has(key)&&options?.conditions?.ifNoneMatch)throw error(412);blobs.set(key,{data:Buffer.from(value),metadata:options?.metadata||{}});},async downloadToBuffer(){if(!blobs.has(key))throw error(404);return blobs.get(key).data;},async getProperties(){return {metadata:blobs.get(key)?.metadata||{}};},getBlobLeaseClient:()=>({async acquireLease(){return {leaseId:'test'};},async renewLease(){},async releaseLease(){}})})};
 const persistence={overlayBlobs:container,async reserve(id,actor,digest){const key=actor+'|'+id,old=operations.get(key);if(old){assert.equal(old.digest,digest);return {fresh:false,...old};}operations.set(key,{digest,status:'pending'});return {fresh:true};},async operation(id,actor){return operations.get(actor+'|'+id)||null;},async audit(id,actor,value){const key=actor+'|'+id;operations.set(key,{...operations.get(key),...value});},async heartbeat(id,value){heartbeats.push({id,...value});}};
 const jobs=[{id:'j',customIdentifier:'9260001'}],reference=buildServiceIndex({jobs,visits:[],scorecard:{},updatedAt:now});
 const shared={async read(path){if(path.endsWith('/scorecard/jobs.csv'))return {bytes:Buffer.from('Job/Project #,Report dept\n9260001,\n'),meta:{}};assert.equal(path,paths.service);return {bytes:Buffer.from(JSON.stringify(reference)),meta:{eTag:'"PC actual snapshot"'}};}};
 const readers={buildOps:{async get(path){apiReads++;return path.startsWith('/v1/jobs')?{items:jobs,totalCount:1}:{items:[],totalCount:0};}}};
 return {runtime:{persistence,store:{graph:shared}},options:{shared,readers,container,now:()=>new Date(now)},operations,blobs,heartbeats,apiReads:()=>apiReads};
}
test('manual invoker runs full lease/stage/readback/checkpoint/health and actor audit path',async()=>{
 const c=context(),invoke=createJobInvoker({staging:true},c.runtime,c.options);
 const first=await invoke.action(owner,{jobId:'service-index',occurrence:'cloud-1',operationId:'operation1'});
 assert.equal(first.published,true);assert.equal(first.publication.readBackVerified,true);assert.equal(first.publication.artifacts.length,3);assert(c.blobs.has(first.publication.manifestKey));assert.equal(first.comparison.exactMatch,true);assert.equal(first.comparison.pcStableDuringRun,true);assert.equal(c.heartbeats.length,1);assert.equal(c.operations.get(owner.email+'|operation1').who,owner.email);assert.equal(c.operations.get(owner.email+'|operation1').status,'completed');
 const duplicate=await invoke('service-index','cloud-1',{profile:owner,operationId:'operation2'});assert.equal(duplicate.status,'duplicate');assert.equal(duplicate.publication.manifestKey,first.publication.manifestKey);assert.equal(c.apiReads(),2);
 const second=await invoke('service-index','cloud-2',{profile:owner,operationId:'operation3'});assert.notEqual(second.publication.manifestKey,first.publication.manifestKey);assert.equal(c.heartbeats.length,2);assert.equal(second.cutoverPermitted,false);
 const repeated=await invoke('service-index','cloud-2',{profile:owner,operationId:'operation3'});assert.equal(repeated.publication.manifestKey,second.publication.manifestKey);assert.equal(c.apiReads(),4);
});
test('manual invoker rejects team, arbitrary jobs, production and caller-supplied actor/API before IO',async()=>{
 const c=context(),invoke=createJobInvoker({staging:true},c.runtime,c.options);
 await assert.rejects(invoke('service-index','one',{profile:{role:'team',email:'team@example.test'},operationId:'a'}),/authenticated owner/);
 await assert.rejects(invoke('qbo-finance','one',{profile:owner,operationId:'a'}),/Only service-index/);
 await assert.rejects(invoke.action(owner,{jobId:'service-index',occurrence:'one',operationId:'a',actor:owner.email}),/Only jobId/);
 await assert.rejects(createJobInvoker({staging:false},c.runtime,c.options)('service-index','one',{profile:owner,operationId:'a'}),/shadow mode/);
 assert.equal(c.apiReads(),0);assert.equal(c.operations.size,0);
});
test('full field diff never silently calls timestamp normalization an exact match',()=>{
 const a={updatedAt:'PC timestamp',jobs:[{name:'A'}]},b={updatedAt:'cloud timestamp',jobs:[{name:'A'}]},r=compareLegacy(a,b);assert.equal(r.exactMatch,false);assert.equal(r.businessFieldsMatch,true);assert.deepEqual(r.differences,[{path:'$.updatedAt',kind:'value_changed'}]);b.jobs[0].name='different';const changed=compareLegacy(a,b);assert.equal(changed.businessFieldsMatch,false);assert.equal(changed.allFieldDifferenceCount,2);
});
test('actual Maintenance Pull enrichment preserves exact assigned/unassigned/unknown author mapping',async()=>{
 assert.deepEqual(assignment({primaryTechnician:null,extraTechnicians:[]}),['unassigned',null,'unassigned']);assert.deepEqual(assignment({}),['unknown',null,'unknown']);
 const visits=[{id:'v',scheduledFor:Date.parse(now)/1000},{id:'old',scheduledFor:Date.parse('2026-11-01T12:00:00Z')/1000}];let calls=0;
 const audit=await enrichVisits(visits,async route=>{calls++;assert.equal(route,'/v1/visits/v?include=technicians');return {primaryTechnician:{id:'tech',name:'Technician'},extraTechnicians:[]};},now);
 assert.equal(audit.detailReads,1);assert.equal(calls,1);assert.equal(visits[0].technicianName,'Technician');assert.equal(visits[0].assignmentStatus,'assigned');assert(!Object.hasOwn(visits[1],'technicianName'));
});

test('current core callback verifies actual actor-bound prepared audit before manual cloud build',async()=>{
 const c=context(),invoke=createJobInvoker({staging:true,manualJobs:['service-index']},c.runtime,c.options),operationId='core-operation',digest=createHash('sha256').update('job-run|service-index').digest('hex');
 await assert.rejects(invoke({job:'service-index',operationId}),/prepared audit/);assert.equal(c.apiReads(),0);
 await c.runtime.persistence.reserve(operationId,owner.email,digest);
 await c.runtime.persistence.audit(operationId,owner.email,{status:'prepared',path:'job:service-index',who:owner.email,actor:owner.email});
 const result=await invoke({job:'service-index',operationId});assert.equal(result.published,true);assert.equal(result.occurrence,'manual-core-operation');assert.equal(c.operations.get(owner.email+'|'+operationId).status,'completed');
});

test('real PC producer capture can be compared without erasing stale cloud differences',async()=>{
 const c=context(),originalRead=c.options.shared.read.bind(c.options.shared),producer=buildServiceIndex({jobs:[{id:'j',customIdentifier:'9260001'}],visits:[],scorecard:{},updatedAt:now});
 c.options.shared.read=async path=>{const result=await originalRead(path);if(path===paths.service){const old=JSON.parse(result.bytes.toString());old.jobs=[];return {...result,bytes:Buffer.from(JSON.stringify(old))};}return result;};
 const raw=Buffer.from(JSON.stringify(producer)),sha=createHash('sha256').update(raw).digest('hex');
 const pcReference={contentBase64:raw.toString('base64'),sha256:sha,capturedAt:now,writerTask:'Omni Maintenance Pull',writerSourceSHA256:'97cc0f543f1592730753d10f199a6b1d1dfaccb062a96f3d430c39eb835906d3'};
 const invoke=createJobInvoker({staging:true},c.runtime,c.options),result=await invoke('service-index','producer-capture',{profile:owner,operationId:'producer-1',pcReference});
 assert.equal(result.comparison.businessFieldsMatch,true);assert.equal(result.comparison.legacyCloudSummary.businessFieldsMatch,false);assert.equal(result.comparison.referenceType,'actual-owner-captured-PC-producer-file');assert.equal(result.comparison.pcStableDuringRun,null);assert.equal(result.comparison.cloudReferenceStableDuringRun,true);assert.equal(result.comparison.producerSnapshotImmutable,true);assert.equal(result.publication.artifacts.length,4);
 const uploaded=result.publication.artifacts.find(a=>a.path.endsWith('/pc-producer-reference.json'));assert.equal(uploaded.sha256,sha);assert.equal(uploaded.bytes,raw.length);assert.equal(result.cutoverPermitted,false);
});
test('producer reference rejects changed bytes, stale capture and unreviewed writer hash',async()=>{
 const c=context(),reference=buildServiceIndex({jobs:[{id:'j',customIdentifier:'9260001'}],visits:[],scorecard:{},updatedAt:now}),raw=Buffer.from(JSON.stringify(reference));
 const good={contentBase64:raw.toString('base64'),sha256:createHash('sha256').update(raw).digest('hex'),capturedAt:now,writerTask:'Omni Maintenance Pull',writerSourceSHA256:'97cc0f543f1592730753d10f199a6b1d1dfaccb062a96f3d430c39eb835906d3'},invoke=createJobInvoker({staging:true},c.runtime,c.options);
 await assert.rejects(invoke('service-index','a',{profile:owner,operationId:'a',pcReference:{...good,sha256:'0'.repeat(64)}}),/bytes do not match/);
 await assert.rejects(invoke('service-index','b',{profile:owner,operationId:'b',pcReference:{...good,capturedAt:'2026-12-16T00:00:00Z'}}),/recent capture/);
 await assert.rejects(invoke('service-index','c',{profile:owner,operationId:'c',pcReference:{...good,writerSourceSHA256:'0'.repeat(64)}}),/producer provenance/);assert.equal(c.apiReads(),0);
});
