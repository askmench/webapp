  /* An app that has no code of its own (saidapp.js on the server): an intent says its words, the form it draws, what it lists, in which columns, and what else it opens. No app is named here.
     The form is drawn step by step: what is picked from a list is found by typing, a choice shows its answers side by side, a number is counted up and down, and the rest is written in. What was filled in is
     kept while the page is open, whatever is read again behind it. The list is narrowed by what is typed and by what its lines say, and put in order by a press on a heading */
  const sapAll = new Map(), sapOf = key => { if (!sapAll.has(key)) sapAll.set(key, { key, space: undefined, given: {}, hot: -1, busy: false, data: null, rows: [], more: 0, by: '', down: false, find: '', only: {} }); return sapAll.get(key); };
  const sapNow = () => { const b = document.querySelector('.sap[data-sap]'); return b ? sapOf(b.dataset.sap) : null; };
  async function saidApp(key) {
    const s = sapOf(key); document.title = W(key) + ' | ' + SITE.name;
    const r = await get('/api/app/' + key + (s.space === undefined ? '' : '?space=' + encodeURIComponent(s.space)));
    if (r && r.signin) return signInFirst(); if (!r || !r.ok) return appHead(key) + empty((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(s, { data: r, space: r.space, rows: r.rows, more: r.more || 0 }); const steps = r.form || [], picks = steps.filter(x => x.kind === 'pick'), wait = picks.some(x => r.picks[x.hashtag] === null) || (steps.some(x => x.day) && r.checkouts === false);
    for (const x of picks) if (r.picks[x.hashtag] && !sapPicked(s, x.hashtag)) delete s.given[x.hashtag];      // what was picked is on the list no more
    if (wait) setTimeout(() => { if (sapNow() === s && !s.busy) render(); }, 4000);
    return appHead(key) + '<div class="pf ex sap" data-sap="' + esc(key) + '">' + (r.about ? '<p class="sapabout">' + esc(r.about) + '</p>' : '') + (r.buttons.length ? '<div class="sapbtns">' + r.buttons.map(b => '<a class="btn small line" href="' + esc(b.href) + '">' + (b.cover ? coverIcon(b.cover, 'grid') + ' ' : '') + esc(b.name) + '</a>').join('') + '</div>' : '')
      + (!steps.length ? '' : r.mayFill ? sapForm(s, r) : '<div class="sapform">' + (steps[0].text ? '<div class="sapintro"><p>' + sapText(steps[0].text) + '</p></div>' : '') + '<p class="dim">' + (ME ? Hx('SayItIsFilledInForASpaceYouBelongToWhoseConnect9ul0', "It is filled in for {a space} you belong to whose {connections} bring its {listings} in. Ask whoever runs this {space} to add you to it in {Spaces}.") : Hx('SaySignInToFillItIn54s2', "Sign in to fill it in.")) + '</p></div>')
      + '<div id="saplist">' + sapList(s) + '</div>' + (r.edits ? '<div class="sapbtns"><a class="btn small line" href="/' + esc(r.by) + '">' + Hx('SayChangeWhatThisPageShows', "Change what this page shows") + '</a></div>' : '') + '</div>';
  }
  const sapText = t => esc(t || '').replace(/\n/g, '<br>');
  const sapDay = d => { if (!/^\d{4}-\d{2}-\d{2}/.test(d || '')) return d || ''; const [y, m, dd] = d.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const sapPicked = (s, tag) => { const all = s.data && s.data.picks[tag]; return all && s.given[tag] ? all.find(x => x.h === s.given[tag]) || null : null; };
  const sapHome = s => { for (const x of s.data.form || []) if (x.kind === 'pick') { const p = sapPicked(s, x.hashtag); if (p && (p.day || p.next !== undefined)) return p; } return null; };      // the home that was picked: whose day it is there, and when its next guest checks out
  const sapCount = s => { const c = Object.values(s.given).filter(v => (Array.isArray(v) ? v.length : String(v).trim())).length; return c ? Hx('SayFilledIn06wj', "{} filled in", n(c)) : ''; };
  function sapForm(s, r) {
    const out = [], field = (x, inside) => '<label class="sapf"><span>' + esc(x.title) + '</span>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + inside + '</label>', given = x => esc(String(s.given[x.hashtag] || ''));
    const where = r.spaces.length + (r.open ? 1 : 0) < 2 ? '' : '<label class="sapf"><span>' + Hx('SayFor', "For") + '</span><select class="field" data-sapspace>' + r.spaces.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + (r.open ? '<option value=""' + (r.space ? '' : ' selected') + '>' + Hx('SayEveryone', "Everyone") + '</option>' : '') + '</select></label>';
    for (const x of r.form) {
      if (x.kind === 'intro') out.push((x.text || low(x.title) !== low(W(s.key)) ? '<div class="sapintro">' + (x.title && low(x.title) !== low(W(s.key)) ? '<h2>' + esc(x.title) + '</h2>' : '') + (x.text ? '<p>' + sapText(x.text) + '</p>' : '') + '</div>' : '') + where);
      else if (x.kind === 'pick') { const p = sapPicked(s, x.hashtag); out.push('<div class="sapf" data-sappick="' + esc(x.hashtag) + '"><label for="sapq' + esc(x.hashtag) + '">' + esc(x.title) + '</label>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '')
        + '<div class="excombo sapcombo"' + (p ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="sapq' + esc(x.hashtag) + '" data-sapq type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="' + (r.picks[x.hashtag] === null ? Hx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Hx('SayTypePartOfItsName', "Type part of its name")) + '"><ul class="exlist" role="listbox" hidden></ul></div>'
        + '<p class="exchosen"' + (p ? '' : ' hidden') + '>' + (p ? sapChosen(p) : '') + '</p></div>'); }
      else if (x.options) out.push('<fieldset class="sapf"><legend>' + esc(x.title) + '</legend>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '<div class="sapopts" data-sapopts="' + esc(x.hashtag) + '">' + sapOptions(s, x) + '</div></fieldset>');
      else if (x.kind === 'words') out.push('<div class="saphead"><h3>' + esc(x.title) + '</h3>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '</div>');
      else if (x.kind === 'number') { const step = (sign, way) => '<button type="button" class="btn small line" data-sapstep="' + way + '" aria-label="' + (way > 0 ? Hx('SayOneMore60db', "One more {}", esc(x.title)) : Hx('SayOneFewer8w0b', "One fewer {}", esc(x.title))) + '">' + sign + '</button>';
        out.push('\u0001<div class="sapitem' + (Number(s.given[x.hashtag]) > 0 ? ' on' : '') + '" data-sapitem="' + esc(x.hashtag) + '"><span class="sapname"><b>' + esc(x.title) + '</b>' + (x.text ? '<small>' + sapText(x.text) + '</small>' : '') + '</span><span class="sapstep">' + step('−', -1)
          + '<input class="field" type="text" inputmode="decimal" maxlength="12" value="' + given(x) + '" placeholder="0" aria-label="' + Hx('SayHowMany6war', "How many {}", esc(x.title)) + '">' + step('+', 1) + '</span></div>'); }
      else out.push(field(x, x.kind === 'text' ? '<textarea class="field" data-sapgiven="' + esc(x.hashtag) + '" rows="4">' + given(x) + '</textarea>' : '<input class="field" data-sapgiven="' + esc(x.hashtag) + '" type="' + x.kind + '" value="' + given(x) + '">'));
    }
    // the numbers side by side where the page is wide: each run of them in one grid of its own
    let html = '', run = []; const flush = () => { if (run.length) html += '<div class="sapitems">' + run.join('') + '</div>'; run = []; };
    for (const h of out) { if (h[0] === '\u0001') run.push(h.slice(1)); else { flush(); html += h; } } flush();
    return '<form class="sapform" id="sapform" novalidate>' + html + '<div class="sapbar"><span id="sapcount">' + sapCount(s) + '</span><p class="exsay" id="sapsay" role="status" hidden></p><button class="btn" type="submit" id="sapgo">' + icon('check') + ' ' + Hx('SaySendIt', "Send it") + '</button></div></form>';
  }
  function sapOptions(s, x) {
    const home = sapHome(s), many = x.kind === 'several', on = [].concat(s.given[x.hashtag] || []);
    return x.options.map(o => {
      const day = !x.day ? '' : o.out ? (home ? home.next : '') : (home && home.day) || s.data.today, off = !!o.out && !day;
      const sub = !x.day ? '' : !o.out ? sapDay(day) : !home ? Tx('SayChooseTheListingFirst', "Choose the {listing} first") : s.data.checkouts === false || home.next === undefined ? Tx('SayReadingItsReservations2da7', "Reading its {reservations}…") : day ? sapDay(day) : Tx('SayNoUpcomingCheckoutIsBooked', "No upcoming checkout is booked"), is = on.includes(o.hashtag) && !off;
      return '<label class="sapopt' + (is ? ' on' : '') + (off ? ' off' : '') + '"><input type="' + (many ? 'checkbox' : 'radio') + '" name="sap' + esc(x.hashtag) + '" value="' + esc(o.hashtag) + '"' + (is ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + esc(o.title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + (o.text ? '<small>' + sapText(o.text) + '</small>' : '') + '</span></label>';
    }).join('');
  }
  const sapChosen = p => '<span><b>' + esc(p.t) + '</b>' + (p.address ? '<small>' + esc(p.address) + '</small>' : '') + '</span><button type="button" class="btn small line" data-sapclear>' + Hx('SayChange', "Change") + '</button>';
  // (a short list is shown whole as soon as its field is pressed; of a long one, what is typed is looked for)
  const sapFind = (s, tag, typed) => { const words = low(typed).split(/\s+/).filter(Boolean), all = s.data.picks[tag] || []; return words.length || all.length <= 30 ? (all.filter(x => { const hay = low([x.t, x.h, x.nick, x.title, x.address, x.parent].join(' ')); return words.every(w => hay.includes(w)); })).slice(0, 30) : []; };
  function sapShow(s, box) {
    const q = box.querySelector('[data-sapq]'), list = box.querySelector('.exlist'), found = sapFind(s, box.dataset.sappick, q.value); list.hidden = !q.value.trim() && !(found.length && document.activeElement === q); q.setAttribute('aria-expanded', String(!list.hidden)); s.hot = found.length ? Math.min(Math.max(s.hot, 0), found.length - 1) : -1;
    list.innerHTML = found.length ? found.map((x, i) => '<li role="option" data-sapl="' + esc(x.h) + '"' + (i === s.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(x.t) + '</b>' + (x.address || x.parent ? '<small>' + esc([x.address, x.parent].filter(Boolean).join(' · ')) + '</small>' : '') + '</li>').join('') : '<li class="exnone dim">' + Hx('SayNothingOnTheListFits', "Nothing on the list fits") + '</li>';
  }
  // the choices of a day follow the home that is picked: one that has no day any more is chosen no more
  function sapDays(s) { for (const x of (s.data.form || []).filter(y => y.day)) { const o = x.options.find(y => y.hashtag === s.given[x.hashtag]), home = sapHome(s), box = document.querySelector('[data-sapopts="' + CSS.escape(x.hashtag) + '"]'); if (o && o.out && !(home && home.next)) delete s.given[x.hashtag]; if (box) box.innerHTML = sapOptions(s, x); } }
  function sapPick(s, box, h) {
    const p = (s.data.picks[box.dataset.sappick] || []).find(x => x.h === h); if (h && !p) return; if (p) s.given[box.dataset.sappick] = h; else delete s.given[box.dataset.sappick];
    const c = box.querySelector('.exchosen'), combo = box.querySelector('.sapcombo'), q = box.querySelector('[data-sapq]'); c.hidden = !p; combo.hidden = !!p; c.innerHTML = p ? sapChosen(p) : ''; if (!p) { q.value = ''; sapShow(s, box); q.focus(); } sapDays(s); sapSay('');
  }
  const sapSay = (text, bad) => { const c = $('sapcount'), s = sapNow(); if (c && s) c.innerHTML = sapCount(s); const e = $('sapsay'); if (!e) return; e.hidden = !text; e.className = 'exsay' + (bad ? ' bad' : ''); e.innerHTML = text; };
  function sapNumber(s, box, v) {
    const num = Math.max(0, Math.round((Number(String(v).replace(',', '.').replace(/[^0-9.]/g, '')) || 0) * 100) / 100), input = box.querySelector('input'); if (num) s.given[box.dataset.sapitem] = num; else delete s.given[box.dataset.sapitem];
    if (document.activeElement !== input && String(input.value) !== String(num || '')) input.value = num || ''; box.classList.toggle('on', num > 0); sapSay('');
  }
  async function sapSend(s) {
    if (s.busy) return; s.busy = true; const go = $('sapgo'); if (go) go.disabled = true;
    const done = await post('/api/app/' + s.key, { space: s.space, given: s.given }).catch(() => null); s.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return sapSay(esc((done && done.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")), true);
    s.given = {}; toast(Tx('SaySentItStandsInTheListBelow6qmh', "Sent. It stands in the list below"), '/' + done.hashtag, Tx('SayOpenIt', "Open it")); render(); scrollTo(0, 0);
  }
  /* ---------- what it lists ---------- */
  const sapPlain = c => !c ? '' : c.w ? c.w : c.t !== undefined ? c.t : c.on ? '1' : c.n !== undefined ? c.n : '', sapNarrow = c => ['choice', 'entity', 'by', 'state', 'linked'].includes(c.how);
  function sapCell(c, r, i) {
    const to = esc(r.task ? appOn('tasks', r.hashtag) : '/' + r.hashtag); if (!c) return i ? '' : '<a href="' + to + '">' + esc(r.title) + '</a>';
    const what = c.w ? esc(tmStamp(c.w)) : c.on ? icon('check') : c.t !== undefined ? esc(c.t) + (c.d ? ' <small>' + esc(sapDay(c.d)) + '</small>' : '') : (c.n !== undefined ? n(c.n) : '') + (c.also ? (c.n !== undefined ? ' ' : '') + '<small>' + Hx('SayWrittenIn7v5l', "{} written in", n(c.also)) + '</small>' : '');
    return i && c.h ? '<a href="/@' + esc(c.h) + '" data-glance="@' + esc(c.h) + '">' + what + '</a>' : i ? '<span' + (c.tip ? ' title="' + esc(c.tip) + '"' : '') + '>' + what + '</span>' : '<a href="' + to + '">' + what + '</a>';
  }
  function sapRows(s) {
    const cols = s.data.columns, words = low(s.find).split(/\s+/).filter(Boolean), at = cols.findIndex(c => c.key === s.by), num = v => /^-?[\d.,]+$/.test(String(v)) ? Number(String(v).replace(/,/g, '')) : NaN;
    const out = s.rows.filter(r => { const hay = low([r.title, ...r.cells.map(c => (c && c.d ? sapDay(c.d) + ' ' : '') + sapPlain(c) + (c && c.tip ? ' ' + c.tip : ''))].join(' ')); return words.every(w => hay.includes(w)) && cols.every((c, i) => !s.only[c.key] || sapPlain(r.cells[i]) === s.only[c.key]); });
    if (at < 0) { const over = r => r.cells.some(c => c && c.over) ? 1 : 0; return out.sort((a, b) => over(a) - over(b)); } const v = r => { const c = r.cells[at]; return c && c.d ? c.d : sapPlain(c); };
    return out.sort((a, b) => { const x = v(a), y = v(b); if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1; const d = !isNaN(num(x)) && !isNaN(num(y)) ? num(x) - num(y) : String(x).localeCompare(String(y)); return s.down ? -d : d; });
  }
  function sapList(s) {
    const cols = s.data.columns; if (!cols.length) return ''; if (!s.rows.length) return '<p class="dim sapnone">' + Hx('SayNothingIsListedHereYet7qxh', "Nothing is listed here yet.") + '</p>';
    const narrow = cols.map((c, i) => [c, sapNarrow(c) ? [...new Set(s.rows.map(r => sapPlain(r.cells[i])).filter(Boolean))].sort((a, b) => a.localeCompare(b)) : []]).filter(([, v]) => v.length > 1 && v.length <= 60);
    const find = (s.rows.length > 5 || s.find ? '<input class="field" type="search" data-sapfind value="' + esc(s.find) + '" placeholder="' + Hx('SayFindInTheList', "Find in the list") + '" aria-label="' + Hx('SayFindInTheList', "Find in the list") + '">' : '')
      + narrow.map(([c, v]) => '<select class="field" data-saponly="' + esc(c.key) + '" aria-label="' + esc(c.name) + '"><option value="">' + esc(c.name) + '</option>' + v.map(x => '<option' + (s.only[c.key] === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>').join('') ;
    return (find ? '<div class="sapfind">' + find + '</div>' : '') + '<div id="saptable">' + sapTable(s) + '</div>';
  }
  function sapTable(s) {
    const cols = s.data.columns, rows = sapRows(s), numeric = c => c.how === 'sum' || c.how === 'number';
    return (!rows.length ? '<p class="dim sapnone">' + Hx('SayNothingFits4li8', "Nothing fits.") + '</p>' : '<div class="saptw"><table class="ivtab saptab"><thead><tr>' + cols.map(c => '<th scope="col"' + (numeric(c) ? ' class="num"' : '') + (s.by === c.key ? ' aria-sort="' + (s.down ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-sapsort="' + esc(c.key) + '">' + esc(c.name) + (s.by === c.key ? (s.down ? ' ↓' : ' ↑') : '') + '</button></th>').join('') + '</tr></thead><tbody>'
      + rows.map(r => '<tr' + (r.cells.some(c => c && c.over) ? ' class="over"' : '') + '>' + cols.map((c, i) => '<td' + (numeric(c) ? ' class="num"' : '') + ' data-name="' + esc(c.name) + '">' + sapCell(r.cells[i], r, i) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>') + (s.more ? '<p class="sapnone"><button type="button" class="btn small line" data-sapmore>' + esc(W('SeeMore')) + '</button></p>' : '');
  }
  const sapDraw = s => { const t = $('saptable'); if (t) t.innerHTML = sapTable(s); };
  document.addEventListener('input', e => {
    const s = e.target.closest && e.target.closest('.sap') && sapNow(); if (!s) return; const t = e.target, item = t.closest('[data-sapitem]');
    if (t.matches('[data-sapq]')) { s.hot = 0; sapShow(s, t.closest('[data-sappick]')); } else if (item) sapNumber(s, item, t.value); else if (t.dataset.sapgiven) { s.given[t.dataset.sapgiven] = t.value; sapSay(''); } else if (t.matches('[data-sapfind]')) { s.find = t.value; sapDraw(s); }
  });
  document.addEventListener('focusin', e => { const s = e.target.matches && e.target.matches('[data-sapq]') && sapNow(); if (s) sapShow(s, e.target.closest('[data-sappick]')); });
  document.addEventListener('focusout', e => { const box = e.target.matches && e.target.matches('[data-sapq]') && e.target.closest('.sapcombo'); if (box) setTimeout(() => { if (!box.contains(document.activeElement)) { box.querySelector('.exlist').hidden = true; e.target.setAttribute('aria-expanded', 'false'); } }, 250); });
  document.addEventListener('keydown', e => {
    const s = e.target.matches && e.target.matches('[data-sapq]') && sapNow(); if (!s) return; const box = e.target.closest('[data-sappick]'), found = sapFind(s, box.dataset.sappick, e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (found.length) { s.hot = (s.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; sapShow(s, box); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[s.hot]) sapPick(s, box, found[s.hot].h); } else if (e.key === 'Escape') { box.querySelector('.exlist').hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', async e => {
    const s = e.target.closest && sapNow(); if (!s) return; const at = sel => e.target.closest(sel), pick = at('[data-sapl]'), step = at('[data-sapstep]'), sort = at('[data-sapsort]'), more = at('[data-sapmore]');
    if (pick) { e.preventDefault(); return sapPick(s, pick.closest('[data-sappick]'), pick.dataset.sapl); } if (at('[data-sapclear]')) return sapPick(s, at('[data-sappick]'), '');
    if (step) { const box = step.closest('[data-sapitem]'); return sapNumber(s, box, (Number(s.given[box.dataset.sapitem]) || 0) + Number(step.dataset.sapstep)); }
    if (sort) { const k = sort.dataset.sapsort; if (s.by !== k) { s.by = k; s.down = false; } else if (!s.down) s.down = true; else s.by = ''; return sapDraw(s); }      // up, then down, then as they came
    if (more) { more.disabled = true; const r = await get('/api/app/' + s.key + '?before=' + s.more).catch(() => null); if (r && r.ok) { s.rows = [...s.rows, ...r.rows]; s.more = r.more || 0; sapDraw(s); } return; }
    if (!at('.sapcombo')) document.querySelectorAll('.sapcombo .exlist').forEach(x => { x.hidden = true; });
  });
  document.addEventListener('change', e => {
    const s = e.target.closest && e.target.closest('.sap') && sapNow(); if (!s) return; const t = e.target, opts = t.closest('[data-sapopts]');
    if (opts) { const x = s.data.form.find(y => y.hashtag === opts.dataset.sapopts), on = [...opts.querySelectorAll('input:checked')].map(i => i.value); if (on.length) s.given[x.hashtag] = x.kind === 'several' ? on : on[0]; else delete s.given[x.hashtag]; const at = t.value; opts.innerHTML = sapOptions(s, x); const now = [...opts.querySelectorAll('input')].find(i => i.value === at); if (now) now.focus({ preventScroll: true }); sapSay(''); }
    else if (t.matches('[data-sapspace]')) { s.space = t.value; for (const x of s.data.form) if (x.kind === 'pick') delete s.given[x.hashtag]; sapDays(s); render(); } else if (t.dataset.saponly) { if (t.value) s.only[t.dataset.saponly] = t.value; else delete s.only[t.dataset.saponly]; sapDraw(s); }
  });
  document.addEventListener('submit', e => { const s = e.target.id === 'sapform' && sapNow(); if (s) { e.preventDefault(); sapSend(s); } });
