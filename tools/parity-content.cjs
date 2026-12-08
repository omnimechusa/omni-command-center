const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
const root='Open Construction Projects/Claude outputs/',results=[];
const clean=value=>Object.fromEntries(Object.entries(value||{}).filter(([k])=>!['_at','_by','reviewedAt','updatedAt'].includes(k)).sort(([a],[b])=>a.localeCompare(b)));
async function main(){await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
try{for(const action of (process.env.CONTENT_CASES||'approve,pending,skip,saveedit,sendreq').split(',')){let target;const result={action};for(const surface of ['artifact','app']){
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),ns='content-'+surface+'-'+action;page.on('pageerror',e=>console.log('PAGE '+e.message));await page.exposeFunction('__localIO',req=>h.io(ns,req));await page.addInitScript(h.bootstrap);
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 if(surface==='artifact')await page.goto(origin+'/artifact/boards/content/index.html');else {await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);await page.evaluate(async()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=async()=> 'local-test';writeToken=async()=> 'local-test';cur.tab='marketing';cur.sub.marketing='content';await render();});await page.locator('[data-x="contentLayout11"][data-mode="artifact"]').click();}
 const source=JSON.parse(await h.io(ns,{op:'read',relative:root+'boards/content/posts.json'}));const eligible=Object.entries(source.docs).find(([id,p])=>!p._deleted&&p.status==='pending');if(!eligible)throw Error('No real source record for '+action);if(surface==='artifact')target=eligible[0];const week=source.docs[target].week;await page.locator('#week').selectOption(week);
 await page.waitForTimeout(400);console.log(JSON.stringify({surface,action,selected:await page.locator('#week').inputValue(),targetPresent:await page.locator('[data-id="'+target+'"]').count()}));
 if(action==='pending'){await page.locator('[data-id="'+target+'"] [data-act="approve"]').click();await page.waitForTimeout(350);}
 const startAction=action==='saveedit'?'edit':action==='sendreq'?'req':action;

 await page.locator('[data-act="'+startAction+'"]').first().waitFor();

 const card=page.locator('[data-id="'+target+'"]');await card.locator('[data-act="'+startAction+'"]').click();
 if(action==='saveedit'){await page.locator('[id="ed-'+target+'"]').fill('PARITY TEST EDIT ONLY');await card.locator('[data-act="saveedit"]').click();}
 if(action==='sendreq'){await page.locator('[id="rq-'+target+'"]').fill('PARITY TEST CHANGE REQUEST ONLY');await card.locator('[data-act="sendreq"]').click();}
 await page.waitForTimeout(700);const data=JSON.parse(await h.io(ns,{op:'read',relative:root+'boards/content/posts.json'}));result[surface]=clean(data.docs[target]);await page.close();
 }result.same=JSON.stringify(result.artifact)===JSON.stringify(result.app);results.push(result);console.log(JSON.stringify({action,same:result.same}));}
}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'content-contracts.json'),JSON.stringify(results,null,2));}if(results.some(r=>!r.same))process.exitCode=1;}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
