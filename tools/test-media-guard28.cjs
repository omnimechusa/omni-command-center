const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const c={};vm.createContext(c);for(const name of ['teams21','profiles18'])vm.runInContext(fs.readFileSync('lib/'+name+'.js','utf8'),c);
 const {authorizeRead}=await import(pathToFileURL(path.resolve('hub/src/profiles.js'))),{fileWriteRules}=await import(pathToFileURL(path.resolve('hub/src/actions.js')));
 const base='Open Construction Projects/Claude outputs/boards/',media=base+'cc/fieldreports-media.json';let checks=0;
 const denied=[base+'cc',base+'cc/fieldreports-media.json.bak',base+'cc/fieldreports-media.json/private.json',base+'cc/replyq.json',base+'cc/chats.json',base+'cc/fieldreports-media-private.json'];
 for(const person of ['lucas','josh','jack','tim']){
  const profile=c.CCTeams21.profile(person);c.CCProfiles.set(profile,profile.email);
  assert.equal(c.CCProfiles.scoped('cc/fieldreports-media.json'),'cc/fieldreports-media.json');
  assert.equal(c.CCProfiles.scoped('cc/chats.json'),person+'/chats.json');
  assert.doesNotThrow(()=>c.CCProfiles.assertRead(media));
  assert.doesNotThrow(()=>c.CCProfiles.assertRead('/drives/selected/root:/'+media.split('/').map(encodeURIComponent).join('/')+':/content'));
  assert.equal(authorizeRead(profile,media),media);
  for(const p of denied){assert.throws(()=>c.CCProfiles.assertRead(p),/permit/);assert.throws(()=>authorizeRead(profile,p),e=>e.status===403);checks+=2;}
  for(const method of ['PUT','POST','PATCH','DELETE']){assert.throws(()=>c.CCProfiles.assertRead(media,{method,body:{docs:{}}}),/permit/);checks++;}
  const rules=fileWriteRules(profile);assert(!rules.paths.includes(media)&&!rules.patterns.some(p=>new RegExp(p).test(media)));checks+=6;
 }
 for(const area of ['construction','service',null]){
  const profile={email:'guard-check@example.test',role:'custom',finance:false,tabs:{command:['today'],...(area?{[area]:['field']}: {})}};
  c.CCProfiles.set(profile,profile.email);if(area){assert.doesNotThrow(()=>c.CCProfiles.assertRead(media));assert.equal(authorizeRead(profile,media),media);}else{assert.throws(()=>c.CCProfiles.assertRead(media),/permit/);assert.throws(()=>authorizeRead(profile,media),e=>e.status===403);}checks+=2;
 }
 console.log('PASS media guard: '+checks+' client/core boundaries; exact operating shared index, canonical team routing, no CC siblings or writes. No live team-token claim.');
})().catch(e=>{console.error(e);process.exitCode=1;});
