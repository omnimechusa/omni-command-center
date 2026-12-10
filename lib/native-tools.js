/* Shadow DOM host for the existing SharePoint tool pages. The calculator's deferred
   text/x-omni-app block is run only after its SharePoint config promise resolves. */
(function (root) {
  'use strict';
  const cssScope = css => css.replace(/:root/g, ':host').replace(/(^|[},\s])html(?![\w-])/g, '$1:host').replace(/(^|[},\s])body(?![\w-])/g, '$1.tool-body');
  async function mount(key, host, io) {
    if (!host || host.dataset.mounted === key) return;
    host.dataset.mounted = key;
    const aliases = {electrical:'elec'}; key = aliases[key] || key;
    const prefix = key === 'proposal' ? 'boards/cc/apptools/round11/' : `boards/cc/tools/${key}/`;
    const read = async file => io.read(prefix + file.replace(/^\.\//, '').replace(/\.(js|css)$/, '.$1.txt'));
    let html = await io.read(prefix + (key === 'proposal' ? 'proposal.html' : 'index.html.txt'));
    if (key === 'proposal') html = html.replace('<!-- OMNI_PERMITS_RUNTIME -->', '<script>' + await io.read(prefix + 'proposal-permits.js') + '</script>');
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
      if (!/standalone copies may keep spdb|window\.whenSPDB\s*=|window\.SPDB\s*=/.test(script.textContent)) normal.push(script.textContent);
    }
    parsed.querySelectorAll('script,style,link,title,meta').forEach(n => n.remove());
    const shadow = host.shadowRoot || host.attachShadow({mode:'open'});
    shadow.innerHTML = `<style>${cssScope(styles)}\n${io.styles || ''}\n${root.CCNativeTool.layout}</style><div class="tool-body">${parsed.body.innerHTML}</div>`;
    const decorate = () => {
      shadow.querySelectorAll('button').forEach(n=>n.classList.add('btn'));
      shadow.querySelectorAll('input,select,textarea').forEach(n=>n.classList.add('input'));
      shadow.querySelectorAll('table').forEach(n=>{n.classList.add('t6');const headings=[...n.querySelectorAll('tr:first-child th')].map(h=>h.textContent);n.querySelectorAll('tr').forEach(r=>[...r.children].forEach((c,i)=>{if(c.tagName==='TD'&&headings[i])c.dataset.label=headings[i];c.toggleAttribute('data-native-number',/^-?\$?[0-9,.]+%?$/.test(c.textContent.trim()));}));});
      shadow.querySelectorAll('.badge').forEach(n=>n.classList.add('pill'));
    };
    new MutationObserver(decorate).observe(shadow,{childList:true,subtree:true}); decorate();
    shadow.addEventListener('click',e=>{const button=e.target.closest('[data-tool]');if(!button||!io.openTool)return;e.preventDefault();e.stopImmediatePropagation();io.openTool(button.dataset.tool);},true);
    for (const source of appBlocks) {
      const marker = document.createElement('script'); marker.type = 'text/x-omni-app'; marker.textContent = source;
      shadow.querySelector('.tool-body').append(marker);
    }
    const tabs = new Set();
    const subscriptions=new Map();
    const transport={
      read:io.read,write:io.write,
      readUri:uri=>{const rel=decodeURIComponent(String(uri)).split('/Claude outputs/')[1];if(!rel)throw Error('Unsupported tool URI');return io.read(rel);},
      list:p=>io.list?.(p),copy:(...args)=>io.copy?.(...args)
    };
    const fileFor = board => board === 'permits' ? 'boards/permits/' : `boards/${board}/`;
    const load = (board,col) => io.read(fileFor(board)+col+'.json').then(raw=>{try{return JSON.parse(raw)||{docs:{}}}catch{return{docs:{}}}}).catch(e=>{if(/not.?found|ENOENT|404/i.test(String(e)))return{docs:{}};throw e;});
    const save = async (board,col,value) => { value.updatedAt=new Date().toISOString();await io.write(fileFor(board)+col+'.json',JSON.stringify(value));for(const notify of subscriptions.get(board+'/'+col)||[])void notify();return value; };
    const subscribe=(board,col,fn)=>{const path=board+'/'+col;if(!subscriptions.has(path))subscriptions.set(path,new Set());subscriptions.get(path).add(fn);void fn();return()=>subscriptions.get(path)?.delete(fn);};
    const snapshot = async (board,col) => {const v=await load(board,col),docs=Object.entries(v.docs||{}).filter(([,x])=>x&&!x._deleted&&!x.removed&&x.source!=='native-host').map(([id,x])=>({id,data:()=>x}));return{docs,missing:!docs.length};};
    const db = board => {
      const doc = path => {const [col,...rest]=path.split('/'),id=rest.join('/');return {
        get:async()=>{const v=await load(board,col),x=v.docs?.[id];return{exists:!!x&&!x._deleted,data:()=>x};},
        onSnapshot:cb=>subscribe(board,col,async()=>cb(await doc(path).get())),
        set:async(x,o={})=>{const v=await load(board,col);v.docs=v.docs||{};v.docs[id]=o.merge?{...(v.docs[id]||{}),...x}:x;return save(board,col,v);},
        update:async(x)=>{const v=await load(board,col);if(!v.docs?.[id])throw Error('Saved record not found');v.docs[id]={...v.docs[id],...x};return save(board,col,v);},
        delete:async()=>{const v=await load(board,col);v.docs=v.docs||{};v.docs[id]={_deleted:true};return save(board,col,v);}
      };};
    const collection = col => ({doc:id=>doc(col+'/'+id),add:async x=>{const id=crypto.randomUUID();await doc(col+'/'+id).set(x);return{id};},get:()=>snapshot(board,col),onSnapshot:cb=>subscribe(board,col,async()=>cb(await snapshot(board,col))),orderBy(){return this;},limit(){return this;},where(){return this;}});
      return{doc,collection,transport,onTab:fn=>tabs.add(fn),announceTabs:(_b,items)=>io.tabs?.(items||[],key=>tabs.forEach(fn=>fn(key)))};
    };
    const SPDB={open:db,makeDb:db,onTab:fn=>tabs.add(fn),announceTabs:(_b,items)=>io.tabs?.(items||[],key=>tabs.forEach(fn=>fn(key))),ROOT_PATH:'Open Construction Projects/Claude outputs',DRIVE:io.drive||'native'};
    const D=new Proxy(document,{get(o,k){if(k==='getElementById')return id=>shadow.getElementById(id);if(k==='querySelector')return q=>shadow.querySelector(q);if(k==='querySelectorAll'||k==='getElementsByTagName')return q=>shadow.querySelectorAll(q);if(k==='getElementsByClassName')return q=>shadow.querySelectorAll('.'+q);if(k==='addEventListener')return(...a)=>shadow.addEventListener(...a);if(k==='removeEventListener')return(...a)=>shadow.removeEventListener(...a);if(k==='activeElement')return shadow.activeElement;if(k==='body')return shadow.querySelector('.tool-body');if(k==='documentElement')return host;if(k==='head')return shadow;const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=v;return true;}});
    // A slow config response from a tool just closed must not start the next tool
    // with the previous tool's prices. Keep deferred config state per mount.
    const scoped={__PX:undefined,__px:undefined,__STALE:undefined,__omniRunApp:undefined};
    const W=new Proxy(window,{get(o,k){if(Object.prototype.hasOwnProperty.call(scoped,k))return scoped[k];if(k==='document')return D;if(k==='SPDB')return SPDB;if(k==='__CC__')return true;if(k==='__CCTOOL__')return false;if(k==='parent'||k==='top')return W;if(k==='scrollTo')return()=>host.scrollIntoView({block:'start'});const v=o[k];return typeof v==='function'&&!/^[A-Z]/.test(String(k))?v.bind(o):v;},set(o,k,v){if(Object.prototype.hasOwnProperty.call(scoped,k))scoped[k]=v;else if(k!=='SPDB')o[k]=v;return true;}});
    const appCode=appBlocks.join('\n;\n');
    W.__omniRunApp=()=>{if(!host.isConnected)return;new Function('document','window','claude','whenSPDB','parent','top','SPDB','__px',appCode)(D,W,undefined,cb=>cb(SPDB),W,W,SPDB,(...args)=>W.__px(...args));};
    const normalCode=normal.join('\n;\n');
    new Function('document','window','claude','whenSPDB','parent','top','SPDB',normalCode)(D,W,undefined,cb=>cb(SPDB),W,W,SPDB);
    let last='', pending=Promise.resolve();
    const record=()=>{
      if(!host.isConnected)return;
      const inputs=[...shadow.querySelectorAll('input,select,textarea')].map(n=>({id:n.id,name:n.name,type:n.type,value:n.value,checked:n.checked}));
      const outputs=shadow.querySelector('.tool-body').innerText;
      const signature=JSON.stringify({inputs,outputs});if(signature===last||!outputs.trim())return;last=signature;
      pending=pending.then(async()=>{const runs=await load(key,'runs');runs.docs=runs.docs||{};runs.docs[crypto.randomUUID()]={inputs,outputs,user:io.user||'Unknown',time:new Date().toISOString(),source:'native-host'};await save(key,'runs',runs);}).catch(e=>io.error?.(e));
    };
    let timer;const schedule=()=>{clearTimeout(timer);timer=setTimeout(record,500);};
    shadow.addEventListener('input',schedule);shadow.addEventListener('change',schedule);
    shadow.addEventListener('click',e=>{if(e.target.closest('button'))schedule();});
    new MutationObserver(schedule).observe(shadow.querySelector('.tool-body'),{childList:true,subtree:true,characterData:true});
    setTimeout(record,1000);
  }
  root.CCNativeTool={mount,layout:`
:host{display:block!important;height:auto!important;max-height:none!important;overflow:visible!important;--bg:transparent;--card:#101911;--surface:#101911;--fg:#f2f5f2;--ink:#f2f5f2;--mute:#9fb3a5;--line:#20362a;--brand:#0b6b2f;--neon:#39ff14;--field:#fff;color:#f2f5f2;font:14px/1.45 system-ui,sans-serif}
.tool-body{margin:0!important;padding:0!important;background:transparent!important;color:inherit;min-height:0!important}
.tool-body main,.tool-body .wrap,.tool-body .container{padding:0!important;max-width:none!important;margin:0!important}
.tool-body header,.tool-body nav{position:static!important}
.tool-body :is(main,section,.scroll,.table-wrap,.tblwrap,.tblwrap6){height:auto!important;max-height:none!important;overflow:visible!important;min-width:0}
.tool-body .card .card{border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important}
.tool-body input,.tool-body select,.tool-body textarea{max-width:100%;background:#fff!important;color:#101511!important;color-scheme:light;border:1px solid #cfe3d4!important;border-radius:8px}
.tool-body .est{background:#193221!important;color:#fff!important}.tool-body .card{background:#101911!important;border-color:#20362a!important}
.tool-body .btn{background:#0b6b2f;color:#fff;border:1px solid #20362a;border-radius:8px}
.tool-body header{padding:16px!important;border-bottom:2px solid #39ff14;background:#075c35!important;color:#fff!important;border-radius:12px}
.tool-body table th{padding:10px;background:#075c35!important;color:#fff!important;text-align:left}
.tool-body table td{padding:9px;border-bottom:1px solid #52736555}
.tool-body :is(.total,.totals,.grandtotal,.sum){font-weight:800;border-top:2px solid #39ff14;padding:10px;background:#075c3525}
.tool-body button{border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer}
.tool-body h2,.tool-body h3{color:#39ff14}.tool-body img{max-width:100%;height:auto}
.tool-body .grid{grid-template-columns:minmax(0,1fr)!important}.tool-body .row{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(120px,1fr))!important}
.tool-body .flag{color:#ffcc33!important}
.tool-body table{width:100%!important;min-width:0!important;border-collapse:collapse;table-layout:auto!important}.tool-body td,.tool-body th{overflow-wrap:anywhere;white-space:normal!important;min-width:0!important}.tool-body td[data-native-number]{white-space:nowrap!important;overflow-wrap:normal!important}
@media(max-width:600px){.tool-body .grid,.tool-body .cols,.tool-body .layout{display:block!important}.tool-body table,.tool-body tbody{display:block!important;width:100%!important;font-size:13px}.tool-body table tr{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;border-bottom:1px solid #20362a;padding:10px 0}.tool-body table tr:has(th){position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)}.tool-body td,.tool-body th{display:block;padding:3px!important;width:auto!important}.tool-body td[data-label]:before{content:attr(data-label);display:block;font-size:11px;color:#9fb3a5;text-align:left}.tool-body table input,.tool-body table select{min-width:0!important;width:100%!important}.tool-body .range{grid-template-columns:repeat(2,minmax(0,1fr))!important}.tool-body .range>*{min-width:0}.tool-body .row{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;min-width:0!important}.tool-body input,.tool-body select,.tool-body textarea{min-width:0!important}.tool-body input[type=checkbox]{width:20px!important;min-width:20px!important}.tool-body *{max-width:100%;box-sizing:border-box}.tool-body pre{white-space:pre-wrap!important;overflow-wrap:anywhere}}
`};
})(window);
