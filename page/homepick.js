  // https://mench.com/@3900242 Listings
  /* A field that finds a home: one of the listings somebody may ask something for (apps/3900242.homes.js on the server). It is found by its nickname, its address, or the address a guest is given in its check-in
     instructions; all of that is looked for on the server, and only names come back.
       homeField(key, { home, next, hint, name, of, none })   the field, with what is picked already ({ h, t, … }) or nothing; next: each home says the day its next guest checks out; name: what the form asks here, where it says so;
                                              of: which homes, where the form is not for all of them ('inventory': those whose inventory was set), and none: what is said where there is no such home
       'homepicked'                           an event on that field once a home is picked, or let go: its detail is the home, or null
       hpFocus(window)                        the field of a window that was opened just now is where one types, and its list is there once something is typed, or the field is pressed (on a phone it would bring up the keyboard over the form)
       homeIs(home, next, of)                 the home of this handle or nickname, { h }, as the field shows one; one that is not found is null, or what is known of it already where that says its name, { h, t } */
  const hpAll = new Map(), hpHow = ({ next, of }) => (next ? '&next=1' : '') + (of ? '&of=' + of : '');
  const hpWhere = x => [x.parent, x.also ? Tx('SayWith1333', "with {}", x.also.join(', ')) : '', x.city].filter(Boolean).join(' · ');      // (also: what else the same home is listed as)
  const hpChosen = x => '<span><b>' + esc(x.t) + '</b>' + (hpWhere(x) ? '<small>' + esc(hpWhere(x)) + '</small>' : '') + '</span><button type="button" class="btn small line" data-homeclear>' + Hx('SayChange', "Change") + '</button>';
  function homeField(key, { home = null, next = false, hint = '', name = '', of = '', none = '' } = {}) {
    hpAll.set(key, { next, of, none, home, rows: null, hot: 0, turn: 0, timer: 0, note: () => '' });
    return '<div class="sapf hpick" data-homepick="' + esc(key) + '"><label for="hpq' + esc(key) + '">' + (name || Hx('SayListing', "{Listing}")) + '</label>' + (hint ? '<small>' + hint + '</small>' : '')
      + '<div class="excombo"' + (home ? ' hidden' : '') + '>' + icon('search') + '<input class="field" id="hpq' + esc(key) + '" data-homeq type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="' + Hx('SayTypeItsNicknameOrAddress', "Type its nickname or address") + '"><ul class="exlist" role="listbox" hidden></ul></div>'
      + '<p class="exchosen"' + (home ? '' : ' hidden') + '>' + (home ? hpChosen(home) : '') + '</p></div>';
  }
  async function homeIs(home, next, of = '') { const r = await get('/api/homes?is=' + encodeURIComponent(home.h) + hpHow({ next, of })).catch(() => null); return (r && r.ok && r.rows[0]) || (home.t ? home : null); }
  const hpFocus = d => { const q = d.querySelector('[data-homeq]'); if (q && !('ontouchstart' in window)) { q.dataset.quiet = '1'; q.focus({ preventScroll: true }); } };
  const hpOf = el => { const box = el && el.closest ? el.closest('[data-homepick]') : null; return box ? { box, s: hpAll.get(box.dataset.homepick), q: box.querySelector('[data-homeq]'), list: box.querySelector('.exlist') } : null; };
  const hpShut = f => { f.list.hidden = true; f.q.setAttribute('aria-expanded', 'false'); };
  function hpShow(f) {
    const { s, list, q } = f, rows = s.rows || []; s.hot = Math.min(Math.max(s.hot, 0), Math.max(rows.length - 1, 0)); list.hidden = false; q.setAttribute('aria-expanded', 'true');
    list.innerHTML = rows.length ? rows.map((x, i) => '<li role="option" data-homeis="' + i + '"' + (i === s.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(x.t) + '</b>' + (hpWhere(x) ? '<small>' + esc(hpWhere(x)) + '</small>' : '') + '</li>').join('') : '<li class="exnone dim">' + s.note() + '</li>';
    const hot = list.querySelector('.hot'); if (hot) hot.scrollIntoView({ block: 'nearest' });
  }
  async function hpAsk(f) {
    const { s, q, box } = f, turn = ++s.turn, r = await get('/api/homes?find=' + encodeURIComponent(q.value.trim()) + hpHow(s)).catch(() => null); if (turn !== s.turn || !document.contains(box) || s.home) return;
    s.rows = (r && r.ok && r.rows) || []; s.hot = 0; s.note = () => !r || !r.ok ? Hx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") : r.loading ? Hx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : r.part && r.total ? Hx('SayNoListingYourSpaceCleansFitsForAnotherOneOpe6uk7', "No {listing} your {space} cleans fits. For another one, open this from its {task}") : r.total ? Hx('SayNoListingFits', "No {listing} fits") : s.none || Hx('SayNoListingIsOpenToYouForThisYetAskWhoeverRuns5cg2', "No {listing} is open to you for this yet. Ask whoever runs your {space}");
    hpShow(f); if (r && r.loading) setTimeout(() => { if (turn === s.turn && document.contains(box)) hpAsk(f); }, 2500);
  }
  function hpPick(f, home) {
    const { s, box, q } = f, chosen = box.querySelector('.exchosen'), combo = box.querySelector('.excombo'); s.home = home; s.turn++; hpShut(f); chosen.hidden = !home; combo.hidden = !!home; chosen.innerHTML = home ? hpChosen(home) : '';
    box.dispatchEvent(new CustomEvent('homepicked', { bubbles: true, detail: home })); if (!home) { q.value = ''; q.focus(); }
  }
  document.addEventListener('input', e => { const f = e.target.matches && e.target.matches('[data-homeq]') && hpOf(e.target); if (f) { clearTimeout(f.s.timer); f.s.timer = setTimeout(() => hpAsk(f), 140); } });
  const hpOpen = f => (f.s.rows && f.s.rows.length ? hpShow(f) : hpAsk(f));
  document.addEventListener('focusin', e => { const f = e.target.matches && e.target.matches('[data-homeq]') && hpOf(e.target); if (!f) return; if (f.q.dataset.quiet) delete f.q.dataset.quiet; else hpOpen(f); });
  document.addEventListener('focusout', e => { const f = e.target.matches && e.target.matches('[data-homeq]') && hpOf(e.target); if (f) setTimeout(() => { if (!f.box.contains(document.activeElement)) hpShut(f); }, 250); });
  document.addEventListener('keydown', e => { const f = e.target.matches && e.target.matches('[data-homeq]') && hpOf(e.target); if (!f) return; const rows = f.s.rows || [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { f.s.hot = (f.s.hot + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; hpShow(f); } } else if (e.key === 'Enter') { e.preventDefault(); if (!f.list.hidden && rows[f.s.hot]) hpPick(f, rows[f.s.hot]); } else if (e.key === 'Escape' && !f.list.hidden) { e.preventDefault(); hpShut(f); } });      // (Escape shuts the list first, and the window it is in the next time)
  document.addEventListener('click', e => { if (!e.target.closest) return; const li = e.target.closest('[data-homeis]'), no = e.target.closest('[data-homeclear]'), q = e.target.closest('[data-homeq]'), f = (li || no || q) && hpOf(e.target); if (!f) return; if (q) { if (f.list.hidden) hpOpen(f); return; } e.preventDefault(); hpPick(f, li ? f.s.rows[Number(li.dataset.homeis)] : null); });
