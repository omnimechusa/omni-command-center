// Serialized directly into Playwright; do not depend on Node-side variables.
function inspectSourceErrors(){
 const roots=[document],seen=new Set(),errors=[];let healthWarning=null,inaccessibleFrames=0;
 while(roots.length){const root=roots.shift();if(seen.has(root))continue;seen.add(root);
  for(const node of root.querySelectorAll('*')){
   if(node.shadowRoot)roots.push(node.shadowRoot);
   if(node.tagName==='IFRAME')try{if(node.contentDocument)roots.push(node.contentDocument);else inaccessibleFrames++;}catch{inaccessibleFrames++;}
  }
  for(const node of root.querySelectorAll('#hub-redline28,.actionable-error24,.source-error-fallback27,.source-error23,.source-failure27,.write-result27,[data-source-error27],.err,[role="alert"],.toast24,.load-state')){
   const box=node.getBoundingClientRect(),text=(node.innerText||node.textContent||'').trim();
   if(!node.getClientRects().length||box.width<=0||box.height<=0||!text)continue;
   if(node.matches('.toast24')&&!/\((?:4\d\d|5\d\d)\)\s*[-—]/.test(text))continue;
   if(node.matches('.load-state')&&!/^(?:could(?:n.{0,5}t| not) (?:load|reach)|failed to load)/i.test(text))continue;
   if(node.closest('#hub-redline28[data-hub-state28="health"]')){healthWarning=node.textContent.trim();continue;}
   errors.push({id:node.id||null,className:typeof node.className==='string'?node.className:null,text:text.slice(0,400)});
  }
 }
 return {errorCount:errors.length,sourceErrorElements:errors,healthWarning,inaccessibleFrames};
}
module.exports={inspectSourceErrors};
