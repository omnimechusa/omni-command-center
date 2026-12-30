(function (root) {
  'use strict';
  const mailbox = 'tcm@omnimechusa.com';
  const path = '/me/mailFolders/sentitems/messages?$top=1&$orderby=sentDateTime%20desc&$select=body';
  const day = 24 * 60 * 60 * 1000;

  function block(html) {
    const nodes = /<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*?>/gi;
    let depth = 0;
    let start = -1;
    for (const match of String(html || '').matchAll(nodes)) {
      const tag = match[0];
      if (/^<div(?=[\s>])/i.test(tag)) {
        if (!depth && /\s+id\s*=\s*(?:"Signature"|'Signature'|Signature(?=[\s>]))/i.test(tag)) start = match.index;
        if (start !== -1) depth++;
      } else if (depth && /^<\/div\s*>/i.test(tag) && --depth === 0) {
        return html.slice(start, match.index + tag.length);
      }
    }
    return '';
  }

  const verified=new Map();
  const seat=()=>typeof CCProfiles==='undefined'?'test':CCProfiles.cacheKey+'|'+CCProfiles.epoch;
  const issue='Outlook signature logo could not be verified. Nothing sent.';
  function usable(html,files=[],team=false){
    const signature=block(html);
    if(!signature||(!team&&!/Tom\s+Mitchell/i.test(signature))||/<(?:script|iframe|object|embed|svg|form|style|link|meta|base|video|audio|source|input)\b|\s(?:on[a-z]+|srcset|background|srcdoc)\s*=|(?:url|expression)\s*\(|(?:href|src)\s*=\s*["']?\s*(?:javascript|data):/i.test(signature))return '';
    const attached=[];
    for(const match of signature.matchAll(/<img\b[^>]*>/gi)){
      const id=/\ssrc\s*=\s*["']cid:([^"']+)["']/i.exec(match[0])?.[1];
      if(!id||(match[0].match(/\ssrc\s*=/gi)||[]).length!==1||/(?:width|height)\s*[:=]\s*["']?[01](?:px|["'\s>])/i.test(match[0]))return '';
      const candidates=files.filter(f=>f.contentId===id&&f.isInline===true&&/^image\/(?:png|jpeg|gif)$/i.test(f.contentType)&&/^(?:iVBORw0KGgo|\/9j\/|R0lGOD)/.test(f.contentBytes));
      if(candidates.length!==1)return '';
      const {name,contentId,contentType,contentBytes}=candidates[0];
      if(!attached.some(a=>a.contentId===id))attached.push({'@odata.type':'#microsoft.graph.fileAttachment',name,contentId,contentType,contentBytes,isInline:true});
    }
    if(attached.length)verified.set(signature,{seat:seat(),attached});
    return signature;
  }
  function filesFor(html){
    const sig=block(html),record=verified.get(sig);
    if(!/<img\b/i.test(sig))return [];
    if(!record||record.seat!==seat())throw Error(issue);
    return record.attached;
  }
  function preview(html){
    const files=filesFor(html);
    return html.replace(/(<img\b[^>]*?\ssrc\s*=\s*["'])cid:([^"']+)(["'])/gi,(_,prefix,id,end)=>{
      const f=files.find(x=>x.contentId===id);if(!f)throw Error(issue);
      return prefix+'data:'+f.contentType+';base64,'+f.contentBytes+end;
    });
  }
  async function attach(html,post){
    for(const file of filesFor(html)){
      const saved=await post(file);
      if(!saved?.id||saved.contentId!==file.contentId||!saved.isInline)throw Error(issue);
    }
  }
  async function fromSent(graph,team=false){
    const messages=await graph('/me/mailFolders/sentitems/messages?$top=12&$orderby=sentDateTime%20desc&$select=id,body');
    for(const m of messages.value||[]){
      const sig=block(m.body?.content||'');if(!sig)continue;
      if(!/<img\b/i.test(sig)){if(team&&usable(sig,[],true))return sig;continue}
      const files=await graph('/me/messages/'+encodeURIComponent(m.id)+'/attachments?$top=30');
      const html=usable(sig,files.value||[],team);
      if(html)return html;
    }
    throw Error(issue);
  }
  function cleanBody(text) {
    return String(text || '').trim().replace(/(?:^|\r?\n[ \t]*\r?\n)(?:thank(?:s| you)[!.]?|best(?: regards)?[,]?|regards[,]?)\s*(?:\r?\n(?:Tom(?: Mitchell)?|Quality Control & Customer Success Team|Estimating & Client Care Team|Business Development Team)\b[\s\S]*)?$/i, '').trim();
  }

  function reply(original, body, signature) {
    const head = /<body\b[^>]*>/i.exec(original);
    const offset = head ? head.index + head[0].length : 0;
    const rest = original.slice(offset);
    const quote = /<[^>]+(?:id\s*=\s*["']?(?:divRplyFwdMsg|appendonsend)\b|class\s*=\s*["']?gmail_quote\b)|<hr\b/i.exec(rest);
    const end = quote ? quote.index : rest.length;
    const old = signature ? block(rest.slice(0, end)) : '';
    const withoutOld = old ? rest.slice(0, end).replace(old, '') + rest.slice(end) : rest;
    return original.slice(0, offset) + body + signature + '<br>' + withoutOld;
  }

  function loader({requireLogo=false,read, fallback, graph, write, isTom, now = Date.now}) {
    let ownerKey = '', current = '', checked = -Infinity, pending;
    return {
      current: () => current,
      load() {
        if(ownerKey!==seat()){ownerKey=seat();current='';checked=-Infinity;pending=null}
        if (now() - checked < day && current) return Promise.resolve(current);
        if (pending) return pending;
        pending = (async () => {
          if(requireLogo){
            const key=seat(),value=await fromSent(graph);
            if(key!==seat())throw Error(issue);
            current=value;checked=now();return current;
          }
          const cache = await Promise.resolve().then(read).catch(() => null);
          const cached = usable(cache?.html);
          const fresh = (cache?.source === 'graph-sentitems' || (!isTom() && cache?.source === 'outlook-sentitems')) && cached && now() - Date.parse(cache.fetchedAt) < day;
          let next = fresh ? cached : '';
          if (!fresh && isTom() && graph) {
            try {
              const result = await graph(path);
              const html = usable(result?.value?.[0]?.body?.content);
              if (html) {
                next = html;
                await write({html, source: 'graph-sentitems', fetchedAt: new Date(now()).toISOString()}).catch(() => {});
              }
            } catch (_) { /* Use the exact approved fallback on a Sent Items failure. */ }
          }
          if (!next) {
            const html = await Promise.resolve().then(fallback).catch(() => '');
            next = usable(html) || cached || current;
          }
          current = next;
          checked = now();
          if (!current) throw new Error('Tom’s Outlook signature is temporarily unavailable.');
          return current;
        })().finally(() => { pending = null; });
        return pending;
      }
    };
  }

  // Review requests go out from the office, not from Tom (Tom 11/23/26 and 12/29/26): his own signature with the team name in place of his,
  // office contacts only, no after-hours note. Colors, links and logo stay as Outlook has them.
  // Follow-ups and Project Finder emails use the same office signature with their own team name (Tom 12/29/26).
  const teams={review:'Quality Control & Customer Success Team',followup:'Estimating & Client Care Team',finder:'Business Development Team'};
  function company(html,team='review'){
    const name=teams[team]?.replace('&','&amp;');if(!name)throw Error('Unknown team name. Nothing sent.');
    const sig=block(html);if(!sig)return '';
    let note=false;
    const out=sig.replace(/<(p|div)\b[^>]*>(?:(?!<\/?(?:p|div)\b)[\s\S])*<\/\1>/gi,part=>{
      const text=part.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
      if(/^Well Being Notice/i.test(text))note=true;
      if(note){if(/works for you!?$/i.test(text))note=false;return '';}
      if(/^Tom\s+Mitchell$/i.test(text))return part.replace(/Tom\s+Mitchell/i,name);
      if(/^President$/i.test(text))return part.replace(/President/i,'Omni Mechanical Inc.');
      return /^tcm@/i.test(text)||/^M-/.test(text)?'':part;
    });
    const words=out.replace(/<[^>]+>/g,' ');
    if(note||!words.includes(name)||/Mitchell|President|443-2093/i.test(words)||/tcm@/i.test(out))throw Error('The office signature could not be made from the Outlook signature. Nothing sent.');
    const record=verified.get(sig);if(record)verified.set(out,record);
    return out;
  }

  const api = {mailbox, path, block, usable, filesFor, preview, attach, fromSent, cleanBody, reply, loader, company};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CCSignature = api;
})(globalThis);
