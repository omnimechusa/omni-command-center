/* Command Center · Content Queue (queue, site health, systems) · code. This board's own file: edit here.
   Runs inside the Command Center (cc/lib/ccv.js gives it VROOT = its own DOM root, SPDB = the shared SharePoint database, LOC = its own tab state). */
CCV.define("content",function(ENV){var VROOT=ENV.R,host=ENV.host,SPDB=ENV.SP,LOC=ENV.LOC,dash=ENV.dash,d3=ENV.d3,whenSPDB=function(cb){cb(SPDB)};

const CH_ORDER=["LinkedIn","Facebook","Instagram","Google Business Profile","Blog","Site update"];
const CH_SHORT={"LinkedIn":"LinkedIn","Facebook":"Facebook","Instagram":"Instagram","Google Business Profile":"Google profile","Blog":"Blog","Site update":"Website / FAQs"};
const ST_LABEL={pending:"Waiting on you",approved:"Approved",changes:"Changes asked",skipped:"Skipped",posted:"Posted record; see delivery receipt"};
let db=null, canWrite=true, posts=[], filter="All", week="", openEdit=null, openReq=null, expanded=new Set();
const $=id=>VROOT.getElementById(id);
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function toast(m){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,2200)}
function d(s){const x=new Date(s+"T12:00:00");return{dow:x.toLocaleDateString("en-US",{weekday:"short"}),day:x.getDate(),mon:x.toLocaleDateString("en-US",{month:"short"})}}

function render(){
  updQueueBadge();
  const weeks=[...new Set(posts.map(p=>p.week))].sort().reverse();
  if(!week||!weeks.includes(week)){const pw=weeks.filter(w=>posts.some(p=>p.week===w&&p.status==="pending"));week=pw.length?pw[pw.length-1]:(weeks[0]||"");}
  $("week").innerHTML=weeks.map(w=>`<option value="${esc(w)}"${w===week?" selected":""}>${esc(weekLabel(w))}${(n=>n?` (${n} waiting)`:"")(posts.filter(p=>p.week===w&&p.status==="pending").length)}</option>`).join("");
  const wk=posts.filter(p=>p.week===week);
  const chans=["All",...CH_ORDER.filter(c=>wk.some(p=>p.channel===c))];
  $("filters").innerHTML=chans.map(c=>`<button class="chip" type="button" aria-pressed="${c===filter}" data-f="${esc(c)}">${esc(CH_SHORT[c]||c)} ${c==="All"?wk.length:wk.filter(p=>p.channel===c).length}</button>`).join("");
  const cnt=s=>wk.filter(p=>p.status===s).length;
  $("tally").innerHTML=`<b>${cnt("pending")} waiting</b><b>${cnt("approved")} approved</b><b>${cnt("changes")} changes</b>${cnt("posted")?`<b>${cnt("posted")} scheduled</b>`:""}`;
  $("approveAll").disabled=!canWrite||!cnt("pending");
  renderBrief();
  const list=wk.filter(p=>filter==="All"||p.channel===filter).sort((a,b)=>(a.date+tt(a.time)).localeCompare(b.date+tt(b.time)));
  if(!posts.length){$("list").innerHTML=`<div class="empty">No drafts in the queue yet. The Friday noon task adds each week's posts here.</div>`;return}
  $("list").innerHTML=list.map(card).join("")||`<div class="empty">Nothing for this channel this week.</div>`;
}
function tt(t){const m=/(\d+):(\d+)\s*(AM|PM)/i.exec(t||"");if(!m)return"99";let h=+m[1]%12+(m[3].toUpperCase()==="PM"?12:0);return String(h).padStart(2,"0")+m[2]}
function weekLabel(w){const p=posts.find(x=>x.week===w&&x.channel!=="Blog")||posts.find(x=>x.week===w);if(!p)return w;const ds=posts.filter(x=>x.week===w&&x.channel!=="Blog").map(x=>x.date).sort();const a=new Date((ds[0]||p.date)+"T12:00:00");return"Week of "+a.toLocaleDateString("en-US",{month:"short",day:"numeric"})}
function card(p){
  const dd=d(p.date), long=false, isOpen=true;
  const isCS=p.realJob||/case study/i.test(p.format||""), isReal=!isCS&&/real omni work/i.test(p.pillar||"");
  const src=(p.sources||[]).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("<br>");
  const editing=openEdit===p.id, req=openReq===p.id;
  return `<article class="ticket${isCS?" cs":""}" data-id="${esc(p.id)}">
   <div class="stub"><span class="dow">${dd.dow}</span><span class="day">${dd.day}</span><span class="mon">${dd.mon}</span><span class="time">${esc(p.time||"")}</span></div>
   <div class="content">
    <div class="head"><span class="ch">${esc(CH_SHORT[p.channel]||p.channel)}</span><span class="meta">${esc(p.format||"")} · ${esc(p.pillar||"")}</span><span class="pill ${esc(p.status)}">${esc(ST_LABEL[p.status]||p.status)}</span></div>
    ${isCS?`<div class="realjob">⚠ Real job — review extra carefully<small>Check every name, address, suite number, sign or logo in the photos, GC/landlord/tenant name, dollar figure and anything under NDA before you approve.</small></div>`:isReal?`<div class="realjob soft">Real job photo / story<small>Quick check: no customer names, addresses, signage or NDA work, and the way we did the work is described right.</small></div>`:""}
    <h2 class="t">${esc(p.title||"")}</h2>
    ${window.CCContentPolicy33?`<p class="meta">${esc(CCContentPolicy33.delivery(p).label)}${p.metaReason?': '+esc(p.metaReason):''}</p>`:''}
    ${picBlock(p)}
    ${editing?`<textarea id="ed-${esc(p.id)}" aria-label="Post text">${esc(p.body)}</textarea>`:
      `<p class="body${long&&!isOpen?" clamp":""}">${esc(p.body)}</p>${long?`<button class="more" type="button" data-act="more">${isOpen?"Show less":"Read the whole thing"}</button>`:""}`}
    ${p.hashtags?`<div class="tags">${esc(p.hashtags)}</div>`:""}
    <dl class="facts">
      ${p.photo?`<dt>Photo</dt><dd>${p.photoUrl?`<a href="${esc(p.photoUrl)}" target="_blank" rel="noopener">${esc(p.photo)}</a>`:esc(p.photo)}</dd>`:""}
      ${p.link?`<dt>Link</dt><dd>${esc(p.link)}</dd>`:""}
      ${src?`<dt>Sources</dt><dd>${src}</dd>`:""}
      ${p.notes?`<dt>Note</dt><dd>${esc(p.notes)}</dd>`:""}
      ${p.metaStatus?`<dt>Meta</dt><dd>${esc(p.metaStatus)}${p.metaReason?` ? ${esc(p.metaReason)}`:""}</dd>`:""}
      ${p.scheduledIn?`<dt>Scheduled</dt><dd>${esc(p.scheduledIn)}${p.scheduleNote?` — ${esc(p.scheduleNote)}`:""}</dd>`:""}
    </dl>
    ${p.tomNote?`<div class="note"><b>Your note:</b> ${esc(p.tomNote)}</div>`:""}
    ${canWrite&&p.status!=="posted"?(editing?`<div class="actions"><button class="btn go" type="button" data-act="saveedit">Save edit and approve</button><button class="btn" type="button" data-act="canceledit">Cancel</button></div>`:
     req?`<div class="reqbox"><input id="rq-${esc(p.id)}" placeholder="What should change?" aria-label="What should change" value="${esc(p.tomNote)}"><div class="actions"><button class="btn warn" type="button" data-act="sendreq">Send to Claude</button><button class="btn" type="button" data-act="cancelreq">Cancel</button></div></div>`:
     `<div class="actions">${p.status!=="approved"?`<button class="btn go" type="button" data-act="approve">Approve</button>`:`<button class="btn" type="button" data-act="pending">Undo approval</button>`}<button class="btn" type="button" data-act="edit">Edit text</button><button class="btn warn" type="button" data-act="req">Ask for changes</button>${p.status!=="skipped"?`<button class="btn" type="button" data-act="skip">Skip</button>`:""}</div>`):""}
   </div></article>`;
}
let photoMap={};
function photoKey(f){return String(f||"").split("/").pop().replace(/\.[a-z0-9]+$/i,"").toLowerCase()}
/* PHOTOS (Command Center, 11/23/26). Every photo key is traced to its SharePoint source file and loaded from there.
   - cc/content/photosrc.json (ships with this board): key -> {alt, source, job, date, posts} from the queue's photo library.
   - Source files: SharePoint Marketing/Social Media/BuildOps Photos/<pull date>/ and /Archive/<YYYY-MM>/, named <date>_<job>_...jpg (the BuildOps photo pulls).
   - boards/content/phototrace.json (SharePoint Claude outputs): key -> {item,name,dir} = the exact source file picked for that key.
   A post shows every photo the library lists for it. "Change photo" opens that job/date's source photos to pick another. */
const PH_ROOT="Marketing/Social Media/BuildOps Photos",PH_M365="Microsoft 365";
let PH_SRC={},PH_TRACE=null,PH_DIRS=null,PH_RT=null;const PH_IMG={},PH_REQ={},PH_LIST={},PH_CAND={},PH_OPEN={},PH_TH={};
const phT=()=>window.CC.ccDirect(),phMcp=()=>window.CC&&window.CC.st&&window.CC.st.mcp,phUri=rel=>"file:///"+SPDB.DRIVE+"/"+rel;
function phRerender(){clearTimeout(PH_RT);PH_RT=setTimeout(()=>{try{render()}catch(e){}},150)}
function phParse(t){const out=[],re=/([^\n]*?) \((file|folder), (\d+) bytes\) file:\/\/\/[^\/\s]+\/([0-9A-Z]{34})/g;let m;while((m=re.exec(t)))out.push({name:m[1].trim(),type:m[2],size:+m[3],id:m[4]});return out}
async function phListDir(rel){if(PH_LIST[rel])return PH_LIST[rel];return PH_LIST[rel]=(async()=>{if(window.CC?.listContentPhotos)return window.CC.listContentPhotos(rel);const mcp=phMcp();if(!mcp)throw new Error("no Microsoft 365");let all=[];
  for(let page=1;page<30;page++){const r=await mcp.callTool(PH_M365,"read_resource",page==1?{uri:phUri(rel)}:{uri:phUri(rel),startPage:page},{cache:{staleTime:600000,gcTime:1800000}});
    const items=phParse(((r&&r.content)||[]).filter(b=>b.type=="text").map(b=>b.text).join("\n"));all=all.concat(items);if(items.length<200)break}
  return all})().catch(e=>{delete PH_LIST[rel];throw e})}
async function phBlob(item,max){if(window.CC?.contentPhoto)return window.CC.contentPhoto(item,max);const mcp=phMcp();if(!mcp)return null;const r=await mcp.callTool(PH_M365,"read_resource",{uri:phUri(item)},{cache:{staleTime:3600000,gcTime:7200000}});let u=null;
  for(const b of (r&&r.content)||[]){if(b.type=="image"&&b.data){u="data:"+(b.mimeType||"image/jpeg")+";base64,"+b.data;break}if(b.type=="resource"&&b.resource&&b.resource.blob){u="data:"+(b.resource.mimeType||"image/jpeg")+";base64,"+b.resource.blob;break}}
  if(!u||!max)return u;
  return new Promise(res=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*sc);c.height=Math.round(im.naturalHeight*sc);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",0.8))};im.onerror=()=>res(u);im.src=u})}
async function phInit(){if(PH_TRACE)return;PH_TRACE={};
  try{const t=await phT().read("boards/cc/apptools/round11/content-photosrc.json");PH_SRC=JSON.parse(t||"{}").keys||{}}catch(e){PH_SRC={}}
  try{const t=await phT().read("boards/content/phototrace.json",60000);if(t)PH_TRACE=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1)).files||{}}catch(e){console.warn("phototrace",e)}
  phRerender()}
function phKeysFor(p){const ks=(Array.isArray(p.photos)&&p.photos.length?p.photos:(p.photo?[p.photo]:[])).map(photoKey);for(const k in PH_SRC)if((PH_SRC[k].posts||[]).includes(p.id)&&!ks.includes(k))ks.push(k);return ks}
function phWant(k){const tr=PH_TRACE&&PH_TRACE[k];if(!tr||PH_IMG[k]||PH_REQ[k])return;if(!window.CC?.contentPhoto&&!phMcp())return;PH_REQ[k]=1;
  phBlob(tr.item,1600).then(u=>{if(u)PH_IMG[k]=u;else PH_REQ[k]=2;phRerender()},e=>{console.warn("photo",k,e);PH_REQ[k]=2;phRerender()})}
async function phCandidates(k){if(PH_CAND[k])return PH_CAND[k];const s=PH_SRC[k]||{};if(!s.job||!s.date){PH_CAND[k]={dir:"",files:[],note:s.source=="website"?"This one is a website photo (omnimechusa.com media library), not a BuildOps pull.":"No job/date recorded for this photo."};return PH_CAND[k]}
  if(!PH_DIRS)PH_DIRS=(await phListDir(PH_ROOT)).filter(x=>x.type=="folder").map(x=>x.name);
  const dated=PH_DIRS.filter(n=>/^\d{4}-\d{2}-\d{2}$/.test(n)&&n>=s.date).sort().slice(0,3),arch=PH_DIRS.includes("Archive")?["Archive/"+s.date.slice(0,7)]:[],tries=/archive/i.test(s.source||"")||!dated.length||dated[0].slice(0,7)>s.date.slice(0,7)?arch.concat(dated.slice(0,1)):dated.concat(arch);
  const pre=(s.date+"_"+s.job+"_").toLowerCase(),any=("_"+s.job+"_").toLowerCase(),img=/\.(jpe?g|png|webp)$/i;let loose=null;
  for(const d of tries){let L=[];try{L=await phListDir(PH_ROOT+"/"+d)}catch(e){continue}const F=L.filter(x=>x.type=="file"&&img.test(x.name)&&!/^contact-sheet/i.test(x.name));
    const hit=F.filter(x=>x.name.toLowerCase().startsWith(pre));if(hit.length){PH_CAND[k]={dir:d,files:hit.sort((a,b)=>a.name.localeCompare(b.name))};return PH_CAND[k]}
    if(!loose){const l2=F.filter(x=>x.name.toLowerCase().includes(any));if(l2.length)loose={dir:d,files:l2.sort((a,b)=>a.name.localeCompare(b.name)),note:"No photo dated "+s.date+" for this job in the pulls; showing the job's other photos."}}}
  PH_CAND[k]=loose||{dir:tries.join(", "),files:[],note:"No source photos found for job "+s.job+" on "+s.date+" in "+PH_ROOT+"."};return PH_CAND[k]}
const PH_MAN={};
async function phManifest(dir){if(PH_MAN[dir])return PH_MAN[dir];return PH_MAN[dir]=(async()=>{const map={};try{const t=await phT().readUri(phUri(PH_ROOT+"/"+dir+"/manifest.json"),600000);const j=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1));
   const arr=Array.isArray(j.photos)?j.photos:(Object.values(j).find(v=>Array.isArray(v)&&v.length&&v[0]&&typeof v[0]=="object"&&(v[0].file||v[0].name))||[]);
   arr.forEach((x,i)=>{const f=String(x.file||x.name||"").split(/[\\/]/).pop().toLowerCase();if(!f)return;let n=null;for(const key of ["n","num","no","index","idx","i","id","seq","number"]){if(x[key]!=null&&/^\d+$/.test(String(x[key]))){n=+x[key];break}}map[f]={i:i+1,n,sheet:x.sheet||x.contact_sheet||"",cell:x.cell||x.pos||""}})}catch(e){console.warn("manifest",dir,e)}return map})()}
function phOpen(k){PH_OPEN[k]=!PH_OPEN[k];phRerender();if(!PH_OPEN[k])return;phCandidates(k).then(c=>{phRerender();if(c.dir&&!/,/.test(c.dir))phManifest(c.dir).then(m=>{c.man=m;phRerender()});c.files.forEach(f=>{if(PH_TH[f.id])return;PH_TH[f.id]="…";phBlob(f.id,420).then(u=>{PH_TH[f.id]=u||"x";phRerender()},()=>{PH_TH[f.id]="x";phRerender()})})},e=>{PH_CAND[k]={dir:"",files:[],note:"Couldn't list the source folder: "+((e&&(e.message||e.code))||e)};delete PH_CAND[k].keep;phRerender()})}
async function phSet(k,item,name,dir){PH_TRACE[k]={item,name,dir,at:new Date().toISOString()};delete PH_IMG[k];delete PH_REQ[k];PH_OPEN[k]=false;phRerender();
  try{const T=phT();let cur={};try{const t=await T.read("boards/content/phototrace.json",0);if(t)cur=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1)).files||{}}catch(e){}
    cur[k]=PH_TRACE[k];PH_TRACE=Object.assign(cur,PH_TRACE);await T.write("boards/content/phototrace.json",JSON.stringify({updatedAt:new Date().toISOString(),note:"Content Queue photo key -> exact SharePoint source file (Command Center)",files:PH_TRACE}))}catch(e){console.warn("phototrace save",e);if(window.CC&&window.CC.toast)window.CC.toast("Couldn't save the photo pick: "+((e&&(e.message||e.code))||e))}}
function phPicker(k){if(!PH_OPEN[k])return "";const c=PH_CAND[k],s=PH_SRC[k]||{};if(!c)return `<div class="phpick"><div class="phnote">Looking in SharePoint ${esc(PH_ROOT)} for ${esc(s.job||"")} ${esc(s.date||"")}…</div></div>`;
  return `<div class="phpick"><div class="phnote"><b>${esc(s.alt||k)}</b><br>${esc(s.source||"")}${c.dir?` · ${c.files.length} source photo${c.files.length==1?"":"s"} in SharePoint ${esc(PH_ROOT)}/${esc(c.dir)}`:""}. ${esc(c.note||"Click the one this post uses.")}</div>
   <div class="phgrid">${c.files.map(f=>{const u=PH_TH[f.id],on=PH_TRACE&&PH_TRACE[k]&&PH_TRACE[k].item==f.id;return `<button type="button" class="phc${on?" on":""}" data-phset="${esc(k)}" data-item="${esc(f.id)}" data-name="${esc(f.name)}" data-dir="${esc(c.dir)}" title="${esc(f.name)}">${u&&u.length>1?`<img src="${u}" alt="">`:`<span class="phw">${u=="x"?"can't load":"loading…"}</span>`}<small>${(()=>{const m=c.man&&c.man[f.name.toLowerCase()];return m?`<b style="color:#39ff14">#${m.n!=null?m.n:m.i}${m.n!=null&&m.n!=m.i?" (row "+m.i+")":""}</b> `:""})()}${esc(f.name.replace(/\.[a-z]+$/i,""))}</small></button>`}).join("")}</div></div>`}
function picBlock(p){
  if(!PH_TRACE){phInit();}
  const keys=phKeysFor(p);
  if(!keys.length) return p.channel==="Blog"?"":`<div class="nopic">No photo picked for this post.</div>`;
  const items=keys.map(k=>{const s=PH_SRC[k]||{},tr=PH_TRACE&&PH_TRACE[k],u=PH_IMG[k];if(tr&&!u)phWant(k);
    const cap=`<figcaption>${esc(s.alt||k)}<br><span class="phsrc">${esc(k)}${tr?` · SharePoint: ${esc(tr.name)}`:(s.source?` · ${esc(s.source)}`:"")}</span> <button type="button" class="phbtn" data-phpick="${esc(k)}">${PH_OPEN[k]?"Close":(tr?"Change photo":"Find it in SharePoint")}</button></figcaption>`;
    return `<figure class="pic">${u?`<img src="${u}" alt="${esc(s.alt||k)}">`:`<div class="nopic">${tr?(PH_REQ[k]==2?"Couldn't load "+esc(tr.name)+" from SharePoint.":"Loading "+esc(tr.name)+" from SharePoint…"):(PH_TRACE===null||!Object.keys(PH_SRC).length?"Loading photo…":"Not matched to a SharePoint file yet.")}</div>`}${cap}</figure>`}).join("");
  return `<div class="pics${keys.length===1?" one":""}">${items}</div>${keys.map(phPicker).join("")}`;
}
VROOT.addEventListener("click",ev=>{const a=ev.target.closest("[data-phpick]");if(a){ev.preventDefault();ev.stopPropagation();phOpen(a.dataset.phpick);return}
  const b=ev.target.closest("[data-phset]");if(b){ev.preventDefault();ev.stopPropagation();phSet(b.dataset.phset,b.dataset.item,b.dataset.name,b.dataset.dir)}},true);
function ccPhotoExport(){}
async function save(id,patch,msg){
  try{await db.collection("posts").doc(id).update({...patch,reviewedAt:new Date().toISOString()});toast(msg)}
  catch(e){if(e&&e.code==="invalid_argument"){canWrite=false;$("roNote").hidden=false;render()}toast("Didn't save. "+(e&&e.code==="quota_exceeded"?"The queue is full.":"Try again in a moment."))}
}
VROOT.addEventListener("click",async ev=>{
  const f=ev.target.closest("[data-f]");if(f){filter=f.dataset.f;render();return}
  const b=ev.target.closest("[data-act]");if(!b)return;
  const id=b.closest("[data-id]").dataset.id, p=posts.find(x=>x.id===id), a=b.dataset.act;
  if(a==="more"){expanded.has(id)?expanded.delete(id):expanded.add(id);render();return}
  if(a==="edit"){openEdit=id;openReq=null;render();$("ed-"+id)?.focus();return}
  if(a==="canceledit"){openEdit=null;render();return}
  if(a==="req"){openReq=id;openEdit=null;render();$("rq-"+id)?.focus();return}
  if(a==="cancelreq"){openReq=null;render();return}
  if(!db)return;
  if(a==="saveedit"){const v=$("ed-"+id).value;openEdit=null;await save(id,{body:v,editedByTom:true,status:"approved"},"Edit saved and approved");return}
  if(a==="sendreq"){const v=$("rq-"+id).value.trim();if(!v){$("rq-"+id).focus();return}openReq=null;await save(id,{status:"changes",tomNote:v},"Sent. Claude will revise it");return}
  if(a==="approve")await save(id,{status:"approved"},"Approved");
  if(a==="pending")await save(id,{status:"pending"},"Moved back to waiting");
  if(a==="skip")await save(id,{status:"skipped"},"Skipped");
});
$("week").addEventListener("change",e=>{week=e.target.value;render()});
$("approveAll").addEventListener("click",()=>{$("approveAll").hidden=true;$("approveAllYes").hidden=false;$("approveAllNo").hidden=false});
$("approveAllNo").addEventListener("click",()=>{$("approveAll").hidden=false;$("approveAllYes").hidden=true;$("approveAllNo").hidden=true});
$("approveAllYes").addEventListener("click",async()=>{
  $("approveAllNo").click();
  const ids=posts.filter(p=>p.week===week&&p.status==="pending").map(p=>p.id);
  for(const id of ids){try{await db.collection("posts").doc(id).update({status:"approved",reviewedAt:new Date().toISOString()})}catch(e){toast("Stopped. Some posts didn't save.");return}}
  toast(ids.length+" approved");
});
let replies=[], openReply=null;
const RS={pending:"Reply waiting on you",approved:"Approved, goes out tonight",changes:"Changes asked",skipped:"No reply",sent:"Replied",alert:"Heads up"};
function renderInbox(){updQueueBadge();
  const el=$("inbox");
  const open=replies.filter(r=>["pending","changes","alert"].includes(r.status)).sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0)||String(b.commentedAt||"").localeCompare(String(a.commentedAt||"")));
  const recent=replies.filter(r=>["approved","sent","skipped"].includes(r.status)).sort((a,b)=>String(b.updatedAt||b.commentedAt||"").localeCompare(String(a.updatedAt||a.commentedAt||""))).slice(0,5);
  if(!open.length&&!recent.length){el.hidden=true;return}
  el.hidden=false;
  const item=r=>{const ed=openReply===r.id;return `<div class="reply" data-rid="${esc(r.id)}">
    <div class="head"><span class="ch">${esc(CH_SHORT[r.platform]||r.platform||"")}</span><span class="meta">${esc(r.kind||"Comment")} · ${esc(r.author||"")} · ${esc(r.commentedAt||"")}</span>${r.flag?`<span class="flag${r.urgent?" urgent":""}">${esc(r.flag)}</span>`:""}<span class="pill ${esc(r.status==="sent"?"posted":r.status==="alert"?"changes":r.status)}">${esc(RS[r.status]||r.status)}</span></div>
    <div class="meta">On: ${r.postUrl?`<a href="${esc(r.postUrl)}" target="_blank" rel="noopener">${esc(r.postTitle||"post")}</a>`:esc(r.postTitle||"")}</div>
    <div class="cmt">${esc(r.comment||"")}</div>
    ${r.status==="alert"?`<div class="note">${esc(r.why||"Needs you, not a public reply.")}</div>`:(ed?`<textarea id="rp-${esc(r.id)}" aria-label="Reply text">${esc(r.draft||"")}</textarea>`:`<div><b>Our reply:</b> <span class="body">${esc(r.draft||"")}</span></div>`)}
    ${r.why&&r.status!=="alert"?`<div class="meta">${esc(r.why)}</div>`:""}
    ${r.tomNote?`<div class="note"><b>Your note:</b> ${esc(r.tomNote)}</div>`:""}
    ${canWrite&&["pending","changes","alert"].includes(r.status)?(ed?`<div class="actions"><button class="btn go" type="button" data-ract="saveapprove">Save and approve</button><button class="btn" type="button" data-ract="cancel">Cancel</button></div>`:
      r.status==="alert"?`<div class="actions"><button class="btn" type="button" data-ract="skip">Got it</button></div>`:
      `<div class="actions"><button class="btn go" type="button" data-ract="approve">Approve reply</button><button class="btn" type="button" data-ract="edit">Edit reply</button><button class="btn" type="button" data-ract="skip">Don't reply</button></div>`):""}
  </div>`};
  el.innerHTML=`<h3>Comments &amp; replies${open.length?` <span class="flag${open.some(r=>r.urgent)?" urgent":""}">${open.length} need you</span>`:""}</h3>
   <p class="intro">Claude checks Facebook, Instagram, LinkedIn and Google every evening at 7 and drafts replies here. Nothing gets posted until you approve it; approved replies go out on the next 7pm run.</p>
   ${open.map(item).join("")||`<div class="meta">Nothing waiting.</div>`}
   ${recent.length?`<details class="brief-more"><summary>Recent (${recent.length})</summary>${recent.map(item).join("")}</details>`:""}`;
}
VROOT.addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-ract]");if(!b)return;
  const id=b.closest("[data-rid]").dataset.rid, a=b.dataset.ract;
  if(a==="edit"){openReply=id;renderInbox();$("rp-"+id)?.focus();return}
  if(a==="cancel"){openReply=null;renderInbox();return}
  if(!db)return;
  const patch=a==="approve"?{status:"approved"}:a==="skip"?{status:"skipped"}:a==="saveapprove"?{status:"approved",draft:$("rp-"+id).value,editedByTom:true}:null;
  if(!patch)return;openReply=null;
  try{await db.collection("replies").doc(id).update({...patch,updatedAt:new Date().toISOString()});toast(a==="skip"?"Marked no reply":"Reply approved")}catch(e){toast("Didn't save. Try again.")}
});
let questions=[];
function updQueueBadge(){const n=posts.filter(p=>p.status==="pending").length+questions.filter(q=>q.status==="open").length+replies.filter(r=>["pending","changes","alert"].includes(r.status)).length;const b=$("queueBadge");if(b){b.hidden=!n;b.textContent=n}ccAnnounce()}
function renderQs(){updQueueBadge();
  const el=$("qs"), open=questions.filter(q=>q.status==="open"), done=questions.filter(q=>q.status!=="open").slice(0,8);
  if(!open.length&&!done.length){el.hidden=true;return}
  el.hidden=false;
  const item=q=>`<div class="qitem" data-qid="${esc(q.id)}"><div class="meta">${esc(q.topic||"")}</div><div class="q">${esc(q.question)}</div>${q.why?`<div class="meta">Why: ${esc(q.why)}</div>`:""}${q.whereLooked?`<div class="meta">Already checked: ${esc(q.whereLooked)}</div>`:""}${q.status==="open"&&canWrite?`<textarea id="qa-${esc(q.id)}" aria-label="Your answer" placeholder="Type your answer">${esc(q.answer||"")}</textarea><div class="actions"><button class="btn go" type="button" data-qact="save">Save answer</button><button class="btn" type="button" data-qact="idk">Don't know / skip it</button></div>`:`<div class="cmt"><b>Your answer:</b> ${esc(q.answer||"(none)")}</div><div class="meta">${esc(q.status==="used"?"Claude used this":q.status==="skipped"?"Skipped":"Saved. Claude reads it on the next run")}</div>`}</div>`;
  el.innerHTML=`<h3>Questions for you${open.length?` <span class="flag urgent">${open.length} open</span>`:""}</h3><p class="intro">Claude asks here instead of guessing. Answer what you can; every run reads your answers before drafting or posting anything.</p>${open.map(item).join("")||`<div class="meta">Nothing open.</div>`}${done.length?`<details class="brief-more"><summary>Answered (${done.length})</summary>${done.map(item).join("")}</details>`:""}`;
}
VROOT.addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-qact]");if(!b||!db)return;
  const id=b.closest("[data-qid]").dataset.qid, a=b.dataset.qact, v=($("qa-"+id)?.value||"").trim();
  if(a==="save"&&!v){$("qa-"+id).focus();return}
  try{await db.collection("questions").doc(id).update(a==="save"?{answer:v,status:"answered",answeredAt:new Date().toISOString()}:{answer:v||"Don't know",status:"skipped",answeredAt:new Date().toISOString()});toast(a==="save"?"Answer saved":"Skipped")}catch(e){toast("Didn't save. Try again.")}
});
let rules=null;
let briefs={}, learn=null;
function li(arr){return (Array.isArray(arr)?arr:arr==null?[]:[arr]).map(x=>typeof x==="string"?`<li>${esc(x)}</li>`:`<li>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label||x.url)}</a>`:esc(x.label)}${x.why?` — ${esc(x.why)}`:""}</li>`).join("")}
function renderBrief(){
  const b=briefs[week], el=$("brief");
  if(!b&&!learn){el.hidden=true;return}
  el.hidden=false;
  el.innerHTML=(b?`<h3>${esc(b.title||"This week's plan")}</h3>${b.summary?`<p class="body">${esc(b.summary)}</p>`:""}
   <div class="bgrid">${b.results?`<div><h4>How last week did</h4><ul>${li(b.results)}</ul></div>`:""}${b.themes?`<div><h4>What we're saying and why</h4><ul>${li(b.themes)}</ul></div>`:""}${b.news?`<div><h4>News & rules we checked</h4><ul>${li(b.news)}</ul></div>`:""}${b.photos?`<div><h4>Fresh photos this week</h4><ul>${li(b.photos)}</ul></div>`:""}${b.nextUp?`<div><h4>On deck for next week</h4><ul>${li(b.nextUp)}</ul></div>`:""}</div>`:"")
   +(learn&&learn.rules?`<details class="brief-more"><summary>What the engine has learned so far (${learn.rules.length})</summary><ul>${li(learn.rules)}</ul>${learn.updated?`<p class="ro">Updated ${esc(learn.updated)}</p>`:""}</details>`:"");
}
let plan=null;
function renderPlan(pl){
  if(!pl||!pl.items){$("plan").hidden=true;return}
  const rl=rules?`<details class="brief-more" style="margin-top:16px"><summary>Rules every run follows (${esc(rules.updated||"")})</summary><ul>${li([...(rules.offLimits||[]).map(o=>"OFF LIMITS: "+o.name+" — "+o.rule),...(rules.jobSource||[]),...(rules.preflight||[]),...(rules.facts||[]),...(rules.voice||[]),...(rules.weekly||[]),...(rules.realJob||[])])}</ul></details>`:"";
  $("plan").hidden=false;
  $("plan").innerHTML=`<h3>${esc(pl.title||"Blog calendar")}</h3><p class="intro">${esc(pl.cadence||"")}</p><div class="tblwrap"><table><tbody>${pl.items.map(i=>`<tr><td>${esc(i.date)}</td><td>${esc(i.kind)}</td><td>${esc(i.topic)}</td><td class="meta">${esc(i.status)}</td></tr>`).join("")}</tbody></table></div>`+(pl.caseStudies&&pl.caseStudies.candidates?`<h3 style="margin-top:20px">Case studies: one a month</h3><p class="intro">${esc(pl.caseStudies.rule.split('. Open with')[0])}.</p><div class="tblwrap"><table><thead><tr><th>Job</th><th>Numbers we have</th><th>Still need</th><th>Ready?</th><th>Name / quote OK</th></tr></thead><tbody>${pl.caseStudies.candidates.map(c=>`<tr><td>${esc(c.job)}</td><td>${esc(c.numbers)}</td><td>${esc(c.needs)}</td><td class="meta">${esc(c.ready)}</td><td class="meta">${c.nameOk?'Name OK':'No name'} · ${c.quoteOk?'Quote OK':'No quote'}</td></tr>`).join("")}</tbody></table></div>`:"")+rl;
}
let checks=[], ideas=[], openIdea=null, tab="queue";
const CC=!!(SPDB&&SPDB.inCommandCenter);
let ccLast="";
function ccAnnounce(){if(!SPDB)return;const n=id=>{const b=$(id);return b&&!b.hidden&&+b.textContent||undefined};const t=[{key:"queue",label:"Content queue",n:n("queueBadge")},{key:"health",label:"Site health",n:n("healthBadge")},{key:"sys",label:"Systems",n:n("sysBadge")}];const k=JSON.stringify(t);if(k!==ccLast){ccLast=k;SPDB.announceTabs("content",t)}}
try{const t=localStorage.getItem("omniTab");if(!CC&&(t==="health"||t==="sys"))tab=t}catch(e){}
if(LOC.hash==="#systems")tab="sys";
function setTab(t){tab=t;$("queueView").hidden=t!=="queue";$("healthView").hidden=t!=="health";$("sysView").hidden=t!=="sys";VROOT.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===t)));$("week").hidden=t!=="queue";$("tally").hidden=t!=="queue";try{localStorage.setItem("omniTab",t)}catch(e){}}
VROOT.addEventListener("click",e=>{const b=e.target.closest(".tab");if(b)setTab(b.dataset.tab)});
const SCL={ok:"OK",watch:"Watch",fix:"Fix",na:"Didn't run"};
// Flags + Needs attention, each with how we fix it and a button that queues the fix as an approved idea
function fixItems(c){
  const out=[];
  (c.scorecard||[]).forEach((s,i)=>{if(s.status==="watch"||s.status==="fix")out.push({key:"sc"+i,flag:s.status,title:s.area+": "+(s.note||""),fix:s.fix||"",who:s.who||"",fixId:s.fixId||""})});
  (c.issues||[]).forEach((x,i)=>{const o=typeof x==="string"?{text:x}:x;out.push({key:"is"+i,flag:o.flag||"issue",title:o.text||o.label||"",fix:o.fix||"",who:o.who||"",fixId:o.fixId||""})});
  return out;
}
function fixBlock(c){
  const items=fixItems(c); if(!items.length)return"";
  const row=it=>{const id=it.fixId||("fix-"+String(c.date||c.id)+"-"+it.key);const ex=ideas.find(x=>x.id===id);
    const st=ex?({approved:"Queued for the next run","in-progress":"Being worked",done:"Done",question:"Claude has a question",skipped:"Skipped",new:"Waiting on you"}[ex.status]||ex.status):"";
    return `<div class="fixrow ${esc(it.flag)}" data-fid="${esc(id)}" data-fkey="${esc(it.key)}"><div class="fx-t"><span class="fx-flag">${esc(it.flag==="watch"?"Watch":it.flag==="fix"?"Fix":"Needs attention")}</span>${esc(it.title)}</div>
     ${it.fix?`<div class="fx-f"><b>How we fix it:</b> ${esc(it.fix)}${it.who?` <span class="meta">(${esc(it.who)})</span>`:""}</div>`:`<div class="fx-f meta">No fix written yet. The next run adds one.</div>`}
     ${ex?`<div class="meta">${esc(st)}${ex.result?` · ${esc(ex.result)}`:""}</div>`:""}
     ${canWrite?`<textarea class="fx-note" id="fn-${esc(id)}" rows="2" placeholder="Your note for Claude (optional): what to do differently, facts, or 'I did this'">${esc(ex&&ex.tomNote||"")}</textarea><div class="actions">${ex?`<button class="btn go" type="button" data-fx="note">Send note</button>`:(it.fix?`<button class="btn go" type="button" data-fx="go">Fix it</button><button class="btn" type="button" data-fx="skip">Not now</button>`:`<button class="btn go" type="button" data-fx="go">Send note</button>`)}</div>`:""}</div>`};
  return `<h4>Flags and what needs attention (${items.length})</h4><p class="meta" style="margin:0">Tap Fix it and the next run does it (or asks you here first). Things only you can do are marked "you".</p><div class="fixes">${items.map(row).join("")}</div>`;
}
VROOT.addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-fx]");if(!b||!db)return;
  const r=b.closest("[data-fid]"), id=r.dataset.fid, key=r.dataset.fkey, c=checks[0];
  const it=fixItems(c).find(x=>x.key===key); if(!it)return;
  const now=new Date().toISOString();
  const note=((VROOT.getElementById("fn-"+id)||{}).value||"").trim();
  if(b.dataset.fx==="note"){const ex=ideas.find(x=>x.id===id);if(!note){toast("Type a note first");return}
    try{const upd={tomNote:note,updatedAt:now};if(ex&&(ex.status==="done"||ex.status==="skipped"||ex.status==="question")){upd.status="approved";if(ex.status==="done")upd.reopened=true;if(ex.status==="question")upd.answer=note}
      await db.collection("ideas").doc(id).update(upd);toast("Note saved. The next run reads it first")}catch(e){toast("Didn't save. Try again.")}return}
  try{await db.collection("ideas").doc(id).set({title:it.title.slice(0,140),area:"Site check fix",priority:it.flag==="fix"?"high":"medium",effort:"",why:"Flagged by the site check "+(c.date||""),action:it.fix,source:"Site check "+(c.date||""),status:b.dataset.fx==="go"?"approved":"skipped",foundAt:now,updatedAt:now,tomNote:note});toast(b.dataset.fx==="go"?"Queued. The next run fixes it":"Skipped")}catch(e){toast("Didn't save. Try again.")}
});
function rows(arr,cols){return `<div class="tblwrap"><table class="ht"><thead><tr>${cols.map(c=>`<th>${esc(c[0])}</th>`).join("")}</tr></thead><tbody>${(arr||[]).map(r=>`<tr>${cols.map(c=>`<td class="${c[2]||""}">${esc(r[c[1]]??"")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
let trend=null;
const fmt=n=>n==null||isNaN(n)?"—":(Math.abs(n)>=1000?(n/1000).toFixed(n>=10000?0:1)+"K":(Math.round(n*10)/10).toLocaleString());
const sum=a=>a.reduce((s,x)=>s+x,0), avg=a=>a.length?sum(a)/a.length:0;
const md=s=>{const d=new Date(s+"T12:00:00");return d.toLocaleDateString("en-US",{month:"short",day:"numeric"})};
function spark(vals,{w=150,h=40,launchIdx=-1,color="var(--kelly)"}={}){
  if(!vals.length)return"";const mx=Math.max(...vals,1),st=vals.length>1?w/(vals.length-1):w;
  const pts=vals.map((v,i)=>`${(i*st).toFixed(1)},${(h-3-(v/mx)*(h-8)).toFixed(1)}`).join(" ");
  const area=`0,${h} ${pts} ${((vals.length-1)*st).toFixed(1)},${h}`;
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${launchIdx>=0?`<line x1="${launchIdx*st}" x2="${launchIdx*st}" y1="0" y2="${h}" class="lmark"/>`:""}<polygon points="${area}" fill="${color}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function bigChart(gsc,ai,launch){
  const W=820,H=240,P={l:38,r:44,t:16,b:28},iw=W-P.l-P.r,ih=H-P.t-P.b,n=gsc.length;if(!n)return"";
  const bw=iw/n, mxI=Math.max(...gsc.map(r=>r[2]),1)*1.1, aiMap=Object.fromEntries((ai||[]).map(r=>[r[0],r[1]])), mxA=Math.max(...(ai||[]).map(r=>r[1]),1)*1.25;
  const y=v=>P.t+ih-(v/mxI)*ih, ya=v=>P.t+ih-(v/mxA)*ih;
  const li=gsc.findIndex(r=>r[0]>=launch);
  const ma=gsc.map((r,i)=>{const s=gsc.slice(Math.max(0,i-6),i+1).map(x=>x[2]);return avg(s)});
  const ticks=[0,.5,1].map(f=>Math.round(mxI/1.1*f));
  let g=`<svg class="big" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily Google impressions, 7-day average and AI answer impressions since Oct 24">`;
  ticks.forEach(t=>g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l-6}" y="${y(t)+4}" class="ax" text-anchor="end">${fmt(t)}</text>`);
  gsc.forEach((r,i)=>{const x=P.l+i*bw+bw*.15,h=P.t+ih-y(r[2]);g+=`<rect x="${x}" y="${y(r[2])}" width="${bw*.7}" height="${h}" class="bar${r[0]<launch?" old":""}"><title>${md(r[0])}: ${r[2]} impressions, ${r[1]} clicks, avg position ${r[3]}${aiMap[r[0]]!=null?`, ${aiMap[r[0]]} in Google AI answers`:""}</title></rect>`;if(r[1]>0)g+=`<circle cx="${x+bw*.35}" cy="${y(r[2])-7}" r="${Math.min(2.5+r[1],7)}" class="clk"><title>${md(r[0])}: ${r[1]} clicks</title></circle>`});
  g+=`<polyline class="ma" points="${ma.map((v,i)=>`${P.l+i*bw+bw/2},${y(v)}`).join(" ")}"/>`;
  if(ai&&ai.length)g+=`<polyline class="aiL" points="${gsc.map((r,i)=>aiMap[r[0]]!=null?`${P.l+i*bw+bw/2},${ya(aiMap[r[0]])}`:"").filter(Boolean).join(" ")}"/>`+`<text x="${W-P.r+6}" y="${ya(aiMap[gsc[n-1][0]]||0)+4}" class="ax aiT">AI ${aiMap[gsc[n-1][0]]??""}</text>`;
  if(li>0)g+=`<line x1="${P.l+li*bw}" x2="${P.l+li*bw}" y1="${P.t-6}" y2="${P.t+ih}" class="lmark"/><text x="${P.l+li*bw+4}" y="${P.t+4}" class="ax lt">New site live</text>`;
  [0,Math.floor(n/2),n-1].forEach(i=>g+=`<text x="${P.l+i*bw+bw/2}" y="${H-8}" class="ax" text-anchor="middle">${md(gsc[i][0])}</text>`);
  g+=`<text x="${W-P.r+6}" y="${y(ma[n-1])+4}" class="ax maT">7-day avg ${Math.round(ma[n-1])}</text></svg>`;
  return g;
}
function kpi(label,value,sub,sparkHtml,tone){return `<div class="kpi ${tone||""}"><div class="kl">${esc(label)}</div><div class="kv">${value}</div>${sparkHtml||""}<div class="ks">${sub}</div></div>`}
function deltaChip(now,prev,{good="up",unit="",dec=0}={}){
  if(now==null||prev==null||isNaN(now)||isNaN(prev))return`<span class="dchip flat">new</span>`;
  const d=now-prev; if(Math.abs(d)<1e-9)return`<span class="dchip flat">no change</span>`;
  const better=good==="up"?d>0:d<0, pct=prev?` (${d>0?"+":""}${Math.round(d/prev*100)}%)`:"";
  return `<span class="dchip ${better?"good":"bad"}">${d>0?"▲":"▼"} ${d>0?"+":""}${dec?d.toFixed(dec):Math.round(d)}${unit}${pct}</span>`;
}
const DOD=[["leadsReal","Real leads","up"],["socialViews28","Social views (28 days)","up"],["reviewsCount","Reviews","up"],["gscClicks28","Google clicks (28 days)","up"],["gscImpr28","Google impressions (28 days)","up"],["gscPos28","Avg Google position (lower is better)","down",1],["aiImpr28","Google AI-answer impressions","up"],["bingCites","Bing / Copilot citations","up"],["ga4Sessions28","Website visits (28 days)","up"],["speedHomeMob","Home speed, phone","up"],["fbViews28","Facebook views (28 days)","up"],["leadsAI","Leads from AI (since last check)","up"]];
function renderHealth(){
  const el=$("healthBody"); if(!el)return;
  const c=checks[0], p=checks.find((x,i)=>i>0&&x.kpis);
  const openIdeas=ideas.filter(i=>["new","question"].includes(i.status)).sort((a,b)=>(a.status==="question"?-1:0)-(b.status==="question"?-1:0)||({high:0,medium:1,low:2}[a.priority]??3)-({high:0,medium:1,low:2}[b.priority]??3));
  const working=ideas.filter(i=>["approved","in-progress"].includes(i.status));
  const fresh=ideas.filter(i=>i.status==="done"&&!i.ack), doneIdeas=ideas.filter(i=>(i.status==="done"&&i.ack)||i.status==="skipped").sort((a,b)=>String(b.updatedAt||b.foundAt).localeCompare(String(a.updatedAt||a.foundAt))).slice(0,20);
  const fixes=c?(c.scorecard||[]).filter(s=>s.status==="fix").length:0, qs=ideas.filter(i=>i.status==="question").length;
  renderLogins();
  const badge=$("healthBadge"); const n=fixes+openIdeas.length+fresh.length; badge.hidden=!n; badge.textContent=n;ccAnnounce();
  if(!c&&!ideas.length&&!trend){el.innerHTML=`<div class="empty">No site checks yet. The first daily run fills this in.</div>`;return}
  let h="";
  // 1. Since launch
  if(trend&&trend.daily){
    const L=trend.launch, g=trend.daily.gsc||[], ai=trend.daily.googleAi||[], bi=trend.daily.bingCites||[];
    const pre=g.filter(r=>r[0]<L), last7=g.slice(-7), first7=g.filter(r=>r[0]>=L).slice(0,7);
    const preI=avg(pre.map(r=>r[2])), nowI=avg(last7.map(r=>r[2])), mult=preI?nowI/preI:null;
    const li=g.findIndex(r=>r[0]>=L), snaps=trend.snapshots||[], idxFirst=snaps.find(s=>s.indexed!=null), idxLast=[...snaps].reverse().find(s=>s.indexed!=null);
    const ga=snaps.filter(s=>s.ga4_28d!=null), aiLeads=(trend.aiLeads||[]).length;
    const aiFirst7=sum(ai.filter(r=>r[0]>=L).slice(0,7).map(r=>r[1])), aiLast7=sum(ai.slice(-7).map(r=>r[1]));
    h+=`<section class="hcard hero"><div class="hhead"><h3>Since the new site went live</h3><span class="meta">Launched ${md(L)} · Google data through ${md(g.length?g[g.length-1][0]:L)}</span></div>
     <div class="kgrid">
      ${kpi("Google impressions a day",fmt(Math.round(nowI)),mult?`<b>${mult.toFixed(1)}×</b> the old site (${Math.round(preI)}/day → ${Math.round(nowI)}/day, last 7 days)`:"",spark(g.map(r=>r[2]),{launchIdx:li}),"win")}
      ${kpi("Showing in Google's AI answers",fmt(sum(ai.map(r=>r[1]))),`impressions since ${md(ai[0]?.[0]||L)} · last 7 days ${aiLast7} vs first week ${aiFirst7}`,spark(ai.map(r=>r[1]),{color:"var(--neon-d)"}),aiLast7>aiFirst7?"win":"")}
      ${kpi("Bing Copilot citing us",fmt(sum(bi.map(r=>r[1]))),`times Copilot used our pages as a source`,spark((()=>{let s=0;return bi.map(r=>s+=r[1])})(),{color:"var(--kelly)"}),"win")}
      ${(()=>{const k=(c&&c.kpis)||{};const lr=k.ga4Sessions28&&k.keyEvents28!=null?k.keyEvents28/k.ga4Sessions28*100:null;return kpi("Leads coming in",k.leadsReal!=null?fmt(k.leadsReal):"—",k.leadsReal!=null?`real requests ${esc(k.leadsWindow||"since last check")} · <b>${k.leadsAI||0} from AI</b> · ${k.leadsJunk||0} junk filtered`:"next run fills this",k.leadsReal?`<div class="pbar"><span style="width:${Math.min(100,(k.leadsAI||0)/k.leadsReal*100)}%"></span></div>`:"","win")
       +kpi("Website lead rate",lr!=null?lr.toFixed(1)+"%":"—",lr!=null?`${k.keyEvents28} calls/forms/emails from ${k.ga4Sessions28} visits (28 days)`:"next run fills this",ga.length?spark(ga.map(s=>s.ga4_28d)):"",lr!=null&&lr>=3?"win":"")
       +kpi("Social reach",k.socialViews28!=null?fmt(k.socialViews28):"—",k.socialViews28!=null?`Facebook ${fmt(k.fbViews28)} + Instagram ${fmt(k.igViews28)} views (28 days) · ${k.socialVisits28||0} profile visits`:"next run fills this","",k.socialViews28?"win":"")
       +kpi("Reviews",k.reviewsCount!=null?fmt(k.reviewsCount):"—",k.reviewsCount!=null?`${k.reviewsAvg?k.reviewsAvg.toFixed(1)+"★ avg · ":""}${esc(k.reviewsNote||"Google + Facebook + Yelp")} · AI tools lean on reviews`:"next run fills this (Google, Facebook, Yelp)","",k.reviewsCount?"win":"")})()}
     </div>
     <div class="chartwrap"><div class="ctitle">Google search, day by day <span class="legend"><i class="lg bar"></i>impressions <i class="lg bar old"></i>old site <i class="lg ma"></i>7-day average <i class="lg ai"></i>Google AI-answer impressions (own scale, right) <i class="lg clk"></i>clicks</span></div>${bigChart(g,ai,L)}
      <p class="meta">Each bar is one day of Google searches showing omnimechusa.com. Dots are days someone clicked. Hover a bar for the numbers.</p></div></section>`;
  }
  // 2. Day over day
  if(c&&c.kpis){
    h+=`<section class="hcard"><div class="hhead"><h3>Since the last check</h3><span class="meta">${esc(md(c.date))} vs ${p?esc(md(p.date)):"—"}</span></div><div class="dgrid">${DOD.filter(d=>c.kpis[d[0]]!=null).map(d=>`<div class="dcell"><div class="kl">${esc(d[1])}</div><div class="dv">${fmt(c.kpis[d[0]])}</div>${deltaChip(c.kpis[d[0]],p&&p.kpis?p.kpis[d[0]]:null,{good:d[2],dec:d[3]||0})}</div>`).join("")}</div></section>`;
  }
  // 3. Health cards + issues
  if(c){
    h+=`<section class="hcard"><div class="hhead"><h3>${esc(c.title||("Site check "+c.date))}</h3><span class="meta">Ran ${esc(c.ranAt||c.date)}</span></div>${c.summary?`<p class="body">${esc(c.summary)}</p>`:""}
    <div class="score">${(c.scorecard||[]).map(s=>`<div class="sc ${esc(s.status)}"><b>${esc(s.area)}</b><span>${esc(SCL[s.status]||s.status)} · ${esc(s.note||"")}</span></div>`).join("")}</div>
    ${fixBlock(c)}
    ${c.fixed&&c.fixed.length?`<h4>Fixed this run</h4><ul class="hl">${li(c.fixed)}</ul>`:""}
    ${c.leads&&c.leads.length?`<h4>Leads since last check</h4><div class="leads">${c.leads.map(l=>`<div class="lead ${/fake|not a lead|spam/i.test(l.verdict)?"junk":/ai/i.test(l.source||"")?"ai":""}"><b>${esc(l.what)}</b><span>${esc(l.when)} · ${esc(l.channel)}</span><span>${esc(l.verdict)}${l.source&&l.source!=="—"?` · found us via ${esc(l.source)}`:""}</span></div>`).join("")}</div>`:""}
    ${c.blocked&&c.blocked.length?`<h4>Couldn't check</h4><ul class="hl">${li(c.blocked)}</ul>`:""}
    ${c.metrics&&c.metrics.length?`<details class="brief-more"><summary>All the numbers and the math (${c.metrics.length})</summary>${rows(c.metrics,[["Metric","metric"],["Now","now","n"],["Last check","prev","n"],["Change","change","n"],["How we got it","math"]])}</details>`:""}
    ${c.sources&&c.sources.length?`<details class="brief-more"><summary>Sources (${c.sources.length})</summary><ul class="hl">${li(c.sources)}</ul></details>`:""}</section>`;
  }
  // 4. Ideas
  const idea=i=>`<div class="idea ${i.status==="question"?"askq":""}" data-iid="${esc(i.id)}"><div class="head"><span class="ch">${esc(i.area||"Idea")}</span><span class="meta">${esc(i.priority||"")} · ${esc(i.effort||"")}</span>${i.status!=="new"?`<span class="pill ${i.status==="approved"?"approved":i.status==="done"?"posted":i.status==="question"?"changes":i.status==="in-progress"?"pending":"skipped"}">${esc({approved:"Approved, queued",done:"Done",skipped:"Skipped",question:"Claude has a question","in-progress":"Working on it"}[i.status]||i.status)}</span>`:""}</div>
    <div class="q">${esc(i.title)}</div>${i.why?`<div class="meta">Why: ${esc(i.why)}</div>`:""}${i.action?`<div class="meta">What we'd do: ${esc(i.action)}</div>`:""}
    ${i.source?`<div class="meta">Source: ${/^https?:/.test(i.source)?`<a href="${esc(i.source)}" target="_blank" rel="noopener">${esc(i.source)}</a>`:esc(i.source)}</div>`:""}
    ${i.tomNote?`<div class="note"><b>Your note:</b> ${esc(i.tomNote)}</div>`:""}
    ${i.result?`<div class="cmt"><b>What changed:</b> ${esc(i.result)}</div>`:""}${i.status==="done"&&!i.ack&&canWrite?`<div class="actions"><button class="btn go" type="button" data-iact="ack">Looks good</button><button class="btn" type="button" data-iact="note">Needs a fix</button></div>`:""}
    ${i.status==="question"?`<div class="cmt"><b>Claude asks:</b> ${esc(i.question||"")}</div>${canWrite?`<textarea id="qa2-${esc(i.id)}" aria-label="Your answer" placeholder="Your answer">${esc(i.answer||"")}</textarea><div class="actions"><button class="btn go" type="button" data-iact="answer">Save answer</button><button class="btn" type="button" data-iact="skip">Skip this idea</button></div>`:""}`:
    canWrite&&(i.status==="new"||(i.status==="done"&&openIdea===i.id))?(openIdea===i.id?`<input id="in-${esc(i.id)}" placeholder="Note for Claude (optional)" aria-label="Note for Claude" value="${esc(i.tomNote||"")}"><div class="actions"><button class="btn go" type="button" data-iact="approve">Approve with note</button><button class="btn" type="button" data-iact="cancel">Cancel</button></div>`:`<div class="actions"><button class="btn go" type="button" data-iact="approve">Do it</button><button class="btn" type="button" data-iact="note">Add a note</button><button class="btn" type="button" data-iact="skip">Skip</button></div>`):""}</div>`;
  h+=`<section class="hcard"><div class="hhead"><h3>Things to add or update</h3>${qs?`<span class="flag urgent">${qs} question${qs>1?"s":""} for you</span>`:""}${openIdeas.length-qs>0?`<span class="flag">${openIdeas.length-qs} new</span>`:""}</div><p class="intro">From the checks plus HVAC, web and AI-search news. "Do it" queues it; the daily runs read your note first, ask here if anything's unclear, then make the change and log what changed. Anything customer-facing comes back to you before it goes live.</p>${fresh.length?`<h4>Just finished — take a look (${fresh.length})</h4>${fresh.map(idea).join("")}`:""}${openIdeas.length?`<h4>Waiting on you (${openIdeas.length})</h4>${openIdeas.map(idea).join("")}`:(!fresh.length?`<div class="meta">Nothing waiting on you.</div>`:"")}
   ${working.length?`<details class="brief-more approvedbox"><summary>Approved, being worked (${working.length})</summary>${working.map(idea).join("")}</details>`:""}
   ${doneIdeas.length?`<details class="brief-more"><summary>Done or skipped (${doneIdeas.length})</summary>${doneIdeas.map(idea).join("")}</details>`:""}</section>`;
  if(checks.length>1)h+=`<section class="hcard"><h3>Past checks</h3>${rows(checks.slice(1,15).map(x=>({date:x.date,s:(x.scorecard||[]).map(s=>s.area+": "+(SCL[s.status]||s.status)).join(" · ")||x.summary||""})),[["Date","date","n"],["Result","s"]])}</section>`;
  el.innerHTML=h;
}
const SITE_TASK="trig_01QYrS2ySvYtLSemGUSsyAuR";
// Buttons fire their PC task straight from the board (Tom 11/25 10:22 PM: "the buttons have to work").
// Both tasks are bound to DESKTOP-8GPDPU7, so a fire from here runs on the PC (verified 11/25: fire returned
// "run approved for DESKTOP-8GPDPU7"). Omni PC Check stays as a backup catcher, nothing depends on it.
function watchPcRerun(dk,at){let n=0;const t=setInterval(async()=>{n++;if(n>60){clearInterval(t);return}
  try{const j=JSON.parse(await dk.fs.readFile("C:/OmniAgent/site/rerun-status.json","utf8"));
    if(j.doneAt&&j.doneAt>at){clearInterval(t);const r={requestedAt:at,by:"board",startedAt:j.startedAt,doneAt:j.doneAt,status:"done",result:j.status+" (PC scripts, no Claude)"};
      rerun=r;try{await db.doc("meta/rerun").set(r)}catch(e){};renderLogins();toast("Site check rerun "+j.status)}}catch(e){}},30000)}
const RERUN_TASK="trig_017EAtXPYKm1aSbqrKkCFUVC", CARDS_TASK="trig_01Boc9mCV4fgMFJuLDamhSo4";
const FIRED_AT={};
async function ccFire(id,why){
  const last=FIRED_AT[id]||0; if(Date.now()-last<45000)return "recent";
  if (window.CC?.requestContentWork && (id === RERUN_TASK || id === CARDS_TASK)) {
    await window.CC.requestContentWork(id === RERUN_TASK ? "rerun" : "approved-finding", why);
    FIRED_AT[id]=Date.now();
    return "queued";
  }
  const m=window.CC&&window.CC.st&&window.CC.st.mcp; if(!m)throw new Error("connectors not loaded");
  await m.callTool("Claude Code Remote","fire_trigger",{trigger_id:id,text:"Fired by Tom's Command Center button: "+why},{cache:false});
  FIRED_AT[id]=Date.now(); return "fired";
}
const LOGIN_LIST=[
  {key:"pc",name:"Your PC + Chrome",url:"",how:"PC awake, Claude desktop app open, Chrome open and not minimized (minimized Chrome breaks screenshots and PageSpeed)."},
  {key:"gsc",name:"Google Search Console",url:"https://search.google.com/search-console?authuser=tcm@omnimechusa.com",how:"Signed in as tcm@omnimechusa.com"},
  {key:"ga4",name:"Google Analytics (GA4)",url:"https://analytics.google.com/analytics/web/?authuser=1#/p427899946/reports/intelligenthome",how:"Property 427899946"},
  {key:"gbp",name:"Google Business Profile",url:"https://business.google.com/locations",how:"Same Google account as Search Console"},
  {key:"bing",name:"Bing Webmaster Tools",url:"https://www.bing.com/webmasters/home",how:"AI Performance / Copilot citations"},
  {key:"meta",name:"Meta Business Suite",url:"https://business.facebook.com/latest/insights",how:"Facebook + Instagram insights"},
  {key:"linkedin",name:"LinkedIn page admin",url:"https://www.linkedin.com/company/omni-mechanical-inc/admin/analytics/visitors/",how:"Page followers and impressions"},
  {key:"wp",name:"WordPress (omnimechusa.com)",url:"https://omnimechusa.com/wp-admin/",how:"Log in with GoDaddy. Needed for lead forms and live fixes"}
];
const LST={ok:"Signed in last run",login:"Needs you to sign in",unknown:"Not checked yet",na:"Not needed"};
let logins=null, rerun=null, mcp=null, rerunBusy=false;
function renderLogins(){
  const el=$("logins"); if(!el)return;
  const st=(logins&&logins.items)||{};
  const need=LOGIN_LIST.filter(x=>st[x.key]&&st[x.key].status==="login");
  const lastRun=checks[0]?(checks[0].ranAt||checks[0].date):null;
  const req=rerun&&rerun.requestedAt?new Date(rerun.requestedAt):null;
  const recent=req&&(Date.now()-req)<12*3600000&&(!rerun.doneAt||new Date(rerun.doneAt)<req);
  const stuck=recent&&!rerun.startedAt&&(Date.now()-req)>10*60000;
  el.innerHTML=`<div class="hhead"><h3 id="loginsH">Before the check runs: stay signed in</h3>${need.length?`<span class="flag urgent">${need.length} need you</span>`:""}<span class="meta">${logins&&logins.checkedAt?`Checked ${esc(logins.checkedAt)}`:"Each run updates these"}</span></div>
   <p class="intro">The check reads these sites in your Chrome. If one is signed out, that part of the board stays empty. Red means the last run hit a sign-in. Fix those, then hit Rerun.</p>
   <div class="lgrid">${LOGIN_LIST.map(x=>{const s=(st[x.key]&&st[x.key].status)||"unknown",note=st[x.key]&&st[x.key].note;return `<div class="lrow ${esc(s)}"><span class="dot" aria-hidden="true"></span><span>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`:`<b>${esc(x.name)}</b>`} · ${esc(LST[s]||s)}</span><span class="ls">${esc(note||x.how)}</span></div>`}).join("")}</div>
   <div class="rerun"><button class="btn go" type="button" id="rerunBtn"${!canWrite||rerunBusy||(recent&&!stuck)?" disabled":""}>${rerunBusy?"Starting…":stuck?"Didn't start. Rerun again":recent?(rerun.startedAt?"Rerun running on your PC":"Starting on your PC…"):"I'm signed in. Rerun the check"}</button>
   <span class="meta" id="rerunMsg">${recent?(rerun.startedAt?`Started on your PC ${esc(new Date(rerun.startedAt).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}))}. The board fills in as it finishes.`:`Queued ${esc(req.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}))}. Should start within a minute, then 30–45 min.`):rerun&&rerun.status==="blocked"?`Last rerun blocked: ${esc(rerun.note||"")}`:lastRun?`Last check: ${esc(lastRun)}`:""}</span></div>`;
}
VROOT.addEventListener("click",async ev=>{
  if(!ev.target.closest("#rerunBtn"))return;
  if(rerunBusy)return; rerunBusy=true; renderLogins();
  // Save the request (the task reads it to claim the run), then fire the PC-bound rerun task right away.
  let ok=false;
  const at=new Date().toISOString();
  try{if(!db)throw 0;await db.doc("meta/rerun").set({requestedAt:at,by:"board"});ok=true}catch(e){}
  rerunBusy=false;
  if(ok){rerun={requestedAt:at};
    // 1st choice (no Claude usage): board open as the installed desktop app runs the PC site jobs itself.
    let pc=false;
    try{const dk=await window.claude.use("desktop");
      if(dk&&dk.childProcess){await dk.childProcess.exec('start "" /min cmd /c "C:\\OmniAgent\\site\\rerun-now.cmd"',{timeout:20000});pc=true;
        const st0=new Date().toISOString();rerun={requestedAt:at,startedAt:st0,status:"running on PC (no Claude)"};
        try{await db.doc("meta/rerun").set({requestedAt:at,by:"board",startedAt:st0,status:"running on PC (no Claude)"})}catch(e){}
        toast("Started on your PC. No Claude usage. About 10 min");watchPcRerun(dk,at)}}catch(e){console.warn("desktop rerun",e)}
    // 2nd choice (board open in a browser or phone): fire the PC-bound Claude task.
    if(!pc){try{const result=await ccFire(RERUN_TASK,"site check Rerun requested "+at);toast(result === "queued" ? "Site check requested in Ask Claude" : "Site check requested")}
      catch(e){toast("Saved, but couldn't start it: "+(e.message||e)+". Hit Rerun again.")}}}
  else toast("Didn't save. Try again.");
  renderLogins();
});
VROOT.addEventListener("click",async ev=>{
  const b=ev.target.closest("[data-iact]");if(!b)return;
  const id=b.closest("[data-iid]").dataset.iid, a=b.dataset.iact;
  if(a==="note"){openIdea=id;renderHealth();$("in-"+id)?.focus();return}
  if(a==="cancel"){openIdea=null;renderHealth();return}
  if(!db)return;
  if(a==="ack"){try{await db.collection("ideas").doc(id).update({ack:true,updatedAt:new Date().toISOString()});toast("Filed under done")}catch(e){toast("Didn't save. Try again.")}return}
  if(a==="answer"){const v=($("qa2-"+id)?.value||"").trim();if(!v){$("qa2-"+id).focus();return}try{await db.collection("ideas").doc(id).update({answer:v,status:"approved",answeredAt:new Date().toISOString(),updatedAt:new Date().toISOString()});toast("Answer saved. Next run picks it up")}catch(e){toast("Didn't save. Try again.")}return}
  const note=($("in-"+id)?.value||"").trim(); openIdea=null;
  const cur=ideas.find(x=>x.id===id)||{};
  try{await db.collection("ideas").doc(id).update({status:a==="skip"?"skipped":"approved",...(note?{tomNote:note}:{}),...(cur.status==="done"?{ack:false,reopened:true}:{}),updatedAt:new Date().toISOString()});toast(a==="skip"?"Skipped":cur.status==="done"?"Sent back with your note":"On the list")}catch(e){toast("Didn't save. Try again.")}
});

// ---- Systems Review (moved here from its own board 11/19/26; collection findings, doc meta/sysLastRun) ----
const SR_ST=[["new","Needs your call"],["approved","Approved"],["in-progress","In progress"],["done","Done"],["skipped","Skipped"]];
const SR_LABEL=Object.fromEntries(SR_ST);
let srFilter="new", srRows=[], srUser=null, srNames={};
try{const f=localStorage.getItem("omni-sr-filter");if(f&&SR_LABEL[f])srFilter=f}catch(e){}
const srFmt=iso=>{if(!iso)return"";const x=new Date(iso);return isNaN(x)?iso:x.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})};
function srCard(r){
  const pri=r.priority||"medium", who=r.decidedBy?` · by ${esc(srNames[r.decidedBy]||"Someone")}`:"", btns=[];
  if(r.status==="new")btns.push(["approved","Approve","go"],["skipped","Skip",""]);
  else if(r.status==="approved"||r.status==="in-progress")btns.push(["done","Mark done","go"],["new","Send back",""]);
  else btns.push(["new","Reopen",""]);
  return `<article class="sr-ticket" data-pri="${esc(pri)}" data-id="${esc(r._id)}"><div class="sr-stripe" aria-hidden="true"></div><div class="sr-tbody">
  <div class="sr-trow"><h2 class="sr-ttitle">${esc(r.title)}</h2><span class="sr-tid">${esc(r._id)}</span></div>
  <div class="sr-move"><span class="sr-pill">${esc(r.currentHome)}</span><span class="sr-arrow">→</span><span class="sr-pill to">${esc(r.recommendedHome)}</span></div>
  <div class="sr-chips"><span class="sr-chip st-${esc(r.status)}">${esc(SR_LABEL[r.status]||r.status)}</span><span class="sr-chip">${esc(pri)} priority</span>${r.effort?`<span class="sr-chip">effort: ${esc(r.effort)}</span>`:""}${r.area?`<span class="sr-chip">${esc(r.area)}</span>`:""}</div>
  <p class="sr-why">${esc(r.why)}</p>
  <dl>${r.evidence?`<dt>Evidence</dt><dd>${esc(r.evidence)}</dd>`:""}${r.firstStep?`<dt>First step</dt><dd>${esc(r.firstStep)}</dd>`:""}${r.needsTom?`<dt>Needs you</dt><dd>${esc(r.needsTom)}</dd>`:""}<dt>Found</dt><dd>${esc(srFmt(r.foundAt))}${r.decidedAt?` · decided ${esc(srFmt(r.decidedAt))}${who}`:""}</dd></dl>
  ${r.workLog?`<div class="sr-log">${esc(r.workLog)}</div>`:""}
  ${canWrite?`<label class="sr-who" for="srn-${esc(r._id)}">Your note for Claude (optional)</label><textarea id="srn-${esc(r._id)}" data-srnote>${esc(r.tomNote||"")}</textarea><div class="sr-actions">${btns.map(([st,l,c])=>`<button class="sr-act ${c}" type="button" data-srset="${st}">${l}</button>`).join("")}</div>`:`<div class="sr-ro">View only${r.tomNote?` · Note: ${esc(r.tomNote)}`:""}</div>`}
  </div></article>`;
}
function srNeedsTom(r){return r.status==="new"}
function renderSys(){
  const c=Object.fromEntries(SR_ST.map(([k])=>[k,0]));srRows.forEach(r=>{if(c[r.status]!==undefined)c[r.status]++});
  $("srCounts").innerHTML=SR_ST.map(([k,l])=>`<button class="sr-count" type="button" data-srf="${k}" aria-pressed="${k===srFilter}"><b>${c[k]}</b><span>${l}</span></button>`).join("");
  const n=srRows.filter(srNeedsTom).length, b=$("sysBadge"); b.hidden=!n; b.textContent=n;ccAnnounce();
  const show=srRows.filter(r=>r.status===srFilter).sort((a,b)=>({high:0,medium:1,low:2}[a.priority]??1)-({high:0,medium:1,low:2}[b.priority]??1)||String(a.title).localeCompare(String(b.title)));
  $("srList").innerHTML=show.map(srCard).join("");
  const st=$("srState");
  if(!srRows.length){st.hidden=false;st.textContent="No findings yet."}
  else if(!show.length){st.hidden=false;st.textContent=`Nothing under "${SR_LABEL[srFilter]}" right now.`}
  else st.hidden=true;
}
VROOT.addEventListener("click",async ev=>{
  const f=ev.target.closest("[data-srf]");
  if(f){srFilter=f.dataset.srf;try{localStorage.setItem("omni-sr-filter",srFilter)}catch(e){};renderSys();return}
  const b=ev.target.closest("[data-srset]");if(!b||!db)return;
  const t=b.closest(".sr-ticket"),id=t.dataset.id,status=b.dataset.srset,note=t.querySelector("[data-srnote]")?.value.trim()||"";
  t.querySelectorAll("button").forEach(x=>x.disabled=true);
  const patch={status,tomNote:note,decidedAt:new Date().toISOString()};
  try{const uid=srUser?await srUser.id():null;if(uid)patch.decidedBy=uid}catch(e){}
  try{await db.collection("findings").doc(id).update(patch);
    if(status==="approved"){try{const result=await ccFire(CARDS_TASK,"card "+id+" approved");toast(result === "queued" ? "Approved and added to Ask Claude" : "Approved and requested")}catch(e){toast("Approved. Worker request failed: "+(e.message||e))}}
    else toast("Saved")}
  catch(e){t.querySelectorAll("button").forEach(x=>x.disabled=false);toast("Didn't save. Try again.")}
});
async function srResolveNames(){
  if(!srUser)return;const ids=[...new Set(srRows.map(r=>r.decidedBy).filter(Boolean))].filter(i=>!srNames[i]);
  if(!ids.length)return;try{const p=await srUser.profiles(ids);ids.forEach(i=>srNames[i]=(p[i]&&p[i].name)||"Someone");renderSys()}catch(e){}
}
(async()=>{
  if(CC){const q=$("queueView"),bar=document.createElement("div");bar.className="ccbar";bar.append($("week"),$("tally"));q.prepend(bar);SPDB.onTab(t=>{if(t==="queue"||t==="health"||t==="sys")setTab(t)})}
  setTab(tab);ccAnnounce();
  try{db=SPDB?SPDB.open("content"):null}catch(e){db=null}
  if(!db){$("list").innerHTML=`<div class="empty">Sign in to Microsoft 365 to see live data.</div>`;$("approveAll").disabled=true;return}
  if(!CC)try{const cdb=await window.claude.use("db");if(cdb)await db.migrateFrom(cdb,["posts","replies","briefs","questions","siteChecks","ideas","findings","meta"])}catch(e){console.warn("migrate",e)}
  if(!CC)try{const user=await window.claude.use("user");const c=user?await user.can("data.write"):null;if(c===false){canWrite=false;$("roNote").hidden=false}}catch(e){}
  db.collection("posts").onSnapshot(s=>{if(s.missing&&CC){$("list").innerHTML=`<div class="empty">Waiting for the team board switchover \u2014 live data appears here once it\u2019s done.</div>`;return}posts=s.docs.map(x=>({id:x.id,...x.data()}));render()},e=>{$("list").innerHTML=`<div class="empty">Can't reach the queue store. Connect Microsoft 365 in claude.ai Settings > Connectors to see live data.</div>`});
  db.doc("meta/photos").onSnapshot(s=>{const d=s.exists?s.data():null;photoMap={};if(d&&d.map)for(const k in d.map)photoMap[k.toLowerCase()]=d.map[k];render();setTimeout(ccPhotoExport,4000)},()=>{});
  db.collection("replies").onSnapshot(s=>{replies=s.docs.map(x=>({id:x.id,...x.data()}));renderInbox()},()=>{});
  db.collection("briefs").onSnapshot(s=>{briefs={};s.docs.forEach(x=>briefs[x.id]=x.data());render()},()=>{});
  db.doc("meta/learnings").onSnapshot(s=>{learn=s.exists?s.data():null;render()},()=>{});
  db.doc("meta/plan").onSnapshot(s=>{plan=s.exists?s.data():null;renderPlan(plan)},()=>{});
  db.collection("questions").onSnapshot(s=>{questions=s.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>String(a.askedAt).localeCompare(String(b.askedAt)));renderQs()},()=>{});
  db.doc("meta/rules").onSnapshot(s=>{rules=s.exists?s.data():null;renderPlan(plan)},()=>{});
  db.collection("siteChecks").onSnapshot(s=>{checks=s.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>String(b.date||b.id).localeCompare(String(a.date||a.id)));renderHealth()},()=>{$("healthBody").innerHTML=`<div class="empty">Couldn't load site checks.</div>`});
  db.collection("ideas").onSnapshot(s=>{ideas=s.docs.map(x=>({id:x.id,...x.data()}));renderHealth()},()=>{});
  db.doc("meta/trend").onSnapshot(s=>{trend=s.exists?s.data():null;renderHealth()},()=>{});
  db.doc("meta/logins").onSnapshot(s=>{logins=s.exists?s.data():null;renderLogins()},()=>{});
  if(!CC)try{srUser=await window.claude.use("user")}catch(e){}
  db.collection("findings").onSnapshot(s=>{srRows=s.docs.map(x=>({_id:x.id,...x.data()}));renderSys();srResolveNames()},()=>{$("srState").hidden=false;$("srState").textContent="Findings stopped loading. Reload the page."});
  db.doc("meta/sysLastRun").onSnapshot(s=>{const x=s.exists?s.data():null;$("srLastrun").textContent=x?`Last review: ${srFmt(x.at)} · ${x.summary||""}`:"Last review: none yet"},()=>{});
  db.doc("meta/rerun").onSnapshot(s=>{rerun=s.exists?s.data():null;renderLogins()},()=>{});
})();


});
