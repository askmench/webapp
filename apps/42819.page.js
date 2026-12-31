  // A new entity, written by the member who makes it, in a window of its own. Opened from a list of entities it is placed
  // there too.
  function newEntity(under, from) {
    if (!ME) return;
    dialog(W('NewEntity'), pic('NewEntity', 'user'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" value="' + esc(from ? Tx('SayCopy4hip', "{} copy", from.name).slice(0, longest('CharactersInAName')) : '') + '" maxlength="' + longest('CharactersInAName') + '" autocomplete="off" required>')
      + fl('nu_handle', W('entityhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Hx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', from ? { cover: from.cover, coverRef: from.coverRef, name: from.name } : { cover: '', name: '' }, true)
      + fl('nu_bio', W('EntityBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="' + longest('CharactersInADescription') + '">' + esc(from ? from.bio || '' : '') + '</textarea>')
      // Duplicate: the copy takes the original's links to other entities with it
      + (from && from.handle ? '<p class="say dim">' + Hx('SaySavingAlsoCopiesEveryLinkHasToOtherEntitiesW2ici', "Saving also copies every {link} @{} has to other {entities}, with its value: who follows it, whom it follows, the lists it is in and the {entities} under it. Not copied: its views, the {intents} that reference it, its email and phone number, and {private values}.", esc(from.handle)) + '</p>' : '')
      + dlgEnd(W('NewEntity')), { save: 'newentity', of: under ? under.of : '', side: under ? under.side : '', copyof: from && from.handle ? from.handle : '' });
  }
  saves.newentity = async (form, d) => {
    const r = await post('/api/manage/entity', { name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio'), under: form.dataset.of ? { of: form.dataset.of, side: form.dataset.side } : null, copyOf: form.dataset.copyof || undefined });
    if (!r.ok) return r.error || '';
    $('dlg').close();
    if (!form.dataset.copyof) { render(); toast(W('NewEntity'), '/@' + r.handle, '@' + r.handle); return; }
    const nc = r.notCopied || {}, left = (nc.views || 0) + (nc.contact || 0) + (nc.private || 0) + (nc.gone || 0);      // a copy: what came with it, and the copy opened
    toast(Tx('SayCopiedAsWithLinks0xyy', "Copied @{} as @{}, with {} {links}", form.dataset.copyof, r.handle, n(r.copied || 0)) + (left ? ' ' + Tx('SayNotCopiedViewsContactDetailsPrivateValues651c', "({} not copied: views, contact details, {private values})", n(left)) : ''));
    go('/@' + r.handle);
  };
