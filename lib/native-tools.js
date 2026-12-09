/* Shadow DOM host for the existing SharePoint tool pages. The calculator's deferred
   text/x-omni-app block is run only after its SharePoint config promise resolves. */
(function (root) {
  'use strict';
  const cssScope = css => css.replace(/:root/g, ':host').replace(/(^|[},\s])html(?![\w-])/g, '$1:host').replace(/(^|[},\s])body(?![\w-])/g, '$1.tool-body');
  async function mount(key, host, io) {
    if (!host || host.dataset.mounted === key) return;
    host.dataset.mounted = key;
    const aliases = {electrical:'elec'}; key = aliases[key] || key;
    const prefix = `boards/cc/tools/${key}/`;
    const read = async file => io.read(prefix + file.replace(/^\.\//, '').replace(/\.(js|css)$/, '.$1.txt'));
    const html = await io.read(prefix + 'index.html.txt');
    if (!html) throw new Error('Shared tool source unavailable: ' + key);
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const styles = [...parsed.querySelectorAll('style')].map(x => x.textContent).join('\n');
    const appBlocks = [], normal = [];
    for (const script of [...parsed.querySelectorAll('script')]) {
      if (script.type === 'text/x-omni-app') { appBlocks.push(script.textContent); continue; }
      if (script.src) {
        if (!/spdb\.js/i.test(script.src)) normal.push(await read(script.getAttribute('src')));
        continue;
      }
      if (!/standalone copies may keep spdb/.test(script.textContent)) normal.push(script.textContent);
    }
    parsed.querySelectorAll('script,style,link,title,meta').forEach(n => n.remove());
    const shadow = host.shadowRoot || host.attachShadow({mode:'open'});
    shadow.innerHTML = `<style>${cssScope(styles)}\n:host{display:block;color:var(--text,#e8f0ff);font:14px/1.45 system-ui,sans-serif;color-scheme:light dark}.tool-body{margin:0!important;padding:0 8px 20px!important;background:transparent!important;color:inherit}.tool-body header{position:static!important}.tool-body input,.tool-body select,.tool-body textarea{max-width:100%}.tool-body img{max-width:100%;height:auto}</style><div class="tool-body">${parsed.body.innerHTML}</div>`;
    for (const source of appBlocks) {
      const marker = document.createElement('script'); marker.type = 'text/x-omni-app'; marker.textContent = source;
      shadow.querySelector('.tool-body').append(marker);
    }
    const tabs = new Set();
    const fileFor = board => board === 'permits' ? 'boards/permits/' : `boards/${board}/`;
    const load = (board,col) => io.read(fileFor(board)+col+'.json').then(raw=>{try{return JSON.parse(raw)||{docs:{}}}catch{return{docs:{}}}});
    const save = async (board,col,value) => { value.updatedAt=new Date().toISOString();await io.write(fileFor(board)+col+'.json',JSON.stringify(value));return value; };
    const snapshot = async (board,col) => {const v=await load(board,col),docs=Object.entries(v.docs||{}).filter(([,x])=>x&&!x._deleted&&!x.removed).map(([id,x])=>({id,data:()=>x}));return{docs,missing:!docs.length};};
    const db = board => {
      const doc = path => {const [col,...rest]=path.split('/'),id=rest.join('/');return {
        get:async()=>{const v=await load(board,col),x=v.docs?.[id];return{exists:!!x&&!x._deleted,data:()=>x};},
        set:async(x,o={})=>{const v=await load(board,col);v.docs=v.docs||{};v.docs[id]=o.merge?{...(v.docs[id]||{}),...x}:x;return save(board,col,v);},
        update:async(x)=>{const v=await load(board,col);if(!v.docs?.[id])throw Error('Saved record not found');v.docs[id]={...v.docs[id],...x};return save(board,col,v);},
        delete:async()=>{const v=await load(board,col);v.docs=v.docs||{};v.docs[id]={_deleted:true};return save(board,col,v);}
      };};
      const collection = col => ({doc,add:async x=>{const id=crypto.randomUUID();await doc(col+'/'+id).set(x);return{id};},get:()=>snapshot(board,col),onSnapshot:cb=>{void snapshot(board,col).then(cb);return()=>{};},orderBy:()=>({limit(){return this;},onSnapshot:cb=>{void snapshot(board,col).then(cb);return()=>{};}})});
      return{doc,collection,onTab:fn=>tabs.add(fn),announceTabs:(_b,items)=>io.tabs?.(items||[],key=>tabs.forEach(fn=>fn(key)))};
    };
    const SPDB={open:db,makeDb:db,ROOT_PATH:'Open Construction Projects/Claude outputs/boards'};
    const D=new Proxy(document,{get(o,k){if(k==='getElementById')return id=>shadow.getElementById(id);if(k==='querySelector')return q=>shadow.querySelector(q);if(k==='querySelectorAll'||k==='getElementsByTagName')return q=>shadow.querySelectorAll(q);if(k==='getElementsByClassName')return q=>shadow.querySelectorAll('.'+q);if(k==='addEventListener')return(...a)=>shadow.addEventListener(...a);if(k==='removeEventListener')return(...a)=>shadow.removeEventListener(...a);if(k==='activeElement')return shadow.activeElement;if(k==='body')return shadow.querySelector('.tool-body');if(k==='documentElement')return host;if(k==='head')return shadow;const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=v;return true;}});
    const W=new Proxy(window,{get(o,k){if(k==='document')return D;if(k==='SPDB')return SPDB;if(k==='__CC__')return true;if(k==='__CCTOOL__')return false;if(k==='parent'||k==='top')return W;if(k==='scrollTo')return()=>host.scrollIntoView({block:'start'});const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){if(k!=='SPDB')o[k]=v;return true;}});
    const appCode=appBlocks.join('\n;\n');
    W.__omniRunApp=()=>{new Function('document','window','claude','whenSPDB','parent','top',appCode)(D,W,undefined,cb=>cb(SPDB),W,W);};
    const normalCode=normal.join('\n;\n');
    new Function('document','window','claude','whenSPDB','parent','top',normalCode)(D,W,undefined,cb=>cb(SPDB),W,W);
  }
  root.CCNativeTool={mount};
})(window);
