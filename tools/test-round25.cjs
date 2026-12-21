const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const current=JSON.parse(fs.readFileSync('version.json','utf8')).version;
assert.equal(current,155);assert.equal(JSON.parse(fs.readFileSync('package.json','utf8')).version,'0.0.'+current);
const sw=fs.readFileSync('sw.js','utf8'),update=fs.readFileSync('lib/update25.js','utf8');
assert(sw.includes("const SHELL = 'omni-cc-v"+current+"'"));assert(update.includes('const BUILD='+current));
assert(sw.includes("new URL('version.json'"));assert(sw.includes("cache:'no-store'"));assert(sw.includes('self.skipWaiting()'));assert(sw.includes('self.clients.claim()'));
assert(!sw.includes('await client.navigate'),'Activation must finish before the reload fetch');
assert(update.includes("addEventListener('focus',check)"));assert(update.includes('visibilitychange'));assert(update.includes("type:'CHECK_VERSION'"));
assert(!sw.split('const FILES = [')[1].split('];')[0].includes('version.json'),'Version metadata is always network-only');
assert(fs.readFileSync('app5.js','utf8').includes("kpi((DYN.tools?.()||[]).length, 'Tools available')"),'Tool count must match registered routes, not retired catalog entries');
assert(fs.readFileSync('app18.js','utf8').includes('const want18=cur.tab,saved18=cur.sub[want18]'),'v58 stale saved-tab fix retained');
const c={console,window:null};c.window=c;vm.createContext(c);
for(const file of ['lib/teams21.js','lib/ops-todo24.js','lib/profiles18.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);
c.home18=(tab,key)=>tab==='construction'&&key==='review'?['bonus','construction']:[tab,key];c.CCHomes18={};c.go=()=>{};c.OMNI={};c.render=async()=>{};c.cur={tab:'command',sub:{command:'today'}};
c.DYN={tools:()=>[['hpwh','HPWH'],['pipe','Pipe'],['permits','Permit Desk']]};
c.subsOf=tab=>tab==='tools'?c.DYN.tools():(c.CCProfiles.profile?.tabs[tab]||[]).map(key=>[key,key]);
c.view={querySelectorAll:()=>[]};c.document={querySelectorAll:()=>[],getElementById:()=>null};
c.X={};vm.runInContext(fs.readFileSync('app25.js','utf8'),c);let checked=0;
for(const person of ['lucas','josh','jack','tim']){
 const p=c.CCTeams21.profile(person);c.CCProfiles.set(p,p.email);
 assert.deepEqual(Array.from(p.tabs.command),['today','email','todo','calendar']);
 for(const tab of Object.keys(p.tabs))for(const key of tab==='tools'?['hpwh','pipe','permits']:p.tabs[tab]){assert(c.CCTeamRoutes25.allowed(tab,key));checked++;}
 for(const [tab,key] of [['bonus','construction'],['ideas','parking'],['admin','feeds'],['command','work'],['command','parking'],['command','systems'],['command','seats'],['command','feeds']]){assert(!c.CCTeamRoutes25.allowed(tab,key));const home=Array.from(c.home18(tab,key));assert.deepEqual(home,['command','today']);checked++;}
 for(const tab of ['construction','service']){assert.deepEqual(Array.from(c.home18(tab,'review')),[tab,'review']);checked++;}
 assert.deepEqual(Array.from(c.home18('service','leadtime')),['service','leadtime']);checked++;
 assert.deepEqual(Array.from(c.home18('tools','permits')),['permits','portals']);checked++;
 const saved=JSON.parse(fs.readFileSync('boards/people/'+p.email+'.json','utf8'));assert.deepEqual(saved.tabs.command,['today','email','todo','calendar']);checked++;
}
console.log('PASS R25: '+checked+' exact team route/deep-link checks, four Command trims, v58 stale-sub fix, current shell/version alignment and non-blocking SW activation.');
