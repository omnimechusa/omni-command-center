'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../..',name),'utf8').replace(/\r\n/g,'\n');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const baseline=require('./baseline.json');
const rows=new Map();
for(const line of read('RULES.md').split('\n')){
  if(!line.startsWith('- ')||!line.includes(' | '))continue;
  const [id,date,status,source,...body]=line.slice(2).split(' | ');
  assert(!rows.has(id),'Duplicate instruction '+id);
  assert(/^\d{4}-\d\d-\d\d/.test(date)&&source&&body.join('').trim(),id);
  rows.set(id,{line,status});
}
// A source lock detects edits even on a route without a connected test account.
// It is not a substitute for browser assertions or proof of private data.
const changes=[];
for(const [id,hash] of Object.entries(baseline.rules)){
  const row=rows.get(id);
  assert(row,'Missing instruction '+id);
  if(digest(row.line)!==hash)changes.push(id);
}
for(const [id,row] of rows)if(row.status==='LOCKED')assert(baseline.rules[id],'New rule needs coverage '+id);
assert.deepEqual(changes,[],'Review changed instructions against their dated sources');
const index=read('index.html');
const scripts=[...index.matchAll(/<script[^>]*src="([^"?]+)\?[^"]*"/g)].map(m=>m[1]).filter(x=>!x.includes('://'));
const code=scripts.map(read).join('\n');
for(const id of ['top','tabs','sub','view'])assert.equal(index.split('id="'+id+'"').length,2,id);
for(const name of ['paintNav','drawer18','setDrawer33']){
  assert.equal((code.match(new RegExp('function\\s+'+name+'\\s*\\(','g'))||[]).length,1,name);
  assert(!new RegExp('(?:^|[;{}\\s])'+name+'\\s*=(?!=)').test(code),'Second owner for '+name);
}
assert(!/jump-menu34|data-jump34/.test(code),'Retired jump menu');
for(const asset of index.matchAll(/(?:src|href)="([^"?]+)\?/g)){
 if(/^(?:app\d+.*\.js|round\d+.*\.css)$/.test(asset[1]))assert(baseline.layers.includes(asset[1]),'New numbered layer '+asset[1]);
}
const mail=read('cc-ui/email.js');
for(const term of ["finance/billing-signature38.json","billingAllowed=()=>CCProfiles.owner()","boardRead18(billingPath)","'boards/'+billingPath","billing-identity38","Preview"])assert(mail.includes(term),term);
assert(!/Billing@|906-7700/i.test(mail),'Private identity in public code');
const changed=[];
for(const [file,entry] of Object.entries(baseline.sources)){
 if(digest(read(file))!==entry.sha)changed.push({file,affectedRules:entry.ids});
}
assert.deepEqual(changed,[],'Check affected locked rules before accepting a source change');
console.log('Preservation checks:',Object.keys(baseline.rules).length,'locked instructions,',Object.keys(baseline.sources).length,'source files. Single frame and private billing contracts passed.');
