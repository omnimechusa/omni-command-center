// Parse named production function bindings before/after; report changes, never hide removals.
const fs=require('node:fs'),cp=require('node:child_process'),ts=require('typescript');
const base='5edb09b';
const files=cp.execFileSync('git',['diff','--name-only',base],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>p.endsWith('.js')&&!p.startsWith('tools/'));
function bindings(source,file){const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),names=new Set();
 function visit(node){if((ts.isFunctionDeclaration(node)||ts.isMethodDeclaration(node)||ts.isGetAccessor(node)||ts.isSetAccessor(node))&&node.name)names.add(node.name.getText(ast));
  if(ts.isVariableDeclaration(node)&&node.initializer&&(ts.isArrowFunction(node.initializer)||ts.isFunctionExpression(node.initializer)))names.add(node.name.getText(ast));
  ts.forEachChild(node,visit);
 }visit(ast);return names;
}
const rows=[];
for(const file of files){let previous;try{previous=cp.execFileSync('git',['show',base+':'+file],{encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{continue;}
 const a=bindings(previous,file),b=bindings(fs.readFileSync(file,'utf8'),file);rows.push({file,previous:a.size,current:b.size,removed:[...a].filter(n=>!b.has(n)),added:[...b].filter(n=>!a.has(n))});
}
const removed=rows.flatMap(r=>r.removed.map(name=>({file:r.file,name})));
fs.mkdirSync('docs/evidence-27',{recursive:true});fs.writeFileSync('docs/evidence-27/function-inventory.json',JSON.stringify({base,kind:'TypeScript AST: named production declarations, methods/accessors and function-valued variables; anonymous callback edits are not public API removals',files:rows,removed},null,2)+'\n');
console.log('Named production functions removed:',removed.length);if(removed.length)process.exitCode=1;
