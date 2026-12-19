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
