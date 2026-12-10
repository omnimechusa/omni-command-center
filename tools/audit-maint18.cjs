process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-18';
const {chromium}=require('playwright'),h=require('./parity-local.cjs'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch();
 try{const page=await browser.newPage();await page.exposeFunction('__localIO',r=>h.io('maint-audit18',r));await page.addInitScript(h.bootstrap);await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);
 await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';});
 const audit=await page.evaluate(async()=>{const index=await L.serviceIndex17(),counts={service:0,maintenance:0,construction:0},totals={...counts},field={...counts};let misses=0;
  for(const report of index.reports||[]){const job=reportJob17(report,index);if(!job){misses++;continue;}totals[job.jobType]++;const photos=await fieldDropPhotos1204({...report,job_no:job.jobNumber},'service');if(photos.length)counts[job.jobType]++;else if((await fieldDropPhotos1204({...report,job_no:job.jobNumber},'field')).length)field[job.jobType]++;}
  return {jobs:index.jobs.length,reports:index.reports.length,identityMisses:misses,matchingPhotos:counts,exactFieldAlternatives:field,totals};
 });
 await fs.writeFile(path.join(h.report,'photo-audit-18.json'),JSON.stringify(audit,null,2));
 console.log(JSON.stringify(audit));assert.equal(audit.identityMisses,0);assert.equal(Object.values(audit.matchingPhotos).reduce((a,b)=>a+b,0),29);
 }finally{await browser.close();h.server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
