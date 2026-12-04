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
  function view() {
    start();
    if (!state.items) return '<p class="note">' + (state.error || "Loading lead times from SharePoint…") + "</p>";
    return lead.render(state.items, state.alerts, ui.options());
  }
  function redCount() {
    return lead.alertsFor(lead.rowsFrom(state.items), state.alerts || {}).filter(x => x.severity === "red").length;
  }
  function openTab() {
    const pick = re => Array.from(document.querySelectorAll("button,[role=tab],a")).find(el =>
      el.getClientRects().length && re.test((el.textContent || "").trim().replace(/\s+/g, " ")));
    pick(/^Construction(?:\s*\d+)?$/i)?.click();
    for (const delay of [0, 150, 500]) setTimeout(() => pick(/^Lead Times(?:\s*\d+)?$/i)?.click(), delay);
  }
  function patchConstruction(section) {
    if (section.__ltWrapped) return;
    section.__ltWrapped = 1;
    const view0 = section.view, subs0 = section.subs, keep0 = section.keep;
    section.subs = function () {
      start();
      const tabs = [...subs0.call(this)];
      if (!tabs.some(tab => tab[0] === "cn-lt")) tabs.push(["cn-lt", "Lead Times", null, redCount() || null]);
      return tabs;
    };
    section.view = function (sub) { return sub === "cn-lt" ? view() : view0.call(this, sub); };
    section.keep = function (sub) { return sub === "cn-lt" ? false : keep0?.call(this, sub); };
  }
  function patchCommand(section) {
    if (section.__ltWrapped) return;
    section.__ltWrapped = 1;
    const view0 = section.view, subs0 = section.subs;
    section.view = function (sub) {
      const markup = view0.call(this, sub);
      if (subs0?.call(this)?.[0]?.[0] !== sub) return markup;
      start();
      const card = '<button type="button" class="card you" data-olt-command><b>' + redCount() + '</b><span> Lead-time alerts</span></button>';
      return markup?.then ? markup.then(html => card + html) : card + (markup || "");
    };
  }
  document.addEventListener("click", event => {
    if (event.target.closest?.("[data-olt-command]")) openTab();
  });
  (async () => {
    let construction, command;
    for (let i = 0; i < 120; i++) {
      if (!construction && sections.Construction) {
        construction = sections.Construction; patchConstruction(construction); cc()?.render();
      }
      if (!command && sections.Command) {
        command = sections.Command; patchCommand(command); cc()?.render();
      }
      if (construction && command && state.started) return;
      start();
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  })();
})();
