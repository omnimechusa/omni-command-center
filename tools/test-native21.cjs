const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=process.cwd(),shared=path.join(root,'shared21'),live=path.join(process.env.USERPROFILE,'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');
(async()=>{
 const server=http.createServer((_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<main style="font:16px Arial;color:#173522"><div id="host"></div></main>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();const writes=new Map(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__read21',async p=>{if(writes.has(p))return writes.get(p);for(const base of [shared,live]){try{return await fs.readFile(path.join(base,p),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}}throw Error('ENOENT '+p);});
  await page.exposeFunction('__write21',(p,value)=>{assert(p.startsWith('boards/josh/'));writes.set(p,value);});
  await page.goto('http://127.0.0.1:'+server.address().port);
  for(const script of ['lib/tool-shell21.js','lib/incentives21.js','lib/native-tools.js'])await page.addScriptTag({path:path.join(root,script)});
  for(const key of ['pipe','duct','elec','plumb','hpwh','credits','qr','rebates','loadcalc']){
   const result=await page.evaluate(async key=>{
    document.getElementById('host').remove();const host=document.createElement('div');host.id='host';document.querySelector('main').append(host);
    await CCNativeTool.mount(key,host,{read:window.__read21,write:window.__write21,user:'fixture@example.test',userRoot:'josh',error:e=>console.error(e.message)});
    await new Promise(resolve=>setTimeout(resolve,350));
    const r=host.shadowRoot;return {text:r.querySelector('.tool-body').innerText.length,shell:r.querySelectorAll('[data-tool-shell21]').length,otherStyles:r.querySelectorAll('style:not([data-tool-shell21])').length,nested:r.querySelectorAll('.card .card').length,iframe:r.querySelectorAll('iframe').length};
   },key);
   assert(result.text>100);assert.equal(result.shell,1,key);assert.equal(result.otherStyles,0,key);assert.equal(result.nested,0,key);assert.equal(result.iframe,0,key);
  }
  const result=await page.evaluate(()=>{
   const r=document.getElementById('host').shadowRoot,put=(id,v)=>r.getElementById(id).value=v;
   for(const [id,v] of Object.entries({area:1000,height:10,outsidecool:85,grains:20,ach:.5,vent:0,sensible:1000,latent:200,evidence:'Synthetic engineering fixture'}))put(id,v);
   const inputs=r.querySelectorAll('[data-surface] input');inputs[0].value=1000;inputs[1].value=.1;
   r.getElementById('calc').dispatchEvent(new Event('submit',{cancelable:true}));const initial=r.getElementById('result').textContent;
   put('heat',50);r.getElementById('calc').dispatchEvent(new Event('submit',{cancelable:true}));return {initial,lower:r.getElementById('result').textContent,error:r.getElementById('error').textContent};
  });assert.equal(result.error,'');assert.notEqual(result.initial,result.lower);assert(result.initial.includes('Omni Design Load'));
  await page.waitForTimeout(1200);assert(writes.size>0);assert.deepEqual(errors,[]);
  console.log('PASS: 9 real shared tool sources mount in one shell, no authored styles/iframes/nested cards; native indoor-temperature calculation changes the result; writes isolated to own team area.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
