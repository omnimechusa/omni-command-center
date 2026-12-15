// Software acceptance of real team guards and shared files. Personal Graph rows
// are synthetic; this test does not claim a team member authenticated here.
process.env.CC_PARITY_OUTPUT=process.env.CC_PARITY_OUTPUT||'cc-fixes-1204/shots-24';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const errors=[],results=[],writes=[],folders=new Set(),personal=new Map();
 await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 async function io(request){
  const relative=request.relative||'';
  if(request.op==='write'&&relative.endsWith('/boards')){const body=typeof request.content==='string'?JSON.parse(request.content):request.content;if(body.folder){folders.add(relative+'/'+body.name);writes.push({folder:relative+'/'+body.name});return {id:'test-folder'};}}
  if(request.op==='write'&&/\/boards\/(lucas|josh|jack|tim)(?:\/[^/]+)*$/.test(relative)){let b;try{b=typeof request.content==='string'?JSON.parse(request.content):request.content;}catch{}if(b?.folder){folders.add(relative+'/'+b.name);writes.push({folder:relative+'/'+b.name});return {id:'test-nested-folder'};}}
  if(request.op==='stat'&&folders.has(relative))return {id:relative,folder:{},eTag:'"test"'};
  if(/\/boards\/(lucas|josh|jack|tim)\//.test(relative)){
   if(request.op==='write'){personal.set(relative,request.content);writes.push({file:relative});return {};}
   if(request.op==='read'){if(personal.has(relative))return personal.get(relative);throw Error('404 personal file not yet created');}
   if(request.op==='stat'){if(personal.has(relative))return {id:relative,eTag:'"test"'};throw Error('404 personal file not yet created');}
  }
  if(request.op==='mail'){
   const p=request.args.p;
   if(/\/mailFolders(?:\?|$)/.test(p))return {value:[{id:'inbox',displayName:'Inbox',childFolderCount:0},{id:'projects',displayName:'Projects',childFolderCount:1}]};
   if(p.includes('/childFolders'))return {value:[{id:'subfolder',displayName:'Own jobs',childFolderCount:0}]};
   if(p.includes('/sentitems/'))return {value:[]};
   const row={id:'own-message',internetMessageId:'<team-test@example.test>',conversationId:'own-thread',subject:'Own mailbox acceptance fixture',from:{emailAddress:{name:'Test sender',address:'sender@example.test'}},receivedDateTime:'2026-12-15T04:00:00Z',body:{contentType:'HTML',content:'<p>Own mailbox fixture body</p>'},parentFolderId:'inbox',webLink:'https://outlook.office.com/mail/'};
   if(p.includes('/messages/'))return row;
   return {value:[row]};
  }
  if(request.op==='todo')return {value:request.args.p.includes('/tasks')?[{id:'own-task',title:'Own To Do fixture',status:'notStarted',dueDateTime:{dateTime:'2026-12-14T17:00:00'}}]:[{id:'default-list',displayName:'Tasks',wellknownListName:'defaultList'},{id:'chosen-list',displayName:'Another own list'}]};
  if(request.op==='calendar')return {value:[{id:'own-event',subject:'Own calendar fixture',start:{dateTime:'2026-12-14T09:00:00'},webLink:'https://outlook.office.com/calendar/'}]};
  return h.io('team24',request);
 }
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}});page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCTeamConfigure24);
  for(const person of ['lucas','josh','jack','tim']){
   await page.evaluate(person=>{DEMO=false;const p=CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-fixture';writeToken=token;scopedToken=token;CCProfiles.set(p,p.email);cur.tab='command';cur.sub.command='email';},person);
   for(const [tab,s] of [['command','email'],['construction','field'],['tools','pipe'],['command','calendar'],['command','today'],['construction','week'],['construction','kpis'],['service','jobs'],['hr','uniforms'],['command','todo']]){
    await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();},{tab,s});await page.waitForTimeout(['kpis','jobs'].includes(s)?1800:500);
    const state=await page.evaluate(()=>({tab:cur.tab,sub:sub(),text:view.innerText.length,denied:[view.textContent,...[...view.querySelectorAll('*')].map(n=>n.shadowRoot?.textContent||'')].some(t=>t.includes('does not permit')),tabs:[...document.querySelectorAll('#tabs [data-tab]')].map(n=>n.dataset.tab),scoring:[...view.querySelectorAll('*')].some(n=>n.shadowRoot&&/Field Bonus Pool|Score by tech|Points on This Job|Request exception/.test(n.shadowRoot.querySelector('.pg-body')?.innerText||'')),bonus:document.querySelector('#tabs [data-tab="bonus"]')!==null,overflow:document.documentElement.scrollWidth>innerWidth,replyBoxes:view.querySelectorAll('[data-rqt]').length,nativeInputs:[...view.querySelectorAll('*')].reduce((sum,n)=>sum+(n.shadowRoot?.querySelectorAll('.tool-body input,.tool-body select').length||0),0),native:[...view.querySelectorAll('*')].some(n=>n.shadowRoot?.textContent?.includes('Pipe')),questions:[...document.querySelectorAll('#tabs .n,#sub .n')].some(n=>n.textContent.includes('?'))}));
    assert.equal(state.scoring,false,person+' scoring content');assert.equal(state.bonus,false,person);assert.equal(state.denied,false,person+' '+tab+'/'+s);assert.equal(state.overflow,false,person+' '+tab+'/'+s);assert(state.text>0);assert.equal(state.questions,false);
    if(tab==='tools')assert(state.nativeInputs>0,person+' actual native form');
    if(tab==='command'&&s==='email')assert(state.replyBoxes>0,person+' reply queue');
    const expected=['command','construction','service','permits','finance','tools','hr',...(person==='lucas'?['sales','marketing']:[])].sort();assert.deepEqual([...new Set(state.tabs)].sort(),expected);
    results.push({person,route:tab+'/'+s,...state});
    if(person==='lucas')await page.screenshot({path:path.join(h.report,'software-team-lucas-'+tab+'-'+s+'.png')});
   }
   await page.selectOption('#team-todo-list24','chosen-list');await page.waitForTimeout(200);
   const chosen=await page.evaluate(async()=>{delete mem['db.cc.settings'];return (await mainList())?.id;});assert.equal(chosen,'chosen-list',person+' persisted choice');
  }
  assert.deepEqual(errors,[]);assert.equal(writes.filter(w=>w.folder&&/\/boards\/(lucas|josh|jack|tim)$/.test(w.folder)).length,4);assert.equal(writes.filter(w=>w.file?.endsWith('/settings.json')).length,4);
  await fs.writeFile(path.join(h.report,'team24-software.json'),JSON.stringify({kind:'software test; synthetic own Microsoft data, real shared files, NOT real sign-in',results,errors,writes},null,2));
  console.log('PASS team browser: '+results.length+' views across four actual policy profiles, exact navigation, own reply queue, field reports, native tool, persisted list choice and first-write folders; no errors/overflow.');
 }finally{await browser.close();h.server.close();}
})().catch(error=>{console.error(error);h.server.close();process.exitCode=1;});
