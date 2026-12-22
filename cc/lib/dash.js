/* Command Center data layer for the Finance chart views (Scorecard, Payment cost mix).
   Each view asks for a data set by id; the id maps to a file in SharePoint Claude outputs (csv or json). Views redraw when data lands. */
(function(){
function csv(t){const rows=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'&&t[i+1]=='"'){f+='"';i++}else if(c=='"')q=false;else f+=c}else if(c=='"')q=true;else if(c==","){row.push(f);f=""}else if(c=="\n"||c=="\r"){if(c=="\r"&&t[i+1]=="\n")i++;row.push(f);f="";if(row.some(x=>x!==""))rows.push(row);row=[]}else f+=c}
 if(f!==""||row.length){row.push(f);if(row.some(x=>x!==""))rows.push(row)}const h=(rows.shift()||[]).map(x=>x.replace(/^﻿/,""));const out=rows.map(r=>{const o={};h.forEach((k,i)=>o[k]=r[i]===undefined||r[i]===""?null:r[i]);return o});out.columns=h;return out}
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function make(root,src,getCC){
 const S={},calcs={},draws={},onData=[],memo={};let params={},rq=null,started=false;
 const note=()=>{const miss=Object.keys(src).filter(k=>S[k]&&(S[k].status=="missing"||S[k].status=="error"));const n=root.getElementById("ccvNote");if(!n)return;n.hidden=!miss.length;
  n.innerHTML=miss.length?`Waiting on <b>${miss.map(k=>esc(src[k].path.split("/").pop())).join(", ")}</b> in SharePoint Claude outputs/${esc(src[miss[0]].path.replace(/[^/]*$/,""))}. ${miss.map(k=>S[k].message?esc(S[k].message):"").filter(Boolean)[0]||"The morning finance data run on Tom's PC writes it."}`:""};
 const runDraw=n=>root.querySelectorAll(`[data-draw="${n}"]`).forEach(el=>{try{draws[n](el)}catch(e){console.warn("draw",n,e)}});
 const redraw=()=>{if(rq)return;rq=setTimeout(()=>{rq=null;for(const n in draws)runDraw(n);onData.forEach(f=>{try{f()}catch(e){console.warn(e)}});note()},20)};
 const load=id=>{if(S[id])return;const sp=src[id];if(!sp){S[id]={status:"missing",data:[],message:""};return}S[id]={status:"loading",data:[]};const CC=getCC(),T=CC.ccDirect();
  T.read(sp.path,120000).then(t=>t==null&&sp.fallback?T.read(sp.fallback,120000):t).then(t=>{if(t==null){S[id]={status:"missing",data:[]};redraw();return}
   let data;try{if(sp.fmt=="csv")data=csv(t);else{const j=JSON.parse(t.slice(Math.min(...[t.indexOf("{"),t.indexOf("[")].filter(i=>i>=0)),Math.max(t.lastIndexOf("}"),t.lastIndexOf("]"))+1));data=Array.isArray(j)?j:(j.rows||j.data||j.results||j)}}catch(e){S[id]={status:"error",data:[],message:"Couldn't read it: "+e.message};redraw();return}
   S[id]={status:"ok",data,columns:data.columns};redraw()},e=>{S[id]={status:"error",data:[],message:getCC().errMsg(e)};redraw()})};
 const dash={data(id){if(calcs[id]){const c=calcs[id],ins=c.inputs.map(i=>dash.data(i));const bad=ins.find(x=>x.status!="ok");if(bad)return {status:bad.status,data:null};
    const key=ins.map(x=>x.data);if(memo[id]&&memo[id].key.every((k,i)=>k===key[i]))return memo[id].v;let v;try{v={status:"ok",data:c.fn(...key)}}catch(e){v={status:"error",data:null,message:e.message}}memo[id]={key,v};return v}
   load(id);return S[id]||{status:"loading",data:[]}},
  onData(f){onData.push(f);try{f()}catch(e){}},calc(id,o){calcs[id]=o},loader(){},draw(n,f){if(f){draws[n]=f;runDraw(n)}else if(draws[n])runDraw(n)},
  params:()=>params,setParams(p){params={...params,...p};redraw()},resetParams(){params={};redraw()},setLink(){},refresh(id){delete S[id];delete memo[id];load(id);redraw()},
  colors:["#39ff14","#0b6b2f","#4caf50",getComputedStyle(document.documentElement).getPropertyValue('--yellow43').trim(),"#9fb3a5"],start(){started=true;redraw()}};
 return dash}
window.CCDash={make,csv};
})();
