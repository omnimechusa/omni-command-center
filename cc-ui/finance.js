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
    if(area==='admin'&&privateOwner())return [...rows.filter(([k])=>k!=='qbo'),['qbo','QBO change log']];
    if (area !== 'finance') return rows;
    const withScore = CCProfiles.allowedTab(area, 'score') && !rows.some(([key]) => key === 'score')
      ? [...rows.slice(0, CCProfiles.owner() ? 1 : 0), ['score', 'Scorecard'], ...rows.slice(CCProfiles.owner() ? 1 : 0)]
      : rows;
    return [...withScore.filter(([k])=>k==='score'),...withScore.filter(([k])=>k!=='score'&&k!=='log')].map(([key,label])=>[key,key==='pl'?'P&L':key==='plan'?'2027 Plan':label]);
  };
  home18 = function (area, key) {
    if(area==='finance'&&key==='log'&&privateOwner())return ['admin','qbo'];
    if(area==='admin'&&key==='qbo'&&privateOwner())return [area,key];
    if (area === 'finance' && key === 'score') return [area, key];
    return previousHome(area, key);
  };
  CCHomes18.resolve = home18;

  V.admin_qbo=()=>privateOwner()?V.finance_log():'';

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
    if(!privateOwner()||!Array.isArray(data?.people))return null;
    if(data.people.some(p=>!p.name&&!p.displayName)){
      const roster=await ownerData('hr/people.json').catch(()=>null);CCProfiles.stable(epoch);
      data.people=data.people.map(p=>{const record=(roster?.records||roster?.people||[]).find(r=>r.id===p.key||r.key===p.key);return {...p,name:p.name||p.displayName||record?.name};});
    }
    return data;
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
    const markers=p.markers||[],checked=markers.filter(m=>m.d>0&&Number.isFinite(m.score)),score=checked.length?mean(checked.map(m=>m.score)):null;
    const measured=markers.filter(m=>m.d>0),hasTargets=measured.some(m=>Number.isFinite(m.target));
    const table=DataTable(hasTargets?['What is measured','This week','Target','On track or not']:['What is measured','This week'],measured.map(m=>[esc(m.title),esc(m.n+' of '+m.d),...(hasTargets?[esc(m.target??'Target not on file'),Number.isFinite(m.target)&&Number.isFinite(m.score)?(m.score>=m.target?'On track':'Off track'):'Target or score missing']:[])]))+(!hasTargets?'<small class="muted">Targets not set yet</small>':'');
    return '<article class="card manager-person"><h3>'+esc(p.name||p.displayName||p.key||'Manager name missing')+'</h3><p>'+esc(p.role||'Role missing')+'</p><strong class="finance-number56 manager-score"'+(score==null?'':' data-grade="'+grade(score)+'"')+'>'+(score==null?'Not scored yet':pct(score))+'</strong>'+table+((p.markers||[]).some(m=>m.rows?.length)?fold('Evidence',DataTable(['Measure','Record','Result'],p.markers.flatMap(m=>(m.rows||[]).map(r=>[esc(m.title),esc(r.label+' '+(r.detail||'')),r.ok===false?'Missed':r.ok?'Met':'Not checked'])))):'')+
      ((p.pending||[]).length?'<p>Still to come: '+esc(p.pending.join(', '))+'</p>':'')+
      (markers.some(m=>!m.d)||(p.noneDue||[]).length?'<small>None due this week</small>':'')+'</article>';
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
      fold("How we're scored",'<p>Each checked marker has equal weight. Only complete, closed weeks affect the running average.</p>'+DataTable(['Measure','How it is counted','Target','Weight'],(data.rules||[]).map(x=>typeof x==='string'?[esc(x),'Not on file','Not on file','Equal checked markers']:[esc(x.measure||x.title),esc(x.how||x.counted||''),esc(x.target??'Not on file'),esc(x.weight??'Equal checked markers')])))+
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
  const commissionLines56=['Pending payment','Month to date','Balance owed','Quarter to date','Year to date','Paid last year'];
  function commissionCards56(people,rows,prior){
    const commissionMoney56=value=>value===0?'$0':fmtPay(value);
    const today=todayYMD(),year=today.slice(0,4),q=Math.floor((Number(today.slice(5,7))-1)/3)*3+1;
    const startQ=year+'-'+String(q).padStart(2,'0')+'-01',startY=year+'-01-01',startM=today.slice(0,7)+'-01';
    const sum=(items,fn)=>paySum(items.map(fn));
    const earned=(name,start)=>sum(rows.filter(r=>r.start>=start&&r.end<=today||r.building&&r.start>=start&&r.start<=today),r=>r.sums[name]||0);
    const values=name=>[sum(rows,r=>paySum((r.slips||[]).filter(v=>v.name===name&&v.date>today).map(v=>v.gross))),earned(name,startM),sum(rows,r=>r.owed[name]||0),earned(name,startQ),earned(name,startY),
      prior?paySum((prior.slips||[]).filter(v=>v.payee===name&&v.paidDate?.slice(0,4)===String(Number(year)-1)).map(v=>Math.round(v.paid*100))):null];
    const company=Grid(['Balance owed','Month to date'].map((label,i)=>'<article class="card commission-company56"><h3>'+label+'</h3><strong class="finance-number56">'+commissionMoney56(sum(people,n=>values(n)[i===0?2:1]))+'</strong></article>').join(''));
    return company+'<div class="commission-grid56">'+people.map(name=>'<article class="card commission-person56"><h3>'+esc(name)+'</h3><div class="commission-facts56">'+commissionLines56.map((label,i)=>'<div><b>'+label+'</b><span>'+ (values(name)[i]===null?'<small class="commission-missing57">Not on file</small>':commissionMoney56(values(name)[i]))+'</span></div>').join('')+'</div><div class="commission-owed56"><b>Owed since</b>'+
      (rows.filter(r=>r.owed[name]).sort((a,b)=>a.end.localeCompare(b.end)).map(r=>'<p>'+esc(r.end.slice(5).replace('-','/'))+' '+commissionMoney56(r.owed[name])+(r.estimate?' est.':'')+'</p>').join('')||'<p>'+commissionMoney56(0)+'</p>')+'</div></article>').join('')+'</div>';
  }
  function bonusEligibility56(rows,file){
    if(!file||!Array.isArray(file.people))return {rows,warning:'Bonus eligibility file missing or invalid; allocations unchanged.'};
    const people=file.people;
    const endOfQuarter=r=>{if(r.quarterEnd)return r.quarterEnd;if(/^\d{4}-\d{2}-\d{2}$/.test(r.end||''))return r.end;const d=new Date(r.date+'T12:00Z');return new Date(Date.UTC(d.getUTCFullYear(),Math.floor((d.getUTCMonth()-1)/3)*3,0)).toISOString().slice(0,10);};
    const active=(p,end)=>p.eligible!==false&&(!p.lastDay||p.lastDay>=end)&&(!p.hireDate||p.hireDate<=end);
    const omitted=new Set();
    const result=rows.map(original=>{
      // Settled history is immutable. Reallocate only unpaid/projected quarterly pools.
      if(original.christmas||!original.estimate&&!original.unpaid)return original;
      const row=structuredClone(original),end=endOfQuarter(row),names=Object.keys(row.sums);
      const excluded=names.filter(n=>{const p=people.find(p=>p.name===n);return p&&!active(p,end);});
      if(!excluded.length)return row;
      if(!Array.isArray(row.pools)||row.pools.length!==3||people.some(p=>names.includes(p.name)&&!Array.isArray(p.groups)))throw Error('Private bonus group membership is missing; pool redistribution needs field, sales and management membership.');
      row.sums={};
      ['field','sales','management'].forEach((group,i)=>{
        const members=people.filter(p=>(p.groups||[]).includes(group)&&active(p,end)&&names.includes(p.name)).sort((a,b)=>a.name.localeCompare(b.name));
        if(!members.length&&row.pools[i])throw Error('No eligible '+group+' allocation on file for '+end);
        if(!Number.isSafeInteger(row.pools[i]))throw Error('Bonus pool must be reconciled in cents.');
        members.forEach((p,j)=>row.sums[p.name]=(row.sums[p.name]||0)+Math.floor(row.pools[i]/members.length)+(j<row.pools[i]%members.length?1:0));
      });
      excluded.forEach(n=>omitted.add(n));return row;
    });
    return {rows:result,omitted,warning:''};
  }
  window.CCFinance56Bonus={apply:bonusEligibility56,commissionLines:commissionLines56,cards:commissionCards56,managerCard:personCard,readEligibility:()=>ownerData('bonus-eligibility.json')};
  async function bonusHistory56(){
    const file=await ownerData('bonus-history.json').catch(()=>null),payments=file?.payments;
    if(!Array.isArray(payments))return '<h2>Bonus history</h2><p>Private bonus payment history is missing.</p>';
    // R67-1: payment-month display only. Quarterly allocation never reads this pick.
    if(payments.some(p=>!/^\d{4}-(?:0[1-9]|1[0-2])-\d{2}$/.test(p.datePaid||'')||!p.person||!Number.isSafeInteger(p.amountCents)))return '<p>Bonus history needs date paid, person and reconciled cents.</p>';
    const MP=CCUI.monthPicker,available=MP.keys(payments.map(p=>p.datePaid.slice(0,7))),months=MP.saved('bonus-history',available,available);
    const picker='<h2>Bonus history</h2><p>Payment months only. Quarterly scores, cutoffs and payouts stay the same.</p>'+MP.html('bonus-history',available,months);
    if(!months.length)return picker+'<p role="status">No months selected. Pick months to show bonus payments.</p>';
    const ordered=payments.filter(p=>MP.includes(months,p.datePaid)).sort((a,b)=>String(b.datePaid).localeCompare(String(a.datePaid))),groups=new Map();
    for(const p of ordered){const key=[p.datePaid,p.payoutId||[p.covers,p.type].join('|')].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
    return picker+([...groups.values()].map(group=>DataTable(['Date paid','What it covers','Person','Amount'],[...group.map(p=>[esc(p.datePaid),esc([p.type,p.covers].filter(Boolean).join(' · ')),esc(p.person),fmtPay(p.amountCents)]),['Payout total','','',fmtPay(paySum(group.map(p=>p.amountCents)))]] )).join('')||'<p>No payments in these months.</p>')+'<p>Selected payments total: '+fmtPay(paySum(ordered.map(p=>p.amountCents)))+'</p>';
  }
  CCUI.monthPicker?.bind(document,'bonus-history',()=>{window.CCRouteCache33?.invalidate();render();});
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
        facts.push({text:'Month to date '+fmtPay(building)+' est.'});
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
      const eligibility=await ownerData('bonus-eligibility.json').catch(()=>null),adjusted=bonusEligibility56(source.rows,eligibility);
      CCProfiles.stable(epoch);
      const today=todayYMD(),gone57=new Set((eligibility?.people||[]).filter(p=>p.lastDay&&p.lastDay<today).map(p=>p.name)),rows=adjusted.rows,people=[...new Set(rows.flatMap(r=>Object.keys(r.sums)))].filter(n=>!adjusted.omitted?.has(n)&&!gone57.has(n)).sort();
      const history=await bonusHistory56();CCProfiles.stable(epoch);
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
      return '<section class="commissions44">'+source.warning+(adjusted.warning?'<p role="status">'+esc(adjusted.warning)+'</p>':'')+payCards(people,rows,true)+openPeriods(table)+history+'</section>';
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
      const short=d=>d.slice(5).replace('-','/'),label=r=>short(r.start)+'-'+short(r.end)+(r.building?' · Month to date':'');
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
        r.state=r.building?'Month to date':r.balance?(r.paid?'Part paid':'Not paid'):'Paid';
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
      const prior=await privateCommissions(Number(today.slice(0,4))-1).catch(()=>null);CCProfiles.stable(epoch);
      const cards=commissionCards56(people,rows,prior);
      const table=DataTable(['Period','Status',...people.map(headerName),'Total','Paid','Owed','Pay dates'],rows.map((r,i)=>{
        const problems=r.jobs.filter(j=>!r.reported&&j.total>0&&j.flags.length);
        const note=r.vendors.map(s=>'<small>'+esc(s.name)+' · Vendor payment '+payDate(s.date)+' · '+fmt(s.gross)+'</small>').join('')+(r.delta?'<small>Payroll less Joyce’s report (vendor payments separate): '+fmt(r.delta)+'</small>':'')+
          (r.missing.filter(n=>r.sums[n]).map(n=>'<small>'+esc(n)+' · No payment found</small>').join(''));
        const details='<details><summary><b>'+esc(label(r))+'</b></summary><div>'+note+jobTable(r.jobs)+
          (r.estimate?'<p>Planned split</p>'+Object.entries(r.payouts).map(([name,list])=>'<div>'+esc(name)+' · '+list.map(fmt).join(' / ')+'</div>').join(''):'')+'</div></details>';
        const fix=problems.length?'<details><summary>'+bubble('Fix in BuildOps · '+problems.length)+'</summary>'+problems.map(j=>'<p>'+esc(j.job+' '+j.name+' · '+j.flags.join(', '))+' · '+fmt(j.held)+' held</p>').join('')+'</details>':'';
        return [details,(r.reported?'Joyce · '+r.state:r.building?'Month to date':'Estimate')+fix,...people.map(n=>fmt(r.sums[n]||0)),fmt(r.total),fmt(r.paid),fmt(r.balance)+(r.estimate&&r.balance?" est.":""),esc(r.dates||'-')];
      }));
      return '<section class="commissions44">'+data.warning+cards+openPeriods(table)+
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

  const plAmount56=v=>usd(v)+(v<0?' <strong>Negative balance</strong>':'');
  // The section total comes from its own rows unless QuickBooks already sent one.
  function plRows56(group,columns,section){
    const body=group.map(row=>[esc([row.code,row.name].filter(Boolean).join(' ')),...columns.map(col=>usd(row.amounts?.[col])+(row.amounts?.[col]<0?' <strong>Negative balance</strong>':''))]);
    if(!group.some(row=>/^total/i.test(row.name||'')))body.push(['<b>Total '+esc(section)+'</b>',...columns.map(col=>{const n=group.map(row=>row.amounts?.[col]).filter(Number.isFinite);return n.length?'<b>'+plAmount56(n.reduce((a,b)=>a+Math.round(b*100),0)/100)+'</b>':'';})]);
    return body;
  }
  const plPeriods56=[['mtd','Month to date'],['lm','Last month'],['qtd','Quarter to date'],['lq','Last quarter'],['ytd','Year to date'],['ly','Last year']];
  // R67-1: sum each exported value as integer cents; the legacy from/to API remains supported.
  function plCustom64(months,from,to){
    const available=Object.keys(months||{}).filter(m=>/^\d{4}-(?:0[1-9]|1[0-2])$/.test(m));
    const keys=Array.isArray(from)?[...new Set(from)].filter(m=>available.includes(m)).sort():available.filter(m=>m>=from&&m<=to).sort();
    if(!keys.length)return null;
    if(keys.some(m=>!Array.isArray(months[m]?.rows)))return {rows:[],months:keys,missingReason:'A selected month export is unavailable'};
    const rows=new Map();for(const m of keys)for(const r of months[m].rows){const k=JSON.stringify([r.section,r.code,r.name]),x=rows.get(k)||{section:r.section,code:r.code,name:r.name,amounts:{}};for(const [c,v]of Object.entries(r.amounts||{}))if(Number.isFinite(v))x.amounts[c]=(x.amounts[c]||0)+Math.round(v*100);rows.set(k,x);}
    for(const r of rows.values())for(const c of Object.keys(r.amounts))r.amounts[c]/=100;
    return {rows:[...rows.values()],dateRange:Array.isArray(from)?CCUI.monthPicker.label(keys):(months[keys[0]].from||keys[0]+'-01')+' to '+(months[keys.at(-1)].to||keys.at(-1)),months:keys};
  }
  function plSummary56(period){
    const rows=period?.rows||[],company=r=>Object.entries(r.amounts||{}).find(([k])=>/^total$/i.test(k))?.[1];
    const section=name=>{
      const group=rows.filter(r=>name.test(r.section||'')),explicit=group.filter(r=>/^total/i.test(r.name||''));
      if(explicit.length===1)return company(explicit[0]);
      if(explicit.length)return null;
      return completeTotal(group.map(company));
    };
    const revenue=section(/^(income|revenue)$/i),cost=section(/^cost of (goods sold|jobs)$/i),overhead=section(/^(expenses|overhead)$/i);
    return {revenue,cost,overhead,margin:Number.isFinite(revenue)&&revenue!==0&&Number.isFinite(cost)?100*(revenue-cost)/revenue:null,
      overheadPct:Number.isFinite(revenue)&&revenue!==0&&Number.isFinite(overhead)?100*overhead/revenue:null,
      lines:rows.filter(r=>/^(expenses|overhead)$/i.test(r.section||'')&&!/^total/i.test(r.name||'')&&Number.isFinite(company(r))).sort((a,b)=>company(b)-company(a)).slice(0,3).map(r=>[r.name,company(r)])};
  }
  function plRange56(key,today){
    const y=Number(today.slice(0,4)),m=Number(today.slice(5,7)),q=Math.floor((m-1)/3)*3;
    const iso=(yr,month,day)=>new Date(Date.UTC(yr,month,day)).toISOString().slice(0,10);
    return ({mtd:[iso(y,m-1,1),today],lm:[iso(y,m-2,1),iso(y,m-1,0)],qtd:[iso(y,q,1),today],lq:[iso(y,q-3,1),iso(y,q,0)],ytd:[iso(y,0,1),today],ly:[iso(y-1,0,1),iso(y-1,11,31)]})[key].join(' to ');
  }
  const mergePLPeriods57=(primary,secondary)=>({...secondary?.periods,...primary?.periods});
  V.finance_pl = async () => {
    if(!privateOwner())return '';
    const epoch=CCProfiles.epoch;
    const [report,extra,byMonth]=await Promise.all([L.pl().catch(e=>{if(e.status===404||/404|itemNotFound/.test(e.message||''))return null;throw e;}),spJSON(board('finance/pl_periods.json'),'no-store').catch(e=>{if(e.status===404||/404|itemNotFound/.test(e.message||''))return null;throw e;}),spJSON(board('finance/pl_months.json'),'no-store').catch(()=>null)]);CCProfiles.stable(epoch);
    const months64=Object.keys(byMonth?.months||{}).sort(),choices=months64.length?[...plPeriods56,['custom','Custom months']]:plPeriods56,periods=mergePLPeriods57(report,extra),selected=store.get('plPeriod56','mtd'),key=choices.some(([k])=>k===selected)?selected:'mtd';
    const MP=CCUI.monthPicker,last64=months64.at(-1),oldRange=[store.get('plFrom64',last64),store.get('plTo64',last64)].sort();
    const chosen67=MP?.saved('pl',months64,months64.filter(m=>m>=oldRange[0]&&m<=oldRange[1]))||[];
    if(key==='custom')periods.custom=plCustom64(byMonth.months,chosen67);
    const label=choices.find(([k])=>k===key)[1],period=periods[key],rows=period?.rows||[],since=period?.dateRange||(key==='custom'?MP.label(chosen67):plRange56(key,todayYMD()));
    const picker='<h2 class="pl-title56">Profit &amp; loss</h2><label>Period <select data-pl-period56>'+choices.map(([k,l])=>'<option value="'+k+'"'+(k===key?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+(key==='custom'?MP.html('pl',months64,chosen67):'')+CCUI.bubbles([{text:label+' \u00b7 '+since,tone:'info'}]);
    if(key==='custom'&&!chosen67.length)return '<section class="pl-page56" data-period="custom">'+picker+'<p role="status">No months selected. Pick months to show the report.</p></section>';
    if(!rows.length)return '<section class="pl-page56" data-period="'+key+'">'+picker+'<p role="status">'+esc(period?.missingReason||'QuickBooks P&L export missing or empty')+' since '+esc(since)+'. Export this exact period with department columns.</p></section>';
    const now=plSummary56(period),last=plSummary56(periods[period.previousPeriod||({mtd:'lm',qtd:'lq',ytd:'ly'})[key]]);
    const fact=(title,value)=>'<p><b>'+esc(title)+'</b> '+(Number.isFinite(value)?usd(value):'Missing '+esc(title.toLowerCase())+' for '+esc(since))+'</p>';
    const percent=(n,why)=>Number.isFinite(n)?pct(n):'Missing '+why+' for '+esc(since);
    const cards=Grid('<article class="card pl-ratio56"><h3>Gross margin</h3><strong class="finance-number56'+(now.margin<0?' below-zero57':'')+'">'+percent(now.margin,'revenue or cost of jobs')+'</strong>'+fact('Revenue',now.revenue)+fact('Cost of jobs',now.cost)+(key==='custom'?'':'<p>Last period: '+percent(last.margin,'comparison export')+'</p>')+'</article>'+
      '<article class="card pl-ratio56"><h3>Overhead</h3><strong class="finance-number56">'+percent(now.overheadPct,'revenue or overhead')+'</strong>'+fact('Dollars',now.overhead)+(now.lines.length?DataTable(['Largest lines','Amount'],now.lines.map(([n,v])=>[esc(n),usd(v)])):'<p>Missing overhead account lines for '+esc(since)+'</p>')+(key==='custom'?'':'<p>Last period: '+percent(last.overheadPct,'comparison export')+'</p>')+'</article>');
    const columns=[...new Set(rows.flatMap(r=>Object.keys(r.amounts||{})))].filter(k=>!/deleted/i.test(k)||rows.some(r=>r.amounts?.[k])).sort((a,b)=>Number(/^(total|unspecified|not specified)$/i.test(a))-Number(/^(total|unspecified|not specified)$/i.test(b)));
    const tables=[...new Set(rows.map(r=>r.section))].map(section=>'<h3>'+esc(section)+'</h3>'+DataTable(['Account',...columns],plRows56(rows.filter(r=>r.section===section),columns,section))).join('');
    return '<section class="pl-page56" data-period="'+key+'">'+picker+(columns.some(k=>/^total$/i.test(k))&&columns.every(k=>/^(total|unspecified|not specified)$/i.test(k))?CCUI.bubbles([{text:'Total only, not split by department',tone:'info'}]):'')+cards+tables+'</section>';
  };
  CCUI.monthPicker?.bind(document,'pl',()=>{window.CCRouteCache33?.invalidate();render();});
  document.addEventListener('change',event=>{if(event.target.matches('[data-pl-period56]')){store.set('plPeriod56',event.target.value);window.CCRouteCache33?.invalidate();render();}});
  window.CCFinance56={plCustom:plCustom64,plSummary:plSummary56,periodRange:plRange56,mergePeriods:mergePLPeriods57,personCard};

  // Keep legacy data retrieval and event delegates while replacing the outer finance frames.
  function financeFrames(root) {
    for(const bubble of root.querySelectorAll('.fact44,.pill')){
      const text=bubble.textContent.trim(),tone=/\b(late|failed|overdue|past due)\b/i.test(text)?'bad':/\b(due|waiting|scheduled|pending)\b/i.test(text)?'amber':/\b(paid|passed|done|on track)\b/i.test(text)?'good':/\d{4}-\d{2}-\d{2}|\b\d{1,2}\/\d{1,2}\b/.test(text)?'info':'plain';
      bubble.dataset.tone=tone;
      bubble.classList.remove('y','r','g');
      if(bubble.matches('.pill')){bubble.classList.add('fact44');}
    }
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
          detail='<details><summary><b>'+label+'</b><strong>'+(r.total?cents(r.total):money(0,0))+'</strong>'+CCUI.bubbles([{text:status,tone:status==='Scheduled'?'amber':'plain'}])+'</summary>'+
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
    const top=cash?'<div class="cash-headlines56"><article class="card"><h3>Bank balance / WaFd</h3><strong class="finance-number56">'+usd(cash.wafd)+'</strong>'+CCUI.bubbles([{text:date,tone:'info'}])+'</article><article class="card"><h3>Left after scheduled payments</h3><strong class="finance-number56">'+usd(cash.cashAfterCharges)+'</strong>'+CCUI.bubbles([{text:'Through '+shortDate(cash.through),tone:'info'}])+'</article></div>':'';
    const cashGrid=parse(top+weeklyCards(pay)+summary),grid=cashGrid.ownerDocument.createElement('div');grid.className='cash-grid57';
    for(const card of [...cashGrid.querySelectorAll('.cash-headlines56 > .card,[data-pay46],.stats38 > .tile38')])if(!card.parentElement?.closest('[data-pay46],.tile38'))grid.append(card);
    cashGrid.querySelectorAll('.cash-headlines56:empty,.stats38:empty').forEach(n=>n.remove());
    return issue+grid.outerHTML+cashGrid.innerHTML+(cash?cash.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+bridge43(snapshot,cash):'')+(tiles?Stats(tiles):'')+root.innerHTML+stamp;
  };

  for (const route of ['finance_plan', 'finance_log']) {
    const previous = V[route];
    V[route] = async () => {
      const root = parse(await previous());
      const tiles = financeFrames(root);
      return (tiles ? Stats(tiles) : '') + root.innerHTML;
    };
  }
  // HR records stay in personal OneDrive and never enter board caches or shared writes.
  const hrPages56=[
    ['people','People',['name','role','department','hireDate','birthday','nextReviewDue','lastDay']],
    ['licenses','Licenses and certs',['person','license','number','expires']],
    ['onboarding','Onboarding',['person','whoDoesIt','tools','uniform','van','logins','paperwork','handbook','safety']],
    ['reviews','Reviews and feedback',['person','lastReview','nextDue','reviewLink']],
    ['training','Training calendar',['date','class','who','status']],
    ['library','Handbook and how-to',[]],
    ['timeoff','Time off',['date','person','type','endDate']],
    ['positions','Open positions',['role','payRange','postedWhere','applicants','nextStep']],
    ['vans','Vans',['van','driver','plate','registrationExpires','insuranceExpires','tools','uniform','safety','notes']],
    ['scores','Manager scores',[]],
    ['survey','Crew survey',[]]
  ];
  const hrShared56=new Set(['training','library','survey']);
  const hrLabel56=k=>k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
  const hrPage56=k=>hrPages56.find(([id])=>id===k);
  const hrAllowed56=k=>Boolean(CCProfiles.profile)&&(privateOwner()||hrShared56.has(k));
  const hrRouteBefore56=subsOf,hrHomeBefore56=home18,hrAllowedBefore56=CCProfiles.allowedTab;
  CCProfiles.allowedTab=function(tab,key){return tab==='hr'&&(!key||hrShared56.has(key))&&CCProfiles.profile?true:hrAllowedBefore56(tab,key);};
  subsOf=function(area){
    const rows=hrRouteBefore56(area);
    if(area!=='hr')return rows;
    return [...rows.filter(([k])=>!hrPage56(k)),...hrPages56.filter(([k])=>hrAllowed56(k)).map(([k,l])=>[k,l])];
  };
  home18=function(area,key){if(area==='hr'&&!key&&!privateOwner()&&CCProfiles.profile)return ['hr','training'];if(area==='hr'&&hrPage56(key)&&hrAllowed56(key))return [area,key];return hrHomeBefore56(area,key);};CCHomes18.resolve=home18;
  const hrPath56=key=>'/me/drive/root:/Omni%20Board%20Private/'+(key==='library'||key==='survey'?'hr-library.json':'hr/'+key+'.json');
  async function hrRead56(key){
    if(!hrAllowed56(key))throw Error('This HR page is restricted to Tom.');
    const epoch=CCProfiles.epoch,path=hrPath56(key);
    try{
      const before=await g(path+'?$select=id,eTag,content.downloadUrl',{cache:'no-store'});CCProfiles.stable(epoch);
      if(!before.eTag)throw Error('The private file version is missing.');
      const value=await (async()=>{
        const link=before['@microsoft.graph.downloadUrl'];if(!link)throw Error('Private download link missing.');
        const u=new URL(link);if(u.protocol!=='https:'||!u.hostname.endsWith('-my.sharepoint.com'))throw Error('Unexpected private drive.');
        const r=await fetch(u.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('Private HR read failed ('+r.status+').');return r.json();
      })();
      const after=await g(path+'?$select=eTag',{cache:'no-store'});CCProfiles.stable(epoch);
      if(after.eTag!==before.eTag)throw Error('HR changed while reading; refresh.');
      return {value,version:before.eTag,epoch};
    }catch(e){CCProfiles.stable(epoch);if(e.status===404)return {value:{records:[]},version:null,epoch,missing:true};throw e;}
  }
  let hrEdit56=null;
  const hrRecords56=data=>Array.isArray(data?.records)?data.records:Array.isArray(data?.people)?data.people:[];
  const hrLink56=(url,label)=>{try{const u=new URL(url);return u.protocol==='https:'?'<a class="btn" href="'+esc(u.href)+'" target="_blank" rel="noopener">'+esc(label)+'</a>':'';}catch{return '';}};
  async function hrLinks56(){
    try{return (await hrRead56('library')).value;}catch{return {};}
  }
  function hrCalendar56(rows){
    const month=todayYMD().slice(0,7),first=new Date(month+'-01T12:00Z'),days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
    return '<h3>'+esc(month)+'</h3><div class="hr-calendar56">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>'<b>'+d+'</b>').join('')+Array.from({length:first.getUTCDay()},()=>'<span aria-hidden="true"></span>').join('')+Array.from({length:days},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0');return '<div><b>'+String(i+1)+'</b>'+rows.filter(r=>r.date<=date&&(r.endDate||r.date)>=date).map(r=>'<p>'+esc((r.person||r.who||'')+' '+(r.type||'Time off'))+'</p>').join('')+'</div>';}).join('')+'</div>';
  }
  async function hrRender56(key){
    if(!hrAllowed56(key))return '';
    if(key==='scores')return '<h2>Manager scores</h2>'+await V.bonus_managers();
    if(key==='library'||key==='survey'){
      let file;try{file=(await hrRead56(key)).value;}catch(e){return '<h2>'+esc(hrPage56(key)[1])+'</h2><p>'+esc(e.message)+'</p>'+hrAdd56(key);}
      const survey=file.crewSurvey||file.survey;
      if(key==='survey')return '<h2>Crew survey</h2><p>Answers are collected by Microsoft Forms.</p>'+(hrLink56(typeof survey==='string'?survey:survey?.url,'Open crew survey')||'<p>Crew survey form link is missing.</p>')+(privateOwner()?hrLink56(file.surveyResults||survey?.resultsUrl,'Open results')+hrAdd56('library'):'');
      return '<h2>Handbook and how-to</h2><label>Search <input type="search" data-hr-search56></label><div class="hr-library56">'+(file.links||[]).map(r=>'<article class="card" data-hr-link56><h3>'+esc(r.title||r.name||'Document')+'</h3>'+hrLink56(r.url,'Open file')+'</article>').join('')+'</div>'+(!(file.links||[]).length?'<p>Handbook and how-to links are missing.</p>':'')+hrAdd56(key);
    }
    const page=hrPage56(key);let source;
    try{source=await hrRead56(key);}catch(e){return '<h2>'+esc(page[1])+'</h2><p>'+esc(e.message)+'</p>'+hrAdd56(key);}
    let rows=hrRecords56(source.value).map((r,index)=>({...r,_sourceIndex56:index}));
    if(key==='timeoff'){
      try{const dispatch=await opsRead21('dispatch/week.json');rows=[...rows,...(dispatch.visits||[]).filter(r=>/\b(?:PTO|UPTO)\b/i.test([r.hourType,r.type,r.name,r.title].join(' '))).map(r=>({date:r.date||r.start?.slice(0,10),endDate:r.end?.slice(0,10),person:r.person||r.technician||r.name,type:r.hourType||r.type,fromDispatch56:true}))];}catch{}
    }
    const anniversary=value=>{if(!value)return '';const md=String(value).slice(-5),year=todayYMD().slice(0,4),date=year+'-'+md;return date<todayYMD()?String(Number(year)+1)+'-'+md:date;};
    const due=r=>[r.nextReviewDue,r.nextDue,r.expires,r.date,key==='people'?anniversary(r.birthday):'',key==='people'?anniversary(r.hireDate):''].filter(Boolean).sort()[0]||'9999';
    rows.sort((a,b)=>due(a).localeCompare(due(b)));
    if(key==='vans')return '<section class="hr-page56"><h2>Vans</h2>'+hrAdd56(key)+(rows.length?DataTable(['Van','Driver','Plate last 4','Registration expires','Insurance expires','Setup done','Notes'],rows.map(r=>{
      const steps=['tools','uniform','safety'],done=steps.filter(k=>r[k]===true||/^\d{4}-\d{2}-\d{2}$/.test(r[k]||'')).length;
      return [esc(r.van||'Missing'),esc(r.driver||'Missing'),esc(r.plate?String(r.plate).slice(-4):'Missing'),esc(r.registrationExpires||'Missing'),esc(r.insuranceExpires||'Missing'),esc(done+' of '+steps.length),esc(r.notes||'')+(privateOwner()?'<button class="btn" data-x="hrEdit56" data-page="vans" data-id="'+esc(r.id||String(r._sourceIndex56))+'">Edit</button>':'')];
    })):'<p>No records on file yet. Tap Add to start.</p>')+'</section>';

    // Blank fields are named once at the bottom, never printed as rows of "Missing".
    const card56=r=>{
      const expiry=[r.expires,r.registrationExpires,r.insuranceExpires].filter(Boolean).sort()[0],days=expiry?Math.ceil((Date.parse(expiry)-Date.parse(todayYMD()))/864e5):null,tone=days==null?'':days<0?'bad':days<=60?'flag':'good';
      const checklist=['tools','uniform','van','logins','paperwork','handbook','safety'].filter(k=>page[2].includes(k)),done=checklist.filter(k=>r[k]===true||/^\d{4}-\d{2}-\d{2}$/.test(r[k]||'')).length;
      const heading=r.name||r.person||r.role||r.van||r.class||'Record',shown=page[2].filter(k=>!checklist.includes(k)&&r[k]!==heading),blank=shown.filter(k=>k!=='lastDay'&&(r[k]==null||r[k]===''));
      const facts=shown.filter(k=>r[k]!=null&&r[k]!=='').map(k=>'<p><b>'+esc(hrLabel56(k))+'</b> '+(k==='number'||k==='plate'?'ends in '+esc(String(r[k]).slice(-4)):k==='reviewLink'?hrLink56(r[k],'Open review'):/^\d{4}-\d{2}-\d{2}$/.test(r[k])?esc(CCUI.shortDate(r[k],true)):esc(r[k]))+'</p>').join('')+(blank.length&&!r.lastDay?'<small>Not on file: '+esc(blank.map(k=>hrLabel56(k).toLowerCase()).join(', '))+'</small>':'');
      return '<article class="card '+tone+'"><h3>'+esc(heading)+'</h3>'+facts+
        (checklist.length?'<strong>'+Math.round(done/checklist.length*100)+'% done</strong>'+DataTable(['Setup','Who does it','Date done'],checklist.map(k=>[esc(hrLabel56(k)),esc(r[k+'Owner']||r.whoDoesIt||'Missing'),esc(r[k]||'Not done')])):'')+
        (privateOwner()&&!r.fromDispatch56?'<button class="btn" data-x="hrEdit56" data-page="'+key+'" data-id="'+esc(r.id||String(r._sourceIndex56))+'">Edit</button>':'')+'</article>';
    };
    const former=key==='people'?rows.filter(r=>r.lastDay&&r.lastDay<todayYMD()):[],cards=rows.filter(r=>!former.includes(r)).map(card56).join('');
    let extra=former.length?'<details class="hr-former57"><summary>Former employees ('+former.length+')</summary><div class="hr-grid56">'+former.map(card56).join('')+'</div></details>':'';
    if(key==='reviews'){const library=await hrLinks56();extra+=hrLink56(library.upwardFeedback?.url||library.upwardFeedback,'Open upward feedback form')||'<p>Upward feedback form link is missing.</p>';}
    return '<section class="hr-page56"><h2>'+esc(page[1])+'</h2>'+hrAdd56(key)+(rows.length?'':'<p>'+esc(source.missing?'No records on file yet. Tap Add to start.':'No records on file.')+'</p>')+(key==='timeoff'?hrCalendar56(rows):'')+'<div class="hr-grid56">'+cards+'</div>'+extra+'</section>';
  }
  function hrAdd56(key){return privateOwner()?'<button class="btn" data-x="hrEdit56" data-page="'+key+'">Add</button>':'<p>Tom can add missing information.</p>';}
  hrPages56.forEach(([key])=>V['hr_'+key]=()=>hrRender56(key));
  X.hrEdit56=async d=>{
    if(!privateOwner()||!hrPage56(d.page))throw Error('Tom only.');
    const key=d.page==='survey'?'library':d.page,source=await hrRead56(key);if(!privateOwner())return;
    const records=hrRecords56(source.value),record=d.id==null?{}:records.find((r,i)=>String(r.id||i)===d.id);
    if(d.id!=null&&!record)throw Error('Record changed. Refresh.');
    hrEdit56={key,source,id:d.id,record};
    const baseFields=key==='library'?['title','url','kind']:hrPage56(key)[2],steps=['tools','uniform','van','logins','paperwork','handbook','safety'];
    const fields=baseFields.flatMap(k=>steps.includes(k)&&['onboarding','vans'].includes(key)?[k,k+'Owner']:[k]);
    sheet('<h2>'+esc(d.id==null?'Add '+hrPage56(key)[1]:'Edit '+hrPage56(key)[1])+'</h2><form id="hr-form56">'+fields.map(k=>(k==='kind'?'<label>Link type<select name="kind"><option value="document">Handbook / how-to</option><option value="crew survey">Crew survey</option><option value="survey results">Survey results</option><option value="upward feedback">Upward feedback</option></select></label>':'<label>'+esc(hrLabel56(k))+'<input name="'+k+'" '+(/Date$|Due$|expires$|Expires$|^date$|lastDay|nextDue|lastReview/.test(k)||steps.includes(k)&&['onboarding','vans'].includes(key)?'type="date"':'type="text"')+' value="'+esc(record?.[k]??'')+'"></label>')).join('')+'<button type="button" class="btn" data-x="hrSave56">Save privately</button><output></output></form>');
  };
  X.hrSave56=async()=>{
    if(!privateOwner()||!hrEdit56)throw Error('Tom only.');
    const edit=hrEdit56,form=document.getElementById('hr-form56');if(!form?.reportValidity())return;
    const patch=Object.fromEntries(new FormData(form));if(patch.birthday&&!/^(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/.test(patch.birthday))throw Error('Birthday must be month and day, MM-DD.');
    const current=await hrRead56(edit.key);CCProfiles.stable(edit.source.epoch);
    if(current.version!==edit.source.version||JSON.stringify(current.value)!==JSON.stringify(edit.source.value))throw Error('HR changed elsewhere. Reopen this record.');
    const value=structuredClone(current.value),at=new Date().toISOString();
    if(edit.key==='library'){
      const link={title:patch.title,url:patch.url};if(!hrLink56(link.url,'Open'))throw Error('Use an HTTPS link.');
      if(patch.kind==='crew survey')value.crewSurvey=link;
      else if(patch.kind==='survey results')value.surveyResults=link.url;
      else if(patch.kind==='upward feedback')value.upwardFeedback=link;
      else value.links=[...(value.links||[]),link];
    }else{
      const records=hrRecords56(value),id=edit.record?.id||crypto.randomUUID(),record={...edit.record,...patch,id,by:CCProfiles.email,at};
      const index=edit.id==null?-1:records.findIndex((r,i)=>String(r.id||i)===edit.id);
      if(index<0)records.push(record);else records[index]=record;value.records=records;
    }
    value.updatedAt=at;const path=hrPath56(edit.key);
    CCProfiles.stable(edit.source.epoch);if(!privateOwner())throw Error('Account changed.');
    await g(path+':/content'+(current.version?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',headers:{'If-Match':current.version||'0','Content-Type':'application/json'},body:JSON.stringify(value)});
    const verified=await hrRead56(edit.key);CCProfiles.stable(edit.source.epoch);
    if(JSON.stringify(verified.value)!==JSON.stringify(value))throw Error('Private save could not be verified. Refresh.');
    hrEdit56=null;document.getElementById('sheet').hidden=true;window.CCRouteCache33?.invalidate();await render();
  };
  document.addEventListener('input',event=>{if(!event.target.matches('[data-hr-search56]'))return;const query=event.target.value.toLocaleLowerCase();view.querySelectorAll('[data-hr-link56]').forEach(n=>n.hidden=!n.textContent.toLocaleLowerCase().includes(query));});
  const hrChanged56=window.CCProfileChanged;
  window.CCProfileChanged=function(...args){hrEdit56=null;return hrChanged56?.apply(this,args);};
  window.CCHR56={pages:hrPages56.map(([k])=>k),read:hrRead56};

})();
