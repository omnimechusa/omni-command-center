const assert=require('node:assert/strict'),fs=require('node:fs'),a=require('../lib/auth23.js');
const BASE=['User.Read','Mail.Read','Calendars.Read','Tasks.ReadWrite','Files.Read.All','Sites.Read.All'];
assert.deepEqual(a.scopes(BASE,false),BASE);assert(a.scopes(BASE,true).includes('Mail.ReadWrite.Shared'));
(async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},who={username:'tcm@omnimechusa.com'};let redirects=0;
 const pca={acquireTokenSilent:async()=>{throw Object.assign(new Error('AADSTS65001'),{errorCode:'consent_required'})},acquireTokenRedirect:async request=>{redirects++;assert.deepEqual(request.scopes,BASE)}};
 await assert.rejects(()=>a.acquire(pca,who,BASE,storage,'https://example.test/'),e=>e.redirectPending23);
 for(let i=0;i<4;i++)await assert.rejects(()=>a.acquire(pca,who,BASE,storage,'https://example.test/'),e=>e.needsSignIn);
 assert.equal(redirects,1);pca.acquireTokenSilent=async()=>({accessToken:'fixture'});assert.equal(await a.acquire(pca,who,BASE,storage,'https://example.test/'),'fixture');
 const app=fs.readFileSync('app.js','utf8');assert(!app.match(/const SCOPES[^;]*Shared/));assert(app.includes('if(error?.redirectPending23)throw error'));
 const restore=fs.readFileSync('app22.js','utf8');assert(restore.includes("ROOT+'/assistant/todo-snapshot.json'"));assert(!restore.includes("board('cc/todo-mirror.json')"));
 const r23=fs.readFileSync('app23.js','utf8');for(const s of ['ideas','jobsite/needs.json','feeds23.json','feeds overdue'])assert(r23.includes(s));
 console.log('PASS R23: original tcm scopes, shared backup scopes, one redirect per scope/session, post-consent silent success, direct snapshot and required navigation contracts');
})().catch(e=>{console.error(e);process.exitCode=1});
