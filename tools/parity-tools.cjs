const fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright');
const h=require('./parity-local.cjs');
const tools=['pipe','duct','elec','plumb','hpwh','credits','permits','proposal'];
async function main(){await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port;const browser=await chromium.launch();const results=[];
try{for(const tool of tools){for(const surface of ['artifact','app'])for(const width of [390,1440]){
const page=await browser.newPage({viewport:{width,height:1000}});const namespace=[surface,width,tool].join('-');
await page.exposeFunction('__localIO',req=>h.io(namespace,req));await page.addInitScript(h.bootstrap);
await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())||/^https:\/\/(cdn.jsdelivr.net|cdnjs.cloudflare.com|cdn.sheetjs.com|fonts.googleapis.com|fonts.gstatic.com)\//.test(r.request().url())?r.continue():r.abort());
page.on('dialog',d=>d.accept(d.type()==='prompt'?'PARITY TEST':undefined));
const result={tool,surface,width,panes:[],errors:[]};page.on('pageerror',e=>result.errors.push(e.message));
try{
if(surface==='artifact')await page.goto(origin+'/artifact/boards/'+tool+'/index.html');
else{
 await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>typeof window.MOCK?.graph==='function');
 await page.evaluate(async tool=>{gw=async(p,o)=>MOCK.graph(p,o);const previous=rpcOp;rpcOp=async(op,a)=>op==='write'?window.__localIO({op:'write',relative:'Open Construction Projects/Claude outputs/'+a.path,content:a.content}):previous(op,a);
 cur.tab=tool==='proposal'?'sales':'tools';cur.sub[cur.tab]=tool==='proposal'?'act':tool;await render();},tool);
}
await page.waitForTimeout(1500);
let frame=surface==='artifact'?page.mainFrame():page.frames().find(f=>f!==page.mainFrame()&&f.url().startsWith('blob:'));
if(!frame){result.errors.push('Embedded frame did not load');results.push(result);await page.close();continue;}
if(surface==='app'){
 const hostButtons=await page.locator('#tooltabs button').evaluateAll(nodes=>nodes.map(n=>({label:n.textContent.trim(),key:n.dataset.k})));
 result.hostTabs=hostButtons;
 for(const b of hostButtons){
  try{await page.locator('#tooltabs button').filter({hasText:b.label}).first().click();await page.waitForTimeout(300);
   const element=await page.locator('#view #toolframe').elementHandle();frame=await element.contentFrame();
   result.panes.push({label:b.label,text:await frame.locator('body').innerText(),hostTab:true});
  }catch(e){result.panes.push({label:b.label,error:String(e).slice(0,160),hostTab:true});}
 }
}
const buttons=await frame.locator('button').evaluateAll(nodes=>nodes.map((n,index)=>({index,label:n.textContent.trim(),id:n.id,data:{...n.dataset},visible:!!n.getClientRects().length})));
const seen=new Set();
for(const b of buttons){if(!b.visible||seen.has(b.label))continue;seen.add(b.label);const before=h.events.length;
try{
 const current=frame.locator('button').filter({hasText:b.label}).first();
 if(!b.label||/^(close|back|done)$/i.test(b.label)||!await current.isVisible({timeout:150}))continue;
 await current.click({force:true,timeout:1000});await page.waitForTimeout(200);
 result.panes.push({label:b.label,text:await frame.locator('body').innerText({timeout:1000}),operations:h.events.slice(before)});
}catch(e){const navigated=frame.isDetached();result.panes.push({label:b.label,...(navigated?{outcome:'host navigation / frame replaced'}:{error:String(e).slice(0,160)}),operations:h.events.slice(before)});if(navigated){if(!await page.locator('#view #toolframe').count())break;const element=await page.locator('#view #toolframe').elementHandle();if(element)frame=await element.contentFrame();else break;}}
}
if(surface==='app'&&await page.locator('#view #toolframe').count()){const element=await page.locator('#view #toolframe').elementHandle();if(element)frame=await element.contentFrame();}
if(frame.isDetached())frame=page.mainFrame();result.text=await frame.locator('body').innerText();result.controls=await frame.locator('input,select,textarea').evaluateAll(nodes=>nodes.map(n=>({id:n.id,type:n.type,value:n.value,data:{...n.dataset}})));
await page.screenshot({path:path.join(h.report,`${surface}-${width}-tool-${tool}.png`)});
}catch(e){result.errors.push(String(e));}
results.push(result);await page.close();console.log(JSON.stringify({tool,surface,width,panes:result.panes.length,errors:result.errors.length}));
}}
}finally{await browser.close();h.server.close();await fs.writeFile(path.join(h.report,'tool-actions.json'),JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
