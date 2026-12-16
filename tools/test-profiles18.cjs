const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('lib/profiles18.js','utf8'),ctx);const p=ctx.CCProfiles,b='Open Construction Projects/Claude outputs/';
p.set({...p.roles.service,role:'service',email:'jack@omnimechusa.com'},'jack@omnimechusa.com');
for(const path of ['boards/finance/pl_class.json','boards/finance/scorecard/summary.csv','assistant/todo-snapshot.json','boards/spend/service.json','boards/cc/chats.json','boards/people/tcm@omnimechusa.com.json','Accounting/AP/api.txt','boards/people/jack@omnimechusa.com/../tcm@omnimechusa.com/chats.json']){
 assert.throws(()=>p.assertRead(path.startsWith('Accounting/')?path:b+path),/permit/);
}
for(const path of ['boards/service/jobs-index.json','boards/maint/trips.json','boards/people/jack@omnimechusa.com/chats.json'])assert.doesNotThrow(()=>p.assertRead(b+path));
assert.throws(()=>p.assertRead('/users/tcm@omnimechusa.com/messages'),/permit/);
assert.throws(()=>p.assertRead('/drives/x/items/unresolved/content'),/permit/);
assert.doesNotThrow(()=>p.assertRead('/me/messages'));
assert.throws(()=>p.assertRead(b+'boards/people/jack@omnimechusa.com.json',{method:'PUT'}),/permit/);
p.setRoute('finance','pl');assert.doesNotThrow(()=>p.assertRead('/me/messages'));assert.throws(()=>p.assertRead(b+'boards/finance/pl_class.json'),/permit/);
p.resetRoute();p.set({...p.roles.service,tabs:{...p.roles.service.tabs,finance:['score']},finance:'scorecard',role:'service',email:'jack@omnimechusa.com'},'jack@omnimechusa.com');
assert.doesNotThrow(()=>p.assertRead(b+'boards/finance/scorecard/summary.csv'));assert.throws(()=>p.assertRead(b+'boards/finance/paymix.json'),/permit/);
p.set({...p.roles.owner,role:'owner',email:'tcm@omnimechusa.com'},'tcm@omnimechusa.com');
assert.throws(()=>p.assertRead('/me/sendMail',{method:'POST'}),/Drafts only/);
assert.throws(()=>p.assertRead('https://public-api.live.buildops.com/v1/jobs',{method:'PATCH'}),/permit/);
assert.doesNotThrow(()=>p.assertRead(b+'boards/finance/pl_class.json'));
const epoch=p.epoch,ownerCache=p.cacheKey;
p.set({...p.roles.service,role:'service',email:'tcm@omnimechusa.com',dataScope:{departments:['Service']}},'tcm@omnimechusa.com');
assert.notEqual(p.cacheKey,ownerCache);
assert.deepEqual(JSON.parse(JSON.stringify(p.filter([{id:1,department:'Commercial Service/Maintenance'},{id:2,department:'Residential Service/Maintenance'},{id:3,department:'Commercial Construction'}]))).map(x=>x.id),[1,2]);
assert.throws(()=>p.stable(epoch,{secret:'old account'}),/discarded/);
const projected=JSON.parse(p.projectText('Accounting/Tom/JobBoard/publish/2026-12-07/board-data.txt',JSON.stringify({jobs:[{department:'Service',id:1},{department:'Construction',id:2}],review:{private:true},pool:{private:true}})));
assert.deepEqual(JSON.parse(JSON.stringify(projected.jobs)),[{department:'Service',id:1}]);assert.equal(projected.review,undefined);assert.equal(projected.pool,undefined);
console.log('PASS profiles: default deny, self mailbox, finance and Tom file isolation, traversal, opaque IDs, route denial, GET-only business data and drafts only.');
