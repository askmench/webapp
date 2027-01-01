  /* ---------- Link Map: who and what stands around an entity or an intent, and why each does ----------
     What is in the middle is in the address, and so is the one list that is shown by itself, so the way back leads to where one came from. Around it stands the first of every list of its page, each list in a colour of its own,
     with what its link says (apps/11716750.js). A press on one lays it in the middle. Lines join the middle with each of them, and those among them that are tied. Below, the same once more in words, for whoever reads rather than looks. */
  const lkm = { of: '', list: '', data: null, way: [], ask: 0 };
  const lkmAt = of => appOn('linkmap', of), lkmTone = i => '--tone:var(--chart' + (i % 8 + 1) + ')', lkmOf = d => (d.entity ? '@' + d.entity.handle : '#' + d.intent.intent);
  // `k` places at even steps along an ellipse around the middle, from its top on, as parts of the room there is
  function lkmRing(k, rx, ry, w, h, turn = 0) {
    if (!k) return [];
    const N = 360, pts = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N + turn) * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * rx, Math.sin(a) * ry]; }), run = [0]; for (let i = 1; i <= N; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return Array.from({ length: k }, (_, j) => { const at = run[N] * (j + 0.5) / k, i = run.findIndex(v => v >= at); return [50 + pts[i][0] / w * 100, 50 + pts[i][1] / h * 100]; });
  }
  // how many have room around the middle, on a far ring and a near one, each as far from the next as its name is wide: { X, Y, x, y, far, near }. One takes a by b in a room of w by h
  function lkmRoom(w, h, a, b) { const X = (w - a) / 2, Y = (h - b) / 2, long = (x, y) => Math.floor(2 * Math.PI * Math.sqrt((x * x + y * y) / 2) / a), x = X * 0.54, y = Y * 0.56; return { X, Y, x, y, far: long(X, Y), near: w < 620 ? 0 : long(x, y) }; }
  // where each of `k` stands: on one ring where that is long enough, else on two, in turn, so that what belongs together stays side by side
  function lkmPlaces(k, w, h, a, b) {
    const { X, Y, x, y, far, near } = lkmRoom(w, h, a, b);
    if (k <= Math.min(far, near ? near + 3 : far)) return lkmRing(k, near ? X * 0.72 : X, near ? Y * 0.78 : Y, w, h);
    const inner = near ? Math.min(near, Math.round(k * near / (near + far))) : 0, on = lkmRing(k - inner, X, Y, w, h), by = lkmRing(inner, x, y, w, h), out = []; let i = 0, o = 0;
    for (let n = 0; n < k; n++) out.push(i < inner && Math.floor((n + 1) * inner / k) > i ? by[i++] : on[o++] || by[i++]);
    return out;
  }
  // ...and how many of them stand so that no name lies on another: the most that do, and no fewer than `least`
  function lkmFit(k, w, h, a, b, least = 6) {
    const near = (p, q) => Math.min(a - 8 - Math.abs(p[0] - q[0]) * w / 100, b + 4 - Math.abs(p[1] - q[1]) * h / 100) > 8, room = lkmRoom(w, h, a, b); let n = Math.min(k, room.far + room.near);
    while (n > least && lkmPlaces(n, w, h, a, b).some((p, i, all) => all.slice(i + 1).some(q => near(p, q)))) n--; return n;
  }
  const lkmPic = x => (x.handle ? avatar(x) : '<span class="lkmi" aria-hidden="true">' + (x.locked ? icon('lock') : '#') + '</span>'), lkmName = x => (x.locked ? '#' + x.tag : x.name || (x.tag ? '#' + x.tag : '@' + x.handle)), lkmHref = x => lkmAt(x.handle ? '@' + x.handle : '#' + x.tag), lkmPage = x => (x.handle ? '/@' + x.handle : '/' + x.tag);
  function lkmDraw() {
    const box = document.querySelector('.lkmbox'), d = lkm.data; if (!box || !d) return; const all = d.lists.flatMap((l, i) => l.places.map(x => ({ ...x, tone: i, list: l }))), w = Math.max(280, box.clientWidth), small = w < 620, h = small ? 470 : Math.min(660, Math.max(480, w * 0.62)), a = small ? 84 : 124, b = small ? 74 : 84;
    const most = lkmFit(all.length, w, h, a, b), shown = most < all.length ? lkmFew(d, most) : all, at = lkmPlaces(shown.length, w, h, a, b), by = new Map(shown.map((x, i) => [x.key, at[i]])), line = (p, q, more) => '<line x1="' + p[0].toFixed(2) + '%" y1="' + p[1].toFixed(2) + '%" x2="' + q[0].toFixed(2) + '%" y2="' + q[1].toFixed(2) + '%"' + more + '/>';
    const mid = d.entity || { tag: d.intent.intent, name: d.intent.title, cover: '' };
    box.style.height = h + 'px'; box.innerHTML = '<svg aria-hidden="true">' + d.ties.filter(([p, q]) => by.has(p) && by.has(q)).map(([p, q]) => line(by.get(p), by.get(q), ' class="lkmt" data-lkma="' + esc(p) + '" data-lkmb="' + esc(q) + '"')).join('') + shown.map((x, i) => line([50, 50], at[i], ' class="lkml" style="' + lkmTone(x.tone) + '" data-lkma="' + esc(x.key) + '"')).join('') + '</svg>'
      + '<a class="lkmn lkmmid' + (mid.tag ? ' lkmt2' : '') + '" href="' + esc(lkmPage(mid)) + '" style="left:50%;top:50%" title="' + Hx('SayOpen', "Open") + '">' + lkmPic(mid) + '<b>' + esc(mid.name) + '</b></a>'
      + shown.map((x, i) => '<a class="lkmn' + (x.tag ? ' lkmt2' : '') + '" href="' + esc(lkmHref(x)) + '" data-lkmk="' + esc(x.key) + '" style="left:' + at[i][0].toFixed(2) + '%;top:' + at[i][1].toFixed(2) + '%;' + lkmTone(x.tone) + '" title="' + esc(x.list.name + (x.why || x.type ? ': ' + (x.why || x.type) : '')) + '">' + lkmPic(x) + '<b>' + esc(lkmName(x)) + '</b>' + (x.why ? '<small>' + esc(x.why) + '</small>' : '') + '</a>').join('');
  }
  // the fewer that stand where there is less room: of every list some, as the server shares them out
  function lkmFew(d, most) { const take = d.lists.map(() => 0); let left = most; for (let go$ = true; left && go$;) { go$ = false; d.lists.forEach((l, i) => { if (left && take[i] < l.places.length) { take[i]++; left--; go$ = true; } }); } return d.lists.flatMap((l, i) => l.places.slice(0, take[i]).map(x => ({ ...x, tone: i, list: l }))); }
  const lkmRow = (x, i) => '<li style="' + lkmTone(i) + '">' + lkmPic(x) + '<span><a href="' + esc(lkmPage(x)) + '">' + esc(lkmName(x)) + '</a>' + (x.why || x.type ? '<small class="dim">' + esc(x.why || x.type) + '</small>' : '') + '</span><a class="ins" href="' + esc(lkmHref(x)) + '" aria-label="' + Hx('SayPutInTheMiddle1a9b', "Put {} in the middle", esc(lkmName(x))) + '" title="' + Hx('SayPutItInTheMiddle', "Put it in the middle") + '">' + pic('LinkMap', 'link') + '</a></li>';
  function lkmHtml(d) {
    const u = d.entity, p = d.intent, way = lkm.way.slice(-6, -1);
    return appHead('LinkMap') + '<div class="lkmpage"><form class="lkmfind" data-lkmfind novalidate role="search"><input class="field" name="of" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="61" aria-label="' + Hx('SayAnEntitysHandleOrAnIntentsHashtag99uk', "{An entity}'s {handle} or {an intent}'s {hashtag}") + '" placeholder="' + Hx('SayHandleOrHashtag17wa', "@{Handle} or #{Hashtag}") + '" value="' + esc(u || p ? lkmOf(d) : lkm.of) + '"><button class="btn">' + Hx('SayOpen', "Open") + '</button></form>'
      + (way.length ? '<p class="lkmway dim">' + Hx('SayYouCameFrom41ll', "You came from {}", way.map(x => '<a href="' + esc(lkmAt(x.of)) + '">' + esc(x.name) + '</a>').join(' › ')) + '</p>' : '')
      + (!u && !p ? empty(Tx('SayThereIsNoOrItIsNotOpenToYou1fwl', "There is no {}, or it is not open to you", d.missing || lkm.of), Tx('SayTypeTheHandleOfAnEntityOrTheHashtagOfAnInten3iq7', "Type the {handle} of {an entity}, or the {hashtag} of {an intent}."))
        : (u && u.about ? '<p class="dim lkmsay">' + esc(u.about) + '</p>' : '')
          + (d.lists.length ? '<div class="lkmkinds" role="group">' + (lkm.list ? '<button type="button" class="pfchip" data-lkmlist="">' + Hx('SayAll', "All") + '</button>' : '') + d.lists.map((l, i) => '<button type="button" class="pfchip' + (lkm.list && low(l.key) === low(lkm.list) ? ' on' : '') + '" data-lkmlist="' + esc(l.key) + '" style="' + lkmTone(i) + '" title="' + esc(l.about || '') + '"><i class="lkmdot"></i>' + esc(l.name) + (l.count ? ' <b>' + n(l.count) + '</b>' : '') + '</button>').join('') + '</div><div class="lkmbox"></div>'
            + d.lists.map((l, i) => (l.places.length ? '<section><h2 class="sec"><span>' + esc(l.name) + '</span>' + (l.count ? '<b>' + n(l.count) + '</b>' : '') + '</h2><ul class="lkmlist">' + l.places.map(x => lkmRow(x, i)).join('') + '</ul>' + (l.count > l.places.length ? '<p><a class="linkish" href="' + esc((u ? '/@' + u.handle + '?tab=' : '/' + p.intent + '?links=') + encodeURIComponent(l.key)) + '">' + Hx('SaySeeAll1hy0', "See all {}", n(l.count)) + '</a></p>' : '') + '</section>' : '')).join('')
            : empty(Tx('SayNothingStandsAroundItYet', "Nothing stands around it yet"), Tx('SayAsSoonAsSomethingIsLinkedToItItStandsHere7ugo', "As soon as something is linked to it, it stands here.")))) + '</div>';
  }
  const lkmAsk = () => get('/api/linkmap?of=' + plainly(lkm.of) + (lkm.list ? '&list=' + encodeURIComponent(lkm.list) : '')).catch(e => ({ ok: false, error: e.message }));
  narrows('linkmap', { in: lkm, keys: { list: { wide: null, is: v => /^\w{1,80}$/.test(v) } } });
  views.linkmap = async arg => {
    // A filter request from the previous map must not replace this one.
    ++lkm.ask;
    const { entity, intent } = onOf(String(arg || '').replace(/^#/, '')); lkm.of = entity ? '@' + entity : intent ? '#' + intent : ME ? '@' + ME.handle : '@' + SITE.handle; document.title = W('LinkMap') + ' | ' + SITE.name;
    const r = await lkmAsk(); if (!r || !r.ok) return appHead('LinkMap') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    if (r.moved) { lkm.of = r.moved; history.replaceState(history.state, '', lkmAt(r.moved) + location.search); return views.linkmap(r.moved); }
    lkm.data = r; if (r.entity || r.intent) { const of = lkmOf(r), name = r.entity ? r.entity.name : r.intent.title, was = lkm.way.findIndex(x => low(x.of) === low(of)); if (was >= 0) lkm.way.length = was; lkm.way.push({ of, name }); document.title = W('LinkMap') + ': ' + name + ' | ' + SITE.name; }
    setTimeout(lkmDraw); return lkmHtml(r);
  };
  document.addEventListener('submit', e => { const f = e.target.closest('[data-lkmfind]'); if (!f) return; e.preventDefault(); const v = String(f.elements.of.value || '').trim(); lkm.list = ''; go(lkmAt(!v || /^[@#]/.test(v) ? v : '@' + v)); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-lkmlist]'); if (!b) return; e.preventDefault(); lkm.list = low(b.dataset.lkmlist) === low(lkm.list) ? '' : b.dataset.lkmlist; const no = ++lkm.ask, r = await lkmAsk(); if (no !== lkm.ask || !r || !r.ok) return; lkm.data = r; const page = document.querySelector('.lkmpage'); if (page) { page.parentElement.innerHTML = lkmHtml(r); lkmDraw(); }
  });
  // what is pointed at: its line and the ties it has stand out, and the rest steps back
  for (const [what, on] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) document.addEventListener(what, e => {
    const x = e.target.closest && e.target.closest('.lkmn[data-lkmk]'), box = x && x.closest('.lkmbox'); if (!box) return; const k = x.dataset.lkmk, near = new Set([k]); box.classList.toggle('lkmlit', on); for (const l of box.querySelectorAll('line')) { const mine = on && (l.dataset.lkma === k || l.dataset.lkmb === k); l.classList.toggle('on', mine); if (mine) for (const o of [l.dataset.lkma, l.dataset.lkmb]) if (o) near.add(o); }
    for (const o of box.querySelectorAll('.lkmn[data-lkmk]')) o.classList.toggle('on', on && near.has(o.dataset.lkmk));
  });
  let lkmWide = 0; window.addEventListener('resize', () => { clearTimeout(lkmWide); lkmWide = setTimeout(lkmDraw, 150); });
