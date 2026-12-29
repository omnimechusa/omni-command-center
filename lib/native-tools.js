/* Shadow DOM host for the existing SharePoint tool pages. The calculator's deferred
   text/x-omni-app block is run only after its SharePoint config promise resolves. */
(function (root) {
  'use strict';
  const cssScope = css => css.replace(/:root/g, ':host').replace(/(^|[},\s])html(?![\w-])/g, '$1:host').replace(/(^|[},\s])body(?![\w-])/g, '$1.tool-body');
  function craneCards(shadow){
    const headings=[...shadow.querySelectorAll('h2,h3,h4')].filter(n=>/^[A-G](?:[.)\s:\u2014\u2013-])/.test(n.textContent.trim()));
    for(const head of headings){
      if(head.closest('.crane-section53'))continue;
      const section=head.closest('section,.card,.panel,.section');
      if(section&&section.querySelectorAll('h2,h3,h4').length===1){section.classList.add('crane-section53');continue}
      const box=document.createElement('section');box.className='crane-section53';head.before(box);
      for(let n=head;n;){const next=n.nextSibling;if(n!==head&&n.nodeType===1&&n.matches('h2,h3,h4')&&headings.includes(n))break;box.append(n);n=next}
    }
  }
  async function mount(key, host, io) {
    if (!host || host.dataset.mounted === key) return;
    host.dataset.mounted = key;
    const aliases = {electrical:'elec'}; key = aliases[key] || key;
    if(['proposal','catalog','quotes'].includes(key))throw Error('This retired tool is not available.');
    const prefix = `boards/cc/tools/${key}/`;
    const read = async file => io.read(prefix + file.replace(/^\.\//, '').replace(/\.(js|css)$/, '.$1.txt'));
    let html = await io.read(prefix + 'index.html.txt');
    if (!html) throw new Error('Shared tool source unavailable: ' + key);
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const original=root.CCNativeTool.styles39?.(key,parsed,cssScope);
    if(original)io={...io,tabs:()=>{}};
    const weldConfig=key==='weld'?await read('config.json.txt'):null;
    if(weldConfig)JSON.parse(weldConfig);
    // Tool-authored presentation is discarded; every calculator uses the board's shared shell.
    const states=[];
    if(!original)for(const node of parsed.querySelectorAll('style')){
      const sheet=new CSSStyleSheet();sheet.replaceSync(node.textContent);
      for(const rule of sheet.cssRules)if(rule.selectorText&&/(?:active|hidden|panel|pane|tab|screen)/i.test(rule.selectorText)&&rule.style?.display)states.push(rule.selectorText+'{display:'+rule.style.display+'}');
    }
    const toolCss=[...parsed.querySelectorAll('style')].map(n=>n.textContent).join('\n');
    const appBlocks = [], normal = [];
    for (const script of [...parsed.querySelectorAll('script')]) {
      // The QR source appends Tom's publish/PIN/preview administration as its
      // own script. Team QR builders keep the original code and saved rows;
      // they never start this owner-only reader or receive customer PINs.
      if(io.userRoot&&key==='qr'&&/\bconst\s+JP23\s*=/.test(script.textContent))continue;
      if(original&&/Command Center embed detection|spdb\.js inlined|var cc=false;try/.test(script.textContent))continue;
      if (script.type === 'text/x-omni-app') { appBlocks.push(script.textContent); continue; }
      if (script.src) {
        if (!/spdb\.js/i.test(script.src)) normal.push(await read(script.getAttribute('src')));
        continue;
      }
      if (!/standalone copies may keep spdb|window\.whenSPDB\s*=|window\.SPDB\s*=/.test(script.textContent)) normal.push(script.textContent);
    }
    parsed.querySelectorAll('script,style,link,title,meta').forEach(n => n.remove());
    if(!original)parsed.querySelectorAll('h1').forEach(n=>n.remove());
    const presentation=['background','background-color','border','border-color','border-radius','box-shadow','color','font','font-size','font-family','padding','margin'];
    const normalize=n=>{if(!n.style)return;for(const p of presentation)if(n.style.getPropertyValue(p))n.style.removeProperty(p);};
    if(!original)parsed.querySelectorAll('[style]').forEach(normalize);
    const shadow = host.shadowRoot || host.attachShadow({mode:'open'});
    shadow.innerHTML = `<style data-tool-shell21>${states.join('\n')}\n${root.CCNativeTool.layout}</style><div class="tool-body tool-shell21">${parsed.body.innerHTML}</div>`;
    if(original){
      shadow.querySelector('[data-tool-shell21]').textContent=original;
      shadow.querySelector('.tool-body').classList.remove('tool-shell21');
    }
    if(original||key==='elec'){
      shadow.querySelector('[data-tool-shell21]').textContent+=[
        '#pxsrc{background:var(--surface39)!important;color:var(--ink39)!important;border:1px solid var(--line39)!important;border-radius:14px!important;margin-bottom:16px}',
        '#pxsrc :is(div:first-child,a){color:var(--accent39)!important}#pxsrc .muted{color:var(--muted39)!important}',
        '#pxsrc button{background:var(--primary39)!important;color:var(--ink39)!important;border:1px solid var(--outline39)!important}',
        '.tool-body :is(input,textarea,select){background:var(--chip39)!important;color:var(--ink39)!important}'
      ].join('\n');
    }
    if(key==='elec'||key==='duct'){
      const css=shadow.querySelector('[data-tool-shell21]');
      css.textContent+=[
        ':host{max-width:100%;min-width:0;container-type:inline-size}',
        '.tool-body :is(.scroll,table,.grid,.card,main,.row,.long-cell27){min-width:0!important;max-width:100%!important;box-sizing:border-box!important}',
        '.tool-body :is(.grid,.cols){grid-template-columns:minmax(0,1fr)!important}',
        '.tool-body :is(.grid>*,td,th,.long-cell27,label){white-space:normal!important;overflow-wrap:anywhere!important;min-width:0!important;height:auto!important;line-height:1.4!important}',
        '.tool-body :is(select,input,textarea){min-width:0!important;max-width:100%!important;box-sizing:border-box!important}',
        '.tool-body :is(.row,.bar,.acts){flex-wrap:wrap!important}',
        '.tool-body .scroll table{width:100%!important;min-width:0!important}',
        '@container (max-width:760px){.tool-body .scroll table:not(.stack-table27) tr{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important}.tool-body .scroll :is(thead,tbody,table){display:block!important}}'
      ].join('\n');
    }
    if(key==='crane')shadow.querySelector('[data-tool-shell21]').textContent+='\n.crane-section53{background:var(--surface39,#13201A);color:var(--ink39,#F2F5F3);border:1px solid var(--line39,#2A4436);border-radius:14px;padding:16px;margin-bottom:16px;box-shadow:var(--shadow39);min-width:0;box-sizing:border-box}';
    // R57: the newer calculators share one look: dark boxes to type in, one card per section.
    const plain57=['grd','spiral','roi','ductdesign','flatrate','cleanbldg','rebates','loadcalc','calc','capplan','alarms','walkin','ductulator','shopmath','gas'].includes(key);
    if(plain57)shadow.querySelector('[data-tool-shell21]').textContent+=[
      '',
      '.tool-body :is(input:not([type=checkbox]):not([type=radio]),textarea,select){background:var(--chip39,#1A2C23)!important;color:var(--ink39,#F2F5F3)!important;border:1px solid var(--line39,#2A4436)!important}',
      '.tool-body :is(section,article,aside,fieldset):not([hidden]):not(:is(section,article,aside,fieldset) *){background:var(--surface39,#13201A);border:1px solid var(--line39,#2A4436);border-radius:14px;padding:16px;margin-bottom:16px;box-sizing:border-box;min-width:0}',
      '.tool-body :is(label,p,td,th,li){color:var(--ink39,#F2F5F3)}'
    ].join('\n');
    // Print opens the tool's own page layout by itself, never the whole board.
    const print57=()=>{
      const sheet=root.open('','_blank');if(!sheet)return void io.error?.(Error('Allow pop-ups for this board to print.'));
      const copy=shadow.querySelector('.tool-body').cloneNode(true),from=shadow.querySelectorAll('.tool-body input,.tool-body select,.tool-body textarea'),to=copy.querySelectorAll('input,select,textarea');
      from.forEach((n,i)=>{const t=to[i];if(!t)return;if(n.tagName==='SELECT')[...t.options].forEach((o,j)=>o.toggleAttribute('selected',j===n.selectedIndex));else if(n.tagName==='TEXTAREA')t.textContent=n.value;else if(/checkbox|radio/.test(n.type))t.toggleAttribute('checked',n.checked);else t.setAttribute('value',n.value);});
      const page=sheet.document,style=page.createElement('style');page.title='Omni Mechanical';style.textContent=toolCss;page.head.append(style);page.documentElement.dataset.theme='light';page.body.append(...page.importNode(copy,true).childNodes);
      sheet.focus();setTimeout(()=>sheet.print(),250);
    };
    const decorate = () => {
      if(original)return;
      if(plain57)shadow.querySelectorAll('button').forEach(n=>{if(/theme|light \/ dark/i.test(n.textContent))n.hidden=true;});
      root.CCBrand33?.plain(shadow);
      if(key==='crane')craneCards(shadow);
      shadow.querySelectorAll('style:not([data-tool-shell21]),link[rel=stylesheet]').forEach(n=>n.remove());
      shadow.querySelectorAll('[style]').forEach(normalize);
      shadow.querySelectorAll('.card .card').forEach(n=>{n.classList.remove('card');n.classList.add('tool-group21');});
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
    const ownPath=p=>p.startsWith('boards/incentives/')?'boards/'+(io.userRoot||'cc')+'/incentives/'+p.slice('boards/incentives/'.length):io.userRoot?'boards/'+io.userRoot+'/tools/'+p.replace(/^boards\//,''):p;
    // R59: queue submissions must use queueAdd's conditional save and read-back.
    const write=(p,text)=>{
      const parts=decodeURIComponent(String(p)).replace(/\\/g,'/').split('/'),clean=[];
      for(const part of parts){if(part==='..')clean.pop();else if(part&&part!=='.')clean.push(part);}
      if(/(?:^|\/)boards\/cc\/inbox\.json$/i.test(clean.join('/')))throw Error('Use SPDB.queueTask to save work for Claude.');
      return io.write(ownPath(p),text);
    };
    const transport={
      read:io.read,personalRead:p=>io.read(ownPath(p)),write,
      readUri:uri=>{const rel=decodeURIComponent(String(uri)).split('/Claude outputs/')[1];if(!rel)throw Error('Unsupported tool URI');return io.read(rel);},
      list:p=>io.list?.(p),copy:(...args)=>{if(io.userRoot)throw Error('Team tool copy is not allowed');return io.copy?.(...args);}
    };
    const fileFor = board => board === 'permits' ? 'boards/permits/' : `boards/${board}/`;
    const parse=raw=>JSON.parse(raw)||{docs:{}};
    const missing=e=>/not.?found|ENOENT|404/i.test(String(e));
    const load = async(board,col)=>{const p=fileFor(board)+col+'.json';if(io.userRoot){try{return parse(await io.read(ownPath(p)));}catch(e){if(!missing(e))throw e;}}try{return parse(await io.read(p));}catch(e){if(missing(e))return{docs:{}};throw e;}};
    const save = async (board,col,value) => { value.updatedAt=new Date().toISOString();await write(fileFor(board)+col+'.json',JSON.stringify(value));for(const notify of subscriptions.get(board+'/'+col)||[])void notify();return value; };
    const subscribe=(board,col,fn,onError)=>{const path=board+'/'+col,tick=()=>Promise.resolve().then(fn).catch(error=>onError?onError(error):io.error?.(error));if(!subscriptions.has(path))subscriptions.set(path,new Set());subscriptions.get(path).add(tick);void tick();return()=>subscriptions.get(path)?.delete(tick);};
    const snapshot = async (board,col) => {const v=await load(board,col),docs=Object.entries(v.docs||{}).filter(([,x])=>x&&!x._deleted&&!x.removed&&x.source!=='native-host').map(([id,x])=>({id,data:()=>x}));return{docs,missing:!docs.length};};
    const db = board => {
      const doc = path => {const [col,...rest]=path.split('/'),id=rest.join('/');return {
        get:async()=>{const v=await load(board,col),x=v.docs?.[id];return{exists:!!x&&!x._deleted,data:()=>x};},
        onSnapshot:(cb,onError)=>subscribe(board,col,async()=>cb(await doc(path).get()),onError),
        set:async(x,o={})=>{const v=await load(board,col);v.docs=v.docs||{};v.docs[id]=o.merge?{...(v.docs[id]||{}),...x}:x;return save(board,col,v);},
        update:async(x)=>{const v=await load(board,col);if(!v.docs?.[id])throw Error('Saved record not found');v.docs[id]={...v.docs[id],...x};return save(board,col,v);},
        delete:async()=>{const v=await load(board,'delete-candidates');v.docs=v.docs||{};v.docs[path]={path,requested_at:new Date().toISOString()};await save(board,'delete-candidates',v);throw Error('Deletion candidate recorded; human review required.');}
      };};
    const collection = col => ({doc:id=>doc(col+'/'+id),add:async x=>{const id=crypto.randomUUID();await doc(col+'/'+id).set(x);return{id};},get:()=>snapshot(board,col),onSnapshot:(cb,onError)=>subscribe(board,col,async()=>cb(await snapshot(board,col)),onError),orderBy(){return this;},limit(){return this;},where(){return this;}});
      return{doc,collection,transport,onTab:fn=>tabs.add(fn),announceTabs:(_b,items)=>io.tabs?.(items||[],key=>tabs.forEach(fn=>fn(key)))};
    };
    const SPDB={open:db,makeDb:db,onTab:fn=>tabs.add(fn),announceTabs:(_b,items)=>io.tabs?.(items||[],key=>tabs.forEach(fn=>fn(key))),ROOT_PATH:'Open Construction Projects/Claude outputs',DRIVE:io.drive||'native'};
    const queueTask=async item=>{
      if(io.userRoot||!io.canQueueTask?.())throw Error('Queueing work is available on Tom’s board only.');
      const title=String(item?.title??'').slice(0,160),text=String(item?.text??'').slice(0,12000),project=String(item?.project??'');
      return await io.queueTask({title,text,project});
    };
    Object.defineProperty(SPDB,'queueTask',{get:()=>!io.userRoot&&io.canQueueTask?.()&&typeof io.queueTask==='function'?queueTask:undefined});
    const D=new Proxy(document,{get(o,k){if(k==='getElementById')return id=>shadow.getElementById(id);if(k==='querySelector')return q=>shadow.querySelector(q);if(k==='querySelectorAll'||k==='getElementsByTagName')return q=>shadow.querySelectorAll(q);if(k==='getElementsByClassName')return q=>shadow.querySelectorAll('.'+q);if(k==='addEventListener')return(...a)=>shadow.addEventListener(...a);if(k==='removeEventListener')return(...a)=>shadow.removeEventListener(...a);if(k==='activeElement')return shadow.activeElement;if(k==='body')return shadow.querySelector('.tool-body');if(k==='documentElement')return host;if(k==='head')return shadow;const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=v;return true;}});
    // A slow config response from a tool just closed must not start the next tool
    // with the previous tool's prices. Keep deferred config state per mount.
    const scoped={__PX:undefined,__px:undefined,__STALE:undefined,__omniRunApp:undefined};
    const W=new Proxy(window,{get(o,k){if(Object.prototype.hasOwnProperty.call(scoped,k))return scoped[k];if(k==='document')return D;if(k==='SPDB')return SPDB;if(k==='__CC__')return true;if(k==='__CCTOOL__')return false;if(k==='parent'||k==='top')return W;if(k==='print'&&plain57)return print57;if(k==='scrollTo')return()=>host.scrollIntoView({block:'start'});const v=o[k];return typeof v==='function'&&!/^[A-Z]/.test(String(k))?v.bind(o):v;},set(o,k,v){if(Object.prototype.hasOwnProperty.call(scoped,k))scoped[k]=v;else if(k!=='SPDB')o[k]=v;return true;}});
    const appCode=appBlocks.join('\n;\n');
    W.__omniRunApp=()=>{if(!host.isConnected)return;new Function('document','window','claude','whenSPDB','parent','top','SPDB','__px',appCode)(D,W,undefined,cb=>cb(SPDB),W,W,SPDB,(...args)=>W.__px(...args));};
    const Request39=key!=='weld'?XMLHttpRequest:class {
      open(method,url){if(method!=='GET'||!/^config\.json\?/.test(url))throw Error('Unknown price request')}
      send(){this.status=200;this.responseText=weldConfig;queueMicrotask(()=>this.onload?.())}
    };
    const normalCode=normal.join('\n;\n');
    new Function('document','window','claude','whenSPDB','parent','top','SPDB','XMLHttpRequest',normalCode)(D,W,undefined,cb=>cb(SPDB),W,W,SPDB,Request39);
    if(key==='hpwh'&&typeof sub==='function'&&sub()==='codes'){
      shadow.getElementById('t-codes')?.click();
      requestAnimationFrame(()=>{if(host.isConnected)root.scrollTo({top:0,behavior:'instant'})});
    }
    let last='', pending=Promise.resolve();
    const record=()=>{
      if(!host.isConnected)return;
      const inputs=[...shadow.querySelectorAll('input,select,textarea')].map(n=>({id:n.id,name:n.name,type:n.type,value:n.value,checked:n.checked}));
      const outputs=shadow.querySelector('.tool-body').innerText;
      const signature=JSON.stringify({inputs,outputs});if(signature===last||!outputs.trim())return;last=signature;
      pending=pending.then(async()=>{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature+'|'+(io.user||'Unknown'))),id='run21-'+[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');const runs=await load(key,'runs');runs.docs=runs.docs||{};if(runs.docs[id])return;runs.docs[id]={inputs,outputs,user:io.user||'Unknown',time:new Date().toISOString(),source:'native-host'};await save(key,'runs',runs);}).catch(e=>io.error?.(e));
    };
    let timer;const schedule=()=>{clearTimeout(timer);timer=setTimeout(record,500);};
    shadow.addEventListener('input',schedule);shadow.addEventListener('change',schedule);
    shadow.addEventListener('click',e=>{if(e.target.closest('button'))schedule();});
    new MutationObserver(schedule).observe(shadow.querySelector('.tool-body'),{childList:true,subtree:true,characterData:true});
    setTimeout(record,1000);
  }
  root.CCNativeTool={mount,craneCards,layout:root.CCToolShell21};
})(window);
