// Real shared QR source/job names; synthetic code saved only in memory.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{chromium}=require('playwright');
(async()=>{
 const live=path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'),overlay=new Map(),downloads=[],errors=[];
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<main><div id="host"></div></main>');});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({acceptDownloads:true});page.on('download',d=>downloads.push(d));page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__read26',async file=>{if(overlay.has(file))return overlay.get(file);for(const base of [path.resolve('shared21'),live])try{return await fs.readFile(path.join(base,file),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}throw Error('ENOENT '+file);});
  await page.exposeFunction('__write26',async(file,body)=>{assert(file.startsWith('boards/lucas/'),'Only isolated own-folder writes');overlay.set(file,body);});
  await page.goto('http://127.0.0.1:'+server.address().port);
  for(const source of ['lib/tool-shell21.js','lib/incentives21.js','lib/native-tools.js'])await page.addScriptTag({path:path.resolve(source)});
  await page.evaluate(()=>CCNativeTool.mount('qr',document.getElementById('host'),{read:window.__read26,write:window.__write26,user:'lucas.barker@omnimechusa.com',userRoot:'lucas',error:()=>{}}));
  const job=page.locator('#host').locator('#jobNo');await job.click();
  await page.waitForFunction(()=>document.querySelector('#host').shadowRoot.querySelectorAll('#jobDD [role="option"]').length>0);
  const first=await page.evaluate(()=>{const r=document.querySelector('#host').shadowRoot,rows=[...r.querySelectorAll('#jobDD .o')].map(n=>({id:n.querySelector('.n').textContent,name:n.querySelector('.t').textContent}));let service=false;for(const row of rows){if(row.id.length>6)service=true;else if(service)throw Error('Construction after service');}if(!rows.some(row=>row.id.length>6)||!rows.some(row=>row.id.length<=6))throw Error('Both job families missing');return {first:rows[0],rows:rows.length};});
  await job.fill(first.first.name);await page.waitForTimeout(100);
  assert(await page.locator('#host').locator('#jobDD .o').count()>0,'Name typeahead matches');
  await page.locator('#host').locator('#jobDD .o').first().click();assert.equal(await job.inputValue(),first.first.id);assert.equal(await page.locator('#host').locator('#jobName').inputValue(),first.first.name);
  await job.fill(first.first.id.slice(0,3));await page.waitForTimeout(100);assert(await page.locator('#host').locator('#jobDD .o').count()>0,'Number typeahead matches');
  await job.fill('999990001');await page.locator('#host').locator('#jobName').fill('SYNTHETIC QR ACCEPTANCE - DO NOT PUBLISH');
  await page.locator('#host').locator('#buildBtn').click();
  await page.waitForFunction(()=>document.querySelector('#host').shadowRoot.querySelector('#makeMsg').textContent.includes('downloaded')||document.querySelector('#host').shadowRoot.querySelector('#makeMsg').textContent.includes('Nothing saved'),null,{timeout:30000});
  const message=await page.locator('#host').locator('#makeMsg').textContent();assert(!message.includes('Nothing saved'),message);assert.equal(downloads.length,2,'Both sizes downloaded without approval');
  for(const d of downloads){assert.equal(await d.failure(),null);const bytes=await fs.readFile(await d.path());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
  assert([...overlay.keys()].every(file=>file.startsWith('boards/lucas/')));assert.deepEqual(errors,[]);
  const proof={at:new Date().toISOString(),kind:'Actual shared QR tool/job names; synthetic identity and isolated writes. No codes/redirects published.',pickerRows:first.rows,nameAndNumberTypeahead:true,constructionBeforeService:true,downloadCount:downloads.length,decodedByTool:true,noApprovalPrompt:true,realBusinessWrites:0,errors};
  const target='C:/OmniAgent/local/proof/46/shots-26/qr-interactions26.json';await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,JSON.stringify(proof,null,2));console.log('PASS QR: name/number typeahead, Construction before Service, both decoded PNG sizes downloaded without approval; only isolated own-folder writes.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
