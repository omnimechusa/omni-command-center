const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('app.js','utf8');
const app5 = fs.readFileSync('app5.js','utf8');
const app6 = fs.readFileSync('app6.js','utf8');
const app8 = fs.readFileSync('app8.js','utf8');
const spend=fs.readFileSync('spend.js','utf8');
const source = app5 + app6 + app8 + spend;
const routeBlock=app.match(/const TABS = (\{[\s\S]*?\n\};)/);
assert(routeBlock,'Could not read app.js route table');
const tabs=vm.runInNewContext('('+routeBlock[1].replace(/;\s*$/,'')+')');
tabs.sales=tabs.sales.filter(([key])=>key!=='bidboard');
tabs.construction.push(['visits','Job/Visit Reports']);
tabs.construction=tabs.construction.filter(([key])=>key!=='service'&&key!=='review');
const service=app6.match(/TABS\.service = (\[[\s\S]*?\]);/);
const bonus=app6.match(/TABS\.bonus = (\[[\s\S]*?\]);/);
assert(service&&bonus,'Could not read app6 route additions');
tabs.service=vm.runInNewContext('('+service[1]+')');
tabs.sales.push(['mightbid','Might bid']);
tabs.bonus=vm.runInNewContext('('+bonus[1]+')');
const toolContext={window:{}};
vm.runInNewContext(fs.readFileSync('lib/tool-catalog.js','utf8'),toolContext);
const toolRows=toolContext.window.CC_TOOL_CATALOG.map(x=>[x.id,x.name]);
tabs.tools=toolRows;
const context={globalThis:{}};
vm.runInNewContext(fs.readFileSync('lib/badge-inventory.js','utf8'),context);
for(const section of ['construction','service']){tabs[section].push(['spflags','Spend Watch - Flags'],['sprecs','Spend Watch - Purchasing recommendations']);context.globalThis.CCBadgeInventory.actionable[section].spflags='Unresolved department and Unassigned purchase flags.';context.globalThis.CCBadgeInventory.actionable[section].sprecs='New department purchasing recommendations for Tom.';}
const inventory=context.globalThis.CCBadgeInventory.build(tabs);
assert.equal(inventory.length,Object.values(tabs).reduce((n,rows)=>n+rows.length,0),'Every live static and catalog sub-tab must be inventoried');
const seen=new Set();
for(const row of inventory){
  const key=row.section+'_'+row.key;
  assert(!seen.has(key),'Duplicate inventory key: '+key);seen.add(key);
  if(row.actionable){
    assert.equal(row.source,key,'Actionable route has no badge key: '+key);
    const direct=new RegExp('BADGE\\.'+key+'\\s*=|BADGE\\[["\\\']'+key+'["\\\']\\]\\s*=');
    const dynamicLead=/BADGE\[boardName\+'_leadtime'\]/.test(source)&&/_leadtime$/.test(key);
    assert(direct.test(source)||dynamicLead,'No background badge reader writes '+key);
  }else assert(row.criterion&&row.criterion.length>20,'Informational route needs a reason: '+key);
}
assert.match(app5,/data-badge-source|dataset\.badgeSource/,'Sub-tab pills must expose badge source classification');
assert.match(app5,/WR\.model\.actions\.filter/,'Dynamic Wrap-Up lanes must have action-backed badges');
assert.match(app5,/group==='TOM'\|\|a\.owner==='Tom'/,'Wrap-Up badges must count Tom-owned actions only');
assert.match(app6,/a\.severity === 'red' \|\| a\.severity === 'amber'/,'Service Needs You must include amber alerts');
assert.match(app6,/x\.lvl === 'today' && !x\.cal/,'Command Today must badge due-today work');
assert.match(app5,/tools_permits/,'Permit Desk needs a badge source');
console.log(`PASS: ${inventory.length} live sub-tabs inventoried (${inventory.filter(x=>x.actionable).length} actionable badge sources, ${toolRows.length} Tools entries); dynamic Wrap-Up, Service and Bonus routes covered.`);
