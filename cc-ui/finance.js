'use strict';

(() => {
  const { StatTile, Stats, Grid, ItemCard, DataTable, FixIt } = CCUI;
  const usd = value => Number.isFinite(value) ? money(value, 2) : 'Unavailable';
  const day = value => String(value || '').slice(0, 10);
  const period = value => /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value || '');
  const monthLabel = value => new Intl.DateTimeFormat('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(value + '-01T12:00:00Z'));
  const fold = (label, body, open = false) =>
    '<details class="section31"' + (open ? ' open' : '') + '><summary>' + esc(label) + '</summary>' + body + '</details>';
  const textCell = value => esc(String(value ?? ''));
  const total = values => values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100;
  const completeTotal = values => values.length && values.every(Number.isFinite) ? total(values) : null;
  const parse = html => new DOMParser().parseFromString(html, 'text/html').body;

  const previousRoutes = subsOf;
  const previousHome = home18;
  subsOf = function (area) {
    const rows = previousRoutes(area);
    if (area !== 'finance') return rows;
    const withScore = CCProfiles.allowedTab(area, 'score') && !rows.some(([key]) => key === 'score')
      ? [...rows.slice(0, CCProfiles.owner() ? 1 : 0), ['score', 'Scorecard'], ...rows.slice(CCProfiles.owner() ? 1 : 0)]
      : rows;
    return [...withScore.filter(([k])=>k==='score'),...withScore.filter(([k])=>k!=='score')].map(([key,label])=>[key,key==='pl'?'P&L':key==='plan'?'2027 Plan':label]);
  };
  home18 = function (area, key) {
    if (area === 'finance' && key === 'score') return [area, key];
    return previousHome(area, key);
  };
  CCHomes18.resolve = home18;

  // Payment Mix used to carry a second Scorecard. Preserve its native controls.
  const previousPaymix = V.finance_paymix;
  V.finance_paymix = async () => {
    const root = parse(await previousPaymix());
    for (const child of root.children) {
      if (child.matches('section') && child.firstElementChild?.textContent.trim() === 'Scorecard') child.remove();
    }
    return root.innerHTML;
  };


  // Owner-only. Keep signed download links, evidence and scores out of board caches.
  const privateOwner=()=>CCProfiles.owner()&&CCProfiles.email===CCOwner22.tom&&CCOwner22.boardIdentity()===CCOwner22.tom;
  const grade=n=>n>=90?'neon':n>=80?'green':n>=70?'amber':'red';
  const pct=n=>Math.round(n*10)/10+'%';
  const mean=nums=>nums.reduce((a,b)=>a+b,0)/nums.length;
  X.retryPrivateDrive=()=>render();
  const driveIssue=e=>privateOwner()?'<p role="alert">'+esc(e.message||String(e))+' <button class="btn" data-x="retryPrivateDrive">Retry</button></p>':'';
  async function managers(){
    if(!privateOwner())return null;
    const epoch=CCProfiles.epoch;
    const item=await g('/me/drive/root:/Omni%20Board%20Private/manager-kpis.json?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!item?.['@microsoft.graph.downloadUrl'])throw Error('Graph did not return a download link for Manager KPIs.');
    const url=new URL(item['@microsoft.graph.downloadUrl']);
    if(url.protocol!=='https:'||!url.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected drive');
    const response=await fetch(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('OneDrive download failed (HTTP '+response.status+')');
    const data=await response.json();
    CCProfiles.stable(epoch);
    return privateOwner()&&Array.isArray(data?.people)?data:null;
  }
  function marker(m){
    const tone={neon:'good',green:'good',amber:'amber',red:'bad'}[grade(m.score)];
    return '<details class="manager-marker" data-grade="'+grade(m.score)+'"><summary>'+
      CCUI.bubbles([{text:m.title+' '+m.n+' of '+m.d+', '+pct(m.score),tone}])+'</summary>'+
      CCUI.bubbles([
        ...m.rows.map(r=>({tone:r.ok===false?'bad':r.ok?'good':'info',text:r.label+' · '+(r.ok===false?'Missed · ':r.ok?'Met · ':'')+r.detail})),
        ...(m.before||[]).map(x=>({text:'Day before · '+x,tone:'bad'})),
        {text:m.average!=null?m.average.toFixed(1)+' business days ahead · '+m.measured+' of '+m.d+' timed':''}
      ])+'</details>';


  }
  function personCard(p,data){
    const hist=data.history.filter(x=>Number.isFinite(x.scores[p.key]));
    const points=hist.map((x,i)=>[4+192*i/Math.max(1,hist.length-1),44-x.scores[p.key]*0.4]);
    const trend=points.length?'<svg role="img" aria-label="Closed weeks" viewBox="0 0 200 48"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+points.join(' ')+'"/>'+points.map(([x,y],i)=>'<circle fill="currentColor" cx="'+x+'" cy="'+y+'" r="3"><title>'+esc(hist[i].end)+' · '+pct(hist[i].scores[p.key])+'</title></circle>').join('')+'</svg>':'';
    const checked=p.markers.filter(m=>m.d>0);
    const score=checked.length?mean(checked.map(m=>m.score)):null;
    return '<article class="card manager-person"><h3>'+esc(p.name)+' <small>'+esc(p.role)+'</small> '+
      (score==null?'':'<span class="manager-score" data-grade="'+grade(score)+'">'+pct(score)+'</span>')+'</h3>'+
      CCUI.bubbles([{text:'Week · '+checked.length+' of '+(checked.length+p.pending.length)+' checked'}])+
      checked.map(marker).join('')+CCUI.bubbles([...p.markers.filter(m=>!m.d).map(m=>m.title),...p.pending].map(text=>({text:text+' · '+(p.noneDue?.includes(text)||p.markers.some(m=>m.title===text&&!m.d)?'None due this week':'Still to come'),tone:'plain'})))+
      CCUI.bubbles([{text:'Running average · '+(hist.length?pct(mean(hist.map(x=>x.scores[p.key])))+' · ':'')+hist.length+' of '+data.history.length+' closed weeks'}])+trend+'</article>';
  }
  function timingTile(title,values,detail){
    if(!values?.length)return '';
    const periods=['This month','Last month'];
    function summarize(list){
      return periods.map((label,i)=>{
        const nums=list.filter(x=>x.period===i).map(x=>x.days).sort((a,b)=>a-b);
        const n=nums.length;
        if(!n)return CCUI.bubbles([{text:label+' · No verified sends'}]);
        return CCUI.bubbles([{text:label+' · '+mean(nums).toFixed(1)+' days average · '+mean([nums[Math.floor((n-1)/2)],nums[Math.floor(n/2)]]).toFixed(1)+' median · '+n+' of '+list.length+''}]);
      }).join('');
    }
    return '<article class="card"><h3>'+esc(title)+'</h3>'+summarize(values)+(detail?[...new Set(values.map(v=>v.owner))].map(owner=>{
      const rows=values.filter(x=>x.owner===owner);
      return fold(owner,summarize(rows)+CCUI.bubbles(rows.map(x=>({text:x.label+' · '+x.source+' · '+x.start+' to '+x.sent+' · '+x.days.toFixed(1)+' days'}))));
    }).join(''):'')+'</article>';
  }
  CCUI.salesTiming=async key=>{
    if(!privateOwner())return '';
    let data;try{data=await managers();}catch(e){return driveIssue(e);}
    return timingTile(key==='construction'?'Time to propose':'Time to quote',data?.timing?.[key],false);
  };
  X.managerCutoff=async d=>{
    if(!privateOwner()||!/^[\w-]+$/.test(d.job))return;
    const input=document.getElementById('cutoff-'+d.job);
    if(!input?.value||!input.reportValidity())return;
    const status=input.parentNode.querySelector('output');
    try{
      await g('/me/drive/root:/Omni%20Board%20Private/cutoff-'+d.job+'-'+input.value.slice(0,7)+'.json:/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({job:d.job,date:input.value,source:'Owner entry'})});
      status.textContent='Saved for the next refresh';
    }catch{status.textContent='Could not save. Try again.';}
  };
  V.bonus_managers=async()=>{
    if(!privateOwner())return '';
    let data;try{data=await managers();}catch(e){return driveIssue(e);}
    if(!data)return '<p>Waiting for private Manager KPIs.</p>';
    return '<section class="manager-kpis"><h2>Team score</h2><p>'+esc(day(data.start)+' to '+day(data.end))+' · Wednesday 10:30 AM Pacific · Data as of '+esc(day(data.updated))+'</p>'+
      '<div class="manager-grid">'+data.people.map(p=>personCard(p,data)).join('')+'</div>'+
      fold("How we're scored",'<p>Each checked marker has equal weight. Only complete, closed weeks affect the running average.</p>'+data.rules.map(x=>'<p>'+esc(x)+'</p>').join(''))+
      timingTile('Time to propose',data.timing.construction,true)+timingTile('Time to quote',data.timing.service,true)+
      (data.bids?.length?fold('Bids out on time',CCUI.bubbles(data.bids.map(x=>({text:x.label+' · '+x.detail,tone:x.ok===false?'bad':x.ok?'good':'info'})))):'')+
      (data.excluded?.length?fold('Over 90% billed - excluded',CCUI.bubbles(data.excluded.map(x=>({text:x.label+' / '+x.detail})))):'')+
      (data.cutoffs?.length?fold('Progress billing',data.cutoffs.map(x=>'<p>'+esc(x.job+' · '+x.name+' · ')+(x.date?esc(x.date+' · '+x.source):'<label>Cutoff needed <input type="date" id="cutoff-'+esc(x.job)+'"></label> <button class="btn" data-x="managerCutoff" data-job="'+esc(x.job)+'">Save</button><output></output>')+'</p>').join('')):'')+'</section>';
  };
  const paySum=values=>values.reduce((a,b)=>a+b,0);
  const fmtPay=v=>Number.isSafeInteger(v)?usd(v/100):'—';
  const payDate=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC'});
  const notReady='<p role="alert">Payroll totals need reconciliation. Amounts are hidden.</p>';
  async function payoutRows(type,pay){
    const source=await ownerData(type+'-rows-2026.json');
    if(source?.unknown?.length)throw Error('Tom, please check the December bonus period before using these totals.');
    if(!source?.accepted||!source.rows?.length||!pay||!source.updated||source.updated>todayYMD())return null;
    const slips=pay.raw.filter(s=>s.type===type.toUpperCase());
    if(type==='bonus'&&slips.some(s=>s.pay_date.slice(5,7)==='12'&&(s.period_begin!==s.pay_date.slice(0,4)+'-01-01'||s.period_end!==s.pay_date.slice(0,4)+'-12-31')))
      throw Error('Tom, please check the December bonus period before using these totals.');
    if(slips.length!==Object.keys(source.ids).length||slips.some(s=>JSON.stringify(source.ids[s.id])!==JSON.stringify([s.employee,s.pay_date,Math.round(s.gross*100),s.period_begin,s.period_end])))return null;
    if(source.rows.some(r=>!Number.isSafeInteger(r.total)||paySum(Object.values(r.sums))!==r.total))return null;
    const yearPaid=paySum(slips.map(s=>Math.round(s.gross*100)));
    if(type==='bonus'){
      const actual=source.rows.filter(r=>!r.estimate);
      if(paySum(actual.map(r=>r.total))!==yearPaid)return null;
      for(const row of actual){
        const byName={};
        for(const slip of slips.filter(s=>s.pay_date===row.date))byName[slip.employee]=(byName[slip.employee]||0)+Math.round(slip.gross*100);
        if(Object.keys(byName).length!==Object.keys(row.sums).length||Object.entries(byName).some(([name,value])=>row.sums[name]!==value))return null;
        if(row.christmas&&Object.entries(row.sums).some(([name,value])=>{const d=row.details[name];return !d||d[1]!==value||d[3]!==d[1]+d[2]}))return null;
      }
    }else{
      const paid=source.rows.flatMap(r=>r.slips).filter(s=>!s.source);
      if(paid.length!==slips.length||paySum(paid.map(s=>s.gross))!==yearPaid)return null;
    }
    const status=await ownerData(type+'-rebuild.json').catch(()=>null);
    source.warning=status?.reason?CCUI.bubbles([{tone:'amber',text:'Last good '+source.updated.slice(5).replace('-','/')+', rebuild failed: '+status.reason}]):'';
    return source;
  }
  function payCards(people,rows,bonus){
    const today=todayYMD(),quarter=d=>d.slice(0,4)+'Q'+Math.ceil(Number(d.slice(5,7))/3);
    return Grid(people.map(name=>{
      const paid=rows.flatMap(r=>[...r.credits,...(r.vendors||[])].filter(v=>v.name===name&&v.date<=today&&v.date.slice(0,4)===today.slice(0,4)));
      const due=rows.filter(r=>r.owed[name]).reverse();
      const balance=paySum(due.map(r=>r.owed[name])),estimate=due.some(r=>r.estimate);
      const building=paySum(rows.filter(r=>r.building).map(r=>r.sums[name]||0));
      const facts=[],qtd=paid.filter(v=>quarter(v.date)===quarter(today));
      const total=items=>paySum(items.map(s=>s.gross));
      if(bonus){
        for(const r of rows.filter(r=>r.estimate&&Object.hasOwn(r.sums,name))){
          const period=new Date(r.date+'T12:00Z');
          period.setUTCMonth(period.getUTCMonth()-2);
          facts.push({text:'Projected Q'+Math.ceil((period.getUTCMonth()+1)/3)+' '+fmtPay(r.sums[name])+', pays by '+payDate(r.date).replace('/20'+r.date.slice(2,4),'/'+r.date.slice(2,4)),tone:'info'});
        }
        if(balance)facts.push({text:'Owed '+fmtPay(balance),tone:'bad'});
      }else{
        facts.push({text:'Balance owed'+(estimate?' (est.)':'')+' '+fmtPay(balance),tone:balance?'bad':'plain'});
        for(const r of due)facts.push({text:(r.future[name]?'Pays '+payDate(r.future[name]):'Owed since '+payDate(r.end))+' '+fmtPay(r.owed[name])+(r.estimate?' est.':'')});
        if(rows.some(r=>r.vendors?.some(s=>s.name===name)))facts.push({text:'Paid by vendor payment'});
        if(rows.some(r=>r.missing?.includes(name)))facts.push({text:'No payment found'+(paid.length?' for remaining periods':''),tone:'amber'});
        facts.push({text:'Building '+fmtPay(building)+' est.'});
      }
      facts.push({text:'Paid year to date '+fmtPay(total(paid)),tone:'good'},{text:'Paid quarter to date '+fmtPay(total(qtd)),tone:'good'});
      if(bonus)for(const christmas of [false,true])facts.push({text:(christmas?'Christmas ':'Quarterly ')+fmtPay(total(paid.filter(v=>!!v.christmas===christmas))),tone:'plain'});
      return ItemCard({title:name,body:CCUI.bubbles(facts,true)});
    }).join(''));
  }
  function openPeriods(table){
    const root=parse(table);
    for(const row of [...root.querySelectorAll(':scope > .scroll38 > table > tbody > tr')]){
      const extra=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=row.children.length;extra.append(cell);row.after(extra);extra.hidden=true;
      for(const control of row.querySelectorAll(':scope > td > details')){
        const section=document.createElement('div');section.hidden=true;
        while(control.lastElementChild!==control.firstElementChild)section.prepend(control.lastElementChild);
        cell.append(section);
        const id='commission44-'+root.querySelectorAll('[data-commission44]').length;
        control.setAttribute('data-commission44',id);section.id=id;
      }
    }
    return root.innerHTML;
  }
  V.bonus_bonuses=async()=>{
    if(!privateOwner())return '';
    const epoch=CCProfiles.epoch;
    try{
      const pay=await privateCommissions(2026),source=await payoutRows('bonus',pay);
      CCProfiles.stable(epoch);
      if(!source)return notReady;
      const today=todayYMD(),rows=source.rows,people=[...new Set(rows.flatMap(r=>Object.keys(r.sums)))].sort();
      for(const r of rows){
        const settled=!r.estimate&&!r.unpaid&&r.date<=today;
        r.credits=settled?Object.entries(r.sums).map(([name,gross])=>({name,gross,date:r.date,christmas:r.christmas})):[];
        r.owed=!r.estimate&&!r.christmas&&r.unpaid===true&&r.date<today?r.sums:{};
        if(r.christmas&&paySum(Object.values(r.details).map(x=>x[1]))!==r.total)return notReady;
        if(r.estimate&&paySum(r.pools)!==r.total)return notReady;
      }
      const table=DataTable(['Bonus period','Status','Pay date','Pool total','Field','Sales','Management','Paid'],rows.map(r=>{
        const tag=r.christmas?'Christmas':'Quarterly';
        let inside;
        if(r.christmas){
          const detail=Object.entries(r.details).map(([n,values])=>[esc(n),...values.map(fmtPay)]);
          detail.push(['Total',...[0,1,2,3].map(i=>fmtPay(paySum(Object.values(r.details).map(v=>v[i]))))]);
          inside=DataTable(['Person','Take-home','Gross','Employer taxes','Company cost'],detail)+'<p>Party costs are not included.</p>';
        }else{
          inside='<p>'+esc(r.note||'')+'</p>'+(r.rounding?'<small>Rounding to the published pool: '+fmtPay(r.rounding)+'</small>':'')+DataTable(['Person','Share'],Object.entries(r.sums).map(([n,v])=>[esc(n),fmtPay(v)]))+
            '<p>Gross profit after commission − any shortfall below budget = bonus base. Field 5% + sales 3% + non-sales management 2%.</p>'+
            DataTable(['Job','Name','Completed','Gross profit','Budgeted gross profit','Bonus base','10% in pool'],r.jobs.map(j=>[esc(j.key)+(j.carried?' · Carried in':''),esc(j.name),esc(j.date||'—'),...[j.gp,j.budget,j.base,j.pool].map(fmtPay)]))+
            (r.left?'<details><summary>Jobs left out</summary>'+DataTable(['Job','Name','Reason'],r.left.map(j=>[esc(j.key),esc(j.name),esc(j.reason)]))+'</details><details><summary>April 1 – May 4 completions</summary>'+DataTable(['Job','Completed','On May 15 report'],r.gap.map(j=>[esc(j.key),esc(j.date),j.listed?'Yes':'No']))+'</details>':'');
        }
        return ['<details><summary><b>'+esc(r.label)+'</b> <span class="pill">'+tag+'</span></summary><div>'+inside+'</div></details>',r.estimate?'Estimate':r.date>today?'Scheduled':'Paid',(r.estimate?'Due by ':'')+payDate(r.date),...(r.christmas?Array(4).fill('—'):[paySum(r.pools),...r.pools].map(fmtPay)),r.credits.length?fmtPay(r.total):'—'];
      }));
      return '<section class="commissions44">'+source.warning+payCards(people,rows,true)+openPeriods(table)+'</section>';
    }catch(error){return driveIssue(error)}
  };
  async function privateCommissions(year){
    if(!CCProfiles.owner()||CCProfiles.email!==CCOwner22.tom||CCOwner22.boardIdentity()!==CCOwner22.tom)return null;
    const epoch=CCProfiles.epoch;
    // The browser must not forward a Graph bearer to a redirected content URL.
    const item=await g('/me/drive/root:/Omni%20Board%20Private/payroll-'+year+'.json?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!item?.['@microsoft.graph.downloadUrl'])throw Error('Graph did not return a download link for payroll.');
    const download=new URL(item['@microsoft.graph.downloadUrl']);
    if(download.protocol!=='https:'||!download.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected private drive');
    const response=await fetch(download.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('OneDrive download failed (HTTP '+response.status+')');
    const data=await response.json();
    CCProfiles.stable(epoch);
    if(!Array.isArray(data?.payslips)||!data.meta?.pulled||data.meta.expected!=null&&Number(data.meta.expected)!==data.payslips.length)throw Error('Incomplete payroll');
    const ids=new Set();
    const slips=data.payslips.filter(x=>x.type==='COMMISSION').map(x=>{
      if(!x.id||ids.has(x.id)||!Number.isFinite(x.gross)||!x.employee||!x.pay_date)throw Error('Invalid commission record');
      ids.add(x.id);
      return {payee:x.employee,paid:x.gross,paidDate:x.pay_date,period:x.period_begin+' to '+x.period_end};
    });
    return {slips,raw:data.payslips,asOf:data.meta.pulled};
  }
  V.bonus_commissions = async () => {
    if (!CCProfiles.owner()) throw Error('Commissions is restricted to the owner board.');
    if(!privateOwner())return '';
    const epoch=CCProfiles.epoch;
    try{
      const [source,pay,old]=await Promise.all([ownerData('commissions-2026.json'),privateCommissions(2026),boardRead18('bonus/commissions34.json').catch(()=>null)]);
      CCProfiles.stable(epoch);
      if(!source?.accepted||!source.checks?.every(Boolean))return '<p role="alert">Commission rebuild awaiting reconciliation. Later months are hidden.</p>';
      const data=await payoutRows('commission',pay);
      CCProfiles.stable(epoch);
      if(!data||source.asOf!==data.asOf)return notReady;
      const people=data.people,fmt=fmtPay,sum=paySum,today=todayYMD();
      const short=d=>d.slice(5).replace('-','/'),label=r=>short(r.start)+'-'+short(r.end)+(r.building?' · Building':'');
      const rows=data.rows,owed={};
      for(const r of rows){
        r.credits=r.slips.filter(v=>v.date<=today);
        r.paid=sum([...r.credits,...r.vendors.filter(s=>s.date<=today)].map(s=>s.gross));
        r.future={};r.owed={};r.missing=[];r.estimate=!r.reported;
        for(const n of people){
          const checks=r.slips.filter(s=>s.name===n),future=checks.filter(s=>s.date>today).sort((a,b)=>a.date.localeCompare(b.date));
          if(future.length)r.future[n]=future[0].date;
          const missing=data.external.includes(n)&&!r.vendors.some(s=>s.name===n);
          if(!r.building&&missing&&(r.sums[n]||!rows.some(p=>p.vendors.some(v=>v.name===n))))r.missing.push(n);
          const unpaid=!r.building&&(missing||(!r.slips.length&&!data.external.includes(n)));
          r.owed[n]=unpaid?Math.max(0,r.sums[n]||0):sum(future.map(s=>s.gross));
          owed[n]=(owed[n]||0)+r.owed[n];
        }
        r.balance=sum(Object.values(r.owed));
        r.state=r.building?'Building':r.balance?(r.paid?'Part paid':'Not paid'):'Paid';
        r.dates=[...new Set([...r.slips,...r.vendors].map(s=>(s.date>today?'Pays ':'')+short(s.date)))].join(', ');
        r.delta=r.slips.length?sum(r.slips.map(s=>s.gross))-r.total:0;
      }
      if(sum(Object.values(owed))!==sum(rows.filter(r=>!r.building).map(r=>r.balance)))return notReady;
      const headerName=n=>people.filter(x=>x.split(' ')[0]===n.split(' ')[0]).length===1?n.split(' ')[0]:n;
      const bubble=t=>CCUI.bubbles([{text:t,tone:'bad'}]);
      const jobTable=jobs=>{
        const headers=['Job','Name','Type','Amount sold','Received before tax','Base after cap',...['Seller','Finder','Manager'].flatMap(t=>[t,t+' rate',t+' earned']),'Total'];
        const body=jobs.map(j=>{
          const facts=(j.payments||[]).map(p=>'<li>'+esc('Invoice '+p.invoice+(p.issued?' issued '+String(p.issued).slice(0,10):'')+' / paid '+p.date)+' · '+fmt(p.gross)+' less '+fmt(p.tax)+' = '+fmt(p.tax==null?null:p.gross-p.tax)+'</li>').join('');
          const math='<details><summary>Math</summary><ul>'+facts+'</ul>'+j.roles.map(r=>'<div>'+esc(r.person||'Held')+' · '+fmt(j.base)+' · '+esc(r.rate)+'% = '+fmt(r.earned)+'</div>').join('')+'</details>';
          return [esc(j.job)+math+(j.flags||[]).map(bubble).join(''),esc(j.name),esc(j.kind),fmt(j.sold),fmt(j.received),fmt(j.base),...j.roles.flatMap(r=>[esc(r.person||(r.earned?'Held':'-')),esc(r.rate)+'%',fmt(r.earned)]),fmt(j.total)];
        });
        body.push(['Total','','','',fmt(sum(jobs.map(j=>j.received))),fmt(sum(jobs.map(j=>j.base))),...[0,1,2].flatMap(i=>['','',fmt(sum(jobs.map(j=>j.roles[i].earned)))]),fmt(sum(jobs.map(j=>j.total)))]);
        return '<div class="job44">'+DataTable(headers,body)+'</div>';
      };
      const cards=payCards(people,rows,false);
      const table=DataTable(['Period','Status',...people.map(headerName),'Total','Paid','Owed','Pay dates'],rows.map((r,i)=>{
        const problems=r.jobs.filter(j=>!r.reported&&j.total>0&&j.flags.length);
        const note=r.vendors.map(s=>'<small>'+esc(s.name)+' · Vendor payment '+payDate(s.date)+' · '+fmt(s.gross)+'</small>').join('')+(r.delta?'<small>Payroll less Joyce’s report (vendor payments separate): '+fmt(r.delta)+'</small>':'')+
          (r.missing.filter(n=>r.sums[n]).map(n=>'<small>'+esc(n)+' · No payment found</small>').join(''));
        const details='<details><summary><b>'+esc(label(r))+'</b></summary><div>'+note+jobTable(r.jobs)+
          (r.estimate?'<p>Planned split</p>'+Object.entries(r.payouts).map(([name,list])=>'<div>'+esc(name)+' · '+list.map(fmt).join(' / ')+'</div>').join(''):'')+'</div></details>';
        const fix=problems.length?'<details><summary>'+bubble('Fix in BuildOps · '+problems.length)+'</summary>'+problems.map(j=>'<p>'+esc(j.job+' '+j.name+' · '+j.flags.join(', '))+' · '+fmt(j.held)+' held</p>').join('')+'</details>':'';
        return [details,(r.reported?'Joyce · '+r.state:r.building?'Building':'Estimate')+fix,...people.map(n=>fmt(r.sums[n]||0)),fmt(r.total),fmt(r.paid),fmt(r.balance)+(r.estimate&&r.balance?" est.":""),esc(r.dates||'-')];
      }));
      return '<section class="commissions44">'+data.warning+'<p>Balance owed '+fmt(sum(Object.values(owed)))+' (incl. est.) · Building '+fmt(sum(rows.filter(r=>r.building).map(r=>r.total)))+' est.</p>'+cards+openPeriods(table)+
        (old?.jobPaidSnapshots?.length?'<details><summary>Job balances as of '+esc(day(old.asOf))+'</summary>'+DataTable(['Job','Paid','Owed'],old.jobPaidSnapshots.map(j=>[esc(j.job),usd(j.paid),usd(j.owed)]))+'</details>':'')+
        (source.excluded?.length?'<details><summary>Old invoices, not counted</summary>'+source.excluded.map(x=>'<p>'+esc(x.invoice+' / '+x.qbo+' / '+x.reason)+'</p>').join('')+'</details>':'')+
        '<small title="Gross commissions paid this quarter">'+pay.slips.length+' commission payslips through '+esc(pay.asOf)+'</small></section>';
    }catch(error){return driveIssue(error)}
  };
  document.addEventListener('toggle',event=>{
    const el=event.target;if(!el.dataset?.commission44)return;
    const section=document.getElementById(el.dataset.commission44);if(!section)return;
    section.hidden=!el.open;
    const tr=section.closest('tr');tr.hidden=![...tr.cells[0].children].some(n=>!n.hidden);
  },true);

  function chart(title, values) {
    const available = values.filter(([, amount]) => Number.isFinite(amount));
    if (!available.length) return '';
    const scale = Math.max(...available.map(([, value]) => Math.abs(value)), 1);
    return ItemCard({ title, body: DataTable(['Department', 'Amount', 'Relative size'], available.map(([name, amount]) => [
      textCell(name), usd(amount), '<meter min="0" max="100" value="' + Math.abs(amount) / scale * 100 +
        '" aria-label="' + esc(name) + '"></meter>'
    ])) });
  }

  V.finance_pl = async () => {
    if (!CCProfiles.owner()) throw Error('P&L is restricted to the owner board.');
    const report = await L.pl();
    const periods = report?.periods;
    if (!periods) return ItemCard({ title: 'Department P&L unavailable' });
    const rowsOf = key => periods[key]?.rows || [];
    const cols = rows => {
      const names = [...new Set(rows.flatMap(row => Object.keys(row.amounts || {})))].filter(k=>!/\(deleted\)/i.test(k)||rows.some(r=>Number(r.amounts?.[k])));
      const depts = names.filter(name => !/^(?:total|unspecified|not specified)$/i.test(name));
      return [...depts, names.find(name => /^(?:unspecified|not specified)$/i.test(name)) || 'Unspecified',
        names.find(name => /^total$/i.test(name)) || 'Total'];
    };
    const company = row => Object.entries(row?.amounts || {}).find(([key]) => /^total$/i.test(key))?.[1];
    const lineName = row => [row.code, row.name].filter(Boolean).join(' ');
    const rowKey = row => JSON.stringify([row.section, row.code || row.name]);
    const issue = row => Boolean(row && /^(?:income|revenue|cost of goods sold|expenses)$/i.test(row.section) &&
      Object.values(row.amounts || {}).some(amount => Number.isFinite(amount) && amount < 0));
    const mark = row => issue(row) ? ' <strong>Negative balance</strong>' : '';
    const sections = (rows, render) => [...new Set(rows.map(row => row.section))].map(section =>
      '<h3>' + textCell(section) + '</h3>' + render(rows.filter(row => row.section === section))).join('');
    const mtd = rowsOf('mtd');
    const lm = rowsOf('lm');
    const ytd = rowsOf('ytd');
    const periodView = (key, label, open) => {
      const rows = rowsOf(key);
      const columns = cols(rows);
      const departments = columns.slice(0, -2);
      const sum = (section, col) => {
        const amounts = rows.filter(row => row.section === section).map(row => row.amounts?.[col]).filter(Number.isFinite);
        return amounts.length ? total(amounts) : null;
      };
      const revenue = departments.map(name => [name, sum('Income', name)]);
      const gross = revenue.map(([name, income]) => [name, income === null ? null :
        income - (sum('Cost of Goods Sold', name) ?? 0)]);
      const header = ['Account', ...columns.slice(0, -2), 'Unspecified', 'Total'];
      const range = periods[key]?.dateRange;
      return fold(label + (range ? ' · ' + range : ''), '<p>QuickBooks recognized revenue &middot; '+esc(range||'selected reporting period')+'</p>'+Grid(chart('Department revenue', revenue) +
        chart('Department gross profit', gross)) + (rows.length
        ? sections(rows, group => DataTable(header, group.map(row => [
          textCell(lineName(row)), ...columns.map(col => usd(row.amounts?.[col])+(row.amounts?.[col]<0?' <strong>Negative balance</strong>':''))
        ]))) : '<p>No activity published for this period.</p>'), open);
    };

    const indexes = [mtd, lm, ytd].map(rows => new Map(rows.map(row => [rowKey(row), row])));
    const union = [...new Map([...ytd, ...lm, ...mtd].map(row => [rowKey(row), row])).values()];
    const comparison = sections(union, group => DataTable(['Account', 'This month', 'Last month', 'YTD'], group.map(row => {
      const values = indexes.map(index => index.get(rowKey(row)));
      return [textCell(lineName(row)),
        ...values.map(value => usd(company(value))+(company(value)<0?' <strong>Negative balance</strong>':''))];
    })));

    const income = rows=>completeTotal(rows.filter(row=>row.section==='Income').map(company));
    const totals39=Stats([[mtd,'This month'],[lm,'Last month'],[ytd,'Year to date']].map(([rows,label])=>StatTile(usd(income(rows)),label+' revenue')).join(''));
    return totals39+'<h2>Profit &amp; loss</h2>' + periodView('mtd', 'Month to date', false) +
      periodView('ytd', 'Year to date', true) + periodView('lm', 'Last month', false) +
      fold('Every account · This month, last month and YTD', comparison);
  };

  // Keep legacy data retrieval and event delegates while replacing the outer finance frames.
  function financeFrames(root) {
    for (const node of root.querySelectorAll('[style]')) node.removeAttribute('style');
    for (const node of root.querySelectorAll('.report1204,.report-asof1204,.source-age24')) {
      if (!node.querySelector('button,a,input,select')) node.remove();
    }
    const tiles = [];
    for (const group of root.querySelectorAll('.kpis')) {
      if (group.closest('details')) continue;
      for (const tile of group.children) {
        const value = tile.querySelector('.v')?.textContent.trim();
        const label = tile.querySelector('.l')?.textContent.trim();
        if (value && label) tiles.push(StatTile(value, label));
      }
      group.remove();
    }
    for (const table of root.querySelectorAll('table:not(.aging-mini)')) {
      const heads = [...table.querySelectorAll('thead tr')];
      if (heads.length !== 1 || table.querySelector('[rowspan],[colspan],th[data-x]:not([data-x="sort6"])')) continue;
      const sort = [];
      const headers = [...heads[0].cells].map((cell, index) => {
        if (cell.dataset.x === 'sort6') sort.push({index, id: cell.dataset.id, key: cell.dataset.k});
        return cell.textContent.trim();
      });
      const rows = [...table.tBodies].flatMap(body => [...body.rows]).map(row => [...row.cells].map(cell => cell.innerHTML));
      const updated = parse(DataTable(headers, rows));
      const newTable = updated.querySelector('table');
      if (!newTable) continue;
      for (const {index, id, key} of sort) {
        const cell = newTable.tHead?.rows[0]?.cells[index];
        if (!cell) continue;
        const control = document.createElement('button');
        control.type = 'button';
        Object.assign(control.dataset, {x:'sort6', id, k:key});
        control.textContent = cell.textContent;
        cell.replaceChildren(control);
      }
      const wrapper = table.parentElement;
      const host = wrapper?.matches('.review-scroll31,.tblwrap6,.table-scroll,.table-wrap') &&
        wrapper.children.length === 1 ? wrapper : table;
      host.replaceWith(...updated.children);
    }
    for (const node of [...root.querySelectorAll('div.card,article.card')].reverse()) {
      if (node.querySelector('.card') || node.closest('[data-ccv]')) continue;
      const heading = node.querySelector(':scope > h3,:scope > .t,:scope > .row > .t');
      if (!heading) continue;
      const title = heading.textContent.trim();
      const tone = node.matches('.bad,[data-tone35="red"]') ? 'red' : node.matches('.flag,.warn') ? 'amber' : '';
      heading.remove();
      const actions = node.querySelector(':scope > .acts');
      const actionHtml = actions?.innerHTML;
      actions?.remove();
      node.replaceWith(...parse(ItemCard({ title, tone, body:node.innerHTML, actions:actionHtml })).children);
    }
    return tiles.join('');
  }

  const previousAR = V.finance_ar;
  V.finance_ar = async () => {
    const root = parse(await previousAR());
    const tiles = financeFrames(root);
    const invoiceParts = [...root.children].filter(node => node.matches('section,details') &&
      /^(?:Open invoice detail|Latest published Aging Detail email)$/.test(node.firstElementChild?.textContent.trim() || ''));
    for (const invoice of invoiceParts) invoice.remove();
    for (const vendor of root.querySelectorAll('h2')) {
      if (!/^By vendor/i.test(vendor.textContent.trim())) continue;
      const vendorCards = [];
      while (vendor.nextElementSibling?.matches('.item38')) {
        vendorCards.push(vendor.nextElementSibling.outerHTML);
        vendor.nextElementSibling.remove();
      }
      if (vendorCards.length) vendor.after(...parse(Grid(vendorCards.join(''))).children);
      const handled = vendor.parentElement.querySelector(':scope > details.handled');
      if (handled) {
        const cards = [...handled.querySelectorAll(':scope > .item38')];
        if (cards.length) {
          handled.append(...parse(Grid(cards.map(card => card.outerHTML).join(''))).children);
          cards.forEach(card => card.remove());
        }
      }
    }
    const invoices = invoiceParts.map(node => {
      const label = node.firstElementChild.textContent.trim();
      node.firstElementChild.remove();
      return fold(label, node.innerHTML);
    }).join('');
    return await summaries() + (tiles ? Stats(tiles) : '') + root.innerHTML + invoices;
  };

  const previousCash = V.finance_cash;
  const pacific43=value=>value?new Date(value).toLocaleString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'short',timeStyle:'short'}):'unknown';
  const oldAP=ymd=>{
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
    let count=0;
    for(let t=Date.parse(ymd)+864e5;t<=Date.parse(today)&&count<3;t+=864e5)if(![0,6].includes(new Date(t).getUTCDay()))count++;
    return count>2;
  };
  async function ownerData(file){
    if(!privateOwner())return null;
    const epoch=CCProfiles.epoch;
    const meta=await g('/me/drive/root:/Omni%20Board%20Private/'+file+'?$select=id,content.downloadUrl',{cache:'no-store'});
    CCProfiles.stable(epoch);
    if(!meta?.['@microsoft.graph.downloadUrl'])throw Error('No OneDrive download link');
    const url=new URL(meta['@microsoft.graph.downloadUrl']);
    if(url.protocol!=='https:'||!url.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected private drive');
    const res=await fetch(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('OneDrive returned HTTP '+res.status);
    const result=await res.json();CCProfiles.stable(epoch);return result;
  }
  const payKeys=['payroll','commissions','bonuses'];
  const cents=n=>Number.isSafeInteger(n)?usd(n/100):'Unavailable';
  const todayPT=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
  const shift=(date,n)=>new Date(Date.parse(date)+n*864e5).toISOString().slice(0,10);
  const shortDate=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{weekday:'short',month:'numeric',day:'numeric',timeZone:'UTC'}).replace(',','');
  const validWeek=w=>w&&payKeys.every(k=>Number.isSafeInteger(w[k]?.total)&&w[k].status&&(w[k].status!=='projected'||w[k].method));
  function reconcile(raw,pay){
    if(!raw)return null;
    const cash=structuredClone(raw),notes=[];
    cash.notes=notes;
    const entries=cash.days.flatMap(d=>d.entries);
    const dates=new Set(entries.filter(x=>/direct deposit\s*\(pr\)|pr\s*941|backup pr/i.test(x.vendor)).map(x=>x.date));
    for(const date of dates){
      const week=pay?.weeks.find(w=>w.payDate===date);
      const rows=entries.filter(x=>x.date===date);
      const plugs=rows.filter(x=>/backup pr/i.test(x.vendor));
      if(week?.payroll?.status==='projected'||plugs.length&&!week){
        for(const x of rows.filter(x=>/backup pr|direct deposit\s*\(pr\)|pr\s*941|garnishment/i.test(x.vendor)))x.vendor+=' · Estimate';
        notes.push(date+' · Estimate · AP report retained');continue;
      }
      const matches=(pay?.replacesApRows||[]).map(name=>rows.filter(e=>e.vendor.trim().toLowerCase().split(' - ')[0]===name.trim().toLowerCase()));
      if(!validWeek(week)||!matches.length||matches.some(a=>a.length!==1)||new Set(matches.flat()).size!==matches.length){
        notes.push(date+' · Payroll could not be matched. AP report retained.');continue;
      }
      const prior=matches.flat(),actual=payKeys.reduce((n,k)=>n+week[k].total,0);
      const delta=prior.reduce((n,x)=>n+Math.round(x.amount*100),0)-actual;
      for(const d of cash.days){
        if(d.date>=date)d.balance=(Math.round(d.balance*100)+delta)/100;
        if(d.entries.includes(prior[0]))d.entries.push({date,vendor:'Payroll + commissions + bonuses',amount:actual/100,cells:prior.map(x=>x.cells).join(', ')});
        d.entries=d.entries.filter(e=>!prior.includes(e)).sort((a,b)=>a.date.localeCompare(b.date));
      }
      for(const key of ['cashAfterCharges','remaining'])cash[key]=(Math.round(cash[key]*100)+delta)/100;
      if(date===cash.payrollDate)cash.payroll=actual/100;
      if(date<=cash.payrollDate&&Number.isFinite(cash.payrollBalance))cash.payrollBalance=(Math.round(cash.payrollBalance*100)+delta)/100;
    }
    return cash;
  }
  function weeklyCards(pay){
    if(!pay)return '<p role="alert">Payroll file unavailable or outdated. AP report retained.</p>';
    const fields={net:'Net wages',employeeTaxes:'Employee taxes',employerTaxes:'Employer taxes',employeeRetirement:'Employee retirement',employerRetirement:'Employer retirement',garnishments:'Garnishments',total:'Total'};
    return '<div class="stats38 pay-dates">'+payKeys.map(k=>{
      const label=k[0].toUpperCase()+k.slice(1);
      const selected=view.querySelector('[data-pay46="'+k+'"] [data-offset]:not([hidden])')?.dataset.offset||'0';
      return '<section class="tile38" data-pay46="'+k+'">'+[-3,-2,-1,0,1].map(i=>{
        const date=shift(pay.currentPayDate,i*7),w=pay.weeks.find(r=>r.payDate===date),r=w?.[k];
        const button=(step,word,glyph)=>'<button class="btn" aria-label="'+word+' '+label+' week" data-step="'+step+'" '+(i+step>1||i+step< -3?'disabled':'')+'>'+glyph+'</button>';
        const nav=button(-1,'Previous','←')+'<span>'+esc(shortDate(date))+'</span>'+button(1,'Next','→');
        let detail='<b>'+label+'</b><p>Week unavailable</p>';
        if(validWeek(w)){
          const status=r.status==='projected'?'Projected · '+r.method:!r.total?'None this week':date<todayPT()?'Paid':'Scheduled';
          const excluded=Object.entries(r.notIncluded||{}).map(([key,value])=>key.replace(/[A-Z]/g,x=>' '+x.toLowerCase())+' '+cents(value)).join(' · ');
          detail='<details><summary>'+label+'<strong>'+(r.total?cents(r.total):money(0,0))+'</strong>'+esc(status)+'</summary>'+
            '<p>Pay period '+esc(w.periodBegin)+' – '+esc(w.periodEnd)+'</p><p>Payslips '+esc(String(r.payslips??'—'))+'</p>'+
            Object.entries(fields).map(([key,title])=>'<p>'+title+' '+(r[key]==null?'—':cents(r[key]))+'</p>').join('')+
            (excluded?'<small class="muted">Not included · '+esc(excluded)+'</small>':'')+'</details>';
        }
        return '<div data-offset="'+i+'" '+(String(i)===selected?'':'hidden')+'><div class="pay-nav">'+nav+'</div>'+detail+'</div>';
      }).join('')+'</section>';
    }).join('')+'</div>';
  }
  function movePay(e){
    const card=e.target.closest?.('[data-pay46]');if(!card)return;
    const step=e.type==='click'?Number(e.target.closest('[data-step]')?.dataset.step):({ArrowLeft:-1,ArrowRight:1})[e.key];
    if(!step)return;
    e.preventDefault();
    const current=card.querySelector('[data-offset]:not([hidden])'),next=card.querySelector('[data-offset="'+(+current.dataset.offset+step)+'"]');
    if(!next)return;
    current.hidden=true;next.hidden=false;
    (next.querySelector('[data-step="'+step+'"]:enabled')||next.querySelector('button:enabled')).focus({preventScroll:true});
  }
  document.addEventListener('click',movePay);
  document.addEventListener('keydown',movePay);
  const lastGood=new Map();
  async function summaryFile(name){
    const epoch=CCProfiles.epoch;
    try{
      const data=await ownerData(name);
      if(data){lastGood.set(name,{epoch,data});return data;}
    }catch(e){
      CCProfiles.stable(epoch);
      const last=lastGood.get(name);
      if(last?.epoch===epoch)return {...last.data,failed:true};
    }
  }
  function billingSummary(b,today){
    const month=today.slice(0,7),year=today.slice(0,4),index=Number(month.slice(-2));
    const prior=shift(month+'-01',-1).slice(0,7);
    const newest=rows=>rows.slice().sort((a,b)=>b.date.localeCompare(a.date));
    const sum=(rows,k='amount')=>rows.reduce((n,r)=>n+r[k],0);
    const invoices=b.invoices.filter(r=>!/test/i.test(r.number)),thisMonth=newest(invoices.filter(r=>r.date.startsWith(month)));
    const sent=thisMonth.filter(r=>r.date<=today),ahead=thisMonth.filter(r=>r.date>today);
    const drafts=newest(b.drafts.filter(r=>r.date.startsWith(month))),older=b.drafts.filter(r=>r.status==='draft'&&r.date.slice(0,7)<month);
    const billed=sum(thisMonth)+sum(drafts),due=sum(thisMonth,'balance'),paid=sum(thisMonth)-due;
    const previous=sum(invoices.filter(r=>r.date.startsWith(prior)&&r.date.slice(8)<=today.slice(8)));
    const months=Array.from({length:12},(_,i)=>{
      const key=year+'-'+String(i+1).padStart(2,'0');
      return {key,amount:sum(invoices.filter(r=>r.date.startsWith(key)))+(month===key?sum(drafts):0)};
    });
    const average=index>1?Math.round(sum(months.slice(0,index-1))/(index-1)):null;
    return {sent,ahead,drafts,older,billed,due,paid,previous,average,months,ytd:sum(months.slice(0,index)),sum};
  }
  function creditSummary(d){
    if(!d?.cards?.length)return {title:'Unavailable',body:'Card source unavailable'};
    let total=0,estimate=false;
    const list=d.cards.map(r=>{
      const has=Number.isSafeInteger(r.estimate);
      total+=has?r.estimate:Math.max(0,r.book);estimate||=has||r.book<0;
      return '<h3>'+esc(r.name)+'</h3><p>QuickBooks '+cents(r.book)+(r.book<0?' · QuickBooks is missing charges':'')+'</p>'+
        (has?'<p>Statement '+cents(r.statement)+' · '+esc(r.closed)+' · Due '+esc(r.due)+' · '+(r.paid?'Paid '+esc(r.paid):'Payment unconfirmed')+'</p>'+
        '<p>Estimate '+cents(r.estimate)+' = statement − payments and credits '+cents(r.payments)+' + charges '+cents(r.charges)+'</p>'+
        '<p>QuickBooks plus alerts for one card only. Declines excluded.'+(r.repeats?' '+r.repeats+' possible repeat(s) counted once.':'')+'</p>':
        '<p>No statement found. Due date, payment and estimate unavailable. QuickBooks only.</p>');
    }).join('');
    return {title:(estimate?'Est. ':'')+cents(total),body:list+DataTable(['AP row','Date','Amount','Status'],d.ap.map(r=>[esc(r.name),esc(r.date),cents(r.amount),esc(r.status)]))};
  }
  async function summaries(){
    if(!privateOwner())return '';
    const epoch=CCProfiles.epoch;
    const [b,d,ar]=await Promise.all([summaryFile('billing-46.json'),summaryFile('card-balances.json'),arTotal1204().catch(()=>null)]);
    CCProfiles.stable(epoch);
    const tile=(title,n,lines,body)=>'<details class="tile38"><summary>'+title+'<strong>'+n+'</strong>'+lines+'</summary>'+body+'</details>';
    const stale=x=>x?.failed?'<small>Last good · '+esc(x.asOf)+'</small>':'';
    const credit=creditSummary(d),card=tile('Credit cards',credit.title,stale(d),credit.body);
    if(!b?.drafts)return Stats(card+StatTile('Unavailable','Billed this month')+StatTile('Unavailable','Amount due'));
    const {sent,ahead,drafts,older,billed,due,paid,previous,average,months,ytd,sum}=billingSummary(b,todayPT());
    const line=(name,rows)=>'<small>'+name+' '+cents(sum(rows))+' ('+rows.length+')</small>';
    const tone=average==null?'':billed<Math.min(previous,average)?'attention39':billed>Math.max(previous,average)?'good39':'';
    const compare='<small'+(tone?' data-billing-tone="'+tone+'"':'')+'>'+cents(previous)+' last month by this date. Average month '+cents(average)+'</small>';
    const groups=[['Sent',sent],['Dated ahead',ahead],['Drafts in BuildOps',drafts]];
    const body='<p>Sent by invoice date. Amount due covers QuickBooks only.</p>'+groups.map(([label,rows],i)=>'<h3>'+label+'</h3>'+
      DataTable(i===2?['Number','Job','Customer','Date','Amount','Drafted by']:['Number','Customer','Date','Amount','Balance'],
      rows.map(r=>[esc(r.number),...(i===2?[esc(r.job)]:[]),esc(r.customer),esc(r.date),cents(r.amount),i===2?esc(r.author):cents(r.balance)]))).join('')+
      line('Older drafts',older)+DataTable(['Month','Billed'],months.map(m=>[monthLabel(m.key),cents(m.amount)]).concat([['Year to date',cents(ytd)]]));
    return Stats(tile('Billed this month',cents(billed),stale(b)+groups.map(g=>line(...g)).join('')+
      (b.draftFailed?'<small>Last good drafts · '+esc(b.draftAsOf)+'</small>':'')+compare,body)+
      tile('Amount due',cents(due),'<small>Unpaid share of the QuickBooks invoices in this billing period. Older open invoices are in aging.</small>'+stale(b)+'<small>Paid '+cents(paid)+'</small><small>All open A/R '+usd(ar?.total)+'</small>',body)+card);
  }
  let lastAP;
  async function currentAP(){
    const epoch=CCProfiles.epoch;
    try{
      const path=spItem('Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx');
      const info=await g(path+'?$select=lastModifiedDateTime,eTag',{cache:'no-store'});
      const response=await g(path+'/content',{cache:'no-store',raw:true});
      const bytes=await response.arrayBuffer();await loadXlsx();
      const sheet=XLSX.read(bytes,{type:'array',sheetRows:83}).Sheets['Vendor Balance Detail'];
      const num=k=>{const n=sheet[k]?.v;if(!Number.isFinite(n))throw Error('Missing AP cell '+k);return Math.round(n*100)};
      const iso=k=>{const cell=sheet[k];return typeof cell?.v==='number'?new Date(Math.round(cell.v-25569)*864e5).toISOString().slice(0,10):apDate(cell?.w)};
      const reportDate=iso('G1'),through=iso('N4');
      if(!reportDate||!through||!/^wafd total$/i.test(String(sheet.N7?.v).trim()))throw Error('Missing dated WaFd summary');
      const entries=[];let sum=0;
      for(let i=9;i<=83;i++){
        const date=iso('O'+i);
        if(!date||date>through||!sheet['P'+i]?.v)continue;
        const n=num('P'+i);sum+=n;
        entries.push({date,vendor:String(sheet['N'+i]?.v||''),amount:n/100,cells:'N'+i+':P'+i});
      }
      const pay=entries.filter(e=>e.date>=reportDate&&/direct deposit\s*\(pr\)|pr\s*941/i.test(e.vendor));
      const payrollDate=pay.map(x=>x.date).sort()[0];
      const remaining=num('I5')/100,approvedAP=num('H5')/100;
      const cash={wafd:num('P7')/100,through,reportDate,cashAfterCharges:num('G5')/100,remaining,approvedAP,
        checkDifference:(num('P7')+(sheet.P6?.v?num('P6'):0)-sum-num('G5'))/100,remainingDifference:(num('G5')-num('H5')-num('I5'))/100,
        payrollDate,payroll:pay.filter(e=>e.date===payrollDate).reduce((a,e)=>a+Math.round(e.amount*100),0)/100,
        payrollBalance:payrollDate?(num('P7')-entries.reduce((a,e)=>a+(e.date<=payrollDate?Math.round(e.amount*100):0),0))/100:null,
        days:[{date:through,balance:remaining,entries,approvedAP}],savedAt:info.lastModifiedDateTime,readAt:new Date().toISOString()};
      CCProfiles.stable(epoch);lastAP={epoch,cash};return {cash};
    }catch(error){
      CCProfiles.stable(epoch);
      const previous=lastAP?.epoch===epoch?lastAP.cash:null;
      const file=await ownerData('cash-2026.json').catch(()=>null);
      CCProfiles.stable(epoch);
      return {cash:previous&&(!file?.cash||previous.readAt>=file.cash.readAt)?previous:file?.cash,reason:error.message};
    }
  }
  function bridge43(snapshot,cash){
    const b=snapshot?.bridge;
    if(!b)return fold('Why QuickBooks is different','<p>'+esc(snapshot?.bridgeIssue||'Awaiting the QuickBooks ledger check')+'</p>');
    const value=n=>Number.isSafeInteger(n)?usd(n/100):'Pending';
    const list=rows=>DataTable(['Date','Customer / payee','Method','Amount','Review'],rows.map(x=>[esc(x.date),esc(x.name),esc(x.method),value(x.cents),esc(x.note||'')]));
    const parts=b.parts.map(r=>fold(r.label+' / '+value(r.cents),r.rows.length?list(r.rows):'<p>'+esc(r.reason||'No confirmed transactions')+'</p>')).join('');
    const actual=Math.round(cash.wafd*100);
    return fold('Why QuickBooks is different','<p>QuickBooks *6633 / '+value(b.book)+' &middot; '+esc(pacific43(b.asOf))+' PT</p><p>'+esc(b.proof)+'</p>'+parts+
      '<p>Estimate '+value(b.estimate)+' &middot; Not explained yet '+value(actual-b.estimate)+'</p>'+
      '<p>With *1912 included, not explained yet '+value(actual-b.estimate-b.tax)+'. '+esc(b.taxNote)+'</p>');
  }
  V.finance_cash = async () => {
    if(!privateOwner())return previousCash();
    const epoch=CCProfiles.epoch;
    const [result,snapshot,source,summary]=await Promise.all([currentAP(),ownerData('cash-2026.json').catch(e=>({bridgeIssue:e.message})),ownerData('payroll-next.json').catch(()=>null),summaries()]);
    const pay=source?.schema===2&&source.unit==='cents'&&Array.isArray(source.weeks)&&Number.isFinite(Date.parse(source.currentPayDate))?source:null;
    const cash=reconcile(result.cash||(await arSource().catch(()=>null))?.cash,pay);
    CCProfiles.stable(epoch);
    CCUI.cashSource={epoch,cash};
    const root=parse(await previousCash());
    CCProfiles.stable(epoch);
    const tiles=financeFrames(root);
    const date=day(cash?.reportDate);
    const stamp='<small class="muted">Alvina updated: '+esc(pacific43(cash?.savedAt))+' PT &middot; Board read it: '+esc(pacific43(cash?.readAt))+' PT</small>';
    const issue=result.reason?'<p role="alert">'+esc((cash?'Last good report retained. ':'')+result.reason)+'</p>':oldAP(date)?'<p role="alert">AP report is older than 2 business days.</p>':'';
    const top=cash?Stats(StatTile(usd(cash.wafd),'Bank balance / WaFd '+date)+StatTile(usd(cash.cashAfterCharges),'Left after scheduled payments, through '+shortDate(cash.through))):'';
    return issue+top+weeklyCards(pay)+summary+(cash?cash.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+bridge43(snapshot,cash):'')+(tiles?Stats(tiles):'')+root.innerHTML+stamp;
  };

  for (const route of ['finance_plan', 'finance_log']) {
    const previous = V[route];
    V[route] = async () => {
      const root = parse(await previous());
      const tiles = financeFrames(root);
      return (tiles ? Stats(tiles) : '') + root.innerHTML;
    };
  }
})();
