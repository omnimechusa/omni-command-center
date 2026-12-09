"""Install the shared ORG-059 front-end in the EXISTING desktop ui.txt add-on.

All seats loading the existing shared add-on receive identical behavior.
No chat data files, API credentials, or Claude calls are created by deployment.
"""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
TARGET = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc/code/addons/ui.txt'
MARKER = '/* ORG-059 shared chats: begin */'
END = '/* ORG-059 shared chats: end */'
ADAPTER = r'''
(function () {
  if (window.__ccChats059) return;
  window.__ccChats059 = true;
  const C = window.CC;
  if (!C?.st || !Array.isArray(C.chats)) return;
  const read = async name => {
    const value = await C.ccDirect().read('boards/cc/' + name, false);
    return typeof value === 'string' ? JSON.parse(value) : value;
  };
  const key = 'omni.chatRefresh059';
  const refresh = CCChats.refresh({
    get() { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch (_) { return {}; } },
    set(_, value) { localStorage.setItem(key,JSON.stringify(value)); },
    ready() { if (!C.st.mcp) throw new Error('Allow Claude Code Remote on this board first.'); },
    meta:() => read('chats-meta.json'),
    fire:(trigger_id,text) => C.st.mcp.callTool('Claude Code Remote','fire_trigger',{trigger_id,text},{cache:false}),
    async reload() { const rows = CCChats.merge(await read('chats.json'),C.st.inbox); C.chats.splice(0,C.chats.length,...rows); C.render(); },
    changed:paint
  });
  function paint() {
    const main = document.getElementById('main');
    if (!main || C.top !== 'command' || !/^work(?:$|-)/.test(C.sub || '')) return;
    let button = main.querySelector('[data-refresh-chats059]');
    if (!button) {
      button = document.createElement('button'); button.className = 'btn';
      button.dataset.refreshChats059 = '1'; main.prepend(button);
      button.addEventListener('click',async () => {
        try {
          if (navigator.locks) await navigator.locks.request('omni-chat-refresh059', () => refresh.start());
          else await refresh.start();
        } catch (e) { C.toast(e.message); }
      });
    }
    const label = refresh.label();
    if (button.textContent !== label) button.textContent = label;
    button.disabled = refresh.disabled();
  }
  let loading = false;
  async function tick() {
    paint();
    if (loading || document.hidden || !C.st.mcp || C.top !== 'command' || !/^(work|personal)/.test(C.sub || '')) return;
    // Protect instructions currently being typed from background redraws.
    if ([...document.querySelectorAll('#main textarea,#main input')].some(n => n.value?.trim())) return;
    loading = true;
    try {
      const queue = await read('inbox.json');
      if (!queue?.docs) throw new Error('Inbox unavailable');
      const rows = CCChats.merge(C.chats,queue);
      const changed = JSON.stringify(rows) !== JSON.stringify(C.chats);
      C.st.inbox = Object.entries(queue.docs).filter(([,d])=>!d._deleted).map(([id,d])=>({id,...d}));
      if (changed) { C.chats.splice(0,C.chats.length,...rows); C.render(); }
    } catch (_) { /* Keep current chats on a read error; never start Claude. */ }
    finally { loading = false; }
  }
  const main = document.getElementById('main');
  if (main) new MutationObserver(paint).observe(main,{childList:true,subtree:true});
  setInterval(tick,15000);
  setInterval(() => { void refresh.poll(); paint(); },30000);
  void tick();
})();
'''

def payload():
    helper = (ROOT / 'lib/queue.js').read_text(encoding='utf-8').split('/* ORG-059: deterministic',1)[1]
    return MARKER + '\n/* ORG-059: deterministic' + helper + '\n' + ADAPTER + '\n' + END

if __name__ == '__main__':
    existing = TARGET.read_text(encoding='utf-8-sig')
    if MARKER in existing:
        before, tail = existing.split(MARKER,1)
        existing = before + tail.split(END,1)[1]
    backup = Path('C:/OmniAgent/gate-backups/org059-ui-before.txt')
    backup.parent.mkdir(parents=True,exist_ok=True)
    if not backup.exists(): shutil.copy2(TARGET,backup)
    TARGET.write_text(existing.rstrip() + '\n\n' + payload() + '\n',encoding='utf-8')
    print('Updated shared ui.txt; original backed up outside Git. No task fired.')
