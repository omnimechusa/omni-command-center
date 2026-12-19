/* Command Center views (Tom 11/22: every board is rebuilt as this board's own code, no original pages).
   A view = cc/<name>/view.html + view.css + view.js, all owned and edited here. It draws inside its own root (so its styles
   can't leak), is kept alive across renders, and reads the shared SharePoint database (SPDB / CC.ccDirect). */
(function(){
const VER="101",DEF={},LIVE={},LOADING={};
const get=p=>new Promise(res=>{const x=new XMLHttpRequest();x.open("GET",p+"?v="+VER);x.onload=()=>res(x.status<300?x.responseText:null);x.onerror=()=>res(null);x.send()});
const script=p=>LOADING[p]||(LOADING[p]=new Promise(res=>{const s=document.createElement("script");s.src=p+"?v="+VER;s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s)}));
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function open(u){if(!/^(https?:|mailto:|tel:)/i.test(u))return;const a=document.createElement("a");a.href=u;a.target="_blank";a.rel="noopener";a.style.display="none";document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),0)}
async function attach(slot){
 const name=slot.dataset.view,tab=slot.dataset.tab||"",identity=window.CCProfiles?.epoch;let M=LIVE[name];
 if(M){M.desired=tab;slot.replaceWith(M.host);if(M.fns.length||M.hash)queueMicrotask(()=>{if(M.host.isConnected&&M.desired===tab)M.go(tab);});return}
 let opt={};try{opt=JSON.parse(slot.dataset.opt||"{}")}catch(e){}
 const host=document.createElement("div");host.className="ccpage cc";host.setAttribute("data-theme","dark");host.setAttribute("data-ccview",name);slot.replaceWith(host);
 const root=host.attachShadow({mode:"open"});
 M=LIVE[name]={name,host,root,desired:tab,fns:[],hash:opt.dash?tab:"",current(){return LIVE[name]===this&&window.CCProfiles?.epoch===identity},go(t){if(!t||!this.current())return;if(opt.dash){if(t!==this.hash){this.hash=t;try{window.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}}}else this.fns.forEach(f=>{try{f(t)}catch(e){console.warn(e)}})}};
 root.innerHTML=`<p style="color:#9fb3a5;font:13px Inter,system-ui">Loading…</p>`;
 const base="cc/"+name+"/";
 const [html,css,ok,d3]=await Promise.all([get(base+"view.html"),get(base+"view.css").then(css=>css==null?null:get("cc/lib/controls32.css").then(shared=>css+"\n"+(shared||""))),DEF[name]?true:script(base+"view.js"),opt.dash?script("boards/lib/d3.min.js").then(()=>window.d3):null,opt.dash?script("cc/lib/dash.js"):null]);
 if(!M.current())return;
 if(html==null||css==null||!DEF[name]){root.innerHTML=`<p style="color:#ff5c5c;font:13px Inter,system-ui">Couldn't load the ${esc(name)} view (${html==null?"view.html ":""}${css==null?"view.css ":""}${!DEF[name]?"view.js":""}).</p>`;delete LIVE[name];return}
 root.innerHTML=`<style>${css}</style><div class="ccv-note" id="ccvNote" hidden></div><div class="pg-body">${html}</div>`;
 window.CCBrand33?.plain(root);
 // links: claude.ai only opens clicks on links in the page itself, so re-click a copy out there
 root.addEventListener("click",e=>{if(e.defaultPrevented||e.button>0)return;const a=e.composedPath().find(n=>n&&n.tagName=="A"&&n.getAttribute&&n.getAttribute("href"));if(!a)return;const h=a.getAttribute("href");
  if(!h||h[0]=="#"||/^javascript:/i.test(h)||a.hasAttribute("download"))return;e.preventDefault();try{open(new URL(h,location.href).href)}catch(x){}});
 const LOC={get hash(){return M.hash?"#"+M.hash:""},set hash(v){M.hash=String(v).replace(/^#/,"")},search:"",title:""};
 const SP=window.SPDB?Object.assign({},window.SPDB,{inCommandCenter:true,onTab:f=>M.fns.push(f),announceTabs:()=>{}}):null;
 const ENV={R:root,host,SP,LOC,M,d3,opt,open};
 if(opt.dash)ENV.dash=window.CCDash.make(root,opt.dash,()=>window.CC);
 try{DEF[name](ENV)}catch(e){console.error("view",name,e);const p=document.createElement("p");p.style.cssText="color:#ff5c5c;font:13px Inter,system-ui";p.textContent="This view hit an error: "+e.message;root.appendChild(p)}
 if(ENV.dash)ENV.dash.start();
 if(M.host.isConnected)M.go(M.desired)}
window.CCV={ver:VER,define(n,f){DEF[n]=f},live:n=>LIVE[n],open,
 reset(){for(const key of Object.keys(LIVE)){LIVE[key].host.remove();delete LIVE[key];}},
 slot(name,tab,opt){return `<div class="ccview" data-view="${esc(name)}" data-tab="${esc(tab||"")}" data-opt="${esc(JSON.stringify(opt||{}))}"></div>`},
 go(name,tab){const M=LIVE[name];if(M&&M.host.isConnected){M.go(tab);return true}return false},
 call(name,fn,...a){const M=LIVE[name];if(M&&typeof M[fn]=="function"){try{return M[fn](...a)}catch(e){console.warn(e)}}return false}};
function scan(){document.querySelectorAll("#view .ccview").forEach(attach)}
function boot(){const m=document.getElementById("view");if(!m)return setTimeout(boot,200);new MutationObserver(scan).observe(m,{childList:true,subtree:true});scan()}
boot();
})();
