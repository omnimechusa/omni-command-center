/* Desktop adapter for the shared Lead Times board. Loaded by followups.txt. */
(function () {
  "use strict";
  if (window.__ccLeadTimes) return;
  window.__ccLeadTimes = 1;
  const sections = window.CC_SECTIONS = window.CC_SECTIONS || {};
  const me = () => window.CC_FU_PERSON || "Tom";
  const cc = () => window.CC;
  const lead = window.OmniLeadTimes;
  const folder = "Open Construction Projects/Claude outputs/boards/leadtime/";
  const state = {items: null, alerts: null, error: "", started: false};
  let db;

  async function read(name) {
    const uri = "file:///" + cc().DRIVE + "/" + folder + name + ".json";
    const text = await cc().readPaged(uri);
    const data = JSON.parse(String(text || "").replace(/^[^{]*/, ""));
    if (!data.docs || typeof data.docs !== "object") throw new Error("No readable " + name + " data");
    return data;
  }
  async function refresh() {
    const [items, alerts] = await Promise.allSettled([read("items"), read("alerts")]);
    if (items.status === "rejected") {
      if (!state.items && !state.error) {
        state.error = "Lead Times could not load. Use the board refresh to retry.";
        cc().render();
      }
      return;
    }
    const changed = !state.items || items.value.updatedAt !== state.items.updatedAt ||
      (alerts.status === "fulfilled" && alerts.value.updatedAt !== state.alerts?.updatedAt) || state.error;
    state.items = items.value;
    if (alerts.status === "fulfilled") state.alerts = alerts.value;
    state.error = "";
    if (changed && !document.activeElement?.closest(".olt")) cc().render();
  }
  function start() {
    if (state.started || !window.SPDB || !cc()?.st?.mcpTried) return;
    state.started = true;
    db = window.SPDB.makeDb("leadtime", cc().ccDirect());
    void refresh();
    setInterval(refresh, 45000);
  }
  const ui = lead.bind(document, {
    async save(id, action) {
      const original = await read("items");
      const previous = original.docs[id];
      if (action.action === "add" ? previous : !previous || previous._deleted) throw new Error("This row has changed. Refresh and try again.");
      const next = lead.change(previous || {}, action, me());
      if (next._at === previous?._at) return;
      const doc = db.doc("items/" + id);
      if (action.action === "add") await doc.set(next);
      else {
        const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(previous[key])));
        await doc.update(patch);
      }
      for (let retry = 0; retry < 7; retry++) {
        const after = await read("items");
        if (after.docs[id]?._at === next._at && after.docs[id]?._by === next._by) {
          state.items = after;
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 700));
      }
      throw new Error("SharePoint has not confirmed this edit yet. Refresh before retrying.");
    },
    render: () => cc().render(),
    toast: message => cc().toast(message)
  });
  function view(board) {
    start();
    if (!state.items) return '<p class="note">' + (state.error || "Loading lead times from SharePoint…") + "</p>";
    return lead.render(state.items, state.alerts, {...ui.options(board), board});
  }
  function redCount(board) {
    return lead.alertsFor(lead.rowsFrom(state.items, board), state.alerts || {}).filter(x => x.severity === "red").length;
  }
  function openTab(board = "construction") {
    const pick = re => Array.from(document.querySelectorAll("button,[role=tab],a")).find(el =>
      el.getClientRects().length && re.test((el.textContent || "").trim().replace(/\s+/g, " ")));
    pick(board === "service" ? /^Service(?:\s*\d+)?$/i : /^Construction(?:\s*\d+)?$/i)?.click();
    for (const delay of [0, 150, 500]) setTimeout(() => pick(/^Lead Times(?:\s*\d+)?$/i)?.click(), delay);
  }
  function patchConstruction(section) {
    if (section.__ltWrapped) return;
    section.__ltWrapped = 1;
    const view0 = section.view, subs0 = section.subs, keep0 = section.keep;
    section.subs = function () {
      start();
      const tabs = [...subs0.call(this)];
      const count=redCount("construction");
      const index=tabs.findIndex(tab=>tab[0]==="cn-lt");
      const row=["cn-lt","Lead Times",null,count||null];
      if(index<0)tabs.push(row);else tabs[index]=[tabs[index][0],tabs[index][1],tabs[index][2]??null,count||null];
      return tabs.map(tab=>/^Needs you$/i.test(tab[1])&&count?[tab[0],tab[1],tab[2]??null,(Number(tab[3])||0)+count]:tab);
    };
    section.view = function (sub) { return sub === "cn-lt" ? view("construction") : view0.call(this, sub); };
    section.keep = function (sub) { return sub === "cn-lt" ? false : keep0?.call(this, sub); };
  }
  const serviceTabs = () => {
    start();
    return [["sv-lt", "Lead Times", null, redCount("service") || null]];
  };
  function patchService(section) {
    if (section.__ltWrapped) return;
    section.__ltWrapped = 1;
    const view0 = section.view, subs0 = section.subs, keep0 = section.keep;
    section.subs = function () {
      return [...(subs0?.call(this) || []).filter(tab => tab[0] !== "sv-lt"), ...serviceTabs()];
    };
    section.view = function (sub) { return sub === "sv-lt" ? view("service") : view0?.call(this, sub); };
    section.keep = function (sub) { return sub === "sv-lt" ? false : keep0?.call(this, sub); };
  }
  if (sections.Service) patchService(sections.Service);
  else sections.Service = {__ltWrapped: 1, subs: serviceTabs, view: () => view("service"), keep: () => false, metrics: () => []};

  function patchCommand(section) {
    if (section.__ltWrapped) return;
    section.__ltWrapped = 1;
    const view0 = section.view, subs0 = section.subs;
    section.view = function (sub) {
      const markup = view0.call(this, sub);
      if (subs0?.call(this)?.[0]?.[0] !== sub) return markup;
      start();
      const card = '<button type="button" class="card you" data-olt-command><b>' + redCount("construction") + '</b><span> Lead-time alerts</span></button>';
      return markup?.then ? markup.then(html => card + html) : card + (markup || "");
    };
  }
  document.addEventListener("click", event => {
    if (event.target.closest?.("[data-olt-command]")) openTab();
  });
  function openLink() {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const itemId = params.get("leadtime") || "";
    if (!itemId && !params.has("vendor")) return;
    const board = params.get("board") === "service" ? "service" : "construction";
    ui.show(itemId, board, params.get("vendor") || "");
    openTab(board);
  }
  window.addEventListener("hashchange", openLink);
  (async () => {
    let construction, command;
    for (let i = 0; i < 120; i++) {
      if (!construction && sections.Construction) {
        construction = sections.Construction; patchConstruction(construction); cc()?.render();
      }
      if (!command && sections.Command) {
        command = sections.Command; patchCommand(command); cc()?.render();
      }
      patchService(sections.Service);
      if (construction && command && state.started) { openLink(); return; }
      start();
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  })();
})();
