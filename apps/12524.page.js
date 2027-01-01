  /* Photos and videos added to a form: the receipt of an expense, what is broken in a home (apps/7703504.page.js, apps/7938657.page.js). Each is sent as soon as it is chosen, sealed, so that it opens only for those who may
     read what is written with it, and stands small beside the others, where its cross takes it out again.
       photoField(key, { label, video, paper, most })   the field. `video`, `paper`: it takes a video, a PDF, too. What was added stays with its key while the page is open, however often the form is drawn again
       photosIn(key)                             the handles of those that are sent
       photosThere(key)                          answers once none of them is on its way any more
       photosGone(key)                           they are forgotten: the form was sent, or closed
       'photoschange'                            an event on that field whenever one is added, sent or taken out */
  const phAll = new Map(), phOf = key => { if (!phAll.has(key)) phAll.set(key, { list: [], said: '', how: {} }); return phAll.get(key); };
  const photosIn = key => phOf(key).list.filter(f => f.handle).map(f => f.handle);
  const photosThere = async key => { while (phOf(key).list.some(f => !f.handle)) await new Promise(done => setTimeout(done, 200)); };
  const photosGone = key => { const s = phOf(key); for (const f of s.list) if (f.url) URL.revokeObjectURL(f.url); s.list = []; phAll.delete(key); };      // (and what was still on its way is not sent)
  const photoField = (key, how) => { const s = phOf(key); s.how = how; return '<div class="phbox" data-photos="' + esc(key) + '">' + phInside(s) + '</div>'; };
  const PH_PHOTO = 'image/jpeg,image/png,image/webp,image/gif', PH_VIDEO = ',video/mp4,video/quicktime,video/webm', PH_PAPER = ',application/pdf';
  function phInside(s) {
    const { label, video, paper, most } = s.how, more = s.list.length < most;
    return (s.list.length ? '<div class="phlist">' + s.list.map((f, i) => '<figure class="phone' + (f.handle ? '' : ' wait') + '">' + (f.video || f.paper ? '<span class="phfilm">' + icon(f.paper ? 'file' : 'film') + (f.paper ? '<b>' + Hx('SayPDF5k9k', "PDF") + '</b>' : '') + '</span>' : '<img src="' + esc(f.url) + '" alt="">') + (f.handle ? '' : '<span class="phpart" role="status">' + f.part + '%</span>')
      + '<button type="button" class="phx" data-phout="' + i + '" aria-label="' + Hx('SayTakeItOut', "Take it out") + '">' + icon('times') + '</button></figure>').join('') + '</div>' : '')
      + (!SITE.uploads ? '<p class="hint">' + Hx('SayPhotosCannotBeSentOnThisSiteYet', "Photos cannot be sent on this {site} yet") + '</p>' : more ? '<label class="btn line phadd' + (s.list.length ? ' small' : '') + '">' + icon('image') + ' ' + (s.list.length ? Hx('SayAddAnother', "Add another") : label) + '<input type="file" accept="' + PH_PHOTO + (video ? PH_VIDEO : '') + (paper ? PH_PAPER : '') + '" multiple data-phfile></label>' : '')
      + (s.said ? '<p class="exsay bad" role="status">' + esc(s.said) + '</p>' : '');
  }
  function phPut(key, s, said = '') {
    if (phAll.get(key) !== s) return; s.said = said; const box = document.querySelector('[data-photos="' + CSS.escape(key) + '"]'); if (!box) return;
    box.innerHTML = phInside(s); box.dispatchEvent(new CustomEvent('photoschange', { bubbles: true }));
  }
  async function phAdd(key, files) {
    const s = phOf(key), lim = SITE.uploads, { video, paper: takes, most } = s.how, mine = []; let bad = ''; if (!lim) return;
    for (const file of files) {
      const film = /^video\//.test(file.type), paper = file.type === 'application/pdf'; if (!/^image\//.test(file.type) && !(film && video) && !(paper && takes)) { bad = video ? Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video") : takes ? Tx('SayThatIsNotAPhotoOrAPDF02xx', "That is not a photo or a PDF") : Tx('SayThatIsNotAPhoto', "That is not a photo"); continue; }
      if (s.list.length >= most) { bad = Tx('SayUpToCanBeAdded2ct7', "Up to {} can be added", n(most)); break; } const f = { name: file.name, url: film || paper ? '' : URL.createObjectURL(file), video: film, paper, part: 0, handle: '', file }; s.list.push(f); mine.push(f);
    }
    phPut(key, s, bad);
    for (const f of mine) {                                   // one after another, each until it is there or taken out
      if (!s.list.includes(f)) continue; const out = said => { s.list = s.list.filter(x => x !== f); if (f.url) URL.revokeObjectURL(f.url); phPut(key, s, said); }, large = f.video ? lim.video : lim.photo, blob = f.video || f.paper ? f.file : await smaller(f.file); if (!s.list.includes(f)) continue;      // (taken out while it was made smaller)
      if (blob.size > large) { out(Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", sizeOf(large))); continue; }
      const r = await sendFile(blob, part => { f.part = Math.round(part * 100); const at = document.querySelectorAll('[data-photos="' + CSS.escape(key) + '"] .phone')[s.list.indexOf(f)], says = at && at.querySelector('.phpart'); if (says) says.textContent = f.part + '%'; }, true, false, f.paper);
      if (!s.list.includes(f)) continue; if (!r || !r.ok) { out((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); continue; } f.handle = r.handle; f.file = null; phPut(key, s, s.said);
    }
  }
  document.addEventListener('change', e => { if (!e.target.matches || !e.target.matches('[data-phfile]')) return; const files = [...e.target.files], key = e.target.closest('[data-photos]').dataset.photos; e.target.value = ''; phAdd(key, files); });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-phout]'); if (!b) return; e.preventDefault(); const key = b.closest('[data-photos]').dataset.photos, s = phOf(key), f = s.list[Number(b.dataset.phout)];
    if (!f || !(await sure(Tx('SayTakeOutOfThisForm0fe5', "Take {} out of this {form}?", f.name), Tx('SayTakeItOut', "Take it out"))) || !s.list.includes(f)) return;
    s.list.splice(s.list.indexOf(f), 1); if (f.url) URL.revokeObjectURL(f.url); if (phAll.get(key) === s) phPut(key, s);
  });
