// Actual own-drive tool bridge, guarded Graph stub; no network or credentials.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 const c={console,Map,Set,JSON,encodeURIComponent,decodeURIComponent,Error,ROOT:'Open Construction Projects/Claude outputs',C:{paths:{boards:'Open Construction Projects/Claude outputs/boards'}},safeJSON:JSON.parse,missing:e=>e.status===404};c.window=c;vm.createContext(c);
 for(const file of ['teams21','profiles18'])vm.runInContext(fs.readFileSync('lib/'+file+'.js','utf8'),c);
 const docs=new Map(),calls=[];c.rpcOp=async(op)=>op==='list'?[{name:'prior.json',type:'file',uri:'old-retained'}]:null;c.spText=async()=>'{"legacy":true}';
 c.gw=async(path,opt,scopes)=>{c.CCProfiles.assertRead(path,opt);calls.push({path,method:opt.method,scopes});if(opt.method==='PUT'){docs.set(path,opt.body);return {};}return {id:'own-folder'};};
 c.g=async path=>{c.CCProfiles.assertRead(path);if(path.includes('/children')){const prefix=path.split(':/children')[0]+'/';return {value:[...docs.keys()].filter(k=>k.startsWith(prefix)&&!k.slice(prefix.length).split(':/')[0].includes('/')).map(k=>({id:k,name:decodeURIComponent(k.slice(prefix.length).split(':/')[0]),size:docs.get(k).length,file:{}}))};}if(docs.has(path))return docs.get(path);throw Object.assign(Error('404'),{status:404});};
 vm.runInContext(fs.readFileSync('lib/team-drive27.js','utf8'),c);
 for(const person of ['lucas','josh','jack','tim']){
  const p=c.CCTeams21.profile(person);c.CCProfiles.set(p,p.email);const path='boards/'+person+'/tool-runs/loadcalc/result.json';
  await c.rpcOp('write',{path,content:JSON.stringify({person,value:17})});const rows=await c.rpcOp('list',{path:'boards/'+person+'/tool-runs/loadcalc'});assert(rows.some(r=>r.name==='prior.json'));
  const own=rows.find(r=>r.name==='result.json');assert(own,'Own-drive saved result must be listed');assert.equal(JSON.parse(await c.rpcOp('readUri',{uri:own.uri})).person,person);
  await assert.rejects(c.rpcOp('readUri',{uri:own.uri.replace(encodeURIComponent(p.email),encodeURIComponent('other@example.test'))}));
 }
 assert(calls.filter(c=>c.method==='PUT').every(c=>c.scopes.join(',')==='Files.ReadWrite'));console.log('PASS own-drive tool write/list/reopen, retained legacy files and foreign-seat refusal for four profiles.');
})().catch(e=>{console.error(e);process.exitCode=1;});
