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
   bubble.append(node('small','s',(m.role==='human'?'You':'Claude')+' · '+dts(m.at)),node('div','text48',m.text));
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
 const api={chain,archiveRows,archive:section,mount,remember,read};
 root.CCChatHistory=api;
 if(typeof module==='object')module.exports=api;
})(globalThis);
