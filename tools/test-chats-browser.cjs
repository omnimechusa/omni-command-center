/* Isolated browser acceptance: fixture data and intercepted connector only. */
const fs = require('node:fs'), cp = require('node:child_process'), assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_NODE_PATH || 'C:/AI/omni-builds/node_modules/playwright');
const payload = cp.execFileSync('python',['-c',"import runpy;d=runpy.run_path('tools/deploy-chats059.py');print(d['payload']())"],{encoding:'utf8'});
(async()=>{
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:'<html><body><main id="main"></main></body></html>'}));
    await page.goto('https://fixture.invalid/');
    await page.evaluate(()=>{
      window.intervals=[]; window.setInterval=(fn,delay)=>{intervals.push({fn,delay});return intervals.length;};
      window.fires=[];window.meta={updated:'before'};window.queue={docs:{}};
      window.uuid='12345678-1234-4234-8234-123456789abc';window.renders=0;
      window.CC={top:'command',sub:'work',chats:[],st:{inbox:[],mcp:{callTool:async(server,tool,args,opts)=>{fires.push({server,tool,args,opts});return {content:[]};}}},
        ccDirect:()=>({read:async path=>JSON.stringify(path.endsWith('inbox.json')?queue:path.endsWith('chats-meta.json')?meta:[])}),
        toast:message=>{window.lastToast=message;},
        render(){renders++;document.querySelector('#main').innerHTML=this.chats.map(r=>'<article>'+r[1]+'</article>').join('');}};
    });
    await page.addScriptTag({content:payload});
    await page.getByRole('button',{name:'Refresh chats',exact:true}).waitFor();
    // Simulate a runner posting a harmless fix result without touching live inbox.
    await page.evaluate(async()=>{
      queue.docs.test={kind:'fix',title:'ORG-059 runner test',project:'Org Instructions',newChat:uuid,doneAt:new Date().toISOString(),reply:'Runner test https://claude.ai/chat/'+uuid};
      await intervals.find(t=>t.delay===15000).fn();
    });
    await page.getByText('ORG-059 runner test',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>CC.chats.length),1);
    await page.getByRole('button',{name:'Refresh chats',exact:true}).click();
    await page.waitForFunction(()=>fires.length===1);
    assert.equal(await page.evaluate(()=>fires[0].args.trigger_id),'trig_017XtbvGC8xWuFnj38jSLu8v');
    assert.equal(await page.getByRole('button',{name:/refreshing - started/}).isDisabled(),true);
    await page.evaluate(async()=>{meta.updated='after';await intervals.find(t=>t.delay===30000).fn();});
    assert.equal(await page.evaluate(()=>fires.length),1);
    assert.equal(errors.length,0,errors.join('\n'));
    const path = 'C:/OmniAgent/gate-backups/org059-chat-fixture.png';
    await page.screenshot({path,fullPage:true});
    console.log('PASS browser fixture: runner-result chat appears on next 15s poll; refresh click fires one correct trigger; button disabled; metadata completion never fires again; zero page errors. Screenshot: '+path);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
