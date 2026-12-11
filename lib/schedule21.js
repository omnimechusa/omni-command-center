/* Shared display invariant: a next refresh must be strictly after its source. */
(function(root){
 'use strict';
 function nextRefresh(data,proposed,rule={weekday:1,hour:16,minute:15}){
  const source=Date.parse(data),candidate=Date.parse(proposed);
  if(!Number.isFinite(source))return null;
  if(Number.isFinite(candidate)&&candidate>source)return new Date(candidate).toISOString();
  // Find the next Pacific wall-clock occurrence. Intl handles PST/PDT boundaries.
  const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],weekdays=rule.days||[rule.weekday],times=rule.times||[String(rule.hour).padStart(2,'0')+':'+String(rule.minute).padStart(2,'0')];
  for(let ms=Math.floor(source/60000)*60000+60000;ms<=source+8*86400000;ms+=60000){
   const p=Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]));
   if(weekdays.includes(days.indexOf(p.weekday))&&times.includes(p.hour+':'+p.minute))return new Date(ms).toISOString();
  }
  throw Error('next_refresh_unresolved');
 }
 function upcoming(data,proposed,rule,now=Date.now()){
  const source=Date.parse(data);if(!Number.isFinite(source))return null;
  return nextRefresh(new Date(Math.max(source,now)).toISOString(),proposed,rule);
 }
 function explain(data,rule,now=Date.now()){
  const floor=Math.max(Date.parse(data)||0,Date.parse(rule.notBefore||'1970-01-01'));
  const expected=nextRefresh(new Date(floor).toISOString(),null,rule);
  const display=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  const overdue=Date.parse(expected)<now;
  return (overdue?'Expected refresh was '+display.format(Date.parse(expected))+'; overdue. ':'Scheduled feed; ')+(overdue?'next scheduled run ':'next run ')+display.format(Date.parse(nextRefresh(new Date(Math.max(floor,now)).toISOString(),null,rule)));
 }
 root.CCSchedule21={nextRefresh,upcoming,explain};
 if(typeof module==='object')module.exports=root.CCSchedule21;
})(globalThis);
