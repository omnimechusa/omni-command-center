/* Shared mail composition and private Sales lead inputs. */
(() => {
  'use strict';
  const ui = window.CCUI;
  // Preserve sender ink only when it is legible on white. Never rewrite outgoing HTML.
  const ink=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  function paper(node){
    if(!node.querySelectorAll)return;
    for(const el of [node,...node.querySelectorAll('[style*="color" i],font[color]')]){
      if(!el.closest?.('.mailbody,.quote,.signature24'))continue;
      const color=el.style?.color||el.getAttribute('color');
      el.style?.removeProperty('--mail-ink');
      if(!color||!CSS.supports('color',color)||/var\(|inherit|currentcolor/i.test(color))continue;
      ink.fillStyle='white';ink.fillRect(0,0,1,1);ink.fillStyle=color;ink.fillRect(0,0,1,1);
      const [r,g,b]=Array.from(ink.getImageData(0,0,1,1).data,v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      if(1.05/(.05+.2126*r+.7152*g+.0722*b)>=4.5)el.style.setProperty('--mail-ink',ink.fillStyle);
    }
  }
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1&&
      (node.closest('.mailbody,.quote,.signature24')||node.querySelector('.mailbody,.quote,.signature24')))paper(node);
  }).observe(document.body,{childList:true,subtree:true});
  const draftsUrl = 'https://outlook.office.com/mail/drafts';
  const escape = value => esc(String(value ?? ''));
  const markup = html => new DOMParser().parseFromString(html, 'text/html');
  const field = (label, element) => {
    const wrapper = document.createElement('label');
    wrapper.append(label, element);
    return wrapper.outerHTML;
  };
  const input = (key, value = '') => {
    const node = document.createElement('input');
    node.setAttribute(key, '');
    node.setAttribute('value', String(value || ''));
    return node;
  };
  const firstName = name => String(name || '').trim().match(/^[\p{L}][\p{L}'’\-]*(?=\s|$)/u)?.[0] || '';
  const greeting = name => (firstName(name) ? 'Hi ' + firstName(name) : 'Hi') + ',';
  const withGreeting = (body, name) => {
    const text = CCSignature.cleanBody(body);
    if (!text) return '';
    const hello = /^(?:hi|hello|hey)(?:\s+[^,\n!]+)?[,!]\s*/i.exec(text);
    if (hello && !firstName(name) && /^hi /i.test(hello[0])) return text;
    return greeting(name) + '\n\n' + (hello ? text.slice(hello[0].length) : text);
  };
  const signatureName = kind => kind === 'billing' ? 'Accounts Receivable (Outlook)' : kind === 'mailbox' ? 'Your Outlook signature' : 'Tom Mitchell (Outlook)';

  function EmailCard({title, description, context = '', fields = '', actions = '', signature = 'tom', delivery = '', draftUrl = draftsUrl}) {
    const receipt = '<div class="cc-email-receipt">' +
      (signature ? '<span>Signature: ' + escape(signatureName(signature)) + '</span>' +
        '<button class="btn cc-email-preview" type="button" data-cc-signature="' + escape(signature) + '">Preview signature</button>' : '') +
      (delivery ? '<span>' + escape(delivery) + '</span>' : '') +
      (draftUrl ? '<a href="' + escape(draftUrl) + '" target="_blank" rel="noopener">Outlook Drafts</a>' : '') + '</div>';
    return ui.ItemCard({
      title, description:'',
      bubbles:description?ui.bubbles(String(description).split(/\s*(?:\u00b7|\u00c2\u00b7)\s*/).map(text=>({text,tone:'plain'})),true):'',
      body: '<div class="cc-email">' + context + (fields ? '<div class="cc-email-fields">' + fields + '</div>' : '') + receipt + '</div>',
      actions
    });
  }

  function replace(node, data) {
    const card = markup(EmailCard(data)).body.firstElementChild;
    if (!card) return;
    card.classList.add('cc-email-card');
    card.classList.toggle('card', node.classList.contains('card'));
    for (const attr of node.attributes) if (attr.name === 'id' || attr.name.startsWith('data-')) card.setAttribute(attr.name, attr.value);
    node.replaceWith(card);
    return card;
  }


  // Partition one sanitized body. Never rebuild a reply from these display fragments.
  function threadParts(html,unique){
    const doc=markup(html),root=doc.body;
    const walker=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let text='',nodes=[];
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      nodes.push([text.length,n]);text+=n.data;
    }
    const cuts=[];
    const add=pos=>{
      if(pos<=0||pos>=text.length||cuts.some(c=>c.pos===pos))return;
      const [start,node]=nodes.find(([i,n])=>i+n.length>pos);
      let at=node,offset=pos-start;
      if(!offset){
        while(at.parentNode!==root&&!at.previousSibling)at=at.parentNode;
        const header=node.parentElement.closest('[id$="divRplyFwdMsg" i]');
        if(header&&/^From\s*:/i.test(header.textContent.trimStart())&&header.textContent.trimStart().startsWith(text.slice(pos,pos+46)))at=header;
        offset=Array.prototype.indexOf.call(at.parentNode.childNodes,at);at=at.parentNode;
      }
      cuts.push({at,offset,pos});
    };
    const pattern=/From\s*:(?=[^]{0,420}?Sent\s*:[^]{0,290}?To\s*:)/gi;
    for(const match of text.matchAll(pattern))add(match.index);
    const own=unique?.content?markup(sanitize(unique.content)).body.textContent.trim():'';
    if(own){
      let i=0,ok=true;
      for(const c of own.replace(/\s/g,'').split('')){
        while(/\s/.test(text[i]||''))i++;
        if(text[i++]!==c){ok=false;break;}
      }
      if(ok&&text.slice(i).trim()&&(!cuts.length||text.slice(i,cuts[0].pos).trim().length>80))add(i);
    }
    if(!cuts.length){
      for(const h of root.querySelectorAll('[id$="divRplyFwdMsg" i]')){
        const r=doc.createRange();r.selectNodeContents(root);r.setEndBefore(h);add(r.toString().length);
      }
    }
    if(!cuts.length)return [html];
    const positions=[{at:root,offset:0},...cuts.sort((a,b)=>a.pos-b.pos),{at:root,offset:root.childNodes.length}];
    const parts=positions.slice(1).map((end,i)=>{
      const range=doc.createRange(),begin=positions[i],box=doc.createElement('div');
      range.setStart(begin.at,begin.offset);range.setEnd(end.at,end.offset);
      box.append(range.cloneContents());return box;
    });
    return parts.map(x=>x.textContent).join('')===text?parts.map(x=>x.innerHTML):[html];
  }
  function threadBody(mail,html){
    const [latest,...history]=threadParts(html,mail.uniqueBody);
    const wrap=markup('<div class="mailbody cc-newest">'+latest+'</div><button type="button" hidden class="btn" data-expand-incoming>Show all</button>'+
      (history.length?'<details class="cc-history"><summary>Earlier messages ('+history.length+')</summary>'+history.map((part,i)=>{
        const first=markup(part).body.textContent.replace(/\s+/g,' ').trim().split(/Sent\s*:/i)[0].slice(0,80);
        return '<details><summary>'+escape(first||'Message '+(i+1))+'</summary><div class="mailbody">'+part+'</div></details>';
      }).join('')+'</details>':''));
    for(const img of wrap.querySelectorAll('img')){
      const url=img.getAttribute('src')||'';
      img.removeAttribute('srcset');img.removeAttribute('src');
      img.dataset.mailSrc=url;img.alt='image';img.referrerPolicy='no-referrer';
    }
    return wrap.body.innerHTML;
  }
  const watching=new Map();
  function imageLabel(img){const tag=document.createElement('small');tag.className='cc-image-label';tag.setAttribute('aria-label','image');img.replaceWith(tag);}
  const inSight=new IntersectionObserver(async entries=>{
    for(const entry of entries){
      const host=entry.target,record=watching.get(host);
      if(!record||!entry.isIntersecting)continue;
      inSight.unobserve(host);
      const images=[...host.querySelectorAll('img[data-mail-src]')];
      const active=()=>host.isConnected&&record.epoch===CCProfiles.epoch&&watching.has(host);
      const cid=value=>String(value||'').replace(/^cid:|[<>]/gi,'').toLowerCase();
      const inline=new Map();
      for(const img of images){
        img.onerror=()=>imageLabel(img);
        const value=img.dataset.mailSrc;
        if(/^cid:/i.test(value)){
          const key=cid(value);if(!inline.has(key))inline.set(key,[]);inline.get(key).push(img);
        }else if(/^https?:|^data:image\/(png|gif|webp|jpeg);/i.test(value))img.src=value;
        else imageLabel(img);
      }
      if(!inline.size||!active())continue;
      try{
        let url='/me/messages/'+encodeURIComponent(record.id)+'/attachments?$top=10';
        const seen=new Set();
        while(active()&&url&&inline.size&&!seen.has(url)){
          seen.add(url);const page=await g(url,{cache:'no-store'});
          if(!active())break;
          for(const file of page.value||[]){
            const key=cid(file.contentId);
            if(!inline.has(key)||!/^image\/(jpeg|jpg|png|gif|bmp|webp)$/i.test(file.contentType)||!file.contentBytes)continue;
            const bytes=Uint8Array.from(atob(file.contentBytes),c=>c.charCodeAt(0));
            const object=URL.createObjectURL(new Blob([bytes],{type:file.contentType}));
            record.urls.push(object);for(const img of inline.get(key))img.src=object;
            inline.delete(key);
          }
          url=page['@odata.nextLink'];
        }
      }catch{/* An unavailable attachment gets a readable label. */}
      if(active())for(const list of inline.values())list.forEach(imageLabel);
    }
  });
  const measure=box=>{
    const button=box.nextElementSibling;
    if(button?.hasAttribute('data-expand-incoming'))button.hidden=true;
  };
  const sizes=new ResizeObserver(entries=>entries.forEach(e=>measure(e.target)));
  function watchMail(){
    for(const [host,r] of watching)if(!host.isConnected||r.epoch!==CCProfiles.epoch){
      inSight.unobserve(host);sizes.unobserve(r.box);r.urls.forEach(url=>URL.revokeObjectURL(url));watching.delete(host);
    }
    for(const host of document.querySelectorAll('.cc-email-incoming[data-message-id]')){
      if(watching.has(host))continue;
      const box=host.querySelector('.cc-newest');if(!box)continue;
      watching.set(host,{epoch:CCProfiles.epoch,id:host.dataset.messageId,urls:[],box});
      sizes.observe(box);inSight.observe(host);
    }
  }
  new MutationObserver(watchMail).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('load',e=>{const box=e.target.closest?.('.cc-newest');if(box)measure(box);},true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-expand-incoming]');if(!b)return;
    b.previousElementSibling.dataset.expanded='';b.hidden=true;
  });
  function inboxCard(card) {
    const key = card.dataset.card, mail = RQ.cards[key];
    const body = card.querySelector('[data-rqt]');
    if (!mail || !body) return;
    const title = mail.subject || '(No subject)';
    const head = card.querySelector('.reply-heading26');
    const original = card.querySelector('details.fold');
    const status = head?.querySelector('.pill')?.textContent.trim();
    const to = input('data-cc-reply-to', mail.from);
    const subject = input('data-cc-reply-subject', /^re:\s/i.test(title) ? title : 'Re: ' + title);
    const actions = card.querySelector('[data-x="rqreply"], [data-x="saveDraft24"]')?.closest('.acts');
    if (actions) {
      for (const control of actions.querySelectorAll('[data-x="rqreply"]')) {
        control.textContent = control.dataset.kind === 'replyAll' ? 'Draft reply all' : 'Draft reply';
      }
    }
    // Existing suggestions and manual edits are the original reply source.
    if (RQ.edit[mail.imid] == null) body.textContent = mail.draft||mail.options?.length?body.value:'';
    if(mail.needsFact){
      body.textContent='';body.value='';
      actions?.querySelectorAll('[data-x="rqdraft"],[data-x="rqreply"],[data-x="saveDraft24"]').forEach(n=>n.remove());
    }
    if(!mail.needsFact&&mail.needsReply!==false&&!body.textContent.trim()&&actions&&!actions.querySelector('[data-x="rqdraft"]'))actions.insertAdjacentHTML('beforeend','<button class="btn" data-x="rqdraft" data-c="'+escape(key)+'">Have Claude draft it</button>');

    head?.remove();
    original?.remove();
    body.remove();
    actions?.remove();
    card.querySelector('.signature24')?.remove();
    const incoming = original?.querySelector('.quote');
    const metadata=ui.headerFacts({date:mail.received,person:mail.fromName||mail.from,customer:mail.customer,department:mail.department})+ui.bubbles([{text:status},{text:mail.folder?.name},{text:mail.needsReply===true?'Needs reply':''},{text:mail.whyMatters||mail.why},{text:mail.folderWhy?'Suggested folder: '+(mail.folder?.name||'')+': '+mail.folderWhy:''},{text:mail.hasAttachments?'Attachments':''}],true);
    const context = metadata+(mail.needsFact?ui.bubbles([{text:mail.needsFact,tone:'amber'}])+'<div class="acts">'+
      (mail.answerChoices?.length>=2?mail.answerChoices.slice(0,3):['Yes','No','I need to check']).map(answer=>'<button class="btn" data-x="rqdraft" data-c="'+escape(key)+'" data-answer="'+escape(answer)+'">'+escape(answer)+'</button>').join('')+'</div>':'')+(incoming ? '<section class="cc-email-incoming" data-message-id="'+escape(mail.gid)+'"><h4>'+(mail.ownSent?'Your sent message':'Incoming message')+'</h4>' +
      threadBody(mail,incoming.innerHTML) + (original.querySelector('.acts')?.outerHTML || '') + '</section>' : '') + card.innerHTML;
    const data = {
      title:[mail.jobNumber?'#'+mail.jobNumber:'',mail.job||mail.jobName,title].filter(Boolean).join(' '), description: '',
      context, fields: field('To', to) + field('Subject', subject) + field('Reply', body),
      actions: actions?.outerHTML || '', signature: CCProfiles.owner() ? 'tom' : 'mailbox',
      delivery: 'Replies are saved to Outlook with this signature.'
    };
    if (card.tagName === 'DETAILS') {
      const summary = card.querySelector(':scope > summary');
      if (summary) {
        data.context = data.context.replace(summary.outerHTML, '');
        const holder = document.createElement('div');
        card.replaceChildren(summary, holder);
        card.dataset.ccEmailFrame = '';
        replace(holder, data);
        return;
      }
    }
    replace(card, data);
  }

  function contextFacts(card){
    const nodes=[...card.querySelectorAll(':scope > .s')].filter(n=>!n.querySelector('a,input,button,textarea')&&n.textContent.length<135);
    const facts=nodes.flatMap(n=>n.textContent.trim().split(/\s+·\s+/).map(text=>({text,tone:/late|overdue/i.test(text)?'bad':'plain'})));
    if(facts.length){
      nodes[0].insertAdjacentHTML('beforebegin',CCUI.bubbles(facts,true));
      nodes.forEach(n=>n.remove());
    }
  }
  function contactFields(card,fields,address,message){
    const source=address&&card.dataset.contactSource?CCUI.bubbles([{text:'Contact from '+card.dataset.contactSource,tone:'plain'}]):'';
    if(address&&String(message||'').trim())return source+fields;
    const note=address?'No email found':'No contact on file';
    return source+CCUI.bubbles([{text:note,tone:'amber'}])+'<details class="contact-lookup"><summary class="btn">Find contact</summary><p>Check the original thread, BuildOps contact or job folder before using an address.</p>'+fields+'</details>';
  }
  function followupCard(card) {
    const compose = card.querySelector('.followup-compose31');
    if (!compose) return;
    const titleNode = card.querySelector('.t,h3');
    const title = titleNode?.textContent.trim() || 'Follow-up';
    const fields = [...compose.querySelectorAll('label')].map(node => node.outerHTML).join('');
    const actions = [compose.querySelector('.acts')?.innerHTML, ...[...card.querySelectorAll(':scope > .acts')].map(row => {
      const controls = row.innerHTML;
      row.remove();
      return controls;
    })].filter(Boolean).join('');
    const result = compose.querySelector('[role="status"]')?.outerHTML || '';
    compose.remove();
    titleNode?.remove();
    contextFacts(card);
    replace(card, {title, context: card.innerHTML + result, fields:contactFields(card,fields,compose.querySelector('input[type=email]')?.value,compose.querySelector('textarea')?.value), actions,
      signature: CCProfiles.owner() ? 'tom' : 'mailbox', delivery: 'Send and Save draft both include this signature.'});
  }

  function reviewCard(card) {
    const title = card.querySelector('.t')?.textContent.trim() || 'Review request';
    const description = card.querySelector('.s')?.textContent.trim();
    const form = card.querySelector('.form'), body = card.querySelector('[data-mk^="mrb_"]');
    const send = card.querySelector('[data-x="mrevsend"]');
    const actions = (card.querySelector('.acts')?.innerHTML || '') +
      (send && isTomMailbox() && !card.hasAttribute('data-review-focus59') ? '<button class="btn" data-x="reviewDraft38" data-id="' + escape(send.dataset.id) + '">Save draft</button>' : '');
    if (!form || !body) return;
    const fields = form.innerHTML + field('Message', body);
    const context = card.hasAttribute('data-review59') ? (card.querySelector('[data-review-facts59]')?.outerHTML || '') +
      (card.querySelector('.fold')?.outerHTML || '') + (card.querySelector('[data-review-status59]')?.outerHTML || '') : card.querySelector('.fold + .p')?.outerHTML || '';
    replace(card, {title, fields, actions, context: CCUI.bubbles([{text:description,tone:'plain'}])+context, delivery: 'Send and Save draft include this signature.'});
  }

  function collectionCard(card) {
    const body = card.querySelector('[data-collections-body34]');
    const subject = card.querySelector('[data-collections-subject34]');
    const title = card.querySelector('h3')?.textContent.trim() || 'Invoice follow-up';
    const to = input('data-cc-collections-to',card.dataset.recipient);
    body.textContent = greeting(card.dataset.given) + '\n\n' + body.value.replace(/^Could you confirm/i, 'Can you please confirm').replace(/\s+Thanks!$/i, '');
    const actions = card.querySelector('.acts');
    const button = actions?.querySelector('[data-x="collectionsDraft34"]');
    if (button) button.dataset.x = 'billingDraft38';
    card.querySelector('h3')?.remove();
    const originalLabels=[subject.closest('label'),body.closest('label')];
    const fields = field('To', to) + field('Subject', subject) + field('Message', body);
    originalLabels.forEach(el=>el?.remove());
    subject.closest('label')?.remove();
    body.closest('label')?.remove();
    actions?.remove();
    contextFacts(card);
    replace(card, {title, context: card.innerHTML, fields:contactFields(card,fields,to.value,body.value), actions: actions?.outerHTML || '', signature: 'billing',
      delivery: 'Save draft includes the billing signature and opens it for review in Outlook.'});
  }

  function serviceComposers(root) {
    if (cur.tab !== 'sales' || sub() !== 'service') return;
    for (const section of root.querySelectorAll('.section31,details[data-fold24]')) {
      const label = section.querySelector(':scope > h2,:scope > summary')?.textContent.trim();
      if (!/^(?:Follow-ups|Quotes|Sent agreements)$/i.test(label || '')) continue;
      let agreement = /agreement/i.test(label);
      for (const child of [...section.children]) {
        if (child.tagName === 'H3') agreement = /agreement/i.test(child.textContent);
        if (!child.matches('article.card:not(.cc-email-card)')) continue;
        const title = child.querySelector('h3,.t,h4,strong')?.textContent.trim();
        if (!title) continue;
        const subject = input('data-cc-service-subject','');
        const to = input('data-cc-service-to');
        const body = document.createElement('textarea');
        body.setAttribute('data-cc-service-body', '');
        body.textContent = '';
        for (const control of [subject, to, body]) control.readOnly = !CCSales31.canEdit();
        const fields = field('To', to) + field('Subject', subject) + field('Message', body);
        child.querySelector('h3')?.remove();
        replace(child, {title, context:child.innerHTML, fields,
          actions:CCSales31.canEdit() ? '<button class="btn" data-x="threadDraft44" data-id="'+escape(child.dataset.id||title)+'">Have Claude draft it</button><button class="btn pri" data-x="serviceDraft38">Save draft</button>' : '',
          signature:CCProfiles.owner() ? 'tom' : 'mailbox', delivery:'Save draft includes this signature.'});
      }
    }
  }

  function bidFrames(root) {
    if (cur.tab !== 'sales') return;
    for (const row of root.querySelectorAll('.kpis:not(.cc-email-card *)')) {
      const values = [...row.children].map(tile => {
        const number = tile.querySelector('.v,.n,b,strong')?.textContent.trim();
        const label = tile.querySelector('.l,small,.s')?.textContent.trim();
        return number && label ? {number,label:label === 'Bids' ? 'Bids in this view' : label} : null;
      });
      if (values.length && values.every(Boolean)) row.replaceWith(markup(ui.Stats(values.map(tile => ui.StatTile(tile.number, tile.label)))).body.firstElementChild);
    }
    for (const field of root.querySelectorAll('textarea[data-bt], textarea[data-bidt], button[data-x="bid"]')) {
      const card = field.closest('.card:not(.item38)');
      const head = card?.querySelector(':scope > .row');
      const title = head?.querySelector('.t');
      if (!card || !title) continue;
      const description = head.querySelector('.s')?.textContent;
      const date = head.querySelector('.amt')?.textContent, due = head.querySelector('.center .s')?.textContent;
      const actions = card.querySelector(':scope > .acts');
      const actionHtml = actions?.innerHTML || '';
      const name = title.textContent.trim();
      const fact = [date,due].filter(Boolean).join(' · ');
      head.remove();
      actions?.remove();
      card.replaceWith(markup(ui.JobCard({
        title:name, description, status:fact, body:card.innerHTML, actions:actionHtml,
        tone:card.classList.contains('bad') ? 'red' : card.classList.contains('flag') ? 'amber' : ''
      })).body.firstElementChild);
    }
  }

  function emailFrames(root) {
    for (const card of root.querySelectorAll('[data-card]:not(.cc-email-card):not([data-cc-email-frame])')) inboxCard(card);
    for (const card of root.querySelectorAll('[data-followup31]:not(.cc-email-card)')) followupCard(card);
    for (const form of root.querySelectorAll(':is([data-mk^="mrb_"], [data-collections-body34]):not(.cc-email-card *)')) {
      const card = form.closest('.card');
      if (!card) continue;
      if (form.hasAttribute('data-collections-body34')) collectionCard(card);
      else reviewCard(card);
    }
    for(const card of root.querySelectorAll('.cc-email-card')){
      for(const n of card.querySelectorAll('.p:has(>b),.seg [data-x="rqopt"]')){
        if(n.closest('.mailbody,.cc-email-incoming,.cc-email-fields,[contenteditable]')||n.querySelector('.facts44'))continue;
        n.innerHTML=ui.bubbles([{text:n.textContent.trim(),tone:'plain'}],true);
      }
      ui.bubbleFacts(card);
    }
    serviceComposers(root);
    bidFrames(root);
  }

  X.threadDraft44=async(d,button)=>{
    if(!CCSales31.canEdit())throw Error('Sales is read only.');
    if(!d.id)throw Error('A bid or quote reference is required.');
    button.disabled=true;
    try{
      await qAdd('email','followup-'+d.id,'Draft a sales follow-up','Find the exact sent thread for this bid, agreement or quote reference: '+d.id+'. Read it first. Save only a new thread-specific follow-up with conversationId on this board. Never use a folder name. No thread means leave empty. No Outlook write or send.');
      button.textContent='Draft requested';
    }catch(error){button.disabled=false;throw error}
  };
  const previousReviewCard = revCard;
  revCard = (review, link) => previousReviewCard({
    ...review, body:withGreeting(review.body, review.contactName)
  }, link);
  const previousCopy = X.fucopy;
  X.fucopy = async (data, button) => {
    const field = button?.closest('.cc-email-card')?.querySelector('[data-followup-body31]');
    if (!field) return previousCopy(data, button);
    await navigator.clipboard.writeText(field.value);
    toast('Follow-up copied.');
  };

  const billingPath='finance/billing-signature38.json';
  const billingAllowed=()=>CCProfiles.owner()&&CCOwner22.boardIdentity()===CCSignature.mailbox;
  const previousCollections=V.finance_collections;
  V.finance_collections=async function(...args){
    const html=await previousCollections.apply(this,args);
    return billingAllowed()?'<button type="button" class="btn" data-x="setupBilling38">Billing signature</button>'+html:html;
  };
  X.setupBilling38=async()=>{
    if(!billingAllowed())return;
    const epoch=CCProfiles.epoch;
    const existing=await boardRead18(billingPath).catch(error=>{
      if(/404|itemNotFound/i.test(error.message))return null;
      throw error;
    });
    CCProfiles.stable(epoch);
    const fields=[['title','Role','text'],['company','Company','text'],['website','Website','text'],['phone','Office phone','tel'],['email','Email','email']];
    sheet('<h2>Accounts Receivable</h2><p>Use the approved billing contact. This changes the signature on future collection drafts. It does not change the sending mailbox.</p>'+
      '<form id="billing-identity38" class="cc-email-fields">'+fields.map(([key,label,type])=>
       '<label>'+label+'<input type="'+type+'" name="'+key+'" required maxlength="100" value="'+escape(existing?.[key]||'')+'"></label>').join('')+
       '<button class="btn" type="submit">Save billing signature</button><p role="status"></p></form>');
    const form=document.getElementById('billing-identity38');
    form.onsubmit=async e=>{
      e.preventDefault();
      const message=form.querySelector('[role="status"]'),button=form.querySelector('button');
      const profile=Object.fromEntries(fields.map(([key])=>[key,form.elements.namedItem(key).value.trim()]));
      if(!validBilling40(profile)){
        message.textContent='Enter the role, company, website, phone and email.';return;
      }
      button.disabled=true;
      try{
        CCProfiles.stable(epoch);if(!billingAllowed())return;
        if(existing)await rpcOp('write',{path:'boards/finance/billing-signature38-backup-'+Date.now()+'.json',content:JSON.stringify(existing)});
        CCProfiles.stable(epoch);
        await rpcOp('write',{path:'boards/'+billingPath,content:JSON.stringify(profile)});
        CCProfiles.stable(epoch);
        delete mem['r18.'+billingPath];
        message.textContent='Saved.';
        const preview=document.createElement('button');
        preview.className='btn';preview.type='button';preview.dataset.ccSignature='billing';
        preview.textContent='Preview';form.append(preview);
      }catch{message.textContent='The signature could not be saved. Check your SharePoint connection.';button.disabled=false;}
    };
  };
  function validBilling40(p) {
    return p && ['title','company','website','phone','email'].every(k=>typeof p[k]==='string' && p[k].trim() && !/[\r\n]/.test(p[k])) &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(p.website) && /^(?:O-)?[+().\d\s-]{7,25}$/.test(p.phone) &&
      /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(p.email);
  }
  async function billingSignature() {
    if(!billingAllowed())throw Error('Billing is restricted to the owner.');
    const profile=await boardRead18(billingPath).catch(()=>null);
    if(!validBilling40(profile))throw Error('Open Billing signature to confirm the billing details.');
    const {title,company,website,phone,email}=profile;
    const link=(href,text)=>'<a href="'+escape(href)+'">'+escape(text)+'</a>';
    return '<div id="Signature" style="font-family:Calibri,Arial,sans-serif;font-size:11pt">'+
      ['<strong>'+escape(title)+'</strong>',escape(company),link('https://'+website,website),
       link('tel:'+phone.replace(/[^\d+]/g,''),phone),link('mailto:'+email,email)].join('<br>')+'</div>';
  }

  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-cc-signature]');
    if (!button) return;
    const kind = button.dataset.ccSignature, epoch = CCProfiles.epoch;
    button.disabled = true;
    const load = kind === 'billing' ? billingSignature :
      kind === 'mailbox' ? () => CCTeamData24.signature() : () => tomSignature.load();
    Promise.resolve().then(load).then(html => {
      if (epoch === CCProfiles.epoch && button.isConnected) sheet('<h2>' + escape(signatureName(kind)) +
        '</h2><div class="mailbody cc-email-signature-preview">' + (html ? (kind==='billing'?sanitize(html):CCSignature.preview(html)) : 'Signature unavailable.') + '</div>');
    }).catch(error => {
      if (epoch === CCProfiles.epoch && button.isConnected) {
        const parent=button.closest('.cc-email-card')||button.parentElement;
        let errorBox=parent.querySelector('[data-signature-error]');
        if(!errorBox){errorBox=document.createElement('p');errorBox.dataset.signatureError='';errorBox.setAttribute('role','alert');parent.append(errorBox)}
        errorBox.textContent=error.message || 'Signature unavailable.';
      }
    }).finally(() => { button.disabled = false; });
  });

  const recipients = value => String(value || '').split(/[;,]/).map(s => s.trim()).filter(Boolean).map(address => {
    if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address)) throw Error('Enter a valid To address.');
    return {emailAddress:{address}};
  });
  const draftLink = draft => draft.webLink || 'https://outlook.office.com/mail/deeplink/compose/' + encodeURIComponent(draft.id);
  const scopes = () => [CCOwner22.backup() ? 'Mail.ReadWrite.Shared' : 'Mail.ReadWrite'];
  const messageBody = (body, signature) => ({contentType:'HTML', content:htmlBody(CCSignature.cleanBody(body)) + signature});
  const showDraft = draft => {
    if (!draft?.id) throw Error('Outlook did not confirm the draft.');
    sheet('<h2>Draft saved in Outlook</h2>' + source1204(draftLink(draft), 'Open draft'));
    return {result31:{status:'done',message:'Draft saved in Outlook.'}};
  };

  const inFlight = new Set();
  async function once(key, action) {
    if (inFlight.has(key)) return;
    inFlight.add(key);
    try { return await action(); }
    finally { inFlight.delete(key); }
  }
  X.billingDraft38 = async (data, button) => {
    if (!CCProfiles.owner() || CCOwner22.boardIdentity() !== CCSignature.mailbox) throw Error('Collections is restricted to Tom’s board.');
    const card = button.closest('.cc-email-card'), epoch = CCProfiles.epoch;
    const toRecipients = recipients(card.querySelector('[data-cc-collections-to]').value);
    const subject = card.querySelector('[data-collections-subject34]').value.trim();
    const body = card.querySelector('[data-collections-body34]').value.trim();
    if (!toRecipients.length || !subject || !body) throw Error('Enter a recipient, subject and message.');
    return once(epoch + ':billing:' + data.id, async () => {
      const fresh = markup(await V.finance_collections());
      const freshButton = [...fresh.querySelectorAll('[data-x="collectionsDraft34"],[data-x="billingDraft38"]')].find(node => node.dataset.id === data.id);
      if (!freshButton) throw Error('Refresh Collections. This invoice is no longer confirmed open.');
      const signature = await billingSignature();
      CCProfiles.stable(epoch);
      return showDraft(await gw('/me/messages', {
        method:'POST', body:{subject, toRecipients, body:messageBody(body, signature)}
      }, scopes(), 'Saving a collection draft'));
    });
  };
  X.serviceDraft38 = async (_data, button) => {
    CCSales31.guard();
    if (cur.tab !== 'sales' || sub() !== 'service') throw Error('Open Service Sales before saving this draft.');
    const card = button.closest('.cc-email-card'), epoch = CCProfiles.epoch;
    const toRecipients = recipients(card.querySelector('[data-cc-service-to]').value);
    const subject = card.querySelector('[data-cc-service-subject]').value.trim();
    const body = card.querySelector('[data-cc-service-body]').value.trim();
    if (!toRecipients.length || !subject || !body) throw Error('Enter a recipient, subject and message.');
    return once(epoch + ':service:' + subject, async () => {
      const signature = await CCSales31.loadSignature();
      if (!signature) throw Error('Outlook signature unavailable.');
      CCProfiles.stable(epoch);
      return showDraft(await gw('/me/messages', {
        method:'POST', body:{subject, toRecipients, body:messageBody(body, signature)}
      }, scopes(), 'Saving a Service Sales draft'));
    });
  };
  X.reviewDraft38 = async (data, button) => {
    if (!isTomMailbox()) throw Error('Sign in as Tom to save this review request.');
    const card = button.closest('.cc-email-card'), epoch = CCProfiles.epoch;
    const toRecipients = recipients(card.querySelector('[data-mk^="mrt_"]').value);
    const subject = card.querySelector('[data-mk^="mrs_"]').value.trim();
    const body = card.querySelector('[data-mk^="mrb_"]').value.trim();
    if (!toRecipients.length || !subject || !body) throw Error('Enter a recipient, subject and message.');
    return once(epoch + ':review:' + data.id, async () => {
      const {reviews,link} = await mRev();
      if (!reviews.some(review => review.id === data.id && review.status === 'proposed')) throw Error('This review request has moved on. Refresh the board.');
      if (!/^https:\/\//i.test(link)) throw Error('Add the HTTPS Google review link first.');
      if (!await tomSignature.load()) throw Error('Outlook signature unavailable.');
      CCProfiles.stable(epoch);
      return showDraft(await gw('/me/messages', {
        method:'POST', body:{subject,toRecipients,body:{contentType:'HTML',content:revHtml(body,link)}}
      }, scopes(), 'Saving a review draft'));
    });
  };

  for (const action of ['rqreply', 'saveDraft24']) {
    const existing = X[action];
    X[action] = async (data, button) => {
      const card = button.closest('.cc-email-card'), mail = RQ.cards[data.c];
      if (!card || !mail) return existing(data, button);
      const to = card.querySelector('[data-cc-reply-to]');
      const subject = card.querySelector('[data-cc-reply-subject]');
      if ((!to || to.value === to.defaultValue) && (!subject || subject.value === subject.defaultValue)) return existing(data, button);
      const text = card.querySelector('[data-rqt]')?.value.trim();
      const toRecipients = recipients(to.value);
      const subjectText = subject.value.trim();
      if (!toRecipients.length || !subjectText || !text) throw Error('Enter a recipient, subject and reply.');
      if (data.kind === 'replyAll') throw Error('Use Draft reply or Save draft for a custom recipient or subject.');
      const epoch = CCProfiles.epoch;
      return once(epoch + ':reply:' + mail.gid, async () => {
        const signature = CCProfiles.owner() ? await tomSignature.load() : await CCTeamData24.signature();
        CCProfiles.stable(epoch);
        if (!signature) throw Error('Outlook signature unavailable.');
        const draft = await gw('/me/messages/' + encodeURIComponent(mail.gid) + '/createReply', {method:'POST', body:{}}, scopes(), 'Creating Outlook draft');
        if (!draft?.id) throw Error('Outlook did not confirm the draft.');
        try {
          CCProfiles.stable(epoch);
          await CCSignature.attach(signature,file=>gw('/me/messages/'+encodeURIComponent(draft.id)+'/attachments',{method:'POST',body:file},scopes(),'Attaching signature logo'));
          CCProfiles.stable(epoch);
          await gw('/me/messages/' + encodeURIComponent(draft.id), {method:'PATCH', body:{
            toRecipients, subject:subjectText,
            body:{contentType:'HTML', content:CCSignature.reply(draft.body?.content || '', htmlBody(CCSignature.cleanBody(text)), signature)}
          }}, scopes(), 'Saving Outlook draft');
        } catch (error) {
          if (epoch === CCProfiles.epoch) showDraft(draft);
          throw error;
        }
        delete mem.drafts;
        return showDraft(draft);
      });
    };
  }

  drafts18 = async () => {
    const {value = []} = await L.drafts();
    return value.filter(message => Date.parse(message.createdDateTime || message.lastModifiedDateTime) >= Date.now() - 14 * 864e5)
      .map(message => {
        const link = draftLink(message);
        const to = message.toRecipients?.map(entry => entry.emailAddress?.name || entry.emailAddress?.address).filter(Boolean).join(', ');
        const contents = markup(message.body?.content || '');
        const signature = contents.getElementById('Signature');
        const hasSignature = Boolean(signature || contents.querySelector('[data-omni-signature34]'));
        signature?.remove();
        for (const image of contents.querySelectorAll('[data-omni-signature34]')) image.remove();
        return EmailCard({title:message.subject || '(No subject)', description:to ? 'To ' + to : 'Recipient needed',
          context:'<div class="mailbody">' + cleanMail(contents.body.innerHTML) + '</div>',
          signature:hasSignature ? (/^payment follow-up.*invoice/i.test(message.subject || '') ? 'billing' : CCProfiles.owner() ? 'tom' : 'mailbox') : '',
          delivery:'Saved in Outlook. Open the draft to edit or send.',
          actions:source1204(link, 'Open Outlook draft') + (message.attachments || []).filter(a => !/^omni-signature\./i.test(a.name || ''))
            .map(a => source1204(link, escape(a.name || 'Attachment'))).join('')
        });
      }).join('') || '<p>No drafts in the last 14 days.</p>';
  };

  const leadTerms = ['contact form', 'quote request', 'service request', 'new submission', 'request a quote',
    'buildingconnected', 'new lead', 'customer inquiry', 'request for proposal', 'invitation to bid'];
  function classifyLead(row) {
    const labeled = [row.department, row.category, row.type].filter(Boolean).join(' ');
    const text = labeled || [row.title, row.preview].filter(Boolean).join(' ');
    return /\b(?:service|repair|maintenance|diagnos\w*|emergency|no heat|no cooling)\b/i.test(text) ? 'service' : 'construction';
  }
  function originLead(message) {
    const sender = message.from?.emailAddress?.address || '';
    const text = sender + ' ' + message.subject;
    if (/buildingconnected/i.test(text)) return 'BuildingConnected';
    if (/\byelp\b/i.test(text)) return 'Yelp';
    if (/\bgoogle\b/i.test(text)) return 'Google';
    if (/\b(?:contact form|new submission|website form)\b/i.test(text)) return 'Website';
    if (/\b(?:voicemail|missed call)\b/i.test(text)) return 'Phone';
    return 'Email';
  }
  const testLead = title => /\[TEST\]|^(?:test|testing|sample)(?:\s|$)/i.test(String(title || '').trim());
  function launchLeadSearch() {
    return data('leadHistory38', async () => {
      const rows = new Map();
      let completed = 0;
      for (const term of leadTerms) {
        const filter = encodeURIComponent('"subject:' + term + '"');
        const path = '/me/messages?$search=' + filter + '&$top=100&$select=id,subject,from,receivedDateTime,bodyPreview,webLink,internetMessageId';
        try {
          const result = await CCLayout21.allPages(path, next => g(next));
          completed++;
          for (const message of result.value) {
            const {id, subject:title, bodyPreview:preview, webLink:url, receivedDateTime:date} = message;
            const sender = message.from?.emailAddress?.address || '';
            if (!id || !title || testLead(title) || /\b(?:newsletter|webinar|receipt|invoice|statement)\b|@.*claude/i.test(sender + ' ' + title)) continue;
            const source = originLead(message);
            if (source === 'BuildingConnected' && !/\b(?:invite|invitation|bid|quote)\b/i.test(title)) continue;
            if (!rows.has(message.internetMessageId || id)) rows.set(message.internetMessageId || id, {id,title,preview,url,date,source});
          }
        } catch (_) {}
      }
      if (!completed) throw Error('Outlook lead history is unavailable.');
      return {rows:[...rows.values()], completed};
    }, 60);
  }
  function leadItems(saved, messages, dept) {
    const byKey = new Map();
    for (const row of [...messages, ...saved]) {
      if (testLead(row.title) || !row.title) continue;
      const key = String(row.date || '').slice(0,10) + '|' + String(row.title).trim().toLowerCase();
      const previous = byKey.get(key);
      byKey.set(key,{...previous,...row,url:row.url || previous?.url,source:row.source || previous?.source});
    }
    const rows = [...byKey.values()].filter(row => classifyLead(row) === dept)
      .sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')));
    return {rows, html:ui.Grid(rows.map(row => ui.ItemCard({
      title:row.title, description:[row.source || 'Origin unconfirmed', String(row.date || '').slice(0,10)].filter(Boolean).join(' · '),
      body:row.preview ? '<details><summary>Message preview</summary><p>' + escape(row.preview) + '</p></details>' : '',
      actions:source1204(row.url, 'Open lead record')
    })))};
  }
  const previousLeadDrawer = leadDrawer18;
  let historical = null, requestedHistory39;
  function backfill39(epoch) {
    if(!CCProfiles.owner() || requestedHistory39===epoch) return;
    requestedHistory39=epoch;
    launchLeadSearch().then(feed=>{
      CCProfiles.stable(epoch);
      historical={epoch,feed};
      if(cur.tab!=='sales'||!feed.rows.length)return;
      const dept=sub(),box=view.querySelector('.cc-sales-leads');
      if(!box)return;
      const doc=markup(leadItems([],feed.rows,dept).html);
      const grid=box.querySelector('.grid38');
      if(!grid)return;
      const displayed=new Set(Array.from(grid.children,x=>x.querySelector('h3,.t,strong')?.textContent));
      for(const item of Array.from(doc.body.querySelectorAll('.item38'))){
        const label=item.querySelector('h3,.t,strong')?.textContent;
        if(label&&displayed.has(label))continue;
        item.classList.add('frame39');grid.append(item);
      }
      box.querySelector('h3').textContent=(dept==='service'?'Service':'Construction')+' leads ('+grid.children.length+')';
    }).catch(()=>{});
  }
  leadDrawer18 = async (dept, main) => {
    if (cur.tab !== 'sales') return previousLeadDrawer(dept, main);
    const epoch = CCProfiles.epoch;
    const [saved, recent] = await Promise.all([
      boardRead18('marketing/leads34.json').then(docsOf).catch(() => null),
      CCProfiles.owner() ? L.leads().catch(() => []) : []
    ]);
    CCProfiles.stable(epoch);
    setTimeout(()=>backfill39(epoch),400);
    const live = historical?.epoch === epoch ? historical.feed : null;
    const messages = recent.map(m => ({id:m.id,title:m.subject,date:m.receivedDateTime,preview:m.bodyPreview,url:m.webLink,source:originLead(m)}));
    const listing = leadItems(saved || [], [...messages,...(live?.rows || [])], dept);
    const title = dept === 'service' ? 'Service leads' : 'Construction leads';
    const search = CCProfiles.owner() ?
      '<button class="btn" data-x="leadHistory38">Search Outlook lead history</button>' : '';
    const status = live?.completed < leadTerms.length ? '<p>Some Outlook searches were unavailable. Search again to retry.</p>' : '';
    const html = '<section class="cc-sales-leads"><h3>' + title + ' (' + listing.rows.length + ')</h3>' + search + status +
      (!saved ? '<p>The saved lead list could not be read.</p>' : '') +
      (listing.rows.length ? listing.html : '<p>No leads in the available records.</p>') + '</section>';
    return drawer18(dept + '-leads', 'Leads', listing.rows.length, html, main);
  };
  X.leadHistory38 = async (_data, button) => {
    if (!CCProfiles.owner() || cur.tab !== 'sales') throw Error('Outlook lead search is restricted to the owner’s Sales view.');
    const epoch = CCProfiles.epoch;
    button.disabled = true;
    return once(epoch + ':leads', async () => {
      try {
        const feed = await launchLeadSearch();
        CCProfiles.stable(epoch);
        historical = {epoch,feed};
        if (feed.completed < leadTerms.length) delete mem.leadHistory38;
        if (cur.tab === 'sales') await render();
      } finally { button.disabled = false; }
    });
  };

  ui.EmailCard = EmailCard;
  ui.emailFrames = emailFrames;

  // Some Sales sections load their bid lists when the section opens.
  document.addEventListener('toggle', event => {
    const details = event.target;
    if (!details.open || !details.dataset?.salesDetail34 || details.dataset.ccEmailObserver) return;
    const host = details.querySelector(':scope > div[role="status"]');
    if (!host) return;
    const observer = new MutationObserver(() => {
      observer.disconnect();
      if (host.isConnected) emailFrames(host);
    });
    details.dataset.ccEmailObserver = '';
    observer.observe(host, {childList:true});
  }, true);
})();
