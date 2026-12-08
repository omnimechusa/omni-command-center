const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/',results=[];
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
try{for(const width of [390,1440]){const ns='mail-'+width,page=await browser.newPage({viewport:{width,height:1000}});await page.exposeFunction('__localIO',req=>h.io(ns,req));await page.addInitScript(h.bootstrap);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';});
 for(const [tab,sub] of [['command','today'],['command','email'],['command','daily'],['command','inbox'],['command','drafts'],['construction','checkins'],['construction','thursday']]){
 await page.evaluate(async({tab,sub})=>{cur.tab=tab;cur.sub[tab]=sub;await render();},{tab,sub});await page.waitForTimeout(400);
 const evidence=await page.evaluate(async({tab,sub})=>{const text=document.querySelector('#view').innerText;let count=0;
 if(sub==='today')count=(await L.calendar()).value.length;
 if(sub==='email')count=Object.keys(RQ.cards).length;
 if(sub==='daily'||sub==='checkins')count=(await L.checkins()).flatMap(parseCheckins).length;
 if(sub==='inbox')count=(await L.inbox()).value.length;
 if(sub==='drafts')count=document.querySelectorAll('#view .card').length;
 if(sub==='thursday')count=(await L.sigma()).length;
 return {tab,sub,count,hasData:count>0,hasError:/Couldn.t|Sign in again|Microsoft 365:/.test(text)};},{tab,sub});
 if(!evidence.hasData||evidence.hasError)throw Error('Mail view failed '+sub+': '+JSON.stringify(evidence));
 if(sub==='thursday')evidence.attachmentCheck='needs signed-in check: no exported attachment bytes';
 results.push({width,...evidence});await page.screenshot({path:path.join(h.report,'app-'+width+'-mail-'+sub+'-verified.png')});
 }
 await page.evaluate(async()=>{cur.tab='command';cur.sub.command='todo';await render();});await page.waitForTimeout(300);
 await page.locator('[data-x="tdone11"]').first().waitFor();const target=await page.locator('[data-x="tdone11"]').first().evaluate(n=>({...n.dataset}));await page.locator('[data-x="tdone11"]').first().click();await page.waitForTimeout(500);
 let source=JSON.parse(await h.io(ns,{op:'read',relative:root+'assistant/todo-snapshot.json'}));if(source.lists.find(x=>x.list.id===target.list).tasks.find(x=>x.id===target.id).status!=='completed')throw Error('To Do completion did not reach same source record');
 await page.locator('#newTask').fill('PARITY TEST ONLY');await page.locator('[data-x="tadd"]').click();await page.waitForTimeout(450);source=JSON.parse(await h.io(ns,{op:'read',relative:root+'assistant/todo-snapshot.json'}));if(!source.lists.some(x=>x.tasks.some(t=>t.title==='PARITY TEST ONLY')))throw Error('Task add failed');
 const dateButton=page.locator('[data-x="tpush"][data-n="7"]').first(),dated=await dateButton.evaluate(n=>({...n.dataset}));await dateButton.click();await page.waitForTimeout(500);source=JSON.parse(await h.io(ns,{op:'read',relative:root+'assistant/todo-snapshot.json'}));if(!source.lists.find(x=>x.list.id===dated.list).tasks.find(x=>x.id===dated.id).dueDateTime)throw Error('Task due date missing');
 results.push({width,sub:'todo-actions',sameSourceComplete:true,add:true,date:true});await page.screenshot({path:path.join(h.report,'app-'+width+'-todo-actions-fixed.png')});await page.close();
}}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'mail-contracts.json'),JSON.stringify(results,null,2));}console.log(JSON.stringify(results));}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
