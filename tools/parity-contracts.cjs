// Independently replay real Wrap-Up actions on fresh temp stores, then compare queue intents.
const fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright'),h=require('./parity-local.cjs');
const cases=[['done','wdone','wrap'],['nextweek','wdate','wrap'],['newdate','wdate','wrap'],['assign','wassign','wrap'],...['notedone','skip','snooze','won','lost'].map(a=>[a,'fu','followups'])];
function queueIntents(events){return events.filter(e=>e.op==='write'&&e.path.endsWith('/cc/inbox.json')).flatMap(e=>Object.values(e.changes||{}).filter(x=>!x.before&&x.after).map(x=>{const r=x.after;return {kind:r.was||r.kind,ref:r.ref,title:r.title,text:r.text,project:r.proj||r.project};}));}
function stable(value){
 if(typeof value==='string'&&/^\d{4}-\d\d-\d\dT/.test(value)&&Math.abs(Date.parse(value)-Date.now())<600000)return '@now';
 if(typeof value==='number'&&Math.abs(value-Date.now())<600000)return '@now';
 if(Array.isArray(value))return value.map(stable);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>!['_at','_by','updatedAt','updatedBy','_byName'].includes(k)).map(k=>[k,stable(value[k])]));return value;
}
function recordChanges(events){const merged={};for(const e of events){if(e.op!=='write'||!e.path.endsWith('/followups.json')&&!e.path.endsWith('/bids.json'))continue;for(const [id,c] of Object.entries(e.changes||{})){const fields={};for(const key of new Set([...Object.keys(c.before||{}),...Object.keys(c.after||{})]))if(JSON.stringify(stable(c.before?.[key]))!==JSON.stringify(stable(c.after?.[key]))&&!['_at','_by','updatedAt','updatedBy','_byName'].includes(key))fields[key]=stable(c.after?.[key]);if(Object.keys(fields).length)merged[e.path+'#'+id]=Object.assign(merged[e.path+'#'+id]||{},fields);}}return Object.keys(merged).sort().map(key=>({key,fields:stable(merged[key])}));}
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();const results=[];
try{for(const [oldAction,newAction,group] of cases){let target;const evidence={action:oldAction};for(const surface of ['artifact','app']){
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),namespace='contract-'+surface+'-'+oldAction;
 await page.exposeFunction('__localIO',req=>h.io(namespace,req));await page.addInitScript(h.bootstrap);page.on('dialog',d=>d.accept(d.type()==='prompt'?'PARITY TEST':undefined));
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/'+surface+'/?demo');await page.waitForTimeout(1500);
 if(surface==='artifact'){
  if(await page.locator('#ccOpenAnyway').count())await page.locator('#ccOpenAnyway').click();
  await page.waitForFunction(()=>window.CC_SECTIONS?.wrap);await page.waitForTimeout(500);
  if(group==='wrap'){
   await page.evaluate(async()=>{await CC.loadWrap();[...document.querySelectorAll('[data-top]')].find(n=>n.dataset.top==='wrap').click();});
   await page.locator('[data-sub="al-tom"]').waitFor();await page.locator('[data-sub="al-tom"]').click();
  }else{
   await page.locator('[data-top="Sales & Bidding"]').click();await page.locator('[data-sub="sb-fu"]').waitFor();await page.locator('[data-sub="sb-fu"]').click();
  }
 }else{
  await page.waitForFunction(()=>window.MOCK);await page.evaluate(async()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';cur.tab='wrap';cur.sub.wrap='al-tom';await render();});
 }
 if(surface==='app'&&group==='followups')await page.evaluate(async()=>{cur.tab='sales';cur.sub.sales='followups';await render();});
 await page.waitForTimeout(500);
 const prefix=surface==='artifact'?'#main [data-'+(group==='wrap'?'wa':'fu')+'="'+oldAction+'"]':'#view [data-x="'+newAction+'"]'+(group==='followups'?'[data-a="'+oldAction+'"]':'');
 let locator=page.locator(prefix);
 if(surface==='artifact')target=await locator.first().evaluate(n=>({...n.dataset}));
 else{
  const index=await locator.evaluateAll((nodes,target)=>nodes.findIndex(n=>n.dataset.id===target.id&&(target.p?n.dataset.p===target.p:true)&&(target.wa==='nextweek'?n.dataset.next==='1':target.wa==='newdate'?!n.dataset.next:true)),target);
  if(index<0)throw Error('No app action for source record '+oldAction);
  locator=locator.nth(index);
 }
 locator=locator.first();await locator.scrollIntoViewIfNeeded();
 if(oldAction==='newdate'){
  await locator.evaluate(n=>{const el=n.closest('.card')?.querySelector('input[type=date]')||document.querySelector('input[type=date]');el.value='2026-12-09';el.dispatchEvent(new Event('change',{bubbles:true}));});
 }
 const before=h.events.length;await locator.click();
 if(oldAction==='won')await locator.click();
 if(oldAction==='lost'){
  await page.locator('[id^="fulr_"]').selectOption({label:'Other'});await page.locator('[id^="fuln_"]').fill('PARITY TEST ONLY');
  await page.locator(surface==='artifact'?'[data-fu="lostsave"]':'[data-x="fu"][data-a="lostsave"]').click();
 }
 const ready=()=>group==='wrap'?queueIntents(h.events.slice(before)).length>0:recordChanges(h.events.slice(before)).length>=(oldAction==='won'||oldAction==='lost'?2:1);
 for(let wait=0;wait<60&&!ready();wait++)await page.waitForTimeout(100);
 await page.waitForTimeout(150);
 evidence[surface]={intents:queueIntents(h.events.slice(before)),operations:h.events.slice(before)};
 await page.close();
 }
 evidence.group=group;
 evidence.artifact.records=recordChanges(evidence.artifact.operations);evidence.app.records=recordChanges(evidence.app.operations);
 evidence.same=group==='followups'?JSON.stringify(evidence.artifact.records)===JSON.stringify(evidence.app.records)&&evidence.app.records.length>0:JSON.stringify(evidence.artifact.intents)===JSON.stringify(evidence.app.intents)&&evidence.app.intents.length>0;
 results.push(evidence);console.log(JSON.stringify({action:oldAction,same:evidence.same,artifactIntents:evidence.artifact.intents.length,appIntents:evidence.app.intents.length}));
}
}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'record-contracts.json'),JSON.stringify(results,null,2));}
if(results.some(r=>!r.same))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
