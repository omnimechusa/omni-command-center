/* Service homes reuse existing writes and detail controls; source values remain explicit. */
'use strict';
(()=>{
 const old={...V},P=CCBoard31,read=path=>boardRead18(path),section=(id,title,body)=>'<section class="section31" data-service-section31="'+id+'"><div class="section-title31" role="heading" aria-level="2">'+title+'</div>'+body+'</section>';
 const noLeads=html=>{const d=new DOMParser().parseFromString(html,'text/html');for(const shell of [...d.querySelectorAll('[data-drawer18$="-leads"]')].reverse())shell.replaceWith(...shell.querySelector('.drawer-main18').childNodes);return d.body.innerHTML;};
 function freshness(path,feed,cadence=2){const value=feed?.sourceUpdatedAt||feed?.source_updated_at||feed?.updatedAt,old=!value||Date.now()-Date.parse(value)>cadence*36e5;return '<small class="source31 '+(old?'stale31':'')+'">'+esc(path)+' · '+esc(value?dts(value):'source date not published')+(old?' · '+esc(feed?.writer||'Existing PC writer')+' has not published a newer successful source.':'')+'</small>';}
 function configure(){const removed=new Set(['jobs','quotes','agreements','leadtime','spend']);TABS.service=TABS.service.filter(([key])=>!removed.has(key)&&key!=='closing').map(([key,label])=>[key,key==='callbacks'?'Warranty':label]);const where=TABS.service.findIndex(([key])=>key==='reports');TABS.service.splice(where<0?TABS.service.length:where,0,['closing','Construction projects closing']);}
 const previousSubs=subsOf;subsOf=function(tab){return tab==='service'?TABS.service.filter(([key])=>CCProfiles.allowedTab('service',key)):previousSubs(tab);};
 const home=home18;home18=function(tab,key){if(tab==='service'&&key==='checkins')return ['service','reports'];if(tab==='service'&&['leadtime','spend'].includes(key))return ['service','materials'];if(tab==='service'&&key==='closing')return ['service','closing'];return home(tab,key);};CCHomes18.resolve=home18;
 const c=window.CCTeamConfigure24;window.CCTeamConfigure24=function(...args){const result=c?.(...args);configure();return result;};
 boardNavigation.service=configure;
 V.service_materials=async()=>{const parts=new DOMParser().parseFromString(noLeads(await old.service_materials()),'text/html'),right=parts.querySelector('.split18 > section:nth-child(2)');return section('order','What to order',right?.innerHTML||parts.body.innerHTML)+section('incoming','What is coming',noLeads(await old.service_leadtime()))+(CCProfiles.owner()?section('spend','What we are spending',noLeads(await old.service_spend())):'');};
 function dayCalendar(feed,family){const visits=(feed.visits||[]).filter(v=>CCOperations21.inFamily(v.department,family)&&String(v.scheduled_local).slice(0,10)===todayYMD());const holidays=(feed.nonBillable?.[family]||[]).filter(v=>v.type==='Holiday'&&v.start.slice(0,10)===todayYMD());const techs=[...new Set([...holidays.map(v=>v.name),...visits.flatMap(v=>v.people?.length?v.people.map(p=>p.name):['Unassigned'])])].sort(),start=6,end=20,height=(end-start)*48;const minute=value=>{const m=String(value).match(/T(\d{2}):(\d{2})/);return m?Number(m[1])*60+Number(m[2]):start*60;};visits.forEach(v=>visitCard21(v,false));
  return '<section class="day-calendar31"><h2>Today · '+esc(todayYMD())+'</h2><div class="day-scroll31"><div class="day-grid31" style="--day-cols31:'+Math.max(1,techs.length)+'"><div class="day-time31"><b>Time</b>'+Array.from({length:end-start+1},(_,i)=>'<time style="top:'+(36+i*48)+'px">'+((start+i)%12||12)+((start+i)<12?' AM':' PM')+'</time>').join('')+'</div>'+techs.map(name=>'<section class="day-person31" style="height:'+(height+36)+'px"><div class="day-person-label31">'+esc(name)+'</div>'+holidays.filter(v=>v.name===name).map(v=>'<article class="day-event31 nonBillable" data-kind="Holiday" style="top:'+(36+Math.max(0,minute(v.start)-start*60)*.8)+'px;height:50px"><b>Holiday</b></article>').join('')+visits.filter(v=>v.people?.some(p=>p.name===name)||!v.people?.length&&name==='Unassigned').map(v=>{const from=minute(v.scheduled_local),until=v.scheduled_end_local?minute(v.scheduled_end_local):from+60;return '<button class="day-event31" data-x="visit27" data-id="'+esc(v.id)+'" style="top:'+(36+Math.max(0,from-start*60)*.8)+'px;height:'+Math.max(50,Math.min((end*60-from)*.8,(until-from)*.8))+'px"><b>#'+esc(v.job_number||'')+' '+esc(CCRestore27.visitLabel(v))+'</b><span>'+esc(visitWhen21(v.scheduled_local))+'</span><small>'+esc(name)+'</small></button>';}).join('')+'</section>').join('')+'</div></div>'+(visits.length||holidays.length?'':'<p>No visits scheduled today in this department.</p>')+'</section>';
 }
 window.CCDayCalendar31=dayCalendar;
 V.service_dispatch=async()=>{const feed=await opsRead21('dispatch/week.json');return dayCalendar(feed,'Service')+freshness('dispatch/week.json',feed)+weekMatrix21(feed,'Service');};
 V.construction_week=async()=>{const feed=await opsRead21('dispatch/week.json');return dayCalendar(feed,'Construction')+noLeads(await old.construction_week());};
 // Project visit reports live in the field export, not the Service job index.
 V.construction_visits=async()=>noLeads(await old.construction_visits());
 const visitWire=W.construction_visits;W.construction_visits=()=>{visitWire?.();W.construction_field?.();};
 const filters=store.get('warrantyColumns31',{}),column=r=>P.warrantyColumn({...r,jobType:r.type});
 function warrantySummary(source,rows){
  const feed={periods:{}};
  for(const period of ['month','quarter','year']){
   const data=source.periods?.[period];
   if(!rows){feed.periods[period]=data;continue;}
   const values=rows.map(r=>r.periods?.[period]).filter(Boolean);
   const sum=k=>values.every(v=>Number.isFinite(v[k]))?values.reduce((n,v)=>n+v[k],0):null;
   feed.periods[period]={available:data?.available,count:values.length,hours:sum('hours'),cost:sum('cost'),materials:sum('materials')};
  }
  const periods=['month','quarter','year'],fmt=(period,key)=>feed.periods?.[period]?.available?(feed.periods[period][key]??'Not recorded'):'Unavailable',top='<div class="kpis warranty-summary31">'+['count','hours','cost'].map(key=>'<article class="card"><h3>'+({count:'Callbacks',hours:'Hours',cost:'Cost'}[key])+'</h3><div class="warranty-period-values31">'+periods.map(p=>'<div><b>'+esc(key==='cost'&&Number.isFinite(fmt(p,key))?money(fmt(p,key),2):fmt(p,key))+'</b><small>'+p+'</small></div>').join('')+'</div><button class="btn" data-x="warrantySource31">Period dates</button></article>').join('')+'</div>';
  const asOf=source.periods?.year?.sourceUpdatedAt||source.sourceUpdatedAt||source.updatedAt;
  const note=periods.filter(p=>feed.periods[p]?.hours===0&&feed.periods[p]?.cost>0).map(p=>p+': '+(source.docs&&Object.values(source.docs).some(r=>r.periods?.[p]?.materials>0)?'materials cost with no labor hours':'cost with no labor hours')).join(' / ');
  return top+'<p>Scorecard callback reports'+(asOf?' as of '+esc(dts(asOf)):'')+(note?' · '+esc(note):'')+'</p>';
 }
 function warrantyNotes(text){
  return String(text||'').split(/(https?:\/\/res\.cloudinary\.com\/[^\s<>"]+?\.pdf(?:\?[^\s<>"]*)?)/gi).map((part,i)=>i%2?source1204(part.replace(/^http:/i,'https:'),'Visit report PDF'):esc(part)).join('');
 }
 V.service_callbacks=async()=>{
  const [feed,existing,links]=await Promise.all([read('maint/warranty31.json'),old.service_callbacks(),dbLoad('maint','callback-links27',0)]),d=new DOMParser().parseFromString(existing,'text/html'),cards=new Map([...d.querySelectorAll('[data-callback27]')].map(c=>[c.dataset.callback27,c.outerHTML]));
  const periods=['month','quarter','year'],top=warrantySummary(feed);
  const names=[...new Set(periods.flatMap(p=>(feed.byTech?.[p]||[]).map(r=>r.name)))];
  const tech='<details><summary>By technician</summary><div class="review-scroll31">'+
   tbl(['Technician','Calls MTD','Calls quarter','Calls YTD','Hours MTD','Hours quarter','Hours YTD'],
    names.map(name=>[esc(name),...['count','hours'].flatMap(key=>periods.map(p=>(feed.byTech?.[p]||[]).find(r=>r.name===name)?.[key]??0))]))
    .replace('<table','<table class="review-table31"')+'</div></details>';
  const rows=P.rows(feed).map(r=>({...r,...links.docs?.[r.id]}));
  const cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-1);
  const recent=r=>!lastWarrantyDate34(r)||lastWarrantyDate34(r)>=cutoff.getTime();
  const active=rows.filter(recent),closed=rows.filter(r=>!recent(r)).sort(warrantyNewest34);
  const departments=[...new Set(active.map(r=>r.department||'Unspecified'))].sort();
  const departmentCards='<div class="card-grid31">'+departments.map(dept=>'<article class="card"><h3>'+esc(dept)+'</h3><p>'+
   active.filter(r=>(r.department||'Unspecified')===dept).length+' warranty jobs · trailing year or undated</p></article>').join('')+'</div>';
  const fallback=r=>warrantyCard(r,cards.get(r.id),feed);
  return '<h2>Warranty</h2>'+top+freshness('scorecard callback CSV exports',feed,24)+departmentCards+tech+'<div class="warranty-columns31">'+[['repair','On repair'],['agreement','On agreement'],['project','On project / construction']].map(([key,title])=>{const own=active.filter(r=>column(r)===key).sort(warrantyNewest34),state=filters[key]||{},statuses=[...new Set(own.map(r=>r.status).filter(Boolean))].sort(),selected=own.filter(r=>(!state.search||[r.number,r.jobName,r.issue].join(' ').toLowerCase().includes(state.search.toLowerCase()))&&(!state.status||r.status===state.status));return '<section><h2>'+title+'</h2><label>Find a job<input data-warranty-column31="'+key+'" data-field="search" value="'+esc(state.search||'')+'"></label><label>Status<select data-warranty-column31="'+key+'" data-field="status"><option value="">All open</option>'+statuses.map(s=>'<option'+(s===state.status?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'+selected.map(fallback).join('')+(selected.length?'':'<p>No open warranty calls match this column.</p>')+'</section>';}).join('')+'</div><details><summary>Complete / closed ('+closed.length+')</summary>'+closed.map(fallback).join('')+'</details>';
 };
 X.warrantySource31=async()=>{const f=await read('maint/warranty31.json');sheet('<h2>Warranty source and period dates</h2>'+['month','quarter','year'].map(p=>'<p><b>'+p+'</b> '+esc(f.periods?.[p]?.sourceUpdatedAt||f.periods?.[p]?.reason||'Not published')+'</p>').join('')+'<p>Existing scorecard callback CSV exports; excluded installs are omitted. Material cost is not assigned to individual technicians.</p>');return {result31:{status:'done',message:'Opened the actual warranty source and period dates.'}};};
 document.addEventListener('change',event=>{const t=event.target;if(!t.matches('[data-warranty-column31]'))return;(filters[t.dataset.warrantyColumn31]||={})[t.dataset.field]=t.value;store.set('warrantyColumns31',filters);render();});
 const previous=render;render=async function(...args){configure();await previous(...args);configure();paintNav();if(!['sales','marketing'].includes(cur.tab))for(const shell of [...view.querySelectorAll('[data-drawer18$="-leads"]')].reverse())shell.replaceWith(...shell.querySelector('.drawer-main18').childNodes);};
 function warrantyCard(r,original,feed){const doc=new DOMParser().parseFromString(original||'','text/html'),actions=doc.querySelector('.acts')?.outerHTML||'<div class="acts"><button class="btn" data-x="callbackLink27" data-id="'+esc(r.id)+'">Link original job</button>'+['ask','dismiss','snooze'].map(a=>'<button class="btn" data-x="callbackAction27" data-id="'+esc(r.id)+'" data-action="'+a+'">'+({ask:'Ask Claude',dismiss:'Dismiss',snooze:'Snooze'}[a])+'</button>').join('')+source1204('https://live.buildops.com/job/view/'+encodeURIComponent(r.number),'Open in BuildOps')+'</div>';return '<article class="card" data-callback27="'+esc(r.id)+'"><h3>#'+esc(r.number)+' '+esc(r.jobName)+'</h3>'+CCUI.bubbles([{text:r.status,tone:/closed|complete/i.test(r.status)?'good':'plain'},{text:r.originalNumber?'Original job '+r.originalNumber:'No original job found',tone:'plain'},...['month','quarter','year'].flatMap(p=>{
    const item=r.periods?.[p],missing=feed.periods?.[p]?.available?'No work recorded':'Unavailable';
    return [{text:'Cost · '+p+' '+(Number.isFinite(item?.cost)?money(item.cost,2):missing),tone:'plain'},{text:'Hours · '+p+' '+(item?.hours??missing),tone:'plain'}];
  })],true)+'<p>'+warrantyNotes(r.issue)+'</p>'+(r.visits?.length?'<details><summary>What happened on each visit ('+r.visits.length+')</summary>'+r.visits.map(v=>'<p><b>'+esc(visitStamp21(v.date)||'Visit date not supplied')+' '+esc(v.technician||'')+'</b><br>'+warrantyNotes(v.text)+'</p>').join('')+'</details>':'<small>No technician visit notes published for this call.</small>')+actions+'</article>';}
 window.CCService31={old,section,freshness,noLeads,dayCalendar,read,configure,column,warrantyCard,warrantySummary};configure();
})();
