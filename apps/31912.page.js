  /* The window that changes an entity: its handle, name, picture and description, the link it was opened from (`c.link`), its dynamic profiles (apps/42145.page.js, `c.open`: the one it is opened for)
     and what takes its name from it (apps/31912.page.related.js). What is read, and what is saved: apps/31912.js. */
  async function entityEdit(handle, entry, c) {
    const ed = await get('/api/manage/entity/' + encodeURIComponent(handle) + (c.link && (c.between || c.on) ? '?link=' + encodeURIComponent(c.link) : ''));
    if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", handle));
    const u = ed.entity, l = ed.link, types = l && l.types ? (l.types.some(t => t.id === l.type) ? l.types : [{ id: l.type, name: Tx('SayType3jks', "Type {}", l.type), mark: '' }, ...l.types]) : [];
    const win = dialog(entry.name, coverIcon(entry.cover, 'circle'),
      fl('eh', W('entityhandle'), '<input class="field" id="eh" name="handle" data-handle data-was="' + esc(u.handle) + '" value="' + esc(u.handle) + '" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hsay" role="status" aria-live="polite"></span>',
        Hx('SayLettersAndDigitsIntentsKeepPointingHereWhenI9sq8', "Letters and digits. {Intents} keep pointing here when it changes."))
      + fl('en', W('username'), '<input class="field" id="en" name="name" value="' + esc(u.name) + '" maxlength="' + (LEGEND.nameMax || 233) + '" autocomplete="off">')
      + (ed.related ? relBox(ed.related) : '')
      + coverField('ec', u, u.pictures)
      + fl('eb', W('EntityBio'), '<textarea class="field" id="eb" name="bio" rows="4" maxlength="' + longest('about') + '">' + esc(u.bio) + '</textarea>')
      + (l && l.intent ? '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactiontype')) + '</span><b>' + esc(l.typeName || String(l.type)) + '</b><span>#' + esc(l.intent) + '</span><b>@' + esc(u.handle) + '</b></div>'
        + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + esc(Tx('SayPrivate', "Private")) + '" disabled>' : '<input class="field" id="lv" name="lvalue" maxlength="4000" autocomplete="off" value="' + esc(l.value) + '">',
          l.kept ? Hx('SayTheWordsOfALimitedIntentAndSoTheValuesOfItsL50hi', "The words of a limited {intent}, and so the values of its {links}, are read by its own readers alone.") : Hx('SayWhatSaysAfterOnTheLineThatReferencesItSaving2zcf', "What #{} says after @{} on the line that references it. Saving writes it into that {intent}.", esc(l.intent), esc(u.handle))) + '</fieldset>'
      : !l ? '' : '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactionup')) + '</span><b>@' + esc(l.above.handle) + '</b><span>' + esc(W('interactiondown')) + '</span><b>@' + esc(l.below.handle) + '</b></div>'
        + fl('lt', W('interactiontype'), '<select class="field" id="lt" name="ltype"' + (l.fixed ? ' disabled' : '') + '>' + types.map(t => '<option value="' + t.id + '"' + (t.id === l.type ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>')
        + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + (l.hidden ? esc(Tx('SayPrivate', "Private")) : '') + '" disabled>' : '<textarea class="field" id="lv" name="lvalue" rows="2" maxlength="4000">' + esc(l.value) + '</textarea>',
          l.hidden ? Hx('SayAPrivateValueItIsNotShownOrChangedHere0adi', "{A private value}: it is not shown or changed here.") : l.kept ? Hx('SayKeptInTheServersSettingsNotOnMench8y3n', "Kept in the server's settings, not on {Mench}.") : '')
        + fl('ln', W('interactionnumber'), '<input class="field" id="ln" name="lnum" inputmode="numeric" value="' + esc(l.num) + '"' + (l.fixed ? ' disabled' : '') + '>', l.fixed ? '' : Hx('SayAWholeNumberAListIsKeptInItsOrder4wyd', "A whole number. A list is kept in its order.")) + '</fieldset>')
      + dpHtml(ed.profile, c.open)
      + dlgEnd(W('ApplyChanges'), false, pic('ApplyChanges', 'check')),
      { save: 'entity', id: u.id, link: l ? l.id : '', was: u.handle });
    relStart(win, u, ed.related || null);
    { const at = c.open ? win.querySelector('[data-dpwant]') : null; if (at) setTimeout(() => at.scrollIntoView({ block: 'start' }), 60); }      // opened for one profile (AI Usage opens the AI Harness): it is brought into view
    win.querySelectorAll('.dp[open] .dpta, .dps > .dpf .dpta').forEach(dpGrow);      // the boxes of words already open take the height of what they hold
    return win;
  }
  saves.entity = async (form, d, btn) => {
    const changed = dpRead(form), also = await relPicked(form);      // what takes its name from this one, or says it
    if (!also) return Tx('SayLookThroughWhatChangesWithItThenSaveAgain5kg4', "Look through what changes with it, then save again");
    const body = { handle: d.get('handle'), name: d.get('name'), cover: d.get('cover'), bio: d.get('bio'), ...(form.dataset.link ? { link: { id: form.dataset.link, type: d.get('ltype'), value: d.get('lvalue'), num: d.get('lnum') } } : {}), ...(changed ? { profile: changed } : {}), ...(also.length ? { also } : {}) };
    const send = b => post('/api/manage/entity/' + form.dataset.id, b); let r = await send(body);
    if (!r.ok && r.ask && changed) {                         // answers were given up: named, and asked once more before they are taken off Mench
      if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
      r = await send({ ...body, profile: { ...changed, sure: true } });
    }
    if (!r.ok) return r.error || '';
    $('dlg').close(); const [name, arg] = route();
    toast(!r.interactions ? Tx('SayNothingWasChanged', "Nothing was changed") : !r.also ? W('Updated') : (r.also.names + r.also.texts === 1 ? Tx('SayRenamedAnd1MoreWithIt7lvm', "Renamed, and 1 more with it") : Tx('SayRenamedAndMoreWithIt6yta', "Renamed, and {} more with it", n(r.also.names + r.also.texts))) + (r.also.left.length ? '. ' + Tx('SayNotChanged6wvn', "Not changed: {}", r.also.left.join(', ')) : ''));
    if (ME && ME.id === r.id) { const me = await ask('/api/me'); if (me) ME = me.entity || null; menuDraw(name); }
    if (name === 'entity' && String(arg).toLowerCase() === String(form.dataset.was).toLowerCase() && r.handle !== form.dataset.was) history.replaceState(null, '', '/@' + r.handle + location.search);
    render();
  };
