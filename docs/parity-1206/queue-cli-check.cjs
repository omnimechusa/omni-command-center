const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');

const app = process.cwd();
const synced = path.join(os.homedir(), 'Omni Mechanical Inc', 'OmniMech - Documents');
const before = path.join(os.tmpdir(), 'omni-parity-baseline-1206');
const output = path.join(app, 'docs/parity-1206/private');
const crypto = require('node:crypto');
const inboxFile = path.join(synced, 'Open Construction Projects/Claude outputs/boards/cc/inbox.json');
const digest = b => crypto.createHash('sha256').update(b).digest('hex');
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png'};
const inside = (base, relative) => {
  const resolved = path.resolve(base, relative);
  if (!resolved.startsWith(base + path.sep)) throw new Error('Path outside test root');
  return resolved;
};
const json = (res, result) => { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(result)); };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/_queue' && req.method === 'GET') {
        const raw = await fs.readFile(inboxFile); return json(res,{version:digest(raw),document:JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''))});
      }
      if (url.pathname === '/_queue' && req.method === 'POST') {
        let body=''; for await (const chunk of req) body+=chunk;
        const request=JSON.parse(body), raw=await fs.readFile(inboxFile);
        if (digest(raw)!==request.version) return json(res,{saved:false});
        const prior=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''));
        const entries=Object.entries(request.document.docs);
        const added=entries.filter(([id])=>!prior.docs[id]);
        if (added.length!==1 || added[0][1].text!=="reply with today's date" || added[0][1].status!=='new' || Object.entries(prior.docs).some(([id,row])=>JSON.stringify(row)!==JSON.stringify(request.document.docs[id]))) return res.writeHead(400).end();
        const temporary=inboxFile+'.queue-ui-test.tmp';
        await fs.writeFile(temporary,JSON.stringify(request.document,null,1)+'\n');
        if(digest(await fs.readFile(inboxFile))!==request.version)return json(res,{saved:false});
        await fs.rename(temporary,inboxFile);
        console.log(JSON.stringify({queued:added[0][0],at:new Date().toISOString(),transport:'live synced-file test adapter',viewport:390}));
        return json(res,{saved:true});
      }
      if (req.method !== 'GET') return res.writeHead(405).end();
    if (url.pathname === '/_synced') {
      const file = inside(synced, url.searchParams.get('path'));
      const endpoint = url.searchParams.get('endpoint');
      if (endpoint === 'list') {
        const entries = await fs.readdir(file, {withFileTypes:true});
        return json(res, {value: entries.map(entry => ({
          name:entry.name, id:path.relative(synced,path.join(file,entry.name)).replaceAll(path.sep,'/'),
          folder:entry.isDirectory() ? {} : undefined, file: entry.isFile() ? {} : undefined
        }))});
      }
      if (endpoint === 'stat') {
        const stat = await fs.stat(file);
        return json(res, {name:path.basename(file),id:url.searchParams.get('path'),
                          folder:stat.isDirectory() ? {} : undefined,lastModifiedDateTime:stat.mtime.toISOString()});
      }
      return res.end(await fs.readFile(file));
    }
    const match = url.pathname.match(/^\/(before|after)\/(.*)$/);
    if (!match) return res.writeHead(404).end();
    const relative = decodeURIComponent(match[2] || 'index.html');
    const file = inside(relative === 'mock.js' || match[1] === 'after' ? app : before, relative);
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await fs.readFile(file));
  } catch (_) {
    res.writeHead(404).end();
  }
});


(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(origin+'/after/?demo');
  await page.waitForFunction(()=>typeof window.MOCK?.graph==='function');
  await page.evaluate(async()=>{
   queueWrite=async mutate=>{
    const confirmed=await CCQueue.update({
     read:async()=>(await fetch('/_queue')).json(),
     save:async(version,document)=>(await(await fetch('/_queue',{method:'POST',body:JSON.stringify({version,document})})).json()).saved,
     confirm:async()=>(await(await fetch('/_queue')).json()).document
    },mutate);
    mem.queue={v:confirmed,t:Date.now()};
   };
   cur.tab='command';cur.sub.command='queue';await render();
  });
  if (!process.env.RETRY_QUEUE_ID) {
   await page.locator('#qtext').fill("reply with today's date");
   await page.getByRole('button',{name:'Queue it',exact:true}).click();
  }
  const start=Date.now();
  let result;
  while(Date.now()-start<180000){
   const d=JSON.parse((await fs.readFile(inboxFile,'utf8')).replace(/^\uFEFF/,''));
   result=Object.entries(d.docs).filter(([id,row])=>row.text==="reply with today's date").sort((a,b)=>String(b[1].createdAt).localeCompare(String(a[1].createdAt)))[0];
   if(result && ['done','needs you'].includes(result[1].status))break;
   await new Promise(resolve=>setTimeout(resolve,5000));
  }
  await page.evaluate(async()=>{delete mem.queue;await render();});
  await page.locator('#view .card').filter({hasText:"reply with today's date"}).first().scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(output,'queue-cli-390.png')});
  console.log(JSON.stringify({result:result&&{id:result[0],status:result[1].status,reply:result[1].reply,claimedAt:result[1].claimedAt,finishedAt:result[1].finishedAt},elapsedSeconds:Math.round((Date.now()-start)/1000),visibleTestStatus:await page.locator('#view .card').filter({hasText:"reply with today's date"}).first().locator('.pill').textContent()}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
