/* Command Center · Construction Job Board (Construction, Service, Review, Permits + every job's KPI report) · code. This board's own file: edit here.
   Runs inside the Command Center (cc/lib/ccv.js gives it VROOT = its own DOM root, SPDB = the shared SharePoint database, LOC = its own tab state). */
CCV.define("jobboard",function(ENV){var VROOT=ENV.R,host=ENV.host,SPDB=ENV.SP,LOC=ENV.LOC,dash=ENV.dash,d3=ENV.d3,whenSPDB=function(cb){cb(SPDB)};

(function(){
  "use strict";
  // "manager" = board / full report with both password walls. "public" = the sendable link:
  // built by kpi_build.py with gated data stripped and budgets pre-masked; no password UI at all.
  var VIEW = "manager";
  var MONEY_PCT = false;
  var COPY_LABEL = "";

  function esc(s){
    if(s===null||s===undefined) return "";
    return String(s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function fmtMoney(n){ if(n===null||n===undefined||isNaN(n)) return "N/A"; if(MONEY_PCT) return n.toFixed(1)+"%"; return "$"+Math.round(n).toLocaleString("en-US"); }
  function fmtMoneySigned(n){ if(n===null||n===undefined||isNaN(n)) return "N/A"; if(MONEY_PCT) return n.toFixed(1)+"%"; var r=Math.round(n); return (r<0?"-":"")+"$"+Math.abs(r).toLocaleString("en-US"); }
  function bonusTile(label, exp, cur, hasActuals){if(window.CCProfiles&&!CCProfiles.owner())return '';
    var curOk = (cur!==null && cur!==undefined && !isNaN(cur)), expOk = (exp!==null && exp!==undefined && !isNaN(exp));
    var neg = curOk && cur<0;
    return tile({
      label:label,
      mainText: curOk ? fmtMoneySigned(cur) : "N/A",
      targetText: "Expected "+(expOk?fmtMoneySigned(exp):"N/A")+" \u00b7 Current "+(curOk?fmtMoneySigned(cur):"N/A"),
      deltaText: neg ? '<strong>This amount is being removed from the profit pool created by other projects/jobs.</strong>' : null,
      status: !curOk ? "pending" : (neg ? "critical" : (expOk && cur<exp ? "warn" : "good")),
      showExceeds:false
    });
  }
  function fmtPctSigned(n,d){ if(n===null||n===undefined||isNaN(n)) return "N/A"; d=(d===undefined)?1:d; return (n>0?"+":"")+n.toFixed(d)+"%"; }
  function fmtPct(n,d){ if(n===null||n===undefined||isNaN(n)) return "N/A"; d=(d===undefined)?1:d; return n.toFixed(d)+"%"; }
  function fmtDate(s){ if(!s) return "N/A"; var d=new Date(s+"T00:00:00"); if(isNaN(d.getTime())) return esc(s); return d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}); }
  function fmtDateShort(s){ if(!s) return ""; var d=new Date(s+"T00:00:00"); if(isNaN(d.getTime())) return ""; return d.toLocaleDateString("en-US",{month:"short",day:"numeric"}); }
  function daysBetween(target,actual){ if(!target||!actual) return null; var a=new Date(target+"T00:00:00"), b=new Date(actual+"T00:00:00"); if(isNaN(a)||isNaN(b)) return null; return Math.round((b-a)/86400000); }
  function num(v){ return (v===null||v===undefined||v==="") ? null : Number(v); }

  var SAFETY_STANDARDS = [
    "Lock-out/tag-out every energy source (electrical, refrigerant, hydraulic, pneumatic) before servicing equipment — each worker applies and removes only their own lock",
    "Tie off fall protection (harness/lanyard to a rated anchor) at 4 ft+ on unprotected edges, roofs, or openings — never tie off to a vent, pipe, or duct",
    "Inspect ladders before every use, maintain three points of contact, and use the 4-to-1 angle rule on extension ladders",
    "Look up before starting work — identify overhead power lines and suspended loads, and keep 10 ft minimum clearance from power lines",
    "Purge/verify refrigerant lines are clear before brazing or hot work, and keep a fire watch and extinguisher on hand",
    "Wear task-appropriate PPE at all times and inspect it before every shift — remove damaged gear from service immediately",
    "Complete the pre-use inspection on any man lift or scissor lift before operating it, and keep required clearance from power lines",
    "Inspect grinders and power tools before use — guards in place, correct-rated disc or blade, no cracks or damage",
    "Report every injury, illness, or close call to your supervisor immediately, stop work until a hazard is corrected, and leave the site clean and hazard-free at the end of every day"
  ];
  // Paraphrased, memorable reminders — NOT the full verbatim form. Per Tom's 2026-09-26
  // instruction: installers get a short list of things to remember, not the whole checklist.
  // Every category below still maps 1:1 to a section of Omni's real "QC Checklist" form
  // (BuildOps Forms library, form id d3df5263-3c7b-4b48-a8cd-7824dc495fed) and every bullet
  // was audited line-by-line against that form's full item list (31 items total, carried
  // verbatim in installer-kpi-report v2.6) so nothing is silently dropped — it's condensed,
  // not cut. If the real form changes, re-audit against it before editing this list.
  var QUALITY_STANDARDS = [
    { category: "Equipment", items: [
      "Follow the install instructions — level, secured, seismic-braced.",
      "Accessories in place; filters fresh, right orientation, dated."
    ]},
    { category: "Condensate", items: [
      "Every drain sloped, trapped, and tested; secondary drain/pan piped or plugged.",
      "Condensate pumps primed off the coil drain pan, tested, and wired to their safety switch."
    ]},
    { category: "Gas", items: [
      "Purge and pressure/bubble-test every joint; cap what's unused; relight every pilot."
    ]},
    { category: "Refrigeration", items: [
      "Evacuate and pressure-test to spec; insulate, secure, and cap every lineset."
    ]},
    { category: "Venting", items: [
      "Keep combustible clearances, and seal every termination tight."
    ]},
    { category: "Duct Work", items: [
      "Sealed, braced, insulated, and balanced — with a report to prove it.",
      "GRDs seismic-secured and adjusted."
    ]},
    { category: "Wiring", items: [
      "Tidy, secured, clear of heat-producing parts — terminals checked and snug."
    ]},
    { category: "Controls", items: [
      "Mount it level, clean, and labeled; program to how the client actually runs the space.",
      "Walk the client through their thermostat before you leave."
    ]},
    { category: "Misc / Closeout", items: [
      "Complete the startup report, seal every penetration, and send final photos to the group.",
      "Sticker your work (cover competitors' stickers where present), scrap the leftover material, and leave the area clean."
    ]}
  ];

  function classify(kind, value){
    if(value===null||value===undefined||isNaN(value)) return "pending";
    switch(kind){
      case "efficiency": return value>=100?"good":(value>=90?"warn":"critical");
      case "costVariance": return value<=0?"good":(value<=10?"warn":"critical");
      case "marginDelta": return value>=0?"good":(value>=-3?"warn":"critical");
      case "schedule": return value<=0?"good":(value<=3?"warn":"critical");
      case "flagGood": return value?"critical":"good";
      case "reportCompliance": return value>=90?"good":(value>=70?"warn":"critical");
      case "purchasingFragmentation": return value<=25?"good":(value<=50?"warn":"critical");
      case "punchCount": return value<=0?"good":(value<=2?"warn":"critical");
      case "burnVsTime": return value<=10?"good":(value<=25?"warn":"critical");
      default: return "pending";
    }
  }
  function exceeds(kind, value){
    if(value===null||value===undefined||isNaN(value)) return false;
    switch(kind){
      case "efficiency": return value>=110;
      case "costVariance": return value<=-5;
      case "marginDelta": return value>=3;
      case "schedule": return value<0;
      case "reportCompliance": return value>=115;
      case "purchasingFragmentation": return value<=10;
      case "punchCount": return value===0;
      case "burnVsTime": return value<=-15;
      default: return false;
    }
  }
  function pillLabel(status){
    return {good:"On target", warn:"Watch", critical:"Off target", pending:"Pending"}[status] || "Pending";
  }
  function tile(opts){
    var cls = "tile " + opts.status;
    var html = '<div class="'+cls+'">';
    html += '<div class="tile-label"><span>'+esc(opts.label)+'</span>'+(opts.status!=="pending" ? '<span class="pill '+opts.status+'">'+pillLabel(opts.status)+'</span>' : '')+'</div>';
    html += '<div class="tile-main num">'+opts.mainText+'</div>';
    if(opts.targetText) html += '<div class="tile-target">'+opts.targetText+'</div>';
    if(opts.deltaText) html += '<div class="tile-delta '+opts.status+'">'+opts.deltaText+'</div>';
    if(opts.remainingText) html += '<div class="tile-remaining'+(opts.remainingOver?' over':'')+'">'+opts.remainingText+'</div>';
    if(opts.breakdown && opts.breakdown.length){
      html += '<div class="tile-breakdown">';
      opts.breakdown.forEach(function(b){
        html += '<div class="tile-breakdown-row '+b.status+'"><span class="name">'+esc(b.name)+'</span><span class="ratio num">'+b.filed+'/'+b.expected+'</span></div>';
      });
      html += '</div>';
    }
    if(opts.showExceeds) html += '<div class="exceeds-tag">Exceeding expectation</div>';
    html += '</div>';
    return html;
  }
  function actualTotalCostSafe(actuals){
    var t = num(actuals.totalCost);
    if(t!==null) return t;
    var l = num(actuals.laborCost), m = num(actuals.materialCost);
    if(l===null || m===null) return null;
    var sum = l+m;
    ["toolCost","craneCost","rentalCost","subcontractorCost"].forEach(function(k){
      var v = num(actuals[k]);
      if(v!==null) sum += v;
    });
    return sum;
  }
  function remainingLine(targetVal, actualVal, isHours){
    if(targetVal===null||targetVal===undefined||isNaN(targetVal)||actualVal===null||actualVal===undefined||isNaN(actualVal)) return null;
    var rem = targetVal - actualVal;
    var abs = Math.abs(rem);
    var qty = isHours ? (Math.round(abs*100)/100)+" hrs" : fmtMoney(abs);
    return { text: qty + (rem>=0 ? " remaining" : " over budget"), over: rem<0 };
  }

  // Budget-display masking: field/manager-facing tiles show a BUDGET figure that is
  // deliberately below the true budgeted amount, so nobody reads this report as "you have
  // $X left to spend" up to the real ceiling. Actual/spent figures are always shown true —
  // only the displayed ceiling is discounted. Tool/Warranty (1830) is discounted harder
  // (70%) than everything else (95%) per Tom's 2026-09-25 instruction.
  // Labor is the one exception (factor 1.0 — no discount at all): BuildOps' own budgeted
  // labor hours/cost are already set to 80% of the true summed estimate as a company-wide
  // stretch target, so Hours and Labor Cost/Rate shown here are already an aggressive number
  // straight out of BuildOps. Masking them again on top of that would double-discount labor,
  // which is not what this report is for — per Tom's 2026-09-25 correction, only the other
  // cost categories get the display discount; Hours and Labor Cost never do.
  var MASK_FACTOR = { tool: 0.70, labor: 1.0 };
  var MASK_FACTOR_DEFAULT = 0.95;
  if(VIEW === "public"){ MASK_FACTOR = { tool: 1, labor: 1 }; MASK_FACTOR_DEFAULT = 1; } // public data arrives pre-masked
  function maskFactor(kind){ return MASK_FACTOR.hasOwnProperty(kind) ? MASK_FACTOR[kind] : MASK_FACTOR_DEFAULT; }
  function maskedTarget(kind, trueVal){
    if(trueVal===null||trueVal===undefined||isNaN(trueVal)) return null;
    return trueVal*maskFactor(kind);
  }
  // Masked Total Cost target = sum of each itemized cost code's own masked target, plus
  // whatever's left over in the true totalCost (Equipment, B&O, Commissions, etc. — cost
  // codes real but not broken into their own tile) discounted at the default 95%. Keeps the
  // Total tile consistent with whatever the individual tiles show, rather than double-masking.
  function maskedTotalTarget(targets){
    var trueTotal = num(targets.totalCost);
    var comp = {
      labor: num(targets.laborCost)||0, material: num(targets.materialCost)||0,
      tool: num(targets.toolCost)||0, crane: num(targets.craneCost)||0,
      rental: num(targets.rentalCost)||0, subcontractor: num(targets.subcontractorCost)||0
    };
    if(trueTotal===null){
      // Fallback with no totalCost on file: mask whatever itemized fields exist and sum them.
      var anyKnown=false, sum=0;
      ["laborCost","materialCost","toolCost","craneCost","rentalCost","subcontractorCost"].forEach(function(field,i){
        var kind = ["labor","material","tool","crane","rental","subcontractor"][i];
        var v = num(targets[field]);
        if(v!==null){ anyKnown=true; sum += maskedTarget(kind, v); }
      });
      return anyKnown ? sum : null;
    }
    var known = comp.labor+comp.material+comp.tool+comp.crane+comp.rental+comp.subcontractor;
    var other = trueTotal - known;
    var masked = maskedTarget("labor",comp.labor) + maskedTarget("material",comp.material) +
                 maskedTarget("tool",comp.tool) + maskedTarget("crane",comp.crane) +
                 maskedTarget("rental",comp.rental) + maskedTarget("subcontractor",comp.subcontractor) +
                 other*MASK_FACTOR_DEFAULT;
    return masked;
  }

  // Notes & Math is a manager-level panel — raw math/reasoning, version-to-version method
  // changes, and any explanatory "how this KPI is calculated" commentary — gated behind a
  // shared password so it isn't the first thing an installer sees. This is a soft,
  // client-side deterrent only — the password lives in this page's own source, so it is not
  // real security; it just keeps casual browsing out. Wahoos / Areas To Work On / Tips are
  // NOT gated — those render on the main report via renderPublicNotesSection() below, split
  // into an installer-facing set and a manager-facing set, per Tom's 2026-09-25 instruction.
  var NOTES_PASSWORD = "";
  var NOTES_UNLOCKED = false;
  // Unlock lasts only while the page stays open — relocks on every reload/new visit (Tom, 2026-09-28).
  // Also clears the old remembered-unlock flag so browsers unlocked under earlier versions relock.
  try { localStorage.removeItem('kpiNotesUnlocked'); } catch(e){}

  // Order Breakdown is a SEPARATE, second password wall (Tom, 2026-09-26) — gates just the
  // itemized vendor/PO#/date/amount order-level detail inside Major Item Cost Detail. The
  // category-level bid-vs-purchased $ summary (same numbers as the Manager Metrics tile)
  // stays public; only the raw per-PO list moves behind this second gate. Same soft,
  // client-side-only caveat as the Notes & Math password above — not real security.
  var ORDERS_PASSWORD = "";
  var ORDERS_UNLOCKED = false;
  try { localStorage.removeItem('kpiOrdersUnlocked'); } catch(e){}

  function notesAudience(n, key){
    // Back-compat: old flat schema (n.wahoos/areasToWorkOn/tips with no installer/manager
    // split) reads as the manager-facing set and leaves installer-facing empty, so nothing
    // is lost for any job file not yet migrated to the split schema.
    if(!n || typeof n !== "object") return null;
    if(n[key] && typeof n[key] === "object") return n[key];
    if(key === "manager" && (n.wahoos || n.areasToWorkOn || n.tips)){
      return { wahoos:n.wahoos, areasToWorkOn:n.areasToWorkOn, tips:n.tips };
    }
    return null;
  }
  function renderNotesList(a){
    var out = '';
    if(!a) return out;
    if(a.wahoos && a.wahoos.length) out += '<div class="notes-math"><h4>Wahoos</h4><ul>'+a.wahoos.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul></div>';
    if(a.areasToWorkOn && a.areasToWorkOn.length) out += '<div class="notes-math"><h4>Areas To Work On</h4><ul>'+a.areasToWorkOn.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul></div>';
    if(a.tips && a.tips.length) out += '<div class="notes-math"><h4>Tips To Improve The KPIs</h4><ul>'+a.tips.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul></div>';
    return out;
  }
  function renderPublicNotesSection(run){
    var n = run.notes;
    var installer = notesAudience(n, "installer");
    var manager = notesAudience(n, "manager");
    var installerHtml = renderNotesList(installer) || '<div class="empty">No notes for this snapshot.</div>';
    var managerHtml = renderNotesList(manager) || '<div class="empty">No notes for this snapshot.</div>';
    var out = '<div class="section"><div class="section-head"><h2>Notes From This Run</h2>';
    out += '<div class="section-note">What the numbers above mean, in plain words — one read for the crew, one for the manager.</div></div>';
    out += '<div class="two-col">';
    out += '<div class="panel"><h3>For The Installer</h3>'+installerHtml+'</div>';
    out += '<div class="panel"><h3>For The Manager</h3>'+managerHtml+'</div>';
    out += '</div></div>';
    return out;
  }

  // Turns one dense wall-of-text paragraph into short, independently readable lines — Tom,
  // 2026-09-26: "rework the password info so its readable not a giant unreadable paragraph."
  // Heuristic sentence split on ./!/? followed by whitespace and a capital/digit/quote, with
  // a short abbreviation guard (vs., Inc., etc.) so "Thermal Supply, Inc. was..." or
  // "vs. actual" don't fracture mid-thought. Purely a display transform — the underlying
  // notes.math/versionNotes string in the JSON is untouched.
  var READABLE_ABBR = ["vs","etc","eg","ie","inc","co","no","approx","dept","est","mr","mrs","dr","jr","sr"];
  function splitReadable(text){
    if(!text) return [];
    var lines = String(text).replace(/\r\n/g,'\n').split(/\n+/);
    var out = [];
    lines.forEach(function(line){
      line = line.trim();
      if(!line) return;
      var tokens = line.split(/([.!?])\s+(?=[A-Z0-9"“])/);
      var buf = '';
      for(var i=0;i<tokens.length;i++){
        var tok = tokens[i];
        if(tok === '.' || tok === '!' || tok === '?'){
          var wordMatch = buf.match(/(\w+)\s*$/);
          var lastWord = wordMatch ? wordMatch[1].toLowerCase() : '';
          buf += tok;
          if(READABLE_ABBR.indexOf(lastWord) === -1){
            out.push(buf.trim());
            buf = '';
          }
        } else {
          buf += tok;
        }
      }
      if(buf.trim()) out.push(buf.trim());
    });
    return out.filter(Boolean);
  }
  function renderReadableBlock(text){
    var parts = splitReadable(text);
    if(!parts.length) return '';
    if(parts.length === 1) return '<div class="free-text">'+esc(parts[0])+'</div>';
    return '<ul>'+parts.map(function(p){ return '<li>'+esc(p)+'</li>'; }).join('')+'</ul>';
  }
  // Dashboard-style, computed KPI math breakdown (Tom, 2026-09-26: "the math broken down in
  // a very readable format") — a grid of small cards, each with its own inputs/formula/result
  // on separate lines, instead of prose. Built purely from targets/actuals already in scope in
  // renderDyn() (see mathCards below) — no schema change, works for every run automatically.
  function mathGrid(cards){
    if(!cards || !cards.length) return '';
    return '<div class="math-grid">'+cards.map(function(c){
      return '<div class="math-card"><div class="math-card-label">'+esc(c.label)+'</div>'+c.lines.map(function(l,i){
        return '<div class="math-line'+(i===c.lines.length-1?' result':'')+'">'+l+'</div>';
      }).join('')+'</div>';
    }).join('')+'</div>';
  }

  function renderNotesMathBody(run, methodologyHtml){
    var n = run.notes;
    var out = '';
    if(n && typeof n === "object"){
      if(n.math){
        out += '<div class="notes-math"><h4>Math &amp; Notes</h4>'+renderReadableBlock(n.math)+'</div>';
      }
      if(n.versionNotes){
        out += '<div class="notes-math"><h4>Version Notes</h4>'+renderReadableBlock(n.versionNotes)+'</div>';
      }
    } else if(typeof n === "string" && n){
      out += '<div class="notes-math"><h4>Notes (legacy)</h4>'+renderReadableBlock(n)+'</div>';
    }
    if(methodologyHtml){
      out += '<div class="notes-math"><h4>Methodology Notes</h4>'+methodologyHtml+'</div>';
    }
    if(!out) out = '<div class="empty">No notes for this snapshot.</div>';
    return out;
  }

  var JOB = null, selected = 0;

  function renderShell(job){
    var meta = job.meta || {};
    var runs = job.runs || [];
    LOC.title = (meta.jobNumber ? meta.jobNumber + " — " : "") + "Installer Report";

    var out = '';
    out += '<header class="top"><div class="top-inner">';
    out += '<div class="brand-row"><div class="brand"><span class="brand-mark"></span><span class="brand-name">Omni Mechanical</span></div>';
    out += '<span class="status-badge">'+runs.length+' report'+(runs.length===1?'':'s')+'</span></div>';
    out += '<h1 class="job-title">'+esc(meta.jobNumber||'')+(meta.jobName?' — '+esc(meta.jobName):'')+'</h1>';
    if(meta.siteAddress) out += '<div class="job-sub">'+esc(meta.siteAddress)+'</div>';
    out += '<div class="chip-row">';
    if(meta.department) out += '<span class="chip">'+esc(meta.department)+'</span>';
    if(meta.jobType) out += '<span class="chip">'+esc(meta.jobType)+'</span>';
    if(COPY_LABEL) out += '<span class="chip"><strong>'+esc(COPY_LABEL)+'</strong></span>';
    if(meta.final) out += '<span class="chip"><strong>FINAL REPORT</strong> — job closed, no further runs</span>';
    out += '</div></div></header>';

    out += '<div class="wrap">';

    out += '<div class="info-card">';
    function infoCell(label,val){ return val ? '<div class="info-cell"><div class="info-label">'+esc(label)+'</div><div class="info-value">'+esc(val)+'</div></div>' : ''; }
    out += infoCell("Customer", meta.customer);
    out += infoCell("Installer / Crew", meta.crew ? (meta.installer?meta.installer+" · ":"")+meta.crew : meta.installer);
    out += infoCell("Construction manager", "Joshua Beggs");
    out += infoCell("Lead (foreman)", meta.foreman);
    out += '</div>';

    if(meta.preBuildOpsCosts) out += '<div class="panel" style="margin:12px 0;border-left:4px solid #39ff14;"><div class="free-text"><strong>Cost data may be incomplete.</strong> Jobs added to BuildOps before November 15, 2025 had their costs kept in another system, so the cost, margin and bonus figures on this report may be missing part of the spend.</div></div>';
    out += '<div class="tab-bar" id="tabbar"></div>';
    out += '<div class="dyn" id="dyn"></div>';

    var qualityHtml = QUALITY_STANDARDS.map(function(g){
      return '<div class="notes-math"><h4>'+esc(g.category)+'</h4><ul>'+g.items.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ul></div>';
    }).join('');
    out += '<div class="section two-col">';
    out += '<div class="panel"><h3>Safety Standards</h3><ul>'+SAFETY_STANDARDS.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ul></div>';
    out += '<div class="panel"><h3>Quality Standards</h3><div class="section-note" style="margin-bottom:10px;">Things to remember on every job — grouped the same way Omni\'s QC Checklist form groups them, condensed so it\'s actually memorable.</div>'+qualityHtml+'</div>';
    out += '</div>';

    out += '<div class="section"><div class="panel"><h3>Scope of Work</h3>'+(job.scope ? '<div class="free-text">'+esc(job.scope)+'</div>' : '<div class="empty">No scope notes provided.</div>')+'</div></div>';

    out += '<footer><span>Omni Mechanical · Installer Job Report</span><span>'+runs.length+' snapshot'+(runs.length===1?'':'s')+' on file</span></footer>';
    out += '</div>';

    VROOT.getElementById('app').innerHTML = out;
  }

  function renderTabBar(job){
    var runs = job.runs || [];
    var bar = VROOT.getElementById('tabbar');
    var latest = Math.max(0, runs.length - 1);
    if(selected < 0 || selected >= runs.length) selected = latest;
    bar.innerHTML = runs.length ? '<div class="section-note">Latest report · '+esc(runs[latest].label||('Report '+(latest+1)))+(fmtDateShort(runs[latest].capturedAt)?' · '+esc(fmtDateShort(runs[latest].capturedAt)):'')+'</div>' : '';
    var old = runs.map(function(r,i){return {r:r,i:i};}).filter(function(x){return x.i!==latest;}).reverse();
    var doc = VROOT.ownerDocument || document;
    var history = doc.createElement('details'); history.className = 'panel previous-job-reports';
    history.innerHTML = '<summary>Previous reports ('+old.length+')</summary><div class="previous-job-report-list"></div>';
    var list = history.querySelector('.previous-job-report-list'), shown = 7;
    function appendBatch(){
      old.slice(list.children.length, list.children.length+shown).forEach(function(x){
        var r=x.r, d=fmtDateShort(r.capturedAt), btn=doc.createElement('button');
        btn.type='button'; btn.className='tab-btn'+(x.i===selected?' active':''); btn.setAttribute('data-idx',x.i);
        btn.innerHTML=esc(r.label||('Report '+(x.i+1)))+(d?'<span class="tab-date">'+esc(d)+'</span>':''); list.appendChild(btn);
      });
      var more=history.querySelector('[data-more-reports]'); if(more)more.remove();
      if(list.children.length<old.length){more=doc.createElement('button');more.type='button';more.className='btn';more.setAttribute('data-more-reports','');more.textContent='+30 more ('+(old.length-list.children.length)+' remaining)';more.addEventListener('click',function(){shown=30;appendBatch();});history.appendChild(more);}
    }
    appendBatch();
    var previous=bar.nextElementSibling;
    if(previous&&previous.classList.contains('previous-job-reports'))previous.remove();
    var dyn=VROOT.getElementById('dyn'); dyn.after(history);
    Array.prototype.forEach.call(history.querySelectorAll('.tab-btn'), function(btn){
      btn.addEventListener('click', function(){
        selected = Number(btn.getAttribute('data-idx'));
        renderTabBar(job);
        renderDyn(job);
      });
    });
  }


  // ---- KPI points (Tom 2026-11-16). Field: Hours 30, Cost 20, Daily check-ins 20, Daily reports 15 (lead), QC checklist 15 (lead).
  // Manager: Margin 25, Cost 20, Purchasing 20, Hours 15, Reports 10, QC 10. Every area pays its % of success times its weight
  // (e.g. 80% of reports filed = 80% of the report points). Nothing is all-or-nothing; only a safety incident removes the share.
  var QC_LIVE = true;   // Tom 2026-11-12: QC counts now, as a lead metric (filed or not), not from 2027
  var CONSTRUCTION_MANAGER = 'Joshua Beggs';   // Tom 2026-11-12: Josh is the project manager on every construction job and the only one scored as manager. BuildOps' PM field holds whoever sold it (Tom/Lucas); never scored
  function frac(v){ if(v===null||v===undefined||isNaN(v)) return null; return Math.max(0,Math.min(1,v/100)); }
  function jobPoints(run){if(window.CCProfiles&&!CCProfiles.owner())return null;
    var T = (run && run.targets) || {}, A = (run && run.actuals) || null;
    if(!A) return null;
    // Tom 2026-11-16: full credit at or under 80% of budget; straight line down to zero at 115% of budget (Tom 11/20).
    function curve(used, zeroAt){ if(used===null) return null; if(used<=0.8) return 100; if(used>=zeroAt) return 0; return (zeroAt-used)/(zeroAt-0.8)*100; }
    var hrsPct = (num(T.hours)>0 && num(A.hours)!==null) ? curve(num(A.hours)/num(T.hours), 1.15) : null;
    var cstPct = (num(T.totalCost)>0 && num(A.totalCost)!==null) ? curve(num(A.totalCost)/num(T.totalCost), 1.15) : null;
    var mm = (A.managerMetrics||{}).purchasing||{};
    var purPct = (num(mm.fieldOrderCount)>0) ? 100 - num(mm.flaggedOrderCount)/num(mm.fieldOrderCount)*100 : null; // share of POs not flagged
    var marPct = (num(A.marginPct)!==null && num(T.marginPct)>0) ? num(A.marginPct)/num(T.marginPct)*100 : null;    // actual margin / target margin
    var fr = A.fieldReports || {};
    var teamRep = (num(fr.expected)>0) ? Math.min(100, num(fr.submitted)/num(fr.expected)*100) : null;
    var qf = (A.qc && A.qc.forms) || [], lq = qf.length ? qf[qf.length-1] : null;
    // QC = lead metric (Tom 2026-11-12): a checklist is due at the end of rough-in and again at completion (one only when both happen together).
    // Rough-in counts as reached at 50% of budget hours (5 site days when there is no hours budget). Filed = distinct checklist dates. Not due yet = not scored.
    var jDone = !!(CURRENT && (CURRENT.frozen || /complete|closed/i.test(String(CURRENT.status||''))));
    var siteDays = num(fr.expected) || 0;
    var roughDue = jDone || (num(T.hours)>0 ? num(A.hours) >= 0.5*num(T.hours) : siteDays >= 5);
    var qcDue = jDone ? (siteDays <= 5 ? 1 : 2) : 0;   // Tom 2026-11-12: QC only counts once the job is done, and only against the lead
    var qcSeen = {}; qf.forEach(function(f){ if(f && f.formDate) qcSeen[f.formDate] = 1; });
    var qcFiled = Object.keys(qcSeen).length;
    var qcPct = qcDue > 0 ? Math.min(qcFiled, qcDue) / qcDue * 100 : null;
    var safe = !(A.safetyIncident === true);
    var hrs = frac(hrsPct), cst = frac(cstPct), pur = frac(purPct), mar = frac(marPct), qc = frac(qcPct);
    function pts(r,w){ return r===null ? null : r*w; }
    function row(name, who, repPct, isLead, ciPct){
      var rep = frac(repPct), ci = frac(ciPct===undefined?null:ciPct);
      var o = {name:name, who:who, repPct:repPct, ciPct:(ciPct===undefined?null:ciPct), pct:{hrs:hrsPct,cost:cstPct,pur:purPct,mar:marPct,qc:qcPct,rep:repPct}};
      var parts, max;
      if(who==='manager'){ parts = {mar:pts(mar,25), cost:pts(cst,20), pur:pts(pur,20), hrs:pts(hrs,15), rep:pts(rep,10)}; max = {mar:25,cost:20,pur:20,hrs:15,rep:10}; }
      else { parts = {hrs:pts(hrs,17.5), cost:pts(cst,15), ci:pts(ci,20), rep:pts(rep,20), qc:(isLead?pts(qc,10):null)}; max = {hrs:17.5,cost:15,ci:20,rep:20,qc:isLead?10:0}; }
      var got = 0, avail = 0;
      Object.keys(max).forEach(function(k){ if(parts[k]!==null && parts[k]!==undefined){ got += parts[k]; avail += max[k]; } });
      o.parts = parts; o.max = max; o.got = got; o.avail = avail;
      o.score = avail>0 ? got/avail*100 : null;
      o.gateFail = !safe;
      o.gateWhy = !safe ? 'Safety incident on this job' : '';
      return o;
    }
    var rows = [];
    var bp = Array.isArray(fr.byPerson) ? fr.byPerson : [];
    var leadName = null, leadDays = 0; bp.forEach(function(p){ if(p && num(p.expected) > leadDays){ leadDays = num(p.expected); leadName = p.name; } });   // the job's lead = most days as lead on site; QC is the lead's
    var ACT = (window.__BOARD__ && window.__BOARD__.activeEmployees) || null;   // Tom 2026-11-12: people who have left are not shown in points
    bp = bp.filter(function(p){ return !ACT || !p || ACT.indexOf(p.name) >= 0; });
    var GR = (window.__BOARD__ && window.__BOARD__.groups) || {};   // Tom 2026-11-16: service techs are scored on service KPIs, not on construction jobs
    var hasGR = Object.keys(GR).length > 0;   // groups list = scored field people only (management, sales and the construction manager are paid from their own pools)
    bp = bp.filter(function(p){ return !p || (GR[p.name] !== 'service' && (!hasGR || (p.name in GR)) && p.name !== CONSTRUCTION_MANAGER); });
    bp.forEach(function(p){ if(p && p.name && (num(p.expected)>0 || num(p.days)>0)) rows.push(row(p.name,'installer', num(p.expected)>0 ? Math.min(100, num(p.filed)/num(p.expected)*100) : null, p.name===leadName, (num(p.cidays)>0 && p.checkin!==undefined) ? Math.min(100, num(p.checkin)/num(p.cidays)*100) : null)); });   // check-in = days on this job with a Daily Check-In   // days = on site; expected = days as lead (the daily report is the lead's job)
    if(!rows.length) rows.push(row('Crew (no per-person report data yet)','installer', teamRep, true));
    if(false && VIEW !== 'public'){ rows.push(row(((JOB && JOB.meta && JOB.meta.manager) || CONSTRUCTION_MANAGER)+' (construction manager)','manager', teamRep)); }
    return {rows:rows, qcLive:QC_LIVE};
  }
  function weightsHtml(){   // the rules, in one place (Tom 11/17 9:13 PM)
    return '<div class="pts-how"><p><strong>How the points work.</strong> Every day you work a job is worth up to 100 points, split by area: Daily check-in 20, Daily report 20, Labor $ 17.5, Material &amp; other cost 15, Hours 17.5, QC checklist 10. Each area pays the % you hit. Labor $, material &amp; other cost and hours pay full points at or under 80% of budget and slide to zero at 115%. Budgets are BuildOps\' Updated Budget: starting budget plus approved change orders. Jobs with phases (and change orders over 16 hours, which get their own phase) are judged phase by phase.</p>'
      + '<p><strong>Who carries what (your tag on each card):</strong></p><ul style="margin:4px 0 8px 18px;padding:0;">'
      + '<li><strong>Lead</strong>: most hours on the job. Check-ins, daily reports on days you run the site, and the full Labor $, cost and hours result, plus QC.</li>'
      + '<li><strong>Co-lead</strong>: Journeyman-level with at least half the lead\'s hours. Same as the lead except QC; results weighted by your days on site.</li>'
      + '<li><strong>Phase lead</strong>: most hours in a phase (or a change order phase). The full result for that phase only.</li>'
      + '<li><strong>Helper / Crew</strong>: check-ins, daily reports on days you run the site, and a piece of the helpers\' share of the hours and labor $ damage. Under 10% of the job\'s hours = none, 25% or more = a full helper piece, 15% of the hours = 15% of a piece, scaling up to full at 25%. None if you came on after 75% of the job\'s man-hours were already spent.</li>'
      + '<li><strong>Own share (left)</strong>: people who have left carry their own share so the guys still here don\'t. Shown grayed out, no bonus.</li></ul>'
      + '<p><strong>Check-ins</strong> count every day from 10/20/26, when they were made mandatory. Before that, a check-in you did still earns points and a missed one doesn\'t count against you. <strong>Daily reports</strong> count every day you are the lead on site, in the quarter. <strong>A bad job\'s damage is shared, not copied:</strong> each job has a max hit per area (20 days\' worth of that area\'s points, less if the job is smaller or less over). It\'s split across the crew: leads 75%, helpers 25% (less if helpers were under 25% of the hours), weighted by days. Ten guys on a bad job split one hit; they don\'t each take the full one.</p></div>';
  }
  function pointsHtml(run){if(window.CCProfiles&&!CCProfiles.owner())return '';
    var P = jobPoints(run); if(!P) return '';
    var provisional = !isDone(CURRENT || {status: JOB && JOB.meta && JOB.meta.status});
    function cell(v,mx){ if(mx===0) return '<td>lead only</td>'; if(v===null||v===undefined) return '<td>n/a</td>'; return '<td>'+Math.round(v)+' / '+mx+'</td>'; }
    var qd = new Date(), qn = Math.floor(qd.getMonth()/3)+1;
    var h = '<div class="live-banner">This program is live and applies to the current quarter (Q'+qn+' '+qd.getFullYear()+'). It is affecting bonus amounts and eligibility now.</div>' + poolBanner();
    var EX = ((window.__BOARD__ && window.__BOARD__.excluded) || (BOARD && BOARD.excluded) || {})[String((JOB && JOB.meta && JOB.meta.jobNumber) || '')];
    if(EX){ var exs = Object.keys(EX).map(function(k){ return (k==='*'?'Everyone':k)+': '+EX[k]; }).join('; '); h += '<div class="count-note" style="border-left-color:var(--critical);">Excluded from scoring by admin. '+esc(exs)+'</div>'; }
    var st = String((CURRENT && CURRENT.status) || (JOB && JOB.meta && JOB.meta.status) || '');
    h += '<div class="count-note">'+(/closed/i.test(st) ? 'This job is Closed. Its results (labor $, material & other cost, hours, QC) count in the quarter it was Closed, weighted by each person\'s days on it. A bad job\'s hit is capped and split across the crew.' : (provisional ? 'In progress. Check-ins and daily reports count every day you work it this quarter. Labor $, cost, hours and QC count once the job is finished (or now, if it is already past 115% of budget).' : 'Finished, waiting on accounting to close it. Check-ins and daily reports already count; labor $, cost, hours and QC count in the quarter it is Closed (shown below as they will count).'))+'</div>';
    // Tom 11/17 7:48 PM: the same person cards as the Review tab, from the quarterly scoring itself (kpiLines), people who left grayed out
    var lastRun0 = JOB && JOB.runs && JOB.runs[JOB.runs.length-1];
    var KL = (JOB && JOB.kpiLines && (!lastRun0 || !run || run === lastRun0 || run.capturedAt === lastRun0.capturedAt)) ? JOB.kpiLines : null;
    if(!(KL && (KL.lines||[]).length)){   // no quarterly scoring on this job yet: the same cards, from this run's numbers
      var LBL = {hrs:'Hours', cost:'Cost', ci:'Check-ins', rep:'Daily reports', qc:'QC'};
      KL = { quarter: '', asOf: (run && run.capturedAt) || '', lines: P.rows.filter(function(r){ return r.who !== 'manager'; }).map(function(r){
        return { emp: r.name, role: (r.max && r.max.qc > 0) ? 'Lead' : '', pct: r.score, got: r.got, pos: r.avail, extra: 0,
                 areas: Object.keys(r.max||{}).filter(function(k){ return r.max[k] > 0 && r.parts[k] !== null && r.parts[k] !== undefined; })
                   .map(function(k){ return [LBL[k]||k, Math.round(r.parts[k] / r.max[k] * 100), r.parts[k], r.max[k]]; }) }; }) };
    }
    var lastRun = JOB && JOB.runs && JOB.runs[JOB.runs.length-1];
    if(KL && (KL.lines||[]).length){
      h += '<div class="section"><div class="section-head"><h2>Points on This Job</h2><div class="section-note">'+esc(KL.quarter||'')+' · as of '+esc(KL.asOf||'')+'. Each area shows points earned / points possible and the %. People who have left show grayed out and get no bonus.</div></div><div class="panel"><div class="rv-people">';
      KL.lines.slice().sort(function(a,b){ return (a.former?1:0)-(b.former?1:0) || (b.pos||0)-(a.pos||0); }).forEach(function(l){ h += personCard(l, {}); });
      h += '</div>' + weightsHtml() + '</div></div>';
      return h;
    }
    h += '<div class="section"><div class="section-head"><h2>Points Earned on This Job</h2><div class="section-note">'+(provisional?'Provisional — the job is still open, so these move every update. ':'')+'Points earned out of points available for each person on this job. Everyone on the job shares its hours and cost results; report points are each person’s own. These add up across every job the person works in the quarter; the quarterly report turns the total into a share.</div></div>';
    h += '<div class="panel"><div class="pts-wrap"><table class="pts-table"><thead><tr><th>Person</th><th>Hours</th><th>Cost</th><th>Daily check-ins</th><th>Daily reports (lead)</th><th>QC checklist (lead)</th><th>Points on this job</th></tr></thead><tbody>';
    P.rows.forEach(function(r){
      if(r.who==='manager'){ return; }
      h += '<tr><td>'+esc(r.name)+'</td>'+cell(r.parts.hrs,r.max.hrs)+cell(r.parts.cost,r.max.cost)+'<td>'+(r.ciPct===null?'n/a':Math.round(r.parts.ci)+' / '+r.max.ci+' <span style="font-weight:400;opacity:.75;">('+Math.round(r.ciPct)+'% of days)</span>')+'</td><td>'+(r.repPct===null?'n/a':Math.round(r.parts.rep===null?0:r.parts.rep)+' / '+r.max.rep+' <span style="font-weight:400;opacity:.75;">('+Math.round(r.repPct)+'% filed)</span>')+'</td>'+cell(r.parts.qc,r.max.qc)+'<td class="pts-tot">'+(r.avail>0?Math.round(r.got)+' / '+Math.round(r.avail):'n/a')+'</td></tr>';
    });
    h += '</tbody></table></div>';
    var mrow = P.rows.filter(function(r){ return r.who==='manager'; })[0];
    if(mrow){
      h += '<div class="pts-wrap"><table class="pts-table"><thead><tr><th>Manager</th><th>Margin</th><th>Cost</th><th>Purchasing</th><th>Hours</th><th>Reports</th><th>Points on this job</th></tr></thead><tbody><tr><td>'+esc(mrow.name)+'</td>'+cell(mrow.parts.mar,25)+cell(mrow.parts.cost,20)+cell(mrow.parts.pur,20)+cell(mrow.parts.hrs,15)+cell(mrow.parts.rep,10)+'<td class="pts-tot">'+(mrow.avail>0?Math.round(mrow.got)+' / '+Math.round(mrow.avail):'n/a')+'</td></tr></tbody></table></div>';
    }
    h += '<p class="pts-how"><strong>How you earn it (sliding scale).</strong> Every area pays the percentage you achieve in it. <strong>Hours</strong> (30) and <strong>Cost</strong> (20): full points at or under 80% of budget, then down in a straight line to zero at 115% of budget. <strong>Daily check-ins</strong> (20, everyone): share of the days you worked this job that have your Daily Check-In. <strong>Daily reports</strong> (15, lead on site): share of your days as lead that have a BuildOps daily report. <strong>QC checklist</strong> (15, the job\'s lead) counts once the job is done: one at the end of rough-in and one at completion (just one when the job ran 5 site days or less). An area with no data is left out of both earned and available points.</p>';
    h += '<p class="pts-how"><strong>How the quarterly bonus works.</strong> Every day you work counts. <strong>Daily habits</strong> score every day, on every job, finished or not: Daily check-in (20 a day) and, on days you are lead, the Daily report (15 a day). <strong>Job results</strong> (hours 30, cost 20, QC 15 for the job lead) score once, in the quarter the job is Closed, times every day you worked it, even days from earlier quarters, so a long job pays off for the whole crew that ran it. Your score = points earned ÷ points available. Finishing under 80% of budget earns extra credit, which only makes up points missed elsewhere: it never takes a score past 100%. Reach the bar (<strong>50% this quarter only; next quarter 75% minimum, still subject to change</strong>) and you are in; the field pool is split evenly among everyone in, construction and service. Service techs are scored on their own service KPIs (Service tab). A safety incident removes that quarter\'s share. Eligibility and payout timing follow the signed Quarterly Incentive Plan. Questions: <a href="mailto:construction@omnimechusa.com">construction@omnimechusa.com</a>.</p></div></div>';
    return h;
  }
  function money(v){ return '$' + Number(v||0).toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2}); }
  function poolBanner(){if(window.CCProfiles&&!CCProfiles.owner())return '';   // Tom 2026-11-16: same pool number on every KPI report, recalculated every board run
    var P = (window.__BOARD__ && window.__BOARD__.pool) || (BOARD && BOARD.pool); if(!P || !P.current) return '';
    return '<div class="pool-banner"><div><span class="pool-k">Current pool · '+esc(P.quarter||'')+'</span><span class="pool-v">'+money(P.current.field)+'</span><span class="pool-s">'+P.current.jobs+' jobs over $1,000 moved to Closed this quarter, all departments</span></div><div><span class="pool-k">Projected pool</span><span class="pool-v">'+money(P.projected.field)+'</span><span class="pool-s">current + finished jobs not Closed yet + open jobs on pace to finish this quarter ('+P.projected.jobs+' jobs). On pace = billed at or above a bar that slides from 80% at the start of the quarter to 100% at the end'+(P.bar!=null?' ('+P.bar+'% today)':'')+' and still billing in the last 45 days; their cost is projected to the finish. Jobs paid in an earlier bonus never count again.</span></div><div class="pool-s" style="flex-basis:100%;">Field share = 5% of each job’s margin; a job that misses its budget margin takes the shortfall out instead. Recalculated '+fmtDate(P.asOf)+'.</div></div>';
  }
  function renderService(){if(window.CCProfiles&&!CCProfiles.owner()){VROOT.getElementById('dyn').innerHTML='';return;}
    var S = BOARD.service || {}, rows = S.rows || [], people = S.people || [], M = S.managers || {field:'Tim Mitchell (VP Service - Technical Manager)', sales:'Jack Tacchi (Service Operations Manager)'};
    function f(v){ return (v===null||v===undefined) ? 'n/a' : Math.round(v)+'%'; }
    var h = '<div class="shell"><h1 style="margin:18px 0 4px;">Service KPIs</h1><div class="section-note">'+esc(S.quarter||'')+' · as of '+esc(S.asOf||'')+'. Every service or maintenance job a tech worked is worth up to 100 points. Service managers: '+esc(M.field)+' and '+esc(M.sales)+'.</div>';
    h += '<div class="live-banner">This program is live for the current quarter.</div>' + poolBanner();
    h += '<div class="section"><div class="section-head"><h2>Score by tech</h2><div class="section-note">Service is its own list with its own goals. Every visit you submit this quarter scores its report. Job results count when the job is billed (or Closed if it was never billed), times every visit you made on it; a maintenance PM counts when it is completed. Jobs from before this quarter are past jobs: listed below, not scored. The maintenance column shows your maintenance jobs on their own; it only moves your score if you do maintenance.</div></div><div class="panel"><div class="pts-wrap"><table class="pts-table"><thead><tr><th>Tech</th><th>Jobs counted</th><th>Score (counted)</th><th>Maintenance part</th><th>Finished jobs (preview)</th><th>Preview score</th><th>Recommendations (sold / decided)</th></tr></thead><tbody>';
    people.forEach(function(p){ var m = p.maint || {}; h += '<tr><td>'+esc(p.emp)+'</td><td>'+p.jobs+'</td><td class="pts-tot">'+f(p.pct)+'</td><td>'+(m.jobs ? f(m.pct)+' on '+m.jobs+' job'+(m.jobs>1?'s':'') : 'no maintenance jobs')+'</td><td>'+p.preview_jobs+'</td><td>'+f(p.preview_pct)+'</td><td>'+esc(String(p.recs||'none'))+(p.recpct!=null?' · '+f(p.recpct):'')+'</td></tr>'; });
    if(!people.length) h += '<tr><td colspan="7">No service jobs yet this quarter.</td></tr>';
    h += '</tbody></table></div></div></div>';
    function fp(r, a){   // % with the points behind it: "75% (19/25)" - Tom 11/17
      var v = (r.pct||{})[a], pt = (r.pts||{})[a];
      if(v===null||v===undefined) return 'n/a';
      return Math.round(v)+'%'+(pt?' <span style="color:var(--ink-soft);font-size:.8rem;">('+pt[0]+'/'+pt[1]+')</span>':' <span style="color:var(--ink-soft);font-size:.75rem;">(counts when billed)</span>');
    }
    function table(title, list, maint){
      var t = '<div class="section"><div class="section-head"><h2>'+title+'</h2></div><div class="panel"><div class="pts-wrap"><table class="pts-table"><thead><tr><th>Tech</th><th>Job</th><th>Customer / site</th><th>Counts</th><th>Hours</th>'+(maint?'':'<th>Fixed / diagnosed 1st visit</th><th>Repaired 1st trip w/ part</th>')+'<th>No callback</th><th>'+(maint?'Maintenance reports':'Visit reports')+'</th><th>Points</th></tr></thead><tbody>';
      list.forEach(function(r){ var p = r.pct || {}; t += '<tr><td>'+esc(r.emp)+'</td><td>'+esc(r.key)+'</td><td>'+esc((r.name||'').slice(0,34))+(r.desc?'<div style="font-size:.8rem;color:var(--ink-soft);max-width:340px;">'+esc(r.desc.slice(0,160))+'</div>':'')+(r.office?'<div style="font-size:.8rem;color:var(--warn);">'+esc(r.office)+'</div>':'')+'</td><td>'+(r.excluded?'Excluded: '+esc(r.excluded):(r.counts?'Yes':'Not yet'))+'</td><td>'+fp(r,'hrs')+'</td>'+(maint?'':'<td>'+fp(r,'ftf')+'</td><td>'+fp(r,'rfv')+'</td>')+'<td>'+fp(r,'cb')+'</td><td>'+fp(r,maint?'mrep':'rep')+'</td><td class="pts-tot">'+(r.pos?Math.round(r.got)+' / '+r.pos:'n/a')+'</td></tr>'; });
      if(!list.length) t += '<tr><td colspan="'+(maint?8:10)+'">None yet this quarter.</td></tr>';
      return t + '</tbody></table></div></div></div>';
    }
    h += table('Service calls: points by job', rows.filter(function(r){ return r.kind === 'Service' || !r.kind; }), false);
    h += table('Maintenance: points by job', rows.filter(function(r){ return r.kind === 'Maintenance'; }), true);
    var past = S.past || [];
    if(past.length){ h += '<div class="section"><details><summary style="cursor:pointer;font-weight:700;padding:8px 0;">Past jobs ('+past.length+' lines, Q2-Q3 2026) - scored in their own quarter, shown for the pattern, not counted this quarter</summary><div class="panel"><div class="pts-wrap"><table class="pts-table"><thead><tr><th>Quarter</th><th>Tech</th><th>Job</th><th>Customer / site</th><th>Type</th><th>Counted</th><th>Points</th></tr></thead><tbody>';
      past.forEach(function(x){ var sc = x.pos ? Math.round(Math.min(x.got+x.extra,x.pos)/x.pos*100)+'% ('+Math.round(x.got)+' / '+x.pos+')' : (x.excluded?'Excluded: '+esc(x.excluded):'n/a'); h += '<tr><td>'+esc(x.q)+'</td><td>'+esc(x.emp)+'</td><td>'+esc(x.key)+'</td><td>'+esc((x.name||'').slice(0,34))+(x.desc?'<div style="font-size:.8rem;color:var(--ink-soft);max-width:340px;">'+esc(x.desc.slice(0,160))+'</div>':'')+'</td><td>'+esc(x.kind||'')+'</td><td>'+esc(x.date)+'</td><td class="pts-tot">'+sc+'</td></tr>'; });
      h += '</tbody></table></div></div></details></div>'; }
    h += '<div class="section"><div class="panel"><p class="pts-how"><strong>How service points work.</strong> Techs have no daily check-ins or field reports. <strong>Visit reports</strong> (30 per visit): every visit you submit is graded from what you entered on the visit in BuildOps: what you found when you got there and what was done (summary note), what else needs to be done (a recommendation, or say nothing else is needed), <strong>photos: 4 or more</strong> (fewer gets partial credit), and the asset tagged when the call involves one. <strong>Service call results</strong>, scored when the job is billed (or Closed if never billed), times every visit you made on it: <strong>Hours</strong> (25) vs. the job\'s budgeted hours, full points at or under 80%, zero at 110% (T&amp;M jobs and jobs with no hour budget left out); <strong>Fixed or diagnosed on the 1st visit</strong> (12.5): fixed or diagnosed on visit 1 = 100%, visit 2 = 50%, later = 0%; <strong>Repaired on the 1st trip with the part</strong> (12.5): once the repair is approved, done on the trip(s) it was set up for = 100%, one extra trip = 50%, more = 0%; <strong>No callback</strong> (20): no warranty / no-charge return at the same property within 30 days. More time on the same job isn\'t a callback, and a return for a repair you recommended never counts against you.</p>';
    h += '<p class="pts-how"><strong>Maintenance (service agreement) jobs</strong> have their own set: <strong>Maintenance reports</strong> (40 per visit) graded the same way, with the asset always required; <strong>Hours</strong> (35) vs. the job\'s budgeted hours, or the visit\'s scheduled time; <strong>No callback</strong> (25). Each PM counts when it is completed. Scheduling is not the tech\'s measure.</p>';
    h += '<p class="pts-how">Extra credit only makes up missed points; scores top out at 100%. Bar: <strong>50% this quarter only; next quarter 75% minimum, still subject to change</strong>. One field pool, split evenly among everyone in on either list. Every service and maintenance job gets a KPI report in SharePoint (Service › KPI Reports, the week it was billed, or Closed if never billed; a PM the week it was completed), and one copy on the job in BuildOps. Questions: <a href="mailto:construction@omnimechusa.com">construction@omnimechusa.com</a>.</p></div></div></div>';
    VROOT.getElementById('app').innerHTML = h;
  }

  // ---------- REVIEW TAB (Tom 2026-11-16 11:48 PM) ----------
  // Jobs this quarter that pull someone under the bar they need. Tick to exclude the whole job, one person on it, or one phase's
  // hours; the page shows what each tick does to every person's score and to the pool split. Ticks are saved to this page's shared
  // data (db collection "exclusions"); Claude copies them into Excluded jobs.csv and the Monday run applies them.
  var JBDB_P = null;
  function jbDb(){   // common database: Claude outputs/boards/jobboard/<collection>.json via spdb.js
    if(!JBDB_P) JBDB_P = new Promise(function(res){ whenSPDB(function(SP){
      if(!SP){ res(null); return; }
      var db = SP.open('jobboard');
      if(SP.inCommandCenter){ res(db); return; }
      // switchover: first standalone open copies the old artifact db into SharePoint (only collections not there yet)
      var old = null; try{ old = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('db') : null; }catch(e){ old = null; }
      Promise.resolve(old).then(function(o){ return o ? db.migrateFrom(o, ['exclusions','updateRequests']) : null; }).then(function(){ res(db); }, function(){ res(db); });
    }); });
    return JBDB_P;
  }
  var RV = { st: null, db: null, dbState: 'loading', reason: {}, list: 'Construction', who: '' };
  function rvId(job, emp, phase){ return String(job) + '|' + (emp || '*') + '|' + (phase || ''); }
  function rvDocId(id){ return id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 140); }
  var REQUESTS21=null,REQUEST_ERROR21="",REQUEST_LOADING21=false,REQUEST_AT21=0;
  var requestTimer21=setInterval(function(){if(MODE==='review'&&ENV.host.isConnected)renderReview();},120000);
  window.addEventListener('pagehide',function(){clearInterval(requestTimer21);},{once:true});
  function rvInit(){
    if(RV.st) return;
    var R = BOARD.review || {}, st = {};
    Object.keys(R.excluded || {}).forEach(function(job){ var e = R.excluded[job] || {}; Object.keys(e).forEach(function(k){
      var ph = /^phase:/.test(k) ? k.slice(6) : '', emp = ph ? '*' : k; st[rvId(job, emp, ph)] = { job: job, emp: emp, phase: ph, reason: e[k] }; }); });
    RV.st = st;
    var P = jbDb();
    P.then(function(db){
      if(!db){ RV.dbState = 'none'; if(MODE === 'review') renderReview(); return; }
      RV.db = db; RV.dbState = 'ok';
      db.collection('exclusions').onSnapshot(function(snap){
        var was = RV.dbState; RV.dbState = 'ok'; // A readable empty collection can accept its first confirmed write.
        snap.docs.forEach(function(d){ var x = d.data() || {}; if(!x.job) return; var id = rvId(x.job, x.emp, x.phase);
          if(x.excluded) RV.st[id] = { job: String(x.job), emp: x.emp || '*', phase: x.phase || '', reason: x.reason || 'excluded on the Review tab' }; else delete RV.st[id]; });
        if(MODE === 'review') renderReview();
      }, function(e){ RV.dbState = 'error:' + ((e && (e.code || e.message)) || 'failed'); if(MODE === 'review') renderReview(); });
    }, function(){ RV.dbState = 'none'; if(MODE === 'review') renderReview(); });
  }
  function rvRemoved(job, emp, comp){   // points a line loses under the current ticks: [got, pos, extra]
    var st = RV.st;
    if(st[rvId(job, '*', '')] || st[rvId(job, emp, '')]){ var g=0,p=0,x=0; comp.forEach(function(c){ g+=c[2]; p+=c[3]; x+=c[4]; }); return [g,p,x]; }
    var g=0,p=0,x=0; comp.forEach(function(c){ if(c[1] && st[rvId(job, '*', c[1])]){ g+=c[2]; p+=c[3]; x+=c[4]; } }); return [g,p,x];
  }
  var RV_ELIGIBILITY56 = {file:null, epoch:null, checkedAt:0, pending:false};
  function rvQuarterEnd56(){
    var R = BOARD.review || {}, explicit = R.quarterEnd || R.end;
    if(/^\d{4}-\d{2}-\d{2}$/.test(explicit || '')) return explicit;
    var label = String(R.quarter || ''), q = /Q([1-4])/i.exec(label), y = /\b(20\d{2})\b/.exec(label);
    var asOf = /^(\d{4})-(\d{2})-\d{2}/.exec(R.asOf || '');
    if(q && y) return new Date(Date.UTC(+y[1], +q[1]*3, 0)).toISOString().slice(0,10);
    if(asOf) return new Date(Date.UTC(+asOf[1], Math.ceil(+asOf[2]/3)*3, 0)).toISOString().slice(0,10);
    return null;
  }
  function rvLoadEligibility56(){
    var epoch = window.CCProfiles && CCProfiles.epoch;
    if(RV_ELIGIBILITY56.epoch !== epoch) RV_ELIGIBILITY56 = {file:null, epoch:epoch, checkedAt:0, pending:false};
    var state = RV_ELIGIBILITY56;
    if(state.pending || Date.now()-state.checkedAt < 120000) return;
    state.pending = true;
    Promise.resolve().then(function(){
      if(!window.CCFinance56Bonus || !CCFinance56Bonus.readEligibility) throw Error('Private eligibility reader unavailable');
      return CCFinance56Bonus.readEligibility();
    }).then(function(file){
      if(window.CCProfiles) CCProfiles.stable(epoch);
      state.file = file && Array.isArray(file.people) ? file : null;
    },function(){ state.file = null; }).catch(function(){ state.file = null; }).then(function(){
      state.pending = false; state.checkedAt = Date.now();
      if(RV_ELIGIBILITY56 === state && (!window.CCProfiles || CCProfiles.epoch === epoch) && MODE === 'review') renderReview();
    });
  }
  function rvEligibilityWarning56(){
    if(!RV_ELIGIBILITY56.file) return RV_ELIGIBILITY56.pending ? 'Checking private bonus eligibility; pool membership unchanged until checked.' : 'Bonus eligibility file missing or invalid; pool membership unchanged.';
    return rvQuarterEnd56() ? '' : 'Review quarter end is missing; pool membership unchanged.';
  }
  function rvPersonEligibility56(person){
    var file = RV_ELIGIBILITY56.file, end = rvQuarterEnd56();
    var p = file && end && file.people.find(function(p){ return p.name === person.emp; });
    if(!p) return Object.assign({},person);
    var left = !!(p.lastDay && p.lastDay < end);
    return Object.assign({},person,{former:!!person.former || left, lastDay:p.lastDay || person.lastDay,
      ineligible:!!person.ineligible || left || p.eligible === false || !!(p.hireDate && p.hireDate > end)});
  }
  function rvEligibilityLabel56(person){
    return person.former ? 'Left · '+(person.lastDay || 'last day missing')+' · no bonus or share' : person.ineligible ? 'Not eligible · no bonus or share' : '';
  }
  function rvScores(extraTick){   // {emp|dept: pct} with the current ticks (+ one hypothetical tick)
    var R = BOARD.review || {}, saved = null;
    if(extraTick){ saved = RV.st; RV.st = Object.assign({}, saved); RV.st[extraTick.id] = extraTick; }
    var tot = {};
    (R.people || []).forEach(function(p){ var person = rvPersonEligibility56(p); tot[p.emp + '|' + p.dept] = { got: p.got, pos: p.pos, extra: p.extra, bar: p.bar, emp: p.emp, dept: p.dept, former: !!person.former, lastDay:person.lastDay, ineligible:!!person.ineligible }; });
    (R.jobs || []).forEach(function(j){ j.lines.forEach(function(l){ var t = tot[l.emp + '|' + l.dept]; if(!t) return; var r = rvRemoved(j.key, l.emp, l.comp || []); t.got -= r[0]; t.pos -= r[1]; t.extra -= r[2]; }); });
    if(saved) RV.st = saved;
    Object.keys(tot).forEach(function(k){ var t = tot[k]; t.pct = t.pos > 0.01 ? Math.min(t.got + t.extra, t.pos) / t.pos * 100 : null; t.inn = !t.former && !t.ineligible && t.pct !== null && t.pct >= t.bar; });
    return tot;
  }
  function rvPoolCount(tot){ var inn = {}; Object.keys(tot).forEach(function(k){ if(tot[k].inn) inn[tot[k].emp] = 1; }); return Object.keys(inn).length; }
  async function rvSave(t, on){
    if(!window.CCCanGrantException21 || !window.CCCanGrantException21()) throw Error('Only Tom can grant exceptions from Bonus');
    if(!RV.db || RV.dbState !== 'ok') throw Error('Exception storage is not ready; nothing changed');
    var id = rvId(t.job, t.emp, t.phase);
    try {
      await RV.db.doc('exclusions/' + rvDocId(id)).set({job:String(t.job),emp:t.emp,phase:t.phase||'',excluded:!!on,reason:t.reason||'',updatedAt:new Date().toISOString()});
      if(on) RV.st[id]={job:t.job,emp:t.emp,phase:t.phase,reason:t.reason||'Approved by Tom in Bonus'}; else delete RV.st[id];
      renderReview();
    } catch(e){ RV.dbState='error:'+((e && (e.code||e.message))||'save_failed');renderReview();throw e; }
  }
  // One person's points on one job: the same card on the Review tab and on the job's KPI report (Tom 11/17 7:48 PM). Every area shows
  // points earned / possible and the %.
  function rvB(t, c){ return '<span class="rv-b'+(c?' '+c:'')+'">'+t+'</span>'; }
  // Tom 11/20 10:22 PM: everything on the person card is a bubble. Red = costs points, green = full/near-full, white = info, gray = not scored.
  function personCard(l, o){
    o = o || {}; function f(v){ return (v===null||v===undefined) ? 'n/a' : Math.round(v)+'%'; }
    var h = '<div class="rv-person'+(o.off?' rv-off':'')+(l.below?' below':'')+(l.former?' former':'')+(o.picked?' picked':'')+'"><div class="rv-p-top">'+(o.check?'<label class="rv-check">'+o.check+'<span class="rv-p-name">'+esc(l.emp)+'</span></label>':'<span class="rv-p-name">'+esc(l.emp)+'</span>')+(l.role?'<span class="rv-chip">'+esc(l.role)+'</span>':'')+(o.review&&rvEligibilityLabel56(l)?'<span class="rv-chip">'+esc(rvEligibilityLabel56(l))+'</span>':l.former?'<span class="rv-chip">no longer here · no bonus</span>':'')+'<span class="rv-p-pct">'+f(l.pct)+'</span></div><div class="rv-bs">';
    h += rvB(l.pos ? '<b>'+Math.round(l.got)+' / '+Math.round(l.pos)+'</b> pts' : 'no points at stake');
    if(l.extra) h += rvB('+'+Math.round(l.extra)+' extra credit', 'ok');
    if(l.impact) h += rvB((l.impact>0?'+':'')+Math.round(l.impact)+' pts vs the bar', l.impact<0?'bad':'ok');
    if(l.below) h += rvB('under the bar', 'bad');
    if(l.preview) h += rvB('counts at close');
    var why = l.why || [], used = {};
    (l.areas||[]).forEach(function(a){
      var lab = a[0].replace(' (lead) / Visit reports',''), mine = why.filter(function(w){ return w.indexOf(a[0]+':')===0 || w.indexOf(a[0]+' - ')===0; });
      if(mine.length){ mine.forEach(function(w){ used[w]=1; h += rvB(esc(w.replace(a[0], lab)).replace(/\((\d+) of (\d+) pts\)/, '<b>$1/$2</b>'), 'bad'); }); return; }
      h += rvB(esc(lab)+' <b>'+Math.round(a[2])+'/'+Math.round(a[3])+'</b> · '+a[1]+'%', a[2] >= a[3] - 0.5 ? 'ok' : 'bad');
    });
    why.forEach(function(w){ if(!used[w]) h += rvB(esc(w), 'bad'); });
    if(l.capped) h += rvB('Capped: '+Math.round(l.capped)+' pts of the job\'s hit not on you');
    var fr0 = false;
    if(l.pacct) String(l.pacct).split(/;\s*|,\s*(?=daily reports)/).forEach(function(p){ if(!p) return; if(/daily reports 0 of 0/.test(p)) fr0 = true; h += rvB(esc(p)); });
    if(fr0 && l.fr && l.fr[1] > 0) h += rvB('daily reports '+l.fr[0]+' of '+l.fr[1]+' filed, all outside this quarter (not scored)', 'grey');
    if(o.eff) h += rvB(esc(o.eff), 'eff');
    return h + '</div></div>';
  }
  var FIXED_REVIEW = null;
  function renderReview(){if(window.CCProfiles&&!CCProfiles.owner())return '';
    if(!REQUEST_LOADING21 && Date.now()-REQUEST_AT21>=120000 && window.CCExceptionRequests21){
      REQUEST_LOADING21=true;REQUEST_AT21=Date.now();window.CCExceptionRequests21().then(function(rows){REQUEST_LOADING21=false;REQUESTS21=rows;REQUEST_ERROR21='';if(MODE==='review')renderReview();},function(){REQUEST_LOADING21=false;REQUEST_ERROR21='Exception request feed unavailable; requests have not been checked.';if(MODE==='review')renderReview();});
    }

    rvInit();
    rvLoadEligibility56();
    if(FIXED_REVIEW)RV.list=FIXED_REVIEW;
    var R = BOARD.review || {}, jobs = R.jobs || [];
    function f(v){ return (v===null||v===undefined) ? 'n/a' : Math.round(v)+'%'; }
    var base = rvScores(null), now = base, raw = (function(){ var s = RV.st; RV.st = {}; var t = rvScores(null); RV.st = s; return t; })();
    var L = RV.list; jobs = jobs.filter(function(j){ return (j.list || (j.dept === 'Service' ? 'Service' : 'Construction')) === L; });
    var names = {}; jobs.forEach(function(j){ j.lines.forEach(function(l){ names[l.emp] = 1; }); });
    if(RV.who && !names[RV.who]) RV.who = '';
    if(RV.who) jobs = jobs.filter(function(j){ return j.lines.some(function(l){ return l.emp === RV.who; }); });   // Tom 11/17: one person's jobs, whole cards kept
    if(RV.under) jobs = jobs.filter(function(j){ return j.below; });
    // Tom 11/17 7:48 PM: sort by what's driving the scores. Impact = points above (+) or below (-) the bar on that job, for the person picked
    // (or everyone still here when no one is picked)
    var BAR = ((BOARD.bars||{})[L.toLowerCase()]) || 50;
    function lImp(l){ return (l.impact!==undefined && l.impact!==null) ? l.impact : (l.pos ? Math.min((l.got||0)+(l.extra||0), l.pos) - BAR/100*l.pos : 0); }
    function jImp(j){ if(RV.who){ var l = j.lines.filter(function(x){ return x.emp === RV.who; })[0]; return l ? lImp(l) : 0; }
      if(j.impact!==undefined && j.impact!==null) return j.impact; var t = 0; j.lines.forEach(function(l){ if(!l.former) t += lImp(l); }); return t; }
    function jp(j, k){ var v = (j.jobpct||{})[k];
      if(v===undefined){ var lab = {hrs:/^hours/i, lab:/^labor/i, cost:/^material/i, total:/^(total )?cost/i}[k]; (j.acct||[]).forEach(function(a){ if(v===undefined && lab && lab.test(a[0])){ var m = /\((\d+)%\)/.exec(a[1]||''); if(m) v = +m[1]; } }); }
      return (v===null||v===undefined) ? -1e9 : v; }
    var SORTS = { neg: function(a,b){ return jImp(a)-jImp(b); }, pos: function(a,b){ return jImp(b)-jImp(a); }, cost: function(a,b){ return jp(b,'total')-jp(a,'total'); },
                  lab: function(a,b){ return jp(b,'lab')-jp(a,'lab'); }, hrs: function(a,b){ return jp(b,'hrs')-jp(a,'hrs'); } };
    jobs = jobs.slice().sort(SORTS[RV.sort||'neg']);
    var h = '<div class="shell"><h1 style="margin:18px 0 4px;">Review: what is driving the scores</h1><div class="section-note">'+esc(R.quarter||'')+' · Data as of '+'<span class="'+(Date.parse(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'}))-Date.parse(R.asOf)>8*864e5?'aged41':'')+'">'+esc(R.asOf||'')+'</span>'+'. Every job with points at stake this quarter. Sort by what is hurting or helping, or by how far over budget. Check a box to exclude the whole job, one person on it, or one phase\'s hours, and see what it does to everyone first. Exclusions save to this page and apply on the next Monday run.</div>';
    if(rvEligibilityWarning56()) h += '<p role="status">'+esc(rvEligibilityWarning56())+'</p>';
    if(!FIXED_REVIEW)h += '<div class="dept-tabs" style="margin:10px 0;"><button type="button" class="dept-tab rv-list'+(L==='Construction'?' active':'')+'" data-list="Construction"'+(L==='Construction'?'':' style="color:var(--ink);"')+'>Construction exclusions</button><button type="button" class="dept-tab rv-list'+(L==='Service'?' active':'')+'" data-list="Service"'+(L==='Service'?'':' style="color:var(--ink);"')+'>Service exclusions</button></div>';
    h += '<div style="margin:6px 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;"><label for="rv-who" style="font-weight:700;">Show jobs for</label><select id="rv-who" style="padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--paper-raised);color:var(--ink);font-size:.95rem;"><option value="">Everyone ('+jobs.length+' jobs)</option>'+Object.keys(names).sort().map(function(n){ return '<option value="'+esc(n)+'"'+(n===RV.who?' selected':'')+'>'+esc(n)+'</option>'; }).join('')+'</select>'+(RV.who?'<span class="dir-meta">'+jobs.length+' job'+(jobs.length===1?'':'s')+' with '+esc(RV.who)+'</span>':'')
      +'<label for="rv-sort" style="font-weight:700;margin-left:8px;">Sort</label><select id="rv-sort" style="padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:var(--paper-raised);color:var(--ink);font-size:.95rem;">'
      +[['neg','Biggest drag on scores'],['pos','Biggest lift to scores'],['cost','Most over cost budget'],['lab','Most over labor $ budget'],['hrs','Most over hours budget']].map(function(o){ return '<option value="'+o[0]+'"'+((RV.sort||'neg')===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select>'
      +'<label style="display:flex;gap:6px;align-items:center;margin-left:8px;"><input type="checkbox" id="rv-under"'+(RV.under?' checked':'')+' style="width:18px;height:18px;"> Only jobs pulling someone under the bar</label></div>';
    // Tom 11/20: change orders over 16 labor hours show as sub cards on their own job card below (not a box above everything)
    var COS = R.changeOrders || {};
    var grant21=!!(window.CCCanGrantException21 && window.CCCanGrantException21());
    var ds = grant21 ? (RV.dbState==='ok' ? 'Exceptions save to the shared board after storage confirms the write.' : 'Exception storage is unavailable; nothing can be changed. '+RV.dbState) : 'Request an exception for Tom to approve or deny in Bonus.';
    h += '<div class="count-note">'+esc(REQUEST_ERROR21)+' '+esc(ds)+' Pool split now (both lists): <strong>'+rvPoolCount(now)+'</strong> people in (with no exclusions: '+rvPoolCount(raw)+').</div>';
    h += '<div class="section"><div class="section-head"><h2>'+L+' scores with your exclusions (finished jobs counted as if Closed)</h2></div><div class="panel"><div class="pts-wrap"><table class="pts-table"><thead><tr><th>Person</th><th>Bar</th><th>No exclusions</th><th>With exclusions</th><th>In the pool?</th></tr></thead><tbody>';
    Object.keys(now).sort(function(a,b){ return (now[a].former?1:0)-(now[b].former?1:0) || (a<b?-1:a>b?1:0); }).forEach(function(k){ var t = now[k], r = raw[k]; if(t.dept !== L) return; h += '<tr'+(t.former?' style="opacity:.45;"':(RV.who===t.emp?' style="outline:2px solid var(--kelly-text);"':''))+'><td>'+esc(t.emp)+(rvEligibilityLabel56(t)?' <span class="rv-chip">'+esc(rvEligibilityLabel56(t))+'</span>':'')+'</td><td>'+t.bar+'%</td><td>'+f(r.pct)+'</td><td class="pts-tot">'+f(t.pct)+'</td><td>'+(t.former||t.ineligible?'No (not eligible)':(t.inn?'Yes':'No'))+(t.inn!==r.inn?(t.inn?' (in because of an exclusion)':' (out because of an exclusion)'):'')+'</td></tr>'; });
    h += '</tbody></table></div></div></div>';
    if(L === 'Construction') h += '<details class="section" style="margin:8px 0;"><summary style="cursor:pointer;font-weight:700;">How construction points work (tags, weights, cap)</summary><div class="panel">'+weightsHtml()+'</div></details>';
    if(!jobs.length) h += '<div class="section"><div class="panel"><p class="pts-how">No '+L.toLowerCase()+' jobs match.</p></div></div>';
    jobs.forEach(function(j, ji){
      var jid = rvId(j.key, '*', ''), jOn = !!RV.st[jid];
      var cb = function(emp, ph, on, dis){ if(!grant21)return (window.CCProfiles&&!CCProfiles.owner())||ph||emp!=='*'?'':'<button class="btn rv-request21" data-job="'+esc(j.key)+'">Request exception</button>'; dis=dis||RV.dbState!=='ok'; return '<input type="checkbox" class="rv-cb" data-job="'+esc(j.key)+'" data-emp="'+esc(emp)+'" data-phase="'+esc(ph)+'"'+(on?' checked':'')+(dis?' disabled':'')+' style="width:18px;height:18px;flex:none;">'; };
      h += '<div class="rv-card'+(jOn?' rv-off':'')+'">';
      (REQUESTS21||[]).filter(function(r){return String(r.job)===String(j.key);}).forEach(function(r){
        h+='<div class="count-note"><b>Exception '+esc(r.status)+'</b>: '+esc(r.source_person)+' ('+esc(r.requested_by)+') ? '+esc(r.requested_at)+' ? '+esc(r.note||'');
        if(grant21 && r.status==='pending')h+='<button class="btn rv-decision21" data-id="'+esc(r.id)+'" data-job="'+esc(j.key)+'" data-status="approved">Approve exception</button><button class="btn rv-decision21" data-id="'+esc(r.id)+'" data-job="'+esc(j.key)+'" data-status="denied">Deny exception</button>';
        h+='</div>';
      });
      h += '<div class="rv-head"><label class="rv-check">'+cb('*','',jOn,false)+'<span>Exclude whole job</span></label>';
      var ji_ = jImp(j);
      h += '<div class="rv-title"><span class="rv-key">'+esc(j.key)+'</span> '+esc(j.name||'')+'<span class="rv-chip">'+esc(j.status||'')+'</span><span class="rv-chip" style="'+(ji_<0?'color:var(--critical);':'color:var(--kelly-text);')+'">'+(ji_>=0?'+':'')+Math.round(ji_)+' pts vs the bar'+(RV.who?' for '+esc(RV.who.split(' ')[0]):'')+'</span></div>';
      if(j.desc) h += '<div class="rv-desc">'+esc(j.desc)+'</div>';
      h += '</div>';
      if((j.acct||[]).length){ h += '<div class="rv-stats">'; j.acct.forEach(function(a){ var m = /\((\d+)%\)/.exec(a[1]||''), pc = m ? +m[1] : null;
        h += '<div class="rv-stat'+(pc!==null&&pc>100?' bad':'')+'"><div class="rv-stat-l">'+esc(a[0])+'</div><div class="rv-stat-v">'+(pc!==null?pc+'%':'')+'</div><div class="rv-bs">'+(a[1]||'').replace(/\s*\(\d+%\)/,'').split(/\s*·\s*/).filter(Boolean).map(function(t){ return rvB(esc(t)); }).join('')+'</div></div>'; });
        h += '</div>'; }
      if((j.phases||[]).length){
        h += '<div class="rv-sub">Phases (exclude a phase to take its hours out for the crew on it)</div><div class="rv-stats">';
        j.phases.forEach(function(p){
          var id = rvId(j.key, '*', p.phase), on = !!RV.st[id] || jOn;
          var hyp = rvScores({ id: id, job: j.key, emp: '*', phase: p.phase }), eff = [];
          (p.crew||[]).forEach(function(nm){ Object.keys(now).forEach(function(k){ if(now[k].emp !== nm || now[k].dept !== j.dept) return; var a = now[k], b2 = hyp[k];
            if(Math.abs((a.pct||0)-(b2.pct||0)) > 0.05 || a.inn !== b2.inn) eff.push(nm.split(' ')[0]+' '+f(a.pct)+'→'+f(b2.pct)+(a.inn!==b2.inn?(b2.inn?' in':' out'):'')); }); });
          h += '<label class="rv-stat'+(p.pct>100?' bad':'')+'" style="cursor:pointer;"><div class="rv-stat-l" style="display:flex;gap:6px;align-items:center;">'+cb('*',p.phase,on,jOn)+esc(p.phase)+'</div><div class="rv-stat-v">'+p.pct+'%</div><div class="rv-bs">'+rvB(p.actual+' of '+p.budget+' hrs', p.pct>100?'bad':'')+(p.labPct!=null?rvB('labor $ '+p.labPct+'%', p.labPct>100?'bad':''):'')+(p.costPct!=null?rvB('cost '+p.costPct+'%', p.costPct>100?'bad':''):'')+rvB(esc((p.crew||[]).map(function(n){return n.split(' ')[0];}).join(', ')))+(eff.length&&!on?eff.map(function(e){ return rvB(esc(e),'eff'); }).join(''):'')+'</div></label>';
        });
        h += '</div>';
      }
      var jcos = (L === 'Construction' && COS[j.key]) || [];
      if(jcos.length){
        h += '<div class="rv-sub">Change orders over 16 hours (scored as their own phase, run by their own crew. To name or fix a crew, add a row to Phase splits.csv; People = none turns it off)</div><div class="rv-stats">';
        jcos.forEach(function(c){ var need = /needs a crew/.test(c.status||'');
          h += '<div class="rv-stat'+(need?' bad':'')+'"><div class="rv-stat-l">'+esc(c.title||c.cor||'Change order')+'</div><div class="rv-stat-v">'+esc(String(c.hours))+' hrs</div><div class="rv-bs">'+(c.date?rvB('Approved '+esc(c.date)):'')+rvB(esc(c.status||''), need?'bad':'')+(c.people&&c.people.length?rvB(esc(c.people.join(', '))):'')+'</div></div>'; });
        h += '</div>'; }
      h += '<div class="rv-sub">People on this job</div><div class="rv-people">';
      j.lines.map(rvPersonEligibility56).sort(function(a,b){ return (a.former?1:0)-(b.former?1:0); }).forEach(function(l){
        var id = rvId(j.key, l.emp, ''), on = !!RV.st[id] || jOn, eff = '';
        { var hyp = rvScores({ id: id, job: j.key, emp: l.emp, phase: '' }), a = now[l.emp + '|' + l.dept], b2 = hyp[l.emp + '|' + l.dept];
          eff = a && b2 ? ('Exclude: '+f(a.pct)+' → '+f(b2.pct) + (a.inn!==b2.inn ? (b2.inn?' · gets in the pool':' · drops out') : '')) : ''; }
        if(!l.pos) eff = 'Nothing at stake this quarter';
        h += personCard(l, { check: cb(l.emp,'',on,jOn), off: on, picked: RV.who===l.emp, eff: on ? 'Excluded' : eff, review:true });
      });
      h += '</div></div>';
    });
    h += '</div>';
    VROOT.getElementById('app').innerHTML = h;
    VROOT.querySelectorAll('.rv-decision21').forEach(function(b){b.addEventListener('click',async function(){
      b.disabled=true;try{if(b.dataset.status==='approved')await rvSave({job:b.dataset.job,emp:'*',phase:''},true);await window.CCExceptionDecision21(b.dataset.id,b.dataset.status);REQUESTS21=REQUESTS21.map(function(r){return r.id===b.dataset.id?Object.assign({},r,{status:b.dataset.status}):r;});renderReview();}catch(e){b.disabled=false;window.alert('Decision was not saved: '+e.message);}
    });});
    VROOT.querySelectorAll('.rv-request21').forEach(function(b){b.addEventListener('click',async function(){try{if(!window.CCRequestException21)throw Error('Requests unavailable in this surface');await window.CCRequestException21({job:b.dataset.job,area:RV.list});}catch(e){window.alert('Request was not saved: '+e.message);}});});
    var sel = VROOT.getElementById('rv-who'); if(sel) sel.addEventListener('change', function(){ RV.who = sel.value; renderReview(); });
    var so = VROOT.getElementById('rv-sort'); if(so) so.addEventListener('change', function(){ RV.sort = so.value; renderReview(); });
    var un = VROOT.getElementById('rv-under'); if(un) un.addEventListener('change', function(){ RV.under = un.checked; renderReview(); });
    Array.prototype.forEach.call(VROOT.querySelectorAll('.rv-list'), function(b){ b.addEventListener('click', function(){ RV.list = b.getAttribute('data-list'); renderReview(); }); });
    Array.prototype.forEach.call(VROOT.querySelectorAll('.rv-cb'), function(cb){ cb.addEventListener('change', async function(){
      var t = { job: cb.getAttribute('data-job'), emp: cb.getAttribute('data-emp') || '*', phase: cb.getAttribute('data-phase') || '' };
      cb.disabled=true;try{await rvSave(t, cb.checked);}catch(e){cb.checked=!cb.checked;window.alert('Exception was not saved: '+e.message);}
    }); });
  }
  function savePdf(name, noteEl){
    var P = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads') : Promise.resolve(null);
    if(noteEl) noteEl.textContent = 'Preparing the PDF…';
    return P.then(function(d){
      if(!d) throw { code:'unavailable' };
      return fetch('pdf/'+encodeURIComponent(name)).then(function(r){ if(!r.ok) throw { code:'missing' }; return r.arrayBuffer(); }).then(function(buf){ return d.save({ filename:name, data:buf }); });
    }).then(function(res){ if(noteEl) noteEl.textContent = 'Saved. That PDF works anywhere — email it, print it, send it.'; }, function(e){
      if(noteEl) noteEl.textContent = (e && e.code==='declined') ? 'Cancelled.' : (e && e.code==='missing') ? 'That PDF is built on the next update.' : 'Saving isn’t available in this view. Use the email box instead.';
    });
  }
  function pdfBtn(kind, label){ var pf = (CURRENT && CURRENT.pdf) || {}; if(!pf[kind]) return ''; return '<div class="share-row" style="margin-top:6px;"><span class="share-url" style="flex:1;">'+esc(pf[kind].replace(/\.pdf$/,''))+'</span><button type="button" class="dl-btn" data-pdf="'+kind+'">'+esc(label)+'</button></div>'; }
  function wirePdfBtns(root){
    var bs = root.querySelectorAll('[data-pdf]');
    Array.prototype.forEach.call(bs, function(b){ b.addEventListener('click', function(){ var pf = CURRENT.pdf||{}; var box = b.parentNode.parentNode; savePdf(pf[b.getAttribute('data-pdf')], box.querySelector('.pdf-note')); }); });
  }

  function renderDyn(job){
    var meta = job.meta || {};
    var run = (job.runs || [])[selected] || {};
    var targets = run.targets || {};
    var actuals = run.actuals || null;
    var hasActuals = !!actuals;

    var totalTargetCost = maskedTotalTarget(targets); // masked — this is what's displayed

    var out = '';
    var effVal=null, laborVarVal=null, matVarVal=null, totVarVal=null, subVarVal=null, toolVarVal=null, craneVarVal=null, rentalVarVal=null, marginDeltaVal=null, schedVal=null, tiles=[];
    var hasSubcontractor = num(targets.subcontractorCost)!==null;
    var totalSubTargetCost = maskedTarget("subcontractor", num(targets.subcontractorCost));
    var hasTool = num(targets.toolCost)!==null;
    var totalToolTargetCost = maskedTarget("tool", num(targets.toolCost));
    var hasCrane = num(targets.craneCost)!==null;
    var totalCraneTargetCost = maskedTarget("crane", num(targets.craneCost));
    var hasRental = num(targets.rentalCost)!==null;
    var totalRentalTargetCost = maskedTarget("rental", num(targets.rentalCost));
    var maskedLaborTarget = maskedTarget("labor", num(targets.laborCost));
    var maskedMaterialTarget = maskedTarget("material", num(targets.materialCost));
    var fieldReportsExpected=null, fieldReportsSubmitted=null, fieldReportCompliancePct=null, fieldReportLastDate=null, fieldReportsByPerson=null, fieldReportsIsRealAttendance=false;

    // Major Item Categories (Tom, 2026-09-26 — "pull major item categories, everything over
    // 5000 and make that its own metric"): generalizes the original Ductwork-only bid-vs-
    // purchased check into a list, targets.majorItems = [{key,label,budgetedCost,source}],
    // matched by key to actuals.majorItems = [{key,purchasedCost,pos[],pendingNote,weightNote}].
    // Each is a straight $-vs-$ PO rollup, not masked (a manager-level audit tile, same
    // treatment as Purchasing Efficiency) — budgetedCost is the true bid-sheet/SOV figure,
    // shown as-is. Ductwork was the original instance; a job file can list any bid-sheet line
    // item over ~$5,000 this way. A drawings-derived WEIGHT cross-check (for ductwork
    // specifically) was researched and, on the two jobs checked so far, isn't feasible: Omni's
    // mechanical drawings schedule equipment weight (lbs) but not duct weight, and the bid
    // sheets don't state a $/lb rate — see an item's weightNote if a job file sets one.
    var majorItemsTargets = targets.majorItems || [];
    var majorItemsActualsByKey = {};
    (actuals && actuals.majorItems || []).forEach(function(mi){ majorItemsActualsByKey[mi.key] = mi; });
    var majorItemVarByKey = {};

    // Budget Burn vs. Time Elapsed (Tom, 2026-09-26 — "think of other manager KPIs"): compares
    // % of budget spent to % of contract duration elapsed, using targets.startDate/targetDate
    // (calendar dates) rather than BuildOps' own "Percent Complete" field — on at least one job
    // checked (Snohomish Self Storage) that field turned out to just mirror cost-%-used, not
    // real schedule progress, so it can't be used as an independent check. Needs both dates on
    // file; renders nothing for a job file that doesn't have targets.startDate yet.
    var hasStartDate = !!(targets.startDate && targets.targetDate);
    var burnDeltaVal = null, costUsedPct = null, timeElapsedPct = null;

    if(hasActuals){
      effVal = (num(targets.hours) && num(actuals.hours)) ? (num(targets.hours)/num(actuals.hours))*100 : null;
      laborVarVal = (num(actuals.laborCost)!==null && maskedLaborTarget) ? ((num(actuals.laborCost)-maskedLaborTarget)/maskedLaborTarget)*100 : null;
      matVarVal = (num(actuals.materialCost)!==null && maskedMaterialTarget) ? ((num(actuals.materialCost)-maskedMaterialTarget)/maskedMaterialTarget)*100 : null;
      var actualTotalCost = actualTotalCostSafe(actuals);
      totVarVal = (actualTotalCost!==null && totalTargetCost) ? ((actualTotalCost-totalTargetCost)/totalTargetCost)*100 : null;
      subVarVal = (hasSubcontractor && num(actuals.subcontractorCost)!==null && totalSubTargetCost) ? ((num(actuals.subcontractorCost)-totalSubTargetCost)/totalSubTargetCost)*100 : null;
      toolVarVal = (hasTool && num(actuals.toolCost)!==null && totalToolTargetCost) ? ((num(actuals.toolCost)-totalToolTargetCost)/totalToolTargetCost)*100 : null;
      craneVarVal = (hasCrane && num(actuals.craneCost)!==null && totalCraneTargetCost) ? ((num(actuals.craneCost)-totalCraneTargetCost)/totalCraneTargetCost)*100 : null;
      rentalVarVal = (hasRental && num(actuals.rentalCost)!==null && totalRentalTargetCost) ? ((num(actuals.rentalCost)-totalRentalTargetCost)/totalRentalTargetCost)*100 : null;
      marginDeltaVal = (num(actuals.marginPct)!==null && num(targets.marginPct)!==null) ? (num(actuals.marginPct)-num(targets.marginPct)) : null;
      schedVal = daysBetween(targets.targetDate, actuals.completedDate);
      majorItemsTargets.forEach(function(mit){
        var mia = majorItemsActualsByKey[mit.key];
        var mBudget = num(mit.budgetedCost);
        if(mia && num(mia.purchasedCost)!==null && mBudget){
          majorItemVarByKey[mit.key] = ((num(mia.purchasedCost)-mBudget)/mBudget)*100;
        }
      });
      if(hasStartDate){
        var totalDurationDays = daysBetween(targets.startDate, targets.targetDate);
        var todayIso = new Date().toISOString().slice(0,10);
        var elapsedDays = daysBetween(targets.startDate, todayIso);
        timeElapsedPct = (totalDurationDays && totalDurationDays>0 && elapsedDays!==null) ? (elapsedDays/totalDurationDays)*100 : null;
        var actualTotalCostForBurn = actualTotalCostSafe(actuals);
        costUsedPct = (actualTotalCostForBurn!==null && totalTargetCost) ? (actualTotalCostForBurn/totalTargetCost)*100 : null;
        burnDeltaVal = (timeElapsedPct!==null && costUsedPct!==null) ? (costUsedPct-timeElapsedPct) : null;
      }
      if(actuals.fieldReports){
        var frExplicitExpected = num(actuals.fieldReports.expected);
        if(frExplicitExpected!==null && frExplicitExpected>0){
          fieldReportsExpected = frExplicitExpected;
          fieldReportsIsRealAttendance = true;
        } else if(num(actuals.hours)!==null && num(actuals.hours)>0){
          fieldReportsExpected = Math.round(num(actuals.hours)/8);
          fieldReportsIsRealAttendance = false;
        }
        fieldReportsSubmitted = num(actuals.fieldReports.submitted);
        if(fieldReportsSubmitted!==null && fieldReportsExpected>0){
          fieldReportCompliancePct = (fieldReportsSubmitted/fieldReportsExpected)*100;
        }
        var frDates = (actuals.fieldReports.dates||[]).slice().sort();
        if(frDates.length) fieldReportLastDate = frDates[frDates.length-1];
        if(actuals.fieldReports.byPerson && actuals.fieldReports.byPerson.length){
          fieldReportsByPerson = actuals.fieldReports.byPerson.map(function(p){
            var exp = num(p.expected), fil = num(p.filed);
            var pct = (exp!==null && exp>0 && fil!==null) ? (fil/exp)*100 : null;
            return { name:p.name, expected:(exp!==null?exp:0), filed:(fil!==null?fil:0), status: classify("reportCompliance", pct) };
          });
        }
      }

      tiles.push({status:classify("efficiency",effVal), exceeds:exceeds("efficiency",effVal)});
      tiles.push({status:classify("costVariance",laborVarVal), exceeds:exceeds("costVariance",laborVarVal)});
      tiles.push({status:classify("costVariance",matVarVal), exceeds:exceeds("costVariance",matVarVal)});
      tiles.push({status:classify("costVariance",totVarVal), exceeds:exceeds("costVariance",totVarVal)});
      if(hasSubcontractor) tiles.push({status:classify("costVariance",subVarVal), exceeds:exceeds("costVariance",subVarVal)});
      if(hasTool) tiles.push({status:classify("costVariance",toolVarVal), exceeds:exceeds("costVariance",toolVarVal)});
      if(hasCrane) tiles.push({status:classify("costVariance",craneVarVal), exceeds:exceeds("costVariance",craneVarVal)});
      if(hasRental) tiles.push({status:classify("costVariance",rentalVarVal), exceeds:exceeds("costVariance",rentalVarVal)});
      tiles.push({status:classify("marginDelta",marginDeltaVal), exceeds:exceeds("marginDelta",marginDeltaVal)});
      tiles.push({status:classify("schedule",schedVal), exceeds:exceeds("schedule",schedVal)});
      if(actuals.safetyIncident!==undefined && actuals.safetyIncident!==null) tiles.push({status:classify("flagGood", !!actuals.safetyIncident), exceeds:false});
      if(actuals.punchListOpen!==undefined && actuals.punchListOpen!==null) tiles.push({status:classify("flagGood", !!actuals.punchListOpen), exceeds:false});
      if(fieldReportCompliancePct!==null) tiles.push({status:classify("reportCompliance",fieldReportCompliancePct), exceeds:exceeds("reportCompliance",fieldReportCompliancePct)});

      var hasCritical = tiles.some(function(t){return t.status==="critical";});
      var exceedCount = tiles.filter(function(t){return t.exceeds;}).length;
      var verdict = hasCritical ? "critical" : (exceedCount>=2 ? "good" : (tiles.some(function(t){return t.status==="warn";}) ? "warn" : "good"));
      var asOf = run.capturedAt ? " as of "+fmtDate(run.capturedAt)+"." : "";
      var verdictCopy = hasCritical
        ? {h:"Needs review", p:"One or more figures are off target"+asOf+" Talk it through with your manager."}
        : (exceedCount>=2
          ? {h:"Exceeding expectations", p:"Strong numbers"+asOf+" Ahead of budget and on schedule."}
          : {h:"On target", p:"Solid, right where this job is expected to be"+asOf});
      out += '<div class="banner '+verdict+'"><div class="dot"></div><div><h2>'+verdictCopy.h+'</h2><p>'+verdictCopy.p+'</p></div></div>';
    } else {
      out += '<div class="banner pending"><div class="dot"></div><div><h2>Budget snapshot</h2><p>Figures as budgeted — no actuals recorded yet for this snapshot.</p></div></div>';
    }

    out += '<div class="section"><div class="section-head"><h2>'+(hasActuals?"Results vs. Expectations":"What’s Expected")+'</h2>';
    out += '<div class="section-note">'+(MONEY_PCT?'Costs are shown as a percentage of the job\'s total budget (100% = the whole budget), plus % vs. budget. Hours are in hours. Margin is a %.':'Costs shown in $ and % vs. budget. Margin shown as % only. Budgeted $ figures below are a working ceiling, not the job\'s full budget.')+'</div>';
    out += '</div><div class="tile-grid">';

    var hoursRem = hasActuals ? remainingLine(num(targets.hours), num(actuals.hours), true) : null;
    var laborRem = hasActuals ? remainingLine(maskedLaborTarget, num(actuals.laborCost), false) : null;
    var matRem = hasActuals ? remainingLine(maskedMaterialTarget, num(actuals.materialCost), false) : null;
    var totRem = hasActuals ? remainingLine(totalTargetCost, actualTotalCostSafe(actuals), false) : null;
    var subRem = (hasActuals && hasSubcontractor) ? remainingLine(totalSubTargetCost, num(actuals.subcontractorCost), false) : null;
    var toolRem = (hasActuals && hasTool) ? remainingLine(totalToolTargetCost, num(actuals.toolCost), false) : null;
    var craneRem = (hasActuals && hasCrane) ? remainingLine(totalCraneTargetCost, num(actuals.craneCost), false) : null;
    var rentalRem = (hasActuals && hasRental) ? remainingLine(totalRentalTargetCost, num(actuals.rentalCost), false) : null;

    out += tile({
      label:"Hours",
      mainText: hasActuals ? (num(actuals.hours)!==null ? num(actuals.hours)+" hrs" : "N/A") : (num(targets.hours)!==null ? num(targets.hours)+" hrs" : "N/A"),
      targetText: hasActuals ? "Budgeted "+(num(targets.hours)!==null?num(targets.hours)+" hrs":"N/A")+(effVal!==null?" · "+fmtPct(effVal)+" efficiency":"") : "Budgeted hours",
      deltaText: null,
      remainingText: hoursRem ? hoursRem.text : null,
      remainingOver: hoursRem ? hoursRem.over : false,
      status: hasActuals ? classify("efficiency",effVal) : "pending",
      showExceeds: hasActuals && exceeds("efficiency",effVal)
    });
    out += tile({
      label:"Labor Cost",
      mainText: hasActuals ? fmtMoney(num(actuals.laborCost)) : fmtMoney(maskedLaborTarget),
      targetText: hasActuals ? "Budgeted "+fmtMoney(maskedLaborTarget) : "Budgeted",
      deltaText: hasActuals && laborVarVal!==null ? "Variance "+fmtPctSigned(laborVarVal) : null,
      remainingText: laborRem ? laborRem.text : null,
      remainingOver: laborRem ? laborRem.over : false,
      status: hasActuals ? classify("costVariance",laborVarVal) : "pending",
      showExceeds: hasActuals && exceeds("costVariance",laborVarVal)
    });
    out += tile({
      label:"Material Cost",
      mainText: hasActuals ? fmtMoney(num(actuals.materialCost)) : fmtMoney(maskedMaterialTarget),
      targetText: hasActuals ? "Budgeted "+fmtMoney(maskedMaterialTarget) : "Budgeted",
      deltaText: hasActuals && matVarVal!==null ? "Variance "+fmtPctSigned(matVarVal) : null,
      remainingText: matRem ? matRem.text : null,
      remainingOver: matRem ? matRem.over : false,
      status: hasActuals ? classify("costVariance",matVarVal) : "pending",
      showExceeds: hasActuals && exceeds("costVariance",matVarVal)
    });
    if(hasTool){
      out += tile({
        label:"Tool / Warranty Cost",
        mainText: hasActuals ? fmtMoney(num(actuals.toolCost)) : fmtMoney(totalToolTargetCost),
        targetText: hasActuals ? "Budgeted "+fmtMoney(totalToolTargetCost) : "Budgeted",
        deltaText: hasActuals && toolVarVal!==null ? "Variance "+fmtPctSigned(toolVarVal) : null,
        remainingText: toolRem ? toolRem.text : null,
        remainingOver: toolRem ? toolRem.over : false,
        status: hasActuals ? classify("costVariance",toolVarVal) : "pending",
        showExceeds: hasActuals && exceeds("costVariance",toolVarVal)
      });
    }
    if(hasCrane){
      // Label says "Equipment Cost" (the field/variable names below stay craneCost/hasCrane
      // for backward compatibility with existing job files) — on every job checked so far
      // (Keki, Snohomish Self Storage) BuildOps' own cost code here is literally named
      // "Equipment," not "Crane." Renamed on the display only, 2026-09-26.
      out += tile({
        label:"Equipment Cost",
        mainText: hasActuals ? fmtMoney(num(actuals.craneCost)) : fmtMoney(totalCraneTargetCost),
        targetText: hasActuals ? "Budgeted "+fmtMoney(totalCraneTargetCost) : "Budgeted",
        deltaText: hasActuals && craneVarVal!==null ? "Variance "+fmtPctSigned(craneVarVal) : null,
        remainingText: craneRem ? craneRem.text : null,
        remainingOver: craneRem ? craneRem.over : false,
        status: hasActuals ? classify("costVariance",craneVarVal) : "pending",
        showExceeds: hasActuals && exceeds("costVariance",craneVarVal)
      });
    }
    if(hasRental){
      out += tile({
        label:"Equipment Rental Cost",
        mainText: hasActuals ? fmtMoney(num(actuals.rentalCost)) : fmtMoney(totalRentalTargetCost),
        targetText: hasActuals ? "Budgeted "+fmtMoney(totalRentalTargetCost) : "Budgeted",
        deltaText: hasActuals && rentalVarVal!==null ? "Variance "+fmtPctSigned(rentalVarVal) : null,
        remainingText: rentalRem ? rentalRem.text : null,
        remainingOver: rentalRem ? rentalRem.over : false,
        status: hasActuals ? classify("costVariance",rentalVarVal) : "pending",
        showExceeds: hasActuals && exceeds("costVariance",rentalVarVal)
      });
    }
    if(hasSubcontractor){
      out += tile({
        label:"Subcontractor Cost",
        mainText: hasActuals ? fmtMoney(num(actuals.subcontractorCost)) : fmtMoney(totalSubTargetCost),
        targetText: hasActuals ? "Budgeted "+fmtMoney(totalSubTargetCost) : "Budgeted",
        deltaText: hasActuals && subVarVal!==null ? "Variance "+fmtPctSigned(subVarVal) : null,
        remainingText: subRem ? subRem.text : null,
        remainingOver: subRem ? subRem.over : false,
        status: hasActuals ? classify("costVariance",subVarVal) : "pending",
        showExceeds: hasActuals && exceeds("costVariance",subVarVal)
      });
    }
    out += tile({
      label:"Total Cost",
      mainText: hasActuals ? fmtMoney(actualTotalCostSafe(actuals)) : fmtMoney(totalTargetCost),
      targetText: hasActuals ? "Budgeted "+fmtMoney(totalTargetCost) : "Budgeted",
      deltaText: hasActuals && totVarVal!==null ? "Variance "+fmtPctSigned(totVarVal) : null,
      remainingText: totRem ? totRem.text : null,
      remainingOver: totRem ? totRem.over : false,
      status: hasActuals ? classify("costVariance",totVarVal) : "pending",
      showExceeds: hasActuals && exceeds("costVariance",totVarVal)
    });
    // Labor Rate now lives in Manager Metrics (it's a scheduling/staffing number the manager
    // owns, not the field crew), but it's still computed here where targetRate/actualRate
    // are in scope for the whole run.
    var targetRate = (num(targets.hours) && maskedLaborTarget!==null) ? maskedLaborTarget/num(targets.hours) : null;
    var actualRate = (hasActuals && num(actuals.hours) && num(actuals.laborCost)!==null) ? num(actuals.laborCost)/num(actuals.hours) : null;
    var rateVarVal = (actualRate!==null && targetRate) ? ((actualRate-targetRate)/targetRate)*100 : null;
    out += tile({
      label:"Margin",
      mainText: hasActuals ? fmtPct(num(actuals.marginPct)) : fmtPct(num(targets.marginPct)),
      targetText: hasActuals ? "Target "+fmtPct(num(targets.marginPct)) : "Target margin",
      deltaText: hasActuals && marginDeltaVal!==null ? (marginDeltaVal>=0?"+":"")+marginDeltaVal.toFixed(1)+" pts vs. target" : null,
      status: hasActuals ? classify("marginDelta",marginDeltaVal) : "pending",
      showExceeds: hasActuals && exceeds("marginDelta",marginDeltaVal)
    });
    out += bonusTile("Field Bonus Pool", num((targets.bonus||{}).field), num(((actuals||{}).bonus||{}).field), hasActuals);
    out += tile({
      label:"Schedule",
      mainText: hasActuals ? fmtDate(actuals.completedDate) : fmtDate(targets.targetDate),
      targetText: hasActuals ? "Target "+fmtDate(targets.targetDate) : "Target completion",
      deltaText: hasActuals && schedVal!==null ? (schedVal<=0 ? Math.abs(schedVal)+" day(s) early/on time" : schedVal+" day(s) late") : null,
      status: hasActuals ? classify("schedule",schedVal) : "pending",
      showExceeds: hasActuals && exceeds("schedule",schedVal)
    });
    if(hasActuals && actuals.safetyIncident!==undefined && actuals.safetyIncident!==null){
      out += tile({ label:"Safety Incident", mainText: actuals.safetyIncident?"Yes":"None", targetText:"Goal: none", deltaText:null, status: classify("flagGood",!!actuals.safetyIncident), showExceeds:false });
    }
    // QC data (actuals.qc.forms) supersedes the old boolean punchListOpen flag once a job
    // file has been migrated to it — see Manager Metrics/QC Checklist Review below. Any job
    // file that hasn't been migrated yet still shows the old boolean tile here, unchanged.
    var qcForms = (hasActuals && actuals.qc && actuals.qc.forms) || null;
    if(!qcForms && hasActuals && actuals.punchListOpen!==undefined && actuals.punchListOpen!==null){
      out += tile({ label:"Punch List", mainText: actuals.punchListOpen?"Open items":"Clear", targetText:"Goal: clear at closeout", deltaText:null, status: classify("flagGood",!!actuals.punchListOpen), showExceeds:false });
    }
    if(fieldReportCompliancePct!==null){
      out += tile({
        label:"Field Report Compliance",
        mainText: fieldReportsSubmitted+" of "+fieldReportsExpected+" site-days",
        targetText: fmtPct(fieldReportCompliancePct,0)+" compliance"+(fieldReportLastDate?" · last filed "+fmtDateShort(fieldReportLastDate):""),
        deltaText: null,
        breakdown: fieldReportsByPerson,
        status: classify("reportCompliance",fieldReportCompliancePct),
        showExceeds: exceeds("reportCompliance",fieldReportCompliancePct)
      });
    }
    out += '</div></div>';

    // ---- Labor by Phase (Tom, 2026-09-28): budgeted vs. logged hours per phase, from the job's
    // phased bid sheet (targets.laborPhases[]) and BuildOps labor coded to each phase
    // (actuals.laborPhases[], matched by key). Same status colors as the main tiles.
    var lpT = Array.isArray(targets.laborPhases) ? targets.laborPhases : [];
    var lpA = {};
    ((hasActuals && Array.isArray(actuals.laborPhases)) ? actuals.laborPhases : []).forEach(function(p){ if(p && p.key!==undefined) lpA[p.key] = p; });
    if(hasActuals){ out += pointsHtml(run); }
    out += '<div class="section"><div class="section-head"><h2>Labor by Phase</h2><div class="section-note">Hours budgeted for each phase of the job vs. hours logged to it.</div></div>';
    if(lpT.length){
      out += '<div class="tile-grid">';
      var lpLogged = 0, lpAnyLogged = false;
      lpT.forEach(function(p){
        var b = num(p.hours), la = lpA[p.key] ? num(lpA[p.key].hours) : null;
        if(la!==null){ lpLogged += la; lpAnyLogged = true; }
        var pct = (b && la!==null) ? la/b*100 : null;
        var st = pct===null ? 'pending' : (pct<=100 ? 'good' : (pct<=110 ? 'warn' : 'critical'));
        var rem = (b!==null && la!==null) ? remainingLine(b, la, true) : null;
        var hrs = function(v){ return (Math.round(v*100)/100)+' hrs'; };
        out += tile({
          label: p.label || p.key, status: st,
          mainText: hasActuals ? (la!==null ? hrs(la) : 'N/A') : (b!==null ? hrs(b) : 'N/A'),
          targetText: hasActuals ? ('Budgeted '+(b!==null ? hrs(b) : 'N/A')) : 'Budgeted for this phase',
          deltaText: pct!==null ? fmtPct(pct,0)+' of phase hours used' : (hasActuals ? 'No hours logged to this phase yet' : ''),
          remainingText: rem ? rem.text : null, remainingOver: rem ? rem.over : false, showExceeds: false
        });
      });
      out += '</div>';
      if(hasActuals && actuals.laborPhasesNote) out += '<div class="section-note" style="margin-top:8px;">'+esc(actuals.laborPhasesNote)+'</div>';
      var lpTot = hasActuals ? num(actuals.hours) : null;
      if(lpAnyLogged && lpTot!==null && lpTot - lpLogged > 0.5){
        out += '<div class="section-note" style="margin-top:8px;">'+(Math.round((lpTot-lpLogged)*100)/100)+' hrs logged to this job aren\'t tied to a phase yet.</div>';
      }
    } else {
      out += '<div class="panel"><div class="empty">No phase breakdown on file for this job yet — hours show as a job total above until a phased budget is added.</div></div>';
    }
    out += '</div>';

    // ---- Manager Metrics: scheduling/purchasing/QC KPIs the manager owns, not the crew ----
    var mm = actuals && actuals.managerMetrics;
    var pu = mm && mm.purchasing;
    var fieldOrders = pu ? num(pu.fieldOrderCount) : null;
    var flaggedOrders = pu ? num(pu.flaggedOrderCount) : null;
    if(pu && flaggedOrders===null) flaggedOrders = num(pu.smallOrderCount); // legacy v1 field name
    var puPct = (fieldOrders!==null && fieldOrders>0 && flaggedOrders!==null) ? (flaggedOrders/fieldOrders)*100 : null;
    var puStatus = classify("purchasingFragmentation", puPct);
    var qcLatest = (qcForms && qcForms.length) ? qcForms[qcForms.length-1] : null;
    var qcOpenCount = qcLatest ? (qcLatest.flaggedItems||[]).length : null;

    var mgrTilesHtml = '';
    if(!MONEY_PCT){
      mgrTilesHtml += tile({
        label:"Labor Rate ($/hr)",
        mainText: hasActuals ? (actualRate!==null?fmtMoney(actualRate)+"/hr":"N/A") : (targetRate!==null?fmtMoney(targetRate)+"/hr":"N/A"),
        targetText: targetRate!==null ? (hasActuals ? "Budgeted "+fmtMoney(targetRate)+"/hr" : "Budgeted rate") : "No labor budget on file",
        deltaText: hasActuals && rateVarVal!==null ? "Variance "+fmtPctSigned(rateVarVal) : null,
        status: (hasActuals && rateVarVal!==null) ? classify("costVariance",rateVarVal) : "pending",
        showExceeds: hasActuals && rateVarVal!==null && exceeds("costVariance",rateVarVal)
      });
    }
    if(true){
      mgrTilesHtml += tile({
        label:"Purchasing Efficiency",
        mainText: (flaggedOrders!==null && fieldOrders!==null) ? (flaggedOrders+" of "+fieldOrders+" field orders flagged") : "N/A",
        targetText: puPct!==null ? fmtPct(puPct,0)+" repeat-vendor fragmentation rate" : "No purchasing data yet",
        deltaText: null,
        status: puPct!==null ? puStatus : "pending",
        showExceeds: puPct!==null && exceeds("purchasingFragmentation", puPct)
      });
    }
    if(true){
      mgrTilesHtml += tile({
        label:"QC Punch List",
        mainText: qcLatest ? (qcOpenCount+" open item"+(qcOpenCount===1?"":"s")) : "N/A",
        targetText: qcLatest ? ("From QC Checklist filed "+fmtDate(qcLatest.formDate)+" · goal: 0 at closeout") : "No QC Checklist filed yet for this job",
        deltaText: null,
        status: qcLatest ? classify("punchCount",qcOpenCount) : "pending",
        showExceeds: qcLatest ? exceeds("punchCount",qcOpenCount) : false
      });
    }
    if(!majorItemsTargets.length){
      mgrTilesHtml += tile({ label:"Major Items: Bid vs. Purchased", mainText:"N/A", targetText:(MONEY_PCT?"No major item categories on file for this job":"No major item categories (bid-sheet lines over ~$5k) on file for this job"), deltaText:null, status:"pending", showExceeds:false });
    }
    majorItemsTargets.forEach(function(mit){
      var mia = hasActuals ? majorItemsActualsByKey[mit.key] : null;
      var mVar = majorItemVarByKey[mit.key];
      mgrTilesHtml += tile({
        label: (mit.label||mit.key)+": Bid vs. Purchased",
        mainText: (mia && num(mia.purchasedCost)!==null) ? fmtMoney(num(mia.purchasedCost)) : "N/A",
        targetText: "Bid sheet budgeted "+fmtMoney(num(mit.budgetedCost)),
        deltaText: (mVar!==undefined && mVar!==null) ? "Variance "+fmtPctSigned(mVar) : null,
        status: (mVar!==undefined && mVar!==null) ? classify("costVariance",mVar) : "pending",
        showExceeds: (mVar!==undefined && mVar!==null) && exceeds("costVariance",mVar)
      });
    });
    if(!(hasActuals && hasStartDate && burnDeltaVal!==null)){
      mgrTilesHtml += tile({ label:"Budget Burn vs. Time Elapsed", mainText:"N/A", targetText:"Needs a start date, target date and cost to date", deltaText:null, status:"pending", showExceeds:false });
    } else {
      mgrTilesHtml += tile({
        label:"Budget Burn vs. Time Elapsed",
        mainText: fmtPct(costUsedPct,0)+" of budget spent",
        targetText: fmtPct(timeElapsedPct,0)+" of contract time elapsed ("+fmtDate(targets.startDate)+" – "+fmtDate(targets.targetDate)+")",
        deltaText: (burnDeltaVal>=0?"+":"")+burnDeltaVal.toFixed(1)+" pts vs. schedule pace",
        status: classify("burnVsTime", burnDeltaVal),
        showExceeds: exceeds("burnVsTime", burnDeltaVal)
      });
    }
    if(VIEW !== "public"){ mgrTilesHtml += bonusTile("Manager Bonus Pool", num((targets.bonus||{}).manager), num(((actuals||{}).bonus||{}).manager), hasActuals); }
    if(mgrTilesHtml){
      out += '<div class="section"><div class="section-head"><h2>Purchasing, Schedule &amp; QC</h2><div class="section-note">Purchasing efficiency, scheduling and QC KPIs. Purchasing efficiency is shared by management and the field.</div></div><div class="tile-grid">';
      out += mgrTilesHtml;
      out += '</div></div>';
    }

    // ---- KPI Math Breakdown: every computed KPI's inputs/formula/result, dashboard-style
    // (Tom, 2026-09-26). Lives behind the Notes & Math password like everything else
    // manager-level — built here, rendered further down inside notesMathPanel.
    var mathCards = [];
    if(hasActuals){
      if(effVal!==null){
        mathCards.push({label:"Hours", lines:[
          "Budgeted: "+num(targets.hours)+" hrs (BuildOps figure, never masked)",
          "Actual: "+num(actuals.hours)+" hrs",
          "Efficiency = Budgeted ÷ Actual × 100 = "+fmtPct(effVal)
        ]});
      }
      if(laborVarVal!==null){
        mathCards.push({label:"Labor Cost", lines:[
          "Budgeted: "+fmtMoney(maskedLaborTarget)+" (BuildOps' own figure — already an 80%-of-true stretch target, never masked further)",
          "Actual: "+fmtMoney(num(actuals.laborCost)),
          "Variance = (Actual − Budgeted) ÷ Budgeted × 100 = "+fmtPctSigned(laborVarVal)
        ]});
      }
      if(matVarVal!==null){
        mathCards.push({label:"Material Cost", lines:[
          "True budgeted: "+fmtMoney(num(targets.materialCost))+" × 0.95 display mask = "+fmtMoney(maskedMaterialTarget)+" shown",
          "Actual: "+fmtMoney(num(actuals.materialCost)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(matVarVal)
        ]});
      }
      if(hasTool && toolVarVal!==null){
        mathCards.push({label:"Tool / Warranty Cost", lines:[
          "True budgeted: "+fmtMoney(num(targets.toolCost))+" × 0.70 display mask = "+fmtMoney(totalToolTargetCost)+" shown",
          "Actual: "+fmtMoney(num(actuals.toolCost)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(toolVarVal)
        ]});
      }
      if(hasCrane && craneVarVal!==null){
        mathCards.push({label:"Equipment Cost", lines:[
          "True budgeted: "+fmtMoney(num(targets.craneCost))+" × 0.95 display mask = "+fmtMoney(totalCraneTargetCost)+" shown",
          "Actual: "+fmtMoney(num(actuals.craneCost)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(craneVarVal)
        ]});
      }
      if(hasRental && rentalVarVal!==null){
        mathCards.push({label:"Equipment Rental Cost", lines:[
          "True budgeted: "+fmtMoney(num(targets.rentalCost))+" × 0.95 display mask = "+fmtMoney(totalRentalTargetCost)+" shown",
          "Actual: "+fmtMoney(num(actuals.rentalCost)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(rentalVarVal)
        ]});
      }
      if(hasSubcontractor && subVarVal!==null){
        mathCards.push({label:"Subcontractor Cost", lines:[
          "True budgeted: "+fmtMoney(num(targets.subcontractorCost))+" × 0.95 display mask = "+fmtMoney(totalSubTargetCost)+" shown",
          "Actual: "+fmtMoney(num(actuals.subcontractorCost)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(subVarVal)
        ]});
      }
      if(totVarVal!==null){
        mathCards.push({label:"Total Cost", lines:[
          "Shown budget (sum of each category's masked target): "+fmtMoney(totalTargetCost),
          "Actual: "+fmtMoney(actualTotalCostSafe(actuals)),
          "Variance = (Actual − Shown Budget) ÷ Shown Budget × 100 = "+fmtPctSigned(totVarVal)
        ]});
      }
      if(marginDeltaVal!==null){
        mathCards.push({label:"Margin", lines:[
          "Target: "+fmtPct(num(targets.marginPct)),
          "Actual: "+fmtPct(num(actuals.marginPct)),
          "Delta = Actual − Target = "+(marginDeltaVal>=0?"+":"")+marginDeltaVal.toFixed(1)+" pts"
        ]});
      }
      if(schedVal!==null){
        mathCards.push({label:"Schedule", lines:[
          "Target completion: "+fmtDate(targets.targetDate),
          "Actual completion: "+fmtDate(actuals.completedDate),
          "Days = Actual − Target = "+schedVal+" day(s) ("+(schedVal<=0?"early/on time":"late")+")"
        ]});
      }
      if(targetRate!==null){
        var rateLines = ["Target rate = Budgeted Labor ÷ Budgeted Hours = "+fmtMoney(maskedLaborTarget)+" ÷ "+num(targets.hours)+" = "+fmtMoney(targetRate)+"/hr"];
        if(actualRate!==null) rateLines.push("Actual rate = Actual Labor ÷ Actual Hours = "+fmtMoney(num(actuals.laborCost))+" ÷ "+num(actuals.hours)+" = "+fmtMoney(actualRate)+"/hr");
        if(rateVarVal!==null) rateLines.push("Variance = (Actual − Target) ÷ Target × 100 = "+fmtPctSigned(rateVarVal));
        mathCards.push({label:"Labor Rate ($/hr)", lines:rateLines});
      }
      if(pu && puPct!==null){
        mathCards.push({label:"Purchasing Efficiency", lines:[
          "Field orders (non-office POs; Draft/Void/$0 excluded): "+fieldOrders,
          "Flagged (in a repeat-vendor cluster with no anchor order): "+flaggedOrders,
          "Fragmentation rate = Flagged ÷ Field Orders × 100 = "+fmtPct(puPct,0)
        ]});
      }
      if(qcLatest){
        mathCards.push({label:"QC Punch List", lines:[
          "Most recent QC Checklist filed: "+fmtDate(qcLatest.formDate),
          "Items marked \"Still Needed\": "+qcOpenCount,
          "Goal: 0 open at closeout"
        ]});
      }
      majorItemsTargets.forEach(function(mit){
        var mVar = majorItemVarByKey[mit.key];
        if(mVar===undefined || mVar===null) return;
        var mia = majorItemsActualsByKey[mit.key];
        mathCards.push({label:(mit.label||mit.key)+": Bid vs. Purchased", lines:[
          "Bid sheet (true, not masked): "+fmtMoney(num(mit.budgetedCost)),
          "Purchased to date: "+fmtMoney(num(mia.purchasedCost)),
          "Variance = (Purchased − Bid) ÷ Bid × 100 = "+fmtPctSigned(mVar)
        ]});
      });
      if(hasStartDate && burnDeltaVal!==null){
        mathCards.push({label:"Budget Burn vs. Time Elapsed", lines:[
          "% of budget spent = Actual Total ÷ Shown Total Budget × 100 = "+fmtPct(costUsedPct,0),
          "% of time elapsed = Days Elapsed ÷ Total Contract Days × 100 = "+fmtPct(timeElapsedPct,0)+" ("+fmtDate(targets.startDate)+" to "+fmtDate(targets.targetDate)+")",
          "Delta = Cost% − Time% = "+(burnDeltaVal>=0?"+":"")+burnDeltaVal.toFixed(1)+" pts"
        ]});
      }
      if(fieldReportCompliancePct!==null){
        mathCards.push({label:"Field Report Compliance", lines:[
          "Reports filed: "+fieldReportsSubmitted,
          (fieldReportsIsRealAttendance ? "Actual site-days (Scheduled Project Visits, 30+ min, completed): " : "Estimated site-days (Actual Hours ÷ 8, rounded): ")+fieldReportsExpected,
          "Compliance = Filed ÷ Site-days × 100 = "+fmtPct(fieldReportCompliancePct,0)
        ]});
      }
    }

    // ---- QC Checklist Review: every actual filed copy of the QC Checklist form for this job ----
    out += '<div class="section"><div class="section-head"><h2>QC Checklist Review</h2><div class="section-note">Every copy of the QC Checklist filed for this job in BuildOps, and anything it flagged as needing to change.</div></div>';
    if(!qcForms || !qcForms.length){
      out += '<div class="panel"><div class="empty">No QC Checklist has been filed for this job in BuildOps yet. This form is normally filed at startup/closeout, not mid-rough-in — once one is submitted, whatever it flags as "Still Needed" will show here and roll into the QC Punch List metric above.</div></div>';
    } else {
      qcForms.slice().reverse().forEach(function(f){
        out += '<div class="panel" style="margin-top:12px;"><h3>Filed '+fmtDate(f.formDate)+(f.submittedBy?' · '+esc(f.submittedBy):'')+'</h3>';
        var flagged = f.flaggedItems || [];
        if(flagged.length){
          out += '<ul>'+flagged.map(function(fi){ return '<li>'+esc(fi.category||'Other')+' — '+esc(fi.item)+'</li>'; }).join('')+'</ul>';
        } else {
          out += '<div class="empty">Nothing flagged — full pass.</div>';
        }
        if(f.notesLeftToComplete) out += '<div class="free-text" style="margin-top:8px;">'+esc(f.notesLeftToComplete)+'</div>';
        out += '</div>';
      });
    }
    out += '</div>';

    // ---- Major Item Cost Detail: bid sheet vs. actual purchases, itemized, one panel per
    // category (Tom, 2026-09-26 — generalized from the original Ductwork-only version) ----
    if(true){
      out += '<div class="section"><div class="section-head"><h2>Major Item Cost Detail</h2><div class="section-note">'+(MONEY_PCT?'Bid-sheet budget for each major item category vs. what was actually purchased, as a percentage of the job\'s total budget. ':'Bid-sheet budgeted $ for each major item category (bid-sheet line items over roughly $5,000) vs. what was actually purchased. ')+''+(VIEW==="public"?'':'Itemized purchase orders are behind the Show Order Breakdown button.')+'</div></div>';
      var anyOrderDetail = false;
      if(!majorItemsTargets.length) out += '<div class="panel" style="margin-top:12px;"><div class="empty">N/A — no major item categories on file for this job yet.</div></div>';
      majorItemsTargets.forEach(function(mit){
        out += '<div class="panel" style="margin-top:12px;"><h3>'+esc(mit.label||mit.key)+'</h3>';
        out += '<div class="free-text"><strong>Bid sheet:</strong> '+fmtMoney(num(mit.budgetedCost))+(mit.source?' — '+esc(mit.source):'')+'</div>';
        var mia = hasActuals ? majorItemsActualsByKey[mit.key] : null;
        if(mia){
          out += '<div class="free-text" style="margin-top:8px;"><strong>Purchased to date:</strong> '+(num(mia.purchasedCost)!==null ? fmtMoney(num(mia.purchasedCost)) : 'N/A')+'</div>';
          var miPos = mia.pos || [];
          if(miPos.length || mia.pendingNote) anyOrderDetail = true;
          if(ORDERS_UNLOCKED){
            if(miPos.length){
              out += '<ul style="margin-top:8px;">'+miPos.map(function(p){
                return '<li>'+esc(p.vendor||'')+(p.poNumber?' · PO '+esc(p.poNumber):'')+(p.date?' · '+esc(p.date):'')+' — '+fmtMoney(num(p.amount))+(p.description?' ('+esc(p.description)+')':'')+'</li>';
              }).join('')+'</ul>';
            }
            if(mia.pendingNote) out += '<div class="free-text" style="margin-top:4px;">'+esc(mia.pendingNote)+'</div>';
          } else if(VIEW !== "public" && (miPos.length || mia.pendingNote)){
            out += '<div class="empty" style="margin-top:8px;">Order-level PO detail is behind the Show Order Breakdown button below.</div>';
          }
          if(mia.weightNote) out += '<div class="free-text" style="margin-top:4px;">'+esc(mia.weightNote)+'</div>';
        } else {
          out += '<div class="empty" style="margin-top:8px;">No purchases recorded yet for this snapshot.</div>';
        }
        out += '</div>';
      });
      if(VIEW !== "public"){
        out += '<div class="panel" id="ordersGatePanel" style="margin-top:12px;">';
        if(ORDERS_UNLOCKED){
          out += '<h3>Order Breakdown</h3><div class="relock-row"><button type="button" class="relock-link" id="relockOrdersBtn">Lock order breakdown</button></div>';
          if(VIEW !== "public" && CURRENT && (CURRENT.pdf||{}).full){ out += '<h4>Full board PDF (every section expanded)</h4>'+pdfBtn('full','Save PDF')+'<div class="share-note pdf-note"></div>'; }
        } else {
          out += '<h3>Order Breakdown</h3><div class="lock-note">Vendor / PO # / date / amount detail for the purchases above. Click to show.</div>';
          out += '<div class="lock-gate"><button type="button" class="lock-btn" id="unlockOrdersBtn">Show Order Breakdown</button></div>';
        }
        out += '</div>';
      }
      out += '</div>';
    }

    // ---- Notes From This Run: public, split installer / manager (Tom, 2026-09-25) ----
    out += renderPublicNotesSection(run);

    // Methodology explanations move behind the password gate along with the raw math —
    // Tom, 2026-09-25: "any comments like the paragraph showing purchasing efficiency
    // should be behind the password wall." The KPI numbers themselves stay public above;
    // only the how-we-calculate-this prose is gated.
    var methodologyParts = [];
    if(fieldReportCompliancePct!==null){
      methodologyParts.push('<p style="margin:0 0 10px;"><strong>Field Report Compliance</strong> = reports filed vs. '+(fieldReportsIsRealAttendance ? 'actual site-days worked — from BuildOps\' Project Planning → Scheduling → Scheduled Project Visits (completed visits of 30+ minutes; one count per calendar day no matter how many people were on site that day)' : 'an estimated whole-number count of site-days (hours logged ÷ 8, rounded) — a company-wide hours proxy, not yet matched to actual attendance')+'.'+(fieldReportsByPerson?' Per-person split: each site-day is credited to whoever was the highest-paid person on site that day (their job to make sure it gets done before they leave); a filed report is credited to whoever actually submitted it.':' Not yet matched to specific on-site days per person — that needs BuildOps schedule or timesheet data broken out by day, which isn\'t in use yet.')+'</p>');
    }
    if(pu){
      methodologyParts.push('<p style="margin:0 0 10px;"><strong>Purchasing Efficiency (v2)</strong> = share of this job\'s non-office purchase orders — counted by PO, not by bill or receipt, and excluding Permitting/Engineering vendors, Draft/Void POs, and $0 placeholders — that are part of a repeat-vendor ordering cluster (2+ POs to the same vendor within about two weeks with no single larger anchor order). A standalone order to a vendor is never flagged on its own, however small, and a small top-off after one larger order to the same vendor isn\'t flagged either — only a cluster of similarly-small repeat orders with no anchor order counts. A proxy for late/forgotten/piecemeal ordering, not a precise count. Thresholds are still being tuned.'+(pu.note?' This run: '+esc(pu.note):'')+(pu.noStorageException?' * This job has no on-site material storage — frequent small orders may be the only option here, not an efficiency problem.':'')+'</p>');
    }
    if(hasActuals && actuals.qc){
      methodologyParts.push('<p style="margin:0 0 10px;"><strong>QC Punch List</strong> = count of "Still Needed" items on the most recently filed QC Checklist for this job (BuildOps Forms → per-job submissions of the QC Checklist template) — pulled straight from that form\'s own Done / Still Needed / N/A answers, not re-judged. 0 open at closeout is the goal.</p>');
    }
    if(majorItemsTargets.length){
      var majorItemLabelList = majorItemsTargets.map(function(mit){ return mit.label||mit.key; }).join(', ');
      methodologyParts.push('<p style="margin:0 0 10px;"><strong>Major Item Categories: Bid vs. Purchased</strong> ('+esc(majorItemLabelList)+') = for each bid-sheet/SOV line item over roughly $5,000, that budgeted $ vs. the summed $ of every PO/bill in BuildOps Purchasing attributable to that category by vendor, cost code, or description (a category\'s detail panel notes anything bundled with another scope or left out). Ductwork was the original instance of this check; a companion check for it — converting a drawings-derived duct WEIGHT (lbs) into a $-equivalent via an implied $/lb rate, per Tom\'s original ask — was researched on this job\'s mechanical drawings and bid sheet and isn\'t possible with the data on file: the drawings schedule equipment weight but not duct weight, and the bid sheet states no $/lb rate. Same result on both jobs checked so far (Keki Cafe, Snohomish Self Storage), so this looks like standard practice rather than a one-off gap — building it would need the sheet-metal sub to hand over a weight-based takeoff.</p>');
    }
    if(hasStartDate && burnDeltaVal!==null){
      methodologyParts.push('<p style="margin:0;"><strong>Budget Burn vs. Time Elapsed</strong> = % of (masked) budgeted total cost spent to date, minus % of the contract\'s calendar duration elapsed (start date to target completion date, both from BuildOps). A positive number means the job is spending faster than time is passing — the earlier warning sign of a cost overrun, independent of BuildOps\' own "Percent Complete" field, which on at least one job turned out to just restate cost-%-used rather than real schedule progress.</p>');
    }
    var methodologyHtml = methodologyParts.join('');

    if(VIEW !== "public"){
    out += '<div class="section"><div class="panel" id="notesMathPanel"><h3>Notes &amp; Math'+(run.label?' — '+esc(run.label):'')+'</h3>';
    if(NOTES_UNLOCKED){
      out += '<div class="relock-row"><button type="button" class="relock-link" id="relockBtn">Lock</button></div>';
      if(VIEW !== "public" && CURRENT && (CURRENT.pdf||{}).board){ out += '<div class="notes-math"><h4>Full board PDF (as the board displays)</h4>'+pdfBtn('board','Save PDF')+'<div class="share-note pdf-note"></div></div>'; }
      if(mathCards.length){
        out += '<div class="notes-math"><h4>KPI Math Breakdown</h4>'+mathGrid(mathCards)+'</div>';
      }
      out += renderNotesMathBody(run, methodologyHtml);
    } else {
      out += '<div class="lock-note">Management detail. Click to show.</div>';
      out += '<div class="lock-gate"><button type="button" class="lock-btn" id="unlockBtn">Show Notes &amp; Math</button></div>';
    }
    out += '</div></div>';
    }

    VROOT.getElementById('dyn').innerHTML = out;
    wirePdfBtns(VROOT.getElementById('dyn'));

    if(NOTES_UNLOCKED){
      var relockBtn = VROOT.getElementById('relockBtn');
      if(relockBtn) relockBtn.addEventListener('click', function(){
        NOTES_UNLOCKED = false;
        renderDyn(job);
      });
    } else {
      var pwInput = VROOT.getElementById('notesPwInput');
      var unlockBtn = VROOT.getElementById('unlockBtn');
      var pwErr = VROOT.getElementById('notesPwErr');
      var tryUnlock = function(){
        NOTES_UNLOCKED = true;
        renderDyn(job);
      };
      if(unlockBtn) unlockBtn.addEventListener('click', tryUnlock);
    }

    if(ORDERS_UNLOCKED){
      var relockOrdersBtn = VROOT.getElementById('relockOrdersBtn');
      if(relockOrdersBtn) relockOrdersBtn.addEventListener('click', function(){
        ORDERS_UNLOCKED = false;
        renderDyn(job);
      });
    } else {
      var ordersPwInput = VROOT.getElementById('ordersPwInput');
      var unlockOrdersBtn = VROOT.getElementById('unlockOrdersBtn');
      var ordersPwErr = VROOT.getElementById('ordersPwErr');
      var tryUnlockOrders = function(){
        ORDERS_UNLOCKED = true;
        renderDyn(job);
      };
      if(unlockOrdersBtn) unlockOrdersBtn.addEventListener('click', tryUnlockOrders);
    }
  }

  // ---- Construction Job Board (manager view). Same page code as a single job report; when the
  // data block holds {jobs:[...]} the page becomes the board: a directory picks the job, the report
  // below is that job's full manager view, the share box is that job's PUBLIC link (no password
  // sections), and Update asks the weekly scheduled task to run now (Claude Code Remote fire_trigger).
  var BOARD = null, CURRENT = null, UPD = { busy:false, msg:'' }, MCP_P = null;
  var DEPT_ORDER = ["Commercial Construction","Residential Construction"];
  function mcpReady(){
    if(!MCP_P){
      try{ MCP_P = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('mcp') : Promise.resolve(null); }
      catch(e){ MCP_P = Promise.resolve(null); }
    }
    return MCP_P;
  }
  function updateErrorText(e){
    var c = e && e.code;
    if(c === 'tool_error') return 'Claude Code Remote turned the update down'+(e.message ? ' ('+e.message+')' : '')+'. The weekly update belongs to Tom\'s Claude account, so only Tom can start it — ask Tom.';
    if(c === 'not_in_manifest' || c === 'consent_required') return 'Updates are turned off for this page on your account. Allow Claude Code Remote when the page asks, then try again.';
    if(c === 'server_not_connected' || c === 'selection_required' || c === 'server_not_found') return 'Claude Code Remote isn\'t available on your account, so this page can\'t start the update. Ask Tom.';
    if(c === 'needs_reauth') return 'Reconnect Claude Code Remote in claude.ai Settings → Connectors, then try again.';
    if(c === 'blocked_by_policy' || c === 'approval_required') return 'Your organization\'s settings block starting updates from this page.';
    if(c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed') return 'This view can\'t start updates. Open the board inside Claude (claude.ai or the Claude app).';
    return 'Couldn\'t confirm the update started — it may have. Give it 10 minutes and check the Refreshed date before clicking again.';
  }
  function dbRequest(scope){
    var P = jbDb();
    return P.then(function(db){
      if(!db) throw { code: 'not_granted' };
      var id = 'r' + Date.now();
      return db.doc('updateRequests/' + id).set({ scope: scope, key: scope === 'job' ? String(CURRENT.key) : null, at: new Date().toISOString(), status: 'pending' });
    });
  }
  function requestUpdate(scope){
    if(UPD.busy || !BOARD.refresh || !BOARD.refresh.triggerId) return;
    UPD.busy = true; UPD.msg = 'Sending the update request…'; renderDirectory();
    if(window.CC && window.CC.requestJobboardUpdate){
      window.CC.requestJobboardUpdate({scope:scope,key:scope==='job'?String(CURRENT.key):null}).then(function(){
        UPD.msg='Update queued on the Command Center. Track the result in Ask Claude.';renderDirectory();
      },function(e){UPD.busy=false;UPD.msg='Could not confirm the queue request: '+String(e&&e.message||e);renderDirectory();});
      return;
    }
    var t0 = new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    var direct = mcpReady().then(function(mcp){
      if(!mcp) throw { code: 'not_granted' };
      var od = BOARD.refresh.onDemandTriggerId;
      var at = new Date(Date.now() + 180000); at.setUTCSeconds(0, 0);
      var nm = 'Construction Job Board — on-demand update' + (scope === 'job' ? ' · job ' + CURRENT.key : '');
      return mcp.callTool('Claude Code Remote', 'update_trigger', { trigger_id: od, name: nm, run_once_at: at.toISOString().replace('.000Z','Z'), enabled: true }, { cache: false });
    });
    direct.then(function(){
      UPD.msg = (scope === 'job' ? 'Update started for this job' : 'Full update started')+' at '+t0+'. It starts on Tom\'s computer within about 3 minutes. One job takes ~5 minutes; all jobs can take an hour or more — reload to see progress.';
      renderDirectory();
    }, function(){
      dbRequest(scope).then(function(){
        UPD.msg = (scope === 'job' ? 'Update requested for this job' : 'Full update requested')+' at '+t0+'. Requests are picked up on weekdays, hourly between 7 AM and 6 PM Pacific, then take about 5 minutes per job. Reload later and check the Refreshed date.';
        renderDirectory();
      }, function(e){
        UPD.busy = false; UPD.msg = 'Couldn\'t send the request ('+(e && e.code ? e.code : 'unknown')+'). Ask Tom to check that you have Contributor access to this board.'; renderDirectory();
      });
    });
  }
  function isDone(e){ var s = String(e.status || (e.job && e.job.meta && e.job.meta.status) || '').toLowerCase(); return /complete|closed|finished|done/.test(s); }
  function renderPermits(){   // Permits tab (Tom 11/17/2026): permits.js is published by the Weekly Permit Check, not by this runner
    var app = VROOT.getElementById('app'); app.innerHTML = '<div class="wrap"><div id="opPermits" class="load-state">Loading permits…</div></div>';
    var go = function(){ var el = VROOT.getElementById('opPermits'); if(!el) return; el.className = ''; if(window.OmniPermits) window.OmniPermits.render(el); else el.innerHTML = '<div class="load-state">Permits didn\'t load. Reload the page.</div>'; };
    if(window.OmniPermits){ go(); return; }
    var s = document.createElement('script'); s.src = true ? 'cc/jobboard/permits.js?v='+CCV.ver : 'permits.js'; s.onload = go; s.onerror = go; document.head.appendChild(s);
  }
  function renderDirectory(){
    var jobs = BOARD.jobs || [];
    var groups = {}, order = DEPT_ORDER.slice();
    jobs.forEach(function(e){
      var d = e.department || (e.job && e.job.meta && e.job.meta.department) || "Other";
      if(!groups[d]){ groups[d] = []; if(order.indexOf(d) === -1) order.push(d); }
      groups[d].push(e);
    });
    var sel = '<select id="jobSelect" class="dir-select">';
    var nLive = 0, nDone = 0;
    [false, true].forEach(function(done){
      order.forEach(function(d){
        var list = (groups[d] || []).filter(function(e){ return isDone(e) === done; });
        if(!list.length) return;
        if(done) nDone += list.length; else nLive += list.length;
        list.sort(function(a,b){ return String(a.key).localeCompare(String(b.key)); });
        sel += '<optgroup label="'+(done ? 'Completed — ' : 'In progress — ')+esc(d)+'">'+list.map(function(e){
          var m = (e.job && e.job.meta) || {};
          return '<option value="'+esc(e.key)+'"'+(e===CURRENT?' selected':'')+'>'+esc(m.jobNumber||e.key)+(m.jobName?' — '+esc(m.jobName):'')+(e.status && !/^(active|in progress)$/i.test(e.status)?' ('+esc(e.status)+')':'')+'</option>';
        }).join('')+'</optgroup>';
      });
    });
    sel += '</select>';
    var nCom = (groups["Commercial Construction"]||[]).length, nRes = (groups["Residential Construction"]||[]).length;
    var h = '<div class="dir-inner">';
    h += '<div class="dir-top"><div class="dir-brand"><span class="brand-mark"></span><span>Omni Mechanical · Job Board</span></div>';
    h += '<div class="dept-tabs"><button type="button" class="dept-tab'+(MODE==='construction'?' active':'')+'" data-mode="construction">Construction</button><button type="button" class="dept-tab'+(MODE==='service'?' active':'')+'" data-mode="service">Service</button><button type="button" class="dept-tab'+(MODE==='review'?' active':'')+'" data-mode="review">Review</button><button type="button" class="dept-tab'+(MODE==='permits'?' active':'')+'" data-mode="permits">Permits</button></div>';
    h += '<div class="dir-meta">'+(BOARD.updatedAt?'Refreshed '+fmtDate(BOARD.updatedAt):'')+(BOARD.nextRefresh?' · next refresh '+fmtDate(window.CCSchedule21 ? window.CCSchedule21.upcoming(BOARD.updatedAt,BOARD.nextRefresh) : ''):'')+'</div></div>';
    VROOT.getElementById('dir').hidden=MODE==='review'||MODE==='service';
    if(MODE==='service'){ h += '</div>'; VROOT.getElementById('dir').innerHTML = h; wireModes(); renderService(); return; }
    if(MODE==='review'){ h += '</div>'; VROOT.getElementById('dir').innerHTML = h; wireModes(); renderReview(); return; }
    if(MODE==='permits'){ h += '</div>'; VROOT.getElementById('dir').innerHTML = h; wireModes(); renderPermits(); return; }
    h += '<div class="dir-pick"><label class="dir-label" for="jobSelect">Project / job</label>'+sel;
    h += '<div class="dir-counts">'+nLive+' in progress · '+nDone+' completed · '+nCom+' commercial / '+nRes+' residential on the board</div></div>';
    var pf = CURRENT.pdf || {};
    var ONCLAUDE = !!window.claude || /(^|\.)claude\.ai$|claudeusercontent|anthropic/i.test(location.hostname);   // Tom 2026-11-12: the claude.ai copy is a backup; PDF buttons only on the web version
    if(!ONCLAUDE && (!window.CCProfiles || CCProfiles.owner())){
    h += '<div class="share-box"><div class="share-head"><span class="dir-label">Reports for this job (PDF, every run)</span></div>';
    if(pf.field) h += pdfBtn('field','Save PDF to share') + '<div class="share-note">Field Copy: dollars shown as percentages, hours kept. This is the one to send. Prints every run.</div>';
    if(pf.file) h += pdfBtn('file','Save PDF') + '<div class="share-note">File Copy: everything the job report shows, with dollars. To show, not to share. Prints every run.</div>';
    if(!pf.file && !pf.field) h += '<div class="share-note">PDFs for this job are built on the next update.</div>';
    h += '<div class="share-note pdf-note"></div>';
    h += '</div>';
    }
    if(BOARD.refresh && BOARD.refresh.triggerId){
      h += '<div class="upd-box"><div class="share-head"><span class="dir-label">Update from BuildOps</span><span class="dir-meta">'+esc(BOARD.refresh.schedule||'')+'</span></div>';
      h += '<div class="upd-row"><button type="button" class="upd-btn primary" id="updJob"'+((UPD.busy||(CURRENT&&CURRENT.frozen))?' disabled':'')+'>'+((CURRENT&&CURRENT.frozen)?'Final report (no updates)':'Update this job')+'</button><button type="button" class="upd-btn" id="updAll"'+(UPD.busy?' disabled':'')+'>Update all jobs</button></div>';
      h += '<div class="share-note" id="updState">'+esc(UPD.msg || 'Runs the same update as the weekly one, right now. Works from Tom\'s Claude account; needs Tom\'s computer on with BuildOps signed in.')+'</div></div>';
    }
    h += '</div>';
    VROOT.getElementById('dir').innerHTML = h;
    var s = VROOT.getElementById('jobSelect');
    if(s) s.addEventListener('change', function(){ selectJob(s.value); try{ LOC.hash = 'j' + s.value; }catch(e){} });
    wirePdfBtns(VROOT.getElementById('dir')); wireModes();
    var uj = VROOT.getElementById('updJob'), ua = VROOT.getElementById('updAll');
    if(uj) uj.addEventListener('click', function(){ requestUpdate('job'); });
    if(ua) ua.addEventListener('click', function(){ requestUpdate('all'); });
  }
  var MODE = 'construction'; if(!true) try{ if(/^#service/.test(LOC.hash)) MODE = 'service'; if(/^#review/.test(LOC.hash)) MODE = 'review'; if(/^#permits/.test(LOC.hash)) MODE = 'permits'; }catch(e){}
  function setMode(m){if(window.CCProfiles&&!CCProfiles.owner()&&/^review/.test(m))return;
    if(/^review-(construction|service)$/.test(m)){FIXED_REVIEW=m==='review-service'?'Service':'Construction';m='review';}
    ENV.M.mode = m || MODE;
    if(!m || m === MODE) return; if(!BOARD){ MODE = m; return; } MODE = m;
    if(!true){ try{ LOC.hash = (m === 'service' || m === 'review' || m === 'permits') ? m : ('j' + (CURRENT ? CURRENT.key : '')); }catch(e){} }
    if(m === 'service' || m === 'review' || m === 'permits'){ renderDirectory(); } else { VROOT.getElementById('app').innerHTML = APP0; selectJob(CURRENT ? CURRENT.key : BOARD.jobs[0].key); }
    
  }
  function wireModes(){
    Array.prototype.forEach.call(VROOT.querySelectorAll('.dept-tab[data-mode]'), function(b){if(b.getAttribute('data-mode')==='review'&&window.CCProfiles&&!CCProfiles.owner()){b.remove();return;} b.addEventListener('click', function(){ var mode=b.getAttribute('data-mode');if(mode==='review'&&window.CCProfiles&&!CCProfiles.owner())return;if(window.CCHomes18){var homes={construction:['construction','kpis'],service:['service','jobs'],review:['bonus','review'],permits:['permits','permits']};if(homes[mode]){window.OMNI.go(homes[mode][0],homes[mode][1]);return;}}setMode(mode); }); });
  }
  var TABS_JB = [['construction','Construction'],['service','Service'],['review','Review'],['permits','Permits']];
  function announceJb(){
    if(!true || !SPDB || !BOARD) return;
    var live = (BOARD.jobs || []).filter(function(e){ return !isDone(e); }).length;
    var R = BOARD.review || {}, under = (R.jobs || []).filter(function(j){ return j.below; }).length;
    SPDB.announceTabs('jobboard', TABS_JB.map(function(t){ return { key: t[0], label: t[1], n: t[0] === 'construction' ? (live || undefined) : t[0] === 'review' ? (under || undefined) : undefined }; }));
  }
  function selectJob(key){
    var jobs = BOARD.jobs || [], e = null;
    for(var i=0;i<jobs.length;i++){ if(String(jobs[i].key) === String(key)){ e = jobs[i]; break; } }
    if(!e) e = jobs[0];
    if(e.hist && !e._full){   // Final job: full run history lives in data/<key>.js; show the last run now, all runs once it loads
      e._full = true;
      loadJs(String(e.hist).split('?')[0], function(){ var full = (window.__JOBS__ || {})[String(e.key)]; if(full && full.runs){ e.job = full; if(CURRENT === e) selectJob(e.key); } });
    }
    CURRENT = e; JOB = e.job; selected = (JOB.runs && JOB.runs.length) ? JOB.runs.length - 1 : 0;
    renderDirectory(); if(MODE !== 'construction') return; renderShell(JOB); renderTabBar(JOB); renderDyn(JOB);
    LOC.title = 'Construction Job Board';
  }

  var _saved = null;
  function expandRuns(){
    if(_saved !== null || !JOB) return;
    _saved = selected; var runs = JOB.runs || [], parts = [];
    for(var i = runs.length - 1; i >= 0; i--){
      selected = i; renderDyn(JOB);
      parts.push('<div class="run-print"><h2 class="run-print-h">'+esc(runs[i].label||'')+' report \u00b7 '+fmtDate(runs[i].capturedAt)+'</h2>'+VROOT.getElementById('dyn').innerHTML+'</div>');
    }
    VROOT.getElementById('dyn').innerHTML = parts.join('');
    var tb = VROOT.getElementById('tabbar'); if(tb) tb.style.display = 'none';
  }
  function collapseRuns(){
    if(_saved === null) return;
    selected = _saved; _saved = null;
    var tb = VROOT.getElementById('tabbar'); if(tb) tb.style.display = '';
    renderDyn(JOB);
  }
  window.__expandRuns = expandRuns;
  window.addEventListener('beforeprint', expandRuns);
  window.addEventListener('afterprint', collapseRuns);

  var APP0 = '<div class="load-state">Loading report…</div>'; window.__APP0 = APP0;
  // ---- LIVE DATA: newest publish folder on SharePoint (Accounting/Tom/JobBoard/publish/<date>[-refile]/board-data.js). No bundled copy.
  var PUB = 'Accounting/Tom/JobBoard/publish', PUBDIR = null, JBT = null;
  function uriOf(rel){ return 'file:///' + SPDB.DRIVE + '/' + PUB + '/' + rel; }
  function runJs(t){ try{ (0, eval)(t); return true; }catch(e){ try{ var sc = document.createElement('script'); sc.textContent = t; document.head.appendChild(sc); return true; }catch(e2){ return false; } } }
  // The Microsoft 365 connector won't read .js files, so each .js is read through a same-folder .txt twin (made once with sharepoint_copy_item).
  var FOLDER_IDS = {}, ROOT_ITEMS = null;
  function listIds(rel){ return JBT.readUri(uriOf(rel), 0).then(parseList); }
  function folderId(rel){   // rel = 'dir' or 'dir/data'
    if(FOLDER_IDS[rel]) return Promise.resolve(FOLDER_IDS[rel]);
    var parts = rel.split('/'), name = parts.pop(), parent = parts.join('/');
    return listIds(parent).then(function(items){ var f = items.find(function(x){ return x.type === 'folder' && x.name === name; }); if(!f) throw { code: 'no_folder', message: rel }; FOLDER_IDS[rel] = f.id; return f.id; });
  }
  function readJsLive(rel){   // rel e.g. '2026-11-17-refile/board-data.js'
    var txt = rel.replace(/\.js$/, '.txt');
    function ok(t){ return t && !/^\s*\{\s*"note"\s*:/.test(t); }
    return JBT.readUri(uriOf(txt), 600000).then(function(t){ if(ok(t)) return t; throw { code: 'no_txt' }; }).catch(function(){
      var parts = rel.split('/'), fname = parts.pop(), dirRel = parts.join('/');
      return Promise.all([listIds(dirRel), folderId(dirRel)]).then(function(r){
        var src = r[0].find(function(x){ return x.type === 'file' && x.name === fname; }); if(!src) throw { code: 'not_found', message: rel };
        var have = r[0].find(function(x){ return x.name === fname.replace(/\.js$/, '.txt'); });
        return (have ? Promise.resolve() : JBT.copy(src.id, r[1], fname.replace(/\.js$/, '.txt'))).then(function(){ return JBT.readUri(uriOf(txt), 0); });
      });
    });
  }
  function loadJs(rel, cb){   // rel is relative to the publish folder the board came from
    if(JBT && PUBDIR){ readJsLive(PUBDIR + '/' + rel).then(function(t){ runJs(t); cb(); }, function(){ cb(); }); return; }
    var hs = document.createElement('script'); hs.src = rel + '?v=' + encodeURIComponent((BOARD && BOARD.updatedAt) || ''); hs.onload = cb; hs.onerror = cb; document.head.appendChild(hs);
  }
  function parseList(t){   // "name (file|folder, N bytes) file:///drive/itemId" lines
    var out = [], re = /([^\n]*?) \((file|folder), (\d+) bytes\) file:\/\/\/[^\/\s]+\/([0-9A-Z]{34})/g, m;
    while((m = re.exec(t))) out.push({ name: m[1].trim(), type: m[2], size: +m[3], id: m[4] });
    return out;
  }
  function failMsg(e){ var c = String((e && (e.code || e.message)) || e || ''); return /server_not_connected|not available|consent|not_granted|reauth|Microsoft 365/i.test(c) ? 'Couldn\u2019t reach SharePoint for the Job Board. Pull down to refresh (sign in again if asked).' : 'Couldn’t load the Job Board from SharePoint (' + esc(c.slice(0, 140)) + ').'; }
  function showFail(msg){ VROOT.getElementById('app').innerHTML = '<div class="load-state">' + msg + '</div>'; }
  function loadLive(){
    return JBT.readUri(uriOf(''), 0).then(function(t){
      var dirs = parseList(t).filter(function(x){ return x.type === 'folder' && /^\d{4}-\d{2}-\d{2}/.test(x.name); }).map(function(x){ return x.name; }).sort().reverse();
      if(!dirs.length) throw { code: 'no_folder', message: 'no publish folder found' };
      // A new writer may create status.json before board-data exists. Never
      // choose that directory merely because its status mentions "finished".
      var tries = dirs, i = 0;
      function next(){
        if(i >= tries.length) throw { code: 'no_complete_publish', message: PUB };
        var d = tries[i++];
        return listIds(d).then(function(items){
          var data = items.find(function(x){ return x.type === 'file' && /^board-data\.(?:txt|js)$/.test(x.name) && x.size > 0; });
          return data ? d : next();
        }, function(){ return next(); });
      }
      return Promise.resolve(next());
    }).then(function(dir){
      PUBDIR = dir;
      var al = VROOT.querySelector('#app .load-state'); if(al) al.textContent = 'Loading the Job Board from SharePoint (' + dir + ')…';
      return readJsLive(dir + '/board-data.js');
    }).then(function(t){
      if(!runJs(t) || !window.__BOARD__) throw { code: 'bad_data', message: 'board-data.js did not set the board' };
    });
  }
  function bootBoard(){
  try{
    var raw = VROOT.getElementById('jobdata').textContent.trim();
    var DATA = window.__BOARD__ || JSON.parse(raw);
    if(Array.isArray(DATA.jobs)){
      BOARD = DATA;
      if(!BOARD.jobs.length){ throw new Error('no jobs'); }
      var want = ''; try{ want = (LOC.hash || '').replace(/^#j?/, ''); }catch(e){}
      selectJob(want || BOARD.jobs[0].key);
      announceJb();
      return;
    }
    JOB = DATA;
    if(!JOB.runs || !JOB.runs.length){ throw new Error('no runs'); }
    selected = JOB.runs.length - 1;
    renderShell(JOB);
    renderTabBar(JOB);
    renderDyn(JOB);
  } catch(e){
    VROOT.getElementById('app').innerHTML = '<div class="load-state">This report could not be loaded. Ask Omni Mechanical to re-send the link.</div>';
  }
  }
  whenSPDB(function(SP){
    if(SP && true) SP.onTab(function(t){ if(/^review-(construction|service)$/.test(t)){FIXED_REVIEW=t==='review-service'?'Service':'Construction';MODE='';setMode('review');return;} if(TABS_JB.some(function(x){ return x[0] === t; })) setMode(t); });
    if(!SP){
      // spdb.js missing: fall back to a board-data.js beside the page (old standalone layout)
      var b = document.createElement('script'); b.src = 'board-data.js'; b.onload = bootBoard; b.onerror = function(){ showFail('The shared database script (spdb.js) didn’t load, so the live Job Board can’t be read here.'); }; document.head.appendChild(b); return;
    }
    JBT = SP.open('jobboard').transport;
    loadLive().then(function(){bootBoard();setMode(ENV.M.desired || 'construction');}, function(e){
      if(true){ showFail(failMsg(e)); return; }
      var b = document.createElement('script'); b.src = 'board-data.js'; b.onload = function(){ if(window.__BOARD__) bootBoard(); else showFail(failMsg(e)); }; b.onerror = function(){ showFail(failMsg(e)); }; document.head.appendChild(b);
    });
  });
  // Command Center: the Job KPI reports list picks a job here.
  ENV.M.pickJob = function(key){ if(!BOARD) return false; if(MODE !== 'construction') setMode('construction'); selectJob(key); return true; };
})();


});
