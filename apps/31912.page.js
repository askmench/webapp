  /* The window that changes an entity: its handle, name, picture and description, the link it was opened from (`c.link`) and its dynamic profiles (apps/42145.page.js, `c.open`: the one it is opened
     for). A rename changes this entity alone: whatever references it shows the new name. What is read, and what is saved: apps/31912.js. */
  async function entityEdit(handle, entry, c) {
    const ed = await get('/api/manage/entity/' + encodeURIComponent(handle) + (c.link && (c.between || c.on) ? '?link=' + encodeURIComponent(c.link) : ''));
    if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", handle));
    const u = ed.entity, l = ed.link, types = l && l.types ? (l.types.some(t => t.id === l.type) ? l.types : [{ id: l.type, name: l.typeName || Tx('SayType3jks', "Type {}", l.type), mark: '' }, ...l.types]) : [];
    const win = dialog(entry.name, coverIcon(entry.cover, 'circle'),
      fl('eh', W('entityhandle'), '<input class="field" id="eh" name="handle" data-handle data-was="' + esc(u.handle) + '" value="' + esc(u.handle) + '" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hsay" role="status" aria-live="polite"></span>',
        Hx('SayLettersAndDigitsWhateverReferencesItShowsThe4bf5', "Letters and digits. Whatever references it shows the new one at once, and nothing else is changed."))
      + fl('en', W('username'), '<input class="field" id="en" name="name" value="' + esc(u.name) + '" maxlength="' + longest('CharactersInAName') + '" autocomplete="off">')
      + coverField('ec', u, u.pictures)
      + fl('eb', W('EntityBio'), '<textarea class="field" id="eb" name="bio" rows="4" maxlength="' + longest('CharactersInADescription') + '">' + esc(u.bio) + '</textarea>')
      + (l && l.intent ? '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactiontype')) + '</span><b>' + esc(l.typeName || String(l.type)) + '</b><span>#' + esc(l.intent) + '</span><b>@' + esc(u.handle) + '</b></div>'
        + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + esc(Tx('SayPrivate', "Private")) + '" disabled>' : '<input class="field" id="lv" name="lvalue" maxlength="' + longest('CharactersInAValue') + '" autocomplete="off" value="' + esc(l.value) + '">',
          l.kept ? Hx('SayTheWordsOfALimitedIntentAndSoTheValuesOfItsL50hi', "The words of a limited {intent}, and so the values of its {links}, are read by its own readers alone.") : Hx('SayWhatSaysAfterOnTheLineThatReferencesItSaving2zcf', "What #{} says after @{} on the line that references it. Saving writes it into that {intent}.", esc(l.intent), esc(u.handle))) + '</fieldset>'
      : !l ? '' : '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('interactionup')) + '</span><b>@' + esc(l.above.handle) + '</b><span>' + esc(W('interactiondown')) + '</span><b>@' + esc(l.below.handle) + '</b></div>'
        + fl('lt', W('interactiontype'), '<select class="field" id="lt" name="ltype"' + (l.fixed ? ' disabled' : '') + '>' + types.map(t => '<option value="' + t.id + '"' + (t.id === l.type ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>')
        + fl('lv', W('interactionvalue'), l.kept ? '<input class="field" id="lv" value="' + (l.hidden ? esc(Tx('SayPrivate', "Private")) : '') + '" disabled>' : '<textarea class="field" id="lv" name="lvalue" rows="2" maxlength="' + longest('CharactersInAValue') + '">' + esc(l.value) + '</textarea>',
          l.hidden ? Hx('SayAPrivateValueItIsNotShownOrChangedHere0adi', "{A private value}: it is not shown or changed here.") : l.fixed ? Hx('SayAMemberChangesThisBySigningInWithItAndNobody7k9v', "{A member} changes this by signing in with it, and nobody changes it here.") : l.kept ? Hx('SayTheSecretOfAServiceBelongsInAConnectionWhere3ess', "The secret of {a service} belongs in {a connection}, where it is locked.") : '')
        + fl('ln', W('interactionnumber'), '<input class="field" id="ln" name="lnum" inputmode="numeric" value="' + esc(l.num) + '"' + (l.fixed ? ' disabled' : '') + '>', l.fixed ? '' : Hx('SayAWholeNumberAListIsKeptInItsOrder4wyd', "A whole number. A list is kept in its order.")) + '</fieldset>')
      + dpHtml(ed.profile, c.open)
      + dlgEnd(W('ApplyChanges'), false, pic('ApplyChanges', 'check')),
      { save: 'entity', id: u.id, link: l ? l.id : '', was: u.handle });
    win.querySelector('form').had = { from: u.v, was: { handle: u.handle, name: u.name, cover: u.cover, bio: u.bio } };      // what they begin from: what somebody else changes meanwhile is not written over
    { const at = c.open ? win.querySelector('[data-dpwant]') : null; if (at) setTimeout(() => at.scrollIntoView({ block: 'start' }), 60); }      // opened for one profile (AI Usage opens the AI Harness): it is brought into view
    win.querySelectorAll('.dp[open] .dpta, .dps > .dpf .dpta').forEach(dpGrow);      // the boxes of words already open take the height of what they hold
    return win;
  }
  // A handle that was made of the name goes on being so while another name is typed, until somebody types a handle
  document.addEventListener('input', e => {
    const f = e.isTrusted && e.target.closest ? e.target.closest('#dlg form[data-save="entity"]') : null, h = f && f.elements.handle, name = f && f.elements.name; if (!h || !name) return;
    const made = s => s.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, h.maxLength), was = h.dataset.was;
    if (e.target === h) h.dataset.mine = '1';
    else if (e.target === name && !h.dataset.mine && made(name.defaultValue).toLowerCase() === was.toLowerCase()) { h.value = made(name.value) || was; h.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  saves.entity = async (form, d, btn) => {
    const changed = dpRead(form);
    const body = { handle: d.get('handle'), name: d.get('name'), cover: d.get('cover'), bio: d.get('bio'), ...(form.dataset.link ? { link: { id: form.dataset.link, type: d.get('ltype'), value: d.get('lvalue'), num: d.get('lnum') } } : {}), ...(changed ? { profile: changed } : {}) };
    const send = b => post('/api/manage/entity/' + form.dataset.id, { ...form.had, ...b }); let r = await send(body);
    while (r.newer) { const says = await newerAsk(r.newer, { names: { handle: W('entityhandle'), name: W('username'), cover: W('entitycover'), bio: W('EntityBio') } }); if (!says) { btn.disabled = false; return; } Object.assign(body, says); r = await send(body); }
    if (!r.ok && r.ask && changed) {                         // answers were given up: named, and asked once more before they are taken off Mench
      if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
      r = await send({ ...body, profile: { ...changed, sure: true } });
    }
    if (!r.ok) return r.error || '';
    $('dlg').close(); const [name, arg] = route();
    toast(!r.interactions ? Tx('SayNothingWasChanged', "Nothing was changed") : W('Updated'));
    if (ME && ME.id === r.id) { const me = await ask('/api/me'); if (me) ME = me.entity || null; menuDraw(name); }
    if (name === 'entity' && String(arg).toLowerCase() === String(form.dataset.was).toLowerCase() && r.handle !== form.dataset.was) history.replaceState(null, '', '/@' + r.handle + location.search);
    render();
  };
