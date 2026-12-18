import test from 'node:test';
import assert from 'node:assert/strict';
import {scanHealth,registerHealthTimer} from '../src/health-timer28.js';

test('background health checks real registered sources without a browser or feed writes',async()=>{
 const observations=[],alerts=[],reads=[];
 const current='2026-12-17T03:00:00Z',old='2026-12-10T03:00:00Z';
 const paths=['Open Construction Projects/Claude outputs/boards/service/jobs-index.json','Open Construction Projects/Claude outputs/boards/leadtime/items.json'];
 const health={sources:{service:{path:paths[0]},alias:{path:paths[0]},lead:{path:paths[1]}},
  async observe(id,path,value){observations.push({id,path,...value});},
  async overviewSystem(){return {red:1,sources:[{id:'lead',status:'red'}]};}};
 const runtime={cfg:{},persistence:{},health,store:{async read(path){reads.push(path);const body=path===paths[0]?{updatedAt:current,source:'fixture',jobs:[],reports:[]}:{updatedAt:old,docs:{}};return {bytes:Buffer.from(JSON.stringify(body)),meta:{lastModifiedDateTime:current}};}}};
 const result=await scanHealth(runtime,{now:()=>new Date(current),dispatch:async source=>{alerts.push(source.id);return {status:'not_due'};}});
 assert.equal(result.checked,2);assert.equal(reads.length,2);assert.equal(observations.find(o=>o.id==='lead').ok,false);
 assert.equal(observations.find(o=>o.id==='lead').sourceAsOf,old);assert.match(observations.find(o=>o.id==='lead').error,/writer|PC:|publish/);
 assert.deepEqual(alerts,['lead']);
});

test('malformed source is red; optional absent state does not manufacture a feed',async()=>{
 const observations=[];
 const health={sources:{bad:{path:'Open Construction Projects/Claude outputs/boards/leadtime/items.json'},optional:{path:'Open Construction Projects/Claude outputs/boards/cc/settings.json',optional:true}},async observe(id,path,value){observations.push({id,path,...value});},async overviewSystem(){return {red:1,sources:[]};}};
 const result=await scanHealth({cfg:{},persistence:{},health,store:{async read(path){if(path.endsWith('settings.json'))throw {status:404};return {bytes:Buffer.from('{bad'),meta:{}};}}},{dispatch:async()=>({status:'disabled'})});
 assert.equal(result.failed,1);assert.equal(result.optionalMissing,1);assert.equal(observations.length,1);assert.match(observations[0].error,/not valid JSON/);
});

test('health timer is separately explicit and does not enable data migrations',()=>{
 const definitions=[];const app={timer:(id,definition)=>definitions.push({id,...definition})};
 assert.equal(registerHealthTimer(app,()=>({}),{}),false);assert.equal(definitions.length,0);
 assert.equal(registerHealthTimer(app,()=>({}),{HUB_HEALTH_TIMER_ENABLED:'1'}),true);
 assert.equal(definitions[0].schedule,'0 */5 * * * *');assert.equal(definitions[0].runOnStartup,false);
});
