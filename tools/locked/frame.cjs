'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const expected={
  "command": "today todo email incidents work personal admin status",
  "construction": "week todo materials field visits checkins forms timecards closeout warranty kpis metrics review",
  "service": "dispatch todo materials reports maintenance forms timecards callbacks metrics review",
  "bonus": "commissions bonuses construction service managers",
  "sales": "construction service",
  "finance": "score cash ar collections pl plan paymix",
  "marketing": "site content systems ideas reviews leads",
  "permits": "review insp permits",
  "hr": "uniforms tools people licenses onboarding reviews training library timeoff positions vans scores survey",
  "ideas": "parking others",
  "tools": "hpwh pipe plumb duct weld elec credits codes rebates qr loadcalc gas34 ductulator34 geometry34 fittings34 buildfile34"
};
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [1440,1024,1000,768,390]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='http://localhost')return r.abort();
    if(u.pathname==='/mock.js')return r.fulfill({contentType:'text/javascript',body:'window.MOCK={graph:async()=>({value:[]})}'});
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return r.fulfill({path:file});
   });

   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://localhost/?demo');
   await page.waitForFunction(()=>window.CCUI?.frames);
   // R61-S2 paints saved information first, then fresh information. Measure after the second paint.
   await page.evaluate(async()=>{await window.CCBoot33;const v=document.getElementById('view');let last=Date.now();const o=new MutationObserver(()=>{last=Date.now()});o.observe(v,{childList:true,subtree:true});for(let i=0;i<60&&Date.now()-last<700;i++)await new Promise(r=>setTimeout(r,100));o.disconnect();});
   const checks=await page.evaluate(async expected=>{
    await window.CCBoot33;
    const fail=[],check=(v,title)=>{if(!v)fail.push(title)};
    const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
    const main=q('#tabs'),row=q('#sub'),header=q('#top');
    // R41-0, R41-6a/b. Exercise the same owners with a three-digit badge and styled email.
    const sample=document.createElement('div');
    sample.className='cc-email-card';
    sample.innerHTML='<div class="mailbody">Text <span style="color:darkblue">Signature</span><span style="color:lightgray">Faint</span><a href="#">Link</a></div><textarea>Draft</textarea>';
    q('#view').append(sample);
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const lum=c=>c.match(/\d+/g).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0);
    for(const el of sample.querySelectorAll('.mailbody,span,a,textarea')){
      const bg=getComputedStyle(el.closest('.mailbody')||el).backgroundColor;
      check(!bg.includes('rgba')&&(lum(bg)+.05)/(lum(getComputedStyle(el).color)+.05)>=4.5,'email contrast '+el.tagName+' '+bg+' '+getComputedStyle(el).color);
    }
    check(getComputedStyle(sample.querySelector('span')).color==='rgb(0, 0, 139)','signature ink');
    sample.remove();
    // Exercise the exact add rows from all four renderers without submitting.
    const inputs=document.createElement('div');
    for(const file of ['app.js','app2.js','app5.js','team24.js']){
      const src=await (await fetch('/'+file)).text();
      const start=src.indexOf('<input id="newTask"');
      const row=document.createElement('div');row.className='addrow';
      row.innerHTML=src.slice(start,src.indexOf('<button',start));
      inputs.append(row);
    }
    document.body.prepend(inputs);
    for(const r of inputs.children){
      const title=r.querySelector('#newTask'),box=r.querySelector('#newDue');
      title.value='Call on 12/26/26';title.dispatchEvent(new Event('input',{bubbles:true}));
      check(box.value==='2026-12-28'&&r.querySelector('output').textContent.includes('Monday'),'R45 date before Add');
      box.value='2027-01-09';box.dispatchEvent(new Event('change',{bubbles:true}));
      title.value='Keep wording TOMORROW';title.dispatchEvent(new Event('input',{bubbles:true}));
      check(box.value==='2027-01-11'&&title.value==='Keep wording TOMORROW','R45 manual choice');
    }
    inputs.remove();
    for(const side of ['left','right'])check(CCStorage23.preference('panelWidth.'+side),'R45 retain widths');
    let routes=0;
    for(const person of [null,...Object.keys(CCTeams21.people)]){
      if(person){const p=CCTeams21.profile(person);CCProfiles.set(p,p.email);window.CCTeamConfigure24?.();}
      paintNav();
      const widths=new Set();
      for(const button of all('#tabs [data-tab]')){
        const name=button.querySelector('[data-main-label]');
        const badge=document.createElement('span');badge.className='n';badge.textContent='888';button.append(badge);
        const box=button.getBoundingClientRect(),tag=badge.getBoundingClientRect(),range=document.createRange();
        range.selectNodeContents(name);
        const text=range.getBoundingClientRect();
        widths.add(Math.round(box.width));
        check(text.width>0&&text.left>=box.left-1&&text.right<=box.right+1&&text.bottom<=box.bottom+1&&text.top>=box.top-1,'overflow '+button.dataset.tab+' '+[box.width,text.left-box.left,text.width,box.height,text.bottom-box.top]);
        check(text.top>=tag.bottom-1||text.right<=tag.left,'badge '+button.dataset.tab+' '+[text.top-box.top,tag.bottom-box.top]);
        badge.remove();
      }
      check(innerWidth<900||widths.size===1,'unequal sidebar buttons');
      const areas=all('#tabs [data-tab]').map(b=>b.dataset.tab);
      check(areas.length>0,'missing main rail');
      check(!person||!q('#boards-admin18'),'owner controls leaked');
      for(const area of areas){
        check(CCProfiles.allowedTab(area),'permission '+area);
        const keys=subsOf(area).map(r=>r[0]).filter(k=>area==='command'||k!=='act');
        if(person&&area==='command')check(!keys.includes('status'),'R57 owner-only status');
        if(person&&area==='bonus')check(!keys.includes('bonuses')&&!keys.includes('commissions'),'R45 private tabs');
        if(!person&&expected[area])check(keys.join(' ')===expected[area],area+' order '+keys.join(' '));
        for(const key of keys){
          cur.tab=area;cur.sub[area]=key;paintNav();routes++;
          const label=area+'/'+key+' '+innerWidth;
          for(const sel of ['#top','#tabs','#sub','#view'])check(all(sel).length===1,label+sel);
          check(q('#top')===header&&q('#tabs')===main&&q('#sub')===row,label+' replaced frame');
          const b=q('#sub .on'),r=row.getBoundingClientRect(),h=header.getBoundingClientRect();
          check(b&&b.dataset.s===key&&b.dataset.badgeSource===area+'_'+key,label+' route');
          check(h.y===0&&h.height===64&&r.top===64&&(area==='tools'?r.height>=50&&r.height<=(innerWidth<680?700:210):r.height===50),label+' shifted');
          check(r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1,label+' clipping');
          if(!b)continue;
          const pos=b.getBoundingClientRect();
          check(pos.left>=r.left-1&&pos.right<=r.right+1,label+' active tab clipped');
          check(all('#sub [data-s]').every(btn=>CCProfiles.allowedTab(area,btn.dataset.s)),label+' denied subtab');
          const x=row.scrollLeft;paintNav();
          check(b===q('#sub .on')&&x===row.scrollLeft,label+' badge refresh moved selection');
        }
      }
    }
    // R44. Measure shared cards with the same DOM owners used on the routes.
    view.innerHTML=CCUI.Grid(['Short','An extended card title that wraps on a small device'].map(title=>CCUI.ItemCard({title,status:'Needs review now '.repeat(8),body:'<details><summary>Open</summary>Evidence</details>'})).join(''));
    await new Promise(resolve=>setTimeout(resolve,180));
    const geometry=async()=>{
 const visible=n=>n.offsetWidth&&n.offsetHeight;
 const width=n=>n.getBoundingClientRect().width;
 const bad=[],groups=[...view.querySelectorAll('.grid38,.grid39,.manager-grid,.incident-grid37,.dashboard-grid24,.results-scroll31')].filter(visible);
 for(const group of groups){
 const children=[...group.children].filter(n=>visible(n)&&n.matches('article,.card,.frame39,.item38'));
 if(!children.length)continue;
 const w=children.map(width),t=children[0].querySelector('details:not([open])');
 if(t){t.open=true;void t.offsetWidth;}
 if(children.some((n,i)=>Math.abs(w[i]-width(n))>1||Math.abs(w[i]-w[0])>1))bad.push(group.className);
 if(t)t.open=false;
 }
 const bubbles=[...view.querySelectorAll('.fact44')].filter(visible);
 for(const n of bubbles){
 const card=n.closest('.card,.item38,.manager-person,.frame39,article,section')||view,r=n.getBoundingClientRect(),b=card.getBoundingClientRect();
 if(r.left<b.left-1||r.right>b.right+1||r.bottom>b.bottom+1||r.top<b.top-1||n.scrollWidth>n.clientWidth+1||n.textContent.length<=80&&r.height>parseFloat(getComputedStyle(n).lineHeight)*2+10)bad.push('bubble '+card.className)
 }
 return {bad:[...new Set(bad)],groups:groups.length,bubbles:bubbles.length}
};
    const measured=await geometry();
    check(measured.bubbles>=2&&measured.groups>0&&!measured.bad.length,'R44 '+JSON.stringify(measured));
    if(innerWidth>=1100)check(parseInt(getComputedStyle(document.body).paddingRight)===0,'R44-E empty right rail');
    const areaBefore=document.body.dataset.frame39;
    document.body.dataset.frame39='bonus';
    const labels=['Period','Name','Received before tax','Seller','Finder','Manager','Total','Paid','Owed','Pay dates'];
    view.innerHTML='<section class="commissions44">'+CCUI.DataTable(labels,[labels.map(x=>x+' Example')])+'</section>';
    const grid=q('.commissions44 .scroll38');
    check(grid.clientWidth>0&&grid.scrollWidth>=grid.clientWidth&&grid.getBoundingClientRect().right<=innerWidth+1,'R44-2 contained table');
    if(innerWidth>=761)check(all('.commissions44 td').every(n=>getComputedStyle(n).whiteSpace==='nowrap'&&n.scrollWidth<=n.clientWidth+1),'R44-2 desktop cell split');
    else check(grid.scrollWidth<=grid.clientWidth+1,'R44-2 mobile table overflow');
    document.body.dataset.frame39=areaBefore;
    view.innerHTML=drawer18('sample','Leads',0,'Panel','Main');
    const host=q('[data-drawer18]'),toggle=q('.drawer-edge18'),panel=q('.drawer-panel18');
    check(panel.hidden===(innerWidth<1100),'drawer default');
    for(const open of [true,false]){
      setDrawer33(host,open);
      if(innerWidth>=1100)check(parseInt(getComputedStyle(document.body).paddingRight)===(open?336:0),'R44-E panel space');
      check(panel.hidden!==open&&toggle.getAttribute('aria-expanded')===String(open)&&toggle.getAttribute('aria-controls')===panel.id,'drawer state');
    }
    if(innerWidth>=1100){
      setDrawer33(host,true);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const edge=q('.panelResize.right');
      check(edge?.getAttribute('role')==='separator'&&edge.offsetWidth>=8,'R45 right edge');
      edge.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));
      check(panel.offsetWidth===310,'R45 keyboard resize');
      edge.dispatchEvent(new MouseEvent('dblclick'));
      check(panel.offsetWidth===300,'R45 default width');
    }else check(!q('.panelResize'),'R45 narrow');
    return {routes,fail:[...new Set(fail)]};
   },expected);
   console.log(width,checks.routes,'route checks',checks.fail.length,'failures');
   assert.deepEqual(errors,[]);
   assert.deepEqual(checks.fail.slice(0,12),[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
