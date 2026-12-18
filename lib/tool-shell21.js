/* One board-owned type, spacing and color system for every tool. */
globalThis.CCToolShell21=`
:host{display:block;min-width:0;max-width:100%;overflow-x:auto;font:inherit;color:inherit;--ink:var(--cc-ink,#f4fff8);--mute:var(--cc-muted,#c6dbce);--brand:#087844;--line:#3e745c}
.tool-body{font:inherit;color:inherit;margin:0;padding:0;background:transparent;min-width:0}
.tool-body *{box-sizing:border-box;max-width:100%}
.tool-body :is(main,header,section,.wrap,.container,.shell,.panel,.card){background:transparent;border:0;box-shadow:none;border-radius:0;margin:0;padding:0;max-width:none;min-height:0}
.tool-body :is(h2,h3){font-family:inherit;font-size:1.15em;line-height:1.4;color:inherit;margin:1.2em 0 .6em}
.tool-body :is(p,label,td,th,button,input,select,textarea){font:inherit}
.tool-body :is(.grid,.cols,.row,.g2){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:16px;align-items:start}
.tool-body :is(.field,label){display:block;margin-block:8px}
.tool-body :is(input,select,textarea){border:1px solid var(--line);border-radius:7px;background:var(--cc-field,#fff);color:var(--cc-field-ink,#12251b);padding:9px 11px;min-width:0;width:100%}
.tool-body input[type=checkbox],.tool-body input[type=radio]{width:auto;min-width:18px}
.tool-body button,.tool-body .btn{border:1px solid var(--line);border-radius:7px;background:#123f30;color:var(--cc-ink,#fff);font:inherit;padding:7px 10px;cursor:pointer}
.tool-body button:hover,.tool-body .btn:hover{background:#205c40}
.tool-body :is(button,.btn):is(.on,.active,[aria-selected=true]){background:#087844;border-color:#9bff65}
.tool-body :is(.actions,.acts,.tabs,.seg){display:flex;gap:8px;flex-wrap:wrap;margin-block:12px}
.tool-body table{width:100%;border-collapse:collapse;font:inherit}
.tool-body th{background:var(--cc-card-header,#32664b);color:inherit;text-align:left;padding:10px}
.tool-body td{padding:10px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.tool-body .tool-group21{margin-block:12px;padding:0;border:0;background:transparent}
.tool-body :is(.sum,.total,.totals,.grandtotal){font-weight:750;border-top:2px solid var(--brand);padding-block:12px}
.tool-body [hidden],.tool-body .hidden{display:none!important}
.tool-body img{max-width:100%;height:auto}.tool-body :is(img[alt*="Omni" i],img[src*="omni-mechanical" i]){filter:none;box-shadow:none;text-shadow:none;animation:none;object-fit:contain}.tool-body pre{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:600px){.tool-body :is(.grid,.cols,.row,.g2){grid-template-columns:minmax(0,1fr)}.tool-body table{display:block;overflow-x:auto}}
`;
