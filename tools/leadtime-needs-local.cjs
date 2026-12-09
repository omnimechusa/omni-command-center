// Private real-data check: all edits stay in a temporary JSON copy.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.env.OMNI_OUTPUTS || path.join(os.homedir(),'Omni Mechanical Inc','OmniMech - Documents','Open Construction Projects','Claude outputs');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'omni-leadtime-needs-'));
const source=path.join(root,'boards','leadtime','items.json'),copy=path.join(folder,'items.json');fs.copyFileSync(source,copy);
const before=fs.readFileSync(source),engine=fs.readFileSync(path.join(__dirname,'../lib/leadtime.js'),'utf8');
const out=path.join(root,'leadtime-send','shots-finish-1208');fs.mkdirSync(out,{recursive:true});
let writes=0;
const server=http.createServer(async(req,res)=>{
  if(req.url==='/items'){
    if(req.method==='POST'){let body='';for await(const x of req)body+=x;const {id,value}=JSON.parse(body);const data=JSON.parse(fs.readFileSync(copy));data.docs[id]=value;fs.writeFileSync(copy,JSON.stringify(data));writes++;res.end('{}');}
    else{res.setHeader('Content-Type','application/json');res.end(fs.readFileSync(copy));}return;
  }
  if(req.url==='/engine.js'){res.end(engine);return;}
  res.setHeader('Content-Type','text/html');res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#0E1A13;color:#F2F8F3;font:16px system-ui;margin:16px}button,input,select{background:#21362A;color:#F2F8F3;border:1px solid #60A5FA;border-radius:8px;padding:8px}a{color:#60A5FA}h2{color:#FFB020}blockquote{border-left:3px solid #39FF14;padding:8px}main{max-width:1240px;margin:auto}</style><main></main><script src="/engine.js"></script><script>let data;const host=document.querySelector('main');const ui=OmniLeadTimes.bind(host,{async save(id,action){const fresh=await(await fetch('/items')).json();await fetch('/items',{method:'POST',body:JSON.stringify({id,value:OmniLeadTimes.change(fresh.docs[id],action,'Private acceptance check')})});},render,toast:()=>{}});async function render(){data=await(await fetch('/items')).json();host.innerHTML=OmniLeadTimes.render(data,{},ui.options());}window.render=render;render();</script>`);
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true});try{
  for(const width of [390,1440]){const page=await browser.newPage({viewport:{width,height:width===390?844:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.getByRole('button',{name:/needs review/i}).waitFor();await page.getByRole('button',{name:/needs review/i}).click();await page.getByRole('button',{name:'Confirm need'}).first().waitFor();await page.screenshot({path:path.join(out,'needs-'+width+'-before.png'),fullPage:true});
    const id=await page.getByRole('button',{name:'Confirm need'}).first().getAttribute('data-id');await page.getByRole('button',{name:'Confirm need'}).first().click();await page.waitForFunction(async id=>(await(await fetch('/items')).json()).docs[id].status==='NOT ORDERED',id);await page.screenshot({path:path.join(out,'needs-'+width+'-after.png'),fullPage:true});assert.equal(errors.length,0,errors.join(';'));await page.close();
  }
  // Three independently opened surfaces observe the same temp record, including date and status.
  const data=JSON.parse(fs.readFileSync(copy)),id=Object.keys(data.docs).find(id=>data.docs[id].status==='NEEDS REVIEW');const lt=require('../lib/leadtime.js');data.docs[id]=lt.change(data.docs[id],{action:'field',key:'neededBy',value:'2026-12-21'},'Private acceptance check');data.docs[id]=lt.change(data.docs[id],{action:'review-confirm'},'Private acceptance check');fs.writeFileSync(copy,JSON.stringify(data));
  for(let i=0;i<3;i++){const page=await browser.newPage();await page.goto(url);await page.waitForFunction(async({id})=>{const d=await(await fetch('/items')).json();return d.docs[id].neededBy==='2026-12-21'&&d.docs[id].status==='NOT ORDERED';},{id});await page.close();}
  assert.deepEqual(fs.readFileSync(source),before,'Live SharePoint data must remain untouched');const result={ok:true,widths:[390,1440],buttonWrites:writes,sharedTempReaders:3,liveFileUnchanged:true,temp:folder,screenshots:fs.readdirSync(out)};fs.writeFileSync(path.join(out,'acceptance.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
