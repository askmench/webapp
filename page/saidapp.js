  // https://mench.com/@7938657 App Page
  /* An app that has no code of its own (apps/7938657.js on the server): an intent says its words, the form it draws, what it lists, in which columns, and what else it opens. No app is named here.
     Its page is the list. Its form stands in a window, opened from the button of its page, by a link with ?p=<nickname>, or from a task about a home (page/reports.js), which is picked then. It is drawn step by step: a home
     is found by its nickname or its address (page/homepick.js), what is picked from a list by typing, a choice shows its answers side by side, a number is counted up and down, photos are added (page/photos.js), and the
     rest is written in. The list is narrowed by what is typed and by what its lines say, and put in order by a press on a heading; the lists of the other reports are drawn by it as well (sapList) */
  const sapAll = new Map(), sapOf = key => { if (!sapAll.has(key)) sapAll.set(key, { key, space: undefined, given: {}, home: null, to: null, hot: -1, busy: false, data: null, rows: [], more: 0, by: '', down: false, find: '', only: {} }); return sapAll.get(key); };
  const sapAt = el => { const b = el && el.closest ? el.closest('.sap[data-sap]') : null; return b ? sapOf(b.dataset.sap) : null; };      // whose something is: its page may stand behind the window of another
  async function saidApp(key) {
    const s = sapOf(key); document.title = W(key) + ' | ' + SITE.name;
    const r = await get('/api/app/' + key + (repDone() ? '?done=1' : ''));
    if (r && r.signin) return signInFirst(); if (!r || !r.ok) return appHead(key) + empty((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(s, { data: r, rows: r.rows, more: r.more || 0 }); const steps = r.form || [], work = r.pending !== undefined; repNamed(key, r.mayFill);
    if (steps.some(x => r.picks[x.hashtag] === null)) setTimeout(() => { if (sapAt(document.querySelector('#main .sap[data-sap]')) === s && !document.querySelector('dialog[open]')) render(); }, 4000);
    const add = steps.length && r.mayFill ? repNew(key, work ? W(key) : steps[0].title || W(key)) : '';
    return appHead(key, work ? repBar(key, r, add) : add) + '<div class="pf ex sap" data-sap="' + esc(key) + '">' + (r.about ? '<p class="sapabout">' + esc(r.about) + '</p>' : '') + (r.buttons.length ? '<div class="sapbtns">' + r.buttons.map(b => '<a class="btn small line" href="' + esc(b.href) + '">' + (b.cover ? coverIcon(b.cover, 'grid') + ' ' : '') + esc(b.name) + '</a>').join('') + '</div>' : '')
      + (steps.length && !r.mayFill ? '<p class="hint pad">' + (ME ? (r.homes ? Hx('SayNoListingIsOpenToYouForThisYetAskWhoeverRuns5cg2', "No {listing} is open to you for this yet. Ask whoever runs your {space}") : Hx('SayItIsFilledInForASpaceYouBelongToAskWhoeverRu2ih7', "It is filled in for {a space} you belong to. Ask whoever runs one to add you to it in {Spaces}.")) : Hx('SaySignInToFillItIn54s2', "Sign in to fill it in.")) + '</p>' : '')
      + (work ? repList(s) : '<div id="saplist">' + sapList(s) + '</div>') + (r.edits ? '<div class="sapbtns"><a class="btn small line" href="/' + esc(r.by) + '">' + Hx('SayChangeWhatThisPageShows', "Change what this page shows") + '</a></div>' : '') + '</div>';
  }
  /* The form of such an app, in a window over whatever page it is opened from. `home`: the one it is about ({ h, t }), where that is known already */
  async function sapOpen(key, home = null) {
    const s = sapOf(key), [r, is] = await Promise.all([get('/api/app/' + key + '?form=1' + (s.space === undefined ? '' : '&space=' + encodeURIComponent(s.space))).catch(() => null), home ? homeIs(home, true) : null]);
    if (!r || !r.ok || !r.form || !r.mayFill) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(s, { data: { ...(s.data || {}), ...r }, space: r.space, given: {}, to: null, home: is }); if (s.home) s.given[r.homes] = s.home.h;
    const d = dialog(r.name, coverIcon(r.cover, 'plus'), '<div class="ex sap sapwin" data-sap="' + esc(key) + '" tabindex="-1" autofocus>' + sapForm(s, r) + '</div>' + repEnd(Hx('SaySendIt', "Send it"), sapCount(s)), { sapgo: key }); dlgApp(key);
    d.addEventListener('close', () => { for (const x of sapPhotosOf(s)) photosGone(sapPhotos(s, x)); Object.assign(s, { given: {}, home: null, to: null }); }, { once: true });
    if (s.home) sapTo(s); else hpFocus(d);
  }
  document.addEventListener('photoschange', e => { const s = sapAt(e.target); if (s) sapSay(s); });
  const sapText = t => esc(t || '').replace(/\n/g, '<br>');
  const sapDay = d => { if (!/^\d{4}-\d{2}-\d{2}/.test(d || '')) return d || ''; const [y, m, dd] = d.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const sapPicked = (s, tag) => { const all = s.data && s.data.picks[tag]; return all && s.given[tag] ? all.find(x => x.h === s.given[tag]) || null : null; };
  const sapHome = s => { if (s.data.homes) return s.home; for (const x of s.data.form || []) if (x.kind === 'pick') { const p = sapPicked(s, x.hashtag); if (p && (p.day || p.next !== undefined)) return p; } return null; };      // the home that was picked: whose day it is there, and when its next guest checks out
  const sapPhotos = (s, x) => 'sap:' + s.key + ':' + x.hashtag, sapPhotosOf = s => ((s.data && s.data.form) || []).filter(x => x.kind === 'file');
  const sapCount = s => { const c = sapPhotosOf(s).filter(x => photosIn(sapPhotos(s, x)).length).length + Object.values(s.given).reduce((t, v) => t + (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).length : (Array.isArray(v) ? v.length : String(v).trim()) ? 1 : 0), 0); return c ? Hx('SayFilledIn06wj', "{} filled in", n(c)) : ''; };
  function sapForm(s, r) {
    const out = [], field = (x, inside) => '<label class="sapf"><span>' + esc(x.title) + '</span>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + inside + '</label>', given = x => esc(String(s.given[x.hashtag] || ''));
    const where = r.spaces.length + (r.open ? 1 : 0) < 2 ? '' : '<label class="sapf"><span>' + Hx('SayFor', "For") + '</span><select class="field" data-sapspace>' + r.spaces.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + (r.open ? '<option value=""' + (r.space ? '' : ' selected') + '>' + Hx('SayEveryone', "Everyone") + '</option>' : '') + '</select></label>';
    for (const x of r.form) {
      if (x.kind === 'intro') out.push((x.text ? '<div class="sapintro"><p>' + sapText(x.text) + '</p></div>' : '') + where);
      else if (x.hashtag === r.homes) out.push(homeField('sap', { home: s.home, next: true, name: esc(x.title), hint: x.text ? sapText(x.text) : '' }) + '<div id="sapto">' + sapSays(s) + '</div>');
      else if (x.kind === 'pick') { const p = sapPicked(s, x.hashtag); out.push('<div class="sapf" data-sappick="' + esc(x.hashtag) + '"><label for="sapq' + esc(x.hashtag) + '">' + esc(x.title) + '</label>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '')
        + '<div class="excombo sapcombo"' + (p ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="sapq' + esc(x.hashtag) + '" data-sapq type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="' + (r.picks[x.hashtag] === null ? Hx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Hx('SayTypePartOfItsName', "Type part of its name")) + '"><ul class="exlist" role="listbox" hidden></ul></div>'
        + '<p class="exchosen"' + (p ? '' : ' hidden') + '>' + (p ? sapChosen(p) : '') + '</p></div>'); }
      else if (x.kind === 'picks') out.push('<div class="sapf"><span>' + esc(x.title) + '</span>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + sapSome(x.hashtag, r.picks[x.hashtag] || [], s.given[x.hashtag] || []) + '</div>');
      else if (x.options) out.push('<fieldset class="sapf"><legend>' + esc(x.title) + '</legend>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '<div class="sapopts" data-sapopts="' + esc(x.hashtag) + '">' + sapOptions(s, x) + '</div></fieldset>');
      else if (x.kind === 'words') out.push('<div class="saphead"><h3>' + esc(x.title) + '</h3>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '</div>');
      else if (x.kind === 'counts') { out.push('<div class="saphead"><h3>' + esc(x.title) + '</h3>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '</div>'); for (const it of r.picks[x.hashtag] || []) out.push('\u0001' + sapThing(it.t, it.about, (s.given[x.hashtag] || {})[it.h], ' data-sapitem="' + esc(x.hashtag) + '" data-sapthing="' + esc(it.h) + '"', it.cover)); }
      else if (x.kind === 'number') out.push('\u0001' + sapThing(x.title, x.text, s.given[x.hashtag], ' data-sapitem="' + esc(x.hashtag) + '"', x.cover || ''));
      else if (x.kind === 'file') out.push('<div class="sapf"><span>' + esc(x.title) + '</span>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + photoField(sapPhotos(s, x), { label: Hx('SayAddPhotosOrAVideo', "Add photos or a video"), video: true, most: r.files }) + '</div>');
      else out.push(field(x, x.kind === 'text' && !x.time ? '<textarea class="field" data-sapgiven="' + esc(x.hashtag) + '" rows="4">' + given(x) + '</textarea>' : '<input class="field" data-sapgiven="' + esc(x.hashtag) + '" type="' + sapType(x) + '" value="' + given(x) + '">'));
    }
    // the numbers side by side where the page is wide: each run of them in one grid of its own
    let html = '', run = []; const flush = () => { if (run.length) html += '<div class="sapitems">' + run.join('') + '</div>'; run = []; };
    for (const h of out) { if (h[0] === '\u0001') run.push(h.slice(1)); else { flush(); html += h; } } flush();
    return '<div class="sapform" id="sapform">' + html + '</div>';
  }
  // something to be counted: its picture, its name, and how many
  function sapThing(name, about, v, data, cover, does = 'data-sapstep') {
    const step = (sign, way) => '<button type="button" class="btn small line" ' + does + '="' + way + '" aria-label="' + (way > 0 ? Hx('SayOneMore60db', "One more {}", esc(name)) : Hx('SayOneFewer8w0b', "One fewer {}", esc(name))) + '">' + sign + '</button>';
    return '<div class="sapitem' + (Number(v) > 0 ? ' on' : '') + '"' + data + '>' + (cover ? '<span class="sappic">' + coverIcon(cover, 'box') + '</span>' : '') + '<span class="sapname"><b>' + esc(name) + '</b>' + (about ? '<small>' + sapText(about) + '</small>' : '') + '</span><span class="sapstep">' + step('−', -1)
      + '<input class="field" type="text" inputmode="decimal" maxlength="12" value="' + esc(String(v || '')) + '" placeholder="0" aria-label="' + Hx('SayHowMany6war', "How many {}", esc(name)) + '">' + step('+', 1) + '</span></div>';
  }
  // what a day, a time of it, or an hour is written in
  const sapType = x => (x.time ? (x.kind === 'date' ? 'datetime-local' : 'time') : x.kind);
  // several of a list, each ticked, or `one` of a long one: it is narrowed by what is typed, and what is ticked stays in sight
  const sapSomes = new Map();
  function sapSome(tag, rows, on, one) {
    sapSomes.set(tag, { rows, one }); return '<div class="sapsome" data-sapsome="' + esc(tag) + '">' + (rows.length > 8 ? '<div class="excombo">' + icon('search') + '<input class="field" type="search" data-sapsomeq autocomplete="off" placeholder="' + Hx('SayTypePartOfItsName', "Type part of its name") + '" aria-label="' + Hx('SayTypePartOfItsName', "Type part of its name") + '"></div>' : '')
      + (rows.length > 1 && !one ? '<label class="saptick sapevery"><input type="checkbox" data-sapevery><span><b>' + Hx('SayAllOfThese', "All of these") + '</b></span></label>' : '') + '<div class="sapticks">' + sapTicks(tag, on, '') + '</div></div>';
  }
  const sapTicks = (tag, on, typed) => { const words = low(typed).split(/\s+/).filter(Boolean); const { rows, one } = sapSomes.get(tag); return rows.filter(x => on.includes(x.h) || words.every(w => low([x.t, x.nick, x.address, x.parent, x.about].join(' ')).includes(w))).map(x => '<label class="saptick"><input type="' + (one ? 'radio" name="sapone' : 'checkbox') + '" value="' + esc(x.h) + '"' + (on.includes(x.h) ? ' checked' : '') + '><span><b>' + esc(x.t) + '</b>' + (x.address || x.parent || x.about ? '<small>' + esc([x.address, x.parent, x.about].filter(Boolean).join(' · ')) + '</small>' : '') + '</span></label>').join('') || '<p class="dim">' + Hx('SayNothingOnTheListFits', "Nothing on the list fits") + '</p>'; };
  // (ticked or unticked, it is told to whatever drew it: this form, or the walk through a tree)
  const sapTicked = box => { const shown = [...box.querySelectorAll('.sapticks input')], every = box.querySelector('[data-sapevery]'); if (every) { const k = shown.filter(x => x.checked).length; every.checked = !!k && k === shown.length; every.indeterminate = !!k && k < shown.length; } box.dispatchEvent(new CustomEvent('sapsome', { bubbles: true, detail: { tag: box.dataset.sapsome, on: shown.filter(x => x.checked).map(x => x.value) } })); };
  document.addEventListener('input', e => { if (!e.target.matches || !e.target.matches('[data-sapsomeq]')) return; const box = e.target.closest('[data-sapsome]'), at = box.querySelector('.sapticks'); at.innerHTML = sapTicks(box.dataset.sapsome, [...at.querySelectorAll('input:checked')].map(x => x.value), e.target.value); });
  document.addEventListener('change', e => { const box = e.target.closest && e.target.closest('[data-sapsome]'); if (!box || !['checkbox', 'radio'].includes(e.target.type)) return; if (e.target.matches('[data-sapevery]')) for (const x of box.querySelectorAll('.sapticks input')) x.checked = e.target.checked; sapTicked(box); });
  document.addEventListener('sapsome', e => { const s = e.target.closest('#sapform') && sapAt(e.target); if (!s) return; if (e.detail.on.length) s.given[e.detail.tag] = e.detail.on; else delete s.given[e.detail.tag]; sapSay(s); });
  // where what is sent goes, once the home is picked; and the day its next guest checks out, which may still be read
  const sapSays = s => (s.home && s.to ? '<p class="hint">' + (s.to.heads.length ? Hx('SayItGoesToTo065v', "It goes to {}, to {}.", esc(s.to.name), esc(s.to.heads.join(', '))) : Hx('SayItGoesTo16xk', "It goes to {}.", esc(s.to.name))) + '</p>' : '');
  async function sapTo(s) {
    const home = s.home, r = await get('/api/app/' + s.key + '?for=' + encodeURIComponent(home.h)).catch(() => null); if (s.home !== home) return; s.to = (r && r.ok && r.to) || null; const at = $('sapto'); if (at) at.innerHTML = sapSays(s);
    if (home.next === undefined && (s.data.form || []).some(x => x.day)) { await new Promise(ok => setTimeout(ok, 3000)); const n = s.home === home && $('sapform') && await get('/api/homes?next=1&is=' + encodeURIComponent(home.h)).catch(() => null); if (n && n.rows && n.rows[0] && s.home === home) { Object.assign(home, n.rows[0]); sapDays(s); if (home.next === undefined) sapTo(s); } }
  }
  document.addEventListener('homepicked', e => { const s = e.target.dataset.homepick === 'sap' && sapAt(e.target); if (!s) return; Object.assign(s, { home: e.detail, to: null }); const at = $('sapto'); if (at) at.innerHTML = ''; if (s.home) { s.given[s.data.homes] = s.home.h; sapTo(s); } else delete s.given[s.data.homes]; sapDays(s); sapSay(s); });
  // the day a choice of a day stands for, for the home that was picked: the day its next guest checks out (which can be chosen at any time: with none booked, its day comes later), or today
  const sapWhen = (out, home, today) => !out ? sapDay((home && home.day) || today) : !home ? '' : home.next === undefined ? Tx('SayReadingItsReservations2da7', "Reading its {reservations}…") : home.next ? sapDay(home.next) : Tx('SayNoneIsBookedYetItGetsItsDayAsSoonAsOneIs4us6', "None is booked yet. It gets its day as soon as one is");
  function sapOptions(s, x) {
    const home = sapHome(s), many = x.kind === 'several', on = [].concat(s.given[x.hashtag] || []);
    return x.options.map(o => {
      const is = on.includes(o.hashtag), sub = x.day ? sapWhen(o.out, home, s.data.today) : '';
      return '<label class="sapopt' + (is ? ' on' : '') + '"><input type="' + (many ? 'checkbox' : 'radio') + '" name="sap' + esc(x.hashtag) + '" value="' + esc(o.hashtag) + '"' + (is ? ' checked' : '') + '><span><b>' + esc(o.title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + (o.text ? '<small>' + sapText(o.text) + '</small>' : '') + '</span></label>';
    }).join('');
  }
  const sapChosen = p => '<span><b>' + esc(p.t) + '</b>' + (p.address ? '<small>' + esc(p.address) + '</small>' : '') + '</span><button type="button" class="btn small line" data-sapclear>' + Hx('SayChange', "Change") + '</button>';
  // (a short list is shown whole as soon as its field is pressed; of a long one, what is typed is looked for)
  const sapFind = (s, tag, typed) => { const words = low(typed).split(/\s+/).filter(Boolean), all = s.data.picks[tag] || []; return words.length || all.length <= 30 ? (all.filter(x => { const hay = low([x.t, x.h, x.nick, x.title, x.address, x.parent].join(' ')); return words.every(w => hay.includes(w)); })).slice(0, 30) : []; };
  function sapShow(s, box) {
    const q = box.querySelector('[data-sapq]'), list = box.querySelector('.exlist'), found = sapFind(s, box.dataset.sappick, q.value); list.hidden = !q.value.trim() && !(found.length && document.activeElement === q); q.setAttribute('aria-expanded', String(!list.hidden)); s.hot = found.length ? Math.min(Math.max(s.hot, 0), found.length - 1) : -1;
    list.innerHTML = found.length ? found.map((x, i) => '<li role="option" data-sapl="' + esc(x.h) + '"' + (i === s.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(x.t) + '</b>' + (x.address || x.parent ? '<small>' + esc([x.address, x.parent].filter(Boolean).join(' · ')) + '</small>' : '') + '</li>').join('') : '<li class="exnone dim">' + Hx('SayNothingOnTheListFits', "Nothing on the list fits") + '</li>';
  }
  // another space was chosen: what can be picked there is asked for, and the form is drawn again with what was filled in
  async function sapPicks(s) { const r = await get('/api/app/' + s.key + '?form=1&space=' + encodeURIComponent(s.space)).catch(() => null), at = $('sapform'); if (!r || !r.ok || !r.form || !at) return; Object.assign(s.data, r); at.outerHTML = sapForm(s, r); sapSay(s); }
  // the days beside the choices of a day are those of the home that is picked
  function sapDays(s) { for (const x of (s.data.form || []).filter(y => y.day)) { const box = document.querySelector('[data-sapopts="' + CSS.escape(x.hashtag) + '"]'); if (box) box.innerHTML = sapOptions(s, x); } }
  function sapPick(s, box, h) {
    const p = (s.data.picks[box.dataset.sappick] || []).find(x => x.h === h); if (h && !p) return; if (p) s.given[box.dataset.sappick] = h; else delete s.given[box.dataset.sappick];
    const c = box.querySelector('.exchosen'), combo = box.querySelector('.sapcombo'), q = box.querySelector('[data-sapq]'); c.hidden = !p; combo.hidden = !!p; c.innerHTML = p ? sapChosen(p) : ''; if (!p) { q.value = ''; sapShow(s, box); q.focus(); } sapDays(s); sapSay(s);
  }
  const sapSay = (s, text = '') => { const f = document.querySelector('[data-sapgo]'); if (!f || f.dataset.sapgo !== s.key) return; f.querySelector('.repsaid').innerHTML = sapCount(s); sayIn(f, text); };      // how much is filled in, and what is missing
  function sapNumber(s, box, v) {
    const num = Math.max(0, Math.round((Number(String(v).replace(',', '.').replace(/[^0-9.]/g, '')) || 0) * 100) / 100), input = box.querySelector('input'), key = box.dataset.sapitem, thing = box.dataset.sapthing, all = thing ? s.given[key] || (s.given[key] = {}) : s.given, at = thing || key; if (num) all[at] = num; else delete all[at]; if (thing && !Object.keys(all).length) delete s.given[key];
    if (document.activeElement !== input && String(input.value) !== String(num || '')) input.value = num || ''; box.classList.toggle('on', num > 0); sapSay(s);
  }
  async function sapSend(s, form) {
    if (s.busy) return; s.busy = true; const files = sapPhotosOf(s), given = { ...s.given }, end = repBusy(form);
    for (const x of files) { if (photosIn(sapPhotos(s, x)).length < form.querySelectorAll('[data-photos="' + CSS.escape(sapPhotos(s, x)) + '"] .phone').length) end.waits(); await photosThere(sapPhotos(s, x)); given[x.hashtag] = photosIn(sapPhotos(s, x)); }
    const done = await post('/api/app/' + s.key, { space: s.space, given }).catch(() => null); s.busy = false; end();
    if (!done || !done.ok) return sapSay(s, (done && done.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    repSent(form, done.to ? Tx('SaySentTo8q3g', "Sent to {}", done.to.name) : Tx('SaySent', "Sent"), done.hashtag);
  }
  /* ---------- what it lists ----------
     `s.data.columns`: { key, name, how }, and `s.rows`: { hashtag, title, task: whether it is one, href: where else it leads, cells: one for each column }. A cell: { t: words, h: the entity they name, d: a day, w: a moment, n: a number, f: photos, s: how a
     task stands, v: what it is put in order by, x: HTML of its own }. The lists of Log Expense, Inventory and Payroll are drawn by this too */
  const sapPlain = c => !c ? '' : c.f ? c.f.length : c.w ? c.w : c.t !== undefined ? c.t : c.on ? '1' : c.n !== undefined ? c.n : '', sapNarrow = c => ['choice', 'entity', 'by', 'given', 'state', 'linked'].includes(c.how);
  function sapCell(c, r, i) {
    const to = esc(r.href || (r.task ? appOn('tasks', r.hashtag) : '/' + r.hashtag)) + '"' + (r.task && !r.href ? ' data-reptask="' + esc(r.hashtag) : ''); if (!c) return i ? '' : '<a href="' + to + '">' + esc(r.title) + '</a>'; if (c.x !== undefined) return c.x; if (c.s) return repChip(c);
    if (c.f) return '<span data-media="' + esc(JSON.stringify(c.f)) + '"><button type="button" class="btn small line" data-zoom="0" aria-label="' + Hx('SayOpenThePhotos', "Open the photos") + '">' + icon('image') + ' ' + n(c.f.length) + '</button></span>';
    const what = c.w ? '<span class="repwhen">' + esc(tmStamp(c.w)) + '</span>' : c.on ? icon('check') : c.t !== undefined ? esc(c.t) + (c.d ? ' <small>' + esc(sapDay(c.d)) + '</small>' : c.wait ? ' <small>' + Hx('SayNotBookedYet0b7m', "not booked yet") + '</small>' : '') : (c.n !== undefined ? n(c.n) : '') + (c.also ? (c.n !== undefined ? ' ' : '') + '<small>' + Hx('SayWrittenIn7v5l', "{} written in", n(c.also)) + '</small>' : '');
    return i && c.h ? '<a href="/@' + esc(c.h) + '" data-glance="@' + esc(c.h) + '">' + what + '</a>' : i ? '<span' + (c.tip ? ' title="' + esc(c.tip) + '"' : '') + '>' + what + '</span>' : '<a href="' + to + '">' + what + '</a>';
  }
  function sapRows(s) {
    const cols = s.data.columns, words = low(s.find).split(/\s+/).filter(Boolean), at = cols.findIndex(c => c.key === s.by), num = v => /^-?[\d.,]+$/.test(String(v)) ? Number(String(v).replace(/,/g, '')) : NaN;
    const out = s.rows.filter(r => { const hay = low([r.title, ...r.cells.map(c => (c && c.d ? sapDay(c.d) + ' ' : '') + sapPlain(c) + (c && c.tip ? ' ' + c.tip : ''))].join(' ')); return words.every(w => hay.includes(w)) && cols.every((c, i) => !s.only[c.key] || sapPlain(r.cells[i]) === s.only[c.key]); });
    if (at < 0) return out; const v = r => { const c = r.cells[at]; return c && c.v !== undefined ? c.v : c && c.d ? c.d : sapPlain(c); };
    return out.sort((a, b) => { const x = v(a), y = v(b); if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1; const d = !isNaN(num(x)) && !isNaN(num(y)) ? num(x) - num(y) : String(x).localeCompare(String(y)); return s.down ? -d : d; });
  }
  function sapList(s) {
    const cols = s.data.columns || []; if (!cols.length) return ''; if (!s.rows.length) return '<p class="dim sapnone">' + Hx('SayNothingIsListedHereYet7qxh', "Nothing is listed here yet.") + '</p>';
    const narrow = cols.map((c, i) => [c, sapNarrow(c) ? [...new Set(s.rows.map(r => sapPlain(r.cells[i])).filter(Boolean))].sort((a, b) => a.localeCompare(b)) : []]).filter(([, v]) => v.length > 1 && v.length <= 60);
    const many = s.rows.length > 5, find = (many || s.find ? '<input class="field" type="search" data-sapfind value="' + esc(s.find) + '" placeholder="' + Hx('SayFindInTheList', "Find in the list") + '" aria-label="' + Hx('SayFindInTheList', "Find in the list") + '">' : '')
      + narrow.filter(([c]) => many || s.only[c.key]).map(([c, v]) => '<select class="field" data-saponly="' + esc(c.key) + '" aria-label="' + esc(c.name) + '"><option value="">' + esc(c.name) + '</option>' + v.map(x => '<option' + (s.only[c.key] === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>').join('') ;
    ready = (was => () => { if (was) was(); sapSeen(); })(ready); return (find ? '<div class="sapfind">' + find + '</div>' : '') + '<div id="saptable">' + sapTable(s) + '</div>';
  }
  function sapTable(s) {
    const cols = s.data.columns, rows = sapRows(s), numeric = c => c.how === 'sum' || c.how === 'number' || c.how === 'money';
    return (!rows.length ? '<p class="dim sapnone">' + Hx('SayNothingFits4li8', "Nothing fits.") + '</p>' : '<div class="saptw"><table class="ivtab saptab"><thead><tr>' + cols.map(c => '<th scope="col"' + (numeric(c) ? ' class="num"' : '') + (s.by === c.key ? ' aria-sort="' + (s.down ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-sapsort="' + esc(c.key) + '">' + esc(c.name) + (s.by === c.key ? (s.down ? ' ↓' : ' ↑') : '') + '</button></th>').join('') + '</tr></thead><tbody>'
      + rows.map(r => '<tr>' + cols.map((c, i) => '<td' + (numeric(c) ? ' class="num"' : '') + ' data-how="' + esc(c.how) + '" data-name="' + esc(c.name) + '">' + sapCell(r.cells[i], r, i) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>') + (s.more ? '<p class="sapnone"><button type="button" class="btn small line" data-sapmore>' + esc(W('SeeMore')) + '</button></p>' : '');
  }
  // a table that is wider than its page stands as lines, one thing after the other, as it does on a phone; and as a table again once there is room for one
  function sapFit(t) { const w = t.clientWidth; if (!w || Number(t.dataset.at) === w) return; t.dataset.at = w; t.classList.remove('stack'); t.classList.toggle('stack', t.scrollWidth > w + 1); }
  const sapRoom = 'ResizeObserver' in window ? new ResizeObserver(all => all.forEach(x => sapFit(x.target))) : null, sapSeen = () => document.querySelectorAll('.saptw').forEach(t => { sapFit(t); if (sapRoom) sapRoom.observe(t); });
  const sapDraw = s => { const t = $('saptable'); if (t) { t.innerHTML = sapTable(s); sapSeen(); } };
  document.addEventListener('input', e => {
    const s = sapAt(e.target); if (!s) return; const t = e.target, item = t.closest('[data-sapitem]');
    if (t.matches('[data-sapq]')) { s.hot = 0; sapShow(s, t.closest('[data-sappick]')); } else if (item) sapNumber(s, item, t.value); else if (t.dataset.sapgiven) { s.given[t.dataset.sapgiven] = t.value; sapSay(s); } else if (t.matches('[data-sapfind]')) { s.find = t.value; sapDraw(s); }
  });
  document.addEventListener('focusin', e => { const s = e.target.matches && e.target.matches('[data-sapq]') && sapAt(e.target); if (s) sapShow(s, e.target.closest('[data-sappick]')); });
  document.addEventListener('focusout', e => { const box = e.target.matches && e.target.matches('[data-sapq]') && e.target.closest('.sapcombo'); if (box) setTimeout(() => { if (!box.contains(document.activeElement)) { box.querySelector('.exlist').hidden = true; e.target.setAttribute('aria-expanded', 'false'); } }, 250); });
  document.addEventListener('keydown', e => {
    const s = e.target.matches && e.target.matches('[data-sapq]') && sapAt(e.target); if (!s) return; const box = e.target.closest('[data-sappick]'), found = sapFind(s, box.dataset.sappick, e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (found.length) { s.hot = (s.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; sapShow(s, box); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[s.hot]) sapPick(s, box, found[s.hot].h); } else if (e.key === 'Escape') { box.querySelector('.exlist').hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return; if (!e.target.closest('.sapcombo')) document.querySelectorAll('.sapcombo .exlist').forEach(x => { x.hidden = true; }); const s = sapAt(e.target); if (!s) return; const at = sel => e.target.closest(sel), pick = at('[data-sapl]'), step = at('[data-sapstep]'), sort = at('[data-sapsort]'), more = at('[data-sapmore]');
    if (pick) { e.preventDefault(); return sapPick(s, pick.closest('[data-sappick]'), pick.dataset.sapl); } if (at('[data-sapclear]')) return sapPick(s, at('[data-sappick]'), '');
    if (step) { const box = step.closest('[data-sapitem]'); return sapNumber(s, box, (Number(String(box.querySelector('input').value).replace(',', '.')) || 0) + Number(step.dataset.sapstep)); }
    if (sort) { const k = sort.dataset.sapsort; if (s.by !== k) { s.by = k; s.down = false; } else if (!s.down) s.down = true; else s.by = ''; return sapDraw(s); }      // up, then down, then as they came
    if (more) { more.disabled = true; const r = await get('/api/app/' + s.key + '?before=' + s.more + (repDone() ? '&done=1' : '')).catch(() => null); if (r && r.ok) { s.rows = [...s.rows, ...r.rows]; s.more = r.more || 0; sapDraw(s); } return; }
  });
  document.addEventListener('change', e => {
    const s = sapAt(e.target); if (!s) return; const t = e.target, opts = t.closest('[data-sapopts]');
    if (opts) { const x = s.data.form.find(y => y.hashtag === opts.dataset.sapopts), on = [...opts.querySelectorAll('input:checked')].map(i => i.value); if (on.length) s.given[x.hashtag] = x.kind === 'several' ? on : on[0]; else delete s.given[x.hashtag]; const at = t.value; opts.innerHTML = sapOptions(s, x); const now = [...opts.querySelectorAll('input')].find(i => i.value === at); if (now) now.focus({ preventScroll: true }); sapSay(s); }
    else if (t.matches('[data-sapspace]')) { s.space = t.value; for (const x of s.data.form) if (x.kind === 'pick') delete s.given[x.hashtag]; sapPicks(s); } else if (t.dataset.saponly) { if (t.value) s.only[t.dataset.saponly] = t.value; else delete s.only[t.dataset.saponly]; sapDraw(s); }
  });
  document.addEventListener('submit', e => { const key = e.target.dataset && e.target.dataset.sapgo; if (key) { e.preventDefault(); sapSend(sapOf(key), e.target); } });
