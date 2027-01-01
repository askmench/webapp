  /* ---------- Documents: an intent and all it leads to, as one page (the app @Documents, born @doc) ----------
     Two columns: the tree of its intents, by their titles, and the document. A press on a title goes to that intent in the document,
     the tree opens where the reader is, and the intent being read is marked in it as they scroll. On a phone the tree is a bar
     under the head that says where the reader is, and opens at a press.
     What the document holds is the server's to say (apps/44348.js). Here every reference reads as its writer typed it: one alone
     on its line stands with its picture beside the others like it, one with words after it is a line of a list, and one the intent
     asks a list of has that list under it. A #hashtag of an intent that is in the document goes to it there. */
  const docAt = { root: '', open: new Set(), shut: new Set(), all: new Set(), now: '', still: 0, stop: null };      // where the reader is in the document on screen: what they opened and closed in the tree, the lists shown whole, the intent being read
  const DOC_LIST = 8;                                       // how many of a list stand there before the rest is asked for
  const docKey = s => String(s).toLowerCase();
  const docIcon = s => /^[-+!?:;.,|=_~^*x]?[@#]$/.test(s.cover || '') ? '<code>' + esc(String(s.cover).replace(/^x/, '=')) + '</code>' : coverIcon(s.cover, 'at');      // a type of link is drawn as the mark that writes it
  const docRow = (s, says) => '<li><span class="dico">' + docIcon(s) + '</span><div>' + says + '</div></li>';
  const docList = (key, list) => { const whole = list.length <= DOC_LIST + 2 || docAt.all.has(key);
    return '<ul class="dlist">' + (whole ? list : list.slice(0, DOC_LIST)).map(s => docRow(s, '<a href="' + esc(s.href && !s.href.includes('{') ? s.href : '/@' + s.handle) + '" data-glance="@' + esc(s.handle) + '"><b>' + esc(s.name) + '</b></a> <span class="dim">@' + esc(s.handle) + '</span>' + (s.about ? '<p>' + esc(s.about) + '</p>' : ''))).join('')
      + (whole ? '' : '<li class="dmore"><button type="button" class="linkish" data-dall="' + esc(key) + '">' + Hx('SayShowAll3ddl', "Show all {}", n(list.length)) + '</button></li>') + '</ul>'; };
  // the words of one intent, line by line: { html, media }
  function docBody(p, d) {
    const files = p.files || [], isFile = new Set(files.map(f => docKey(f.handle || ''))), leads = new Set(p.next.map(h => '#' + docKey(h))), known = refsOf(p.known), shown = new Set(), out = []; let words = [], chips = [], rows = [];
    const chip = (s, name) => '<span><span class="dico">' + docIcon(s) + '</span>' + name + '</span>';
    const flush = () => {
      if (words.length) { const text = words.join('\n').replace(/^\n+|\s+$/g, ''), own = files.filter(f => f.handle && new RegExp('^\\s*@' + f.handle + '(\\s|$)', 'im').test(text)); own.forEach(f => shown.add(f)); if (text) out.push('<div class="text">' + rich(text, p.known, own).html + '</div>'); words = []; }
      if (rows.length) { out.push('<ul class="dlist">' + rows.join('') + '</ul>'); rows = []; }
      if (chips.length) { out.push('<p class="drefs">' + chips.join('') + '</p>'); chips = []; } };
    for (const line of String(meantText(p) || '').split('\n')) {
      const t = line.trim(), m = /^@([A-Za-z0-9_.]+)(?:\s+(\S[\s\S]*))?$/.exec(t), s = m && known.has('@' + m[1]) && !isFile.has(docKey(m[1])) ? d.entities[docKey(m[1])] : null;
      if (leads.has(docKey(t))) continue;                    // it stands below, under a heading of its own
      if (!s) { if (!t && (chips.length || rows.length)) continue; if (chips.length || rows.length) flush(); words.push(line); continue; }
      if (d.article && [d.article.mark, d.article.source, ...(p.depth || m[2] ? [] : d.article.about.map(u => u.handle))].some(h => docKey(h) === docKey(s.handle))) continue;      // an article says over it what it is about, and under each part where that is from (apps/44348.page.articles.js)
      if (d.mark && p.lists && docKey(s.handle) === docKey(d.mark)) continue;      // it asked for the lists, and they are there
      const name = '<a class="at ref" href="/@' + esc(s.handle) + '">@' + esc(s.handle) + '</a>', list = p.lists && !m[2] ? p.lists[docKey(s.handle)] : null;
      if (list) { flush(); out.push('<p class="drefs">' + chip(s, name) + '</p>' + docList(docKey(p.hashtag) + ':' + docKey(s.handle), list)); continue; }
      const F = m[2] && fieldOf(known, m[1]), said = F && valueSays(F, m[2]);
      if (m[2]) { if (words.length || chips.length) flush(); rows.push(docRow(s, name + ' ' + (said ? valueHtml(said) : rich(m[2], p.known).html.replace(/^<p>|<\/p>$/g, '')))); }
      else { if (words.length || rows.length) flush(); chips.push(chip(s, name)); }
    }
    flush();
    return { html: out.join(''), media: files.filter(f => !shown.has(f)) };
  }
  // the first words of an intent, for the ways on from the top
  const docFirst = p => { const l = String(p.text || '').split('\n').map(x => x.trim()).find(x => x && !/^[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]/.test(x)) || ''; return l.length > 150 ? l.slice(0, 147).replace(/\s+\S*$/, '') + '…' : l; };
  const docGo = (p, more) => '<a href="#' + esc(p.hashtag) + '" data-dgo="' + esc(p.hashtag) + '">' + more + '</a>';
  function docTree(d) {
    const kids = new Map(); for (const p of d.intents) { const k = p.parent ? docKey(p.parent) : ''; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); }
    const node = p => { const under = kids.get(docKey(p.hashtag)) || [];
      return '<li data-dn="' + esc(docKey(p.hashtag)) + '"><div class="dtl">' + (under.length && p.depth ? '<button type="button" class="dtf" data-dfold="' + esc(docKey(p.hashtag)) + '" aria-label="' + esc(Tx('SayWhatItLeadsTo', "What it leads to")) + '">' + icon('chevron-right') + '</button>' : '<i></i>')
        + docGo(p, p.closed ? icon('lock') + ' #' + esc(p.hashtag) : titleOf(p).replace(/<\/?a\b[^>]*>/g, '')) + '</div>' + (under.length ? '<ul>' + under.map(node).join('') + '</ul>' : '') + '</li>'; };
    return '<nav class="dtree" aria-label="' + esc(W('doc')) + '"><button type="button" class="dtnow" data-dtree aria-expanded="false">' + icon('list-ul') + '<span></span>' + icon('chevron-down') + '</button><ul>' + (kids.get('') || []).map(node).join('') + '</ul></nav>';
  }
  views.doc = async arg => {
    const tag = String(arg || '').split(/[?#]/)[0], d = await get('/api/document/' + encodeURIComponent(tag));
    if (!d) return head(W('doc'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The {hashtag} may have been renamed or removed."));
    const top = d.intents[0], tree = d.intents.length > 1;
    if (top.closed) return head(W('doc'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(d.root)) + '</b>' + Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") + '</div>';
    if (docAt.root !== d.root) Object.assign(docAt, { root: d.root, open: new Set(), shut: new Set(), all: new Set(), now: '' });
    docAt.data = d; document.title = (top.title || '#' + d.root) + ' | ' + SITE.name;
    ready = docFollow;
    const ways = d.intents.filter(p => p.depth === 1 && !p.closed), many = d.intents.some(p => p.depth > 1);
    return head(W('doc'), true, '<a class="btn line small" href="/' + esc(d.root) + '">#' + esc(d.root) + '</a>')
      + '<div class="docs' + (tree ? '' : ' one') + '">' + (tree ? docTree(d) : '') + '<article class="doc">'
      + (d.up && d.up.length ? '<p class="dup">' + icon('arrow-up') + d.up.map(u => '<a href="' + esc(appOn('doc', docKey(u.hashtag))) + '#' + esc(d.root) + '">' + esc(u.title || '#' + u.hashtag) + '</a>').join('') + '</p>' : '')
      + d.intents.map(p => {
        if (p.closed) return '<section class="d' + Math.min(p.depth, 3) + '" data-dintentof="' + esc(docKey(p.hashtag)) + '"><p class="hint">' + icon('lock') + ' ' + Hx('SayIsLimited05yz', "#{} is limited.", esc(p.hashtag)) + '</p></section>';
        const body = docBody(p, d), h = 'h' + Math.min(p.depth + 2, 5);
        return '<section class="d' + Math.min(p.depth, 3) + '" data-dintentof="' + esc(docKey(p.hashtag)) + '"><' + h + '>' + '<a href="/' + esc(p.hashtag) + '">' + titleOf(p).replace(/<\/?a\b[^>]*>/g, '') + '</a>' + '</' + h + '>' + (d.article && !p.depth ? artTop(d) : '') + body.html + mediaOf(p, body.media) + (d.article && p.depth ? artFoot(p, d) : '')
          + (!p.depth && many ? '<ul class="dways">' + ways.map(w => '<li>' + docGo(w, '<b>' + titleOf(w).replace(/<\/?a\b[^>]*>/g, '') + '</b><span>' + esc(docFirst(w)) + '</span>') + '</li>').join('') + '</ul>' : '') + '</section>';
      }).join('') + (d.more ? '<p class="hint">' + Hx('SayTheTreeGoesOnBeyondWhatIsShownHere9cym', "The tree goes on beyond what is shown here.") + '</p>' : '') + (d.article ? artEnd(d) : '') + '</article></div>';
  };

  /* ---------- the tree beside it ---------- */
  const docEl = tag => document.querySelector('.doc section[data-dintentof="' + CSS.escape(docKey(tag)) + '"]');
  // how far down the head and, on a phone, the bar of the tree reach: an intent is gone to just below them
  const docTop = () => { const h = document.querySelector('#main .head'), b = document.querySelector('.dtnow'), r = h ? h.getBoundingClientRect() : null; return (r ? Math.max(0, parseFloat(getComputedStyle(h).top) || 0) + r.height : 0) + (b && b.offsetParent ? b.offsetHeight : 0); };
  function docMark(tag, held) {
    const nav = document.querySelector('.dtree'), d = docAt.data; if (!nav || !d) return;
    docAt.now = docKey(tag);
    const by = new Map(d.intents.map(p => [docKey(p.hashtag), p])), way = []; for (let p = by.get(docAt.now); p; p = p.parent ? by.get(docKey(p.parent)) : null) way.unshift(p);
    const on = new Set(way.map(p => docKey(p.hashtag)));
    nav.querySelectorAll('li[data-dn]').forEach(li => { const k = li.dataset.dn, open = !docAt.shut.has(k) && (on.has(k) || docAt.open.has(k)) || !li.parentElement.closest('li'), f = li.querySelector(':scope > .dtl > .dtf'), a = li.querySelector(':scope > .dtl > a');
      li.classList.toggle('open', open); if (f) f.setAttribute('aria-expanded', open ? 'true' : 'false'); if (k === docAt.now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    nav.querySelector('.dtnow span').textContent = (way.length > 1 ? way.slice(1) : way).map(p => p.title || '#' + p.hashtag).join(' › ');
    const a = nav.querySelector('a[aria-current]'), box = nav.querySelector(':scope > ul'); if (!a || held) return;
    const room = box.scrollHeight > box.clientHeight + 4 ? box : nav, r = a.getBoundingClientRect(), b = room.getBoundingClientRect(); if (r.height && (r.top < b.top + 8 || r.bottom > b.bottom - 8)) room.scrollTop += r.top - b.top - b.height / 3;      // the tree scrolls by itself, and the page stays where it is
  }
  function docFollow() {
    if (docAt.stop) docAt.stop();
    const doc = document.querySelector('.doc'), parts = doc ? [...doc.querySelectorAll('section[data-dintentof]')] : []; if (!parts.length) return;
    let frame = 0; const look = () => { frame = 0; if (!doc.isConnected) return docAt.stop && docAt.stop(); if (Date.now() < docAt.still) return;
      const line = docTop() + 40, end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2; let now = parts[0]; for (const s of parts) if (s.getBoundingClientRect().top <= line) now = s; else break;
      if (end && window.scrollY > 0) now = parts[parts.length - 1]; if (now.dataset.dintentof !== docAt.now) docMark(now.dataset.dintentof); };
    const soon = () => { if (!frame) frame = requestAnimationFrame(look); };
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
    docAt.stop = () => { removeEventListener('scroll', soon); removeEventListener('resize', soon); docAt.stop = null; };
    const at = decodeURIComponent(location.hash.slice(1)), was = (history.state || {}).doc; docMark(docAt.now || parts[0].dataset.dintentof);
    if (was) { history.replaceState(null, '', location.href); window.scrollTo(0, was); look(); }      // back from a page one of its links led to: where the reader was
    else if (at && docEl(at) && docAt.asked !== location.href) { docAt.asked = location.href; docJump(at, true); }      // an address that names an intent of the document opens on it, once
    else look();
  }
  function docJump(tag, first) {
    const s = docEl(tag); if (!s) return false;
    docAt.shut.delete(docKey(tag)); docMark(tag); docAt.still = Date.now() + 900;
    const calm = first || window.matchMedia('(prefers-reduced-motion: reduce)').matches, to = () => window.scrollTo({ top: s.dataset.dintentof === docKey(docAt.root) ? 0 : Math.max(0, s.getBoundingClientRect().top + window.scrollY - docTop() - 6), behavior: calm ? 'auto' : 'smooth' });
    to(); if (first) for (const t of [150, 600]) setTimeout(() => { if (s.isConnected && Date.now() < docAt.still) to(); }, t);      // once more as the pictures above it come in
    return true;
  }
  document.addEventListener('click', e => {
    if (!document.querySelector('.doc')) return;
    const nav = e.target.closest('.dtree'), bar = e.target.closest('[data-dtree]'), fold = e.target.closest('[data-dfold]'), all = e.target.closest('[data-dall]'), plain = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
    const shut = () => { const t = document.querySelector('.dtree'); if (t) { t.classList.remove('up'); t.querySelector('.dtnow').setAttribute('aria-expanded', 'false'); } };
    if (bar) { const up = nav.classList.toggle('up'); bar.setAttribute('aria-expanded', up ? 'true' : 'false'); return docMark(docAt.now); }
    if (fold) { const k = fold.dataset.dfold, on = fold.getAttribute('aria-expanded') === 'true'; if (on) { docAt.shut.add(k); docAt.open.delete(k); } else { docAt.open.add(k); docAt.shut.delete(k); } return docMark(docAt.now, true); }
    if (all) { docAt.all.add(all.dataset.dall); const [h, s] = all.dataset.dall.split(':'), p = docAt.data.intents.find(x => docKey(x.hashtag) === h), box = all.closest('.dlist'); if (p && box) box.outerHTML = docList(all.dataset.dall, p.lists[s]); return; }
    if (plain && e.target.closest('a[href]')) history.replaceState({ doc: Math.round(window.scrollY) }, '', location.href);      // where the reader is, kept with this page in the history for when they come back to it
    // a title in the tree, a way on from the top, and a #hashtag in the words of an intent that is here: gone to in the document
    const go = e.target.closest('[data-dgo]'), tag = go ? go.dataset.dgo : plain && e.target.closest('.doc .text a.tag.ref') ? e.target.closest('a').getAttribute('href').slice(1) : '';
    if (tag && plain && docEl(tag)) { e.preventDefault(); e.stopPropagation(); history.replaceState(null, '', location.pathname + location.search + (docKey(tag) === docKey(docAt.root) ? '' : '#' + (docAt.data.intents.find(p => docKey(p.hashtag) === docKey(tag)) || { hashtag: tag }).hashtag)); docAt.asked = location.href; shut(); return docJump(tag); }
    if (!nav) shut();
  }, true);
  leaving.push(() => { if (docAt.stop) docAt.stop(); });
