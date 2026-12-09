const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = {Date,Set};
vm.runInNewContext(fs.readFileSync('lib/queue.js','utf8'),context);
const {merge,refresh,TRIGGER} = context.CCChats;
const one = '11111111-1111-4111-8111-111111111111', two = '22222222-2222-4222-8222-222222222222';
const base = [[one,'Same title','Project','2026-12-08T09:00:00Z']];
const queue = {docs:{test:{newChat:two,title:'Same title',project:'Org Instructions',doneAt:'2026-12-08T11:00:00Z',reply:'Runner test https://claude.ai/chat/'+two},duplicate:{newChat:one,title:'Updated title',proj:'Project',doneAt:'2026-12-08T10:00:00Z'},deleted:{newChat:'33333333-3333-4333-8333-333333333333',_deleted:true},invalid:{newChat:'https://bad.invalid/'}}};
const result = merge(base,queue);
assert.equal(result.length,2); assert.equal(result[0][0],two); assert.equal(result[0][2],'Org Instructions');
assert.equal(result[1][1],'Updated title'); assert.equal(base.length,1);
assert.equal(merge(null,queue).length,2); // A new runner chat survives a missing/stale chat refresh feed.
let clock = 10000000, state = {}, updated = 'before', fires = [], reloads = 0, reads = 0;
const io = {now:()=>clock,get:()=>state,set:(_,s)=>state=s,changed(){},meta:async()=>{reads++;return {updated};},fire:async(id,text)=>{fires.push({id,text});},reload:async()=>{reloads++;}};
(async()=>{
  const controller = refresh(io);
  await Promise.all([controller.start(),controller.start()]);
  assert.equal(fires.length,1); assert.equal(fires[0].id,TRIGGER); assert(controller.disabled());
  assert.match(controller.label(),/^refreshing - started /);
  assert.equal(await refresh(io).start(),false); // Reload retains cooldown.
  await controller.poll(); assert.equal(reloads,0);
  updated = 'after'; await controller.poll(); assert.equal(reloads,1);
  await controller.poll(); assert.equal(reloads,1); assert.equal(fires.length,1);
  clock += 600001; assert(!controller.disabled());
  await controller.start(); const before = reads; clock += 360001;
  await controller.poll(); assert.equal(reads,before); // Bounded to six minutes.
  clock += 600001;
  const failed = refresh({...io,fire:async()=>{fires.push({failed:true});throw Error('uncertain');}});
  await assert.rejects(failed.start(),/uncertain/);
  assert.equal(await failed.start(),false); // An uncertain fire never auto-retries.
  const app = fs.readFileSync('app2.js','utf8');
  assert(app.includes('const rows = CCChats.merge(chats, queue)'));
  assert(app.includes('15000')); assert(app.includes('chatRefresh.poll()'));
  console.log('PASS: runner-result chat merge; UUID dedup; same-title distinct chats; metadata completion; one fire; persistent 10-minute lock; six-minute polling; uncertain-fire suppression.');
})().catch(e=>{console.error(e);process.exitCode=1;});
