/* Operations feed selection and adapters for the shared board components. */
'use strict';
(() => {
  const ui = window.CCUI;
  const text = node => node?.textContent.trim() || '';
  const datePart = value => String(value || '').slice(0, 10);
  const shift = (day, amount) => {
    const date = new Date(day + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
  };
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const inRange = (day, start, end) => datePattern.test(day) && day >= start && day <= end;
  const dayLabel = day => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric'
  });
  const section = (title, body) => '<section><h2>' + esc(title) + '</h2>' + body + '</section>';
  const list = items => items.length ? '<ul>' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>' : '';
  const detail = (label, body, open = false, attributes = '') =>
    '<details' + (open ? ' open' : '') + attributes + '><summary>' + esc(label) + '</summary>' + body + '</details>';
  const stat = (value, label, tone) => ui.StatTile(value, label, tone);
  const normalizeNumber = value => String(value || '').replace(/[\s#-]/g, '').toLowerCase();
  const normalizeName = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const titleOf = visit => CCRestore27.visitLabel(visit) || visit.property || 'Scheduled visit';
  const materialButton = area => '<button class="btn" data-x="go" data-tab="' + area +
    '" data-s="materials">Open Materials</button>';
  const matchingMaterial = (row, visit) => {
    const jobNumber = normalizeNumber(row.jobNumber || row.job_number || String(row.job || '').match(/^(?:SA[- ]?)?\d{4,9}\b/i)?.[0]);
    const visitNumber = normalizeNumber(visit.job_number);
    if (jobNumber && visitNumber) return jobNumber === visitNumber;
    return normalizeName(row.jobName || row.job) === normalizeName(titleOf(visit));
  };
  const weekStart = day => shift(day, -new Date(day + 'T12:00:00Z').getUTCDay());
  const summaryRows = model => {
    const rows = [];
    for (const group of model?.sections || []) {
      if (!/^(?:SITE READINESS|EQUIPMENT AND MATERIAL NEEDS|ORDERS AND REQUESTS)$/i.test(group.name)) continue;
      for (const [first, ...cells] of group.rows || []) {
        const bits = cells.map(wCellTxt).filter(Boolean);
        if (!first || !bits.length) continue;
        const status = cells.flatMap(cell => cell.chips || []).map(chip => chip.t).join(' ');
        if (/\b(?:delivered|received|completed|cancelled|not needed)\b/i.test(status)
          && !/\b(?:not received|not delivered)\b/i.test(status)) continue;
        if (/ORDERS AND REQUESTS/i.test(group.name) &&
          !/\b(?:not ordered|needs? order|to order|request pending|waiting on|not received)\b/i.test(bits.join(' '))) continue;
        rows.push({title: first.title || first.text, bits});
      }
    }
    return rows;
  };
  const currentNotes = (model, start, end) => {
    const match = model?.date?.match(/Week of\s+([a-z]+\s+\d{1,2}).*?\b(\d{4})\b/i);
    if (!match) return null;
    const timestamp = new Date(match[1] + ', ' + match[2]);
    if (!Number.isFinite(timestamp.getTime())) return null;
    const date = timestamp.getFullYear() + '-' + String(timestamp.getMonth() + 1).padStart(2, '0') + '-' +
      String(timestamp.getDate()).padStart(2, '0');
    return inRange(date, start, end) ? model : null;
  };

  function visitCard(visit) {
    const open = visitCard21(visit);
    if (!open) return '';
    const hold = visit.hold_reason || visit.delay_reason;
    const crew = (visit.people || []).map(person => person.name).filter(Boolean);
    return ui.ItemCard({
      title: titleOf(visit),
      job: visit.job_number ? '#' + visit.job_number : '',
      status: visit.status || 'Scheduled',
      description: [...new Set(String(visit.description || 'Scope awaiting confirmation').split(/\r?\n+/).map(line=>line.trim()).filter(Boolean))].join(' ').replace(/^(.{12,}?[.!?])\s+(.{3,}?)\s+\1\s+\2$/i,'$1 $2').replace(/^(.{12,}?)\s+\1(?=[.\s]|$)/i,'$1').replace(/^(.{12,}?\.)\s+(.+?)\s+\1$/i,'$1 $2'),
      tone: visit.on_hold || visit.delayed ? 'amber' : undefined,
      body: list([
        esc(dayLabel(datePart(visit.scheduled_local)) + ' · ' + visitWhen21(visit.scheduled_local)),
        crew.length && '<b>Crew</b> ' + esc(crew.join(', ')),
        hold && '<b>Readiness</b> ' + esc(hold)
      ].filter(Boolean)),
      actions: '<button class="btn" data-x="visit27" data-id="' + esc(visit.id) + '">Open visit</button>'
    });
  }

  function startupCard(visit, outstanding, lead, area) {
    const scope = outstanding.map(row => '<b>' + esc(row.item || row.poDescription || 'Material request') +
      '</b>' + (row.neededBy ? ' · Needed ' + esc(row.neededBy) : ''));
    return ui.ItemCard({
      title: titleOf(visit),
      job: visit.job_number ? '#' + visit.job_number : '',
      description: 'New site startup · Everything ordered?',
      tone: outstanding.length || !lead ? 'amber' : undefined,
      body: scope.length ? list(scope) :
        '<p>' + (lead ? 'No open requests without a PO match this job.' : 'Ordering status is unavailable.') + '</p>',
      actions: materialButton(area)
    });
  }

  function holidayMarkouts(feed) {
    const entries = [...(feed.markouts || []), ...(feed.nextMarkouts || []),
      ...[...(feed.visits || []), ...(feed.nextVisits || [])].filter(visit =>
        /holiday|markout|timeoff/i.test(visit.event_type || '') &&
        /holiday/i.test([visit.event_type, visit.markout_type, visit.title].join(' ')))];
    const seen = new Set();
    return entries.filter(entry => {
      if (entry.event_type && !/holiday/i.test([entry.event_type, entry.markout_type, entry.title].join(' '))) return false;
      const key = [entry.date || entry.scheduled_local, entry.title || entry.job_name].join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  const calendars=new Map();
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-week-step]');
    if(!button)return;
    const box=button.closest('[data-week-family]'),family=box.dataset.weekFamily;
    const offset=button.dataset.weekStep==='home'?0:Number(box.dataset.offset)+Number(button.dataset.weekStep);
    if(offset< -2||offset>4)return;
    box.outerHTML=calendars.get(family)(offset);
    const next=document.querySelector('[data-week-family="'+family+'"]');
    (next.querySelector('[data-week-step="'+button.dataset.weekStep+'"]:enabled')||next.querySelector('[data-week-step="home"]')).focus({preventScroll:true});
  });
  function calendar(feed, family, today, start, end, rolled) {
    const draw=offset=>{
      const day=shift(weekStart(today),offset*7);
      const controls='<div class="weekNav"><button type="button" class="btn" data-week-step="-1" aria-label="Previous week" '+(offset===-2?'disabled':'')+'>←</button><button type="button" class="btn" data-week-step="home">This week</button><button type="button" class="btn" data-week-step="1" aria-label="Next week" '+(offset===4?'disabled':'')+'>→</button></div>';
      return '<section data-week-family="'+family+'" data-offset="'+offset+'">'+controls+weekOnly(feed,family,today,day,shift(day,6),offset)+'</section>';
    };
    calendars.set(family,draw);
    const prior=document.querySelector('[data-week-family="'+family+'"]');
    return CCDayCalendar31({...feed,visits:[...(feed.visits||[]),...(feed.nextVisits||[])]},family)+
      (holidayMarkouts(feed).filter(m=>datePart(m.date||m.scheduled_local)===today).map(m=>'<p><b>Today</b> · '+esc(m.title||m.job_name||'Holiday')+'</p>').join(''))+
      draw(prior?Number(prior.dataset.offset):rolled?1:0);
  }
  function dispatchNotice(feed,now=new Date()){
    // Daily PC triggers 05:00–19:00 plus the five-minute tick through 19:05.
    // A fresh pull suppresses subsequent ticks for one hour.
    const zone='America/Los_Angeles',updated=new Date(feed.source_updated_at);
    const clock=d=>{
      const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(d);
      const {year,month,day,hour,minute}=Object.fromEntries(parts.map(p=>[p.type,+p.value]));
      return Date.UTC(year,month-1,day)/60000+hour*60+minute;
    };
    const weeks=Object.values(feed.weeks||{});
    const failed='<p role="alert">Dispatch update unavailable. Showing the last saved schedule.</p>';
    if(feed.calendarFailed===true||weeks.length!==7||weeks.some(w=>!Array.isArray(w))||!Number.isFinite(+updated))return failed;
    const current=clock(now),last=clock(updated),midnight=last-last%1440;
    const nextTick=5*Math.ceil((last-midnight+60+(updated.getSeconds()?1:0))/5);
    const due=midnight+(nextTick>19*60+5?1440+5*60:Math.max(5*60,nextTick));
    if(current>=due)return failed;
    const minute=current%1440;
    return minute<5*60||minute>=19*60+5?'<p>Last updated '+updated.toLocaleTimeString('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'})+'</p>':'';
  }
  function weekOnly(feed,family,today,start,end,offset) {
    const weekVisits=feed.weeks?.[start]??(!feed.weeks&&[0,1].includes(offset)?[...(feed.visits||[]),...(feed.nextVisits||[])].filter(v=>inRange(datePart(v.scheduled_local),start,end)):null);
    if(!weekVisits)return '<p>'+start+' – '+end+' · Dispatch unavailable. Last good dates retained.</p>';
    const extras=(feed.nonBillable?.[family]||[]).filter(v=>inRange(datePart(v.start),start,end));
    const markouts = holidayMarkouts(feed);
    const dateKey = markout => datePart(markout.date || markout.scheduled_local);
    const holidayOn = day => markouts.filter(markout => day >= dateKey(markout) &&
      day <= (datePart(markout.end_date) || dateKey(markout)));
    const doc = new DOMParser().parseFromString(weekMatrix21({
      ...feed, week_start: start, week_end: end, visits: weekVisits, extras
    }, family), 'text/html');
    const heading = doc.querySelector('h2');
    if(heading&&offset!==0)heading.textContent="Dispatch";
    if (heading && offset===1) heading.textContent = 'Next week’s dispatch';
    const sourceLine = doc.querySelector('p.s');
    if (sourceLine) sourceLine.textContent = start + ' – ' + end;
    const headers = [...doc.querySelectorAll('thead th')].slice(1);
    headers.forEach((header, index) => {
      const holidays = holidayOn(shift(start, index));
      for (const holiday of holidays) {
        const label = doc.createElement('span');
        label.className = 'pill';
        label.textContent = holiday.title || holiday.job_name || 'Holiday';
        header.append(doc.createElement('br'), label);
      }
    });
    const warning=dispatchNotice(feed);
    for(const row of doc.querySelectorAll('tbody tr'))[...row.cells].slice(1).forEach((cell,i)=>{cell.dataset.day39=headers[i]?.textContent||'';});
    const closures=markouts.filter(m=>inRange(dateKey(m),start,end)).map(m=>new Date(dateKey(m)+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'numeric',day:'numeric'}));
    return warning+(closures.length?'<p class="tag39 hot">Holiday markouts: '+esc([...new Set(closures)].join(' and '))+'</p>':'')+      doc.body.innerHTML;
  }

  let savedDispatch;
  async function dispatchFeed(){
    const epoch=CCProfiles.epoch;
    try{
      const feed=await opsRead21('dispatch/week.json');
      CCProfiles.stable(epoch);
      if(!feed?.weeks||Object.keys(feed.weeks).length!==7)throw Error('Incomplete dispatch schedule');
      savedDispatch={epoch,feed};return feed;
    }catch(error){
      if(savedDispatch?.epoch===epoch&&CCProfiles.epoch===epoch)return {...savedDispatch.feed,calendarFailed:true};
      throw Error('Dispatch unavailable. The schedule could not be verified.');
    }
  }
  async function dispatch(family) {
    const area = family.toLowerCase();
    const [feed, lead, meeting] = await Promise.all([
      dispatchFeed(),
      L.lead().catch(() => null),
      area === 'construction' ? wrapModel().catch(() => null) : null
    ]);
    const today = todayYMD();
    const first = weekStart(today);
    const last = shift(first, 6);
    const next = shift(first, 7);
    const nextEnd = shift(first, 13);
    const rolled = today >= shift(first, 5);
    const visitDay = visit => datePart(visit.scheduled_local);
    const visits = [...(feed.visits || []), ...(feed.nextVisits || [])]
      .filter(visit => CCOperations21.inFamily(visit.department, family))
      .sort((a, b) => a.scheduled_local.localeCompare(b.scheduled_local));
    const current = visits.filter(visit => inRange(visitDay(visit), first, last));
    const jobKeys = visit => [
      visit.project_id && 'project:' + visit.project_id,
      visit.job_id && 'job:' + visit.job_id,
      visit.job_number && 'number:' + normalizeNumber(visit.job_number),
      !visit.project_id && !visit.job_id && !visit.job_number && 'name:' + normalizeName(titleOf(visit))
    ].filter(Boolean);
    const alreadyScheduled = new Set(current.flatMap(jobKeys));
    const active = visit => !/^\s*(?:completed|complete|closed|cancelled|canceled|resolved)\s*$/i.test(visit.status || '');
    const coming = visits.filter(visit => inRange(visitDay(visit), next, nextEnd) &&
      active(visit) && !jobKeys(visit).some(key => alreadyScheduled.has(key))).filter(visit => {
      const keys = jobKeys(visit);
      const repeated = keys.some(key => alreadyScheduled.has(key));
      keys.forEach(key => alreadyScheduled.add(key));
      return !repeated;
    });
    const readyWindow = rolled ? nextEnd : last;
    const materials = lead ? leadTimes.rowsFrom(lead, area).filter(row => !CCRestore27.leadClosed(row)) : [];
    const due = materials.filter(row => inRange(datePart(row.neededBy), first, readyWindow));
    const notes = currentNotes(meeting, first, last);
    const needs = [
      ...summaryRows(notes).map(row => ui.ItemCard({title: row.title, body: list(row.bits.map(esc)), tone: 'amber'})),
      ...due.map(row => ui.ItemCard({
        title: row.job || 'Material request',
        description: row.item || row.poDescription || '',
        tone: 'amber',
        body: list([esc('Needed ' + row.neededBy), esc(row.status || 'Open')]),
        actions: materialButton(area)
      })),
      ...visits.filter(visit => inRange(visitDay(visit), today, readyWindow) &&
        active(visit) && (visit.on_hold || visit.delayed)).map(visitCard)
    ];
    if (area === 'construction') {
      for (const visit of coming) {
        const outstanding = materials.filter(row => !row.po && !row.poRefs?.length && matchingMaterial(row, visit));
        needs.push(startupCard(visit, outstanding, lead, area));
      }
    }
    return calendar(feed, family, today, rolled ? next : first, rolled ? nextEnd : last, rolled) +
      section('Needed this week',
        (area === 'construction' && !notes ? '<p>Weekly construction meeting notes are unavailable for this week.</p>' : '') +
        (!lead ? '<p>Current material orders are unavailable.</p>' : '') +
        (needs.length ? ui.Grid(needs.join('')) : '<p>No dated material needs or readiness issues in this period.</p>')) +
      section('Coming up', coming.length ? ui.Grid(coming.map(visitCard).join('')) : '<p>No new jobs start next week.</p>');
  }
  V.construction_week = () => dispatch('Construction');
  V.service_dispatch = () => dispatch('Service');

  function daily(days, renderCards) {
    const label = rows => rows.length === 1 ? '1 check-in' : rows.length + ' check-ins';
    if (!days.size) return '<p>No check-ins in the last seven days.</p>';
    const ordered = [...days].sort(([a], [b]) => b.localeCompare(a)).map(([date, rows]) => ({
      date, label: dayLabel(date) + ' · ' + label(rows), body: ui.Grid(renderCards(rows))
    }));
    const doc = new DOMParser().parseFromString(ui.DayAccordion(ordered, todayYMD()), 'text/html');
    for (const day of doc.body.children) day.setAttribute('name', 'checkin-day38');
    return doc.body.innerHTML;
  }
  const constructionCheckins = V.construction_checkins;
  V.construction_checkins = async () => {
    const [legacy, messages] = await Promise.all([constructionCheckins(), L.checkins().catch(() => [])]);
    const seen = new Set(), days = new Map();
    const today = todayYMD(), first = shift(today, -6);
    for (const message of [...messages].sort((a, b) => String(b.receivedDateTime).localeCompare(String(a.receivedDateTime)))) {
      if (seen.has(message.subject)) continue;
      seen.add(message.subject);
      const reports = parseCheckins(message);
      for (const row of reports) {
        const timestamp = new Date(row.date || reports.date || message.receivedDateTime);
        const day = Number.isFinite(timestamp.getTime()) ?
          (datePattern.test(row.date || '') ? row.date : ymd(timestamp)) : datePart(message.receivedDateTime);
        if (!inRange(day, first, today)) continue;
        if (!days.has(day)) days.set(day, []);
        days.get(day).push(row);
      }
    }
    const doc = new DOMParser().parseFromString(legacy, 'text/html');
    const saved = doc.querySelector('[data-list18="saved-daily18"]');
    saved?.remove();
    const history = detail('Check-in history by job', doc.body.innerHTML);
    const count = [...days.values()].reduce((sum, rows) => sum + rows.length, 0);
    return ui.Stats(stat(count, 'Check-ins in 7 days')) + section('Daily check-ins', daily(days, rows =>
      rows.sort((a, b) => Number(Boolean(b.flags.length)) - Number(Boolean(a.flags.length))).map(row =>
        ui.ItemCard({
          title: row.title,
          description: row.by,
          tone: row.flags.length ? 'amber' : undefined,
          body: row.flags.length ? list(row.flags.map(flag => '<b>' + esc(flag.label) + '</b> ' + esc(flag.detail))) :
            '<span class="pill g">No issues</span>'
        })).join(''))) +
      (saved ? detail('Saved daily check-ins', [...saved.children].filter(node => node.tagName !== 'SUMMARY').map(node => node.outerHTML).join('')) : '') +
      (doc.body.textContent.trim() ? history : '');
  };

  function cardData(card, title, description, omit = []) {
    const nodes = [...card.children];
    const actions = nodes.filter(node => node.matches('.acts,button, a.btn'));
    const content = nodes.filter(node => ![...actions, title, description, ...omit].includes(node));
    return {
      title: text(title), description: text(description),
      tone: card.matches('.bad,.flag,.warn,[data-tone35="amber"]') ? 'amber' : undefined,
      body: content.map(node => node.outerHTML).join(''),
      actions: actions.map(node => node.outerHTML).join('')
    };
  }

  function materialsFrames(root) {
    for (const button of root.querySelectorAll('[data-x="leadEdit27"][data-action="asked"]')) button.remove();
    for (const button of root.querySelectorAll('[data-x="leadEdit27"][data-action="cancelled"]')) {
      const label = button.dataset.bulk ? 'Bulk not needed' : 'Not needed';
      if (button.textContent !== label) button.textContent = label;
    }
    for (const row of root.querySelectorAll('tr[data-lead-row27]:not([data-material-frame38])')) {
      row.dataset.materialFrame38 = '';
      row.closest('table')?.classList.add('table38');
      const cell = row.cells[row.cells.length - 1];
      const notes = [...cell.querySelectorAll(':scope > p:not([role])')];
      if (!notes.length) continue;
      const extra = row.ownerDocument.createElement('tr');
      extra.dataset.materialDetails38 = '';
      extra.hidden = true;
      const contents = extra.insertCell();
      contents.colSpan = row.cells.length;
      contents.append(...notes);
      const button = row.ownerDocument.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = 'Notes (' + notes.length + ')';
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        extra.hidden = !extra.hidden;
        button.setAttribute('aria-expanded', String(!extra.hidden));
      });
      cell.prepend(button);
      row.after(extra);
    }
  }

  const previousLeadEdit = X.leadEdit27;
  X.leadEdit27 = data => {
    previousLeadEdit(data);
    if (data.action !== 'cancelled') return;
    const editor = document.querySelector('#lead-editor27');
    const heading = editor?.previousElementSibling;
    if (heading) heading.textContent = 'Not needed';
    const button = editor?.querySelector('button');
    if (button) button.textContent = 'Confirm not needed';
  };

  function warrantyFrames(root) {
    for (const card of root.querySelectorAll('article[data-callback27]:not([data-warranty-frame38])')) {
      const visits = [...card.children].find(node => /^What happened on each visit/i.test(text(node.querySelector(':scope > summary'))));
      const data = cardData(card, card.querySelector(':scope > h3'), card.querySelector(':scope > p'), [visits]);
      const numbered = data.title.match(/^(#\S+)\s+(.+)$/);
      if (numbered) [, data.job, data.title] = numbered;
      if (visits) {
        const notes = [...visits.querySelectorAll(':scope > p')].map(note => note.innerHTML);
        data.body = '<h4>' + esc(text(visits.querySelector('summary'))) + '</h4>' + list(notes) +
          detail('See more', data.body);
      }
      card.insertAdjacentHTML('beforebegin', ui.ItemCard(data));
      const replacement = card.previousElementSibling;
      replacement.dataset.warrantyFrame38 = '';
      replacement.dataset.callback27 = card.dataset.callback27;
      card.remove();
    }
  }

  function todoFrames(root) {
    const comparison = root.querySelector('[data-list18="wrap-kpi18"]');
    if (comparison) {
      let schedule='';
      const tiles = [...comparison.querySelectorAll('.kpi')].map(node => {
        const label=text(node.querySelector('.l')),parts=label.match(/^((?:On the board|Schedule))\s+[\u00b7]\s+(.+)$/i);
        if(parts)schedule='<p class="schedule43">'+esc(parts[2])+'</p>';
        return stat(text(node.querySelector('.v')),parts?parts[1]:label);
      });
      if (tiles.length) root.insertAdjacentHTML('afterbegin', '<div data-week-comparison38 aria-label="This week vs last">' +
        ui.Stats(tiles.join('')) + schedule + '</div>');
      comparison.remove();
    }
    const cards = [...root.querySelectorAll('.card[data-ops-todo-area24]')];
    for (const card of cards) {
      const title = card.querySelector(':scope > .t');
      const lane = card.querySelector(':scope > .s');
      if (!title) continue;
      const data = cardData(card, title, lane);
      data.description = text(lane).split(' · item #')[0];
      card.insertAdjacentHTML('beforebegin', ui.ItemCard(data));
      const replacement = card.previousElementSibling;
      replacement.dataset.opsTodoArea24 = card.dataset.opsTodoArea24;
      replacement.dataset.opsTodoId24 = card.dataset.opsTodoId24;
      card.remove();
    }
    for (const done of root.querySelectorAll('details')) {
      const heading = done.querySelector(':scope > summary');
      if (!/^Done · /i.test(text(heading))) continue;
      const content = [...done.childNodes].filter(node => node.nodeType === 3 && node.textContent.trim());
      if (!content.length) continue;
      const items = content.flatMap(node => node.textContent.trim().split(/\n+|(?:\s+·\s+)|(?:\s+;\s+)/)).filter(Boolean);
      content.forEach(node => node.remove());
      done.insertAdjacentHTML('beforeend', ui.ItemCard({title: 'Completed items', body: list(items.map(esc))}));
    }
  }

  function kpiFrames(root) {
    for (const group of root.querySelectorAll('.kpi-group21')) {
      const heading = group.querySelector('h2,summary');
      if (/^commercial construction$/i.test(text(heading)) && !group.querySelector('.job-list18 .card')) group.remove();
    }
    for (const grid of root.querySelectorAll('.job-list18')) {
      const cards = [];
      for (const card of grid.querySelectorAll(':scope > .card')) {
        const header = card.querySelector(':scope > .row');
        const status = header?.querySelector('.pill');
        const crew = [...card.querySelectorAll(':scope > .s')].find(node => text(node.querySelector('b')) === 'Crew');
        if (crew) {
          const members = text(crew).replace(/^Crew\s+/, '').split(/\s*[,;]\s*/).filter(Boolean);
          if (members.length > 1) {
            const perLine = Math.ceil(members.length / 3);
            const lines = [];
            for (let index = 0; index < members.length; index += perLine) lines.push(members.slice(index, index + perLine).join(', '));
            crew.innerHTML = '<b>Crew</b> ' + lines.map(esc).join('<br>');
          }
        }
        const data = cardData(card, header, null);
        data.title = text(header?.querySelector('.t'));
        const numbered = data.title.match(/^(#\S+)\s+·\s+(.+)$/);
        if (numbered) [, data.job, data.title] = numbered;
        data.status = text(status);
        cards.push(ui.ItemCard(data));
      }
      if (cards.length) {
        grid.insertAdjacentHTML('beforebegin', ui.Grid(cards.join('')));
        grid.remove();
      }
    }
  }

  function serviceDailyFrames(root) {
    const grid = root.querySelector('.service-daily-grid37');
    if (!grid) return;
    const days = new Map();
    for (const card of grid.querySelectorAll(':scope > .card')) {
      const date = [...card.querySelectorAll(':scope > .s')].find(node => text(node.querySelector('b')) === 'Day');
      const day = text(date).replace(/^Day\s+/, '');
      if (!datePattern.test(day)) continue;
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(ui.ItemCard(cardData(card, card.querySelector(':scope > h3'), null, [date])));
    }
    if (days.size) {
      grid.insertAdjacentHTML('beforebegin', daily(days, rows => rows.join('')));
      grid.remove();
    }
  }

  const observed = new WeakSet();
  ui.opsFrames = root => {
    if (!['construction', 'service'].includes(cur.tab)) return;
    switch (sub()) {
      case 'materials':
        materialsFrames(root);
        if (!observed.has(root)) {
          observed.add(root);
          new MutationObserver(() => {
            if (['construction', 'service'].includes(cur.tab) && sub() === 'materials') materialsFrames(root);
          }).observe(root, {subtree: true, childList: true});
        }
        break;
      case 'warranty':
      case 'callbacks': warrantyFrames(root); break;
      case 'todo': if (cur.tab === 'construction') todoFrames(root); break;
      case 'kpis': if (cur.tab === 'construction') kpiFrames(root); break;
      case 'checkins': if (cur.tab === 'service') serviceDailyFrames(root); break;
    }
  };
})();
