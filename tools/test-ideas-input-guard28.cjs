const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const c={};vm.createContext(c);for(const name of ['teams21','profiles18'])vm.runInContext(fs.readFileSync('lib/'+name+'.js','utf8'),c);
 const {authorizeRead}=await import(pathToFileURL(path.resolve('hub/src/profiles.js')));
 const input='Open Construction Projects/Claude outputs/boards/parking/review-input28.json';
 let checks=0;
 for(const [email,profile] of [
  ['tcm@omnimechusa.com',{email:'tcm@omnimechusa.com',role:'owner',finance:true}],
  ['engineering@omnimechusa.com',{email:'engineering@omnimechusa.com',role:'owner',finance:true}],
  ...Object.entries(c.CCTeams21.people).map(([id,p])=>[p.email,c.CCTeams21.profile(id,p.email)])]){
  c.CCProfiles.set(profile,email);
  if(profile.role==='owner'){assert.doesNotThrow(()=>c.CCProfiles.assertRead(input));assert.equal(authorizeRead(profile,input),input);}
  else{assert.throws(()=>c.CCProfiles.assertRead(input),/permit/);assert.throws(()=>authorizeRead(profile,input),e=>e.status===403);}
  checks+=2;
 }
 console.log('PASS Ideas review-input guard: '+checks+' client/core owner/team boundaries. No library ACL or real team-token claim.');
})().catch(e=>{console.error(e);process.exitCode=1;});
