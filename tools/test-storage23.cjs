const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Storage{
 constructor(){this.values=new Map();}
 setItem(k,v){throw new DOMException('Disk full','QuotaExceededError');}
 getItem(k){return this.values.get(k)??null;}
 removeItem(k){this.values.delete(k);}
 clear(){this.values.clear();}
}
(async()=>{
 let purges=0;const local=new Storage(),ctx={Storage,localStorage:local,console:{info(){},warn(){}},navigator:{storage:{estimate:async()=>({usage:100,quota:100})}},caches:{keys:async()=>['old-data'],delete:async()=>{purges++;}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('lib/storage23.js','utf8'),ctx);
 assert.doesNotThrow(()=>local.setItem('msal.test','token'));assert.equal(local.getItem('msal.test'),'token');await ctx.CCStorage23.purgeOnce();await ctx.CCStorage23.purgeOnce();assert.equal(purges,1);assert(!ctx.CCStorage23.preference('c.inbox'));assert(!ctx.CCStorage23.preference('badge'));assert(ctx.CCStorage23.preference('route'));
 const source=fs.readFileSync('app.js','utf8');const data=source.split('async function data(')[1].split('/* ---------------- loaders')[0];assert(!data.includes('store.set'));assert(source.includes("cacheLocation: 'localStorage'"));
 const auth=require('../lib/auth23.js');let calls=0;global.CCStorage23={isQuota:e=>e.errorCode==='cache_quota_exceeded',purgeOnce:async()=>{}};
 const result=await auth.acquire({acquireTokenSilent:async()=>{if(++calls===1)throw Object.assign(new Error('full'),{errorCode:'cache_quota_exceeded'});return {accessToken:'success-after-purge'};}},{username:'quota@example.test'},['User.Read'],local,'/');assert.equal(result,'success-after-purge');assert.equal(calls,2);delete global.CCStorage23;
 console.log('PASS storage: throwing writes fall back to memory, purge once, token retry, no persisted feed data, persistent MSAL token cache');
})().catch(e=>{console.error(e);process.exitCode=1;});
