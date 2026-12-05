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

  function usable(html) {
    const signature = block(html);
    return signature && /Tom\s+Mitchell/i.test(signature) &&
      !/<(?:script|iframe|object|embed|img|svg|form|style)\b|\son[a-z]+\s*=|(?:href|src)\s*=\s*["']?\s*(?:javascript|data):/i.test(signature)
      ? signature : '';
  }

  function cleanBody(text) {
    return String(text || '').trim().replace(/(?:^|\r?\n[ \t]*\r?\n)(?:thank(?:s| you)[!.]?|best(?: regards)?[,]?|regards[,]?)\s*(?:\r?\n(?:Tom(?: Mitchell)?|Quality Control & Customer Success Team)\b[\s\S]*)?$/i, '').trim();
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

  function loader({read, fallback, graph, write, isTom, now = Date.now}) {
    let current = '', checked = -Infinity, pending;
    return {
      current: () => current,
      load() {
        if (now() - checked < day && current) return Promise.resolve(current);
        if (pending) return pending;
        pending = (async () => {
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

  const api = {mailbox, path, block, usable, cleanBody, reply, loader};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CCSignature = api;
})(globalThis);
