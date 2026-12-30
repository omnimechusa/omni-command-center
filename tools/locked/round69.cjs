'use strict';
// Synthetic only. Every bid and quote card asks where it came from, and the lead log shows with counts by source.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n'),S=require('../../lib/lead-sources.js');
for(const id of ['R69-1','R69-2'])assert(read('RULES.md').includes('- '+id+' |'));
const merged=S.merge({docs:{a:{source:'Unknown',setBy:'claude 1',_at:'3'},b:{source:'Referral',confirmed:true,setBy:'fixture-owner',_at:'5'}},sources:['Referral','Unknown']},{docs:{a:{source:'Social',_by:'fixture-mate',_at:'2'},b:{source:'Social',_by:'fixture-mate',_at:'4'},c:{source:'Social',_by:'fixture-mate',_at:'1'}}});
assert.equal(merged.docs.a.source,'Social','a person beats a guess');assert.equal(merged.docs.b.source,'Referral','the newest answer from a person wins');assert.equal(merged.docs.c.confirmed,true);
assert(S.needs({source:'Referral'}));assert(S.needs(undefined));assert(!S.needs({source:'Referral',confirmed:true}));assert(S.missing({source:'Unknown',confirmed:true}));
assert(read('app18.js').includes('CCLeadSources?.picker({id:CCLeadSources.quoteKey(q)'),'service quotes ask too');assert(read('app34.js').includes('CCLeadSources.page()'));
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()==='https://board.example/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html><body class="cc-design" data-frame39="sales"><main id="view"></main></body></html>'}):r.abort());
 await page.goto('https://board.example/');for(const css of ['styles.css','shell31.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(css)});
 await page.evaluate(()=>{
  const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.__db={'marketing/bid-sources':{docs:{b2:{source:'Bid site',confirmed:false,setBy:'claude 1'},b3:{source:'Referral',confirmed:true,setBy:'fixture-owner',detail:'Fixture friend'}}},'marketing/leads-log':{updatedAt:'2026-12-30T08:00:00Z',docs:{l1:{date:'2026-12-29',channel:'Email',what:'Fixture <b>quote</b>',source:'Referral',verdict:'real'},l2:{date:'2026-12-28',channel:'Call',what:'Ad call',source:'Unknown',verdict:'junk'}}},'proposal/crm':{docs:{k1:{bid_id:'b1',kind:'new opportunity'}}}};
  window.__queued=[];window.__calls=[];window.__toast=[];
  Object.assign(window,{esc:e,view:document.getElementById('view'),cur:{tab:'sales'},sub:()=>'construction',todayYMD:()=>'2026-12-30',when:s=>String(s||''),toast:m=>__toast.push(m),
   CCProfiles:{epoch:1,email:'fixture-owner',profile:{dataRoot:'mate'},isOwner:true,owner(){return this.isOwner;},stable(){},get cacheKey(){return this.email;}},CCSales31:{edit:true,canEdit(){return this.edit;}},
   docsOf:j=>Object.entries(j?.docs||{}).map(([id,v])=>({...v,id})),bName:b=>b.title,bOpen:()=>true,L:{bids:async()=>({docs:Object.fromEntries(['b1','b2','b3'].map(id=>[id,{title:'Bid '+id,gc:'GC <i>x</i>',estimator:'Pat'}]))})},
   dbLoad:async(k,c)=>structuredClone(__db[k+'/'+c]||{docs:{}}),dbUpdate:async(k,c,id,p)=>{const f=__db[k+'/'+c]||={docs:{}};f.docs[id]={...f.docs[id],...p,_at:'2026-12-30T09:00:00Z'};},
   CCTeamDrive27:{queue:async(kind,r)=>{__queued.push([kind,r]);}},sData:async()=>({bids:[]}),sBidCard:b=>'<div class="card"><div class="t">'+e(b.title)+'</div><div class="acts"><button>Go</button></div></div>',
   X:Object.fromEntries(['bchat','bsold','bidDisposition12','crm'].map(k=>[k,async d=>{__calls.push([k,d.id]);}]))});
  window.draw=async()=>{await sData();const j=await L.bids();view.innerHTML=docsOf(j).map(b=>sBidCard(b)).join('');};
 });
 for(const js of ['cc-ui/core.js','lib/lead-sources.js'])await page.addScriptTag({content:read(js)});
 await page.evaluate(()=>draw());
 assert.equal(await page.locator('[data-lead-source69]').count(),3);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no sideways scroll at '+width);
 assert.match(await page.locator('[data-lead-source69=b1]').innerText(),/Needs a source/);assert.match(await page.locator('[data-lead-source69=b2]').innerText(),/Is this right/);assert.equal(await page.locator('[data-lead-source69=b3] .source-ask69').count(),0);
 if(process.env.SHOT)await page.screenshot({path:'/tmp/r69-cards-'+width+'.png'});
 await page.evaluate(async()=>{await X.bchat({id:'b1'});await X.bsold({id:'b1'});await X.bidDisposition12({id:'b1',kind:'bidding'});await X.crm({id:'k1',a:'approved'});});
 assert.deepEqual(await page.evaluate(()=>__calls),[],'nothing moves without a source');
 await page.evaluate(async()=>{await X.bchat({id:'b1',chat:'x'});await X.bidDisposition12({id:'b1',kind:'not_bidding'});await X.crm({id:'k1',a:'skipped'});await X.bsold({id:'b3'});});assert.equal((await page.evaluate(()=>__calls)).length,4);
 await page.fill('[data-source-detail69=b1]','A <friend>');await page.selectOption('[data-source-pick69=b1]','Referral');await page.waitForFunction(()=>__db['marketing/bid-sources'].docs.b1?.confirmed===true);
 assert.deepEqual(await page.evaluate(()=>{const r=__db['marketing/bid-sources'].docs.b1;return [r.source,r.detail,r.setBy,r.title];}),['Referral','A <friend>','fixture-owner','Bid b1']);
 await page.evaluate(()=>X.leadSourceYes69({id:'b2'}));assert.equal(await page.evaluate(()=>__db['marketing/bid-sources'].docs.b2.confirmed),true);
 await page.evaluate(()=>X.bsold({id:'b1'}));assert.equal((await page.evaluate(()=>__calls)).length,5,'moves once it has a source');
 // A teammate goes through the shared writer, never the shared file.
 await page.evaluate(async()=>{CCProfiles.isOwner=false;CCProfiles.email='fixture-mate';await CCLeadSources.save('quote-7','Social','');});
 const [kind,request]=(await page.evaluate(()=>__queued))[0];assert.equal(kind,'sales-requests');assert.equal(request.collection,'lead-sources');assert.equal(request.operations[0].patch.source,'Social');assert.equal(await page.evaluate(()=>__db['marketing/bid-sources'].docs['quote-7']),undefined);
 await page.evaluate(()=>{CCSales31.edit=false;});assert.match(await page.evaluate(()=>CCLeadSources.save('b1','Social','').then(()=>'',e=>e.message)),/Only Tom/);
 await page.evaluate(async()=>{view.innerHTML=await CCLeadSources.page();});const text=await page.locator('#view').innerText();
 assert.match(text,/Lead log/i);assert.match(text,/1 lead since/);assert((await page.locator('#view').innerHTML()).includes('Fixture &lt;b&gt;'));assert.equal(await page.locator('table tbody tr').count(),2);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'lead page fits at '+width);assert.deepEqual(errors,[]);if(process.env.SHOT)await page.screenshot({path:'/tmp/r69-'+width+'.png',fullPage:true});await page.close();
}console.log('round69 ok');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
