// Software test using live synced files plus a bounded, read-only Graph export.
// This deliberately does not claim installed-app/MSAL sign-in acceptance.
process.env.CC_PARITY_OUTPUT=process.env.CC_PARITY_OUTPUT||'cc-fixes-1204/shots-24';process.env.CC_LIVE_SYNC='1';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 const mail=JSON.parse(await fs.readFile(path.join(h.report,'mail-private24.json'),'utf8'));
 const snapshot=JSON.parse(await fs.readFile(path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/assistant/todo-snapshot.json'),'utf8'));
 const lists=(Array.isArray(snapshot.lists)?snapshot.lists:Object.values(snapshot.lists||{})).map((l,i)=>({...l,id:l.id||l.list?.id||'snapshot-'+i,displayName:l.displayName||l.name||l.list?.displayName,tasks:l.tasks?.value||l.tasks||l.items||[]}));
 const errors=[],results=[],draftRequests=[];await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 async function io(request){
  if(request.op==='write'&&/assistant\/mail-actions\/reply-/.test(request.relative||'')){const draft=JSON.parse(request.content);draftRequests.push(draft);}
  if(request.op==='read'&&/cc\/mail-receipts\/reply-/.test(request.relative||'')){const requestId=request.relative.split('/').pop().replace('.json','');return JSON.stringify({requestId,status:'drafted',draftId:'R24-SOFTWARE-DRAFT',at:new Date().toISOString()});}

  if(request.op==='mail'||request.op==='calendar'||request.op==='todo'){
   const p=request.args.p;if(request.args.method&&request.args.method!=='GET')throw Error('READ-ONLY Graph evidence');
   if(request.op==='calendar')return mail.calendar;
   if(request.op==='todo'){const match=p.match(/\/lists\/([^/?]+)\/tasks/);return {value:match?(lists.find(l=>l.id===match[1])?.tasks||[]):lists};}
   const drafts=/mailFolders\/drafts/.test(p);let rows=drafts?mail.drafts:mail.inbox;
   const id=p.match(/\/messages\/([^/?]+)/)?.[1];if(id)return rows.find(m=>m.id===id)||{};
   const u=new URL('https://example.test'+p),offset=Number(u.searchParams.get('$skip')||0),limit=Number(u.searchParams.get('$top')||100);
   return {value:rows.slice(offset,offset+limit),...(offset+limit<rows.length?{'@odata.nextLink':'https://graph.microsoft.com/v1.0'+u.pathname+'?$skip='+(offset+limit)+'&$top='+limit}:{})};
  }
  return h.io('r24',request);
 }
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:width===390?844:900}});page.on('pageerror',e=>errors.push(e.message));
   await page.exposeFunction('__localIO',io);await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
   await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
   await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.CCCommand24&&typeof X.idea24==='function');
   await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'software-test';scopedToken=token;writeToken=token;});
   const cases=width===390?[['command','today'],['command','email']]:[['command','today'],['command','email'],['command','work'],['command','personal'],['command','todo'],['ideas','parking'],['construction','leadtime'],['bonus','construction'],['sales','act'],['sales','due'],['sales','submitted'],['construction','reports'],['construction','week'],['construction','kpis'],['permits','permits'],['marketing','systems'],['service','leadtime'],['permits','insp'],['marketing','content'],['hr','uniforms'],['admin','feeds']];
   for(const [tab,s] of cases){
    await page.evaluate(async({tab,s})=>{cur.tab=tab;cur.sub[tab]=s;await render();},{tab,s});await page.waitForTimeout(120);
    if(tab==='command'&&['work','personal'].includes(s))await page.evaluate(()=>{const cards=[...view.querySelectorAll('.chat-card24')].filter(c=>c.querySelector('.human24')&&c.querySelector('.assistant24')).sort((a,b)=>a.textContent.length-b.textContent.length);const card=cards[0];if(!card)throw Error('Full live chat exchange missing');let p=card.closest('details');while(p){p.open=true;p=p.parentElement?.closest('details');}card.scrollIntoView({block:'start'});window.scrollBy(0,-140);});
    if(tab==='command'&&s==='email')await page.evaluate(()=>{const filled=[...view.querySelectorAll('[data-rqt]')].find(n=>n.value.trim());if(filled){let p=filled.closest('details');while(p){p.open=true;p=p.parentElement?.closest('details');}filled.closest('.card')?.scrollIntoView({block:'start'});}});
    if(width===1440&&tab==='command'&&s==='email'){
     const reply=await page.evaluate(async()=>{const [key,card]=Object.entries(RQ.cards).find(([,c])=>!c.draftId&&!c.draftRequestId),field=view.querySelector('[data-rqt="'+key+'"]'),button=view.querySelector('[data-x="rqreply"][data-c="'+key+'"][data-kind="replyAll"]');field.value='R24 software draft verification!';await X.rqreply({c:key,kind:'replyAll'},button);const first=!!card.draftRequestId;await X.rqreply({c:key,kind:'replyAll'},button);return {first,requested:!!card.draftRequestId};});
     assert.equal(reply.first,false);assert.equal(reply.requested,true);assert.equal(draftRequests.length,1);assert.equal(draftRequests[0].kind,'replyAll');assert(draftRequests[0].bodyHtml.includes('Tom Mitchell'));assert(draftRequests[0].bodyHtml.includes('R24 software draft verification!'));
     await fs.writeFile(path.join(h.report,'draft24-software.json'),JSON.stringify({kind:'actual browser two-tap handler; request/receipt in isolated TEMP overlay, NOT a live mailbox write',firstTapWrote:false,secondTapDraftRequest:true,replyAll:true,signature:true,sends:0},null,2));
    }
    if(tab==='construction'&&s==='week')assert.equal(await page.locator('[data-wrap-section18="team-score"]').count(),0,'score has only its Bonus home');
    if(tab==='construction'&&s==='leadtime'){
     const checks=await page.evaluate(async()=>{const doc=await L.lead(),row=Object.entries(doc.docs).find(([,r])=>!r._deleted),id=row[0],result=[];const actions=[{action:'eta',value:'2026-12-22'},...[1,7,14,30].map(value=>({action:'push',value})),{action:'field',key:'owner',value:'R24 software verification'},{action:'status',value:row[1].po?'CONFIRMED':'READY TO ORDER'},{action:'complete'},{action:'cancelled'}];for(const action of actions){await saveLeadTime(id,action);delete mem.lead;const next=(await spJSON(leadPath)).docs[id];result.push({action:action.action,key:action.key,value:action.value,confirmed:!!next._at});if(action.action==='field'&&next.owner!==action.value)throw Error('Owner read-back mismatch');if(action.action==='eta'&&next.eta!==action.value)throw Error('ETA read-back mismatch');if(action.action==='complete'&&next.stage!=='delivered')throw Error('Order complete read-back mismatch');if(action.action==='cancelled'&&next.stage!=='cancelled')throw Error('Cancelled read-back mismatch');}return result;});
     await fs.writeFile(path.join(h.report,'lead24-software.json'),JSON.stringify({kind:'software upload-session/write/read-back over isolated temporary overlay, NOT a live SharePoint write',checks},null,2));
    }
    if(tab==='ideas'){await page.evaluate(()=>X.idea24({id:''}));}
    const state=await page.evaluate(()=>({tab:cur.tab,sub:sub(),text:view.innerText.length,error:view.querySelector('.actionable-error24')?.innerText,overflow:document.documentElement.scrollWidth>innerWidth,sidebar:getComputedStyle(document.querySelector('#tabs')).flexDirection,unknown:[...document.querySelectorAll('#tabs .n,#sub .n')].some(n=>n.textContent.includes('?')),boxes:view.querySelectorAll('.dashboard-box24').length,replyBoxes:view.querySelectorAll('[data-rqt]').length,signatures:view.querySelectorAll('.signature24').length,badges:window.CCBadgeAudit24?.(),top:document.querySelector('#top').getBoundingClientRect().height}));
    results.push({width,route:tab+'/'+s,...state});
    await page.screenshot({path:path.join(h.report,'software-live-'+width+'-'+tab+'-'+s+'.png'),fullPage:false});
    if(tab==='command'&&['work','personal'].includes(s)){const bubbles=await page.locator('.chat-card24 .assistant24').count();assert(bubbles>0,'Live full assistant messages');}
    if(tab==='command'&&s==='today'){
     const geometry=await page.evaluate(()=>{const line=document.querySelector('#freshness24'),key=cur.tab+'_'+sub(),reads=routeReads1204.get(key)||new Set(),ts=[...reads].map(k=>mem[k]?.t).filter(Number.isFinite),rows=[...view.querySelectorAll('.band24-hold .dashboard-row24')].map(n=>{const b=n.querySelector('b').getBoundingClientRect(),small=n.querySelector('small')?.getBoundingClientRect();return {height:n.getBoundingClientRect().height,titleHeight:b.height,lineHeight:getComputedStyle(n.querySelector('b')).lineHeight,overlap:!!small&&b.bottom>small.top+.5};});return {header:line?.dataset.refreshedAt,newest:ts.length?new Date(Math.max(...ts)).toISOString():null,rows};});
     assert(Math.abs(Date.parse(geometry.header)-Date.parse(geometry.newest))<2000,'Header uses the newest successful fetch, allowing asynchronous badge refresh');assert(geometry.rows.length>=3,'Holding up rows 2/3 tested');for(const row of geometry.rows){assert(!row.overlap);assert.equal(row.lineHeight,'18px');assert(row.titleHeight<=36);assert.equal(row.height,75);}
     await page.locator('.band24-hold').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(h.report,'software-addon3-holding-'+width+'.png')});await fs.writeFile(path.join(h.report,'holding24-'+width+'.json'),JSON.stringify(geometry,null,2));
    }
    if(tab==='ideas')await page.evaluate(()=>document.querySelector('#sheet').hidden=true);
   }
   await page.close();
  }
  await fs.writeFile(path.join(h.report,'browser24-private.json'),JSON.stringify({kind:'software test with delegated GET export; NOT installed-app authentication',mailAsOf:mail.asOf,results,errors},null,2));
  console.log(JSON.stringify({results,errors},null,2));assert.deepEqual(errors,[]);for(const r of results){assert(r.text>0,r.route);assert(!r.error,r.route+' source error: '+r.error);assert(!r.overflow,r.route+' overflow');assert(!r.unknown,r.route+' unknown badge');assert.equal(r.tab,r.route.split('/')[0]);}assert(results.find(r=>r.route==='command/today').boxes>=13);assert(results.find(r=>r.route==='command/email').replyBoxes>0);
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1});
