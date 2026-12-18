const assert=require('node:assert/strict'),fs=require('node:fs'),c=require('../lib/command24.js');
const folders=[{id:'personal',name:'Personal'},{id:'thread',name:'Thread'},{id:'draft',name:'Draft'},{id:'learn',name:'Learned'},{id:'predict',name:'Project'}];
const model={mapping:{'sender:a@example.test':{folderId:'learn',folderName:'Learned'}}};
let ranked=c.folderSuggestions({folders,subject:'Job 12345',sender:'a@example.test',history:[folders[1]],draft:folders[2],model,predictor:{folder:folders[4]},learn:[{sender:'a@example.test',folderId:'last'}]});
assert.deepEqual(ranked.map(r=>r.id),['thread','draft','learn']);assert.equal(c.folderSuggestions({folders,history:[{id:'inbox',name:'Inbox'},{id:'child',path:'Inbox/Project'}]})[0].id,'child');
ranked=c.folderSuggestions({folders,subject:'InnSpace',sender:'a@example.test',predictor:{folder:folders[4]},learn:[{sender:'a@example.test',folderId:'last'}]});assert.equal(ranked[0].id,'predict');
assert.equal(c.folderSuggestions({folders,subject:'fantasy lineup',sender:'a@example.test',history:[folders[1]],draft:folders[2]})[0].id,'personal');
const reviewed={folders,subject:'Invoice without literal job number',sender:'a@example.test',draftedBy:'pc-codex/gpt-6-luna',history:[folders[1]],model,predictor:{folder:folders[4]}};assert.deepEqual(c.folderSuggestions(reviewed),[],'A reviewed blank must stay blank despite legacy guesses');assert.deepEqual(c.folderSuggestions({...reviewed,draft:folders[2]}).map(r=>r.id),['draft'],'A reviewed folder must remain authoritative');
assert.deepEqual(c.exchange([{sender:'assistant',text:'old'},{sender:'human',text:'latest'},{sender:'assistant',text:'part 1'},{sender:'assistant',content:[{type:'text',text:'part 2'}]}]),{human:'latest',assistant:'part 1\n\npart 2',assistants:['part 1','part 2']});
assert(c.needsChat({s:'you'}));assert(!c.needsChat({s:'you',moving:true}));assert(!c.needsChat({s:'claude'}));
for(const [key,home] of [['myweek','construction/todo'],['who-is-where','construction/week'],['orders','construction/leadtime'],['permits','permits/permits'],['team-score','bonus/construction']])assert.equal(c.wrapHome(key).join('/'),home);
assert.equal(c.workday('2026-12-19'),'2026-12-21');assert.equal(c.workday('2026-12-20'),'2026-12-21');
const sales={docs:{old:{due:'2026-12-01',estimator:'Tom',proposal:{sent:{date:'2026-12-01'}}},future:{due:'2027-01-01',estimator:'Tom'},due:{due:'2026-12-14',estimator:'Tom'},other:{due:'2026-12-14',estimator:'Lucas'},decision:{needsTom:true,estimator:'Tom'}}};assert.deepEqual(c.salesNeeds(sales,'2026-12-14').map(r=>r.id),['due','decision']);
const script=fs.readFileSync('app24.js','utf8');assert(script.includes("['today','Today'],['email','Email'],['work','Work'],['personal','Personal'],['todo','To Do'],['admin','Mgmt To Do']"));
assert(script.includes('Tap again to save draft'));assert(script.includes("if(!owner()&&!window.CCTeamData24)return original.command_email()"));assert(script.includes('core.unique'));
assert(!/\/send\b|\/replyAll['"]|\/reply['"]/.test(script),'R24 must not send email');
assert(fs.readFileSync('app.js','utf8').includes('return CCAuth23.fileWrite(pca,account,sessionStorage,authRedirectUri())'));
const jb=fs.readFileSync('cc/jobboard/view.js','utf8');assert(jb.includes("var tries = dirs, i = 0"));assert(jb.includes('x.size > 0'));assert(jb.includes('no_complete_publish'));assert(!jb.includes('if(i >= tries.length) return dirs[0]'));
console.log('PASS R24: folder precedence/fantasy, full chat exchange, owner action badges, wrap homes, weekend protection, draft-only actions, consent path and complete publish selection');
(async()=>{
 const auth=require('../lib/auth23.js'),account={username:'tcm@omnimechusa.com'},storage={getItem:()=>null,setItem:()=>{}};
 let redirects=0;const attempts=[];
 const pca={acquireTokenSilent:async({scopes})=>{attempts.push(scopes[0]);return {accessToken:'already-granted'};},acquireTokenRedirect:async()=>{redirects++;}};
 assert.equal(await auth.fileWrite(pca,account,storage,'https://example.test/'),'already-granted');assert.deepEqual(attempts,['Files.ReadWrite.All']);assert.equal(redirects,0);
 // R27: own-drive Files.ReadWrite is never a fallback for shared owner files.
 auth.reset();pca.acquireTokenSilent=async()=>{throw Object.assign(new Error('consent'),{errorCode:'consent_required'});};pca.acquireTokenRedirect=async request=>{redirects++;assert.deepEqual(request.scopes,['Files.ReadWrite.All']);assert.equal(request.prompt,'select_account');};
 await assert.rejects(()=>auth.fileWrite(pca,account,storage,'https://example.test/'),e=>e.redirectPending23);await assert.rejects(()=>auth.fileWrite(pca,account,storage,'https://example.test/'),e=>e.needsSignIn);assert.equal(redirects,1);
 console.log('PASS R24 file writes: existing consent reused, shared-owner scope (R27 overrides narrow fallback), one account-picker redirect, no consent loop');
})().catch(e=>{console.error(e);process.exitCode=1});
