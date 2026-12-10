// Explicitly requested data/setup only. No website/add-on/tool-source uploads.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.OMNI_OUTPUTS||path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('lib/profiles18.js','utf8'),ctx);
const people=path.join(root,'boards/people');fs.mkdirSync(people,{recursive:true});
const roles=ctx.CCProfiles.roles;
fs.writeFileSync(path.join(people,'roles.json'),JSON.stringify({updatedAt:new Date().toISOString(),roles},null,2));
const profile={name:'Tom Mitchell',email:'tcm@omnimechusa.com',role:'owner',tabs:roles.owner.tabs,todoList:'Tom Current To Do',mailbox:'self',claudeSeat:'tcm@',dataScope:{departments:[],estimator:''},finance:true,created:new Date().toISOString(),by:'Tom · Round 18'};
const file=path.join(people,profile.email+'.json');
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
fs.writeFileSync(file,JSON.stringify({...profile,...previous,tabs:roles.owner.tabs},null,2));
console.log('Tom owner profile and role presets ready; shared application code unchanged.');
