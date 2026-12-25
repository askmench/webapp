  /* ---------- an entity's cover: typed, picked or sent ----------
     The picture of an entity is one line: an emoji, icon classes ("far fa-unicorn"), the address of an image, or a reference to
     an entity that stands for a photo. The field shows what the line draws as it is typed, and three buttons fill it in: an
     emoji from the full set, a sample icon to learn the form from, and a photo, which is sent, becomes an entity of its own
     (or is found, if the ledger has that file already) and is referenced here as @thatUser. */
  const cvUrls = new Map();                                  // "@handle" → the picture it stands for, as far as this page has learned
  const coverField = (id, u, pictures) => fl(id, W('entitycover'), '<span class="coverin"><span class="cvp" id="' + id + '_p">' + avatar(u) + '</span><input class="field" id="' + id + '" name="cover" data-cover value="' + esc(u.coverRef || u.cover || '') + '" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayAnEmojiAnIconAPhoto9zwx', "An emoji, an icon, a photo") + '"></span>')
    + '<div class="cvset" data-for="' + id + '"><div class="cvtools">' + menuChoices('CoverKinds').filter(e => e.key !== 'upload' || (ME && SITE.uploads)).map(e => '<button type="button" class="btn line small" data-cv="' + e.key + '"' + (e.key === 'emoji' ? ' aria-expanded="false"' : '') + '>' + (e.key === 'upload' ? coverIcon(e.cover, 'image') + ' ' : '') + esc(e.name) + '</button>').join('')
    + (ME && SITE.uploads ? '<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden data-cvfile>' : '') + '</div>'
    + '<p class="cvsay" role="status" aria-live="polite">' + (pictures ? Hx('SayOrTypeOneAnEmojiIconClassesAndTheHandleOfAPh8buu', "Or type one: an emoji, icon classes, @ and the {handle} of a photo, or the https address of an image.") : Hx('SayOrTypeOneAnEmojiIconClassesOrAndTheHandleOfA1bhg', "Or type one: an emoji, icon classes, or @ and the {handle} of a photo.")) + '</p><div class="cvemo" hidden></div></div>';
  async function coverShow(input) {                          // draw what the line stands for, beside it
    const box = $(input.id + '_p'); if (!box) return;
    const v = input.value.trim(), name = ((input.form && input.form.elements.name) || {}).value || '?', low = v.toLowerCase();
    if (/^@[A-Za-z0-9]{1,55}$/.test(v)) {
      if (!cvUrls.has(low)) { let r = null; try { r = await get('/api/glance?entity=' + encodeURIComponent(v.slice(1))); } catch (e) { /* drawn as unknown */ } cvUrls.set(low, r && /^https:\/\//.test(r.cover || '') ? r.cover : ''); if (input.value.trim().toLowerCase() !== low) return; }
      box.innerHTML = avatar({ cover: cvUrls.get(low), name }); return;
    }
    box.innerHTML = avatar({ cover: v, name });
  }
  function coverSet(input, value, say, auto = false) { if (!auto) { delete input.dataset.auto; input.dataset.mine = '1'; } input.value = value; coverShow(input); const set = document.querySelector('.cvset[data-for="' + input.id + '"]'); if (set && say) set.querySelector('.cvsay').innerHTML = say; }
  function cvEmoList(box, query) {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean), hits = [];
    for (const g of EMO.data) for (const e of g.e) { if (!words.length || words.every(w => (e[1] + ' ' + e[2]).includes(w))) hits.push(e); if (hits.length >= 240) break; }
    box.querySelector('.cvgrid').innerHTML = hits.length ? hits.map(emoBtn).join('') : '<p class="dim">' + Hx('SayNoEmojiIsCalledThat066a', "No emoji is called that.") + '</p>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-cv]'), set = e.target.closest('.cvset'); if (!set) return;
    const input = $(set.dataset.for), emo = set.querySelector('.cvemo'), say = t => { set.querySelector('.cvsay').innerHTML = t; };
    const pick = e.target.closest('.cvemo [data-e]');
    if (pick) { e.preventDefault(); emo.hidden = true; set.querySelector('[data-cv=emoji]').setAttribute('aria-expanded', 'false'); coverSet(input, pick.dataset.e, Hx('SayAnEmojiIsThePictureAsItIs8ncx', "An emoji is the picture as it is.")); return input.focus(); }
    if (!b) return;
    e.preventDefault();
    if (b.dataset.cv === 'emoji') {
      if (!emo.hidden) { emo.hidden = true; return b.setAttribute('aria-expanded', 'false'); }
      emo.hidden = false; b.setAttribute('aria-expanded', 'true');
      if (!EMO.data) { emo.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { EMO.data = await (await fetch('/emoji.json')).json(); } catch (err) { emo.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
      emo.innerHTML = '<input class="field" type="search" data-cvq placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off"><div class="emogrid cvgrid"></div>';
      cvEmoList(emo, ''); emo.querySelector('[data-cvq]').focus();
    } else if (b.dataset.cv === 'icon') {
      coverSet(input, 'far fa-unicorn', Mx('SayAFontAwesomeIconIsWrittenAsAStyleAndANameFar9l21', "{A Font Awesome} icon is written as a style and a name: <code>far</code> (regular; also <code>fas</code> solid, <code>fal</code> light, <code>fad</code> duotone), then <code>fa-</code> and the icon. Change <code>unicorn</code> to any name from {}fontawesome.com{}.", '<a href="https://fontawesome.com/search" target="_blank" rel="noopener">', '</a>') + (kit ? '' : ' ' + Hx('SayTheIconSetHasNotLoadedHereSoThePreviewShowsA5ayr', "The icon set has not loaded here, so the preview shows a letter.")));
      input.focus(); input.setSelectionRange(7, input.value.length);
    } else if (b.dataset.cv === 'upload') set.querySelector('[data-cvfile]').click();
  });
  document.addEventListener('change', async e => {
    if (!e.target.matches('[data-cvfile]') || !e.target.files.length) return;
    const set = e.target.closest('.cvset'), input = $(set.dataset.for), f = e.target.files[0], lim = SITE.uploads, say = t => { set.querySelector('.cvsay').textContent = t; };
    e.target.value = '';
    if (!lim || !/^image\//.test(f.type)) return say(Tx('SayACoverIsAPhotoJPEGPNGWebPOrGIF6zwl', "A cover is a photo: JPEG, PNG, WebP or GIF."));
    say('Preparing…'); const blob = await smaller(f);
    if (blob.size > lim.photo) return say(Tx('SayThatPhotoIsTooLargeUpTo1c1e', "That photo is too large: up to {}", sizeOf(lim.photo)));
    const r = await sendFile(blob, part => say(Tx('SaySending6948', "Sending: {}%", (Math.round(part * 100)))));
    if (!r.ok) return say(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    cvUrls.set(('@' + r.handle).toLowerCase(), r.url);
    coverSet(input, '@' + r.handle, Hx('SayAndTheCoverReferencesIt1hoy', "{}, and the cover references it.", (r.created ? Hx('SayThePhotoIsNowTheEntity6egq', "The photo is now the {entity} {}", '<b>@' + esc(r.handle) + '</b>') : Hx('SayTheLedgerHadThisPhotoAlreadyAs6k9f', "The {ledger} had this photo already, as {}", '<b>@' + esc(r.handle) + '</b>'))));
  });
  document.addEventListener('input', e => {
    if (e.target.matches('[data-cvq]')) return cvEmoList(e.target.closest('.cvemo'), e.target.value);
    if (e.target.matches('[data-cover]')) coverShow(e.target);
    if (e.target.name === 'name' && e.target.form) { const c = e.target.form.querySelector('[data-cover]'); if (c) coverShow(c); }
  });
  /* A new entity, a new space, a new member: the name is typed first. Moving on from it, the handle is made from it (one
     nobody has, from the ledger) and a picture is suggested for it: the emoji whose name or words best match the name's
     words, or else a Font Awesome icon of the same word. Neither is touched once the person has changed it, and the
     description is always theirs to write. No AI is asked: the matching is by words. A handle is letters and digits
     only, after an @ that stays. */
  const FA_WORDS = ['house', 'home', 'building', 'city', 'campground', 'tent', 'tree', 'leaf', 'seedling', 'sun', 'moon', 'star', 'fire', 'water', 'bolt', 'snowflake', 'mountain', 'umbrella-beach',
    'music', 'guitar', 'headphones', 'microphone', 'film', 'camera', 'image', 'palette', 'paintbrush', 'book', 'graduation-cap', 'school', 'pen', 'code', 'laptop', 'robot', 'microchip', 'server', 'database',
    'briefcase', 'chart-line', 'money-bill', 'coins', 'wallet', 'credit-card', 'store', 'cart-shopping', 'gift', 'tag', 'truck', 'car', 'bicycle', 'plane', 'ship', 'train', 'rocket', 'globe', 'map', 'compass',
    'utensils', 'mug-hot', 'pizza-slice', 'burger', 'wine-glass', 'cake-candles', 'heart', 'hand-holding-heart', 'users', 'user', 'people-group', 'child', 'baby', 'paw', 'dog', 'cat', 'horse', 'fish', 'dove',
    'hospital', 'stethoscope', 'pills', 'dumbbell', 'futbol', 'basketball', 'gamepad', 'dice', 'trophy', 'medal', 'flag', 'calendar', 'clock', 'bell', 'envelope', 'phone', 'comments', 'bullhorn', 'newspaper',
    'scale-balanced', 'gavel', 'shield', 'lock', 'key', 'wrench', 'hammer', 'screwdriver-wrench', 'broom', 'soap', 'bed', 'couch', 'church', 'mosque', 'synagogue', 'landmark', 'flask', 'atom', 'dna', 'brain',
    'lightbulb', 'puzzle-piece', 'list-check', 'folder', 'box', 'warehouse', 'industry', 'tractor', 'seedling', 'recycle'];
  const FA_ALSO = { garden: 'seedling', plant: 'seedling', plants: 'seedling', farm: 'tractor', food: 'utensils', kitchen: 'utensils', restaurant: 'utensils', cafe: 'mug-hot', coffee: 'mug-hot', team: 'users', crew: 'users',
    group: 'people-group', family: 'people-group', friends: 'users', community: 'people-group', camp: 'campground', festival: 'campground', money: 'money-bill', finance: 'chart-line', sales: 'chart-line', shop: 'store',
    travel: 'plane', trip: 'plane', beach: 'umbrella-beach', health: 'stethoscope', doctor: 'stethoscope', gym: 'dumbbell', fitness: 'dumbbell', sport: 'futbol', soccer: 'futbol', game: 'gamepad', games: 'gamepad',
    law: 'scale-balanced', legal: 'gavel', security: 'shield', tech: 'microchip', software: 'code', dev: 'code', ai: 'robot', news: 'newspaper', mail: 'envelope', chat: 'comments', clean: 'broom', cleaning: 'broom',
    repair: 'screwdriver-wrench', maintenance: 'screwdriver-wrench', rental: 'key', rentals: 'key', property: 'building', properties: 'building', hotel: 'bed', host: 'house', art: 'palette', design: 'paintbrush',
    photo: 'camera', video: 'film', learn: 'graduation-cap', class: 'school', idea: 'lightbulb', ideas: 'lightbulb', science: 'flask', research: 'flask', tasks: 'list-check', todo: 'list-check', party: 'cake-candles' };
  const STOP = new Set(['the', 'and', 'for', 'with', 'our', 'your', 'my', 'of', 'a', 'an', 'to', 'in', 'on', 'at', 'by', 'team', 'space', 'inc', 'ltd', 'llc', 'co', 'club']);
  const nameWords = name => String(name).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !/^\d+$/.test(w));
  async function pictureFor(name) {
    const words = nameWords(name), keep = words.filter(w => !STOP.has(w)), use = keep.length ? keep : words;
    if (!use.length) return '';
    if (!EMO.data) { try { EMO.data = await (await fetch('/emoji.json')).json(); } catch (e) { EMO.data = null; } }
    let best = null, score = 0;
    if (EMO.data) for (const g of EMO.data) { if (/flags|symbols/i.test(g.g)) continue;
      for (const e of g.e) { if (/skin tone/.test(e[1])) continue;
        const nm = e[1].toLowerCase().split(/[^a-z0-9]+/), kw = e[2].toLowerCase().split(/\s+/); let sc = 0;
        use.forEach((w, i) => { const lead = i === 0 ? 1.2 : 1; if (nm.includes(w)) sc += 4 * lead; else if (kw.includes(w)) sc += 2.5 * lead; else if (w.length > 3 && (nm.some(x => x.startsWith(w) || w.startsWith(x) && x.length > 3))) sc += 1.5 * lead; });
        if (/smileys/i.test(g.g) && !use.some(w => nm.includes(w))) sc *= 0.5;      // a face or a heart that only lists the word among many: a weak match
        if (sc > score) { score = sc; best = e[0]; } } }
    if (best && score >= 2.5) return best;
    for (const w of use) { if (FA_ALSO[w]) return 'far fa-' + FA_ALSO[w]; const hit = FA_WORDS.find(f => f === w || f.split('-').includes(w) || f === w.replace(/s$/, '')); if (hit) return 'far fa-' + hit; }
    return best && score >= 1.5 ? best : '';
  }
  async function fromName(nameBox) {
    const form = nameBox.form; if (!form) return;
    const name = nameBox.value.trim(), handle = form.querySelector('[data-handle], #jhandle'), cover = form.querySelector('[data-cover]');
    if (!name) return;
    if (handle && (!handle.value.trim() || handle.dataset.auto === '1') && !(handle.dataset.was)) {
      const r = await ask('/api/handle?name=' + encodeURIComponent(name)).catch(() => null);
      if (r && r.handle && nameBox.value.trim() === name && (!handle.value.trim() || handle.dataset.auto === '1')) { handle.value = r.handle; handle.dataset.auto = '1'; handle.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    if (cover && (!cover.value.trim() || cover.dataset.auto === '1' || cover.value === 'far fa-folder-open' && !cover.dataset.mine)) {
      const pic = await pictureFor(name);
      if (pic && nameBox.value.trim() === name) { cover.dataset.auto = '1'; coverSet(cover, pic, Hx('SaySuggestedFromTheNameChooseAnotherIfYouLike7ve4', "Suggested from the name: {}. Choose another if you like.", (pic.startsWith('far ') ? Hx('SayTheIcon10dx', "the icon {}", '<code>' + esc(pic) + '</code>') : Hx('SayTheEmoji4i6h', "the emoji {}", esc(pic)))), true); }
    }
  }
  document.addEventListener('change', e => { const t = e.target; if (t.form && (t.id === 'nu_name' || t.id === 'jname')) fromName(t); });
  document.addEventListener('focusin', e => { const t = e.target; if (t.matches && t.matches('[data-handle], #jhandle') && t.form && !t.value.trim()) { const n = t.form.querySelector('#nu_name, #jname'); if (n && n.value.trim()) fromName(n); } });
  document.addEventListener('input', e => {
    const t = e.target; if (!t.matches) return;
    if (t.matches('[data-handle]') && e.isTrusted) { const clean = t.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== t.value) { const at = Math.max(0, t.selectionStart - (t.value.length - clean.length)); t.value = clean; t.setSelectionRange(at, at); } delete t.dataset.auto; }
    if (t.id === 'jhandle' && e.isTrusted) delete t.dataset.auto;
    if (t.matches('[data-cover]') && e.isTrusted) { delete t.dataset.auto; t.dataset.mine = '1'; }
  }, true);
  // a handle, checked against every handle on the ledger while it is typed
  let hWait = 0, hTurn = 0;
  document.addEventListener('input', e => {
    const box = e.target; if (!box.matches || !box.matches('[data-handle]')) return;
    const out = (box.closest('.tagin') || box).parentElement.querySelector('.hsay'), v = box.value.trim().replace(/^@/, ''), mine = ++hTurn;
    if (!out) return;
    clearTimeout(hWait); out.className = 'hsay'; out.textContent = '';
    if (!v || v.toLowerCase() === (box.dataset.was || '').toLowerCase()) return;
    hWait = setTimeout(async () => {
      let r = null; try { r = await get('/api/names?kind=entities&q=' + encodeURIComponent(v)); } catch (err) { return; }
      if (mine !== hTurn || !r) return;
      out.className = 'hsay ' + (!r.valid ? 'no' : r.entities.taken ? 'no' : 'yes');
      out.textContent = !r.valid ? r.why : r.entities.taken ? Tx('SayIsTaken0p99', "@{} is taken", r.entities.taken.handle) + (r.entities.taken.name ? Tx('SayBy8cx2', ", by {}", r.entities.taken.name) : '') : Tx('SayIsAvailable4inf', "@{} is available", r.name);
    }, 140);
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('#dlg form');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.save, d = new FormData(form), btn = form.querySelector('[type=submit]');
    if (!kind || !btn || btn.disabled) return;
    btn.disabled = true; sayIn(form, '');
    try {
      if (kind === 'linkvalues') return await linkValuesSave(form, btn);
      if (kind === 'merge') return await mergeSave(form, btn);
      if (kind === 'newspace') {
        const r = await post('/api/spaces', { do: 'new', name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio') });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close(); toast(Tx('SayNewSpace', "New {space}"), '/@' + r.handle, '@' + r.handle); return go(urlOf('tasks') + '?ws=' + encodeURIComponent(r.handle));
      }
      if (kind === 'newentity') {
        const r = await post('/api/manage/entity', { name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio'), under: form.dataset.of ? { of: form.dataset.of, side: form.dataset.side } : null,
          copyOf: form.dataset.copyof || undefined });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close();
        if (form.dataset.copyof) {                         // a copy: what came with it, and the copy opened
          const nc = r.notCopied || {}, left = (nc.views || 0) + (nc.contact || 0) + (nc.private || 0) + (nc.gone || 0);
          toast(Tx('SayCopiedAsWithLinks0xyy', "Copied @{} as @{}, with {} {links}", form.dataset.copyof, r.handle, n(r.copied || 0)) + (left ? ' ' + Tx('SayNotCopiedViewsContactDetailsPrivateValues651c', "({} not copied: views, contact details, {private values})", n(left)) : ''));
          return go('/@' + r.handle);
        }
        render(); toast(W('NewEntity'), '/@' + r.handle, '@' + r.handle); return;
      }
      if (kind === 'bulk') { const r = await bulkSend(form, d); if (!r.ok) { btn.disabled = false; sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); } return; }
      if (kind === 'report') {
        const r = await post('/api/report', { intent: form.dataset.intent, entity: form.dataset.entity, reason: d.get('reason') });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close();
        return toast(Tx('SayReportedToTheModerators23f5', "Reported {} to the moderators", r.reported));
      }
      const body = kind === 'entity' ? { handle: d.get('handle'), name: d.get('name'), cover: d.get('cover'), bio: d.get('bio'),
          ...(form.dataset.link ? { link: { id: form.dataset.link, type: d.get('ltype'), value: d.get('lvalue'), num: d.get('lnum') } } : {}) }
        : { confirm: d.get('confirm') || (kind === 'removeEntity' || kind === 'removeIntent' ? 'asked' : '') };      // the window that asked is the confirmation; a large removal also has the name typed
      const changed = kind === 'entity' ? dpRead(form) : null;
      if (changed) body.profile = changed;
      if (kind === 'entity') { const also = await relPicked(form); if (!also) { btn.disabled = false; return sayIn(form, Tx('SayLookThroughWhatChangesWithItThenSaveAgain5kg4', "Look through what changes with it, then save again")); } if (also.length) body.also = also; }      // what takes its name from this one, or says it (page/related.js)
      let r = await post(kind === 'entity' ? '/api/manage/entity/' + form.dataset.id : kind === 'unlink' ? '/api/manage/link/' + form.dataset.id + '/remove'
        : '/api/manage/' + (kind === 'removeEntity' ? 'entity/' : 'intent/') + form.dataset.id + '/remove', body);
      if (!r.ok && r.ask && changed) {                           // answers were given up: named, and asked once more before they are taken off the ledger
        if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
        r = await post('/api/manage/entity/' + form.dataset.id, { ...body, profile: { ...changed, sure: true } });
      }
      if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      $('dlg').close();
      const [name, arg] = route();
      if (kind === 'entity') {
        toast(!r.chains ? Tx('SayNothingWasChanged', "Nothing was changed") : !r.also ? W('Updated') : (r.also.names + r.also.texts === 1 ? Tx('SayRenamedAnd1MoreWithIt7lvm', "Renamed, and 1 more with it") : Tx('SayRenamedAndMoreWithIt6yta', "Renamed, and {} more with it", n(r.also.names + r.also.texts))) + (r.also.left.length ? '. ' + Tx('SayNotChanged6wvn', "Not changed: {}", r.also.left.join(', ')) : ''));
        if (ME && ME.id === r.id) { const me = await ask('/api/me'); if (me) ME = me.entity || null; chrome(name); }
        if (name === 'entity' && String(arg).toLowerCase() === String(form.dataset.was).toLowerCase() && r.handle !== form.dataset.was) history.replaceState(null, '', '/@' + r.handle + location.search);
        return render();
      }
      toast(kind === 'unlink' ? W('Updated') : Tx('SayWasRemoved6f33', "{} was removed", r.name));
      // the page of what was just removed has nothing left to show: go back to where the reader came from, or home
      if ((kind === 'removeEntity' && name === 'entity' && '@' + String(arg).toLowerCase() === String(r.name).toLowerCase()) || (kind === 'removeIntent' && name === 'intent' && '#' + String(arg).toLowerCase() === String(r.name).toLowerCase())) return go(views.backHref || '/');
      render();
    } catch (err) { btn.disabled = false; sayIn(form, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

