// Real private feeds; all UI actions write only to the existing TEMP overlay.
const h=require('./parity-local.cjs'),{chromium}=require('playwright'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const out=path.join(os.homedir(),'Omni Mechanical Inc','OmniMech - Documents','Open Construction Projects','Claude outputs','spendwatch-send','shots-round2d');
(async()=>{
  await fs.mkdir(out,{recursive:true});await fs.mkdir(h.privateDir,{recursive:true});
  await new Promise(r=>h.server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),results=[];
  async function prepare(page,surface){
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
    await page.exposeFunction('__localIO',q=>h.io(surface,q));await page.addInitScript(h.bootstrap);
    await page.route('**/*',r=>r.request().url().startsWith(origin)||/^(data:|blob:)/.test(r.request().url())?r.continue():r.abort());return errors;
  }
  try{
    for(const width of [390,1440]){
      const page=await browser.newPage({viewport:{width,height:width===390?844:1000}}),errors=await prepare(page,'spend-departments-'+width);
      await page.goto(origin+'/app/?demo');await page.waitForTimeout(600);
      await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=scopedToken=writeToken=async()=> 'local-no-credential';});
      await page.evaluate(async()=>{await spendBadges();});const counts={};
      for(const [section,dept] of [['construction','Construction'],['service','Service']]){
        for(const sub of ['spflags','sprecs']){
          await page.evaluate(async({section,sub})=>{cur.tab=section;cur.sub[section]=sub;await render();},{section,sub});
          assert((await page.locator('#view').innerText()).includes(dept+' Spend Watch'));
          await page.screenshot({path:path.join(out,width+'-'+section+'-'+sub+'.png')});
        }
        counts[section]=await page.evaluate(async({section,dept})=>{
          const s=OmniSpend.department(await spendLoad(),dept);
          return {flags:s.flags.length,unassigned:s.unassigned.flags.length,badge:BADGE[section+'_spflags'],recs:s.recs.length,recBadge:BADGE[section+'_sprecs'],history:s.history.length};
        },{section,dept});
        assert.equal(counts[section].badge,counts[section].flags+counts[section].unassigned);
      }
      await page.evaluate(async()=>{cur.tab='construction';cur.sub.construction='spflags';await render();});
      const group=page.locator('[data-spend-unassigned]');assert.equal(await group.count(),1);assert.equal(await group.evaluate(el=>el.open),false);
      await group.locator(':scope > summary').click();
      const button=group.locator('[data-x="spendAction"][data-action="ok"]').first(),key=await button.getAttribute('data-key');await button.click();await page.waitForTimeout(200);
      const after=await page.evaluate(async key=>{
        const s=await spendLoad();return ['Construction','Service'].map(dept=>({dept,stillOpen:OmniSpend.department(s,dept).unassigned.flags.some(f=>f.key===key)}));
      },key);assert(after.every(x=>!x.stillOpen),'One shared decision must affect both departments');
      // Approving the shared recommendation updates both views and badges.
      await page.evaluate(async()=>{cur.sub.construction='sprecs';await render();});
      await page.locator('[data-x="spendRec"][data-id="C2-amazon-split"][data-action="approved"]').click();await page.waitForTimeout(200);
      const sharedRec=await page.evaluate(async()=>{const s=await spendLoad();return ['Construction','Service'].map(dept=>OmniSpend.department(s,dept).recs.find(r=>r.id==='C2-amazon-split').status);});assert.deepEqual(sharedRec,['approved','approved']);
      await page.evaluate(async()=>{cur.sub.construction='spflags';await render();});
      const aggregate=await page.evaluate(async()=>OmniSpend.department(await spendLoad(),'Construction').flags.find(f=>f.decisionKey));
      if(aggregate){
        for(const b of await page.locator('[data-x="spendAction"][data-action="ok"]').all())if(await b.getAttribute('data-key')===aggregate.key){await b.click();break;}
        await page.waitForTimeout(200);
        const decisions=await page.evaluate(async()=>await spJSON(spendPaths('decisions'),'no-store'));
        assert.equal(decisions.keys[aggregate.decisionKey].status,'ok');
        assert(!decisions.keys[aggregate.key],'Split card must write the unchanged parent decision key');
      }
      await page.evaluate(()=>{account={username:'engineering@omnimechusa.com'};CCProfiles.set({...CCProfiles.roles.service,role:'service',email:account.username},account.username);});
      assert(await page.evaluate(()=>['construction','service'].every(s=>!subsOf(s).some(t=>['spflags','sprecs','spend'].includes(t[0])))));
      assert.deepEqual(errors,[]);results.push({surface:'app',width,counts,sharedDecision:true,sharedRecommendation:true,engineeringDenied:true});await page.close();
    }
    const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=await prepare(page,'spend-departments-artifact');
    await page.goto(origin+'/artifact/');await page.waitForTimeout(800);if(await page.locator('#ccOpenAnyway').count())await page.locator('#ccOpenAnyway').click();
    await page.waitForFunction(()=>window.CC_SECTIONS?.Construction?.__swWrapped&&window.CC_SECTIONS?.Service?.__swWrapped);
    for(const section of ['Construction','Service']){
      await page.locator('#top [data-top="'+section+'"]').click();await page.locator('#subs [data-sub="sw-flags"]').click();
      await page.waitForTimeout(600);await page.waitForFunction(()=>document.querySelector('#main')?.innerText.includes('Spend Watch - Flags'));
      assert((await page.locator('#main').innerText()).includes(section+' Spend Watch'));
      const unknown=page.locator('[data-spend-unassigned]');assert.equal(await unknown.count(),1);assert.equal(await unknown.evaluate(el=>el.open),false);
      await page.screenshot({path:path.join(out,'1440-artifact-'+section+'-flags.png')});
      await page.locator('#subs [data-sub="sw-recs"]').click();await page.waitForTimeout(200);
      assert((await page.locator('#main').innerText()).includes(section+' Spend Watch - Purchasing recommendations'));
      await page.screenshot({path:path.join(out,'1440-artifact-'+section+'-recs.png')});
    }
    assert.deepEqual(errors,[]);results.push({surface:'artifact',width:1440,construction:true,service:true,tomGate:true});await page.close();
    await fs.writeFile(path.join(out,'acceptance.json'),JSON.stringify({ok:true,results,temp:h.privateDir},null,2));console.log(JSON.stringify({ok:true,results}));
  }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
