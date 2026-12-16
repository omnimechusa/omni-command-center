// R26: real synced shared sources, synthetic personal Graph data; no live-token claim.
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-27';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const ownerMail=JSON.parse(await fs.readFile(path.join(h.report,'mail-owner-get26.json'),'utf8')),snapshot=JSON.parse(await fs.readFile(path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/assistant/todo-snapshot.json'),'utf8')),actors=new WeakMap();
 const ownerLists=(Array.isArray(snapshot.lists)?snapshot.lists:Object.values(snapshot.lists||{})).map((l,i)=>({...l,id:l.id||l.list?.id||'snapshot-'+i,displayName:l.displayName||l.name||l.list?.displayName,tasks:l.tasks?.value||l.tasks||l.items||[]}));
 const errors=[],results=[],navigation=[],inventory=[],writes=[],folders=new Set(),personal=new Map();
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 async function io(request){
  const relative=request.relative||'';
  if(request.op==='own-root')return {id:'own-Apps'};
  if(request.op==='own-invite'){const b=typeof request.args.body==='string'?JSON.parse(request.args.body):request.args.body;assert.deepEqual(b,{recipients:[{email:'tcm@omnimechusa.com'}],roles:['read'],requireSignIn:true,sendInvitation:false});writes.push({kind:'own-requests-share',notification:false});return {value:[{id:'test-reader'}]};}

  if(relative.startsWith('Apps/Omni Command Center/')){if(request.op==='write'){const body=typeof request.content==='string'?(()=>{try{return JSON.parse(request.content)}catch{return null}})():request.content;if(body?.folder){folders.add(relative+'/'+body.name);return {id:'own-'+relative+'/'+body.name};}personal.set(relative,request.content);return {id:relative};}if(request.op==='read'){if(personal.has(relative))return personal.get(relative);throw Object.assign(Error('404 own app file not created'),{status:404});}if(request.op==='stat'){if(folders.has(relative)||personal.has(relative))return {id:'ownrequests27',eTag:'test'};throw Object.assign(Error('404 own app file not created'),{status:404});}if(request.op==='list')return [];}
  if(request.op==='write'&&['Apps','Apps/Omni Command Center'].includes(relative)){const body=typeof request.content==='string'?JSON.parse(request.content):request.content;folders.add(relative+'/'+body.name);return {id:relative+'/'+body.name};}
  if(request.person26==='owner'&&['mail','calendar','todo'].includes(request.op)){
   const p=decodeURIComponent(request.args.p||''),u=new URL('https://graph.test'+p);
   if(request.args.method&&request.args.method!=='GET')throw Error('Owner proof is GET only');
   if(request.op==='calendar')return {value:ownerMail.calendar};
   if(request.op==='todo'){const id=p.match(/\/lists\/([^/?]+)\/tasks/)?.[1];return {value:id?(ownerLists.find(l=>l.id===id)?.tasks||[]):ownerLists};}
   if(u.searchParams.get('$count')==='true'){const date=u.searchParams.get('$filter')?.match(/receivedDateTime ge (\d{4}-\d{2}-\d{2})/)?.[1];if(!Number.isInteger(ownerMail.dayCounts?.[date]))throw Error('No verified day count in owner GET export');return {value:[],'@odata.count':ownerMail.dayCounts[date]};}
   if(/\/mailFolders(?:\?|$)/.test(p))return {value:ownerMail.folders};
   if(p.includes('/childFolders')){const parent=decodeURIComponent(p.match(/\/mailFolders\/([^/]+)\/childFolders/)?.[1]||'');return {value:(ownerMail.folderIndex||[]).filter(row=>row.parentFolderId===parent)};}
   const history=u.searchParams.get('$filter')?.match(/conversationId eq '([^']+)'/);if(history)return {value:ownerMail.history[history[1]]||[]};
   const rows=p.toLowerCase().includes('/drafts/')?ownerMail.drafts:ownerMail.inbox;
   const id=p.match(/\/messages\/([^/?]+)/)?.[1];if(id)return rows.find(m=>m.id===id)||{};
   const offset=Number(u.searchParams.get('$skip')||0),limit=Number(u.searchParams.get('$top')||100);return {value:rows.slice(offset,offset+limit),...(offset+limit<rows.length?{'@odata.nextLink':'https://graph.microsoft.com/v1.0'+u.pathname+'?$skip='+(offset+limit)+'&$top='+limit}:{})};
  }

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
 async function open(width){const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:width===390?844:900}});page.on('console',m=>{if(m.text().startsWith('DENIED_REQUEST25'))console.log(m.text());});page.on('pageerror',e=>{errors.push({message:e.message,stack:e.stack});console.log('PAGE ERROR',e.stack);});await page.exposeFunction('__localIO',r=>io({...r,person26:actors.get(page)||'owner'}));await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCTeamRoutes25);await page.evaluate(()=>{const check=CCProfiles.assertRead;CCProfiles.assertRead=function(p,o){try{return check(p,o);}catch(e){console.log('DENIED_REQUEST25 '+JSON.stringify({path:p,method:o?.method||'GET',tab:cur.tab,sub:sub(),account:CCProfiles.email}));throw e;}};});return page;}
 async function seat(page,person){actors.set(page,person);await page.evaluate(person=>{DEMO=false;const p=person==='owner'?CCTeams21.ownerProfile('tcm@omnimechusa.com'):CCTeams21.profile(person);account={username:p.email};token=async()=> 'software-fixture';scopedToken=token;writeToken=token;CCProfiles.set(p,p.email);},person);}
 async function route(page,tab,s,person,width){
  await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();},{tab,s});
  await page.waitForTimeout(['tools','bonus'].includes(tab)||['review','kpis','field','visits','reports','maintenance'].includes(s)?800:150);
  if(tab==='tools')await page.waitForFunction(()=>{const host=document.querySelector('#native-tool');return host?host.dataset.nativeReady27==='1'||!!document.querySelector('#toolstat')?.textContent:!document.querySelector('#toolstat')||!/Loading/i.test(document.querySelector('#toolstat').textContent);},null,{timeout:10000});
  await page.evaluate(()=>window.scrollTo(0,0));
  if(tab==='marketing'&&['act','content'].includes(s))await page.waitForTimeout(250);
  if(tab==='marketing'&&['act','content'].includes(s))await page.waitForFunction(()=>[...view.querySelectorAll('img[data-ph]')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&r.top<innerHeight&&r.bottom>0;}).every(n=>(n.src&&n.complete&&n.naturalWidth>0)||/Couldn.t load|No SharePoint file/.test(n.alt)),null,{timeout:10000});
  const state=await page.evaluate(()=>({tab:cur.tab,sub:sub(),text:view.innerText.length+[...view.querySelectorAll('*')].reduce((n,e)=>n+(e.shadowRoot?.textContent?.length||0),0),overflow:document.documentElement.scrollWidth>innerWidth+1,closed:[...view.querySelectorAll('details.r24-list,details.list18')].filter(n=>!n.open&&!CCLayout21.secondary(n.dataset.fold24||n.dataset.list18||'')).map(n=>n.querySelector('summary')?.textContent),errors:[...view.querySelectorAll('.actionable-error24')].map(n=>n.querySelector('.t')?.textContent),unknown:[...document.querySelectorAll('#tabs .n,#sub .n')].some(n=>n.textContent.includes('?')),panel:!!view.querySelector('.chat-side26'),toolError:document.querySelector('#toolstat')?.textContent||'',denied:[...view.querySelectorAll('*')].some(n=>/does not permit/.test(n.shadowRoot?.textContent||''))}));
  const extra=await page.evaluate(()=>{const roots=[view,...[...view.querySelectorAll('*')].map(n=>n.shadowRoot).filter(Boolean)],short=[],wide=[],broken=[],buttons=[];for(const root of roots){for(const cell of root.querySelectorAll('td')){const r=cell.getBoundingClientRect(),text=cell.textContent.trim();if(!r.width||!r.height||!text||text.length>=25||cell.querySelector('button,input,select,textarea,details,table'))continue;const style=getComputedStyle(cell),line=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.2;const tops=new Set(),walk=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);while(walk.nextNode()){if(!walk.currentNode.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(walk.currentNode);for(const rect of range.getClientRects())if(rect.width&&rect.height)tops.add(Math.round(rect.top/2)*2);}if(tops.size>3)short.push({text,lines:tops.size,height:r.height,line});}for(const table of root.querySelectorAll('table'))if(innerWidth<600&&table.getBoundingClientRect().width&&table.querySelectorAll('thead th').length>3&&!table.matches('.dispatch-matrix21')&&!table.classList.contains('stack-table27'))wide.push(table.className);for(const img of root.querySelectorAll('img[data-ph],img[data-field-thumb],img[data-photo27]'))if(img.getBoundingClientRect().width&&img.getBoundingClientRect().top<innerHeight&&img.getBoundingClientRect().bottom>0&&((img.src&&img.complete&&!img.naturalWidth)||/Couldn.t load|No SharePoint file/.test(img.alt)))broken.push(img.getAttribute('data-path')||img.src.slice(0,100));for(const b of root.querySelectorAll('button[data-x]'))buttons.push({handler:b.dataset.x,label:b.textContent.trim().slice(0,90),action:b.dataset.action||b.dataset.act||'',visible:!!b.getBoundingClientRect().width});}return {short,wide,broken,buttons,badges:[...document.querySelectorAll('#sub [data-s]')].map(n=>({key:n.dataset.s,count:Number(n.querySelector('.n')?.textContent||0)}))};});inventory.push({person,width,route:tab+'/'+s,...extra});if(extra.short.length||extra.broken.length)console.log('READABILITY '+JSON.stringify({person,width,route:tab+'/'+s,short:extra.short.slice(0,3),shortCount:extra.short.length,broken:extra.broken.slice(0,3)}));
  if(process.env.CC_R27_DEBUG_NATIVE&&tab==='marketing')console.log('PHOTO_DEBUG '+JSON.stringify(await page.evaluate(()=>({failures:CCRequestFailures23.slice(-10),images:[...view.querySelectorAll('img[data-ph]')].map(n=>({key:n.dataset.ph,src:n.src.slice(0,40),alt:n.alt})),trace:PH.trace&&Object.entries(PH.trace.files).slice(0,1).map(([k,v])=>({k,path:phSrcPath(v)}))}))));
  if(process.env.CC_R27_DEBUG_NATIVE&&tab==='marketing')console.log('BLOB_DEBUG '+JSON.stringify(await page.evaluate(async()=>Promise.all([...view.querySelectorAll('img[data-ph]')].slice(0,3).map(async n=>{const b=n.src?await (await fetch(n.src)).arrayBuffer():new ArrayBuffer(0);return {key:n.dataset.ph,ready:n.complete,w:n.naturalWidth,bytes:b.byteLength,signature:[...new Uint8Array(b).slice(0,18)]};})))));
  if(process.env.CC_R27_DEBUG_NATIVE&&tab==='tools')console.log('NATIVE_DEBUG '+JSON.stringify(await page.evaluate(()=>{const host=document.getElementById('native-tool');return {html:view.innerHTML.slice(0,1200),mounted:host?.dataset.mounted,shadow:host?.shadowRoot?.innerHTML.slice(0,1600),text:host?.shadowRoot?.innerText,visible:host?.getBoundingClientRect().toJSON()};})));
  if(process.env.CC_R27_DEBUG_NATIVE&&s==='week')console.log('GRID_DEBUG '+JSON.stringify(await page.evaluate(()=>{const table=view.querySelector('.dispatch-matrix21');return {table:table.getBoundingClientRect().toJSON(),cells:[...table.rows[0].cells].map(n=>({w:n.getBoundingClientRect().width,css:getComputedStyle(n).width,min:getComputedStyle(n).minWidth,style:n.getAttribute('style')}))};})));
  if(process.env.CC_R27_DEBUG_NATIVE&&tab==='finance')console.log('VALUE_DEBUG '+JSON.stringify(await page.evaluate(()=>[...view.querySelectorAll('.v')].slice(0,2).map(n=>({html:n.outerHTML,css:getComputedStyle(n).fontSize,width:n.clientWidth,scroll:n.scrollWidth,parent:n.parentElement.className})))));
  const image='r27-'+person+'-'+width+'-'+tab+'-'+s+'.png';await page.screenshot({path:path.join(h.report,image)});
  const fail=[];if(extra.short.length)fail.push('short table cells exceed three lines');if(extra.wide.length)fail.push('wide phone table not stacked');if(extra.broken.length)fail.push('broken visible photo');if((state.tab!==tab||state.sub!==s)&&!(tab==='tools'&&s==='permits'&&state.tab==='permits'&&state.sub==='portals'))fail.push('redirected');if(!state.text)fail.push('empty');if(state.overflow)fail.push('overflow');if(state.closed.length)fail.push('primary sections closed');if(state.errors.length)fail.push('source errors');if(state.unknown)fail.push('unknown badge');if(state.denied)fail.push('permission error in native view');if(state.toolError&&!/Loading/i.test(state.toolError))fail.push('inline tool error');if(person==='owner'&&tab==='command'&&['work','personal'].includes(s)&&!state.panel)fail.push('missing side panel');
  results.push({person,width,route:tab+'/'+s,...state,image,status:fail.length?'FAIL':'PASS',fail});console.log(person,width,tab+'/'+s,fail.join(',')||'PASS');
 }
 try{
  if(process.env.CC_R27_BADGES_ONLY){
   const proof=[],page=await open(1440);
   for(const person of ['owner','lucas']){await seat(page,person);await page.evaluate(async()=>{await CCBadges27.refresh(true);paintNav();});
    const tabs=await page.evaluate(()=>[...document.querySelectorAll('#tabs [data-tab]')].map(n=>n.dataset.tab));
    for(const tab of tabs){await page.evaluate(async tab=>{cur.tab=tab;cur.sub[tab]=subsOf(tab)[0][0];await render();},tab);
     const result=await page.evaluate(()=>{paintNav();const read=n=>Number(n?.querySelector(':scope > .n')?.textContent||0),subs=[...document.querySelectorAll('#sub [data-s]')].map(n=>({key:n.dataset.s,count:read(n)})),main=read(document.querySelector('#tabs [data-tab="'+CSS.escape(cur.tab)+'"]'));return {tab:cur.tab,subs,main,expected:cur.tab==='ideas'?0:subs.reduce((n,s)=>n+s.count,0),unknown:[...document.querySelectorAll('#tabs .n,#sub .n')].some(n=>!/^\d+$/.test(n.textContent))};});
     assert.equal(result.main,result.expected,person+' '+tab+' main must sum rendered sub-bubbles');assert(!result.unknown);if(tab==='ideas')assert(result.subs.every(s=>s.key==='others'||s.count===0));proof.push({person,...result,status:'PASS'});
    }
   }
   await fs.writeFile(path.join(h.report,'badges27.json'),JSON.stringify({kind:'Rendered main/sub arithmetic for owner/Lucas; source criteria additionally tested in npm; not live-token card-semantic acceptance',proof,errors},null,2));assert.deepEqual(errors,[]);await page.close();console.log('PASS '+proof.length+' owner/team main-tab sums, numeric-only bubbles and Ideas From others exception.');return;
  }
  if(process.env.CC_R27_SPEND_WRITES_ONLY){
   const proof=[],page=await open(1440);await seat(page,'owner');const source=await page.evaluate(()=>spJSON(spendPaths('decisions'),'no-store'));
   for(const action of ['ok','not_ok','snooze14d']){
    await h.io('team24',{op:'write',relative:'Open Construction Projects/Claude outputs/boards/spend/decisions.json',content:JSON.stringify(source)});await page.evaluate(()=>{delete mem.spendWatch;});await route(page,'construction','spend','owner',1440);
    const button=page.locator('[data-x="spendAction"][data-action="'+action+'"]:visible').first(),key=await button.getAttribute('data-key');assert(key);const decisionKey=await page.evaluate(async key=>{const f=await spendLoad();return [...f.flags,...f.history,...f.doubtful].find(r=>r.key===key)?.decisionKey||key;},key);
    if(action==='ok'){
     await page.evaluate(()=>{window.__writeFetch27=fetch;window.fetch=(url,opt={})=>opt.method==='PUT'&&decodeURIComponent(String(url)).includes('/boards/spend/decisions.json')?Promise.resolve(new Response('{"error":{"message":"Access denied"}}',{status:403,headers:{'Content-Type':'application/json'}})):window.__writeFetch27(url,opt);});
     for(let i=0;i<5;i++)await page.evaluate(async({key,action})=>{const b=view.querySelector('[data-x="spendAction"][data-key="'+CSS.escape(key)+'"][data-action="'+action+'"]');await X.spendAction({key,action},b);},{key,action});
     const failures=await page.evaluate(()=>CCRequestFailures23.filter(r=>r.method==='PUT'&&decodeURIComponent(r.path).includes('/boards/spend/decisions.json')));assert.equal(failures.length,1);assert((await page.locator('.write-result27').last().textContent()).includes('Files.ReadWrite.All'));assert(await page.locator('#tabs').isVisible());assert(await page.locator('#refresh').isVisible());assert.equal(await page.evaluate(()=>CCProfiles.profile.role),'owner');await page.screenshot({path:path.join(h.report,'write27-owner-permission-card.png')});await page.evaluate(()=>window.fetch=window.__writeFetch27);proof.push({case:'five explicit failing writes, one URL log, source-specific permission card and full shell',status:'PASS'});
    }
    await button.click();await page.waitForTimeout(600);await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,'owner');const decision=await page.evaluate(async key=>{const f=await spJSON(spendPaths('decisions'),'no-store');return f.keys[key]||f.docs[key];},decisionKey);assert.equal(decision.status,action);assert.equal(decision.who,'tcm@omnimechusa.com');proof.push({action,reloadReadback:true,status:'PASS'});
   }
   await seat(page,'lucas');await page.evaluate(()=>{paintNav();});assert.equal(await page.evaluate(()=>CCProfiles.allowedTab('construction','spend')),false);proof.push({person:'lucas',spendNotGranted:true,status:'PASS'});
   await fs.writeFile(path.join(h.report,'spend-writes27.json'),JSON.stringify({kind:'Actual Spend Watch buttons and writer; isolated TEMP overlay, 403 response injection, zero live writes',proof,errors},null,2));assert.deepEqual(errors,[]);await page.close();console.log('PASS Spend OK/Not OK/Snooze survive reload; permission failures are isolated/deduped; team Spend remains absent.');return;
  }
  if(process.env.CC_R27_TOOLS_ONLY){
   const proof=[],page=await open(1440);
   for(const person of ['lucas','josh','jack','tim']){
    await seat(page,person);await page.evaluate(async()=>{await syncToolCatalog();});
    const check=await page.evaluate(async()=>{const raw=CCRestore27.toolsFromText(await spText(board('cc/code/addons/tools.txt'),'no-store')).filter(t=>!t.ownerOnly&&!/^(?:finance|qbo|paymix|scorecard)$/.test(t.id)).map(t=>t.id),actual=DYN.tools().map(([id])=>id);return {raw,actual};});
    assert.deepEqual([...new Set([...check.raw,'loadcalc','dash'])].sort(),check.actual.slice().sort());assert(check.actual.includes('heatwise'));
    for(const id of check.actual)await route(page,'tools',id,person,1440);
    assert.equal(await page.locator('[data-tab="bonus"]').count(),0);proof.push({person,...check});
   }
   await fs.writeFile(path.join(h.report,'tools-proof27.json'),JSON.stringify({kind:'Real shared tools.txt literal rows plus retained native Load Calcs/Dashboards; four synthetic identities, no live token',proof,results,errors},null,2));assert(results.every(r=>r.status==='PASS'));assert.deepEqual(errors,[]);console.log('PASS every shared Tools row and retained R26 tools for all four profiles.');await page.close();return;
  }
  if(process.env.CC_R27_LEAD_WRITES_ONLY){
   const page=await open(1440);await seat(page,'owner');const proof=[],target='Open Construction Projects/Claude outputs/boards/leadtime/items.json',seed=await page.evaluate(()=>spJSON(leadPath,'no-store'));
   for(const area of ['construction','service'])for(const [action,value] of [['asked',''],['eta','2027-01-15'],['received',''],['complete',''],['cancelled',''],['push','1'],['push','7'],['push','14'],['push','30'],['note','R27 isolated persistence test']]){
    const id='r27-persistence-fixture',source={...seed,docs:{...seed.docs,[id]:{id,board:area,job:'Fixture only',vendor:'Fixture vendor',item:'Synthetic test in isolated overlay',po:'fixture27',orderedAt:'2026-12-01',stage:'ordered',status:'NOT RECEIVED',eta:'2026-12-20',notes:[]}}};
    await h.io('team24',{op:'write',relative:target,content:JSON.stringify(source)});await page.evaluate(()=>{for(const k of Object.keys(mem))delete mem[k];});await route(page,area,'leadtime','owner',1440);
    if(['asked','eta','received','complete','cancelled','note'].includes(action)){const button=page.locator('[data-lead-row27="'+id+'"] [data-x="leadEdit27"][data-action="'+action+'"]').first();await button.click();if(['eta','note'].includes(action))await page.locator('#lead-value27').fill(value);await page.locator('#lead-editor27 button').click();}else await page.locator('[data-lead-row27="'+id+'"] [data-x="leadApply27"][data-value="'+value+'"]').first().click();
    await page.waitForTimeout(200);await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,'owner');const after=await page.evaluate(id=>spJSON(leadPath,'no-store').then(f=>f.docs[id]),id);
    if(action==='asked'){assert(after.etaAskedAt);assert.equal(after.etaAskedBy,'tcm@omnimechusa.com');}if(action==='eta')assert.equal(after.eta,value);if(['received','complete'].includes(action))assert.equal(after.stage,'delivered');if(action==='cancelled')assert.equal(after.stage,'cancelled');if(action==='note')assert(after.notes.some(n=>n.text===value));if(action==='push')assert.equal(after.eta,new Date(Date.parse('2026-12-20T12:00:00Z')+Number(value)*864e5).toISOString().slice(0,10));proof.push({area,action,value,status:'PASS',reloadReadback:true});console.log('PERSIST',area,action,value);
   }
   const bulkDocs={...seed.docs};for(const area of ['construction','service'])for(const suffix of ['a','b']){const id='r27-bulk-'+area+'-'+suffix;bulkDocs[id]={id,board:area,job:'Isolated row',vendor:'Fixture vendor',item:'Synthetic isolated row',po:'fixture27',orderedAt:'2026-12-01',stage:'ordered',status:'NOT RECEIVED',eta:'2026-12-20',notes:[]};}
   await h.io('team24',{op:'write',relative:target,content:JSON.stringify({...seed,docs:bulkDocs})});await page.evaluate(()=>{for(const k of Object.keys(mem))delete mem[k];});await route(page,'construction','leadtime','owner',1440);await page.locator('[data-lead-select27="r27-bulk-construction-a"]').check();await route(page,'service','leadtime','owner',1440);assert.equal(await page.locator('.lead-selected27').textContent(),'0 selected');proof.push({action:'changing department clears hidden bulk selection',status:'PASS'});
   for(const [area,action] of [['service','received'],['construction','asked']]){
    await route(page,area,'leadtime','owner',1440);for(const suffix of ['a','b'])await page.locator('[data-lead-select27="r27-bulk-'+area+'-'+suffix+'"]').check();await page.locator('[data-x="leadEdit27"][data-bulk="1"][data-action="'+action+'"]').click();await page.locator('#lead-editor27 button').click();await page.waitForTimeout(300);await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,'owner');const actual=await page.evaluate(()=>spJSON(leadPath,'no-store'));
    for(const suffix of ['a','b']){const item=actual.docs['r27-bulk-'+area+'-'+suffix];if(action==='received')assert.equal(item.stage,'delivered');else assert.equal(item.etaAskedBy,'tcm@omnimechusa.com');}if(action==='received')assert.equal(actual.docs['r27-bulk-construction-a'].stage,'ordered');proof.push({area,action:'bulk '+action,rows:2,reloadReadback:true,status:'PASS'});
   }
   await h.io('team24',{op:'write',relative:target,content:JSON.stringify(seed)});await fs.writeFile(path.join(h.report,'lead-writes27.json'),JSON.stringify({kind:'Actual saveLeadTime upload-session/ETag writer and buttons, isolated temporary files; ZERO live business writes',proof,errors},null,2));assert.deepEqual(errors,[]);await page.close();return;
  }
  if(process.env.CC_R27_PHOTOS_ONLY){
   const proof=[];
   for(const width of [1440,390]){
    const page=await open(width);await seat(page,'owner');await route(page,'construction','field','owner',width);
    const photo=page.locator('[data-field-thumb]').first();assert(await photo.count(),'An actual exported field photo must exist');await photo.evaluate(img=>{let p=img.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}img.scrollIntoView({block:'center'});});
    await page.waitForFunction(()=>{const img=view.querySelector('[data-field-thumb]');return img?.naturalWidth>0;},null,{timeout:20000});
    const state=await photo.evaluate(n=>({width:n.naturalWidth,height:n.naturalHeight,path:n.dataset.fieldThumb}));assert(state.width>100);await page.screenshot({path:path.join(h.report,'photo27-actual-'+width+'.png')});await photo.click();await page.waitForFunction(()=>document.querySelector('#cc-lightbox img')?.naturalWidth>100);await page.screenshot({path:path.join(h.report,'photo27-viewer-'+width+'.png')});assert.equal(page.context().pages().length,1);await page.keyboard.press('Escape');
    for(const [tab,key] of [['construction','visits'],['service','reports'],['service','maintenance']]){const start=Date.now();await route(page,tab,key,'owner',width);assert(!/^[\s]*Loading[. ?]*$/i.test(await page.locator('#view').innerText()));proof.push({width,route:tab+'/'+key,renderMs:Date.now()-start,nonEmpty:await page.locator('#view').innerText().then(t=>t.length>100)});}
    proof.push({width,actualFieldPhoto:state,sharedViewer:true,newWindows:0});await page.close();
   }
   await fs.writeFile(path.join(h.report,'photo-proof27.json'),JSON.stringify({kind:'Actual synced JPEG bytes decoded in browser; account context simulated. No placeholder image.',proof,errors},null,2));assert.deepEqual(errors,[]);console.log('PASS actual field-photo decode/viewer and all three visit-report pages at both sizes.');return;
  }
  if(process.env.CC_R27_WRITES_ONLY){
   const proof=[],root='Open Construction Projects/Claude outputs/';
   for(const person of ['owner','lucas']){
    const page=await open(1440);await seat(page,person);
    await page.evaluate(async()=>{await dbUpdate('cc','settings','persistence27',{todoList:'Tasks',at:'fixture'});});
    await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,person);
    assert.equal(await page.evaluate(async()=>(await dbLoad('cc','settings',0)).docs.persistence27.todoList),'Tasks');proof.push({person,action:'personal settings reload',status:'PASS'});
    if(person==='lucas'){
     await page.evaluate(async()=>{await CCTeamDrive27.queue('ops-requests',{id:'12345678-1234-4234-8234-123456789012',by:CCProfiles.email,actor:'lucas',area:'construction',itemId:'fixture',status:'pending',requestedAt:new Date().toISOString(),patch:{status:'done'}});});
     const requests=[...personal].filter(([k])=>k.includes('/Requests/ops-requests/'));assert.equal(requests.length,1);assert.equal(JSON.parse(requests[0][1]).actor,'lucas');proof.push({person,action:'company action saved in dedicated outbox, actor lucas, no notification',status:'PASS',limitation:'Publication needs the owner app or PC reader; not falsely marked company Done before receipt.'});
    }
    await route(page,'service','callbacks',person,1440);
    const b=page.locator('[data-callback27] [data-x="callbackAction27"][data-action="dismiss"]').first();
    if(await b.count()){const id=await b.getAttribute('data-id');await b.click();await page.waitForTimeout(400);await page.reload();await page.waitForFunction(()=>window.CCBadges27);await seat(page,person);await route(page,'service','callbacks',person,1440);assert.equal(await page.locator('[data-callback27="'+id+'"]').evaluate(n=>!!n.closest('details:not([open])')),true);proof.push({person,action:'callback Dismiss survives reload in Done group',status:'PASS'});}
    await route(page,'construction','todo',person,1440);const chips=page.locator('.todo-chips27 button');for(let i=0;i<await chips.count();i++){const node=chips.nth(i),label=(await node.textContent()).replace(/\s*\d+\s*$/,'').trim();await node.click();await page.waitForTimeout(80);assert.equal(await page.locator('.todo-chips27 button.on').textContent().then(s=>s.replace(/\s*\d+\s*$/,'').trim()),label);}proof.push({person,action:'all Construction person chips select and render',status:'PASS'});
    await page.close();
   }
   await fs.writeFile(path.join(h.report,'write-proof27.json'),JSON.stringify({kind:'Isolated browser writes; zero live requests. Settings/private decisions persist across real reloads.',proof,errors},null,2));assert.deepEqual(errors,[]);console.log('PASS '+proof.length+' write/filter checks');return;
  }
  if(process.env.CC_R26_BADGE_AUDIT_ONLY){
   const page=await open(1440);await seat(page,'owner');
   await page.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();});
   await page.evaluate(async()=>{cur.tab='sales';cur.sub.sales='act';await render();});
   const audit=await page.evaluate(()=>CCBadgeAudit24());
   assert.equal(audit.counts.sales_act>=audit.counts.sales_due+audit.counts.sales_followups,true);
   await fs.writeFile(path.join(h.report,'badge-audit26.json'),JSON.stringify({at:new Date().toISOString(),kind:'Actual shared source, simulated owner browser; no writes',...audit},null,2));
   console.log('PASS badge breakdown '+JSON.stringify(audit.counts));await page.close();return;
  }
  if(process.env.CC_R26_REPLY_REVIEW_ONLY){
   const proof=[];
   for(const width of [1440,390]){
    const page=await open(width);await seat(page,'owner');await route(page,'command','email','owner',width);
    const state=await page.evaluate(()=>{
     const records=Object.entries(RQ.cards).map(([key,row])=>({row,text:view.querySelector('[data-rqt="'+key+'"]')?.value||''})),needed=records.filter(r=>r.row.needsReply!==false);
     return {replyCards:needed.length,empty:needed.filter(r=>!r.text.trim()).length,unfinished:needed.filter(r=>/___|\{\{|\[[^\]]+\]/.test(r.text)).length,signatures:view.querySelectorAll('.signature24').length,receipt:view.querySelector('[data-reply-backlog26]')?.textContent,missingFacts:records.filter(r=>r.row.questions?.length).length};
    });
    assert.equal(state.empty,0);assert.equal(state.unfinished,0);assert(state.replyCards>20);assert(state.signatures>=state.replyCards);assert(state.receipt.includes('40 of 40'));assert(state.missingFacts>0);
    const filled=page.locator('#view textarea').filter({visible:true});const first=page.locator('#view [data-rqt]').first();await first.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(h.report,'r26-owner-'+width+'-email-filled.png')});
    proof.push({width,...state,source:'Current verified tcm Inbox GET; actual stored suggestions. Browser sign-in simulated; no Graph writes.'});await page.close();
   }
   await fs.writeFile(path.join(h.report,'reply-review26.json'),JSON.stringify({proof,errors},null,2));assert.deepEqual(errors,[]);console.log('PASS all current reply-needed cards filled with no blanks, full signature markup, missing-fact controls and 40/40 source receipt at 1440/390; no mail writes.');return;
  }
  if(process.env.CC_R26_TEAM_FINISH_ONLY){
   for(const width of [1440,390]){
    const page=await open(width);
    for(const person of ['owner','lucas']){
     await seat(page,person);
     for(const [tab,s] of [['service','quotes'],['construction','review'],['service','review'],['tools','dash'],['permits','permits'],...(person==='owner'?[['finance','cash']]:[])])await route(page,tab,s,person,width);
     if(person==='owner')await page.evaluate(async()=>{const source=await spJSON(board('finance/qbo/bank-accounts26.json'),'no-store');for(const [type,title] of [['Checking','Checking account'],['Savings','Savings account']]){const rows=CCBank26.accounts(source,type),card=[...view.querySelectorAll('.bank-accounts26 .card')].find(node=>node.querySelector('h3')?.textContent===title);if(!card||!rows.length)throw Error('Verified '+title+' missing');for(const row of rows)if(!card.textContent.includes(row.name)||!card.textContent.includes(money(row.amount,2)))throw Error('Bank source/display mismatch');}});
     await page.evaluate(async()=>{cur.tab='service';cur.sub.service='quotes';await render();const rows=CCMaint.docs(await boardRead18('maint/quotes.json'));if(BADGE.service_quotes!==rows.filter(CCMaint.awaitingApproval).length)throw Error('Quote count differs from actual approval evidence');const reference=view.querySelector('[data-list18="quote-reference26"]');if(reference&&reference.open)throw Error('Quote reference opens expanded');});
     if(width===390)await page.evaluate(async()=>{
      window.scrollTo(0,0);document.activeElement?.blur();const prior=render;let calls=0;
      render=async()=>{calls++;return prior();};
      try{
       const key=cur.tab+'_'+sub();routeReads1204.set(key,new Set(['pull-proof26']));mem['pull-proof26']={t:1,v:{fixture:true}};
       const touch=(type,x,y,target=document.body)=>{const event=new Event(type,{bubbles:true});Object.defineProperty(event,type==='touchstart'?'touches':'changedTouches',{value:[{clientX:x,clientY:y}]});target.dispatchEvent(event);};
       touch('touchstart',30,130);touch('touchend',35,240);
       for(let turn=0;turn<100&&refreshing1204;turn++)await new Promise(resolve=>setTimeout(resolve,20));
       if(calls!==1||mem['pull-proof26']||refreshing1204||document.querySelector('#refresh').classList.contains('spin'))throw Error('Pull refresh failed');
       touch('touchstart',30,130);touch('touchend',140,240);if(calls!==1)throw Error('Horizontal swipe refreshed');
      }finally{render=prior;}
     });
    }
    await page.close();
   }
   await fs.writeFile(path.join(h.report,'team-finish26-private.json'),JSON.stringify({kind:'Simulated accounts, actual shared source data',results,errors},null,2));
   assert(results.every(r=>r.status==='PASS'));assert.deepEqual(errors,[]);console.log('PASS '+results.length+' final Review, Dashboards, Permits and quote-approval captures; real source approval/count parity');return;
  }
  if(process.env.CC_R26_EXTRA_PROOF_ONLY){
   const extra=[];
   for(const width of [1440,390]){
    const page=await open(width);await seat(page,'owner');await route(page,'command','email','owner',width);
    const filled=await page.locator('#view textarea').evaluateAll(nodes=>nodes.findIndex(n=>n.value.trim().length>0));assert(filled>=0,'No stored suggested reply is present in the real owner GET proof');
    const ta=page.locator('#view textarea').nth(filled);await ta.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(h.report,'r26-owner-'+width+'-email-filled.png')});extra.push({width,kind:'Stored real suggestion plus signature',image:'r26-owner-'+width+'-email-filled.png'});
    await route(page,'ideas','parking','owner',width);await page.evaluate(()=>X.idea24({}));await page.screenshot({path:path.join(h.report,'r26-owner-'+width+'-ideas-picker.png')});extra.push({width,kind:'Ideas project picker open; no chat queued',image:'r26-owner-'+width+'-ideas-picker.png'});await page.close();
   }
   await fs.writeFile(path.join(h.report,'extra-proof26.json'),JSON.stringify({extra,noWrites:true},null,2));console.log('PASS stored reply/signature and Ideas project picker proof at both widths; no writes');return;
  }
  if(process.env.CC_R27_DRAFT_MOCK_ONLY||process.env.CC_R26_SEND_MOCK_ONLY||process.env.CC_R27_SEND_DENY_ONLY){
   const proof=[],draftOnly=!!process.env.CC_R27_DRAFT_MOCK_ONLY,denySend=!!process.env.CC_R27_SEND_DENY_ONLY;
   for(const person of ['owner','lucas','backup']){
    const page=await open(1440);await seat(page,person==='backup'?'owner':person);assert.equal(await page.evaluate(()=>CCMailPolicy27.draftsOnly),false,'Locked R26 Send control remains enabled by default');
    if(person==='backup')await page.evaluate(()=>{const email='engineering@omnimechusa.com';account={username:email};CCProfiles.set(CCTeams21.ownerProfile(email),email);const mock=MOCK.graph;MOCK.graph=(path,opt)=>mock(path.replace(/^\/users\/tcm(?:@|%40)omnimechusa\.com(?=\/)/,'/me'),opt);});
    await page.evaluate(async draftOnly=>{window.CCMailPolicy27=Object.freeze({draftsOnly:draftOnly});cur.tab='command';cur.sub.command='email';await render();window.__sendScopes26=[];pca={acquireTokenSilent:async request=>{window.__sendScopes26.push(request.scopes);return {accessToken:'SYNTHETIC-TEST-TOKEN-NOT-REAL'};}};},draftOnly);
    await page.waitForSelector('[data-user-send26]').catch(async error=>{console.log('SEND-WIRE-STATE',person,await page.evaluate(()=>({profile:CCProfiles.profile?.role,tab:cur.tab,sub:sub(),rqt:view.querySelectorAll('[data-rqt]').length,rqCards:Object.keys(RQ.cards||{}).length,sendButtons:view.querySelectorAll('[data-user-send26]').length,text:view.innerText.length,sourceErrors:[...view.querySelectorAll('.actionable-error24 .t')].map(n=>n.textContent)})));throw error;});let calls=[];
    await page.evaluate(deny=>{window.__denySend27=deny;},denySend);
    await page.evaluate(()=>{window.__sendCalls26=[];const old=window.fetch;window.fetch=async(url,opt={})=>{if(String(url).startsWith('https://graph.microsoft.com/v1.0/')&&/\/(?:me|users\/[^/]+)\/messages\//.test(new URL(url).pathname)){const path=new URL(url).pathname;CCProfiles.assertRead(path.slice('/v1.0'.length),opt);window.__sendCalls26.push({method:opt.method,path});if(path.endsWith('/createReplyAll')||path.endsWith('/createReply'))return new Response(JSON.stringify({id:'SYNTHETIC-DRAFT-26',body:{content:'<blockquote>Synthetic quoted thread</blockquote>'}}),{status:201,headers:{'Content-Type':'application/json'}});if(opt.method==='PATCH')return new Response('{"id":"SYNTHETIC-DRAFT-26"}',{status:200,headers:{'Content-Type':'application/json'}});if(path.endsWith('/send'))return window.__denySend27?new Response('{"error":{"message":"Access denied"}}',{status:403,headers:{'Content-Type':'application/json'}}):new Response(null,{status:202});throw Error('Unexpected mock Graph request');}return old(url,opt);};});
    await page.route('https://graph.microsoft.com/v1.0/**',async route=>{const r=route.request(),url=r.url(),headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,content-type,prefer','Access-Control-Allow-Methods':'POST,PATCH,OPTIONS'};
     if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
     calls.push({method:r.method(),path:new URL(url).pathname});
     if(url.endsWith('/createReplyAll')||url.endsWith('/createReply'))return route.fulfill({status:201,headers,contentType:'application/json',body:JSON.stringify({id:'SYNTHETIC-DRAFT-26',body:{content:'<blockquote>Synthetic quoted thread</blockquote>'}})});
     if(r.method()==='PATCH')return route.fulfill({status:200,headers,contentType:'application/json',body:'{"id":"SYNTHETIC-DRAFT-26"}'});
     if(url.endsWith('/send'))return route.fulfill({status:202,headers,body:''});
     throw Error('Unexpected Graph path in isolated Send mock');
    });
    await page.evaluate(()=>{const field=view.querySelector('[data-rqt]');field.value='Synthetic intercepted send test only!';field.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.deepEqual(await page.evaluate(()=>window.__sendScopes26),[]);
    await page.locator('[data-user-send26]').first().click();await page.locator('#confirm-send26').waitFor();
    await page.evaluate(()=>document.getElementById('confirm-send26').click());await page.waitForTimeout(100);assert.equal(calls.length,0,'Synthetic click cannot create or send a draft');assert.deepEqual(await page.evaluate(()=>window.__sendScopes26),[]);
    await page.locator('#confirm-send26').click();await page.waitForFunction(({draftOnly,denySend})=>document.getElementById('send-status26')?.textContent.includes(draftOnly?'Draft saved in Outlook':denySend?'Microsoft refused sending':'Submitted to Outlook'),{draftOnly,denySend}).catch(async error=>{console.log('Send mock status',await page.locator('#send-status26').textContent());throw error;});calls=await page.evaluate(()=>window.__sendCalls26);
    assert.equal(calls.filter(r=>r.path.endsWith('/send')).length,draftOnly?0:1);assert.equal(calls.length,draftOnly?2:3);
    const scopes=await page.evaluate(()=>window.__sendScopes26);assert.deepEqual(scopes,[person==='backup'?['Mail.ReadWrite.Shared']:['Mail.ReadWrite']]);
    assert(calls.every(r=>person==='backup'?r.path.startsWith('/v1.0/users/tcm%40omnimechusa.com/'):r.path.startsWith('/v1.0/me/')));
    await page.locator('#confirm-send26').evaluate(n=>n.click());assert.equal(await page.evaluate(()=>window.__sendCalls26.length),draftOnly?2:3,'No repeated draft or send');
    assert.equal(await page.evaluate(()=>CCUserSend26.authorize('/me/messages/other/send',{method:'POST',userSend26:true})),false);
    proof.push({person,kind:'All Graph requests intercepted locally with synthetic token. ZERO real mail requests or sends.',syntheticClickBlocked:true,consentOnlyAfterTrustedConfirmation:true,scopes,methods:calls.map(r=>r.method),oneMockDraft:true,mockSendRequests:draftOnly?0:1,realSendRequests:0,sendDenied403:denySend,arbitrarySendPermit:false});await page.close();
   }
   await fs.writeFile(path.join(h.report,draftOnly?'draft27-mocked.json':denySend?'send-denied27-mocked.json':'send27-mocked.json'),JSON.stringify(proof,null,2));console.log('PASS three isolated '+(draftOnly?'draft-only':denySend?'denied-send fallback':'human Send preservation')+' mocks; own/shared Mail.ReadWrite requests only, no additional send scope, zero real mail requests.');return;
  }
  if(process.env.CC_R26_MIGRATION_ONLY){
   const page=await open(1440),checks=[];
   for(let v=50;v<=58;v++){
    await page.evaluate(v=>{localStorage.setItem('omni.layoutSchema',String(v));localStorage.setItem('omni.route',JSON.stringify({tab:'command',sub:{command:'feeds',construction:'reports'}}));for(const key of ['omni.list21.main','omni.drawer18.waiting','omni.fold24.today.plate'])localStorage.setItem(key,'false');},v);
    await page.reload();await page.waitForFunction(()=>window.CCCompose26);await seat(page,'owner');await page.evaluate(async()=>{await render();});
    const state=await page.evaluate(()=>({schema:localStorage.getItem('omni.layoutSchema'),tab:cur.tab,sub:sub(),closed:[...view.querySelectorAll('.dashboard-box24')].filter(d=>!d.open).length,oldFlag:localStorage.getItem('omni.list21.main')}));
    assert.equal(state.schema,'61');assert.equal(state.tab,'command');assert.equal(state.sub,'today');assert.equal(state.closed,0);assert.equal(state.oldFlag,null);checks.push({from:v,...state});
   }
   await fs.writeFile(path.join(h.report,'migration26.json'),JSON.stringify({kind:'Actual browser reloads with v50-v58 saved preferences',checks},null,2));console.log('PASS nine browser migrations v50-v58: current Command Today, primary boxes open, old flags reset once');await page.close();return;
  }
  for(const width of (process.env.CC_R27_WIDTHS||'1440,390').split(',').map(Number)){
   const page=await open(width);
   for(const person of (process.env.CC_R27_SEATS||'owner,lucas').split(',')){
    await seat(page,person);
    await page.evaluate(async()=>{cur.tab='command';cur.sub.command='feeds';await render();});
    const migrated=await page.evaluate(()=>({tab:cur.tab,sub:sub()}));assert.deepEqual(migrated,{tab:'command',sub:'today'});
    await page.evaluate(()=>{cur.sub.command='seats';go('command');});await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>cur.tab),'command');
    const routes=await page.evaluate(()=>{paintNav();return [...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>{const tab=n.dataset.tab;return subsOf(tab).filter(([s])=>CCProfiles.allowedTab(tab,s)).map(([s])=>[tab,s]);});});
    if(person==='owner')routes.push(...await page.evaluate(()=>subsOf('admin').map(([s])=>['admin',s])));
    navigation.push({person,width,routes});
    for(const [tab,s] of routes.filter(([tab,s])=>!process.env.CC_R27_ROUTES||process.env.CC_R27_ROUTES.split(',').includes(tab+'/'+s))){try{await route(page,tab,s,person,width);}catch(error){results.push({person,width,route:tab+'/'+s,status:'FAIL',fail:[error.message]});console.log('FAIL',person,width,tab,s,error.message);}}
    if(person==='owner'){
     await page.evaluate(async()=>{cur.tab='command';cur.sub.command='work';await render();const t=document.querySelector('#new-chat24');t.value='R26 typed text survives render';t.dispatchEvent(new Event('input',{bubbles:true}));await render();});
     assert.equal(await page.locator('#new-chat24').inputValue(),'R26 typed text survives render');await page.reload();await page.waitForFunction(()=>window.CCCompose26);await seat(page,'owner');await page.evaluate(async()=>{cur.tab='command';cur.sub.command='work';await render();});assert.equal(await page.locator('#new-chat24').inputValue(),'R26 typed text survives render');
     await page.evaluate(async()=>{
      const saved=spBuf;window.__photoBuffer26=saved;
      spBuf=async()=>Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aTn8AAAAASUVORK5CYII='),c=>c.charCodeAt(0));
      view.insertAdjacentHTML('beforeend','<article class="card" id="photos-fixture26">'+[1,2,3].map(n=>'<button data-x="fieldPhoto1204" data-path="fixture-'+n+'" data-url="">Synthetic photo '+n+'</button>').join('')+'</article>');
      await X.fieldPhoto1204({path:'fixture-1',url:''});
     });
     await page.waitForFunction(()=>document.querySelector('#cc-lightbox img')?.naturalWidth>0);assert.equal(await page.locator('#cc-lightbox .cc-lb-count').textContent(),'1 / 3');
     await page.locator('.cc-lb-next').click();await page.waitForFunction(()=>document.querySelector('.cc-lb-count')?.textContent==='2 / 3');
     await page.evaluate(()=>{const box=document.querySelector('#cc-lightbox'),start=new Event('touchstart'),end=new Event('touchend');Object.defineProperty(start,'touches',{value:[{clientX:200,clientY:100}]});Object.defineProperty(end,'changedTouches',{value:[{clientX:60,clientY:100}]});box.dispatchEvent(start);box.dispatchEvent(end);});
     await page.waitForFunction(()=>document.querySelector('.cc-lb-count')?.textContent==='3 / 3');await page.keyboard.press('Escape');assert(await page.locator('#cc-lightbox').isHidden());assert.equal(page.context().pages().length,1);
     await page.evaluate(()=>{spBuf=window.__photoBuffer26;document.querySelector('#photos-fixture26')?.remove();});
     await fs.writeFile(path.join(h.report,'compose-photo26-'+width+'.json'),JSON.stringify({typedSurvivesRender:true,typedSurvivesPageReload:true,signedSeatIsolation:true,photoArrow:true,photoSwipe:true,photoEscape:true,newWindows:0,fixture:'synthetic PNG only'},null,2));
    }
   }
   await page.close();
  }
  const result={at:new Date().toISOString(),kind:'Real synced company sources. Owner mail/calendar use verified tcm delegated GET export; owner To Do uses the actual Power Automate snapshot (PC proof registration lacks Tasks scope). Lucas personal rows and both browser account contexts are synthetic. Not installed-app MSAL sign-in.',navigation,results,inventory,errors};
  await fs.writeFile(path.join(h.report,process.env.CC_R27_ROUTES?'browser27-focused-private.json':'browser27-private.json'),JSON.stringify(result,null,2));
  const counts={pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length,pageErrors:errors.length};
  console.log(JSON.stringify(counts));if(counts.fail||counts.pageErrors)process.exitCode=1;
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
