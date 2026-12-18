const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={console,window:null};c.window=c;vm.createContext(c);
for(const file of ['lib/teams21.js','lib/ops-todo24.js','lib/profiles18.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
let checks=0;
for(const person of ['lucas','josh','jack','tim']){
 const p=c.CCTeams21.profile(person);c.CCProfiles.set(p,p.email);
 c.CCProfiles.assertRead('/me/messages?$search='+encodeURIComponent('"\\"contact form\\""'));checks++;
 assert.throws(()=>c.CCProfiles.assertRead('/me/../users/tcm@omnimechusa.com/messages'));checks++;
 assert.throws(()=>c.CCProfiles.assertRead('/users/tcm@omnimechusa.com/messages'));checks++;
 const id='12345678-1234-4123-8123-123456789abc',path='Open Construction Projects/Claude outputs/boards/'+person+'/exception-requests/'+id+'.json',request={id,job:'J26119',employee:'*',phase:'',review_area:'Construction',requested_by:p.email,requested_at:new Date().toISOString(),note:'Synthetic request',status:'pending'};
 c.CCProfiles.assertRead(path,{method:'PUT',body:request});c.CCProfiles.assertRead(path);checks+=2;
 assert.throws(()=>c.CCProfiles.assertRead(path,{method:'PUT',body:{...request,requested_by:'tcm@omnimechusa.com'}}));
 assert.throws(()=>c.CCProfiles.assertRead(path,{method:'PUT',body:{...request,status:'approved'}}));
 assert.throws(()=>c.CCProfiles.assertRead('Open Construction Projects/Claude outputs/boards/jobboard/exception-requests.json'));checks+=3;
 assert.throws(()=>c.CCProfiles.assertRead('Open Construction Projects/Claude outputs/boards/'+person+'/file%3F/../../cc/chats.json'));checks++;

}
c.TABS={command:[['today','Today'],['email','Email'],['incidents','Incidents']],admin:[['feeds','Feeds'],['boards','Boards']],construction:[['act','Needs you'],['review','Review']],tools:[['pipe','Pipe'],['permits','Permit desk']]};
c.subsOf=tab=>c.TABS[tab]||[];c.DYN={tools:()=>c.TABS.tools};c.CCHomes18={};c.OMNI={};c.cur={tab:'command',sub:{command:'feeds'}};
c.home18=(tab,key)=>tab==='command'&&key==='feeds'?['admin','feeds']:[tab,key];
c.go=()=>{};c.render=async()=>{};c.view={querySelectorAll:()=>[]};c.document={querySelectorAll:()=>[],getElementById:()=>null};
c.X={};vm.runInContext(fs.readFileSync('app25.js','utf8'),c);
c.CCProfiles.set(c.CCTeams21.ownerProfile('tcm@omnimechusa.com'),'tcm@omnimechusa.com');
for(const key of ['feeds','seats','dash','systems','old-v50','']){assert.deepEqual(Array.from(c.home18('command',key)),['command','today']);checks++;}
assert.deepEqual(Array.from(c.home18('command','incidents')),['command','incidents']);
assert.deepEqual(Array.from(c.home18('construction','review')),['construction','review']);
assert.deepEqual(Array.from(c.home18('admin','boards')),['admin','boards']);
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');assert(html.includes('lib/compose26.js?v='+JSON.parse(fs.readFileSync('version.json','utf8')).version));assert(sw.includes('lib/compose26.js?v='+JSON.parse(fs.readFileSync('version.json','utf8')).version));
console.log('PASS R26 '+(checks+5)+' owner route, own-mail query security, traversal, registered route and shell-file checks');

const core=require('../lib/command24.js');const chats=core.uniqueChats([{id:'old',p:'Work',n:'Same thing',up:'2026-12-14'},{id:'new',p:'Work',n:'Same thing',up:'2026-12-15'},{id:'different-project',p:'Personal',n:'Same thing',up:'2026-12-15'}]);assert.deepEqual(chats.map(r=>r.id),['new','different-project']);console.log('PASS newest chat per thing within its own project, without cross-project deduplication');
