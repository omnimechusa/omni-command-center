const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(let version=50;version<=58;version++){
 const values={'omni.route':JSON.stringify({tab:'command',sub:{command:'feeds',service:'review'}}),'omni.list21.main':'false','omni.drawer18.waiting':'false','omni.fold24.command/work':'false'};
 const localStorage={getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=String(v),removeItem:k=>delete values[k]};
 for(const [k,v] of Object.entries(values))localStorage[k]=v;
 const ctx={console,localStorage,navigator:{},globalThis:null};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('lib/storage23.js','utf8'),ctx);
 assert.deepEqual(JSON.parse(values['omni.route']).sub,{});assert(!values['omni.list21.main']);assert(!values['omni.drawer18.waiting']);assert.equal(values['omni.layoutSchema'],'60');
 values['omni.list21.main']='true';vm.runInContext(fs.readFileSync('lib/storage23.js','utf8'),ctx);assert.equal(values['omni.list21.main'],'true');
}
require('../lib/layout21.js');const layout=global.CCLayout21;assert(!layout.secondary('main'));assert(!layout.secondary('controls'));assert(layout.secondary('received'));assert(layout.secondary('reference'));
console.log('PASS v50-v58 preference migration, once-only schema reset and secondary-only collapse defaults');
