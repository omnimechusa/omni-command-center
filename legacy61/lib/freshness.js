(function (root) {
  'use strict';
  const hour = 3600000;
  const formatDate = new Intl.DateTimeFormat('en-US', {
    timeZone:'America/Los_Angeles', month:'short', day:'numeric', hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
  const dayFormat = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
  const day = value => {
    const parts = Object.fromEntries(dayFormat.formatToParts(value).map(p => [p.type,p.value]));
    return parts.year + '-' + parts.month + '-' + parts.day;
  };
  const timestamp = value => {
    const text = String(value || '').trim();
    return Date.parse(/^\d\d\d\d-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(text) ? text + 'Z' : text);
  };
  function ageText(ms) {
    const minutes = Math.max(0, Math.floor(ms / 60000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return minutes + 'm ago';
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? hours + 'h ' + minutes % 60 + 'm ago' : Math.floor(hours / 24) + 'd ' + hours % 24 + 'h ago';
  }
  function describe(value, now = Date.now(), thresholdHours = 6) {
    const time = timestamp(value);
    if (!Number.isFinite(time) || time > now + 300000) return {state:'unavailable', text:'source unavailable', time:''};
    const age = now - time;
    const stale = age >= thresholdHours * hour;
    return {state:stale ? 'stale' : 'fresh', text:formatDate.format(time) + ' · ' + ageText(age) + (stale ? ' · stale' : ''),
      time:new Date(time).toISOString()};
  }
  function chat(meta, now = Date.now()) {
    return describe(meta?.updated || meta?.updatedAt, now);
  }
  function docs(value) { return value?.docs ? Object.entries(value.docs).filter(([, row]) => row && !row._deleted) : null; }
  function valueFor(label, sources, now = Date.now()) {
    const key = String(label || '').trim().replace(/\s+/g,' ').toLowerCase();
    if (/^(?:open|active|total|claude) chats?$|^chats?(?: open| active)?$/.test(key)) {
      const count = sources.chat?.chats;
      return Number.isInteger(count) && count >= 0 ? {value:count, stamp:sources.chat.updated || sources.chat.updatedAt, maxHours:6} : null;
    }
    if (/^(?:emails?|mail)(?: received)? (?:today(?: \(so far\))?|yesterday)$/.test(key)) {
      const date = key.endsWith('yesterday') ? day(new Date(now - 24*hour)) : day(new Date(now));
      const stats = sources.mail?.docs?.days;
      const count = stats?.days?.[date];
      return typeof count === 'number' && count >= 0 ? {value:count, stamp:stats.at || sources.mail.updatedAt, maxHours:4} : null;
    }
    if (/^(?:incidents|claude incidents)(?: awaiting (?:you|tom)| needs? (?:you|tom))$/.test(key)) {
      const rows = docs(sources.incidents);
      if (!rows || !sources.decisions) return null;
      return {value:rows.filter(([id, row]) => row.status === 'needs-tom' && !sources.decisions.docs?.[row.id || id]?.choice).length,
        stamp:sources.incidents.updatedAt,maxHours:6};
    }
    return null;
  }
  root.CCFreshness = {describe,chat,valueFor};
})(globalThis);
