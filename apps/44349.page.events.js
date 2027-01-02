  /* Calendar: one event of a connected calendar, in a window (apps/44349.events.js). It shows what the calendar holds; whoever connected
     it adds an event, changes it and removes it from here. It asks what its form on Mench asks (asForm, page/asks.js). */
  const evt = { r: null, had: {}, edit: false, said: '' };      // had: the event as the window first showed it, so that only what is changed is sent
  const evDay = d => new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const evClock = t => { const h12 = !cal.set || cal.set.hour12, [h, m] = t.split(':').map(Number); return h12 ? ((h % 12) || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? ' am' : ' pm') : pad(h) + ':' + pad(m); };
  const evWhen = r => { const a = r.start, b = r.end || a, t = a.slice(11), u = b.slice(11), one = a.slice(0, 10) === b.slice(0, 10); return evDay(a) + (t ? ', ' + evClock(t) : '') + (one ? (u && u !== t ? ' – ' + evClock(u) : '') : ' – ' + evDay(b) + (u ? ', ' + evClock(u) : '')); };
  const evLink = u => /^https:\/\//.test(u || '') ? u : '';
  const evTime = (q, id, v) => '<label class="fl" for="' + id + 'd"' + q.must + '><span>' + esc(q.t) + '</span><span class="evpair"><input class="field" type="date" id="' + id + 'd" value="' + esc(v.slice(0, 10)) + '"><input class="field" type="time" id="' + id + 't" aria-label="' + esc(q.t) + '" value="' + esc(v.slice(11, 16) || (id === 'evs' ? '09:00' : '10:00')) + '"></span></label>';
  function evDraw() {
    const r = evt.r, edit = evt.edit, isNew = !r.hashtag, row = (ic, html) => html ? '<p class="evrow"><span class="evic">' + icon(ic) + '</span><span>' + html + '</span></p>' : '', foot = (a, b) => '<p class="err" role="alert">' + esc(evt.said) + '</p><div class="dlgbtns">' + a + b + '</div>';
    const body = !edit ? row('clock', '<b>' + esc(evWhen(r)) + '</b>') + row('location-dot', esc(r.place)) + row('users', esc(r.guests)) + row('user', r.organizer ? Hx('SayMadeBy1vsd', "Made by {}", esc(r.organizer)) : '') + row('video', evLink(r.video) ? '<a class="u" href="' + esc(r.video) + '" target="_blank" rel="noopener">' + Hx('SayJoinTheVideoCall', "Join the video call") + '</a>' : '')
        + (r.words ? '<div class="evwords">' + esc(r.words).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => '<a class="u" href="' + u + '" target="_blank" rel="noopener">' + u + '</a>') + '</div>' : '') + '<p class="dim small">' + esc(r.calendar) + (evLink(r.link) ? ' · <a class="u" href="' + esc(r.link) + '" target="_blank" rel="noopener">' + Hx('SayOpenInGoogleCalendar9nfr', "Open in {Google Calendar}") + '</a>' : '') + '</p>'
        + (r.edit && r.guests ? '<label class="evall"><input type="checkbox" id="evtell"> ' + Hx('SayGoogleEmailsTheGuestsIfYouRemoveIt', "{Google} emails the {guests} if you remove it") + '</label>' : '')
        + (r.edit ? foot('<button type="button" class="btn line" data-evdo="remove">' + Hx('SayRemove', "Remove") + '</button>', '<button type="button" class="btn" data-evdo="edit">' + Hx('SayEdit', "Edit") + '</button>') : '')
      : asForm('Calendar', {
          title: q => flq(q, 'evtitle', '<input class="field" id="evtitle" maxlength="' + longest('CharactersInAValue') + '" value="' + esc(r.title || '') + '">'),
          calendar: q => (isNew && r.calendars.length > 1 ? flq(q, 'evcal', '<select class="field" id="evcal">' + r.calendars.map((c, i) => '<option value="' + i + '">' + esc(c.name) + '</option>').join('') + '</select>') : ''),
          'start end': (a, b) => '<label class="evall"><input type="checkbox" id="evall"' + (r.start.length < 11 ? ' checked' : '') + '> ' + Hx('SayAllDay', "All day") + '</label>'
            + '<div class="evtimes' + (r.start.length < 11 ? ' whole' : '') + '">' + evTime(a || b, 'evs', r.start) + evTime(b || a, 'eve', r.end || r.start) + '</div>'
            + '<p class="dim small">' + Hx('SayByTheClockOfTheCalendar9d1i', "By the clock of the calendar, {}.", esc(r.zone || (r.calendars && r.calendars[0].zone) || '')) + (r.series ? ' ' + Hx('SayItIsOneDayOfAnEventThatRepeatsOnlyThisDayCha463y', "It is one day of an event that repeats: only this day changes.") : '') + '</p>',
          place: q => flq(q, 'evplace', '<input class="field" id="evplace" maxlength="' + longest('CharactersInAValue') + '" value="' + esc(r.place || '') + '">'),
          guests: q => flq(q, 'evguests', '<input class="field" id="evguests" maxlength="' + longest('CharactersInAValue') + '" value="' + esc(r.guests || '') + '">') + '<label class="evall"><input type="checkbox" id="evtell"> ' + Hx('SayGoogleEmailsTheGuestsAboutIt', "{Google} emails the {guests} about it") + '</label>',
          words: q => flq(q, 'evwords', '<textarea class="field" id="evwords" rows="4" maxlength="' + longest('CharactersInAMessage') + '">' + esc(r.words || '') + '</textarea>') })
        + foot(isNew ? '' : '<button type="button" class="btn line" data-evdo="back">' + Hx('SayBack', "Back") + '</button>', '<button type="button" class="btn" data-evdo="save">' + Hx('SaySave', "Save") + '</button>');
    const d = dialog(isNew ? Tx('SayNewEvent', "New event") : r.title, icon('calendar'), pfX() + body, {}); d.classList.add('evdlg'); return d;
  }
  async function calEventOpen(tag, day) {
    const r = await get('/api/calendar/event' + (tag ? '?event=' + encodeURIComponent(tag) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const hour = pad(Math.min(22, new Date().getHours() + 1)); Object.assign(evt, { r: tag ? r : { ...r, start: day + ' ' + hour + ':00', end: day + ' ' + pad(Number(hour) + 1) + ':00' }, edit: !tag, said: '' }); evt.had = { ...evt.r };
    evDraw().addEventListener('close', () => $('dlg').classList.remove('evdlg'), { once: true });
  }
  calEventOpen = windowOnce(calEventOpen);
  // What is done to an event shows with the press: one that is removed is gone, and one that is changed has its new title (its new hours and a new event come as the calendar is read again). Google answers behind it, and where it says no the
  // window is there again, with what was typed
  const evEach = (tag, does) => { if (tag) for (const a of document.querySelectorAll('#main [data-calev="' + CSS.escape(tag) + '"]')) does(a); };
  const evCalled = (was, now) => a => { const its = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); while (its.nextNode()) if (its.currentNode.data === was) its.currentNode.data = now; };
  function evTold(sent, typed) {
    const { r, had } = evt, tag = r.hashtag, title = typed ? (typed.title || '').trim() || had.title : null, d = $('dlg'); d.dataset.dirty = ''; d.close();
    return atOnce({ on: 'event/' + (tag || 'new ' + Date.now()), again: false, quiet: true, to: '/api/calendar/event', body: sent, show: on => evEach(tag, typed ? (on ? evCalled(had.title, title) : evCalled(title, had.title)) : a => { a.hidden = on; }),
      yes: () => { toast(typed ? Tx('SaySavedInGoogleCalendar8f1o', "Saved in {Google Calendar}") : Tx('SayRemovedFromGoogleCalendar0pyh', "Removed from {Google Calendar}")); render(); },
      no: no => { const says = (no && no.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); if ($('dlg').open) return false; Object.assign(evt, { r, had, edit: !!typed, said: says }); evDraw().addEventListener('close', () => $('dlg').classList.remove('evdlg'), { once: true }); return true; } });
  }
  const evTyped = () => { const when = $('evall'), whole = when && when.checked, at = id => $(id + 'd').value + (whole ? '' : ' ' + $(id + 't').value), c = evt.r.calendars && evt.r.calendars[$('evcal') ? Number($('evcal').value) : 0];
    return { ...(c ? { connection: c.connection, calendar: c.id } : {}), title: typedIn('evtitle'), start: when ? at('evs') : evt.r.start, end: when ? at('eve') : evt.r.end || evt.r.start, place: typedIn('evplace'), words: typedIn('evwords'), guests: typedIn('evguests') }; };
  const evNew = (g, tell) => { const w = evt.had, out = { event: evt.r.hashtag, tell, ...g }; if (!evt.r.hashtag) return out;
    for (const k of ['title', 'place', 'words', 'guests']) if (g[k] === (w[k] || '')) delete out[k]; if (g.start === w.start && g.end === (w.end || w.start)) { delete out.start; delete out.end; } return out; };
  const evAt = id => Date.parse($(id + 'd').value + 'T' + ($(id + 't').value || '00:00') + 'Z');
  document.addEventListener('focusin', e => { if (e.target.closest('.evtimes')) e.target.closest('.evtimes').dataset.start = evAt('evs'); });
  document.addEventListener('change', e => {
    if (e.target.id === 'evall') document.querySelector('.evtimes').classList.toggle('whole', e.target.checked);
    if (e.target.id !== 'evsd' && e.target.id !== 'evst') return;      // the end moves with the start, by as much
    const box = e.target.closest('.evtimes'), start = evAt('evs'), end = evAt('eve') + start - Number(box.dataset.start); if (isNaN(end)) return;
    box.dataset.start = start; const t = new Date(end).toISOString(); $('eved').value = t.slice(0, 10); $('evet').value = t.slice(11, 16); });
  document.addEventListener('click', async e => {
    const a = e.target.closest('[data-calev]'), t = e.target.closest('[data-caltask]'), plus = e.target.closest('[data-calnew]'), b = e.target.closest('[data-evdo]');
    if (t && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); return late('taskOver', t.dataset.caltask); }
    if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); return calEventOpen(a.dataset.calev); }
    if (plus) return calEventOpen('', plus.dataset.calnew);
    if (!b || !evt.r) return; const does = b.dataset.evdo, tell = !!($('evtell') && $('evtell').checked);
    if (does === 'edit' || does === 'back') { evt.edit = does === 'edit'; evt.said = ''; evt.r = { ...evt.had }; return void evDraw(); }
    if (does === 'remove' && !(await sure(Tx('SayRemove7w77', "Remove “{}”?", evt.r.title), Tx('SayRemove', "Remove"), evt.r.series ? Tx('SayThisDayOfItIsTakenOutOfGoogleCalendarTooTheO980n', "This day of it is taken out of {Google Calendar} too. The other days stay.") : Tx('SayItIsTakenOutOfGoogleCalendarToo7pir', "It is taken out of {Google Calendar} too.")))) return;
    const f = b.closest('form'), left = does === 'save' ? formLeft(f) : ''; if (left) return sayIn(f, left);
    const typed = does === 'save' ? evTyped() : null, sent = typed ? evNew(typed, tell) : { do: 'remove', event: evt.r.hashtag, tell }; if (typed) Object.assign(evt.r, typed);
    return void evTold(sent, typed); }, true);
