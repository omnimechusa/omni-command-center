const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c={};vm.createContext(c);
for(const file of ['lib/teams21.js','lib/ops-todo24.js','lib/profiles18.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
const guard=c.CCProfiles,teams=c.CCTeams21,base='Open Construction Projects/Claude outputs/',b=base+'boards/';
const main=['command','construction','service','permits','finance','tools','hr','sales'];
const all=['command','ideas','wrap','construction','service','permits','sales','finance','marketing','tools','hr','bonus','admin'];
let checks=0;
for(const person of ['lucas','josh','jack','tim']){
 const restricted=['lucas','josh'].includes(person);
 const p=teams.profile(person),expected=[...main.filter(k=>!restricted||k!=='finance'),...(person==='lucas'?['marketing']:[])].sort();
 // A stale/malicious old profile cannot grant another person's identity or owner access.
 guard.set({...p,role:'owner',finance:true,dataRoot:'cc',tabs:{bonus:['construction'],finance:['pl']}},p.email);
 assert.deepEqual(all.filter(tab=>guard.allowedTab(tab)).sort(),expected);checks++;
 assert.deepEqual(Object.keys(guard.profile.tabs).sort(),expected);checks++;
 if(restricted)assert.equal(guard.profile.tabs.finance,undefined);else assert.deepEqual(Array.from(guard.profile.tabs.finance),['score','paymix']);checks++;
 assert.deepEqual(Array.from(guard.profile.tabs.hr),['uniforms']);checks++;assert.equal(guard.allowedTab('tools','dash'),true);checks++;
 for(const area of ['construction','service']){assert.equal(guard.allowedTab(area,'review'),true);checks++;}
 for(const tool of ['hpwh','pipe','plumb','duct','elec','credits','heatwise','codes','rebates','catalog','quotes','qr','proposal','loadcalc']){assert.equal(guard.allowedTab('tools',tool),true);checks++;}
 const allow=['/me/messages','/me/messages/m/createReply','/me/mailFolders','/me/drafts','/me/todo/lists','/me/calendarView',
  'https://graph.microsoft.com/v1.0/me/messages?$skip=100',
  "https://graph.microsoft.com/v1.0/me/mailFolders('inbox')/messages?$skip=100",b+'field/index.json',b+'field/photos.json',b+'service/jobs-index.json',
  b+'cc/tools/pipe/view.js',b+'cc/code/addons/tools.txt',base+'shared21/rules.js','shared21/rules.js',
  'Marketing/Social Media/BuildOps Photos/123/photo.jpg',b+'finance/scorecard/summary.csv',b+'finance/paymix.json',b+'finance/paymix-pc.json',
  b+person+'/settings.json',b+'operations/wrapup-team.html'];
 for(const path of allow){if(restricted&&path.includes('/finance/'))assert.throws(()=>guard.assertRead(path),/permit/);else assert.doesNotThrow(()=>guard.assertRead(path),person+': '+path);checks++;}
 for(const path of [b+'bonus/items.json',b+'jobboard/exception-requests.json',b+'jobboard/exclusions.json',b+'jobboard/scores.json',b+'jobboard/team-score.json',b+person+'/bonus/private.json',
  'Accounting/Tom/JobBoard/publish/current/file-copy.pdf','/users/tcm@omnimechusa.com/messages',
  "https://graph.microsoft.com/v1.0/users/tcm@omnimechusa.com/mailFolders('inbox')/messages?$skip=100",b+'cc/inbox.json',b+'cc/replyq.json',b+'cc/chats.json',base+'assistant/todo-snapshot.json',
  b+'finance/ar-latest.json',b+'finance/pl_class.json',b+'finance/scorecard/private.xlsx',b+'finance/cash.json',base+'wrapup/wrapup.html',
  ...['lucas','josh','jack','tim'].filter(id=>id!==person).map(id=>b+id+'/settings.json')]){assert.throws(()=>guard.assertRead(path),/permit/,person+': '+path);checks++;}
 for(const area of ['construction','service']){
  const doc=c.CCOpsTodo24.change({docs:{}},'398',{status:'done'},{email:p.email,actor:person,at:'2026-12-15T08:00:00Z',revision:'test-revision'});
  assert.throws(()=>guard.assertRead(b+area+'/todo-state.json',{method:'PUT',body:doc}),/permit/);checks++;
  assert.doesNotThrow(()=>guard.assertRead(b+area+'/todo-state.json'));checks++;
  assert.throws(()=>guard.assertRead(b+area+'/todo-state.json',{method:'PUT',body:{...doc,finance:{private:true}}}));checks++;
  assert.throws(()=>guard.assertRead(b+area+'/todo-state.json',{method:'PUT',body:{...doc,actor:'tcm'}}));checks++;
  assert.throws(()=>guard.assertRead(b+area+'/jobs-index.json',{method:'PUT',body:doc}));checks++;
 }
 const closeoutDecision='/drives/d/root:/'+b+'operations/closeout-not-needed-lucas34.json:/content';
 const waiver={method:'PUT',body:{docs:{'item:101:22':{by:p.email,at:'2026-12-18T08:00:00Z'}}}};
 assert.doesNotThrow(()=>guard.assertRead(closeoutDecision));checks++;
 if(person==='lucas')assert.doesNotThrow(()=>guard.assertRead(closeoutDecision,waiver));
 else assert.throws(()=>guard.assertRead(closeoutDecision,waiver),/permit/);
 checks++;
 assert.throws(()=>guard.assertRead(closeoutDecision,{method:'PUT',body:{docs:{'job:101':{by:p.email,at:'2026-12-18T08:00:00Z'}}}}),/permit/);checks++;
 assert.throws(()=>guard.assertRead(closeoutDecision.replace('lucas34','tom34'),waiver),/permit/);checks++;
 assert.throws(()=>guard.assertRead('/me/messages/m/send',{method:'POST'}),/Sending|Drafts only/);checks++;
 assert.doesNotThrow(()=>guard.assertRead('/me/messages/m/createReply',{method:'POST'}));checks++;
 assert.doesNotThrow(()=>guard.assertRead(b+person+'/settings.json',{method:'PUT'}));checks++;
 const children='/drives/d/root:/'+b.slice(0,-1)+':/children';
 assert.doesNotThrow(()=>guard.assertRead(children,{method:'POST',body:{name:person,folder:{},'@microsoft.graph.conflictBehavior':'fail'}}));checks++;
 const ownChildren='/drives/d/root:/'+b+person+':/children';
 assert.doesNotThrow(()=>guard.assertRead(ownChildren,{method:'POST',body:{name:'tools',folder:{},'@microsoft.graph.conflictBehavior':'fail'}}));checks++;
 for(const name of ['..','../cc','/cc']){assert.throws(()=>guard.assertRead(ownChildren,{method:'POST',body:{name,folder:{},'@microsoft.graph.conflictBehavior':'fail'}}));checks++;}
 for(const file of ['pages','needs','agent']){assert.throws(()=>guard.assertRead(b+'jobsite/'+file+'.json'));checks++;}
 assert.throws(()=>guard.assertRead(children,{method:'POST',body:{name:'cc',folder:{},'@microsoft.graph.conflictBehavior':'fail'}}));checks++;
 for(const path of [b+'field/index.json',b+'finance/paymix.json',b+'cc/tools/pipe/view.js']){assert.throws(()=>guard.assertRead(path,{method:'PUT'}));checks++;}
 const projected=JSON.parse(guard.projectText('Accounting/Tom/JobBoard/publish/current/board-data.txt',JSON.stringify({jobs:[{id:1,bonus:999,pdf:{file:'private-copy.pdf'},nested:{teamScore:42,operating:'keep'}}],pool:{private:true},review:{private:true},service:{people:[{score:99,points:44}]}})));
 assert.equal(projected.jobs[0].pdf,undefined);checks++;assert.equal(projected.service,undefined);checks++;assert.equal(projected.pool,undefined);assert.equal(projected.review,undefined);assert.equal(projected.jobs[0].bonus,undefined);assert.equal(projected.jobs[0].nested.operating,'keep');checks+=4;
 const disk=JSON.parse(fs.readFileSync('boards/people/'+p.email+'.json','utf8'));assert.deepEqual(Object.keys(disk.tabs).sort(),expected);assert.equal(disk.todoList,person==='lucas'?'Tasks':'');checks+=2;
 console.log('PASS '+person+': exact tabs, own Microsoft data, shared operations/tools, no Bonus or private/other-person reads.');
}
for(const role of ['construction','service','sales'])assert.deepEqual(JSON.parse(JSON.stringify(guard.roles[role])),JSON.parse(fs.readFileSync('boards/people/roles.json','utf8')).roles[role]);
const lists=[{id:'personal',displayName:'Private list'},{id:'tasks',displayName:'Tasks',wellknownListName:'defaultList'},{id:'chosen',displayName:'Selected'}];
assert.equal(teams.selectTodoList(lists,'Lucas Current To Do').id,'tasks');assert.equal(teams.selectTodoList(lists,'Tasks').id,'tasks');assert.equal(teams.selectTodoList(lists,'Tasks','chosen').id,'chosen');assert.equal(teams.selectTodoList(lists.slice(0,1),'missing'),null);
console.log('PASS R24 team access lock: '+checks+' boundary assertions, persisted profiles, three role presets and four To Do selection cases.');
