process.env.CC_LIVE_SYNC='1';process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-23';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,b=await chromium.launch(),results=[];
 try{for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.exposeFunction('__localIO',r=>h.io('r23-'+width,r));await p.addInitScript(h.bootstrap);await p.addInitScript(()=>window.__parityAutoExpand18=false);await p.route('**/*',r=>r.request().url().startsWith(origin)||/^(data:|blob:)/.test(r.request().url())?r.continue():r.abort());await p.goto(origin+'/app/?demo');await p.waitForFunction(()=>window.CCAuth23&&document.querySelector('#tabs [data-tab=ideas]'));
  await p.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=scopedToken=writeToken=async()=> 'adapter-only';profileLoadFailure22={username:account.username,path:'boards/people/tcm@omnimechusa.com.json',status:404,message:'Forced profile failure for recovery-shell test'};CCProfiles.set(null,account.username);});
  for(const [tab,key] of [['command','today'],['ideas','parking'],['command','feeds'],['hr','uniforms']]){
   await p.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render()},{tab,key});await p.waitForTimeout(100);
   const state=await p.evaluate(()=>({sidebar:document.querySelectorAll('#tabs [data-tab]').length,refresh:!!document.querySelector('#refresh'),diagnostic:!!view.querySelector('.profile-error22'),overflow:document.documentElement.scrollWidth>innerWidth,ideasBadge:!!document.querySelector('#tabs [data-tab=ideas] .n'),text:view.innerText.length}));assert(state.sidebar>=12&&state.refresh&&state.diagnostic&&state.text>30);assert(!state.overflow,tab+'/'+key+' '+width);assert(!state.ideasBadge);results.push({width,tab,key,...state});await p.screenshot({path:path.join(h.report,'v56-'+width+'-'+tab+'-'+key+'.png')});
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 await fs.writeFile(path.join(h.report,'browser-23.json'),JSON.stringify(results,null,2));console.log('PASS R23 browser: forced profile failure preserves full shell, Today/HR/Ideas/Feeds nonempty, Ideas no badge, no overflow at 390/1440');
 }finally{await b.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1});
