/* Owner-only conversation boxes. No message data goes into persistent browser storage. */
(function(root){
 'use strict';
 const allowed=()=>CCProfiles.owner()&&CCProfiles.email===CCOwner22.tom&&CCOwner22.boardIdentity()===CCOwner22.tom;
 const valid=id=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
 async function read(id,epoch){
  if(!allowed()||epoch!==CCProfiles.epoch||!(id==='index'||valid(id)))throw Error('History unavailable');
  const meta=await g('/me/drive/root:/Omni%20Board%20Private/chat-history/'+id+'.json?$select=id,content.downloadUrl',{cache:'no-store'});
  CCProfiles.stable(epoch);
  const url=new URL(meta['@microsoft.graph.downloadUrl']);
  if(!allowed()||url.protocol!=='https:'||!url.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected drive');
  const response=await fetch(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('History unavailable');
  const result=await response.json();
  CCProfiles.stable(epoch);
  return result;
 }
 function chain(index,id){
  const seen=new Set([id]),pending=[...(index[id]?.previous||[])],out=[];
  for(const key of pending){
   if(!valid(key)||seen.has(key))continue;
   seen.add(key);out.push(key);
   pending.push(...(index[key]?.previous||[]));
  }
  const date=k=>Date.parse(index[k]?.created||index[k]?.activity)||0;
  return out.sort((a,b)=>date(a)-date(b));
 }
 function archiveRows(log,inventory,now=Date.now(),index={}){
  const open=new Set(inventory.map(r=>r.id)),jobs=new Set();
  const earlier=new Set(inventory.flatMap(r=>chain(index,r.id)));
  for(const row of inventory){
   const t=CCChatJobs47.title(row.n);
   if(!t.separate)jobs.add(t.key);
  }
  return (log?.items||[]).filter(r=>Date.parse(r.seen)>=now-60*864e5).map(r=>{
   const t=CCChatJobs47.title(r.title),reopened=open.has(r.id);
   const approved=/\bok to archive\b/i.test(r.left||'')&&!/\b(?:not|never)\s+ok to archive\b/i.test(r.left||'');
   const unfinished=!reopened&&!earlier.has(r.id)&&!jobs.has(t.key)&&!approved;
   return {...r,unfinished,status:reopened?'Reopened':unfinished?'Archived with work left':'Archived'};
  }).sort((a,b)=>Number(b.unfinished)-Number(a.unfinished)||Date.parse(b.seen)-Date.parse(a.seen));
 }
 function archiveHTML(log,inventory,personal,index){
  if(!log)return '<details><summary>Archived</summary><p class="s">Archive log unavailable.</p></details>';
  const rows=archiveRows(log,inventory,Date.now(),index).filter(r=>isPersonalChat(r.title,r.project,'')===personal);
  return '<details data-archive48><summary>Archived ('+rows.length+')</summary><input type="search" aria-label="Search archived chats" placeholder="Search archived chats">'+rows.map(r=>
   '<div data-entry48><a target="_blank" rel="noopener" href="'+CCChatJobs47.link(r.id)+'">'+esc(CCChatJobs47.display(r.title))+'</a> · '+esc(r.status)+
   '<p class="s">'+esc([r.project,r.account,r.lastActivity&&dts(r.lastActivity),'Seen '+dts(r.seen),r.left].filter(Boolean).join(' · '))+'</p></div>').join('')+'</details>';
 }
 const node=(tag,cls,text)=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
 };
 // Deliberately no HTML parser or innerHTML: chat content is untrusted text.
 function cleanText(value){
  return String(value||'').split('\n').filter(line=>!/^\s*(?:This block is not supported on your current device yet[.!]?|\[?(?:tool_use|tool_result|tool call|tool result)\b[^\n]*)\s*$/i.test(line)).join('\n');
 }
 function inline(parent,text){
  const pattern=/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^\s)]+\))/g;let at=0;
  for(const m of text.matchAll(pattern)){
   parent.append(document.createTextNode(text.slice(at,m.index)));const token=m[0];let el;
   if(token[0]==='`')el=node('code','',token.slice(1,-1));
   else if(token.startsWith('**'))el=node('strong','',token.slice(2,-2));
   else {const link=token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);try{const url=new URL(link[2]);if(!['https:','http:','mailto:'].includes(url.protocol))throw Error();el=node('a','',link[1]);el.href=url.href;el.rel='noopener noreferrer';el.target='_blank';}catch{el=document.createTextNode(token);}}
   parent.append(el);at=m.index+token.length;
  }
  parent.append(document.createTextNode(text.slice(at)));
 }
 function renderText(value){
  const host=node('div','text48',''),lines=cleanText(value).split('\n');let i=0;
  const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
  const delimiter=line=>/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line||'');
  const block=line=>/^\s*(?:#{1,6}\s|```|>|[-*+]\s|\d+[.)]\s)/.test(line||'');
  while(i<lines.length){
   const line=lines[i];if(!line.trim()){i++;continue;}
   if(/^\s*```/.test(line)){const pre=node('pre','',''),code=node('code','','');const body=[];i++;while(i<lines.length&&!/^\s*```/.test(lines[i]))body.push(lines[i++]);i++;code.textContent=body.join('\n');if(code.textContent.trim()){pre.append(code);host.append(pre);}continue;}
   if(line.includes('|')&&delimiter(lines[i+1])){
    const headers=cells(line),table=node('table','',''),head=node('thead','',''),tr=node('tr','',''),body=node('tbody','','');
    for(const label of headers){const th=node('th','','');th.scope='col';inline(th,label);tr.append(th);}head.append(tr);i+=2;
    while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){const row=node('tr','',''),values=cells(lines[i++]);for(let c=0;c<headers.length;c++){const td=node('td','','');inline(td,values[c]||'');row.append(td);}body.append(row);}
    table.append(head,body);host.append(table);continue;
   }
   const heading=line.match(/^\s*(#{1,6})\s+(.+)$/);if(heading){const h=node('h'+heading[1].length,'','');inline(h,heading[2]);host.append(h);i++;continue;}
   const list=line.match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.+)$/);
   if(list){const ordered=!!list[2],el=node(ordered?'ol':'ul','','');if(ordered)el.start=Number(list[2]);while(i<lines.length){const m=lines[i].match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.+)$/);if(!m||!!m[2]!==ordered)break;const li=node('li','','');inline(li,m[3]);el.append(li);i++;}host.append(el);continue;}
   if(/^\s*>/.test(line)){const quote=node('blockquote','','');const text=[];while(i<lines.length&&/^\s*>/.test(lines[i]))text.push(lines[i++].replace(/^\s*>\s?/,''));inline(quote,text.join('\n'));host.append(quote);continue;}
   const paragraph=[line];i++;while(i<lines.length&&lines[i].trim()&&!block(lines[i])&&!delimiter(lines[i+1]))paragraph.push(lines[i++]);const p=node('p','','');inline(p,paragraph.join('\n'));host.append(p);
  }
  return host;
 }
 function conversation(id,info,data,earlier){
  const section=node('div','conversation48','');
  if(earlier){
   const dates=[info.created,info.activity].filter(Boolean).map(dts).join(' – ');
   const a=node('a','', 'Earlier chat: '+(info.title&&info.title!==id?CCChatJobs47.display(info.title):'Title unavailable')+', '+(info.title!==id&&info.account||'Account unavailable')+', '+(dates||'Date unavailable'));
   a.href=CCChatJobs47.link(id);a.target='_blank';a.rel='noopener';
   const h=node('h4','', '');h.append(a);section.append(h);
  }
  if(!data||info.failed)section.append(node('p','s',data?'Showing the last good copy.':"This chat couldn't be loaded."));
  for(const m of data?.messages||[]){
   if(!['human','assistant'].includes(m.role)||!m.text)continue;
   const bubble=node('div','bubble24 '+(m.role==='human'?'human24':'assistant24'),'');
   bubble.append(node('small','s',(m.role==='human'?'You':'Claude')+' · '+dts(m.at)),m.role==='assistant'?renderText(m.text):node('div','text48',m.text));
   section.append(bubble);
  }
  return section;
 }
 const bottom=box=>box.scrollHeight-box.clientHeight-box.scrollTop<=3;
 let generation,observer;
 const saved=new Map();
 let archiveData;
 function section(log,inventory,personal){
  archiveData={log,inventory,personal,epoch:CCProfiles.epoch};
  return archiveHTML(log,inventory,personal);
 }
 function remember(view){
  if(!allowed()||generation!==CCProfiles.epoch)return;
  for(const box of view.querySelectorAll('[data-history48]')){
   const field=box.parentElement.querySelector('textarea[data-wt]');
   saved.set(box.dataset.history48,{value:field?.value||'',top:box.scrollTop,follow:bottom(box),loaded:box.dataset.loaded48||''});
  }
 }
 function mount(view){
  observer?.disconnect();
  const epoch=CCProfiles.epoch;
  if(generation!==epoch){saved.clear();generation=epoch;}
  if(!allowed())return;
  const archive=view.querySelector('[data-archive48]');
  if(archive)archive.oninput=e=>{
   const q=e.target.value.trim().toLowerCase();
   for(const row of archive.querySelectorAll('[data-entry48]'))row.hidden=!row.textContent.toLowerCase().includes(q);
  };
  let index;
  function getIndex(){
   if(!index)index=read('index',epoch).then(result=>{
    if(archive?.isConnected&&archiveData?.epoch===epoch&&allowed()){
     const {log,inventory,personal}=archiveData;
     const template=document.createElement('template');
     template.innerHTML=archiveHTML(log,inventory,personal,result.chats);
     const input=archive.querySelector('input');
     for(const item of archive.querySelectorAll('[data-entry48]'))item.remove();
     archive.append(...template.content.querySelectorAll('[data-entry48]'));
     if(input.value)input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    return result.chats;
   });
   return index;
  }
  const current=box=>box.isConnected&&allowed()&&CCProfiles.epoch===epoch;
  async function show(box){
   const id=box.dataset.history48;
   const state=box.dataset.ready48?{top:box.scrollTop,follow:bottom(box),loaded:box.dataset.loaded48}:saved.get(id);
   const token=box.load48||Symbol();box.load48=token;
   const live=()=>current(box)&&box.load48===token;
   try{
    const entries=await getIndex(),info=entries[id];
    if(!live())return;
    if(!info||info.version==null)throw Error('History pending');
    const earlier=chain(entries,id);
    const signature=JSON.stringify([info.version,info.failed,earlier.map(k=>[k,entries[k]?.version])]);
    if(box.dataset.ready48===signature)return;
    const data=await read(id,epoch);
    if(!live()||data.id!==id)return;
    const main=conversation(id,info,data,false);
    const more=node('button','btn','Show earlier chats');
    more.type='button';
    const loaded=new Set();
    let busy=false;
    async function prepend(n,restore=false){
     if(busy||!live())return;
     busy=true;more.disabled=true;
     try{
      while(n-->0&&earlier.length&&live()){
       const key=earlier.pop();
       const previous=await read(key,epoch).catch(()=>null);
       if(!live())return;
       const height=box.scrollHeight,top=box.scrollTop;
       more.after(conversation(key,entries[key]||{},previous?.id===key?previous:null,true));
       loaded.add(key);box.dataset.loaded48=[...loaded].join(',');
       more.hidden=!earlier.length;
       if(!restore)box.scrollTop=top+box.scrollHeight-height;
      }
     }finally{busy=false;more.disabled=false;}
    }
    const position=box.dataset.ready48?{top:box.scrollTop,follow:bottom(box)}:state;
    box.onscroll=null;
    box.replaceChildren(more,main);
    more.hidden=!earlier.length;
    box.dataset.loaded48='';
    if(state?.loaded)await prepend(state.loaded.split(',').length,true);
    if(!live())return;
    box.dataset.ready48=signature;
    box.scrollTop=!position||position.follow?box.scrollHeight:position.top;
    more.onclick=()=>prepend(earlier.length);
    let last=box.scrollTop;
    box.onscroll=()=>{
     const up=box.scrollTop<last;last=box.scrollTop;
     if(up&&last<=60&&earlier.length)void prepend(1);
    };
   }catch{
    if(live()&&!box.querySelector('.unavailable48'))box.prepend(node('p','s unavailable48',"Full chat couldn't be loaded. Showing the last available exchange."));
   }
  }
  observer=new IntersectionObserver(events=>{
   for(const e of events)if(e.isIntersecting){
    observer.unobserve(e.target);void show(e.target);
   }
  },{rootMargin:'500px 0px'});
  for(const box of view.querySelectorAll('[data-history48]')){
   const id=box.dataset.history48;
   if(!box.bound48){
    box.bound48=true;
    const field=box.parentElement.querySelector('textarea[data-wt]');
    if(field&&saved.has(id))field.value=saved.get(id).value;
    box.scrollTop=box.scrollHeight;
   }
   if(valid(id))observer.observe(box);
  }
 }
 const api={renderText,cleanText,chain,archiveRows,archive:section,mount,remember,read};
 root.CCChatHistory=api;
 if(typeof module==='object')module.exports=api;
})(globalThis);
