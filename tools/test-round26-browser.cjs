// R26: real synced shared sources, synthetic personal Graph data; no live-token claim.
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-26';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const ownerMail=JSON.parse(await fs.readFile(path.join(h.report,'mail-owner-get26.json'),'utf8')),snapshot=JSON.parse(await fs.readFile(path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/assistant/todo-snapshot.json'),'utf8')),actors=new WeakMap();
 const ownerLists=(Array.isArray(snapshot.lists)?snapshot.lists:Object.values(snapshot.lists||{})).map((l,i)=>({...l,id:l.id||l.list?.id||'snapshot-'+i,displayName:l.displayName||l.name||l.list?.displayName,tasks:l.tasks?.value||l.tasks||l.items||[]}));
 const errors=[],results=[],navigation=[],inventory=[],writes=[],folders=new Set(),personal=new Map();
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 async function io(request){
  const relative=request.relative||'';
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
  await page.waitForTimeout(['tools','bonus'].includes(tab)||['review','kpis'].includes(s)?500:80);
  const state=await page.evaluate(()=>({tab:cur.tab,sub:sub(),text:view.innerText.length+[...view.querySelectorAll('*')].reduce((n,e)=>n+(e.shadowRoot?.textContent?.length||0),0),overflow:document.documentElement.scrollWidth>innerWidth+1,closed:[...view.querySelectorAll('details.r24-list,details.list18')].filter(n=>!n.open&&!CCLayout21.secondary(n.dataset.fold24||n.dataset.list18||'')).map(n=>n.querySelector('summary')?.textContent),errors:[...view.querySelectorAll('.actionable-error24')].map(n=>n.querySelector('.t')?.textContent),unknown:[...document.querySelectorAll('#tabs .n,#sub .n')].some(n=>n.textContent.includes('?')),panel:!!view.querySelector('.chat-side26'),toolError:document.querySelector('#toolstat')?.textContent||'',denied:[...view.querySelectorAll('*')].some(n=>/does not permit/.test(n.shadowRoot?.textContent||''))}));
  const image='r26-'+person+'-'+width+'-'+tab+'-'+s+'.png';await page.screenshot({path:path.join(h.report,image)});
  const fail=[];if((state.tab!==tab||state.sub!==s)&&!(tab==='tools'&&s==='permits'&&state.tab==='permits'&&state.sub==='portals'))fail.push('redirected');if(!state.text)fail.push('empty');if(state.overflow)fail.push('overflow');if(state.closed.length)fail.push('primary sections closed');if(state.errors.length)fail.push('source errors');if(state.unknown)fail.push('unknown badge');if(state.denied)fail.push('permission error in native view');if(state.toolError&&!/Loading/i.test(state.toolError))fail.push('inline tool error');if(person==='owner'&&tab==='command'&&['work','personal'].includes(s)&&!state.panel)fail.push('missing side panel');
  results.push({person,width,route:tab+'/'+s,...state,image,status:fail.length?'FAIL':'PASS',fail});console.log(person,width,tab+'/'+s,fail.join(',')||'PASS');
 }
 try{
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
  if(process.env.CC_R26_SEND_MOCK_ONLY){
   const proof=[];
   for(const person of ['owner','lucas','backup']){
    const page=await open(1440);await seat(page,person==='backup'?'owner':person);
    if(person==='backup')await page.evaluate(()=>{const email='engineering@omnimechusa.com';account={username:email};CCProfiles.set(CCTeams21.ownerProfile(email),email);const mock=MOCK.graph;MOCK.graph=(path,opt)=>mock(path.replace(/^\/users\/tcm(?:@|%40)omnimechusa\.com(?=\/)/,'/me'),opt);});
    await page.evaluate(async()=>{cur.tab='command';cur.sub.command='email';await render();window.__sendScopes26=[];pca={acquireTokenSilent:async request=>{window.__sendScopes26.push(request.scopes);return {accessToken:'SYNTHETIC-TEST-TOKEN-NOT-REAL'};}};});
    await page.waitForSelector('[data-user-send26]').catch(async error=>{console.log('SEND-WIRE-STATE',person,await page.evaluate(()=>({profile:CCProfiles.profile?.role,tab:cur.tab,sub:sub(),rqt:view.querySelectorAll('[data-rqt]').length,rqCards:Object.keys(RQ.cards||{}).length,sendButtons:view.querySelectorAll('[data-user-send26]').length,text:view.innerText.length,sourceErrors:[...view.querySelectorAll('.actionable-error24 .t')].map(n=>n.textContent)})));throw error;});let calls=[];
    await page.evaluate(()=>{window.__sendCalls26=[];const old=window.fetch;window.fetch=async(url,opt={})=>{if(String(url).startsWith('https://graph.microsoft.com/v1.0/')&&/\/(?:me|users\/[^/]+)\/messages\//.test(new URL(url).pathname)){const path=new URL(url).pathname;CCProfiles.assertRead(path.slice('/v1.0'.length),opt);window.__sendCalls26.push({method:opt.method,path});if(path.endsWith('/createReplyAll')||path.endsWith('/createReply'))return new Response(JSON.stringify({id:'SYNTHETIC-DRAFT-26',body:{content:'<blockquote>Synthetic quoted thread</blockquote>'}}),{status:201,headers:{'Content-Type':'application/json'}});if(opt.method==='PATCH')return new Response('{"id":"SYNTHETIC-DRAFT-26"}',{status:200,headers:{'Content-Type':'application/json'}});if(path.endsWith('/send'))return new Response(null,{status:202});throw Error('Unexpected mock Graph request');}return old(url,opt);};});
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
    await page.locator('#confirm-send26').click();await page.waitForFunction(()=>document.getElementById('send-status26')?.textContent.includes('Submitted to Outlook')).catch(async error=>{console.log('Send mock status',await page.locator('#send-status26').textContent());throw error;});calls=await page.evaluate(()=>window.__sendCalls26);
    assert.equal(calls.filter(r=>r.path.endsWith('/send')).length,1);assert.equal(calls.length,3);
    const scopes=await page.evaluate(()=>window.__sendScopes26);assert.deepEqual(scopes,[person==='backup'?['Mail.ReadWrite.Shared','Mail.Send.Shared']:['Mail.ReadWrite','Mail.Send']]);
    assert(calls.every(r=>person==='backup'?r.path.startsWith('/v1.0/users/tcm%40omnimechusa.com/'):r.path.startsWith('/v1.0/me/')));
    await page.locator('#confirm-send26').evaluate(n=>n.click());assert.equal(await page.evaluate(()=>window.__sendCalls26.length),3,'No repeated send');
    assert.equal(await page.evaluate(()=>CCUserSend26.authorize('/me/messages/other/send',{method:'POST',userSend26:true})),false);
    proof.push({person,kind:'All Graph requests intercepted locally with synthetic token. ZERO real mail requests or sends.',syntheticClickBlocked:true,consentOnlyAfterTrustedConfirmation:true,scopes,methods:calls.map(r=>r.method),oneMockSend:true,arbitrarySendPermit:false});await page.close();
   }
   await fs.writeFile(path.join(h.report,'send26-mocked.json'),JSON.stringify(proof,null,2));console.log('PASS three isolated human-confirmation Send mocks; scripted clicks blocked, correct own/shared scopes only on click, three intercepted operations, zero real mail sends.');return;
  }
  if(process.env.CC_R26_MIGRATION_ONLY){
   const page=await open(1440),checks=[];
   for(let v=50;v<=58;v++){
    await page.evaluate(v=>{localStorage.setItem('omni.layoutSchema',String(v));localStorage.setItem('omni.route',JSON.stringify({tab:'command',sub:{command:'feeds',construction:'reports'}}));for(const key of ['omni.list21.main','omni.drawer18.waiting','omni.fold24.today.plate'])localStorage.setItem(key,'false');},v);
    await page.reload();await page.waitForFunction(()=>window.CCCompose26);await seat(page,'owner');await page.evaluate(async()=>{await render();});
    const state=await page.evaluate(()=>({schema:localStorage.getItem('omni.layoutSchema'),tab:cur.tab,sub:sub(),closed:[...view.querySelectorAll('.dashboard-box24')].filter(d=>!d.open).length,oldFlag:localStorage.getItem('omni.list21.main')}));
    assert.equal(state.schema,'60');assert.equal(state.tab,'command');assert.equal(state.sub,'today');assert.equal(state.closed,0);assert.equal(state.oldFlag,null);checks.push({from:v,...state});
   }
   await fs.writeFile(path.join(h.report,'migration26.json'),JSON.stringify({kind:'Actual browser reloads with v50-v58 saved preferences',checks},null,2));console.log('PASS nine browser migrations v50-v58: current Command Today, primary boxes open, old flags reset once');await page.close();return;
  }
  for(const width of [1440,390]){
   const page=await open(width);
   for(const person of ['owner','lucas']){
    await seat(page,person);
    await page.evaluate(async()=>{cur.tab='command';cur.sub.command='feeds';await render();});
    const migrated=await page.evaluate(()=>({tab:cur.tab,sub:sub()}));assert.deepEqual(migrated,{tab:'command',sub:'today'});
    await page.evaluate(()=>{cur.sub.command='seats';go('command');});await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>cur.tab),'command');
    const routes=await page.evaluate(()=>{paintNav();return [...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>{const tab=n.dataset.tab;return subsOf(tab).filter(([s])=>CCProfiles.allowedTab(tab,s)).map(([s])=>[tab,s]);});});
    if(person==='owner')routes.push(...await page.evaluate(()=>subsOf('admin').map(([s])=>['admin',s])));
    navigation.push({person,width,routes});
    for(const [tab,s] of routes){try{await route(page,tab,s,person,width);}catch(error){results.push({person,width,route:tab+'/'+s,status:'FAIL',fail:[error.message]});console.log('FAIL',person,width,tab,s,error.message);}}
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
  const result={at:new Date().toISOString(),kind:'Real synced company sources. Owner mail/calendar use verified tcm delegated GET export; owner To Do uses the actual Power Automate snapshot (PC proof registration lacks Tasks scope). Lucas personal rows and both browser account contexts are synthetic. Not installed-app MSAL sign-in.',navigation,results,errors};
  await fs.writeFile(path.join(h.report,'browser26-private.json'),JSON.stringify(result,null,2));
  const counts={pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length,pageErrors:errors.length};
  console.log(JSON.stringify(counts));if(counts.fail||counts.pageErrors)process.exitCode=1;
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
