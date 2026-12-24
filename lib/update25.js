/* Shell updates are independent of Microsoft sign-in and board data. */
'use strict';
(() => {
 const BUILD=177,script=new URL(document.currentScript.src),base=new URL('../',script),versionURL=new URL('version.json',base),workerURL=new URL('sw.js',base);
 let checking=null,registration=null,latestSeen=BUILD;
 // Hide the shell while its version is checked, before any board content can paint.
 document.documentElement.setAttribute('data-shell-boot55','');
 window.CCShellReady55=(async()=>{
  try{
   const response=await Promise.race([fetch(new URL('version.json?boot='+Date.now(),base),{cache:'no-store',credentials:'same-origin'}),new Promise(resolve=>setTimeout(()=>resolve(null),1100))]);
   const latest=response?.ok?await response.json():null;
   if(Number.isInteger(latest?.version)&&latest.version>BUILD){
    const key='omni.bootAttempt55.'+latest.version;let attempted=false;
    try{attempted=sessionStorage.getItem(key)==='1';sessionStorage.setItem(key,'1');}catch{attempted=new URL(location.href).searchParams.get('v')===String(latest.version);}
    if(!attempted){const url=new URL(location.href);url.searchParams.set('v',String(latest.version));url.searchParams.set('ccShell',String(Date.now()));location.replace(url.href);return false;}
    // A stale server must not reveal its old application after a failed update.
    const showStale=()=>{document.body.replaceChildren(Object.assign(document.createElement('p'),{textContent:'The current version could not load. Refresh to retry.'}));document.documentElement.removeAttribute('data-shell-boot55');};
    if(document.readyState==='loading')addEventListener('DOMContentLoaded',showStale,{once:true});else showStale();return false;
   }
  }catch{/* A current local shell can open offline. */}
  document.documentElement.removeAttribute('data-shell-boot55');return true;
 })();
 const hadController=!!navigator.serviceWorker?.controller;
 function showNotice(value){
  const show=()=>{const key='omni.updated25.'+value;let seen=false;try{seen=sessionStorage.getItem(key)==='1';sessionStorage.setItem(key,'1');}catch{/* Optional notice when storage is full. */}if(seen||document.getElementById('update-notice25'))return;const n=document.createElement('div');n.id='update-notice25';n.setAttribute('role','status');n.textContent='Updated to v'+value;n.style.cssText='position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:9999;padding:10px 18px;border-radius:12px;background:#075b38;color:white;font-weight:bold';document.body.append(n);setTimeout(()=>n.remove(),8000);};
  if(document.body)show();else addEventListener('DOMContentLoaded',show,{once:true});
 }
 const query=new URL(location.href),notice=query.searchParams.get('ccUpdated');
 // A network-first HTML response can already contain the new shell before the
 // old worker redirects. Remember the last loaded build in this window too.
 try{const previous=Number(sessionStorage.getItem('omni.loadedBuild25'));sessionStorage.setItem('omni.loadedBuild25',String(BUILD));if(previous>0&&previous<BUILD)showNotice(BUILD);}catch{/* Updating must also work when optional storage is unavailable. */}
 if(notice&&/^\d+$/.test(notice)&&Number(notice)===BUILD){
  query.searchParams.delete('ccUpdated');history.replaceState(history.state,'',query.href);
  showNotice(notice);
 }
 if(!('serviceWorker' in navigator)||!(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))return;
 navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='OMNI_BUILD_QUERY')event.ports[0]?.postMessage({version:BUILD});});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&latestSeen<=BUILD)showNotice(BUILD);});
 async function check(){
  if(checking)return checking;
  checking=(async()=>{
   try{
    const url=new URL(versionURL);url.searchParams.set('check',String(Date.now()));
    const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)return;
    const latest=await response.json();if(!Number.isInteger(latest.version)||latest.version<BUILD)return;latestSeen=latest.version;
    registration=registration||await navigator.serviceWorker.register(workerURL,{scope:base.pathname,updateViaCache:'none'});
    await registration.update();
    registration.waiting?.postMessage({type:'SKIP_WAITING'});
    navigator.serviceWorker.controller?.postMessage({type:'CHECK_VERSION',pageVersion:BUILD});
   }catch(error){console.info('[Shell update] Offline or update unavailable:',error.name);}
  })().finally(()=>checking=null);return checking;
 }
 addEventListener('focus',check);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void check();});
 window.CCUpdate25={check,version:BUILD};void check();
})();
