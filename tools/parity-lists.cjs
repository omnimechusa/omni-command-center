const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/';
function clean(row){return Object.fromEntries(Object.entries(row).filter(([key])=>!['_at','_by','addedBy','id','_id'].includes(key)).sort(([a],[b])=>a.localeCompare(b)));}
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
try{for(const kind of ['mgmt','uniform']){let target,employee;const evidence={kind};for(const surface of ['artifact','app']){
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),namespace='lists-'+surface+'-'+kind;
 await page.exposeFunction('__localIO',req=>h.io(namespace,req));await page.addInitScript(h.bootstrap);
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 const relative=root+(kind==='mgmt'?'boards/mgmt/todos.json':'boards/uniform/lines.json');const before=JSON.parse(await h.io(namespace,{op:'read',relative}));
 await page.goto(origin+'/'+surface+'/?demo');await page.waitForTimeout(1500);
 if(surface==='artifact'){
  if(await page.locator('#ccOpenAnyway').count())await page.locator('#ccOpenAnyway').click();
  await page.waitForTimeout(21500);await page.locator('[data-top="Construction"]').click();
  await page.locator('[data-sub="'+(kind==='mgmt'?'cm-todo':'cm-uni')+'"]').click();await page.waitForTimeout(500);
  if(kind==='mgmt'){
   const button=page.locator('[data-mg="tst"][data-v="Completed"]').first();target=await button.getAttribute('data-id');await button.click();
  }else{
   await page.locator('[data-mg="uf"][data-v="new"]').click();
   employee=await page.locator('[data-mgf="emp"] option').nth(1).getAttribute('value');
   if(!employee)employee=await page.locator('[data-mgf="emp"] option').nth(1).textContent();
   await page.locator('[data-mgf="emp"]').selectOption({label:employee});await page.locator('[data-mg="uadd"]').click();
  }
 }else{
  await page.waitForFunction(()=>window.MOCK);await page.evaluate(async(kind)=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';cur.tab=kind==='mgmt'?'command':'marketing';cur.sub[cur.tab]=kind==='mgmt'?'admin':'uniforms';await render();},kind);
  if(kind==='mgmt'){
   const record=before.docs[target];if(!record)throw Error('Source management target missing');
   const listId=String(record.listId);await page.locator('#view button.check').evaluateAll((nodes,id)=>{const n=nodes.find(n=>(n.getAttribute('onclick')||'').includes("'"+id+"'"));if(!n)throw Error('No app management button for source record');n.click();},listId);
  }else{
   await page.getByRole('button',{name:'New order',exact:true}).click();await page.locator('#uName').selectOption({label:employee});await page.getByRole('button',{name:'Add to order',exact:true}).click();await page.getByRole('button',{name:/^Submit 1 line/}).click();
  }
 }
 await page.waitForTimeout(1200);const after=JSON.parse(await h.io(namespace,{op:'read',relative}));
 if(kind==='mgmt'){evidence[surface]={id:target,record:clean(after.docs[target])};if(after.docs[target]._q?.Status!=='Completed')throw Error(surface+': management status not queued');}
 else{const added=Object.keys(after.docs).find(key=>!before.docs[key]);if(!added)throw Error(surface+': uniform line not queued');evidence[surface]={record:clean(after.docs[added])};}
 await page.close();
 }
 evidence.same=JSON.stringify(evidence.artifact.record)===JSON.stringify(evidence.app.record);results.push(evidence);console.log(JSON.stringify({kind,same:evidence.same}));
}
}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'list-record-contracts.json'),JSON.stringify(results,null,2));}
if(results.some(r=>!r.same))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
