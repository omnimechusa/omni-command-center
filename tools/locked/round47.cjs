'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const jobs=require('../../lib/chat-jobs47.js'),controls=require('../../lib/chat-controls28.js');
const core=require('../../lib/command24.js');
require('../../lib/queue.js');
const [a,b]=controls.seats;
const row=(id,n,seat=a,day=1,personal=false)=>({id,n,seat,up:'2026-01-0'+day,p:'Example',personal});
const group=rows=>jobs.group(core.uniqueChats(rows),a);
const single=row('one','Example',a,1,true),other=row('two','Example',b,3);
let rows=group([single,other]);
assert.equal(rows.length,1);
assert.equal(rows[0].id,single.id);
assert.equal(rows[0].copies[1].id,other.id);
assert.equal(rows[0].personal,true);
assert.equal(rows[0].up,other.up);
assert.equal(controls.select(rows,{seat:b}).length,1);
assert.equal(controls.select(rows,{query:b}).length,1);
const held=row('held','HOLD superseded - 2-1-26 Example ✓TCM 1-1',a,5);
for(const n of [held.n,'Example (old - see new chat)','HOLD superseded — Example']){
 const [current]=group([{...held,n},other]);
 assert.equal(current.id,other.id);
 assert.equal(current.up,held.up);
}
assert.equal(jobs.title('DONE - 1-3-26 A.B ✓ENG 01-02').key,'a b');
assert.equal(jobs.title('HOLDING - A, B').key,'a b');
for(const title of ['New chat','','(untitled)','Ideas from archived chats','Old unfinished work (from archived chats 1)']){
 assert.equal(group(Array.from({length:10},(_,i)=>row(String(i),title,i%2?a:b))).length,10);
}
assert.equal(group([single,{...single,id:'duplicate'}]).length,2);
assert.equal(group([single,single]).length,1);
const fresh=row('new','Another',b,2);
rows=group([single,other,fresh]);
assert.deepEqual(controls.select(rows,{}).map(r=>r.id),['one','new']);
assert.deepEqual(controls.select(rows,{sort:'name'}).map(r=>r.id),['new','one']);
assert.deepEqual(group([other,fresh]).map(r=>r.id),['two','new']);
assert.deepEqual(group([fresh]).map(r=>r.id),['new']);
assert.equal(rows.filter(r=>r.personal).length+rows.filter(r=>!r.personal).length,rows.length);
assert.equal(group([{...single,s:'done'}]).length,1);
assert.equal(jobs.status({...single,s:'archived'}),'Archive requested');
assert.equal(jobs.status({...single,s:'done'}),'Done');
assert.equal(jobs.remaining(single,{},String),"What's left: not written yet");
assert.equal(jobs.remaining(single,{one:{left:'Example',asOf:'2025-01-01'}},String),"What's left: Example (2025-01-01)");
assert.equal(jobs.remaining(single,{one:{left:'Example',asOf:single.up}},String),"What's left: Example");
assert.deepEqual(CCChats.merge([['cse_Ab']], [{newChat:'cse_ab'}]).map(r=>r[0]),['cse_Ab','cse_ab']);
assert.equal(jobs.link('cse_Ab'),'https://claude.ai/cowork/cse_Ab');
const app=fs.readFileSync('app24.js','utf8');
for(const text of ['workItems(null)','CCChatJobs47.group','cc/active.json','cc/chat-left.json','w.copies.slice(1)','CCChatJobs47.link(c.id)','core.needsChat(w)','cc/chat-refresh.json'])assert(app.includes(text),text);
assert(!fs.readFileSync('cc-ui/design39.js','utf8').includes('priorWork'));
require('node:child_process').execFileSync('python',['-B','tools/locked/test_chat47.py'],{stdio:'inherit'});
console.log('PASS R47 two-seat inventory, Pacific hours, job ownership, activity order, filters, labels and copy lifecycle.');

const vm=require('node:vm'),source=fs.readFileSync('app2.js','utf8');
const work=source.slice(source.indexOf('async function workItems('),source.indexOf('const closedNext'));
const daysOld=new Date(Date.now()-90*86400000).toISOString();
const inventory=[['a','Example','Project',daysOld,a],['b','Second','Project',daysOld,b],['cse_X','Task','Project',daysOld,a]];
const context={dbLoad:async()=>({docs:{a:{s:'done'},b:{s:'archived',n:'Old title'}}}),
 L:{chats:async()=>({inventory,chats:inventory,last:{}}),queue:async()=>({})},
 isPersonalChat:n=>n==='Second',docsOf:()=>[],loadSunk:async()=>{},sunkKey:x=>x,SUNK:{},PALIAS:{},chatWithin1204:()=>false};
vm.runInNewContext(work,context);
(async()=>{
 const listed=await context.workItems(null);
 assert.deepEqual(Array.from(listed,x=>[x.id,x.n,x.s,x.personal]),[
  ['a','Example','done',false],['b','Second','archived',true],['cse_X','Task','open',false]]);
 const partitions=group(listed);
 assert.equal(partitions.length,3);
 assert.equal(partitions.filter(w=>w.personal).length,1);
 console.log('PASS R47 open-list loader retains old, done, archive-requested and task rows.');
})().catch(error=>{console.error(error);process.exitCode=1;});
