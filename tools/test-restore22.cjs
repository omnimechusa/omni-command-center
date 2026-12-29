const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const context={};vm.createContext(context);
for(const file of ['lib/teams21.js','lib/profiles18.js','lib/owner22.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const {CCProfiles:p,CCTeams21:t,CCOwner22:o}=context;
for(const email of t.owners){
 p.set(null,email);assert(p.owner(),email+' fallback');assert.equal(o.boardIdentity(),'tcm@omnimechusa.com');
 p.set({...p.roles.owner,role:'owner',email,tabs:{command:['today']}},email);
 for(const tab of ['command','wrap','construction','service','bonus','sales','finance','marketing','tools','permits','hr'])for(const sub of ['review','metrics','timecards','future-registered-tab'])assert(p.allowedTab(tab,sub),email+' '+tab+'/'+sub);
}
p.set(t.ownerProfile('engineering@omnimechusa.com'),'engineering@omnimechusa.com');
for(const suffix of ['messages','mailFolders/inbox/messages','calendarView','calendars','events','outlook/masterCategories'])assert.equal(o.graphPath('/me/'+suffix),'/users/tcm%40omnimechusa.com/'+suffix);
assert.equal(o.graphPath("/me/mailFolders('inbox')/messages"),"/users/tcm%40omnimechusa.com/mailFolders('inbox')/messages");
assert.equal(o.graphPath('https://graph.microsoft.com/v1.0/me/messages?$skip=100'),'https://graph.microsoft.com/v1.0/users/tcm%40omnimechusa.com/messages?$skip=100');
assert.equal(o.filePath('boards/people/engineering@omnimechusa.com/chats.json'),'boards/people/tcm@omnimechusa.com/chats.json');
assert.equal(o.graphPath('/me/todo/lists'),'/me/todo/lists','To Do must use mirror, never cross-user Graph');
assert.equal(o.filePath('Open Construction Projects/Claude outputs/boards/people/engineering@omnimechusa.com/chats.json'),'Open Construction Projects/Claude outputs/boards/people/tcm@omnimechusa.com/chats.json');
assert.equal(o.filePath('/drives/x/root:/boards/people/engineering%40omnimechusa.com/chats.json:/content'),'/drives/x/root:/boards/people/tcm%40omnimechusa.com/chats.json:/content');
assert.equal(p.scoped('cc/chats.json'),'cc/chats.json');
assert(o.mailError('/users/tcm%40omnimechusa.com/messages',403,'denied').mailboxGrant22);
assert(o.grantCard().includes('Add-MailboxPermission -Identity tcm@omnimechusa.com -User engineering@omnimechusa.com -AccessRights FullAccess -AutoMapping $false'));
assert(o.grantCard().includes('Add-MailboxFolderPermission'));assert(o.grantCard().includes('Reviewer'));
for(const person of Object.keys(t.people)){
 const profile=t.profile(person);p.set(profile,profile.email);assert(!o.backup());assert.equal(o.graphPath('/me/messages'),'/me/messages');assert.equal(o.filePath('boards/people/'+profile.email+'/chats.json'),'boards/people/'+profile.email+'/chats.json');assert.equal(p.scoped('cc/chats.json'),person+'/chats.json');
 assert.throws(()=>p.assertRead('/users/tcm@omnimechusa.com/messages'));
 for(const sensitive of ['finance/pl_class.json','finance/qbo/live.json','cc/chats.json'])assert.throws(()=>p.assertRead('Open Construction Projects/Claude outputs/boards/'+sensitive));
 for(const key of ['score','paymix'])assert.equal(p.allowedTab('finance',key),!['lucas','josh'].includes(person));assert(!p.allowedTab('finance','pl'));
}
// A real profile overrides the engineering fallback, without a code change.
p.set({...p.roles.construction,role:'construction',email:'engineering@omnimechusa.com',boardOf:'engineering@omnimechusa.com',mailbox:'self',todoList:'Engineer Current To Do'},'engineering@omnimechusa.com');
assert(!p.owner());assert(!o.backup());assert.equal(o.graphPath('/me/messages'),'/me/messages');assert(!p.allowedTab('finance','pl'));
const feeds=require('../lib/feeds22.js');assert(feeds.describe('boards/maint/trips.json',{ranAt:'2026-01-01T00:00:00Z'},null).stale);assert(!feeds.describe('boards/maint/trips.json',{ranAt:new Date().toISOString()},null).stale);assert(feeds.describe('boards/cc/chats.json',{},null).stale);
assert(!feeds.describe('Marketing/Social Media/BuildOps Photos/2026-01-01/manifest.json',{},'2026-01-01').stale,'Immutable dated photo manifests have no refresh cadence');
const sales=require('../lib/sales-restore22.js');assert.equal(sales.parse('NEW 12/15: Sample. Tom to decide if bidding.').kind,'new');assert(sales.parse('Sample. Tom to decide if bidding.').doit.startsWith('Bid or pass?'));assert.equal(sales.parse('Sample: failed to file.').kind,'bad');
const css=fs.readFileSync('round18.css','utf8');assert(!css.includes('flex-direction:row!important'));assert(!css.includes('flex:1 1 100%'));
const app=fs.readFileSync('app.js','utf8');assert((app+fs.readFileSync('lib/auth23.js','utf8')).includes('Mail.ReadWrite.Shared'));assert((app+fs.readFileSync('lib/auth23.js','utf8')).includes('Calendars.Read.Shared'));assert(app.includes('CCOwner22.graphPath'));assert(app.includes('return ownerTodo22(path,opt)'));
if(fs.existsSync('docs/restore-22.md')){
 const doc=fs.readFileSync('docs/restore-22.md','utf8'),rows=doc.split('\n').filter(l=>l.startsWith('| R22-'));
 assert(rows.length>100,'Detailed restore matrix required');
 const evidence=JSON.parse(fs.readFileSync('docs/restore-22-evidence.json','utf8'));
 for(const [file,digest] of Object.entries(fs.readFileSync('package.json','utf8').includes('0.0.55')?evidence.sourceHashes||{}:{}))assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')).digest('hex'),digest,'Restore evidence must match '+file);
 for(const route of evidence.routes){assert(!route.errors&&!route.overflow1440&&!route.overflow390,route.route+' live render/layout check');}
 for(const row of rows){const cells=row.split('|').slice(1,-1).map(x=>x.trim());const route=cells[4].match(/`([^`]+)`/)?.[1];assert(route,'Route required in matrix row');const proof=evidence.routes.find(r=>r.route===route);assert(proof&&proof.clickable&&proof.fields>0&&!proof.errors,route+' has no nonempty clickable evidence');}
}
console.log('PASS R22: both owner fallbacks, unrestricted owner registry, backup mailbox/calendar and file identity, mirror-only To Do, explicit 403 grant card, data-only future-engineer switch, four team isolation boundaries, stale-feed policy and restore matrix');
diagnostics().catch(e=>{console.error(e);process.exitCode=1});
if(process.argv.includes('--browser'))browser().catch(e=>{console.error(e);process.exitCode=1});
async function diagnostics(){
 const auth=app.split('/* ---------------- auth ---------------- */')[1].split('/* ---------------- graph ---------------- */')[0];
 for(const failure of ['403','identity','none']){
  const calls=[],logs=[],email='engineering@omnimechusa.com';
  const c={URLSearchParams,SCOPES:[],DEMO:false,C:{clientId:'fixture',tenant:'fixture',paths:{boards:'Open Construction Projects/Claude outputs/boards'}},location:{origin:'https://example.invalid',pathname:'/omni-command-center/',search:''},store:{get:()=>null},$:()=>null,mem:{},esc:v=>String(v),console:{error:(...args)=>logs.push(args)},spJSON:async path=>{calls.push(path);if(failure==='403')throw Object.assign(new Error('Microsoft 365: 403 Access denied'),{status:403});return {email:failure==='identity'?'tcm@omnimechusa.com':email,role:'owner',finance:true,tabs:{},boardOf:'tcm@omnimechusa.com',mailbox:'tcm@omnimechusa.com',todoList:'Tom Current To Do'};},window:{msal:{PublicClientApplication:class{async initialize(){}async handleRedirectPromise(){return null}getActiveAccount(){return {username:email}}getAllAccounts(){return []}setActiveAccount(){}},InteractionRequiredAuthError:class extends Error{}}}};
  c.setTimeout=(fn,ms)=>setTimeout(fn,ms).unref();vm.createContext(c);for(const file of ['lib/teams21.js','lib/profiles18.js','lib/owner22.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c);vm.runInContext(auth,c);await vm.runInContext('initAuth()',c);
  assert.equal(calls[0],'Open Construction Projects/Claude outputs/boards/people/'+email+'.json');
  const detail=vm.runInContext('profileLoadFailure22',c);
  if(failure==='none'){assert.equal(detail,null);assert.equal(logs.length,0);}else{assert.equal(detail.username,email);assert.equal(logs.length,1);assert.equal(logs[0][1],email);assert(logs[0][3] instanceof Error||String(logs[0][3]).includes('Profile identity mismatch'));assert(vm.runInContext('profileDiagnostic22()',c).includes(failure==='403'?'403 Access denied':'Profile identity mismatch'));}
  assert(c.CCProfiles.owner(),'Owner must recover after either profile error');
 }
 console.log('PASS R22 profile diagnostics: signed-in engineering username, exact profile read, successful identity validation, visible/logged 403 and identity mismatch, owner recovery after both failures');
}
async function browser(){
 const {chromium}=require('playwright'),h=require('./parity-local.cjs');await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,b=await chromium.launch();
 try{
  for(const size of [{width:390,height:844},{width:430,height:932},{width:1440,height:900}]){
   const page=await b.newPage({viewport:size}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__localIO',r=>h.io('r22-test-'+size.width,r));await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
   await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCRestore22);
   const result=await page.evaluate(async()=>{
    const graph=MOCK.graph;MOCK.graph=(p,opt)=>graph(p.replace(/^\/users\/tcm(?:%40|@)omnimechusa.com/,'/me'),opt);DEMO=false;token=scopedToken=writeToken=async()=> 'adapter-only';
    const profiles=[];for(const email of CCTeams21.owners){CCProfiles.set(CCTeams21.ownerProfile(email),email);account={username:email};cur.tab='command';cur.sub.command='today';await render();paintNav();profiles.push({email,tabs:[...document.querySelectorAll('#tabs [data-tab]')].map(n=>n.dataset.tab),all:Object.entries(TABS).every(([tab])=>subsOf(tab).every(([key])=>CCProfiles.allowedTab(tab,key))),board:view.textContent.length>100&&!/Not set up yet/.test(view.textContent)});}
    const nav=document.querySelector('#tabs'),header=document.querySelector('#top'),logo=document.querySelector('.cc-brand-mark'),brand=document.querySelector('.brand'),refresh=document.querySelector('#refresh'),rect=n=>n.getBoundingClientRect().toJSON();
    return {profiles,direction:getComputedStyle(nav).flexDirection,nav:rect(nav),header:rect(header),logo:rect(logo),brand:rect(brand),refresh:rect(refresh),icons:nav.querySelectorAll('.main-icon21').length,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert(result.profiles.every(r=>r.all&&r.board));assert.deepEqual(result.profiles[0].tabs,result.profiles[1].tabs);assert.equal(result.icons,result.profiles[0].tabs.length);assert(!result.overflow);
   if(size.width>=900)assert.equal(result.direction,'column');else{assert(Math.abs((result.brand.y+result.brand.height/2)-(result.refresh.y+result.refresh.height/2))<8,'One-row header');assert(result.logo.y>=0);}
   // Emulate a nonzero safe area through the same inset variable used by the shell.
   await page.locator('#top').evaluate(n=>n.style.setProperty('--safe-top22','44px'));
   assert((await page.locator('.cc-brand-mark').boundingBox()).y>=44,'Full logo below simulated 44px safe-area inset');
   const backup=await page.evaluate(async()=>{
    DEMO=false;CCProfiles.set(CCTeams21.ownerProfile('engineering@omnimechusa.com'),'engineering@omnimechusa.com');account={username:CCProfiles.email};
    const oldFetch=fetch,oldToken=token;token=async()=> 'test';window.fetch=async()=>new Response(JSON.stringify({error:{message:'AccessDenied'}}),{status:403,headers:{'Content-Type':'application/json'}});
    let html='';try{await g('/me/mailFolders/inbox/messages');}catch(e){html=err(e);}finally{window.fetch=oldFetch;token=oldToken;}
    const requests=[],oldRpc=rpcOp;rpcOp=async(op,args)=>{requests.push({op,path:args.path,request:JSON.parse(args.content)});};
    try{await queueTodo22({action:'complete',listId:'list',taskId:'task',due:null});await queueTodo22({action:'update',listId:'list',taskId:'task',due:'2026-12-15T17:00:00'});await queueTodo22({action:'add',listId:'list',title:'Fixture',owner:'Tom',due:null});}finally{rpcOp=oldRpc;}
    return {grant:html.includes('mailbox-grant22')&&html.includes('Add-MailboxPermission'),requests};
   });assert(backup.grant);assert.equal(backup.requests.length,3);assert(backup.requests.every(r=>r.op==='write'&&r.path.startsWith('assistant/todo-actions/')));assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS R22 browser: both complete owner navs, icon+label every tab, 390/430 one-row header, 1440 sidebar, backup 403 grant card and queued To Do add/date/complete');
 }finally{await b.close();h.server.close();}
}
