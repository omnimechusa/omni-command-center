// Software acceptance: real policies/published operating items, synthetic Lucas
// identity, isolated writes. Zoom uses CSS viewport / device scale emulation.
process.env.CC_PARITY_OUTPUT=process.env.CC_PARITY_OUTPUT||'cc-fixes-1204/shots-24';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const errors=[],layouts=[],state=new Map(),folders=new Set(),writes=[];
 const syncfs=require('node:fs'),{execFileSync}=require('node:child_process');
 const isolated=syncfs.mkdtempSync(path.join(require('node:os').tmpdir(),'r26-operating-'));

 async function io(r){
  const rel=r.relative||'';
  if(r.op==='own-root')return {id:'own-root27'};
  if(r.op==='own-invite'){const b=typeof r.args.body==='string'?JSON.parse(r.args.body):r.args.body;assert.equal(b.sendInvitation,false);assert.deepEqual(b.roles,['read']);assert.equal(b.recipients[0].email,'tcm@omnimechusa.com');return {value:[]};}
  if(rel.startsWith('Apps/Omni Command Center/')){
   if(r.op==='write'){
    const b=typeof r.content==='string'?JSON.parse(r.content):r.content;
    if(b.folder){folders.add(rel+'/'+b.name);return {id:'own-folder27'};}
    state.set(rel,typeof r.content==='string'?r.content:JSON.stringify(r.content));
    if(rel.includes('/Requests/ops-requests/')){
     const target=path.join(isolated,'boards',b.actor,'ops-requests',b.id+'.json');syncfs.mkdirSync(path.dirname(target),{recursive:true});syncfs.writeFileSync(target,JSON.stringify(b));writes.push({actor:b.actor,transport:'own-drive request'});
     execFileSync('python',['-c','import sys;sys.path.insert(0,sys.argv[1]);import operating_requests26 as m;m.run(sys.argv[2])',path.resolve('tools/pc26'),isolated],{stdio:'pipe'});
     for(const area of ['construction','service']){const target=path.join(isolated,'boards',area,'todo-state.json');if(syncfs.existsSync(target))state.set('Open Construction Projects/Claude outputs/boards/'+area+'/todo-state.json',syncfs.readFileSync(target,'utf8'));}
    }return {id:'own-file27'};
   }
   if(r.op==='read'){if(state.has(rel))return state.get(rel);throw Error('404 own file not created');}
   if(r.op==='stat'){if(folders.has(rel)||state.has(rel))return {id:'own-request-folder27',eTag:'test'};throw Error('404 own folder not created');}
   if(r.op==='list')return [];
  }
  if(r.op==='write'&&['Apps','Apps/Omni Command Center'].includes(rel)){const b=typeof r.content==='string'?JSON.parse(r.content):r.content;folders.add(rel+'/'+b.name);return {id:'own-root27'};}

  if(r.op==='write'&&/\/boards\/(lucas|josh|jack|tim)\/ops-requests\/[-a-f0-9]+\.json$/.test(rel)){
   const relative=rel.slice(rel.indexOf('boards/')),file=path.join(isolated,relative);syncfs.mkdirSync(path.dirname(file),{recursive:true});syncfs.writeFileSync(file,r.content);
   execFileSync('python',['-c','import sys;sys.path.insert(0,sys.argv[1]);import operating_requests26 as m;m.run(sys.argv[2])',path.resolve('tools/pc26'),isolated],{stdio:'pipe'});
   for(const area of ['construction','service']){const target=path.join(isolated,'boards',area,'todo-state.json');if(syncfs.existsSync(target))state.set(rel.slice(0,rel.indexOf('boards/'))+'boards/'+area+'/todo-state.json',syncfs.readFileSync(target,'utf8'));}
   return {};
  }
  if(r.op==='write'&&rel.endsWith('/boards')){const b=JSON.parse(r.content);folders.add(rel+'/'+b.name);return {id:'isolated-folder'};}
  if(r.op==='write'&&/\/boards\/(lucas|josh|jack|tim)$/.test(rel)){const b=JSON.parse(r.content);if(b.folder){folders.add(rel+'/'+b.name);return {id:'isolated-own-folder'};}}
  if(/\/boards\/(construction|service)\/todo-state\.json$/.test(rel)){
   if(r.op==='write'){throw Error('Team browser must not PUT shared operating state');}
   if(!state.has(rel))throw Error('404 operating state not created');
   if(r.op==='stat')return {id:rel,eTag:'"isolated-'+writes.length+'"'};
   if(r.op==='read')return state.get(rel);
  }
  if(r.op==='stat'&&folders.has(rel))return {id:rel,folder:{}};
  if(r.op==='mail'||r.op==='calendar'||r.op==='todo')return {value:[]};
  return h.io('ops-sidebar24',r);
 }
 await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 async function open(person,width=1440,zoom=1){
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:Math.round(width/zoom),height:Math.round(1000/zoom)},deviceScaleFactor:zoom});page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCSidebar24&&window.CCOperatingTodo24);
  await configure(page,person);return page;
 }
 async function configure(page,person){await page.evaluate(async person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'synthetic-token';writeToken=token;scopedToken=token;CCProfiles.set(p,p.email);cur.tab='construction';cur.sub.construction='todo';await render();},person);}
 try{
  const page=await open('lucas');
  const item=await page.evaluate(()=>{const c=view.querySelector('[data-ops-todo-id24]');if(!c)throw Error('Published operating item missing');return {id:c.dataset.opsTodoId24,d:{...c.querySelector('[data-x="wdone"]').dataset}};});
  await page.evaluate(async d=>{await X.wdate({...d,next:'1'});await X.wassign({...d,p:'Josh'});},item.d);
  let saved=[...state.entries()].filter(([key])=>key.endsWith('/construction/todo-state.json')).map(([,v])=>JSON.parse(v))[0].docs[item.id];assert.equal(saved.actor,'lucas');assert.equal(saved.assignee,'Josh');assert(saved.due);
  await page.evaluate(async d=>{await X.wdone(d);},item.d);
  saved=[...state.entries()].filter(([key])=>key.endsWith('/construction/todo-state.json')).map(([,v])=>JSON.parse(v))[0].docs[item.id];assert.equal(saved.status,'done');assert.equal(saved.by,'lucas.barker@omnimechusa.com');
  assert.equal(await page.locator('.ops-open24 [data-ops-todo-id24="'+item.id+'"]').count(),0);
  await page.reload();await page.waitForFunction(()=>window.CCSidebar24);await configure(page,'lucas');
  assert.equal(await page.locator('.ops-open24 [data-ops-todo-id24="'+item.id+'"]').count(),0,'Done persists after reload');
  await page.screenshot({path:path.join(h.report,'software-addon4-lucas-done.png')});
  await page.evaluate(async id=>{cur.tab='service';const before=await wrapModel();if(!before.actions.some(a=>CCOpsTodo24.key(a)===id))throw Error('Construction completion leaked into Service operating state');await CCOperatingTodo24.save('service',id,{status:'done'});delete mem['opsTodo24.service'];const after=await wrapModel();if(after.actions.some(a=>CCOpsTodo24.key(a)===id))throw Error('Service completion not applied');},item.id);
  assert([...state.entries()].filter(([p])=>p.includes('/service/')).some(([,raw])=>JSON.parse(raw).docs[item.id]?.actor==='lucas'));
  // Explicit old source dates versus successful fetch timestamps.
  const header=await page.evaluate(()=>{const newer=Date.now()+1000;mem.proofOld24={t:newer-100,v:{asOf:'2020-01-01'}};mem.proofNew24={t:newer,v:{asOf:'2019-01-01'}};showRouteFreshness('proof',new Set(['proofOld24','proofNew24']));return {actual:document.querySelector('#freshness24').dataset.refreshedAt,expected:new Date(newer).toISOString()};});assert.equal(header.actual,header.expected);
  await page.close();
  for(const person of ['owner','lucas'])for(const width of [1280,1440,1700])for(const zoom of [1,1.25,1.5]){
   const p=await open(person,width,zoom);
   for(const collapsed of [false,true]){
    await p.evaluate(collapsed=>{CCSidebar24.set(collapsed);toast('Operating item saved. This message must stay within the content area.');},collapsed);
    const g=await p.evaluate(()=>{const r=n=>{const b=n.getBoundingClientRect();return {left:b.left,right:b.right,width:b.width}};return {cssWidth:innerWidth,nav:r(document.querySelector('#tabs')),view:r(view),top:r(document.querySelector('#top')),toast:r(document.querySelector('.toast24')),overflow:document.documentElement.scrollWidth>innerWidth,collapsed:CCSidebar24.collapsed};});
    assert.equal(g.overflow,false,JSON.stringify({person,width,zoom,collapsed,g}));
    if(g.cssWidth>=900){assert(g.view.left>=g.nav.right-.5,'content clears sidebar');assert(g.top.left>=g.nav.right-.5,'header clears sidebar');assert(g.toast.left>=g.nav.right,'toast clears sidebar');assert(Math.abs(g.nav.width-(collapsed?112:176))<1,'rail width');}
    assert(g.toast.left>=g.view.left);assert(g.toast.right<=g.view.right+.5);layouts.push({person,width,zoom,collapsed,...g});
    if(width===1700&&zoom===1.25&&!process.env.CC_R31_SCREEN_LIMIT31)await p.screenshot({path:path.join(h.report,'software-addon4-'+person+'-1700-125-'+(collapsed?'collapsed':'expanded')+'.png')});
   }
   await p.reload();await p.waitForFunction(()=>window.CCSidebar24);assert.equal(await p.evaluate(()=>CCSidebar24.collapsed),true,'device preference persisted');
   await p.evaluate(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')};try{CCSidebar24.set(false);}finally{Storage.prototype.setItem=old;}});
   await p.close();
  }
  assert.deepEqual(errors,[]);
  const proof={kind:'software acceptance, synthetic identity, own-drive requests (reader simulated) and the real Python shared-state projector in TEMP; zoom emulated, NOT native installed-app sign-in',doneReload:{actor:saved.actor,status:saved.status,persisted:true},dateAndAssignment:true,serviceStateContract:true,headerNewestFetch:true,storageFailureSurvived:true,layouts,errors};
  await fs.writeFile(path.join(h.report,'ops-sidebar24-software.json'),JSON.stringify(proof,null,2));
  console.log('PASS operating To Do: Lucas date/assignment/Done attributed and reload-persistent; Service state contract; newest fetch header. PASS '+layouts.length+' owner/Lucas sidebar layouts, 100/125/150% zoom, persisted rail and quota failure.');
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
