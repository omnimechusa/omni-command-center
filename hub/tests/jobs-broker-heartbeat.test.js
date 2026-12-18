import test from 'node:test';
import assert from 'node:assert/strict';
import {Health} from '../src/health.js';
const id='pc-cloud-claim-broker28-desktop-8gpdpu7';
test('broker own actual fresh completion is green; stale fixture is red without restamping',async()=>{
 const completed='2026-12-17T14:00:00Z';
 const row={id,lastRun:completed,lastGood:completed,lastHeartbeat:completed,error:''};
 const sources={[id]:{path:null,cadenceSeconds:120,cadenceVerified:true,writer:'FAKE broker fixture'}};
 for(const [now,expected] of [['2026-12-17T14:00:30Z','green'],['2026-12-17T14:03:00Z','red']]){
  const health=new Health({persistence:{health:async()=>[row]},sources,now:()=>new Date(now)});
  const actual=(await health.overviewSystem()).sources.find(r=>r.id===id);
  assert.equal(actual.status,expected);assert.equal(actual.writerLastGood,completed);
 }
});
