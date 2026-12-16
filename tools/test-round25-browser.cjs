// R25: live synced shared data, synthetic personal Graph data; no team-token claim.
process.env.CC_PARITY_OUTPUT=process.env.CC_PARITY_OUTPUT||'cc-fixes-1204/shots-25';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const errors=[],results=[],navigation=[],inventory=[],writes=[],folders=new Set(),personal=new Map();
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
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
  if(request.op==='calendar')return {value:[{id:'own-event',subject:'Own calendar fixture',start:{dateTime:'2026-12-14T09:00:00'},end:{dateTime:'2026-12-14T10:00:00'},webLink:'https://outlook.office.com/calendar/'}]};
  return h.io('team24',request);
 }
 async function open(width){const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:width===390?844:900}});page.on('console',m=>{if(m.text().startsWith('DENIED_REQUEST25'))console.log(m.text());});page.on('pageerror',e=>{errors.push({message:e.message,stack:e.stack});console.log('PAGE ERROR',e.stack);});await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCTeamRoutes25);await page.evaluate(()=>{const check=CCProfiles.assertRead;CCProfiles.assertRead=function(p,o){try{return check(p,o);}catch(e){console.log('DENIED_REQUEST25 '+JSON.stringify({path:p,method:o?.method||'GET',tab:cur.tab,sub:sub(),account:CCProfiles.email}));throw e;}};});return page;}
 async function seat(page,person){await page.evaluate(person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-fixture';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);},person);}
 async function route(page,tab,s,person,width){
  await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();},{tab,s});await page.waitForTimeout(150);
  if(['tools','permits'].includes(tab))await page.waitForFunction(()=>{const n=document.querySelector('#toolstat');return !n||!/Loading/i.test(n.textContent);},null,{timeout:15000});
  if(tab==='bonus'||s==='review'||s==='kpis')await page.waitForTimeout(1600);
  if(person==='owner'&&(tab==='bonus'||s==='review')){await page.waitForFunction(()=>window.__BOARD__?.jobs?.length>0&&CCV.live('jobboard')?.root?.querySelectorAll('tbody tr').length>0,null,{timeout:15000});}
  // Expand published records for evidence; this does not alter product defaults.
  if(['agreements','materials','metrics','quotes','kpis'].includes(s))await page.evaluate(()=>{const d=view.querySelector('details');if(d)d.open=true;});
  const state=await page.evaluate(()=>{const shadow=[...view.querySelectorAll('#native-tool,[data-ccview]')].map(n=>n.shadowRoot?.querySelector('.tool-body,.pg-body')?.textContent||n.shadowRoot?.textContent||'').join('\n');return {tab:cur.tab,sub:sub(),length:view.textContent.length,denied:/does not permit/.test(view.textContent+shadow),writerPlaceholder:/unavailable until the shared writer publishes/i.test(view.textContent+shadow),error:view.querySelector('.actionable-error24')?.textContent||null,toolError:document.querySelector('#toolstat')?.textContent||'',overflow:document.documentElement.scrollWidth>innerWidth,cards:view.querySelectorAll('.card').length,nativeText:shadow.length};});
  assert(!state.denied,person+' '+tab+'/'+s+' permission');assert(!state.error,person+' '+tab+'/'+s+' '+state.error);assert(!state.overflow,person+' '+tab+'/'+s+' overflow');assert(!state.writerPlaceholder);assert(state.length+state.nativeText>0,person+' '+tab+'/'+s+' empty');
  results.push({person,width,route:tab+'/'+s,...state});await page.screenshot({path:path.join(h.report,'r25-'+person+'-'+width+'-'+tab+'-'+s+'.png')});return state;
 }
 try{
  const page=await open(1440);
  for(const person of ['lucas','josh','jack','tim']){
   await seat(page,person);await route(page,'command','today',person,1440);
   const audit=await page.evaluate(async()=>{
    const nav=[...document.querySelectorAll('#tabs [data-tab]')].map(n=>n.dataset.tab),profile=CCProfiles.profile,seen=[];
    for(const tab of nav){cur.tab=tab;cur.sub[tab]=subsOf(tab)[0]?.[0]||'';paintNav();const subs=[...document.querySelectorAll('#sub [data-s]')].map(n=>n.dataset.s);for(const s of subs)if(!CCTeamRoutes25.allowed(tab,s))throw Error('Visible ungranted route '+tab+'/'+s);seen.push({tab,subs});}
    cur.tab='command';cur.sub.command='today';await render();
    if(/Work chats|Parking lot|Ideas|Feeds|Seats|Systems/.test(view.textContent))throw Error('Owner Today box leaked');
    const boxes=[...view.querySelectorAll('.dashboard-box24')].map(n=>({title:n.querySelector('summary')?.textContent,routes:[...n.querySelectorAll('[data-x="go"]')].map(b=>[b.dataset.tab,b.dataset.s])}));
    for(const box of boxes)for(const [tab,s] of box.routes)if(!CCTeamRoutes25.allowed(tab,s))throw Error('Ungrant Today destination');
    if(JSON.stringify(subsOf('command').map(([k])=>k))!==JSON.stringify(['today','email','todo','calendar']))throw Error('Command trim changed');
    return {nav,profileTabs:Object.keys(profile.tabs),seen,boxes};
   });assert.deepEqual([...audit.nav].sort(),audit.profileTabs.sort());navigation.push({person,...audit});
   for(const [tab,s] of [['bonus','construction'],['ideas','parking'],['admin','feeds'],['command','work'],['command','parking'],['command','systems'],['command','seats'],['command','feeds'],['wrap','myweek']]){
    const dest=await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();return {tab:cur.tab,s:sub()};},{tab,s});assert.equal(dest.tab,'command');assert.equal(dest.s,'today');
   }
   for(const area of ['construction','service']){const dest=await page.evaluate(async area=>{cur.tab=area;cur.sub[area]='review';await render();return cur.tab;},area);assert.equal(dest,area,'v58 stale sub-tab fix preserved');}
  }
  await seat(page,'lucas');
  for(const [tab,s] of [['command','email'],['command','todo'],['construction','field'],['service','agreements'],['service','materials'],['service','metrics'],['construction','kpis'],['service','quotes'],['permits','portals']]){
   const state=await route(page,tab,s,'lucas',1440);
   if(tab==='command'&&s==='todo')assert.equal(await page.locator('#team-todo-list24 option:checked').textContent(),'Tasks');
   if(tab==='service'&&['agreements','materials','metrics','quotes'].includes(s)||s==='kpis')assert(state.cards>0||state.nativeText>0,'Actual operating records '+s);
   if(tab==='permits'){await page.evaluate(()=>{for(const d of view.querySelectorAll('details'))d.open=true;});await page.waitForTimeout(250);assert.equal(await page.locator('#toolstat').textContent(),'');assert(await page.locator('#native-tool').evaluate(n=>!!n.shadowRoot?.querySelector('.tool-body')));await page.locator('#native-tool').scrollIntoViewIfNeeded();await page.evaluate(()=>window.scrollBy(0,-130));await page.screenshot({path:path.join(h.report,'r25-lucas-1440-permits-records-open.png')});}
  }
  const tools=await page.evaluate(()=>DYN.tools().map(([id])=>id));
  for(const person of ['lucas','josh','jack','tim']){
   await seat(page,person);
   for(const id of tools){const state=await route(page,'tools',id,person,1440);assert(!state.toolError,'Tool '+person+'/'+id+': '+state.toolError);if(id==='dash')assert(state.cards>0,'Dashboard links render');else if(id==='heatwise')assert.equal(state.nativeText,0,'HeatWise is external');else assert(state.nativeText>0,'Actual inline tool '+person+'/'+id);inventory.push({person,id,registered:true,native:state.nativeText>0,external:id==='heatwise',actualRoute:state.tab+'/'+state.sub,status:'PASS shared-source software render'});}
  }
  const catalog=JSON.parse(await fs.readFile(path.join(h.app,'boards/cc/tools/catalog.json'),'utf8'));
  for(const t of catalog)if(!tools.includes(t.id))inventory.push({id:t.id,registered:false,status:'NOT AVAILABLE: retired by R21; no native tool sources in current publish',page:t.page});
  await page.close();
  for(const width of [1440,390]){
   const p=await open(width);await seat(p,'owner');
   for(const [tab,s] of [['command','today'],['bonus','construction'],['bonus','service'],['construction','review'],['service','review']]){
    const state=await route(p,tab,s,'owner',width);assert(!await p.evaluate(()=>[...view.querySelectorAll('*')].some(n=>n.shadowRoot&&/not_found|Couldn't load the Job Board/.test(n.shadowRoot.textContent))));
   }
   await seat(p,'lucas');for(const [tab,s] of [['command','today'],['command','email'],['command','todo'],['construction','field'],['service','agreements'],['service','materials'],['service','metrics'],['construction','kpis'],['service','quotes'],['permits','portals']]){await route(p,tab,s,'lucas',width);if(tab==='permits'){await p.evaluate(()=>{for(const d of view.querySelectorAll('details'))d.open=true;});await p.locator('#native-tool').scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,-130));await p.screenshot({path:path.join(h.report,'r25-lucas-'+width+'-permits-records-open.png')});}}
   await p.close();
  }
  const result={kind:'Real synced operating sources; personal Microsoft rows and account are synthetic. NOT live team-token acceptance.',navigation,inventory,results,errors};await fs.writeFile(path.join(h.report,'browser25-software.json'),JSON.stringify(result,null,2));assert.deepEqual(errors,[]);console.log('PASS '+results.length+' owner/team render cases, '+navigation.length+' complete team route/Today walks, '+tools.length+' active Tool routes and all 13 catalog entries inventoried; no denied data or overflow.');
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
