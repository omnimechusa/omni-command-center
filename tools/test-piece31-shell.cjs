process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-31';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const co=path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'),mail=JSON.parse(await fs.readFile(path.join(co,'cc-fixes-1204/shots-27/mail-owner-get26.json'),'utf8')),snapshot=JSON.parse(await fs.readFile(path.join(co,'assistant/todo-snapshot.json'),'utf8'));
 const personal=new Map(),sharedMeta=new Map(),proofs=new Map(),folders=new Set(),errors=[],checks=[],actors=new WeakMap();
 const lists=(Array.isArray(snapshot.lists)?snapshot.lists:Object.values(snapshot.lists||{})).map((l,i)=>({...l,id:l.id||l.list?.id||'list-'+i,displayName:l.displayName||l.name||l.list?.displayName,tasks:l.tasks?.value||l.tasks||l.items||[]}));
 async function io(r){
  const rel=r.relative||'';
  if(r.op==='read'&&proofs.has(rel))return proofs.get(rel);
  if(rel.endsWith('/boards/cc/action-results31.json')){
   if(r.op==='stat'&&sharedMeta.has(rel))return sharedMeta.get(rel);
   if(r.op==='write'){const result=await h.io('piece31-shell',r);sharedMeta.set(rel,{id:'result-owner',eTag:'receipt-'+Date.now()});return result;}
  }
  if(r.op==='own-root')return {id:'own-root'};
  if(r.op==='own-invite')return {value:[{id:'own-reader'}]};
  if(rel.startsWith('Apps/Omni Command Center')){
   if(r.op==='write'){let body;try{body=JSON.parse(r.content);}catch{body={};}if(body.folder){folders.add(rel+'/'+body.name);return {id:rel+'/'+body.name};}personal.set(rel,r.content);return {id:rel,eTag:'etag-'+personal.size};}
   if(r.op==='read'){if(personal.has(rel))return personal.get(rel);throw Error('404 own result file missing');}
   if(r.op==='stat'){if(personal.has(rel)||folders.has(rel)||rel==='Apps/Omni Command Center')return {id:rel,eTag:'etag-'+personal.size};throw Error('404 own metadata missing');}
   if(r.op==='list')return [];
  }
  if(r.op==='write'&&rel==='Apps'){folders.add(rel);return {id:rel};}
  if(r.op==='calendar')return mail.calendar||{value:[]};
  if(r.op==='todo'){const m=(r.args.p||'').match(/\/lists\/([^/?]+)\/tasks/);return {value:m?(lists.find(l=>l.id===m[1])?.tasks||[]):lists};}
  if(r.op==='mail'){
   const p=r.args.p||'';if(/\/mailFolders(?:\?|$)/.test(p))return {value:[{id:'inbox',displayName:'Inbox'},{id:'drafts',displayName:'Drafts'}]};
   if(p.includes('/childFolders'))return {value:[]};
   if(p.includes('sentitems'))return {value:[]};
   const all=p.includes('/drafts/')?mail.drafts||[]:mail.inbox||[],id=p.match(/\/messages\/([^/?]+)/)?.[1];return id?all.find(m=>m.id===id)||{}:{value:all};
  }
  return h.io('piece31-shell',r);
 }
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 try{
  for(const person of ['owner','lucas']){
   const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,serviceWorkers:'block'});page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR '+e.message);});await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCResults31&&window.CCShell31);
   await page.evaluate(async person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-only';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);cur.tab='command';cur.sub.command='today';await render();},person);
   await page.waitForSelector('#action-results31');assert.equal(await page.locator('#tabs [data-tab]').last().getAttribute('data-tab'),'tools');
   const tools=await page.evaluate(()=>DYN.tools().map(x=>x[0]));assert(!tools.some(k=>['dash','dashboards','permits'].includes(k)),'duplicate dashboard and permit tool tabs removed');
   const homes=await page.evaluate(()=>[['construction','kpis'],['service','jobs'],['permits','permits'],['finance','score'],['finance','paymix'],['finance','cash'],['finance','ar'],['finance','pl'],['sales','due'],['marketing','content']].filter(([tab,key])=>CCProfiles.allowedTab(tab,key)).map(([tab,key])=>({tab,key,registered:subsOf(tab).some(r=>r[0]===key),renderer:typeof V[tab+'_'+key]==='function'})));assert(homes.every(h=>h.registered&&h.renderer),'every current dashboard launch card retains its live home');
   const tabs=await page.evaluate(()=>Object.fromEntries(['construction','service'].map(area=>[area,subsOf(area).map(x=>x[0])])));for(const area of ['construction','service']){assert.equal(tabs[area][0],'act');assert.equal(tabs[area][1],area==='construction'?'week':'dispatch');}
   await page.evaluate(()=>{X.resultTest31=async()=>{await gw(CCTeamDrive27.path('test-write31')+'/content',{method:'PUT',body:{saved:true}},['Files.ReadWrite'],'Test write');};CCResults31.remember({id:'known-unfinished',actor:CCProfiles.email,board:CCActionResults31.key(CCProfiles.profile,CCProfiles.email),title:'A worker request',at:new Date().toISOString(),route:{tab:'command',sub:'today'},status:'waiting',message:'Waiting for worker confirmation.'});});
   await page.evaluate(async()=>{await render();const b=document.createElement('button');b.dataset.x='resultTest31';b.textContent='Save test setting';view.append(b);});
   await page.locator('[data-x="resultTest31"]').click();await page.waitForFunction(()=>[...CCResults31.records.values()].some(r=>r.title==='Save test setting'&&r.status==='done'));
   await page.evaluate(()=>CCResults31.flush());assert(await page.locator('.done-results31').innerText().then(t=>t.includes('Save test setting')));assert(await page.locator('.unfinished-results31').innerText().then(t=>t.includes('A worker request')));
   await page.reload();await page.waitForFunction(()=>window.CCResults31);await page.evaluate(async person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-only';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);cur.tab='command';cur.sub.command='today';await render();},person);
   assert(await page.locator('.done-results31').innerText().then(t=>t.includes('Save test setting')),'cloud result survives reload');
   const identity=await page.evaluate(()=>({email:CCProfiles.email,person:CCProfiles.profile.dataRoot,board:CCActionResults31.key(CCProfiles.profile,CCProfiles.email)})),job='r31-proof-'+person;
   await page.evaluate(({identity,job})=>CCResults31.remember({id:'queued-proof',actor:identity.email,board:identity.board,title:'Receipt completion proof',at:new Date().toISOString(),route:{tab:'command',sub:'today'},status:'waiting',jobId:job,message:'Waiting for real source confirmation.'}),{identity,job});
   const receiptPath=person==='owner'?'Open Construction Projects/Claude outputs/dispatch/done/'+job+'.json':'Open Construction Projects/Claude outputs/boards/operations/results31/'+identity.person+'.json';
   proofs.set(receiptPath,JSON.stringify(person==='owner'?{id:job,status:'done',summary:'Software worker receipt'}:{docs:{[job]:{id:job,by:identity.email,status:'applied',complete:true}}}));
   await page.evaluate(()=>CCResults31.poll());assert.equal(await page.evaluate(()=>CCResults31.records.get('queued-proof').status),'done','worker source clears result without a user click');
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:900});await page.evaluate(()=>{CCSidebar24.set(false);window.scrollTo(0,0);});await page.waitForTimeout(100);
    if(width===390){
     await page.evaluate(async()=>{X.touchResult31=async()=>{await gw(CCTeamDrive27.path('touch-setting31')+'/content',{method:'PUT',body:{saved:true}},['Files.ReadWrite'],'Touch save');};await render();const b=document.createElement('button');b.dataset.x='touchResult31';b.textContent='Save touch test';view.prepend(b);window.scrollTo(0,0);});
     const b=await page.locator('[data-x="touchResult31"]').boundingBox();assert(b&&b.y>0&&b.y+b.height<844-70,'touch target clears header and bottom bar');await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.waitForFunction(()=>[...CCResults31.records.values()].some(r=>r.handler==='touchResult31'&&r.status==='done'));await page.locator('[data-x="touchResult31"]').evaluate(n=>n.remove());
    }
    const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,toolsLast:[...document.querySelectorAll('#tabs [data-tab]')].at(-1)?.dataset.tab,visibleDone:!!document.querySelector('.done-results31'),viewLeft:view.getBoundingClientRect().left,navRight:document.querySelector('#tabs').getBoundingClientRect().right}));assert.equal(state.overflow,false,person+' '+width+' overflow');if(width>=900)assert(state.viewLeft>=state.navRight-.5);checks.push({person,width,...state});
    if(person==='owner')await page.screenshot({path:path.join(h.report,'piece1-needs-you-'+width+'.png'),timeout:15000});
   }
   if(person==='owner'){
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(async()=>{cur.tab='construction';cur.sub.construction='spend';await render();});
    const action=page.locator('[data-x="spendAction"][data-action="ok"]').first();await action.waitFor({timeout:10000});await action.click();
    await page.waitForFunction(()=>[...CCResults31.records.values()].some(r=>r.handler==='spendAction'&&r.status==='done'));
    const receipt=await page.evaluate(()=>[...CCResults31.records.values()].find(r=>r.handler==='spendAction'&&r.status==='done'));assert(receipt.source?.keys?.length,'real Spend writer records a precise source for manual completion detection');
    checks.push({person,legacySpendAction:'acknowledged by actual legacy writer; writes isolated to test overlay',status:receipt.status});
   }
   await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>CCSidebar24.set(true));const labels=await page.locator('#tabs [data-main-label]').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).display!=='none'));assert(labels,'compact sidebar retains text labels');await page.close();
  }
  assert.deepEqual(errors,[]);await fs.writeFile(path.join(h.report,'piece1-shell-software.json'),JSON.stringify({kind:'software tests with real shared synced files and recorded owner read exports; no live sign-in claim',checks,errors},null,2));console.log('PASS Piece1 owner/team results, tab order, privacy, compact labels and four responsive layouts; one owner screenshot pair.');
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
