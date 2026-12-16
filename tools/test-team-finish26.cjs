const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c={};vm.createContext(c);
for(const f of ['lib/teams21.js','lib/profiles18.js','lib/auth23.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
let checks=0;
for(const person of ['lucas','josh','jack','tim']){
 const p=c.CCTeams21.profile(person),g=c.CCProfiles;g.set(p,p.email);
 // In-flight personal reads survive an obsolete saved/owner-only route.
 g.setRoute('admin','feeds');
 for(const path of ['/me/messages?$search='+encodeURIComponent('"job 26119"'),'/me/mailFolders','/me/drafts','/me/todo/lists','/me/calendarView','/users/'+encodeURIComponent(p.email)+'/messages']){assert.doesNotThrow(()=>g.assertRead(path));checks++;}
 assert.throws(()=>g.assertRead('/users/tcm@omnimechusa.com/messages'));checks++;
 g.resetRoute();
 for(const path of ['cc/tools/pipe/view.js','cc/tools/duct/index.html','cc/code/addons/tools.txt']){assert.equal(g.scoped(path),path);g.assertRead('Open Construction Projects/Claude outputs/boards/'+path);checks+=2;}
 assert.equal(g.scoped('cc/replyq.json'),person+'/replyq.json');checks++;
 for(const tab of ['construction','service']){assert(g.allowedTab(tab,'review'));assert.throws(()=>g.assertRead('Open Construction Projects/Claude outputs/boards/'+tab+'/todo-state.json',{method:'PUT',body:{docs:{}}}));checks+=2;}
 assert(g.allowedTab('tools','dash'));assert(!g.allowedTab('bonus'));checks+=2;
 assert(!g.allowedTab('sales','jobs'));checks++;
 if(person==='lucas'){assert.deepEqual(Array.from(p.tabs.sales),['act','due','mightbid','followups','submitted','hold']);checks++;}
 for(const key of ['reports','maintenance']){assert(g.allowedTab('service',key));checks++;}
}
const a=c.CCAuth23;
for(const [path,wanted] of [['/me/messages',['User.Read','Mail.ReadWrite']],['/me/todo/lists',['User.Read','Tasks.ReadWrite']],['/me/calendarView',['User.Read','Calendars.Read']],['/drives/d/root:/file:/content',['User.Read','Files.Read.All']],['/sites/site/lists/l/items',['User.Read','Sites.Read.All']]]){
 const scopes=Array.from(a.teamReadScopes(path));assert.deepEqual(scopes,wanted);assert(!scopes.some(s=>/Shared|ReadWrite\.All/.test(s)));checks+=2;
}
(async()=>{
 let redirects=0,calls=[];
 const pca={acquireTokenSilent:async request=>{calls.push(request.scopes);throw Object.assign(Error('Missing optional consent'),{errorCode:'consent_required'});},acquireTokenRedirect:async()=>{redirects++;}};
 await assert.rejects(a.teamFileWrite(pca,{username:'lucas.barker@omnimechusa.com'}),e=>e.teamFilePermission26===true);
 assert.equal(redirects,0);assert.deepEqual(JSON.parse(JSON.stringify(calls)),[['Files.ReadWrite']]);
 console.log('PASS R26 add-on 3: '+(checks+3)+' own-Graph, saved-route, shared-tool, Review, read-only file and scope checks across all four team profiles.');
})().catch(error=>{console.error(error);process.exitCode=1;});
