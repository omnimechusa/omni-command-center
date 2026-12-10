// Prepare the shared add-on for review only; never upload shared/live code.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.OMNI_OUTPUTS||path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');
let source=fs.readFileSync(path.join(root,'boards/cc/code/addons/tools.txt'),'utf8');
const block=source.match(/let TOOLS=(\[[\s\S]*?\n\]);/);
const rows=vm.runInNewContext('('+block[1]+')',{PE:'https://claude.ai/artifact/1KjFibJnA9wChDTxSX54yH'});
const catalog=[...new Map(rows.filter(x=>!['permits','leadtime','jobboard','dash'].includes(x.id)).map(x=>[x.id,x])).values()];
catalog.find(t=>t.id==='qr').name='QR Codes';
source=source.replace(block[0],'let TOOLS=[];')
 .replace('const prior=new Map(TOOLS.map(x=>[x.id,x]));TOOLS=shared.map(x=>({...prior.get(x.id),...x}));','TOOLS=shared.filter(x=>!["permits","leadtime","jobboard","dash"].includes(x.id));')
 .replace('function view(){const t=','function view(){if(!TOOLS.length)return "<p>Loading tools catalog...</p>";const t=')
 .replace(/\/\* Permit Desk back[\s\S]*?(?=window.CC_TOOLS_SECTION)/,'');
source=source.replace(/const P=\{count:null[\s\S]*?setInterval\(permitBadge,120000\);/,'')
 .replace('subs:()=>{permitBadge();return [["tools-home","Tools",null,P.count||null]]}','subs:()=>[["tools-home","Tools"]]');
fs.mkdirSync('addons',{recursive:true});fs.writeFileSync('addons/tools.txt',source);
fs.mkdirSync('boards/cc/tools',{recursive:true});fs.writeFileSync('boards/cc/tools/catalog.json',JSON.stringify(catalog,null,2)+'\n');
fs.writeFileSync('lib/tool-catalog.js','// Offline copy; the SharePoint catalog replaces the list.\nwindow.CC_TOOL_CATALOG = '+JSON.stringify(catalog,null,2)+';\n');
console.log('Prepared '+catalog.length+' catalog entries; shared live code unchanged.');
