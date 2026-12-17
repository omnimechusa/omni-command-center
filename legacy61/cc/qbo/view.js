CCV.define("qbo", ({R, SP}) => {
  const $=s=>R.querySelector(s);
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const NOUNDO=["send","payment","payroll"], RECREATE=["delete"];
  let rows=[];
  const db = SP?.open("qbo");
  const list=$("#list");
  const fmt=v=>{const d=new Date(v);return isNaN(d)?String(v||""):d.toLocaleString([], {dateStyle:"medium",timeStyle:"short"})};
  const value=v=>v && typeof v === "object" ? JSON.stringify(v) : v;
  const lines=b=>Array.isArray(b.lines)?b.lines:[];

  function empty(msg){list.replaceChildren();const d=el("div","empty",msg);list.append(d)}

  function render(){
    const who=$("#who").value, st=$("#st").value;
    const view=rows.filter(b=>(!who||b.by===who)&&(!st||b.st===st));
    const all=rows.flatMap(lines);
    const sum=[[rows.length,"Batches"],[all.length,"Lines logged"],[all.filter(l=>l.st==="failed").length,"Failed lines"],[rows.filter(b=>b.st==="unwound").length,"Batches unwound"]];
    $("#sum").replaceChildren(...sum.map(([n,l])=>{const d=el("div");d.append(el("b",null,n),el("span",null,l));return d}));
    $("#cnt").textContent=view.length+" of "+rows.length+" batches";
    $("#csv").hidden=!rows.length;
    if(!rows.length){empty("No QuickBooks changes logged yet. Each approved batch will show up here the moment Claude starts running it.");return}
    if(!view.length){empty("No batches match those filters.");return}
    list.replaceChildren(...view.map(b=>{
      const d=el("details"), s=el("summary");
      s.append(el("span","bid",b.id), el("span","meta",fmt(b.at)+" · "+(b.by||"unknown")+" · "+lines(b).length+" line"+(lines(b).length===1?"":"s")), el("span","pill "+b.st,b.st||"unknown"));
      const body=el("div","body");
      if(b.note)body.append(el("p","note",b.note));
      if(b.uw)body.append(el("p","note","Unwound by batch "+b.uw+"."));
      const sc=el("div","scroll"), t=el("table"), h=el("tr");
      ["#","Action","Record","QBO ID","Before","After","Result"].forEach(x=>h.append(el("th",null,x)));
      t.append(h);
      lines(b).forEach(l=>{
        const r=el("tr"), a=el("td"), res=el("td");
        a.append(document.createTextNode(l.act||""));
        if(NOUNDO.includes(l.act))a.append(el("span","tag","no undo"));
        if(RECREATE.includes(l.act))a.append(el("span","tag","recreate only"));
        res.append(el("span","pill "+(l.st||"pending"),l.st||"pending"));
        if(l.err)res.append(el("div","meta",l.err));
        r.append(el("td","m",l.n), a, el("td",null,(l.obj?l.obj+" ":"")+(l.ref||"")), el("td","m",l.id), el("td","m",value(l.before)), el("td","m",value(l.after)), res);
        t.append(r);
      });
      sc.append(t);body.append(sc);d.append(s,body);return d;
    }));
  }

  function csv(){
    const q = value => {
      const raw = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value ?? "");
      const safe = typeof value !== "number" && /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const head=["batch","at","requested_by","note","batch_status","line","action","object","qbo_id","record","before","after","line_status","error"];
    const out=[head.map(q).join(",")];
    rows.forEach(b=>lines(b).forEach(l=>out.push([b.id,b.at,b.by,b.note,b.st,l.n,l.act,l.obj,l.id,l.ref,l.before,l.after,l.st,l.err].map(q).join(","))));
    return out.join("\r\n");
  }

  $("#who").addEventListener("change",render);
  $("#st").addEventListener("change",render);
  $("#csv").addEventListener("click",async()=>{
    const fn="QBO-change-log-"+new Date().toISOString().slice(0,10)+".csv";
    try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv()],{type:"text/csv"}));a.download=fn;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}catch(e){}
  });

  render();
  if (!db) { empty("Sign in to Microsoft 365 to load the change log."); return; }
  empty("Loading the log from SharePoint?");
  db.collection("batches").onSnapshot(snap => {
    if (snap.missing) { empty("The SharePoint change log is unavailable."); return; }
    rows = snap.docs.map(d => ({id:d.id, ...d.data()})).filter(b => !b._deleted)
      .sort((a,b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0,300);
    const sel=$("#who"), cur=sel.value, names=[...new Set(rows.map(b=>b.by).filter(Boolean))].sort();
    sel.replaceChildren(new Option("All requesters",""),...names.map(n=>new Option(n,n)));
    sel.value=names.includes(cur)?cur:"";
    render();
  },()=>empty("Can't reach the log store. Check your Microsoft 365 access."));
});
