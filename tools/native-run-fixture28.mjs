// Explicit FAKE identities and in-memory files only. No Graph, auth or disk writes.
import assert from 'node:assert/strict';
import {createApp} from '../hub/src/app.js';
import {config,BOARDS,ROOT} from '../hub/src/config.js';
import {PEOPLE} from '../hub/src/profiles.js';
import {MemoryPersistence,FileStore} from '../hub/src/store.js';
import {HubError} from '../hub/src/errors.js';
import {contractManifest} from '../hub/src/contracts.js';
export {BOARDS,ROOT};
export const seats=[{id:'owner',email:'tcm@omnimechusa.com'},...Object.entries(PEOPLE).map(([id,p])=>({id,email:p.email}))];
export const fallbackSeat={id:'people/fixture.native28@omnimechusa.com',email:'fixture.native28@omnimechusa.com',fallback:true};
export const nativeTools=['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr','permits'];
export function runFixture(seat,{bomSource=false,tool='pipe'}={}){
 tool=tool==='electrical'?'elec':tool;
 const seed=structuredClone(contractManifest.feeds.find(f=>f.path===BOARDS+'/'+tool+'/runs.json').fixture);
 delete seed.docs.FAKE_NATIVE_RUN_28;
 seed.seededFrom='FAKE shared calculator baseline Δ 🧰';
 const files=new Map(Object.entries(PEOPLE).map(([id,p])=>[BOARDS+'/people/'+p.email+'.json',Buffer.from(JSON.stringify({...p,dataRoot:id,hub:'off'}))]));
 if(seat.fallback)files.set(BOARDS+'/people/'+seat.email+'.json',Buffer.from(JSON.stringify({email:seat.email,role:'construction',boardOf:seat.email,mailbox:'self',hub:'off'})));
 const path=BOARDS+(seat.id==='owner'?'/'+tool+'/runs.json':'/'+seat.id+'/tools/'+tool+'/runs.json');
 const sourceBytes=Buffer.from((bomSource?'\uFEFF':'')+JSON.stringify(seed));files.set(BOARDS+'/'+tool+'/runs.json',sourceBytes);
 const graph={puts:0,async read(p){return {bytes:files.get(p),meta:await this.meta(p)};},async meta(p){if(!files.has(p))throw new HubError(404,'not_found','FAKE source absent.',p);return {id:p,path:p,name:p.split('/').at(-1),eTag:'"baseline"',file:{}};},async list(){return[];},async put(){this.puts++;throw Error('Production writes forbidden in test.');}};
 const persistence=new MemoryPersistence(),store=new FileStore({graph,persistence,staging:true});
 const cfg=config({NODE_ENV:'test',HUB_LOCAL_TEST:'1',HUB_STORAGE_MODE:'memory'});
 const app=createApp({cfg,store,persistence,authenticate:async()=>({upn:seat.email})});
 async function request(url,body){return app.handle(new Request('http://localhost'+url,{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})}));}
 async function read(relative){const p=relative.startsWith(ROOT+'/')?relative:ROOT+'/'+relative;const v=await request('/v1/feeds/file?'+new URLSearchParams({path:p,op:'text'}));if(v.status!==200)throw Error('HTTP '+v.status+' '+JSON.stringify(v.jsonBody));return typeof v.body==='string'?v.body:Buffer.from(v.body).toString('utf8');}
 async function coreSave(relative,content){const p=relative.startsWith(ROOT+'/')?relative:ROOT+'/'+relative;let ifMatch;try{ifMatch=(await store.meta(p)).eTag;}catch(e){if(e.status!==404)throw e;}const v=await request('/v1/actions/file',{path:p,content,...(ifMatch?{ifMatch}:{})});assert.equal(graph.puts,0);return v;}
 async function prepareFakeMigration(){if(seat.id==='owner')return;const operationId='FAKE-migration-'+seat.id;await persistence.audit(operationId,seat.email,{status:'completed'});files.set(BOARDS+'/'+seat.id+'/_migration28.json',Buffer.from(JSON.stringify({kind:'personal-migration-v1',upn:seat.email,status:'empty',operationId,fileCount:0})));}
 return {seat,path,seed,sourceBytes,graph,store,persistence,request,read,coreSave,prepareFakeMigration};
}
