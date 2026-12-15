  /* ---------- small renderers ---------- */
  const ago = t => { const s = (Date.now() - new Date(t).getTime()) / 1000; if (!(s >= 0)) return ''; return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : s < 31536000 ? Math.floor(s / 86400) + 'd' : Math.floor(s / 31536000) + 'y'; };
  const secs = x => { const d = Math.round(Number(x || 0) * 10) / 10; return d < 60 ? d + ' s' : Math.floor(d / 60) + ' min ' + Math.round(d % 60) + ' s'; };      // seconds of video
  const cash = x => { const d = Number(x || 0); return '$' + (d && d < 1 ? d.toFixed(4).replace(/0{1,2}$/, '') : d.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })); };      // an amount of money: under a dollar, to as many as four places
  const num = x => x >= 1e6 ? (x / 1e6).toFixed(1) + 'M' : x >= 1e3 ? (x / 1e3).toFixed(1) + 'K' : String(x || 0);
  // Is this user an organisation? The ledger says (LEDGER.orgs: the users placed under a kind of @OrganizationType), by handle.
  let orgsOf = null, orgSet = new Set();
  const isOrg = u => { if (orgsOf !== LEDGER.orgs) { orgsOf = LEDGER.orgs; orgSet = new Set(orgsOf || []); } const h = String(u.handle || u.user || '').toLowerCase(); return !!h && orgSet.has(h); };
  // The picture of a person, a source or a site: an image, an icon, an emoji, or failing those a first letter. An
  // organisation's is square, everyone else's round: the one view serves both, and the shape says which it is.
  const avatar = (u, size = '') => {
    const c = String(u.cover || '').trim(), letter = esc((u.name || u.handle || '?').trim().slice(0, 1).toUpperCase());
    const inner = /^https:\/\/\S+$/.test(c) && isVideo(c) ? icon('play')      // a user that stands for a video
      : /^(https:\/\/|\/)\S+$/.test(c) ? '<img src="' + esc(c) + '" alt="" loading="lazy" data-letter="' + letter + '">'
      : ICON_CLASS.test(c) && kit ? '<i class="' + c + '" aria-hidden="true"></i>'
      : c && c.length <= 16 && !/[\w<>&\s]/.test(c) ? esc(c) : letter;
    return '<span class="av ' + size + (isOrg(u) ? ' org' : '') + '">' + inner + '</span>';
  };
  const MEDIA = /^https:\/\/\S+\.(jpe?g|png|gif|webp|mp4|webm|mov)(\?\S*)?$/i;
  const isVideo = u => /\.(mp4|webm|mov)(\?|$)/i.test(u);
  // The photos and videos of a post, where the post references them: each is a user on the ledger (older posts hold a
  // file's address on a line instead). Referenced one after another, they stand together like this; with words between
  // them, each stands where it is referenced. One is shown whole. Two, three or four stand beside each other, cropped to
  // fit: two side by side, three as one tall and two stacked, four as two rows. More than four show the first four, the
  // last of them counting the rest. A press opens the one pressed, large, with the others of its group a step to either side.
  const voiceBlock = f => '<figure class="media voice"><audio controls preload="metadata" src="' + esc(f.url) + '"></audio>' + (f.says ? '<figcaption>' + esc(f.says) + '</figcaption>' : '') + '</figure>';
  function mediaBlock(all) {
    if (!all || !all.length) return '';
    const items = all.filter(f => f.kind !== 'audio'), sound = all.filter(f => f.kind === 'audio').map(voiceBlock).join('');      // a voice note plays where it stands
    if (!items.length) return sound;
    return sound + mediaGrid(items);
  }
  function mediaGrid(items) {
    const cell = (f, i, extra) => '<button type="button" class="mcell' + (f.kind === 'video' ? ' vid' : '') + '" data-zoom="' + i + '" aria-label="' + Hx('SayOpenOf29ba', "Open {} {} of {}", (f.kind === 'video' ? Hx('SayVideo4m90', "video") : Hx('SayPhoto793q', "photo")), (i + 1), '' + items.length + (f.says ? ': ' + esc(f.says) : '')) + '">'
      + (f.kind === 'video' ? '<video src="' + esc(f.url) + '#t=0.1" muted playsinline preload="metadata" tabindex="-1"></video><span class="mplay">' + icon('play') + '</span>' : '<img src="' + esc(f.url) + '" alt="' + esc(f.says) + '" loading="lazy">')
      + (extra ? '<span class="mmore">+' + extra + '</span>' : '') + '</button>';
    const data = ' data-media="' + esc(JSON.stringify(items)) + '"';
    if (items.length === 1) { const f = items[0];
      return '<figure class="media one"' + data + '>' + (f.kind === 'video' ? '<video src="' + esc(f.url) + '" controls muted playsinline preload="metadata"></video>' : cell(f, 0))
        + (f.says || f.handle ? '<figcaption>' + (f.handle ? '<a class="at" href="/@' + esc(f.handle) + '">@' + esc(f.handle) + '</a>' + (f.says ? ' ' : '') : '') + esc(f.says) + '</figcaption>' : '') + '</figure>'; }
    const shown = items.slice(0, 4);
    return '<div class="media mgrid n' + shown.length + '"' + data + '>' + shown.map((f, i) => cell(f, i, i === 3 && items.length > 4 ? items.length - 4 : 0)).join('') + '</div>';
  }
  // the ones a post's text did not place (cut short on a card, or never referenced in its words): together, under it
  const mediaOf = (p, rest) => mediaBlock(rest || p.files || []);
  // one of them, large: the others a press or an arrow key away, with what its post says about it and the user it is
  const zoom = { items: [], at: 0, box: null };
  function zoomShow() {
    const f = zoom.items[zoom.at], many = zoom.items.length > 1, box = zoom.box;
    box.querySelector('.zstage').innerHTML = f.kind === 'video' ? '<video src="' + esc(f.url) + '" controls autoplay playsinline></video>' : '<img src="' + esc(f.url) + '" alt="' + esc(f.says) + '">';
    box.querySelector('.zfoot').innerHTML = (many ? '<span class="zn">' + (zoom.at + 1) + ' / ' + zoom.items.length + '</span>' : '') + (f.says ? '<span class="zsays">' + esc(f.says) + '</span>' : '') + (f.handle ? '<a href="/@' + esc(f.handle) + '">@' + esc(f.handle) + '</a>' : '');
    for (const b of box.querySelectorAll('[data-zstep]')) b.hidden = !many;
  }
  function zoomOpen(items, at) {
    if (!zoom.box) {
      const d = document.createElement('dialog'); d.className = 'zoom'; d.setAttribute('aria-label', 'Photos and videos');
      d.innerHTML = '<button type="button" class="zx" data-zclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button><button type="button" class="zprev" data-zstep="-1" aria-label="' + Hx('SayTheOneBefore', "The one before") + '">' + icon('chevron-left') + '</button>'
        + '<div class="zstage"></div><button type="button" class="znext" data-zstep="1" aria-label="' + Hx('SayTheNextOne', "The next one") + '">' + icon('chevron-right') + '</button><div class="zfoot"></div>';
      document.body.appendChild(d); zoom.box = d;
      d.addEventListener('click', e => {
        const step = e.target.closest('[data-zstep]');
        if (step) { zoom.at = (zoom.at + Number(step.dataset.zstep) + zoom.items.length) % zoom.items.length; return zoomShow(); }
        if (e.target.closest('a')) return d.close();                                   // on to the user that stands for the file
        if (e.target.closest('[data-zclose]') || e.target === d || e.target.classList.contains('zstage')) d.close();      // the cross, or anywhere beside the picture
      });
      d.addEventListener('keydown', e => { if (zoom.items.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); zoom.at = (zoom.at + (e.key === 'ArrowLeft' ? -1 : 1) + zoom.items.length) % zoom.items.length; zoomShow(); } });
      d.addEventListener('close', () => { d.querySelector('.zstage').innerHTML = ''; });      // a video stops when the window closes
    }
    zoom.items = items; zoom.at = at; zoomShow();
    if (!zoom.box.open) zoom.box.showModal();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-zoom]');
    if (!b || (sel.on && b.closest('#main'))) return;                                   // while many are being selected a press picks the row
    const host = b.closest('[data-media]'); if (!host) return;
    e.preventDefault(); e.stopPropagation();
    zoomOpen(JSON.parse(host.dataset.media), Number(b.dataset.zoom));
  }, true);
  // A post's text, with every reference shown exactly as it is written: its mark, its @ or #, and its name, as one link
  // (a pointer resting on it shows that user or post). A line that references a photo or video is that photo or video,
  // in its place, with its caption; lines of them one after another (blank lines aside) stand together as one group.
  async function reportPage(app, arg) {
    const sp = new URLSearchParams(location.search), post = arg || sp.get('post') || '', words = sp.get('q') || '';
    document.title = W(app) + ' | ' + SITE.name;
    const r = await get('/api/report/' + app.toLowerCase() + '?post=' + encodeURIComponent(post) + '&q=' + encodeURIComponent(words));
    if (!r) return appHead(app) + empty(Tx('SayThisAppCouldNotBeRead', "This app could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const cell = c => Array.isArray(c) ? c.map(cell).join(' ') : c && typeof c === 'object' ? (c.icon !== undefined ? '<span class="ico">' + coverIcon(c.icon, 'circle') + '</span>' : '<a class="' + (String(c.t)[0] === '@' ? 'at' : 'tag') + '" href="' + esc(c.h) + '">' + esc(c.t) + '</a>') : esc(typeof c === 'number' ? n(c) : c);
    const form = r.input ? '<form class="rpin" data-report="' + esc(app.toLowerCase()) + '" data-field="' + esc(r.input.name) + '"><input name="v" value="' + esc(r.input.value) + '" placeholder="' + esc(r.input.placeholder) + '" aria-label="' + esc(r.input.placeholder) + '" autocomplete="off"><button class="btn small">' + (r.input.name === 'q' ? Hx('SaySearch', "Search") : Hx('SayOpen', "Open")) + '</button></form>' : '';
    return appHead(app) + ((word(app) || {}).about ? '<p class="note dim">' + esc(word(app).about) + '</p>' : '') + form + (r.note ? '<p class="hint pad">' + esc(r.note) + '</p>' : '')
      + (r.rows.length ? '<div class="utw"><table class="utab rtab">' + (r.cols.some(Boolean) ? '<thead><tr>' + r.cols.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead>' : '') + '<tbody>'
        + r.rows.map(row => '<tr>' + row.map((c, i) => i === 0 ? '<th scope="row">' + cell(c) + '</th>' : '<td>' + cell(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : (r.cols.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayTheLedgerHoldsNothingOfThisKindRightNow3vgs', "The ledger holds nothing of this kind right now.")) : ''))
      // a further table of the same report, under a heading of its own (the users that share an email or a phone number)
      + (r.sections || []).map(x => '<section class="rsec"><h2>' + esc(x.title) + '</h2>' + (x.note ? '<p class="hint pad">' + esc(x.note) + '</p>' : '')
        + (x.merge && x.rows.length ? mgGroupsBar(x) : '')
        + (x.rows.length ? '<div class="utw"><table class="utab rtab"><thead><tr>' + (x.merge ? '<th scope="col" class="mgtickc"><input type="checkbox" data-mgall' + (x.users.every(k => k <= 3) ? ' checked' : '') + ' aria-label="' + esc(Tx('SayTickEveryGroup', "Tick every group")) + '"></th>' : '') + x.cols.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>'
          + x.rows.map((row, r) => '<tr>' + (x.merge ? '<td class="mgtickc"><input type="checkbox" data-mgkeep="' + esc(x.keys[r]) + '" data-mgsize="' + esc(x.users[r]) + '"' + (x.users[r] <= 3 ? ' checked' : '') + ' aria-label="' + esc(Tx('SayMergeThisGroup', "Merge this group")) + '"></td>' : '') + row.map((c, i) => i === 0 ? '<th scope="row">' + cell(c) + '</th>' : '<td>' + cell(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '') + '</section>').join('');
  }
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-report]')) return;
    e.preventDefault();
    const v = f.v.value.trim().replace(/^#/, '');
    go(f.dataset.field === 'post' ? '/' + f.dataset.report + (v ? '/' + encodeURIComponent(v) : '') : '/' + f.dataset.report + (v ? '?q=' + encodeURIComponent(v) : ''));
  });
  // minimal (Focus, one post at a time): only what the reader reads. A line that only wires the post (a reference with a
  // mark in front of it, such as +@Name, or a reference standing alone) is left out; its photos and videos still show.
