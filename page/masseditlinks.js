  // https://mench.com/@7686812 Mass Edit Links
  /* Mass Edit Links: on an entity's page, every intent that references it that the member may change, with the value written after
     it on each line that starts with it, in one window. Save writes each intent that changed once, as the member, through the
     Intent Editor's rules (apps/7686812.js). An intent left as it was stays here with why. */
  const lvRow = (p, handle) => '<li class="lvp" data-lvtag="' + esc(p.hashtag) + '" data-lvfind="' + esc(((p.title || '') + ' #' + p.hashtag).toLowerCase()) + '">'
    + '<div class="lvt"><a href="/' + esc(p.hashtag) + '" target="_blank" rel="noopener">' + esc(p.title || '#' + p.hashtag) + '</a><span class="dim">#' + esc(p.hashtag) + '</span>' + (p.limited ? icon('lock') : '') + '</div>'
    + p.lines.map(l => '<label class="lvl"><span class="lvm">' + esc(l.mark + handle) + '</span><input class="field" maxlength="4000" autocomplete="off" spellcheck="false" data-lvk="' + l.k + '" data-was="' + esc(l.value) + '" value="' + esc(l.value) + '"'
      + (l.names ? ' disabled title="' + esc(Tx('SayItsLineNamesAnotherEntityOrIntentAfterItChan9byn', "Its line names another {entity} or {intent} after it: change it in the {Editor}")) + '"' : '') + ' aria-label="' + esc(Tx('SayTheValueOfIn6jmb', "The value of @{} in #{}", handle, p.hashtag)) + '"></label>').join('')
    + (p.inline ? '<p class="dim small lvi">' + Hx('SayAlsoNamedInsideItsWordsAReferenceThereCarrie2v19', "Also named inside its words ({}): a reference there carries no value", n(p.inline)) + '</p>' : '')
    + (!p.lines.length && !p.inline ? '<p class="dim small lvi">' + Hx('SayItsTextAndItsLinksDifferOpenItInTheEditor6wo1', "Its text and its {links} differ. Open it in the {Editor}") + '</p>' : '') + '</li>';
  const lvCount = form => {
    const all = [...form.querySelectorAll('[data-lvk]:not(:disabled)')], changed = all.filter(i => i.value.trim() !== i.dataset.was);
    all.forEach(i => i.classList.toggle('chg', i.value.trim() !== i.dataset.was));
    const intents = new Set(changed.map(i => i.closest('[data-lvtag]').dataset.lvtag)), out = form.querySelector('.lvn');
    if (out) out.textContent = !changed.length ? '' : changed.length === 1 ? Tx('Say1ValueChanged96cu', "1 value changed") : Tx('SayValuesChangedInIntents58w6', "{} values changed, in {} {intents}", n(changed.length), n(intents.size));
    return changed;
  };
  async function linkValuesOpen(handle, entry) {
    const title = entry.name || W('MassEditLinks'), cover = coverIcon(entry.cover, 'circle');
    let d = dialog(title, cover, '<p class="say dim">' + Hx('SayReadingTheIntentsThatReference1y53', "Reading the {intents} that reference @{}…", esc(handle)) + '</p>' + dlgEnd(''), {});
    d.classList.add('wide');
    d.addEventListener('close', () => d.classList.remove('wide'), { once: true });      // the next window opens at its own width
    let r = null, why = '';
    try { r = await get('/api/manage/linkvalues/' + encodeURIComponent(handle)); } catch (e) { why = e.message; }
    if (!d.open) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = why || Tx('SayNoLongerExists75oh', "@{} no longer exists", handle); return; }
    const u = r.entity, rows = r.intents, values = rows.reduce((a, p) => a + p.lines.length, 0), others = r.total !== undefined ? r.total - rows.length : 0;
    d = dialog(title, cover,
      '<div class="lvhead">' + avatar({ handle: u.handle, name: u.name, cover: u.cover }) + '<div><b>' + esc(u.name || u.handle) + '</b><div class="dim">@' + esc(u.handle) + '</div></div></div>'
      + '<p class="say dim">' + (rows.length ? Hx('SayTheValueWrittenAfterOnEachLineThatStartsWith09z1', "The value written after @{} on each line that starts with it, in the {} {intents} that reference it that you may change. Change any of them and save: each {intent} that changed is edited once, as you.", esc(u.handle), n(rows.length) + (r.more ? '+' : ''))
        : Hx('SayNoIntentThatReferencesIsYoursToChange6g2k', "No {intent} that references @{} is yours to change.", esc(u.handle)))
        + (others > 0 && !r.more ? ' ' + Hx('SayMoreReferenceItThatYouMayNotChangeOrOpen9axc', "{} more reference it that you may not change, or open.", n(others)) : '') + '</p>'
      + (values > 1 ? '<div class="lvall"><input class="field" id="lvall" maxlength="4000" autocomplete="off" placeholder="' + esc(Tx('SayOneValueForAllOfThem', "One value for all of them")) + '" aria-label="' + esc(Tx('SayOneValueForAllOfThem', "One value for all of them")) + '"><button type="button" class="btn small line" data-lvall>' + Hx('SayApplyToEveryValueShown', "Apply to every value shown") + '</button></div>' : '')
      + (rows.length > 6 ? '<input class="field lvfind" id="lvfind" type="search" autocomplete="off" placeholder="' + esc(Tx('SayFindAnIntent', "Find {an intent}")) + '" aria-label="' + esc(Tx('SayFindAnIntent', "Find {an intent}")) + '">' : '')
      + '<ul class="lvs">' + rows.map(p => lvRow(p, u.handle)).join('') + '</ul>'
      + (r.more ? '<p class="dim small" data-lvmore>' + Hx('SayReadingTheRest4gcp', "Reading the rest…") + '</p>' : '')
      + '<p class="lvn dim" aria-live="polite"></p>'
      + dlgEnd(rows.length ? Tx('SaySaveValues', "Save values") : '', false, rows.length ? pic('ApplyChanges', 'check') : ''),
      { save: 'linkvalues', entity: u.handle });
    if (r.more) lvRest(d.querySelector('form'), r.more);
    return d;
  }
  // The rest of the list comes by itself, page after page. Until it is whole, one value for all of them waits: it is for every
  // value, not for those that happen to be here.
  async function lvRest(form, before) {
    const all = form.querySelector('[data-lvall]'), say = form.querySelector('[data-lvmore]'), here = () => form.isConnected && $('dlg').open;
    if (all) all.disabled = true;
    while (before) {
      let r = null; try { r = await get('/api/manage/linkvalues/' + encodeURIComponent(form.dataset.entity) + '?before=' + encodeURIComponent(before)); } catch (err) { r = null; }
      if (!here()) return;
      if (!r || !r.ok) { if (say) say.textContent = Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
      form.querySelector('.lvs').insertAdjacentHTML('beforeend', r.intents.map(p => lvRow(p, form.dataset.entity)).join(''));
      const find = $('lvfind'); if (find && find.value) find.dispatchEvent(new Event('input', { bubbles: true }));
      before = r.more;
    }
    if (say) say.remove();
    if (all) all.disabled = false;
  }
  document.addEventListener('input', e => {
    const form = e.target.closest && e.target.closest('#dlg form[data-save="linkvalues"]');
    if (!form) return;
    if (e.target.matches('[data-lvk]')) return lvCount(form);
    if (e.target.id === 'lvfind') { const v = e.target.value.trim().toLowerCase(); form.querySelectorAll('[data-lvfind]').forEach(li => { li.hidden = !!v && !li.dataset.lvfind.includes(v); }); }
  });
  // Enter in the field for all of them puts its value in, and in the one that finds it does nothing more: it saved the whole
  // window before, with whatever had been changed until then
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('#lvall, #lvfind')) return;
    e.preventDefault();
    const all = e.target.id === 'lvall' && e.target.form.querySelector('[data-lvall]'); if (all) all.click();
  });
  document.addEventListener('click', e => {
    const form = e.target.closest && e.target.closest('#dlg form[data-save="linkvalues"]');
    if (!form || !e.target.closest('[data-lvall]')) return;    // the one value into every field shown (the find narrows them); nothing is saved yet
    const v = ($('lvall') || {}).value || '';
    form.querySelectorAll('.lvp:not([hidden]) [data-lvk]:not(:disabled)').forEach(i => { i.value = v; });
    $('dlg').dataset.dirty = '1';
    lvCount(form);
  });
  // Saving: the changed values, each with what it was when the window opened. What was saved is taken as the new start; an
  // intent left as it was says why under it, with its values still changed, to try again or put back.
  async function linkValuesSave(form, btn) {
    const changed = lvCount(form);
    if (!changed.length) { btn.disabled = false; return sayIn(form, Tx('SayNothingWasChanged', "Nothing was changed")); }
    form.querySelectorAll('.lvwhy').forEach(p => p.remove());
    const changes = changed.map(i => ({ intent: i.closest('[data-lvtag]').dataset.lvtag, k: Number(i.dataset.lvk), was: i.dataset.was, value: i.value }));
    // a few intents at a time, so any number can be saved at once and the window says how far it is
    const tags = [...new Set(changes.map(c => c.intent))], r = { ok: true, values: 0, done: 0, skipped: [] }, PART = 25, out = form.querySelector('.lvn');
    for (let at = 0; at < tags.length; at += PART) {
      const part = new Set(tags.slice(at, at + PART));
      if (out && tags.length > PART) out.textContent = Tx('SaySavingOfIntents58vx', "Saving… {} of {} {intents}", n(at), n(tags.length));
      let x = null; try { x = await post('/api/manage/linkvalues/' + encodeURIComponent(form.dataset.entity), { changes: changes.filter(c => part.has(c.intent)) }); } catch (err) { x = null; }
      if (x && x.ok) { r.values += x.values; r.done += x.done; r.skipped.push(...(x.skipped || [])); continue; }
      const why = (x && x.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again");
      if (!r.done && !r.skipped.length) { lvCount(form); btn.disabled = false; return sayIn(form, why); }
      r.skipped.push(...tags.slice(at).map(intent => ({ intent, why })));      // what was saved stays saved; the rest says why, and is there to save again
      break;
    }
    const left = new Map((r.skipped || []).map(x => [String(x.intent).toLowerCase(), x.why]));
    const said = r.values === 1 ? Tx('SaySaved1Value8i9p', "Saved 1 value") : Tx('SaySavedValuesInIntents2r7d', "Saved {} values in {} {intents}", n(r.values), n(r.done));
    if (!left.size) { $('dlg').close(); toast(r.values ? said : Tx('SayNothingWasChanged', "Nothing was changed")); return render(); }
    changed.forEach(i => { const li = i.closest('[data-lvtag]'); if (!left.has(li.dataset.lvtag.toLowerCase())) { i.value = i.value.trim(); i.dataset.was = i.value; } });
    form.querySelectorAll('[data-lvtag]').forEach(li => { const why = left.get(li.dataset.lvtag.toLowerCase()); if (why) li.insertAdjacentHTML('beforeend', '<p class="small lvwhy" role="note">' + esc(why) + '</p>'); });
    lvCount(form);
    btn.disabled = false;
    $('dlg').dataset.dirty = '1';
    sayIn(form, (r.values ? said + '. ' : '') + (left.size === 1 ? Tx('SayOneIntentWasLeftAsItWasWhyIsUnderIt8ja5', "One {intent} was left as it was: why is under it") : Tx('SayIntentsWereLeftAsTheyWereWhyIsUnderEach023p', "{} {intents} were left as they were: why is under each", n(left.size))));
    const first = form.querySelector('.lvwhy'); if (first) first.scrollIntoView({ block: 'center' });
  }
