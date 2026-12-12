(function(root){
 'use strict';
 const format=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
 function describe(rows,now=Date.now()){
  if(!Array.isArray(rows)||!rows.length)return 'Producer schedule unavailable; check the shared writer log.';
  const enabled=rows.filter(r=>r.enabled);
  if(!enabled.length)return 'Source producer is disabled; no next run is scheduled.';
  const next=enabled.map(r=>Date.parse(r.next_run)).filter(n=>Number.isFinite(n)&&n>now).sort((a,b)=>a-b)[0];
  if(!next)return 'Next active run is unverified; the PC schedule metadata needs review.';
  const failed=enabled.some(r=>r.last_result!==0&&r.last_result!==267009);
  return 'Next PC run '+format.format(next)+(failed?'; a producer has an unverified/nonzero result — check its log.':'. Source age remains shown separately.');
 }
 root.CCCadence21={describe};if(typeof module==='object')module.exports=root.CCCadence21;
})(globalThis);
