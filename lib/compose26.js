/* Retain only user-entered text, keyed by signed-in seat and stable item identity. */
'use strict';
(() => {
 const memory=new Map();let observed=new WeakSet(),restored=new WeakSet();
 function keyFor(node){
  if(!node?.matches?.('textarea,input:not([type=password]):not([type=file]):not([type=hidden]):not([type=checkbox]):not([type=radio])'))return null;
  let id=node.id||node.name||'';
  const reply=node.dataset.rqt||node.dataset.fpq;
  if(reply){const mail=RQ.cards[reply];if(!mail?.imid&&!mail?.gid)return null;id=(node.dataset.rqt?'reply:':'folder-search:')+(mail.imid||mail.gid);}
  else if(node.dataset.wt)id='chat:'+node.dataset.wt;
  else if(node.dataset.olt&&node.dataset.id)id='lead:'+node.dataset.id+':'+(node.dataset.key||node.dataset.olt);
  else if(node.dataset.td)id='todo-date:'+node.dataset.td;
  else if(!id)id=node.getAttribute('aria-label')||'';
  if(!id||/password|secret|credential|sessionkey|api[-_]?key|access[-_]?token/i.test(id)||!account?.username)return null;
  const host=node.getRootNode?.().host,scope=host?.id||host?.dataset?.ccview||'';
  return 'omni.compose60.'+account.username.toLowerCase()+'.'+cur.tab+'/'+sub()+'.'+scope+'.'+id;
 }
 function read(key){try{return sessionStorage.getItem(key)??memory.get(key);}catch{return memory.get(key);}}
 function capture(event){const node=event.composedPath?.()[0]||event.target,key=keyFor(node);if(!key)return;memory.set(key,node.value);try{sessionStorage.setItem(key,node.value);}catch{/* Continue with memory. */}}
 document.addEventListener('input',capture,true);
 const observer=new MutationObserver(()=>restore());
 function restore(root=view){
  if(!observed.has(root)){observed.add(root);observer.observe(root,{childList:true,subtree:true});}
  for(const node of root.querySelectorAll('textarea,input')){if(restored.has(node))continue;restored.add(node);const key=keyFor(node),value=key&&read(key);if(value!==undefined&&value!==null)node.value=value;}
  for(const host of root.querySelectorAll('*'))if(host.shadowRoot)restore(host.shadowRoot);
 }
 const previous=render;render=async function(){await previous();restore();};
 const changed=window.CCProfileChanged;window.CCProfileChanged=()=>{memory.clear();observer.disconnect();observed=new WeakSet();restored=new WeakSet();changed?.();};
 window.CCCompose26={restore,keyFor};
})();
