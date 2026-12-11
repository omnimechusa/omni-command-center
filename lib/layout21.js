(function(root){
  'use strict';
  const retiredTools=new Set(['proposal','catalog','quotes']);
  const secondary=id=>/(?:drafts|settled|previous|archive|history|controls|source|reference|evidence|delayed|crm18|filing18|queue18|cashflow18|plan18)/i.test(id);
  const visibleTools=rows=>(rows||[]).filter(x=>!retiredTools.has(x.id));
  async function allPages(first,read){
    const rows=[],seen=new Set();let next=first;
    while(next){
      if(seen.has(next))throw Error('Inbox pagination repeated a page; inbox is incomplete.');
      seen.add(next);const page=await read(next);
      if(!Array.isArray(page.value))throw Error('Inbox returned an invalid page; inbox is incomplete.');
      rows.push(...page.value);next=page['@odata.nextLink'];
    }
    return {value:rows};
  }
  const mainCount=(area,allowed)=>allowed(area)&&(['permits','bonus'].includes(area)||allowed(area,area==='command'?'today':'act'));
  const badgeText=value=>Number.isInteger(value)&&value>=0?String(value):'?';
  root.CCLayout21={secondary,visibleTools,allPages,mainCount,badgeText};
})(globalThis);
