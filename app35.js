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

  const technical='.cc-route-asof,.source-age27,.source31,.report1204,.report-asof1204,.band24-source-errors';
  function boardNotes(root){
    const notes=[...root.querySelectorAll(technical)].filter(node=>
      !node.closest('.board-notes35')&&!node.matches('.band24-source-errors')&&
      !node.querySelector('button, input, select, textarea')&&
      !node.closest('thead,td')&&node.textContent.trim().length);
    for(const node of root.querySelectorAll('.card > .s,.card > small,.kpi-group21 > .muted,.section31 > .muted')){
      if(node.children.length||node.closest('.board-notes35')||!node.textContent.trim())continue;
      if(/^(?:source(?:\s*[:·]| writer)|writer\s*:|input(?:s)?\s*:|last (?:source|export|successful pull)?\s*(?:refresh|recheck|checked)|pulled\s*\(pc|feed path\s*:)/i.test(node.textContent.trim()))notes.push(node);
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
      if(existing.has(text)){node.hidden=true;continue;}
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
    const content=view.querySelector(':scope > .drawer-shell18 > .drawer-main18')||view;
    boardNotes(content);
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
  window.CCBoard35={frozen,legacyTool,polish};
})();

/* A persistent section menu and ordinary in-flow side panels. */
(() => {
  const nav=document.getElementById('sub');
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
    nav.querySelector('.secondary-handle35')?.setAttribute('aria-expanded',String(opened));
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
      if(exact.length)return exact.map(node=>({node,label:node.dataset.chatJump35}));
    }
    if(['command/admin','construction/todo','service/todo'].includes(key)){
      const filters=[...root.querySelectorAll('.todo-chips27 button,[data-owner-jump35],.management-people35 button')];
      if(filters.length)return filters.map(node=>({node,label:text(node),run:()=>node.click()}));
    }
    if(key.endsWith('/materials')){
      return [...root.querySelectorAll('details.lead-group27')].map(node=>({node,label:text(node.querySelector(':scope > summary')).replace(/\s+\(\d+\)$/,'')}));
    }
    if(/\/(?:reports|field|visits|maintenance)$/.test(key)){
      const records=[...root.querySelectorAll('[data-report-jump35]')];
      if(records.length)return records.map(node=>({node,label:node.dataset.reportJump35,day:node.dataset.reportDay35}));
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
    const caps=()=>{const head=document.createElement('div');head.className='jump-ends35';head.append(button('Top',top),button('Bottom',bottom));return head;};
    list.append(caps());
    const days=new Map();
    for(const {node,label,note,day,run} of items){
      const entry=button(label,run||(()=>scrollToNode(node)),note);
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
      }else list.append(entry);
    }
    list.append(caps());container.append(list);
  }
  function buildNav(){
    if(!nav)return;
    for(const extra of nav.querySelectorAll('.jump-menu34,.secondary-handle35,.jump-list35'))extra.remove();
    if(CCBoard35.frozen()){
      document.body.removeAttribute('data-secondary-open35');
      return;
    }
    let pages=nav.querySelector('.secondary-pages35');
    if(!pages){
      pages=document.createElement('div');pages.className='secondary-pages35';pages.id='secondary-pages35';
      pages.append(...nav.querySelectorAll(':scope > button[data-s]'));
      nav.append(pages);
    }
    if(opened===undefined)opened=isDesktop();
    const handle=button(isDesktop()?'Section menu':(names18[cur.tab]||'Section')+' pages',()=>setOpen(!opened));
    handle.className='btn secondary-handle35';
    handle.setAttribute('aria-controls',pages.id);
    nav.prepend(handle);
    jumpMenu(nav);
    setOpen(opened);
  }
  const paint=paintNav;
  paintNav=function(...args){const result=paint.apply(this,args);buildNav();return result;};
  const renderPage=render;
  render=async function(...args){await renderPage.apply(this,args);buildNav();};
  if(header)new ResizeObserver(()=>document.body.style.setProperty('--r35-header-height',header.getBoundingClientRect().height+'px')).observe(header);
  matchMedia('(min-width: 900px)').addEventListener('change',()=>{setOpen(isDesktop());buildNav();});
  window.CCLayout35={buildNav};
})();
