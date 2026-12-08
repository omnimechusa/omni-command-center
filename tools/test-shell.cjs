const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const version=fs.readFileSync('sw.js','utf8').match(/omni-cc-v(\d+)/)[1];
const handlers={},removed=[],loaded=[];
const ctx={URL,Set,Promise,Request,Response,self:{registration:{scope:'https://example.invalid/omni-command-center/'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>({addAll:async items=>loaded.push(...items)}),keys:async()=>['omni-cc-v'+(Number(version)-1),'omni-cc-v'+version,'unrelated'],delete:async key=>removed.push(key)}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),ctx);let pending;handlers.install({waitUntil:p=>pending=p});
(async()=>{await pending;assert(loaded.length>30);for(const req of loaded){const file=decodeURIComponent(new URL(req.url).pathname.replace('/omni-command-center/',''));assert(fs.existsSync(file),file);}
handlers.activate({waitUntil:p=>pending=p});await pending;assert.deepEqual(removed,['omni-cc-v'+(Number(version)-1)]);const html=fs.readFileSync('index.html','utf8');assert(html.includes('>v'+version+'<'));assert(!new RegExp('\\?v=(?!'+version+'\\b)\\d+').test(html));console.log(`PASS v${version} shell: ${loaded.length} cache files exist, entry URL valid, only obsolete Omni cache removed, visible version matches`);
})().catch(e=>{console.error(e);process.exitCode=1;});
