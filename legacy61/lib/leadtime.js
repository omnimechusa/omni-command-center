/* Shared Lead Times model and markup. Used by the phone and desktop boards. */
(function (root) {
  "use strict";
  const requested = ["NEEDS REVIEW", "NEEDS QUOTE", "PRICING", "WAITING ON SUBMITTAL", "READY TO ORDER", "NOT ORDERED"];
  const ordered = ["NOT RECEIVED", "ORDERED - NO CONFIRMATION", "NEEDS DATE", "CONFIRMED", "IN TRANSIT", "WILL CALL READY", "PARTIAL", "BACKORDERED"];
  const statuses = [...requested, "ON HOLD", ...ordered, "DELIVERED", "CANCELLED"];
  const legacy = {
    need: ["requested", "NOT ORDERED"], wait: ["requested", "WAITING ON SUBMITTAL"],
    ordered: ["ordered", "ORDERED - NO CONFIRMATION"], ok: ["ordered", "CONFIRMED"], hold: ["hold", "ON HOLD"],
    "NOT ORDERED": ["requested", "NOT ORDERED"], CHECK: ["requested", "NOT ORDERED"],
    WAITING: ["requested", "WAITING ON SUBMITTAL"], ORDERED: ["ordered", "ORDERED - NO CONFIRMATION"],
    DELIVERED: ["delivered", "DELIVERED"]
  };
  const defaults = {
    stage: "requested", status: "NOT ORDERED", neededBy: "", leadDays: null, leadDaysDefault: false, shipBuffer: 2, orderBy: "",
    orderByManual: false, po: "", poStatus: "", orderedAt: "", confirmedAt: "", eta: "", etaConfirmed: false,
    etaHistory: [], deliverTo: "", receivingTech: "", deliveredAt: "", followUp: false, notes: [], snoozeUntil: "", etaAskedAt: ""
  };
  const labels = {
    LATE_TO_ORDER: "Late to order", PAST_DUE: "Past due",
    WILL_MISS_NEED_DATE: "Will miss needed date", ASK_VENDOR: "No confirmation / no ETA", NO_CONFIRMATION: "No confirmation", NO_ETA: "Ask for ETA",
    FOLLOW_UP: "Follow up", ORDER_WINDOW_CLOSING: "Order window closing"
  };
  const styles = [
    ".olt{color:inherit}.olt h2{margin:18px 0 7px}.olt h3{margin:12px 0 6px}.olt-strip,.olt-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}",
    ".olt-scroll{overflow:auto;max-width:100%;margin:6px 0 14px}.olt table{width:100%;border-collapse:collapse;font-size:.88rem}",
    ".olt th,.olt td{text-align:left;padding:7px;vertical-align:top;border-bottom:1px solid #83968a55}.olt th{white-space:nowrap}",
    ".olt tr.olt-late{background:#b52d3021}.olt .olt-red{color:#bd3638;font-weight:700}.olt .olt-amber{color:#ab701e;font-weight:700}",
    ".olt button[aria-pressed=true]{outline:2px solid currentColor}.olt input,.olt select,.olt textarea{max-width:100%;font:inherit}",
    ".olt input[type=number]{width:5.5em}.olt input.olt-default-lead{color:#063e27;background:#fff}.olt input[type=date]{width:10em}.olt .olt-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(10em,1fr));gap:8px;margin:9px 0}",
    ".olt label{display:grid;gap:3px}.olt td details{min-width:9em}.olt details{margin:4px 0 8px}.olt summary{cursor:pointer}.olt .olt-highlight{outline:2px solid #4ad600;outline-offset:-2px}",
    ".olt .olt-note{margin:4px 0;font-size:.82rem;overflow-wrap:anywhere}.olt .olt-eta{display:grid;gap:3px}.olt .olt-empty{padding:12px}.olt .olt-chip{display:inline-block;border-radius:1em;padding:2px 7px;background:#d8891320}",
    "@media(max-width:660px){.olt-scroll table{min-width:670px}.olt input,.olt select{font-size:16px}.olt .olt-form{grid-template-columns:repeat(2,minmax(0,1fr))}}"
  ].join("");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const datePart = value => /^\d{4}-\d{2}-\d{2}/.test(String(value || "")) ? String(value).slice(0, 10) : "";
  const today = () => {
    const parts = new Intl.DateTimeFormat("en-US", {timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"}).formatToParts(new Date());
    const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return [fields.year, fields.month, fields.day].join("-");
  };
  function addDays(base, count, business = false) {
    const datetime = new Date(base + "T12:00:00Z");
    const direction = count < 0 ? -1 : 1;
    let remaining = Math.abs(count);
    while (remaining) {
      datetime.setUTCDate(datetime.getUTCDate() + direction);
      if (!business || ![0, 6].includes(datetime.getUTCDay())) remaining--;
    }
    return datetime.toISOString().slice(0, 10);
  }
  function normalize(item) {
    const inferred = legacy[item.s] || legacy[item.status] || legacy.need;
    return {...defaults, ...item, stage: item.stage || inferred[0], status: item.stage ? (item.status || inferred[1]) : inferred[1],
      notes: Array.isArray(item.notes) ? item.notes : [], etaHistory: Array.isArray(item.etaHistory) ? item.etaHistory : []};
  }
  function orderBy(item) {
    if (item.orderByManual) return datePart(item.orderBy);
    const needed = datePart(item.neededBy);
    if (!needed || !Number.isInteger(item.leadDays) || item.leadDays < 0 || item.leadDays > 1000 ||
        !Number.isInteger(item.shipBuffer) || item.shipBuffer < 0 || item.shipBuffer > 100) return "";
    return addDays(needed, -item.leadDays - item.shipBuffer, true);
  }
  function liveAlerts(item, day) {
    const out = [];
    const push = (rule, severity, date) => out.push({itemId: item.id, rule, severity, date});
    const eta = datePart(item.eta), needed = datePart(item.neededBy), order = orderBy(item), placed = datePart(item.orderedAt);
    if (item.status === "NEEDS REVIEW" || item._mergedInto || !["requested", "ordered"].includes(item.stage) || item.deliveredAt) return out;
    if (item.etaAskedAt && day < addDays(datePart(item.etaAskedDay||item.etaAskedAt), 3, true)) return out;
    if (item.stage === "requested" && ((needed && needed < day) || (order && order < day))) {
      push("LATE_TO_ORDER", "red", order && order < day ? order : needed);
    }
    if (item.stage === "ordered" && eta && eta < day) push("PAST_DUE", "red", eta);
    if (eta && needed && eta > needed) push("WILL_MISS_NEED_DATE", "red", eta);
    if (item.stage === "ordered" && placed && day >= addDays(placed, 2, true)) {
      const noConfirmation = !item.confirmedAt;
      const noEta = !eta && hasPO(item);
      if (item.etaAskedAt && day < addDays(datePart(item.etaAskedDay||item.etaAskedAt), 3, true)) return out;
      if (noConfirmation && noEta) push("ASK_VENDOR", "amber", placed);
      else if (noConfirmation) push("NO_CONFIRMATION", "amber", placed);
      else if (noEta) push("NO_ETA", "amber", placed);
    }
    if (item.followUp || item.status === "BACKORDERED") push("FOLLOW_UP", "amber", placed || datePart(item.addedAt) || "1970-01-01");
    if (item.stage === "requested" && order && day <= order && order <= addDays(day, 3, true)) push("ORDER_WINDOW_CLOSING", "amber", order);
    return out;
  }
  function alertsFor(rows, persisted = {}, day = today()) {
    return rows.filter(item=>!root.CCRestore27||root.CCRestore27.holdingEligible(item,day)).flatMap(item => liveAlerts(item, day).map(alert => {
      const stored = persisted.docs?.[[alert.itemId, alert.rule, alert.date].join("|")];
      return {...(stored && !stored.cleared && !stored._deleted ? stored : {}), ...alert};
    }));
  }
  function rowsFrom(data, board) {
    return Object.entries(data?.docs || {}).filter(([, item]) => item && !item._deleted && !item._mergedInto)
      .filter(([, item]) => !board || (item.board || "construction") === board)
      .map(([id, item]) => ({...normalize(item), id}));
  }
  const hasPO = item => Boolean(item.po || item.poRefs?.length);
  function groups(rows, day) {
    const etaKey = item => !item.eta ? 2 : datePart(item.eta) < day ? 0 : 1;
    const byEta = (a, b) => etaKey(a) - etaKey(b) || datePart(a.eta).localeCompare(datePart(b.eta));
    return {
      requested: rows.filter(x => x.stage === "requested").sort((a, b) =>
        (orderBy(a) || datePart(a.neededBy) || "9999").localeCompare(orderBy(b) || datePart(b.neededBy) || "9999")),
      today: rows.filter(x => x.stage === "ordered" && !x.deliveredAt && datePart(x.eta) === day),
      ordered: rows.filter(x => x.stage === "ordered" && !x.deliveredAt).sort(byEta),
      delivered: rows.filter(x => x.stage === "delivered" && (x.closedAssumed || datePart(x.deliveredAt) >= addDays(day, -14))),
      hold: rows.filter(x => x.stage === "hold"),
      cancelled: rows.filter(x => x.stage === "cancelled")
    };
  }
  function advance(item, status, stamp) {
    if (!statuses.includes(status)) throw new Error("Choose a valid status");
    item.status = status;
    item.stage = requested.includes(status) ? "requested" : ordered.includes(status) ? "ordered" :
      status === "ON HOLD" ? "hold" : status === "DELIVERED" ? "delivered" : "cancelled";
    if (item.stage === "delivered") {
      item.deliveredAt ||= stamp;
      item.receivedAt ||= stamp;
    } else if (item.deliveredAt) {
      item.deliveredAt = "";
      item.receivedAt = "";
    }
    if (status === "CONFIRMED") item.confirmedAt ||= stamp;
    item.s = item.stage === "hold" ? "hold" : item.stage === "ordered" ? (item.confirmedAt ? "ok" : "ordered") :
      item.stage === "requested" ? (status === "WAITING ON SUBMITTAL" ? "wait" : "need") : item.stage;
  }
  function change(document, change, who, stamp = new Date().toISOString(), day = today()) {
    const item = normalize(document), before = JSON.stringify(item), fromEta = datePart(item.eta);
    const note = text => item.notes = [...item.notes, {text, at: stamp, who}];
    const markEta = value => {
      const next = datePart(value);
      if (next !== fromEta) {
        item.eta = next;
        item.etaConfirmed = false;
        item.etaHistory = [...item.etaHistory, {from: fromEta, to: next, at: stamp, who}];
      }
    };
    const {action, value} = change;
    if (action === "status" && item.status !== value) {
      if (hasPO(item) ? !ordered.includes(value) : !requested.includes(value)) throw new Error("Receipt and cancellation come from BuildOps");
      note("Status: " + item.status + " → " + value); advance(item, value, stamp);
    }
    else if ((action === "complete" || action === "received") && item.stage !== "delivered") {
      item.stage = "delivered"; item.status = "DELIVERED"; item.deliveredAt = stamp; item.manualStatus = "delivered"; if(action === "received"){item.receivedAt=stamp;item.receivedBy=who;}
      item.manualStatusAt = stamp; note("Order complete (manual)");
    }
    else if (action === "cancelled" && item.stage !== "cancelled") {
      item.stage = "cancelled"; item.status = "CANCELLED"; item.cancelledAt = stamp; item.manualStatus = "cancelled";
      item.manualStatusAt = stamp; note("Cancelled (manual)");
    }
    else if (action === "asked" && !["delivered", "cancelled"].includes(item.stage)) {
      item.etaAskedAt = stamp; item.etaAskedBy = who; item.etaAskedDay = day;
      note("ETA requested");
    }
    else if (action === "eta") markEta(value);
    else if (action === "push") markEta(addDays(fromEta >= day ? fromEta : day, Number(value)));
    else if (action === "follow") { item.followUp = !item.followUp; note(item.followUp ? "Follow-up set" : "Follow-up cleared"); }
    else if (action === "snooze") { item.snoozeUntil = addDays(day, 3); note("Amber and green email snoozed until " + item.snoozeUntil); }
    else if (action === "note" && String(value).trim()) note(String(value).trim().slice(0, 1500));
    else if (action === "auto") { item.orderByManual = false; note("Order-by calculation reset"); }
    else if (action === "review-confirm" && item.status === "NEEDS REVIEW") {
      item.status = "NOT ORDERED"; item.stage = "requested"; item.s = "need";
      note("Need confirmed for ordering");
    }
    else if (action === "review-dismiss" && item.status === "NEEDS REVIEW") {
      item.status = "CANCELLED"; item.stage = "cancelled"; item.s = "cancelled";
      item.dismissedFingerprint = item.candidateFingerprint || "";
      note("Candidate dismissed");
    }
    else if (action === "wrong-job" && item.status === "NEEDS REVIEW") {
      const selected = String(value || "").trim();
      const match = selected.match(/^((?:SA[- ]?)?\d{5,8}(?:-\d+)?)(?:\s+|$)/i);
      if (!match) throw new Error("Choose a job with a job number");
      item.job = selected;
      item.jobId = match[1];
      item.needsJobNumber = false;
      item.board = /^9\d{6}(?:-\d+)?$|^SA[- ]?\d/i.test(match[1]) ? "service" : "construction";
      note("Candidate job corrected to " + selected);
    }
    else if (action === "field") {
      const allowed = ["job", "item", "vendor", "owner", "qty", "neededBy", "leadDays", "orderBy", "po", "deliverTo", "receivingTech", "confirmedAt", "orderedAt", "etaConfirmed"];
      const key = change.key;
      if (!allowed.includes(key)) throw new Error("That field cannot be edited");
      const next = key === "etaConfirmed" ? Boolean(value) : key === "leadDays" || key === "qty" ?
        (value === "" ? null : Number(value)) : String(value).trim();
      if ((key === "leadDays" || key === "qty") && next !== null &&
          (!Number.isFinite(next) || next < 0 || (key === "leadDays" && (!Number.isInteger(next) || next > 1000)))) {
        throw new Error("Enter a valid quantity or lead-day value");
      }
      if (item[key] !== next || (key === "leadDays" && item.leadDaysDefault)) {
        note(key + ": " + (item[key] ?? "") + " → " + (next ?? ""));
        item[key] = next;
        if (key === "leadDays") item.leadDaysDefault = false;
        if (key === "orderBy") item.orderByManual = Boolean(next);
        if (key === "po") {
          item.poStatus = "";
          item.poRefs = [];
          item.orderedAt = "";
          item.receiptSource = "";
          advance(item, hasPO(item) ? "NOT RECEIVED" : "NOT ORDERED", stamp);
        }
      }
    } else if (action === "add") {
      if (!String(value.item || "").trim()) throw new Error("Enter an item name");
      for (const key of ["item", "job", "vendor", "owner", "neededBy", "po", "deliverTo", "receivingTech"]) item[key] = String(value[key] || "").trim();
      for (const key of ["qty", "leadDays"]) {
        const entered = value[key] === "" ? null : Number(value[key]);
        if (entered !== null && (!Number.isFinite(entered) || entered < 0 || (key === "leadDays" && (!Number.isInteger(entered) || entered > 1000)))) {
          throw new Error("Enter a valid quantity or lead-day value");
        }
        item[key] = entered;
      }
      item.board = value.board === "service" ? "service" : "construction";
      item.addedAt = stamp;
      advance(item, hasPO(item) ? "NOT RECEIVED" : "NOT ORDERED", stamp);
      note("Item added");
      if (value.eta) markEta(value.eta);
    }
    if (!item.orderByManual) item.orderBy = orderBy(item);
    if (before === JSON.stringify(item)) return item;
    return {...item, _at: stamp, _by: who, who};
  }
  const rowKey = item => "olt-row-" + encodeURIComponent(item.id);
  const cell = value => "<td>" + (value || "â€”") + "</td>";
  const button = (label, mode, item, value = "", pressed = "") =>
    '<button type="button" class="btn" data-olt="' + mode + '" data-id="' + esc(item.id) + '" data-value="' + esc(value) + '"' +
    (pressed === "" ? "" : ' aria-pressed="' + Boolean(pressed) + '"') + ">" + esc(label) + "</button>";
  function input(item, key, label, type = "text", limit = "") {
    const value = type === "date" ? datePart(item[key]) : item[key] ?? "";
    if (key === "leadDays" && item.leadDaysDefault) limit += ' class="olt-default-lead" title="Default lead days, editable"';
    return '<input data-olt="field" data-id="' + esc(item.id) + '" data-key="' + key + '" type="' + type +
      '" aria-label="' + esc(label) + '" value="' + esc(value) + '"' + limit + ">";
  }
  function statusPicker(item) {
    if (item.status === "NEEDS REVIEW") return '<span class="olt-chip olt-review">NEEDS REVIEW</span>';
    return '<select data-olt="status" data-id="' + esc(item.id) + '" aria-label="Status for ' + esc(item.item) + '">' +
      (!((hasPO(item) ? ordered : requested).includes(item.status)) ? '<option selected disabled>' + esc(item.status) + '</option>' : "") +
      (hasPO(item) ? ordered : requested).map(value => '<option' + (value === item.status ? " selected" : "") + ">" + value + "</option>").join("") + "</select>";
  }
  function etaPicker(item) {
    return '<div class="olt-eta"><input type="date" aria-label="ETA for ' + esc(item.item) + '" data-olt="eta" data-id="' + esc(item.id) +
      '" value="' + esc(datePart(item.eta)) + '"><div class="olt-actions">' +
      [1, 7, 14, 30].map(days => button("+" + days, "push", item, days)).join("") + "</div></div>";
  }
  function notes(item) {
    const recent = item.notes.slice(-5).reverse().map(entry => '<div class="olt-note">' +
      esc(typeof entry === "string" ? entry : entry.text) + (entry?.who ? " · " + esc(entry.who) : "") + "</div>");
    if (item.detail) recent.push('<div class="olt-note">' + esc(item.detail) + "</div>");
    if (item.note) recent.push('<div class="olt-note">' + esc(item.note) + "</div>");
    if (item.etaHistory.length) recent.push('<div class="olt-note">' + item.etaHistory.slice(-3).reverse().map(entry =>
      esc((entry.from || "â€”") + " → " + (entry.to || "â€”") + (entry.who ? " · " + entry.who : ""))).join("<br>") + "</div>");
    return recent.join("");
  }
  function actions(item, includeEta, open) {
    const editFields = [
      ["job", "Job"], ["item", "Item"], ["qty", "Qty", "number"], ["vendor", "Vendor"], ["owner", "Owner"], ["po", "PO"],
      ["deliverTo", "Deliver to"], ["receivingTech", "Receiving"], ["orderedAt", "Ordered", "date"],
      ["confirmedAt", "Confirmed", "date"], ["leadDays", "Lead days", "number"]
    ].map(([key, label, type]) => "<label>" + label + input(item, key, label, type) + "</label>").join("");
    return '<details data-olt-detail="' + esc(item.id) + '"' + (open ? ' open' : '') + '><summary>Edit row</summary>' + (includeEta ? etaPicker(item) : "") +
      '<div class="olt-actions">' + button(item.followUp ? "Following up" : "Follow up", "follow", item, "", item.followUp) + button("Snooze 3d", "snooze", item) +
      button("Add note", "note", item) + (item.orderByManual ? button("Use calculated order date", "auto", item) : "") +
      '</div><div class="olt-form">' + editFields + '<label>ETA confirmed<input type="checkbox" data-olt="field" data-key="etaConfirmed" data-id="' +
      esc(item.id) + '"' + (item.etaConfirmed ? " checked" : "") + "></label></div>" + notes(item) + "</details>";
  }
  const daysOut = (eta, day) => eta ? Math.round((Date.parse(eta + "T12:00:00Z") - Date.parse(day + "T12:00:00Z")) / 864e5) : "";
  function table(columns, rows, empty) {
    if (!rows.length) return '<p class="olt-empty">' + esc(empty) + "</p>";
    return '<div class="olt-scroll"><table><thead><tr>' + columns.map(x => "<th scope=\"col\">" + x + "</th>").join("") +
      "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  }
  function sourceMarkup(item) {
    if (!item.source || typeof item.source !== "object") return "";
    const quote = item.source.quote || "";
    const link = /^https?:\/\//i.test(item.source.link || "") ? item.source.link : "";
    return (quote ? '<blockquote class="olt-note">' + esc(quote) + '</blockquote>' : "") +
      (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">Open source</a>' : "");
  }
  function reviewActions(item, jobs) {
    if (item.status !== "NEEDS REVIEW") return "";
    return '<div class="olt-actions">' + button("Confirm need", "review-confirm", item) +
      button("Dismiss", "review-dismiss", item) + '</div><label>Wrong job? <select data-olt="wrong-job" data-id="' +
      esc(item.id) + '"><option value="">Choose job</option>' + jobs.map(job => '<option value="' + esc(job) + '">' + esc(job) + '</option>').join("") + '</select></label>';
  }
  const vendorName = item => String(item.vendor || "Unassigned vendor").trim().replace(/\s+/g, " ") || "Unassigned vendor";
  const vendorKey = name => String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
  function render(data, persisted, options = {}) {
    const day = options.day || today(), board = options.board || "construction";
    const boardRows = rowsFrom(data, board), vendors = new Map();
    for (const item of boardRows) vendors.set(vendorKey(vendorName(item)), vendorName(item));
    const activeVendor = vendorKey(options.vendor);
    if (activeVendor && !vendors.has(activeVendor)) vendors.set(activeVendor, options.vendor);
    const rows = activeVendor ? boardRows.filter(item => vendorKey(vendorName(item)) === activeVendor) : boardRows;
    const allAlerts = alertsFor(rows, persisted, day);
    const reviewCount = rows.filter(item => item.status === "NEEDS REVIEW").length;
    const selected = allAlerts.filter(a => a.severity === options.filter);
    const show = options.filter === "review" ? rows.filter(item => item.status === "NEEDS REVIEW") :
      options.filter ? rows.filter(item => selected.some(a => a.itemId === item.id)) : rows;
    const g = groups(show, day);
    const rowMap = new Map(rows.map(item => [item.id, item]));
    const vendorRules = new Set(["ASK_VENDOR", "NO_ETA", "NO_CONFIRMATION"]);
    const count = severity => new Set(allAlerts.filter(alert => alert.severity === severity).map(alert => {
      const item = rowMap.get(alert.itemId);
      const po = item.canonicalPo || item.po || item.poRefs?.join(",") || item.id;
      return vendorRules.has(alert.rule) ? "vendor:" + po : alert.itemId + ":" + alert.rule;
    })).size;
    const dismissed = label => '<p class="olt-empty">' + esc(label) + "</p>";
    const row = (item, html, late, group) => '<tr id="' + (group === "today" ? "olt-today-" + encodeURIComponent(item.id) : rowKey(item)) +
      '" class="' + (late ? "olt-late " : "") + (item.id === options.focus ? "olt-highlight" : "") + '">' + html + "</tr>";
    const alertText = item => allAlerts.filter(alert => alert.itemId === item.id).flatMap(alert => {
      const facts = alert.rule === "ASK_VENDOR" ? ["NO_CONFIRMATION", "NO_ETA"] : [alert.rule];
      return facts.map(fact => '<div class="olt-note olt-' + alert.severity + '">' + esc(labels[fact]) + "</div>");
    }).join("");
    const jobCell = item => cell(esc(item.job) + (item.needsJobNumber ? '<div class="olt-note olt-amber olt-chip">Needs job #</div>' : ""));
    const poLabel = item => item.po || (item.poRefs || []).join(", ");
    const statusMarkup = item => {
      if (item.closedAssumed || item.status === "CHECK - PROBABLY RECEIVED") return esc(item.status);
      return statusPicker(item);
    };
    const groupRows = (list, renderRow, columns) => {
      const grouped = new Map();
      // The list is already sorted, so the first member determines the group's rank.
      for (const item of list) {
        const key = item.jobId || item.job || "Unassigned";
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item);
      }
      return [...grouped.values()].flatMap(members => [
        '<tr class="olt-group"><th scope="rowgroup" colspan="' + columns + '">' +
          esc(members[0].job || "Unassigned job") + (members[0].needsJobNumber ? ' · Needs job #' : '') + '</th></tr>',
        ...members.map(renderRow)
      ]);
    };
    const manualActions = item => '<div class="olt-actions">' + button("Order complete", "complete", item) + button("Cancelled", "cancelled", item) + '</div>';
    const requestRow = item => {
      const order = orderBy(item), late = Boolean(order && order < day);
      const orderField = input({...item, orderBy: order}, "orderBy", "Order by", "date");
      return row(item, jobCell(item) + cell(esc(item.item) + alertText(item)) + cell(esc(item.qty)) +
        cell(input(item, "neededBy", "Needed by", "date") +
          (!datePart(item.neededBy) ? '<div class="olt-note olt-amber olt-chip">Needs a date</div>' : "")) + cell(late ? '<span class="olt-red">' + orderField + "</span>" : orderField) +
        cell(input(item, "leadDays", "Lead days", "number", ' min="0" max="1000" step="1"') +
          (item.leadDays == null ? '<div class="olt-note olt-amber olt-chip">Needs lead time</div>' : "")) +
        cell(esc(item.vendor)) + cell(esc(item.owner)) + cell(statusPicker(item) + sourceMarkup(item) + (item.needsJobNumber ? '<div class="olt-note olt-amber olt-chip">Needs job #</div>' : "")) + cell(reviewActions(item, [...new Set(rowsFrom(data).map(row => row.job).filter(job => /^((?:SA[- ]?)?\d{5,8})(?:\s|$)/i.test(job)))].sort()) + actions(item, true, options.details?.has(item.id)) + manualActions(item)), late);
    };
    const requestRows = groupRows(g.requested, requestRow, 10);
    const deliveryRows = g.today.map(item => row(item, cell(esc(item.job)) + cell(esc(item.item)) + cell(esc(item.vendor)) + cell(esc(item.po)) +
      cell(esc(item.deliverTo)) + cell(esc(item.receivingTech) + '<div class="olt-actions">' +
      button("Not here - new date", "newdate", item) + "</div>"), false, "today"));
    const orderedRow = item => {
      const eta = datePart(item.eta), late = Boolean(eta && eta < day && item.stage === "ordered");
      return row(item, jobCell(item) + cell(esc(item.item) + alertText(item)) + cell(esc(item.vendor)) +
        cell(esc([poLabel(item), item.poStatus].filter(Boolean).join(" · "))) + cell(esc(datePart(item.orderedAt))) +
        cell(esc(datePart(item.confirmedAt))) + cell(etaPicker(item)) + cell(input(item, "neededBy", "Needed by", "date") +
          (!datePart(item.neededBy) ? '<div class="olt-note olt-amber olt-chip">Needs a date</div>' : "")) +
        cell(esc(daysOut(eta, day))) + cell(statusMarkup(item)) + cell(esc(item.owner)) + cell(actions(item, false, options.details?.has(item.id)) + manualActions(item)), late);
    };
    const orderedRows = list => list.map(orderedRow);
    const orderCols = ["Job", "Item", "Vendor", "PO + status", "Ordered", "Confirmed", "ETA", "Needed by", "Days out", "Status", "Owner", "Actions"];
    const archive = (label, id) => '<details data-olt-fold="' + id + '"' +
      (options.folds?.has(id) || g[id].some(x => x.id === options.focus) ? " open" : "") + "><summary>" + label + " (" + g[id].length +
      ")</summary>" + table(orderCols, orderedRows(g[id]), "No items.") + "</details>";
    const askByVendor = new Map();
    const needEta = new Set(allAlerts.filter(alert => ["NO_ETA", "ASK_VENDOR"].includes(alert.rule)).map(alert => alert.itemId));
    for (const item of rows.filter(item => needEta.has(item.id)).sort((a,b) =>
        (a.vendor || "").localeCompare(b.vendor || "") || datePart(a.orderedAt).localeCompare(datePart(b.orderedAt)))) {
      const key = vendorName(item);
      if (!askByVendor.has(key)) askByVendor.set(key, []);
      askByVendor.get(key).push('<tr>' + cell(esc(poLabel(item))) + jobCell(item) + cell(esc(item.item)) +
        cell(esc(daysOut(day, datePart(item.orderedAt)))) +
        cell(button("Asked", "asked", item) + (item.etaAskedAt ? '<div class="olt-note">Asked ' + esc(datePart(item.etaAskedAt)) + '</div>' : '')) + '</tr>');
    }
    const askList = '<h3>ASK FOR ETA (' + needEta.size + ')</h3>' +
      ([...askByVendor].map(([vendor, entries]) => '<h4>' + esc(vendor) + '</h4>' +
        table(["PO", "Job", "Item", "Days since ordered", "Action"], entries, "")).join("") ||
        '<p class="olt-empty">No ETAs to request.</p>');
    const strip = '<div class="olt-strip" aria-label="Lead-time alerts">' +
      ["red", "amber"].map(severity => button(count(severity) + " " + severity, "filter", {id: ""}, severity, options.filter === severity)
        .replace('class="btn"', 'class="btn olt-' + severity + '"')).join("") +
      button(reviewCount + " needs review", "filter", {id:""}, "review", options.filter === "review") +
      (options.filter ? button("Clear alert filter", "filter", {id: ""}) : "") +
      '<label>Vendor <select data-olt-vendor><option value="">All vendors</option>' +
      [...vendors.entries()].sort((a,b) => a[1].localeCompare(b[1])).map(([key, name]) =>
        '<option value="' + esc(key) + '"' + (key === activeVendor ? " selected" : "") + '>' + esc(name) + '</option>').join("") +
      "</select></label></div>";
    const addForm = '<details data-olt-fold="add"' + (options.folds?.has("add") ? " open" : "") +
      '><summary>Add requested item</summary><form class="olt-form" data-olt-form>' +
      '<input type="hidden" name="board" value="' + esc(board) + '">' +
      [["item", "Item"], ["job", "Job"], ["qty", "Qty", "number"], ["neededBy", "Needed by", "date"], ["leadDays", "Lead days", "number"],
        ["vendor", "Vendor"], ["owner", "Owner"], ["po", "PO"], ["eta", "ETA", "date"], ["deliverTo", "Deliver to"], ["receivingTech", "Receiving"]]
        .map(([key, label, type]) => "<label>" + label + '<input name="' + key + '" type="' + (type || "text") + '"' +
          (key === "item" ? " required" : "") + (type === "number" ? ' min="0"' : "") + "></label>").join("") +
      '<div class="olt-actions"><button class="btn go" type="submit">Add item</button></div></form></details>';
    const asOf = datePart(data?.billsAsOf);
    const billsLabel = asOf ? "Bills as of " + asOf + (data.billsStale || asOf < addDays(day, -2) ? " - stale" : "") : "Bills date unavailable";
    const poDate = new Date(data?.poUpdatedAt || "");
    const poFreshnessLabel = "POs as of " + (Number.isNaN(poDate.getTime()) ? "unknown" : poDate.toLocaleString()) +
      (data?.poRefreshFailed ? " - refresh failed; cached data" : "");
    const freshness = '<div class="olt-note" role="status">' + esc(billsLabel) + '</div>' +
      '<div class="olt-note" role="status"' + (data?.poRefreshFailed ? ' style="color:#FF3131;font-weight:700"' : '') + '>' + esc(poFreshnessLabel) + '</div>';
    return '<section class="olt" data-olt-board="' + esc(board) + '"><style>' + styles + "</style>" + freshness + strip + addForm +
      "<h2>Requested / Required</h2>" + table(["Job", "Item", "Qty", "Needed by", "Order by", "Lead days", "Vendor", "Owner", "Status", "Actions"], requestRows, "No requested items.") +
      "<h2>Ordered</h2><h3>Today's deliveries</h3>" +
      table(["Job", "Item", "Vendor", "PO", "Deliver to", "Receiving"], deliveryRows, "No deliveries scheduled today.") +
      "<h3>Ordered items</h3>" + table(orderCols, groupRows(g.ordered, orderedRow, orderCols.length), "No ordered items.") + askList +
      archive("Delivered (last 14 days and closed jobs)", "delivered") + archive("On hold", "hold") + archive("Cancelled", "cancelled") +
      (options.focus && !show.some(x => x.id === options.focus) ? dismissed("This item is outside the current view.") : "") + "</section>";
  }
  function bind(host, adapter) {
    let pending = Promise.resolve();
    const folds = new Set(), details = new Set();
    let filter = "", focus = "";
    const vendorByBoard = {};
    function apply(id, payload) {
      pending = pending.catch(() => {}).then(async () => {
        try {
          await adapter.save(id, payload);
          adapter.toast("Saved");
          adapter.render();
        } catch (error) { adapter.toast("Couldn't save: " + error.message); adapter.render(); }
      });
      return pending;
    }
    host.addEventListener("toggle", event => {
      const el = event.target;
      if (el.dataset?.oltFold) el.open ? folds.add(el.dataset.oltFold) : folds.delete(el.dataset.oltFold);
      if (el.dataset?.oltDetail) el.open ? details.add(el.dataset.oltDetail) : details.delete(el.dataset.oltDetail);
    }, true);
    host.addEventListener("click", event => {
      const el = event.target.closest?.("button[data-olt]");
      if (!el) return;
      const {olt: action, id, value} = el.dataset;
      if (action === "filter") { filter = filter === value ? "" : value; focus = ""; adapter.render(); return; }
      if (action === "note" || action === "newdate") {
        const container = el.parentElement;
        const existing = container.querySelector("[data-olt-inline]");
        if (existing) { existing.querySelector("input").focus(); return; }
        const editor = root.document.createElement("form");
        editor.dataset.oltInline = "";
        editor.className = "olt-actions";
        const input = root.document.createElement("input");
        input.type = action === "note" ? "text" : "date";
        input.setAttribute("aria-label", action === "note" ? "Note" : "New ETA");
        input.required = true;
        if (action === "note") input.maxLength = 1500;
        const button = root.document.createElement("button");
        button.type = "submit"; button.className = "btn"; button.textContent = "Save";
        editor.append(input, button);
        editor.addEventListener("submit", submission => {
          submission.preventDefault();
          if (!input.reportValidity()) return;
          apply(id, {action: action === "newdate" ? "eta" : action, value: input.value});
        });
        container.append(editor);
        input.focus();
        if (action === "newdate") {
          try { input.showPicker?.(); } catch (_) {}
        }
      } else apply(id, {action, value});
    });
    host.addEventListener("change", event => {
      const el = event.target;
      if (el.matches?.("[data-olt-vendor]")) {
        vendorByBoard[el.closest(".olt").dataset.oltBoard] = el.value;
        focus = "";
        adapter.render();
        return;
      }
      const {olt: action, id, key} = el.dataset || {};
      if (action === "wrong-job") {
        if (el.value) apply(id, {action, value: el.value});
        return;
      }
      if (["field", "status", "eta"].includes(action)) {
        if (el.validity && !el.validity.valid) { el.reportValidity(); return; }
        apply(id, {action, key, value: el.type === "checkbox" ? el.checked : el.value});
      }
    });
    host.addEventListener("submit", event => {
      if (!event.target.matches("[data-olt-form]")) return;
      event.preventDefault();
      const value = Object.fromEntries(new FormData(event.target));
      const id = "lt-" + root.crypto.randomUUID();
      apply(id, {action: "add", value});
    });
    return {
      options: (board = "construction") => ({filter, folds, details, focus, vendor: vendorByBoard[board]}),
      show(id, board = "construction", vendor = "") { focus = id; filter = ""; vendorByBoard[board] = vendor; },
      scroll() {
        if (!focus) return;
        host.querySelector(".olt-highlight")?.scrollIntoView({block: "center"});
      }
    };
  }
  const reviewCount = rows => rows.filter(row => row.status === "NEEDS REVIEW").length;
  const api = {reviewCount, normalize, orderBy, rowsFrom, alertsFor, groups, change, render, bind, today};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OmniLeadTimes = api;
})(typeof window === "object" ? window : globalThis);
