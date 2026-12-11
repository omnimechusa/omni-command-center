/* Build the shared native tool from the canonical omni-builds calculation core. */
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const canonical=path.resolve(process.env.OMNI_LOADCALC_SOURCE||'C:/OmniAgent/work/round21-builds/packages/loadcalc-core/src');
const target=path.resolve('shared21/boards/cc/tools/loadcalc/core.js.txt');
if(process.argv.includes('--dry-run')){console.log('WOULD compile canonical loadcalc-core index.ts/report.ts to '+target+'; no shared live changes');process.exit(0);}
const compile=name=>ts.transpileModule(fs.readFileSync(path.join(canonical,name+'.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const bundle='/* Generated from omni-builds/packages/loadcalc-core. Edit canonical TypeScript only. */\n(function(){const core={},report={};\n(function(exports){'+compile('index')+'\n})(core);\n(function(exports,require){'+compile('report')+'\n})(report,()=>core);window.OmniLoadcalcCore={...core,...report};})();\n';
fs.mkdirSync(path.dirname(target),{recursive:true});if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==bundle)fs.writeFileSync(target,bundle);
console.log('Prepared one generated native calculation bundle from the canonical core.');
