  /* Customize Menu (apps/31916.js): which lists the page of an entity or of an intent shows, and in which order. It is opened from the three dots of that page, by whoever made or runs what it is
     the page of, and from the Entity Editor of @Entities and of @Intents (the field @DefaultMenu), where it is the menu every page has that has none of its own.
     What is in the menu stands on top, in its order: a row is carried by its grip, or moved with the arrow keys. What it could hold besides stands under it, and a press on its switch puts
     it in, last. Reset takes back all that was chosen for this page: it has the default again.
     The App Menu of a site is a third `kind`, 'phone': which apps its phone app holds. It is opened from Website Settings, and has no default to go back to. With the switch on top it is the left menu
     of its website (`same`): what stands under it is that menu, without what a phone cannot show yet (`lacks`), and is changed there. Switched off, whoever chooses goes on from what it held. */
  pageMenuOpen = windowOnce(pageMenuOpen);                  // it reads the menu before it opens (page/onewindow.js)
  /* of one page, by the name of what it is the page of and what its dropdown is about (`c`, page/act.js), or the default of all of a `kind`, whose lists the field `held` says */
  async function pageMenuOpen(name, entry, c, { kind = c && c.intent ? 'intent' : 'entity', held = null } = {}) {
    const at = '/api/manage/menu/' + kind + (name ? '/' + encodeURIComponent(name) : ''), lost = () => Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    const r = await ask(at).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || lost());
    let list = r.entries, same = !!r.same; const on = () => (same ? r.website.map(id => list.find(x => x.id === id)).filter(Boolean) : list.filter(x => x.on)), sign = () => JSON.stringify(same || on().map(x => x.id)), was = sign(), dirty = () => sign() !== was;
    const phone = kind === 'phone', head = phone ? 'AppMenu' : name ? 'CustomizeMenu' : 'DefaultMenu', title = phone ? W('AppMenu') : name ? W('CustomizeMenu') : W('DefaultMenu'), d = document.createElement('dialog'); d.className = 'dlg pm'; d.setAttribute('aria-label', title);
    const plain = (cover, name, about, more = '') => '<span class="pmi">' + coverIcon(cover, 'circle') + '</span><span class="pmn"><b>' + esc(name) + '</b>' + more + '<small>' + esc(about) + '</small></span>';
    const row = x => same ? '<li>' + plain(x.cover, x.name, x.about) + '</li>' : '<li data-pme="' + x.id + '"' + (x.on ? ' data-on' : '') + '>' + (x.on ? '<button type="button" class="pmgrip" data-pmgrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(x.name)) + '"></button>' : '')
      + plain(x.cover, x.name, x.about, x.count === undefined || x.count === null ? '' : ' <i>' + n(x.count) + '</i>')
      + '<button type="button" class="lmesw" role="switch" aria-checked="' + x.on + '" data-pmturn aria-label="' + esc(x.name) + '"><i></i></button></li>';
    const draw = () => { const off = same ? [] : list.filter(x => !x.on);
      if (phone) { d.querySelector('[data-pmsame]').setAttribute('aria-checked', String(same)); d.querySelector('.pmlacks').hidden = !same || !r.lacks.length; }
      d.querySelector('.pmon').innerHTML = on().map(row).join(''); d.querySelector('.pmoff').innerHTML = off.map(row).join(''); d.querySelector('.pmno').hidden = !off.length; d.querySelector('[type=submit]').disabled = !dirty(); };
    d.innerHTML = '<form novalidate><h2>' + coverIcon((word(head) || {}).cover, 'bars') + '<span>' + esc(title) + '</span></h2>'
      + '<p class="say">' + (phone ? Hx('SayWhatThePhoneAppOfHoldsInThisOrderItOpensOnTh52c4', "What the phone app of {} holds, in this order. It opens on the first. An app that is not here opens on the website.", '<b>' + esc(r.name) + '</b>') : name ? Hx('SayWhatThePageOfShowsInThisOrderItOpensOnTheFir2dum', "What the page of {} shows, in this order. It opens on the first that holds something, and one with nothing in it is not shown.", '<b>' + esc(r.name) + '</b>')
        : kind === 'entity' ? Hx('SayWhatThePageOfEveryEntityShowsInThisOrderWher0g68', "What the page of every {entity} shows, in this order, where nobody chose a menu for it. It opens on the first that holds something, and one with nothing in it is not shown.")
          : Hx('SayWhatThePageOfEveryIntentShowsInThisOrderWher1zgd', "What the page of every {intent} shows, in this order, where nobody chose a menu for it. It opens on the first that holds something, and one with nothing in it is not shown.")) + '</p>'
      + (phone ? '<ul class="pml pmas"><li>' + plain((word('LeftMenu') || {}).cover, Tx('SayTheLeftMenuOfTheWebsite', "The {left menu} of the website"), Tx('SayChangeThatOneAndThePhoneAppChangesWithIt7dx2', "Change that one, and the phone app changes with it."))
        + '<button type="button" class="lmesw" role="switch" aria-checked="' + same + '" data-pmsame aria-label="' + Hx('SayTheLeftMenuOfTheWebsite', "The {left menu} of the website") + '"' + (r.website.length ? '' : ' disabled') + '><i></i></button></li></ul>' : '')
      + '<ol class="pml pmon"></ol>' + (phone ? '<p class="hint pmlacks">' + Hx('SayOnTheWebsiteAloneUntilAPhoneCanShowThem554e', "On the website alone, until a phone can show them: {}", r.lacks.map(esc).join(', ')) + '</p>' : '') + '<h3 class="pmno">' + Hx('SayNotInTheMenu', "Not in the menu") + '</h3><ul class="pml pmoff"></ul>'
      + dlgEnd(Tx('SaySave', "Save")).replace('<div class="dlgbtns">', '<div class="dlgbtns">' + (r.own && !phone ? '<button type="button" class="btn line pmback" data-pmback>' + Hx('SayResetToDefault', "Reset to default") + '</button>' : '')) + '</form>';
    document.body.appendChild(d); draw();
    const f = d.querySelector('form'), leave = async () => { if (dirty() && !(await sure(Tx('SayCloseWithoutSaving2yf9', "Close without saving?"), Tx('SayClose', "Close"), Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.")))) return; d.close(); };
    const send = async body => { if (f.inert) return; f.inert = true; for (const b of d.querySelectorAll('.dlgbtns button')) b.disabled = true; sayIn(f, '');
      const done = await post(at, body).catch(() => null); f.inert = false; for (const b of d.querySelectorAll('.dlgbtns button')) b.disabled = false;
      if (!done || !done.ok) { d.querySelector('[type=submit]').disabled = !dirty(); return sayIn(f, (done && done.error) || lost()); }
      d.close(); toast(body.reset ? Tx('SayTheMenuIsTheDefaultAgain', "The menu is the default again") : Tx('SaySaved', "Saved")); if (held) held.textContent = on().map(x => x.name).join(', '); else render(); };
    // the order as it stands in the window now
    const ordered = () => { const ids = [...d.querySelectorAll('.pml > li[data-on]')].map(li => Number(li.dataset.pme)); list = [...ids.map(id => list.find(x => x.id === id)), ...list.filter(x => !x.on)]; d.querySelector('[type=submit]').disabled = !dirty(); };
    rowSorter(d, { rows: '.pml > li[data-on]', grip: '[data-pmgrip]', held: 'pmdrag', box: () => d, moved: ordered });
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-close]')) return leave();
      // switched off, it goes on from the apps of the website, where it was the same until now, and else from what it held
      if (e.target.closest('[data-pmsame]')) { sayIn(f, ''); same = !same; draw(); return; }
      if (e.target.closest('[data-pmback]')) return (await sure(Tx('SayResetTheMenuOf42hb', "Reset the menu of {}?", r.name), Tx('SayResetToDefault', "Reset to default"), Tx('SayItsPageShowsWhatEveryPageLikeItShowsWhatWasC9ba5', "Its page shows what every page like it shows. What was chosen here is taken back."))) ? send({ reset: true }) : undefined;
      const b = e.target.closest('[data-pmturn]'); if (!b) return;
      const x = list.find(y => y.id === Number(b.closest('li').dataset.pme)); if (x.on && on().length === 1) return sayIn(f, phone ? Tx('SayLeaveAtLeastOneAppInTheMenu', "Leave at least one app in the menu") : Tx('SayLeaveAtLeastOneListInTheMenu', "Leave at least one list in the menu")); sayIn(f, '');
      list = x.on ? [...on().filter(y => y !== x), { ...x, on: false }, ...list.filter(y => !y.on)] : [...on(), { ...x, on: true }, ...list.filter(y => !y.on && y !== x)]; draw();
      const again = d.querySelector('li[data-pme="' + x.id + '"] [data-pmturn]'); if (again) again.focus({ preventScroll: true });
    });
    f.addEventListener('submit', e => { e.preventDefault(); if (dirty()) send(same ? { same: true } : { entries: on().map(x => x.id) }); });
    d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); if (!f.inert) leave(); } }); d.addEventListener('close', () => d.remove());
    d.showModal();
  }
  // from the Entity Editor, which stays open under it
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pagemenu]'); if (b) { e.preventDefault(); pageMenuOpen(b.dataset.pmof || '', null, null, { kind: b.dataset.pagemenu, held: b.parentNode.querySelector('[data-pmheld]') }); } });
