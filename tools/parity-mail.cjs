const fs=require('node:fs/promises'),path=require('node:path'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/',results=[];
async function main(){
 const py="import io,sys,openpyxl; w=openpyxl.Workbook(); s=w.active; s.title='Thursday QA'; s.append(['Metric','Value']); s.append(['Harness check','Round 16 XLSX opened']); s.append(['Rows verified',2]); b=io.BytesIO(); w.save(b); sys.stdout.buffer.write(b.getvalue())";
 const generated=spawnSync('py',['-c',py],{maxBuffer:4*1024*1024});if(generated.status!==0)throw Error('Could not generate the sample Thursday report workbook');
 h.setMailAttachmentFixture({id:'parity-thursday-xlsx',name:'Thursday-Daily-Reports-sample.xlsx',bytes:generated.stdout});
 await fs.mkdir(h.privateDir,{recursive:true});await fs.writeFile(path.join(h.privateDir,'Thursday-Daily-Reports-sample.xlsx'),generated.stdout);
 await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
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
 if(sub==='thursday'){
   await page.locator('#view button').filter({hasText:'Open report'}).first().click();
   try{await page.waitForFunction(()=>{const s=document.querySelector('#sheet'),b=document.querySelector('#sheetbody');return s&&!s.hidden&&b?.innerText.includes('Round 16 XLSX opened')},{timeout:15000});}
   catch(error){const detail=await page.evaluate(()=>({opened:!!document.querySelector('#sheet')&&!document.querySelector('#sheet').hidden,text:document.querySelector('#sheetbody')?.innerText||'',buttonCount:document.querySelectorAll('#view button').length}));throw Error('Sample report viewer did not open: '+JSON.stringify(detail)+'; '+error.message);}
   const reportText=await page.locator('#sheetbody').innerText();
   if(!reportText.includes('Thursday QA')||!reportText.includes('Rows verified')||!reportText.includes('2 rows'))throw Error('Thursday workbook viewer did not display the sample sheet rows');
   evidence.attachmentCheck='generated sample XLSX opened in viewer';evidence.sheetRows=['Harness check','Rows verified'];
   await page.screenshot({path:path.join(h.report,'mail-thursday-report-opened-'+width+'-verified.png')});
   await page.locator('#sheetclose').click();
 }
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
