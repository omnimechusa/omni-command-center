// R61-S6: saved copies stay inside their share of the tab's storage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8'),start=source.indexOf('const CCStart61='),end=source.indexOf('window.fetch=async function(',start);
assert(start>0&&end>start);
const rows=new Map(),cap=5242880,size=()=>[...rows].reduce((n,[k,v])=>n+k.length+v.length,0);
const storage=new Proxy({
 getItem:k=>rows.has(k)?rows.get(k):null,
 setItem(k,v){const next=size()-(rows.has(k)?k.length+rows.get(k).length:0)+k.length+v.length;if(next>cap)throw Object.assign(Error('full'),{name:'QuotaExceededError'});rows.set(k,v);},
 removeItem:k=>rows.delete(k)
},{ownKeys:()=>[...rows.keys()],getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true,value:1})});
for(let i=0;i<50;i++)rows.set('omni.r61.old|'+i,'y'.repeat(100000));
rows.set('signin.keep','1');rows.set('omni.r61.profile.fake','p');
const context={window:{},sessionStorage:storage,CCProfiles:{cacheKey:'fake',epoch:1},cur:{},sub(){},setTimeout,clearTimeout,performance};
vm.runInNewContext(source.slice(start,end)+';this.store61=CCStart61;',context);
assert(size()<1600000,'an overfull tab heals on load');
assert(rows.has('signin.keep')&&rows.has('omni.r61.profile.fake'),'sign-in and profile keys stay');
for(let i=0;i<200;i++)context.store61.saved('d'+i,'z'.repeat(90000));
assert(size()<3600000,'total stays capped: '+size());
context.store61.saved('huge','z'.repeat(900000));assert.equal(context.store61.saved('huge'),null,'one large copy is not stored');
context.store61.saved('small',{a:1});assert.equal(context.store61.saved('small').a,1);
console.log('PASS R61-S6 saved copies heal a full tab, stay capped and keep the sign-in keys.');
