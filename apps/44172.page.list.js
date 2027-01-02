  /* ---------- Slide through what stands under an entity ----------
     /slide/@Landmarks goes through the landmarks, /slide/@Canada through its provinces, and /slide/@Encyclopedia through the kinds of things there are. The entity itself comes first, then what stands there, in the order its page has it, a page
     of them at a time (GET /api/slide/@Handle, apps/44172.js). It is the same walk as through a tree, in which each of them is an intent that asks nothing and leads to the next (`slOne`): the swipe, the keys and the wheel are those of Slide.

     A slide of an entity has its photo behind it, or those of the newest intents about it, and where there is none its own icon or emoji, large, on a ground in a color of Mench. On it stand where it is, what it is, its first facts and what
     people wrote about it. What a fact names is an entity, and a press goes through that one (`slDive`), as the button does that says how many stand under this one. The way back leads to the slide somebody came from. At its side stands what
     can be done with it: follow it, ask an AI model about it, write about it, open its page.

     Where somebody stopped is where they come back to. A member's views say it: one is written for each that stood in front for a moment (`slSaw`). A visitor's is kept in their browser, with their walks (fxKeep). */
  const SL_AHEAD = 12, SL_SEEN = 900, SL_BACK = 24;          // so many before the last one that is there the next are asked for; so long one stands in front before it was seen; and so many of those before the first one that is there come at once
  const slAt = (handle, more = '') => '/api/slide/@' + handle.toLowerCase() + more;
  const slOne = u => ({ hashtag: '@' + u.handle, title: u.name, text: '', known: [], next: [], of: u, files: [...(/^https:\/\//.test(u.cover) ? [{ url: u.cover, kind: isVideo(u.cover) ? 'video' : 'photo', handle: '', says: '' }] : []), ...(u.pics || []).map(f => ({ ...f, handle: '' }))] });
  function slAdd(rows) { const { intents, list } = fx.data; for (const u of rows) { const tag = '@' + u.handle, last = list.tags[list.tags.length - 1]; if (intents[tag]) continue; intents[tag] = slOne(u); if (last) intents[last].next = [tag]; list.tags.push(tag); } }
  function slCounts() { const { base, total } = fx.data.list; return [base + fx.path.length, total]; }

  // ---- a slide
  const slHue = u => [...u.handle].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 8 + 1;      // one of the eight colors a chart is drawn in, always the same one for the same entity
  const slMarked = u => '<div class="slground slsign' + (isEmoji(String(u.cover || '').trim()) ? ' own' : '') + '" style="--hue: var(--chart' + slHue(u) + ')" aria-hidden="true"><span class="slglow">' + coverIcon(u.cover, 'hashtag') + '</span><span class="slmark">' + coverIcon(u.cover, 'hashtag') + '</span></div>';
  const slTo$ = (x, cls) => '<a class="' + cls + '" href="' + esc(appOn('slide', '@' + x.handle)) + '" data-sldive="' + esc(x.handle) + '">' + coverIcon(x.cover, '') + '<span>' + esc(x.name) + '</span></a>';
  // what a fact says: another entity, which a press goes through, or a number, a day or words. What its numbers count stands behind the type of its data (apps/5736774.facts.js)
  function slFact(f) {
    const [kind, ...unit] = f.holds.split(' '), one = v => { const got = valueSays([kind], v); return (got ? valueHtml(got) : esc(v)) + (unit.length ? ' ' + esc(unit.join(' ')) : ''); };
    return '<div><dt>' + esc(f.name) + '</dt><dd>' + [...(f.value ? [f.value, ...(f.more || [])].map(one) : []), ...(f.to || []).map(x => slTo$(x, 'slto'))].join('<i>, </i>') + (f.n ? ' <small>+' + n(f.n - f.to.length) + '</small>' : '') + '</dd></div>';
  }
  function slEntity(p) {
    const u = p.of, list = fx.data.list, root = p.hashtag === fx.data.root, side = (attrs, sign, says, on) => '<button type="button" class="slb" ' + attrs + (on === undefined ? '' : ' aria-pressed="' + !!on + '"') + '>' + icon(sign) + '<span>' + says + '</span></button>';
    const html = (root ? '' : '<p class="slof"><a href="/@' + esc(list.handle) + '">' + coverIcon(list.cover, 'list') + '<span>' + esc(list.name) + (list.says ? ' · ' + esc(list.says) : '') + '</span></a></p>') + (u.where.length ? '<p class="slwhere">' + u.where.map(x => slTo$(x, 'slto')).join(icon('chevron-right')) + '</p>' : '')
      + fxTitle(u.name) + (u.bio ? '<div class="text">' + rich(u.bio).html + '</div>' : '') + (u.facts.length ? '<dl class="slfacts">' + u.facts.map(slFact).join('') + '</dl>' : '')
      + (u.wrote ? '<div class="slwrote">' + u.wrote.map(c => '<a href="/' + esc(c.hashtag) + '">' + avatar(c.by) + '<span><b>' + esc(c.by.name) + '</b>' + esc(c.title) + '</span></a>').join('') + '</div>' : '')
      + (u.leads && !root ? '<p class="slin"><button type="button" class="btn line" data-sldive="' + esc(u.handle) + '">' + icon('play') + ' ' + (u.leads.name ? esc(u.leads.name) + ' <small>' + n(u.leads.n) + '</small>' : u.leads.n === 1 ? Hx('SaySeeWhatIsInIt', "See what is in it") : Hx('SayGoThroughAll7s2k', "Go through all {}", n(u.leads.n))) + '</button></p>' : '');
    return slFrame(html, { p, took: fxPics(p), over: '<div class="slrail">' + side('data-slfollow="' + esc(u.handle) + '"', u.follows ? 'check' : 'plus', esc(W('Follow')), u.follows) + side('data-askpage="' + esc(u.handle) + '" data-name="' + esc(u.name) + '"', 'comment', Hx('SayAsk', "Ask"))
      + side('data-with="@' + esc(u.handle) + '"', 'feather', Hx('SayWrite', "Write")) + '<a class="slb" href="/@' + esc(u.handle) + '">' + icon('circle-info') + '<span>' + Hx('SayMore', "More") + '</span></a></div>' });
  }

  // ---- more of them, and the end
  // The next page of it, asked for a dozen before it is needed and only once. What stands in front is as it was
  function slMore() {
    const data = fx.data, L = data.list; if (!L.more || L.wait) return L.wait || Promise.resolve();
    return (L.wait = ask(slAt(L.handle, '?at=' + L.more)).then(r => { L.wait = null; if (fx.data !== data || !r || !r.rows) return; L.more = r.more || null; slAdd(r.rows); fxFootAgain(); }));
  }
  // Those before the first one that is there, for somebody who came back in the middle of the list and goes further back. What stands in front is as it was, with more behind it
  function slEarlier() {
    const data = fx.data, L = data.list; if (L.before) return;
    L.before = ask(slAt(L.handle, '?at=o' + Math.max(0, L.base - SL_BACK))).then(r => {
      if (fx.data !== data || !r || !r.rows) { L.before = null; return; } const stop = r.rows.findIndex(u => data.intents['@' + u.handle]), rows = stop < 0 ? r.rows : r.rows.slice(0, stop), tags = rows.map(u => '@' + u.handle); if (!rows.length) return;
      rows.forEach((u, i) => { data.intents[tags[i]] = Object.assign(slOne(u), { next: [tags[i + 1] || L.tags[0]] }); }); L.tags.unshift(...tags); fx.path.unshift(...tags.map(tag => ({ tag, pending: [] }))); L.base = r.first - (r.itself ? 1 : 0); L.before = null; fxFootAgain();
    });
  }
  function slNear() { const L = fx.data.list; if (L.more && L.tags.length - fx.path.length < SL_AHEAD) slMore(); if (L.base > 0 && fx.path.length < SL_AHEAD) slEarlier(); slSaw(); }
  function slFurther() { const data = fx.data, at = fxCur(), had = data.list.more; slMore().then(() => { if (fx.data !== data || fxCur() !== at || fx.done) return; if (data.list.more === had && !fxIntent(at.tag).next.length) { fx.failed = Tx('SayTheServerDidNotAnswer', "The server did not answer"); return fxFoot(); } fx.failed = ''; fxNext(); }); }
  // one that stood in front for a moment was seen, as its page would have been: written once for each, by the member, in Slide
  function slSaw() { clearTimeout(sl.sees); const p = ME && !fx.done && fxIntent(fxCur().tag); if (!p || !p.of || p.saw) return; sl.sees = setTimeout(() => { if (!slOn() || fx.done || document.hidden || fxIntent(fxCur().tag) !== p) return; p.saw = true; post('/api/seen', { entity: p.of.handle }).catch(() => {}); }, SL_SEEN); }

  // ---- opening it
  // `first`: from its first one on, wherever somebody stopped. `deeper`: over the one in front, to which the way back leads
  async function slOpen(handle, { under = null, first = false, deeper = false } = {}) {
    const root = '@' + handle, kept = !ME && !first && (fxWalks()[root.toLowerCase()] || {}).at, path = slAt(handle, first ? '?at=o0' : kept ? '?from=' + plainly(kept) : ''), early$ = under ? earlyTake(path) : Promise.resolve(undefined), was = deeper ? { data: fx.data, path: fx.path, at: history.state && history.state.fx } : null;
    const d = fxBlank('slide', Hx('SayLoading', "Loading") + '…', () => appOn('slide', root), under); fx.link = null; if (!deeper) { sl.trail = []; if (fx.own && history.state && history.state.fx) history.replaceState(history.state, '', appOn('slide', root)); } else { sl.trail.push(was); fxStands(appOn('slide', root), (was.at || 1) + 1); }
    let data = await early$; if (data === undefined) data = await get(path).catch(() => undefined); const look = slideLook(); if (!d.open || (fx.data && fx.data.root !== root)) return;
    if (data && data.moved) return slOpen(data.moved, { under, first }); if (data === null) return fxLeave();      // there is no such entity: the page under it says so
    fx.look = look; if (!data) { d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p role="alert">' + Hx('SayThatDidNotLoadLeaveAndTryAgain5v1u', "That did not load. Leave and try again.") + '</p></div></div>'; return; }
    fx.data = { root: '@' + data.of.handle, signed: data.signed, started: data.start > 0 || data.rows.length < 2, done: {}, intents: {}, list: { ...data.of, total: data.total, base: data.first - (data.itself ? 1 : 0), more: data.more || null, tags: [], wait: null } };
    slAdd(data.rows); fx.path = fx.data.list.tags.slice(0, data.start + 1).map(tag => ({ tag, pending: [] })); if (!fx.path.length) return fxLeave(); if (appPage.toLowerCase() !== 'slide') appLoaded('slide', { entity: data.of.handle });
    fxShow(fxSlide(fxIntent(fxCur().tag)), 0);
    if (data.start > 0) fxMetAgain();
  }
  // Into what stands under it, or over to what a fact names
  const slDive = handle => { if (fx.data && !fx.moving) slOpen(handle, { deeper: true }); };
  // ...and back to the slide it was pressed on, as the browser goes back
  function slBack() {
    const at = history.state && history.state.fx, was = (sl.trail || []).findLast(x => (x.at || 1) === at); if (!at || !was) return false;
    slShow.left(); sl.trail = sl.trail.slice(0, sl.trail.indexOf(was)); Object.assign(fx, { data: was.data, path: was.path, done: false, failed: '', moving: false, next: null }); fxShow(fxSlide(fxIntent(fxCur().tag)), 0); return true;
  }
  // One that somebody went into from a slide (slDive): at its end, and where nothing stands under it, what leads on leads back to that slide, and says so
  function slFrom() { const L = fx.data && fx.data.list, was = L && (fx.done || (L.tags.length < 2 && !L.more)) && (sl.trail || [])[sl.trail.length - 1]; return was ? was.data.intents[was.path[was.path.length - 1].tag].title : ''; };
  function slReturns(pressed) { if (!slFrom()) return false; if (pressed || !fx.done) history.back(); return true; }
  // The address of it: the list at once, and under it the page of the entity, which is there when the list is left
  async function slPage(handle) {
    let there = () => {}; if (!fx.box || !fx.box.open) { history.replaceState(null, '', '/@' + plainly(handle)); slOpen(handle, { under: new Promise(ok => { there = ok; }) }); }
    try { const html = await (await viewAt('entity'))(handle); ready = (was => () => { if (was) was(); there(); })(ready); return html; } catch (e) { there(); throw e; }
  }

  // ---- what is pressed
  document.addEventListener('click', e => {
    const dive = e.target.closest && e.target.closest('[data-sldive]'), follow = e.target.closest && e.target.closest('[data-slfollow]');
    if (dive) { e.preventDefault(); e.stopPropagation(); return fx.box && fx.box.contains(dive) ? slDive(dive.dataset.sldive) : slOpen(dive.dataset.sldive); }
    if (!follow) return; e.preventDefault(); e.stopPropagation(); if (!ME) return go(loginFor());
    const handle = follow.dataset.slfollow, on = follow.getAttribute('aria-pressed') !== 'true', p = fx.data && fx.data.intents['@' + handle], show = is => { const now = is ? on : !on; if (p) p.of.follows = now || undefined; for (const b of fx.box.querySelectorAll('[data-slfollow="' + CSS.escape(handle) + '"]')) { b.setAttribute('aria-pressed', String(now)); b.innerHTML = icon(now ? 'check' : 'plus') + '<span>' + esc(W('Follow')) + '</span>'; } };
    atOnce({ on: 'act/follow/' + low(handle), part: 'is', quiet: true, show, to: '/api/act', body: { verb: 'follow', entity: handle, on } });
  }, true);

  // ---- Slide with nothing named: what there is to go through. The trees this site shows as covers, and on Mench itself the lists of what everybody knows
  async function slHome() {
    const d = await get('/api/slide'), name = W(APP_VIEWS.slide); document.title = name + ' | ' + SITE.name;
    return head(name, false) + (d.trees.length ? coverList(d.trees) : '') + (d.lists.length ? '<div class="slkinds">' + d.lists.map(x => '<a class="slkind" href="' + esc(appOn('slide', '@' + x.handle)) + '" data-sldive="' + esc(x.handle) + '" style="--hue: var(--chart' + slHue(x) + ')"><span class="slkpic">' + coverIcon(x.cover, 'list') + '</span><b>' + esc(x.name) + '</b><small>' + n(x.n) + '</small></a>').join('') + '</div>' : '')
      + (d.trees.length || d.lists.length ? '' : empty(Tx('SayNothingToGoThroughYet', "Nothing to go through yet"), Tx('SaySiteAdministratorsChooseTheTreesThatStandHer29t3', "{Site} {administrators} choose the trees that stand here, on the page of the {site}.")));
  }
