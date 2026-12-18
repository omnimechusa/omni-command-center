/* Shared Round33 responsiveness. Every source/role check remains in its renderer. */
'use strict';
(()=>{
 const write=gw;gw=async function(...args){CCRouteCache33.invalidate();try{return await write.apply(this,args);}finally{CCRouteCache33.invalidate();}};
 const rpc=rpcOp;rpcOp=async function(op,...args){if(op==='write')CCRouteCache33.invalidate();return rpc.call(this,op,...args);};
 document.addEventListener('change',e=>{if(e.target.matches?.('input[type=checkbox],input[type=radio],select'))CCRouteCache33.invalidate();},true);
 const changed=window.CCProfileChanged;window.CCProfileChanged=function(...args){CCRouteCache33.invalidate();photoObserve33?.disconnect();for(const url of Object.values(PH.url))URL.revokeObjectURL(url);for(const url of Object.values(PH.full||{}))URL.revokeObjectURL(url);PH.full={};PH.url={};PH.bad={};PH.q=[];PH.trace=null;PH.loading=null;return changed?.apply(this,args);};
 document.getElementById('refresh').addEventListener('click',()=>{CCRouteCache33.invalidate();PH.bad={};PH.trace=null;setTimeout(()=>void phFill(),0);},true);

 function chatSide33(){
  const layout=view.querySelector('.chat-layout26'),aside=layout?.querySelector(':scope > .chat-side26');if(!layout||!aside)return;
  const id='chat-side33-'+cur.tab+'-'+sub();aside.id=id;
  let opener=view.querySelector('[data-x="chatSide33"]');if(!opener){opener=document.createElement('button');opener.className='btn chat-side-toggle33';opener.dataset.x='chatSide33';opener.textContent='New chat / Queue / Ask Claude';layout.before(opener);}
  if(!aside.querySelector('[data-x="chatSideClose33"]')){const close=document.createElement('button');close.className='btn chat-side-close33';close.dataset.x='chatSideClose33';close.textContent='Close panel';aside.prepend(close);}
  const open=store.get('drawer18.'+id,false);layout.classList.toggle('chat-side-open33',open);aside.hidden=!open;opener.setAttribute('aria-expanded',String(open));opener.setAttribute('aria-controls',id);
 }
 function toggleChatSide33(open){const layout=view.querySelector('.chat-layout26'),aside=layout?.querySelector('.chat-side26');if(!aside)return;const opener=view.querySelector('[data-x="chatSide33"]');layout.classList.toggle('chat-side-open33',open);aside.hidden=!open;opener.setAttribute('aria-expanded',String(open));store.set('drawer18.'+aside.id,open);(open?aside.querySelector('textarea,input,button'):opener)?.focus({preventScroll:true});}
 X.chatSide33=()=>toggleChatSide33(view.querySelector('[data-x="chatSide33"]')?.getAttribute('aria-expanded')!=='true');X.chatSideClose33=()=>toggleChatSide33(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.activeElement?.closest('.chat-side26'))toggleChatSide33(false);});
 const previousRender33=render;render=async function(...args){await previousRender33.apply(this,args);chatSide33();};
 window.CCInteractions33={chatSide:chatSide33};
})();
