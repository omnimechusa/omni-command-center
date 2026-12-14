/* The v49 Bid Board's alert parser, retained over proposal/meta.json DATA. */
(function(root){
 function parse(t){t=String(t||'').trim();let when='',kind='do';
  const n=t.match(/^NEW\s+(\d{1,2}\/\d{1,2}(?:\s+\d{1,2}(?::\d{2})?\s*[ap]m)?)\s*:\s*/i);if(n){when='New '+n[1].trim();kind='new';t=t.slice(n[0].length);}
  if(!n&&/fail|error|not resolvable|NOT_FOUND|stuck|blocked|didn.t (run|file)|couldn.t/i.test(t))kind='bad';
  const cuts=[' (',': ','; ','. '].map(x=>t.indexOf(x)).filter(x=>x>0&&x<110);let title=t,rest='';if(cuts.length){const c=Math.min(...cuts);title=t.slice(0,c);rest=t.slice(c).replace(/^[:;.]\s*/,'').trim();}
  const doRe=/\b(Tom|Lucas|Jack) to (decide|confirm)|tell me|make the folder|\bconfirm\b|\bdecide\b|approve|cancel (them|it)|pick /i,dateRe=/\b(walk|questions? due|bids? due|RFIs? due|RFI deadline|due|deadline)\b[^.;,]*\d{1,2}\/\d{1,2}/i;
  const dos=[],dates=[],what=[];for(const x of rest.split(/(?<=[.;])\s+/).map(y=>y.trim()).filter(Boolean))for(const part of x.split(/,\s+(?=(?:walk|questions|bids?|RFIs?)\b)/i)){
   const raw=part.trim(),p=raw.replace(/[;,]$/,'').trim();if(doRe.test(p))dos.push(p.replace(/\b(Tom|Lucas|Jack) to /i,''));else if(dateRe.test(p)){const [d,...more]=p.split(/,\s+/);dates.push(d.replace(/\.$/,''));if(more.length)what.push(more.join(', '));}else what.push(raw);
  }
  let doit=dos.map(d=>d.replace(/^\w/,ch=>ch.toUpperCase())).join(' ');if(/^decide if bidding\.?$/i.test(doit))doit='Bid or pass? On bid, Claude sets up the folder, bid sheet, BuildOps opportunity and PandaDoc draft.';else if(/^confirm\.?$/i.test(doit))doit='Confirm yes or no.';
  if(!doit)doit=kind==='new'?'Bid or pass? On bid, Claude sets up the folder, bid sheet, BuildOps opportunity and PandaDoc draft.':kind==='bad'?'Nothing unless it keeps showing up. Claude retries every run.':'Take a look and tell Claude what to do.';
  return {kind,when,title:title.replace(/[.;,]$/,''),what:what.join(' ').trim(),dates:dates.map(d=>d.replace(/^\w/,ch=>ch.toUpperCase())),doit};
 }
 root.CCSalesRestore22={parse};if(typeof module==='object')module.exports=root.CCSalesRestore22;
})(globalThis);
