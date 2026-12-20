/* Shared board treatment. Native Review surfaces retain their existing presentation. */
'use strict';
(() => {
  const frozen=()=>cur.tab==='bonus'&&['construction','service'].includes(sub())||
    ['construction','service'].includes(cur.tab)&&sub()==='review';
  const legacyTool=()=>cur.tab==='tools'&&['hpwh','pipe','codes'].includes(sub());
  function markRoute(){
    document.body.toggleAttribute('data-review-frozen35',frozen());
    document.body.toggleAttribute('data-legacy-tool35',legacyTool());
  }

  const rendered=new WeakSet();
  const exactJob=/\b(?:SA[- ]?\d{4,8}(?:-\d+)?|(?:Job|Project)\s*#?\s*\d{4,9})\b|#\s*\d{4,9}\b/gi;
  const leadJob=/^\d{5,8}(?=\s+[^\d])/;
  function numberLabels(root){
    for(const row of root.querySelectorAll('h2,h3,.t,.report-title,.row > b,[data-job-number],[data-label27="Job"]')){
      if(rendered.has(row))continue;
      rendered.add(row);
      const text=[...row.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE);
      for(const node of text){
        const value=node.data;
        const matches=[...value.matchAll(exactJob)];
        if(!matches.length&&['construction','service','sales'].includes(cur.tab)){
          const first=value.match(leadJob);
          if(first)matches.push(first);
        }
        if(!matches.length)continue;
        const frag=document.createDocumentFragment();let offset=0;
        for(const match of matches){
          frag.append(value.slice(offset,match.index));
          const number=document.createElement('span');
          number.className='job-number35';
          number.textContent=match[0];
          frag.append(number);
          offset=match.index+match[0].length;
        }
        frag.append(value.slice(offset));
        node.replaceWith(frag);
      }
    }
  }

  const technical='.cc-route-asof,.source-age24,.source-age27,.source31,.report1204,.report-asof1204,.band24-source-errors,[data-source24]';
  function boardNotes(root){
    const notes=[...root.querySelectorAll(technical)].filter(node=>
      !node.closest('.board-notes35')&&!node.matches('.band24-source-errors')&&
      !node.querySelector('button, input, select, textarea')&&
      !node.closest('thead,td')&&node.textContent.trim().length);
    for(const node of root.querySelectorAll('.card > .s,.card > small,.kpi-group21 > .muted,.section31 > .muted')){
      if(node.children.length||node.closest('.board-notes35')||!node.textContent.trim())continue;
      if(/^(?:source(?:\s*[:·]| writer)|writer\s*:|input(?:s)?\s*:|last (?:source|export|successful pull)?\s*(?:refresh|recheck|checked)|pulled\s*\(pc|feed path\s*:)/i.test(node.textContent.trim()))notes.push(node);
    }
    for(const node of root.querySelectorAll('.timecard-person31 .record-bullets35 > li,.section31 > p,.r24-list > p,.reference31 > p.s')){
      if(node.children.length||node.closest('.board-notes35'))continue;
      if(/^(?:source updated\b|scheduled versus used\b|designated approvers\b|only completed clock intervals\b|\d+ saved report exports\b|live buildops initial\/updated entries\b)/i.test(node.textContent.trim()))notes.push(node);
    }
    if(cur.tab==='construction'&&sub()==='metrics'){
      for(const node of root.querySelectorAll('.r24-list > p.s,.r24-list > article.card > p.s')){
        if(/^(?:finance scorecard source\b|input\s*:|existing payment mix export\b|(?:month|quarter|year) to date margin source\b|billings and billed\/field hours\b)/i.test(node.textContent.trim()))notes.push(node);
      }
    }
    if(!notes.length)return;
    let footer=root.querySelector(':scope > details.board-notes35');
    if(!footer){
      footer=document.createElement('details');
      footer.className='board-notes35';
      footer.innerHTML='<summary>Board notes</summary><ul></ul>';
    }
    const items=footer.querySelector('ul'),existing=new Set([...items.children].map(n=>n.textContent.trim()));
    for(const node of new Set(notes)){
      const text=node.textContent.trim();
      if(existing.has(text)){node.hidden=true;node.style.display='none';continue;}
      existing.add(text);
      const item=document.createElement('li');
      item.append(node);
      items.append(item);
    }
    root.append(footer);
  }

  function plainBullets(root){
    for(const p of root.querySelectorAll('.card > .p,.card > p,.warranty-card31 > p,.previous-report > .p')){
      if(p.children.length||p.closest('.board-notes35'))continue;
      const text=p.textContent.trim();
      if(text.length<170)continue;
      const lines=text.split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map(s=>s.trim()).filter(Boolean);
      if(lines.length<2)continue;
      const list=document.createElement('ul');
      list.className='record-bullets35';
      for(const line of lines){const li=document.createElement('li');li.textContent=line;list.append(li);}
      p.replaceWith(list);
    }
  }

  function polish(root=view){
    if(frozen()||legacyTool())return;
    numberLabels(root);
    plainBullets(root);
    boardNotes(view);
  }

  const paint=paintNav;
  paintNav=function(...args){markRoute();return paint.apply(this,args);};
  const renderPage=render;
  render=async function(...args){
    markRoute();
    await renderPage.apply(this,args);
    markRoute();
    polish();
  };
  let pendingPolish=false;
  new MutationObserver(records=>{
    if(pendingPolish||frozen()||legacyTool())return;
    if(!records.some(record=>[...record.addedNodes].some(node=>
      node.nodeType===Node.ELEMENT_NODE&&(node.matches?.('.source-age24,.source-age27,[data-source24]')||node.querySelector?.('.source-age24,.source-age27,[data-source24]')))))return;
    pendingPolish=true;
    setTimeout(()=>{pendingPolish=false;polish();},0);
  }).observe(view,{childList:true,subtree:true});
  window.CCBoard35={frozen,legacyTool,polish};
})();
/* Closeout facts use the same raised value/label rhythm as Review. */
(() => {
  const previous=V.construction_closeout;
  V.construction_closeout=async()=>{
    const doc=new DOMParser().parseFromString(await previous(),'text/html');
    const sourceNotes=[];
    for(const card of doc.body.querySelectorAll('[data-closeout-job31]')){
      const stage=card.querySelector(':scope > .s');
      const heading=card.querySelector('.closeout-title35');
      if(stage&&heading){
        stage.classList.add('closeout-stage37');
        stage.textContent=stage.textContent.replace(/^Stage\s*/i,'').trim();
        const waive=heading.querySelector('.closeout-x34');
        if(waive)waive.before(stage);else heading.append(stage);
      }
      const facts=[...card.querySelectorAll(':scope > .closeout-metrics31 > .s')];
      if(facts.length){
        const chips=doc.createElement('div');chips.className='closeout-chips37';
        for(const fact of facts){
          const label=fact.querySelector('b')?.textContent?.trim()||'';
          const value=fact.textContent.slice(label.length).trim();
          const chip=doc.createElement('div');chip.className='closeout-chip37';
          const amount=doc.createElement('strong');amount.textContent=value.replace(/Not published(?: by this job report; completion percentage above is not billing\.)?/gi,'—');
          const caption=doc.createElement('small');caption.textContent=label==='Billing percentage'?'Billing %':label;
          chip.append(amount,caption);chips.append(chip);fact.remove();
        }
        card.querySelector('.closeout-metrics31 h4')?.after(chips);
      }
      for(const note of card.querySelectorAll('.closeout-metrics31 > small,.source31')){
        if(sourceNotes.length<1)sourceNotes.push(note.textContent.trim());
        note.remove();
      }
      const loose=[...card.children].filter(n=>n.tagName==='P'&&/^(No closeout documents|Full package not identified)/i.test(n.textContent.trim()));
      if(loose.length){
        const details=doc.createElement('details');details.className='closeout-document-notes37';
        details.innerHTML='<summary>Documents and package status</summary>';
        loose[0].before(details);details.append(...loose);
      }
    }
    if(sourceNotes.length){
      let notes=doc.body.querySelector(':scope > details.board-notes35');
      if(!notes){notes=doc.createElement('details');notes.className='board-notes35';notes.innerHTML='<summary>Board notes</summary><ul></ul>';doc.body.append(notes);}
      for(const note of sourceNotes){const item=doc.createElement('li');item.textContent=note;notes.querySelector('ul').append(item);}
      const missing=doc.createElement('li');missing.textContent='A dash means that the job report did not supply that budget or billing figure; completion is a separate measure.';notes.querySelector('ul').append(missing);
    }
    return doc.body.innerHTML;
  };
})();

/* A persistent section menu and ordinary in-flow side panels. */
(() => {
  const nav=document.getElementById('sub');
  const rail=document.createElement('aside');rail.id='jump-rail35';rail.setAttribute('aria-label','Jump to');document.body.append(rail);
  const header=document.getElementById('top');
  const isDesktop=()=>matchMedia('(min-width: 900px)').matches;
  let opened;
  const text=node=>node?.textContent.trim().replace(/\s+/g,' ')||'';
  const routeKey=()=>cur.tab+'/'+sub();
  const top=()=>window.scrollTo({top:0,behavior:'smooth'});
  const bottom=()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'});
  function setOpen(value){
    opened=value;
    document.body.toggleAttribute('data-secondary-open35',opened&&!CCBoard35.frozen());
    rail.querySelector('.secondary-handle35')?.setAttribute('aria-expanded',String(opened));
  }
  function scrollToNode(node){
    if(!node?.isConnected)return;
    for(let n=node;n&&n!==view;n=n.parentElement)if(n.matches('details'))n.open=true;
    const target=node.matches('summary')?node.parentElement:node;
    target.scrollIntoView({block:'start',behavior:'smooth'});
  }
  function button(label,run,note=''){
    const el=document.createElement('button');
    el.type='button';
    el.className='btn jump-target35';
    const title=document.createElement('span');title.textContent=label;el.append(title);
    if(note){const detail=document.createElement('small');detail.textContent=note;el.append(detail);}
    el.onclick=run;
    return el;
  }
  function targets(){
    const key=routeKey(),root=view.querySelector(':scope > .drawer-shell18 > .drawer-main18')||view;
    if(key==='command/email'){
      return [...root.querySelectorAll('[data-email-jump35]')].map(node=>({node,label:node.dataset.emailJump35,note:node.dataset.emailKind35}));
    }
    if(['command/work','command/personal'].includes(key)){
      const exact=[...root.querySelectorAll('[data-chat-jump35]')];
      if(exact.length)return exact.filter(node=>!node.closest('details.handled')&&
        !/^(?:done|archived|closed)$/i.test(text(node.querySelector('.pill')))).map(node=>{
        const section=node.closest('details');
        let heading=section?.querySelector(':scope > summary');
        if(!heading){heading=node.previousElementSibling;while(heading&&!heading.matches('h2'))heading=heading.previousElementSibling;}
        return {node,label:node.dataset.chatJump35,group:text(heading?.firstChild).replace(/\s*\d+$/,'')||(key==='command/work'?'Other':'Personal')};
      });
    }
    if(['construction/timecards','service/timecards'].includes(key)){
      const cards=[...root.querySelectorAll('.card')].filter(node=>!node.closest('details:not([open])'));
      const seen=new Set();
      return cards.map(node=>{
        const title=text(node.querySelector(':scope > .row .t,:scope > .t,:scope > h3,:scope > h2'));
        const person=title.match(/(?:^|\b)([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})(?:\b|$)/)?.[1]||'';
        if(!person||seen.has(person))return null;
        seen.add(person);return {node,label:person};
      }).filter(Boolean);
    }
    if(key==='hr/tools'){
      return [...root.querySelectorAll('.hr-tool-table37 tbody tr')]
        .map(node=>({node,label:text(node.cells[0])})).filter(item=>item.label);
    }
    if(key==='bonus/commissions'){
      return [...root.querySelectorAll('details.section31 > summary')]
        .filter(node=>/^\d{4}-\d{2}$/.test(text(node)))
        .map(node=>({node,label:text(node)}));
    }
    if(['command/admin','construction/todo','service/todo'].includes(key)){
      const filters=[...root.querySelectorAll('.todo-chips27 button,[data-owner-jump35],.management-people35 button')];
      if(filters.length)return filters.map(node=>({node,label:text(node),run:()=>node.click()}));
    }
    if(key.endsWith('/materials')){
      const jobs=new Map();
      for(const row of root.querySelectorAll('[data-job39]'))if(!jobs.has(row.dataset.job39))jobs.set(row.dataset.job39,row);
      return [...jobs].map(([label,node])=>({node,label}));
    }
    if(/\/(?:reports|field|visits|maintenance)$/.test(key)){
      const records=[...root.querySelectorAll('[data-report-jump35]')];
      const cutoff=new Date(todayYMD()+'T12:00:00Z');
      cutoff.setUTCDate(cutoff.getUTCDate()-6);
      const first=cutoff.toISOString().slice(0,10);
      const recent=records.filter(node=>node.dataset.reportDay35>=first);
      if(recent.length)return recent.sort((a,b)=>b.dataset.reportDay35.localeCompare(a.dataset.reportDay35))
        .map(node=>({node,label:node.dataset.reportJump35,day:node.dataset.reportDay35}));
    }
    if(key==='construction/metrics'){
      const sections=[...root.querySelectorAll(':scope > details.r24-list')];
      return sections.flatMap(section=>{
        const summary=section.querySelector(':scope > summary');
        const rows=summary?[{node:summary,label:text(summary)}]:[];
        if(/commercial\s*\/\s*residential/i.test(text(summary))){
          rows.push(...[...section.querySelectorAll(':scope > article.card')]
            .map(card=>card.querySelector(':scope > h3')).filter(Boolean)
            .map(node=>({node,label:text(node),indent:true})));
        }
        return rows;
      });
    }
    const sectionNodes=[...root.querySelectorAll('h2,.section-title31,section > h3,details > summary')].filter(node=>
      !node.closest('.card,.board-notes35,.drawer-head33,.drawer-panel18')&&
      (!node.closest('details:not([open])')||node.matches('summary')));
    return sectionNodes.map(node=>({node,label:text(node)})).filter(item=>item.label&&item.label.length<120);
  }
  function jumpMenu(container){
    const items=targets().filter(item=>item.label);
    if(!items.length)return;
    const list=document.createElement('div');list.className='jump-list35';
    function controls(){
      const row=document.createElement('div');row.className='ends38';
      for(const [label,fn,angle] of [['Top',top,0],['Bottom',bottom,180]]){
        const b=button(label,fn);b.title=label;b.setAttribute('aria-label',label);
        b.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path transform="rotate('+angle+' 10 10)" d="M3 3H17 M4 13L10 7L16 13 M10 7V18"/></svg>';row.append(b);
      }return row;
    }
    list.append(controls());
    const days=new Map(),groups=new Map();
    for(const {node,label,note,day,group,run,indent} of items){
      const entry=button(label,run||(()=>scrollToNode(node)),note);
      if(indent)entry.classList.add('jump-child35');
      if(day){
        if(!days.has(day)){
          const group=document.createElement('details');
          const summary=document.createElement('summary');
          summary.textContent=new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
          group.append(summary);
          days.set(day,group);
          list.append(group);
        }
        days.get(day).append(entry);
      }else if(group){
        if(!groups.has(group)){
          const groupBox=document.createElement('details');groupBox.open=true;groupBox.className='jump-group37';
          const heading=document.createElement('summary');heading.className='jump-group-title37';heading.textContent=group;
          groupBox.append(heading);groups.set(group,groupBox);list.append(groupBox);
        }
        groups.get(group).append(entry);
      }else list.append(entry);
      entry.dataset.jumpItem35='';entry._jumpTarget35=node;
    }
    list.append(controls());container.append(list);
    const entries=[...list.querySelectorAll('[data-jump-item35]')];
    const highlight=()=>{let current=entries[0];for(const entry of entries){if(entry._jumpTarget35?.getBoundingClientRect().top<=window.innerHeight*.5)current=entry;}for(const entry of entries)entry.classList.toggle('current35',entry===current);};
    window.removeEventListener('scroll',window._jumpScroll35);window._jumpScroll35=highlight;window.addEventListener('scroll',highlight,{passive:true});highlight();
  }
  function buildNav(){
    if(!nav)return;
    rail.replaceChildren();
    nav.querySelectorAll('.jump-menu34,.secondary-handle35,.jump-list35,.secondary-pages35').forEach(node=>node.remove());
    if(CCBoard35.frozen()){document.body.removeAttribute('data-secondary-open35');return;}
    const items=targets().filter(item=>item.label);
    if(items.length<2){document.body.removeAttribute('data-secondary-open35');return;}
    if(opened===undefined)opened=isDesktop();
    const handle=button(isDesktop()?'‹':'Jump',()=>setOpen(!opened));
    handle.className='btn secondary-handle35';
    handle.setAttribute('aria-controls',rail.id);
    rail.append(handle);
    jumpMenu(rail);
    setOpen(opened);
  }
  const renderPage=render;
  render=async function(...args){
    await renderPage.apply(this,args);
    const shell=view.querySelector(':scope > .drawer-shell18');
    if(shell){
      const main=shell.querySelector(':scope > .drawer-main18');
      const preceding=[];
      for(let node=shell.previousElementSibling;node;node=node.previousElementSibling)preceding.unshift(node);
      main?.prepend(...preceding);
    }
    buildNav();
  };
  if(header)new ResizeObserver(()=>document.body.style.setProperty('--r35-header-height',header.getBoundingClientRect().height+'px')).observe(header);
  matchMedia('(min-width: 900px)').addEventListener('change',()=>{setOpen(isDesktop());buildNav();});
  window.CCLayout35={buildNav};
})();

/* Command keeps existing draft and task controls and gives each record a jump target. */
(() => {
  const menu=subsOf;
  subsOf=function(tab){
    const rows=menu(tab);
    if(tab!=='command')return rows;
    const fixed=['today','todo'];
    return [...fixed.flatMap(id=>rows.filter(([key])=>key===id)),...rows.filter(([id])=>!fixed.includes(id))];
  };

  const inbox=L.inboxFull;
  const firstQuery='/me/mailFolders/inbox/messages?$top=40&$orderby=receivedDateTime desc&$select=id,internetMessageId,subject,from,receivedDateTime,isRead,body,bodyPreview,conversationId,parentFolderId,webLink,hasAttachments';
  let mailbox=null;
  const inEmail=()=>cur.tab==='command'&&sub()==='email';
  function merge(a,b){return [...new Map([...a,...b].filter(m=>m.id).map(m=>[m.id,m])).values()];}
  L.inboxFull=async()=>{
    if(!inEmail())return inbox();
    const epoch=CCProfiles.epoch;
    const result=await data('firstInbox35',()=>g(firstQuery),2);
    CCProfiles.stable(epoch);
    if(!mailbox||mailbox.epoch!==epoch||mailbox.first!==result){
      mailbox={epoch,first:result,value:result.value||[],next:result['@odata.nextLink']||null,busy:false};
    }
    return {value:mailbox.value,'@odata.nextLink':mailbox.next};
  };

  function description(mail){
    const content=String(mail.gist||mail.summary||mail.preview||mail.subject||'')
      .replace(/<[^>]+>/g,' ').replace(/\b(?:re|fw|fwd):\s*/ig,'')
      .replace(/\s+/g,' ').trim()
      .replace(/^(?:(?:hi|hey|hello|good morning|good afternoon)\s+(?:tom|team)[,!.]?\s*)+/i,'')
      .replace(/^please\s+(?:see|find)\s+(?:the\s+)?attached\s+/i,'');
    const words=content.split(' ').filter(Boolean);
    const summary=words.slice(0,Math.min(6,Math.max(3,words.length))).join(' ');
    return summary?summary[0].toUpperCase()+summary.slice(1):'No description supplied';
  }
  const previousEmail=V.command_email;
  V.command_email=async()=>{
    const html=await previousEmail();
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const card of doc.querySelectorAll('[data-card]')){
      const mail=RQ.cards[card.dataset.card];
      if(!mail)continue;
      card.dataset.emailJump35=mail.subject||'(No subject)';
      card.dataset.emailKind35=description(mail);
      card.dataset.emailId35=mail.gid;
      const body=card.querySelector('details.fold');
      if(body)body.open=true;
    }
    for(const section of doc.querySelectorAll('details.r24-list')){
      if(/^Drafts\b/i.test(section.querySelector(':scope > summary')?.textContent.trim()||''))section.open=true;
    }
    const statsHint=doc.querySelector('.reply-stats26 + small.hint');
    if(statsHint){
      let notes=doc.body.querySelector(':scope > details.board-notes35');
      if(!notes){notes=doc.createElement('details');notes.className='board-notes35';notes.innerHTML='<summary>Board notes</summary><ul></ul>';doc.body.append(notes);}
      const item=doc.createElement('li');item.append(statsHint);notes.querySelector('ul').append(item);
    }
    for(const note of doc.querySelectorAll('[data-reply-backlog26],.reply-backlog-details26'))note.classList.add('source31');
    return doc.body.innerHTML+(mailbox?.next?'<button class="btn" data-x="moreEmail35">Load older email</button>':'');
  };
  X.moreEmail35=async()=>{
    const page=mailbox;
    if(!inEmail()||!page?.next||page.busy)return;
    CCProfiles.stable(page.epoch);
    const next=new URL(page.next);
    const expected=/^\/v1\.0\/me\/mailFolders(?:\/inbox|\('inbox'\))\/messages$/i;
    if(next.origin!==new URL(GRAPH).origin||!expected.test(decodeURIComponent(next.pathname)))
      throw Error('Outlook returned an invalid inbox continuation.');
    page.busy=true;
    try{
      const response=await g(next.href);
      CCProfiles.stable(page.epoch);
      if(mailbox!==page)return;
      page.value=merge(page.value,response.value||[]);
      page.next=response['@odata.nextLink']===page.next?null:response['@odata.nextLink']||null;
      if(inEmail())await render();
    }finally{page.busy=false;}
  };

  const today=V.command_today;
  V.command_today=async()=>{
    const doc=new DOMParser().parseFromString(await today(),'text/html');
    const summary=doc.querySelector('.needs-summary34'),grid=doc.querySelector('.needs-board34');
    if(grid){
      const sections=[...grid.querySelectorAll(':scope > .dashboard-box24')];
      const empty=card=>!card.querySelector('.dashboard-scroll24 :is(button,a,article)');
      sections.sort((a,b)=>Number(empty(a))-Number(empty(b)));
      for(const card of sections){
        card.toggleAttribute('data-empty35',empty(card));
        grid.append(card);
        const step=summary?.querySelector('[href="#'+CSS.escape(card.id)+'"]');
        if(step)summary.append(step);
      }
    }
    return doc.body.innerHTML;
  };

  for(const key of ['work','personal']){
    const viewPage=V['command_'+key];
    V['command_'+key]=async()=>{
      const doc=new DOMParser().parseFromString(await viewPage(),'text/html');
      for(const card of doc.querySelectorAll('.card')){
        if(card.closest('details.handled')||card.matches('.fade'))continue;
        const title=card.querySelector('.t,h3')?.textContent.trim();
        if(title&&card.querySelector('[data-chat],a[href*="/chat/"]'))card.dataset.chatJump35=title;
      }
      return doc.body.innerHTML;
    };
  }
  const management=V.command_admin;
  V.command_admin=async()=>{
    const doc=new DOMParser().parseFromString(await management(),'text/html');
    for(const button of doc.querySelectorAll('[data-k="mgmtWho18"]')){
      button.dataset.ownerJump35='';
      button.closest('.seg')?.classList.add('management-people35');
    }
    const heading=doc.querySelector('h1,h2');if(heading)heading.textContent='Management To Do';
    for(const card of doc.querySelectorAll('.card')){const label=card.textContent.toLowerCase();card.dataset.tone35=/\bblocked\b|\bfailed\b/.test(label)?'red':/\boverdue\b/.test(label)?'amber':'normal';}
    return doc.body.innerHTML;
  };
  const incidents=V.command_incidents;
  V.command_incidents=async()=>{
    const doc=new DOMParser().parseFromString(await incidents(),'text/html');
    for(const card of doc.querySelectorAll('.card[data-item24]')){
      const title=card.querySelector('.t'),lines=[...card.querySelectorAll(':scope > p')];
      const problem=lines[0]?.textContent.replace(/^What broke:\s*/i,'').trim();
      const original=title?.textContent.trim()||'';
      if(/content\/watchdog-status\.json/i.test(original)){
        title.textContent='Marketing content status check failed';
        if(lines[0])lines[0].innerHTML='<b>What broke:</b> The marketing content monitor reported a failure.';
        const impact=lines.find(line=>/^What it affects:/i.test(line.textContent.trim()));
        if(impact)impact.innerHTML='<b>What it affects:</b> Published and scheduled post status may be stale.';
      }else if(/\b\d+ of your flow\(s\) have failed/i.test(original)){
        title.textContent=original.replace('flow(s)','Power Automate flows')+' this week';
        if(lines[0])lines[0].innerHTML='<b>What broke:</b> The listed Power Automate flows failed during the past week.';
        const impact=lines.find(line=>/^What it affects:/i.test(line.textContent.trim()));
        if(impact)impact.innerHTML='<b>What it affects:</b> Updates produced by those flows may be delayed.';
      }else if(/mailbox.*\.log|mailbox.*error/i.test(original)){
        title.textContent='Outlook archive process stopped';
        const detail=card.querySelector('details p')?.textContent||'';
        const code=detail.match(/0x[0-9a-f]{8}/i)?.[0];
        if(lines[0])lines[0].innerHTML='<b>What broke:</b> Outlook stopped the archive process'+(code?' with error '+esc(code):'')+'.';
      }else if(/^Repair marketing content$/i.test(original)&&/Microsoft 365:\s*429/i.test(card.querySelector('details p')?.textContent||'')){
        title.textContent='Microsoft 365 delayed the Marketing Content update';
        if(lines[0])lines[0].innerHTML='<b>What broke:</b> Microsoft 365 limited the request, so this content update did not finish.';
        const impact=lines.find(line=>/^What it affects:/i.test(line.textContent.trim()));
        if(impact)impact.innerHTML='<b>What it affects:</b> The content queue may be stale until a successful retry.';
      }else if(/^LOST:/i.test(original)){
        const detail=card.querySelector('details p')?.textContent||'';
        const reason=detail.match(/Reason:\s*([^.;]+)/i)?.[1]?.trim();
        if(lines[0])lines[0].innerHTML='<b>What happened:</b> This bid was marked lost; its sales closeout is still waiting.';
        if(reason){const note=doc.createElement('p');note.innerHTML='<b>Reason:</b> '+esc(reason);lines[0]?.after(note);}
      }else if(title&&/watchdog|content\s*\//i.test(original)&&problem&&problem!==original){
        title.textContent=problem.length>125?problem.split(/[.!?]\s/)[0].slice(0,125):problem;
      }
      for(const line of lines)if(/^(?:What it affects:\s*The source named above|Already tried:\s*No repair attempt)/i.test(line.textContent.trim()))line.remove();
      if(lines.at(-1)?.textContent.startsWith('Approve the repair'))lines.at(-1).remove();
    }
    const cards=[...doc.body.querySelectorAll(':scope > .card[data-item24]')];
    const firstByText=new Map();
    for(const card of cards){
      const key=(card.querySelector('.t')?.textContent||'')+'|'+(card.querySelector('details p')?.textContent||'');
      const first=firstByText.get(key);
      if(!first){firstByText.set(key,card);continue;}
      let related=first.querySelector(':scope > details.duplicate-incidents37');
      if(!related){related=doc.createElement('details');related.className='duplicate-incidents37';related.innerHTML='<summary>Matching reports</summary>';const actions=first.querySelector(':scope > .acts');if(actions)actions.before(related);else first.append(related);}
      related.append(card);
      related.querySelector('summary').textContent='Matching reports ('+(related.querySelectorAll(':scope > .card').length+1)+')';
    }
    if(cards.length){const grid=doc.createElement('div');grid.className='incident-grid37';cards[0].before(grid);grid.append(...cards.filter(card=>!card.closest('.duplicate-incidents37')));}
    return doc.body.innerHTML;
  };
})();

(() => {
 const salesPage=V.sales_construction;
 V.sales_construction=async()=>{
  const html=await salesPage();
  const selected=store.get('salesPage31','followups');
  const pipeline=selected==='followups'?'<div class="two31 sales-columns34 sales-pipeline37">'+
    '<div><details class="section31" data-sales-detail34="due"><summary>Active bids</summary><div role="status">Open to load active bids.</div></details>'+
    '<details class="section31" data-sales-detail34="submitted"><summary>Submitted</summary><div role="status">Open to load submitted bids.</div></details></div>'+
    '<div><details class="section31" data-sales-detail34="mightbid"><summary>Might bid</summary><div role="status">Open to load possible bids.</div></details>'+
    '<details class="section31" data-sales-detail34="hold"><summary>On hold</summary><div role="status">Open to load held bids.</div></details></div></div>':'';
  if(!CCProfiles.owner())return html+pipeline;
  const records=docsOf(await boardRead18('parking/bid-reference35.json').catch(()=>({docs:{}})));
  if(!records.length)return html+pipeline;
  return html+pipeline+'<details class="section31"><summary>Filed bid references</summary>'+
    records.map(row=>'<article class="card"><h3>'+esc(String(row.title||row.name||'Bid').replace(/^title\s*·\s*/i,''))+'</h3>'+
      (row.text?'<p>'+esc(row.text)+'</p>':'')+source1204(row.sourceLink,'Open record')+'</article>').join('')+'</details>';
 };
})();

/* Construction and Service share the same report and task navigation patterns. */
(() => {
  const originalMenu=subsOf;
  const sequence={
    command:['today','todo','email','incidents','work','personal','admin'],
    construction:['week','todo','materials','field','visits','checkins','timecards','closeout','warranty','kpis','metrics','review'],
    service:['dispatch','todo','materials','reports','maintenance','checkins','timecards','callbacks','metrics','review']
  };
  subsOf=function(area){
    const old=originalMenu(area).filter(([key])=>area!=='service'||key!=='closing').filter(([key])=>area==='command'||key!=='act'&&!(area==='permits'&&key==='portals'));
    const order=sequence[area];
    if(area==='service')for(const [key,label] of [['todo','To Do'],['checkins','Daily Check-ins']]){
      if(CCProfiles.allowedTab('service',key)&&!old.some(([id])=>id===key))old.push([key,label]);
    }
    if(!order)return old;
    const arranged=[...order.flatMap(id=>old.filter(([key])=>key===id)),...old.filter(([id])=>!order.includes(id)&&id!=='act')];
    return area==='service'?arranged.map(([key,label])=>[key,key==='reports'?'Visit Reports':label]):arranged;
  };

  const dispatchCards={Construction:V.construction_week,Service:V.service_dispatch};
  const shiftDay=(value,days)=>{const date=new Date(value+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};
  async function dispatchWithCalendar(family){
    const feed=await opsRead21('dispatch/week.json');
    const today=todayYMD(),weekday=new Date(today+'T12:00:00Z').getUTCDay();
    const next=weekday>=5||today>feed.week_end;
    const week=next?{...feed,visits:feed.nextVisits||[],week_start:shiftDay(feed.week_start,7),week_end:shiftDay(feed.week_end,7)}:feed;
    const calendarDoc=new DOMParser().parseFromString(weekMatrix21(week,family).replace('This week’s dispatch',next?'Next week’s dispatch':'This week’s dispatch'),'text/html');
    const sourceLine=calendarDoc.querySelector('p.s');
    if(sourceLine){
      const note=sourceLine.cloneNode(true);note.classList.add('source31');
      sourceLine.textContent=week.week_start+' – '+week.week_end;
      calendarDoc.body.append(note);
    }
    const detail=new DOMParser().parseFromString(await dispatchCards[family](),'text/html');
    for(const section of detail.querySelectorAll('section.section31')){
      if(/^(?:Today|This week|Next week)$/.test(section.querySelector(':scope > h2')?.textContent.trim()||''))section.remove();
    }
    return CCDayCalendar31(feed,family)+calendarDoc.body.innerHTML+detail.body.innerHTML;
  }
  V.construction_week=()=>dispatchWithCalendar('Construction');
  V.service_dispatch=()=>dispatchWithCalendar('Service');

  V.service_todo=async()=>{
    const feed=await opsRead21('maint/trips.json');
    const rows=docsOf(feed).filter(row=>!['done','canceled','skipped'].includes(row.lane)&&
      (['late','unscheduled'].includes(row.lane)||row.needsOrder&&!row.ordered));
    rows.sort((a,b)=>Number(b.lane==='late')-Number(a.lane==='late')||
      Number(b.needsOrder&&!b.ordered)-Number(a.needsOrder&&!a.ordered)||String(a.due||a.next||'').localeCompare(String(b.due||b.next||'')));
    const cards=rows.map(row=>{
      const number=String(row.job||'').trim(),title=row.property||row.customer||'Maintenance visit';
      const flags=[row.lane==='late'?'<span class="pill">Past due</span>':'',row.lane==='unscheduled'?'<span class="pill">Needs scheduling</span>':'',row.needsOrder&&!row.ordered?'<span class="pill">Parts to order</span>':''].filter(Boolean).join('');
      return '<article class="card cc-card '+(row.lane==='late'?'bad':'warn')+'"><h3><span class="job-number35">#'+esc(number)+'</span> '+esc(title)+'</h3>'+
        '<p>'+esc(row.agreement||'Maintenance agreement visit')+'</p><div class="service-task-facts37">'+
        fact18('Due',row.due||row.next||'No date')+fact18('Status',row.status||row.lane)+'</div><div class="acts">'+flags+
        source1204('https://live.buildops.com/job/view/'+encodeURIComponent(number),'Open job in BuildOps')+
        '<button class="btn" data-x="go" data-tab="service" data-s="materials">Materials</button></div></article>';
    }).join('');
    return '<div class="kpis">'+kpi(rows.length,'Open actions')+kpi(rows.filter(row=>row.lane==='late').length,'Past due','bad')+
      kpi(rows.filter(row=>row.needsOrder&&!row.ordered).length,'Parts to order','hot')+'</div><h2>Service To Do</h2>'+
      '<div class="card-grid31 service-task-grid37">'+(cards||'<p>No open maintenance visit or parts actions.</p>')+'</div>';
  };

  V.service_checkins=async()=>{
    const index=await L.serviceIndex17(),jobs=new Map((index.jobs||[]).map(job=>[String(job.jobId),job]));
    const cutoff=new Date(todayYMD()+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-6);
    const first=cutoff.toISOString().slice(0,10);
    const reports=(index.reports||[]).filter(row=>String(row.date||'').slice(0,10)>=first)
      .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    const cards=reports.map(row=>{const job=jobs.get(String(row.jobId))||{};
      const notes=[['Visit',row.visitDescription||row.text],['Technician work',row.techDescription],['Tech notes',row.techNotes],['Recommendations',row.recommendations],['Internal notes',row.internalNotes]]
        .filter(([,value])=>typeof value==='string'&&value.trim());
      return '<article class="card cc-card"><h3><span class="job-number35">#'+esc(row.jobNumber||job.jobNumber||'')+'</span> '+
        esc(job.property||job.customer||'Service visit')+'</h3>'+fact18('Day',String(row.date||'').slice(0,10))+
        fact18('Technician',row.author||'')+(notes.length?'<ul class="record-bullets35">'+notes.map(([label,value])=>
          '<li><b>'+esc(label)+':</b> '+esc(value)+'</li>').join('')+'</ul>':'')+
        '<div class="acts">'+source1204(row.url,'Open visit report')+'</div></article>';
    }).join('');
    return '<div class="kpis">'+kpi(reports.length,'Visit records in 7 days')+'</div><h2>Daily service visits</h2>'+
      '<div class="card-grid31 service-daily-grid37">'+(cards||'<p>No service visit reports in the last 7 days.</p>')+'</div>'+
      '<p class="source31">Service technicians use BuildOps visit reports for their daily record; the Construction daily check-in email is a separate process.</p>';
  };

  const serviceTimecards=V.service_timecards;
  V.service_timecards=async()=>{
    const doc=new DOMParser().parseFromString(await serviceTimecards(),'text/html');
    for(const table of doc.querySelectorAll('details.reference31 table')){
      const header=[...table.querySelectorAll('thead th')];
      const index=header.findIndex(cell=>/^visit report$/i.test(cell.textContent.trim()));
      if(index<0)continue;
      for(const row of table.querySelectorAll('tr'))row.children[index]?.remove();
    }
    return doc.body.innerHTML;
  };

  const loadIndex=L.serviceIndex17;
  L.serviceIndex17=async()=>{
    const [index,extra]=await Promise.all([loadIndex(),boardRead18('service/visit-details35.json').catch(()=>null)]);
    if(!extra?.docs)return index;
    return {...index,reports:(index.reports||[]).map(row=>{
      const visitId=row.visitId||row.visit_id||(row.kind==='visit'?row.id:null),data=visitId&&extra.docs[visitId];
      if(!data||String(data.jobId)!==String(row.jobId||row.job_id))return row;
      return {...row,forms:data.forms||row.forms,attachments:data.attachments||row.attachments,formUrl:data.formUrl||row.formUrl,...Object.fromEntries(['jobDescription','visitDescription','techDescription','techNotes','recommendations','internalNotes']
       .filter(key=>typeof data[key]==='string'&&data[key].trim())
       .map(key=>[key,data[key]]))};
    })};
  };

  const kpiPick=X.kpiPick6;
  X.kpiPick6=async(d,b)=>{
    const parent=b?.closest('.card');
    if(cur.tab!=='construction'||sub()!=='kpis'||!parent)return kpiPick(d,b);
    const live=CCV.live('jobboard');
    if(!live?.host?.isConnected||typeof live.pickJob!=='function'){
      toast('The job report is still loading. Try again in a moment.');
      return;
    }
    let dock=view.querySelector('[data-kpi-dock35]');
    if(!dock){dock=document.createElement('span');dock.dataset.kpiDock35='';live.host.before(dock);}
    const previous=view.querySelector('.job-kpi-inline35');
    if(previous){
      const previousButton=previous.parentElement.querySelector('[data-x="kpiPick6"]');
      if(previousButton)previousButton.setAttribute('aria-expanded','false');
      if(dock.isConnected)dock.after(live.host);
      previous.remove();
      if(previousButton===b)return;
    }
    const target=document.createElement('section');
    target.className='job-kpi-inline35';
    target.setAttribute('aria-label','Full job KPI report');
    const close=document.createElement('button');
    close.className='btn';close.type='button';close.textContent='Close full report';
    close.onclick=()=>{
      if(dock.isConnected)dock.after(live.host);
      target.remove();b.setAttribute('aria-expanded','false');b.focus();
    };
    target.append(close,live.host);
    parent.after(target);
    b.setAttribute('aria-expanded','true');
    if(!live.pickJob(d.k)){
      close.click();
      toast('This report is not available yet.');
    }
  };
  const renderPage=render;
  render=async function(...args){
    await renderPage.apply(this,args);
    if(cur.tab==='construction'&&sub()==='kpis'){
      for(const b of view.querySelectorAll('[data-x="kpiPick6"]')){
        if(!b.hasAttribute('aria-expanded'))b.setAttribute('aria-expanded','false');
        b.textContent='Job KPI report ▾';
      }
    }
    if(['construction','service'].includes(cur.tab)&&sub()==='metrics'){
      for(const title of view.querySelectorAll('h2,h3,summary,[role=heading]')){
        if(/^commercial and residential$/i.test(title.textContent.trim())&&cur.tab==='construction'){
          title.textContent='Commercial / Residential';
        }
      }
    }
    if(cur.tab==='construction'&&sub()==='checkins')view.classList.add('checkins-view35');
    else view.classList.remove('checkins-view35');
    if(['construction','service'].includes(cur.tab)&&sub()==='checkins'){
      const list=view.querySelector(':scope > details.r24-list');
      const cards=[...list?.querySelectorAll(':scope > article.card')||[]];
      if(cards.length>1){
        const grid=document.createElement('div');grid.className='checkin-grid37';
        list.querySelector(':scope > summary')?.after(grid);
        grid.append(...cards);
        for(const note of grid.querySelectorAll('.card > .s')){
          if(/^no issues$/i.test(note.textContent.trim()))note.classList.add('no-issues37');
        }
      }
    }
    window.CCLayout35?.buildNav();
  };
})();

/* Finance uses only a dated observation of the signed-in QBO bank-feed tile. */
(() => {
  const previousCash=V.finance_cash,previousCollections=V.finance_collections;
  async function balance(){
    if(!CCProfiles.owner())return null;
    try{
      const row=await boardRead18('finance/bank-home35.json');
      const time=Date.parse(row?.observedAt);
      return row?.source==='QuickBooks Online bank-feed balance'&&Number.isFinite(time)&&time<=Date.now()?row:null;
    }catch{return null;}
  }
  function tile(row){
    const accounts=(row?.accounts||[]).filter(account=>account.name&&Number.isFinite(account.bankBalance));
    const warning=row?.status==='signed_out'?'Open Bank Feed Chrome and sign in to QuickBooks. The next morning check will read the bank balances.':row?.status==='failed'?'QuickBooks bank balance could not be read.':!accounts.length?'The first QuickBooks bank balance is pending.':'';
    return (warning?'<article class="card" data-tone35="red"><h3>QuickBooks bank balances</h3><p>'+esc(warning)+'</p></article>':'')+
      accounts.map(account=>'<article class="card"><h3>'+esc(account.name)+'</h3>'+
        fact18('Bank balance',money(account.bankBalance,2))+
        (Number.isFinite(account.bookBalance)?fact18('In QuickBooks',money(account.bookBalance,2)):'')+
        fact18('Observed',dts(row.observedAt))+fact18('Bank update',account.updatedLabel)+'</article>').join('');
  }
  V.finance_cash=async()=>{
    const [html,row]=await Promise.all([previousCash(),balance()]);
    if(!CCProfiles.owner())return html;
    const doc=new DOMParser().parseFromString(html,'text/html');
    // Historical AP cash and the QBO ledger total are not bank-feed balances.
    for(const item of doc.querySelectorAll('.kpis > *')){
      if(/^(?:WaFd total|QuickBooks book cash)\b/i.test(item.querySelector('.l')?.textContent.trim()||''))item.remove();
    }
    for(const card of doc.querySelectorAll('article.card')){
      if(/^Checking account\s*·\s*bank balance$/i.test(card.querySelector('h3')?.textContent.trim()||''))card.remove();
    }
    return tile(row)+doc.body.innerHTML;
  };
  V.finance_collections=async()=>tile(await balance())+await previousCollections();

  V.bonus_commissions=async()=>{
    if(!CCProfiles.owner())throw Error('Commissions is restricted to Tom’s board.');
    const data=await boardRead18('bonus/commissions34.json');
    const current=todayYMD().slice(0,7),date=new Date(current+'-01T12:00:00Z');
    date.setUTCMonth(date.getUTCMonth()-1);
    const last=date.toISOString().slice(0,7);
    const periods=new Map();
    for(const month of [current,last,...data.coverageMonths||[]]){
      if(/^\d{4}-\d\d$/.test(month)&&month<=current)periods.set(month,[]);
    }
    for(const entry of data.commissionEntries||[])if(periods.has(entry.month))periods.get(entry.month).push(entry);
    const fmt=value=>Number.isFinite(value)?money(value,2):'—';
    function person(name,items){
      const earned=items.filter(row=>Number.isFinite(row.earned));
      const owed=earned.length?earned.reduce((sum,row)=>sum+row.earned,0):null;
      const paid=items.length&&items.every(row=>Number.isFinite(row.paid))?items.reduce((sum,row)=>sum+row.paid,0):null;
      return '<details class="commission-person35"><summary><b>'+esc(name)+'</b>'+
        '<span>Owed <strong>'+fmt(owed)+'</strong></span><span>Paid <strong>'+fmt(paid)+'</strong></span>'+
        '<span>Back owed <strong>'+fmt(owed===null||paid===null?null:owed-paid)+'</strong></span></summary>'+
        (items.length?'<div class="review-scroll31"><table class="review-table31" data-keep-table31><thead><tr><th>Job</th><th>Item</th><th>Owed</th><th>Paid</th><th>Paid date</th></tr></thead><tbody>'+
          items.map(row=>'<tr><td>'+esc(row.job)+(row.jobName?' '+esc(row.jobName):'')+'</td><td>'+esc(row.component)+'</td><td>'+fmt(row.earned)+
            '</td><td>'+fmt(row.paid)+'</td><td>'+esc(row.paidDate||'')+'</td></tr>').join('')+'</tbody></table></div>':'')+'</details>';
    }
    const history=[...periods].sort(([a],[b])=>b.localeCompare(a)).map(([month,entries])=>{
      const people=new Map();
      if(month===current||month===last)people.set('Tom Mitchell',[]);
      for(const row of entries){
        const raw=String(row.payee||'').trim(),who=/^tom(?: mitchell)?$/i.test(raw)?'Tom Mitchell':raw||'Unassigned';
        if(!people.has(who))people.set(who,[]);
        people.get(who).push(row);
      }
      return '<details class="section31"'+([current,last].includes(month)?' open':'')+'><summary>'+esc(month)+'</summary>'+
        ([...people].map(([name,items])=>person(name,items)).join('')||'<p>No calculations for this month.</p>')+'</details>';
    }).join('');
    const projections=(data.projections||[]).filter(row=>/^[0-9]{4}-[0-9]{2}$/.test(row.month)&&row.month>current&&Number.isFinite(row.amount));
    return '<h2>Commissions</h2>'+history+(projections.length?'<section><h2>Projections</h2><div class="card-grid31">'+
      projections.map(row=>'<article class="card"><h3>'+esc(row.payee)+' · '+esc(row.month)+'</h3>'+fact18('Projected',fmt(row.amount))+fact18('Job',row.job)+'</article>').join('')+'</div></section>':'');
  };
})();

(() => {
  const content=V.marketing_content;
  V.marketing_content=async()=>{
    const [html,health]=await Promise.all([content(),boardRead18('content/meta-status35.json').catch(()=>null)]);
    return (health?.state==='failed'?'<article class="card" data-tone35="red"><h3>Facebook and Instagram</h3><p>'+esc(health.reason)+'</p></article>':'')+html;
  };
})();

/* Keep the Tool Accounts record and its existing actions, presented as one table. */
(() => {
  const previous=V.hr_tools;
  V.hr_tools=async()=>{
    const doc=new DOMParser().parseFromString(await previous(),'text/html');
    const heading=[...doc.body.querySelectorAll('h2')].find(node=>/^Accounts/.test(node.textContent.trim()));
    if(!heading)return doc.body.innerHTML;
    const cards=[];
    for(let node=heading.nextElementSibling;node?.matches('.card');node=node.nextElementSibling)cards.push(node);
    if(!cards.length)return doc.body.innerHTML;
    const wrap=doc.createElement('div');wrap.className='hr-tool-table37';
    const table=doc.createElement('table');
    table.innerHTML='<thead><tr><th>Employee</th><th>Owed</th><th>Available / deduction</th><th>Use of cap</th><th>Details and actions</th></tr></thead><tbody></tbody>';
    const tbody=table.tBodies[0];
    for(const card of cards){
      const tr=doc.createElement('tr');
      if(card.matches('.bad,.flag'))tr.dataset.tone35='red';
      for(const value of [card.querySelector('.row .t')?.textContent||'',card.querySelector('.row .amt')?.textContent||'',card.querySelector('.s')?.textContent||'']){
        const td=doc.createElement('td');td.textContent=value.trim();tr.append(td);
      }
      const usage=doc.createElement('td');usage.innerHTML=card.querySelector('.bar')?.outerHTML||'';tr.append(usage);
      const cell=doc.createElement('td'),details=doc.createElement('details'),summary=doc.createElement('summary');
      summary.textContent='View / actions';details.append(summary,card);cell.append(details);tr.append(cell);tbody.append(tr);
    }
    wrap.append(table);heading.after(wrap);
    const source=[...doc.body.querySelectorAll('.muted')].find(node=>/^From Tool_Account_Master/i.test(node.textContent.trim()));
    if(source){
      const notes=doc.createElement('details');notes.className='board-notes35';
      notes.innerHTML='<summary>Board notes</summary>';
      notes.append(source);
      doc.body.append(notes);
    }
    return '<div class="tool-accounts37">'+doc.body.innerHTML+'</div>';
  };
})();

/* Field reports keep their records and actions in an evenly sized report grid. */
(() => {
  const previous=V.construction_field;
  V.construction_field=async()=>{
    const doc=new DOMParser().parseFromString(await previous(),'text/html');
    const cards=[...doc.body.querySelectorAll(':scope > .field-report-current')];
    if(cards.length){
      const grid=doc.createElement('div');grid.className='field-grid37';
      cards[0].before(grid);grid.append(...cards);
    }
    const summary=doc.body.querySelector(':scope > .kpis');
    const source=[...summary?.children||[]].find(node=>/Pulled\s*\(PC/i.test(node.textContent));
    if(source){
      let notes=doc.body.querySelector(':scope > details.board-notes35');
      if(!notes){notes=doc.createElement('details');notes.className='board-notes35';notes.innerHTML='<summary>Board notes</summary><ul></ul>';doc.body.append(notes);}
      const item=doc.createElement('li');item.textContent=source.textContent.trim();notes.querySelector('ul').append(item);source.remove();
    }
    return doc.body.innerHTML;
  };
})();

/* Keep the source task in Completed when moving it to another To Do list. */
(() => {
  const previous=V.command_todo;
  V.command_todo=async()=>{
    const html=await previous();
    if(!CCProfiles.owner())return html;
    const lists=(await L.lists()).value||[];
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const actions of doc.body.querySelectorAll('.todo-actions37')){
      const task=actions.querySelector('[data-x="tdate"]');
      if(!task)continue;
      const targets=lists.filter(list=>list.id!==task.dataset.list);
      if(!targets.length)continue;
      const select=doc.createElement('select');select.setAttribute('aria-label','Move task to list');
      select.dataset.moveList37=task.dataset.id;
      select.innerHTML='<option value="">Move to list…</option>';
      for(const list of targets){const option=doc.createElement('option');option.value=list.id;option.textContent=list.displayName;select.append(option);}
      const button=doc.createElement('button');button.type='button';button.className='btn';button.textContent='Move list';
      button.dataset.x='moveTodo37';button.dataset.list=task.dataset.list;button.dataset.id=task.dataset.id;
      actions.append(select,button);
    }
    return doc.body.innerHTML;
  };
  X.moveTodo37=async(d,button)=>{
    if(!CCProfiles.owner())throw Error('This task belongs to another board account.');
    const targetId=button.parentElement.querySelector('[data-move-list37]')?.value;
    if(!targetId)throw Error('Choose the destination list first.');
    const lists=(await L.lists()).value||[];
    if(!lists.some(list=>list.id===targetId&&list.id!==d.list))throw Error('Refresh the list selection.');
    const sourceTasks=(await L.tasks(d.list)).value||[];
    const original=sourceTasks.find(task=>task.id===d.id&&task.status!=='completed');
    if(!original)throw Error('Refresh this task before moving it.');
    if(original.hasAttachments)throw Error('This task has attachments. Move it in Microsoft To Do to keep its files attached.');
    const source='/me/todo/lists/'+encodeURIComponent(d.list)+'/tasks/'+encodeURIComponent(d.id);
    const destination='/me/todo/lists/'+encodeURIComponent(targetId)+'/tasks';
    const marker='Source task: '+d.list+'/'+d.id;
    const existing=((await L.tasks(targetId)).value||[]).find(task=>task.body?.content?.includes(marker));
    const payload={};
    for(const key of ['title','importance','dueDateTime','startDateTime','recurrence','isReminderOn','reminderDateTime','categories'])
      if(original[key]!=null)payload[key]=original[key];
    payload.body={contentType:original.body?.contentType||'text',content:(original.body?.content||'')+'\n\n'+marker};
    const copied=existing||await g(destination,{method:'POST',body:payload});
    const target=destination+'/'+encodeURIComponent(copied.id);
    for(const collection of ['checklistItems','linkedResources']){
      const [sourceRows,targetRows]=await Promise.all([g(source+'/'+collection),g(target+'/'+collection)]);
      const fields=collection==='checklistItems'?['displayName','isChecked']:['applicationName','displayName','externalId','webUrl'];
      const present=(targetRows.value||[]).map(item=>fields.map(key=>item[key]||'').join('\u0000'));
      for(const item of sourceRows.value||[]){
        const signature=fields.map(key=>item[key]||'').join('\u0000');
        const match=present.indexOf(signature);
        if(match>=0){present.splice(match,1);continue;}
        const body=Object.fromEntries(fields.filter(key=>item[key]!=null).map(key=>[key,item[key]]));
        await g(target+'/'+collection,{method:'POST',body});
      }
    }
    const confirmed=await g(target);
    if(confirmed.title!==original.title||!confirmed.body?.content?.includes(marker))
      throw Error('The destination task was not confirmed. The original remains open.');
    await g(source,{method:'PATCH',body:{status:'completed'}});
    delete mem['tasks.'+d.list];delete mem['tasks.'+targetId];delete mem.todoBoard1204;
    toast('Moved to '+lists.find(list=>list.id===targetId).displayName+'. Original kept in Completed.');
    await render();
  };
})();
