  /* ---------- a value changed where it stands (the app Editor, born @IdeaEditor) ----------
     In the words of an intent, a line that gives a field its value says it as a person does (page/fieldvalues.js). Whoever may change the intent presses the value, and what changes it opens there:

       a day                       the calendar of Tasks. A day is written as it is pressed; where an hour may follow it, Save writes both
       a choice, yes or no         a menu of what it can be, written as one is pressed
       a setting that is on        turned off in its place, and on again where it was, for as long as the page stands
       anything else               a box in the place of the value: Save or Enter

     A field the intent does not have yet is added there too: Add a field, under its words on its page, opens a menu of those it could have (feAdds). The one that is picked stands under the words as the
     others do, with nothing in it, and opens as they do. What is given in it is written on a line of its own; left with nothing it goes again.

     Escape leaves everything as it was. A press elsewhere closes the calendar, and writes what was chosen in it, as in Tasks; a box that is typed in stays. Only that line of the intent is written anew
     (apps/4592.js on the server), and the words are drawn again from what the server says of them. */
  const fe = { pop: null, lists: new Map() };                // pop: the calendar or the menu that is open, { b, el, day }; lists: what each choice can be, once it was asked for
  const feBox = () => document.querySelector('form.fve'), feKind = b => b.dataset.kind.split(' ');
  const feBlank = b => b.dataset.adds !== undefined, feDrop = b => { const row = feBlank(b) && b.closest('.fvl'), from = row && row.closest('.text').querySelector('[data-fvadd]'); if (row) { row.remove(); if (from) from.focus({ preventScroll: true }); } return !!row; };      // a line that is only being added; and gone again, with nothing in it
  function feShut(back, sends) { const p = fe.pop; if (!p) return; fe.pop = null; p.el.remove(); if (!p.b.isConnected || (!sends && feDrop(p.b))) return; p.b.setAttribute('aria-expanded', 'false'); if (back) p.b.focus({ preventScroll: true }); }
  const feFind = (box, field, nth) => box && [...box.querySelectorAll('[data-fv]')].find(x => low(x.dataset.fv) === low(field) && x.dataset.nth === String(nth));
  /* One change, sent. does: { value }, { gone: true }, { to } or { on }; of a line that is being added, what it is given. The answer says how the intent stands now, for its reader, and its words are drawn from it; in the window of a task (data-fvin)
     the task is read again. first: what is kept of the answer before anything is drawn. Gives { ok, error, b }: b is the button of the same line, as it is drawn now */
  async function feSend(b, does, first) {
    const of = bodyAt(b), over = of ? null : b.closest('.fvin'), { fv: field, nth, was } = b.dataset; if ((!of && !over) || b.classList.contains('busy')) return { ok: false };
    b.classList.add('busy'); const r = (await post('/api/intents/field', { intent: of ? of.p.hashtag : over.dataset.fvin, ...(feBlank(b) ? { field: does.to || field, adds: true, value: does.value } : { field, nth: Number(nth), was, ...does }) }).catch(() => null)) || { ok: false, error: Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; b.classList.remove('busy');
    if (r.ok && first) first(r); if (of && r.now) Object.assign(of.p, r.now); if (!r.now) return { ...r, b };
    if (over) { const box = b.closest('dialog'), last = b.closest('.tmeta') ? '.tmeta' : '.tdescsec'; feShut(); if (feBox()) feUntype(feBox()); await late('taskAfter'); return { ...r, b: feFind((box && box.querySelector(last)) || box, does.to || field, nth) || b }; }
    const now = feFind(bodyAgain(b), does.to || field, nth) || b; setTimeout(sync); return { ...r, b: now };      // (the rest of the page, its lists among it, follows at once)
  }
  // ...by one press: what went wrong is said at the foot of the page, and the keyboard stays with the line
  async function fePress(b, does, first) { const r = await feSend(b, does, first); if (!r.ok && r.error) toast(r.error); if (!r.ok && feDrop(b)) return r; if (r.b && r.b.isConnected) r.b.focus({ preventScroll: true }); return r; }
  async function feGone(b, says) { if (await sure(Tx('SayRemoveFromThisIntent0alj', "Remove @{} from this {intent}?", b.dataset.fv), Tx('SayRemove', "Remove"), Tx('SayItSaysTheRestOfTheIntentStaysAsItIs8aqe', "It says {}. The rest of the {intent} stays as it is.", says || b.dataset.was))) { const r = await fePress(b, { gone: true }); if (r.ok) toast(Tx('SayWasRemoved6co8', "@{} was removed", b.dataset.fv)); } }
  /* What opens beside the value: a calendar or a menu */
  function fePlace() { const p = fe.pop; if (!p) return; if (!p.b.isConnected) return feShut();
    const r = p.b.getBoundingClientRect(), w = p.el.offsetWidth, h = p.el.offsetHeight; p.el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    p.el.style.top = Math.max(8, r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : Math.min(r.bottom + 6, innerHeight - h - 8)) + 'px'; }
  function fePop(b, cls, role, label, more = {}) {
    const el = document.createElement('div'); el.className = cls; el.setAttribute('role', role); el.setAttribute('aria-label', label); (b.closest('dialog') || document.body).appendChild(el);
    b.setAttribute('aria-expanded', 'true'); el.addEventListener('click', e => e.stopPropagation()); return (fe.pop = { b, el, ...more });
  }
  /* A day, and the hour where it may have one */
  function feDay(b, kind, hour) {
    const was = b.dataset.was, w = whenOf(was), at = w ? w.at : new Date(), timed = kind === 'time' || !!hour;
    const two = n => String(n).padStart(2, '0'), p = fePop(b, 'tpop p-due', 'dialog', '@' + b.dataset.fv, { day: w ? dayOf(at) : '', y: at.getFullYear(), m: at.getMonth(), time: timed && w && w.hour ? two(at.getHours()) + ':' + two(at.getMinutes()) : '' });
    const now = () => p.day && p.time ? (w && w.exact ? new Date(p.day + 'T' + p.time).toISOString() : p.day + ' ' + p.time) : p.day; p.first = now(); p.now = now;      // (an exact moment goes on being one)
    p.el.innerHTML = '<div data-fegrid></div>' + (timed ? '<label class="tcalt"><span>' + Hx('SayTime', "Time") + '</span><input class="field" type="time" data-fehour value="' + esc(p.time) + '"></label>' : '') + '<p class="err" role="alert" hidden></p><div class="tcalb">'
      + (was ? '<button type="button" class="btn line small" data-fegone>' + Hx('SayRemove', "Remove") + '</button>' : '') + '<button type="button" class="btn line small" data-fetoday>' + Hx('SayToday', "Today") + '</button>' + (timed ? '<button type="button" class="btn small" data-tcaldone>' + Hx('SaySave', "Save") + '</button>' : '') + '</div>';
    const draw = () => { p.el.querySelector('[data-fegrid]').innerHTML = calMonth({ y: p.y, m: p.m, sel: p.day }); fePlace(); }, say = text => { const e = p.el.querySelector('.err'); e.textContent = text || ''; e.hidden = !text; fePlace(); };
    p.save = async () => {                                   // what was chosen, written: the calendar stays open where that is not taken
      if (now() === p.first && w) return feShut(true); if (!p.day || (kind === 'time' && !p.time)) return say(SET_KINDS[kind].bad());
      say(''); const r = await feSend(b, { value: now() }); if (!r.ok && !r.now) return say(r.error); if (fe.pop === p) feShut(); if (!r.ok) toast(r.error); if (r.b && r.b.isConnected) r.b.focus({ preventScroll: true }); };
    const pick = day => { p.day = day; p.y = Number(day.slice(0, 4)); p.m = Number(day.slice(5, 7)) - 1; draw(); if (!timed) p.save(); };
    p.el.addEventListener('click', e => {
      const arrow = e.target.closest('[data-tcal]'), day = calPress(e, p), again = to => { const on = p.el.querySelector(to); if (on) on.focus(); };
      if (day === 'month') { draw(); again('[data-tcal="' + arrow.dataset.tcal + '"]'); }
      else if (day) { pick(day); again('[data-tday="' + day + '"]'); }
      else if (e.target.closest('[data-fetoday]')) pick(dayOf(new Date()));
      else if (e.target.closest('[data-tcaldone]')) p.save();
      else if (e.target.closest('[data-fegone]')) { feShut(); feGone(b, w ? whenSays(w) : was); }
    });
    p.el.addEventListener('input', e => { if (e.target.matches('[data-fehour]')) p.time = e.target.value.slice(0, 5); });
    p.el.addEventListener('keydown', e => {                  // the arrows go from day to day, and Enter in the hour saves
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], on = e.target.closest('[data-tday]');
      if (e.key === 'Enter' && e.target.matches('[data-fehour]')) { e.preventDefault(); return p.save(); } if (!step || !on) return; e.preventDefault();
      const [y, m, d] = on.dataset.tday.split('-').map(Number), to = new Date(y, m - 1, d + step), key = dayOf(to); if (!p.el.querySelector('[data-tday="' + key + '"]:not(.off)')) { p.y = to.getFullYear(); p.m = to.getMonth(); draw(); } p.el.querySelector('[data-tday="' + key + '"]').focus();
    });
    draw(); const first = p.el.querySelector('[data-tfocus]') || p.el.querySelector('[aria-current="date"]') || p.el.querySelector('[data-tday]'); first.focus({ preventScroll: true });
  }
  /* A choice: what it can be, the one it is now marked. list: [{ key, name, cover, about }]; does: what is done with the one that is pressed */
  function feMenu(b, label, list, now, does) {
    const p = fePop(b, 'ddmenu fvm', 'menu', label);
    p.el.innerHTML = list.map(o => '<button type="button" role="menuitemradio" aria-checked="' + (low(o.key) === low(now)) + '" data-fepick="' + esc(o.key) + '"' + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + (o.cover ? coverIcon(o.cover, 'circle') : '') + '<span>' + esc(o.name) + '</span>' + (low(o.key) === low(now) ? icon('check') : '') + '</button>').join('');
    p.el.addEventListener('click', e => { const o = e.target.closest('[data-fepick]'); if (!o) return; feShut(true, true); if (low(o.dataset.fepick) !== low(now)) does(o.dataset.fepick); });
    p.el.addEventListener('keydown', e => { const all = [...p.el.querySelectorAll('button')], at = all.indexOf(document.activeElement); if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus(); });
    fePlace(); const on = p.el.querySelector('[aria-checked="true"]') || p.el.querySelector('button'); if (on) { on.focus({ preventScroll: true }); on.scrollIntoView({ block: 'nearest' }); }
  }
  async function feChoice(b, setting) {
    if (!fe.lists.has(low(setting))) { b.classList.add('busy'); const r = await ask('/api/intents/choices?of=' + encodeURIComponent(setting)); b.classList.remove('busy'); if (!r || !r.ok) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); fe.lists.set(low(setting), r); if (fe.pop || !b.isConnected) return; }
    const r = fe.lists.get(low(setting)); feMenu(b, r.name, r.options.map(o => ({ key: o.handle, name: o.name + (o.says ? ' (' + o.says + ')' : ''), cover: o.cover })), b.dataset.fv, to => fePress(b, { to }));
  }
  // A setting, off or on. Off, its line is out of the intent and stays here in its place, so that it can be put back where it stood (turned, page/fieldvalues.js)
  function feTurn(b) {
    const field = low(b.dataset.fv), row = Number(b.dataset.row), of = bodyAt(b), tag = low(of ? of.p.hashtag : b.closest('.fvin').dataset.fvin), all = turned.get(tag) || [], rest = all.filter(x => low(x.field) !== field), over = rest.filter(x => x.row < row).length;
    const was = feKind(b)[0] === 'off' && all.find(x => !rest.includes(x)), keep = r => { turned.page = location.pathname; turned.set(tag, (was ? rest : [...rest, { field: b.dataset.fv, row, at: r.at + over }]).sort((x, y) => x.row - y.row)); };
    return fePress(b, was ? { on: was.at - over } : { gone: true }, keep);
  }
  /* Anything that is typed: a box where the value stands */
  function feType(b, kind) {
    const k = SET_KINDS[kind] || SET_KINDS.text, row = b.closest('.fvl'), f = document.createElement('form'); f.className = 'fve'; f.noValidate = true;
    f.innerHTML = '<input class="field" type="' + k.type + '"' + (k.mode ? ' inputmode="' + k.mode + '"' : '') + ' value="' + esc(b.dataset.was) + '" maxlength="' + longest('CharactersInAValue') + '" autocomplete="off" aria-label="@' + esc(b.dataset.fv) + '"><span class="fveb"><button class="btn small">' + Hx('SaySave', "Save") + '</button><button type="button" class="btn small line" data-fex>' + Hx('SayCancel', "Cancel") + '</button>'
      + (b.dataset.was ? '<button type="button" class="btn small line" data-fegone>' + Hx('SayRemove', "Remove") + '</button>' : '') + '</span><p class="err" role="alert" hidden></p>';
    f.fvOf = b; row.classList.add('typing'); row.appendChild(f); const i = f.querySelector('input'); i.focus({ preventScroll: true }); i.select(); f.scrollIntoView({ block: 'nearest' });
  }
  const feUntype = (f, back) => { const row = f.closest('.fvl'), b = f.fvOf; f.remove(); if (b && feDrop(b)) return; if (row) row.classList.remove('typing'); if (back && b && b.isConnected) b.focus({ preventScroll: true }); };
  async function feTyped(f) {                                // Gives whether it is written
    const b = f.fvOf, i = f.querySelector('input'), kind = feKind(b)[0], k = SET_KINDS[kind] || SET_KINDS.text, v = i.value.replace(/\s+/g, ' ').trim(), say = text => { const e = f.querySelector('.err'); e.textContent = text || ''; e.hidden = !text; if (text) i.focus(); };
    if (v === b.dataset.was) { feUntype(f, true); return true; } if (!v) { feGone(b); return false; } if (kind !== 'text' && !k.ok(v)) { say(k.bad()); return false; }
    f.classList.add('busy'); const r = await feSend(b, { value: k.put ? k.put(v) : v }); f.classList.remove('busy');
    if (!r.ok && !r.now) { say(r.error); return false; } if (!r.ok) toast(r.error); if (r.b && r.b.isConnected) r.b.focus({ preventScroll: true }); return r.ok;
  }
  // A value pressed. A box that is open elsewhere is written first, or closed where nothing in it was changed: nothing typed is lost to it
  async function feOpen(b) {
    if (fe.pop) { const same = fe.pop.b === b; feShut(same); if (same) return; }
    const typed = feBox(), of = bodyAt(b), { fv, nth } = b.dataset;
    if (typed) { if (!(await feTyped(typed))) return; if (!b.isConnected) b = [...document.querySelectorAll('.pbody, .fvin')].map(x => (!of || (bodies.get(x.dataset.body) || {}).p === of.p) && feFind(x, fv, nth)).find(Boolean); if (!b) return; }
    const [kind, more] = feKind(b);
    if (kind === 'on' || kind === 'off') return feTurn(b); if (kind === 'one') return feChoice(b, more); if (kind === 'date' || kind === 'time') return feDay(b, kind, more);
    if (kind === 'boolean') return feMenu(b, '@' + b.dataset.fv, menuChoices('YesOrNo').map(e => ({ key: e.key, name: e.name })), b.dataset.was, value => fePress(b, { value }));
    feType(b, kind);
  }
  // Add a field: what is open elsewhere is written or closed first. b: the button under the words
  async function feAdds(b) {
    if (fe.pop) { const same = fe.pop.b === b; feShut(same); if (same) return; }
    const typed = feBox(); if (typed && !(await feTyped(typed))) return;
    b.classList.add('busy'); const r = await ask('/api/intents/lacks?of=' + encodeURIComponent(b.dataset.fvadd)); b.classList.remove('busy'); if (!b.isConnected || fe.pop) return;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    feMenu(b, b.textContent.trim(), r.fields.map(f => ({ key: f.handle, name: f.name, cover: f.cover, about: f.about })), '', key => {
      const f = r.fields.find(x => x.handle === key), [kind] = f.kind.split(' '), line = document.createElement('div'); line.className = 'fvl';
      line.innerHTML = refsIn('@' + esc(f.handle), null) + ' <button type="button" class="fv of" data-fv="' + esc(f.handle) + '" data-nth="0" data-was="" data-adds data-kind="' + esc(f.kind) + '" aria-expanded="false"><span>' + esc(kind === 'date' || kind === 'time' ? SET_KINDS.date.bad() : f.name) + '</span>' + icon('chevron-down') + '</button>';
      b.closest('.text').querySelector('.pbody').appendChild(line); const at = line.querySelector('[data-fv]'); if (kind === 'on') fePress(at, {}); else feOpen(at);
    });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fvadd]'); if (b) { e.preventDefault(); e.stopPropagation(); feAdds(b); } });
  document.addEventListener('click', e => {
    const at = e.target.closest && e.target.closest('[data-fv], form.fve'); if (!at) return; e.stopPropagation();      // (a press here is not a press on the intent around it)
    if (at.matches('[data-fv]')) { e.preventDefault(); return feOpen(at); }
    if (e.target.closest('[data-fex]')) feUntype(at, true); else if (e.target.closest('[data-fegone]')) { const b = at.fvOf; feUntype(at); feGone(b); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('form.fve'); if (f) { e.preventDefault(); e.stopPropagation(); feTyped(f); } }, true);
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const f = e.target.closest && e.target.closest('form.fve'); if (!fe.pop && !f) return; e.preventDefault(); e.stopPropagation(); if (fe.pop) feShut(true); else feUntype(f, true); }, true);
  // a press elsewhere: what was chosen in the calendar is written, and a menu closes
  document.addEventListener('pointerdown', e => { const p = fe.pop; if (!p || p.el.contains(e.target) || p.b.contains(e.target) || !e.target.closest || e.target.closest('dialog.sheet')) return; if (p.save && p.day && p.now() !== p.first) p.save(); else feShut(); }, true);
  addEventListener('resize', fePlace); document.addEventListener('scroll', fePlace, { capture: true, passive: true });
  holds.push(() => !!fe.pop || !!feBox()); leaving.push(() => { feShut(); if (turned.page !== location.pathname) turned.clear(); }); backs.push(() => feShut());
