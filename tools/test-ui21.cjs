process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-21';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__localIO',r=>h.io('r21-'+width,r));
  await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
  await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK&&window.CCLayout21);
  await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'fixture';scopedToken=token;writeToken=token;});
  await page.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();});
  const nav=await page.evaluate(()=>({rect:document.querySelector('#tabs').getBoundingClientRect().toJSON(),icons:document.querySelectorAll('#tabs .main-icon21').length,current:document.querySelector('#tabs [aria-current=page]')?.dataset.tab,overflow:document.documentElement.scrollWidth>innerWidth}));
  assert(nav.icons>=8);assert.equal(nav.current,'command');assert(!nav.overflow);
  if(width===1440){assert(nav.rect.width<=215);assert(nav.rect.left===0);assert(nav.rect.height>=900);}else assert(nav.rect.top>=800);
  const sections=await page.evaluate(()=>{
   cur.tab='construction';cur.sub.construction='field';view.innerHTML='<h2>Field Reports</h2><article class="card fade"><span class="pill">Done</span><div class="t">Fixture finished report</div><p>Preserved body</p></article>';present18();
   const field={chevrons:view.querySelectorAll('summary').length,article:view.querySelector('.card').tagName,body:view.textContent};
   view.innerHTML=fold18('primary-fixture','Primary','<p>Visible content</p>')+fold18('drafts-fixture','Drafts','<p>Secondary content</p>');present18();
   return {field,primary:view.querySelector('[data-list18="primary-fixture"]').open,secondary:view.querySelector('[data-list18="drafts-fixture"]').open};
  });assert.equal(sections.field.chevrons,0);assert.equal(sections.field.article,'ARTICLE');assert(sections.field.body.includes('Preserved body'));assert(sections.primary);assert(!sections.secondary);
  await page.screenshot({path:path.join(h.report,'layout-21-'+width+'.png'),fullPage:true});
  const teamBadges=await page.evaluate(()=>Object.keys(CCTeams21.people).map(person=>{BADGE.command_today=999;const p=CCTeams21.profile(person);CCProfiles.set(p,p.email);paintNav();return {person,command:document.querySelector('#tabs [data-tab=command] .n')?.textContent,finance:!!document.querySelector('#tabs [data-tab=finance] .n'),construction:!!document.querySelector('#tabs [data-tab=construction] .n')};}));for(const b of teamBadges){assert.equal(b.command,'?');assert.equal(b.finance,false);assert.equal(b.construction,true);}
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS R21 browser: desktop sidebar, mobile bottom bar, primary open, secondary closed, single section no chevron, finished cards preserved at both widths');
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
