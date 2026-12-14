/* Read-only git-source inventory. No prose is used to decide which views existed. */
const fs=require('node:fs'),cp=require('node:child_process'),vm=require('node:vm'),ts=require('typescript');
const before='4eaa82f',now='ee28c97';
const show=(ref,p)=>cp.execFileSync('git',['show',ref+':'+p],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
function snapshot(ref){
 const context={window:null,TABS:{},V:{},W:{},DYN:{},toolCatalog:[]};context.window=context;vm.createContext(context);
 try{vm.runInContext(show(ref,'lib/profiles18.js'),context);}catch{}
 try{vm.runInContext(show(ref,'lib/tool-catalog.js'),context);context.toolCatalog=context.CC_TOOL_CATALOG||[];}catch{}
 const scripts=[...show(ref,'index.html').matchAll(/<script[^>]+src="([^"?]+)(?:\?[^\"]*)?"/g)].map(m=>m[1]);
 const views={},dynamic={},components={};let unresolved=[];
 function evaluate(code,label){try{vm.runInContext(code,context);}catch(e){unresolved.push(label+': '+e.message);}}
 for(const file of scripts){
  if(!/^app\d*\.js$|^spend\.js$/.test(file))continue;
  const text=show(ref,file),source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  for(const statement of source.statements){
   if(ts.isVariableStatement(statement))for(const d of statement.declarationList.declarations){
    const name=d.name.getText(source);
    if(d.initializer&&['TABS','main18','nav18','labels18','toolDefault','toolCatalog'].includes(name))evaluate('globalThis.'+name+'=('+d.initializer.getText(source)+')',file+':'+name);
   }
   if(ts.isExpressionStatement(statement)&&/^TABS\./.test(statement.expression.getText(source)))evaluate(statement.getText(source),file+':TABS');
   if(ts.isForOfStatement(statement)&&file==='app18.js'&&/^for\(const (?:key of Object.keys\(TABS\)|tab of main18)/.test(statement.getText(source)))evaluate(statement.getText(source),file+':route-replacement');
  }
  function visit(node){
   if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.EqualsToken){
    const left=node.left.getText(source),m=/^V\.([\w]+)$/.exec(left),d=/^VD\.([\w]+)$/.exec(left);
    const line=source.getLineAndCharacterOfPosition(node.getStart(source)).line+1;
    if(m)views[m[1]]={file,line};if(d)dynamic[d[1]]={file,line};
   }
   if(ts.isDeleteExpression(node)){const m=/^V\.([\w]+)$/.exec(node.expression.getText(source));if(m)delete views[m[1]];}
   ts.forEachChild(node,visit);
  }visit(source);
  for(const m of text.matchAll(/ccvSlot\(['"]([^'"]+)['"],\s*['"]([^'"]*)['"]/g))components[m[1]+'/'+m[2]]={file,line:text.slice(0,m.index).split('\n').length};
 }
 if(dynamic.tools)context.TABS.tools=context.toolCatalog.map(t=>[t.id,t.name]);
 return {ref,tabs:context.TABS,views,dynamic,components,unresolved};
}
const a=snapshot(before),b=snapshot(now);
const removed=Object.keys(a.views).filter(k=>!b.views[k]),navRemoved=[];
for(const [tab,subs] of Object.entries(a.tabs))for(const [id,label] of subs)if(!b.tabs[tab]?.some(([k])=>k===id))navRemoved.push({tab,id,label,source:a.views[tab+'_'+id]||null});
const data={before:a,now:b,namedViewsRemoved:removed,navigationRemovedOrRelocated:navRemoved};
if(process.argv.includes('--json'))process.stdout.write(JSON.stringify(data,null,2));
else{
 console.log('# Source inventory: '+before+' → '+now+'\n');
 console.log('| Main tab | Before sub-tabs | Current production sub-tabs |\n|---|---|---|');
 for(const tab of new Set([...Object.keys(a.tabs),...Object.keys(b.tabs)]))console.log('| '+tab+' | '+(a.tabs[tab]||[]).map(([k,n])=>k+' (“'+n+'”)').join(', ')+' | '+(b.tabs[tab]||[]).map(([k,n])=>k+' (“'+n+'”)').join(', ')+' |');
 console.log('\n## Every named data view\n\n| View | Before definition | Current definition |\n|---|---|---|');
 for(const key of [...new Set([...Object.keys(a.views),...Object.keys(b.views)])].sort()){const loc=x=>x?x.file+':'+x.line:'absent';console.log('| '+key+' | '+loc(a.views[key])+' | '+loc(b.views[key])+' |');}
 console.log('\nDynamic view families before: '+Object.keys(a.dynamic).join(', ')+'. Current: '+Object.keys(b.dynamic).join(', ')+'.');
 console.log('\nNative data views before: '+Object.keys(a.components).join(', ')+'. Current: '+Object.keys(b.components).join(', ')+'.');
 console.log('\nUnresolved source expressions: '+JSON.stringify({before:a.unresolved,now:b.unresolved})+'.');
 console.log('\nDefinitions removed: '+removed.join(', ')+'. Navigation removals/relocations: '+navRemoved.map(x=>x.tab+'/'+x.id).join(', ')+'.');
}
