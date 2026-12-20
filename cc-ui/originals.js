(() => {
async function port38(key,host,io){
  const prefix='boards/cc/tools/'+key+'/';
  let html=await io.read(prefix+'index.html.txt');
  if(!html)throw Error('The original tool has not synced yet.');
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.documentElement.classList.add('cc');
  doc.documentElement.setAttribute('data-theme','dark');
  if(key==='hpwh'&&cur.tab==='tools'&&sub()==='codes'){
    const select=doc.createElement('script');
    select.textContent="addEventListener('load',()=>document.getElementById('t-codes')?.click())";
    doc.body.append(select);
  }
  const frame=document.createElement('iframe');
  frame.className='original38';frame.title=doc.title||key;
  frame.setAttribute('sandbox','allow-scripts allow-forms allow-modals allow-downloads allow-popups');
  frame.setAttribute('width','100%');frame.setAttribute('height','820');frame.setAttribute('frameborder','0');
  const inline=source=>source.replace(/<\/script/gi,'<\\/script');
  const port=async path=>{
    if(!/^(?:spdb|catalog|data|codes|ins-duct)\.js$/.test(path))throw Error('Unexpected calculator dependency');
    return io.read(prefix+path+'.txt');
  };
  await Promise.all([...doc.querySelectorAll('script[src]')].map(async node=>{
    const text=await port(node.getAttribute('src'));if(!text)throw Error('Calculator data has not synced.');
    node.removeAttribute('src');node.textContent=inline(text);
  }));
  if(key==='weld'){
    const cfg=await io.read(prefix+'config.json.txt');
    JSON.parse(cfg);
    const prep=doc.createElement('script');
    prep.textContent='const originalOpen38=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url,...rest){return originalOpen38.call(this,method,url==="config.json"?"data:application/json;charset=utf-8,"+encodeURIComponent('+inline(JSON.stringify(cfg))+'):url,...rest)}';
    doc.head.prepend(prep);
  }
  // The opaque frame only sees the tool's own data. Never pass a board token.
  const bridge=()=>{
    let serial=0;const waiting=new Map();
    window.addEventListener('message',event=>{
      const d=event.data;if(event.source!==parent||!d?.portReply38)return;
      const pending=waiting.get(d.portReply38);if(!pending)return;
      waiting.delete(d.portReply38);
      if(d.error)pending.reject(Error(d.error));else pending.resolve(d.value);
    });
    const request=(path,content)=>new Promise((resolve,reject)=>{
      const id=++serial;waiting.set(id,{resolve,reject});
      parent.postMessage({port38:id,path,content},'*');
    });
    window.transport38={read:path=>request(path),write:(path,content)=>request(path,content)};
  };
  const prep=doc.createElement('script');prep.textContent='('+bridge.toString()+')()';doc.head.prepend(prep);
  for(const node of doc.scripts)if(node.textContent.includes('window.SPDB.transport()')){
    node.textContent=node.textContent.replaceAll('window.SPDB.transport()','window.transport38');
  }
  const listener=async e=>{
    if(!frame.isConnected){window.removeEventListener('message',listener);return;}
    if(e.source!==frame.contentWindow||!Number.isSafeInteger(e.data?.port38))return;
    const {port38,path,content}=e.data;
    const reply={portReply38:port38};
    try{
      const root='boards/'+key+'/';
      if(path!==root+'config.json'&&path!==root+'runs.json')throw Error();
      const dest=io.userRoot&&path.endsWith('/runs.json')?'boards/'+io.userRoot+'/tools/'+key+'/runs.json':path;
      if(content===undefined)reply.value=await io.read(dest);
      else if(path===root+'runs.json'&&typeof content==='string'&&JSON.parse(content).docs)reply.value=await io.write(dest,content);
      else throw Error();
    }catch{reply.error='This tool could not access its saved data.'}
    if(frame.isConnected)frame.contentWindow.postMessage(reply,'*');
  };
  if(!host.isConnected)return;
  window.addEventListener('message',listener);
  host.dataset.mounted=key;
  frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
  host.replaceChildren(frame);
}

 const mount=CCNativeTool.mount;
 CCNativeTool.mount=function(key,host,io){
   if(['hpwh','pipe','plumb','duct','weld'].includes(key))return port38(key,host,io);
   return mount.call(this,key,host,io);
 };
})();
