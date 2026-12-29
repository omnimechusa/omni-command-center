(() => {
 'use strict';
 const originals=new Set(['hpwh','pipe','plumb','duct','weld','walkin','ductulator','shopmath','gas']);
 CCNativeTool.styles39=(key,doc,scope)=>{
  if(!originals.has(key))return '';
  const styles=[...doc.querySelectorAll('style')].map(node=>scope(node.textContent.replace(/html\.cc(?:\.cc-tool)?/g,'html'))).join('\n');
  return styles+CCNativeTool.theme39;
 };
 CCNativeTool.theme39=[
 ':host{display:block;min-width:0;max-width:100%;height:auto;container-type:inline-size;color:var(--ink39);color-scheme:dark}',
 ':host,.tool-body{--ink:var(--ink39)!important;--fg:var(--ink39)!important;--bg:var(--page39)!important;--mute:var(--muted39)!important;--muted:var(--muted39)!important;--field:var(--chip39)!important;--line:var(--line39)!important;--brand:var(--accent39)!important;--neon:var(--neon39)!important;--card:var(--surface39)!important;--panel:var(--surface39)!important;--cc-kelly:var(--primary39)!important;--cc-line:var(--line39)!important;--h2:var(--accent39)!important}',
 '.tool-body{background:var(--page39)!important;color:var(--ink39)!important;min-width:0!important;height:auto!important;max-height:none!important;overflow:visible!important;font-family:system-ui,sans-serif!important}',
 '.tool-body *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}',
 '.tool-body :is(nav.tabs,nav#tabs){display:flex!important;flex-wrap:wrap!important;position:static!important;gap:5px;overflow:visible!important}',
 '.tool-body :is(nav.tabs,nav#tabs) button{display:block!important;white-space:normal!important;flex:1 1 auto;padding:8px!important;border-radius:8px!important;background:var(--surface39)!important;color:var(--ink39)!important;border:1px solid var(--outline39)!important}',
 '.tool-body button:is([aria-selected=true],.on,.active){background:var(--primary39)!important;color:var(--ink39)!important;border-color:var(--neon39)!important}',
 '.tool-body :is(input,select,textarea){max-width:100%!important;background:var(--chip39)!important;color:var(--ink39)!important;border:1px solid var(--outline39)!important}',
 '.tool-body :is(.card,.panel){background:var(--surface39)!important;color:var(--ink39)!important;border:1px solid var(--line39)!important;border-radius:14px!important;box-shadow:var(--shadow39)!important}',
 '.tool-body :is(.wrap,main,section,article,table,canvas,svg,img){max-width:100%!important}',
 '@container (max-width:780px){.tool-body :is(.layout,.grid,.cols,.two,.wrap,.shell,.split){grid-template-columns:minmax(0,1fr)!important}.tool-body :is(.row,.bar,.actions,.toolbar){flex-wrap:wrap!important}.tool-body :is(th,td,label){white-space:normal!important;line-height:1.35!important}.tool-body table{width:100%!important;min-width:0!important}.tool-body :is(.sticky,.side,aside){position:static!important;max-height:none!important}}'
 ].join('\n');
})();
