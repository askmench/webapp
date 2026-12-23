  /* Presentation (the ledger's own app @presentation, brought to life on 12 December): a post's whole tree as slides, one
     post a slide, in the order the tree is read. Arrow keys, the space bar, the two buttons or a swipe move through it. */
  const pres = { tag: '', i: 0, n: 0, x: null };
  const presShow = i => { const box = $('pres'); if (!box) return; pres.i = Math.max(0, Math.min(pres.n - 1, i));
    box.querySelectorAll('.psl').forEach((s, j) => { s.hidden = j !== pres.i; if (s.hidden) s.querySelectorAll('video, audio').forEach(v => v.pause()); });
    const c = $('presn'); if (c) c.textContent = (pres.i + 1) + ' / ' + pres.n;
    const bar = $('presat'); if (bar) bar.style.width = (pres.n > 1 ? pres.i / (pres.n - 1) * 100 : 100) + '%';
    box.querySelectorAll('[data-pnav="-1"]').forEach(b => { b.disabled = pres.i === 0; }); box.querySelectorAll('[data-pnav="1"]').forEach(b => { b.disabled = pres.i >= pres.n - 1; }); };
  document.addEventListener('click', e => { if (!$('pres')) return;
    const b = e.target.closest('[data-pnav]'); if (b) { presShow(pres.i + Number(b.dataset.pnav)); return; }
    if (e.target.closest('[data-pfull]')) { const el = $('pres'); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); } });
  document.addEventListener('keydown', e => { if (!$('pres') || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target && e.target.tagName) || '')) return;
    const k = e.key; if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); presShow(pres.i + 1); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); presShow(pres.i - 1); } else if (k === 'Home') presShow(0); else if (k === 'End') presShow(pres.n - 1); });
  document.addEventListener('touchstart', e => { pres.x = e.target.closest && e.target.closest('#pres') ? e.changedTouches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (pres.x === null) return; const dx = e.changedTouches[0].clientX - pres.x; pres.x = null; if (Math.abs(dx) > 60) presShow(pres.i + (dx < 0 ? 1 : -1)); }, { passive: true });
  const presView = async tag => {
    const t = tag ? await get('/api/tree/' + encodeURIComponent(tag)) : null;
    if (!t) return head(W('presentation'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
    if (t.posts[0] && t.posts[0].closed) return head(W('presentation'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(t.root)) + '</b>' + Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") + '</div>';
    document.title = ((t.posts[0] || {}).title || '#' + t.root) + ' | ' + SITE.name;
    const slides = t.posts.filter(p => !p.closed);
    if (pres.tag !== t.root) { pres.tag = t.root; pres.i = 0; }
    pres.n = slides.length; pres.i = Math.min(pres.i, Math.max(0, pres.n - 1));
    return head(W('presentation'), true, '<a class="btn line small" href="/' + esc(t.root) + '">#' + esc(t.root) + '</a>')
      + '<div class="pres" id="pres"><div class="presbar"><i id="presat" style="width:' + (pres.n > 1 ? pres.i / (pres.n - 1) * 100 : 100) + '%"></i></div>'
      + slides.map((p, j) => { const body = rich(p.text, p.known, p.files);
          return '<section class="psl' + (j ? '' : ' first') + '"' + (j === pres.i ? '' : ' hidden') + ' aria-label="' + Hx('SaySlideOf7rd7', "Slide {} of {}", j + 1, slides.length) + '"><h2>' + esc(p.title || '#' + p.hashtag) + '</h2><div class="text">' + body.html + '</div>' + mediaOf(p, body.media) + '<p class="pslf"><a class="dim" href="/' + esc(p.hashtag) + '">#' + esc(p.hashtag) + '</a></p></section>'; }).join('')
      + '<div class="presnav"><button type="button" class="btn line" data-pnav="-1"' + (pres.i === 0 ? ' disabled' : '') + ' aria-label="' + Hx('SayPreviousSlide', "Previous slide") + '">' + icon('chevron-left') + '</button><span id="presn" class="dim">' + (pres.i + 1) + ' / ' + pres.n + '</span><button type="button" class="btn" data-pnav="1"' + (pres.i >= pres.n - 1 ? ' disabled' : '') + ' aria-label="' + Hx('SayNextSlide', "Next slide") + '">' + icon('chevron-right') + '</button>'
      + '<button type="button" class="btn line small" data-pfull>' + Hx('SayFullScreen', "Full screen") + '</button></div>'
      + (t.more ? '<p class="hint">' + Hx('SayTheSequenceGoesOnBeyondTheSlidesShownHere5kem', "The sequence goes on beyond the slides shown here.") + '</p>' : '') + '</div>';
  };
 views.presentation = presView;
