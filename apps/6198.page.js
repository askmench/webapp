  /* ---------- an entity's cover: typed, picked or sent ----------
     The picture of an entity is one line: an emoji, icon classes ("far fa-unicorn"), the address of an image, or a reference to
     an entity that stands for a photo. The field shows what the line draws as it is typed, and three buttons fill it in: an
     emoji from the full set, a sample icon to learn the form from, and a photo, which is sent, becomes an entity of its own
     (or is found, if Mench has that file already) and is referenced here as @thatUser. */
  const cvUrls = new Map();                                  // "@handle" → the picture it stands for, as far as this page has learned
  const coverField = (id, u, pictures) => fl(id, W('entitycover'), '<span class="coverin"><span class="cvp" id="' + id + '_p">' + avatar(u) + '</span><input class="field" id="' + id + '" name="cover" data-cover value="' + esc(u.coverRef || u.cover || '') + '" maxlength="' + longest('CharactersInTheAddressOfAWebPage') + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayAnEmojiAnIconAPhoto9zwx', "An emoji, an icon, a photo") + '"></span>')
    + '<div class="cvset" data-for="' + id + '"><div class="cvtools">' + menuChoices('CoverKinds').filter(e => e.key !== 'upload' || (ME && SITE.uploads)).map(e => '<button type="button" class="btn line small" data-cv="' + e.key + '"' + (e.key === 'emoji' ? ' aria-expanded="false"' : '') + '>' + (e.key === 'upload' ? coverIcon(e.cover, 'image') + ' ' : '') + esc(e.name) + '</button>').join('')
    + (ME && SITE.uploads ? '<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden data-cvsend>' : '') + '</div>'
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
    for (const g of EMO.data) for (const e of g.e) { if (emoSays(e, words)) hits.push(e); if (hits.length >= 240) break; }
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
      if (!EMO.data) { emo.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { await emoLoad(); } catch (err) { emo.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
      emo.innerHTML = '<input class="field" type="search" data-cvq placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off"><div class="emogrid cvgrid"></div>';
      cvEmoList(emo, ''); emo.querySelector('[data-cvq]').focus();
    } else if (b.dataset.cv === 'icon') {
      coverSet(input, 'far fa-unicorn', Mx('SayAFontAwesomeIconIsWrittenAsAStyleAndANameFar9l21', "{A Font Awesome} icon is written as a style and a name: <code>far</code> (regular; also <code>fas</code> solid, <code>fal</code> light, <code>fad</code> duotone), then <code>fa-</code> and the icon. Change <code>unicorn</code> to any name from {}fontawesome.com{}.", '<a href="https://fontawesome.com/search" target="_blank" rel="noopener">', '</a>') + (kit ? '' : ' ' + Hx('SayTheIconSetHasNotLoadedHereSoThePreviewShowsA5ayr', "The icon set has not loaded here, so the preview shows a letter.")));
      input.focus(); input.setSelectionRange(7, input.value.length);
    } else if (b.dataset.cv === 'upload') set.querySelector('[data-cvsend]').click();
  });
  document.addEventListener('change', async e => {
    if (!e.target.matches('[data-cvsend]') || !e.target.files.length) return;
    const set = e.target.closest('.cvset'), input = $(set.dataset.for), f = e.target.files[0], lim = SITE.uploads, say = t => { set.querySelector('.cvsay').textContent = t; };
    e.target.value = '';
    if (!lim || !/^image\//.test(f.type)) return say(Tx('SayACoverIsAPhotoJPEGPNGWebPOrGIF6zwl', "A cover is a photo: JPEG, PNG, WebP or GIF."));
    say('Preparing…'); const blob = await smaller(f);
    if (blob.size > lim.photo) return say(Tx('SayThatPhotoIsTooLargeUpTo1c1e', "That photo is too large: up to {}", sizeOf(lim.photo)));
    const r = await sendFile(blob, part => say(Tx('SaySending6948', "Sending: {}%", (Math.round(part * 100)))));
    if (!r.ok) return say(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    cvUrls.set(('@' + r.handle).toLowerCase(), r.url);
    coverSet(input, '@' + r.handle, Hx('SayAndTheCoverReferencesIt1hoy', "{}, and the cover references it.", (r.created ? Hx('SayThePhotoIsNowTheEntity6egq', "The photo is now the {entity} {}", '<b>@' + esc(r.handle) + '</b>') : Hx('SayMenchHadThisPhotoAlreadyAs9368', "{Mench} had this photo already, as {}", '<b>@' + esc(r.handle) + '</b>'))));
  });
  document.addEventListener('input', e => {
    if (e.target.matches('[data-cvq]')) return cvEmoList(e.target.closest('.cvemo'), e.target.value);
    if (e.target.matches('[data-cover]')) coverShow(e.target);
    if (e.target.name === 'name' && e.target.form) { const c = e.target.form.querySelector('[data-cover]'); if (c) coverShow(c); }
  });
  /* A new entity, a new space, a new member: the name is typed first. Moving on from it, the handle is made from it (one
     nobody has, from Mench) and a picture is suggested for it: the emoji whose name or words best match the name's
     words, or else a Font Awesome icon of the same word. Neither is touched once the person has changed it, and the
     description is always theirs to write. No AI is asked: the matching is by words. A handle is letters and digits
     only, after an @ that stays. */
  async function pictureFor(use, icon) {                     // use: the words of the name that say how the thing looks; icon: the one they ask for (apps/3898679.iconfor.js)
    if (!use.length) return '';
    await emoLoad().catch(() => {});
    let best = null, score = 0;
    if (EMO.data) for (const g of EMO.data) { if (['Flags', 'Symbols'].includes(g.g)) continue;
      for (const e of g.e) {
        const nm = e[1].toLowerCase().split(/[^a-z0-9]+/), kw = e[2].toLowerCase().split(/\s+/); let sc = 0;
        use.forEach((w, i) => { const lead = i === 0 ? 1.2 : 1; if (nm.includes(w)) sc += 4 * lead; else if (kw.includes(w)) sc += 2.5 * lead; else if (w.length > 3 && (nm.some(x => x.startsWith(w) || w.startsWith(x) && x.length > 3))) sc += 1.5 * lead; });
        if (g.g === 'Smileys & Emotion' && !use.some(w => nm.includes(w))) sc *= 0.5;      // a face or a heart that only lists the word among many: a weak match
        if (sc > score) { score = sc; best = e[0]; } } }
    return best && score >= 2.5 ? best : icon || (best && score >= 1.5 ? best : '');
  }
  async function fromName(nameBox) {
    const form = nameBox.form; if (!form) return;
    const name = nameBox.value.trim(), handle = form.querySelector('[data-handle], #jhandle'), cover = form.querySelector('[data-cover]');
    const named = handle && (!handle.value.trim() || handle.dataset.auto === '1') && !(handle.dataset.was), drawn = cover && (!cover.value.trim() || cover.dataset.auto === '1' || cover.value === (word('PictureOfASpace') || {}).cover && !cover.dataset.mine);
    const r = name && (named || drawn) ? await ask('/api/handle?name=' + encodeURIComponent(name)).catch(() => null) : null; if (!r) return;
    if (named && r.handle && nameBox.value.trim() === name && (!handle.value.trim() || handle.dataset.auto === '1')) { handle.value = r.handle; handle.dataset.auto = '1'; handle.dispatchEvent(new Event('input', { bubbles: true })); }
    if (drawn) {
      const pic = await pictureFor(r.words || [], r.icon || '');
      if (pic && nameBox.value.trim() === name) { cover.dataset.auto = '1'; coverSet(cover, pic, Hx('SaySuggestedFromTheNameChooseAnotherIfYouLike7ve4', "Suggested from the name: {}. Choose another if you like.", (pic.startsWith('far ') ? Hx('SayTheIcon10dx', "the icon {}", '<code>' + esc(pic) + '</code>') : Hx('SayTheEmoji4i6h', "the emoji {}", esc(pic)))), true); }
    }
  }
  document.addEventListener('change', e => { const t = e.target; if (t.form && t.id === 'nu_name') fromName(t); });
  document.addEventListener('focusin', e => { const t = e.target; if (t.matches && t.matches('[data-handle]') && t.form && !t.value.trim()) { const n = t.form.querySelector('#nu_name'); if (n && n.value.trim()) fromName(n); } });
  document.addEventListener('input', e => {
    const t = e.target; if (!t.matches) return;
    if (t.matches('[data-handle]') && e.isTrusted) { const clean = t.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== t.value) { const at = Math.max(0, t.selectionStart - (t.value.length - clean.length)); t.value = clean; t.setSelectionRange(at, at); } delete t.dataset.auto; }
    if (t.matches('[data-cover]') && e.isTrusted) { delete t.dataset.auto; t.dataset.mine = '1'; }
  }, true);
  // a handle, checked against every handle on Mench while it is typed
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
