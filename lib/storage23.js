/* Optional browser storage must never prevent authentication or rendering. */
(function(root){
 'use strict';
 const memory=new Map(),fallback=new Map();let purge=null;
 const layoutSchema=77;
 try{if(root.localStorage.getItem('omni.layoutSchema')!==String(layoutSchema)){
  const route=root.localStorage.getItem('omni.route');if(route){try{const value=JSON.parse(route);value.sub={};root.localStorage.setItem('omni.route',JSON.stringify(value));}catch{root.localStorage.removeItem('omni.route');}}
  for(const key of Object.keys(root.localStorage))if(/^omni\.(?:list21\.|drawer18\.|fold24\.)/.test(key))root.localStorage.removeItem(key);
  root.localStorage.removeItem('omni.actionWho18');
  root.localStorage.setItem('omni.layoutSchema',String(layoutSchema));
 }}catch{/* Preferences cannot block boot. */}

 const isQuota=e=>/QuotaExceeded|NS_ERROR_DOM_QUOTA_REACHED|cache_quota_exceeded|exceeded.*(?:quota|storage capacity)/i.test([e?.name,e?.errorCode,e?.message].join(' '));
 const preference=k=>/^(?:layoutSchema|chatSort47\.(?:work|personal)|commandSeen46|panelWidth\.(?:left|right)|actionWho18|actionWho27\..*|viewed27\..*|leadFilters27|personal27\..*|sidebarCollapsed24|route|clientId|jobDept|bidWho|plPer|scPer|fuWho|uniView|mgmtView|todoList|teamTodoList26|lastShow|drawer18\..*|list21\..*|sort6\..*|timecard-history21\..*)$/.test(k);
 async function purgeOnce(){
  if(!purge)purge=(async()=>{try{if(root.caches)await Promise.all((await root.caches.keys()).map(k=>root.caches.delete(k)));}catch(e){console.warn('[Optional cache purge]',e?.name);}})();
  await purge;
 }
 // Includes writes by MSAL and embedded tools. The memory copy is authoritative
 // when a write fails, so immediate MSAL reads still find the value.
 if(root.Storage){
  const proto=root.Storage.prototype,set=proto.setItem,get=proto.getItem,remove=proto.removeItem,clear=proto.clear;
  const map=s=>{if(!fallback.has(s))fallback.set(s,new Map());return fallback.get(s);};
  proto.setItem=function(k,v){k=String(k);v=String(v);try{set.call(this,k,v);map(this).delete(k);}catch(e){map(this).set(k,v);if(isQuota(e))void purgeOnce().then(()=>{try{set.call(this,k,v);map(this).delete(k);}catch{/* Continue with memory. */}});}};
  proto.getItem=function(k){const m=map(this);return m.has(String(k))?m.get(String(k)):(()=>{try{return get.call(this,k);}catch{return null;}})();};
  proto.removeItem=function(k){map(this).delete(String(k));try{remove.call(this,k);}catch{/* Optional storage. */}};
  proto.clear=function(){map(this).clear();try{clear.call(this);}catch{/* Optional storage. */}};
 }
 // All app-owned persisted payloads from older versions are removed, retaining
 // only small navigation/filter preferences. No Graph/SharePoint values migrate.
 try{for(const key of Object.keys(root.localStorage||{}))if(key.startsWith('omni.')&&!preference(key.slice(5)))root.localStorage.removeItem(key);}catch{/* Storage can be unavailable in private browsing. */}
 async function estimate(){try{const value=await root.navigator?.storage?.estimate();api.estimate=value||{unavailable:true};console.info('[Command Center storage usage/quota]',api.estimate);return api.estimate;}catch(e){api.estimate={unavailable:true,error:e?.name};return api.estimate;}}
 const api={isQuota,purgeOnce,preference,memory,estimate:null,measure:estimate,resetMemory(){memory.clear();fallback.clear();}};root.CCStorage23=api;
 void estimate();
})(globalThis);
