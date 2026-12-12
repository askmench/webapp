/* Mench web app: reads and writes the ledger through the server's API.
   Addresses, as the ledger's own @URLStructure lays them down:
              /            the home of the site you are on (@Home)
              /@handle     one user; ?tab= picks an entry of the ledger's user menu by its handle, as in ?tab=Followers
              /hashtag     one post; opening it enters discovery mode, where its author's sequence decides what comes next
              /apphandle   an app: a user the ledger lists under @apps, at the address its handle spells, as in /stats,
                           /search, /history, /about. An app that reads one post is followed by its hashtag (/sheet/hashtag,
                           /doc/hashtag), and /history/123 is one chain, shown whole. An app's address takes precedence
                           over a hashtag of the same name.
   No page has an address of its own making: APP_VIEWS says which user of the ledger each page of this code stands for,
   and the address is that user's handle, read from the ledger each time. */
(() => {
  'use strict';
  const SITE = window.MENCH_SITE || { name: 'Mench', handle: 'MENCH' };
  let ME = null;                                           // the signed-in member, or null
  // What things are called. A part of this page that stands for a user on the ledger (an app, a menu entry, a button)
  // shows that user's own name and cover. They arrive with the page and are read again whenever the ledger changes.
  let LEDGER = window.MENCH_WORDS || { words: {} };
  const word = handle => (LEDGER.words || {})[String(handle).toLowerCase()] || null;
  const W = handle => (word(handle) || {}).name || handle;   // the name the ledger gives it; its handle when the ledger does not have it
  // What the page says in its own words. Every such text is also a user on the ledger, born with the text as its name
  // and listed under @Words (words.js; the server writes the users it finds in this file at its start). The page shows
  // the name the ledger gives that user today, so renaming it there renames it here. {} is where a value goes. The calls
  // are written by a tool: write the text plainly and run `node tools/words.js --write`. On a merge conflict in this
  // file, keep your own line and run it again.
  //   Tx: a place that takes plain text.   Hx: inside HTML, escaped.   Mx: inside HTML, escaped, with <b>, <i>, <code>… kept.
  // They are plain functions on purpose: a text written before the ledger's words are read still gets its own.
  const SAID = new Map();                                    // what has been shown: the handle of a text's user → what it says now
  function saidAs(handle, text) { let now; try { now = LEDGER.said && LEDGER.said[handle]; } catch (e) { now = ((window.MENCH_WORDS || {}).said || {})[handle]; } const name = typeof now === 'string' && now ? now : text; try { SAID.set(handle, name); } catch (e) { /* before the page has begun */ } return name; }
  function Tx(handle, text) { const a = arguments, name = saidAs(handle, text); let i = 2; return name.indexOf('{}') < 0 ? name : name.replace(/\{\}/g, () => i < a.length ? '' + a[i++] : ''); }
  function saidSafe(s) { return s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
  function Hx(handle, text) { const a = arguments, parts = saidAs(handle, text).split('{}'); let out = saidSafe(parts[0]); for (let k = 1; k < parts.length; k++) out += (k + 1 < a.length ? '' + a[k + 1] : '') + saidSafe(parts[k]); return out; }
  function Mx(handle, text) { const a = arguments, parts = saidAs(handle, text).split('{}'), safe = s => saidSafe(s).replace(/&#60;(\/?)(b|i|em|strong|code|u|kbd|small|mark|sup|sub)&#62;/g, '<$1$2>'); let out = safe(parts[0]); for (let k = 1; k < parts.length; k++) out += (k + 1 < a.length ? '' + a[k + 1] : '') + safe(parts[k]); return out; }
  const H = handle => (word(handle) || {}).handle || handle; // the handle it goes by on the ledger today, for an address that names it
  // The pages of this code that are apps, and the user of the ledger each stands for (a key of the legend's words). A page's
  // address is "/" and that user's handle, as the ledger spells it today: rename the handle and the address follows.
  const APP_VIEWS = { api: 'API', agents: 'AllAIAgents', testcases: 'TestCases', loops: 'Loops', firststeps: 'FirstSteps', calendar: 'calendar', notifications: 'Notifications', tasks: 'tasks', explore: 'Search', feed: 'feed', stats: 'stats', apps: 'apps', about: 'about', ledger: 'history', login: 'login', logout: 'logout', sheet: 'sheet', list: 'list', doc: 'doc', json: 'JSON', saved: 'saved', reports: 'moderation', pass: 'pass', names: 'NameSearch', suggest: 'WhoToFollow', messages: 'Messages', flattentree: 'FlattenTree', treelister: 'TreeLister', treeinfo: 'DiscoveryTreeInfo', monthlytokens: 'MonthlyTokens', postdupes: 'IdeaDuplicates', postorphans: 'IdeaOrphaned', userdupes: 'SourceDuplicates', userorphans: 'SourceOrphaned', iconsearch: 'IconSearch', usage: 'AIUsage', pms: 'PMSImporter', allmodels: 'AllModels', relaunch: 'Relaunch', fork: 'fork', listings: 'Listings', people: 'People', reservations: 'Reservations', channels: 'Channels', listingchannels: 'ListingChannels' };
  const urlOf = view => '/' + String(H(APP_VIEWS[view])).toLowerCase();
  const PAGES = ['api', 'agents', 'testcases', 'loops', 'firststeps', 'explore', 'feed', 'stats', 'apps', 'about', 'ledger', 'login', 'sheet', 'list', 'doc', 'saved', 'reports', 'names', 'suggest', 'usage', 'messages', 'tasks', 'notifications', 'calendar', 'flattentree', 'treelister', 'treeinfo', 'monthlytokens', 'postdupes', 'postorphans', 'userdupes', 'userorphans', 'iconsearch', 'pms', 'allmodels', 'relaunch', 'fork', 'listings', 'people', 'reservations', 'channels', 'listingchannels'];      // the apps this page draws itself; the server answers for the rest (logout, json, pass)
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const post = async (path, body) => (await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) })).json();
  let heard = null;                                        // while a view is being read: what the server answered, so two readings can be compared
  const get = async path => {
    const r = await fetch(path, { headers: { accept: 'application/json' } });
    if (r.status === 404) { if (heard) heard.push(path + ' 404'); return null; }
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The server did not answer');
    const text = await r.text();
    if (heard) heard.push(path + ' ' + text);
    return JSON.parse(text);
  };
  const ask = async path => { try { const r = await fetch(path, { headers: { accept: 'application/json' } }); return r.ok ? await r.json() : null; } catch (e) { return null; } };   // a plain question that is never part of a view's reading
  const n = x => Number(x || 0).toLocaleString();

  /* ---------- icons: the Font Awesome kit when it loads, a small free set otherwise ---------- */
  let kit = false;
  // An icon is the cover of a user on the ledger: the user born @Icon and the icon's name (registry.js writes them, under
  // @Interface). Its cover says what is drawn, so the ledger decides every icon; until the ledger holds one, its name does.
  const iconUser = name => word(name === 'search' ? 'IconMagnifier' : 'Icon' + name.replace(/[^a-z0-9]/gi, ''));      // @IconSearch was an app already, so the magnifying glass has a handle of its own
  const icon = name => {
    const on = /-on$/.test(name), base = name.replace(/-on$/, ''), u = iconUser(base), c = u ? String(u.cover || '').trim() : '';
    const mine = /^[A-Za-z0-9_ -]*\bfa-[a-z0-9-]+[A-Za-z0-9_ -]*$/.test(c), at = u ? ' data-icon="@' + esc(u.handle) + '"' : '';
    if (kit) return '<i class="' + (mine ? c : 'far fa-' + base) + (on ? ' fas' : '') + '"' + at + ' aria-hidden="true"></i>';
    const set = window.MENCH_ICONS || {}, own = mine ? (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => set[x]) : '';
    const d = (own && (on ? set[own + '-on'] : null)) || set[own] || set[name] || set[base];
    return d ? '<svg class="ic" viewBox="0 0 ' + d[0] + ' ' + d[1] + '"' + at + ' aria-hidden="true"><path d="' + d[2] + '"/></svg>' : '';
  };
  const ICON_CLASS = /^(?=.*(?:^| )fa-[a-z0-9-]+(?: |$))[A-Za-z0-9_ -]+$/;   // a picture kept on the ledger as icon classes, such as "far fa-deer"
  // The cover of a user on the ledger, as an icon: its own classes when the icon kit has loaded, the nearest of the small
  // free set when it has not, and `or` (a name in that set) when the cover is not an icon at all.
  const coverIcon = (cover, or) => {
    const c = String(cover || '').trim();
    if (/^(https:\/\/|\/)\S+$/.test(c)) return '<img class="cvi" src="' + esc(c) + '" alt="" loading="lazy">';      // a cover that is a picture is drawn as that picture
    if (c && c.length <= 16 && !/[\w<>&\s]/.test(c)) return '<span class="cve">' + esc(c) + '</span>';              // and an emoji as itself
    if (ICON_CLASS.test(c) && kit) return '<i class="' + c + '" aria-hidden="true"></i>';
    const known = ICON_CLASS.test(c) ? (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => (window.MENCH_ICONS || {})[x]) : '';
    // a cover may also name the kind whose colour it wears ("appender_" and the kind's id, as the ledger has always written it)
    const tint = ICON_CLASS.test(c) ? (c.match(/(?:^| )(appender_\d+)(?= |$)/) || [])[1] : '';
    return known || or ? (tint ? '<span class="' + tint + '">' + icon(known || or) + '</span>' : icon(known || or)) : '';
  };
  const pic = (handle, or) => coverIcon((word(handle) || {}).cover, or);     // the icon the ledger gives a part of the interface
  let tries = 0, started = false;                           // started: the reader is known and the page has been drawn for them
  const probe = setInterval(() => {
    // the kit's icons are drawn in place of the small set's; before the page's first drawing there is nothing to draw again,
    // and drawing then would be for a visitor: a member saw the sign-in screen for a moment (Shervin, 9 December)
    if (window.FontAwesome || window.FontAwesomeKitConfig) { kit = true; clearInterval(probe); if (started) render(); } else if (++tries > 20) clearInterval(probe);
  }, 300);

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
        + r.rows.map(row => '<tr>' + row.map((c, i) => i === 0 ? '<th scope="row">' + cell(c) + '</th>' : '<td>' + cell(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : (r.cols.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayTheLedgerHoldsNothingOfThisKindRightNow3vgs', "The ledger holds nothing of this kind right now.")) : ''));
  }
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-report]')) return;
    e.preventDefault();
    const v = f.v.value.trim().replace(/^#/, '');
    go(f.dataset.field === 'post' ? '/' + f.dataset.report + (v ? '/' + encodeURIComponent(v) : '') : '/' + f.dataset.report + (v ? '?q=' + encodeURIComponent(v) : ''));
  });
  // minimal (Focus, one post at a time): only what the reader reads. A line that only wires the post (a reference with a
  // mark in front of it, such as +@Name, or a reference standing alone) is left out; its photos and videos still show.
  /* ---------- messages ---------- */
  const chatDraft = new Map(), chatState = { key: '', bottom: true, files: [], requests: false, reply: null, source: '', done: false };
  // which source the inbox shows and whether what is pending or what is done: kept on this device, so Messages opens as it was left
  try { const was = JSON.parse(localStorage.getItem('mench.inbox') || '{}'); chatState.source = typeof was.source === 'string' ? was.source.slice(0, 60) : ''; chatState.done = was.done === true; } catch (e) { /* a browser that keeps nothing: all sources, pending */ }
  const inboxKeep = () => { try { localStorage.setItem('mench.inbox', JSON.stringify({ source: chatState.source, done: chatState.done })); } catch (e) { /* not kept */ } };
  const people = list => list.map(u => esc(u.name || u.handle)).join(', ');
  const chatHref = key => urlOf('messages') + '/' + key.split('+').map(encodeURIComponent).join('+');
  // The left column: every conversation, the latest first. A chat is a set of members; a conversation with an AI app is
  // everything the member asked it and everything it answered them, private or public (Shervin, 7 December).
  // What a connection brought in sits in the same list (Shervin, 9 December): a conversation with a guest, an email thread,
  // a review. Each is a row with its source, its newest message and a button that says it is done. Above the list: which
  // source to show (all of them, one connection, or the member's own chats alone), and pending or done.
  const inRow = (t, at, src) => { const href = chatHref('in:' + t.tag), last = t.last || {};
    return '<li class="inrow"><a href="' + esc(href) + '"' + (at === href ? ' aria-current="page"' : '') + '><span class="chatav insrc" title="' + esc(src ? src.name : '') + '">' + coverIcon(src ? src.cover : '', t.kind === 'GuestReviews' ? 'heart' : 'comment') + '</span><span class="chatmid"><b>' + esc(t.title) + '</b><small>'
      + (last.way === 'out' ? icon('arrow-right') + ' ' : '') + esc((last.who ? last.who + ': ' : '') + (last.text || '')) + '</small></span><span class="dim chatwhen">' + (t.time ? ago(t.time) : '') + '</span></a>'
      + (t.done ? '<button type="button" class="indone on" data-indone="' + esc(t.tag) + '" data-on="0" title="' + Hx('SayMarkAsPending', "Mark as pending") + '" aria-label="' + Hx('SayMarkAsPending', "Mark as pending") + '">' + icon('clock-rotate-left') + '</button>'
        : '<button type="button" class="indone" data-indone="' + esc(t.tag) + '" data-on="1" title="' + Hx('SayMarkAsDone', "Mark as done") + '" aria-label="' + Hx('SayMarkAsDone', "Mark as done") + '">' + icon('check') + '</button>') + '</li>'; };
  // the button over a thread that says it is done, or pending again
  const inDoneBtn = (tag, isDone) => isDone ? '<button type="button" class="btn small line indoneb" data-indone="' + esc(tag) + '" data-on="0">' + icon('check') + '<span>' + Hx('SayDone', "Done") + '</span><small>' + Hx('SayMarkAsPending', "Mark as pending") + '</small></button>'
    : '<button type="button" class="btn small indoneb" data-indone="' + esc(tag) + '" data-on="1">' + icon('check') + '<span>' + Hx('SayMarkAsDone', "Mark as done") + '</span></button>';
  function chatList(r, at, box) {
    const start = '<form class="chatnew" data-chatto hidden><label for="chatto">' + Hx('SayTo', "To") + '</label><input id="chatto" name="to" list="chattolist" autocomplete="off" placeholder="' + Hx('SayHandleAnotherForAGroup9rpu', "@handle, @another for a group") + '" aria-describedby="chattosay"><datalist id="chattolist"></datalist>'
      + '<button class="btn small">' + Hx('SayOpenTheChat', "Open the chat") + '</button><p class="dim" id="chattosay" aria-live="polite"></p></form>';
    if (!r || !r.chats) return start + empty(Tx('SayYourMessagesCouldNotBeRead', "Your messages could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const sources = (box && box.sources) || [], inbox = sources.length > 0, src = !inbox ? 'dm' : chatState.source === 'dm' || sources.some(x => x.handle === chatState.source) ? chatState.source : '', srcOf = new Map(sources.map(x => [x.handle, x]));
    // requests wait apart (Shervin, 8 December): chats begun by people the member does not follow, until accepted or answered
    const asks = r.chats.filter(c => c.request), showAsks = chatState.requests && asks.length > 0 && (src === 'dm' || src === '');
    const own = [...r.chats.filter(c => !c.request).map(c => ({ c, time: c.last ? c.last.time : '' })), ...(r.ai || []).map(a => ({ a, time: a.last ? a.last.time : '' }))];
    const theirs = src === 'dm' || !box || !box.threads ? [] : box.threads.map(t => ({ t, time: t.time || '' }));
    // all sources, pending: the member's own chats stand among the rest by time, down to where this page of the rest ends
    const floor = box && box.more && theirs.length ? Date.parse(theirs[theirs.length - 1].time) || 0 : 0, when = x => Date.parse(x.time) || 0;
    const rows = (showAsks ? asks.map(c => ({ c, time: c.last ? c.last.time : '' })) : src === 'dm' ? own : src === '' && !chatState.done ? [...theirs, ...own.filter(x => when(x) >= floor)] : theirs).sort((x, y) => when(y) - when(x));
    const asksBar = !asks.length || (src !== 'dm' && src !== '') ? '' : '<button type="button" class="chatasks" data-chatasks aria-pressed="' + !!showAsks + '">' + pic('MessageRequests', 'comment') + '<span>' + (showAsks ? Hx('SayBackToYourMessages', "Back to your messages") : esc(W('MessageRequests') || Tx('SayRequests', "Requests"))) + '</span>' + (showAsks ? '' : '<b>' + asks.length + '</b>') + '</button>';
    const old = sources.filter(x => x.old > 0 && (src === '' || src === x.handle));
    const bar = !inbox ? '' : '<div class="inbar"><select class="field" data-insrc aria-label="' + Hx('SayShowTheConversationsOf', "Show the conversations of") + '"><option value=""' + (src === '' ? ' selected' : '') + '>' + Hx('SayAllSources', "All sources") + '</option>'
      + sources.map(x => '<option value="' + esc(x.handle) + '"' + (src === x.handle ? ' selected' : '') + '>' + esc(x.name) + (x.pending ? ' (' + n(x.pending) + ')' : '') + '</option>').join('')
      + '<option value="dm"' + (src === 'dm' ? ' selected' : '') + '>' + Hx('SayDirectMessages', "Direct messages") + '</option></select>'
      + (src === 'dm' ? '' : '<span class="inst"><button type="button" data-instate="" aria-pressed="' + !chatState.done + '">' + Hx('SayPending0z5c', "Pending {}", '<b>' + (n(box.pending || 0)) + '</b>') + '</button><button type="button" data-instate="done" aria-pressed="' + !!chatState.done + '">' + Hx('SayDone9x6f', "Done {}", '<b>' + (n(box.done || 0)) + '</b>') + '</button></span>') + '</div>'
      + (old.length && !chatState.done ? '<p class="hint inold">' + icon('clock-rotate-left') + ' ' + Hx('SayAreStillOnePostEachAsTheyWereFirstBroughtInP1c0s', "{} are still one post each, as they were first brought in. Press Update on the connection in {} and each becomes a thread here.", (old.map(x => Hx('SayOf0d97', "{} of {}", '<b>' + n(x.old) + '</b>', esc(x.name))).join(', ')), '<a class="u" href="' + urlOf('pms') + '">' + (esc(W('PMSImporter'))) + '</a>') + '</p>' : '');
    const line = (href, av, many, name, last, group, ai) => '<li><a href="' + esc(href) + '"' + (at === href ? ' aria-current="page"' : '') + '><span class="chatav' + (many ? ' many' : '') + '">' + av + '</span><span class="chatmid"><b>' + name + (ai ? ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i>' : '') + '</b><small>'
      + (last ? (last.by === ME.handle ? Hx('SayYou0yqt', "You:") + ' ' : group ? '@' + esc(last.by) + ': ' : '') + esc((last.text || (last.files ? 'A photo or a video' : '')).replace(/\s+/g, ' ').slice(0, 90)) : '') + '</small></span><span class="dim chatwhen">' + (last ? ago(last.time) : '') + '</span></a></li>';
    return start + bar + asksBar + (rows.length ? '<ul class="chats">' + rows.map(x => x.t ? inRow(x.t, at, srcOf.get(x.t.source))
        : x.a ? line(chatHref('ai:' + x.a.app.handle), avatar(x.a.app), false, esc(x.a.app.name), x.a.last, false, true)
        : (() => { const c = x.c, who = c.with.length ? c.with : [{ handle: ME.handle, name: ME.name }]; return line(chatHref(c.key), who.slice(0, 2).map(u => avatar(u)).join(''), who.length > 1, people(who), c.last, who.length > 1); })()).join('') + '</ul>'
        + (box && box.more && src !== 'dm' && !showAsks ? '<p class="chatolder"><button type="button" class="btn line small" data-inmore="' + esc(box.more) + '">' + Hx('SayOlderConversations', "Older conversations") + '</button></p>' : '')
      : src === 'dm' || !inbox ? empty(Tx('SayNoMessagesYet', "No messages yet"), Tx('SayPressNewMessageNameOnePersonOrSeveralAndWrit374e', "Press New message, name one person or several, and write. Only the people you name will read it."))
      : chatState.done ? empty(Tx('SayNothingDoneYet', "Nothing done yet"), Tx('SayAConversationYouMarkAsDoneIsKeptHere5fzq', "A conversation you mark as done is kept here."))
      : empty(Tx('SayNothingIsPending', "Nothing is pending"), Tx('SayEveryConversationHereHasBeenMarkedAsDoneANew4f2f', "Every conversation here has been marked as done. A new message brings its conversation back.")));
  }
  // A thread a connection brought in: what it is about, then every message in the order they were sent. What came from the
  // other side stands on the left, what our side sent on the right, a note of the team's between them. The words are shown
  // as they were written and name nobody: an @ a guest typed is not a reference.
  async function inThreadPage(tag) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + encodeURIComponent('in:' + tag) + (/^\d{1,6}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your conversations") + '">' + icon('arrow-left') + '</a>';
    if (!r || !r.ok) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That conversation cannot be opened"), Tx('SayItIsNotAmongTheConversationsYourConnectionsB83b1', "It is not among the conversations your connections brought in."));
    document.title = r.title + ' | ' + W('Messages');
    const key = 'in:' + r.tag;
    if (chatState.key !== key) { chatState.key = key; chatState.bottom = true; chatState.files = []; chatState.reply = null; }
    // a thread of texts, calls or chat messages is answered from here, through the number it runs through (Shervin, 9 December)
    // (11 December: a conversation a PMS brought in is answered too, sent through that PMS the way the guest last wrote, or another way chosen here)
    const a = r.kind === 'PMSTexts' || r.kind === 'PMSWhatsApp' || r.kind === 'Conversations' ? await get('/api/msg/thread?thread=' + encodeURIComponent(r.tag)).catch(() => null) : null, can = (a && a.ok && a.can) || {};
    if (inDraft.key !== key) { inDraft.key = key; inDraft.text = ''; inDraft.way = ''; }
    const ways = (a && a.ways) || [], wayNow = ways.some(w => w.key === inDraft.way) ? inDraft.way : ways.length ? ways[0].key : '';
    ready = () => { if (chatState.bottom) window.scrollTo(0, document.documentElement.scrollHeight); };
    // (a message here is not reported as seen, as one of a chat is: nobody waits for a receipt, and every one would be a chain)
    const msg = m => '<li class="msg' + (m.way === 'out' ? ' own' : m.way === 'note' ? ' note' : '') + '" data-inmid="' + esc(m.tag) + '"><div class="bubble"><b class="msgby">' + (m.by ? '<a href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + esc(m.who || m.by.name) + '</a>' : esc(m.who || r.source.name)) + '</b>'
      + '<p class="intext">' + esc(m.text) + '</p><a class="msgwhen" href="/' + esc(m.tag) + '" title="' + esc(m.time ? new Date(m.time).toLocaleString() : '') + '">' + esc(m.via ? m.via + ' · ' : '') + (m.time ? ago(m.time) : '') + '</a></div></li>';
    return '<div class="chathead inhead">' + back + '<a class="chatav insrc" href="/@' + esc(r.source.handle) + '" data-glance="@' + esc(r.source.handle) + '">' + coverIcon(r.source.cover, 'comment') + '</a><div><b>' + esc(r.title) + '</b><small class="dim">' + esc(r.source.name) + ' · ' + (r.count === 1 ? Hx('Say1Message5257', "1 message") : Hx('SayMessages9zej', "{} messages", n(r.count))) + '</small></div>'
      + inDoneBtn(r.tag, r.done) + '</div>'
      + (r.about.length || (a && a.member) ? '<p class="inabout">' + r.about.map(a => '<a class="pmschip" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'cube') + esc(a.name) + '</a>').join('')
        // whoever wrote in from a number a member of Mench signs in with: said here, looked up now and kept nowhere
        + (a && a.member ? '<a class="pmschip" href="/@' + esc(a.member.handle) + '" data-glance="@' + esc(a.member.handle) + '">' + coverIcon(a.member.cover, 'user') + Hx('SayOnMench55dy', "On Mench: {}", '<b>' + esc(a.member.name) + '</b>') + '</a>' : '') + '</p>' : '')
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlierMessages', "Earlier messages") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '">' + Hx('SayTheLatestMessages', "The latest messages") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet.") + '</p>')
      + (can.text ? '<form class="insend" data-insend="' + esc(r.tag) + '"><textarea class="field" name="text" rows="2" maxlength="' + esc(a.most || 1600) + '" placeholder="' + (r.kind === 'PMSWhatsApp' ? Hx('SayWriteAWhatsAppMessage2249', "Write a WhatsApp message") : r.kind === 'Conversations' ? Hx('SayWriteAnAnswer', "Write an answer") : Hx('SayWriteAText', "Write a text")) + '" aria-label="' + Hx('SayYourAnswer', "Your answer") + '" required>' + esc(inDraft.text) + '</textarea>'
          + '<div class="insendrow"><span class="dim">' + icon('lock') + ' ' + Hx('SaySentThroughAndWrittenHereAsYourPostReadOnlyB70tc', "Sent through {} and written here as your post, read only by the members of this connection.", '<b>' + esc(a.through || r.source.name) + '</b>') + (a.assistant ? ' ' + icon('robot') + ' ' + Hx('SayAnAIAssistantAnswersThisNumberToo253o', "An AI assistant answers this number too.") : '') + '</span>'
          + (ways.length > 1 ? '<label class="insway"><span class="dim">' + Hx('SaySendBy', "Send by") + '</span><select name="way" class="field" aria-label="' + Hx('SaySendBy', "Send by") + '">' + ways.map(w => '<option value="' + esc(w.key) + '"' + (w.key === wayNow ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('') + '</select></label>' : '')
          + (can.call ? '<button type="button" class="btn small line" data-incall=""' + esc(r.tag) + '" data-with="' + esc(a.with || '') + '">' + pic('PMSCall', 'microphone') + '<span>' + esc(W('PMSCall')) + '</span></button>' : '')
          + '<button type="submit" class="btn small">' + pic('PMSSendMessage', 'arrow-right') + '<span>' + esc(W('PMSSendMessage')) + '</span></button></div></form>'
        : '<div class="inreply"><p class="dim">' + icon('lock') + ' ' + (a ? Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe36uw', "Private: read by whoever made this connection and the members of its company.") + (a.why ? ' ' + esc(a.why) + '.' : '') : Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe9l3g', "Private: read by whoever made this connection and the members of its company. It is answered where it came from for now: answering from here is not built yet.")) + '</p>' + inDoneBtn(r.tag, r.done) + '</div>');
  }
  // what is being written in answer to a thread, kept while the page is open: drawing the page again does not lose it
  const inDraft = { key: '', text: '', way: '' };
  document.addEventListener('input', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] textarea')) inDraft.text = box.value; });
  document.addEventListener('change', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] select[name=way]')) inDraft.way = box.value; });
  document.addEventListener('keydown', e => { const box = e.target; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && box && box.matches && box.matches('form[data-insend] textarea')) { e.preventDefault(); box.form.requestSubmit(); } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches) return;
    if (f.matches('form[data-insend]')) {                    // an answer: sent through the thread's own number, then the thread is read again
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'), text = f.text.value.trim(); if (btn.disabled || !text) return;
      btn.disabled = true;
      const r = await post('/api/msg/send', { thread: f.dataset.insend, text, way: f.way ? f.way.value : undefined }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      inDraft.text = ''; f.text.value = ''; chatState.bottom = true; if (document.activeElement) document.activeElement.blur();
      return render();
    }
    if (f.matches('form[data-innew]')) {                     // a new text: through one of the numbers of a phone connection
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
      const cut = f.from.value.indexOf(' '), to = f.to.value.trim(), text = f.text.value.trim();
      if (!to || !text) return sayIn(f, Tx('SayFillInEveryField', "Fill in every field"));
      sayIn(f, ''); btn.disabled = true;
      const r = await post('/api/msg/send', { connection: f.from.value.slice(0, cut), from: f.from.value.slice(cut + 1), to, text }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      $('dlg').close(); toast(Tx('SaySent', "Sent"));
      return r.thread ? go(chatHref('in:' + r.thread)) : render();
    }
    if (f.matches('form[data-incallform]')) {                // a call: the member's own phone rings first, then theirs
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'), my = f.my.value.trim(); if (btn.disabled) return;
      if (!my) return sayIn(f, Tx('SayEnterYourOwnPhoneNumber', "Enter your own phone number"));
      sayIn(f, ''); btn.disabled = true;
      const r = await post('/api/msg/call', { thread: f.dataset.incallform, my }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      try { localStorage.setItem('menchMyPhone', my); } catch (err) { /* asked for again next time */ }
      $('dlg').close(); toast(Tx('SayYourPhoneRingsFirstAnswerItAndTheCallGoesOnT8tvc', "Your phone rings first. Answer it, and the call goes on to them"));
    }
  });
  document.addEventListener('click', async e => {
    const ring = e.target.closest('[data-incall]'), fresh = e.target.closest('[data-innewtext]');
    if (ring) {
      let mine = ''; try { mine = localStorage.getItem('menchMyPhone') || ''; } catch (err) { mine = ''; }
      return dialog(W('PMSCall') + (ring.dataset.with ? ' ' + ring.dataset.with : ''), pic('PMSCall', 'microphone'), '<p class="hint">' + esc((word('PMSCall') || {}).about || '') + '</p>'
        + fl('incallmy', Tx('SayYourOwnPhoneNumber', "Your own phone number"), '<input class="field" id="incallmy" name="my" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 604 555 0123" value="' + esc(mine) + '" required>', Hx('SayWithItsCountryCodeItIsKeptInThisBrowserAlone8gmw', "With its country code. It is kept in this browser alone, and never shown to them."))
        + dlgEnd(W('PMSCall')), { incallform: ring.dataset.incall });
    }
    if (fresh) {
      if (fresh.disabled) return; fresh.disabled = true;
      const r = await get('/api/msg/froms').catch(() => null), srcs = (r && r.sources) || [];
      fresh.disabled = false;
      if (!srcs.length) return toast(Tx('SayNoneOfYourPhoneConnectionsMaySendATextYetInC8oxb', "None of your phone connections may send a text yet. In Connectors, give one Read and write for {}", W('PMSTexts')));
      return dialog(W('PMSNewThread'), pic('PMSNewThread', 'comment'), '<p class="hint">' + esc((word('PMSNewThread') || {}).about || '') + '</p>'
        + fl('intfrom', Tx('SayFrom', "From"), '<select class="field" id="intfrom" name="from">' + srcs.map(x => x.numbers.map(nu => '<option value="' + esc(x.connection + ' ' + nu.number) + '">' + esc(nu.number + (nu.name && nu.name !== nu.number ? ' · ' + nu.name : '') + ' · ' + x.name) + '</option>').join('')).join('') + '</select>')
        + fl('intto', Tx('SayTo', "To"), '<input class="field" id="intto" name="to" type="tel" inputmode="tel" autocomplete="off" placeholder="+1 604 555 0123" required>', Hx('SayAPhoneNumberWithItsCountryCode0bey', "A phone number, with its country code."))
        + fl('inttext', Tx('SayText', "Text"), '<textarea class="field" id="inttext" name="text" rows="4" maxlength="1600" required></textarea>')
        + dlgEnd(W('PMSSendMessage')), { innew: '1' });
    }
  });
  // which source, pending or done, a conversation marked, an older page asked for
  document.addEventListener('change', e => { const pick = e.target; if (!pick.matches || !pick.matches('select[data-insrc]')) return; chatState.source = pick.value; chatState.requests = false; inboxKeep(); pick.blur(); render(); });      // (left, so the list goes on following the ledger: a page is not drawn again under a box somebody is in)
  document.addEventListener('click', async e => {
    const t = e.target, st = t.closest('[data-instate]'), done = t.closest('[data-indone]'), more = t.closest('[data-inmore]');
    if (st) { chatState.done = st.dataset.instate === 'done'; inboxKeep(); return render(); }
    if (done) {
      e.preventDefault(); if (done.disabled) return; done.disabled = true;
      const on = done.dataset.on === '1', r = await post('/api/inbox/done', { thread: done.dataset.indone, done: on }).catch(() => null);
      if (!r || !r.ok) { done.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      toast(on ? Tx('SayMarkedAsDone', "Marked as done") : Tx('SayPendingAgain', "Pending again"));
      // shown at once, before the page is drawn again from the ledger: its row leaves the list it was in, the button over its thread turns, and the two counts follow
      const tag = done.dataset.indone, bump = (st, by) => { const b = document.querySelector('.inst button[data-instate="' + st + '"] b'); if (b) b.textContent = n(Math.max(0, Number(b.textContent.replace(/[^0-9]/g, '')) + by)); };
      for (const li of document.querySelectorAll('li.inrow')) if ((li.querySelector('[data-indone]') || {}).dataset && li.querySelector('[data-indone]').dataset.indone === tag) li.remove();
      for (const over of document.querySelectorAll('.indoneb[data-indone="' + CSS.escape(tag) + '"]')) over.outerHTML = inDoneBtn(tag, on);
      bump('', on ? -1 : 1); bump('done', on ? 1 : -1);
      return render();
    }
    if (more) {
      if (more.disabled) return; more.disabled = true;
      const src = chatState.source && chatState.source !== 'dm' ? chatState.source : '', r = await ask('/api/inbox?source=' + encodeURIComponent(src) + '&state=' + (chatState.done ? 'done' : '') + '&before=' + encodeURIComponent(more.dataset.inmore));
      if (!r || !r.ok) { more.disabled = false; return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      const list = more.closest('.mside').querySelector('ul.chats'), srcOf = new Map((r.sources || []).map(x => [x.handle, x]));
      if (list) list.insertAdjacentHTML('beforeend', r.threads.map(x => inRow(x, location.pathname, srcOf.get(x.source))).join(''));
      if (r.more) { more.dataset.inmore = r.more; more.disabled = false; } else more.closest('p').remove();
    }
  });
  // A conversation with an AI app: the member's questions on the right, its answers on the left, each marked private or
  // public; a public one is a post anyone can open. Writing here asks it in private, as a message to it alone.
  async function aiThreadPage(handle) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + encodeURIComponent('ai:' + handle) + (/^\d{1,18}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your conversations") + '">' + icon('arrow-left') + '</a>';
    if (!r || r.missing) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That conversation cannot be opened"), Tx('SayNoAIAppIsCalled8ekg', "No AI app is called @{}.", handle));
    document.title = r.app.name + ' | ' + W('Messages');
    const key = 'ai:' + r.app.handle;
    if (chatState.key !== key) { chatState.key = key; chatState.bottom = true; chatState.files = []; }
    ready = () => { const box = $('chatbox'); if (box) { box.value = chatDraft.get(key) || ''; chatGrow(box); } drawChatFiles(); if (chatState.bottom) window.scrollTo(0, document.documentElement.scrollHeight); };
    const msg = m => { const body = rich((m.title ? m.title + '\n' : '') + String(m.text || ''), m.known, m.files, 'task');      // read as a conversation: the lines that only wire a post (its ideas, the post it answers) are left out; the post itself has them all
      return '<li class="msg' + (m.mine ? ' own' : '') + '" data-mid="' + esc(m.hashtag) + '">' + (!m.mine ? '<a class="msgav" href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + avatar(m.by) + '</a>' : '')
        + '<div class="bubble">' + (!m.mine ? '<b class="msgby">' + esc(m.by.name || m.by.handle) + '</b>' : '')
        + (m.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</p>' : body.html + mediaOf({ files: body.media }, body.media))
        + '<a class="msgwhen" href="/' + esc(m.hashtag) + '" title="' + esc(new Date(m.time).toLocaleString()) + '">' + (m.public ? icon('hashtag') + ' ' + Hx('SayPublicPost3nhr', "Public post ·") + ' ' : icon('lock') + ' ') + ago(m.time) + '</a></div></li>'; };
    return '<div class="chathead">' + back + '<a href="/@' + esc(r.app.handle) + '" data-glance="@' + esc(r.app.handle) + '">' + avatar(r.app) + '</a><div><b>' + esc(r.app.name) + ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i></b><small class="dim">' + Hx('SayYourQuestionsToAndItsAnswersPrivateAndPublic3rkq', "Your questions to @{} and its answers, private and public", esc(r.app.handle)) + '</small></div></div>'
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlier', "Earlier") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '">' + Hx('SayTheLatest', "The latest") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingYetAskSomething398w', "Nothing yet. Ask @{} something.", esc(r.app.handle)) + '</p>')
      + (r.connected ? '<form class="chatsend" data-chatsend="' + esc(r.app.handle) + '"><div id="chatfiles" class="chatfiles"></div><div class="chatrow"><label class="btn line small chatadd" title="' + Hx('SayAPhotoOrAVideo', "A photo or a video") + '" aria-label="' + Hx('SayAddAPhotoOrAVideo', "Add a photo or a video") + '">' + icon('image') + '<input type="file" id="chatfile" accept="image/*,video/*" multiple hidden></label>'
          + '<textarea id="chatbox" rows="1" placeholder="' + Hx('SayAskPrivately2bo6', "Ask @{}, privately", esc(r.app.handle)) + '" aria-label="' + Hx('SayAPrivateQuestionTo2mdi', "A private question to {}", esc(r.app.name)) + '"></textarea><button class="btn small">' + Hx('SaySend', "Send") + '</button></div><p class="dim" data-msg aria-live="polite"></p></form>'
        : '<p class="note dim chatfirst">' + icon('lock') + ' ' + Hx('SayFollowAndConnectYourOwnKeyToAskItHere0u96', "Follow @{} and connect your own key to ask it here.", esc(r.app.handle)) + ' <a class="at" href="/@' + esc(r.app.handle) + '">@' + esc(r.app.handle) + '</a></p>');
  }
  async function chatPage(key) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + key.split('+').map(encodeURIComponent).join('+') + (/^\d{1,18}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your conversations") + '">' + icon('arrow-left') + '</a>';
    if (r && r.aiThread) return aiThreadPage(r.aiThread);
    if (!r || r.missing) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatChatCannotBeOpened', "That chat cannot be opened"), r && r.missing ? Tx('SayIsNotOnMench0yjo', "@{} is not on Mench.", (r.missing.join(', @'))) : Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const others = r.members.filter(u => u.id !== ME.id), group = others.length > 1;
    document.title = (others.length ? others.map(u => u.name || u.handle).join(', ') : ME.name) + ' | ' + W('Messages');
    if (chatState.key !== r.key) { chatState.key = r.key; chatState.bottom = true; chatState.files = []; chatState.reply = null; }
    chatLooked(r.key, r.messages);
    if (r.key !== key && location.pathname !== chatHref(r.key)) history.replaceState(null, '', chatHref(r.key) + location.search);
    ready = () => { const box = $('chatbox'); if (box) { box.value = chatDraft.get(r.key) || ''; chatGrow(box); } drawChatFiles(); if (chatState.bottom) window.scrollTo(0, document.documentElement.scrollHeight); };
    const msg = m => {
      const drop = m.answers ? new Set(['+#' + m.answers.hashtag.toLowerCase()]) : null;      // the line that names the message it answers is shown as the quote above it
      const body = rich((m.title && !(drop && drop.has(m.title.toLowerCase())) ? m.title + '\n' : '') + String(m.text || ''), m.known, m.files, m.task ? 'task' : 'chat', drop);      // a task in a chat reads as it does in the task app, which it opens in
      const snip = [m.title || '', ...String(m.text || '').split('\n')].filter(l => !/^\s*[;+][@#]/.test(l)).join(' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      return '<li class="msg' + (m.mine ? ' own' : '') + '" data-mid="' + esc(m.hashtag) + '" data-mby="' + esc(m.by.name || m.by.handle) + '" data-msnip="' + esc(snip || 'A photo or a video') + '">' + (group && !m.mine ? '<a class="msgav" href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + avatar(m.by) + '</a>' : '')
        + '<div class="bubble">' + (group && !m.mine ? '<b class="msgby">' + esc(m.by.name || m.by.handle) + '</b>' : '')
        + (m.answers ? '<button type="button" class="msgq" data-mgo="' + esc(m.answers.hashtag) + '"><b>' + esc(m.answers.name) + '</b><span>' + esc(m.answers.text) + '</span></button>' : '')
        + (m.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</p>' : (m.task ? '<a class="msgtask" href="' + esc(urlOf('tasks') + '?task=' + encodeURIComponent(m.hashtag)) + '">' + pic('tasks', 'list-check') + esc(W('todo')) + '</a>' : '') + body.html + mediaOf({ files: body.media }, body.media))
        + '<a class="msgwhen" href="/' + esc(m.hashtag) + '" title="' + esc(new Date(m.time).toLocaleString()) + '">' + ago(m.time) + '</a>'
        + reactsOf(m.reactions) + '</div>'
        + (m.closed ? '' : '<span class="msgacts"><button type="button" data-mreply aria-label="' + Hx('SayAnswerThisMessage', "Answer this message") + '" title="' + Hx('SayAnswerThisMessage', "Answer this message") + '">' + icon('comment') + '</button><button type="button" data-mreact aria-haspopup="menu" aria-label="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '" title="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '">' + icon('face-smile') + '</button></span>')
        + '</li>';
    };
    // a request: said above the chat, with the two answers to it
    const asking = !r.request ? '' : '<div class="chatask" role="status">' + pic('MessageRequests', 'comment') + '<span><b>@' + esc(r.request.from) + '</b> ' + Hx('SayIsNotSomeoneYouFollowAcceptToKeepThisChatWit31v6', "is not someone you follow. Accept to keep this chat with your messages. Answering accepts it too.") + '</span>'
      + '<span class="row"><button type="button" class="btn small" data-maccept="' + esc(r.request.from) + '">' + Hx('SayAccept', "Accept") + '</button><button type="button" class="btn line small" data-mblock="' + esc(r.request.from) + '">' + Hx('SayBlock', "Block") + '</button></span></div>';
    return '<div class="chathead">' + back + others.slice(0, 4).map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '</a>').join('') + '<div><b>' + (others.length ? people(others) : Hx('SayNotesToYourself', "Notes to yourself")) + '</b><small class="dim">'
        + icon('lock') + ' ' + Hx('SayPrivateOnlyCanReadThisChat0epm', "Private: only {} can read this chat", (others.length ? Hx('SayYouAnd3nfc', "you and {}", (group ? Hx('SayThesePeople3vyy', "these {} people", others.length) : '@' + esc(others[0].handle))) : Hx('SayYou8pmq', "you"))) + '</small></div></div>'
      + asking
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(r.key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlierMessages', "Earlier messages") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(r.key)) + '">' + Hx('SayTheLatestMessages', "The latest messages") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingHereYetWriteTheFirstMessage54s0', "Nothing here yet. Write the first message.") + '</p>')
      + (r.seen && r.seen.length ? '<p class="msgseen">' + icon('check') + (group ? Hx('SaySeenBy7kt7', "Seen by {}", (r.seen.map(h => '@' + esc(h)).join(', '))) : Hx('SaySeen', "Seen")) + '</p>' : '')
      + '<form class="chatsend" data-chatsend="' + esc(r.key) + '"><div id="chatre" class="chatre"' + (chatState.reply ? '' : ' hidden') + '>' + chatReHtml() + '</div><div id="chatfiles" class="chatfiles"></div><div class="chatrow"><label class="btn line small chatadd" title="' + Hx('SayAPhotoOrAVideo', "A photo or a video") + '" aria-label="' + Hx('SayAddAPhotoOrAVideo', "Add a photo or a video") + '">' + icon('image') + '<input type="file" id="chatfile" accept="image/*,video/*" multiple hidden></label>'
      + '<textarea id="chatbox" rows="1" placeholder="' + Hx('SayAMessage', "A message") + '" aria-label="' + Hx('SayAMessageTo8mcq', "A message to {}", (esc(others.length ? people(others) : Tx('SayYourself60d3', "yourself")))) + '"></textarea><button class="btn small">' + Hx('SaySend', "Send") + '</button></div><p class="dim" data-msg aria-live="polite"></p></form>';
  }
  // The reactions under a message: each emoji with how many gave it; the reader's own is marked, and a press takes it back
  const reactsOf = list => !list || !list.length ? '<span class="msgre" data-msgre hidden></span>' : '<span class="msgre" data-msgre>' + list.map(x => '<button type="button" data-mre="' + esc(x.emoji) + '" aria-pressed="' + !!x.mine + '" title="' + (x.mine ? Hx('SayTakeYourReactionBack', "Take your reaction back") : Hx('SayReactWithThisToo', "React with this too")) + '">' + esc(x.emoji) + (x.count > 1 ? '<i>' + x.count + '</i>' : '') + '</button>').join('') + '</span>';
  const chatReHtml = () => chatState.reply ? '<span>' + icon('comment') + ' ' + Hx('SayAnswering3rh9', "Answering {}: {}", '<b>' + esc(chatState.reply.by) + '</b>', esc(chatState.reply.text)) + '</span><button type="button" data-mreoff aria-label="' + Hx('SayDoNotAnswerThatMessage', "Do not answer that message") + '">' + icon('times') + '</button>' : '';
  const QUICK = ['\u{1F44D}', '\u2764\uFE0F', '\u{1F602}', '\u{1F62E}', '\u{1F622}', '\u{1F64F}'];
  let reMenu = null;
  const reClose = () => { if (reMenu) { reMenu.remove(); reMenu = null; } };
  async function reactTo(li, emoji) {
    const r = await post('/api/react', { post: li.dataset.mid, emoji }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const at = li.querySelector('[data-msgre]'); if (at) at.outerHTML = reactsOf(r.reactions);
  }
  document.addEventListener('click', async e => {
    const t = e.target;
    const asks = t.closest('[data-chatasks]'); if (asks) { chatState.requests = !chatState.requests; return render(); }
    const pick = t.closest('.remenu [data-e]'); if (pick && reMenu) { const li = reMenu.li; reClose(); return reactTo(li, pick.dataset.e); }
    if (reMenu && !t.closest('.remenu')) reClose();
    const li = t.closest('li.msg');
    if (t.closest('[data-mre]') && li) return reactTo(li, t.closest('[data-mre]').dataset.mre);
    if (t.closest('[data-mreact]') && li) {
      const b = t.closest('[data-mreact]'), menu = document.createElement('div'); menu.className = 'remenu'; menu.setAttribute('role', 'menu'); menu.li = li;
      menu.innerHTML = QUICK.map(x => '<button type="button" role="menuitem" data-e="' + x + '">' + x + '</button>').join('');
      document.body.appendChild(menu);
      const r = b.getBoundingClientRect(), w = menu.offsetWidth; menu.style.left = Math.max(8, Math.min(r.left - w / 2, innerWidth - w - 8)) + 'px'; menu.style.top = Math.max(8, r.top - menu.offsetHeight - 6) + 'px';
      reMenu = menu; return;
    }
    if (t.closest('[data-mreply]') && li) { chatState.reply = { tag: li.dataset.mid, by: li.dataset.mby, text: li.dataset.msnip }; const at = $('chatre'); if (at) { at.innerHTML = chatReHtml(); at.hidden = false; } const box = $('chatbox'); if (box) box.focus(); return; }
    if (t.closest('[data-mreoff]')) { chatState.reply = null; const at = $('chatre'); if (at) { at.innerHTML = ''; at.hidden = true; } return; }
    const goq = t.closest('[data-mgo]'); if (goq) { const to = document.querySelector('li.msg[data-mid="' + CSS.escape(goq.dataset.mgo) + '"]'); if (to) { to.scrollIntoView({ block: 'center', behavior: 'smooth' }); to.classList.add('flash'); setTimeout(() => to.classList.remove('flash'), 1400); } else go('/' + goq.dataset.mgo); return; }
    const acc = t.closest('[data-maccept]'); if (acc) { const r = await post('/api/act', { verb: 'acceptMessages', user: acc.dataset.maccept, on: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); chatState.requests = false; toast(Tx('SayAcceptedItIsWithYourMessagesNow6tok', "Accepted: it is with your messages now")); return render(); }
    const blk = t.closest('[data-mblock]'); if (blk) { if (!(await sure(Tx('SayBlock5gbh', "Block @{}?", blk.dataset.mblock), Tx('SayBlock', "Block"), Tx('SayNeitherOfYouWillSeeOrReachTheOtherYouCanUnbl42zv', "Neither of you will see or reach the other. You can unblock them from their profile.")))) return;
      const r = await post('/api/act', { verb: 'block', user: blk.dataset.mblock, on: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); chatState.requests = false; go(urlOf('messages')); return; }
  });
  window.addEventListener('scroll', reClose, { passive: true });
  const chatGrow = box => { box.style.height = 'auto'; box.style.height = Math.min(220, box.scrollHeight + 2) + 'px'; };
  function drawChatFiles() {
    const at = $('chatfiles'); if (!at) return;
    at.innerHTML = chatState.files.map((f, i) => '<span class="chatf">' + (f.kind === 'video' ? icon('film') : f.kind === 'audio' ? icon('microphone') : '<img src="' + esc(f.url) + '" alt="">') + (f.busy ? '<i>' + Math.round(f.busy * 100) + '%</i>' : '') + '<button type="button" data-chatunf="' + i + '" aria-label="' + Hx('SayTakeItOut', "Take it out") + '">' + icon('times') + '</button></span>').join('');
  }
  window.addEventListener('scroll', () => { if (route()[0] === 'messages') chatState.bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80; }, { passive: true });
  document.addEventListener('input', e => { if (e.target.id === 'chatbox') { chatDraft.set(chatState.key, e.target.value); chatGrow(e.target); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'chatbox' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('click', e => {
    const nw = e.target.closest('[data-chatnew]'); if (nw) { const f = document.querySelector('[data-chatto]'); if (f) { f.hidden = !f.hidden; if (!f.hidden) $('chatto').focus(); } return; }
    const un = e.target.closest('[data-chatunf]'); if (un) { chatState.files.splice(Number(un.dataset.chatunf), 1); drawChatFiles(); return; }
  });
  let chatToTimer = 0;
  document.addEventListener('input', e => {
    if (e.target.id !== 'chatto') return;
    clearTimeout(chatToTimer);
    const last = e.target.value.split(/[\s,]+/).pop().replace(/^@/, '');
    if (!last) return;
    chatToTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(last)), list = $('chattolist'), before = e.target.value.replace(/[^\s,]*$/, '');
      if (got && list) list.innerHTML = got.map(x => '<option value="' + esc(before + '@' + x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-chatto]')) return;
    e.preventDefault();
    const handles = [...new Set(f.to.value.split(/[\s,+]+/).map(h => h.replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_]{1,80}$/.test(h)))];
    if (!handles.length) { $('chattosay').textContent = Tx('SayNameOnePersonOrSeveralForAGroupHandleAnother2hw1', "Name one person, or several for a group: @handle, @another"); return; }
    go(chatHref(handles.sort((a, b) => a.localeCompare(b)).join('+')));
  });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'chatfile') return;
    const files = [...e.target.files]; e.target.value = '';
    for (const file of files) {
      const kind = /^video\//.test(file.type) ? 'video' : 'photo', item = { kind, url: kind === 'photo' ? URL.createObjectURL(file) : '', busy: 0.01 };
      chatState.files.push(item); drawChatFiles();
      const r = await sendFile(await smaller(file), part => { item.busy = Math.max(0.01, part); drawChatFiles(); }, true);
      item.busy = 0;
      if (!r.ok) { chatState.files.splice(chatState.files.indexOf(item), 1); toast(r.error || Tx('SayThatFileCouldNotBeSent', "That file could not be sent")); }
      else { item.handle = r.handle; item.url = item.url || r.url; }
      drawChatFiles();
    }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-chatsend]')) return;
    e.preventDefault();
    const box = $('chatbox'), btn = f.querySelector('button.btn:not(.chatadd)'), say = f.querySelector('[data-msg]');
    if (btn.disabled) return;
    if (chatState.files.some(x => x.busy)) { say.textContent = Tx('SayWaitForTheFilesToFinishSending', "Wait for the files to finish sending"); return; }
    const text = box.value, files = chatState.files.filter(x => x.handle).map(x => x.handle);
    if (!text.trim() && !files.length) return;
    btn.disabled = true; say.textContent = '';
    try {
      const r = await post('/api/messages', { to: f.dataset.chatsend.split('+').filter(Boolean).length ? f.dataset.chatsend.split('+') : [ME.handle], text, files, reply: chatState.reply ? chatState.reply.tag : undefined });
      if (!r.ok) { say.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); return; }
      box.value = ''; chatDraft.delete(chatState.key); chatState.files = []; chatState.bottom = true; chatState.reply = null;
      render();
    } catch (err) { say.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); } finally { btn.disabled = false; }
  });
  /* ---------- tasks: the app @tasks ----------
     A task is a post that references @todo. This page lists the member's tasks (the ones they wrote, the ones that name
     them, and the ones in their workspaces) by when they are due, with the workspaces to filter by on the left. A task
     opens in a window: its words, its steps (the posts it leads to) to check off, its comments and its history. Its state
     and every check are links on the ledger, written by whoever set them (tasks.js). */
  const T_STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  // TODO's groups, in this order (Shervin, 8 December): what is overdue, today, tomorrow, the rest of this week to Sunday,
  // next week (Monday to Sunday), anything later, and what has no due date
  const T_GROUPS = [['past', Tx('SayOverdue', "Overdue")], ['today', Tx('SayToday', "Today")], ['tomorrow', Tx('SayTomorrow', "Tomorrow")], ['week', Tx('SayThisWeek', "This week")], ['next', Tx('SayNextWeek', "Next week")], ['later', Tx('SayLaterOn', "Later on")], ['none', Tx('SayNoDueDate', "No due date")]];      // (it read "Not assigned" until a task could be unassigned: Shervin, 9 December)
  // first: whether each task was closed when the page first read it. A task closed since then stays in the list of what
  // is to do, checked and struck through, so a press takes the check back; one taken back stays among the done ones the
  // same way. Loading the page again is what lets them go.
  const tk = { view: '', ws: '', data: null, cur: null, open: '', draft: new Map(), menu: null, pop: null, focusAdd: false, noOpen: false, first: new Map(), add: { text: '', priv: false, row: '', me: null } };      // add.me: whether a task being written is given to its writer (null: as the list it is written in has it)
  const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const taskClosed = t => t.state === 'Finished' || t.state === 'Cancelled';
  // which group a task is in, by the reader's own calendar: a week runs Monday to Sunday; tomorrow is its own group even
  // when it is the Monday of next week
  function taskGroup(t) {
    if (!t.due) return 'none';
    const d = t.due.slice(0, 10), now = new Date(), today = dayOf(now);
    if (d < today) return 'past';
    if (d === today) return 'today';
    if (d === dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return 'tomorrow';
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - (now.getDay() || 7))), nextSunday = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 7);
    return d <= dayOf(sunday) ? 'week' : d <= dayOf(nextSunday) ? 'next' : 'later';
  }
  function dueLabel(due) {
    if (!due) return '';
    const [y, m, d] = due.slice(0, 10).split('-').map(Number), at = new Date(y, m - 1, d), now = new Date();
    const diff = Math.round((at - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000), time = due.length > 10 ? ' ' + due.slice(11) : '';
    return (diff === 0 ? Tx('SayToday', "Today") : diff === 1 ? Tx('SayTomorrow', "Tomorrow") : diff === -1 ? Tx('SayYesterday', "Yesterday") : diff > 1 && diff < 7 ? at.toLocaleDateString(undefined, { weekday: 'long' })
      : at.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(y !== now.getFullYear() ? { year: 'numeric' } : {}) })) + time;
  }
  // a date in a row of the list, one shape for every row: the month in three letters and the day, and the year in two
  // digits only when it is not this one ("Dec 8", "Jan 12 '27"). No Today or Tomorrow (Shervin, 8 December)
  const MONTHS3 = [Tx('SayJan', "Jan"), Tx('SayFeb', "Feb"), Tx('SayMar', "Mar"), Tx('SayApr', "Apr"), Tx('SayMay', "May"), Tx('SayJun', "Jun"), Tx('SayJul', "Jul"), Tx('SayAug', "Aug"), Tx('SaySep', "Sep"), Tx('SayOct', "Oct"), Tx('SayNov', "Nov"), Tx('SayDec', "Dec")];
  const rowDate = v => { const [y, m, d] = String(v).slice(0, 10).split('-').map(Number); return !m ? '' : MONTHS3[m - 1] + ' ' + d + (y !== new Date().getFullYear() ? " '" + String(y).slice(-2) : ''); };
  const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || String(b.time || '').localeCompare(String(a.time || ''));
  const stateIcon = s => pic(s, { Pending: 'circle', Working: 'circle-half-stroke', Finished: 'circle-check', Cancelled: 'circle-xmark' }[s] || 'circle');
  // time: a span as "1h 05m", a running clock as "1:05:09"
  const spanOf = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m ? m + 'm' : sec + 's'; };
  const clockOf = sec => { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 3600) + ':' + String(Math.floor(sec % 3600 / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
  const spentNow = (base, since) => base + since.reduce((sum, s) => sum + Math.max(0, (Date.now() - Date.parse(s)) / 1000), 0);
  // the time on a task: what is closed, plus every clock running on it, counted on as the page stays open
  const timeChip = (t, cls = '') => { const k = t.tracked; if (!k) return ''; const since = k.live.map(x => x.since);
    return '<span class="ttime' + (since.length ? ' live' : '') + (k.mine ? ' mine' : '') + (cls ? ' ' + cls : '') + '" data-tclock data-base="' + k.spent + '" data-since="' + esc(since.join(',')) + '" title="' + esc(W('TimeTracking') + (since.length ? Tx('SayOnTheClock5q44', ": {} on the clock", (k.live.map(x => '@' + x.handle).join(', '))) : '')) + '">'
      + (since.length ? '<i class="tdot"></i>' : '') + '<b>' + (since.length ? clockOf(spentNow(k.spent, since)) : spanOf(k.spent)) + '</b></span>'; };
  setInterval(() => { if (document.hidden) return; for (const el of document.querySelectorAll('[data-tclock][data-since]:not([data-since=""])')) { const b = el.querySelector('b'); if (b) b.textContent = clockOf(spentNow(Number(el.dataset.base) || 0, el.dataset.since.split(','))); } }, 1000);
  // A task is given to the members it names with _@ (Shervin, 9 December). Nobody, and it is unassigned: it shows the
  // user-plus where its people would be, and whoever has it in front of them gives it to themselves or to someone else
  // from there (Shervin, 9 December, 10:39 pm: no "Unassigned", no "Assign to me"). Only the people it is given to change its status.
  const nobody = () => '<span class="tfree" title="' + Hx('SayNobodyYet', "Nobody yet") + '">' + (icon('user-plus') || icon('user')) + '</span>';
  const stateBtn = (t, tag, both) => ('<button type="button" class="tstate s-' + t.state.toLowerCase() + (t.tracked && t.tracked.mine ? ' on' : '') + '" data-tstate="' + esc(tag) + '" data-now="' + esc(t.state) + '"' + (t.tracked && t.tracked.mine ? ' data-mine="1"' : '') + ' aria-haspopup="menu" aria-expanded="false"'
    + ' aria-label="' + esc(W('TaskStatus') + ': ' + W(t.state)) + '"' + (t.on ? '' : ' disabled title="' + (t.unassigned ? Hx('SayNobodyHasTakenThisTaskYet', "Nobody has taken this task yet") : Hx('SayOnlyThePeopleThisTaskIsGivenToChangeItsStatu2pu3', "Only the people this task is given to change its status")) + '"') + '>' + (t.tracked && t.tracked.mine ? '<i class="tdot"></i>' : stateIcon(t.state)) + '<span>' + esc(W(t.state)) + '</span></button>');
  const peopleOf = list => '<span class="tppl">' + list.slice(0, 2).map(u => '<span class="tper" title="' + esc((u.name || u.handle) + ' @' + u.handle) + '">' + avatar(u, 's') + '</span>').join('')
    + (list.length > 2 ? '<i>+' + (list.length - 2) + '</i>' : '') + '</span>';      // two faces, then how many more (Shervin, 9 December)
  // a workspace under its own picture: an emoji or a photo once its maker gave it one, the folder until then
  const wsIcon = w => { const c = String((w && w.cover) || '').trim();
    return /^(https:\/\/|\/)\S+$/.test(c) ? '<img class="wsi" src="' + esc(c) + '" alt="" loading="lazy">'
      : c && !ICON_CLASS.test(c) && c.length <= 16 && !/[\w<>&\s]/.test(c) ? '<span class="wsi wse" aria-hidden="true">' + esc(c) + '</span>'
      : '<span class="wsi ic">' + (coverIcon(c, 'folder-open') || icon('folder-open')) + '</span>'; };
  const taskHref = tag => urlOf('tasks') + '?' + (tk.ws ? 'ws=' + encodeURIComponent(tk.ws) + '&' : '') + (tk.view ? 'view=' + tk.view + '&' : '') + 'task=' + encodeURIComponent(tag);
  const listHref = (ws, view) => { const q = [ws ? 'ws=' + encodeURIComponent(ws) : '', view ? 'view=' + view : ''].filter(Boolean).join('&'); return urlOf('tasks') + (q ? '?' + q : ''); };
  // A task's check is the picture of the list it is in: @PendingTasks (TODO) for one still to do, @CompletedTasks (DONE)
  // for one done with, Finished or Cancelled. Whatever covers the ledger gives those two, every check wears.
  const chkIcon = on => on ? pic('CompletedTasks', 'square-check') : pic('PendingTasks', 'square');
  const checkBtn = (on, attr, label, may) => may ? '<button type="button" class="tchk" ' + attr + ' aria-pressed="' + on + '" aria-label="' + esc(label) + '">' + chkIcon(on) + '</button>'
    : '<span class="tchk" aria-hidden="true">' + chkIcon(on) + '</span>';
  // the eye with a slash: a post or a task kept to its author, and to whoever else it names with ;@
  // The lock (Shervin, 8 December): open by default; shut, it limits what is written to its writer with ;@ and their
  // handle, so only they read it. It shuts by itself when what is written already carries a limit, and says on hover why and to whom.
  const lockSay = on => on ? Tx('SayLockedOnlyYouAndWhoeverItNamesWithCanReadItP1qnq', "Locked: only you and whoever it names with ;@ can read it. Press to unlock it.") : Tx('SayUnlockedAnyoneCanReadItPressToLockItToYou9lta', "Unlocked: anyone can read it. Press to lock it to you{}.", (ME ? ' (;@' + ME.handle + ')' : ''));
  const privBtn = (attr, on, why) => '<button type="button" class="ins priv" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(why || lockSay(on)) + '" title="' + esc(why || lockSay(on)) + '">' + icon(on ? 'lock' : 'unlock') + '</button>';
  // One field of a task, in the list and in its window alike: a press on it opens what changes it (a list of
  // workspaces, the people on it, a calendar). Whoever may not change the task sees the same thing, without the press.
  const T_FIELD = { workspace: () => W('workspace'), people: () => Tx('SayPeople', "People"), start: () => W('StartAfter'), due: () => W('DueDate') };
  function fieldCell(t, what, late, wide) {
    const inner = what === 'workspace' ? (t.workspace ? wsIcon(t.workspace) + '<span>' + esc(t.workspace.name) + '</span>' : '')
      : what === 'people' ? (!t.people.length ? nobody() : wide ? '<span class="tfolk">' + t.people.map(u => '<span>' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></span>').join('') + '</span>' : peopleOf(t.people))
      : t[what] ? '<time datetime="' + esc(t[what]) + '" title="' + esc(dueLabel(t[what]) + ' · ' + t[what]) + '">' + esc(wide ? dueLabel(t[what]) : rowDate(t[what])) + '</time>' + (wide ? '<small class="dim">' + esc(t[what]) + '</small>' : '') : '';
    const cls = 'tcell f-' + what + (late ? ' late' : '') + (inner ? '' : ' none') + (wide ? ' wide' : '');
    // a task with no due date shows a calendar with a star in its place, in the list and in its window: a press opens the calendar that sets one (Shervin, 9 December)
    const blank = what === 'due' ? (icon('calendar-star') || icon('calendar') || '+') + (wide ? '<span>' + Hx('SaySetADate', "Set a date") + '</span>' : '')
      : (icon('plus') || '+') + (wide ? '<span>' + (what === 'workspace' ? Hx('SayChooseOne', "Choose one") : what === 'people' ? Hx('SayAddPeople', "Add people") : Hx('SaySetADate', "Set a date")) + '</span>' : '<span class="tlab">' + esc(T_FIELD[what]()) + '</span>');
    // who it is given to is changed by the people it is given to (its creator, while that is nobody); its dates and workspace by them and its creator
    return (what === 'people' ? t.give : t.set) ? '<button type="button" class="' + cls + '" data-tfield="' + what + '" data-task="' + esc(t.hashtag) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(Tx('SayChange1r2d', "{}: change", (T_FIELD[what]()))) + '" title="' + esc(T_FIELD[what]()) + '">' + (inner || blank) + '</button>'
      : '<span class="' + cls + '">' + inner + '</span>';
  }
  let taskFind = ''; const taskShut = new Set();
  const taskFits = html => { const q = taskFind.trim().toLowerCase(); return !q || q.split(/\s+/).every(w => html.replace(/<[^>]*>/g, ' ').toLowerCase().includes(w)); };
  document.addEventListener('input', e => {
    if (e.target.id !== 'tfind') return;
    taskFind = e.target.value; const q = taskFind.trim().toLowerCase().split(/\s+/).filter(Boolean);
    document.querySelectorAll('.tgroup').forEach(g => { let n = 0; g.querySelectorAll('.tlist > li').forEach(li => { const ok = q.every(w => li.textContent.toLowerCase().includes(w)); li.hidden = !ok; if (ok) n++; }); g.hidden = !n; const c = g.querySelector('h2 span'); if (c) c.textContent = n; });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tgroup]'); if (!b) return;
    const key = b.dataset.tgroup, shut = !taskShut.has(key); if (shut) taskShut.add(key); else taskShut.delete(key);
    const g = b.closest('.tgroup'); g.classList.toggle('shut', shut); g.querySelector('.tlist').hidden = shut; b.setAttribute('aria-expanded', String(!shut));
  });
  function taskRow(t) {
    const done = taskClosed(t), late = !done && taskGroup(t) === 'past';      // Finished and Cancelled are both done: checked
    return '<li class="trow' + (t.state === 'Finished' ? ' fin' : t.state === 'Cancelled' ? ' off' : '') + '" data-task="' + esc(t.hashtag) + '">'
      + checkBtn(done, 'data-tcheck="' + esc(t.hashtag) + '"', (done ? Tx('SayTakeBack5r4m', "Take back:") + ' ' : W('Finished') + ': ') + (t.title || '#' + t.hashtag), t.on)
      + '<span class="tt"><a href="' + esc(taskHref(t.hashtag)) + '" data-topen="' + esc(t.hashtag) + '">' + esc(t.title || '#' + t.hashtag) + '</a>'
        + (t.steps ? '<small class="tprog' + (t.steps[0] === t.steps[1] ? ' all' : '') + '" title="' + Hx('SayStepsCheckedOff', "Steps checked off") + '">' + icon('list-check') + t.steps[0] + '/' + t.steps[1] + '</small>' : '')
        + (t.under ? '<small class="tpar" title="' + Hx('SayAStepOfThisTask', "A step of this task") + '">↳ <a href="' + esc(taskHref(t.under.hashtag)) + '" data-topen="' + esc(t.under.hashtag) + '">' + esc(t.under.title || '#' + t.under.hashtag) + '</a></small>' : '')
        + '</span>'
      // two lines (Shervin, 8 December): the check and the title across the whole first, everything else on the second
      + '<button type="button" class="tdots trdots" data-trowmenu="' + esc(t.hashtag) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", (esc(t.title || '#' + t.hashtag))) + '">' + icon('ellipsis-h') + '</button>'
      // the second line in columns of one width on every row (Shervin, 8 December): the people (room for three), the
      // status, the due date, then the time where there is any, and last the workspace. A task that is not to be started
      // before a day says that day first, before when it is due (Shervin, 9 December): the two dates read in the order they come
      + '<div class="tinfo">'
      + '<span class="tp">' + fieldCell(t, 'people') + '</span>'
      + '<span class="ts">' + stateBtn(t, t.hashtag) + '</span>'
      + (t.start ? '<span class="tsa" title="' + esc(T_FIELD.start()) + '"><span class="tkey">' + pic('StartAfter', 'clock') + '</span>' + fieldCell(t, 'start') + '</span>' : t.set ? '<span class="tsa">' + fieldCell(t, 'start') + '</span>' : '')
      + '<span class="td" title="' + esc(T_FIELD.due()) + '">' + (t.due || t.set ? (t.due ? '<span class="tkey">' + pic('DueDate', 'calendar') + '</span>' : '') + fieldCell(t, 'due', late) : '') + '</span>'
      + (t.tracked ? '<span class="tti">' + timeChip(t) + '</span>' : '')
      + (t.workspace || t.set ? '<span class="tw">' + fieldCell(t, 'workspace') + '</span>' : '')
      + '</div></li>';
  }
  // the way in: a box written like a post, that grows with its lines. What stands under it is drawn by taskAddSync.
  function taskAdd() {
    const ws = W('workspace');
    return '<form class="tadd" data-tadd novalidate><div class="taddbox">' + checkBtn(false, '', '', false)
      + '<div class="ta"><textarea class="tin" id="tadd" name="text" rows="1" maxlength="8000" placeholder="' + Hx('SayAddATask', "Add a task") + '" aria-label="' + Hx('SayANewTaskItsTitleOnTheFirstLineThenAnythingEl0wea', "A new task: its title on the first line, then anything else about it. _@ gives it to someone, # names a step") + '" aria-autocomplete="list" aria-controls="tsug" autocomplete="off"></textarea>'
      + '<ul class="sug" id="tsug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div></div>'
      + '<div class="taddrow" data-taddrow></div>'
      + '<p class="hint tprivsay" data-tprivsay hidden>' + icon('lock') + ' ' + Hx('SayPrivateReadOnlyByYouThePeopleYouPutOnItAndTh2o18', "Private: read only by you, the people you put on it and the members of its {}.", (esc(ws.toLowerCase()))) + '</p>'
      + '<p class="err" data-msg role="alert"></p></form>';
  }
  function tasksHtml(r) {
    const ws = tk.ws.toLowerCase(), inWs = t => !ws || (!!t.workspace && t.workspace.handle.toLowerCase() === ws), closed = tk.view === 'done', shelf = tk.view === 'archived', free = tk.view === 'free';
    // Archived: tasks put away, and every task of a workspace put away. They leave TODO and DONE for a list of their own,
    // which, like DONE, is offered only once it holds something (Shervin, 8 December).
    const wsAway = new Set(r.workspaces.filter(w => w.archived).map(w => w.handle.toLowerCase())), away = t => !!t.archived || (!!t.workspace && wsAway.has(t.workspace.handle.toLowerCase()));
    // TODO, DONE and Archived hold the tasks given to the reader (Shervin, 8 December); a workspace holds all of its own
    const mineOnly = t => ws ? true : !!t.forMe;
    const live = r.tasks.filter(t => !away(t) && mineOnly(t)), stored = r.tasks.filter(t => away(t) && mineOnly(t));
    const liveAll = r.tasks.filter(t => !away(t)), storedAll = r.tasks.filter(away), myLive = liveAll.filter(t => t.forMe), myStored = storedAll.filter(t => t.forMe);
    // Unassigned (Shervin, 9 December): the open tasks nobody has taken, that the reader could take or give to someone
    const waiting = liveAll.filter(t => t.unassigned && (t.pick || t.give) && !taskClosed(t)), freeName = W('UnassignedTasks') || Tx('SayUnassigned', "Unassigned");
    const all = (free ? waiting : shelf ? stored : live).filter(inWs), cur = r.workspaces.find(w => w.handle.toLowerCase() === ws), name = W('workspace');
    // to do: what is Pending or Working, and what was closed since the page was loaded. Done: what is Finished or
    // Cancelled, the latest first, and what was taken back since the page was loaded.
    const shown = shelf || free ? all : all.filter(t => closed ? taskClosed(t) || tk.first.get(t.hashtag) === true : !taskClosed(t) || tk.first.get(t.hashtag) === false);
    const openIn = list => list.filter(t => !taskClosed(t)).length, doneIn = list => list.filter(taskClosed).length;
    const side = '<nav class="tside" aria-label="' + esc(W('tasks')) + '">' + fold2Btn('tasks')
      + '<a href="' + urlOf('tasks') + '"' + (!ws && !closed && !shelf && !free ? ' aria-current="page"' : '') + '>' + pic('PendingTasks', 'list-check') + '<span>' + esc(W('PendingTasks')) + '</span><b>' + openIn(myLive) + '</b></a>'
      + (waiting.length || free ? '<a href="' + esc(listHref('', 'free')) + '"' + (!ws && free ? ' aria-current="page"' : '') + ' title="' + Hx('SayTasksNobodyHasTakenYet', "Tasks nobody has taken yet") + '">' + pic('UnassignedTasks', 'hand') + '<span>' + esc(freeName) + '</span><b>' + waiting.length + '</b></a>' : '')
      + (doneIn(myLive) || closed ? '<a href="' + esc(listHref('', 'done')) + '"' + (!ws && closed ? ' aria-current="page"' : '') + '>' + pic('CompletedTasks', 'circle-check') + '<span>' + esc(W('CompletedTasks')) + '</span><b>' + doneIn(myLive) + '</b></a>' : '')
      + (myStored.length || wsAway.size || shelf ? '<a href="' + esc(listHref('', 'archived')) + '"' + (!ws && shelf ? ' aria-current="page"' : '') + '>' + pic('ArchivedTasks', 'box-archive') + '<span>' + esc(W('ArchivedTasks') || Tx('SayArchived', "Archived")) + '</span><b>' + myStored.length + '</b></a>' : '')
      + '<div class="twshd"><h2>' + esc(name) + '</h2><button type="button" class="twsplus" data-twsnew title="' + Hx('SayNew7rbo', "New {}", (esc(name.toLowerCase()))) + '" aria-label="' + Hx('SayNew7rbo', "New {}", (esc(name.toLowerCase()))) + '">' + icon('plus') + Hx('SayNew', "New") + '</button></div>'
      + r.workspaces.filter(w => shelf ? w.archived : !w.archived).map(w => '<div class="tsrow"><a href="' + esc(listHref(w.handle, shelf ? 'archived' : '')) + '" title="' + esc(w.name) + '"' + (ws === w.handle.toLowerCase() ? ' aria-current="page"' : '') + '>' + wsIcon(w)
        + '<span>' + esc(w.name) + '</span><b>' + (shelf ? storedAll : liveAll).filter(t => t.workspace && t.workspace.handle === w.handle && (shelf || !taskClosed(t))).length + '</b></a>'
        + (w.mine || (ME && ME.admin) ? '<button type="button" class="tdots" data-twsmenu="' + esc(w.handle) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + Hx('SayMoreFor5o70', "More for {}", esc(w.name)) + '">' + icon('ellipsis-h') + '</button>' : '') + '</div>').join('')
      + '</nav>';
    // a workspace is a user: its name and its picture (an emoji or a photo) are changed where any user's are
    const wsHead = cur ? '<div class="twshead">' + wsIcon(cur) + '<a href="/@' + esc(cur.handle) + '" data-glance="@' + esc(cur.handle) + '">' + esc(cur.name) + '</a>'
      + '<span class="twstabs"><a data-keep href="' + esc(listHref(cur.handle, '')) + '"' + (closed || free ? '' : ' aria-current="page"') + '>' + esc(W('PendingTasks')) + '</a>'
        + (waiting.some(inWs) || free ? '<a data-keep href="' + esc(listHref(cur.handle, 'free')) + '"' + (free ? ' aria-current="page"' : '') + '>' + esc(freeName) + ' <i>' + waiting.filter(inWs).length + '</i></a>' : '')
        + '<a data-keep href="' + esc(listHref(cur.handle, 'done')) + '"' + (closed ? ' aria-current="page"' : '') + '>' + esc(W('CompletedTasks')) + '</a></span>'
      + (cur.mine || (ME && ME.admin) ? '<button type="button" class="btn line small" data-twsedit="' + esc(cur.handle) + '" title="' + Hx('SayItsNameAndItsPictureAnEmojiOrAPhoto4qvy', "Its name and its picture: an emoji or a photo") + '">' + pic('SourceEditor', 'feather') + ' ' + Hx('SayEdit', "Edit") + '</button>' : '')
      + (cur.mine ? '<button type="button" class="btn line small" data-tmembers="' + esc(cur.handle) + '">' + icon('user') + ' ' + Hx('SayMembers60oj', "Members {}", '<i>' + cur.members.length + '</i>') + '</button>' : '') + '</div>' : '';
    const mine = r.tasks.find(t => t.tracked && t.tracked.mine);
    const now = mine ? '<div class="tnow" role="status"><i class="tdot"></i><span>' + Hx('SayYourClockIsRunningOn', "Your clock is running on") + ' <a href="' + esc(taskHref(mine.hashtag)) + '" data-topen="' + esc(mine.hashtag) + '">' + esc(mine.title || '#' + mine.hashtag) + '</a></span>'
      + '<span class="ttime live mine" data-tclock data-base="0" data-since="' + esc(mine.tracked.mine) + '"><b>' + clockOf(spentNow(0, [mine.tracked.mine])) + '</b></span>' + stateBtn(mine, mine.hashtag) + '</div>' : '';
    // Each group opens and closes at its heading, and stays as it was left while the page is open; the box at the top
    // keeps only the tasks whose row holds what is typed (Shervin, 9 December).
    const section = (key, label, list) => {
      const rows = list.map(taskRow).filter(taskFits); if (!rows.length) return '';
      const shut = taskShut.has(key);
      return '<section class="tgroup g-' + key + (shut ? ' shut' : '') + '" aria-labelledby="tg-' + key + '"><h2 id="tg-' + key + '"><button type="button" data-tgroup="' + key + '" aria-expanded="' + !shut + '">' + icon('chevron-down') + '<b>' + esc(label) + '</b> <span>' + rows.length + '</span></button></h2><ul class="tlist"' + (shut ? ' hidden' : '') + '>' + rows.join('') + '</ul></section>';
    };
    const finder = '<div class="tfind">' + icon('search') + '<input type="search" id="tfind" class="field" placeholder="' + Hx('SaySearchTheseTasks', "Search these tasks") + '" aria-label="' + Hx('SaySearchTheseTasks', "Search these tasks") + '" value="' + esc(taskFind) + '" autocomplete="off"></div>';
    const latest = (a, b) => String(b.stateAt || '').localeCompare(String(a.stateAt || ''));
    const groups = shelf ? section('arc', W('ArchivedTasks') || Tx('SayArchived', "Archived"), shown.slice().sort(latest)) : closed ? section('back', Tx('SayTakenBack', "Taken back"), shown.filter(t => !taskClosed(t)).sort(latest)) + section('fin', W('Finished'), shown.filter(t => t.state === 'Finished').sort(latest)) + section('can', W('Cancelled'), shown.filter(t => t.state === 'Cancelled').sort(latest))
      : T_GROUPS.map(([key, label]) => section(key, label, shown.filter(t => taskGroup(t) === key).sort(byDue))).join('');
    const columns = '', columnsWere = '<div class="thead" aria-hidden="true"><span></span><span>' + Hx('SayTask', "Task") + '</span><span class="tw">' + esc(name) + '</span><span class="tp">' + Hx('SayPeople', "People") + '</span><span class="tsa">' + esc(W('StartAfter')) + '</span><span class="td">' + esc(W('DueDate')) + '</span><span class="tti">' + esc(W('TimeTracking')) + '</span><span class="ts">' + esc(W('TaskStatus')) + '</span></div>';
    const none = free ? empty(Tx('SayNothingIsWaiting', "Nothing is waiting"), Tx('SayATaskNobodyHasTakenShowsHereForThePeopleOfIt2dvc', "A task nobody has taken shows here for the people of its workspace. Whoever assigns it to themselves works on it."))
      : shelf ? empty(Tx('SayNothingArchived', "Nothing archived"), Tx('SayATaskOrAWorkspacePutAwayShowsHereAndCanBeBro75zt', "A task or a workspace put away shows here, and can be brought back.")) : closed ? empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayATaskShowsHereOnceItIsOrTheLatestFirst8ggo', "A task shows here once it is {} or {}, the latest first.", (W('Finished').toLowerCase()), (W('Cancelled').toLowerCase())))
      : all.length ? empty(Tx('SayNothingLeftToDo', "Nothing left to do"), Tx('SayEveryTaskHereIsOrTheyAreUnder40m6', "Every task here is {} or {}. They are under {}.", (W('Finished').toLowerCase()), (W('Cancelled').toLowerCase()), W('CompletedTasks')))
      : empty(cur ? Tx('SayNoTasksInYet9ood', "No tasks in {} yet", cur.name) : Tx('SayNoTasksYet', "No tasks yet"), Tx('SayWriteOneAboveATaskIsAPostThatReferencesItIsL2cvs', "Write one above. A task is a post that references @{}: it is listed here when you wrote it, when it names you, or when it is in one of your {}s.", H('todo'), name.toLowerCase()));
    return '<div class="tasks' + (fold2('tasks') ? ' f2' : '') + '"' + sideStyle('tasks') + '>' + side + sideGrip('tasks') + '<div class="tmain">' + (shown.length ? finder : '') + wsHead + now + (closed || shelf ? '' : taskAdd()) + (shown.length ? columns + (groups || '<p class="hint pad">' + Hx('SayNoTaskHereHoldsThat2vip', "No task here holds that.") + '</p>') : none) + (r.more ? '<p class="hint pad">' + Hx('SayYour500NewestTasksAreShown45n1', "Your 500 newest tasks are shown.") + '</p>' : '') + '</div></div>';
  }
  async function tasksView() {
    if (!ME) return signInFirst();
    document.title = W('tasks') + ' | ' + SITE.name;
    taskMenuClose(); taskSugClose();
    if (!(tk.pop && tk.pop.busy)) taskPopClose();
    const sp = new URLSearchParams(location.search), open = sp.get('task');
    tk.ws = sp.get('ws') || ''; tk.view = sp.get('view') === 'done' ? 'done' : sp.get('view') === 'archived' ? 'archived' : sp.get('view') === 'free' ? 'free' : '';      // free: the tasks nobody has taken
    const r = await get('/api/tasks');
    if (!r || r.preparing) return appHead('tasks') + empty(Tx('SayTasksAreBeingPrepared', "Tasks are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    for (const t of r.tasks) if (!tk.first.has(t.hashtag)) tk.first.set(t.hashtag, taskClosed(t));
    // a workspace that was renamed, or is no longer one of theirs: the whole list in its place
    if (tk.ws && !r.workspaces.some(w => w.handle.toLowerCase() === tk.ws.toLowerCase())) { tk.ws = ''; sp.delete('ws'); history.replaceState(null, '', urlOf('tasks') + (sp.toString() ? '?' + sp : '')); }
    tk.data = r;
    ready = () => {
      if (open) { if (!tk.noOpen) taskOpen(open); } else if ($('tdlg') && $('tdlg').open) $('tdlg').close();
      const ta = $('tadd');
      if (ta) { ta.value = tk.add.text; taskAddSync(true); if (tk.focusAdd) { ta.focus(); tk.focusAdd = false; } }
    };
    return appHead('tasks', '<button type="button" class="btn small" data-tnew>' + icon('plus') + ' New task</button>') + tasksHtml(r);
  }

  // A task, opened in a window over the list: its address is the list's, with ?task= and its hashtag
  function taskWin() {
    let d = $('tdlg');
    if (d) return d;
    d = document.createElement('dialog'); d.id = 'tdlg'; d.className = 'dlg wr tdlg'; document.body.appendChild(d);
    d.addEventListener('close', () => {
      tk.open = ''; tk.cur = null; taskMenuClose(); taskPopClose(); d.innerHTML = '';
      const sp = new URLSearchParams(location.search);
      if (route()[0] === 'tasks' && sp.has('task')) { sp.delete('task'); history.replaceState(null, '', urlOf('tasks') + (sp.toString() ? '?' + sp : '')); }
    });
    d.addEventListener('mousedown', e => { d.dataset.down = e.target === d ? '1' : ''; });
    d.addEventListener('click', e => {
      if ((e.target === d && d.dataset.down === '1') || e.target.closest('[data-close]')) return d.close();
      const a = e.target.closest('a[href^="/"]:not([data-topen])');      // a link inside the window leaves it for that page; a link to another task opens that task in it
      if (a && !a.target && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); const href = a.getAttribute('href'); d.close(); go(href); }
    });
    return d;
  }
  async function taskOpen(tag) {
    const d = taskWin(), again = d.open && tk.open.toLowerCase() === String(tag).toLowerCase();
    tk.open = tag;
    if (!again) {
      taskMenuClose(); taskPopClose();
      d.innerHTML = '<div class="wrhead"><h2>' + icon('list-check') + '<span>#' + esc(tag) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><p class="dim tload">' + Hx('SayOpeningTheTask9v8z', "Opening the task…") + '</p>';
      if (!d.open) d.showModal();
    }
    const t = await ask('/api/tasks/' + encodeURIComponent(tag));
    if (tk.open !== tag || !d.open) return;
    tk.cur = t && t.hashtag && !t.locked ? t : null;
    const box = d.querySelector('[data-tcomment] textarea'), typing = box && document.activeElement === box, at = d.scrollTop;
    if (box) tk.draft.set(tag.toLowerCase(), box.value);
    const pop = tk.pop && tk.pop.host === d ? tk.pop.el : null;      // a field being changed in the window stays open over what is drawn again
    d.innerHTML = taskPanel(t, tag);
    if (pop) d.appendChild(pop);
    const nb = d.querySelector('[data-tcomment] textarea');
    if (nb) { nb.value = tk.draft.get(tag.toLowerCase()) || ''; if (typing) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); } }
    d.scrollTop = again ? at : 0;
  }
  const closeOnly = (tag, title, line) => '<div class="wrhead"><h2>' + icon('list-check') + '<span>' + esc(title) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="tbody">' + empty(title, line) + '</div>';
  function taskPanel(t, tag) {
    if (!t) return closeOnly(tag, '#' + tag + ' does not exist', Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
    if (t.locked) return closeOnly(tag, '#' + t.hashtag + ' is private', Tx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people."));
    if (t.preparing) return closeOnly(tag, Tx('SayTasksAreBeingPrepared', "Tasks are being prepared"), Tx('SayTryAgainInAMinute2ogv', "Try again in a minute."));
    const steps = t.steps || [], prog = t.progress, body = rich((t.title ? t.title + '\n' : '') + String(t.text || ''), t.known, t.files), none = '<span class="dim">' + Hx('SayNone', "None") + '</span>', late = !taskClosed(t) && taskGroup(t) === 'past';
    const when = v => v ? '<time datetime="' + esc(v) + '">' + esc(dueLabel(v)) + '</time><small class="dim">' + esc(v) + '</small>' : none;
    // the same fields as its row in the list, each changed with a press, for whoever may change the task
    const meta = [
      [W('TaskStatus'), stateBtn(t, t.hashtag, true) + (t.stateBy ? '<small class="dim">' + Hx('SayBy9p9o', "by @{} · {}", esc(t.stateBy.handle), ago(t.stateAt)) + '</small>' : '')
        + (t.on ? '' : '<small class="dim tlock">' + icon('lock') + ' ' + (t.unassigned ? Hx('SayNobodyHasTakenItYet6p3i', "Nobody has taken it yet.") : Hx('SayOnlyThePeopleItIsGivenToChangeItsStatus4hr0', "Only the people it is given to change its status.")) + '</small>')],
      [W('workspace'), t.set ? fieldCell(t, 'workspace', false, true) : t.workspace ? '<a href="' + esc(listHref(t.workspace.handle, '')) + '">' + wsIcon(t.workspace) + esc(t.workspace.name) + '</a>' : none],
      [Tx('SayGivenTo', "Given to"), t.give ? fieldCell(t, 'people', false, true) + (t.forMe ? '<button type="button" class="u tleave" data-tleave="' + esc(t.hashtag) + '">' + Hx('SayStepOff', "Step off") + '</button>' : '')
        : t.people.length ? '<span class="tfolk">' + t.people.map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u, 's') + '<span>' + esc(u.name || u.handle) + '</span></a>').join('') + '</span>' : nobody()],
      [W('StartAfter'), t.set ? fieldCell(t, 'start', false, true) : when(t.start)],
      [W('DueDate'), t.set ? fieldCell(t, 'due', late, true) : t.due ? '<span class="' + (late ? 'late' : '') + '">' + when(t.due) + '</span>' : none],
      ...(t.terms || []).map(x => [x.name, '<a class="tterm" href="/@' + esc(x.handle) + '">' + coverIcon(x.cover, 'tag') + '<b>' + esc(termSays(x)) + '</b></a>']),
      ...(t.parents ? [[Tx('SayAStepOf', "A step of"), t.parents.map(p => '<a href="' + esc(taskHref(p.hashtag)) + '" data-topen="' + esc(p.hashtag) + '">' + icon('list-check') + esc(p.title || '#' + p.hashtag) + '</a>').join('')]] : []),
      [Tx('SayWhoReadsIt', "Who reads it"), t.private ? icon('lock') + ' ' + Tx('SayPrivateOnlyItsAuthorAndThePeopleItNames7su4', "Private: only its author and the people it names") : Tx('SayEveryone', "Everyone")]];
    const comment = c => '<li class="tcom"><a href="/@' + esc(c.author.handle) + '" aria-label="' + esc(c.author.name) + '">' + avatar(c.author, 's') + '</a><div><div class="who"><b>' + esc(c.author.name || c.author.handle) + '</b><span>@' + esc(c.author.handle) + ' · <a href="/' + esc(c.hashtag) + '">' + ago(c.time) + '</a></span></div>'
      + '<div class="text">' + (() => { const b = rich((c.title ? c.title + '\n' : '') + (c.text || ''), c.known, c.files, 'task'); return b.html + mediaOf({ files: b.media }, b.media); })() + '</div></div></li>';
    // A step. A plain post is checked off here, in this task. A step that is a task is the task it is: it opens in this
    // window, shows how far its own steps are, and is finished only after them.
    // A step that leads to steps of its own (an area and its items) is checked off after them. The next one to do is the
    // first step still open with nothing open under it, so the way through reads from the top: an area's items, the area, the next area.
    const isOn = s => s.state === 'Finished' || s.state === 'Cancelled';
    const openUnder = i => { let n = 0; for (let j = i + 1; j < steps.length && steps[j].depth > steps[i].depth; j++) if (!steps[i].task && steps[j].in === steps[i].in && !isOn(steps[j])) n++; return n; };
    const nextAt = taskClosed(t) ? -1 : steps.findIndex((s, i) => !isOn(s) && s.may && !(s.task && s.steps && s.steps[0] < s.steps[1]) && !openUnder(i));
    const step = (s, i) => { const on = isOn(s), left = s.task && s.steps ? s.steps[1] - s.steps[0] : openUnder(i), name = s.title || '#' + s.hashtag, next = i === nextAt;
      return '<li class="tstep' + (on ? ' on' : s.state === 'Cancelled' ? ' off' : '') + (s.task ? ' sub' : '') + (!s.task && i + 1 < steps.length && steps[i + 1].depth > s.depth ? ' area' : '') + (next ? ' next' : '') + '" style="--d:' + Math.min(6, s.depth - 1) + '"' + (next ? ' data-tnext' : '') + '>'
        + checkBtn(on, 'data-tstep="' + esc(s.hashtag) + '" data-tin="' + esc(s.in) + '"' + (s.task ? ' data-tsub="1"' : '') + (left > 0 ? ' data-tleft="' + left + '"' + (s.task ? '' : ' data-titems="1"') : ''), (on ? Tx('SayTakeBack5r4m', "Take back:") + ' ' : W('Finished') + ': ') + name, s.may)
        + '<div>' + (next ? '<small class="tnext">' + Hx('SayNext', "Next") + '</small>' : '') + (s.task ? '<a href="' + esc(taskHref(s.hashtag)) + '" data-topen="' + esc(s.hashtag) + '">' : '<a href="/' + esc(s.hashtag) + '">') + esc(name) + '</a>'
        + (s.terms || []).map(x => '<small class="dim tterm" title="' + esc(x.name) + '">' + coverIcon(x.cover, 'tag') + esc(termSays(x)) + '</small>').join('')
        + (s.task ? (s.steps ? '<small class="tprog' + (left ? '' : ' all') + '" title="' + Hx('SayItsOwnStepsCheckedOff', "Its own steps checked off") + '">' + icon('list-check') + s.steps[0] + '/' + s.steps[1] + '</small>' : '')
            + (s.due ? '<small class="' + (!on && s.state !== 'Cancelled' && taskGroup(s) === 'past' ? 'late' : 'dim') + '">' + esc(dueLabel(s.due)) + '</small>' : '') : '')
        + (s.by && s.state !== 'Pending' ? '<small class="' + (s.state === 'Working' ? 'tworking' : 'dim') + '"' + (s.at ? ' title="' + esc(new Date(s.at).toLocaleString()) + '"' : '') + '>' + Hx('SayBy91sr', "{} by @{} · {}", '' + (s.clock ? '<i class="tdot"></i>' : '') + (esc(W(s.state))), esc(s.by.handle), (s.at ? esc(new Date(s.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })) + ', ' : '') + ago(s.at)) + '</small>' : '') + '</div></li>'; };
    const whenAgo = h => '<time class="dim" datetime="' + esc(h.time) + '" title="' + esc(new Date(h.time).toLocaleString()) + '">' + ago(h.time) + '</time>';
    const did = h => h.what === 'created' ? 'wrote the task' : h.what === 'edited' ? 'changed the task' : h.what === 'comment' ? 'commented'
      : h.what === 'state' ? Hx('SaySetItTo31po', "set it to {}", '<b>' + (esc(W(h.state))) + '</b>')
      : (h.state === 'Finished' ? Hx('SayCheckedOff1p23', "checked off") + ' ' : h.state === 'Pending' ? Hx('SayTookTheCheckOff0p76', "took the check off") + ' ' : Hx('SaySet7fxi', "set") + ' ') + '<a href="/' + esc(h.step.hashtag) + '">' + esc(h.step.title || '#' + h.step.hashtag) + '</a>' + (h.state === 'Finished' || h.state === 'Pending' ? '' : ' ' + Hx('SayTo8yns', "to {}", '<b>' + (esc(W(h.state))) + '</b>'));
    // its steps: how far they are, each one, and a line that adds another
    // (a step is added by a line in the post itself, through Edit, as the description says: so no box adds one here)
    const stepsSec = steps.length || t.hidden ? '<section class="tsec tstepsec"><h3>' + Hx('SaySteps', "Steps") + (prog ? ' <span>' + Hx('SayOf0d97', "{} of {}", (prog[0]), (prog[1])) + '</span>' : '') + '</h3>'
      + (prog ? '<div class="tbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + prog[1] + '" aria-valuenow="' + prog[0] + '" aria-label="' + Hx('SayStepsCheckedOff', "Steps checked off") + '"><i style="width:' + Math.round(100 * prog[0] / prog[1]) + '%"></i></div>' : '')
      + (prog && !taskClosed(t) ? '<p class="hint">' + (prog[0] < prog[1] ? Hx('SayCheckOffWhatHasNothingUnderItWhatIsAboveItCh5pny', "Check off what has nothing under it: what is above it checks itself off once everything under it is, and so does this task. {} still to do.", (prog[1] - prog[0])) : Hx('SayEveryStepIsDoneTheTaskCanBeFinishedNow9ch9', "Every step is done: the task can be finished now.")) + '</p>' : '')
      + (steps.length ? '<ul class="tsteps">' + steps.map(step).join('') + '</ul>' : '')
      + (t.hidden ? '<p class="hint">' + icon('lock') + ' ' + (t.hidden === 1 ? Hx('SayOneMoreStepIsATaskYouCannotOpenItIsFinishedB8vt3', "One more step is a task you cannot open. It is finished before this task can be.") : Hx('SayMoreStepsAreTasksYouCannotOpenTheyAreFinishe400f', "{} more steps are tasks you cannot open. They are finished before this task can be.", t.hidden)) + '</p>' : '')
      + '</section>' : '';
    // its time: the total, who spent it, every stretch (taken away by whoever wrote it or an administrator), and one written by hand
    const entries = t.entries || [], people = new Map(), today = dayOf(new Date());
    for (const e of entries) { const p = people.get(e.by.handle) || { by: e.by, spent: 0, since: [] }; if (e.end) p.spent += e.seconds; else p.since.push(e.start); people.set(e.by.handle, p); }
    const stamp = iso => { const d = new Date(iso), y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(y ? { year: 'numeric' } : {}) }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
    const hour = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const clock = (base, since, mine) => since.length ? '<span class="ttime live' + (mine ? ' mine' : '') + '" data-tclock data-base="' + base + '" data-since="' + esc(since.join(',')) + '"><i class="tdot"></i><b>' + clockOf(spentNow(base, since)) + '</b></span>' : '<span class="ttime"><b>' + spanOf(base) + '</b></span>';
    const entry = e => '<li class="tentry' + (e.end ? '' : ' live') + '">' + avatar(e.by, 's') + '<span class="who"><b>' + esc(e.by.name || e.by.handle) + '</b><small class="dim">' + Hx('SayTo22du', "{} to {}", (esc(stamp(e.start))), (e.end ? esc(dayOf(new Date(e.end)) === dayOf(new Date(e.start)) ? hour(e.end) : stamp(e.end)) : Hx('SayNow3bn6', "now"))) + '</small></span>'
      + clock(e.end ? e.seconds : 0, e.end ? [] : [e.start], e.mine)
      + (e.may && e.end ? '<button type="button" class="ins" data-ttimerm="' + esc(e.entry) + '" aria-label="' + Hx('SayRemoveThisEntry', "Remove this entry") + '" title="' + Hx('SayRemoveThisEntry', "Remove this entry") + '">' + icon('times') + '</button>' : '<span></span>') + '</li>';
    const total = t.tracked ? { spent: t.tracked.spent, since: t.tracked.live.map(x => x.since) } : { spent: 0, since: [] };
    const timeSec = entries.length || (t.may && t.may.time) || t.stepsTime ? '<section class="tsec ttrack"><h3>' + esc(W('TimeTracking')) + ' ' + clock(total.spent, total.since, !!(t.tracked && t.tracked.mine)) + '</h3>'
      + (t.stepsTime ? '<p class="hint">' + Hx('SayWithTheTasksAmongItsSteps32j8', "With the tasks among its steps: {}", (clock(total.spent + t.stepsTime.spent, [...total.since, ...t.stepsTime.since], false))) + '</p>' : '')
      + (people.size > 1 ? '<ul class="twho">' + [...people.values()].map(p => '<li>' + avatar(p.by, 's') + '<span>' + esc(p.by.name || p.by.handle) + '</span>' + clock(p.spent, p.since, false) + '</li>').join('') + '</ul>' : '')
      + (entries.length ? '<ul class="tentries">' + entries.map(entry).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoTimeOnThisTaskYet9gf9', "No time on this task yet.") + (t.may && t.may.time ? ' ' + Hx('SaySettingItToStartsYourClockAndAnyOtherStateSt7vpo', "Setting it to {} starts your clock, and any other state stops it. Or add the time by hand.", (esc(W('Working')))) : '') + '</p>')
      + (t.may && t.may.time ? '<form class="ttimeform" data-ttimeadd="' + esc(t.hashtag) + '"><label><span>' + Hx('SayDay', "Day") + '</span><input class="field" type="date" name="day" value="' + today + '" max="' + today + '"></label><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="time" name="from"></label>'
        + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="time" name="to"></label><button class="btn line small">' + Hx('SayAddTime', "Add time") + '</button><p class="err" data-msg role="alert"></p></form>' : '')
      + '</section>' : '';
    return '<div class="wrhead"><h2>' + stateIcon(t.state) + '<span>' + esc(t.title || '#' + t.hashtag) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="tbody">'
      + (t.isTask ? '' : '<p class="sample">' + icon('lock') + ' ' + Hx('SayDoesNotReferenceSoItIsNotATask5prk', "#{} does not reference @{}, so it is not a task.", esc(t.hashtag), (esc(H('todo')))) + '</p>')
      + '<dl class="tmeta">' + meta.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl>'
      // The task description is the post itself, title and all, read as written: every reference, limit and step is a line
      // of it, and it is changed in the same box as any post, where a new line adds whatever it names (Shervin, 7 December).
      + '<section class="tsec tdescsec"><h3>' + Hx('SayTaskDescription', "Task description") + (t.may && t.may.edit ? '<button type="button" class="btn line small" data-tedit="' + esc(t.hashtag) + '">' + pic('IdeaEditor', 'feather') + ' ' + Hx('SayEdit', "Edit") + '</button>' : '') + '</h3>'
      + '<div class="text tdesc">' + body.html + mediaOf({ files: body.media }, body.media) + '</div>'
      + '<p class="tlinks"><a class="btn line small" href="/' + esc(t.hashtag) + '">' + icon('hashtag') + ' ' + Hx('SayThePost', "The post") + '</a></p></section>'
      // its steps as a checklist (Shervin, 10 December): the tree it leads to, each step checked off here; what has nothing
      // under it is checked by hand, and what is above it follows
      + stepsSec
      + timeSec
      + '<section class="tsec"><h3>' + Hx('SayComments', "Comments") + ' <span>' + t.comments.length + '</span></h3>' + (t.comments.length ? '<ul class="tcoms">' + t.comments.map(comment).join('') + '</ul>' : '')
        + '<form class="tcomform" data-tcomment="' + esc(t.hashtag) + '"><textarea class="field" name="text" rows="2" maxlength="8000" placeholder="' + Hx('SayWriteAComment', "Write a comment") + '" aria-label="' + Hx('SayACommentOnThisTask', "A comment on this task") + '"></textarea><button class="btn small">' + Hx('SayComment', "Comment") + '</button>'
        + (t.private ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayCommentsKeepThisTasksLimitsOnlyThePeopleWhoR18hp', "Comments keep this task's limits: only the people who read the task read them.") + '</p>' : '') + '<p class="err" data-msg role="alert"></p></form></section>'
      + '<section class="tsec"><h3>' + Hx('SayHistory', "History") + '</h3><ol class="thist">' + t.history.map(h => '<li>' + avatar(h.by, 's') + '<span><b>' + esc(h.by.name || h.by.handle) + '</b> ' + did(h) + ' ' + whenAgo(h) + '</span></li>').join('') + '</ol></section>'
      + '</div>';
  }

  // The state of a task or of one of its steps, set from the list or the window: written, then read back
  async function taskAfter() {
    if (route()[0] !== 'tasks') return;
    tk.noOpen = true;
    try { await render(); } finally { tk.noOpen = false; }
    if (tk.open && $('tdlg') && $('tdlg').open) { await taskOpen(tk.open); const nx = document.querySelector('#tdlg [data-tnext]'); if (nx) nx.scrollIntoView({ block: 'nearest' }); }      // the next thing to do stays in sight
  }
  // what a term of a task says: its value, and for minutes the hours they make
  const termSays = x => { const v = String(x.value || '').trim(), n = Number(v), h = String(x.handle || '').toLowerCase();
    if (/minutes$/.test(h) && n > 0) return n >= 60 ? Tx('SayMinHMin46q3', "{} min ({} h {} min)", n, Math.floor(n / 60), n % 60) : Tx('SayMin1ukc', "{} min", n);
    const cur = /payout(cad|usd)$/.exec(h); return cur && n >= 0 && v !== '' ? n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' ' + cur[1].toUpperCase() : v; };
  const itemsSay = n => n === 1 ? Tx('SayOneItemUnderItIsStillOpenCheckItOffFirst7jf8', "One item under it is still open. Check it off first") : Tx('SayItemsUnderItAreStillOpenCheckThemOffFirst1d5j', "{} items under it are still open. Check them off first", n);
  const leftSay = n => (n === 1 ? Tx('SayOneOfItsStepsIsStillOpen', "One of its steps is still open") : n + ' of its steps are still open') + '. A task is finished after its steps';
  async function taskSet(body) {
    let r = await post('/api/tasks/state', body).catch(() => null);
    if (r && r.busy) {                                        // their clock runs on another task: one at a time, so they choose
      if (!(await taskBusy(r.busy))) { await taskAfter(); return false; }
      r = await post('/api/tasks/state', { ...body, switch: true }).catch(() => null);
    }
    if (r && r.open) {                                        // its steps come first: say so, and show them
      toast(r.error || leftSay(r.open)); await taskAfter();
      if (r.hashtag && !tk.open && route()[0] === 'tasks') { history.pushState(null, '', taskHref(r.hashtag)); taskOpen(r.hashtag); }
      return false;
    }
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); await taskAfter(); return false; }
    // what is above a step follows it (tasks.js): an area once its items are done, the task once its areas are
    const named = h => { const c = tk.cur, s = c && (c.hashtag.toLowerCase() === h.toLowerCase() ? c : (c.steps || []).find(x => x.hashtag.toLowerCase() === h.toLowerCase())); return s && s.title ? s.title : '#' + h; };
    if (r.closed) toast(r.closed.length === 1 ? Tx('SayIsCheckedOffAsWellEverythingUnderItIsDone7pxg', "{} is checked off as well: everything under it is done", named(r.closed[0])) : Tx('SayCheckedOffAsWellSinceEverythingUnderThemIsDo4lxz', "Checked off as well, since everything under them is done: {}", r.closed.map(named).join(', ')));
    else if (r.opened) toast(r.opened.length === 1 ? Tx('SayIsOpenAgain78cv', "{} is open again", named(r.opened[0])) : Tx('SayOpenAgain92x3', "Open again: {}", r.opened.map(named).join(', ')));
    await taskAfter();
    return true;
  }
  // A task nobody has taken, taken by the reader; or one given to them, stepped off: written, then read back
  async function taskGive(tag, what) {
    const r = await post('/api/tasks/assign', { task: tag, [what]: true }).catch(() => null);
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); await taskAfter(); return false; }
    toast(what === 'take' ? Tx('SayItIsYoursNow', "It is yours now") : Tx('SayYouAreOffThisTaskWhoeverHasItInFrontOfThemCa2vob', "You are off this task. Whoever has it in front of them can take it"));
    await taskAfter();
    return true;
  }
  // One clock at a time. A member whose clock runs on another task chooses: move over to this one (the other goes back
  // to Pending), or stay on the other and leave this one as it was.
  function taskBusy(busy) {
    return new Promise(done => {
      const other = taskOf(busy.hashtag), name = other && other.title ? other.title : '#' + busy.hashtag, d = document.createElement('dialog');
      d.className = 'sheet tbusy'; d.setAttribute('aria-label', 'Your clock is already running');
      d.innerHTML = '<p class="q">' + Hx('SayYourClockIsAlreadyRunning', "Your clock is already running") + '</p><p class="dim">' + Hx('SayYouAreOnForNowTimeIsTrackedOnOneTaskAtATime8wuc', "You are on {}, for {} now. Time is tracked on one task at a time.", '<b>' + esc(name) + '</b>', (esc(spanOf((Date.now() - Date.parse(busy.since)) / 1000)))) + '</p>'
        + '<div class="col"><button type="button" class="btn" data-tyes>' + Hx('SaySwitchToThisOneAndSetThatOneBackTo4cdo', "Switch to this one, and set that one back to {}", (esc(W('Pending')))) + '</button><button type="button" class="btn line" data-tno>' + Hx('SayStayOnThatOneAndDoNotStartThisOne5jav', "Stay on that one, and do not start this one") + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tno]')) end(false); else if (e.target.closest('[data-tyes]')) end(true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-tno]').focus();
    });
  }
  /* The ⋯ at the end of a task: Edit (the post itself), Duplicate, Workspace (set or change), Archive or bring back,
     Delete. And at a workspace: Edit (its name, handle, picture), Duplicate, Archive or bring back, Delete. */
  function dotsMenu(btn, items) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div');
    menu.className = 'ddmenu tsmenu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = items.filter(Boolean).map(([key, ic, label, bad]) => '<button type="button" role="menuitem" data-tdo="' + key + '"' + (bad ? ' class="bad"' : '') + '>' + ic + '<span>' + esc(label) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.trowmenu || '', ws: btn.dataset.twsmenu || '' };
    menu.querySelector('button').focus({ preventScroll: true });
  }
  async function dotsDo(what, m) {
    if (m.tag) {
      const t = taskOf(m.tag), tag = m.tag;
      if (what === 'edit') return composer({ edit: tag });
      if (what === 'copyHashtag') return copyText('#' + tag);
      if (what === 'take' || what === 'leave') return taskGive(tag, what);
      if (['workspace', 'people', 'due', 'start'].includes(what)) {            // a field with nothing in it is not shown on the row: it shows while it is being set
        const cell = document.querySelector('.trow[data-task="' + CSS.escape(tag) + '"] [data-tfield="' + what + '"]');
        if (!cell) return toast(Tx('SayOnlyThePeopleThisTaskIsGivenToAndItsCreatorC2c6t', "Only the people this task is given to, and its creator, change it"));
        cell.parentElement.classList.add('show'); return taskPop(cell);
      }
      if (what === 'duplicate') { const r = await post('/api/tasks/duplicate', { task: tag }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); toast(Tx('SayDuplicated', "Duplicated"), taskHref(r.hashtag), '#' + r.hashtag); return taskAfter(); }
      if (what === 'archive' || what === 'unarchive') { const r = await post('/api/tasks/archive', { task: tag, on: what === 'archive' }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); toast(what === 'archive' ? Tx('SayArchived', "Archived") : Tx('SayBackInItsList', "Back in its list")); return taskAfter(); }
      if (what === 'delete') return act('removePost', { k: 'post', post: tag, mine: !!(t && t.mine) });
    }
    if (m.ws) {
      const w = wsBy(m.ws); if (!w) return;
      if (what === 'edit') return act('editUser', { k: 'user', user: w.handle });
      if (what === 'copyHandle') return copyText('@' + w.handle);
      if (what === 'duplicate' || what === 'archive' || what === 'unarchive' || what === 'delete') {
        if (what === 'delete' && !(await sure(Tx('SayDelete9whx', "Delete {}?", w.name), Tx('SayDelete', "Delete"), Tx('SayTheWorkspaceIsTakenOffTheLedgersListsAndItsM74da', "The workspace is taken off the ledger's lists and its members are let go. Its tasks stay, without it. The ledger keeps the record.")))) return;
        const r = await post('/api/tasks/workspace/' + what, { workspace: w.handle }).catch(() => null);
        if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
        toast(what === 'duplicate' ? Tx('SayDuplicatedAs6t14', "Duplicated as @{}", r.handle) : what === 'archive' ? Tx('SayArchived', "Archived") : what === 'unarchive' ? Tx('SayBackInYourWorkspaces', "Back in your workspaces") : Tx('SayDeleted', "Deleted"));
        return go(what === 'duplicate' ? listHref(r.handle, '') : listHref('', what === 'unarchive' ? '' : tk.view));
      }
    }
  }
  document.addEventListener('click', e => {
    const rb = e.target.closest('[data-trowmenu]'), wb = e.target.closest('[data-twsmenu]'), item = e.target.closest('.tsmenu [data-tdo]');
    if (item && tk.menu) { e.preventDefault(); e.stopPropagation(); const m = tk.menu; taskMenuClose(); return dotsDo(item.dataset.tdo, m); }
    if (rb) { e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === rb) return taskMenuClose();
      const t = taskOf(rb.dataset.trowmenu); if (!t) return;
      return dotsMenu(rb, [t.edit && ['edit', pic('IdeaEditor', 'feather'), Tx('SayEditTask', "Edit task")], ['duplicate', icon('plus'), Tx('SayDuplicate', "Duplicate")], ['copyHashtag', pic('CopyHashtag', 'copy'), W('CopyHashtag') || Tx('SayCopyHashtag', "Copy hashtag")],
        t.forMe && ['leave', icon('right-from-bracket'), Tx('SayStepOffThisTask', "Step off this task")],
        t.set && ['workspace', wsIcon({ cover: 'far fa-folder-open', name: '' }), t.workspace ? Tx('SayChange963h', "Change {}", (W('workspace').toLowerCase())) : Tx('SaySet3cs3', "Set {}", (W('workspace').toLowerCase()))],
        t.give && ['people', icon('user'), Tx('SayGivenTo', "Given to")], t.set && ['start', pic('StartAfter', 'clock'), (t.start ? Tx('SayChange', "Change") + ' ' : Tx('SaySet', "Set") + ' ') + W('StartAfter').toLowerCase()], t.set && ['due', pic('DueDate', 'calendar'), (t.due ? Tx('SayChange', "Change") + ' ' : Tx('SaySet', "Set") + ' ') + W('DueDate').toLowerCase()],
        t.shelve && (t.archived ? ['unarchive', pic('ArchivedTasks', 'box-archive'), Tx('SayBringBack', "Bring back")] : ['archive', pic('ArchivedTasks', 'box-archive'), Tx('SayArchive', "Archive")]), (t.mine || (ME && ME.admin)) && ['delete', icon('times'), Tx('SayDelete', "Delete"), true]]); }
    if (wb) { e.preventDefault(); e.stopPropagation(); if (tk.menu && tk.menu.btn === wb) return taskMenuClose();
      const w = wsBy(wb.dataset.twsmenu); if (!w) return;
      return dotsMenu(wb, [['edit', pic('SourceEditor', 'feather'), Tx('SayEdit9u9z', "Edit {}", (W('workspace').toLowerCase()))], ['duplicate', icon('plus'), Tx('SayDuplicate', "Duplicate")], ['copyHandle', pic('CopyHandle', 'copy'), W('CopyHandle') || Tx('SayCopyHandle', "Copy handle")], w.archived ? ['unarchive', pic('ArchivedTasks', 'box-archive'), Tx('SayBringBack', "Bring back")] : ['archive', pic('ArchivedTasks', 'box-archive'), Tx('SayArchive', "Archive")], ['delete', icon('times'), Tx('SayDelete', "Delete"), true]]); }
  }, true);
  function taskMenuClose(back) { if (!tk.menu) return; tk.menu.menu.remove(); tk.menu.btn.setAttribute('aria-expanded', 'false'); if (back && tk.menu.btn.isConnected) tk.menu.btn.focus(); tk.menu = null; }
  function taskMenu(btn) {
    taskMenuClose(); taskPopClose();
    const menu = document.createElement('div'), now = btn.dataset.now, mine = btn.dataset.mine === '1';
    menu.className = 'ddmenu tsmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', W('TaskStatus'));
    // Working starts their clock and every other state stops it: the menu says which it would do
    const t = taskOf(btn.dataset.tstate), early = t && t.start && Date.parse(t.start.replace(' ', 'T')) > Date.now() ? ', though it is to start after ' + dueLabel(t.start).toLowerCase() : '';
    const note = s => s === 'Working' ? (mine ? 'your clock is running' : 'starts your clock' + early) : mine || now === 'Working' ? 'stops the clock' : '';
    menu.innerHTML = T_STATES.map(s => '<button type="button" role="menuitemradio" aria-checked="' + (s === now) + '" data-tset="' + s + '">' + stateIcon(s) + '<span>' + esc(W(s)) + (note(s) && (s !== now || s === 'Working') ? '<small>' + note(s) + '</small>' : '') + '</span>' + (s === now ? icon('check') : '') + '</button>').join('');
    (btn.closest('dialog') || document.body).appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    tk.menu = { btn, menu, tag: btn.dataset.tstate };
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
  }

  /* One press on a field of a task opens what changes it, beside the field: the workspaces to choose from, the people on
     it with a search of every member, or a calendar. A choice is written at once (the task is a post, and the change is
     an edit of its lines), and the people and the calendar stay open for the next one. On the box that adds a task the
     calendar writes the date into the words being typed instead. */
  const taskOf = tag => { const low = String(tag || '').toLowerCase(); return !low ? null : (tk.cur && tk.cur.hashtag.toLowerCase() === low ? tk.cur : (tk.data ? tk.data.tasks : []).find(x => x.hashtag.toLowerCase() === low)) || null; };
  const wsMine = () => (tk.data ? tk.data.workspaces : []).filter(w => w.mine || w.member || w.follows);
  const wsBy = handle => (tk.data ? tk.data.workspaces : []).find(w => w.handle.toLowerCase() === String(handle || '').toLowerCase()) || null;
  const taskPopValue = p => p.sel ? p.sel + (p.time ? ' ' + p.time : '') : '';
  function taskPopClose(back) {
    const p = tk.pop; if (!p) return;
    tk.pop = null; clearTimeout(p.timer); p.el.remove();
    if (p.btn && p.btn.isConnected) { p.btn.setAttribute('aria-expanded', 'false'); if (back) p.btn.focus(); }
    // an hour typed and not yet written is written as the calendar closes
    if (p.dirty && p.sel && taskPopValue(p) !== p.saved) { if (p.tag) taskEdit({ task: p.tag, [p.what]: taskPopValue(p) }); else taskAddField(H('DueDate'), taskPopValue(p)); }
  }
  function taskPopPlace() {
    const p = tk.pop; if (!p || !p.btn || !p.btn.isConnected) return;
    const r = p.btn.getBoundingClientRect(), w = p.el.offsetWidth, h = p.el.offsetHeight;
    p.el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    p.el.style.top = Math.max(8, r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : Math.min(r.bottom + 6, innerHeight - h - 8)) + 'px';
  }
  function taskPop(btn) {
    const what = btn.dataset.tfield, tag = btn.dataset.task || '', host = btn.closest('dialog') || document.body;
    const same = tk.pop && tk.pop.what === what && tk.pop.tag === tag && tk.pop.host === host;
    taskMenuClose(); taskPopClose(); taskSugClose();
    if (same) return;                                         // a second press on the field closes it
    const t = tag ? taskOf(tag) : null;
    if (tag && !t) return;
    const el = document.createElement('div');
    el.className = (what === 'workspace' ? 'ddmenu ' : '') + 'tpop p-' + what; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T_FIELD[what]());
    host.appendChild(el);
    const p = tk.pop = { el, btn, host, what, tag, busy: false, timer: 0, drawn: false };
    btn.setAttribute('aria-expanded', 'true');
    if (what === 'people') p.found = null;
    if (what === 'due' || what === 'start') {
      // the month it opens on is the one its date is in, or this one, with today chosen for a due date not set yet
      const value = tag ? t[what] || '' : addField(($('tadd') || {}).value || '', H('DueDate')), today = dayOf(new Date()), at = value ? value.slice(0, 10) : today;
      p.saved = value; p.sel = value ? value.slice(0, 10) : what === 'due' ? today : ''; p.time = value.length > 10 ? value.slice(11) : '';
      p.y = Number(at.slice(0, 4)); p.m = Number(at.slice(5, 7)) - 1;
    }
    el.addEventListener('click', taskPopClick);
    el.addEventListener('input', taskPopInput);
    el.addEventListener('change', taskPopChange);
    taskPopDraw(); taskPopPlace();
    const first = el.querySelector('[data-tfocus]') || el.querySelector('button:not([disabled]), input');
    if (first) first.focus({ preventScroll: true });
  }
  const tpPerson = u => avatar(u, 's') + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span>';
  function taskPopDraw() {
    const p = tk.pop; if (!p) return;
    const t = p.tag ? taskOf(p.tag) : null, x = icon('times') || '×', plus = icon('plus') || '+', tick = icon('check') || '✓';
    if (p.tag && !t) return taskPopClose();
    if (p.what === 'workspace') {
      const cur = t.workspace ? t.workspace.handle.toLowerCase() : '', list = wsMine(), row = (w, on, off) => '<button type="button" role="menuitemradio" aria-checked="' + on + '"' + (off ? ' disabled' : ' data-tpws="' + esc(w.handle) + '"') + (on ? ' data-tfocus' : '') + '>' + wsIcon(w) + '<span>' + esc(w.name) + '</span>' + (on ? tick : '') + '</button>';
      p.el.innerHTML = '<p class="tpoph">' + esc(W('workspace')) + '</p>' + list.map(w => row(w, w.handle.toLowerCase() === cur)).join('')
        + (cur && !list.some(w => w.handle.toLowerCase() === cur) ? row(t.workspace, true, true) : '')
        + '<button type="button" role="menuitemradio" aria-checked="' + !cur + '" data-tpws=""' + (cur ? '' : ' data-tfocus') + '><span class="wsi ic">' + x + '</span><span>' + Hx('SayNone', "None") + '</span>' + (cur ? '' : tick) + '</button>'
        + (list.length ? '' : '<p class="hint">' + Hx('SayYouHaveNoYetMakeOneWithTheButtonOnTheLeft30bo', "You have no {} yet. Make one with the button on the left.", (esc(W('workspace').toLowerCase()))) + '</p>');
      return;
    }
    if (p.what === 'people') {
      if (!p.drawn) { p.drawn = true; p.el.innerHTML = '<input class="field" type="search" data-tpq data-tfocus placeholder="' + Hx('SaySearchEveryoneOn1urg', "Search everyone on {}", esc(SITE.name)) + '" aria-label="' + Hx('SaySearchForAMemberToPutOnThisTask', "Search for a member to put on this task") + '" autocomplete="off"><div data-tpbody></div>'; }
      const has = new Set(t.people.map(u => u.handle.toLowerCase())), typed = p.el.querySelector('[data-tpq]').value.trim();
      // offered: the reader first, when it is not theirs yet, then the people of its workspace, or whoever was searched for
      const self = ME && !has.has(ME.handle.toLowerCase()) && !p.found ? [{ handle: ME.handle, name: ME.name || ME.handle, cover: ME.cover || '' }] : [];
      const near = t.workspace ? ((wsBy(t.workspace.handle) || {}).members || []) : [], offered = [...self, ...(p.found || near).filter(u => !has.has(u.handle.toLowerCase()) && !self.some(s => s.handle.toLowerCase() === u.handle.toLowerCase()))].slice(0, p.found ? 8 : 200);
      p.el.querySelector('[data-tpbody]').innerHTML = (t.people.length ? '<p class="tpoph">' + Hx('SayGivenTo', "Given to") + '</p><ul class="tpl">' + t.people.map(u => '<li><span class="tpw">' + tpPerson(u) + '</span>'
          + '<button type="button" class="ins" data-tprm="' + esc(u.handle) + '" aria-label="' + Hx('SayTakeOffThisTask4lzv', "Take @{} off this task", esc(u.handle)) + '" title="' + Hx('SayTakeOffThisTask', "Take off this task") + '">' + x + '</button></li>').join('') + '</ul>'
          : '')
        + (offered.length ? '<p class="tpoph">' + (p.found || !t.workspace ? Hx('SayAdd', "Add") : Hx('SayIn6ubu', "In {}", esc(t.workspace.name))) + '</p><ul class="tpl">' + offered.map(u => '<li><button type="button" class="tpw" data-tpadd="' + esc(u.handle) + '" aria-label="' + Hx('SayPutOnThisTask6r9k', "Put @{} on this task", esc(u.handle)) + '">' + tpPerson(u) + plus + '</button></li>').join('') + '</ul>'
          : p.found && typed ? '<p class="hint">' + Hx('SayNobodyNewByThatName7zn1', "Nobody new by that name.") + '</p>' : '');
      return;
    }
    // a calendar: the month, a week from Monday to Sunday, and an hour for whoever wants one
    if (!p.drawn) { p.drawn = true; p.el.innerHTML = '<div data-tcalgrid></div><label class="tcalt"><span>' + Hx('SayTime', "Time") + '</span><input class="field" type="time" data-ttimeof aria-label="' + Hx('SayTheHourForADateThatHasOne51jj', "The hour, for a date that has one") + '" value="' + esc(p.time) + '"></label><div class="tcalb" data-tcalbtns></div>'; }
    const today = dayOf(new Date()), first = new Date(p.y, p.m, 1), lead = (first.getDay() + 6) % 7, days = new Date(p.y, p.m + 1, 0).getDate(), value = taskPopValue(p);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) { const v = p.y + '-' + String(p.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      cells += '<button type="button" data-tday="' + v + '"' + (v === p.sel ? ' aria-pressed="true" data-tfocus' : '') + (v === today ? ' aria-current="date"' : '') + '>' + d + '</button>'; }
    p.el.querySelector('[data-tcalgrid]').innerHTML = '<div class="tcalh"><button type="button" class="ins" data-tcal="-1" aria-label="' + Hx('SayTheMonthBefore', "The month before") + '">' + (icon('chevron-left') || '‹') + '</button><b aria-live="polite">' + esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) + '</b>'
      + '<button type="button" class="ins" data-tcal="1" aria-label="' + Hx('SayTheMonthAfter', "The month after") + '">' + (icon('chevron-right') || '›') + '</button></div>'
      + '<div class="tcal">' + [...Array(7)].map((_, i) => '<i>' + esc(new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)) + '</i>').join('') + cells + '</div>';
    p.el.querySelector('[data-tcalbtns]').innerHTML = '<button type="button" class="btn line small" data-tcalclear' + (p.saved ? '' : ' disabled') + '>' + Hx('SayClear', "Clear") + '</button><button type="button" class="btn line small" data-tcaltoday>' + Hx('SayToday', "Today") + '</button>'
      + '<button type="button" class="btn small" data-tcaldone>' + (value && value !== p.saved ? Hx('SaySet', "Set") : Hx('SayDone', "Done")) + '</button>';
  }
  // the date as the calendar now has it, written: on the task, or into the words of the task being typed
  async function taskPopDate(close) {
    const p = tk.pop; if (!p) return;
    const value = taskPopValue(p), was = p.saved;
    p.dirty = false; clearTimeout(p.timer);
    if (!p.tag) { taskAddField(H('DueDate'), value); p.saved = value; return close ? taskPopClose(true) : taskPopDraw(); }
    if (value === was) return close ? taskPopClose(true) : taskPopDraw();
    p.saved = value; taskPopDraw();
    if (close) taskPopClose(true);
    const ok = await taskEdit({ task: p.tag, [p.what]: value }, !close);
    if (!ok && tk.pop === p) { p.saved = was; taskPopDraw(); }
  }
  async function taskPopClick(e) {
    const p = tk.pop; if (!p) return;
    e.stopPropagation();
    const t = p.tag ? taskOf(p.tag) : null, ws = e.target.closest('[data-tpws]');
    if (ws) { const tag = p.tag, to = ws.dataset.tpws; taskPopClose(true); if ((t.workspace ? t.workspace.handle : '').toLowerCase() !== to.toLowerCase()) await taskEdit({ task: tag, workspace: to }); return; }
    const rm = e.target.closest('[data-tprm]'), add = e.target.closest('[data-tpadd]');
    if ((rm || add) && t && !p.busy) {
      const now = t.people.map(u => u.handle), q = p.el.querySelector('[data-tpq]');
      const ok = await taskEdit({ task: p.tag, people: rm ? now.filter(h => h.toLowerCase() !== rm.dataset.tprm.toLowerCase()) : [...now, add.dataset.tpadd] }, true);
      if (ok && add && tk.pop === p && q) { q.value = ''; p.found = null; taskPopDraw(); q.focus(); }
      return;
    }
    const nav = e.target.closest('[data-tcal]');
    if (nav) { const d = new Date(p.y, p.m + Number(nav.dataset.tcal), 1); p.y = d.getFullYear(); p.m = d.getMonth(); taskPopDraw(); taskPopPlace(); return; }
    const day = e.target.closest('[data-tday]');
    if (day) { p.sel = day.dataset.tday; return taskPopDate(); }
    if (e.target.closest('[data-tcaltoday]')) { const now = new Date(); p.sel = dayOf(now); p.y = now.getFullYear(); p.m = now.getMonth(); return taskPopDate(); }
    if (e.target.closest('[data-tcalclear]')) { p.sel = ''; p.time = ''; const f = p.el.querySelector('[data-ttimeof]'); if (f) f.value = ''; return taskPopDate(true); }
    if (e.target.closest('[data-tcaldone]')) return taskPopDate(true);
  }
  function taskPopInput(e) {
    const p = tk.pop; if (!p || !e.target.matches('[data-tpq]')) return;
    clearTimeout(p.timer);
    const typed = e.target.value.trim().replace(/^@/, '');
    if (!typed) { p.found = null; taskPopDraw(); return; }
    p.timer = setTimeout(async () => {
      const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(typed));
      if (tk.pop !== p || e.target.value.trim().replace(/^@/, '') !== typed) return;
      p.found = (got || []).map(u => ({ handle: u.name, name: u.title || u.name, cover: u.cover || '' })); taskPopDraw(); taskPopPlace();
    }, 150);
  }
  function taskPopChange(e) {
    const p = tk.pop; if (!p || !e.target.matches('[data-ttimeof]')) return;
    p.time = /^\d{2}:\d{2}/.test(e.target.value) ? e.target.value.slice(0, 5) : ''; p.dirty = true;
    clearTimeout(p.timer);
    if (p.sel) p.timer = setTimeout(() => { if (tk.pop === p) taskPopDate(); }, 900);      // an hour is written once it has stopped changing; on its own it waits for its day
    taskPopDraw();
  }
  // a field written from its popover (keep: the popover stays, and is tied again to the field as it is now drawn)
  async function taskEdit(body, keep) {
    const p = keep ? tk.pop : null;
    if (p) p.busy = true;
    const r = await post('/api/tasks/edit', body).catch(() => null);
    if (!r || !r.ok) { if (p) p.busy = false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    await taskAfter();
    if (p) {
      p.busy = false;
      if (tk.pop === p) { const b = [...p.host.querySelectorAll('[data-tfield="' + p.what + '"]')].find(x => (x.dataset.task || '') === p.tag); if (b) { p.btn = b; b.setAttribute('aria-expanded', 'true'); } taskPopDraw(); taskPopPlace(); }
    }
    return true;
  }
  document.addEventListener('scroll', () => { if (tk.pop) taskPopPlace(); }, { capture: true, passive: true });

  /* The box that adds a task is written in the way a post is: the title on the first line, more lines as they come (the
     box grows with them), @ for the people on it and # for its steps. Under it stands what is still to be said: which
     workspace it goes in, until one is named; the people of that workspace, each added with a press; when it is due. */
  const rxSafe = h => String(h).replace(/[^A-Za-z0-9_]/g, '\\$&');      // handles are letters and digits; a name used in a pattern is made safe all the same
  const saysHandle = (text, h) => new RegExp('(^|[^A-Za-z0-9_.])[;:_]?@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'i').test(text);
  const addField = (text, handle) => { const m = new RegExp('^[ \\t]*@' + rxSafe(handle) + '[ \\t]+(\\d{4}-\\d{2}-\\d{2}(?:[ T]\\d{1,2}:\\d{2})?)[ \\t]*$', 'im').exec(text); return m ? m[1].replace('T', ' ') : ''; };
  const addWs = text => wsMine().find(w => saysHandle(text, w.handle)) || null;
  const wsHere = () => { const w = tk.ws ? wsBy(tk.ws) : null; return w && (w.mine || w.member || w.follows) ? w : null; };
  function taskAddSync(force) {
    const f = document.querySelector('[data-tadd]'), ta = f && f.elements.text, row = f && f.querySelector('[data-taddrow]');
    if (!row) return;
    tk.add.text = ta.value;
    ta.style.height = 'auto'; ta.style.height = Math.min(420, ta.scrollHeight + 2) + 'px';
    const text = ta.value, named = addWs(text), here = wsHere(), ws = named || here, list = wsMine(), due = addField(text, H('DueDate'));
    const folk = ws ? (ws.members || []).filter(u => u.handle !== ME.handle && !saysHandle(text, u.handle)).slice(0, 6) : [];
    // given to its writer or not: said by a chip, pressed already in their own list and not in a workspace's, where a task waits for whoever takes it
    const meOn = taskAddMine(text);
    // the workspace is asked for until the task names one: then the question has been answered, and it goes
    const html = (named ? '' : here ? '<span class="taddin" title="' + esc(W('workspace')) + '">' + wsIcon(here) + '<span>' + esc(here.name) + '</span></span>'
        : list.length ? '<select class="field taddws" data-taddws aria-label="' + esc(W('workspace')) + '"><option value="">' + esc(W('workspace')) + '</option>' + list.map(w => '<option value="' + esc(w.handle) + '">' + esc(w.name) + '</option>').join('') + '</select>' : '')
      + (text.trim() || tk.add.priv || folk.length ? '<span class="taddppl" role="group" aria-label="' + Hx('SayWhoTheTaskIsGivenTo', "Who the task is given to") + '">'
        + '<button type="button" class="tchip tme" data-taddme aria-pressed="' + meOn + '" title="' + (meOn ? Hx('SayGivenToYouPressToLeaveItForWhoeverTakesIt8j3b', "Given to you. Press to leave it for whoever takes it") : Hx('SayGivenToNobodyYetPressToGiveItToYourself26ps', "Given to nobody yet. Press to give it to yourself")) + '">' + avatar(ME, 'xs') + '<span>' + Hx('SayMe', "Me") + '</span></button>'
        + folk.map(u => '<button type="button" class="tchip" data-taddwho="' + esc(u.handle) + '" title="' + Hx('SayGiveTheTaskTo9jby', "Give the task to @{}", esc(u.handle)) + '">' + avatar(u, 'xs') + '<span>' + esc((u.name || u.handle).split(' ')[0]) + '</span></button>').join('') + '</span>' : '')
      // when it is due, whether it is private, and the button that adds it come with the first words: an empty box asks for nothing
      + (text.trim() || tk.add.priv ? '<span class="taddend"><button type="button" class="tcell f-due tadddue' + (due ? '' : ' none') + '" data-tfield="due" data-task="" aria-haspopup="dialog" aria-label="' + esc(W('DueDate')) + '" title="' + esc(W('DueDate')) + '">' + pic('DueDate', 'calendar') + '<span>' + esc(due ? dueLabel(due) : W('DueDate')) + '</span></button>'
        + privBtn('data-tpriv', tk.add.priv) + '<button class="btn small" title="' + Hx('SayAddTheTaskCtrlOrAndEnter8dpb', "Add the task (Ctrl or ⌘ and Enter)") + '">' + Hx('SayAdd', "Add") + '</button></span>' : '');
    if (force || html !== tk.add.row) {
      row.innerHTML = html; tk.add.row = html;
      if (tk.pop && !tk.pop.tag) { const b = row.querySelector('[data-tfield]'); if (b) { tk.pop.btn = b; b.setAttribute('aria-expanded', 'true'); } }
    }
    const say = f.querySelector('[data-tprivsay]'); if (say) say.hidden = !tk.add.priv;
  }
  // whether the task being written is given to its writer: when its words say so (_@ and their handle), or by the chip
  const givesMe = text => !!ME && new RegExp('(^|[^A-Za-z0-9_.])_@' + rxSafe(ME.handle) + '(?![A-Za-z0-9_])', 'i').test(text);
  const taskAddMine = text => givesMe(text) || (tk.add.me === null ? !tk.ws && tk.view === '' : tk.add.me);
  // a line of its own added under what is typed: a reference, as the writing page writes one
  function taskAddLine(line) {
    const ta = $('tadd'); if (!ta) return;
    const at = ta.selectionStart, had = ta.value.replace(/\s+$/, ''), caret = had ? Math.min(at, had.length) : 0;
    ta.value = had + '\n' + line;
    ta.focus(); ta.setSelectionRange(caret, caret);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // a field that is a line of its own ("@DueDate 2026-12-31"): taken out, and written again when it has a value
  function taskAddField(handle, value) {
    const ta = $('tadd'); if (!ta) return;
    const at = ta.selectionStart;
    let text = ta.value.replace(new RegExp('^[ \\t]*@' + rxSafe(handle) + '(?:[ \\t].*)?$\\n?', 'im'), '');
    if (value) text = text.replace(/\s+$/, '') + '\n@' + handle + ' ' + value;
    ta.value = text; ta.setSelectionRange(Math.min(at, text.length), Math.min(at, text.length));
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // names offered while @ or # is typed: first who and what is close by (the people of the task's workspace, the member's
  // own open tasks), then everyone and everything else on the ledger
  const tsg = { open: false, items: [], at: 0, from: 0, seq: 0, timer: 0 };
  function taskSugClose() { tsg.open = false; tsg.items = []; tsg.seq++; clearTimeout(tsg.timer); const box = $('tsug'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  function taskSugShow(items, note) {
    const box = $('tsug'); if (!box) return;
    tsg.items = items; tsg.at = 0; tsg.open = true;
    box.innerHTML = items.map((i, k) => '<li role="option" id="tsug' + k + '" data-k="' + k + '"' + (k === 0 ? ' aria-selected="true"' : '') + '>'
      + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">' + (i.task ? icon('list-check') || '#' : '#') + '</span>')
      + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : i.title || '#' + i.name) + '</b><span>' + esc(i.sign + i.name + (i.note ? ' · ' + i.note : '')) + '</span></div></li>').join('') + (note ? tip(note) : '');
    box.hidden = false;
  }
  async function taskSug(ta) {
    if (!$('tsug')) return;
    const t = trigger(ta);
    if (!t) return taskSugClose();
    tsg.from = t.from;
    const q = t.q.toLowerCase(), ws = addWs(ta.value) || wsHere(), mine = ++tsg.seq, hit = (name, title) => !q || name.toLowerCase().startsWith(q) || String(title || '').toLowerCase().includes(q);
    const near = t.sign === '@'
      ? (ws ? ws.members || [] : []).filter(u => u.handle !== ME.handle && hit(u.handle, u.name)).map(u => ({ sign: '@', name: u.handle, title: u.name, cover: u.cover, note: ws.name }))
      : (tk.data ? tk.data.tasks : []).filter(x => !taskClosed(x) && hit(x.hashtag, x.title)).slice(0, 6).map(x => ({ sign: '#', name: x.hashtag, title: x.title, task: true, note: 'a task of yours' }));
    if (!t.q) return taskSugShow(near.slice(0, 8), near.length ? '' : t.sign === '@' ? Tx('SayTypeANameToFindAnyoneOn0m8i', "Type a name to find anyone on {}.", esc(SITE.name)) : Tx('SayTypeToFindAPostOrATaskItBecomesAStepOfThisOn1a6m', "Type to find a post or a task: it becomes a step of this one. A hashtag nobody has yet starts a new task."));
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* what is close by, this time */ }
    const now = $('tadd') && trigger($('tadd'));
    if (mine !== tsg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    const seen = new Set(near.map(i => i.name.toLowerCase())), all = [...near, ...items.filter(i => !seen.has(i.name.toLowerCase()))].slice(0, 8);
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !all.some(i => i.name.toLowerCase() === q);
    taskSugShow(all, free ? Hx('SayIsFreeAddingTheTaskStartsItAsAStepATaskOfIts2b41', "{} is free. Adding the task starts it as a step: a task of its own.", '<b>#' + esc(t.q) + '</b>') : all.length ? '' : t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoPostByThatName3kjx', "No post by that name."));
  }
  const taskSugSoon = ta => { clearTimeout(tsg.timer); tsg.timer = setTimeout(() => taskSug(ta), 110); };
  function taskSugPick(k) {
    const ta = $('tadd'), i = tsg.items[k];
    if (!ta || !i) return;
    ta.setRangeText(i.name + ' ', tsg.from, ta.selectionStart, 'end');
    taskSugClose(); ta.focus(); taskAddSync();
  }
  document.addEventListener('input', e => { if (e.target.id === 'tadd') { taskAddSync(); taskSugSoon(e.target); } });
  document.addEventListener('keyup', e => { if (e.target.id === 'tadd' && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) taskSugSoon(e.target); });
  document.addEventListener('mousedown', e => { const li = e.target.closest('#tsug [role=option]'); if (li) { e.preventDefault(); taskSugPick(Number(li.dataset.k)); } });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'tadd') return;
    if (tsg.open && tsg.items.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      tsg.at = (tsg.at + (e.key === 'ArrowDown' ? 1 : tsg.items.length - 1)) % tsg.items.length;
      document.querySelectorAll('#tsug [role=option]').forEach((li, k) => { if (k === tsg.at) { li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-selected'); });
      e.target.setAttribute('aria-activedescendant', 'tsug' + tsg.at);
    } else if (tsg.open && tsg.items.length && (e.key === 'Enter' || e.key === 'Tab') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); taskSugPick(tsg.at); }
    else if (tsg.open && e.key === 'Escape') { e.preventDefault(); taskSugClose(); }
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('change', e => { if (e.target.matches('[data-taddws]') && e.target.value) taskAddLine('@' + e.target.value); });

  document.addEventListener('keydown', e => {
    if (tk.pop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return taskPopClose(true); }
    if (!tk.menu) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return taskMenuClose(true); }
    if (e.key === 'Tab') return taskMenuClose();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const all = [...tk.menu.menu.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  }, true);
  window.addEventListener('resize', () => { taskMenuClose(); taskPopPlace(); });
  document.addEventListener('click', async e => {
    if (tk.pop && !e.target.closest('.tpop') && !e.target.closest('[data-tfield]')) taskPopClose();
    if (tsg.open && e.target.id !== 'tadd' && !e.target.closest('#tsug')) taskSugClose();
    if (e.target.id === 'tadd') return taskSugSoon(e.target);
    const fld = e.target.closest('[data-tfield]');
    if (fld) { e.preventDefault(); return taskPop(fld); }
    const st = e.target.closest('[data-tstate]'), item = e.target.closest('.tsmenu [data-tset]');
    if (item && tk.menu) {
      e.preventDefault();
      const tag = tk.menu.tag, s = item.dataset.tset, was = tk.menu.btn.dataset.now, mine = tk.menu.btn.dataset.mine === '1';
      taskMenuClose(true);
      if (s !== was || (s === 'Working' && !mine)) await taskSet({ task: tag, state: s });      // Working again, on a task someone else set to it, starts this member's own clock
      return;
    }
    if (st) { e.preventDefault(); return tk.menu && tk.menu.btn === st ? taskMenuClose() : taskMenu(st); }
    if (tk.menu && !e.target.closest('.tsmenu')) taskMenuClose();
    const chk = e.target.closest('[data-tcheck]');
    if (chk) {
      e.preventDefault();
      const tag = chk.dataset.tcheck, t = taskOf(tag), on = chk.getAttribute('aria-pressed') === 'true', left = t && t.steps ? t.steps[1] - t.steps[0] : 0;
      if (!on && left > 0) { toast(leftSay(left)); history.pushState(null, '', taskHref(tag)); return taskOpen(tag); }      // its steps come first: here they are
      chk.setAttribute('aria-pressed', String(!on)); chk.innerHTML = chkIcon(!on); if (chk.closest('.trow')) chk.closest('.trow').classList.toggle('fin', !on);
      return taskSet({ task: tag, state: on ? 'Pending' : 'Finished' });
    }
    const sc = e.target.closest('[data-tstep]');
    if (sc && tk.open) {
      e.preventDefault();
      const on = sc.getAttribute('aria-pressed') === 'true', left = Number(sc.dataset.tleft || 0);
      if (!on && left > 0) { toast(sc.dataset.titems ? itemsSay(left) : leftSay(left)); const nx = document.querySelector('#tdlg [data-tnext]'); if (nx) nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      sc.setAttribute('aria-pressed', String(!on)); sc.innerHTML = chkIcon(!on); sc.closest('.tstep').classList.toggle('on', !on);
      return taskSet(sc.dataset.tsub ? { task: sc.dataset.tstep, state: on ? 'Pending' : 'Finished' } : { task: sc.dataset.tin, step: sc.dataset.tstep, state: on ? 'Pending' : 'Finished' });
    }
    const op = e.target.closest('[data-topen]');
    // a task opens in its window, over the list. The press ends here: the page's own handling of links would otherwise follow it as well, and add a second step to the way back.
    if (op && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); if (tk.open.toLowerCase() !== op.dataset.topen.toLowerCase()) history.pushState(null, '', taskHref(op.dataset.topen)); return taskOpen(op.dataset.topen); }
    if (e.target.closest('[data-tnew]')) { const f = document.querySelector('[data-tadd]'); if (f) { f.scrollIntoView({ block: 'nearest' }); $('tadd').focus(); } else { tk.focusAdd = true; go(listHref(tk.ws, '')); } return; }
    const who = e.target.closest('[data-taddwho]');
    if (who) { e.preventDefault(); return taskAddLine('_@' + who.dataset.taddwho); }      // given to them: named with _@
    const am = e.target.closest('[data-taddme]');
    if (am) { e.preventDefault(); const ta = $('tadd'), on = taskAddMine(ta ? ta.value : '');
      if (ta && givesMe(ta.value)) { ta.value = ta.value.replace(new RegExp('^[ \\t]*_@' + rxSafe(ME.handle) + '[ \\t]*$\\n?', 'im'), ''); tk.add.text = ta.value; }
      tk.add.me = !on; return taskAddSync(true); }
    const tkb = e.target.closest('[data-ttake]'), lvb = e.target.closest('[data-tleave]');
    if (tkb) { e.preventDefault(); if (tkb.dataset.busy) return; tkb.dataset.busy = '1'; return taskGive(tkb.dataset.ttake, 'take'); }
    if (lvb) { e.preventDefault(); return taskGive(lvb.dataset.tleave, 'leave'); }
    const pv = e.target.closest('[data-tpriv]');
    if (pv) { e.preventDefault(); tk.add.priv = !tk.add.priv; return taskAddSync(true); }
    const nw = e.target.closest('[data-twsnew]');
    if (nw) return newWorkspace();
    const ed = e.target.closest('[data-tedit]');
    if (ed) { e.preventDefault(); return composer({ edit: ed.dataset.tedit }); }
    const we = e.target.closest('[data-twsedit]');      // a workspace is a user: its name and its picture are changed where any user's are
    if (we) { e.preventDefault(); return act('editUser', { k: 'user', user: we.dataset.twsedit, own: true }); }
    const mb = e.target.closest('[data-tmembers]');
    if (mb) { e.preventDefault(); return taskMembers(mb.dataset.tmembers); }
    const trm = e.target.closest('[data-ttimerm]');
    if (trm) {
      e.preventDefault();
      if (!(await sure(Tx('SayRemoveThisEntry4ggw', "Remove this entry?"), Tx('SayRemove', "Remove"), Tx('SayItsTimeIsTakenOffTheTaskTheLedgerKeepsTheRec9m0o', "Its time is taken off the task. The ledger keeps the record that it was there.")))) return;
      const r = await post('/api/tasks/time', { remove: trm.dataset.ttimerm, confirm: true }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return taskAfter();
    }
  });
  // people are suggested while they are typed in the box that adds a member to a workspace
  let tkSug = 0;
  document.addEventListener('input', e => {
    const f = e.target.closest('[data-tsug]'); if (!f) return;
    clearTimeout(tkSug);
    const sign = f.dataset.tsug, last = f.value.split(/[\s,]+/).pop().replace(/^[;:_]?[@#]/, '');
    if (!last) return;
    tkSug = setTimeout(async () => { const got = await ask('/api/suggest?sign=' + encodeURIComponent(sign) + '&q=' + encodeURIComponent(last)), list = $(f.getAttribute('list')), before = f.value.replace(/[^\s,]*$/, '');
      if (got && list) list.innerHTML = got.map(x => '<option value="' + esc(before + sign + x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.matches('[data-tadd]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), text = f.elements.text.value.replace(/\s+$/, ''), here = wsHere();
      if (!text.trim()) { msg.textContent = Tx('SayWriteWhatIsToBeDone', "Write what is to be done"); f.elements.text.focus(); return; }
      if (f.dataset.busy) return;
      f.dataset.busy = '1'; msg.textContent = ''; taskSugClose(); taskPopClose();
      // given to its writer: said in its own words, as a _@ line under them
      const r = await post('/api/tasks', { text: taskAddMine(text) && !givesMe(text) ? text + '\n_@' + ME.handle : text, workspace: here ? here.handle : '', private: tk.add.priv }).catch(() => null);
      delete f.dataset.busy;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourTaskIsStillHereT2646', "That did not reach the server. Your task is still here: try again"); return; }
      const title = (text.split('\n').find(l => l.trim()) || '').trim();
      tk.add = { text: '', priv: false, row: '', me: null }; tk.focusAdd = true; await render();
      toast(Tx('SayAdded', "Added"), taskHref(r.hashtag), title.length > 40 ? title.slice(0, 40) + '…' : title);
      return;
    }
    if (f.matches('[data-tstepadd]')) {                        // a step: a new task under this one, or (#hashtag) a post or a task there already is
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), v = f.elements.title.value.trim(), tag = f.dataset.tstepadd, link = /^#([A-Za-z0-9]+)$/.exec(v);
      if (!v) { msg.textContent = Tx('SaySayWhatTheStepIs', "Say what the step is"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post(link ? '/api/tasks/edit' : '/api/tasks', link ? { task: tag, addStep: link[1] } : { text: v, under: tag }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourStepIsStillHereT9w6z', "That did not reach the server. Your step is still here: try again"); return; }
      await taskAfter();
      const again = $('tdlg') && $('tdlg').querySelector('[data-tstepadd] input'); if (again) again.focus();
      return;
    }
    if (f.matches('[data-ttimeadd]')) {                        // time written by hand: a day, and when it began and ended
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), day = f.elements.day.value, from = f.elements.from.value, to = f.elements.to.value;
      if (!day || !from || !to) { msg.textContent = Tx('SayGiveTheDayAndWhenItBeganAndEnded77ew', "Give the day, and when it began and ended"); return; }
      const at = v => { const [y, m, d] = day.split('-').map(Number), [h, mi] = v.split(':').map(Number); return new Date(y, m - 1, d, h, mi); }, a = at(from), b = at(to);
      if (!(b > a)) { msg.textContent = Tx('SayItHasToEndAfterItBegan', "It has to end after it began"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post('/api/tasks/time', { task: f.dataset.ttimeadd, start: a.toISOString(), end: b.toISOString() }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      return taskAfter();
    }
    if (f.matches('[data-twsform]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), name = f.name.value.trim();
      if (name.length < 2) { msg.textContent = Tx('SayGiveItAName', "Give it a name"); return; }
      const r = await post('/api/tasks/workspace', { name }).catch(() => null);
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      return go(urlOf('tasks') + '?ws=' + encodeURIComponent(r.handle));
    }
    if (f.matches('[data-tcomment]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), btn = f.querySelector('.btn'), text = f.text.value.trim(), tag = f.dataset.tcomment;
      if (!text) { msg.textContent = Tx('SayWriteACommentFirst', "Write a comment first"); return; }
      btn.disabled = true; msg.textContent = '';
      const r = await post('/api/tasks/comment', { task: tag, text }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerYourCommentIsStillHe2x5q', "That did not reach the server. Your comment is still here: try again"); return; }
      tk.draft.delete(tag.toLowerCase()); f.text.value = '';
      return taskOpen(tag);
    }
    if (f.matches('[data-tmemberform]')) {
      e.preventDefault();
      const msg = f.querySelector('[data-msg]'), who = f.who.value.trim();
      if (!who) { msg.textContent = Tx('SayTypeHandle3e0g', "Type @handle"); return; }
      const r = await post('/api/tasks/member', { workspace: f.dataset.tmemberform, handle: who }).catch(() => null);
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      await render(); return taskMembers(f.dataset.tmemberform);
    }
  });
  document.addEventListener('keydown', e => { if (e.target.matches('[data-tcomment] textarea') && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('input', e => { if (e.target.matches('[data-tcomment] textarea')) tk.draft.set(e.target.form.dataset.tcomment.toLowerCase(), e.target.value); });
  // the members of a workspace its maker made: they open its private tasks. Added and taken away by the maker alone.
  function taskMembers(handle) {
    const w = tk.data && tk.data.workspaces.find(x => x.handle === handle);
    if (!w || !w.members) return;
    let d = $('tmdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'tmdlg'; d.className = 'dlg wr tmdlg'; document.body.appendChild(d);
      d.addEventListener('click', async e => {
        if (e.target === d || e.target.closest('[data-close]')) return d.close();
        const rm = e.target.closest('[data-tmemberrm]');
        if (rm) { const r = await post('/api/tasks/member', { workspace: d.dataset.ws, handle: rm.dataset.tmemberrm, remove: true }).catch(() => null);
          if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
          await render(); taskMembers(d.dataset.ws); }
      }); }
    d.dataset.ws = handle;
    d.innerHTML = '<div class="wrhead"><h2>' + coverIcon(w.cover, 'folder-open') + '<span>' + Hx('SayMembersOf5vcx', "Members of {}", esc(w.name)) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="tbody"><p class="hint">' + Hx('SayItsMembersReadTheTasksThatArePrivateToWritte3xa0', "Its members read the tasks that are private to @{} (written with ;@{}), and can change any task in it.", esc(w.handle), esc(w.handle)) + '</p>'
      + '<ul class="tmembers">' + w.members.map(u => '<li>' + avatar(u, 's') + '<span>' + esc(u.name) + ' <small class="dim">@' + esc(u.handle) + '</small></span>' + (u.handle === ME.handle ? '<small class="dim">' + Hx('SayYouMadeIt', "You made it") + '</small>' : '<button type="button" class="btn line small" data-tmemberrm="' + esc(u.handle) + '">' + Hx('SayRemove', "Remove") + '</button>') + '</li>').join('') + '</ul>'
      + '<form class="tmemberform" data-tmemberform="' + esc(w.handle) + '"><input class="field" name="who" list="tmbl" placeholder="' + Hx('SayHandle1gjc', "@handle") + '" aria-label="' + Hx('SayAMemberToAdd', "A member to add") + '" autocomplete="off" data-tsug="@"><datalist id="tmbl"></datalist><button class="btn small">' + Hx('SayAdd', "Add") + '</button><p class="err" data-msg role="alert"></p></form></div>';
    if (!d.open) d.showModal();
  }

  const dueLine = () => new RegExp('^@(' + H('DueDate') + '|' + H('StartAfter') + ')(\\s|$)', 'i');      // the two dates of a task: its window shows them as fields
  // What each limiting mark asks of a reader, in words, for the reference it stands before. A post's author always reads it.
  function limitSay(mark, ref) {
    const you = !!ME && ref.toLowerCase() === '@' + ME.handle.toLowerCase(), who = you ? 'you (' + ref + ')' : ref;
    const say = { ';@': Tx('SayLockedToOnlyAndAnyonePlacedUnderCanReadThisP1fhc', "Locked to {}: only {}, and anyone placed under {}, can read this post, with its author.", who, (you ? 'you' : ref), (you ? 'you' : ref)),
      ':@': Tx('SayLockedOnlyPeoplePlacedUnderEveryUserThisPost948q', "Locked: only people placed under every user this post names with :@, {} among them, can read it, with its author.", ref),
      ',@': Tx('SayLockedAgainstNobodyPlacedUnderCanReadThisPos4cg1', "Locked against {}: nobody placed under {} can read this post.", who, ref),
      '.@': Tx('SayLockedNobodyPlacedUnderAllTheUsersThisPostNa81d3', "Locked: nobody placed under all the users this post names with .@, {} among them, can read it.", ref),
      ';#': Tx('SayLockedToReadersOfOnlyPeopleWhoHaveViewedOrAn0fwv', "Locked to readers of {}: only people who have viewed {}, or another post named with ;#, can read this post, with its author.", ref, ref),
      ':#': Tx('SayLockedOnlyPeopleWhoHaveViewedEveryPostNamedW2htf', "Locked: only people who have viewed every post named with :#, {} among them, can read this post, with its author.", ref),
      ',#': Tx('SayLockedAgainstReadersOfNobodyWhoHasViewedCanR6in3', "Locked against readers of {}: nobody who has viewed {} can read this post.", ref, ref),
      '.#': Tx('SayLockedNobodyWhoHasViewedAllThePostsNamedWith1639', "Locked: nobody who has viewed all the posts named with .#, {} among them, can read this post.", ref) };
    return say[mark] || '';
  }
  // A lock beside a restriction: hovering says what it asks, and a press (on a phone) shows it in a bubble beside it
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rlock]'), old = document.querySelector('.rlockbub');
    if (old && (!b || old.dataset.for === b.dataset.rlock)) { old.remove(); if (b) { e.preventDefault(); e.stopPropagation(); } return; }
    if (old) old.remove();
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const bub = document.createElement('div'); bub.className = 'rlockbub'; bub.setAttribute('role', 'status'); bub.dataset.for = b.dataset.rlock; bub.textContent = b.dataset.rlock;
    document.body.appendChild(bub);
    const r = b.getBoundingClientRect(), w = bub.offsetWidth;
    bub.style.left = Math.max(8, Math.min(r.left - 12, innerWidth - w - 8)) + 'px'; bub.style.top = (r.bottom + 6) + 'px';
  }, true);
  window.addEventListener('scroll', () => { const o = document.querySelector('.rlockbub'); if (o) o.remove(); }, { passive: true });
  function rich(text, known, files, minimal, drop) {              // known: the references the ledger resolved; without it every name is linked. files: the post's photos and videos
    const real = known ? new Set(known) : null, byHandle = new Map((files || []).map(f => [String(f.handle || '').toLowerCase(), f])), placed = new Set(), out = [];
    let group = [];
    const flush = () => { if (group.length) { out.push(mediaBlock(group)); group = []; } };
    for (const line of String(text || '').split('\n')) {
      const t = line.trim(), m = /^@([A-Za-z0-9]{1,80})(?:\s|$)/.exec(t), f = m && byHandle.get(m[1].toLowerCase());
      if (f && f.handle && !placed.has(f.handle)) { placed.add(f.handle); group.push(minimal === 'chat' ? { ...f, handle: '' } : f); continue; }      // in a chat a photo is shown without the user that stands for it
      if (MEDIA.test(t)) { group.push({ url: t, kind: isVideo(t) ? 'video' : 'photo', handle: '', says: '' }); continue; }
      if (!t && group.length) continue;                      // a blank line between two of them keeps them together
      if (drop && drop.has(t.toLowerCase())) continue;     // shown otherwise: a quoted post beneath the words, a poll's options as the poll
      // a home page leaves out every line that is only references, with no words of its own around them (Shervin, 8 December)
      if (minimal === 'home') { if (/^(?:[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9._]+[ \t]*)+$/.test(t)) continue; if (!t && (!out.length || /^<p>\s*<\/p>$/.test(out[out.length - 1]))) continue; }
      else if (minimal === 'chat' ? /^;@[A-Za-z0-9_]+$/.test(t) : minimal && (/^([+\-!?:;.,|=_~^*][@#][A-Za-z0-9]|[@#][A-Za-z0-9._]+$)/.test(t) || (minimal === 'task' && (dueLine().test(t) || /^(?:[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9._]+[ \t]*)+$/.test(t))))) continue;      // a chat leaves out only the lines that say who it is for; a task, the lines its fields show
      flush();
      out.push('<p>' + esc(line).replace(/(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9][A-Za-z0-9._]{0,80})/g, (all, lead, prefix, sign, typed) => {
        const name = typed.replace(/[._]+$/, ''), tail = typed.slice(name.length);     // a full stop after a name belongs to the sentence
        if (real && !real.has(sign + name)) return all;
        const why = limitSay(prefix + sign, sign + name);       // a reference that limits who reads the post: a lock beside it says how (Shervin, 8 December)
        return lead + '<a class="' + (sign === '#' ? 'tag' : 'at') + ' ref" href="/' + (sign === '@' ? '@' : '') + name + '">' + prefix + sign + name + '</a>'
          + (why ? '<button type="button" class="rlock" data-rlock="' + esc(why) + '" aria-label="' + esc(why) + '" title="' + esc(why) + '">' + icon('lock') + '</button>' : '') + tail;
      }).replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (all, lead, url) => lead + '<a href="' + url + '" rel="noopener nofollow" target="_blank">' + url.replace(/^https?:\/\//, '').slice(0, 48) + '</a>') + '</p>');
    }
    flush();
    if (minimal === 'home') while (out.length && /^<p>\s*<\/p>$/.test(out[out.length - 1])) out.pop();      // and no empty lines left after them
    return { html: out.join(''), media: (files || []).filter(f => !placed.has(f.handle)) };      // media: the photos and videos it did not place
  }
  const via = v => v && v.name ? '<span class="via">' + (v.mark ? '<code>' + esc(v.mark) + '</code>' : '') + esc(v.name) + '</span>' : '';
  // The lines of a post shown otherwise than as text: the posts it quotes, and a poll's options and marks
  const dropOf = p => { const d = new Set((p.quoting || []).map(x => '#' + x.hashtag.toLowerCase()));
    if (p.poll) { for (const o of p.poll.options) d.add('#' + o.hashtag.toLowerCase()); for (const h of [H('Poll'), 'SingleChoice', 'MultipleChoice']) if (h) d.add('@' + h.toLowerCase()); }
    return d.size ? d : null; };
  // A quoted post, beneath the words that quote it (Shervin, 8 December)
  const quotesOf = p => (p.quoting || []).map(x => '<a class="qpost" href="/' + esc(x.hashtag) + '"><span class="qwho">' + avatar(x.author, 's') + '<b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + '</span></span><span class="qt">' + esc(x.title) + '</span></a>').join('');
  // A poll (Shervin, 8 December): its options, voted on where it is read. How many chose each is shown once the reader
  // has voted, and to its author; a vote can be changed by pressing another option.
  const pollOf = p => { const P = p.poll; if (!P) return '';
    const own = !!ME && !!p.author && ME.id === p.author.id;
    return '<div class="poll' + (own ? ' shown' : '') + '" data-poll="' + esc(p.hashtag) + '" data-pid="' + p.id + '"' + (P.multi ? ' data-multi="1"' : '') + ' data-voters="' + (P.voters || 0) + '" data-was="[]">'
      + '<p class="pq">' + pic('Poll', 'square-poll-horizontal') + '<span>' + (P.multi ? Hx('SayChooseAnyThatApply', "Choose any that apply") : Hx('SayChooseOne', "Choose one")) + '</span></p>'
      + P.options.map(o => '<button type="button" class="pch" data-pick="' + esc(o.hashtag) + '" data-votes="' + (o.votes || 0) + '" aria-pressed="false"><span class="pbar"></span><span class="pt">' + esc(o.title) + '</span><b class="pp"></b></button>').join('')
      + '<div class="pfoot"><span class="pvoters"></span>' + (P.multi ? '<button type="button" class="btn small" data-pvote hidden>' + Hx('SayVote', "Vote") + '</button>' : '') + '</div></div>'; };
  // What an AI app proposed through one of the reader's connections, on the answer that carries it (acts.js; Shervin,
  // 9 December): what would be done, the lines that would go and come, who proposed it through what, and where it stands.
  // Nothing of it has been done: the member who asked approves or declines it here, and an approved one is carried out at once.
  const askedState = s => s === 'done' ? Hx('SayCarriedOut', "Carried out") : s === 'refused' ? Hx('SayNotTaken', "Not taken") : s === 'declined' ? Hx('SayDeclined', "Declined") : Hx('SayWaitsForYou', "Waits for you");
  const askedWhat = w => w === 'new' ? Hx('SayNewFile1prq', "new file") : w === 'deleted' ? Hx('SayDeleted61l6', "deleted") : w === 'given' ? Hx('SayIsCalledWith4mrx', "is called with") : Hx('SayChanged31lo', "changed");
  const askedRow = a => '<div class="ask ' + esc(a.state) + '" data-n="' + Number(a.n) + '">'
    + '<p class="aq">' + pic('PMSActions', 'list-check') + '<b>' + esc(a.says) + '</b></p>'
    + '<p class="am">' + (a.by ? Hx('SayProposedThisThrough81ib', "{} proposed this through {}", '<a href="/@' + esc(a.by.handle) + '">@' + esc(a.by.handle) + '</a>', '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>') : Hx('SayProposedThrough0j0t', "Proposed through {}", '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>'))
      + ' · <span class="ast">' + askedState(a.state) + '</span></p>'
    + (a.shows && a.shows.length ? '<details class="adiff"' + (a.state === 'waiting' ? ' open' : '') + '><summary>' + (a.shows.every(f => f.what === 'given') ? Hx('SayWhatItIsGiven', "What it is given") : a.shows.length === 1 ? Hx('Say1File2zy8', "1 file") : Hx('SayFiles6jo0', "{} files", a.shows.length)) + '</summary>'
      + a.shows.map(f => '<div class="af"><p><b>' + esc(f.path) + '</b> <span class="dim">' + askedWhat(f.what) + '</span></p>' + (f.lines && f.lines.length ? '<pre>' + f.lines.map(l => '<span class="' + (l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : '') + '">' + esc(l) + '</span>').join('\n') + '</pre>' : '') + '</div>').join('') + '</details>' : '')
    + '<p class="as"' + (a.said ? '' : ' hidden') + '>' + esc(a.said || '') + '</p>'
    + (a.can ? '<div class="abtn"><button type="button" class="btn small" data-askdo="1">' + icon('check') + ' ' + Hx('SayApproveAndRun', "Approve and run") + '</button><button type="button" class="btn small line" data-askdo="0">' + Hx('SayDecline', "Decline") + '</button></div>' : '')
    + '</div>';
  const askedOf = p => !p.asked || !p.asked.length ? '' : '<div class="asked" data-asked="' + Number(p.id) + '">' + p.asked.map(askedRow).join('') + '</div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('.asked [data-askdo]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const row = b.closest('.ask'), box = b.closest('.asked'), approve = b.dataset.askdo === '1';
    if (!row || !box || row.classList.contains('busy')) return;
    row.classList.add('busy');
    const r = await post('/api/pms/act', { post: Number(box.dataset.asked), n: Number(row.dataset.n), approve }).catch(() => null);
    row.classList.remove('busy');
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    row.className = 'ask ' + r.state;
    const st = row.querySelector('.ast'), said = row.querySelector('.as'), btns = row.querySelector('.abtn'), diff = row.querySelector('.adiff');
    if (st) st.innerHTML = askedState(r.state);
    if (said && r.said) { said.textContent = r.said; said.hidden = false; }
    if (btns) btns.remove();
    if (diff) diff.open = false;
  });
  function pollPaint(el) {
    const opts = [...el.querySelectorAll('[data-pick]')], voters = Number(el.dataset.voters) || 0, total = opts.reduce((a, b) => a + (Number(b.dataset.votes) || 0), 0), shown = el.classList.contains('shown');
    for (const b of opts) { const v = Number(b.dataset.votes) || 0, pct = total ? Math.round(v * 100 / total) : 0;
      b.querySelector('.pbar').style.width = shown ? pct + '%' : '0'; b.querySelector('.pp').textContent = shown ? pct + '%' : ''; b.title = shown ? v + (v === 1 ? ' ' + Tx('SayVote3vzp', "vote") : ' ' + Tx('SayVotes0qb9', "votes")) : ''; }
    el.querySelector('.pvoters').textContent = voters + (voters === 1 ? ' ' + Tx('SayPersonVoted61nl', "person voted") : ' ' + Tx('SayPeopleVoted8cpj', "people voted")) + (shown || !ME ? '' : ' ' + Tx('SayVoteToSeeTheResults5682', "· vote to see the results"));
  }
  function card(p, bare, menu) {                          // bare: without the row of counts under it, as on a home page; menu: which of the ledger's dropdowns it carries
    const body = rich(p.text.length > 420 ? p.text.slice(0, 420) + '…' : p.text, p.known, p.files, undefined, dropOf(p));
    return '<article class="post" data-go="/' + esc(p.hashtag) + '">' + '<a href="/@' + esc(p.author.handle) + '" aria-label="' + esc(p.author.name) + '">' + avatar(p.author) + '</a><div>'
      + (bare === true || p.locked ? '' : dd(typeof menu === 'string' ? menu : 'post', { post: p.hashtag, mine: !!ME && ME.id === p.author.id, ...(p.link && p.of ? { user: p.of, own: !!ME && ME.handle === p.of, link: p.link, on: true } : {}) }))
      + (p.via ? '<div class="ctx">' + via(p.via) + '</div>' : '')
      + (p.why ? '<div class="ctx why">' + pic('WhyThisPost', 'circle-question') + '<span>' + esc(p.why) + '</span>' + (p.fewer ? '<button type="button" class="linkish" data-fewer="' + esc(p.hashtag) + '">' + esc(W('ShowFewer')) + '</button>' : '') + '</div>' : '')
      + (p.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : p.said ? '<div class="val">' + esc(p.said) + '</div>' : '')      // what the link itself says: the rest of the line that references the user
      + '<div class="who"><b>' + esc(p.author.name || p.author.handle) + '</b><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p) + (p.pinned ? ' ' + Hx('SayPinned6pov', "· Pinned") : '') + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + esc(p.title || '#' + p.hashtag) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorAndThePeopleItNamesCanRe02r7', "Private: only its author and the people it names can read it.") + '</p>' : body.html) + '</div>' + mediaOf(p, body.media) + pollOf(p) + askedOf(p) + quotesOf(p)
      // what it leads on to, by title: an AI's answer shows the ideas it was divided into, each a post of its own
      + (p.leads && p.leads.length ? '<ol class="leads">' + p.leads.map(x => '<li><a class="tag" href="/' + esc(x.hashtag) + '">' + esc(x.title) + '</a></li>').join('') + '</ol>' : '')
      + (bare === true || p.locked ? '' : actsOf(p))
      + '</div></article>';
  }
  // A post on a site's home page (Shervin, 8 December): its title and its words, whole and larger, nothing above them (no
  // author, handle, time or kind) and no row under them. The whole post is a link to it; a post that starts a walk
  // opens the walk itself, in Focus.
  function homeCard(p) {
    const body = rich(p.text, p.known, p.files, 'home'), walk = !!(p.starts && p.counts && p.counts.next), title = p.title || '#' + p.hashtag;
    return '<article class="post hpost" data-go="/' + esc(p.hashtag) + '"' + (walk ? ' data-start="' + esc(p.hashtag) + '"' : '') + ' tabindex="0" role="link" aria-label="' + esc((walk ? W('start') + ': ' : '') + title) + '">'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + esc(title) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorAndThePeopleItNamesCanRe02r7', "Private: only its author and the people it names can read it.") + '</p>' : body.html) + '</div>'
      + mediaOf(p, body.media) + (walk ? '<span class="hgo">' + icon('play') + '<span>' + esc(W('start')) + '</span></span>' : '') + '</article>';
  }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('article.hpost')) { e.preventDefault(); e.target.click(); } });
  // The row under a post. Reply, like and save are the ledger's own types (Public Reply, Vote Up, Save): each button wears
  // that type's name, shows how many the post has, and is pressed by a member to add theirs or take it back.
  const pressBtn = (verb, on, ic, count, label, at) => '<button type="button" class="actb ' + verb + '" data-act="' + verb + '" ' + at + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic + (on ? '-on' : '')) + (count === null ? '' : '<b>' + num(count) + '</b>') + '</button>';
  // First in the row, where a post leads somewhere: how many posts follow it, and a press opens the tree it starts.
  // A post that leads nowhere keeps the place empty, so the rest of the row lines up from post to post.
  // a post not in English says which language it is in, beside its time: the language is a user the post references
  // A post's translations, each by the AI that made it, and the way to ask for one: only for a member with an AI app of
  // their own connected, since the translation is made with their key.
  let transFor = null;
  const transBar = p => (!p.translations || !p.translations.length) && !(p.translators || []).length ? '' : '<div class="trn">' + icon('language')
    + (p.translations.length ? '<span>' + (p.translations.length === 1 ? Hx('SayTranslation', "Translation") : Hx('SayTranslations', "Translations")) + ': ' + p.translations.map(t => '<a href="/' + esc(t.hashtag) + '" lang="' + esc(t.lang.code || '') + '" title="' + Hx('SayBy2a9v', "By @{}", esc(t.by.handle)) + '">' + esc(t.lang.name) + '</a>').join(', ') + '</span>' : '')
    + ((p.translators || []).length ? '<button type="button" class="btn line small" data-translate="' + esc(p.hashtag) + '">' + Hx('SayTranslate', "Translate") + '</button>' : '') + '</div>';
  // A pack (brief.js; Shervin, 10 December): a post that mentions @AIPacks bundles the instructions, skills, memories and
  // documents it leads to. Under it: how many of each, by the names the ledger gives the kinds, and one press that
  // writes a copy of each as the reader's own. Saving the pack, with the button every post has, uses it as its maker keeps it.
  const packKinds = items => { const by = new Map(); for (const x of items) by.set(x.name, (by.get(x.name) || 0) + 1); return [...by].map(([name, c]) => n(c) + ' ' + name).join(', '); };
  const packBar = p => !p.pack || !p.pack.items.length ? '' : '<div class="trn pkb">' + pic('AIPacks', 'box-open') + '<span>' + esc(W('AIPacks')) + ': ' + esc(packKinds(p.pack.items)) + '</span>'
    + (ME && !p.pack.mine ? '<button type="button" class="btn line small" data-packcopy="' + esc(p.hashtag) + '">' + Hx('SayCopyThisPack', "Copy this pack") + '</button>' : '') + '</div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-packcopy]'); if (!b || !ME || b.disabled) return;
    e.preventDefault();
    const p = transFor && transFor.hashtag === b.dataset.packcopy ? transFor : null; if (!p || !p.pack) return;
    const todo = p.pack.items.filter(x => !x.own && !x.copy), have = p.pack.items.length - todo.length;
    if (!(await sure(Tx('SayCopyThisPack4s3v', "Copy this pack?"), Tx('SayCopy', "Copy"), (todo.length ? Tx('SayWrittenAsYoursEachJoinedToItsOriginal6sqr', "Written as yours, each joined to its original: {}.", packKinds(todo)) : Tx('SayEveryPostInItIsYoursAlreadyOnlyThePackItself85j1', "Every post in it is yours already: only the pack itself is written.")) + (have && todo.length ? ' ' + Tx('SayYouHaveAlready03x5', "{} you have already.", n(have)) : '')))) return;
    b.disabled = true;
    const r = await post('/api/packs/copy', { post: p.hashtag }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    go('/' + r.hashtag); toast(Tx('SayCopiedPostsWrittenAsYours5h58', "Copied: {} posts written as yours", n(r.wrote)), '/' + r.hashtag, '#' + r.hashtag);
  });
  // A workflow (ai.js; Shervin, 10 December): under its post, how many steps it has, and for its writer what its latest run came to
  const flowBar = p => !p.flow ? '' : '<div class="trn pkb">' + pic('AIWorkflow', 'diagram-next') + '<span>' + esc(W('AIWorkflow')) + ': ' + (p.flow.steps === 1 ? Hx('Say1Step0div', "1 step") : Hx('SaySteps4j5b', "{} steps", n(p.flow.steps))) + '</span>'
    + (p.flow.runs && p.flow.runs.length ? '<span class="flr">' + Hx('SayLastRun7jzt', "Last run ({}): {}", ago(p.flow.runs[0].at), esc(p.flow.runs[0].says)) + '</span>' : p.flow.mine ? '<span class="dim">' + Hx('SayReplyToItToRunItOnYourReply8i8t', "Reply to it to run it on your reply.") + '</span>' : '') + '</div>';
  // A ranking (rank.js on the server; Shervin, 11 December): the things a post asked several AI apps to rank, the place
  // each answer gave each thing, and each thing's average place, best first. Every cell is the value of a line on the
  // ledger: an answer's own "@thing 2". A reply that gives places in such lines is a column like any model's.
  const rankBar = p => { const R = p.ranking; if (!R || !R.things || !R.things.length) return '';
    const n = R.things.filter(t => t.place !== null).length || R.things.length;
    const head = c => '<th scope="col"' + (c.here ? ' class="here"' : '') + '><a href="/' + esc(c.hashtag) + '" title="' + esc(c.name) + '">' + avatar(c, 's') + '<span>' + esc(c.name) + '</span></a></th>';
    const row = t => '<tr' + (t.place === 1 ? ' class="top"' : '') + '><th scope="row"><a href="/@' + esc(t.handle) + '" data-glance="@' + esc(t.handle) + '">' + esc(t.name) + '</a>' + (t.facts ? '<small>' + esc(t.facts) + '</small>' : '') + '</th>'
      + '<td class="rkp">' + (t.place === null ? '' : '<b>' + Number(t.place) + '</b>') + '</td>'
      + '<td class="rkm">' + (t.mean === null ? '' : esc(t.mean) + '<span class="rkb" aria-hidden="true"><i style="width:' + Math.max(4, Math.round((n - Number(t.mean) + 1) / n * 100)) + '%"></i></span>') + '</td>'
      + R.columns.map((c, i) => { const v = t.ranks[i]; return '<td class="' + (v === 1 ? 'one' : '') + (c.here ? ' here' : '') + '">' + (v === null || v === undefined ? '' : Number(v)) + '</td>'; }).join('') + '</tr>';
    return '<div class="card rkc"><h2>' + pic('AIRanking', 'list') + ' ' + esc(W('AIRanking')) + '</h2>'
      + (R.of ? '<p class="dim rkn">' + Hx('SayThisPostIsPartOfTheRankingAskedFor3nn4', "This post is part of the ranking {} asked for.", '<a class="tag" href="/' + esc(R.of) + '">' + esc(R.of) + '</a>') + '</p>' : '')
      + '<div class="utw"><table class="utab rkt"><thead><tr><th scope="col">' + esc(W('RankedThings')) + '</th><th scope="col">' + Hx('SayPlace', "Place") + '</th><th scope="col">' + Hx('SayAverage', "Average") + '</th>' + R.columns.map(head).join('') + '</tr></thead><tbody>' + R.things.map(row).join('') + '</tbody></table></div>'
      + '<p class="dim rkn">' + (R.columns.length ? Hx('SayEachNumberIsThePlaceOneAnswerGaveOneThingAnd0420', "Each number is the place one answer gave one thing, and the average of them sets the order.") : Hx('SayTheThingsAreListedEachOrderIsAddedAsItsAnswe3ytk', "The things are listed. Each order is added as its answer arrives."))
      + ' ' + Hx('SayListedByIn45fu', "Listed by {} in {}.", esc(R.list.name), '<a class="tag" href="/' + esc(R.list.hashtag) + '">' + esc(R.list.hashtag) + '</a>')
      + (R.sum ? ' ' + Hx('SaySummedUpIn6i4f', "Summed up in {}.", '<a class="tag" href="/' + esc(R.sum.hashtag) + '">' + esc(R.sum.hashtag) + '</a>') : '')
      + (ME ? ' ' + Hx('SayReplyWithLinesOfYourOwnAThingAndItsPlaceAndY5pti', "Reply with lines of your own, a thing and its place, and your order is added.") : '') + '</p></div>';
  };
  function translateAsk(p) {
    const d = document.createElement('dialog'); d.className = 'sheet trnd'; d.setAttribute('aria-label', 'Translate #' + p.hashtag);
    const have = new Set((p.translations || []).map(t => t.lang.handle)), own = p.lang ? p.lang.handle : 'English', nav = String(navigator.language || 'en').slice(0, 2).toLowerCase();
    const first = (p.tongues.find(x => x.code === nav && x.handle !== own) || p.tongues.find(x => x.handle === (own === 'English' ? 'French' : 'English')) || p.tongues[0]).handle;
    d.innerHTML = '<form novalidate><p class="q">' + Hx('SayTranslate647l', "Translate #{}", esc(p.hashtag)) + '</p>'
      + '<label class="trf"><span>' + Hx('SayInto', "Into") + '</span><select name="to">' + p.tongues.filter(x => x.handle !== own).map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + (have.has(x.handle) ? ' ' + Hx('SayAlreadyTranslated0xd6', "(already translated)") : '') + '</option>').join('') + '</select></label>'
      + (p.translators.length > 1 ? '<label class="trf"><span>' + Hx('SayWith', "With") + '</span><select name="app">' + p.translators.map(a => '<option value="' + esc(a.handle) + '">' + esc(a.name) + '</option>').join('') + '</select></label>' : '<input type="hidden" name="app" value="' + esc(p.translators[0].handle) + '">')
      + '<p class="dim">' + Hx('SayMadeWithYourOwnAndPublishedAsAReplyThatEvery0omm', "Made with your own {}, and published as a reply that everyone can read. A language it is already in opens that translation, at no cost.", (p.translators.length > 1 ? Hx('SayKeyForTheAppYouChoose1prw', "key for the app you choose") : Hx('SayKey68ds', "{} key", (esc(p.translators[0].name))))) + '</p>'
      + '<p class="dim" data-msg aria-live="polite"></p><div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayTranslate', "Translate") + '</button></div></form>';
    const end = () => { d.close(); d.remove(); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(); });
    d.addEventListener('cancel', e => { e.preventDefault(); end(); });
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('button:not([data-no])'), msg = f.querySelector('[data-msg]');
      if (btn.disabled) return;
      btn.disabled = true; msg.textContent = Tx('SayTranslating85dr', "Translating…");
      try {
        const r = await post('/api/ai/translate', { post: p.hashtag, to: f.to.value, app: f.app.value });
        if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); btn.disabled = false; return; }
        end(); go('/' + r.hashtag);
      } catch (err) { msg.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); btn.disabled = false; }
    });
    document.body.appendChild(d); d.showModal(); d.querySelector('select').focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-translate]'); if (b && transFor && transFor.hashtag === b.dataset.translate) translateAsk(transFor); });
  const langOf = (p, link) => !p.lang ? '' : ' · ' + (link ? '<a class="lg" href="/@' + esc(p.lang.handle) + '" data-glance="@' + esc(p.lang.handle) + '" lang="en">' + esc(p.lang.name) + '</a>' : '<span class="lg" title="' + Hx('SayWrittenIn5v44', "Written in {}", esc(p.lang.name)) + '">' + esc(p.lang.name) + '</span>');
  // the first item under a post: how many posts its tree takes to walk, the fewest to the most, which opens the tree's map
  const span = (a, b) => a === b ? num(a) : num(a) + '–' + num(b);
  const seqBtn = (tag, next, shape) => {
    if (!next) return '';
    const s = shape || { min: next + 1, max: next + 1, dmin: 0, dmax: 0 }, steps = s.min === s.max ? n(s.min) : n(s.min) + ' to ' + n(s.max), picks = s.dmax ? ', ' + (s.dmin === s.dmax ? n(s.dmin) : n(s.dmin) + ' to ' + n(s.dmax)) + (s.dmax === 1 ? ' choice' : ' choices') : '';
    return '<button type="button" class="actb seq" data-seq="' + esc(tag) + '" aria-label="' + Hx('SayToDiscoverSeeTheTree5gj3', "{} to discover{}. See the tree", '' + steps + (s.max === 1 ? ' ' + Hx('SayIdea6ole', "idea") : ' ' + Hx('SayIdeas3rh0', "ideas")), '' + picks + (s.more ? Hx('SayAndMore7uc4', ", and more") : '')) + '" title="' + Hx('SayIdeas3coe', "{}: {} ideas", (esc(W('TreeMap'))), steps) + picks + '">' + icon('play') + '<b>' + span(s.min, s.max) + (s.more ? '+' : '') + '</b></button>';
  };
  const seqOf = p => p.starts && p.counts.next ? '<span class="actg seqg">' + seqBtn(p.hashtag, p.counts.next, p.shape) + '</span>' : '<span class="actg seqg" aria-hidden="true"></span>';
  const actsOf = (p, keep) => '<div class="acts" data-pid="' + p.id + '">' + seqOf(p)
    + '<span class="actg"><button type="button" class="actb" data-reply-to="' + esc(p.hashtag) + '" aria-label="' + esc(W('PublicReply')) + '" title="' + esc(W('PublicReply')) + '">' + icon('comment') + '</button>' + countOf(p, 'replies', p.counts.replies, W('PublicReply'), '?links=' + encodeURIComponent(H('Quoted')) + '#links') + '</span>'
    + (W('Reposted') ? '<span class="actg"><button type="button" class="actb repost" data-repost="' + esc(p.hashtag) + '" data-quotes="' + ((p.counts.quotes) || 0) + '" aria-pressed="false" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '" title="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '">' + pic('Reposted', 'retweet') + '</button>'
      + countOf(p, 'reposts', (p.counts.reposts || 0) + (p.counts.quotes || 0), W('Reposted'), '') + '</span>' : '')
    + '<span class="actg">' + pressBtn('like', false, 'heart', null, W('VoteUp'), 'data-post="' + esc(p.hashtag) + '"') + countOf(p, 'likes', p.counts.likes, W('VoteUp'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '<span class="actg"><span class="acti">' + icon('chart-bar') + '</span>' + countOf(p, 'views', p.counts.views, W('Views'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '<span class="actg">' + pressBtn('save', false, 'bookmark', null, W('Save'), 'data-post="' + esc(p.hashtag) + '"') + countOf(p, 'saves', p.counts.saves, W('Save'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '</div>';
  // a number under a post: a press opens the first eight of what it counts
  const countOf = (p, what, count, name, tail) => peekBtn({ post: p.hashtag, what, name, href: tail ? '/' + p.hashtag + tail : '' }, '<b data-n="' + what + '">' + num(count) + '</b>', n(count) + ' ' + name + '. See who');
  const ACT_ICON = { like: 'heart', save: 'bookmark' };
  function setPressed(btn, on, count) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const ic = ACT_ICON[btn.dataset.act];
    if (ic) btn.innerHTML = icon(ic + (on ? '-on' : ''));
    const shown = count !== undefined && btn.parentElement ? btn.parentElement.querySelector('[data-n]') : null;      // the number beside it, which opens who they are
    if (shown) shown.textContent = num(count);
  }
  // Once a page is drawn, a signed-in member's own likes and saves are marked on it.
  async function decorate() {
    for (const el of document.querySelectorAll('#main .poll[data-pid]:not([data-painted])')) { el.setAttribute('data-painted', ''); pollPaint(el); }
    if (!ME) return;
    const rows = [...document.querySelectorAll('#main .acts[data-pid]:not([data-seen])')], polls = [...document.querySelectorAll('#main .poll[data-pid]:not([data-seen])')];
    for (const el of polls) { el.setAttribute('data-seen', ''); pollPaint(el); }
    if (!rows.length && !polls.length) return;
    for (const r of rows) r.setAttribute('data-seen', '');
    const mine = await ask('/api/mine?ids=' + [...new Set([...rows, ...polls].map(r => r.dataset.pid))].join(','));
    if (!mine) return;
    for (const r of rows) for (const [verb, list] of [['like', mine.liked], ['save', mine.saved]]) {
      const b = r.querySelector('[data-act="' + verb + '"]');
      if (b && list.includes(Number(r.dataset.pid))) setPressed(b, true);
    }
    for (const r of rows) { const b = r.querySelector('[data-repost]'); if (b && (mine.reposted || []).includes(Number(r.dataset.pid))) b.setAttribute('aria-pressed', 'true'); }
    for (const el of polls) { const picks = (mine.picked || {})[el.dataset.pid] || []; if (!picks.length) continue;
      el.dataset.was = JSON.stringify(picks); el.classList.add('shown');
      for (const b of el.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(picks.includes(b.dataset.pick)));
      pollPaint(el); }
  }
  // Taking something back is asked first, in a sheet at the foot of the window: the question, a button that does it, and
  // a way out. Answers true only for the button; Escape, the backdrop and Cancel all mean no.
  function sure(question, doIt, note) {
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-label', question);
      d.innerHTML = '<p class="q">' + esc(question) + '</p>' + (note ? '<p class="dim">' + esc(note) + '</p>' : '') + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn danger" data-yes>' + esc(doIt) + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(false); else if (e.target.closest('[data-yes]')) end(true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-no]').focus();
    });
  }
  const UNDO = { follow: Tx('SayUnfollow', "Unfollow"), subscribe: Tx('SayUnsubscribe', "Unsubscribe") };      // what stopping each is called
  // Repost and quote (Shervin, 8 December): one button, two choices. Reposting shares the post with the people who follow
  // the member; quoting opens a new post that references it on a line of its own, beneath the member's words.
  let rpMenu = null;
  const rpClose = () => { if (rpMenu) { rpMenu.menu.remove(); rpMenu.btn.setAttribute('aria-expanded', 'false'); rpMenu = null; } };
  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-repost]'), item = e.target.closest('.rpmenu [data-rp]');
    if (item && rpMenu) {
      e.preventDefault(); e.stopPropagation();
      const b = rpMenu.btn, tag = b.dataset.repost, does = item.dataset.rp; rpClose();
      if (!ME) return go(loginFor());
      if (does === 'quote') return composer({ text: '\n#' + tag, atStart: true });
      const was = b.getAttribute('aria-pressed') === 'true';
      if (was && !(await sure(Tx('SayUndoYourRepostOf0gty', "Undo your repost of #{}?", tag), Tx('SayUndoRepost', "Undo repost"), Tx('SayItLeavesTheFollowingOfThePeopleWhoFollowYouY6cde', "It leaves the Following of the people who follow you. You can repost it again at any time.")))) return;
      const r = await post('/api/act', { verb: 'repost', post: tag, on: !was }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      b.setAttribute('aria-pressed', String(r.on));
      const n = b.parentElement && b.parentElement.querySelector('[data-n="reposts"]'); if (n) n.textContent = num(r.count + (Number(b.dataset.quotes) || 0));
      return toast(r.on ? Tx('SayRepostedToThePeopleWhoFollowYou', "Reposted to the people who follow you") : Tx('SayRepostUndone', "Repost undone"));
    }
    if (!btn) { if (rpMenu && !e.target.closest('.rpmenu')) rpClose(); return; }
    e.preventDefault(); e.stopPropagation();
    if (rpMenu && rpMenu.btn === btn) return rpClose();
    rpClose();
    const on = btn.getAttribute('aria-pressed') === 'true', menu = document.createElement('div');
    menu.className = 'ddmenu rpmenu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-rp="repost">' + pic('Reposted', 'retweet') + '<span>' + (on ? Hx('SayUndoRepost', "Undo repost") : esc(W('Reposted'))) + '</span></button>'
      + '<button type="button" role="menuitem" data-rp="quote">' + pic('QuotePost', 'quote-left') + '<span>' + esc(W('QuotePost')) + '</span></button>';
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true'); rpMenu = { btn, menu };
    menu.querySelector('button').focus({ preventScroll: true });
  }, true);
  document.addEventListener('keydown', e => { if (rpMenu && e.key === 'Escape') { const b = rpMenu.btn; rpClose(); b.focus(); } });
  window.addEventListener('scroll', () => rpClose(), { passive: true });
  // Voting in a poll: a step through the poll with the options picked, as an answer in a walk is written
  document.addEventListener('click', async e => {
    const opt = e.target.closest('.poll [data-pick]'), vote = e.target.closest('.poll [data-pvote]');
    if (!opt && !vote) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const el = (opt || vote).closest('.poll'), multi = el.dataset.multi === '1', was = JSON.parse(el.dataset.was || '[]');
    if (opt && multi) { opt.setAttribute('aria-pressed', String(opt.getAttribute('aria-pressed') !== 'true')); const v = el.querySelector('[data-pvote]'); if (v) v.hidden = false; return; }
    const picks = multi ? [...el.querySelectorAll('[data-pick][aria-pressed="true"]')].map(b => b.dataset.pick) : [opt.dataset.pick];
    if (!multi && was.length === 1 && was[0] === picks[0]) return;
    if (!picks.length) return toast(Tx('SayPickAtLeastOne', "Pick at least one"));
    el.classList.add('busy');
    const r = await post('/api/step', { root: el.dataset.poll, post: el.dataset.poll, picks }).catch(() => null);
    el.classList.remove('busy');
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatVoteDidNotReachTheServerTryAgain8rpr', "That vote did not reach the server. Try again"));
    for (const b of el.querySelectorAll('[data-pick]')) { const t = b.dataset.pick, v = Number(b.dataset.votes) || 0; b.dataset.votes = v + (picks.includes(t) ? 1 : 0) - (was.includes(t) ? 1 : 0); b.setAttribute('aria-pressed', String(picks.includes(t))); }
    if (!was.length) el.dataset.voters = (Number(el.dataset.voters) || 0) + 1;
    el.dataset.was = JSON.stringify(picks); el.classList.add('shown');
    const v = el.querySelector('[data-pvote]'); if (v) v.hidden = true;
    pollPaint(el);
  }, true);
  // Following a #hashtag as one follows a person (Shervin, 8 December): the posts that reference it come into Following
  document.addEventListener('click', async e => {
    const f = e.target.closest('[data-fewer]'), u = e.target.closest('[data-unfewer]');
    if (!f && !u) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const tag = (f || u).dataset.fewer || (f || u).dataset.unfewer;
    if (u && !(await sure(Tx('SayShowPostsLikeAgain2ru7', "Show posts like #{} again?", tag), Tx('SayShowAgain', "Show again"), Tx('SayItCanComeBackIntoYourForYouAndItsAuthorCount5uni', "It can come back into your For You, and its author counts as before.")))) return;
    const r = await post('/api/act', { verb: 'fewer', post: tag, on: !!f }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (f) { const art = f.closest('article.post'); if (art) art.outerHTML = '<div class="fewer" role="status">' + pic('ShowFewer', 'eye-slash') + '<span>' + Hx('SayFewerPostsLikeThisFromNowOn5g06', "Fewer posts like this from now on.") + '</span><button type="button" class="linkish" data-unfewer="' + esc(tag) + '">' + Hx('SayUndo', "Undo") + '</button></div>'; }
    else { const n = u.closest('.fewer'); if (n) n.innerHTML = '<span>' + Hx('SayItCanShowAgain9wzn', "It can show again.") + '</span>'; }
  }, true);
  const checkMark = ok => '<span class="fck' + (ok ? ' on' : '') + '" aria-label="' + (ok ? Hx('SayDone', "Done") : Hx('SayNotDoneYet', "Not done yet")) + '">' + icon(ok ? 'circle-check' : 'circle') + '</span>';
  const tagFollowBtn = (tag, on, count) => '<button type="button" class="btn small tagf' + (on ? ' line' : '') + '" data-act="followPost" data-post="' + esc(tag) + '" aria-pressed="' + !!on + '" title="' + esc(count + (count === 1 ? ' ' + Tx('SayFollows3db3', "follows") : ' ' + Tx('SayFollow0ioo', "follow")) + ' ' + Tx('SayPostsThatReferenceItComeIntoYourFollowing2gtp', "#{}. Posts that reference it come into your Following", tag)) + '">'
    + (on ? icon('check') : '') + esc(W('Follow')) + (count ? ' <b data-n="followPost">' + num(count) + '</b>' : '') + '</button>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    if (b.disabled) return;
    const verb = b.dataset.act, was = b.getAttribute('aria-pressed') === 'true';
    if (was && UNDO[verb] && b.dataset.user && !(await sure(UNDO[verb] + ' @' + b.dataset.user + '?', UNDO[verb], Tx('SayYouCanFollowAgainAtAnyTime32yg', "You can follow again at any time.")))) return;
    if (was && verb === 'followPost' && !(await sure(Tx('SayUnfollow7t40', "Unfollow #{}?", b.dataset.post), Tx('SayUnfollow', "Unfollow"), Tx('SayThePostsThatReferenceItLeaveYourFollowingYou0rdt', "The posts that reference it leave your Following. You can follow it again at any time.")))) return;
    b.disabled = true;
    try {
      const r = await post('/api/act', { verb, post: b.dataset.post, user: b.dataset.user, on: !was });
      if (!r.ok) return toast(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      if (verb === 'followPost') { b.outerHTML = tagFollowBtn(b.dataset.post, r.on, r.count); firstTick(); }
      else if (b.dataset.post) setPressed(b, r.on, r.count); else if (b.closest('.fsteps') || b.hasAttribute('data-inrow')) { b.setAttribute('aria-pressed', r.on ? 'true' : 'false'); b.innerHTML = r.on ? icon('check') : esc(W('Follow')); b.classList.toggle('line', !!r.on); firstTick(); sugRefresh(); } else { render(); sugRefresh(); }      // a press on a user redraws the profile: the count, the button, what the menu offers
      if (verb === 'follow' && r.on && b.hasAttribute('data-ai')) aiOpen(b.dataset.user, true);      // a follow keeps no key (Shervin, 10 December, 2:40 pm): a window offers a connection of its own, named, which unfollowing leaves be
    } catch (err) { toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } finally { b.disabled = false; }
  }, true);
  // The count of views. For an administrator, and for the post's author, it opens the list of every view with its type,
  // which is the entry the ledger's post menu calls @Views; a count of none has no list to open.
  const seesViews = p => !!ME && (ME.admin || ME.id === p.author.id);
  const viewsOf = (p, keep) => seesViews(p) && p.counts.views > 0 ? '<a class="stat"' + (keep ? ' data-keep' : '') + ' href="/' + esc(p.hashtag) + '?links=' + encodeURIComponent(H('Views')) + '#links" title="' + Hx('SaySeeEveryViewOfThisPost', "See every view of this post") + '" aria-label="' + Hx('SayViewsSeeEveryViewOfThisPost72wc', "{} views. See every view of this post", num(p.counts.views)) + '">' + icon('chart-bar') + ' ' + num(p.counts.views) + '</a>'
    : '<span>' + icon('chart-bar') + ' ' + num(p.counts.views) + '</span>';
  const empty = (title, line) => '<div class="empty"><b>' + esc(title) + '</b>' + esc(line) + '</div>';
  const head = (title, back, extra = '') => '<div class="head"><h1>' + (back ? '<a href="/" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a>' : '') + '<span>' + esc(title) + '</span>' + extra + '</h1></div>';
  // The sign-in page, with the way back to where the reader was: once signed in, they are taken there.
  const loginFor = () => urlOf('login') + '?next=' + encodeURIComponent(location.pathname + location.search);
  // A page for members, opened by a visitor: they go straight to the sign-in page, which says why and brings them back after.
  // The address is replaced, so Back does not lead to the page again.
  const signInFirst = () => { history.replaceState(null, '', loginFor()); render(); return ''; };
  // Leaving goes through an address, /logout: the server removes the session there and sends the reader to the site's home page.
  const leave = () => '<a class="btn line" href="' + urlOf('logout') + '">' + pic('logout') + esc(W('logout')) + '</a>';
  // A word at the foot of the window. With a way on (a new post, a new user) it is a small card laid over the page: what
  // happened, the link to it, and a cross. It leaves by itself after 12 seconds, and waits while the pointer or the keyboard is on it.
  function toast(text, href, label) {
    document.querySelectorAll('.toast').forEach(x => { clearTimeout(x._t); x.remove(); });
    const t = document.createElement('div'); t.className = 'toast' + (href ? ' way' : ''); t.setAttribute('role', 'status');
    if (!href) { t.textContent = text; document.body.appendChild(t); t._t = setTimeout(() => t.remove(), 2600); return; }
    t.innerHTML = '<span class="tick">' + icon('check') + '</span><span class="said"><b></b><a></a></span><button type="button" aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
    t.querySelector('b').textContent = text; const a = t.querySelector('a'); a.href = href; a.textContent = label;
    const leave = () => { clearTimeout(t._t); t._t = setTimeout(() => t.remove(), 12000); }, stay = () => clearTimeout(t._t);
    t.addEventListener('mouseenter', stay); t.addEventListener('mouseleave', leave); t.addEventListener('focusin', stay); t.addEventListener('focusout', leave);
    t.addEventListener('click', e => { if (e.target.closest('button, a')) { clearTimeout(t._t); t.remove(); } });
    document.body.appendChild(t); leave();
  }

  /* ---------- a profile's lists: posts, the posts that mention it, what it did, and the users above and below it ---------- */
  const storedAs = r => r.stored ? '<code class="dim" title="' + Hx('SayHowTheLedgerStoresIt', "How the ledger stores it") + '">' + esc(r.stored) + '</code>' : '';
  const valOf = r => r.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : r.value ? '<div class="val">' + esc(r.value) + '</div>' : '';
  // A row about a user, and a row about a post. `menu` is the dropdown the ledger gives a row of that kind and `c` what it
  // acts on; a row someone may change is wrapped so the dropdown sits beside the link, not inside it.
  const beside = (row, menu) => menu ? '<div class="row' + (menu.includes(' rfol"') ? ' hasfol' : '') + '">' + row + menu + '</div>' : row;
  // A real person the reader does not follow yet is followed right where they are listed (Shervin, 9 December): the
  // button sits just left of the row's menu. Who is a real person is the ledger's to say (the group @ActiveSubscriber).
  const followIn = r => r.human && !r.followed && !(ME && ME.handle === r.handle)
    ? '<button type="button" class="btn small rfol" data-act="follow" data-user="' + esc(r.handle) + '" data-inrow aria-pressed="false" aria-label="' + esc(W('Follow')) + ' @' + esc(r.handle) + '">' + esc(W('Follow')) + '</button>' : '';
  // What a user's row shows under the name, as a post's card shows its counts: followers, followings and posts, each
  // under the picture and the name the ledger gives that entry of the user menu.
  const statOf = (r, key, what, count, or, tab) => peekBtn({ user: r.handle, what, name: W(key), href: '/@' + r.handle + '?tab=' + encodeURIComponent(tab) }, pic(key, or) + ' ' + num(count), n(count) + ' ' + W(key) + '. See them', true);
  const userStats = r => !r.counts ? '' : '<div class="acts u">' + statOf(r, 'Followers', 'followers', r.counts.followers, 'user', H('Followers')) + statOf(r, 'Followings', 'following', r.counts.following, 'at', H('Followings')) + statOf(r, 'posts', 'posts', r.counts.posts, 'hashtag', 'posts') + '</div>';
  const relRow = (r, menu, c) => beside('<a class="rel" href="/@' + esc(r.handle) + '">' + avatar(r) + '<div><div class="who"><b>' + esc(r.name || r.handle) + '</b><span>@' + esc(r.handle) + ' · ' + ago(r.time) + '</span></div>'
    + '<div class="ctx">' + via(r.type) + (r.hashtag || r.other ? '<span class="dim">' + [r.hashtag ? '#' + esc(r.hashtag) : '', r.other ? '@' + esc(r.other) : ''].filter(Boolean).join(' · ') + '</span>' : '') + storedAs(r) + '</div>' + valOf(r) + userStats(r) + '</div></a>',
    followIn(r) + (typeof menu === 'string' ? dd(menu, { user: r.handle, own: !!ME && ME.handle === r.handle, ...c }) : ''));
  const actRow = (r, menu, c) => beside((r.hashtag ? '<a class="rel" href="/' + esc(r.hashtag) + '">' : '<div class="rel">') + '<span class="av sq">#</span><div><div class="who"><b>' + esc(r.title || (r.hashtag ? '#' + r.hashtag : Tx('SayAPostThatWasRemoved', "A post that was removed"))) + '</b><span>' + ago(r.time) + '</span></div>'
    + '<div class="ctx">' + via(r.type) + '<span class="dim">' + [r.from ? '#' + esc(r.from) + ' \u2192' : '', r.hashtag ? '#' + esc(r.hashtag) : '', r.chose ? '#' + esc(r.chose) : '', r.other ? '@' + esc(r.other) : ''].filter(Boolean).join(' ').replace(/ (?=#|@)(?<!\u2192 )/g, ' · ') + '</span>' + (r.locked ? '<span class="dim">' + icon('lock') + ' ' + Hx('SayLimited', "Limited") + '</span>' : '') + storedAs(r) + '</div>' + valOf(r) + '</div>' + (r.hashtag ? '</a>' : '</div>'),
    typeof menu === 'string' && r.hashtag && !r.locked ? dd(menu, { post: r.hashtag, ...c }) : '');
  const chipsOf = (types, only, total, href, views) => types && types.length > 1 ? '<div class="chips"><a data-keep href="' + href + (views ? '&type=all' : '') + '"' + (only ? '' : ' aria-current="true"') + '>' + Hx('SayAll2svz', "All {}", '<i>' + n(total) + '</i>') + '</a>'
    + types.map(t => '<a data-keep href="' + href + (href.includes('?') ? '&' : '?') + 'type=' + t.id + '"' + (only === t.id ? ' aria-current="true"' : '') + '>' + (t.mark ? '<code>' + esc(t.mark) + '</code>' : '') + esc(t.name) + ' <i>' + n(t.count) + '</i></a>').join('') + '</div>' : '';
  // A list is drawn by what it is made of: posts as cards, links to a post as rows about that post, links to a user as rows about that user.
  const POSTLIKE = new Set(['ideas', 'views', 'replies', 'references']);
  // on a post: its replies and references are posts, its mentions and views are users
  const linkRows = l => l.shape === 'replies' ? l.posts.map(p => card(p, false, 'post')).join('') : l.shape === 'references' ? l.rows.map(r => actRow(r, 'postLink', { link: r.id })).join('')
    : l.rows.map(r => relRow(r, l.shape === 'views' ? 'userView' : 'userPost', { link: r.id, view: l.shape === 'views', on: l.shape === 'mentions' })).join('');
  // on a profile: posts as cards, what the user did on posts as rows about those posts, the users around it as rows about those users
  const listOf = u => u.shape === 'posts' ? u.posts.map(p => card(p, false, 'post')).join('') : u.shape === 'mentions' ? u.posts.map(p => card(p, false, 'postUser')).join('')
    : u.shape === 'ideas' ? u.rows.map(r => actRow(r, 'postLink', { link: r.id })).join('') : u.shape === 'views' ? u.rows.map(r => actRow(r, 'postView', { link: r.id, view: true })).join('')
    : u.shape === 'users' ? u.rows.map(r => relRow(r, 'user', {})).join('') : u.rows.map(r => relRow(r, 'userLink', { link: r.id, between: true })).join('');
  // Under the menu: what the ledger says the chosen entry is, and, for an entry that is not everyone's to see, who sees it.
  const noteOf = (entry, whose) => entry && entry.partly ? '<div class="sample">' + esc(entry.about ? entry.about + ' ' : '') + Hx('SayEveryoneSeesThisListExceptTheTypesUnder5kxs', "Everyone sees this list except the types under {}. {}", '<a class="at" href="/@HiddenTransaction">' + (esc(W('HiddenTransaction'))) + '</a>', '' + icon('lock') + (whose ? ' ' + Hx('SayThoseOnlyAndAdministratorsSee4ew0', "Those only {} and administrators see.", esc(whose)) : ' ' + Hx('SayThoseOnlyYouAndAdministratorsSee3zta', "Those only you and administrators see."))) + '</div>'
    : !entry || (!entry.about && !entry.closed) ? '' : '<div class="sample">' + esc(entry.about || '') + (entry.closed ? (entry.about ? ' ' : '') + icon('lock') + (whose ? ' ' + Hx('SayOnlyAndAdministratorsSeeThisList3r3r', "Only {} and administrators see this list.", esc(whose)) : ' ' + Hx('SayOnlyYouAndAdministratorsSeeThisList86q0', "Only you and administrators see this list.")) : '') + '</div>';
  // The entries of a menu the ledger lays out (a user's, a post's): each under its own name and icon, with how many it holds.
  // The menu of a user or a post stays where the reader left it: pressing an entry redraws the page, and the strip of
  // entries comes back scrolled exactly as it was. Only an entry that would be out of sight is brought just into view.
  const strip = { path: '', left: 0 };
  document.addEventListener('click', e => { const s = e.target.closest('.tabs.sub'); if (s) { strip.path = location.pathname.toLowerCase(); strip.left = s.scrollLeft; } }, true);
  function stripHold() {
    const s = document.querySelector('.tabs.sub'); if (!s) return;
    if (strip.path === location.pathname.toLowerCase()) s.scrollLeft = strip.left;
    const on = s.querySelector('[aria-current]'); if (!on) return;
    const box = s.getBoundingClientRect(), r = on.getBoundingClientRect();
    if (r.left < box.left) s.scrollLeft -= box.left - r.left + 12; else if (r.right > box.right) s.scrollLeft += r.right - box.right + 12;
  }
  const menuOf = (tabs, now, first, href, keep) => !tabs.length ? '' : '<div class="tabs sub" id="links" role="tablist">' + tabs.map(t => '<a' + (keep ? ' data-keep' : '') + ' href="' + href(t.key === first ? '' : t.key) + '"' + (t.key === now ? ' aria-current="page"' : '')
    + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><span>' + coverIcon(t.cover) + ' ' + esc(t.name) + ' <i>' + n(t.count) + '</i></span></a>').join('') + '</div>';
  // Where a list goes on. The next batch loads by itself as the reader nears this point; the button is what does it, and is
  // there to press where a browser cannot watch the page scroll. `into` names the box the batch is added to, when that is
  // not simply the place just above the button; `bare` asks for cards without their row of counts.
  const moreAt = (href, into, bare) => '<div class="more"><button type="button" class="btn line" data-more="' + esc(href) + '"' + (into ? ' data-into="' + into + '"' : '') + (bare ? ' data-bare' : '') + '>' + esc(W('SeeMore')) + '</button></div>';
  const moreOf = u => u.more ? moreAt('/api/user/' + encodeURIComponent(u.handle) + '?tab=' + encodeURIComponent(u.tab) + (u.only ? '&type=' + u.only : '') + '&before=' + u.more) : '';

  /* ---------- managing: the ledger's dropdowns, the editor, removals ----------
     A user, a post or a link carries a dropdown where the reader may change it. The dropdowns and their entries are the
     ledger's own (the eight lists under @Dropdowns), each under its user's name and picture; the page shows the entries
     it can carry out for this reader. An administrator may use them all, a member edits their own profile, an author
     edits and removes their own post. The server decides again when it is asked.
     History, which the ledger lists in every one of them and keeps for administrators, opens the ledger page on what the
     dropdown is about: every chain that names that user or that post, or the chain of that link, shown whole. */
  const EXTRA = { post: ['reportPost', 'massEditor'], postLink: ['reportPost'], postUser: ['reportPost'], user: ['subscribe', 'mute', 'block', 'reportUser', 'sortFollowers', 'massEditor'], userLink: ['reportUser'] };      // not in the ledger's dropdown lists; each is a type of link the ledger has
  const EXTRA_WORD = { reportPost: 'ReportPost', reportUser: 'ReportUser', subscribe: Tx('SaySubscribe', "Subscribe"), mute: Tx('SayMute', "Mute"), block: 'Block' };
  const SAYS = { sortFollowers: Tx('SaySortFollowers', "Sort followers"), massEditor: Tx('SayMassEditor', "Mass editor") };      // entries of the code's own, with no user on the ledger
  const LACKS = { passkeys: 'key', verifyWebsite: 'check', inviteLink: 'user', downloadData: 'chevron-down', copyHandle: 'copy', copyHashtag: 'copy', sortFollowers: 'list-ul', massEditor: 'check', reportPost: 'eye', reportUser: 'eye', subscribe: 'bell', mute: 'times', block: 'lock', treeMap: 'list-ul', duplicate: 'plus', editUser: 'feather', editPost: 'feather', unlink: 'link', removeUser: 'times', removePost: 'times', history: 'redo' };      // the picture to fall back on
  const mayDo = (does, c) => does === 'copyHandle' ? !!c.user : does === 'copyHashtag' ? !!c.post : !!ME && (
    does === 'inviteLink' || does === 'downloadData' || does === 'verifyWebsite' || does === 'passkeys' ? !!c.user && !!c.own && !!c.page :      // on a member's own profile: their invite link, and their data

    does === 'sortFollowers' ? !!c.user && !!c.sortable                            // the server says so on the profile: 2 to 34 follow it, and this member may
    : does === 'massEditor' ? !!ME.admin && (!!c.user || !!c.post) && !!c.page        // on the page of a user or a post, whose lists can then be picked from
    : 
    does === 'editUser' ? !!c.user && (!!ME.admin || !!c.own) && !(c.own && c.page)       // on a member's own profile the Edit Profile button does this, so the dropdown leaves it out
    : does === 'duplicate' ? (c.post ? !!ME.admin || !!c.mine : !!c.user && !!ME.admin)        // a copy to change before it is saved: of a post, whoever may read its source; of a user, whoever may make one
    : does === 'removeUser' ? !!c.user && !c.own && (!!ME.admin || !!c.made)      // an administrator; or whoever made it (a photo they sent), which the server checks again
    : does === 'editPost' || does === 'removePost' || does === 'treeMap' ? !!c.post && (!!ME.admin || !!c.mine)
    : does === 'unlink' ? !!c.link && !!ME.admin && (!!c.between || !!c.view)
    : does === 'history' ? !!ME.admin && (!!c.link || !!c.post || !!c.user)
    : does === 'reportPost' ? !!c.post && !c.mine : does === 'reportUser' ? !!c.user && !c.own
    : does === 'subscribe' || does === 'mute' || does === 'block' ? !!c.user && !c.own && !!c.rel : false);
  const itemsOf = (kind, c) => { const m = (LEDGER.menus || {})[kind]; if (!m) return [];
    return [...m.items, ...(EXTRA[kind] || []).map(does => ({ does, name: SAYS[does] || W(EXTRA_WORD[does]), cover: '', on: SAYS[does] ? undefined : !!(c.rel && c.rel[does]) }))].filter(i => mayDo(i.does, c)); };
  const dd = (kind, c) => {
    const m = (LEDGER.menus || {})[kind];
    if (!m || !itemsOf(kind, c).length) return '';
    return '<span class="dd"><button type="button" class="dots" data-dd="' + esc(JSON.stringify({ k: kind, ...c })) + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(m.name) + '" title="' + esc(m.name) + '">' + coverIcon(m.cover, 'ellipsis-h') + '</button></span>';
  };
  const entryOf = (kind, does) => (((LEDGER.menus || {})[kind] || { items: [] }).items.find(i => i.does === does)) || { name: '', cover: '' };
  let shown = null;                                         // the dropdown on screen: its button, its menu, what it acts on
  function closeDd(back) { if (!shown) return; shown.menu.remove(); shown.btn.setAttribute('aria-expanded', 'false'); if (back && shown.btn.isConnected) shown.btn.focus(); shown = null; }
  function openDd(btn) {
    const c = JSON.parse(btn.dataset.dd), m = (LEDGER.menus || {})[c.k];
    closeDd();
    if (!m) return;
    const menu = document.createElement('div');
    menu.className = 'ddmenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', m.name);
    menu.innerHTML = itemsOf(c.k, c).map(i => '<button type="button" role="menuitem' + (i.on === undefined ? '' : 'checkbox" aria-checked="' + i.on) + '" data-do="' + i.does + '"' + (/^remove/.test(i.does) ? ' class="bad"' : '') + '>'
      + (i.on ? icon('check') : coverIcon(i.cover, LACKS[i.does])) + '<span>' + esc(i.name) + '</span></button>').join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    shown = { btn, menu, c };
    menu.querySelector('button').focus({ preventScroll: true });
  }
  // The dropdown is heard before anything else, so a press on it never opens the card or the row it sits on.
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-dd]'), item = e.target.closest('.ddmenu [data-do]');
    if (btn) { e.preventDefault(); e.stopPropagation(); return shown && shown.btn === btn ? closeDd() : openDd(btn); }
    if (item && shown) { e.preventDefault(); e.stopPropagation(); const c = shown.c; closeDd(); return act(item.dataset.do, c); }
    closeDd();
  }, true);
  document.addEventListener('keydown', e => {
    if (!shown) return;
    if (e.key === 'Escape') { e.preventDefault(); return closeDd(true); }
    if (e.key === 'Tab') return closeDd();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); e.stopPropagation();
    const all = [...shown.menu.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  }, true);
  window.addEventListener('scroll', () => closeDd(), { passive: true });
  window.addEventListener('resize', () => closeDd());

  // One dialog for the editor and for every confirmation. Its title is the entry that opened it, as the ledger names it.
  function dialog(title, cover, body, data) {
    let d = $('dlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'dlg'; d.className = 'dlg'; document.body.appendChild(d);
      d.addEventListener('close', () => { d.innerHTML = ''; });
      // A window with something to fill in (a new user, the user editor) is closed by its own buttons, not by a press
      // beside it, and asks first when something in it was changed (Shervin, 9 December). A window that only shows closes as before.
      const fills = () => !!d.querySelector('input:not([type=hidden]):not([type=checkbox][data-close]), textarea, select');
      const leave = async () => { if (d.dataset.dirty === '1' && !(await sure(Tx('SayCloseWithoutSaving2yf9', "Close without saving?"), Tx('SayClose', "Close"), Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.")))) return; d.dataset.dirty = ''; d.close(); };
      d.addEventListener('input', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('change', e => { if (e.isTrusted) d.dataset.dirty = '1'; });
      d.addEventListener('submit', () => { d.dataset.dirty = ''; }, true);
      d.addEventListener('cancel', e => { if (e.target !== d) return; if (fills()) { e.preventDefault(); leave(); } });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) { e.preventDefault(); return fills() ? leave() : d.close(); } if (e.target === d && !fills()) d.close(); });
    }
    d.dataset.dirty = '';
    d.innerHTML = '<form novalidate ' + Object.entries(data || {}).map(([k, v]) => 'data-' + k + '="' + esc(v) + '"').join(' ') + '><h2>' + cover + '<span>' + esc(title) + '</span></h2>' + body + '</form>';
    if (!d.open) d.showModal();
    const first = d.querySelector('[autofocus], input:not([type=hidden]):not([readonly]):not([disabled]), textarea, button[type=submit]');
    if (first) first.focus();
    return d;
  }
  const fl = (id, label, input, hint) => '<label class="fl" for="' + id + '"><span>' + esc(label) + '</span>' + input + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const dlgEnd = (button, bad, plain) => '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + esc(button ? W('CancelEditing') : W('Back')) + '</button>'
    + (button ? '<button type="submit" class="btn' + (bad ? ' bad' : '') + '">' + (plain || '') + esc(button) + '</button>' : '') + '</div>';
  const sayIn = (form, text) => { const p = form.querySelector('.err'); if (p) { p.textContent = text; p.hidden = !text; } };

  // Proving a website (Shervin, 8 December): name the domain, get the record to add, press Check
  /* Passkeys (Shervin, 8 December): a member adds a passkey of their device from their own profile, and signs in with it
     from the sign-in page. The device keeps the key; the server is sent the public half and, at sign-in, a signature. */
  const passCan = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
  const b64uOf = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const bufOf = v => Uint8Array.from(atob(String(v).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const deviceSaid = () => { const ua = navigator.userAgent, d = (/iPhone|iPad|Android|Macintosh|Windows|CrOS|Linux/.exec(ua) || ['This device'])[0].replace('Macintosh', 'Mac').replace('CrOS', 'Chromebook'), b = (/Edg|Firefox|Chrome|Safari/.exec(ua) || [''])[0].replace('Edg', 'Edge'); return d + (b ? ', ' + b : ''); };
  const passList = list => list.length ? '<ul class="pklist">' + list.map(k => '<li><span>' + icon('key') + '<b>' + esc(k.name) + '</b>' + (k.at ? '<small>' + Hx('SayAdded15tp', "Added {}", (esc(new Date(k.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })))) + '</small>' : '') + '</span><button type="button" class="btn small line" data-pkdel="' + esc(k.link) + '">' + Hx('SayRemove', "Remove") + '</button></li>').join('') + '</ul>'
    : '<p class="dim">' + Hx('SayNoPasskeysYetAddOneOnEachDeviceYouSignInFrom9kxv', "No passkeys yet. Add one on each device you sign in from.") + '</p>';
  async function passkeysOpen() {
    const o = await post('/api/passkey/options', { for: 'add' }).catch(() => null);
    if (!o || !o.ok) return toast((o && o.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    dialog(W('Passkeys'), pic('Passkeys', 'key'), '<p class="dim">' + esc((word('Passkeys') || {}).about || '') + '</p><div id="pklist">' + passList(o.passkeys) + '</div>'
      + (passCan() ? '' : '<p class="err">' + Hx('SayThisBrowserCannotMakeAPasskey1cie', "This browser cannot make a passkey.") + '</p>') + '<p class="err" id="pkmsg" role="alert" hidden></p>'
      + '<div class="dlgbtns"><button type="button" class="btn line" data-close>' + esc(W('Back')) + '</button>' + (passCan() ? '<button type="button" class="btn" data-pkadd>' + icon('key') + '<span>' + Hx('SayAddAPasskey', "Add a passkey") + '</span></button>' : '') + '</div>');
  }
  document.addEventListener('click', async e => {
    const add = e.target.closest('[data-pkadd]'), del = e.target.closest('[data-pkdel]'), into = e.target.closest('[data-pksignin]');
    if (!add && !del && !into) return;
    e.preventDefault();
    const msg = $('pkmsg'), say = t => { if (msg) { msg.hidden = !t; msg.textContent = t; } else if (t) toast(t); };
    if (del) { if (!(await sure(Tx('SayRemoveThisPasskey0cv8', "Remove this passkey?"), Tx('SayRemove', "Remove"), Tx('SayYouWillNotBeAbleToSignInWithItAnyMoreYouCanA7qlh', "You will not be able to sign in with it any more. You can add it again from that device.")))) return;
      const r = await post('/api/passkey/remove', { link: del.dataset.pkdel }).catch(() => null); if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      if ($('pklist')) $('pklist').innerHTML = passList(r.passkeys); return; }
    if (add) {
      say(''); add.disabled = true;
      try {
        const o = await post('/api/passkey/options', { for: 'add' }); if (!o.ok) return say(o.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
        const c = o.create; c.challenge = bufOf(c.challenge); c.user.id = bufOf(c.user.id); c.excludeCredentials = c.excludeCredentials.map(x => ({ ...x, id: bufOf(x.id) }));
        let cred; try { cred = await navigator.credentials.create({ publicKey: c }); }
        catch (err) { return say(err && err.name === 'InvalidStateError' ? Tx('SayThisDeviceAlreadyHoldsAPasskeyForYourAccount', "This device already holds a passkey for your account") : err && err.name === 'NotAllowedError' ? '' : Tx('SayAPasskeyCouldNotBeMadeOnThisDevice', "A passkey could not be made on this device")); }
        const r = cred.response, pk = r.getPublicKey ? r.getPublicKey() : null;
        if (!pk) return say(Tx('SayThisBrowserDoesNotHandOverThePasskeyItMadeTr53re', "This browser does not hand over the passkey it made. Try another browser"));
        const done = await post('/api/passkey/add', { id: cred.id, clientDataJSON: b64uOf(r.clientDataJSON), publicKey: b64uOf(pk), alg: r.getPublicKeyAlgorithm(), name: deviceSaid() });
        if (!done.ok) return say(done.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
        if ($('pklist')) $('pklist').innerHTML = passList(done.passkeys); toast(Tx('SayPasskeyAdded', "Passkey added"));
      } catch (err) { say(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } finally { add.disabled = false; }
      return;
    }
    const f = into.closest('form'), out = f && f.querySelector('[data-msg]'), tell = t => { if (out) out.textContent = t; };
    tell(''); into.disabled = true;
    try {
      const o = await post('/api/passkey/options', { for: 'signin' }); if (!o.ok) return tell(o.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      const g = o.get; g.challenge = bufOf(g.challenge);
      let cred; try { cred = await navigator.credentials.get({ publicKey: g }); } catch (err) { return tell(err && err.name === 'NotAllowedError' ? '' : Tx('SayNoPasskeyForThisSiteWasFoundOnThisDevice', "No passkey for this site was found on this device")); }
      const r = cred.response;
      const done = await post('/api/passkey/signin', { id: cred.id, clientDataJSON: b64uOf(r.clientDataJSON), authenticatorData: b64uOf(r.authenticatorData), signature: b64uOf(r.signature), userHandle: r.userHandle ? b64uOf(r.userHandle) : '' });
      if (!done.ok) return tell(done.error || Tx('SayThatDidNotWorkSignInWithACodeInstead95pt', "That did not work. Sign in with a code instead"));
      ME = (await get('/api/me')).user; arrived();
    } catch (err) { tell(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } finally { into.disabled = false; }
  });
  // The views of a loop (Shervin, 11 December): every run leaves one. A blank one found nothing to add or change; one with
  // words says what was added or changed, or why the run was not done. They are filtered by which of those they are.
  let loopsNow = { app: null, open: {}, asked: 0 };
  const loopWide = new Set();                                  // the loops whose line stands open, by hashtag, while the page is open
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Math.max(1, Math.round(s / 60)) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };
  // a loop's line opens on what stands under it, or closes; the page is not drawn again
  function loopOpenUp(card, open) {
    const key = card.dataset.loop.toLowerCase(); if (open) loopWide.add(key); else loopWide.delete(key);
    card.classList.toggle('open', open);
    const d = card.querySelector('.lpd'), t = card.querySelector('[data-loopwide]'); if (d) d.hidden = !open; if (t) t.setAttribute('aria-expanded', String(open));
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-loopwide]'), row = !t && !e.target.closest('a, button') && e.target.closest('.lpl');
    const card = (t || row) && (t || row).closest('[data-loop]'); if (!card) return;
    e.preventDefault(); loopOpenUp(card, !card.classList.contains('open'));
  });
  // a loop is edited as any post of its writer's: in the composer, and the list is drawn again when it is saved
  document.addEventListener('click', e => { const b = e.target.closest('[data-loopedit]'); if (!b) return; e.preventDefault(); loopWide.add(b.dataset.loopedit.toLowerCase()); composer({ edit: b.dataset.loopedit }); });
  const loopWhen = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const LOOP_KINDS = [['', () => Tx('SayAll', "All")], ['found', () => Tx('SayAddedOrChanged', "Added or changed")], ['trouble', () => Tx('SayNotDone', "Not done")], ['none', () => Tx('SayNothingNew', "Nothing new")]];
  const loopSays = v => v.state === 'none' ? (v.said ? esc(v.said) : Hx('SayNothingToAddOrChange', "Nothing to add or change")) : v.state === 'trouble' ? '<b class="lvlab">' + Hx('SayNotDone', "Not done") + '</b> ' + esc(v.said) : v.state === 'open' ? '<b class="lvlab">' + Hx('SayUnderWay', "Under way") + '</b> ' + esc(v.said) : esc(v.said);
  const loopView = v => '<li class="lv ' + esc(v.state) + '" data-lv="' + esc(v.id) + '"><span class="lvdot" title="' + esc(LOOP_KINDS.find(k => k[0] === v.state) ? LOOP_KINDS.find(k => k[0] === v.state)[1]() : Tx('SayUnderWay', "Under way")) + '"></span>'
    + '<time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
      : '<span class="lvby" title="' + esc(Tx('SayRunWhenItsTimeCame', "Run when its time came")) + '">' + pic('Loops', 'redo') + '<span>' + esc(loopsNow.app ? loopsNow.app.name : W('Loops')) + '</span></span>')
    + '<span class="lvsaid">' + loopSays(v) + '</span></li>';
  const loopViewsHTML = (l, only, list, more, count) => {
    const num = { '': count.all, found: count.found, trouble: count.trouble, none: count.none };
    return '<h3 class="lvh">' + pic('Loops', 'redo') + '<span>' + Hx('SayViews', "Views") + '</span><b>' + n(count.all) + '</b>'
        + (count.lastFound ? '<small class="dim">' + Hx('SayLastAddedOrChangedSomething2ian', "Last added or changed something {}", esc(loopWhen(count.lastFound))) + '</small>' : '') + '</h3>'
      + (count.all ? '<p class="lvf" role="group" aria-label="' + esc(Tx('SayWhichViewsToShow', "Which views to show")) + '">' + LOOP_KINDS.map(k => '<button type="button" data-lvonly="' + k[0] + '" aria-pressed="' + (k[0] === only) + '"' + (k[0] && !num[k[0]] ? ' disabled' : '') + '>' + esc(k[1]()) + '<i>' + n(num[k[0]]) + '</i></button>').join('') + '</p>' : '')
      + (list.length ? '<ul class="lvl">' + list.map(loopView).join('') + '</ul>' + (more ? '<p class="lvmore"><button type="button" class="btn small line" data-lvmore>' + Hx('SayShowEarlierViews', "Show earlier views") + '</button></p>' : '')
        : '<p class="dim lnone">' + (count.all ? Hx('SayNoViewOfThisKindYet8i1x', "No view of this kind yet.") : Hx('SayItHasNotRunYet6z5h', "It has not run yet.")) + '</p>');
  };
  // one loop's views, asked again: another kind of them, or earlier ones added below those shown
  async function loopViewsLoad(card, only, add) {
    const tag = card.dataset.loop, box = card.querySelector('[data-lviews]'), last = add ? [...box.querySelectorAll('[data-lv]')].pop() : null, asked = String(++loopsNow.asked);
    card.dataset.lvasked = asked;                              // the answer to an earlier press is dropped when a later one was made meanwhile
    if (!add) for (const b of box.querySelectorAll('[data-lvonly]')) b.setAttribute('aria-pressed', String(b.dataset.lvonly === only));
    const r = await get('/api/loops/views?loop=' + encodeURIComponent(tag) + (only ? '&only=' + only : '') + (last ? '&before=' + last.dataset.lv : '')).catch(() => null);
    if (card.dataset.lvasked !== asked) return;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    loopsNow.open[tag] = only;
    if (!add) { box.innerHTML = loopViewsHTML({ hashtag: tag }, only, r.views, r.more, r.count); return; }
    const ul = box.querySelector('.lvl'), btn = box.querySelector('.lvmore');
    if (ul) ul.insertAdjacentHTML('beforeend', r.views.map(loopView).join(''));
    if (btn && !r.more) btn.remove();
  }
  document.addEventListener('click', async e => {
    const kind = e.target.closest('[data-lvonly]'), more = e.target.closest('[data-lvmore]'), stop = e.target.closest('[data-looppause]'), go = e.target.closest('[data-loopgo]');
    if (!kind && !more && !stop && !go) return;
    e.preventDefault();
    const card = e.target.closest('[data-loop]'); if (!card) return;
    if (kind) return loopViewsLoad(card, kind.dataset.lvonly, false);
    if (more) { more.disabled = true; await loopViewsLoad(card, loopsNow.open[card.dataset.loop] || '', true); more.disabled = false; return; }
    const tag = (stop || go).dataset.looppause || (stop || go).dataset.loopgo;
    // pausing stops something that runs, so it is asked once more; setting it going again is not
    if (stop && !(await sure(Tx('SayPause982m', "Pause #{}?", tag), Tx('SayPauseIt', "Pause it"), Tx('SayItWillNotRunWhenItsTimeComesUntilYouResumeIt9xg7', "It will not run when its time comes until you resume it. Running it by hand still works, and its views stay.")))) return;
    (stop || go).disabled = true;
    const r = await post('/api/loops/pause', { hashtag: tag, pause: !!stop }).catch(() => null);
    if (!r || !r.ok) { (stop || go).disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(stop ? Tx('SayPaused', "Paused") : Tx('SayItRunsOnItsTimesAgain', "It runs on its times again")); if (route()[0] === 'loops') render();
  });
  document.addEventListener('click', async e => {
    const fresh = e.target.closest('[data-loopnew]'), run = e.target.closest('[data-looprun]'), told = e.target.closest('[data-briefnew]');
    if (told) {                                              // a new post of a kind an AI is told (instructions, a skill, a memory, a document): its line in place, the caret above it
      e.preventDefault();
      draft = BLANK(); await composer();
      const ta = $('ta'); if (!ta) return;
      ta.value = '\n@' + told.dataset.briefnew + '\n'; ta.setSelectionRange(0, 0);
      ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return;
    }
    if (fresh) {                                             // a new loop: a new post with its line in place, the caret above it
      e.preventDefault();
      draft = BLANK(); await composer();
      const ta = $('ta'); if (!ta) return;
      ta.value = '\n@' + (H('Loops') || 'Loops') + ' 0 9 * * *\n'; ta.setSelectionRange(0, 0);      // the first line is theirs to write: what the loop is for
      ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return;
    }
    if (!run) return;
    e.preventDefault(); run.disabled = true;
    const r = await post('/api/loops/run', { hashtag: run.dataset.looprun }).catch(() => null);
    run.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(r.state === 'none' ? Tx('SayItRanAndFoundNothingToAddOrChange', "It ran and found nothing to add or change") : r.state === 'trouble' ? Tx('SayNotDone8sxc', "Not done: {}", r.said) : r.state === 'open' ? Tx('SayUnderWay0cu0', "Under way: {}", r.said) : r.said || Tx('SayItRan', "It ran")); if (route()[0] === 'loops') render();
  });
  async function websiteAsk() {
    const d = dialog(W('VerifyWebsite') || Tx('SayVerifyMyWebsite', "Verify my website"), pic('VerifyWebsite', 'check'), '<div id="wsbody"><p class="dim">' + esc((word('VerifyWebsite') || {}).about || '') + '</p>'
      + fl('wsdomain', Tx('SayYourDomain', "Your domain"), '<input class="field" id="wsdomain" name="domain" placeholder="' + Hx('SayExampleCom8car', "example.com") + '" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url">')
      + '<div id="wshow"></div></div>' + dlgEnd(Tx('SayNext', "Next")), { website: '1' });
    return d;
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.dataset || f.dataset.website !== '1') return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'), how = $('wshow'), check = f.dataset.step === 'check';
    btn.disabled = true; sayIn(f, '');
    const r = await post('/api/website', { domain: f.domain.value, check }).catch(() => null);
    btn.disabled = false;
    if (!r || (!r.ok && !r.token)) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (r.website && r.website === r.domain && r.by) { $('dlg').close(); toast(Tx('SayIsVerified5qmm', "{} is verified", r.domain)); return render(); }
    f.dataset.step = 'check'; btn.textContent = Tx('SayCheckNow', "Check now"); f.domain.readOnly = true;
    how.innerHTML = '<p>' + Hx('SayDoOneOfTheseTwoOnThenPressCheckNow38dg', "Do one of these two on {}, then press Check now.", '<b>' + esc(r.domain) + '</b>') + '</p>'
      + '<p class="wsopt"><b>' + Hx('SayADNSRecord4lzq', "A DNS record") + '</b><span class="dim">' + Hx('SayAddATXTRecordToTheDomainWithThisValue3t9w', "Add a TXT record to the domain with this value:") + '</span><code class="wscode" data-copy="' + esc(r.token) + '">' + esc(r.token) + '</code></p>'
      + '<p class="wsopt"><b>' + Hx('SayOrAFile', "Or a file") + '</b><span class="dim">' + Hx('SayPutATextFileWithThatSameLineAt2lbk', "Put a text file with that same line at:") + '</span><code class="wscode" data-copy="' + esc(r.file) + '">' + esc(r.file) + '</code></p>';
    if (check) sayIn(f, r.error || Tx('SayNotFoundYet', "Not found yet"));
  });
  document.addEventListener('click', e => { const c = e.target.closest('.wscode[data-copy]'); if (c) copyText(c.dataset.copy); });
  // Copy a handle with its @, or a hashtag with its #, to the clipboard (Shervin, 8 December)
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {                                              // an older browser, or a page without clipboard access: the old way
      const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; } t.remove();
      if (!ok) return toast(Tx('SayCopyingIsBlockedHereSelectItInstead5bxm', "Copying is blocked here. Select it instead: {}", text));
    }
    toast(Tx('SayCopied9txl', "Copied {}", text));
  }
  async function act(does, c) {
    if (does === 'copyHandle') return copyText('@' + String(c.user).replace(/^@/, ''));
    if (does === 'copyHashtag') return copyText('#' + String(c.post).replace(/^#/, ''));
    if (does === 'verifyWebsite') return websiteAsk();
    if (does === 'passkeys') return passkeysOpen();
    if (does === 'inviteLink') return copyText(location.origin + urlOf('login') + '?invite=' + encodeURIComponent(ME.handle));
    if (does === 'downloadData') {
      const d = dialog(W('DownloadMyData') || Tx('SayDownloadMyData', "Download my data"), pic('DownloadMyData', 'chevron-down'), '<p class="dim">' + esc((word('DownloadMyData') || {}).about || '') + '</p>'
        + '<div class="dlrow"><a class="btn" href="/api/export.json" download>' + Hx('SayEverythingAsJSON8pl7', "Everything, as JSON") + '</a><a class="btn line" href="/api/export.md" download>' + Hx('SayMyPostsAsMarkdown7ryz', "My posts, as Markdown") + '</a></div>'
        + '<p class="dim small">' + Hx('SayPrivatePostsAreOpenedForYouInTheFileSoKeepIt2rx6', "Private posts are opened for you in the file, so keep it somewhere safe.") + '</p>' + dlgEnd(''));
      return d;
    }
    if (does === 'editPost') return composer({ edit: c.post });
    if (does === 'duplicate' && c.post) {                    // the post as it was written, in the window a new post is written in: nothing is saved until it is published
      const s = await get('/api/source/' + encodeURIComponent(c.post)).catch(() => null);
      if (!s) return toast(Tx('SayCannotBeReadHereOnlyItsAuthorCanCopyAPost7cju', "#{} cannot be read here: only its author can copy a post", c.post));
      draft = BLANK();
      return composer({ text: s.text });
    }
    if (does === 'duplicate' && c.user) {                    // the user's name with "copy" after it, its picture and its description, in the window a new user is made in
      const ed = await get('/api/manage/user/' + encodeURIComponent(c.user)).catch(() => null);
      if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", c.user));
      return newUser(null, ed.user);
    }
    if (does === 'massEditor') { sel.on = true; sel.kind = ''; sel.items.clear(); selBar(); return toast(Tx('SayPickRowsThenChooseWhatToDoWithThem3xz4', "Pick rows, then choose what to do with them")); }
    if (does === 'sortFollowers') return sortFollowers(c.user);
    if (does === 'history') return go(c.link ? urlOf('ledger') + '/' + encodeURIComponent(c.link) : c.post ? urlOf('ledger') + '?post=' + encodeURIComponent(c.post) : urlOf('ledger') + '?user=' + encodeURIComponent(c.user));
    const entry = entryOf(c.k, does);
    try {
      if (does === 'subscribe' || does === 'mute' || does === 'block') {
        if (does === 'subscribe' && c.rel && c.rel.subscribe && !(await sure(Tx('SayUnsubscribeFrom9boh', "Unsubscribe from @{}?", c.user), Tx('SayUnsubscribe', "Unsubscribe")))) return;
        const r = await post('/api/act', { verb: does, user: c.user, on: !(c.rel && c.rel[does]) });
        if (!r.ok) return toast(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
        toast(W(EXTRA_WORD[does]) + (r.on ? Tx('SayOn2fag', ": on") : Tx('SayOff27kt', ": off")));
        return render();
      }
      if (does === 'reportPost' || does === 'reportUser') return dialog(W(EXTRA_WORD[does]), coverIcon('', LACKS[does]),
        '<p class="say">' + Hx('SayThisGoesToTheModeratorsOfAsAPostOfYoursThatO3xey', "This goes to the moderators of {}, as a post of yours that only they and you can open.", esc(SITE.name)) + '</p>'
        + fl('rr', Tx('SayWhatIsWrongWith0umy', "What is wrong with {}", (c.post ? '#' + c.post : '@' + c.user)), '<textarea class="field" id="rr" name="reason" rows="3" maxlength="500" autofocus></textarea>')
        + dlgEnd(W(EXTRA_WORD[does]), true), { save: 'report', post: c.post && does === 'reportPost' ? c.post : '', user: does === 'reportUser' ? c.user : '' });
      if (does === 'treeMap') return treeMap(entry, c.post);
      if (does === 'editUser') {
        const ed = await get('/api/manage/user/' + encodeURIComponent(c.user) + (c.link && (c.between || c.on) ? '?link=' + encodeURIComponent(c.link) : ''));
        if (!ed) return toast(Tx('SayNoLongerExists75oh', "@{} no longer exists", c.user));
        const u = ed.user, l = ed.link, types = l && l.types ? (l.types.some(t => t.id === l.type) ? l.types : [{ id: l.type, name: Tx('SayType3jks', "Type {}", l.type), mark: '' }, ...l.types]) : [];
        const win = dialog(entry.name, coverIcon(entry.cover, LACKS.editUser),
          fl('eh', W('userhandle'), '<input class="field" id="eh" name="handle" data-handle data-was="' + esc(u.handle) + '" value="' + esc(u.handle) + '" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hsay" role="status" aria-live="polite"></span>',
            Tx('SayLettersAndDigitsPostsKeepPointingHereWhenItC98zm', "Letters and digits. Posts keep pointing here when it changes."))
          + fl('en', W('username'), '<input class="field" id="en" name="name" value="' + esc(u.name) + '" maxlength="' + (LEDGER.nameMax || 233) + '" autocomplete="off">')
          + coverField('ec', u, u.pictures)
          + fl('eb', W('UserBio'), '<textarea class="field" id="eb" name="bio" rows="4" maxlength="5000">' + esc(u.bio) + '</textarea>')
          + (l && l.post ? '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('chainusertype')) + '</span><b>' + esc(l.typeName || String(l.type)) + '</b><span>#' + esc(l.post) + '</span><b>@' + esc(u.handle) + '</b></div>'
            + fl('lv', W('chainvalue'), l.kept ? '<input class="field" id="lv" value="' + esc(Tx('SayPrivate', "Private")) + '" disabled>' : '<input class="field" id="lv" name="lvalue" maxlength="4000" autocomplete="off" value="' + esc(l.value) + '">',
              l.kept ? Tx('SayTheWordsOfALimitedPostAndSoTheValuesOfItsLin1r1i', "The words of a limited post, and so the values of its links, are read by its own readers alone.") : Tx('SayWhatSaysAfterOnTheLineThatReferencesItSaving8qtm', "What #{} says after @{} on the line that references it. Saving writes it into that post.", esc(l.post), esc(u.handle))) + '</fieldset>'
          : !l ? '' : '<fieldset class="lk"><div class="lkhead"><span>' + esc(W('chainuserinput')) + '</span><b>@' + esc(l.above.handle) + '</b><span>' + esc(W('chainuseroutput')) + '</span><b>@' + esc(l.below.handle) + '</b></div>'
            + fl('lt', W('chainusertype'), '<select class="field" id="lt" name="ltype"' + (l.fixed ? ' disabled' : '') + '>' + types.map(t => '<option value="' + t.id + '"' + (t.id === l.type ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>')
            + fl('lv', W('chainvalue'), l.kept ? '<input class="field" id="lv" value="' + (l.hidden ? esc(Tx('SayPrivate', "Private")) : '') + '" disabled>' : '<textarea class="field" id="lv" name="lvalue" rows="2" maxlength="4000">' + esc(l.value) + '</textarea>',
              l.hidden ? Tx('SayAPrivateValueItIsNotShownOrChangedHere0adi', "A private value: it is not shown or changed here.") : l.kept ? Tx('SayKeptInTheServersSettingsNotOnTheLedger5q4s', "Kept in the server's settings, not on the ledger.") : '')
            + fl('ln', W('chainkey'), '<input class="field" id="ln" name="lnum" inputmode="numeric" value="' + esc(l.num) + '"' + (l.fixed ? ' disabled' : '') + '>', l.fixed ? '' : Tx('SayAWholeNumberAListIsKeptInItsOrder4wyd', "A whole number. A list is kept in its order.")) + '</fieldset>')
          + dpHtml(ed.profile, c.open)
          + dlgEnd(W('ApplyChanges'), false, pic('ApplyChanges', 'check')),
          { save: 'user', id: u.id, link: l ? l.id : '', was: u.handle });
        { const at = c.open ? win.querySelector('[data-dpwant]') : null; if (at) setTimeout(() => at.scrollIntoView({ block: 'start' }), 60); }      // opened for one profile (AI Usage opens the AI Harness): it is brought into view
        win.querySelectorAll('.dp[open] .dpta, .dps > .dpf .dpta').forEach(dpGrow);      // the boxes of words already open take the height of what they hold
        return win;
      }
      if (does === 'unlink') return dialog(entry.name, coverIcon(entry.cover, LACKS.unlink),
        '<p class="say">' + Hx('SayThisVoidsTheLinkWhatItJoinedStaysAndTheLedge6bqt', "This voids the link{}. What it joined stays, and the ledger keeps the record.", (c.user ? ' ' + Hx('SayWith1333', "with {}", '<b>@' + esc(c.user) + '</b>') : c.post ? ' ' + Hx('SayWith1333', "with {}", '<b>#' + esc(c.post) + '</b>') : '')) + '</p>' + dlgEnd(entry.name, true),
        { save: 'unlink', id: c.link });
      const user = does === 'removeUser', r = await get('/api/manage/removal?' + (user ? 'user=' + encodeURIComponent(c.user) : 'post=' + encodeURIComponent(c.post)));
      if (!r) return toast(Tx('SayIsAlreadyGone81f1', "{} is already gone", (user ? '@' + c.user : '#' + c.post)));
      if (!r.may) return dialog(entry.name, coverIcon(entry.cover, LACKS[does]), '<p class="say">' + esc(r.why) + '.</p>' + dlgEnd(''), {});
      return dialog(entry.name, coverIcon(entry.cover, LACKS[does]),
        '<p class="say">' + Hx('SayThisRemovesTheSiteStopsShowingItTheLedgerKee5j9q', "This removes {}. The site stops showing it. The ledger keeps the record, so nothing here can be taken back with a press.", '<b>' + esc(r.name) + '</b>' + (r.links ? ' ' + Hx('SayAndVoidsTheItHas58m3', "and voids the {} it has", '' + n(r.links) + (r.links === 1 ? ' ' + Hx('SayLink38k7', "link") : ' ' + Hx('SayLinks2zy6', "links"))) + (user ? Hx('SayItsPlaceAboveAndUnderOtherUsersAndWhatTiesIt1thw', ": its place above and under other users, and what ties it to posts") : Hx('SayWhatLeadsToItWhatItLeadsToAndItsViews8v4n', ": what leads to it, what it leads to, and its views")) : '')) + '</p>'
        + (r.typed ? fl('rc', Tx('SayTypeToGoOn7ja6', "Type {} to go on", r.name), '<input class="field" id="rc" name="confirm" autocomplete="off" autocapitalize="off" spellcheck="false">') : '')
        + dlgEnd(entry.name, true), { save: user ? 'removeUser' : 'removePost', id: r.id, name: r.name });
    } catch (e) { toast(e.message); }
  }
  // The whole tree of a post in one view: every post it leads to, nested as the author ordered them. A post reached from two
  // places sits under the first and is named again where it is reached once more. A press on a post opens it.
  async function treeMap(entry, tag) {
    const d = dialog(entry.name, coverIcon(entry.cover, LACKS.treeMap), '<p class="say dim">' + Hx('SayReadingTheTree0b5u', "Reading the tree…") + '</p>' + dlgEnd(''), {});
    d.classList.add('wide');
    const t = await get('/api/tree/' + encodeURIComponent(tag));
    if (!d.open) return;
    if (!t) { d.querySelector('.say').textContent = Tx('SayNoLongerExists83fo', "#{} no longer exists.", tag); return; }
    const kids = new Map(), deepest = Math.max(0, ...t.posts.map(p => p.depth));
    for (const p of t.posts) { const k = p.parent || ''; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); }
    const node = p => {
      const under = kids.get(p.hashtag) || [], again = (p.next || []).filter(h => !under.some(u => u.hashtag === h));
      const ch = p.choose, st = p.steps, cs = p.choices;
      const row = '<span class="tn' + (ch ? ' choose' : '') + '"><a href="/' + esc(p.hashtag) + '" data-tree-go>' + (p.closed ? icon('lock') + ' ' : '') + esc(p.title || '#' + p.hashtag) + '</a>'
        + (ch ? '<span class="tchoose" title="' + esc(ch.kind === 'multi' ? Tx('SayTheReaderTakesAnyOrAllOfWhatFollows', "The reader takes any or all of what follows") : Tx('SayTheReaderTakesOneOfWhatFollows', "The reader takes one of what follows")) + '">' + coverIcon(ch.cover, 'code-branch') + ' ' + esc(ch.name || ch.handle) + '</span>' : '')
        + '<span class="dim">#' + esc(p.hashtag) + (p.limited && !p.closed ? ' ' + Hx('SayLimited02lo', "· Limited") : '')
        + (under.length && st ? ' · ' + span(st[0], st[1]) + (st[1] === 1 ? ' ' + Hx('SayIdea6ole', "idea") : ' ' + Hx('SayIdeas3rh0', "ideas")) + (cs && cs[1] ? ', ' + span(cs[0], cs[1]) + (cs[1] === 1 ? ' ' + Hx('SayChoice4ead', "choice") : ' ' + Hx('SayChoices7624', "choices")) : '') : '') + '</span></span>';
      const rest = again.map(h => '<li class="again"><a href="/' + esc(h) + '" data-tree-go>' + icon('redo') + ' #' + esc(h) + '</a><span class="dim"> ' + Hx('SayAlsoReachedFromHere26lg', "also reached from here") + '</span></li>').join('');
      return '<li>' + (under.length || rest ? '<details open><summary>' + row + '</summary><ul>' + under.map(node).join('') + rest + '</ul></details>' : '<span class="leaf">' + row + '</span>') + '</li>';
    };
    const root = (kids.get('') || [])[0];
    d.querySelector('form').innerHTML = '<h2>' + coverIcon(entry.cover, LACKS.treeMap) + '<span>' + esc(entry.name) + '</span></h2>'
      + '<p class="say">' + Hx('SayDeepStartingAt28xb', "{}, {} deep, starting at {}.", '' + n(t.count) + (t.count === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")), '' + (deepest + 1) + (deepest ? ' ' + Hx('SayLevels8jb1', "levels") : ' ' + Hx('SayLevel5bp8', "level")), '<b>#' + esc(t.root) + '</b>')
      + (t.steps ? ' ' + Hx('SayAReaderGoesThrough8ah2', "A reader goes through {}.", '' + (t.steps[0] === t.steps[1] ? n(t.steps[0]) : Hx('SayAtLeastAndAtMost8von', "at least {} and at most {}", (n(t.steps[0])), (n(t.steps[1])))) + (t.steps[1] === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) + (t.choices && t.choices[1] ? ' ' + Hx('SayAndMakesAtThePostsMarkedWithWhatTheyChooseBy2pob', "and makes {}, at the posts marked with what they choose by", '' + (t.choices[0] === t.choices[1] ? n(t.choices[0]) : Hx('SayTo22du', "{} to {}", (n(t.choices[0])), (n(t.choices[1])))) + (t.choices[1] === 1 ? ' ' + Hx('SayChoice4ead', "choice") : ' ' + Hx('SayChoices7624', "choices"))) : '')) : '') + (t.more ? ' ' + Hx('SayOnlyTheFirstAreShown13ki', "Only the first {} are shown.", n(t.count)) : '') + '</p>'
      + '<p class="treebtns"><button type="button" class="btn line small" data-tree-all="1">' + Hx('SayOpenAll', "Open all") + '</button><button type="button" class="btn line small" data-tree-all="0">' + Hx('SayCloseAll', "Close all") + '</button></p>'
      + '<ul class="tree" role="tree">' + (root ? node(root) : '') + '</ul>' + dlgEnd('');
  }
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-tree-all]'), to = e.target.closest('[data-tree-go]');
    if (all) { e.preventDefault(); document.querySelectorAll('#dlg .tree details').forEach(x => { x.open = all.dataset.treeAll === '1'; }); }
    if (to) { e.preventDefault(); e.stopPropagation(); const d = $('dlg'); if (d) d.close(); go(to.getAttribute('href')); }
  }, true);
  /* ---------- an app that works on a post or a user asks for it first ----------
     The ledger says what each app takes (@AppInputs): a user, a post, both, or either. Opening such an app from the shelf
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.post ? ain.got.post.hashtag : '', u = ain.got.user ? ain.got.user.handle : '';
    const to = String(x.open).replace('{post}', encodeURIComponent(p)).replace('{user}', encodeURIComponent(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return treeMap({ name: x.name, cover: x.cover }, p);
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    go(to);
  }
  function appAsk(x) {
    ain = { turn: 0, got: {} };
    const either = x.inputs === 'post|user', kinds = either ? ['any'] : [...new Set(x.inputs.split(' '))];
    const label = k => k === 'any' ? Tx('SayAPostOrAUser', "A post or a user") : k === 'post' ? Tx('SayAPost', "A post") : Tx('SayAUser', "A user"), hint = k => k === 'any' ? Tx('SayTypeATitleAHashtagANameOrAnHandle87j5', "Type a title, a #hashtag, a name or an @handle") : k === 'post' ? Tx('SayTypeItsTitleOrItsHashtag7pxs', "Type its title or its #hashtag") : Tx('SayTypeANameOrAnHandle5p3b', "Type a name or an @handle");
    const d = dialog(x.name, coverIcon(x.cover, 'cube'), '<p class="say">' + esc(x.about || '') + '</p>'
      + kinds.map(k => '<div class="ainf" data-aink="' + k + '">' + fl('ain_' + k, label(k), '<input class="field" id="ain_' + k + '" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(hint(k)) + '" data-ainq="' + k + '">')
        + '<div class="ainres" role="listbox" aria-label="' + esc(label(k)) + '"></div></div>').join('')
      + (x.ai ? '<p class="hint">' + Hx('SayYourQuestionOpensAsAReplyToThatPostWithRefer9hoa', "Your question opens as a reply to that post, with @{} referenced.", esc(x.handle)) + ' <a class="u" href="/@' + esc(x.handle) + '" data-ainprofile>' + Hx('SayConnectOrManage17gi', "Connect or manage @{}", esc(x.handle)) + '</a></p>' : '')
      + dlgEnd(Tx('SayOpen3uj6', "Open {}", x.name)), { appin: x.handle });
    d.querySelector('button[type=submit]').disabled = true;
  }
  const ainRow = (kind, x) => kind === 'user' ? '<button type="button" role="option" data-ainpick="user" data-v="' + esc(x.handle) + '" data-n="' + esc(x.name || x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name || x.handle) + '</b><small>@' + esc(x.handle) + '</small></span></button>'
    : '<button type="button" role="option" data-ainpick="post" data-v="' + esc(x.hashtag) + '" data-n="' + esc(x.title || '#' + x.hashtag) + '"><span class="av sq">#</span><span><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>#' + esc(x.hashtag) + '</small></span></button>';
  document.addEventListener('input', async e => {
    const box = e.target.closest('[data-ainq]'); if (!box) return;
    const wrap = box.closest('.ainf'), res = wrap.querySelector('.ainres'), k = box.dataset.ainq, text = box.value.trim(), mine = ++ain.turn;
    delete ain.got[k === 'any' ? (ain.got.post ? 'post' : 'user') : k]; wrap.classList.remove('has'); ainReady();
    if (text.replace(/^[@#]/, '').length < 2) { res.innerHTML = ''; return; }
    let r = null; try { r = await get('/api/search?q=' + encodeURIComponent(text)); } catch (err) { /* nothing found */ }
    if (mine !== ain.turn || !res.isConnected) return;
    const users = k === 'post' ? [] : ((r && r.users) || []).slice(0, 5), posts = k === 'user' ? [] : ((r && r.posts) || []).slice(0, 5);
    res.innerHTML = users.map(u => ainRow('user', u)).join('') + posts.map(p => ainRow('post', p)).join('') || '<p class="dim">' + Hx('SayNothingByThatName5h6z', "Nothing by that name.") + '</p>';
  });
  function ainReady() {
    const f = document.querySelector('#dlg form[data-appin]'); if (!f) return;
    const x = appShelf.get(f.dataset.appin.toLowerCase()), need = x.inputs === 'post|user' ? [] : [...new Set(x.inputs.split(' '))];
    f.querySelector('button[type=submit]').disabled = x.inputs === 'post|user' ? !(ain.got.post || ain.got.user) : !need.every(k => ain.got[k]);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-appin]'), pick = e.target.closest('[data-ainpick]');
    if (t && t.matches('.app')) { const x = appShelf.get(t.dataset.appin.toLowerCase()); if (x) { e.preventDefault(); e.stopPropagation(); appAsk(x); } return; }
    if (e.target.closest('[data-ainprofile]')) { const d = $('dlg'); if (d) d.close(); return; }
    if (!pick) return;
    e.preventDefault();
    const wrap = pick.closest('.ainf'), box = wrap.querySelector('[data-ainq]'), kind = pick.dataset.ainpick;
    if (wrap.dataset.aink === 'any') { delete ain.got.post; delete ain.got.user; }
    ain.got[kind] = kind === 'post' ? { hashtag: pick.dataset.v } : { handle: pick.dataset.v };
    box.value = (kind === 'post' ? '#' : '@') + pick.dataset.v; wrap.classList.add('has');
    wrap.querySelector('.ainres').innerHTML = '<p class="ainok">' + icon('check') + ' ' + esc(pick.dataset.n) + '</p>';
    ainReady();
    const next = [...document.querySelectorAll('#dlg .ainf:not(.has) [data-ainq]')][0]; (next || document.querySelector('#dlg button[type=submit]')).focus();
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('#dlg form[data-appin]')) return;
    e.preventDefault();
    const x = appShelf.get(f.dataset.appin.toLowerCase()); if (x && !f.querySelector('button[type=submit]').disabled) appEnter(x);
  });

  /* ---------- a user's cover: typed, picked or sent ----------
     The picture of a user is one line: an emoji, icon classes ("far fa-unicorn"), the address of an image, or a reference to
     a user that stands for a photo. The field shows what the line draws as it is typed, and three buttons fill it in: an
     emoji from the full set, a sample icon to learn the form from, and a photo, which is sent, becomes a user of its own
     (or is found, if the ledger has that file already) and is referenced here as @thatUser. */
  const cvUrls = new Map();                                  // "@handle" → the picture it stands for, as far as this page has learned
  const coverField = (id, u, pictures) => fl(id, W('usercover'), '<span class="coverin"><span class="cvp" id="' + id + '_p">' + avatar(u) + '</span><input class="field" id="' + id + '" name="cover" data-cover value="' + esc(u.coverRef || u.cover || '') + '" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayAnEmojiAnIconAPhoto9zwx', "An emoji, an icon, a photo") + '"></span>')
    + '<div class="cvset" data-for="' + id + '"><div class="cvtools"><button type="button" class="btn line small" data-cv="emoji" aria-expanded="false">' + Hx('SayEmoji6te8', "😀 Emoji") + '</button><button type="button" class="btn line small" data-cv="icon">' + Hx('SayIcon1b4t', "🦄 Icon") + '</button>'
    + (ME && SITE.uploads ? '<button type="button" class="btn line small" data-cv="upload">' + pic('FileUpload', 'image') + ' ' + esc(W('FileUpload')) + '</button><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden data-cvfile>' : '') + '</div>'
    + '<p class="cvsay" role="status" aria-live="polite">' + (pictures ? Hx('SayOrTypeOneAnEmojiIconClassesAndTheHandleOfAPh8buu', "Or type one: an emoji, icon classes, @ and the handle of a photo, or the https address of an image.") : Hx('SayOrTypeOneAnEmojiIconClassesOrAndTheHandleOfA1bhg', "Or type one: an emoji, icon classes, or @ and the handle of a photo.")) + '</p><div class="cvemo" hidden></div></div>';
  async function coverShow(input) {                          // draw what the line stands for, beside it
    const box = $(input.id + '_p'); if (!box) return;
    const v = input.value.trim(), name = ((input.form && input.form.elements.name) || {}).value || '?', low = v.toLowerCase();
    if (/^@[A-Za-z0-9]{1,55}$/.test(v)) {
      if (!cvUrls.has(low)) { let r = null; try { r = await get('/api/glance?user=' + encodeURIComponent(v.slice(1))); } catch (e) { /* drawn as unknown */ } cvUrls.set(low, r && /^https:\/\//.test(r.cover || '') ? r.cover : ''); if (input.value.trim().toLowerCase() !== low) return; }
      box.innerHTML = avatar({ cover: cvUrls.get(low), name }); return;
    }
    box.innerHTML = avatar({ cover: v, name });
  }
  function coverSet(input, value, say) { if (!/^Suggested from the name/.test(say || '')) { delete input.dataset.auto; input.dataset.mine = '1'; } input.value = value; coverShow(input); const set = document.querySelector('.cvset[data-for="' + input.id + '"]'); if (set && say) set.querySelector('.cvsay').innerHTML = say; }
  function cvEmoList(box, query) {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean), hits = [];
    for (const g of EMO.data) for (const e of g.e) { if (!words.length || words.every(w => (e[1] + ' ' + e[2]).includes(w))) hits.push(e); if (hits.length >= 240) break; }
    box.querySelector('.cvgrid').innerHTML = hits.length ? hits.map(emoBtn).join('') : '<p class="dim">' + Hx('SayNoEmojiIsCalledThat066a', "No emoji is called that.") + '</p>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-cv]'), set = e.target.closest('.cvset'); if (!set) return;
    const input = $(set.dataset.for), emo = set.querySelector('.cvemo'), say = t => { set.querySelector('.cvsay').innerHTML = t; };
    const pick = e.target.closest('.cvemo [data-e]');
    if (pick) { e.preventDefault(); emo.hidden = true; set.querySelector('[data-cv=emoji]').setAttribute('aria-expanded', 'false'); coverSet(input, pick.dataset.e, Tx('SayAnEmojiIsThePictureAsItIs8ncx', "An emoji is the picture as it is.")); return input.focus(); }
    if (!b) return;
    e.preventDefault();
    if (b.dataset.cv === 'emoji') {
      if (!emo.hidden) { emo.hidden = true; return b.setAttribute('aria-expanded', 'false'); }
      emo.hidden = false; b.setAttribute('aria-expanded', 'true');
      if (!EMO.data) { emo.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { EMO.data = await (await fetch('/emoji.json')).json(); } catch (err) { emo.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
      emo.innerHTML = '<input class="field" type="search" data-cvq placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off"><div class="emogrid cvgrid"></div>';
      cvEmoList(emo, ''); emo.querySelector('[data-cvq]').focus();
    } else if (b.dataset.cv === 'icon') {
      coverSet(input, 'far fa-unicorn', Mx('SayAFontAwesomeIconIsWrittenAsAStyleAndANameFar9l21', "A Font Awesome icon is written as a style and a name: <code>far</code> (regular; also <code>fas</code> solid, <code>fal</code> light, <code>fad</code> duotone), then <code>fa-</code> and the icon. Change <code>unicorn</code> to any name from {}fontawesome.com{}.", '<a href="https://fontawesome.com/search" target="_blank" rel="noopener">', '</a>') + (kit ? '' : ' ' + Hx('SayTheIconSetHasNotLoadedHereSoThePreviewShowsA5ayr', "The icon set has not loaded here, so the preview shows a letter.")));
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
    coverSet(input, '@' + r.handle, Tx('SayAndTheCoverReferencesIt1hoy', "{}, and the cover references it.", (r.created ? Hx('SayThePhotoIsNowTheUser08ol', "The photo is now the user {}", '<b>@' + esc(r.handle) + '</b>') : Hx('SayTheLedgerHadThisPhotoAlreadyAs6k9f', "The ledger had this photo already, as {}", '<b>@' + esc(r.handle) + '</b>'))));
  });
  document.addEventListener('input', e => {
    if (e.target.matches('[data-cvq]')) return cvEmoList(e.target.closest('.cvemo'), e.target.value);
    if (e.target.matches('[data-cover]')) coverShow(e.target);
    if (e.target.name === 'name' && e.target.form) { const c = e.target.form.querySelector('[data-cover]'); if (c) coverShow(c); }
  });
  /* A new user, a new workspace, a new member: the name is typed first. Moving on from it, the handle is made from it (one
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
  const STOP = new Set(['the', 'and', 'for', 'with', 'our', 'your', 'my', 'of', 'a', 'an', 'to', 'in', 'on', 'at', 'by', 'team', 'inc', 'ltd', 'llc', 'co', 'club']);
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
      if (pic && nameBox.value.trim() === name) { cover.dataset.auto = '1'; coverSet(cover, pic, Tx('SaySuggestedFromTheNameChooseAnotherIfYouLike7ve4', "Suggested from the name: {}. Choose another if you like.", (pic.startsWith('far ') ? Hx('SayTheIcon10dx', "the icon {}", '<code>' + esc(pic) + '</code>') : 'the emoji ' + esc(pic)))); }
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
      let r = null; try { r = await get('/api/names?kind=users&q=' + encodeURIComponent(v)); } catch (err) { return; }
      if (mine !== hTurn || !r) return;
      out.className = 'hsay ' + (!r.valid ? 'no' : r.users.taken ? 'no' : 'yes');
      out.textContent = !r.valid ? r.why : r.users.taken ? Tx('SayIsTaken0p99', "@{} is taken", r.users.taken.handle) + (r.users.taken.name ? Tx('SayBy8cx2', ", by {}", r.users.taken.name) : '') : Tx('SayIsAvailable4inf', "@{} is available", r.name);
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
      if (kind === 'newworkspace') {
        const r = await post('/api/tasks/workspace', { name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio') });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close(); toast(Tx('SayNew7rbo', "New {}", (W('workspace').toLowerCase())), '/@' + r.handle, '@' + r.handle); return go(urlOf('tasks') + '?ws=' + encodeURIComponent(r.handle));
      }
      if (kind === 'newuser') {
        const r = await post('/api/manage/user', { name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), bio: d.get('bio'), under: form.dataset.of ? { of: form.dataset.of, side: form.dataset.side } : null });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close(); render(); toast(W('NewSource'), '/@' + r.handle, '@' + r.handle); return;
      }
      if (kind === 'bulk') { const r = await bulkSend(form, d); if (!r.ok) { btn.disabled = false; sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); } return; }
      if (kind === 'report') {
        const r = await post('/api/report', { post: form.dataset.post, user: form.dataset.user, reason: d.get('reason') });
        if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
        $('dlg').close();
        return toast(Tx('SayReportedToTheModerators23f5', "Reported {} to the moderators", r.reported));
      }
      const body = kind === 'user' ? { handle: d.get('handle'), name: d.get('name'), cover: d.get('cover'), bio: d.get('bio'),
          ...(form.dataset.link ? { link: { id: form.dataset.link, type: d.get('ltype'), value: d.get('lvalue'), num: d.get('lnum') } } : {}) }
        : { confirm: d.get('confirm') || (kind === 'removeUser' || kind === 'removePost' ? 'asked' : '') };      // the window that asked is the confirmation; a large removal also has the name typed
      const changed = kind === 'user' ? dpRead(form) : null;
      if (changed) body.profile = changed;
      let r = await post(kind === 'user' ? '/api/manage/user/' + form.dataset.id : kind === 'unlink' ? '/api/manage/link/' + form.dataset.id + '/remove'
        : '/api/manage/' + (kind === 'removeUser' ? 'user/' : 'post/') + form.dataset.id + '/remove', body);
      if (!r.ok && r.ask && changed) {                           // answers were given up: named, and asked once more before they are taken off the ledger
        if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
        r = await post('/api/manage/user/' + form.dataset.id, { ...body, profile: { ...changed, sure: true } });
      }
      if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      $('dlg').close();
      const [name, arg] = route();
      if (kind === 'user') {
        toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
        if (ME && ME.id === r.id) { const me = await ask('/api/me'); if (me) ME = me.user || null; chrome(name); }
        if (name === 'user' && String(arg).toLowerCase() === String(form.dataset.was).toLowerCase() && r.handle !== form.dataset.was) history.replaceState(null, '', '/@' + r.handle + location.search);
        return render();
      }
      toast(kind === 'unlink' ? W('Updated') : Tx('SayWasRemoved6f33', "{} was removed", r.name));
      // the page of what was just removed has nothing left to show: go back to where the reader came from, or home
      if ((kind === 'removeUser' && name === 'user' && '@' + String(arg).toLowerCase() === String(r.name).toLowerCase()) || (kind === 'removePost' && name === 'post' && '#' + String(arg).toLowerCase() === String(r.name).toLowerCase())) return go(views.backHref || '/');
      render();
    } catch (err) { btn.disabled = false; sayIn(form, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

  /* ---------- a user's dynamic profile, in the editor ----------
     What the ledger asks of a user beyond its handle, name, picture and description (profiles.js on the server). The
     users it is placed under that the ledger lists as dynamic users (@AtlasCamp, @ActiveUsers...) give it their profiles;
     each profile is a part that opens, under its own name and picture, holding its fields under theirs. A field is
     answered as its data type says: typed in, or chosen among the users the ledger places under it. Every name and
     picture here is a user's own, read from the ledger. Only the fields someone changed are sent when the editor is saved. */
  const dpDate = (f, v) => f.input === 'date' ? (!v || /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'date' : 'text') : f.input === 'datetime-local' ? (!v || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? 'datetime-local' : 'text')
    : f.input === 'time' ? (!v || /^\d{2}:\d{2}/.test(v) ? 'time' : 'text') : f.input === 'month' ? (!v || /^\d{4}-\d{2}$/.test(v) ? 'month' : 'text') : f.input;      // a value kept in another shape is shown as it is, not as an empty date
  const dpBox = (f, v) => { const at = ' data-dpv data-link="' + esc(v.link || '') + '" data-was="' + esc(v.value) + '" placeholder="' + esc(f.hint || f.type.name) + '" aria-label="' + esc(f.name) + '" maxlength="4000" autocomplete="off"' + (f.locked || v.fixed ? ' disabled' : '');
    return f.input === 'text' ? '<textarea class="field dpta" rows="1"' + at + '>' + esc(v.value) + '</textarea>'      // words: one line that grows as more is written
      : '<input class="field" type="' + dpDate(f, v.value) + '"' + at + ' value="' + esc(v.value) + '"' + (f.input === 'number' ? ' step="any" inputmode="decimal"' : '') + '>'; };
  const dpField = f => {
    const mark = (f.required ? '<span class="dpm" title="' + esc(W('Required')) + '" aria-label="' + esc(W('Required')) + '">' + pic('Required', 'check') + '</span>' : '') + (f.locked ? '<span class="dpm">' + icon('lock') + '</span>' : '');
    const head = '<div class="dph"><span class="dpn" data-glance="@' + esc(f.handle) + '">' + coverIcon(f.cover) + '<b>' + esc(f.name) + '</b></span>' + mark + '</div>' + (f.about ? '<small>' + esc(f.about) + '</small>' : '');
    const body = f.kind === 'choice' ? '<div class="dpo' + (f.options.length > 12 ? ' many' : '') + '" role="' + (f.multi ? 'group' : 'radiogroup') + '" aria-label="' + esc(f.name) + '">'
        + f.options.map(o => '<label' + (o.about ? ' title="' + esc(o.about) + '"' : '') + '><input type="' + (f.multi ? 'checkbox' : 'radio') + '" name="dp' + f.id + '" value="' + o.id + '"' + (LOOKS[String(o.handle || '').toLowerCase()] !== undefined ? ' data-look="' + LOOKS[String(o.handle).toLowerCase()] + '"' : '') + (o.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(o.cover) + esc(o.name) + '</span></label>').join('') + '</div>'
      : f.kind === 'flag' ? '<label class="dpo one"><input type="checkbox" data-dpflag' + (f.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(f.cover) + esc(f.name) + '</span></label>'
      : (f.values.length ? f.values : [{ link: '', value: '' }]).map(v => dpBox(f, v)).join('');
    return '<div class="dpf" data-dpf="' + f.id + '" data-dph="' + esc(f.handle) + '" data-kind="' + f.kind + '"' + (f.multi ? ' data-multi' : '') + (f.required ? ' data-required' : '') + '>' + (f.kind === 'flag' ? '' : head) + body + '</div>';
  };
  const dpDone = f => f.kind === 'choice' ? f.options.some(o => o.on) : !!f.on;
  const dpHtml = (p, want) => !p || !p.profiles.length ? '' : '<div class="dps">' + p.profiles.map(x => x.universal ? x.fields.map(dpField).join('')
    // open: a profile pinned to the site being visited, and every profile of what a connection keeps (a listing, a booking, a person), whose profile is what it is (Shervin, 10 December)
    : '<details class="dp"' + (x.here || p.kept || (want && String(x.handle).toLowerCase() === String(want).toLowerCase()) ? ' open' : '') + (want && String(x.handle).toLowerCase() === String(want).toLowerCase() ? ' data-dpwant' : '') + '><summary><span class="dpt" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover) + '<b>' + esc(x.name) + '</b></span>'
      + '<span class="dpv">' + x.via.map(v => '<span title="' + esc(v.name) + '">@' + esc(v.handle) + '</span>').join('') + '</span><i>' + x.fields.filter(dpDone).length + '/' + x.fields.length + '</i></summary>'
      + (x.about ? '<p class="dim">' + esc(x.about) + '</p>' : '') + x.fields.map(dpField).join('') + '</details>').join('') + '</div>';
  // what was changed in the profile's fields, as the server takes it: nothing when nothing was
  function dpRead(form) {
    const fields = {};
    for (const el of form.querySelectorAll('[data-dpf]')) {
      const kind = el.dataset.kind;
      if (kind === 'choice') { const all = [...el.querySelectorAll('input')]; if (all.some(i => !i.disabled && i.checked !== i.hasAttribute('data-was'))) fields[el.dataset.dpf] = { options: all.filter(i => i.checked).map(i => i.value) }; }
      else if (kind === 'flag') { const i = el.querySelector('[data-dpflag]'); if (i && !i.disabled && i.checked !== i.hasAttribute('data-was')) fields[el.dataset.dpf] = { on: i.checked }; }
      else { const boxes = [...el.querySelectorAll('[data-dpv]')].filter(i => !i.disabled); if (boxes.some(i => i.value.trim() !== i.dataset.was)) fields[el.dataset.dpf] = { values: boxes.map(i => ({ link: i.dataset.link, value: i.value })) }; }
    }
    return Object.keys(fields).length ? { fields } : null;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-editme]'); if (b) { e.preventDefault(); act('editUser', { k: 'user', user: b.dataset.editme, own: true }); } });      // a member's own profile: one press opens its editor
  // a choice of one that is not required can be given up: pressing the chosen one again lets it go
  document.addEventListener('click', e => {
    const r = e.target.closest && e.target.closest('.dpf:not([data-required]) .dpo input[type=radio]');
    if (!r) return;
    if (r.dataset.held === '1') { r.checked = false; r.dataset.held = ''; } else { r.closest('.dpo').querySelectorAll('input').forEach(x => { x.dataset.held = ''; }); r.dataset.held = '1'; }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpo input[type=radio][checked]').forEach(x => { if (x.checked) x.dataset.held = '1'; }); }, true);
  // a box of words is as tall as what it holds
  const dpGrow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 260) + 'px'; };
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('dpta')) dpGrow(e.target); });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpta').forEach(dpGrow); }, true);

  /* ---------- many at once: select rows, then do one thing to all of them ----------
     An administrator can turn a list into a list to pick from. Each row or card that carries a dropdown can be picked; a bar
     at the foot of the window says how many are, and offers what can be done to them all. Those are the ledger's own
     lists of mass actions (@PlayerApps for users, @IdeaApps for posts) and the removals of the dropdowns, each under
     its own name. Every one picked is changed by the same rules as one at a time; what could not be changed is named. */
  const sel = { on: false, kind: '', items: new Map() };       // items: key → { ref, link }
  const PICKABLE = '#main .row, #main article.post';
  const pickOf = el => { const b = el.querySelector(':scope > .dd [data-dd], :scope > div > .dd [data-dd]'); if (!b) return null;
    const c = JSON.parse(b.dataset.dd), kind = c.post ? 'posts' : c.user ? 'users' : ''; return kind ? { kind, key: kind + ':' + (kind === 'posts' ? c.post : c.user).toLowerCase(), ref: kind === 'posts' ? c.post : c.user, link: c.link && (c.between || c.view) ? c.link : '' } : null; };
  const bulkOf = () => { const b = (LEDGER.menus || {}).bulk || {}, items = [...sel.items.values()];
    return [...(b[sel.kind] || []), ...(items.length && items.every(x => x.link) ? (b.links || []) : [])]; };
  function selBar() {
    let bar = $('selbar');
    // the bar shows only once Mass editor is chosen in the ⋯ of a user or a post (Shervin, 8 December)
    if (!sel.on || !ME || !ME.admin) { if (bar) bar.remove(); document.body.classList.remove('selecting'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'selbar'; bar.className = 'selbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Select many'); document.body.appendChild(bar); }
    document.body.classList.toggle('selecting', sel.on);
    for (const el of document.querySelectorAll(PICKABLE)) { const p = pickOf(el); el.classList.toggle('picked', sel.on && !!p && sel.items.has(p.key)); }
    const count = sel.items.size;
    bar.innerHTML = !sel.on ? '<button type="button" class="btn line small" data-sel="on">' + icon('check') + Hx('SaySelect', "Select") + '</button>'
      : '<b aria-live="polite">' + Hx('SaySelected4dip', "{} selected", n(count)) + '</b><button type="button" class="btn line small" data-sel="all">' + Hx('SayAllOnThisPage', "All on this page") + '</button>'
        + '<select class="field" id="selact" aria-label="' + Hx('SayWhatToDoWithTheSelected', "What to do with the selected") + '"' + (count ? '' : ' disabled') + '><option value="">' + (count ? Hx('SayChooseWhatToDo075y', "Choose what to do…") : Hx('SayPickRowsFirst', "Pick rows first")) + '</option>'
        + bulkOf().map(a => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select>'
        + '<button type="button" class="btn small" data-sel="off">' + Hx('SayDone', "Done") + '</button>';
  }
  const selStop = () => { sel.on = false; sel.kind = ''; sel.items.clear(); selBar(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sel]');
    if (b) {
      e.preventDefault(); e.stopPropagation();
      if (b.dataset.sel === 'on') sel.on = true;
      else if (b.dataset.sel === 'off') return selStop();
      else for (const el of document.querySelectorAll(PICKABLE)) { const p = pickOf(el); if (p && (!sel.kind || sel.kind === p.kind)) { sel.kind = p.kind; sel.items.set(p.key, p); } }
      return selBar();
    }
    if (!sel.on || e.target.closest('#selbar, dialog, .ddmenu, .head, #nav, #tabbar, .tabs, .chips, [data-adder], .more')) return;
    const row = e.target.closest(PICKABLE), p = row && pickOf(row);
    if (!row) return;
    e.preventDefault(); e.stopPropagation();                // while picking, a press on a row picks it and goes nowhere
    if (!p) return;
    if (sel.kind && sel.kind !== p.kind) return toast(Tx('SayPickOnlyOrPressDoneAndStartAgain3bsd', "Pick {} only, or press Done and start again", sel.kind));
    if (sel.items.has(p.key)) sel.items.delete(p.key); else { if (sel.items.size >= ((LEDGER.menus || {}).many || 200)) return toast(Tx('SayThatIsTheMostForOneGo', "That is the most for one go")); sel.items.set(p.key, p); }
    if (!sel.items.size) sel.kind = ''; else sel.kind = p.kind;
    selBar();
  }, true);
  const ASK = { user: ['@handle', '@handle of the user'], text: [Tx('SayText', "Text"), Tx('SayTheTextToAdd', "The text to add")], find: [Tx('SayFind', "Find"), Tx('SayTheTextToLookFor', "The text to look for")], with: [Tx('SayReplaceWith', "Replace with"), Tx('SayWhatToPutInItsPlace', "What to put in its place")], cover: [W('usercover'), 'An emoji, an icon such as far fa-user, or the https address of an image'] };
  document.addEventListener('change', e => {
    if (e.target.id !== 'selact' || !e.target.value) return;
    const a = bulkOf().find(x => String(x.id) === e.target.value), count = sel.items.size;
    e.target.value = '';
    if (!a || !count) return;
    const removes = /^remove/.test(a.does), what = a.does === 'unlink' ? 'links' : sel.kind;
    dialog(a.name, coverIcon('', removes ? 'times' : 'check'),
      '<p class="say">' + Hx('SayOn412i', "{} on {}.", esc(a.name), '<b>' + n(count) + ' ' + (count === 1 ? what.slice(0, -1) : what) + '</b>') + (removes ? ' ' + Hx('SayEachIsRemovedByTheSameRulesAsOneAtATimeTheLe1pjf', "Each is removed by the same rules as one at a time; the ledger keeps the record, and nothing here is taken back with a press.") : a.does === 'unlink' ? ' ' + Hx('SayEachLinkIsVoidedWhatItJoinedStays0n7i', "Each link is voided; what it joined stays.") : ' ' + Hx('SayEachIsChangedByTheSameRulesAsOneAtATime6223', "Each is changed by the same rules as one at a time.")) + '</p>'
      + a.ask.map(k => fl('bk_' + k, ASK[k][0], '<input class="field" id="bk_' + k + '" name="' + k + '" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false">', esc(ASK[k][1]))).join('')
      + (removes ? fl('bk_confirm', Tx('SayTypeToGoOn7ja6', "Type {} to go on", count), '<input class="field" id="bk_confirm" name="confirm" inputmode="numeric" autocomplete="off">') : '')
      + dlgEnd(a.name, removes || a.does === 'unlink'), { save: 'bulk', action: a.id, links: a.does === 'unlink' ? '1' : '' });
  });
  async function bulkSend(form, d) {
    const items = [...sel.items.values()], links = form.dataset.links === '1';
    const r = await post('/api/manage/bulk', { on: links ? 'links' : sel.kind, ids: items.map(x => links ? x.link : x.ref), action: Number(form.dataset.action), user: d.get('user') || '', text: d.get('text') || '', find: d.get('find') || '', with: d.get('with') || '', cover: d.get('cover') || '', confirm: d.get('confirm') || '' });
    if (!r.ok) return r;
    const left = r.skipped.length + (r.more || 0);
    selStop();
    dialog(r.action, coverIcon('', 'check'), '<p class="say">' + Hx('SayChanged7zwl', "{} changed{}.", '<b>' + n(r.done) + '</b>', '' + (r.same ? Hx('SayAlreadySo50r2', ", {} already so", '<b>' + n(r.same) + '</b>') : '') + (left ? Hx('SayLeftAs8dmf', ", {} left as {}", '<b>' + n(left) + '</b>', (left === 1 ? Hx('SayItWas9ex6', "it was") : Hx('SayTheyWere4xoo', "they were"))) : '')) + '</p>'
      + (r.skipped.length ? '<ul class="left">' + r.skipped.map(x => '<li><b>' + esc(x.name) + '</b> ' + esc(x.why) + '</li>').join('') + (r.more ? '<li>' + Hx('SayAndMore9k2r', "and {} more", n(r.more)) + '</li>' : '') + '</ul>' : '') + dlgEnd(''), {});
    render();
    return r;
  }
  // Adding to the users above or under a profile (an administrator): "@handle" links a user that exists, a name makes a new one first.
  const adder = u => !u.adds || !ME || !ME.admin ? '' : '<form class="adder" data-adder data-of="' + u.adds.of + '" data-side="' + u.adds.side + '" novalidate>'
    + '<input class="field" name="who" list="addsug" placeholder="' + esc(Tx('SayHandleAName56ey', "{}: @handle   {}: a name", W('LinkSource'), W('NewSource'))) + '" aria-label="' + esc(Tx('SayOr2fex', "{}, or {}", W('LinkSource'), W('NewSource'))) + '" maxlength="233" autocomplete="off" autocapitalize="off" spellcheck="false"><datalist id="addsug"></datalist>'
    + '<select class="field" name="type" aria-label="' + esc(W('chainusertype')) + '">' + u.adds.types.map(t => '<option value="' + t.id + '"' + (t.id === 4230 ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>'
    + '<input class="field" name="value" placeholder="' + esc(W('chainvalue')) + '" aria-label="' + esc(W('chainvalue')) + '" maxlength="4000" autocomplete="off">'
    + '<button class="btn" type="submit">' + pic('SourceAdd', 'plus') + esc(W('SourceAdd')) + '</button>'
    + '<button class="btn line" type="button" data-newuser data-of="' + u.adds.of + '" data-side="' + u.adds.side + '">' + pic('NewSource', 'user') + esc(W('NewSource')) + '</button><p class="err" role="alert" hidden></p></form>';
  let addTimer = 0;
  document.addEventListener('input', e => {
    const box = e.target.closest('[data-adder] [name=who]');
    if (!box) return;
    clearTimeout(addTimer);
    const typed = box.value.trim();
    if (!/^@[A-Za-z0-9]{1,40}$/.test(typed)) return;
    addTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(typed.slice(1))), list = $('addsug'); if (got && list && box.isConnected) list.innerHTML = got.map(x => '<option value="@' + esc(x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 160);
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-adder]');
    if (!form) return;
    e.preventDefault();
    const d = new FormData(form), btn = form.querySelector('[type=submit]');
    if (btn.disabled) return;
    if (!String(d.get('who') || '').trim()) return sayIn(form, Tx('SayTypeHandleForAUserThatExistsOrANameForANewOn2g3h', "Type @handle for a user that exists, or a name for a new one"));
    btn.disabled = true; sayIn(form, '');
    try {
      const r = await post('/api/manage/link', { of: form.dataset.of, side: form.dataset.side, who: d.get('who'), type: d.get('type'), value: d.get('value') });
      if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      toast(r.created ? W('NewSource') + ': @' + r.handle : W('LinkSource') + ': @' + r.handle);
      render();
    } catch (err) { btn.disabled = false; sayIn(form, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

  // A reply is a post like any other, whose text names the post it answers with the mark of Public Reply ("+#").
  const replyBox = p => !ME ? '<p class="replyin" id="reply"><a class="at" href="' + urlOf('login') + '">' + esc(W('login')) + '</a> ' + Hx('SayToReply4fb7', "to reply.") + '</p>'
    : '<form class="reply" id="reply" data-reply="' + esc(p.hashtag) + '">' + avatar(ME) + '<textarea class="field" name="text" rows="1" maxlength="5000" placeholder="' + esc(W('PublicReply')) + '" aria-label="' + esc(W('PublicReply')) + '"></textarea>'
      + '<button class="btn small" type="submit">' + esc(W('PublicReply')) + '</button><p class="err" role="alert" hidden></p></form>';
  document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('.reply textarea')) { t.style.height = 'auto'; t.style.height = Math.min(240, t.scrollHeight + 2) + 'px'; } });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-reply]');
    if (!form) return;
    e.preventDefault();
    const text = form.text.value.trim(), btn = form.querySelector('[type=submit]'), say = t => { const p = form.querySelector('.err'); p.textContent = t; p.hidden = !t; };
    if (!text || btn.disabled) return;
    btn.disabled = true; say('');
    try {
      const mark = ((word('PublicReply') || {}).cover || '').trim();
      const r = await post('/api/posts', { text: text + '\n' + (/^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#') + form.dataset.reply });
      if (!r.ok) { btn.disabled = false; return say(r.error || Tx('SayThatDidNotGoThrough', "That did not go through")); }
      toast(W('PublicReply') + ': #' + r.hashtag);
      history.replaceState(null, '', '/' + form.dataset.reply + '?links=' + encodeURIComponent(H('Quoted')) + '#links');
      render();
    } catch (err) { btn.disabled = false; say(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

  /* ---------- the sheet of a post: its members down the side, its columns across the top ---------- */
  const sheet = { data: null, by: '', down: false, full: false };      // by: the column the rows are ordered by ('' is the order they arrived in)
  const isEmoji = c => !!c && c.length <= 16 && !/[\w<>&\s]/.test(c);
  const HOW = { all: ['went through', 'went through all of'], any: ['went through', 'went through any of'], notAll: ['did not go through', 'did not go through all of'], notAny: ['did not go through', 'went through none of'],
    allU: ['are under', 'are under all of'], anyU: ['are under', 'are under any of'], notAllU: ['are not under', 'are not under all of'], notAnyU: ['are not under', 'are under none of'] };
  const ruleOf = s => !s.rule.length ? Tx('SayMembersWhoWentThroughThisPost99ws', "Members who went through this post.")
    : Tx('SayMembersWho63f4', "Members who {}.", (s.rule.map(r => HOW[r.how][r.names.length > 1 ? 1 : 0] + ' ' + r.names.map(x => '<a class="at" href="/' + esc(x[0] === '#' ? x.slice(1) : x) + '">' + esc(x) + '</a>').join(', ')).join(', and ')));
  const cellText = c => c === undefined ? '' : c === 1 ? '✓' : c.s ? 'private' : c.u ? c.u : [c.t, ...(c.c || [])].filter(Boolean).join(' · ');
  function sheetRows(s) {
    if (!sheet.by) return s.rows;
    const col = s.columns.find(c => c.key === sheet.by), dir = sheet.down ? -1 : 1;
    const amount = c => c === undefined ? null : c === 1 ? 1 : parseFloat(String(c.t || '').replace(/[^0-9.-]+/g, '')) || 0;
    return [...s.rows].sort((a, b) => {
      if (sheet.by === 'name') return dir * a.name.localeCompare(b.name);
      const x = a.c[sheet.by], y = b.c[sheet.by];
      if ((x === undefined) !== (y === undefined)) return x === undefined ? 1 : -1;             // a member with nothing in this column goes last, either way
      if (x === undefined) return 0;
      return dir * (col && col.sum !== undefined ? amount(x) - amount(y) : cellText(x).localeCompare(cellText(y)));
    });
  }
  function sheetTable(s) {
    const arrow = key => sheet.by === key ? '<i class="ord">' + (sheet.down ? '↓' : '↑') + '</i>' : '';
    const th = c => {
      const label = c.kind === 'post' ? c.title : c.name, pic = c.kind === 'post' ? '<code>#</code>' : isEmoji(c.cover) ? esc(c.cover) : ICON_CLASS.test(c.cover || '') && kit ? '<i class="' + c.cover + '" aria-hidden="true"></i>' : '<code>@</code>';
      const total = c.sum !== undefined ? n(c.sum) : n(c.count);
      return '<th scope="col" data-sort="' + c.key + '" title="' + esc(label) + (c.kind === 'post' ? ' (#' + esc(c.hashtag) + ')' : ' (@' + esc(c.handle) + ')') + ': ' + total + (c.sum !== undefined ? ' ' + Hx('SayInAll35n7', "in all") : ' ' + Hx('SayOf8utm', "of {}", n(s.count))) + '"><span class="ci">' + pic + '</span><span class="cn">' + esc(label) + '</span><b>' + total + '</b>' + arrow(c.key) + '</th>';
    };
    const td = (c, col) => {
      if (c === undefined) return '<td></td>';
      if (c === 1) return '<td class="on">' + (col.kind === 'user' && isEmoji(col.cover) ? esc(col.cover) : '✓') + '</td>';
      if (c.s) return '<td class="dim" title="' + Hx('SayPrivateKeptOnTheLedgerAndNotShownHere6d2d', "Private: kept on the ledger, and not shown here") + '">' + icon('lock') + '</td>';
      if (c.u) return '<td><a class="at" href="' + esc(c.u) + '" target="_blank" rel="noopener nofollow" title="' + esc(c.u) + '">' + icon('link') + '</a></td>';
      const text = cellText(c);
      return '<td><span class="tx" title="' + esc(text) + '">' + esc(text) + '</span></td>';
    };
    return '<div class="sheetbox" id="sheetbox"><table class="sheet' + (sheet.full ? ' full' : '') + '"><thead><tr><th scope="col" class="mem" data-sort="name">' + n(s.count) + (s.count === 1 ? ' ' + Hx('SayMember1l2l', "member") : ' ' + Hx('SayMembers4jv2', "members")) + arrow('name') + '</th>' + s.columns.map(th).join('') + '</tr></thead><tbody>'
      + sheetRows(s).map(r => '<tr><th scope="row" class="mem"><a href="/@' + esc(r.handle) + '">' + avatar(r, 's') + '<span>' + esc(r.name) + '</span></a></th>' + s.columns.map(c => td(r.c[c.key], c)).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  document.addEventListener('click', e => {
    const th = e.target.closest('th[data-sort]'), full = e.target.closest('[data-full]');
    if (!sheet.data || (!th && !full)) return;
    if (full) { sheet.full = !sheet.full; full.setAttribute('aria-pressed', String(sheet.full)); full.textContent = sheet.full ? Tx('SayShortenAnswers', "Shorten answers") : Tx('SayShowWholeAnswers', "Show whole answers"); }
    else if (sheet.by === th.dataset.sort) { if (sheet.down) { sheet.by = ''; sheet.down = false; } else sheet.down = true; }         // up, then down, then back to the order of arrival
    else { sheet.by = th.dataset.sort; sheet.down = false; }
    const box = $('sheetbox'), x = box.scrollLeft; box.outerHTML = sheetTable(sheet.data); $('sheetbox').scrollLeft = x;
  });

  /* ---------- the ledger in numbers ----------
     Laid out as the ledger lays it out. @stats lists its parts, each part lists what it holds, and every name, icon and
     description on the page is that user's own on the ledger. Nothing here is named by this code. */
  const typeIcon = t => t.mark ? '<code>' + esc(t.mark) + '</code>' : coverIcon(t.icon);
  const groupsOf = k => { const g = new Map(); for (const t of k.types) { const key = t.group || ''; if (!g.has(key)) g.set(key, []); g.get(key).push(t); } return [...g]; };
  function statValues(s) {
    const v = { chains: s.chains };
    for (const sec of s.sections || []) { v['s_' + sec.id] = sec.count; if (sec.other) v['o_' + sec.id] = sec.other; for (const t of sec.unlisted || []) v['u_' + t.id] = t.count; for (const it of sec.items || []) { v['i_' + it.id] = it.count; for (const r of it.rows || []) v['r_' + it.id + '_' + r.id] = r.count; } }
    for (const k of s.kinds) { v['k_' + k.key] = k.count; groupsOf(k).forEach(([, list], i) => { v['g_' + k.key + '_' + i] = list.reduce((sum, t) => sum + t.count, 0); }); for (const t of k.types) v['t_' + t.id] = t.count; }
    return v;
  }
  // The page is a tree, as the ledger is: the chains, their three parts, what each part holds, the groups inside those,
  // and under each group its types. Every level opens and closes, and stands further in than the one above it, with a
  // line down its side to show what it belongs to. A share is how much of the level above a row makes up. For an
  // administrator each type also leads to its chains themselves, on the ledger page.
  // a share of every chain on the ledger, voids included, to one decimal: the parts of the page add up to 100%
  const shareOf = (a, of) => !of ? '' : a && a / of < 0.0005 ? '<0.1%' : (100 * (a || 0) / of).toFixed(1) + '%';
  function statsHtml(s) {
    const v = statValues(s), b = key => v[key] === undefined ? '' : '<b data-n="' + key + '">' + n(v[key]) + '</b>';
    const pc = key => v[key] === undefined || !v.chains ? '' : '<i class="pc" data-pc="' + key + '|chains" title="' + Hx('SayOfAllVoidsIncluded6f98', "Of all {} {}, voids included", n(v.chains), (esc(W('ideachains')))) + '">' + shareOf(v[key], v.chains) + '</i>';
    // a name in the tree opens and closes what it holds (its own page is a press on the number's row below, or in search)
    const named = u => '<span class="nmn"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '>' + esc(u.name) + '</span>';
    const row = (ic, u, key, type) => '<div class="leaf"><a class="st' + (v[key] ? '' : ' zero') + '" href="/@' + esc(u.handle) + '"' + (u.about ? ' title="' + esc(u.about) + '"' : '') + '><span class="ico">' + ic + '</span><span class="nm">' + esc(u.name) + '</span>' + pc(key) + b(key) + '</a>'
      + (type && ME && ME.admin ? '<a class="stgo" href="' + urlOf('ledger') + '?type=' + type + '" title="' + Hx('SayItsChainsOn0mpi', "Its chains, on {}", (esc(W('history')))) + '" aria-label="' + Hx('SayTheChainsOf9rey', "The chains of {}", esc(u.name)) + '">' + icon('chevron-right') + '</a>' : '') + '</div>';
    const group = (title, key, of, rows) => '<details class="grp"><summary><h3><span>' + title + '</span>' + (key ? pc(key, of) + b(key) : '') + '</h3></summary><div class="kids">' + rows + '</div></details>';
    const kindOf = id => s.kinds.find(k => k.id === id);
    const part = sec => {
      const top = '<h2 class="sec"><span><span class="ico">' + coverIcon(sec.cover) + '</span>' + named(sec) + '</span>' + pc('s_' + sec.id, 'chains') + b('s_' + sec.id) + '</h2>', hint = sec.about ? '<p class="hint pad">' + esc(sec.about) + '</p>' : '';
      const kids = sec.is === 'nodes' ? sec.items.map(it => '<details class="kind" data-h="' + esc(it.handle) + '" id="st-i' + it.id + '"><summary><span class="ico">' + coverIcon(it.cover) + '</span><span class="nm">' + named(it) + '</span>' + pc('i_' + it.id, 's_' + sec.id) + b('i_' + it.id) + '</summary>'
          + (it.about ? '<p class="hint pad">' + esc(it.about) + '</p>' : '')
          + '<div class="kids">' + (it.list ? group(named(it.list), '', '', it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) : it.rows.map(r => row(coverIcon(r.cover), r, 'r_' + it.id + '_' + r.id)).join('')) + '</div></details>').join('')
        : sec.is === 'links' ? sec.kinds.map(kindOf).map(k => '<details class="kind" data-h="' + esc(k.handle) + '" id="st-k' + k.id + '"><summary><span class="ico">' + coverIcon(k.cover) + '</span><span class="nm">' + named(k) + '</span>' + pc('k_' + k.key, 's_' + sec.id) + b('k_' + k.key) + '</summary>'
          + (k.about ? '<p class="hint pad">' + esc(k.about) + '</p>' : '')
          + '<div class="kids">' + groupsOf(k).map(([g, list], i) => { const rows = list.map(t => row(typeIcon(t), t, 't_' + t.id, t.id)).join(''); return g ? group(esc(g), 'g_' + k.key + '_' + i, 'k_' + k.key, rows) : rows; }).join('') + '</div></details>').join('') : '';
      // a link type no kind lists, which should not be (every link type sits under one of the four kinds): named, type by
      // type, so it is plain which one to place. A type whose user is gone since is named by its number.
      const unkind = Tx('SayNotUnderAnyOfTheFourKindsOfLinkYet', "Not under any of the four kinds of link yet");
      const other = !sec.other ? '' : sec.unlisted && sec.unlisted.length ? '<details class="kind" data-h="nokind" id="st-nokind' + sec.id + '"><summary><span class="ico">' + icon('triangle-exclamation') + '</span><span class="nm">'
          + named({ name: Tx('SayLinkTypesWithNoKind', "Link types with no kind"), about: unkind }) + '</span>' + pc('o_' + sec.id, 's_' + sec.id) + b('o_' + sec.id) + '</summary><div class="kids">'
          + sec.unlisted.map(t => t.handle ? row(coverIcon(t.cover), { handle: t.handle, name: t.name, about: unkind }, 'u_' + t.id, t.id)
            : '<div class="leaf"><span class="st" title="' + esc(unkind) + '"><span class="ico">' + icon('ellipsis') + '</span><span class="nm">' + Hx('SayTypeGoneSince0e3z', "Type {}, gone since", esc(t.id)) + '</span>' + b('u_' + t.id) + '</span></div>').join('') + '</div></details>'
        : '<div class="leaf"><span class="st"><span class="ico">' + icon('ellipsis') + '</span><span class="nm">' + Hx('SayOtherLinkTypes', "Other link types") + '</span>' + b('o_' + sec.id) + '</span></div>';
      return kids ? '<details class="part" data-h="' + esc(sec.handle) + '"' + (sec.is === 'nodes' || sec.is === 'links' ? ' open' : '') + ' id="st-s' + sec.id + '"><summary>' + top + '</summary>' + hint + '<div class="kids">' + kids + other + '</div></details>' : '<div class="part" id="st-s' + sec.id + '">' + top + hint + '</div>';
    };
    return '<div class="stats' + (ME && ME.admin ? ' stadm' : '') + '"><div class="total">' + b('chains') + (s.total ? '<span><span class="pulse"></span><a href="/@' + esc(s.total.handle) + '"' + (s.total.about ? ' title="' + esc(s.total.about) + '"' : '') + '>' + esc(s.total.name) + '</a></span>' : '') + '</div>'
      + '<nav class="stmap" aria-label="' + Hx('SayOpenOrCloseTheTree', "Open or close the tree") + '"><span class="stall"><button type="button" class="btn line small" data-stall="1">' + Hx('SayOpenAll', "Open all") + '</button><button type="button" class="btn line small" data-stall="0">' + Hx('SayCloseAll', "Close all") + '</button></span></nav>'
      + s.sections.map(part).join('') + '</div>';
  }
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-stall]'), to = e.target.closest('[data-stjump]');
    if (all) { e.preventDefault(); document.querySelectorAll('.stats details').forEach(d => { d.open = all.dataset.stall === '1' || d.matches('.part'); }); }
    if (to) { e.preventDefault(); const el = $(to.dataset.stjump); if (!el) return; for (let d = el; d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); }
  });
  // Opening one of the kinds (users, posts, follows, views, mentions, ideas) opens everything under it, down to the last
  // type, each level set in from the one above with its own count and share. Closing it closes only that one.
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.stats details.kind') && d.open) d.querySelectorAll('details').forEach(x => { x.open = true; }); }, true);
  let live = 0;                                             // the timer that keeps /stats current; stopped on every navigation
  const statShape = s => JSON.stringify([s.app, s.total, s.every, (s.sections || []).map(x => [x.id, x.name, x.cover, x.about, x.is, x.kinds, (x.items || []).map(i => [i.id, i.name, i.cover, i.about, i.list, i.rows.map(r => [r.id, r.name, r.cover, r.about])])]),
    s.kinds.map(k => [k.name, k.cover, k.about, k.types.map(x => [x.id, x.name, x.mark, x.group, x.icon, x.about])])]);
  let statsDrawn = '';
  // The Apps page's search: every word typed must be in an app's name, handle or description. A heading whose apps are
  // all hidden goes with them; Enter opens the first app left, Escape empties the box.
  let appsQuery = '';
  function appsFilter() {
    const box = $('appq'); if (!box) return;
    appsQuery = box.value; const words = appsQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let any = 0;
    for (const a of document.querySelectorAll('#main .shelf [data-appq]')) { const hit = words.every(w => a.dataset.appq.includes(w)); a.hidden = !hit; if (hit) any++; }
    for (const sh of document.querySelectorAll('#main .shelf')) { const vis = !!sh.querySelector('[data-appq]:not([hidden])'); sh.hidden = !vis;
      let h = sh.previousElementSibling; while (h && (h.matches('.sec') || h.matches('.hint'))) { h.hidden = !vis; h = h.previousElementSibling; } }
    const none = $('appnone'); if (none) none.hidden = any > 0;
  }
  document.addEventListener('input', e => { if (e.target.id === 'appq') appsFilter(); });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = document.querySelector('#main .shelf a[data-appq]:not([hidden])'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = ''; appsFilter(); }
  });
  const appHead = (handle, extra = '') => '<div class="head"><h1><span class="apn">' + pic(handle) + esc(W(handle)) + '</span>' + extra + '</h1></div>';     // an app's own name and icon over its page
  const statsPage = s => { statsDrawn = statShape(s); document.title = (s.app ? s.app.name : W('stats')) + ' | ' + SITE.name;
    return '<div class="head"><h1><span class="apn">' + (s.app ? coverIcon(s.app.cover) + esc(s.app.name) : esc(W('stats'))) + '</span><a class="btn line small" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a></h1></div>' + statsHtml(s); };
  async function tick() {
    if (document.hidden || route()[0] !== 'stats') return;
    let s; try { s = await get('/api/stats'); } catch (e) { return; }
    if (route()[0] !== 'stats') return;
    if (statShape(s) !== statsDrawn) { const open = [...document.querySelectorAll('#main details')].map(d => d.open); $('main').innerHTML = statsPage(s);
      document.querySelectorAll('#main details').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i]; }); return; }      // something was added, renamed or removed on the ledger: draw the page again, as it was open
    paint(statValues(s));
  }
  function paint(v) {                                       // write the numbers that changed, each with a short flash
    for (const el of document.querySelectorAll('[data-n]')) {
      const text = n(v[el.dataset.n]);
      if (v[el.dataset.n] === undefined || v[el.dataset.n] === null || el.textContent === text) continue;
      el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
      const r = el.closest('.st'); if (r) r.classList.toggle('zero', !v[el.dataset.n]);
    }
    for (const el of document.querySelectorAll('.stats [data-pc]')) { const [k, of] = el.dataset.pc.split('|'), text = shareOf(v[k], v[of]); if (text && el.textContent !== text) el.textContent = text; }
  }

  /* ---------- Mench on one page (/about) ----------
     The words are written here. Every number, the name of each kind and type, the newest chains and the sequence offered
     as an example are read from the ledger, and the numbers keep themselves current like the ones on /stats. */
  const PARTS = [['overview', Tx('SayOverview', "Overview")], ['harness', Tx('SayAIHarness9lih', "AI harness")], ['uses', Tx('SayUses', "Uses")], ['signs', Tx('SayPostsAndUsers', "Posts and users")], ['links', Tx('SayLinks', "Links")], ['sequences', Tx('SaySequences', "Sequences")], ['writing', Tx('SayWriting', "Writing")], ['forms', Tx('SayForms', "Forms")], ['tasks', Tx('SayTasks', "Tasks")], ['media', Tx('SayPhotosAndVideo', "Photos and video")],
    ['ai', 'AI'], ['costs', Tx('SayAICosts7tnp', "AI costs")], ['privacy', Tx('SayWhoReadsWhat', "Who reads what")], ['people', Tx('SayFollowing', "Following")], ['search', 'Search'], ['languages', Tx('SayLanguages', "Languages")], ['ledger', Tx('SayLedger', "Ledger")], ['keys', Tx('SayKeyUsers', "Key users")], ['sites', Tx('SaySites', "Sites")], ['apps', Tx('SayApps', "Apps")],
    ['machines', Tx('SayForMachines', "For machines")], ['words', Tx('SayGlossary', "Glossary")], ['faq', Tx('SayQuestions', "Questions")], ['source', Tx('SayNoOwner', "No owner")], ['status', Tx('SayStatus', "Status")]];
  const EG = { club: '@CoffeeClub', step: '#GrindTheBeans', group: '@Members' };      // the names in the example post: names, not words of the site
  // What each of the users that hold Mench together does, by the handle it was born with. The ledger's own description,
  // where it has one, is shown first; this says what the code does with it.
  const KEY_SAYS = {
    ideachains: Tx('SayTheLedgerItselfEveryChainEverWrittenInOrderE2kzi', "The ledger itself: every chain ever written, in order, each hashed over the one before. Its count is the total every share on Interactions is taken of."),
    stats: Tx('SayTheInteractionsAppItsThreePartsAreTheUsersLi97xi', "The Interactions app. Its three parts are the users listed under it, in its order, by their own names."),
    nodes: Tx('SayTheFirstPartOfEveryChainCountTheChainsThatWr5vcj', "The first part of every chain count: the chains that write a user or a post, each version included."),
    links: Tx('SayTheSecondPartTheChainsThatWriteALinkItListsT3lwa', "The second part: the chains that write a link. It lists the four kinds of link, in its order."),
    chainvoid: Tx('SayTheThirdPartTheChainsThatVoidAnEarlierChainN22cu', "The third part: the chains that void an earlier chain. Nothing is erased; a removal is a chain of its own."),
    chainusertype: Tx('SayEveryTypeOfChainATypeIsAUserSoANewKindOfLink0zer', "Every type of chain. A type is a user, so a new kind of link is added on the ledger, not in the code."),
    users: Tx('SayTheTypeOfAChainThatWritesAUserAPersonAGroupA8q8v', "The type of a chain that writes a user: a person, a group, a source, a field, a model, a file."),
    posts: Tx('SayTheTypeOfAChainThatWritesAPostATitleLineAndI8y8n', "The type of a chain that writes a post: a title line and its text, named by one hashtag."),
    usertype: Tx('SayTheGroupsUsersAreCountedUnderOnInteractions2lsm', "The groups users are counted under on Interactions."),
    hiddentransaction: Tx('SayTheLinkTypesThatStayPrivateEveryOtherLinkIsP0ezt', "The link types that stay private. Every other link is public."),
    aiapps: Tx('SayTheAIAppsInOrderAnAppHereThatTheCodeCanSpeak0z63', "The AI apps, in order. An app here that the code can speak to is answered with the member's own key."),
    allaiagents: Tx('SayReferencedInAPostTheNewestVersionOfEveryAIAp1omt', "Referenced in a post, the newest version of every AI app the member has connected answers."),
    allmodels: Tx('SayReferencedInAPostEveryVersionOfEveryConnecte27gj', "Referenced in a post, every version of every connected app answers, each in a reply of its own."),
    allphotoagents: Tx('SayReferencedInAPostEveryConnectedAppThatMakesP47m7', "Referenced in a post, every connected app that makes pictures makes one from the post, each in a reply of its own."),
    allvideoagents: Tx('SayReferencedInAPostEveryConnectedAppThatMakesV47se', "Referenced in a post, every connected app that makes video makes one from the post, each in a reply of its own."),
    aiusage: Tx('SayTheMeasuresAnAIAnswerIsKeptByTokensPicturesS9xsp', "The measures an AI answer is kept by: tokens, pictures, seconds of video and cost, each a user the answer references with a number."),
    inputtokens: Tx('SayTheTokensAnAIWasSentForAnAnswerAsItsMakerCou4pjz', "The tokens an AI was sent for an answer, as its maker counted them."),
    outputtokens: Tx('SayTheTokensAnAIWroteForAnAnswerItsReasoningInc6idt', "The tokens an AI wrote for an answer, its reasoning included."),
    imagesmade: Tx('SayThePicturesAnAIMadeForAnAnswer7m3d', "The pictures an AI made for an answer."),
    videoseconds: Tx('SayTheSecondsOfVideoAnAIMadeForAnAnswer7voi', "The seconds of video an AI made for an answer."),
    aicostusd: Tx('SayWhatAnAnswerCostInUSDollarsItsWordsPicturesA1t1c', "What an answer cost in US dollars: its words, pictures and video together, at list price."),
    aicostcad: Tx('SayTheSameInCanadianDollarsForModelsPricedInThe14vs', "The same in Canadian dollars, for models priced in them. Currencies are never added together."),
    inputprice: Tx('SayEachVersionsPricePerMillionInputTokensAsTheV75bw', "Each version's price per million input tokens, as the value of the link that lists it."),
    outputprice: Tx('SayEachVersionsPricePerMillionOutputTokens1oea', "Each version's price per million output tokens."),
    imageprice: Tx('SayEachPictureModelsPricePerPicture5ahg', "Each picture model's price per picture."),
    videoprice: Tx('SayEachVideoModelsPricePerSecondOfVideo0lvl', "Each video model's price per second of video."),
    paymentcurrency: Tx('SayTheCurrenciesACostUserAndAPriceListBelongToT3s7u', "The currencies. A cost user and a price list belong to the currency that lists them."),
    translation: Tx('SayAPostPutIntoAnotherLanguageByAMembersOwnAIRe4zxw', "A post put into another language by a member's own AI references it, and replies to the post it translates."),
    posttype: Tx('SayTheFormsWhatAStepOfASequenceAsksOfItsReaderA1280', "The forms: what a step of a sequence asks of its reader. A post takes a form by referencing it."),
    start: Tx('SayTheFirstStepOfAWalkPressingItIsWrittenAsALin3ldx', "The first step of a walk. Pressing it is written as a link, and so is every step after."),
    singlechoice: Tx('SayTheReaderPicksOneOfThePostsThisOneLeadsTo0xyu', "The reader picks one of the posts this one leads to."),
    multiplechoice: Tx('SayTheReaderPicksAnyOfThemOrAll0kdv', "The reader picks any of them, or all."),
    longtext: Tx('SayTheReaderAnswersInWordsTheAnswerIsTheValueOf1uwj', "The reader answers in words; the answer is the value of their link."),
    fileupload: Tx('SayTheReaderAnswersWithAPhotoOrAVideoWhichBecom8p40', "The reader answers with a photo or a video, which becomes a user of its own."),
    required: Tx('SayTheReaderCannotGoOnWithoutAnswering5hrx', "The reader cannot go on without answering."),
    todo: Tx('SayAPostThatReferencesItIsATaskThatMustBeComple00kc', "A post that references it is a task that must be completed."),
    viewperstart: Tx('SayAPostThatReferencesItIsDoneAgainFromEverySta6zfv', "A post that references it is done again from every start: a checklist that every new cleaning goes through again. Any other post, once done, counts as done wherever it is met."),
    image: Tx('SayEveryPhotoIsAUserUnderItNamedByTheStartOfIts5tgg', "Every photo is a user under it, named by the start of its SHA-256."),
    video: Tx('SayEveryVideoIsAUserUnderItTheSameWay84bt', "Every video is a user under it, the same way."),
    languages: Tx('SayTheLanguagesEachWithItsTwoLetterCodeAsTheLin6lp6', "The languages, each with its two-letter code as the link's value. A post that is not in English references one."),
    whotofollow: Tx('SayWhoToFollowTheAIAppsFirstUntilOneIsFollowedT981q', "Who to follow: the AI apps first, until one is followed, then people, drawn by lot from how well they are followed and how close they are to you."),
    sourceloadingorder: Tx('SayTheOrderAProfileTriesItsTabsInTheFirstWithAn2sux', "The order a profile tries its tabs in: the first with anything in it opens."),
    sourcemenu: Tx('SayTheTabsOnAProfileInOrderByTheirOwnNames14ua', "The tabs on a profile, in order, by their own names."),
    ideationmenu: Tx('SayTheTabsUnderAPostInOrder6xyl', "The tabs under a post, in order."),
    hometree: Tx('SayTheSitesWhoseHomePageIsATreeToWalk99jo', "The sites whose home page is a tree to walk."),
    emailus: Tx('SayEachSitesAddressForEmailAsTheValueOfItsLink9c2w', "Each site's address for email, as the value of its link."),
    sourcesettings: Tx('SayTheSettingsAUserCanCarry0qf7', "The settings a user can carry."),
    apps: Tx('SayEveryAppLiveOrNotAnAppIsAPageThatReadsTheLed93o1', "Every app, live or not. An app is a page that reads the ledger in its own way."),
    appinputs: Tx('SayWhatAnAppAsksForBeforeItOpensNothingAPostAUs2vz0', "What an app asks for before it opens: nothing, a post, a user, or two."),
    dropdowns: Tx('SayTheMenusOnUsersPostsAndLinksAndWhatEachHolds0ir1', "The menus on users, posts and links, and what each holds."),
    search: Tx('SayTheSearchAppWordsExactWordsAndTheLedgersRest91y7', "The search app: words, exact words, and the ledger's restrictors."),
    saved: Tx('SayThePostsAMemberSaved33x5', "The posts a member saved."),
    moderation: Tx('SayWhatMembersReportedForTheModerators5nct', "What members reported, for the moderators.") };
  const KEY_GROUP = { ledger: Tx('SayTheLedger', "The ledger"), ai: 'AI', forms: Tx('SayFormsAndFiles', "Forms and files"), people: Tx('SayPeopleProfilesAndSites5ws4', "People, profiles and sites"), apps: Tx('SayAppsAndMenus', "Apps and menus") };
  const KIND_SHOWS = { views: ['start', 'continue', 'reply'] };   // the types named first as examples of a kind (by handle); the rest follow by how often they are used
  const DIR = { follows: '@ \u2192 @', views: '@ \u2192 #', mentions: '# \u2192 @', ideas: '# \u2192 #' };
  const KIND_FROM = { ideas: 'from a post to a post', mentions: 'from a post to a user', views: 'from a user to a post', follows: 'from a user to a user' };
  const aboutValues = a => { const v = { chains: a.chains, users: a.users, posts: a.posts, links: a.links, voided: a.voided, sites: a.sites, apps: a.apps }; for (const k of a.kinds) v['k_' + k.key] = k.count; return v; };
  // The newest chains, each with its number and when it was written: one after another, never changed once written.
  const chainFig = a => '<ol class="chainfig" id="chainfig" data-at="' + esc(a.last.id) + '" aria-label="' + Hx('SayTheThreeNewestChainsOnTheLedger', "The three newest chains on the ledger") + '">' + a.tail.map(c =>
    '<li><code class="id">' + esc(c.id) + '</code><span>' + esc(ago(c.time) === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", ago(c.time))) + '</span></li>').join('') + '</ol>';
  const SEQ_FIG = (() => {                                  // a sequence drawn: three posts in a row, then a choice between two ways on
    const node = (x, y, label) => '<rect class="nd" x="' + x + '" y="' + y + '" width="36" height="36" rx="10"/><text class="ng" x="' + (x + 18) + '" y="' + (y + 24) + '">#</text><text class="nl" x="' + (x + 18) + '" y="' + (y + 54) + '">' + label + '</text>';
    const arrow = (x, y) => '<path class="e" d="M' + (x - 7) + ' ' + (y - 4.5) + 'L' + x + ' ' + y + 'L' + (x - 7) + ' ' + (y + 4.5) + '"/>';
    const line = (x1, x2, y) => '<path class="e" d="M' + x1 + ' ' + y + 'H' + x2 + '"/>' + arrow(x2, y);
    const bend = (y2) => '<path class="e" d="M320 68C362 68 352 ' + y2 + ' 400 ' + y2 + '"/>' + arrow(400, y2);
    return '<svg class="seqfig" viewBox="0 0 600 152" role="img" aria-label="' + Hx('SayASequenceThreePostsInARowThenAChoiceBetweenT2m4y', "A sequence: three posts in a row, then a choice between two ways on") + '"><title>' + Hx('SayASequenceOfPostsWithOneChoice', "A sequence of posts with one choice") + '</title>'
      + line(60, 136, 68) + line(180, 256, 68) + bend(28) + bend(108) + line(444, 520, 28) + line(444, 520, 108)
      + node(20, 50, Tx('SayStart', "Start")) + node(140, 50, 'Next') + node(260, 50, Tx('SayAChoice', "A choice")) + node(404, 10, Tx('SayOneWay', "One way")) + node(404, 90, Tx('SayAnother', "Another")) + node(524, 10, Tx('SayGoesOn', "Goes on")) + node(524, 90, Tx('SayEnds', "Ends")) + '</svg>';
  })();
  function aboutHtml(a) {
    const v = aboutValues(a), b = key => '<b data-n="' + key + '">' + n(v[key]) + '</b>', c = text => '<code class="c">' + esc(text) + '</code>';
    const kind = key => a.kinds.find(k => k.key === key) || { name: key, about: '', count: 0, types: [] };
    const called = h => '<b>' + esc(W(h)) + '</b>', said = h => esc((word(h) || {}).about || '');      // a thing's name, and its description, as the ledger has them
    const byMark = new Map(); for (const k of a.kinds) if (k.key === 'mentions' || k.key === 'ideas') for (const t of k.types) if (t.mark) byMark.set(t.mark, t.name);
    const typeName = (mark, fallback) => byMark.get(mark) || fallback;
    const cell = key => { const k = kind(key), used = k.types.filter(t => t.count > 0).sort((x, y) => y.count - x.count), first = (KIND_SHOWS[key] || []).map(h => used.find(t => t.handle.toLowerCase() === h)).filter(Boolean);
      const top = [...first, ...used.filter(t => !first.includes(t))].slice(0, 3);
      return '<a class="kcell" href="' + urlOf('stats') + '" aria-label="' + Hx('SayLinks0u0x', "{}: {}, {} links", esc(k.name), (KIND_FROM[key]), n(k.count)) + '"><span class="kd"><code>' + DIR[key] + '</code>' + b('k_' + key) + '</span><b class="kn">' + esc(k.name) + '</b><span class="ks">' + esc(k.about || '') + '</span>'
        + '<span class="km">' + top.map(t => '<i>' + (t.mark ? '<code>' + esc(t.mark) + '</code>' : '') + esc(t.name) + '</i>').join('') + '</span></a>'; };
    const refs = key => kind(key).types.filter(t => t.mark).map(t => '<li' + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><code class="mk">' + esc(t.mark) + '</code><span>' + esc(t.name) + '</span></li>').join('');
    const marks = kind('mentions').types.filter(t => t.mark).length + kind('ideas').types.filter(t => t.mark).length;
    const wrote = (mark, name, type, says) => '<li><code class="mk">' + esc(mark) + '</code><div><b>' + esc(name) + '</b> <span class="dim">' + esc(type) + '</span><br><span class="dim">' + says + '</span></div></li>';
    const pt = (term, says) => '<div><dt>' + term + '</dt><dd>' + says + '</dd></div>';
    const to = (id, text) => '<a class="u" href="#' + id + '" data-jump="' + id + '">' + text + '</a>';      // a part of this page that explains what is being said
    const at = u => '<a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name || u.handle) + '</a>';      // a user on the ledger, by its name
    const keyOf = h => (a.keys || []).flatMap(g => g.users).find(u => u.born === h);
    const keyAt = h => { const u = keyOf(h); return u ? '<a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>' : c('@' + h); };
    const keyList = (group, only) => { const g = (a.keys || []).find(x => x.group === group); if (!g) return ''; const list = only ? only.map(h => g.users.find(u => u.born === h)).filter(Boolean) : g.users;
      return '<ul class="refl keys">' + list.map(u => '<li><span class="ico">' + coverIcon(u.cover, 'at') + '</span><div><a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a> <code class="dim">@' + esc(u.handle) + '</code>'
        + (u.holds ? ' <span class="dim">' + Hx('SayLists049h', "lists {}", n(u.holds)) + '</span>' : '') + (u.posts ? ' <span class="dim">' + Hx('SayIn7d36', "· in {}", '' + n(u.posts) + (u.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts"))) + '</span>' : '')
        + '<br><span class="dim">' + esc([u.about, KEY_SAYS[u.born]].filter(Boolean).filter((x, i, all) => all.indexOf(x) === i).join(' ')) + '</span></div></li>').join('') + '</ul>'; };
    const A = a.ai || { handle: '', apps: [], took: null }, bots = A.apps.filter(x => x.answers), one = bots[0], two = bots.find(x => x !== one && x.newest) || one, allA = A.apps.find(x => x.all), allM = A.apps.find(x => x.every), T = A.took;
    const LIM = a.limits || [], G = a.languages || { handle: '', count: 0, used: [] };
    const MEANS = { ':@': Tx('SayOnlyPeopleUnderEveryUserNamedThisWay6kt5', "Only people under every user named this way."), ';@': Tx('SayOnlyPeopleUnderAtLeastOneOfThem3j15', "Only people under at least one of them."), ',@': Tx('SayNobodyUnderAnyOfThem3qkc', "Nobody under any of them."), '.@': Tx('SayNobodyWhoIsUnderAllOfThem4ipo', "Nobody who is under all of them."),
      ':#': Tx('SayOnlyPeopleWhoHaveViewedEveryPostNamedThisWay9gjw', "Only people who have viewed every post named this way."), ';#': Tx('SayOnlyPeopleWhoHaveViewedAtLeastOneOfThem10qa', "Only people who have viewed at least one of them."), ',#': Tx('SayNobodyWhoHasViewedAnyOfThem921g', "Nobody who has viewed any of them."), '.#': Tx('SayNobodyWhoHasViewedAllOfThem8bb3', "Nobody who has viewed all of them.") };
    const lims = on => LIM.filter(x => x.on === on).map(x => '<li><code class="mk">' + esc(x.mark) + '</code><div>' + at(x) + ' <span class="dim">' + n(x.count) + '</span><br><span class="dim">' + (MEANS[x.mark] || esc(x.about || '')) + '</span></div></li>').join('');
    const sec = (id, title, body) => '<section id="' + id + '"><h2>' + title + '</h2>' + body + '</section>';
    const start = ME ? '<button type="button" class="btn" data-compose>' + esc(W('NewIdea')) + '</button><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a>' : '<a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a>';
    return '<div class="head"><h1><span class="apn">' + pic('about') + esc(W('about')) + '</span></h1><nav class="chips jump" aria-label="' + Hx('SayOnThisPage', "On this page") + '">' + PARTS.map(([id, label], i) => '<a href="#' + id + '" data-jump="' + id + '"' + (i ? '' : ' aria-current="true"') + '>' + esc(id === 'signs' ? Tx('SayAnd8uyy', "{} and {}", W('posts'), W('users')) : id === 'apps' ? W('apps') : label) + '</a>').join('') + '</nav></div>'
      + '<article class="about">'
      + '<section class="lede" id="overview"><h2>' + Hx('SayOneLedgerTwoSignsFourLinks519a', "One ledger. Two signs. Four links.") + '</h2>'
        + '<p class="big">' + Hx('SayMenchIsAnOpenSourceSocialNetworkMadeOfVeryFe5pcs', "Mench is an open-source social network made of very few parts. Every {} is one post. Every {} is one person, group or source. Whatever happens between them is a link. All of it is written, in order, on a single ledger that anyone can check.", (c('#hashtag')), (c('@handle'))) + '</p>'
        + '<p class="row">' + start + '</p>'
        + '<h3>' + Hx('SayWhatItGivesSomeoneWhoMakesThings', "What it gives someone who makes things") + '</h3><dl class="pts">'
        + pt(Tx('SayAnAddressForEveryIdea', "An address for every idea"), Tx('SayAPostIsNotLostDownAFeedItHasOneNameAndOneAdd0crb', "A post is not lost down a feed. It has one name and one address, on every site that runs Mench. Link to it, reply to it, build on it."))
        + pt(Tx('SayAWayToLeadPeople', "A way to lead people"), Tx('SayJoinPostsIntoASequenceALessonASignUpAGuideRe58kd', "Join posts into a sequence: a lesson, a sign-up, a guide. Readers take it one step at a time, and you decide what comes next."))
        + pt(Tx('SayPeopleAroundIt', "People around it"), Tx('SaySomeoneAndTheirPostsComeToYouUnderEveryPostA7k0k', "{} someone and their posts come to you. Under every post: {}, {} and {}.", (esc(W('Follow'))), (esc(W('PublicReply'))), (esc(W('VoteUp'))), (esc(W('Save')))))
        + pt(Tx('SayQuestionsWithAnswers', "Questions with answers"), Tx('SayAStepCanOfferChoicesOrAskForAWrittenAnswerIt7vyp', "A step can offer choices or ask for a written answer. Its author gets a sheet with a row for each person and a column for each question."))
        + pt(Tx('SayASayInWhoReads', "A say in who reads"), Tx('SayAPostIsOpenToEveryoneUnlessYouOpenItOnlyToTh9sgy', "A post is open to everyone unless you open it only to the people under a group you name."))
        + pt(Tx('SayWorkThatStaysYours', "Work that stays yours"), Tx('SayYourPostsSitOnAnOpenLedgerInAFormatAnyoneCan293y', "Your posts sit on an open ledger in a format anyone can read, and Mench can run under your own domain, name and logo."))
        + '</dl></section>'
      + sec('harness', Tx('SayAHarnessForEveryAI46sf', "A harness for every AI"),
        '<p class="big">' + Hx('SayMostAILivesInPrivateChatsOnePersonOneModelOn872u', "Most AI lives in private chats: one person, one model, one window, and an answer nobody else will read. Mench puts AI in the open, on a shared ledger, next to people. The aim is one place where you use every AI you like, side by side, and where people and AIs build on each other's answers.") + '</p>'
        + '<dl class="pts">'
        + pt(Tx('SayBringYourOwnAI0we6', "Bring your own AI"), Tx('SayYouConnectEachAIAppWithAKeyFromItsMakerEvery6us0', "You connect each AI app with a key from its maker: {}. Everything an AI does for you runs on your key, at your maker's price. Mench pays for no AI and takes no cut, so it never needs to sell your attention to pay for one. Where the site itself needs to know something, such as the language a post is in, it works it out without AI.", (A.apps.filter(x => x.answers).map(x => esc(x.name)).join(', ') || Tx('SayTheAppsUnderAIApps6iet', "the apps under @AIApps"))))
        + pt(Tx('SayEveryModelIsAMember', "Every model is a member"), Tx('SayAnAIAppIsAUserAndSoIsEachOfItsVersionsEachHa7ykp', "An AI app is a user, and so is each of its versions. Each has a profile, its answers, its followers and its price. Reference an app and its newest version your key can use answers; reference a version and that one answers; reference {} to hear from every version at once. See {}.", (allM ? c('@' + allM.handle) : 'all of them'), (to('ai', Tx('SayAskingAI8cwg', "asking AI")))))
        + pt(Tx('SayOneShapeForEveryAnswer', "One shape for every answer"), Tx('SayWhicheverAIAnswersTheAnswerIsLaidOutTheSameW9z7m', "Whichever AI answers, the answer is laid out the same way: a lead post that replies to yours and a post for each idea. So answers line up, can be compared idea by idea, and can be answered, referenced or disputed by people and by other AIs. An answer keeps the limits of the post it answers."))
        + pt(Tx('SayTheLedgerIsSharedMemory', "The ledger is shared memory"), Tx('SayAnAIIsShownThePostTheConversationAboveItItsP2z32', "An AI is shown the post, the conversation above it, its photos and videos, and the users and posts on Mench that bear on it. It may refer only to what it was shown. What one model writes, the next can read."))
        + pt(Tx('SayAnswersThatMakeThings', "Answers that make things"), Tx('SayWhereItsMakerCanAnAIAddsPicturesAndVideoToIt6ev3', "Where its maker can, an AI adds pictures and video to its answer. Each is kept on Mench as a file of its own, written by the version that made it, and shown where the answer references it. See {}.", to('media', 'photos and video')))
        + pt(Tx('SayEveryCostOnTheRecord', "Every cost on the record"), Tx('SayEachAnswerSaysOnItsOwnPostWhatItTookTokensPi5b34', "Each answer says on its own post what it took: tokens, pictures, seconds of video, and one cost for all of it in the currency its models are priced in. {} adds up yours across every app and model, and {} the whole ledger's. See {}.", (esc(W('AIUsage'))), (esc(W('MonthlyTokens'))), (to('costs', Tx('SayWhatAICosts32d7', "what AI costs")))))
        + pt(Tx('SayTranslateWithYourOwnAI8rsc', "Translate with your own AI"), Tx('SayAMemberWithAnAIConnectedCanPutAnyOpenPostInt7i6y', "A member with an AI connected can put any open post into another language. The translation is a post of its own, open to everyone, so nobody pays for the same one twice. See {}.", to('languages', 'languages')))
        + pt(Tx('SayReadableByMachines', "Readable by machines"), Tx('SayEveryPageHasTheDataBehindItAndTheWholeOfThis4t7h', "Every page has the data behind it, and the whole of this page is plain text for any AI to read. See {}.", to('machines', 'for machines'))) + '</dl>'
        + '<h3>' + Hx('SayOneQuestionStepByStep0lgx', "One question, step by step") + '</h3><ol class="steps">'
        + '<li><b>' + Hx('SayYouWriteAPost6pcr', "You write a post.") + '</b> ' + Hx('SayItsTitleIsYourQuestionBelowItYouReferenceThe2nrr', "Its title is your question. Below it you reference the AIs you want to hear from, each on its own line: an app, a version, or {}. Before it is published, the page shows who will answer.", (allM ? c('@' + allM.handle) : Hx('SayEveryVersionAtOnce40j3', "every version at once"))) + '</li>'
        + '<li><b>' + Hx('SayEachAIIsAskedWithYourKey8bys', "Each AI is asked with your key.") + '</b> ' + Hx('SayItIsToldTheMenchProtocolShownYourPostAndWhat3sgw', "It is told the Mench protocol, shown your post and what is around it on the ledger, and asked for one answer in the same shape as every other AI.") + '</li>'
        + '<li><b>' + Hx('SayEachAnswersInPublic5687', "Each answers in public.") + '</b> ' + Hx('SayItsLeadPostRepliesToYoursWrittenByTheExactVe25wx', "Its lead post replies to yours, written by the exact version that answered, with a post for each of its ideas, any pictures or video it made, and what it cost.") + '</li>'
        + '<li><b>' + Hx('SayYouCompareAndGoOn7kzd', "You compare and go on.") + '</b> ' + Hx('SayTheAnswersSitUnderYourPostSideBySideReplyToA2lp7', "The answers sit under your post side by side. Reply to an idea, reference one in a new post, ask another AI what it makes of it, or have any of it translated.") + '</li>'
        + '<li><b>' + Hx('SayItAllStays1cr8', "It all stays.") + '</b> ' + Hx('SayEveryQuestionAnswerIdeaAndCostIsAChainOnTheL5zt6', "Every question, answer, idea and cost is a chain on the ledger: yours to find again, and everyone's to read where it is open.") + '</li></ol>'
        + '<h3>' + Hx('SayWhereItIsGoing', "Where it is going") + '</h3><dl class="pts">'
        + pt(Tx('SayMoreAIsTheSameWay9vkx', "More AIs, the same way"), Tx('SayANewAIAppIsAUserUnderAndAListOfItsVersionsWi37bl', "A new AI app is a user under {} and a list of its versions with their prices. Nothing about how people use it changes.", (c('@' + (A.handle || 'AIApps')))))
        + pt(Tx('SayLimitsYouSet', "Limits you set"), Tx('SayTodayEveryAnswerIsCountedAndCostedNextMember8ujz', "Today every answer is counted and costed. Next, members set their own limits on tokens and cost, per AI."))
        + pt(Tx('SayAIsThatWalkWithYou7drl', "AIs that walk with you"), Tx('SaySequencesChoicesAndFormsAreAlreadyTheLedgers7xxm', "Sequences, choices and forms are already the ledger's own. They are the path for AIs that walk a sequence, answer its questions, and hand on what they found.")) + '</dl>')
      + sec('uses', Tx('SayWhatPeopleMakeWithIt', "What people make with it"),
        '<p>' + Hx('SayTheSameFewPartsMakeVeryDifferentThingsEachLi517t', "The same few parts make very different things. Each line leads to the part of this page that explains it.") + '</p><dl class="pts">'
        + pt(to('ai', Tx('SayOneQuestionManyAIs52ka', "One question, many AIs")), Tx('SayReferenceSeveralAIAppsOrSeveralVersionsOfOne164z', "Reference several AI apps, or several versions of one, in a single post. Each answers in public as a reply of its own, laid out the same way, so they can be read side by side."))
        + pt(to('sequences', Tx('SayACourseAGuideASignUp8ytt', "A course, a guide, a sign-up")), Tx('SayPostsJoinedIntoAPathThatReadersWalkOneStepAt3j7v', "Posts joined into a path that readers walk one step at a time, with choices and questions on the way, and a sheet of the answers for its author."))
        + pt(to('privacy', Tx('SayARoomOfYourOwn', "A room of your own")), Tx('SayLimitAPostToThePeopleUnderAGroupOrToThoseWho4dyy', "Limit a post to the people under a group, or to those who have already read another post. The limit is written on the post, in the open, with the same marks everywhere."))
        + pt(to('search', Tx('SayALibrary', "A library")), Tx('SayEveryIdeaHasOneNameAndOneAddressFindItByWord8z13', "Every idea has one name and one address. Find it by words, by exact words, and inside any part of the network."))
        + pt(to('sites', Tx('SayASiteOfYourOwn', "A site of your own")), Tx('SayPointADomainAtMenchYourNameYourPictureAndYou7fnb', "Point a domain at Mench: your name, your picture and your pinned posts, on the same ledger as everyone else."))
        + pt(to('source', Tx('SaySomethingNobodyOwns', "Something nobody owns")), Tx('SayTheCodeIsOpenTheLedgerIsOpenAndNothingHereIs3gpo', "The code is open, the ledger is open, and nothing here is built to hold your attention or to sell it.")) + '</dl>')
      + sec('signs', Tx('SayTwoSigns', "Two signs"),
        '<p>' + Hx('SayEverythingOnMenchIsOneOfTwoThingsAndEachHasA618n', "Everything on Mench is one of two things, and each has a sign you already know. The ledger calls them {} and {}.", called('posts'), called('users')) + '</p>'
        + '<div class="signs"><div><span class="av sq">#</span><h3><a href="/@posts">' + esc(W('posts')) + '</a></h3><p class="own">' + said('posts') + '</p><p>' + Hx('SayAPostTextWithANameItsFirstLineIsItsTitleAndI3u8k', "A post: text with a name. Its first line is its title, and its hashtag is made from that line: “How to brew filter coffee” becomes {}. A hashtag names exactly one post.", (c('#HowToBrewFilterCoffee'))) + '</p><a class="n" href="' + urlOf('stats') + '">' + b('posts') + ' ' + esc(W('posts')) + '</a></div>'
        + '<div><span class="av">@</span><h3><a href="/@users">' + esc(W('users')) + '</a></h3><p class="own">' + said('users') + '</p><p>' + Hx('SayAUserAnyoneOrAnythingThatCanBeNamedAPersonAG2tmo', "A user: anyone or anything that can be named. A person, a group, a website, a field such as Email, even each type of link. One handle each.") + '</p><a class="n" href="' + urlOf('stats') + '">' + b('users') + ' ' + esc(W('users')) + '</a></div></div>'
        + '<p class="dim">' + Hx('SayANameIsALabelTheLedgerKeepsEveryReferenceByI16ix', "A name is a label. The ledger keeps every reference by its number, so a handle or a hashtag can change without breaking a single link.") + '</p>')
      + sec('links', Tx('SayFourKindsOfLink', "Four kinds of link"),
        '<p>' + Hx('SayALinkJoinsTwoThingsWithTwoThingsThereAreFour6nim', "A link joins two things. With two things there are four directions, and Mench has one kind of link for each.") + '</p>'
        + '<div class="matrix"><span aria-hidden="true"></span><span class="mh" aria-hidden="true">' + Hx('SayToAPost9bl7', "to a post") + ' <code>#</code></span><span class="mh" aria-hidden="true">' + Hx('SayToAUser23bk', "to a user") + ' <code>@</code></span>'
        + '<span class="mv" aria-hidden="true">' + Hx('SayFromAPost61zl', "from a post") + ' <code>#</code></span>' + cell('ideas') + cell('mentions') + '<span class="mv" aria-hidden="true">' + Hx('SayFromAUser3yqz', "from a user") + ' <code>@</code></span>' + cell('views') + cell('follows') + '</div>'
        + '<p class="dim">' + Hx('SayEachKindHasItsOwnTypesInAllATypeIsItselfAUse6bo7', "Each kind has its own types, {} in all. A type is itself a user on the ledger, so a new one can be added without changing the code. Every name in this table is the ledger's own.", (n(a.kinds.reduce((sum, k) => sum + k.types.length, 0)))) + ' <a class="u" href="' + urlOf('stats') + '">' + Hx('SaySeeEveryTypeWithItsCountOn1lky', "See every type with its count on {}.", (esc(W('stats')))) + '</a></p>')
      + sec('sequences', Tx('SayPostsThatLeadSomewhere', "Posts that lead somewhere"),
        '<p>' + Hx('SayWhenAPostReferencesAnotherPostThatPostBecome8cg5', "When a post references another post, that post becomes its next step. A few posts joined this way are a sequence, and a sequence can branch.") + '</p>'
        // the site's own tree to walk, as on a home page under @HomeTree; a site with nothing pinned gets the drawing instead
        + (aboutForest ? '<div class="grove inset" id="abtree"><div class="trail" aria-live="polite"></div><div class="canopy" role="group" aria-label="' + esc((word('HomeTree') || {}).about || SITE.name) + '" tabindex="-1"><svg class="edges" aria-hidden="true"></svg></div></div>'
          + '<p class="dim">' + Hx('SayTheseArePostsOnReadFromTheLedgerAsYouLookPre5j6u', "These are posts on {}, read from the ledger as you look. Press one to step to it; the list above the tree is the way you came.", esc(SITE.name)) + '</p>' : SEQ_FIG)
        + '<dl class="pts">' + pt(esc(W('start')) + ', then ' + esc(W('NextStep')), Tx('SayOpeningAPostPutsYouOnItsPathOneStepFillsTheP2s2a', "Opening a post puts you on its path. One step fills the page at a time."))
        + pt(Tx('SayChoices', "Choices"), Tx('SayAStepCanEndInOptionsAndEachOptionLeadsItsOwn9khh', "A step can end in options, and each option leads its own way."))
        + pt(esc(W('doc')), Tx('SayAnySequenceAlsoReadsFromTopToBottomAsASingle9em7', "Any sequence also reads from top to bottom as a single page, at {} followed by its hashtag.", (c(urlOf('doc') + '/'))))
        + pt(esc(W('sheet')), Tx('SayForItsAuthorWhoWentThroughItAndWhatEachPerso7r33', "For its author: who went through it, and what each person answered.")) + '</dl>'
        + (a.example ? '<p class="try">' + Hx('SayTryOne626d', "Try one:") + ' <a class="u" href="/' + esc(a.example.hashtag) + '">' + esc(a.example.title || '#' + a.example.hashtag) + '</a> <span class="dim">' + n(a.example.posts) + (a.example.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) + '</span></p>' : ''))
      + sec('writing', Tx('SayWritingAPost', "Writing a post"),
        '<p>' + Hx('SayTypeAsYouWouldAnywhereANameAfterOrBecomesALi90nv', "Type as you would anywhere. A name after {} or {} becomes a link, and one character in front of the sign says which type of link.", (c('@')), (c('#'))) + '</p>'
        + '<div class="spec"><pre class="typed" aria-label="' + Hx('SayAPostAsItIsTyped', "A post as it is typed") + '">' + Hx('SayHowToBrewFilterCoffee', "How to brew filter coffee") + '\n' + Hx('SaySixStepsAboutFourMinutes4lia', "Six steps, about four minutes.") + '\n<b class="at">' + EG.club + '</b>\n<b class="tg">' + EG.step + '</b>\n:<b class="at">' + EG.group + '</b></pre>'
        + '<ul class="refl" aria-label="' + Hx('SayWhatThatPostWritesToTheLedger', "What that post writes to the ledger") + '">' + wrote('#', '#HowToBrewFilterCoffee', 'the post', Tx('SayOneChainHoldsTheTextTheHashtagComesFromTheFi9q0h', "One chain holds the text. The hashtag comes from the first line."))
        + wrote('@', '@CoffeeClub', typeName('@', Tx('SayMention', "Mention")), Tx('SayThePostNamesTheClubAndShowsOnItsProfile20rc', "The post names the club, and shows on its profile."))
        + wrote('#', '#GrindTheBeans', typeName('#', 'Next'), Tx('SayThatPostBecomesTheNextStep8dz8', "That post becomes the next step."))
        + wrote(':@', '@Members', typeName(':@', Tx('SayIncludesAll1gaj', "Includes All")), Tx('SayOnlyPeopleUnderMembersMayOpenIt1xlj', "Only people under @Members may open it.")) + '</ul></div>'
        + '<p>' + Hx('SayBeforeAnythingIsPublishedThePageListsExactly98i6', "Before anything is published, the page lists exactly what will be written: one post, and one link for each reference.") + '</p>'
        + '<details class="allrefs"><summary>' + Hx('SayAllReferences4djn', "All {} references", n(marks)) + '</summary><div class="gcols"><div><h3>' + Hx('SayToAUser', "To a user") + '</h3><ul>' + refs('mentions') + '</ul></div><div><h3>' + Hx('SayToAPost', "To a post") + '</h3><ul>' + refs('ideas') + '</ul></div></div></details>')
      + sec('forms', Tx('SayFormsWhatAStepAsks7ecu', "Forms: what a step asks"),
        '<p>' + Hx('SayAStepOfASequenceCanAskItsReaderSomethingWhat370k', "A step of a sequence can ask its reader something. What it asks is a form, and a form is a user under {}: a post takes one by referencing it. The reader's answer is a link from them to the post, with the answer as its value, so every answer is on the ledger with everything else.", keyAt('posttype')) + '</p>'
        + keyList('forms') + '<p class="dim">' + Hx('SayTheAuthorOfASequenceGetsAARowForEachReaderAn6hq2', "The author of a sequence gets a {}: a row for each reader and a column for each question. Forms are counted, with how often each is used, on {}.", (esc(W('sheet'))), '<a class="u" href="' + urlOf('stats') + '">' + (esc(W('stats'))) + '</a>') + '</p>')
      + sec('tasks', Tx('SayTasks', "Tasks"),
        '<p>' + Hx('SayATaskIsAPostThatReferencesEverythingAboutItI14zm', "A task is a post that references {}. Everything about it is on the ledger like any other post: the people it names, the workspace it is in, when it is due ({}), and the posts it leads to, which are its steps. A post of steps is a template: every task that references it walks the same steps, with checks of its own.", keyAt('todo'), (c('@' + H('DueDate') + ' 2026-12-31'))) + '</p>'
        + '<dl class="pts">' + pt(Tx('SayFourStates', "Four states"), esc(['Pending', 'Working', 'Finished', 'Cancelled'].map(W).join(', ')) + '. Each is a type of link, written by whoever sets it, and the one it replaces is voided, so the history of a task is on the ledger: who took it on, who checked off each step, and when.')
        + pt(Tx('SayWorkspaces', "Workspaces"), Tx('SayAWorkspaceIsAUserPlacedUnderAGroupOfTasksIts2gqp', "A workspace is a user placed under {}: a group of tasks. Its maker and its members see its tasks, and so does anyone who follows it, for the tasks open to them.", keyAt('workspace')))
        + pt(Tx('SayYoursByWhenTheyAreDue8me6', "Yours, by when they are due"), '<a class="u" href="' + urlOf('tasks') + '">' + esc(W('tasks')) + '</a> ' + Hx('SayListsTheTasksYouWroteTheOnesThatNameYouAndTh9e6r', "lists the tasks you wrote, the ones that name you, and the ones in your workspaces: today, this week, later, past due, and with no date. A task opens with its steps to check off, its comments and its history."))
        + pt(Tx('SayPrivateWhenYouWant', "Private when you want"), Tx('SayTheLockWhenYouWriteKeepsATaskOrAPostToYouItA8tk4', "The lock, when you write, keeps a task or a post to you: it adds {} and your handle. Add others with {} too. A private task is read only by the people it names, and so are its comments.", (c(';@')), (c(';@')))) + '</dl>')
      + sec('media', Tx('SayPhotosAndVideo', "Photos and video"),
        '<p>' + Hx('SayEveryPhotoAndVideoOnMenchIsAUserOfItsOwnUnde8tw1', "Every photo and video on Mench is a user of its own, under {} or {}, named by the start of its SHA-256. A post shows one by referencing it on a line of its own; the rest of that line is its caption.", keyAt('image'), keyAt('video')) + '</p><dl class="pts">'
        + pt(Tx('SayWhereItIsReferenced', "Where it is referenced"), Tx('SayAPhotoStandsWhereItsPostReferencesItReferenc7jht', "A photo stands where its post references it. Referenced one after another, photos stand together as a grid; with words between them, each stands in its place."))
        + pt(Tx('SayCleanedAndKept', "Cleaned and kept"), Tx('SayAPhotoIsCleanedOfCameraDataBeforeItIsKeptThe1o99', "A photo is cleaned of camera data before it is kept. The same file sent twice is the same user. A press opens it large, with the others of its group a step away."))
        + pt(Tx('SayMadeByAI999c', "Made by AI"), Tx('SayPicturesAndVideoAnAIMakesForAnAnswerAreKeptT2bfk', "Pictures and video an AI makes for an answer are kept the same way, written by the version that made them, and counted on the answer: {}, {}.", keyAt('imagesmade'), keyAt('videoseconds'))) + '</dl>')
      + sec('ai', Tx('SayAskingAIManyAtOnce9lxu', "Asking AI, many at once"),
        '<p>' + Hx('SayAnAIOnMenchIsAUserLikeAnyOtherReferenceOneIn758h', "An AI on Mench is a user like any other. Reference one in a post and it answers in public, as a reply written by the exact version that answered. Reference more than one and each answers on its own, in the same shape, so the answers line up.") + '</p>'
        + (one ? '<div class="spec"><pre class="typed" aria-label="' + Hx('SayAPostThatAsksSeveralAIs24w9', "A post that asks several AIs") + '">' + Hx('SayWhichDatabaseSuitsAnAppendOnlyLedger5cij', "Which database suits an append-only ledger?") + '\n<b class="at">@' + esc(one.handle) + '</b>' + (two.newest ? '\n<b class="at">@' + esc(two.newest.handle) + '</b>' : '') + (allM ? '\n<b class="at">@' + esc(allM.handle) + '</b>' : '') + '</pre>'
          + '<ul class="refl" aria-label="' + Hx('SayWhoAnswersThatPost', "Who answers that post") + '">' + wrote('@', '@' + one.handle, Tx('SayAnAIApp1s9t', "an AI app"), Tx('SayItsNewestVersionThatYourKeyCanUseAnswers8vwz', "Its newest version that your key can use answers."))
          + (two.newest ? wrote('@', '@' + two.newest.handle, 'one version', Tx('SayAnswersWhateverIsNewestNameSeveralVersionsAn90v5', "{} answers, whatever is newest. Name several versions and each answers, to compare them.", esc(two.newest.name))) : '')
          + (allA ? wrote('@', '@' + allA.handle, allA.name, Tx('SayTheNewestVersionOfEveryAIAppYouHaveConnected5631', "The newest version of every AI app you have connected.")) : '')
          + (allM ? wrote('@', '@' + allM.handle, allM.name, Tx('SayEveryVersionOfEveryAIAppYouHaveConnected3tv5', "Every version of every AI app you have connected.")) : '') + '</ul></div>' : '')
        + '<dl class="pts">'
        + pt(Tx('SayInTheSameProtocol', "In the same protocol"), Tx('SayEachAnswerIsALeadPostThatRepliesToYoursAndLe1q80', "Each answer is a lead post that replies to yours and leads on to one post per idea. An idea can be answered, referenced or disputed on its own, and two AIs can be compared idea by idea. See {} and {}.", to('sequences', 'sequences'), to('links', 'links')))
        + pt(Tx('SayWithYourOwnKey', "With your own key"), Tx('SayYouConnectAnAIAppWithAKeyFromItsMakerTheKeyI76jv', "You connect an AI app with a key from its maker. The key is kept on the ledger as a private value: it is never shown again, to you included. You pay its maker for the answers, at the maker's price."))
        + (T ? pt(Tx('SayWhatItTookOnTheAnswer9qrw', "What it took, on the answer"), Hx('SayEveryAnswerReferencesAndWithTheCountsItsMake0a6x', "Every answer references {} and {} with the counts its maker reported, and a cost user in the currency its version is priced in{}. {} adds yours up, by app, version and month.", (c('@' + T.input.handle)), (c('@' + T.output.handle)), (T.costs.length ? ' (' + T.costs.map(x => c('@' + x.handle)).join(', ') + ')' : ''), '' + (T.answers ? Hx('SayOnThisLedgerTookTokensInAndOut8ar4', "{} on this ledger took {} tokens in and {} out.", n(T.answers) + (T.answers === 1 ? ' ' + Hx('SayAnswer3mty', "answer") : ' ' + Hx('SayAnswers40m8', "answers")), n(T.input.total), n(T.output.total)) + ' ' : '') + '<a class="u" href="' + urlOf('usage') + '">' + (esc(W('AIUsage'))) + '</a>')) : '')
        + pt(Tx('SayWhatItSees', "What it sees"), Tx('SayThePostItsPhotosAndVideosAndTheUsersAndPosts18w2', "The post, its photos and videos, and the users and posts around it. An answer to a limited post keeps the same limits: see {}.", to('privacy', 'who reads what'))) + '</dl>'
        + (bots.length ? '<p class="dim">' + Hx('SayTheListIsOnTheLedgerAndSoIsEveryVersion3hfi', "{}. The list is {} on the ledger, and so is every version.", (bots.map(x => at(x) + ' ' + n(x.versions) + (x.versions === 1 ? ' version' : ' versions')).join(' · ')), (c('@' + A.handle))) + '</p>' : ''))
      + sec('costs', Tx('SayWhatAICostsOnTheRecord2m4r', "What AI costs, on the record"),
        '<p>' + Hx('SayAnAIAnswerIsPaidForByTheMemberWhoAskedWithTh068z', "An AI answer is paid for by the member who asked, with their own key. So that you always know what your AI use costs, across every app and model, each answer says what it took on its own post, and the ledger adds it up.") + '</p>'
        + keyList('ai', ['aiusage', 'inputtokens', 'outputtokens', 'imagesmade', 'videoseconds', 'aicostusd', 'aicostcad', 'inputprice', 'outputprice', 'imageprice', 'videoprice', 'paymentcurrency'])
        + '<dl class="pts">' + pt(Tx('SayAtListPrice', "At list price"), Tx('SayTheCostIsWorkedOutAtTheMakersListPriceOnTheD3l9x', "The cost is worked out at the maker's list price on the day of the answer, from the prices on the ledger. A price change is a new link: answers already written keep what they cost."))
        + pt(Tx('SayOneTotalPerAnswer', "One total per answer"), Tx('SayWordsPicturesAndVideoAddUpToOneCostInTheCurr3nao', "Words, pictures and video add up to one cost, in the currency their models are priced in. Currencies are never added together."))
        + pt(Tx('SayYoursAndEveryones51qf', "Yours, and everyone's"), '<a class="u" href="' + urlOf('usage') + '">' + esc(W('AIUsage')) + '</a> ' + Hx('SayShowsYourOwnAnswersByAppVersionAndMonthShows66gr', "shows your own answers by app, version and month. {} shows the whole ledger by month.", '<a class="u" href="' + urlOf('monthlytokens') + '">' + (esc(W('MonthlyTokens'))) + '</a>'))
        + pt(Tx('SayYourMakersBillIsTheFinalWord25jx', "Your maker's bill is the final word"), Tx('SayCachingBatchPricesAndTaxesCanMakeABillDiffer0gz5', "Caching, batch prices and taxes can make a bill differ from the list price.")) + '</dl>')
      + sec('privacy', Tx('SayWhoReadsWhat', "Who reads what"),
        '<dl class="pts">' + pt(Tx('SayPostsAreOpen', "Posts are open"), Tx('SayAnyoneCanReadAPostUnlessItsAuthorLimitsIt6foy', "Anyone can read a post unless its author limits it."))
        + pt(Tx('SayALimitedPostIsKeptToItsReaders', "A limited post is kept to its readers"), Tx('SayOnlyItsAuthorAndThePeopleItsLimitsNameCanRea170w', "Only its author and the people its limits name can read a post with a limit on it: its words, and the words on its links. Not even the site's administrators. Its hashtag is made at random, so its name says nothing either. What anyone can see is that it is there, and whom it names: that is how the ledger knows who may open it."))
        + pt('<a class="u" href="' + urlOf('messages') + '">' + esc(W('Messages')) + '</a>', Tx('SayADirectOrGroupMessageIsAPostLimitedWithToThe6mem', "A direct or group message is a post limited with {} to the people in its chat, the sender among them. A chat is every such post that names the same people, oldest first. Photos and videos in a message are kept encrypted in the store of files, and open only for the people who may read it. The {} lines are not shown inside a message.", (c(';@')), (c(';@'))))
        + pt(Tx('SayPrivateInOnePress', "Private in one press"), Tx('SayWhenYouWriteTheLockAddsAndYourOwnHandleOnALi05aa', "When you write, the lock adds {} and your own handle on a line of its own: the post is limited, and only you read it, with anyone else you name with {}. It shuts by itself whenever a post names anyone or anything that limits it, and its hover says why and to whom. Press it again and the post is public.", (c(';@')), (c(';@'))))
        + pt(Tx('SayContactDetailsArePrivate', "Contact details are private"), Tx('SayAnEmailOrAPhoneNumberIsNeverShownInAListTheH9ztj', "An email or a phone number is never shown in a list, the history or a download: only its member reads it, and the site uses it to send sign-in codes."))
        + pt(Tx('SayYourActivityIsYours', "Your activity is yours"), Tx('SayTheListOfWhoViewedAPostIsShownToItsAuthorThe6if4', "The list of who viewed a post is shown to its author. The list of what you viewed is shown to you. Administrators of the site can see both."))
        + pt(Tx('SayNoPasswords', "No passwords"), Tx('SayYouSignInWithASixDigitCodeSentByEmailOrText96tz', "You sign in with a six-digit code sent by email or text.")) + '</dl>'
        + (LIM.length ? '<h3>' + Hx('SayLimitsWrittenOnThePost2cuv', "Limits, written on the post") + '</h3><p>' + Hx('SayAPostSaysWhoMayReadItWithAMarkInFrontOfAName5v8g', "A post says who may read it with a mark in front of a name: the ledger's restrictors. They are part of the post and stay in the open, so anyone can see that a post is limited, and by what, without seeing what it says.") + '</p>'
          + '<div class="gcols"><div><h3>' + Hx('SayByUsers', "By users") + '</h3><ul class="refl lims">' + lims('user') + '</ul></div><div><h3>' + Hx('SayByPosts', "By posts") + '</h3><ul class="refl lims">' + lims('post') + '</ul></div></div>'
          + (a.grant ? '<p><code class="mk">' + esc(a.grant.mark) + '</code> ' + Hx('SayNamesOneMemberWhoMayOpenALimitedPostWhatever9eam', "{} names one member who may open a limited post whatever its limits. It is how a member reads the AI answers to their own limited post.", at(a.grant)) + '</p>' : '')
          + '<p class="dim">' + Hx('SayALimitedPostOpensToItsAuthorToTheMembersItNa55uc', "A limited post opens to its author; to the members it names with {} or {}; to the members placed under a group it names with {}; and to the members placed under every group it names with {}. Not even the site's administrators can open it. The same marks narrow a {}.", (c(';@')), (esc(a.grant ? a.grant.name : Tx('SayAGrant4587', "a grant"))), (c(';@')), (c(':@')), to('search', 'search')) + '</p>' : ''))
      + sec('people', Tx('SayFollowingProfilesAndWhoToFollow5o5g', "Following, profiles and who to follow"),
        '<dl class="pts">' + pt(esc(W('Follow')), Tx('SayFollowingSomeoneIsALinkFromYouToThemAndTheir58q7', "Following someone is a link from you to them, and their posts come to you. Following an AI app is how it is connected: you are asked for its key."))
        + pt(esc(W('WhoToFollow')), Tx('SayAtTheFootOfTheMenuThreeAIAppsFirstUntilYouFo7a9v', "At the foot of the menu: three AI apps first, until you follow one, then people. People are drawn by lot, the better followed and the closer to you the likelier, and someone shown twice without a follow gives way to others. Each showing is written as a link from you, so the list keeps moving."))
        + pt(Tx('SayAProfile', "A profile"), Tx('SayItsTabsAreTheLedgersUserMenuAndItOpensOnTheF0lrz', "Its tabs are the ledger's user menu, {}, and it opens on the first with anything in it, in the order {} gives.", keyAt('sourcemenu'), keyAt('sourceloadingorder')))
        + pt(Tx('SayUnderAPost', "Under a post"), Tx('SayItsRepliesReferencesMentionsAndViewsTheLedge2jkb', "Its replies, references, mentions and views: the ledger's post menu, {}. Replies show the conversation above them.", keyAt('ideationmenu')))
        + pt(Tx('SayEveryHandleCanChange', "Every handle can change"), Tx('SayTheLedgerKeepsEveryReferenceByNumberAndTheCo4cgi', "The ledger keeps every reference by number, and the code finds the users it needs by the handle each was born with, so renaming anyone breaks nothing.")) + '</dl>')
      + sec('search', 'Search',
        '<p>' + Hx('SayOneBoxFindsPeopleSourcesAndPostsBeyondWordsI9wfh', "One box finds people, sources and posts. Beyond words, it reads the marks a post is limited with.") + '</p><dl class="pts">'
        + pt(c('"exact words"'), Tx('SayQuotesFindTheWordsExactlyAsWrittenSideBySide7ut8', "Quotes find the words exactly as written, side by side."))
        + pt(c('-word'), Tx('SayAMinusLeavesOutWhateverHoldsThatWord3oh0', "A minus leaves out whatever holds that word."))
        + pt(c('@name') + ' or ' + c('#name'), Tx('SayAtTheStartPeopleAndSourcesOnlyOrPostsOnly5x2t', "At the start: people and sources only, or posts only."))
        + pt(c(':@name') + ' ' + c(';@name') + ' ' + c(',@name') + ' ' + c('.@name'), Tx('SayOnlyWhatBelongsToAllOfTheseUsersToAnyOfThemT3dqq', "Only what belongs to all of these users, to any of them, to none of them, not to all of them: the people under them, and the posts that reference them or that they wrote. With {} the same four marks narrow to the posts joined to a post.", (c('#')))) + '</dl>'
        + '<p class="row"><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a><a class="btn line" href="' + urlOf('names') + '">' + esc(W('NameSearch')) + '</a></p>')
      + sec('languages', Tx('SayLanguages', "Languages"),
        '<p>' + Hx('SayALanguageIsAUserTooTheLedgerListsOfThemUnder7pf1', "A language is a user too: the ledger lists {} of them under {}. English is assumed and is never written. A post in any other language references its language. Where its author did not, the reference is added before the post is written, so the ledger always says which language a post is in.", n(G.count), (c('@' + G.handle))) + '</p>'
        + '<dl class="pts">' + pt(Tx('SaySaidBesideTheTime', "Said beside the time"), Tx('SayAPostThatIsNotInEnglishShowsItsLanguageNextT34uf', "A post that is not in English shows its language next to when it was written, and the language's own page lists every post in it."))
        + pt(Tx('SayYoursToCorrect', "Yours to correct"), Tx('SayReferenceALanguageYourselfEnglishIncludedAnd76br', "Reference a language yourself, English included, and nothing is added or changed."))
        + pt(Tx('SayTranslatedWithYourOwnAI89cp', "Translated with your own AI"), Tx('SayAMemberWithAnAIAppConnectedCanHaveAnyOpenPos8r55', "A member with an AI app connected can have any open post put into another language with their own key. The translation is published by the version that made it: it replies to the post, references {} and its language, names who asked, and says what it cost. A post lists its translations, and a language that already has one opens it at no cost.", keyAt('translation')))
        + pt(Tx('SayReadWithoutAI3o4d', "Read without AI"), Tx('SayTheLanguageOfANewPostIsWorkedOutOnTheServerF40on', "The language of a new post is worked out on the server, from the words alone, without any AI: Mench pays for no AI.")) + '</dl>'
        + (G.used.length ? '<p class="dim">' + Hx('SayOnThisLedgerNow9vx1', "On this ledger now: {}.", (G.used.map(x => at(x) + ' ' + n(x.posts)).join(' · '))) + '</p>' : ''))
      + sec('ledger', Tx('SayOneLedger', "One ledger"),
        '<p>' + Hx('SayEveryPostEveryLinkAndEveryViewIsOneRecordCal1z7d', "Every post, every link and every view is one record, called a chain, written after the one before it. Once written, a chain is never changed or deleted: the database itself refuses to.") + '</p>'
        + chainFig(a)
        + '<dl class="pts">' + pt(Tx('SayNothingIsErased', "Nothing is erased"), Tx('SayAnEditIsANewVersionARemovalIsANewChainThatVo87e5', "An edit is a new version. A removal is a new chain that voids an earlier one. {} chains have been voided, and every one of them is still there to read.", b('voided')))
        + pt(Tx('SayOneWayIn', "One way in"), Tx('SayOneFunctionWritesEveryChainOneAtATimeAndAGua5u7q', "One function writes every chain, one at a time, and a guard in the database refuses to change or delete one. A correction is a new chain."))
        + pt(Tx('SayItReadsFast', "It reads fast"), Tx('SayThreeTablesHoldThePostsUsersAndLinksAsTheySt2gfo', "Three tables hold the posts, users and links as they stand now. They are a convenience: drop them and they rebuild from the ledger.")) + '</dl>'
        + '<h3>' + Hx('SayWhatAChainHolds', "What a chain holds") + '</h3><p>' + Hx('SayEveryChainHasTheSameFewFieldsWhetherItWrites9ate', "Every chain has the same few fields, whether it writes a post, a user, a link or a void. That is all the ledger is.") + '</p><dl class="pts">'
        + pt(c('id') + ' and ' + c('time'), Tx('SayItsNumberOneMoreThanTheChainBeforeItAndWhenI2bnt', "Its number, one more than the chain before it, and when it was written."))
        + pt(c('domain'), Tx('SayTheSiteItWasWrittenOnAPostMadeOnOneSiteIsThe4wj8', "The site it was written on. A post made on one site is the same post on every other."))
        + pt(c('creator'), Tx('SayTheUserWhoWroteItAMemberASiteOrTheAIVersionT2lpq', "The user who wrote it: a member, a site, or the AI version that answered. Every change can be traced to who made it."))
        + pt(c('type'), Tx('SayWhatKindOfChainItIsAUserAPostAVoidOrOneOfThe54sq', "What kind of chain it is: a user, a post, a void, or one of the types of link. A type is itself a user."))
        + pt(c('user_in') + ', ' + c('user_out') + ', ' + c('post_in') + ', ' + c('post_out'), Tx('SayWhatALinkJoinsTwoOfTheseAreFilledAndWhichTwo1f58', "What a link joins: two of these are filled, and which two says the kind of link. A post or a user names itself in the first of them when it is edited."))
        + pt(c('num') + ' and ' + c('value'), Tx('SayAPlaceInAListAndWordsAPostsTextAUsersHandleA4ez4', "A place in a list, and words: a post's text, a user's handle and name, an answer, a price, a caption. A value is written as it reads. A private one (a key, a draft, an email) is never shown in a list: only its owner, and the part of Mench that uses it, read it."))
        + pt(c('voids'), Tx('SayTheEarlierChainThisOneReplacesOrRemovesTheEa278h', "The earlier chain this one replaces or removes. The earlier one stays, to read."))
        + '</dl>'
        + '<p class="row"><a class="btn line" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a><a class="btn line" href="' + urlOf('stats') + '">' + b('chains') + '&nbsp;' + esc(W('ideachains')) + '</a></p>')
      + sec('keys', Tx('SayTheUsersThatRunIt', "The users that run it"),
        '<p>' + Hx('SayMenchsLogicIsNotHiddenInItsCodeTheListsItRea5p8q', "Mench's logic is not hidden in its code. The lists it reads, the measures it keeps and the menus it draws are users on the ledger, with links between them, and changing one changes the site. These are the ones that matter most, with how many users each lists and how many posts reference it, read live.") + '</p>'
        + (a.keys || []).map(g => '<h3>' + esc(KEY_GROUP[g.group] || g.group) + '</h3>' + keyList(g.group)).join(''))
      + sec('sites', Tx('SayManySitesOneLedger5rij', "Many sites, one ledger"),
        '<p>' + Hx('SayAWebsiteIsAUserTooPointADomainAtMenchAndThat704x', "A website is a user too. Point a domain at Mench and that user's name, picture and background become its home page, and the posts it pins become its feed.") + '</p>'
        + '<p>' + Hx('SayYouAreOnNowSitesAreNamedOnThisLedgerSoAPostO8w3x', "You are on {} now. {} sites are named on this ledger, so a post or a handle made on one is the same post and the same handle on every other.", '<b>' + esc(SITE.name) + '</b>', b('sites')) + '</p>'
        + '<dl class="pts">' + pt(Tx('SayWhatASiteIsMadeOf', "What a site is made of"), Tx('SayItsNamePictureAndBackgroundAreItsUsersItsHom4j9o', "Its name, picture and background are its user's. Its home page is the posts it pins, or, for a site listed under {}, a tree of posts to walk. The address its email comes from is the value of its link under {}.", keyAt('hometree'), keyAt('emailus')))
        + pt(Tx('SayItsOwnMembersOneLedger5jkb', "Its own members, one ledger"), Tx('SayMembersSignInOnAnySiteWithTheSameCodeByEmail06sx', "Members sign in on any site with the same code by email or text. What they write is written with the site's name on the chain, and read everywhere."))
        + pt(Tx('SayItsOwnAdministrators', "Its own administrators"), Tx('SayASitesAdministratorsCanSeeWhatIsLimitedToOth1m44', "A site's administrators can see what is limited to others on it, and act on many users or posts at once.")) + '</dl>')
      + sec('apps', Tx('SayApps', "Apps"),
        '<p>' + Hx('SayAnAppIsAPageThatReadsTheLedgerInItsOwnWayEac68vy', "An app is a page that reads the ledger in its own way. Each app is a user under {}, so the list of apps is on the ledger too.", (c('@apps'))) + '</p>'
        + '<dl class="pts">' + pt('<a class="u" href="' + urlOf('stats') + '">' + esc(W('stats')) + '</a>', Tx('SayTheLedgerInNumbersByKindAndTypeCountedLive8vyy', "The ledger in numbers, by kind and type, counted live."))
        + pt('<a class="u" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a>', Tx('SayEveryChainNewestFirstWithWhatEachOneHolds09qd', "Every chain, newest first, with what each one holds."))
        + pt(esc(W('doc')), Tx('SayAPostAndEverythingItLeadsToAsOnePageAt34d8', "A post and everything it leads to as one page, at {}.", (c(urlOf('doc') + '/hashtag'))))
        + pt(esc(W('JSON')), Tx('SayTheSameAsDataAt35qf', "The same as data, at {}.", (c(urlOf('json') + '/hashtag'))))
        + pt(esc(W('sheet')), Tx('SayForAPostsAuthorItsMembersAndTheirAnswersAsAT5ze9', "For a post's author: its members and their answers as a table, at {}.", (c(urlOf('sheet') + '/hashtag'))))
        + pt('<a class="u" href="' + urlOf('treelister') + '">' + esc(W('TreeLister')) + '</a>, <a class="u" href="' + urlOf('flattentree') + '">' + esc(W('FlattenTree')) + '</a>, <a class="u" href="' + urlOf('treeinfo') + '">' + esc(W('DiscoveryTreeInfo')) + '</a>', Tx('SayThePostsThatStartATreeAnyTreeAsOneFlatListAn0pfc', "The posts that start a tree; any tree as one flat list; and what the ledger holds about it: its posts, levels, authors, walks and replies."))
        + pt('<a class="u" href="' + urlOf('postdupes') + '">' + esc(W('IdeaDuplicates')) + '</a>, <a class="u" href="' + urlOf('postorphans') + '">' + esc(W('IdeaOrphaned')) + '</a>, <a class="u" href="' + urlOf('userdupes') + '">' + esc(W('SourceDuplicates')) + '</a>, <a class="u" href="' + urlOf('userorphans') + '">' + esc(W('SourceOrphaned')) + '</a>', Tx('SayHousekeepingReadLivePostsAndUsersThatSayTheS5mue', "Housekeeping, read live: posts and users that say the same, and the ones linked to nothing."))
        + pt('<a class="u" href="' + urlOf('monthlytokens') + '">' + esc(W('MonthlyTokens')) + '</a>, <a class="u" href="' + urlOf('usage') + '">' + esc(W('AIUsage')) + '</a>', Tx('SayWhatAIAnswersTookAndCostTheWholeLedgerByMont4310', "What AI answers took and cost: the whole ledger by month, and your own by app and version."))
        + pt('<a class="u" href="' + urlOf('iconsearch') + '">' + esc(W('IconSearch')) + '</a>', Tx('SayTheIconsUsersWearAsCoversToSearch28g6', "The icons users wear as covers, to search.")) + '</dl>'
        + '<p class="dim">' + Hx('SayWhatAnAppAsksForBeforeItOpensAPostAUserOrNot9hu2', "What an app asks for before it opens, a post, a user or nothing, is on the ledger too: {}.", keyAt('appinputs')) + '</p>'
        + '<p><a class="u" href="' + urlOf('apps') + '">' + Hx('SayTheThatAreLive3s6x', "{}: the {} that are live.", (esc(W('apps'))), b('apps')) + '</a></p>')
      + sec('machines', Tx('SayForMachines', "For machines"),
        '<p>' + Hx('SayMenchIsWrittenToBeReadByProgramsAndAIsAsEasi22tn', "Mench is written to be read by programs and AIs as easily as by people.") + '</p><dl class="pts">'
        + pt('<a class="u" href="/llms.txt" target="_blank" rel="noopener">' + Hx('SayLlmsTxt6wsl', "/llms.txt") + '</a>', Tx('SayAShortGuideToTheSiteForLanguageModelsWhatMen3l6z', "A short guide to the site for language models: what Mench is and where to read more."))
        + pt('<a class="u" href="/about.md" target="_blank" rel="noopener">' + Hx('SayAboutMd44u3', "/about.md") + '</a>', Tx('SayThisPageAsPlainTextEveryNameAndNumberReadLiv7zmu', "This page as plain text, every name and number read live from the ledger."))
        + pt('<a class="u" href="/api.md" target="_blank" rel="noopener">' + Hx('SayApiMd9ytq', "/api.md") + '</a>', Tx('SayMenchIntroducedToAIModelsAndBotsAsAProtocolW0shc', "Mench introduced to AI models and bots as a protocol: what it is for, how a post is written, and every endpoint of the API with an example."))
        + pt('<a class="u" href="' + urlOf('api') + '">' + esc(W('API')) + '</a>', Tx('SayReadAndWriteTheLedgerFromYourOwnCodeAtWithAK2cr4', "Read and write the ledger from your own code at {}, with a key you make there. Reading what is open needs no key.", (c('/api/v1'))))
        + pt(c(urlOf('json') + '/hashtag'), Tx('SayAPostAndEverythingItLeadsToAsData10gu', "A post and everything it leads to, as data."))
        + pt(Tx('SayTheDataBehindEveryPage', "The data behind every page"), Tx('SayEveryPageIsDrawnFromAnAnswerOfTheServersOwnI47sm', "Every page is drawn from an answer of the server's own, in JSON, from the same ledger anyone can check."))
        + pt(Tx('SayTheProtocolInAPost', "The protocol in a post"), Tx('SayAPostIsPlainTextATitleLineThenWordsWithAndAn9wbp', "A post is plain text: a title line, then words, with {} and {} and one mark in front of a sign for the type of link. An AI that can write text can write Mench.", (c('@handle')), (c('#hashtag')))) + '</dl>')
      + sec('words', Tx('SayTheWordsMenchUses23x4', "The words Mench uses"),
        '<dl class="pts gloss">'
        + pt(Tx('SayChain', "Chain"), Tx('SayOneRecordOnTheLedgerAUserAPostALinkOrAVoidHa95ne', "One record on the ledger: a user, a post, a link or a void, hashed over the one before it."))
        + pt(Tx('SayNode', "Node"), Tx('SayAUserOrAPostWhatLinksJoinANodeIsWrittenByOne7s3s', "A user or a post: what links join. A node is written by one chain, and each edit is one more."))
        + pt(Tx('SayLink', "Link"), Tx('SayAChainThatJoinsTwoNodesAUserToAUserAUserToAP1yhr', "A chain that joins two nodes: a user to a user, a user to a post, a post to a user, or a post to a post."))
        + pt(Tx('SayVoid', "Void"), Tx('SayAChainThatReplacesOrRemovesAnEarlierOneNothi4zpi', "A chain that replaces or removes an earlier one. Nothing on the ledger is ever erased."))
        + pt('Handle', Tx('SayAUsersNameAfterItCanChangeTheLedgerKeepsEver4ig1', "A user's name after {}. It can change; the ledger keeps every reference by number.", (c('@'))))
        + pt('Hashtag', Tx('SayAPostsNameAfterMadeFromWhatItIsAboutItNamesE55ng', "A post's name after {}, made from what it is about. It names exactly one post.", (c('#'))))
        + pt(Tx('SayMark', "Mark"), Tx('SayOneCharacterInFrontOfOrThatSaysWhichTypeOfLi1wdw', "One character in front of {} or {} that says which type of link a reference writes, such as {} for a limit.", (c('@')), (c('#')), (c(':@'))))
        + pt(Tx('SayKindAndType', "Kind and type"), Tx('SayTheFourDirectionsALinkCanRunAreItsKindsEachK6585', "The four directions a link can run are its kinds; each kind has its types, and each type is a user."))
        + pt(Tx('SayValue', "Value"), Tx('SayTheWordsALinkCarriesTheRestOfTheLineAfterARe096v', "The words a link carries: the rest of the line after a reference, an answer, a price, a caption."))
        + pt(Tx('SaySequence', "Sequence"), Tx('SayPostsThatLeadOnToOneAnotherWalkedOneStepAtAT9thn', "Posts that lead on to one another. Walked one step at a time, read as one document, or listed flat."))
        + pt(Tx('SayForm', "Form"), Tx('SayWhatAStepAsksOfItsReaderAChoiceWordsANumberA3ta9', "What a step asks of its reader: a choice, words, a number, a date, a file, a task."))
        + pt(Tx('SayRestrictor', "Restrictor"), Tx('SayAMarkThatLimitsWhoMayReadAPostOrNarrowsASear97rx', "A mark that limits who may read a post, or narrows a search, by the users or posts it names."))
        + pt(Tx('SaySite', "Site"), Tx('SayAUserThatADomainPointsAtManySitesShareOneLed03y3', "A user that a domain points at. Many sites share one ledger."))
        + pt('App', Tx('SayAPageThatReadsTheLedgerInItsOwnWayEachIsAUse6ufc', "A page that reads the ledger in its own way. Each is a user under {}.", keyAt('apps')))
        + pt(Tx('SayAIAppAndVersion7zo5', "AI app and version"), Tx('SayAMakersAIAndEachOfItsModelsAsUsersAMemberCon46in', "A maker's AI, and each of its models, as users. A member connects an app with their own key."))
        + pt(Tx('SayKey', "Key"), Tx('SayAnAIMakersKeyAMemberConnectsWithItIsKeptAsAP9mzi', "An AI maker's key a member connects with. It is kept as a private value and never shown again."))
        + pt(Tx('SayPrivateValue', "Private value"), Tx('SayAValueThatIsNeverShownInAListTheHistoryOrADo4vt5', "A value that is never shown in a list, the history or a download: contact details, keys, drafts. The fields that hold one are listed under @PrivateValues."))
        + pt(Tx('SayPulse', "Pulse"), Tx('SayTheNewestChainsNumberEveryOpenPageListensToI9ob5', "The newest chain's number. Every open page listens to it and redraws what changed.")) + '</dl>')
      + sec('faq', Tx('SayQuestionsPeopleAsk', "Questions people ask"),
        '<dl class="pts">'
        + pt(Tx('SayDoINeedAnAIKeyToUseMench5flh', "Do I need an AI key to use Mench?"), Tx('SayNoReadingWritingFollowingSequencesFormsAndSe8wbx', "No. Reading, writing, following, sequences, forms and search need nothing but an account. A key is only for asking an AI, translating with one, or having one make pictures and video, and then it is your own key, paid to its maker."))
        + pt(Tx('SayWhyDoesMenchNotPayForAIItself9noq', "Why does Mench not pay for AI itself?"), Tx('SaySoThatNothingOnMenchHasToBePaidForBySellingA5jah', "So that nothing on Mench has to be paid for by selling attention, data or advertising. Each member decides which AIs to use and what to spend, and every cost is written where they can see it."))
        + pt(Tx('SayCanAnyoneReadMyAIKey7b89', "Can anyone read my AI key?"), Tx('SayNoItIsTriedWithItsMakerThenKeptOnTheLedgerAs10e4', "No. It is tried with its maker, then kept on the ledger as a private value. The page that connected it never sees it again, and it is never sent to a browser or written to a log. You can change or remove it at any time."))
        + pt(Tx('SayWhoCanSeeWhatAnAIAnsweredMe7s0l', "Who can see what an AI answered me?"), Tx('SayTheSamePeopleWhoCanReadYourPostAnAnswerToAnO5vh8', "The same people who can read your post. An answer to an open post is open; an answer to a limited post keeps its limits and names you, so you can read it."))
        + pt(Tx('SayCanICompareTwoVersionsOfTheSameAI3i40', "Can I compare two versions of the same AI?"), Tx('SayYesReferenceEachVersionsUserInOnePostOrAndEa8cxw', "Yes. Reference each version's user in one post, or {}, and each answers in a reply of its own, in the same shape, with what it cost.", (allM ? c('@' + allM.handle) : 'all of them')))
        + pt(Tx('SayWhatHappensWhenIEditOrRemoveSomething5p52', "What happens when I edit or remove something?"), Tx('SayANewChainIsWrittenThatReplacesOrVoidsTheOldO7tja', "A new chain is written that replaces or voids the old one. The old one stays on the ledger, so the history of anything can be read, and its hashes still check."))
        + pt(Tx('SayCanITakeMyPostsElsewhere5cyz', "Can I take my posts elsewhere?"), Tx('SayYourPostsAreOnAnOpenLedgerInAPlainFormatAndE36ee', "Your posts are on an open ledger in a plain format, and every sequence is available as data. Mench can run under your own domain, and a copy of the code reads any other copy's ledger."))
        + pt(Tx('SayHowDoIAddSomethingNewToMench5dzz', "How do I add something new to Mench?"), Tx('SayMuchOfItIsDataNotCodeANewTypeOfLinkANewFormA2wok', "Much of it is data, not code: a new type of link, a new form, a new AI version and its price, a new app, a new language, are users and links on the ledger. Anything else is in the open-source code.")) + '</dl>')
      + sec('source', Tx('SayNoOwner', "No owner"),
        '<p>' + Hx('SayMenchHasNoCentralOwnerAndNoProfitMotiveNothi0o1s', "Mench has no central owner and no profit motive. Nothing here is tuned to keep you scrolling, nothing is advertised to you, and nothing about you is sold. The code that sent you this page is public under the AGPL-3.0 licence, and the ledger is open to read and to check.") + '</p>'
        + '<dl class="pts">' + pt(Tx('SayRunYourOwn', "Run your own"), Tx('SayReadTheCodeRunACopyOrForkItAndMakeItYoursACo08sp', "Read the code, run a copy, or fork it and make it yours. A copy that keeps the ledger's format can read any other copy's ledger."))
        + pt(Tx('SayCheckItYourself', "Check it yourself"), Tx('SayEveryChainCarriesTheHashOfTheOneBeforeItSoAn48gb', "Every chain carries the hash of the one before it, so anyone can walk the {} and see that nothing was changed.", to('ledger', 'ledger')))
        + pt(Tx('SayPayOnlyForWhatYouUse', "Pay only for what you use"), Tx('SayAnAnswersWithYourOwnKeyAtItsMakersPriceMench3rra', "An {} answers with your own key, at its maker's price. Mench adds nothing to it and keeps no key it can read.", to('ai', 'AI'))) + '</dl>'
        + '<p class="row"><a class="btn line" href="https://github.com/askmench/webapp" target="_blank" rel="noopener">' + Hx('SaySourceCodeOnGitHub59g8', "Source code on GitHub") + '</a><a class="btn line" href="/about.md" target="_blank" rel="noopener">' + Hx('SayThisPageAsPlainText', "This page as plain text") + '</a></p>')
      + sec('status', Tx('SayWhereThingsStand', "Where things stand"),
        '<p>' + Hx('SayMenchHasRunSince2017InDecember2026ItMovedToN2llh', "Mench has run since 2017. In December 2026 it moved to new code on the same ledger, and the pieces are being connected one at a time.") + '</p>'
        + '<dl class="pts">' + pt(Tx('SayWorkingNow', "Working now"), esc(a.works.join(', ')) + '.') + pt(Tx('SayComingBackNext', "Coming back next"), esc(a.soon.join(', ')) + '.') + '</dl>'
        + '<p class="row">' + start + '</p>')
      + '</article>';
  }
  let aboutShape = '', aboutForest = null, spy = null;
  const shapeOfAbout = a => JSON.stringify([a.kinds.map(k => [k.name, k.about, k.types.map(t => [t.name, t.mark])]), a.example, a.works, a.soon, (a.ai || {}).apps, (a.limits || []).map(x => [x.name, x.mark]), (a.languages || {}).count]);
  async function aboutTick() {
    if (document.hidden || route()[0] !== 'about') return;
    const a = await ask('/api/about');
    if (!a || route()[0] !== 'about') return;
    if (shapeOfAbout(a) !== aboutShape) return render();     // a kind or a type was renamed, or the example changed: draw the page again
    paint(aboutValues(a));
    const fig = $('chainfig'); if (fig && fig.dataset.at !== String(a.last.id)) fig.outerHTML = chainFig(a);
  }
  // The row of parts under the title: a press goes to that part, and the part being read is the one marked.
  function watchParts() {
    if (spy) { spy(); spy = null; }
    const chips = [...document.querySelectorAll('.jump [data-jump]')], parts = [...document.querySelectorAll('.about section[id]')];
    if (!chips.length || !parts.length) return;
    let due = false, on = '';
    const look = () => {
      due = false;
      const line = (chips[0].closest('.head') || chips[0]).getBoundingClientRect().bottom + 56;       // a little under the title bar, where a part lands when it is jumped to
      let now = parts[0].id;
      for (const part of parts) if (part.getBoundingClientRect().top <= line) now = part.id;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) now = parts[parts.length - 1].id;
      if (now === on) return;
      on = now;
      for (const chip of chips) {
        if (chip.dataset.jump !== now) { chip.removeAttribute('aria-current'); continue; }
        chip.setAttribute('aria-current', 'true');
        const strip = chip.parentElement; strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
      }
    };
    const heard = () => { if (!due) { due = true; requestAnimationFrame(look); } };
    window.addEventListener('scroll', heard, { passive: true });
    spy = () => window.removeEventListener('scroll', heard);
    look();
  }
  document.addEventListener('click', e => {
    const chip = e.target.closest('[data-jump]'), part = chip && $(chip.dataset.jump);
    if (!part) return;
    e.preventDefault();
    history.replaceState(null, '', '#' + chip.dataset.jump);
    part.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- the ledger: its numbers for everyone, and for administrators every chain (the History app) ----------
     The app @history shows what the ledger holds and its latest hash. An administrator also gets the ledger itself there, chain by
     chain, newest first. The list goes on by itself as the reader scrolls. It is narrowed and ordered from the bar above
     it, and what was asked for is in the address (?kind= type= not= site= by= up= down= left= right= user= post= from= to=
     state= q= order=), so a narrowed list can be bookmarked and sent. A chain opens in place to show every field it has,
     and its hash is checked there, in the browser. Its address followed by a number is one chain on its own. Every five seconds an open page
     asks for what was written since, and shows it.
     The app (@history), the fields of a chain (the users under @ideachains), the kinds, and the words Sort By and Filter By
     are users on the ledger: each is shown under its own name and icon, in the ledger's order. So are the words for leaving
     types out (@ExcludesAny) and the list of types that can be left out in one press (@HiddenTransaction). */
  const LG_KEYS = ['kind', 'type', 'not', 'site', 'by', 'up', 'down', 'left', 'right', 'user', 'post', 'from', 'to', 'state', 'q', 'order', 'at'];
  const LG_AT = ['by', 'up', 'down', 'user'], LG_TAG = ['left', 'right', 'post'];     // the filters that name a user, and the ones that name a post
  const LG_ORDERS = [['new', 'id', 'newest first'], ['old', 'id', 'oldest first'], ['late', 'time', 'latest first'], ['early', 'time', 'earliest first'], ['long', 'value', 'longest first']];
  const lg = { open: false, rows: new Map(), users: {}, posts: {}, types: {}, fields: [], nodes: [], kinds: [], sites: [], lists: [], out: [], tip: 0, pulse: '', order: 'new', again: '', seq: 0 };
  const lgParams = () => { const sp = new URLSearchParams(location.search), p = {}; for (const k of LG_KEYS) { const v = (sp.get(k) || '').trim(); if (v) p[k] = v; } return p; };
  const lgHref = p => { const s = new URLSearchParams(p).toString(); return urlOf('ledger') + (s ? '?' + s : ''); };
  // The types left out (?not=, with commas between), and the same address with one more left out or one let back in.
  const lgNot = p => String(p.not || '').split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean);
  const lgWithout = (p, ref, back) => {
    const q = { ...p }, rest = lgNot(p).filter(x => x.toLowerCase() !== String(ref).toLowerCase());
    if (!back) rest.push(String(ref));
    delete q.at; delete q.not;
    return rest.length ? { ...q, not: rest.join(',') } : q;
  };
  // What the server is asked: the same, with each day turned into the instant it starts or ends where the reader is.
  function lgQuery(p, extra) {
    const s = new URLSearchParams(p), day = (v, add) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3] + add).toISOString() : ''; };
    for (const [k, add] of [['from', 0], ['to', 1]]) if (p[k]) { const t = day(p[k], add); if (t) s.set(k, t); else s.delete(k); }
    for (const k in extra || {}) s.set(k, extra[k]);
    return '/api/chains?' + s.toString();
  }
  // What came with a batch is kept, so a chain can be drawn again when it is opened.
  function lgKeep(r, start) {
    if (start) { lg.rows.clear(); lg.users = {}; lg.posts = {}; lg.types = {}; lg.tip = 0; lg.out = (r.on || {}).not || []; }
    Object.assign(lg.users, r.users); Object.assign(lg.posts, r.posts); Object.assign(lg.types, r.types);
    for (const k of ['fields', 'nodes', 'kinds', 'sites', 'lists']) if (r[k]) lg[k] = r[k];
    for (const row of r.rows) lg.rows.set(row.id, row);
    if (r.tip > lg.tip) lg.tip = r.tip;
  }
  // A field of a chain as the ledger has it: its name, and its icon. A field the ledger does not list is not shown.
  const lgField = key => lg.fields.find(f => f.key === key), lgName = key => (lgField(key) || {}).name || key;
  const lgTime = us => new Date(Number(String(us).slice(0, -3) || 0));
  const lgUser = id => { const u = lg.users[id]; return u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(u[0]) + '</a>' : '<span class="gone" title="' + Hx('SayThisUserIsNoLongerOnTheLedger', "This user is no longer on the ledger") + '">@' + esc(id) + '</span>'; };
  const lgPost = id => { const h = lg.posts[id]; return h ? '<a class="tag" href="/' + esc(h) + '">#' + esc(h) + '</a>' : '<span class="gone" title="' + Hx('SayThisPostWasRemoved', "This post was removed") + '">#' + esc(id) + '</span>'; };
  const lgChain = id => '<a class="cid" href="' + urlOf('ledger') + '/' + esc(id) + '">' + esc(id) + '</a>';
  // A user chain holds a handle, a picture, a name and a bio, one to a line.
  const lgProfile = r => { const l = String(r.value || '').split('\n'), u = lg.users[r.ui] || [];
    return r.value === undefined ? { handle: u[0] || String(r.ui), name: u[1] || '', cover: u[2] || '', bio: '' } : { handle: l[0].replace(/^@/, ''), cover: l[1] || '', name: l[2] || '', bio: l.slice(3).join('\n').trim() }; };
  // The filled places of a link, in the direction its kind reads.
  const LG_SLOTS = { follows: ['ui', 'uo', 'pi', 'po'], views: ['ui', 'pi', 'po', 'uo'], mentions: ['pi', 'ui', 'po', 'uo'], ideas: ['pi', 'po', 'ui', 'uo'] };
  const lgSlots = (r, t) => (LG_SLOTS[t.kind] || LG_SLOTS.views).filter(k => r[k] !== null).map(k => k[0] === 'u' ? lgUser(r[k]) : lgPost(r[k])).join('<i class="to">→</i>');
  // One chain as a line: what it is, between what, its type, who wrote it and where, and when. Its type is named as the ledger names it.
  function chainRow(r, opened, alone) {
    const t = lg.types[r.type] || { name: '', mark: '', icon: '', kind: '' }, when = lgTime(r.us);
    let badge, title, sub = '';
    if (r.is === 'user') {
      const v = lgProfile(r), u = lg.users[r.ui];
      badge = avatar(v); sub = v.bio;
      title = (u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(v.handle) + '</a>' : '<span class="gone">@' + esc(v.handle) + '</span>') + (v.name ? '<span class="nm">' + esc(v.name) + '</span>' : '');
    } else if (r.is === 'post') {
      badge = '<span class="av sq">#</span>'; sub = r.text || '';
      title = '<span class="tt">' + esc(r.title || String(r.value || '').split('\n')[0]) + '</span>' + lgPost(r.pi);
    } else if (r.is === 'void') {
      badge = '<span class="av sq dark">×</span>';
      title = '<span class="tt">' + Hx('SayVoids0du4', "Voids {}", lgChain(r.voids)) + '</span>';
    } else {
      badge = '<span class="av sq soft">' + (t.mark ? esc(t.mark) : typeIcon({ icon: t.icon }) || esc((t.name || '?').slice(0, 1))) + '</span>';
      sub = r.value || ''; title = lgSlots(r, t);
    }
    const site = (lg.users[r.site] || [])[1] || (lg.users[r.site] || [])[0] || '';
    const facts = [lgUser(r.by), esc(site), '<span title="' + esc(lgName('id')) + '">' + r.id + '</span>'].filter(Boolean).join(' · ');
    const flags = (r.voidedBy !== null ? '<em class="out" title="' + Hx('SayChainReplacedOrRemovedIt45p6', "Chain {} replaced or removed it", esc(r.voidedBy)) + '">' + Hx('SayVoided0cqr', "voided") + '</em>' : '')
      + (r.voids !== null && r.is !== 'void' ? '<em title="' + Hx('SayItTookThePlaceOfChain5yrj', "It took the place of chain {}", esc(r.voids)) + '">' + Hx('SayReplaces69gj', "replaces {}", esc(r.voids)) + '</em>' : '');
    return '<details class="chain' + (alone ? ' one' : '') + '" data-chain="' + r.id + '"' + (opened ? ' open' : '') + '><summary>' + badge + '<div><div class="who"><b>' + title + '</b><span title="' + esc(when.toLocaleString()) + '">' + ago(when) + '</span></div>'
      + '<div class="ctx">' + via({ name: t.name || String(r.type), mark: r.is === 'link' ? t.mark : '' }) + '<span class="dim">' + facts + '</span>' + flags + '</div>'
      + (r.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : r.empty ? '<div class="val dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</div>' : sub ? '<div class="val">' + esc(sub) + '</div>' : '')
      + '</div></summary><div class="cbody">' + (opened ? chainBody(r, alone) : '') + '</div></details>';
  }
  // Every field of one chain, each under the name the ledger gives it, in the ledger's order. Drawn when the chain is opened.
  function chainBody(r, alone) {
    const t = lg.types[r.type] || { name: '' }, when = lgTime(r.us), utc = when.toISOString().replace(/\.\d+Z$/, '.' + String(r.us).padStart(6, '0').slice(-6) + 'Z');
    const stored = (sign, x) => ' <code class="dim" title="' + Hx('SayHowTheLedgerStoresIt', "How the ledger stores it") + '">' + sign + esc(x) + '</code>';
    const user = x => lgUser(x) + ((lg.users[x] || [])[1] ? ' <span class="dim">' + esc(lg.users[x][1]) + '</span>' : '') + stored('@', x), post = x => lgPost(x) + stored('#', x);
    const show = {
      id: () => '<b>' + r.id + '</b>' + (alone ? '' : ' <a class="btn line small" href="' + urlOf('ledger') + '/' + r.id + '">' + Hx('SayOpenOnItsOwn', "Open on its own") + '</a>'),
      voids: () => [r.voids === null ? '' : 'Voids ' + lgChain(r.voids) + ' <span class="dim">which it ' + (r.is === 'void' ? 'removes' : 'replaces') + '</span>', r.voidedBy === null ? '' : 'Voided by ' + lgChain(r.voidedBy)].filter(Boolean).join('<br>'),
      time: () => esc(when.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })) + ' <code class="dim" title="' + Hx('SayTheTimeOnTheChainInUTCToTheMicrosecond9dtr', "The time on the chain, in UTC, to the microsecond") + '">' + esc(utc) + '</code>',
      type: () => via({ name: t.name || '', mark: t.mark }) + stored('@', r.type) + (DIR[t.kind] ? ' <span class="dim">' + DIR[t.kind] + '</span>' : ''),
      site: () => user(r.site), by: () => user(r.by),
      ui: () => r.ui === null ? '' : user(r.ui), uo: () => r.uo === null ? '' : user(r.uo), pi: () => r.pi === null ? '' : post(r.pi), po: () => r.po === null ? '' : post(r.po),
      num: () => r.num === null ? '' : '<code>' + esc(r.num) + '</code>',
      value: () => r.hidden ? '<span class="dim">' + icon('lock') + ' ' + Hx('SayAPrivateValueItIsKeptOnTheLedgerAndIsNotShow5c1o', "A private value. It is kept on the ledger and is not shown here.") + '</span>'
        : r.value === undefined ? (r.empty ? '<span class="dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</span>' : '')
        : '<pre>' + esc(r.value) + '</pre>' + (r.cut ? '<a class="at" href="' + urlOf('ledger') + '/' + r.id + '">' + Hx('SayTheValueGoesOnOpenTheChainOnItsOwnToReadAllO5mzf', "The value goes on. Open the chain on its own to read all of it.") + '</a>' : '') + '<span class="sub">' + n(r.size) + (r.size === 1 ? ' ' + Hx('SayByte3kza', "byte") : ' ' + Hx('SayBytes0viy', "bytes")) + '</span>',
    };
    // the same chain, looked for from each of its fields: one press narrows the list to the chains that share it (what is left out stays left out)
    const stay = !alone && lgParams().not ? { not: lgParams().not } : {};
    const u = x => (lg.users[x] || [])[0], p = x => lg.posts[x], near = [], add = (label, q) => near.push('<a href="' + esc(lgHref({ ...q, ...stay })) + '">' + esc(label) + '</a>');
    if (lgField('type')) add(lgName('type') + ': ' + (t.name || r.type), { type: r.type });
    if (lgField('site') && u(r.site)) add(lgName('site') + ': ' + (lg.users[r.site][1] || u(r.site)), { site: u(r.site) });
    if (lgField('by') && u(r.by)) add(lgName('by') + ': @' + u(r.by), { by: u(r.by) });
    for (const [key, name] of [['ui', 'up'], ['uo', 'down']]) if (lgField(key) && r[key] !== null && u(r[key])) add(lgName(key) + ': @' + u(r[key]), { [name]: u(r[key]) });
    for (const [key, name] of [['pi', 'left'], ['po', 'right']]) if (lgField(key) && r[key] !== null && p(r[key])) add(lgName(key) + ': #' + p(r[key]), { [name]: p(r[key]) });
    for (const x of new Set([r.ui, r.uo].filter(x => x !== null && u(x)))) add(W('users') + ': @' + u(x), { user: u(x) });
    for (const x of new Set([r.pi, r.po].filter(x => x !== null && p(x)))) add(W('posts') + ': #' + p(x), { post: p(x) });
    // and the other way: one press leaves this chain's type out of the list being read, or every type of a list the ledger keeps it in
    const base = alone ? {} : lgParams(), off = new Set(alone ? [] : lg.out.map(x => String(x.id))), out = [];
    if (lgField('type') && !off.has(String(r.type))) out.push('<a href="' + esc(lgHref(lgWithout(base, r.type))) + '">' + esc(lgName('type') + ': ' + (t.name || r.type)) + '</a>');
    for (const l of lg.lists) if (l.types.includes(r.type) && !off.has(String(l.id))) out.push('<a href="' + esc(lgHref(lgWithout(base, l.id))) + '"' + (l.about ? ' title="' + esc(l.about) + '"' : '') + '>' + coverIcon(l.cover) + ' ' + esc(l.name) + '</a>');
    return '<dl>' + lg.fields.map(f => { const html = show[f.key] ? show[f.key]() : ''; return html === '' ? '' : '<dt' + (f.about ? ' title="' + esc(f.about) + '"' : '') + '>' + coverIcon(f.cover) + ' ' + esc(f.name) + '</dt><dd>' + html + '</dd>'; }).join('') + '</dl>'
      + (near.length ? '<div class="near"><span>' + pic('FilterBy') + ' ' + esc(W('FilterBy')) + '</span>' + near.join('') + '</div>' : '')
      + (out.length ? '<div class="near out"><span>' + esc(W('ExcludesAny')) + '</span>' + out.join('') + '</div>' : '');
  }
  async function chainOpened(d) {
    const r = lg.rows.get(Number(d.dataset.chain)), body = d.querySelector('.cbody');
    if (r && body && !body.firstChild) body.innerHTML = chainBody(r, d.classList.contains('one'));
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.chain') && d.open) chainOpened(d); }, true);

  // The numbers at the top, each under the name the ledger gives what it counts, and the line under them.
  const since = t => { const a = ago(t); return a === 'now' ? 'just now' : a ? a + ' ago' : ''; };          // nothing is said of a time this clock has not reached
  const lgLast = l => !l.last ? Tx('SayNoChainHasBeenWrittenYet4c3y', "No chain has been written yet.") : Hx('SayTheLatestIsChain8qkl', "The latest is chain {}.", '<code>' + esc(l.last.id) + '</code>' + (since(l.last.time) ? Hx('SayWritten4v6e', ", written {}", since(l.last.time)) : ''));
  function lgSummary(l) {
    const tile = (key, handle) => '<a href="/@' + esc(H(handle)) + '"' + ((word(handle) || {}).about ? ' title="' + esc(word(handle).about) + '"' : '') + '><b data-n="' + key + '">' + n(l[key]) + '</b>' + esc(W(handle)) + '</a>';
    return '<div class="lsum"><div class="tiles">' + tile('chains', 'ideachains') + tile('users', 'users') + tile('posts', 'posts') + tile('links', 'links') + '</div>'
      + '<p class="hint"><span class="pulse"></span>' + Hx('SayOneChainOfRecordsEachWrittenAfterTheOneBefor97rs', "One chain of records, each written after the one before it and never changed once written.") + ' <span data-last>' + lgLast(l) + '</span>'
      + '</p></div>';
  }
  // The bar over the list. First what a chain is: users, posts and the kinds of link, as chips. Then, behind one button, a
  // filter for each field the ledger lists, in its order. What is on shows as chips that can be taken off one by one.
  function lgFilters(p, r) {
    const drop = (...keys) => { const q = { ...p }; for (const k of [...keys, 'at']) delete q[k]; return q; };
    const chip = (x, q, on) => '<a data-keep href="' + esc(lgHref(q)) + '"' + (on ? ' aria-current="true"' : '') + (x.about ? ' title="' + esc(x.about) + '"' : '') + '>' + esc(x.name) + '</a>';
    const typeName = id => { const node = lg.nodes.find(x => String(x.id) === String(id)); if (node) return node.name; for (const k of lg.kinds) for (const t of k.types) if (String(t.id) === String(id)) return (t.mark ? t.mark + ' ' : '') + t.name; return String(id); };
    const siteOf = h => lg.sites.find(s => s.handle.toLowerCase() === String(h || '').toLowerCase()), o = r.on || {};
    const at = k => '@' + String(o[k] || p[k]).replace(/^@/, ''), tag = k => '#' + String(o[k] || p[k]).replace(/^#/, '');
    const on = [p.type ? ['type', lgName('type') + ': ' + typeName(p.type)] : null, p.site ? ['site', lgName('site') + ': ' + ((siteOf(p.site) || {}).name || p.site)] : null,
      p.by ? ['by', lgName('by') + ': ' + at('by')] : null, p.up ? ['up', lgName('ui') + ': ' + at('up')] : null, p.down ? ['down', lgName('uo') + ': ' + at('down')] : null,
      p.left ? ['left', lgName('pi') + ': ' + tag('left')] : null, p.right ? ['right', lgName('po') + ': ' + tag('right')] : null,
      p.user ? ['user', W('users') + ': ' + at('user')] : null, p.post ? ['post', W('posts') + ': ' + tag('post')] : null,
      p.q ? ['q', lgName('value') + ': “' + p.q + '”'] : null, p.from ? ['from', lgName('time') + ' from ' + p.from] : null, p.to ? ['to', lgName('time') + ' to ' + p.to] : null,
      p.state === 'live' || p.state === 'voided' ? ['state', lgName('voids') + ': ' + (p.state === 'live' ? 'no' : 'yes')] : null, p.at ? ['at', lgName('id') + ' from ' + p.at] : null,
      // a type left out, each taken back on its own (a whole list left out shows among the chips above instead)
      ...(o.not || []).filter(x => !lg.lists.some(l => l.id === x.id)).map(x => ['not', lgName('type') + ', ' + W('ExcludesAny') + ': ' + (typeName(x.id) === String(x.id) ? x.name : typeName(x.id)), lgWithout(p, x.ref, true)])].filter(Boolean);
    const whole = lg.lists.map(l => { const now = (o.not || []).find(x => x.id === l.id); return chip({ name: W('ExcludesAny') + ': ' + l.name, about: l.about }, lgWithout(p, now ? now.ref : l.id, !!now), !!now); }).join('');
    const text = (name, hint, list) => '<input class="field" name="' + name + '" value="' + esc(p[name] || '') + '" placeholder="' + hint + '" autocomplete="off" autocapitalize="off" spellcheck="false"' + (list ? ' list="' + list + '"' : '') + '>';
    const pick = (name, opts) => '<select class="field" name="' + name + '">' + opts + '</select>', opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (String(cur || '') === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>';
    const date = name => '<input class="field" type="date" name="' + name + '" value="' + esc(p[name] || '') + '">';
    const siteNow = (siteOf(p.site) || {}).handle || p.site || '';
    // the control each field is narrowed with; a field without one (a number, a hash) is not offered
    const control = {
      id: f => [[f.name, '<input class="field" name="chain" inputmode="numeric" placeholder="' + Hx('SayItsNumber4hn3', "its number") + '" autocomplete="off">']],
      voids: f => [[f.name, pick('state', opt('', Tx('SayAny', "Any"), p.state) + opt('live', Tx('SayNoItStillStands4avo', "No: it still stands"), p.state) + opt('voided', Tx('SayYesALaterChainVoidedIt4u5r', "Yes: a later chain voided it"), p.state))]],
      time: f => [[f.name + ', from', date('from')], [f.name + ', to', date('to')]],
      type: f => [[f.name, pick('type', opt('', Tx('SayAny', "Any")) + lg.nodes.map(x => opt(x.id, x.name, p.type)).join('') + lg.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name, p.type)).join('') + '</optgroup>').join(''))],
        // one more type to leave out each time one is chosen here; what is left out shows below, and comes back one at a time
        [f.name + ', ' + W('ExcludesAny'), pick('out', opt('', Tx('SayNone', "None")) + lg.lists.map(l => opt(l.id, l.name)).join('') + lg.nodes.map(x => opt(x.id, x.name)).join('') + lg.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name)).join('') + '</optgroup>').join(''))]],
      site: f => [[f.name, pick('site', opt('', Tx('SayAny', "Any")) + lg.sites.map(s => opt(s.handle, s.name, siteNow)).join('') + (siteNow && !siteOf(siteNow) ? opt(siteNow, siteNow, siteNow) : ''))]],
      by: f => [[f.name, text('by', '@handle', 'lgusers')]], ui: f => [[f.name, text('up', '@handle', 'lgusers')]], uo: f => [[f.name, text('down', '@handle', 'lgusers')]],
      pi: f => [[f.name, text('left', '#hashtag', 'lgposts')]], po: f => [[f.name, text('right', '#hashtag', 'lgposts')]],
      value: f => [[f.name, text('q', 'words in it, three letters or more')]] };
    const panel = lg.fields.flatMap(f => control[f.key] ? control[f.key](f).map(([label, html]) => '<label' + (f.about ? ' title="' + esc(f.about) + '"' : '') + '><span>' + coverIcon(f.cover) + ' ' + esc(label) + '</span>' + html + '</label>') : []).join('');
    return '<form class="lgf" data-lgf>'
      + '<div class="chips">' + chip({ name: Tx('SayAll', "All") }, drop('kind', 'type'), !p.kind && !p.type) + [...lg.nodes.filter(x => x.key !== 'void'), ...lg.kinds].map(x => chip(x, { ...drop('type'), kind: x.key }, p.kind === x.key)).join('') + whole + '</div>'
      + '<div class="lgbar"><button type="button" class="btn line small" data-lgopen aria-expanded="' + lg.open + '" aria-controls="lgpanel">' + pic('FilterBy') + esc(W('FilterBy')) + (on.length ? ' <b class="cnt">' + on.length + '</b>' : '') + '</button>'
      + '<label class="ord"><span>' + pic('SortBy') + esc(W('SortBy')) + '</span>' + pick('order', LG_ORDERS.map(([v, key, way]) => opt(v, lgName(key) + ', ' + way, p.order || 'new')).join('')) + '</label></div>'
      + '<div class="lgpanel" id="lgpanel"' + (lg.open ? '' : ' hidden') + '>' + panel
      + '<datalist id="lgusers"></datalist><datalist id="lgposts"></datalist>'
      + '<div class="row"><button class="btn small">' + esc(W('Search')) + '</button>' + (on.length || p.kind || p.not ? '<a class="btn line small" data-keep href="' + urlOf('ledger') + '">' + Hx('SayClearAll', "Clear all") + '</a>' : '') + '</div></div>'
      + (on.length ? '<div class="chips on">' + on.map(([k, label, without]) => '<a data-keep href="' + esc(lgHref(without || drop(k))) + '" title="' + Hx('SayTakeThisFilterOff', "Take this filter off") + '" aria-label="' + Hx('SayTakeThisFilterOff1n6v', "{}. Take this filter off", esc(label)) + '">' + esc(label) + ' <i>×</i></a>').join('') + '</div>' : '')
      + '</form>';
  }
  // How many chains the list holds in all, asked for apart so the list itself is not kept waiting.
  async function lgCount(p) {
    const mine = ++lg.seq, r = await ask(lgQuery(p, { count: 1 })), out = $('lgtotal');
    if (mine !== lg.seq || !out || !r || r.total === undefined) return;
    out.textContent = n(r.total) + ' ' + W('ideachains');
  }
  const lgEmpty = (p, r) => r.missing && r.missing.length ? empty(Tx('SayNothingByThatName', "Nothing by that name"), r.missing.map(x => x[0] === '@' ? Tx('SayNobodyIsCalled', "Nobody is called") + ' ' + x : Tx('SayNoPostIsCalled', "No post is called") + ' ' + x).join('. ') + '.')
    : empty(Tx('SayNothingHere', "Nothing here"), Object.keys(p).length ? Tx('SayNoChainOnTheLedgerMatchesThisTakeAFilterOffT3png', "No chain on the ledger matches this. Take a filter off to see more.") : Tx('SayTheLedgerHoldsNoChainYet17je', "The ledger holds no chain yet."));
  const lgClosed = () => '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsForAdministrators4zop', "{} is for administrators", (esc(W('history')))) + '</b>' + Hx('SayItShowsTheLedgerChainByChain95oe', "It shows the ledger chain by chain.") + (ME ? '' : '<br><br><a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>') + '</div>';
  async function ledgerPage() {
    const p = lgParams(), [l, r] = await Promise.all([get('/ledger.json'), get(lgQuery(p))]);      // the server says whether this reader gets the list
    const side = '<span class="btns"><a class="btn line small" href="' + urlOf('stats') + '">' + esc(W('stats')) + '</a><a class="btn line small" href="' + urlOf('apps') + '">' + esc(W('apps')) + '</a></span>';
    lg.pulse = '';
    if (r.locked) {                                          // the numbers alone: the list is for administrators
      document.title = W('history') + ' | ' + SITE.name;
      ready = () => { live = setInterval(lgTick, 5000); };
      return appHead('history', side) + lgSummary(l);
    }
    lgKeep(r, true); lg.order = r.order;
    document.title = W('history') + ' | ' + SITE.name;
    ready = () => {
      live = setInterval(lgTick, 5000); lgCount(p);
      const el = lg.again && document.querySelector('.lgf [name="' + lg.again + '"]');     // the field being used keeps the caret when the list is drawn again
      lg.again = '';
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* a date or a list has no caret */ } }
    };
    const timed = (r.order === 'late' || r.order === 'early') && (p.from || p.to) && !['late', 'early'].includes(p.order || '');
    return appHead('history', side) + lgSummary(l) + lgFilters(p, r)
      + '<div class="sample lgnote"><span>' + icon('lock') + ' ' + Hx('SayOnlyAdministratorsSeeThisListEmailsPhoneNumb8pg0', "Only administrators see this list. Emails, phone numbers and other private values are never shown in it.") + (timed ? ' ' + Hx('SayWithDatesSetTheListFollowsTheTimeEachChainCa2c9c', "With dates set, the list follows the time each chain carries.") : '') + '</span><b id="lgtotal"></b></div>'
      + '<div id="chains">' + (r.rows.length ? r.rows.map(x => chainRow(x)).join('') : lgEmpty(p, r)) + '</div>'
      + (r.more ? moreAt(lgQuery(p, { before: r.more }), 'chains') : '');
  }
  // One chain on its own, shown whole.
  async function chainPage(id) {
    const r = await get('/api/chains?id=' + id);
    const top = (title, extra) => '<div class="head"><h1><a href="' + urlOf('ledger') + '" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a><span>' + esc(title) + '</span>' + (extra || '') + '</h1></div>';
    if (r.locked) { document.title = W('history') + ' | ' + SITE.name; return top(W('history')) + lgClosed(); }
    lgKeep(r, true);
    const c = r.rows[0], title = lgName('id') + ' ' + id;
    document.title = title + ' | ' + SITE.name;
    if (!c) return top(title) + empty(Tx('SayDoesNotExist4ivq', "{} does not exist", title), Tx('SayTheLedgerHoldsNoChainWithThisNumber4l3v', "The ledger holds no chain with this number."));
    ready = () => { const d = document.querySelector('details.chain'); if (d) chainOpened(d); };
    const step = (to, label) => to === null || to === undefined ? '' : '<a class="btn line small" href="' + urlOf('ledger') + '/' + to + '">' + label + '</a>';
    return top(title, '<span class="btns">' + step(c.before, Tx('SayBefore', "Before")) + step(c.next, Tx('SayAfter', "After")) + '</span>') + chainRow(c, true, true)
      + '<div class="note"><a class="btn line small" href="' + esc(lgHref({ at: id })) + '">' + pic('history') + esc(W('history')) + '</a><span class="dim">' + Hx('SayTheListStartingAtThisChain0yuq', "The list, starting at this chain.") + '</span></div>';
  }
  // Staying current: when the ledger has moved, the numbers are read again and whatever was written since is asked for.
  // Read newest first and near the top, the new chains simply arrive; otherwise the reader is told and decides.
  async function lgTick() {
    if (document.hidden || route()[0] !== 'ledger' || route()[1]) return;
    const beat = await ask('/api/pulse');
    if (!beat || beat.v === lg.pulse) return;
    lg.pulse = beat.v;
    const p = lgParams(), at = turn, box = $('chains'), [l, r] = await Promise.all([ask('/ledger.json'), box && lg.tip ? ask(lgQuery(p, { after: lg.tip })) : null]);
    if (at !== turn || route()[0] !== 'ledger') return;
    if (r && r.locked) return render();                     // signed out meanwhile: the list is no longer this reader's to see
    if (l) {
      for (const el of document.querySelectorAll('.lsum [data-n]')) { const text = n(l[el.dataset.n]); if (el.textContent !== text) { el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
      const last = document.querySelector('.lsum [data-last]');
      if (last) last.innerHTML = lgLast(l);
    }
    const fresh = r && r.rows ? r.rows.filter(x => !lg.rows.has(x.id)) : [];
    if (!box || !box.isConnected || !fresh.length) return;
    if (lg.order === 'new' && !r.more && window.scrollY < 400 && !p.at) {
      lgKeep(r);
      if (!box.querySelector('details.chain')) box.innerHTML = '';
      box.insertAdjacentHTML('afterbegin', fresh.map(x => chainRow(x)).join(''));
      for (const x of fresh) { const d = box.querySelector('[data-chain="' + x.id + '"]'); if (d) d.classList.add('new'); }
      lgCount(p);
    } else if (!document.querySelector('[data-fresh]')) {
      const b = document.createElement('button');
      b.className = 'fresh'; b.type = 'button'; b.setAttribute('data-fresh', ''); b.textContent = Tx('SayNewChainsWereWrittenShowTheLatest6f1d', "New chains were written. Show the latest");
      $('main').prepend(b);
    }
  }
  // The filters: a list or a date applies as soon as it is chosen, a typed field when Enter is pressed or the field is left.
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-lgf]')) return;
    e.preventDefault();
    const d = new FormData(f), chain = String(d.get('chain') || '').replace(/\D/g, ''), p = {}, now = lgParams();
    if (chain) return go(urlOf('ledger') + '/' + chain);
    for (const k of LG_KEYS) { const v = String(d.get(k) || '').trim().replace(LG_TAG.includes(k) ? /^#/ : LG_AT.includes(k) ? /^@/ : /^$/, ''); if (v && !(k === 'order' && v === 'new')) p[k] = v; }
    for (const k of ['user', 'post']) if (now[k]) p[k] = now[k];      // these two come with the address (the History of a user, of a post) and stay until taken off
    const outs = [...new Set([...lgNot(now), String(d.get('out') || '').trim()].filter(Boolean))];      // what is left out stays too, with the one just chosen
    if (outs.length) p.not = outs.join(','); else delete p.not;
    if (now.kind && !p.type) p.kind = now.kind;             // the kind is chosen with the chips; choosing a type takes its place
    if (lgHref(p) === lgHref(now)) return;
    // once this press or tap has run its course: the field the reader is in, if they are still in one, is where the caret goes back to
    setTimeout(() => { const el = document.activeElement; lg.again = el && el.closest && el.closest('[data-lgf]') ? el.name || '' : ''; }, 0);
    go(lgHref(p), true);
  });
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-lgf]'); if (f && e.target.name !== 'chain') f.requestSubmit(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lgopen]'); if (!b) return;
    lg.open = !lg.open; b.setAttribute('aria-expanded', String(lg.open)); $('lgpanel').hidden = !lg.open;
  });
  let lgt = 0;
  document.addEventListener('input', e => {                 // names offered while typing, from the same place the writing page asks
    const el = e.target, sign = LG_TAG.includes(el.name) ? '#' : LG_AT.includes(el.name) ? '@' : '';
    if (!sign || !el.closest('[data-lgf]')) return;
    clearTimeout(lgt);
    lgt = setTimeout(async () => {
      const typed = el.value.trim().replace(/^[@#]/, ''), list = $(sign === '@' ? 'lgusers' : 'lgposts');
      if (!list || typed.length < 2) return;
      const items = await ask('/api/suggest?sign=' + encodeURIComponent(sign) + '&q=' + encodeURIComponent(typed)) || [];
      if ($(list.id) === list) list.innerHTML = items.map(i => '<option value="' + esc(sign + i.name) + '">' + esc(i.title || '') + '</option>').join('');
    }, 160);
  });

  /* ---------- writing a post ---------- */
  const BLANK = () => ({ text: '', hashtag: '', edit: null, tag: '', poll: null });
  let draft = BLANK();                                      // kept while you move around the site, so a half-written post is not lost
  const TRIGGER = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9._]{0,40})$/;
  const sg = { open: false, items: [], at: 0, from: 0, seq: 0, timer: 0 };
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(120, ta.scrollHeight + 2) + 'px'; };
  const trigger = ta => { if (ta.selectionStart !== ta.selectionEnd) return null; const upto = ta.value.slice(0, ta.selectionStart), m = TRIGGER.exec(upto); return m ? { sign: m[3], q: m[4], from: upto.length - m[4].length } : null; };
  function closeSug() { sg.open = false; sg.items = []; sg.seq++; const box = $('sug'); if (box) { box.hidden = true; box.innerHTML = ''; } }
  const tip = text => '<li class="tip">' + text + '</li>';
  async function suggest(ta) {
    const t = trigger(ta), box = $('sug');
    if (!box) return;
    if (!t) return closeSug();
    sg.from = t.from;
    if (!t.q) { sg.items = []; sg.open = true; sg.seq++; box.innerHTML = tip(t.sign === '@' ? Tx('SayTypeANameToFindAUser1qz8', "Type a name to find a user.") : Tx('SayTypeToFindAPostAHashtagNobodyHasYetStartsANe41x9', "Type to find a post. A hashtag nobody has yet starts a new post.")); box.hidden = false; return; }
    const mine = ++sg.seq;
    let items = []; try { items = await get('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)) || []; } catch (e) { /* no suggestions this time */ }
    const now = $('ta') && trigger($('ta'));
    if (mine !== sg.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // a newer keystroke has taken over
    sg.items = items; sg.at = 0; sg.open = true;
    const free = t.sign === '#' && /^[A-Za-z0-9]+$/.test(t.q) && /[A-Za-z]/.test(t.q) && !items.some(i => i.name.toLowerCase() === t.q.toLowerCase());
    box.innerHTML = items.map((i, k) => '<li role="option" id="sug' + k + '" data-k="' + k + '"' + (k === 0 ? ' aria-selected="true"' : '') + '>'
        + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>')
        + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : '#' + i.name) + '</b><span>' + esc(i.sign === '@' ? '@' + i.name : i.title) + '</span></div></li>').join('')
      + (free ? tip(Hx('SayIsFreePublishingStartsItAsANewPost7t5k', "{} is free. Publishing starts it as a new post.", '<b>#' + esc(t.q) + '</b>')) : '')
      + (!items.length && !free ? tip(t.sign === '@' ? Tx('SayNobodyByThatNameItWillStayAsPlainText2z89', "Nobody by that name. It will stay as plain text.") : Tx('SayNoPostByThatName3kjx', "No post by that name.")) : '');
    box.hidden = false;
  }
  const suggestSoon = ta => { clearTimeout(sg.timer); sg.timer = setTimeout(() => suggest(ta), 110); };
  function pick(k) {
    const ta = $('ta'), i = sg.items[k];
    if (!ta || !i) return;
    ta.setRangeText(i.name + ' ', sg.from, ta.selectionStart, 'end');
    draft.text = ta.value; closeSug(); grow(ta); planSoon(); ta.focus();
  }
  function insert(mark) {                                   // put @, # or a prefixed reference where the caret is, then offer names
    const ta = $('ta'); if (!ta) return;
    const at = ta.selectionStart, lead = at && !/[\s(\[{"']$/.test(ta.value.slice(0, at)) ? ' ' : '';
    ta.setRangeText(lead + mark, at, ta.selectionEnd, 'end');
    draft.text = ta.value; ta.focus(); grow(ta); suggest(ta);
  }
  // What publishing would write: every reference the server recognised, with the type of link it becomes.
  let planTimer = 0, planSeq = 0;
  const planSoon = () => { clearTimeout(planTimer); planTimer = setTimeout(plan, 350); };
  async function plan() {
    const box = $('plan'), ta = $('ta');
    if (!box || !ta) return;
    const c = $('count'); if (c) c.textContent = ta.value.length > 15000 ? n(ta.value.length) + ' / 20,000' : '';
    if (!ta.value.trim()) { planSeq++; box.innerHTML = ''; upPreview([]); $('tag').placeholder = Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line"); lockSeen = []; lockSync(''); return; }
    const mine = ++planSeq;
    let r; try { r = await post('/api/preview', { text: fullText(ta.value), edit: draft.edit }); } catch (e) { return; }
    if (mine !== planSeq || !$('plan')) return;
    if (!r.ok) { box.innerHTML = '<p class="warn">' + esc(r.error || Tx('SayThePreviewDidNotLoad', "The preview did not load")) + '</p>'; return; }
    $('tag').placeholder = r.hashtag || Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line");
    lockSeen = r.refs.filter(x => x.limit).map(x => ({ mark: x.prefix + x.sign + x.name, type: x.type })); lockSync(ta.value);
    upPreview(r.refs);
    const made = new Set(r.refs.filter(x => x.creates).map(x => x.name.toLowerCase())).size, links = r.refs.length;
    const added = r.refs.filter(x => x.state === 'new').length, s = (k, word) => '<b>' + k + ' ' + word + (k === 1 ? '' : 's') + '</b>';
    const line = r.editing ? Tx('SaySavingWritesANewVersionOfThePost29yk', "Saving writes a new version of the post{}.", (added || r.removes.length ? ', ' + [added ? 'adds ' + s(added, 'link') : '', r.removes.length ? 'removes ' + s(r.removes.length, 'link') : ''].filter(Boolean).join(' and ') : ' and leaves its ' + s(links, 'link') + ' as they are'))
      : Mx('SayPublishingWrites1PostToTheLedger1ls0', "Publishing writes <b>1 post</b>{} to the ledger{}.", (links ? ' ' + Hx('SayAnd6w2e', "and {}", s(links, 'link')) : ''), (made ? Hx('SayAndStarts3ghx', ", and starts {}", s(made, 'new post')) : ''));
    const item = (x, gone) => '<li' + (gone ? ' class="gone"' : '') + '><code class="mk">' + esc(x.prefix + x.sign) + '</code><div>'
      + (x.creates || gone ? '<b>' + esc(x.sign + x.name) + '</b>' : '<a href="/' + (x.sign === '@' ? '@' : '') + esc(x.name) + '" target="_blank" rel="noopener"><b>' + esc(x.sign + x.name) + '</b></a>') + ' <span class="dim">' + esc(x.type) + '</span>'
      + (gone ? '<em class="out">' + Hx('SayRemoved99zp', "removed") + '</em>' : x.creates ? '<em>' + Hx('SayNewPost1gwa', "new post") + '</em>' : x.state === 'new' ? '<em>' + Hx('SayNewLink5kxp', "new link") + '</em>' : '')
      + (x.value ? '<br><span class="val">' + esc(x.value) + '</span>' : x.title && x.title !== x.name ? '<br><span class="dim">' + esc(x.title) + '</span>' : '') + '</div>'
      + (x.id ? '<code class="dim" title="' + Hx('SayHowTheLedgerStoresIt', "How the ledger stores it") + '">' + esc(x.sign + x.id) + '</code>' : '') + '</li>';
    box.innerHTML = '<p class="sum">' + line + '</p>' + (links || r.removes.length ? '<ul class="refl">' + r.refs.map(x => item(x)).join('') + r.removes.map(x => item(x, true)).join('') + '</ul>' : '')
      + r.problems.map(p => '<p class="warn">' + esc(p) + '</p>').join('')
      + (r.language ? '<p class="hint" data-lang>' + Hx('SayThisReadsAsSoIsReferencedWhenItIsPublishedIf9tzn', "This reads as {}, so {} is referenced when it is published. If that is wrong, reference the right language yourself, or @English.", esc(r.language.name), '<b>@' + esc(r.language.handle) + '</b>') + '</p>' : '')
      + (r.refs.some(x => x.sign === '@' && x.value) ? '<p class="hint">' + Hx('SayAfterAnReferenceThatOpensALineTheRestOfThatL99du', "After an @ reference that opens a line, the rest of that line is kept with the link as well as shown in the post.") + '</p>' : '');
  }
  /* References from the writing bar (Shervin, 9 December). Four buttons beside the upload, each opening one short menu right
     under itself: the links to a user (@), the links to a post (#), the form builder (the poll among its entries) and the
     AI apps with their versions. They replace the one panel that held all four behind three dots. A form's settings are
     not in its menu: they open under the bar once the form is in the text. Every entry is read from the ledger: the marks
     from its type tree, the forms and the AI apps from its own lists. */
  let refRead = null, refHeld = null;
  // What the menus list is kept in this browser as well, so they open at once from the first press, and read afresh behind
  // them each time the page is loaded (Shervin, 10 December): only the marks and the forms' settings, nothing of the member's own
  const refData = () => {
    if (refRead) return refRead;
    let kept = null; try { kept = JSON.parse(localStorage.getItem('mench.refs') || 'null'); } catch (e) { kept = null; }
    if (kept && !(kept.s && Array.isArray(kept.s.kinds))) kept = null;
    if (kept && Date.now() - (Number(kept.at) || 0) < 600000) { refHeld = kept; return (refRead = Promise.resolve(kept)); }      // read in the last ten minutes: not asked again
    const fresh = Promise.all([get('/api/stats'), ask('/api/formsettings')]).then(([s, fs]) => {
      refHeld = { at: Date.now(), s: { kinds: (s.kinds || []).filter(k => k.key === 'mentions' || k.key === 'ideas').map(k => ({ key: k.key, types: (k.types || []).filter(t => t.mark).map(t => ({ mark: t.mark, name: t.name, handle: t.handle })) })) }, fs };
      try { const j = JSON.stringify(refHeld); if (j.length < 300000) localStorage.setItem('mench.refs', j); } catch (e) { /* a browser that keeps nothing reads it each time */ }
      refRead = Promise.resolve(refHeld); return refHeld;
    }, () => { if (!refHeld) refRead = null; return refHeld; });
    if (kept) { refHeld = kept; return (refRead = Promise.resolve(kept)); }      // older: shown at once, and read afresh behind it
    return (refRead = fresh);
  };
  const WREF = { user: () => [icon('at'), Tx('SayToAUser', "To a user")], post: () => [icon('hashtag'), Tx('SayToAPost', "To a post")],
    form: () => { const l = (LEDGER.lists || {}).forms; return l && l.items.length ? [coverIcon(l.cover, 'input-text'), l.name] : null; },
    ai: () => { const l = (LEDGER.lists || {}).ai; return l && l.items.length ? [coverIcon(l.cover, 'robot'), l.name] : null; } };
  const refBtns = () => Object.keys(WREF).map(k => { const b = WREF[k](); return !b ? '' : '<button type="button" class="ins wref" data-wdrop="' + k + '" aria-haspopup="true" aria-expanded="false" aria-controls="wdrop" aria-label="' + esc(b[1]) + '" title="' + esc(b[1]) + '">' + b[0] + '</button>'; }).join('');
  const wic = cover => '<span class="wic">' + coverIcon(cover, '') + '</span>';       // an entry's own picture where it can be drawn, in a place of its own so the names line up
  const wrow = (attr, inner, handle) => '<button type="button" role="menuitem" ' + attr + (handle ? ' data-glance="@' + esc(handle) + '"' : '') + '>' + inner + '</button>';
  const refShut = () => { const box = $('wdrop'); if (box) box.hidden = true; document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', 'false')); };
  async function refDrop(btn) {
    const box = $('wdrop'), kind = btn.dataset.wdrop; if (!box) return;
    if (!box.hidden && box.dataset.kind === kind) return refShut();
    const needs = kind === 'user' || kind === 'post', d = needs ? await refData() : refHeld;
    if ((needs && !d) || !$('wdrop') || !document.contains(btn)) return;
    const emo = $('emo'); if (emo) emo.hidden = true; const sets = $('wsets'); if (sets && kind !== 'form') sets.hidden = true;      // one menu at a time
    const L = LEDGER.lists || {}, pollH = H('Poll');
    let html = '';
    if (kind === 'user' || kind === 'post') html = ((d.s.kinds.find(k => k.key === (kind === 'user' ? 'mentions' : 'ideas')) || {}).types || []).filter(t => t.mark)
      .map(t => wrow('data-ins="' + esc(t.mark) + '"', '<code>' + esc(t.mark) + '</code><span>' + esc(t.name) + '</span>', t.handle)).join('');
    else if (kind === 'form') html = L.forms.items.filter(u => u.handle !== pollH || !(draft.edit || draft.reply))      // a poll is only for a new post
      .map(u => u.handle === pollH ? wrow('data-pollbtn', wic(u.cover) + '<span>' + esc(u.name) + '</span>', u.handle)
        : wrow('data-wform="' + u.id + '" data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>', u.handle)).join('');
    else html = L.ai.items.map((u, i) => { const vs = u.versions || [], id = 'wsub' + i;
      return '<div class="wai">' + wrow('data-insline="@' + esc(u.handle) + '"', wic(u.cover) + '<span>' + esc(u.name) + '</span>', u.handle)
        + (vs.length ? '<button type="button" class="gcount" data-gopen="' + id + '" aria-expanded="false" aria-controls="' + id + '" aria-label="' + Hx('SayTheVersionsOf6i7y', "The versions of {}", esc(u.name)) + '">' + n(vs.length) + icon('chevron-down') + '</button>' : '') + '</div>'
        + (vs.length ? '<div class="gsub" id="' + id + '" hidden>' + vs.map((v, j) => wrow('data-insline="@' + esc(v.handle) + '"', '<span>' + esc(v.name) + '</span>' + (j ? '' : '<small>' + Hx('SayNewest39yc', "newest") + '</small>'), v.handle)).join('') + '</div>' : ''); }).join('');
    box.innerHTML = html; box.dataset.kind = kind; box.hidden = false;
    document.querySelectorAll('[data-wdrop]').forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
    const row = btn.closest('.row'); box.style.marginLeft = Math.max(0, Math.min(btn.offsetLeft - row.offsetLeft, row.clientWidth - box.offsetWidth)) + 'px';      // right under its button
  }
  // a form is in the text: its settings open under the bar, each one line to add (a setting that takes a value waits for it)
  function refSets(id) {
    const box = $('wsets'), u = (((LEDGER.lists || {}).forms || {}).items || []).find(x => String(x.id) === String(id)), list = u && refHeld && refHeld.fs ? (refHeld.fs.forms || {})[String(id)] || [] : [];
    if (!box) return;
    if (!u || !list.length) { box.hidden = true; return; }
    box.innerHTML = '<div class="wshead">' + coverIcon(u.cover, '') + '<b>' + esc(u.name) + '</b><span class="dim">' + Hx('SayItsSettingsAddTheOnesYouWant4i55', "Its settings: add the ones you want.") + '</span><button type="button" class="ins" data-wsetsx aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="wslist">'
      + list.map(x => wrow('data-insline="@' + esc(x.handle) + (x.kind ? ' ' : '') + '"', '<span>' + esc(x.name) + '</span>' + (x.kind ? '<small>' + esc(x.kind.name.replace(/^Data\s+/i, '')) + '</small>' : ''), x.handle)).join('') + '</div>';
    box.hidden = false;
  }
  // an AI app's versions open under it, from the number at its right
  const gOpen = (b, open) => { const list = $(b.getAttribute('aria-controls')); if (!list) return;
    if (open && b.closest('#wdrop')) for (const o of b.closest('#wdrop').querySelectorAll('[data-gopen][aria-expanded="true"]')) if (o !== b) gOpen(o, false);      // in the writing window's menu, one at a time
    list.hidden = !open; b.setAttribute('aria-expanded', String(open));
    if (open && b.closest('#wdrop')) list.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gopen]');
    if (b) { e.preventDefault(); return gOpen(b, b.getAttribute('aria-expanded') !== 'true'); }
    const drop = e.target.closest('[data-wdrop]');
    if (drop && drop.closest('[data-write]')) { e.preventDefault(); return refDrop(drop); }
    if (e.target.closest('[data-wsetsx]')) { const s = $('wsets'); if (s) s.hidden = true; return; }
    const box = $('wdrop'); if (!box || box.hidden) return;
    const item = e.target.closest('#wdrop [role="menuitem"]');
    if (!item) { if (!e.target.closest('#wdrop')) refShut(); return; }        // a press anywhere else closes the menu
    if (item.dataset.wform) refSets(item.dataset.wform);
    if (box.dataset.kind !== 'ai') refShut();                                 // the AI apps stay open: several can be chosen, one after another
  });

  /* ---------- search: results while typing, under the search box and on Explore ---------- */
  // the words of a search that a result is marked for: what is in quotes and what stands alone, not what was excluded or what narrows it
  const wordsOf = text => (String(text).toLowerCase().replace(/^[@#]\s*/, '').replace(/(^|\s)-"[^"]*"/g, ' ').replace(/(^|\s)-\S+/g, ' ').replace(/(^|\s)[:;.,][@#][a-z0-9]+/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).slice(0, 10);
  function mark(text, words) {                              // the typed words, marked where a word of the text starts with one
    text = String(text || '');
    if (!words.length) return esc(text);
    const re = new RegExp('(^|[^\\p{L}\\p{N}])(' + words.join('|') + ')', 'giu');
    let out = '', at = 0, m;
    while ((m = re.exec(text))) { const from = m.index + m[1].length; out += esc(text.slice(at, from)) + '<mark>' + esc(m[2]) + '</mark>'; at = from + m[2].length; if (!m[0]) re.lastIndex++; }
    return out + esc(text.slice(at));
  }
  let xs = 0, xt = 0;
  /* The guide to searching: what the box understands, each line an example to press. It shows while the box is empty,
     and from the ? beside the box at any time. The marks that narrow a search are the ledger's own restrictors, under
     the names the ledger gives them; the examples use this site and a sequence on it. */
  // The guide is drawn at once and never waits for the server (Shervin, 10 December, 4:18 pm: Search has nothing to load, so
  // it opens instantly). The names beside its marks and the post its examples use are kept in this browser from the last
  // visit, read again in the background once a visit (a light answer: nothing is counted for it), and the guide on screen
  // is drawn again only if they changed. Until 10 December it waited for the stats and About, which count the whole ledger.
  const guideNames = (() => { try { const v = JSON.parse(localStorage.getItem('mench.guide') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
  let guideRead = null;
  function guideFresh() {
    guideRead = guideRead || (async () => {
      const was = JSON.stringify(guideNames);
      let g = null; try { g = await get('/api/searchguide'); } catch (e) { g = null; }
      if (!g || !g.ok) { guideRead = null; return; }           // not read this time: asked again the next time the guide is drawn
      for (const k of Object.keys(guideNames)) delete guideNames[k];
      Object.assign(guideNames, g.marks || {}, { post: g.post || '' });
      const now = JSON.stringify(guideNames);
      if (now === was) return;
      store('mench.guide', now);
      for (const el of document.querySelectorAll('.sguide')) el.outerHTML = searchGuide();
    })();
  }
  function searchGuide() {
    guideFresh();
    const site = SITE.handle || 'MENCH', other = ((LEDGER.lists || {}).ai || {}).handle || site, post = guideNames.post, nm = mk => guideNames[mk] ? ' <span class="dim">' + esc(guideNames[mk]) + '</span>' : '';
    const row = (q, says) => '<li><button type="button" class="sgq" data-try="' + esc(q) + '"><code>' + esc(q) + '</code></button><span>' + says + '</span></li>';
    return '<section class="sguide" aria-label="' + Hx('SayHowToSearch', "How to search") + '"><h2>' + icon('search') + '<span>' + Hx('SayHowToSearch', "How to search") + '</span></h2>'
      + '<p class="say">' + Hx('SayTypeWhatYouAreLookingForPeopleAndSourcesCome3ro7', "Type what you are looking for. People and sources come first, then posts. Press an example to try it.") + '</p>'
      + '<h3>' + Hx('SayWords', "Words") + '</h3><ul>'
      + row('social network', Tx('SayEveryWordMustBeThereInAnyOrder5k9k', "Every word must be there, in any order."))
      + row('"social network"', Tx('SayInQuotesTheseExactWordsSideBySide157i', "In quotes: these exact words, side by side."))
      + row('social -network', Mx('SayAMinusLeavesOutWhateverHoldsThatWordItWorksO36rj', "A minus leaves out whatever holds that word. It works on quotes too: <code>-\"two words\"</code>."))
      + '</ul><h3>' + Hx('SayOneKindOnly', "One kind only") + '</h3><ul>'
      + row('@' + site.toLowerCase(), Tx('SayStartsWithPeopleAndSourcesOnly00wx', "Starts with @: people and sources only."))
      + row('#' + (post || 'ledger').toLowerCase(), Tx('SayStartsWithPostsOnly6zw4', "Starts with #: posts only."))
      + '</ul><h3>' + Hx('SayInsideAPartOf2vj9', "Inside a part of {}", esc(SITE.name)) + '</h3><p class="say">' + Hx('SayAPostIsLimitedToSomeReadersWithAMarkInFrontO3c0g', "A post is limited to some readers with a mark in front of a name. The same marks narrow a search to what belongs to that name.") + '</p><ul>'
      + row(':@' + site, Tx('SayOnlyWhatBelongsToThisUserThePeopleUnderItAnd6dpz', "Only what belongs to this user: the people under it, and the posts that reference it or that they wrote. Name several and all must hold.") + nm(':@'))
      + row(';@' + site + ' ;@' + other, Tx('SayWhatBelongsToAnyOfThem3n1o', "What belongs to any of them.") + nm(';@'))
      + row('ledger ,@' + site, Tx('SayLeaveOutWhatBelongsToIt4z73', "Leave out what belongs to it.") + nm(',@'))
      + row('.@' + site + ' .@' + other, Tx('SayLeaveOutOnlyWhatBelongsToAllOfThem34b2', "Leave out only what belongs to all of them.") + nm('.@'))
      + (post ? row(':#' + post, Tx('SayOnlyThePostsJoinedToThisPostTheOnesItLeadsTo9o3o', "Only the posts joined to this post: the ones it leads to, and the ones that reply to it or reference it.") + nm(':#'))
        + row('how ;#' + post, Hx('SayWithAndAPostNarrowsASearchAsAUserDoesAnyNone79x7', "With {}, {} and {} a post narrows a search as a user does: any, none, not all.", '<code>;#</code>', '<code>,#</code>', '<code>.#</code>') + nm(';#')) : '')
      + '</ul><p class="dim">' + Mx('SayEverythingCombinesExactWordsWithoutASearchNe1q04', "Everything combines: <code>\"exact words\" -without :@{}</code>. A search never shows a post you may not open.", esc(site)) + '</p></section>';
  }
  // too little to look for yet: the box shows its guide
  const searchIdle = text => { const t = String(text || '').trim(); return t.replace(/^[@#]/, '').length < 2 && !/^[@#]?\d$/.test(t); };
  const pageRing = () => '<div class="pageload small" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>';
  let xkept = { text: null, html: '' };                     // the last search drawn, so the same one opened again shows at once
  async function exploreHtml(text) {
    const t = String(text || '').trim();
    if (searchIdle(t)) return searchGuide();
    const r = await get('/api/search?full=1&q=' + encodeURIComponent(t)), words = wordsOf(t), tm = r.terms || { phrases: [], minus: [], marks: [] };
    // how the search was read, when it was more than words
    const chips = [...tm.phrases.map(x => '<span class="via">' + Hx('SayExactly2z4e', "exactly “{}”", esc(x)) + '</span>'), ...tm.minus.map(x => '<span class="via">' + Hx('SayWithout9tkc', "without {}", esc(x)) + '</span>'),
      ...tm.marks.map(x => '<span class="via' + (x.found && x.type ? '' : ' bad') + '"><code>' + esc(x.mark) + '</code>' + esc(x.name) + (x.type ? ' · ' + esc(x.type) : '') + (x.found ? '' : ' ' + Hx('SayNotFound3huq', "· not found")) + '</span>')].join('');
    const lost = tm.marks.find(x => !x.found || !x.type);
    return (chips ? '<div class="sread" aria-label="' + Hx('SayHowThisSearchWasRead', "How this search was read") + '">' + chips + '</div>' : '')
      + (r.fuzzy ? '<div class="sample">' + Hx('SayNothingByThatExactNameTheseAreClose95h0', "Nothing by that exact name. These are close.") + '</div>' : '')
      // apps first, each at its address with a slash; the same user follows among the users, with its @ (Shervin, 8 December)
      + (r.apps || []).map(x => '<a class="post sapp" href="' + esc(x.href) + '"><span class="sappic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><div><div class="who"><b>' + mark(x.name, words) + '</b><span class="sappsl">/' + mark(x.handle.toLowerCase(), words) + ' · ' + esc(W('apps')) + '</span></div>'
        + (x.about ? '<div class="dim clamp">' + esc(x.about) + '</div>' : '') + '</div></a>').join('')
      + r.users.map(u => beside('<a class="post" href="/@' + esc(u.handle) + '">' + avatar(u) + '<div><div class="who"><b>' + mark(u.name || u.handle, words) + '</b><span>@' + mark(u.handle, words) + (u.posts && !u.counts ? ' · ' + n(u.posts) + (u.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) : '') + '</span></div>'
        + (u.bio ? '<div class="dim clamp">' + mark(u.bio, words) + '</div>' : '') + userStats(u) + '</div></a>', dd('user', { user: u.handle, own: !!ME && ME.handle === u.handle }))).join('')
      + r.posts.map(p => card(p, false, 'post')).join('')
      + (!r.users.length && !r.posts.length && !(r.apps || []).length ? empty(Tx('SayNoResults', "No results"), lost ? (lost.found ? Tx('SayIsNotAMarkThatNarrowsASearch2pl4', "{} is not a mark that narrows a search.", esc(lost.mark)) : Tx('SayNamesNothingOnTheLedgerSoThereIsNothingInsid1vzo', "{} names nothing on the ledger, so there is nothing inside it.", (esc(lost.mark + lost.name)))) : Tx('SayNothingMatchesTryFewerOrDifferentWords701d', "Nothing matches “{}”. Try fewer or different words.", t)) : '');
  }

  /* ---------- photos and videos in a post ----------
     A file is sent to the server by itself, which answers its address; the address goes into the post on a line of its
     own, where a card shows it as a picture or a video. A photo is made smaller here first (at most 2560 points on its
     long side), which also leaves behind what the camera wrote into it; the server checks and cleans whatever arrives. */
  const UP = { busy: 0 };
  const sizeOf = b => b >= 1048576 ? (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  async function smaller(file) {                            // a JPEG, PNG or WebP, drawn again no larger than it needs to be; anything else as it is
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap || file.size <= SITE.uploads.photo) return file;      // only a photo too large to take: the same file must stay the same bytes, so the ledger knows it again
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), MAX = 2560, k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const out = await new Promise(done => c.toBlob(done, type, 0.9));
      return out && (k < 1 || out.size < file.size || type === 'image/jpeg') ? out : file;
    } catch (e) { return file; }
  }
  function sendFile(blob, onPart, sealed, voice) {
    return new Promise(resolve => {
      const x = new XMLHttpRequest();
      x.open('POST', '/api/media' + (sealed || voice ? '?' + [sealed ? 'sealed=1' : '', voice ? 'voice=1' : ''].filter(Boolean).join('&') : '')); x.setRequestHeader('x-mench', 'upload'); x.setRequestHeader('content-type', blob.type || 'application/octet-stream');
      x.upload.onprogress = e => { if (e.lengthComputable) onPart(e.loaded / e.total); };
      x.onload = () => { let r = null; try { r = JSON.parse(x.responseText); } catch (e) { /* not ours */ } resolve(r && typeof r === 'object' ? r : { ok: false, error: Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") }); };
      x.onerror = x.onabort = () => resolve({ ok: false, error: Tx('SayTheUploadWasInterruptedCheckYourConnectionAn39wp', "The upload was interrupted. Check your connection and try again") });
      x.send(blob);
    });
  }
  async function upload(files) {
    const ta = $('ta'), bar = $('upbar'), lim = SITE.uploads;
    if (!ta || !bar || !lim || !files.length) return;
    const say = (text, bad) => { bar.hidden = !text; bar.className = 'upbar' + (bad ? ' bad' : ''); bar.textContent = text; };
    if (UP.busy) return say(Tx('SayOneAtATimeWaitForTheUploadToFinish4f00', "One at a time: wait for the upload to finish"), true);
    const list = [...files].slice(0, 10);
    UP.busy = 1; $('pub').disabled = true;
    let failed = '';
    for (let i = 0; i < list.length; i++) {
      const f = list[i], video = /^video\//.test(f.type), label = (list.length > 1 ? (i + 1) + ' of ' + list.length + ': ' : '') + (f.name || (video ? 'video' : 'photo'));
      if (!/^(image|video)\//.test(f.type)) { failed = (f.name || Tx('SayThatFile', "That file")) + ' is not a photo or a video'; continue; }
      say(Tx('SayPreparing1gz1', "Preparing {}…", label));
      const blob = video ? f : await smaller(f);
      if (blob.size > (video ? lim.video : lim.photo)) { failed = (f.name || Tx('SayThatFile', "That file")) + ' is too large: a ' + (video ? 'video' : 'photo') + ' can be up to ' + sizeOf(video ? lim.video : lim.photo); continue; }
      const r = await sendFile(blob, part => say(Tx('SaySendingOf3ese', "Sending {}: {}% of {}", label, (Math.round(part * 100)), sizeOf(blob.size))));
      if (!r.ok) { failed = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); continue; }
      if (!$('ta')) break;                                   // the reader left the page while it was on its way
      const at = ta.selectionStart, before = ta.value.slice(0, at), after = ta.value.slice(ta.selectionEnd);
      ta.setRangeText((before && !before.endsWith('\n') ? '\n' : '') + '@' + r.handle + (after.startsWith('\n') ? '' : '\n'), at, ta.selectionEnd, 'end');      // the post references the user that stands for the file, on a line of its own
      ta.dispatchEvent(new Event('input', { bubbles: true })); plan();
    }
    UP.busy = 0; if ($('pub')) $('pub').disabled = false;
    say(failed, true);
  }
  // under the text: every photo and video the post references, as it will be shown, each with a way to take it out again
  function upPreview(refs) {
    const box = $('uppre');
    if (!box) return;
    const files = (refs || []).filter(x => x.file), key = files.map(x => x.name + ' ' + x.value).join('\n');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = files.map(x => '<figure' + (x.file.kind === 'audio' ? ' class="voice"' : '') + '>' + (x.file.kind === 'audio' ? '<audio controls preload="metadata" src="' + esc(x.file.url) + '"></audio>' : x.file.kind === 'video' ? '<video src="' + esc(x.file.url) + '#t=0.1" muted playsinline preload="metadata"></video>' : '<img src="' + esc(x.file.url) + '" alt="" loading="lazy">')
      + '<button type="button" data-unup="' + esc(x.name) + '" aria-label="' + Hx('SayTakeThisOutOfThePost64lm', "Take this {} out of the post", (x.file.kind === 'audio' ? Hx('SayVoiceNote1rqx', "voice note") : x.file.kind === 'video' ? Hx('SayVideo4m90', "video") : Hx('SayPhoto793q', "photo"))) + '">' + icon('times') + '</button></figure>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-unup]'), ta = $('ta');
    if (!b || !ta) return;
    const line = new RegExp('^\\s*@' + b.dataset.unup + '(?![A-Za-z0-9])', 'i'); let done = false;
    ta.value = ta.value.split('\n').filter(l => done || !(done = line.test(l))).join('\n');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    plan();
  });
  document.addEventListener('change', e => { if (e.target.id === 'upfile') { upload(e.target.files); e.target.value = ''; } });
  document.addEventListener('click', e => { if (e.target.closest('[data-upload]')) { e.preventDefault(); const f = $('upfile'); if (f) f.click(); } });
  document.addEventListener('paste', e => { if (e.target.id !== 'ta' || !SITE.uploads) return; const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => /^(image|video)\//.test(f.type)); if (files.length) { e.preventDefault(); upload(files); } });
  document.addEventListener('dragover', e => { if (SITE.uploads && $('ta') && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.querySelector('.write').classList.add('over'); } });
  document.addEventListener('dragleave', e => { const w = document.querySelector('.write'); if (w && !e.relatedTarget) w.classList.remove('over'); });
  document.addEventListener('drop', e => { const w = document.querySelector('.write'); if (!w || !SITE.uploads || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); w.classList.remove('over'); upload(e.dataTransfer.files); });

  /* ---------- writing in a window over the page ----------
     A new post, a reply and a change to a post are all written in a window that opens over the page the reader is on,
     and closes back onto it: the page underneath is not left. The composer has no address of its own. */
  const replyMark = () => { const mark = ((word('PublicReply') || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#'; };
  // The lock makes a post private (Shervin, 8 December): shut, it writes ;@ and the writer's own handle on a line of its
  // own, which limits the post and leaves it to its author (and to anyone else it names with ;@). It is shut whenever the
  // post carries any limit (the writer named, or any other user or post that limits who reads it), as the preview of the
  // post finds them, and its hover says which. Opened, it takes away every line that is only limits.
  const privLine = () => ';@' + (ME ? ME.handle : '');
  const privOn = text => !!ME && String(text || '').split('\n').some(l => l.trim().toLowerCase() === privLine().toLowerCase());
  let lockSeen = [];                                        // the limits the last preview found: { mark, type }
  const limitIn = (text, mark) => new RegExp('(^|[\\s(\\[{"\'])' + mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'i').test(text);
  function lockSync(text) {
    const b = document.querySelector('[data-private]'); if (!b) return false;
    const mine = privLine().toLowerCase(), by = lockSeen.filter(x => limitIn(text, x.mark));
    if (privOn(text) && !by.some(x => x.mark.toLowerCase() === mine)) by.unshift({ mark: privLine(), type: '' });
    const on = by.length > 0, others = by.filter(x => x.mark.toLowerCase() !== mine);
    const list = xs => xs.length < 2 ? xs[0] : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
    const why = !on ? lockSay(false) : !others.length ? Tx('SayLockedToYouOnlyYouCanReadItPressToUnlockIt9b36', "Locked to you ({}): only you can read it. Press to unlock it.", privLine())
      : Tx('SayLockedByOnlyYouAndWhoeverCanReadItPressToUnl8m62', "Locked by {}: only you and whoever {} can read it. Press to unlock it.", (list(by.map(x => x.mark + (x.type ? ' (' + x.type + ')' : '')))), (by.length === 1 ? 'it names' : 'these name'));
    b.setAttribute('aria-pressed', String(on)); b.title = why; b.setAttribute('aria-label', why);
    if (b.dataset.on !== String(on)) { b.dataset.on = String(on); b.innerHTML = icon(on ? 'lock' : 'unlock'); }
    return on;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-private]'), ta = b && $('ta');
    if (!ta) return;
    e.preventDefault();
    if (b.getAttribute('aria-pressed') === 'true') {
      // unlocking: every line that holds limits and nothing else goes
      const marks = new Set([privLine(), ...lockSeen.map(x => x.mark)].map(x => x.toLowerCase()));
      ta.value = ta.value.split('\n').filter(l => { const w = l.trim().toLowerCase().split(/\s+/).filter(Boolean); return !w.length || !w.every(x => marks.has(x)); }).join('\n').replace(/\n+$/, '');
    } else ta.value = ta.value.replace(/\s+$/, '') + (ta.value.trim() ? '\n' : '') + privLine();
    draft.text = ta.value; grow(ta); planSoon(); lockSync(ta.value); clearTimeout(sg.timer); closeSug(); if (ta.form.dataset.named === '1') { const f = ta.form, box = $('tag'); f.dataset.named = ''; $('naming').hidden = true; if (box.value === f.dataset.auto) { box.value = ''; draft.hashtag = ''; } const p = $('pub'); p.textContent = pubWord(); p.disabled = false; } ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);      // not an input event: no list of names opens over the bar
    if (lockSync(ta.value) && b.getAttribute('aria-pressed') === 'true' && !privOn(ta.value) && e.isTrusted !== false) {
      const left = lockSeen.filter(x => limitIn(ta.value, x.mark)).map(x => x.mark);
      if (left.length) toast(Tx('SayStillLockedInsideALineTakeOutToUnlockIt5q77', "Still locked: {} {} inside a line. Take {} out to unlock it.", left.join(', '), (left.length === 1 ? Tx('SayIs3rzp', "is") : Tx('SayAre90sa', "are")), (left.length === 1 ? Tx('SayIt0208', "it") : Tx('SayThem5n8j', "them"))));
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'ta') lockSync(e.target.value); });
  const fullText = text => draft.reply ? String(text).replace(/\s+$/, '') + '\n' + replyMark() + draft.reply : text;      // a reply is a post that names the post it answers
  function composeForm() {
    return '<form class="write" data-write novalidate><div class="compose">' + avatar(ME) + '<div>'
      + (draft.reply ? '<p class="reto">' + icon('comment') + ' ' + esc(W('PublicReply')) + ' <a class="tag" href="/' + esc(draft.reply) + '">' + esc(draft.reply) + '</a></p>' : '')
      + '<div class="ta"><textarea id="ta" name="text" rows="4" maxlength="20000" placeholder="' + (draft.reply ? esc(W('PublicReply')) : Hx('SayWhatDoYouWantToShare6ryh', "What do you want to share?")) + '" aria-label="' + Hx('SayPostText', "Post text") + '" aria-autocomplete="list" aria-controls="sug">' + esc(draft.text) + '</textarea><ul class="sug" id="sug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div>'
      + (draft.edit ? tagLine() : '')
      + '<div class="pollin" id="pollin">' + pollIn() + '</div>'
      + '<div class="upbar" id="upbar" role="status" aria-live="polite" hidden></div><div class="uppre" id="uppre"></div>'
      + '<div class="plan" id="plan" aria-live="polite"></div><p class="err" data-msg role="alert"></p>'
      + '<div class="row">'
      // a photo or a video: the button carries the ledger's name and picture for an upload
      + (SITE.uploads ? '<button type="button" class="ins up" data-upload aria-label="' + esc(W('FileUpload')) + ': ' + esc(W('Image')) + ', ' + esc(W('Video')) + '" title="' + esc(W('FileUpload')) + '">' + pic('FileUpload', 'image') + '</button>'
        + '<input type="file" id="upfile" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden>' : '')
      + refBtns()      // @, #, the form builder and the AI apps: each opens its own short menu under itself (Shervin, 9 December)
      + '<button type="button" class="ins emob" data-emoji aria-expanded="false" aria-controls="emo" aria-label="' + Hx('SayEmoji', "Emoji") + '" title="' + Hx('SayEmoji', "Emoji") + '">' + icon('face-smile') + '</button>'
      + privBtn('data-private', privOn(draft.text))      // private: a ;@ line for the writer, so the post is limited and only they (and whoever else it names with ;@) read it
      + '<button class="btn" id="pub">' + (draft.edit ? Hx('SaySave', "Save") : draft.reply ? esc(W('PublicReply')) : Hx('SayPublish', "Publish")) + '</button></div>'
      + '<div class="wdrop" id="wdrop" role="menu" hidden></div><div class="wsets" id="wsets" hidden></div>'
      // a new post is named when it is done: the hashtag and the posts that may say the same come up under this row at the first press of Publish
      + (draft.edit ? '' : '<div class="naming" id="naming" hidden>' + tagLine() + '<div class="refs" id="refs"></div><div class="similar" id="similar"></div></div>')
      + '<div class="emo" id="emo" hidden></div></div></div></form>';
  }
  // A poll's options, under the question: two to ten, one answer or several
  const pollIn = () => !draft.poll ? '' : '<fieldset class="pollset"><legend>' + pic('Poll', 'square-poll-horizontal') + ' ' + esc(W('Poll')) + '</legend>'
    + draft.poll.options.map((o, i) => '<div class="popt"><input data-popt="' + i + '" maxlength="120" value="' + esc(o) + '" placeholder="' + Hx('SayOption2xjr', "Option {}", (i + 1)) + '" aria-label="' + Hx('SayOption2xjr', "Option {}", (i + 1)) + '">'
      + (draft.poll.options.length > 2 ? '<button type="button" class="ins" data-pdrop="' + i + '" aria-label="' + Hx('SayRemoveOption0i2r', "Remove option {}", (i + 1)) + '">' + icon('times') + '</button>' : '') + '</div>').join('')
    + '<div class="pollrow">' + (draft.poll.options.length < 10 ? '<button type="button" class="linkish" data-padd>' + icon('plus') + ' ' + Hx('SayAddAnOption', "Add an option") + '</button>' : '<span></span>')
    + '<label class="pmulti"><input type="checkbox" data-pmulti' + (draft.poll.multi ? ' checked' : '') + '> ' + Hx('SayMoreThanOneAnswer', "More than one answer") + '</label>'
    + '<button type="button" class="linkish" data-poff>' + Hx('SayRemoveThePoll', "Remove the poll") + '</button></div></fieldset>';
  const redrawIns = () => { const b = $('pollin'), pb = document.querySelector('[data-pollbtn]'); if (b) b.innerHTML = pollIn(); if (pb) pb.setAttribute('aria-pressed', String(!!draft.poll)); };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.popt !== undefined && draft.poll) draft.poll.options[Number(t.dataset.popt)] = t.value;
    else if (t.dataset && t.dataset.pmulti !== undefined && draft.poll) draft.poll.multi = t.checked;
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.pmulti !== undefined && draft.poll) draft.poll.multi = e.target.checked; });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-pollbtn], [data-padd], [data-pdrop], [data-poff]');
    if (!b || !b.closest('[data-write]')) return;
    e.preventDefault();
    if (b.matches('[data-pollbtn]')) {
      if (draft.poll) { if (draft.poll.options.some(o => o.trim()) && !(await sure(Tx('SayRemoveThePoll6emd', "Remove the poll?"), Tx('SayRemove', "Remove"), Tx('SayItsOptionsGo7nbs', "Its options go.")))) return; draft.poll = null; }
      else draft.poll = { options: ['', ''], multi: false };
      redrawIns(); const first = document.querySelector('[data-popt]'); if (first) first.focus();
    } else if (b.matches('[data-padd]') && draft.poll) { draft.poll.options.push(''); redrawIns(); const all = document.querySelectorAll('[data-popt]'); all[all.length - 1].focus(); }
    else if (b.matches('[data-pdrop]') && draft.poll) { draft.poll.options.splice(Number(b.dataset.pdrop), 1); redrawIns(); }
    else if (b.matches('[data-poff]') && draft.poll) { if (draft.poll.options.some(o => o.trim()) && !(await sure(Tx('SayRemoveThePoll6emd', "Remove the poll?"), Tx('SayRemove', "Remove"), Tx('SayItsOptionsGo7nbs', "Its options go.")))) return; draft.poll = null; redrawIns(); }
  });
  const tagLine = () => '<label class="tagin"><span>#</span><input id="tag" name="hashtag" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SayHashtag', "Hashtag") + '" value="' + esc(draft.hashtag) + '" placeholder="' + Hx('SayChosenFromYourFirstLine0o38', "chosen from your first line") + '"></label><p class="tagsay" id="tagsay" role="status" aria-live="polite"></p>';
  const pubWord = () => draft.edit ? 'Save' : draft.reply ? W('PublicReply') : Tx('SayPublish', "Publish");
  // the hashtag in the box, checked against every hashtag on the ledger while it is typed
  let tagWait = 0, tagTurn = 0;
  function tagCheck(now) {
    const box = $('tag'), out = $('tagsay'), btn = $('pub'); if (!box || !out) return;
    const v = box.value.trim(), mine = ++tagTurn, named = !draft.edit && (box.form.dataset.named === '1');
    clearTimeout(tagWait); out.className = 'tagsay';
    if (btn && named) btn.textContent = pubWord() + (v ? ' #' + v : '');
    if (!v || (draft.edit && v.toLowerCase() === (draft.tag || '').toLowerCase())) { out.textContent = !v && named ? Tx('SayLeftEmptyTheHashtagIsMadeFromThePost2b7j', "Left empty, the hashtag is made from the post.") : ''; if (btn) btn.disabled = false; return; }
    tagWait = setTimeout(async () => {
      let r = null; try { r = await get('/api/names?kind=posts&q=' + encodeURIComponent(v)); } catch (e) { return; }
      if (mine !== tagTurn || !r || !$('tagsay')) return;
      const bad = !r.valid || !!r.posts.taken;
      out.className = 'tagsay ' + (bad ? 'no' : 'yes');
      out.textContent = !r.valid ? r.why : r.posts.taken ? Tx('SayIsTakenChooseAnother7tuj', "#{} is taken{}. Choose another.", r.posts.taken.hashtag, (r.posts.taken.title ? ': ' + r.posts.taken.title : '')) : Tx('SayIsAvailable5ey0', "#{} is available", r.name);
      if (btn) btn.disabled = bad;
    }, now ? 0 : 140);
  }
  // step one of publishing a new post: read it, name it, and show what the ledger already holds on the same thing
  async function nameIt(f) {
    const btn = $('pub'), msg = f.querySelector('[data-msg]');
    btn.disabled = true; btn.textContent = Tx('SayReadingYourPost80yk', "Reading your post…");
    let r = null; try { r = await post('/api/naming', { text: fullText(f.text.value) }); } catch (e) { /* said below */ }
    btn.disabled = false; btn.textContent = pubWord();
    if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment."); return; }
    const box = $('tag'), typed = box.value.trim() && box.value.trim() !== f.dataset.auto;
    if (!typed) { box.value = r.hashtag; draft.hashtag = r.hashtag; f.dataset.auto = r.hashtag; }
    $('similar').innerHTML = r.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayThisPostHasALimitOnItOnlyItsAuthorAndThePeop5161', "This post has a limit on it: only its author and the people its limits name can read what it says, and its hashtag is made at random unless you give one. Who it names stays on the ledger.") + '</p>'
      : r.similar.length
      ? '<h3>' + (r.similar.length === 1 ? Hx('SayOnePostMaySayTheSame', "One post may say the same") : Hx('SayPostsMaySayTheSame99kr', "{} posts may say the same", r.similar.length)) + '</h3><p class="hint">' + Hx('SayRestOnOneToLookAtItItOpensInANewTabSoYourPos85a9', "Rest on one to look at it{}. It opens in a new tab, so your post stays here.", (window.matchMedia('(hover: hover)').matches ? '' : ' ' + Hx('SayTheEye019h', "(the eye)"))) + '</p>'
        + r.similar.map(x => '<div class="gref simr"><div class="simb" tabindex="0" data-glance="#' + esc(x.hashtag) + '"><b>#' + esc(x.hashtag) + '</b><span>' + esc(x.title) + '</span><small>@' + esc(x.by) + '</small></div><button type="button" class="eye" data-eye aria-label="' + Hx('SayAbout1mrr', "About #{}", esc(x.hashtag)) + '">' + icon('eye') + '</button></div>').join('')
      : '<p class="hint">' + Hx('SayNothingOnTheLedgerLooksLikeThisPostYet45sp', "Nothing on the ledger looks like this post yet.") + '</p>';
    f.dataset.named = '1'; $('naming').hidden = false; tagCheck(true);
    msg.textContent = ''; btn.focus(); $('naming').scrollIntoView({ block: 'nearest' });
    readIt(f);      // and, meanwhile, an AI app the writer connected reads it for the users it names
  }
  /* The post read before it is published (Shervin, 11 December, 3:17 pm). While the post is named, one AI app its writer
     connected reads the draft and its photos, on their own key, and names the particular things in it. Each is shown
     with whether Mench holds it already: one that is there is a user to reference, one that is not can be made. What
     is ticked is referenced in the post as it is published, each on a line of its own, so the AIs the post is sent to
     are handed the same users from the start. Where the post asks to rank or compare them, all are ticked. Nothing
     waits on it: the post can be published while it is still reading. A draft that was read is not read again until
     its words change. */
  let readTurn = 0;
  async function readIt(f) {
    const box = $('refs'); if (!box || draft.reply || draft.edit) return;
    const text = fullText(f.text.value), mine = ++readTurn;
    if (draft.read && draft.read.text === text) return readDraw(draft.read.r);
    box.innerHTML = '<p class="hint refwait"><span class="pagespin" aria-hidden="true"></span>' + Hx('SayReadingYourPostForTheUsersItNames3ghc', "Reading your post for the users it names…") + '</p>';
    let r = null; try { r = await post('/api/ai/read', { text }); } catch (e) { r = null; }
    if (r && r.ok) draft.read = { text, r };
    if (mine !== readTurn || !$('refs')) return;
    readDraw(r);
  }
  function readDraw(r) {
    const box = $('refs'); if (!box) return;
    if (!r || !r.ok || r.none) { box.innerHTML = ''; return; }
    if (!r.things.length && !r.posts.length) { box.innerHTML = '<p class="hint">' + Hx('SayReadYourPostAndFoundNothingMoreToReference7bqc', "{} read your post and found nothing more to reference.", '<b>' + esc(r.by.name) + '</b>') + '</p>'; return; }
    const on = t => t.found ? (t.found.thing || r.set) : r.set;      // a thing Mench holds is referenced; where the post ranks or compares, every one is
    const row = (t, i) => '<label class="refrow"><input type="checkbox" data-refthing="' + i + '"' + (on(t) ? ' checked' : '') + '><span class="refwho"><b>@' + esc(t.handle) + '</b><span>' + esc(t.name) + (t.facts ? ' · ' + esc(t.facts) : '') + '</span></span>'
      + '<i class="' + (t.found ? 'refon' : 'refnew') + '">' + (t.found ? Hx('SayOnMench3uok', "On Mench") : Hx('SayNewUser', "New user")) + '</i></label>';
    const fresh = r.things.filter(t => !t.found).length;
    box.innerHTML = (r.things.length ? '<h3>' + (r.things.length === 1 ? Hx('SayOneThingThisPostNames', "One thing this post names") : Hx('SayThingsThisPostNames2lq9', "{} things this post names", r.things.length)) + '</h3>'
        + '<p class="hint">' + Hx('SayReadByOnYourKeyWhatIsTickedIsReferencedInYou3gww', "Read by {}, on your key. What is ticked is referenced in your post when it is published{}", '<b>' + esc(r.by.name) + '</b>', fresh ? Hx('SayOneMarkedNewIsMadeAUserFirstSoEveryoneWhoAns64pi', "; one marked new is made a user first, so everyone who answers names the same one.") : '.') + '</p>'
        + '<div class="reflist">' + r.things.map(row).join('') + '</div>' : '')
      + (r.posts.length ? '<p class="hint refposts">' + Hx('SayPostsOfTheseNames8m5w', "Posts of these names:") + ' ' + r.posts.map((x, i) => '<label><input type="checkbox" data-refpost="' + i + '"> <a class="tag" href="/' + esc(x.hashtag) + '" target="_blank" rel="noopener">#' + esc(x.hashtag) + '</a></label>').join(' ') + '</p>' : '');
  }
  // what the writer ticked of the reading, as the lines to add to the post: users are made first where they are new
  async function readLines() {
    const box = $('refs'), r = draft.read && draft.read.r; if (!box || !r || !r.ok || r.none) return { lines: [] };
    const names = [...box.querySelectorAll('[data-refthing]:checked')].map(c => r.things[Number(c.dataset.refthing)]).filter(Boolean).map(t => t.name);
    const tags = [...box.querySelectorAll('[data-refpost]:checked')].map(c => r.posts[Number(c.dataset.refpost)]).filter(Boolean).map(x => '#' + x.hashtag);
    if (!names.length) return { lines: tags };
    const t = await post('/api/ai/things', { names });
    if (!t || !t.ok) return { error: (t && t.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment.") };
    return { lines: [...t.handles.map(h => '@' + h), ...tags] };
  }
  /* Drafts and scheduling (Shervin, 8 December). A new post can be kept for later or given a time to be published. Both
     are kept on the ledger, read by their writer alone; the list opens under the writing bar. */
  // (Drafts were taken out of the New Post window on 9 December, at Shervin's word: a post is written and published.)
  async function composer(o = {}) {
    if (!ME) return go(loginFor());
    if (o.edit) {
      if (!(draft.edit && draft.tag.toLowerCase() === o.edit.toLowerCase())) {
        const s = await get('/api/source/' + encodeURIComponent(o.edit)).catch(() => null);
        if (!s) return toast(Tx('SayCannotBeChangedHereOnlyItsAuthorCanChangeAPo8grg', "#{} cannot be changed here: only its author can change a post", o.edit));
        draft = { text: s.text, hashtag: s.hashtag, edit: s.id, tag: s.hashtag };
      }
    } else if (o.reply) { if (draft.reply !== o.reply) draft = { ...BLANK(), reply: o.reply }; }
    else if (draft.edit || draft.reply) draft = BLANK();
    if (o.text && !draft.edit && !String(draft.text || '').trim()) draft.text = o.text;      // opened with words to start from (an AI app asked about a post)
    let d = $('wr');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'wr'; d.className = 'dlg wr'; document.body.appendChild(d);
      d.addEventListener('close', () => { d.innerHTML = ''; });
      // closed by its X (or Escape), never by a press beside it; with words not yet published or saved, it asks first (Shervin, 9 December)
      const leave = async () => {
        const ta = $('ta'), now = ta ? ta.value : '', changed = draft.edit ? now !== (d.dataset.was || '') : !!now.trim() || !!draft.poll;
        if (changed && !(await sure(draft.edit ? Tx('SayCloseWithoutSaving2yf9', "Close without saving?") : Tx('SayCloseWithoutPublishing1yzy', "Close without publishing?"), Tx('SayClose', "Close"), draft.edit ? Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.") : Tx('SayWhatYouWroteHereIsLostToKeepItSaveItAsADraft4dpg', "What you wrote here is lost. To keep it, save it as a draft first.")))) return;
        if (changed) draft = BLANK();
        d.close();
      };
      d.addEventListener('cancel', e => { if (e.target !== d) return; e.preventDefault(); leave(); });      // Escape on the window itself; a file chooser that is cancelled inside it says 'cancel' too, and is not that
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) leave(); });
    }
    d.dataset.was = draft.text || '';
    const title = draft.edit ? W('IdeaEditor') + ' #' + draft.tag : draft.reply ? W('PublicReply') : W('NewIdea');
    d.setAttribute('aria-label', title);
    d.innerHTML = '<div class="wrhead"><h2>' + (draft.reply ? icon('comment') : pic(draft.edit ? 'IdeaEditor' : 'NewIdea', 'feather')) + '<span>' + esc(title) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>' + composeForm();
    if (!d.open) d.showModal();
    const ta = $('ta'); grow(ta); ta.focus(); const at = o.atStart ? 0 : ta.value.length; ta.setSelectionRange(at, at); plan();
    refData();      // the marks the @ and # menus list, read while the member starts to write, so those menus open at once
    
  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-reply-to]'), nu = e.target.closest('[data-newuser]');
    if (r) { e.preventDefault(); e.stopPropagation(); return composer({ reply: r.dataset.replyTo }); }
    if (nu) { e.preventDefault(); e.stopPropagation(); return newUser(nu.dataset.of ? { of: nu.dataset.of, side: nu.dataset.side } : null); }
    if (e.target.closest('[data-compose]')) { e.preventDefault(); e.stopPropagation(); composer(); }
  }, true);

  /* Sort followers (Shervin, 8 December; 10 December: 55 at most, one thin line each, in a window as tall as the screen): who
     follows a user, put in order by hand. The newest first, by
     name or by handle with one press, or row by row (drag, or the arrows); Save numbers them 1, 2, 3 ... on the ledger,
     and every list of them reads that order. Reset order makes them unsorted again: the newest first. */
  async function sortFollowers(handle) {
    const r = await ask('/api/order/' + encodeURIComponent(handle)).catch(() => null);
    if (!r || r.error) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (r.too) return toast(Tx('SayMoreThanFollowTooManyToSortByHand4jqc', "More than {} follow @{}: too many to sort by hand", r.most || 55, r.user.handle));
    if (r.hidden) return toast(Tx('SaySomeOfTheseFollowsHoldPrivateValuesSoThisLis9i1m', "Some of these follows hold private values, so this list is not sorted by hand"));
    let list = r.rows.slice();
    const d = document.createElement('dialog'); d.className = 'dlg wr sortdlg'; d.setAttribute('aria-label', 'Sort the followers of @' + r.user.handle);
    const draw = () => {
      // one thin line a follower: their picture, @handle, then their name; the arrows move it with the keyboard
      d.querySelector('ol').innerHTML = list.map((x, i) => '<li draggable="true" data-link="' + esc(x.link) + '" title="' + esc((i + 1) + '. @' + x.handle + (x.kind ? ' · ' + x.kind : '')) + '">' + avatar(x)
        + '<span class="sname"><b>@' + esc(x.handle) + '</b> ' + esc(x.name) + '</span>'
        + '<button type="button" class="tdots" data-smove="-1" aria-label="' + Hx('SayMoveUp9hqu', "Move {} up", esc(x.name)) + '"' + (i ? '' : ' disabled') + '>' + icon('chevron-up') + '</button><button type="button" class="tdots" data-smove="1" aria-label="' + Hx('SayMoveDown4jvk', "Move {} down", esc(x.name)) + '"' + (i < list.length - 1 ? '' : ' disabled') + '>' + icon('chevron-down') + '</button></li>').join('');
    };
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + Hx('SaySortTheFollowersOf8ec7', "Sort the followers of {}", esc(r.user.name)) + '</b><button type="button" class="tdots" data-sclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<p class="dim">' + (r.sorted ? Hx('SayInTheOrderYouSet2fi9', "In the order you set.") + ' ' : Hx('SayNewestFirstAsTheyHaveAlwaysBeen4s91', "Newest first, as they have always been.") + ' ') + Hx('SayDragARowOrUseItsArrowsOrPutThemAllInOneOrder9pcg', "Drag a row, or use its arrows; or put them all in one order:") + '</p>'
      + '<div class="sby" role="group" aria-label="' + Hx('SayPutThemAllInOneOrder', "Put them all in one order") + '"><button type="button" class="btn line small" data-sby="recent">' + Hx('SayMostRecent', "Most recent") + '</button><button type="button" class="btn line small" data-sby="name">' + Hx('SayName', "Name") + '</button><button type="button" class="btn line small" data-sby="handle">' + Hx('SayHandle', "Handle") + '</button></div>'
      + '<ol class="slist"></ol><p class="err" data-msg role="status"></p>'
      + '<div class="dfoot">' + (r.sorted ? '<button type="button" class="btn line" data-sreset>' + Hx('SayResetOrder', "Reset order") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-sclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-ssave>' + Hx('SaySaveOrder', "Save order") + '</button></span></div></form>';
    document.body.appendChild(d); draw(); d.showModal();
    let dragged = null;
    const done = async (body) => { const b = d.querySelector('[data-ssave]'); b.disabled = true;
      const res = await post('/api/order', { user: r.user.handle, ...body }).catch(() => null);
      if (!res || !res.ok) { b.disabled = false; d.querySelector('[data-msg]').textContent = (res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
      d.close(); d.remove(); toast(body.reset ? Tx('SayOrderResetTheNewestFirst95op', "Order reset: the newest first") : Tx('SaySavedInThisOrder', "Saved in this order")); render(); };
    d.addEventListener('click', e => {
      if (e.target.closest('[data-sclose]')) { d.close(); d.remove(); return; }
      const by = e.target.closest('[data-sby]');
      if (by) { const k = by.dataset.sby; list.sort(k === 'recent' ? (a, b) => new Date(b.since) - new Date(a.since) : k === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => a.handle.localeCompare(b.handle)); return draw(); }
      const mv = e.target.closest('[data-smove]');
      if (mv) { const li = mv.closest('li'), i = list.findIndex(x => x.link === li.dataset.link), j = i + Number(mv.dataset.smove); if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw();
        const again = d.querySelector('li[data-link="' + CSS.escape(list[j].link) + '"] [data-smove="' + mv.dataset.smove + '"]'); if (again && !again.disabled) again.focus(); return; }
      if (e.target.closest('[data-ssave]')) return done({ links: list.map(x => x.link) });
      if (e.target.closest('[data-sreset]')) return done({ reset: true });
    });
    d.addEventListener('dragstart', e => { const li = e.target.closest('li'); if (!li) return; dragged = li.dataset.link; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    d.addEventListener('dragend', () => { dragged = null; d.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
    d.addEventListener('dragover', e => { const li = e.target.closest('li'); if (!li || !dragged) return; e.preventDefault();
      const to = li.dataset.link; if (to === dragged) return; const i = list.findIndex(x => x.link === dragged), j = list.findIndex(x => x.link === to); const [m] = list.splice(i, 1); list.splice(j, 0, m); draw();
      const now = d.querySelector('li[data-link="' + CSS.escape(dragged) + '"]'); if (now) now.classList.add('dragging'); });
    d.addEventListener('drop', e => e.preventDefault());
    d.addEventListener('close', () => d.remove());
  }
  /* Your own menu on this site (Shervin, 11 December, 12:32 pm), from the cog at the foot of the open menu. It opens on the
     menu you have: your own, or the site's until you make one. Search the apps to add one, take one out with its ×, and
     put them in order by dragging a row or with its arrows. Save writes it on the ledger as a user of its own, named
     after you and the site, with the apps under it in your order. Using the site's menu again is asked once more first. */
  async function menuEdit() {
    if (!ME) return go(loginFor());
    const r = await ask('/api/mymenu').catch(() => null);
    if (!r || r.error) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const can = new Map(r.apps.map(a => [a.handle.toLowerCase(), a]));
    let list = (r.own || chromeMenu.now || []).map(x => can.get(String(x.handle).toLowerCase())).filter(Boolean), find = '';
    const d = document.createElement('dialog'); d.className = 'dlg wr sortdlg mmdlg'; d.setAttribute('aria-label', Tx('SayYourMenuOn6rq2', "Your menu on {}", r.site));
    const draw = () => {
      d.querySelector('ol').innerHTML = list.map((x, i) => '<li draggable="true" data-h="' + esc(x.handle) + '" title="' + esc((i + 1) + '. ' + x.name) + '"><span class="mmic">' + coverIcon(x.cover, 'grid') + '</span>'
        + '<span class="sname"><b>' + esc(x.name) + '</b></span>'
        + '<button type="button" class="tdots" data-smove="-1" aria-label="' + Hx('SayMoveUp9hqu', "Move {} up", esc(x.name)) + '"' + (i ? '' : ' disabled') + '>' + icon('chevron-up') + '</button><button type="button" class="tdots" data-smove="1" aria-label="' + Hx('SayMoveDown4jvk', "Move {} down", esc(x.name)) + '"' + (i < list.length - 1 ? '' : ' disabled') + '>' + icon('chevron-down') + '</button>'
        + '<button type="button" class="tdots mmx" data-mmdrop aria-label="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '" title="' + Hx('SayTakeOutOfTheMenu780e', "Take {} out of the menu", esc(x.name)) + '">' + icon('times') + '</button></li>').join('')
        || '<li class="mmnone">' + Hx('SayNoAppInYourMenuYetSearchAboveToAddOne53t3', "No app in your menu yet. Search above to add one.") + '</li>';
      const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean), have = new Set(list.map(x => x.handle));
      const hits = words.length ? r.apps.filter(a => !have.has(a.handle) && words.every(w => (a.name + ' ' + a.handle).toLowerCase().includes(w))).slice(0, 8) : [];
      d.querySelector('.mmfound').innerHTML = hits.map(a => '<li><button type="button" data-mmadd="' + esc(a.handle) + '"><span class="mmic">' + coverIcon(a.cover, 'grid') + '</span><span>' + esc(a.name) + '</span>' + icon('plus') + '</button></li>').join('')
        || (words.length ? '<li class="mmnone">' + Hx('SayNoAppByThatNameIsLeftToAdd', "No app by that name is left to add") + '</li>' : '');
      d.querySelector('[data-mmcount]').textContent = Tx('SayOfAtTheMost9y1l', "{} of {} at the most", list.length, r.most);
    };
    d.innerHTML = '<form method="dialog" class="sortform"><div class="dhead"><b>' + Hx('SayYourMenuOn6rq2', "Your menu on {}", esc(r.site)) + '</b><button type="button" class="tdots" data-sclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<p class="dim">' + (r.own ? Hx('SayTheMenuYouMadeForThisSite7zxr', "The menu you made for this site.") : Hx('SayThisIsTheSitesMenuToStartFrom90jd', "This is the site's menu, to start from.")) + ' ' + Hx('SayAddAppsTakeThemOutAndDragARowOrUseItsArrowsT2fde', "Add apps, take them out, and drag a row or use its arrows to put them in order.") + '</p>'
      + '<div class="tfind mmfind">' + icon('search') + '<input type="search" class="field" data-mmfind placeholder="' + Hx('SaySearchTheAppsToAddOne', "Search the apps to add one") + '" aria-label="' + Hx('SaySearchTheAppsToAddOne', "Search the apps to add one") + '" autocomplete="off"></div><ul class="mmfound" aria-live="polite"></ul>'
      + '<ol class="slist mmlist"></ol><p class="dim mmsay"><span data-mmcount></span>' + (r.user ? ' · <a class="at" href="/@' + esc(r.user.handle) + '">@' + esc(r.user.handle) + '</a>' : ' · ' + Hx('SaySavedAs6a5d', "Saved as {}", '<b>' + esc(r.title) + '</b>')) + '</p><p class="err" data-msg role="status"></p>'
      + '<div class="dfoot">' + (r.own ? '<button type="button" class="btn line" data-mmreset>' + Hx('SayUseTheSitesMenu9nt7', "Use the site's menu") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-sclose>' + Hx('SayCancel', "Cancel") + '</button> <button type="button" class="btn" data-ssave>' + Hx('SaySaveMenu', "Save menu") + '</button></span></div></form>';
    document.body.appendChild(d); draw(); d.showModal();
    let dragged = null;
    const say = w => { d.querySelector('[data-msg]').textContent = w; };
    const done = async body => { const b = d.querySelector('[data-ssave]'); b.disabled = true;
      const res = await post('/api/mymenu', body).catch(() => null);
      if (!res || !res.ok) { b.disabled = false; return say((res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      d.close(); const me = await get('/api/me').catch(() => null); if (me && me.user) ME = me.user;
      chrome(chromeAt); menuNums(true); toast(body.reset ? Tx('SayYouHaveTheSitesMenuAgain9972', "You have the site's menu again") : Tx('SayYourMenuIsSaved', "Your menu is saved")); };
    d.addEventListener('input', e => { if (e.target.matches('[data-mmfind]')) { find = e.target.value; draw(); } });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-mmfind]')) { e.preventDefault(); const first = d.querySelector('[data-mmadd]'); if (first) first.click(); } });
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-sclose]')) return d.close();
      const addIt = e.target.closest('[data-mmadd]'), drop = e.target.closest('[data-mmdrop]'), mv = e.target.closest('[data-smove]');
      if (addIt) { if (list.length >= r.most) return say(Tx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} apps at the most", r.most)); const a = can.get(addIt.dataset.mmadd.toLowerCase()); if (a) list.push(a); find = ''; const box = d.querySelector('[data-mmfind]'); box.value = ''; say(''); draw(); box.focus(); return; }
      if (drop) { const h = drop.closest('li').dataset.h; list = list.filter(x => x.handle !== h); say(''); return draw(); }
      if (mv) { const li = mv.closest('li'), i = list.findIndex(x => x.handle === li.dataset.h), j = i + Number(mv.dataset.smove); if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw();
        const again = d.querySelector('li[data-h="' + CSS.escape(list[j].handle) + '"] [data-smove="' + mv.dataset.smove + '"]'); if (again && !again.disabled) again.focus(); return; }
      if (e.target.closest('[data-ssave]')) { if (!list.length) return say(Tx('SayAddAtLeastOneAppOrUseTheSitesMenu2vo8', "Add at least one app, or use the site's menu")); return done({ apps: list.map(x => x.handle) }); }
      if (e.target.closest('[data-mmreset]')) { if (await sure(Tx('SayUseTheSitesMenuAgain0p8w', "Use the site's menu again?"), Tx('SayUseTheSitesMenu9nt7', "Use the site's menu"), Tx('SayTheMenuYouMadeForThisSiteIsEmptiedYouCanMake3bbb', "The menu you made for this site is emptied. You can make a new one at any time."))) done({ reset: true }); }
    });
    d.addEventListener('dragstart', e => { const li = e.target.closest('li[data-h]'); if (!li) return; dragged = li.dataset.h; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    d.addEventListener('dragend', () => { dragged = null; d.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
    d.addEventListener('dragover', e => { const li = e.target.closest('li[data-h]'); if (!li || !dragged) return; e.preventDefault();
      const to = li.dataset.h; if (to === dragged) return; const i = list.findIndex(x => x.handle === dragged), j = list.findIndex(x => x.handle === to); const [m] = list.splice(i, 1); list.splice(j, 0, m); draw();
      const now = d.querySelector('li[data-h="' + CSS.escape(dragged) + '"]'); if (now) now.classList.add('dragging'); });
    d.addEventListener('drop', e => e.preventDefault());
    d.addEventListener('close', () => d.remove());
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mymenu]')) { e.preventDefault(); menuEdit(); } });
  // A new workspace: a user like any other, in the same window as a new user, written by the member who makes it and
  // placed under @workspace with its maker as its first member.
  function newWorkspace() {
    if (!ME) return go(loginFor());
    const ws = W('workspace');
    dialog(Tx('SayNew7rbo', "New {}", ws.toLowerCase()), pic('workspace', 'folder-open'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="80" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', { cover: 'far fa-folder-open', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="2000"></textarea>')
      + dlgEnd(Tx('SayMakeThe4tsq', "Make the {}", ws.toLowerCase())), { save: 'newworkspace' });
  }
  // A new user, written by an administrator, in a window of its own. Opened from a list of users it is placed there too.
  function newUser(under, from) {
    if (!ME || !ME.admin) return;
    dialog(W('NewSource'), pic('NewSource', 'user'),
      fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" value="' + esc(from ? (from.name + ' copy').slice(0, 233) : '') + '" maxlength="233" autocomplete="off" required>')
      + fl('nu_handle', W('userhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Tx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like."))
      + coverField('nu_cover', from ? { cover: from.cover, coverRef: from.coverRef, name: from.name } : { cover: '', name: '' }, true)
      + fl('nu_bio', W('UserBio'), '<textarea class="field" id="nu_bio" name="bio" rows="3" maxlength="5000">' + esc(from ? from.bio || '' : '') + '</textarea>')
      + dlgEnd(W('NewSource')), { save: 'newuser', of: under ? under.of : '', side: under ? under.side : '' });
  }

  /* ---------- emoji: every one of them, by group or by a word ---------- */
  const EMO = { data: null, recent: [] };
  try { EMO.recent = JSON.parse(localStorage.getItem('mench.emoji') || '[]').filter(x => typeof x === 'string').slice(0, 24); } catch (e) { /* no storage here: recents last for this visit */ }
  async function emojiOpen(btn) {
    const box = $('emo'); if (!box) return;
    if (!box.hidden) { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    box.hidden = false; btn.setAttribute('aria-expanded', 'true');
    if (!EMO.data) { box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { EMO.data = await (await fetch('/emoji.json')).json(); } catch (e) { box.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
    box.innerHTML = '<input class="field" id="emoq" type="search" placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off">'
      + '<div class="emotabs" id="emotabs" role="tablist" aria-label="' + Hx('SayGroups', "Groups") + '"></div>'
      + '<div class="emolist" id="emolist" tabindex="-1"></div>';
    emojiList(''); emoTabs(EMO.recent.length ? 'r' : '0'); $('emoq').focus();
    $('emolist').addEventListener('scroll', emoFollow, { passive: true });
  }
  // The groups are named by icons, not by an emoji, so a group is never taken for an emoji to insert (Shervin, 8 December):
  // the one in view is drawn solid and dark, the others thin and grey.
  const EMO_ICON = { 'Smileys & Emotion': 'face-smile', 'People & Body': 'hand', 'Animals & Nature': 'paw', 'Food & Drink': 'burger', 'Travel & Places': 'plane', 'Activities': 'futbol', 'Objects': 'lightbulb', 'Symbols': 'heart', 'Flags': 'flag' };
  function emoTabs(on) {
    const bar = $('emotabs'); if (!bar || !EMO.data) return;
    const tabs = [...(EMO.recent.length ? [['r', Tx('SayRecentlyUsed', "Recently used"), 'clock']] : []), ...EMO.data.map((g, i) => [String(i), g.g, EMO_ICON[g.g] || 'face-smile'])];
    bar.dataset.on = on;
    bar.innerHTML = tabs.map(([k, name, ic]) => '<button type="button" role="tab" data-emog="' + k + '" aria-selected="' + (k === on) + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + icon(ic + (k === on ? '-on' : '')) + '</button>').join('');
  }
  function emoFollow() {
    const list = $('emolist'), bar = $('emotabs'); if (!list || !bar || ($('emoq') && $('emoq').value)) return;
    let on = EMO.recent.length ? 'r' : '0';
    for (const h of list.querySelectorAll('h4[id^="emog"]')) if (h.offsetTop - list.offsetTop <= list.scrollTop + 8) on = h.id.slice(4); else break;
    if (bar.dataset.on !== on) emoTabs(on);
  }
  const emoBtn = e => '<button type="button" data-e="' + esc(e[0]) + '" title="' + esc(e[1]) + '" aria-label="' + esc(e[1]) + '">' + e[0] + '</button>';
  function emojiList(query) {
    const list = $('emolist'); if (!list || !EMO.data) return;
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (words.length) {
      const hits = []; for (const g of EMO.data) for (const e of g.e) { const hay = e[1] + ' ' + e[2]; if (words.every(w => hay.includes(w))) hits.push(e); }
      list.innerHTML = hits.length ? '<div class="emogrid">' + hits.slice(0, 400).map(emoBtn).join('') + '</div>' : '<p class="dim">' + Hx('SayNoEmojiIsCalledThat066a', "No emoji is called that.") + '</p>';
      return;
    }
    const byChar = new Map(); for (const g of EMO.data) for (const e of g.e) byChar.set(e[0], e);
    const recent = EMO.recent.map(c => byChar.get(c)).filter(Boolean);
    list.innerHTML = (recent.length ? '<h4 id="emogr">' + Hx('SayRecentlyUsed', "Recently used") + '</h4><div class="emogrid">' + recent.map(emoBtn).join('') + '</div>' : '')
      + EMO.data.map((g, i) => '<h4 id="emog' + i + '">' + esc(g.g) + '</h4><div class="emogrid">' + g.e.map(emoBtn).join('') + '</div>').join('');
  }
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-emoji]'), pick = e.target.closest('#emo [data-e]'), tab = e.target.closest('[data-emog]');
    if (open) { e.preventDefault(); refShut(); return emojiOpen(open); }      // one menu at a time
    if (tab) { e.preventDefault(); if ($('emoq').value) { $('emoq').value = ''; emojiList(''); } const k = tab.dataset.emog, h = $('emog' + k); if (h) $('emolist').scrollTop = h.offsetTop - $('emolist').offsetTop; emoTabs(k); return; }
    if (!pick) return;
    e.preventDefault();
    const ta = $('ta'), c = pick.dataset.e; if (!ta) return;
    ta.setRangeText(c, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true }));      // where the cursor is; the list stays open for the next one
    EMO.recent = [c, ...EMO.recent.filter(x => x !== c)].slice(0, 24);
    try { localStorage.setItem('mench.emoji', JSON.stringify(EMO.recent)); } catch (err) { /* kept for this visit only */ }
  });
  document.addEventListener('input', e => { if (e.target.id === 'emoq') emojiList(e.target.value); });
  document.addEventListener('keydown', e => { const box = $('emo'); if (e.key === 'Escape' && box && !box.hidden && e.target.closest && e.target.closest('#emo')) { e.preventDefault(); e.stopPropagation(); box.hidden = true; const b = document.querySelector('[data-emoji]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } }, true);

  /* ---------- a look behind a number ----------
     Under a post and on a user's row every number counts something: replies, likes, views, saves; followers, followings,
     posts. A press on the number opens the first eight of what it counts, there, with the way to the whole list. */
  let peekBox = null;
  const peekClose = () => { if (peekBox) { peekBox.remove(); peekBox = null; document.querySelectorAll('[data-peek][aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); } };
  async function peekOpen(btn) {
    const was = btn.getAttribute('aria-expanded') === 'true'; peekClose(); if (was) return;
    const c = JSON.parse(btn.dataset.peek), box = document.createElement('div');
    box.className = 'peek'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', c.name);
    box.innerHTML = '<h4>' + esc(c.name) + '</h4><p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    // a number inside a window (a dialog is drawn above the whole page) opens inside that window, or it would open behind it
    const over = btn.closest('dialog[open]');
    (over || document.body).appendChild(box); peekBox = box; btn.setAttribute('aria-expanded', 'true');
    if (over) box.style.position = 'fixed';
    const place = () => { const r = btn.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
      box.style.left = (x + (over ? 0 : window.scrollX)) + 'px'; box.style.top = (y + (over ? 0 : window.scrollY)) + 'px'; };
    place();
    let r = null; try { r = await get('/api/peek?' + (c.post ? 'post=' + encodeURIComponent(c.post) : 'user=' + encodeURIComponent(c.user)) + '&what=' + c.what); } catch (e) { /* said below */ }
    if (peekBox !== box) return;
    const all = c.href ? '<a class="all" href="' + esc(c.href) + '">' + esc(W('SeeMore')) + '</a>' : '';
    box.innerHTML = '<h4>' + esc(c.name) + (r ? ' <span class="dim">' + n(r.count) + '</span>' : '') + '</h4>'
      + (!r ? '<p class="dim">' + Hx('SayThatDidNotLoadTryAgain55cf', "That did not load. Try again") + '</p>'
        : r.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayWhoTheyAreIsShownToTheAuthor7x88', "Who they are is shown to the author.") + '</p>'
        : !r.rows.length ? '<p class="dim">' + Hx('SayNoneYet39id', "None yet.") + '</p>'
        : '<ul>' + r.rows.map(x => x.post ? '<li><a href="/' + esc(x.post) + '">' + (x.by ? avatar({ cover: x.cover, name: x.name, handle: x.by }) : '<span class="av sq">#</span>') + '<span><b>' + esc(x.title) + '</b><small>' + (x.by ? '@' + esc(x.by) + ' · ' : '') + ago(x.time) + '</small></span></a></li>'
          : '<li><a href="/@' + esc(x.user) + '">' + avatar({ cover: x.cover, name: x.name, handle: x.user }) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.user) + '</small></span></a></li>').join('') + '</ul>'
          + all);
    place();
  }
  /* ---------- a glance: the card that opens over a reference ----------
     Resting the pointer on an @user or a #post anywhere (or reaching it with the keyboard) opens a small card: who or what
     it is, and its numbers. Each number is a button that opens its first eight, as everywhere else, so a reader can look
     at a user's followers or a post's replies without leaving the page they are reading. */
  const gl = { box: null, for: null, wait: 0, gone: 0, memo: new Map() };
  const glClose = () => { clearTimeout(gl.wait); clearTimeout(gl.gone); if (gl.box) { if (peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))) peekClose(); gl.box.remove(); gl.box = null; gl.for = null; } };
  const glHolds = () => !!gl.box && (gl.box.matches(':hover') || (!!gl.for && gl.for.matches(':hover')) || (!!peekBox && gl.box.contains(document.querySelector('[data-peek][aria-expanded=true]'))));      // a list opened from the card keeps the card
  const glLater = () => { clearTimeout(gl.gone); gl.gone = setTimeout(() => { if (!glHolds()) glClose(); }, 260); };
  const APP_HANDLES = () => new Set(Object.keys(APP_VIEWS).map(v => urlOf(v).slice(1)));
  // what can be glanced at: a reference in a text (its link says which), and anything that names its subject in data-glance
  const glName = a => a.dataset.glance ? (a.dataset.glance[0] === '@' ? '/' + a.dataset.glance : '/' + a.dataset.glance.slice(1)) : a.getAttribute('href');
  const glRef = t => { const a = t && t.closest && t.closest('a.at[href^="/@"], a.tag[href^="/"], [data-glance]'); if (!a || a.closest('.glance, .peek, #nav')) return null; return /^\/@?[A-Za-z0-9_]+$/.test(glName(a)) ? a : null; };
  // every link group a user or a post has with anything in it, by the ledger's own names, each leading to that list
  const glGroups = (groups, hrefOf) => !groups || !groups.length ? '' : '<div class="glgroups">' + groups.map(g => '<a href="' + hrefOf(g.key) + '"><b>' + n(g.count) + '</b> ' + esc(g.name) + '</a>').join('') + '</div>';
  function glHtml(r) {
    if (!r) return '<p class="dim">' + Hx('SayThisIsNoLongerOnTheLedger4zcr', "This is no longer on the ledger.") + '</p>';
    if (r.closed) return '<p class="dim">' + icon('lock') + ' ' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some members only.", esc(r.post)) + '</p>';
    if (r.user) return '<a class="glhead" href="/@' + esc(r.user) + '">' + avatar({ cover: r.cover, name: r.name, handle: r.user }) + '<span><b>' + esc(r.name) + '</b><small>@' + esc(r.user) + '</small></span></a>'
      + (r.bio ? '<p class="glbio">' + rich(r.bio, []).html + '</p>' : '') + glGroups(r.groups, k => '/@' + esc(r.user) + '?tab=' + encodeURIComponent(k));
    const body = rich(r.text, r.known), pic = (r.files || [])[0];
    return '<a class="glhead" href="/@' + esc(r.author.handle) + '">' + avatar(r.author) + '<span><b>' + esc(r.author.name || r.author.handle) + '</b><small>@' + esc(r.author.handle) + ' · ' + ago(r.time) + '</small></span></a>'
      + '<a class="gltitle" href="/' + esc(r.post) + '"><b>' + esc(r.title) + '</b><small>#' + esc(r.post) + '</small></a>'
      + (r.text ? '<p class="glbio">' + body.html + '</p>' : '') + (pic && pic.kind !== 'video' ? '<img class="glpic" src="' + esc(pic.url) + '" alt="" loading="lazy">' : '')
      + (r.starts && r.counts.next ? '<div class="acts gls"><span class="actg">' + seqBtn(r.post, r.counts.next, r.shape) + '</span></div>' : '') + glGroups(r.groups, k => '/' + esc(r.post) + '?links=' + encodeURIComponent(k));
  }
  async function glOpen(a) {
    if (gl.for === a && gl.box) return;
    glClose();
    const href = glName(a), user = href.startsWith('/@'), name = href.slice(user ? 2 : 1), key = (user ? '@' : '#') + name.toLowerCase();
    if (!user && APP_HANDLES().has(name.toLowerCase())) return;                // a link to an app's page is not a post
    const box = document.createElement('div'); box.className = 'glance'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', (user ? '@' : '#') + name);
    box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    const over = a.closest('dialog[open]'); (over || document.body).appendChild(box); if (over) box.style.position = 'fixed';
    gl.box = box; gl.for = a;
    const place = () => { const r = a.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
      box.style.left = (x + (over ? 0 : window.scrollX)) + 'px'; box.style.top = (y + (over ? 0 : window.scrollY)) + 'px'; };
    place();
    box.addEventListener('mouseenter', () => clearTimeout(gl.gone)); box.addEventListener('mouseleave', glLater);
    let hit = gl.memo.get(key);
    if (!hit || Date.now() - hit.at > 60000) { let r = null, ok = true; try { r = await get('/api/glance?' + (user ? 'user=' : 'post=') + encodeURIComponent(name)); } catch (e) { ok = false; } hit = { at: ok ? Date.now() : 0, r }; if (gl.memo.size > 300) gl.memo.clear(); gl.memo.set(key, hit); }
    if (gl.box !== box) return;
    box.innerHTML = glHtml(hit.r);
    if (over) box.querySelectorAll('a[href]').forEach(l => { l.target = '_blank'; l.rel = 'noopener'; });      // over a window (a post being written, a walk) nothing in the card may take the reader away from it
    place();
  }
  document.addEventListener('mouseover', e => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    const a = glRef(e.target);
    if (!a) { if (gl.box && !e.target.closest('.glance, .peek') && !(gl.for && gl.for.contains(e.target))) glLater(); return; }      // the page may have been drawn again under the card, taking away the link it opened from
    clearTimeout(gl.gone); if (gl.for === a) return;
    clearTimeout(gl.wait); gl.wait = setTimeout(() => { if (a.matches(':hover') && document.contains(a)) glOpen(a); }, 380);
  });
  document.addEventListener('mouseout', e => { const a = glRef(e.target); if (a) { clearTimeout(gl.wait); if (gl.for === a) glLater(); } });
  document.addEventListener('focusin', e => { const a = glRef(e.target); if (a && a.matches(':focus-visible')) glOpen(a); else if (gl.box && !e.target.closest('.glance, .peek')) glClose(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && gl.box && !peekBox) glClose(); });
  window.addEventListener('popstate', glClose);
  document.addEventListener('click', e => {                 // the eye at the end of a row: the same card, for a screen with nothing to hover with
    const eye = e.target.closest('[data-eye]'); if (!eye) return;
    e.preventDefault(); e.stopPropagation();
    const of = eye.parentElement.querySelector('[data-glance]'); if (!of) return;
    if (gl.for === of && gl.box) glClose(); else glOpen(of);
  }, true);
  document.addEventListener('click', e => { if (e.target.closest('[data-eye]')) return; if (gl.box && !e.target.closest('.glance, .peek')) glClose(); else if (gl.box && e.target.closest('.glance a, .glance [data-seq]')) setTimeout(glClose, 0); }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-peek]');
    if (b) { if (sel.on) return; e.preventDefault(); e.stopPropagation(); return peekOpen(b); }
    if (peekBox && !e.target.closest('.peek')) peekClose(); else if (peekBox && e.target.closest('.peek a')) peekClose();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && peekBox) { const b = document.querySelector('[data-peek][aria-expanded=true]'); peekClose(); if (b) b.focus(); } });
  // inside a row that is itself a link the number cannot be a button (a button may not stand inside a link), so there it is
  // a span that behaves as one: reached with Tab, pressed with Enter or the space bar
  const peekBtn = (c, inner, label, inLink) => '<' + (inLink ? 'span role="button" tabindex="0"' : 'button type="button"') + ' class="pk" data-peek="' + esc(JSON.stringify(c)) + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + inner + '</' + (inLink ? 'span' : 'button') + '>';
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[data-peek]')) { e.preventDefault(); e.stopPropagation(); peekOpen(e.target); } }, true);

  /* ---------- a home page that is a tree to walk (a site the ledger lists under @HomeTree) ----------
     The site stands at the root as the user it is, a circle. The posts it pins are its first branches, squares, and each
     post branches into the posts it leads to. One node is "here": the posts it leads to are named beside it, and a press on
     one steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press too.
     Everything named is a post on the ledger; nothing is drawn that is not there. */
  const grove = { path: null, grown: false, stop: null }, aboutGrove = { path: null, grown: false, stop: null };      // where the reader is in each tree: the home page's, and the one on the About page
  function groveHtml(forest) {
    const hint = (word('HomeTree') || {}).about || '', more = word('LearnMore');
    return '<section class="grove' + (ME ? ' brief' : '') + '" id="grove">'
      + '<div class="hero"><div>' + avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p>'
      + '<div class="go">' + (more ? '<a class="btn" href="' + urlOf('about') + '">' + esc(more.name) + icon('arrow-right') + '</a>' : '') + (ME ? '' : '<a class="btn line" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>') + '</div></div></div>'
      + '<div class="trail" id="trail" aria-live="polite"></div>'
      + '<div class="canopy" id="canopy" role="group" aria-label="' + esc(hint || SITE.name) + '" tabindex="-1"><svg class="edges" aria-hidden="true"></svg></div>'
      + '<a class="down" href="#feed" data-down aria-label="' + esc(W('posts')) + '">' + icon('chevron-down') + '</a></section>';
  }
  function groveStart(forest, sec, grove) {
    const box = sec && sec.querySelector('.canopy'), trail = sec && sec.querySelector('.trail'), svg = box && box.querySelector('svg'), inset = !!sec && sec.classList.contains('inset');
    if (!box || !svg) return;
    if (grove.stop) grove.stop();
    const P = forest.posts, hint = (word('HomeTree') || {}).about || '', calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
    const kids = path => path.length ? ((P[path[path.length - 1]] || { next: [] }).next.filter(t => P[t] && !path.includes(t))) : forest.roots.filter(t => P[t]);
    const ok = path => Array.isArray(path) && path.every((t, i) => kids(path.slice(0, i)).includes(t));
    let path = ok(grove.path) ? grove.path : forest.roots.length === 1 ? [forest.roots[0]] : [];      // a site with one pinned post opens on it
    const idOf = p => p.join('/'), nodes = new Map(), edges = new Map(), at = new Map();               // what is drawn, by the path that leads to it
    let frame = 0, want = new Map(), lines = [];
    // where everything stands for the node that is "here": the step before it to the left, what it leads to on the right
    function layout() {
      const Wd = box.clientWidth, Hd = box.clientHeight, small = Wd < 560, out = new Map(), ln = [];
      const first = kids(path), few = first.length <= 4, pad = parseFloat(getComputedStyle(box).paddingBottom) || 0;      // a few choices are drawn large
      const xNow = small ? 42 : 96, x1 = xNow + (small ? 66 : 150), lw = Math.max(110, Math.min(few ? 300 : 340, Wd - x1 - 40 - (small ? 44 : few ? 64 : 110)));
      const xs = [xNow, x1, x1 + 40 + lw + (small ? 4 : 26)]; while (xs.length < 5 && xs[xs.length - 1] + 56 < Wd - 14) xs.push(xs[xs.length - 1] + 56);
      const SLOT = few ? (small ? 74 : 104) : small ? 50 : 54, FAR = few ? 22 : 15, cy = (Hd - pad) / 2;
      box.style.setProperty('--lw', lw + 'px'); box.classList.toggle('few', few);
      if (path.length) { const pp = path.slice(0, -1); out.set(idOf(pp), { path: pp, x: small ? -24 : xNow - 120, y: cy, role: 'past', r: 7 }); ln.push([idOf(pp), idOf(path), 'walked']); }
      out.set(idOf(path), { path, x: xNow, y: cy, role: 'here', r: path.length ? 20 : 26 });
      const size = (p, level) => { const k = level < xs.length - 1 ? kids(p) : []; return Math.max(level === 1 ? SLOT : FAR, k.reduce((sum, t) => sum + size([...p, t], level + 1), 0)); };
      const total = first.reduce((sum, t) => sum + size([...path, t], 1), 0), fit = Math.min(1, (Hd - pad - 12) / Math.max(1, total));
      const place = (p, level, top) => {
        const h = size(p, level) * fit, k = level < xs.length - 1 ? kids(p) : [];
        out.set(idOf(p), { path: p, x: xs[level], y: top + h / 2, role: level === 1 ? 'next' : 'far', r: level === 1 ? (few ? 12 : 9) : 4, leaf: !kids(p).length, i: out.size });
        ln.push([idOf(p.slice(0, -1)), idOf(p), level === 1 ? 'choice' : 'far']);
        let y = top + (h - k.reduce((sum, t) => sum + size([...p, t], level + 1), 0) * fit) / 2;
        for (const t of k) { place([...p, t], level + 1, y); y += size([...p, t], level + 1) * fit; }
      };
      let y = cy - total * fit / 2;
      for (const t of first) { place([...path, t], 1, y); y += size([...path, t], 1) * fit; }
      box.classList.toggle('tight', SLOT * fit < 40);
      return [out, ln];
    }
    const curve = (a, b) => { const x0 = a.x + a.r + 3, x1 = b.x - b.r - 3, mx = (x0 + x1) / 2; return 'M' + x0.toFixed(1) + ' ' + a.y.toFixed(1) + 'C' + mx.toFixed(1) + ' ' + a.y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + b.y.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + b.y.toFixed(1); };
    function paint() {
      for (const [id, el] of nodes) { const p = at.get(id); if (p) { el.style.transform = 'translate(' + (p.x - p.r).toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translateY(-50%)'; el.style.opacity = p.o.toFixed(3); } }
      for (const [key, el] of edges) { const [a, b] = key.split('>'), pa = at.get(a), pb = at.get(b); if (pa && pb) { el.setAttribute('d', curve(pa, pb)); el.style.opacity = Math.min(pa.o, pb.o).toFixed(3); } }
    }
    function signals() {                                     // a point of light runs along each way that can be taken from here
      svg.querySelectorAll('.sig').forEach(x => x.remove());
      if (calm) return;
      let i = 0;
      for (const [a, b, kind] of lines) if (kind === 'choice' && edges.has(a + '>' + b)) {
        const dot = document.createElementNS(NS, 'circle'), move = document.createElementNS(NS, 'animateMotion');
        dot.setAttribute('r', '2.4'); dot.setAttribute('class', 'sig');
        move.setAttribute('dur', '2.8s'); move.setAttribute('begin', (-0.45 * i++).toFixed(2) + 's'); move.setAttribute('repeatCount', 'indefinite'); move.setAttribute('path', edges.get(a + '>' + b).getAttribute('d'));
        dot.appendChild(move); svg.appendChild(dot);
      }
    }
    function draw(grow) {
      const [next, ln] = layout(), here = at.get(idOf(path)) || { x: next.get(idOf(path)).x, y: next.get(idOf(path)).y };
      want = next; lines = ln;
      // nodes: one button for each, made once and moved
      for (const [id, w] of next) {
        let el = nodes.get(id);
        const post = w.path.length ? P[w.path[w.path.length - 1]] : null, title = post ? post.title : SITE.name;
        if (!el) {
          el = document.createElement('button'); el.type = 'button'; el.dataset.node = id;
          el.innerHTML = '<span class="g">' + (post ? '' : avatar({ cover: SITE.logo, name: SITE.name })) + '</span><span class="lb"></span>';
          el.querySelector('.lb').textContent = title;
          box.appendChild(el); nodes.set(id, el);
          const from = at.get(idOf(w.path.slice(0, -1))) || here;                       // a new node grows out of the one it follows
          at.set(id, { x: from.x, y: from.y, r: w.r, o: 0 });
        }
        el.className = 'nd ' + (post ? 'npost ' : 'nsite ') + w.role + (w.leaf ? ' leaf' : ''); el.removeAttribute('aria-hidden');
        el.style.setProperty('--i', w.i || 0);
        el.tabIndex = w.role === 'far' ? -1 : 0;
        el.setAttribute('aria-label', w.role === 'here' ? title + (post ? '. Open this post' : '') : w.role === 'past' ? 'Back to ' + title : title);
        if (w.role === 'here') el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      }
      // the order in the page is the order on the screen, so the Tab key walks it as the eye does: back, here, the choices from the top
      const rank = { past: 0, here: 1, next: 2, far: 3 }, order = [...next].sort((a, b) => rank[a[1].role] - rank[b[1].role] || a[1].y - b[1].y).map(x => nodes.get(x[0])), held = document.activeElement;
      order.forEach((el, i) => { const before = box.children[i + 1] || null; if (before !== el) box.insertBefore(el, before); });      // children[0] is the drawing of the links
      if (held && held !== document.activeElement && box.contains(held)) held.focus({ preventScroll: true });
      for (const [a, b, kind] of ln) { const key = a + '>' + b; let el = edges.get(key); if (!el) { el = document.createElementNS(NS, 'path'); svg.insertBefore(el, svg.firstChild); edges.set(key, el); } el.setAttribute('class', kind); }
      const keep = new Set(ln.map(l => l[0] + '>' + l[1]));
      for (const [id, el] of nodes) if (!next.has(id)) { el.className = 'nd gone'; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); }      // on its way out: not a choice any more
      svg.querySelectorAll('.sig').forEach(x => x.remove());
      // then everything moves to where it now stands; what is no longer in sight fades where it is
      const from = new Map([...at].map(([id, p]) => [id, { ...p }])), t0 = performance.now(), DUR = calm ? 0 : 620;
      const delay = id => grow && !calm ? Math.max(0, (id ? id.split('/').length : 0) - path.length) * 150 : 0;
      cancelAnimationFrame(frame);
      const tick = now => {
        let busy = false;
        for (const [id, p] of from) {
          const w = next.get(id), t = DUR ? Math.min(1, Math.max(0, (now - t0 - delay(id)) / DUR)) : 1, e = 1 - Math.pow(1 - t, 3);
          if (t < 1) busy = true;
          at.set(id, w ? { x: p.x + (w.x - p.x) * e, y: p.y + (w.y - p.y) * e, r: p.r + (w.r - p.r) * e, o: p.o + (1 - p.o) * e } : { ...p, o: p.o * (1 - e) });
        }
        paint();
        if (busy) return void (frame = requestAnimationFrame(tick));
        for (const [id, el] of nodes) if (!next.has(id)) { el.remove(); nodes.delete(id); at.delete(id); }
        for (const [key, el] of edges) if (!keep.has(key)) { el.remove(); edges.delete(key); }
        signals();
      };
      frame = requestAnimationFrame(tick);
      // beside the tree: the way walked, and what the post that is "here" says
      const post = path.length ? P[path[path.length - 1]] : null, steps = [[], ...path.map((t, i) => path.slice(0, i + 1))], shown = steps.length > 5 ? [steps[0], null, ...steps.slice(-3)] : steps;
      trail.innerHTML = '<ol class="crumbs">' + shown.map(s => s === null ? '<li class="gap" aria-hidden="true">…</li>'
        : '<li class="' + (s.length ? 'npost' : 'nsite') + (s.length === path.length ? ' here' : '') + '"><button type="button" data-step="' + esc(idOf(s)) + '"' + (s.length === path.length ? ' aria-current="step"' : '') + '>' + esc(s.length ? P[s[s.length - 1]].title : SITE.name) + '</button></li>').join('') + '</ol>'
        + '<p class="said">' + esc(post ? post.text : hint) + '</p>'
        + (post ? '<a class="open" href="/' + esc(path[path.length - 1]) + '">' + icon('arrow-right') + '<span>#' + esc(path[path.length - 1]) + '</span></a>' : '');
      const row = trail.querySelector('.crumbs'); row.scrollLeft = row.scrollWidth;
    }
    const step = to => { if (!ok(to)) return; path = to; grove.path = to; draw(false); };
    const onClick = e => {
      if (e.target.closest('[data-down]')) { e.preventDefault(); const feed = $('feed'); if (feed) feed.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); return; }
      const b = e.target.closest('[data-node], [data-step]');
      if (!b || !sec.contains(b)) return;
      const id = b.dataset.node !== undefined ? b.dataset.node : b.dataset.step, to = id ? id.split('/') : [];
      if (idOf(to) === idOf(path)) { if (path.length && b.dataset.node !== undefined) go('/' + path[path.length - 1]); return; }      // the node that is "here" opens its post
      step(to);
      if (b.dataset.node !== undefined) { const first = box.querySelector('.nd.next') || box.querySelector('.nd.here'); if (first && e.detail === 0) first.focus(); }   // by keyboard, the reader goes on from the first choice
    };
    const onKey = e => {
      const on = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.nd') : null, list = [...box.querySelectorAll('.nd.next')].sort((a, b) => at.get(a.dataset.node).y - at.get(b.dataset.node).y);
      if (e.key === 'ArrowLeft' && path.length) { e.preventDefault(); step(path.slice(0, -1)); requestAnimationFrame(() => { const el = box.querySelector('.nd.here'); if (el) el.focus(); }); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) { e.preventDefault(); const i = list.indexOf(on), el = list[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]; el.focus(); }
      else if (e.key === 'ArrowRight' && on && on.classList.contains('next')) { e.preventDefault(); on.click(); }
    };
    // the tree reaches from the column to the edge of the window, and stands beside the words when there is room
    const fit = () => {
      const main = sec.parentElement.getBoundingClientRect(), lit = document.body.classList.contains('lit'), bleed = lit && !inset ? Math.max(0, document.documentElement.clientWidth - main.right - 20) : 0;
      sec.style.setProperty('--bleed', bleed + 'px'); sec.classList.toggle('beside', !inset && main.width + bleed >= 880);
      if (box.clientWidth && nodes.size) { const [next, ln] = layout(); want = next; lines = ln; for (const [id, w] of next) if (at.has(id)) at.set(id, { x: w.x, y: w.y, r: w.r, o: 1 }); paint(); signals(); }
    };
    sec.addEventListener('click', onClick); box.addEventListener('keydown', onKey);
    const seen = 'ResizeObserver' in window ? new ResizeObserver(fit) : null; if (seen) seen.observe(document.documentElement);
    window.addEventListener('resize', fit);
    grove.stop = () => { cancelAnimationFrame(frame); window.removeEventListener('resize', fit); if (seen) seen.disconnect(); grove.stop = null; };
    fit(); draw(!grove.grown); grove.grown = true;
  }

  /* ---------- focus: walking a tree with nothing else on the screen ----------
     Start on a post that leads somewhere opens this. The whole tree is read once, with its pictures, so every step after
     that is already here: one post fills the screen, a swipe up (or ↓, or the button) goes on, a swipe down goes back.
     A post that asks something is answered where it stands. The way through follows the answers: a choice leads to what
     was picked, and what the other posts lead to waits its turn, in the author's order. A member's steps and answers are
     written to the ledger as they go (see discover.js); at the end the reader is back on the page they started from.
     It is a way of reading, not a page: it has no address of its own. */
  const fx = { box: null, data: null, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false, wheelAt: 0, y0: null };
  const fxCur = () => fx.path[fx.path.length - 1];
  const fxPost = tag => fx.data.posts[tag];
  const fxAns = tag => fx.ans[tag] || (fx.ans[tag] = { picks: [], value: '', file: '' });
  const fxChoice = p => !!p.options && p.options.length > 0;
  const fxTyped = p => ['text', 'number', 'date', 'url'].includes(p.input);
  const fxAnswered = p => { const a = fxAns(p.hashtag); return fxChoice(p) ? a.picks.length > 0 : p.input === 'file' ? !!a.file : fxTyped(p) ? !!a.value.trim() : true; };
  // why the reader cannot go on from here, or '' when they can
  function fxHeld(p) {
    if (p.pay) return Tx('SayThisStepTakesAPaymentAndPaymentsAreNotConnec8k98', "This step takes a payment, and payments are not connected yet.");
    if (fxAnswered(p)) return '';
    if (p.input === 'single') return Tx('SayPickOneToGoOn', "Pick one to go on");
    if (!p.required) return '';
    return !fx.data.signed && !fxChoice(p) ? Tx('SaySignInToAnswerThisStep', "Sign in to answer this step") : p.input === 'multi' ? Tx('SayPickAtLeastOneToGoOn', "Pick at least one to go on") : p.input === 'file' ? Tx('SayThisStepAsksForAPhotoOrAVideo', "This step asks for a photo or a video") : Tx('SayThisStepAsksForAnAnswer', "This step asks for an answer");
  }
  // where the way leads from a step: what was picked (or everything it leads to), then what was waiting, each post once
  function fxAfter(c) {
    const p = fxPost(c.tag), seen = new Set(fx.path.map(x => x.tag)), kids = fxChoice(p) ? p.next.filter(t => fxAns(c.tag).picks.includes(t)) : p.next;
    const line = [...kids, ...c.pending].filter((t, i, all) => fxPost(t) && !seen.has(t) && all.indexOf(t) === i);
    return line.length ? { tag: line[0], pending: line.slice(1) } : null;
  }
  // An answer that was picked and has nothing more to it (no text, no file, no question, nothing it leads to) was read in
  // full when it was picked: landing on it would be the same thing twice, so the walk passes through it without stopping.
  const fxEcho = tag => { const p = fxPost(tag); return !!p && !p.text.trim() && !(p.files || []).length && !p.input && !p.pay && !p.next.length && fx.path.some(x => fxChoice(fxPost(x.tag)) && fxAns(x.tag).picks.includes(tag)); };
  function fxSlide(p) {
    const body = rich(p.text, p.known, p.files, true), a = fxAns(p.hashtag), signed = fx.data.signed, must = p.required ? ' <span class="fxmust">' + esc(W('Required')) + '</span>' : '';
    const login = '<p class="fxnote">' + icon('lock') + '<span><a href="' + urlOf('login') + '">' + esc(W('login')) + '</a> ' + Hx('SayToAnswerThisStep68ko', "to answer this step.") + (p.required ? '' : ' ' + Hx('SayYouCanPassIt8zm3', "You can pass it.")) + '</span></p>';
    let ask = '';
    if (p.pay) ask = '<p class="fxnote">' + icon('lock') + '<span>' + Hx('SayThisStepTakesAPaymentAndPaymentsAreNotConnec8k98', "This step takes a payment, and payments are not connected yet.") + '</span></p>';
    else if (fxChoice(p)) ask = '<div class="fxopts" role="group" aria-label="' + (p.input === 'single' ? Hx('SayPickOne', "Pick one") : Hx('SayPickAnyThatApply', "Pick any that apply")) + '"><p class="fxhow">' + (p.input === 'single' ? Hx('SayPickOne', "Pick one") : Hx('SayPickAnyThatApply', "Pick any that apply")) + must + '</p>'
      + p.options.map((o, i) => '<button type="button" class="fxopt" data-pick="' + esc(o.hashtag) + '" aria-pressed="' + a.picks.includes(o.hashtag) + '">' + (i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : '<kbd></kbd>') + '<span>' + esc(o.title) + '</span>' + icon('check') + '</button>').join('') + '</div>';
    else if (p.input === 'file') ask = !signed ? login : '<div class="fxfile"><p class="fxhow">' + esc(W('FileUpload')) + must + '</p><button type="button" class="btn line" data-fx="file">' + icon('image') + Hx('SayChooseAPhotoOrAVideo', "Choose a photo or a video") + '</button><input type="file" id="fxup" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden>'
      + '<p class="fxfiled" id="fxfiled"' + (a.file ? '' : ' hidden') + '>' + icon('check') + '<span>' + (a.file ? Hx('SaySent90d1', "Sent: @{}", esc(a.file)) : '') + '</span></p></div>';
    else if (fxTyped(p)) ask = !signed ? login : '<label class="fxfield"><span class="fxhow">' + ({ text: Tx('SayYourAnswer', "Your answer"), number: Tx('SayANumber', "A number"), date: Tx('SayADate', "A date"), url: 'A web address' })[p.input] + must + '</span>'
      + (p.input === 'text' ? '<textarea id="fxv" rows="4" maxlength="5000">' + esc(a.value) + '</textarea>'
        : '<input id="fxv" ' + (p.input === 'number' ? 'type="text" inputmode="decimal"' : p.input === 'date' ? 'type="date"' : 'type="url" placeholder="https://"') + ' value="' + esc(a.value) + '">') + '</label>';
    return '<div class="fxin"><h2 class="fxt">' + esc(p.title || '#' + p.hashtag) + '</h2><div class="text">' + body.html + '</div>' + mediaOf(p, body.media) + ask + '</div>';
  }
  function fxFoot() {
    const box = fx.box, c = fxCur(), back = box.querySelector('[data-fx=back]'), next = box.querySelector('[data-fx=next]'), say = box.querySelector('.fxsay');
    if (fx.done) { back.hidden = true; next.disabled = false; next.textContent = Tx('SayDone', "Done"); say.textContent = fx.failed || ''; say.classList.toggle('bad', !!fx.failed); box.querySelector('.fxbar i').style.width = '100%'; box.querySelector('.fxn').textContent = ''; return; }
    const p = fxPost(c.tag), held = fxHeld(p), passing = !held && !!p.input && !fxAnswered(p);
    back.hidden = fx.path.length < 2; back.textContent = W('Back');
    next.disabled = !!held; next.textContent = passing ? W('Skip') : fx.path.length === 1 && !fx.data.started ? W('start') : W('NextStep');
    say.textContent = fx.failed || held; say.classList.toggle('bad', !!fx.failed);
    const to = fxAfter(c), all = fx.path.length + (to ? to.pending.length + 1 : c.pending.length);      // what is known to be left: a choice not yet made may add to it
    box.querySelector('.fxbar i').style.width = Math.round(100 * (fx.path.length - 1) / Math.max(1, all)) + '%';
    box.querySelector('.fxbar').setAttribute('aria-valuenow', String(fx.path.length));
    box.querySelector('.fxn').textContent = fx.path.length + ' / ' + Math.max(all, fx.path.length);
  }
  // put a slide on the stage; dir 1 comes up from below, -1 comes down from above, 0 is simply there
  function fxShow(html, dir) {
    const stage = fx.box.querySelector('.fxstage'), old = stage.querySelector('.fxslide:not(.out)'), el = document.createElement('article');
    el.className = 'fxslide'; el.tabIndex = -1; el.innerHTML = html;
    const calm = !dir || !old || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.querySelectorAll('.fxslide.out').forEach(x => x.remove());
    if (calm) { if (old) old.remove(); stage.appendChild(el); }
    else {
      fx.moving = true; el.classList.add(dir > 0 ? 'below' : 'above'); stage.appendChild(el); old.classList.add('out');
      requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove('below', 'above'); old.classList.add(dir > 0 ? 'above' : 'below'); }));
      setTimeout(() => { old.remove(); fx.moving = false; }, 300);
    }
    fxFoot();
    const typing = el.querySelector('#fxv');
    if (typing && window.matchMedia('(pointer: fine)').matches) setTimeout(() => typing.focus({ preventScroll: true }), calm ? 0 : 310); else el.focus({ preventScroll: true });
  }
  function fxSave(tag) {                                     // what the member left at a step, to the ledger, one after another and without making them wait
    if (!fx.data.signed) return;
    const p = fxPost(tag), a = fxAns(tag), body = { root: fx.data.root, post: tag, picks: fxChoice(p) ? a.picks : undefined, value: fxTyped(p) ? a.value : undefined, file: p.input === 'file' ? a.file : undefined }, key = JSON.stringify(body);
    if (fx.sent[tag] === key) return;
    fx.sent[tag] = key;
    fx.saving = fx.saving.then(async () => {
      let r = null; try { r = await post('/api/step', body); } catch (e) { /* said below */ }
      if (!r || !r.ok) { delete fx.sent[tag]; fx.failed = (r && r.error) || Tx('SayAStepWasNotSavedCheckYourConnection0ozc', "A step was not saved. Check your connection"); } else { fx.failed = ''; fx.data.started = true; }
      if (fx.box && fx.box.open) fxFoot();
    });
  }
  function fxNext() {
    if (!fx.data) return;
    if (fx.done) return fxLeave();
    if (fx.moving) return;
    const c = fxCur(), p = fxPost(c.tag), v = fx.box.querySelector('#fxv');
    if (v) fxAns(c.tag).value = v.value;
    if (fxHeld(p)) return fxFoot();
    if (v && v.value.trim() && !v.checkValidity()) { fx.box.querySelector('.fxsay').textContent = p.input === 'url' ? Tx('SayThatIsNotAWebAddress', "That is not a web address") : Tx('SayThatIsNotA060n', "That is not a {}", p.input); return; }
    fxSave(c.tag);
    let to = fxAfter(c);
    while (to && fxEcho(to.tag)) { fx.path.push({ ...to, echo: true }); fxSave(to.tag); to = fxAfter(fxCur()); }
    if (!to) return fxEnd();
    fx.path.push(to); fxShow(fxSlide(fxPost(to.tag)), 1);
  }
  function fxBack() {
    if (fx.moving || !fx.data || fx.done || fx.path.length < 2) return;
    const v = fx.box.querySelector('#fxv'); if (v) fxAns(fxCur().tag).value = v.value;
    fx.path.pop(); while (fx.path.length > 1 && fxCur().echo) fx.path.pop();
    fxShow(fxSlide(fxPost(fxCur().tag)), -1);
  }
  function fxEnd() {
    fx.done = true;
    const count = fx.path.filter(x => !x.echo).length, signed = fx.data.signed;
    fxShow('<div class="fxin fxdone"><span class="fxcheck">' + icon('check') + '</span><h2 class="fxt">' + esc(W('Youre100Done')) + '</h2><p class="dim">' + Hx('SayStartToEnd9o0w', "{}, start to end.", '' + count + (count === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts"))) + '</p>'
      + '<p class="fxkept" id="fxkept">' + (signed ? Hx('SaySavingYourSteps9vuj', "Saving your steps…") : Hx('SayNothingWasKeptYouAreNotSignedInAndYourStepsA5u5m', "Nothing was kept: you are not signed in. {} and your steps and answers stay with you.", '<a href="' + urlOf('login') + '">' + (esc(W('login'))) + '</a>')) + '</p></div>', 1);
    if (signed) fx.saving.then(() => { const k = document.getElementById('fxkept'); if (k) k.textContent = fx.failed ? Tx('SayNotEverythingWasSaved35do', "Not everything was saved: {}", fx.failed) : Tx('SayYourStepsAndAnswersAreOnTheLedger26kl', "Your steps and answers are on the ledger."); if (fx.box && fx.box.open) fxFoot(); });
  }
  // leaving, at the end or before it: back on the page that was under it, read again so its numbers are current
  function fxLeave(href) {
    if (!fx.box || !fx.box.open) return;
    fx.box.close(); fx.box.querySelector('.fxstage').innerHTML = ''; fx.data = null;
    if (href) { if (history.state && history.state.fx) history.replaceState(null, '', href); else history.pushState(null, '', href); window.scrollTo(0, 0); return render(); }
    if (history.state && history.state.fx) history.back(); else render();
  }
  function fxBox() {
    if (fx.box) return fx.box;
    const d = document.createElement('dialog'); d.className = 'fx'; d.id = 'fx'; d.setAttribute('aria-label', 'One post at a time');
    d.innerHTML = '<header class="fxtop"><button type="button" class="fxx" data-fx="leave" aria-label="' + Hx('SayLeaveAndGoBackToThePage', "Leave and go back to the page") + '" title="' + Hx('SayLeave', "Leave") + '">' + icon('times') + '</button>'
      + '<div class="fxbar" role="progressbar" aria-label="' + Hx('SayHowFarThrough', "How far through") + '" aria-valuemin="1"><i></i></div><span class="fxn" aria-hidden="true"></span></header>'
      + '<div class="fxstage"></div>'
      + '<footer class="fxfoot"><button type="button" class="btn line" data-fx="back"></button><span class="fxsay" role="status" aria-live="polite"></span><button type="button" class="btn" data-fx="next"></button></footer>';
    document.body.appendChild(d); fx.box = d;
    d.addEventListener('cancel', e => { e.preventDefault(); fxLeave(); });           // Escape
    d.addEventListener('click', async e => {
      const a = e.target.closest('a[href]');
      if (a && !a.closest('.media')) { const href = a.getAttribute('href'); if (href.startsWith('/') && !a.target) { e.preventDefault(); fxLeave(href); } return; }
      const b = e.target.closest('[data-fx]'), pick = e.target.closest('[data-pick]');
      if (b) { const does = b.dataset.fx; if (does === 'leave') fxLeave(); else if (does === 'next') fxNext(); else if (does === 'back') fxBack(); else if (does === 'file') d.querySelector('#fxup').click(); return; }
      if (pick && fx.data && !fx.done) fxPick(pick.dataset.pick);
    });
    d.addEventListener('input', e => { if (e.target.id === 'fxv' && fx.data) { fxAns(fxCur().tag).value = e.target.value; fx.failed = ''; fxFoot(); } });
    d.addEventListener('change', async e => {
      if (e.target.id !== 'fxup' || !e.target.files.length || !fx.data) return;
      const f = e.target.files[0], tag = fxCur().tag, lim = SITE.uploads, out = d.querySelector('#fxfiled'), say = t => { out.hidden = false; out.querySelector('span').textContent = t; };
      const video = /^video\//.test(f.type);
      if (!lim || !/^(image|video)\//.test(f.type)) return say(Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"));
      say('Preparing…'); const blob = video ? f : await smaller(f);
      if (blob.size > (video ? lim.video : lim.photo)) return say(Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", (sizeOf(video ? lim.video : lim.photo))));
      const r = await sendFile(blob, part => say(Tx('SaySending6948', "Sending: {}%", (Math.round(part * 100)))));
      if (!r.ok) return say(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      fxAns(tag).file = r.handle; if (fx.data && fxCur().tag === tag) { say(Tx('SaySent90d1', "Sent: @{}", r.handle)); fxFoot(); }
    });
    // a swipe: up goes on, down goes back, once the post itself has no further to scroll that way
    const edge = dir => { const s = d.querySelector('.fxslide:not(.out)'); return !s || (dir > 0 ? s.scrollTop + s.clientHeight >= s.scrollHeight - 4 : s.scrollTop <= 2); };
    d.addEventListener('touchstart', e => { fx.y0 = e.target.closest('.fxfoot, .fxtop, textarea') ? null : e.touches[0].clientY; fx.edge0 = [edge(-1), edge(1)]; }, { passive: true });
    d.addEventListener('touchend', e => {
      if (fx.y0 === null || !fx.data) return;
      const dy = fx.y0 - e.changedTouches[0].clientY; fx.y0 = null;
      if (dy > 70 && fx.edge0[1] && edge(1)) fxNext(); else if (dy < -70 && fx.edge0[0] && edge(-1)) fxBack();
    }, { passive: true });
    d.addEventListener('wheel', e => {
      if (!fx.data || Math.abs(e.deltaY) < 30 || e.target.closest('textarea')) return;
      const dir = e.deltaY > 0 ? 1 : -1, now = Date.now();
      if (!edge(dir) || now - fx.wheelAt < 700) return;
      fx.wheelAt = now; if (dir > 0) fxNext(); else fxBack();
    }, { passive: true });
    d.addEventListener('keydown', e => {
      if (!fx.data || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target, typing = /INPUT|TEXTAREA/.test(t.tagName);
      if (e.key === 'Enter' && t.tagName === 'INPUT') { e.preventDefault(); return fxNext(); }      // in a box of several lines Enter is a new line
      if (typing) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); fxNext(); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); fxBack(); }
      else if (/^[1-9]$/.test(e.key) && !fx.done) { const p = fxPost(fxCur().tag); if (fxChoice(p) && p.options[e.key - 1]) { e.preventDefault(); fxPick(p.options[e.key - 1].hashtag); } }
    });
    return d;
  }
  function fxPick(tag) {
    const c = fxCur(), p = fxPost(c.tag), a = fxAns(c.tag);
    if (!fxChoice(p) || !p.next.includes(tag)) return;
    a.picks = p.input === 'single' ? [tag] : a.picks.includes(tag) ? a.picks.filter(x => x !== tag) : [...a.picks, tag];
    fx.box.querySelectorAll('.fxslide:not(.out) [data-pick]').forEach(b => b.setAttribute('aria-pressed', String(a.picks.includes(b.dataset.pick))));
    fx.failed = ''; fxFoot();
  }
  async function focusOpen(tag, pick) {
    const d = fxBox();
    Object.assign(fx, { data: null, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false });
    d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p class="dim" role="status">' + Hx('SayReadingTheTree0b5u', "Reading the tree…") + '</p></div></div>';
    d.querySelector('[data-fx=back]').hidden = true; const nx = d.querySelector('[data-fx=next]'); nx.disabled = true; nx.textContent = W('NextStep'); d.querySelector('.fxsay').textContent = ''; d.querySelector('.fxn').textContent = ''; d.querySelector('.fxbar i').style.width = '0';
    if (!d.open) { d.showModal(); history.pushState({ fx: 1 }, '', location.href); }
    let data = null; try { data = await get('/api/discover/' + encodeURIComponent(tag)); } catch (e) { /* said below */ }
    if (!d.open) return;
    if (!data) { d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p role="alert">' + Hx('SayThatTreeDidNotLoadLeaveAndTryAgain5gzi', "That tree did not load. Leave and try again.") + '</p></div></div>'; return; }
    // one post that leads nowhere and asks nothing is not a tree: there is nothing to walk and nothing to be done with
    if (Object.keys(data.posts).length < 2 && !(data.posts[data.root] || {}).input) { fxLeave(); return; }
    fx.data = data;
    for (const [t, was] of Object.entries(data.done || {})) { fx.ans[t] = { picks: (was.picks || []).filter(x => data.posts[x]), value: was.value || '', file: was.file || '' }; }
    if (pick && data.posts[data.root].next.includes(pick) && fxChoice(data.posts[data.root])) { const a = fxAns(data.root); a.picks = data.posts[data.root].input === 'single' ? [pick] : [...new Set([...a.picks, pick])]; }
    // every picture of every post, asked for now, so no step waits for one
    Object.values(data.posts).flatMap(p => p.files || []).filter(f => f.kind !== 'video').slice(0, 200).forEach(f => { const im = new Image(); im.decoding = 'async'; im.src = f.url; });
    // a member who walked part of it before picks up at the first post they have not been through
    fx.path = [{ tag: data.root, pending: [] }];
    if (data.started && !pick) {
      for (let i = 0; i < 2000; i++) { const c = fxCur(), p = fxPost(c.tag); if ((!data.done[c.tag] && !c.echo) || fxHeld(p)) break; const to = fxAfter(c); if (!to) { fx.path = [{ tag: data.root, pending: [] }]; break; } fx.path.push(fxEcho(to.tag) ? { ...to, echo: true } : to); }
      while (fx.path.length > 1 && fxCur().echo) fx.path.pop();
      for (const x of fx.path.slice(0, -1)) { const p = fxPost(x.tag), a = fxAns(x.tag); fx.sent[x.tag] = JSON.stringify({ root: data.root, post: x.tag, picks: fxChoice(p) ? a.picks : undefined, value: fxTyped(p) ? a.value : undefined, file: p.input === 'file' ? a.file : undefined }); }
    }
    fxShow(fxSlide(fxPost(fxCur().tag)), 0);
    if (fx.path.length > 1) d.querySelector('.fxsay').textContent = Tx('SayPickingUpWhereYouLeftOff', "Picking up where you left off");
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); treeMap({ name: W('TreeMap'), cover: '' }, b.dataset.seq); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-focus]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); focusOpen(b.dataset.focus, b.dataset.pickFirst || ''); } }, true);

  /* ---------- AI apps: connecting one with your own key ----------
     Following an AI app (a user under @AIApps) opens this window. The member pastes an API key of their own; the server
     tries it with the service and, if it is accepted, keeps it on the member's Follow link, a private value. From then on a post of theirs
     that references the app is answered by it, in public, as a reply written by the exact model. The same window, opened
     from the app's profile, changes the model, replaces the key, or removes the connection (the follow stays). */
  // The window of a member's connection to an AI app (Shervin, 10 December, 2:40 pm): with none, it makes one, a user they
  // name, with their key; with one, it is that connection's: the versions its key can use, a new key, its removal. Following
  // the app opens it with fresh set, offering a connection and asking for nothing: a follow keeps no key.
  async function aiOpen(handle, fresh) {
    let u = null; try { u = await get('/api/user/' + encodeURIComponent(handle)); } catch (e) { /* said below */ }
    if (!u || !u.ai) return toast(Tx('SayIsNotAnAIApp07k4', "@{} is not an AI app", handle));
    const ai = u.ai, mine = ai.connected ? ai.connection || { handle: '', name: u.name } : null, adding = !mine;
    let d = $('aid'); if (!d) { d = document.createElement('dialog'); d.id = 'aid'; d.className = 'dlg aid'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; render(); sugRefresh(); }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); }
    const top = '<h2>' + avatar(u) + '<span>' + (mine ? esc(mine.name) + ' · @' + esc(u.handle) : fresh ? Hx('SayYouNowFollow33up', "You now follow @{}.", esc(u.handle)) : Hx('SayANewConnectionTo3mx2', "A new connection to @{}", esc(u.handle))) + '</span></h2>';
    // every AI model and every key the member has connected, and the agents that bring Mench in, are in Connectors
    const allAgents = '<p class="hint aiall">' + Hx('SayEveryConnectionYouHaveToAIModelsAndToEveryOt7g5f', "Every connection you have, to AI models and to every other app, and the agents that bring Mench in: {}", '<a class="u" href="' + urlOf('pms') + '#aimodels" data-close>' + esc(W('PMSImporter')) + '</a>') + '</p>';
    const nameField = () => fl('ainame', Tx('SayNameTheConnection', "Name the connection"), '<input class="field" id="ainame" name="label" maxlength="60" autocomplete="off" required value="' + esc(u.name) + '" placeholder="' + esc(u.name) + ' ' + Hx('SayWork', "Work") + '">',
      Tx('SayItIsAUserOfItsOwnYoursToManageInConnectorsUn6piz', "It is a user of its own, yours to manage in Connectors. Unfollowing @{} leaves it as it is.", u.handle));
    const keyField = label => fl('aikey', label, '<input class="field" id="aikey" name="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="400" placeholder="' + esc(ai.who) + ' ' + Hx('SayAPIKey67x3', "API key") + '">',
      ai.where ? Tx('SayCreateOneAtItIsTriedWithOnceThenKeptOnTheLed5xjv', "Create one at {}. It is tried with {} once, then kept on the ledger as a private value: it is never shown again, to you included.", esc(ai.where), esc(ai.who))
        : Tx('SayItIsTriedWithOnceThenKeptOnTheLedgerAsAPriva80vg', "It is tried with {} once, then kept on the ledger as a private value: it is never shown again, to you included.", esc(ai.who)));
    // a service of the member's own (the app is placed under @AIEndpointOwn): where it is, kept with its key
    const addressField = again => !ai.own ? '' : fl('aiaddr', again ? Tx('SayANewAddressIfItMoved14ci', "A new address, if it moved") : Tx('SayTheAddressOfYourService', "The address of your service"), '<input class="field" id="aiaddr" name="address" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" placeholder="' + Hx('SayHttpsApiExampleComV15d0t', "https://api.example.com/v1") + '">',
      again ? Tx('SayLeftEmptyTheAddressStaysAsItIs1uki', "Left empty, the address stays as it is{}.", ai.host ? ': ' + ai.host : '') : Tx('SayAnyServiceThatSpeaksOpenAIsChatCompletionsBy0r7l', "Any service that speaks OpenAI's Chat Completions, by its https address up to /v1. It is kept with your key, as one private value. An address inside a private network is not asked."));
    if (!ai.connectable) d.innerHTML = '<form novalidate>' + top + '<p class="say">' + (fresh ? Hx('SayYouNowFollow33up', "You now follow @{}.", esc(u.handle)) + ' ' : '') + (ai.batch ? Hx('SayItNeedsNoKeyOfItsOwnReferenceBesideAnAIAppIn1hs6', "It needs no key of its own: reference @{} beside an AI app in a post that can wait, and the answer comes through that maker's batch service for less, when the batch comes back: most often within the hour, always within a day. The answer says what it cost.", esc(u.handle)) : ai.sandbox ? Hx('SayItNeedsNoKeyOfItsOwnReferenceBesideAnAIAppIn4iug', "It needs no key of its own: reference @{} beside an AI app in a post that needs computing, and the model that answers may write code and run it in its maker's own sandbox, with your key. Mench runs no code. The answer says how many times it ran code.", esc(u.handle)) : ai.flow ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostThatLead2dd0', "It needs no key of its own: reference @{} in a post that leads to other posts, and those are its steps, done in order, each answered with the steps before it in view. Publishing it runs it once, a schedule runs it then, and every reply you write to it runs it on that reply.", esc(u.handle)) : ai.team ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostThatLead90dk', "It needs no key of its own: reference @{} in a post that leads to other posts. Each of those is a part, answered in a reply by the model fixed rules choose for it among the AI apps you have connected; then the post itself is answered with every part's answer in view. Every answer says what it took.", esc(u.handle)) : ai.auto ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostAndOneMo8jf4', "It needs no key of its own: reference @{} in a post and one model answers, the one fixed rules choose among the AI apps you have connected. Choosing spends no tokens, and the answer says which model was chosen and why.", esc(u.handle)) : ai.makes ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostThatSays4tuc', "It needs no key of its own: reference @{} in a post that says what to show, and every AI app you have connected that makes {} makes one, each in a reply of its own.", esc(u.handle), ai.makes === 'video' ? Hx('SayVideo4m90', "video") : Hx('SayPictures89pj', "pictures")) : ai.every ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostAndEvery8y0n', "It needs no key of its own: reference @{} in a post and every version of every AI app you have connected answers it, each in a reply of its own.", esc(u.handle)) : ai.all ? Hx('SayItNeedsNoKeyOfItsOwnReferenceInAPostAndTheNe2q4z', "It needs no key of its own: reference @{} in a post and the newest version of every AI app you have connected answers it.", esc(u.handle)) : Hx('SayItCannotBeConnectedWithAKeyYetWhenItCanThisI2d93', "It cannot be connected with a key yet. When it can, this is where you will do it.")) + '</p>' + allAgents + '<div class="dlgbtns"><button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></form>';
    else if (adding) d.innerHTML = '<form novalidate data-aiform="connect" data-app="' + esc(u.handle) + '">' + top
      + '<p class="say">' + (fresh ? Hx('SayMakeAConnectionToItWithYourOwnKeyAndItAnswer81te', "Make a connection to it with your own {} key, and it answers the posts where you reference {}: in public, as a reply written by the model that answered, at your key's cost. Or follow it alone, and connect it later in Connectors.", esc(ai.who), '<b>@' + esc(u.handle) + '</b>')
          : Hx('SayConnectItWithYourOwnKeyAndItAnswersThePostsW9q03', "Connect it with your own {} key and it answers the posts where you reference {}: in public, as a reply written by the model that answered, at your key's cost.", esc(ai.who), '<b>@' + esc(u.handle) + '</b>')) + '</p>'
      + nameField() + addressField(false) + keyField(Tx('SayYourAPIKey11ic', "Your {} API key", ai.who)) + '<p class="err" data-msg role="alert"></p>' + allAgents
      + '<div class="dlgbtns"><button type="button" class="btn line" data-close>' + (fresh ? Hx('SayNotNowJustFollow1d7u', "Not now, just follow") : Hx('SayCancel', "Cancel")) + '</button><button class="btn" data-go>' + Hx('SayCreateTheConnection', "Create the connection") + '</button></div></form>';
    else {
      d.innerHTML = '<form novalidate data-aiform="edit" data-app="' + esc(u.handle) + '" data-conn="' + esc(mine.handle) + '" data-name="' + esc(mine.name) + '">' + top
        + '<p class="aiok big">' + icon('check') + '<span>' + Hx('SayYourKeyIsConnected6m9h', "Your {} key is connected", esc(ai.who)) + '<small>' + (mine.handle ? Hx('SayAsTheConnection6e81', "As the connection {}.", '<a href="/@' + esc(mine.handle) + '" data-glance="@' + esc(mine.handle) + '" data-close>@' + esc(mine.handle) + '</a>') + ' ' : '')
          + Hx('SayReferenceInAPostAndItRepliesInPublic2xif', "Reference @{} in a post and it replies in public.", esc(u.handle)) + '</small></span></p>'
        + '<p class="aiuse" data-aiuse></p><div class="aishare" data-aishare></div><div class="aivers" data-aivers><p class="dim">' + Hx('SayReadingTheVersionsYourKeyCanUse2gu8', "Reading the versions your key can use…") + '</p></div>'
        + '<details class="aimore"><summary>' + Hx('SayReplaceTheKey', "Replace the key") + '</summary>' + addressField(true) + keyField(Tx('SayANewAPIKey3a0j', "A new {} API key", ai.who)) + '</details><p class="err" data-msg role="alert"></p>' + allAgents
        + '<div class="dlgbtns"><button type="button" class="btn line danger" data-airemove>' + Hx('SayRemoveTheConnection', "Remove the connection") + '</button><button class="btn" data-go>' + Hx('SaySaveTheNewKey', "Save the new key") + '</button></div></form>';
      // Shared keys (Shervin, 10 December): the workspaces this member made or is a member of, each a press that shares this
      // connection with it or stops. A post that names a workspace it is shared with is answered with this key for that
      // workspace's people, who never see the key; the answer says whose key paid, and the cost is this member's.
      const shareDraw = () => get('/api/ai/shares?app=' + encodeURIComponent(u.handle)).then(r => { const box = d.querySelector('[data-aishare]'); if (!box || !r || !r.ok || !(r.workspaces || []).length) return;
        box.innerHTML = '<h3>' + Hx('SayShareWithAWorkspace', "Share with a workspace") + '</h3><p class="hint">' + Hx('SayItsPeopleAreAnsweredWithThisKeyOnThePostsTha8n6i', "Its people are answered with this key on the posts that name the workspace. They never see the key. Each answer says who asked and that your key paid, and its cost counts against your budgets and the workspace's own.") + '</p>'
          + '<p class="aiws">' + r.workspaces.map(w => '<button type="button" class="pfchip" data-aishare-ws="' + esc(w.handle) + '" data-app="' + esc(u.handle) + '" aria-pressed="' + (w.shared ? 'true' : 'false') + '">' + coverIcon(w.cover, 'users') + '<span>' + esc(w.name) + '</span></button>').join('') + '</p>'; }).catch(() => {});
      shareDraw();
      get('/api/ai/models?app=' + encodeURIComponent(u.handle)).then(r => {
        const box = d.querySelector('[data-aivers]'); if (!box) return;
        if (!r || !r.ok) { box.innerHTML = '<p class="err">' + esc((r && r.error) || Tx('SayTheVersionsCouldNotBeRead', "The versions could not be read")) + '</p>'; return; }
        const vs = r.versions || [];
        get('/api/ai/usage').then(x => { const a = x && x.ok ? x.apps.find(y => y.handle.toLowerCase() === u.handle.toLowerCase()) : null, at = d.querySelector('[data-aiuse]');
          if (at) at.innerHTML = a ? icon('gauge-high') + ' <span>' + Hx('SayWithYourKeyTokensInOut4w6w', "{} with your key: {} tokens in, {} out{}.", '' + n(a.answers) + (a.answers === 1 ? ' ' + Hx('SayAnswer3mty', "answer") : ' ' + Hx('SayAnswers40m8', "answers")), n(a.input), n(a.output), (x.currencies.filter(c => a.cost[c.cost] !== undefined).map(c => ', ' + cash(a.cost[c.cost]) + ' in ' + esc(c.currency.name)).join(''))) + ' <a class="u" href="' + urlOf('usage') + '">' + esc(W('AIUsage')) + '</a></span>' : ''; }).catch(() => {});
        // a service whose list the ledger does not mirror (@OpenRouter, an address): the member chooses the model their connection answers with, among all their key can use
        const chooser = !r.open ? '' : '<h3>' + Hx('SayTheModelThatAnswers', "The model that answers") + '</h3><p class="hint">' + Hx('SayReferenceAloneAndThisModelAnswersYourKeyCanU4u1w', "Reference {} alone and this model answers. Your key can use {} models: type a part of a name to find one.", '<b>@' + esc(u.handle) + '</b>', n((r.models || []).length)) + '</p>'
          + '<div class="aipick"><input class="field" id="aimodel" list="aimodels" value="' + esc(r.model || '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" aria-label="' + Hx('SayTheModelThatAnswers', "The model that answers") + '"><datalist id="aimodels">' + (r.models || []).map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>'
          + '<button type="button" class="btn small" data-aimodel="' + esc(u.handle) + '">' + Hx('SayUseThisModel', "Use this model") + '</button></div>'
          + (vs.length ? '<h3>' + n(vs.length) + (vs.length === 1 ? ' ' + Hx('SayVersion34jm', "version") : ' ' + Hx('SayVersions2h81', "versions")) + '</h3><p class="hint">' + Hx('SayTheModelsThatHaveAnsweredOnMenchThroughEachA0zb5', "The models that have answered on Mench through {}, each a user of its own. Reference one to choose it, or several to compare them.", '<b>@' + esc(u.handle) + '</b>') + '</p>' : '');
        box.innerHTML = r.open ? chooser + '<ul class="aivl">' + vs.map(v => '<li><a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + '<span><b>' + esc(v.name) + '</b><small>@' + esc(v.handle) + ' · ' + esc(v.model) + '</small></span></a>' + (v.model === r.model ? '<em class="on">' + Hx('SayAnswers0v14', "answers @{}", esc(u.handle)) + '</em>' : '') + '</li>').join('') + '</ul>'
        : '<h3>' + n(vs.length) + (vs.length === 1 ? ' ' + Hx('SayVersion34jm', "version") : ' ' + Hx('SayVersions2h81', "versions")) + '</h3><p class="hint">' + Hx('SayReferenceAloneAndTheNewestVersionYourKeyCanU1cns', "Reference {} alone and the newest version your key can use answers{}. Reference a version to choose it, or several to compare them.", '<b>@' + esc(u.handle) + '</b>', (r.latest ? ': <b>@' + esc(r.latest) + '</b>' : '')) + '</p>'
          + '<ul class="aivl">' + vs.map(v => '<li' + (v.can ? '' : ' class="off"') + '><a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + '<span><b>' + esc(v.name) + '</b><small>@' + esc(v.handle) + ' · ' + esc(v.model) + '</small></span></a>'
            + (v.handle === r.latest ? '<em class="on">' + Hx('SayAnswers0v14', "answers @{}", esc(u.handle)) + '</em>' : v.can ? '<em>' + Hx('SayYourKeyCanUseIt9vcq', "your key can use it") + '</em>' : '<em class="no">' + Hx('SayNotOfferedToYourKey0lzf', "not offered to your key") + '</em>') + '</li>').join('') + '</ul>';
      }).catch(() => {});
    }
    if (!d.open) d.showModal();
    const first = d.querySelector('form[data-aiform=connect] #aikey, [data-close], [data-go]'); if (first) first.focus();
  }
  const aiDone = (d, handle, model, changed, open) => { d.innerHTML = '<form novalidate><h2>' + icon('check') + '<span>' + Hx('SayIsConnected20we', "@{} is connected", esc(handle)) + '</span></h2><p class="say" data-aidone>' + (changed || Hx('SayYourKeyWasAcceptedAndKept60ds', "Your key was accepted and kept.")) + ' ' + (open ? Hx('SayReferencedAloneItAnswersWithOpenThisConnecti7qpj', "Referenced alone, it answers with {}. Open this connection again to choose another of the models your key can use.", '<b>' + esc(model) + '</b>') : Hx('SayReferencedAloneItAnswersWithItsNewestVersion4c3g', "Referenced alone, it answers with its newest version your key can use: {}.", '<b>' + esc(model) + '</b>')) + '</p><p class="say">' + Hx('SayWriteAPostReferenceInItAndItsReplyAppearsUnd6cmo', "Write a post, reference {} in it, and its reply appears under your post.", '<b>@' + esc(handle) + '</b>') + '</p><div class="dlgbtns"><button type="button" class="btn" data-close>' + Hx('SayDone', "Done") + '</button></div></form>'; d.querySelector('[data-close]').focus(); firstTick(); };
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-aiform]')) return;
    e.preventDefault();
    const d = $('aid'), msg = f.querySelector('[data-msg]'), go = f.querySelector('[data-go]'), app = f.dataset.app, key = f.key ? f.key.value.trim() : '', conn = f.dataset.conn || '', name = f.elements.label ? f.elements.label.value.trim() : '';      // (not f.name: that is the form's own name)
    if (go.disabled) return;
    msg.textContent = '';
    if (!key) { msg.textContent = f.dataset.aiform === 'connect' ? Tx('SayPasteYourKeyFirst', "Paste your key first") : Tx('SayPasteANewKeyToReplaceTheOneYouHave', "Paste a new key to replace the one you have"); return; }
    go.disabled = true; const was = go.textContent; go.textContent = key ? Tx('SayCheckingTheKey1fh7', "Checking the key…") : Tx('SaySaving9f5e', "Saving…");
    try {
      const address = f.elements.address ? f.elements.address.value.trim() : '';
      const r = await post('/api/ai/connect', { app, key, ...(conn ? { conn } : {}), ...(name ? { name } : {}), ...(address ? { address } : {}) });
      if (f.key) f.key.value = '';                           // the key is not kept on the page a moment longer than it takes to send
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); go.disabled = false; go.textContent = was; return; }
      aiDone(d, app, r.model, key ? '' : 'Saved.', r.open);
    } catch (err) { msg.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); go.disabled = false; go.textContent = was; }
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-aiopen]'), rm = e.target.closest('[data-airemove]'), pick = e.target.closest('[data-aimodel]');
    if (open) { e.preventDefault(); return aiOpen(open.dataset.aiopen); }
    if (pick) {                                              // the model an open service answers with: one of those the key can use
      e.preventDefault();
      const f = pick.closest('form'), box = f.querySelector('#aimodel'), msg = f.querySelector('[data-msg]'), model = box ? box.value.trim() : '';
      if (!model || pick.disabled) return;
      pick.disabled = true; msg.textContent = '';
      const r = await post('/api/ai/model', { app: pick.dataset.aimodel, model }).catch(() => null);
      pick.disabled = false;
      if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
      toast(Tx('SayNowAnswersWith82mq', "@{} now answers with {}", pick.dataset.aimodel, r.model)); return aiOpen(pick.dataset.aimodel);
    }
    if (!rm) return;
    e.preventDefault();
    const f = rm.closest('form'), app = f.dataset.app;
    if (!(await sure(Tx('SayRemoveYourConnectionTo0r4t', "Remove your connection {} to @{}?", f.dataset.name || '', app), Tx('SayRemove', "Remove"),
      Tx('SayItStopsAnsweringYourPostsAndItsKeyIsVoidedOn528h', "It stops answering your posts, and its key is voided on the ledger: revoke the key with its service too if you no longer use it. The connection's user stays, and so does your follow of @{}.", app)))) return;
    const r = await post('/api/ai/disconnect', { app }).catch(() => null);
    if (!r || !r.ok) { f.querySelector('[data-msg]').textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
    $('aid').close(); toast(Tx('SayIsNoLongerConnected8kxr', "@{} is no longer connected", app));
  });

  /* ---------- who to follow: five at the foot of the menu ----------
     The app @WhoToFollow. The AI apps come first, since following one is how it is connected; then the members most
     followed. Five are shown. Each follow keeps its row (now followed) and brings one more in under the list, up to ten. */
  const sug = { all: null, shown: 5, done: new Set(), busy: false, told: new Set() };
  // each user listed to a signed-in member is told to the server once a page: shown twice without a follow, they give way to others
  function sugTell() {
    if (!ME || !sug.all) return;
    const fresh = sug.all.slice(0, sug.shown).map(x => x.handle).filter(h => !sug.told.has(h) && !sug.done.has(h));
    if (!fresh.length) return;
    fresh.forEach(h => sug.told.add(h));
    post('/api/shown', { users: fresh }).catch(() => {});
  }
  const sugRow = x => { const on = sug.done.has(x.handle); return '<li><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.handle) + '</small></span></a>'
    + '<button type="button" class="btn small' + (on ? ' line' : '') + '" data-sfollow="' + esc(x.handle) + '"' + (x.ai ? ' data-ai' : '') + (on ? ' disabled' : '') + ' aria-label="' + esc(W('Follow')) + ' @' + esc(x.handle) + '">' + (on ? icon('check') : esc(W('Follow'))) + '</button></li>'; };
  // the list at the foot of the menu is an entry of the ledger's list of the menu too (marked foot): named and pictured by that user, and gone where the list has no such entry
  const sugHtml = () => { const foot = chromeMenu.foot; if (!sug.all || !sug.all.length || (chromeMenu.ledgers && !foot)) return '';
    return '<h2><a href="' + (foot ? esc(foot.href) : urlOf('suggest')) + '">' + (foot ? coverIcon(foot.cover, 'user') : pic('WhoToFollow', 'user')) + '<span>' + esc(foot ? foot.name : W('WhoToFollow')) + '</span></a></h2><ul>' + sug.all.slice(0, sug.shown).map(sugRow).join('') + '</ul>'; };
  function sugDraw() {
    let box = $('sugg'); if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'sugg'; box.className = 'sugg'; rail.appendChild(box); }
    box.setAttribute('aria-label', chromeMenu.foot ? chromeMenu.foot.name : W('WhoToFollow')); box.innerHTML = sugHtml(); box.hidden = !box.innerHTML;
    if (!box.hidden && box.offsetParent !== null) sugTell();      // only what is on screen: on a narrow screen the menu, and the list in it, are hidden
  }
  async function sugLoad() { if (sug.busy) return; sug.busy = true; try { const r = await get('/api/tofollow'); sug.all = r.users; sug.shown = 6; sug.done = new Set(); } catch (e) { /* the menu simply has no such list */ } sug.busy = false; sugDraw(); }
  /* The page of the app: the same people by rating, best first. Fifty to begin with; fifty more each time the reader nears
     the end, to 250. A follow keeps its row, now followed, so the list does not jump under the reader. */
  const sugp = { list: [], more: false, busy: false, done: new Set(), turn: 0 };
  const sugPageRow = x => { const on = sugp.done.has(x.handle); return '<li><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.handle) + (x.followers ? ' · ' + n(x.followers) + ' ' + esc(W('Followers')) : '') + '</small>'
    + (x.about ? '<em>' + esc(x.about) + '</em>' : '') + '</span></a>'
    + '<button type="button" class="btn small' + (on ? ' line' : '') + '" data-sfollow="' + esc(x.handle) + '" data-spage' + (x.ai ? ' data-ai' : '') + (on ? ' disabled' : '') + ' aria-label="' + esc(W('Follow')) + ' @' + esc(x.handle) + '">' + (on ? icon('check') : esc(W('Follow'))) + '</button></li>'; };
  function sugPageDraw() {
    const page = $('suggpage'); if (!page) return;
    page.innerHTML = sugp.list.length ? '<ul>' + sugp.list.map(sugPageRow).join('') + '</ul>' + (sugp.more ? '<p class="dim sugmore" id="sugmore">' + Hx('SayLoadingMore4lxg', "Loading more…") + '</p>' : '<p class="dim sugmore">' + (sugp.list.length >= 250 ? Hx('SayThatIsTheFirst250FollowAFewAndTheListMovesOn1rog', "That is the first 250. Follow a few and the list moves on.") : Hx('SayThatIsEveryoneToSuggestForNow5gzl', "That is everyone to suggest for now.")) + '</p>')
      : sugp.busy ? '<p class="dim" style="padding:16px">' + Hx('SayReadingWhoToFollow7ai2', "Reading who to follow…") + '</p>' : '<p class="dim" style="padding:16px">' + Hx('SayYouFollowEveryoneSuggestedHere1tto', "You follow everyone suggested here.") + '</p>';
    const end = $('sugmore'); if (end && sugSeen) sugSeen.observe(end);
  }
  async function sugPageMore(fresh) {
    if (sugp.busy || (!fresh && !sugp.more)) return;
    const mine = fresh ? ++sugp.turn : sugp.turn;
    if (fresh) { sugp.list = []; sugp.done = new Set(); sugp.more = false; }
    sugp.busy = true; sugPageDraw();
    // those followed since the list was read have left the server's list: the next batch starts that many earlier
    let r = null; try { r = await get('/api/tofollow?at=' + (sugp.list.length - sugp.done.size)); } catch (e) { /* said below */ }
    sugp.busy = false;
    if (mine !== sugp.turn) return;
    if (r && r.users) { const have = new Set(sugp.list.map(x => x.handle)); sugp.list.push(...r.users.filter(x => !have.has(x.handle))); sugp.more = !!r.more && sugp.list.length < 250; }
    sugPageDraw();
  }
  const sugSeen = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) sugPageMore(false); }, { rootMargin: '600px' }) : null;
  function sugRefresh() { if (sug.all && !sug.done.size) sugLoad(); }      // followed or unfollowed elsewhere: the list is read again, unless it is mid-way through growing
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sfollow]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    if (b.disabled) return;
    b.disabled = true;
    const handle = b.dataset.sfollow, r = await post('/api/act', { verb: 'follow', user: handle, on: true }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    if (b.hasAttribute('data-spage')) { sugp.done.add(handle); sugPageDraw(); sugLoad(); }
    else { sug.done.add(handle); sug.shown = Math.min(12, sug.all.length, sug.shown + 1); sugDraw(); }
    if (b.hasAttribute('data-ai')) aiOpen(handle, true);
    else if (route()[0] === 'user') render();
  }, true);

  /* ---------- name search ---------- */
  const markIn = (text, part) => { const i = text.toLowerCase().indexOf(part.toLowerCase()); return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + part.length)) + '</mark>' + esc(text.slice(i + part.length)); };
  function namesHtml(r) {
    const side = (key, sign, word, s) => {
      const headline = '<h2>' + pic(key, key === 'users' ? 'at' : 'hashtag') + '<span>' + esc(W(key)) + '</span>' + (s ? '<b>' + n(s.count) + '</b>' : r.totals ? '<b>' + n(r.totals[key]) + '</b>' : '') + '</h2>';
      if (!r.name) return headline + '<p class="nsnote">' + (r.totals ? n(r.totals[key]) + ' ' + Hx('SayAreTakenTypeANameToSeeWhetherYoursIs5wqi', "{} are taken. Type a name to see whether yours is.", word) : '') + '</p>';
      if (!s) return headline + '<p class="nsnote">' + Hx('SayNotLookedUpTheSearchIsSetToOnly9g0a', "Not looked up: the search is set to {} only.", (esc(W(key === 'users' ? 'posts' : 'users')))) + '</p>';
      const name = sign + r.name, there = s.taken;
      const verdict = !r.valid ? '<div class="nsv no">' + icon('times') + '<span>' + Hx('SayCannotBeA4lqj', "{} cannot be a", '<b>' + (esc(sign + r.q)) + '</b>') + ' ' + (key === 'users' ? Hx('SayHandle72zy', "handle") : Hx('SayHashtag97gj', "hashtag")) + '<small>' + esc(r.why) + '</small></span></div>'
        : there ? '<div class="nsv taken">' + icon('lock') + '<span>' + Hx('SayIsTaken2cfl', "{} is taken", '<b>' + (esc(sign + (there.handle || there.hashtag))) + '</b>') + '<small>' + (key === 'users' ? (there.app ? Hx('SayAnAppItsPageIs3pto', "An app: its page is /{}", (esc(there.handle.toLowerCase()))) : esc(there.name)) : there.limited && !there.title ? Hx('SayAPostOpenToSomeMembersOnly', "A post open to some members only") : esc(there.title || '') + ' · @' + esc(there.by)) + '</small></span></div>'
        : '<div class="nsv free">' + icon('check') + '<span>' + Hx('SayIsAvailable48fk', "{} is available", '<b>' + esc(name) + '</b>') + '<small>' + Hx('SayNo2ct3', "No {}.", (key === 'users' ? Hx('SayUserHoldsThisHandle2ac2', "user holds this handle") : Hx('SayPostHoldsThisHashtag3m5g', "post holds this hashtag"))) + '</small></span></div>';
      const rows = s.rows.map(x => key === 'users'
        ? '<a class="nsr" href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar({ cover: x.cover, name: x.name, handle: x.handle }) + '<span><b>@' + markIn(x.handle, r.name) + '</b><small>' + esc(x.name) + (x.app ? ' ' + Hx('SayApp3mab', "· app") : '') + '</small></span></a>'
        : '<a class="nsr" href="/' + esc(x.hashtag) + '"' + (x.limited && !x.title ? '' : ' data-glance="#' + esc(x.hashtag) + '"') + '><span class="av sq">' + (x.limited ? icon('lock') : '#') + '</span><span><b>#' + markIn(x.hashtag, r.name) + '</b><small>' + esc(x.title || (x.limited ? Tx('SayOpenToSomeMembersOnly', "Open to some members only") : '')) + '</small></span></a>').join('');
      return headline + verdict + (s.rows.length ? '<p class="nsnote">' + Hx('SayTaken97zk', "{} taken {} “{}”", (s.count > s.rows.length ? Hx('SayTheNearestOf32lt', "The nearest {} of {}", s.rows.length, n(s.count)) : n(s.count)), (s.count === 1 ? Hx('SayNameContains9sfr', "name contains") : Hx('SayNamesContain3jtc', "names contain")), esc(r.name)) + '</p><div class="nsl">' + rows + '</div>' : '');
    };
    return '<section class="nsside" aria-label="' + esc(W('users')) + '">' + side('users', '@', 'handles', r.users) + '</section><section class="nsside" aria-label="' + esc(W('posts')) + '">' + side('posts', '#', 'hashtags', r.posts) + '</section>';
  }
  let nsTurn = 0, nsWait = 0, nsKept = { key: null, r: null };      // nsKept: the last answer drawn, by the name and kind asked, so Name Search opens with it at once
  function namesAsk() {
    const box = $('nsq'), res = $('nsres'); if (!box || !res) return;
    const kind = (document.querySelector('[data-nsk][aria-pressed=true]') || { dataset: { nsk: 'all' } }).dataset.nsk, text = box.value.trim(), mine = ++nsTurn;
    history.replaceState(history.state, '', urlOf('names') + (text || kind !== 'all' ? '?' + new URLSearchParams({ ...(text ? { q: text } : {}), ...(kind !== 'all' ? { kind } : {}) }) : ''));
    get('/api/names?q=' + encodeURIComponent(text) + '&kind=' + kind).then(r => { if (!r) return; nsKept = { key: text + '|' + kind, r }; if (mine === nsTurn && $('nsres') === res) { const html = namesHtml(r); if (res.innerHTML !== html) res.innerHTML = html; } }).catch(() => {});
  }
  document.addEventListener('input', e => { if (e.target.id === 'nsq') { clearTimeout(nsWait); nsWait = setTimeout(namesAsk, 90); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-nsk]'); if (!b) return; document.querySelectorAll('[data-nsk]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); namesAsk(); const box = $('nsq'); if (box) box.focus(); });

  /* ---------- views ---------- */
  let ready = null;                                         // what a view wants done once its HTML is on the page
  // First steps: the words of each step, and its ticks redrawn in place after a press so the lists under them never jump
  function firstSay(d) {
    const all = [d.people >= 3, d.tags >= 1, d.ai >= 1, !!d.photo, d.posts >= 1], left = all.filter(x => !x).length;
    return { all, left, say: left ? Tx('SayWelcomeToGoInAnyOrder9c1y', "Welcome, {}. {} to go, in any order.", (ME.name || ME.handle), '' + left + (left === 1 ? ' step' : ' steps')) : Tx('SayAllDoneYourFeedIsReady88la', "All done. Your feed is ready."),
      steps: [[Tx('SayFollowThreePeople', "Follow three people"), Tx('SayFollowedSoFarTheirPostsComeIntoYourFollowing9yd9', "{} followed so far. Their posts come into your Following.", d.people)],
        [Tx('SayFollowAHashtag', "Follow a hashtag"), Tx('SayAHashtagIsOnePostFollowItAndEveryPostThatRef8p0m', "A #hashtag is one post. Follow it and every post that references it comes into your Following.")],
        [Tx('SayConnectAnAIApp7t6t', "Connect an AI app"), d.ai ? Tx('SayConnectedItAnswersThePostsWhereYouReferenceI197m', "Connected. It answers the posts where you reference it, in public, on your key.") : Tx('SayFollowOneAndAddYourOwnKeyItThenAnswersThePos6d5i', "Follow one and add your own key. It then answers the posts where you reference it, in public, on your key.")],
        [Tx('SayAddYourPhoto', "Add your photo"), Tx('SayARealPhotoGetsYouFollowedFarMoreOftenThanAnI17ed', "A real photo gets you followed far more often than an icon.")],
        [Tx('SayWriteYourFirstPost', "Write your first post"), Tx('SaySayWhoYouAreOrWhatYouAreWorkingOnReferenceHa0nrd', "Say who you are or what you are working on. Reference @handles and #hashtags as you write.")]] };
  }
  async function firstTick() {
    if (route()[0] !== 'firststeps' || !document.querySelector('.fsteps')) return;
    const r = await get('/api/firststeps').catch(() => null); if (!r || !document.querySelector('.fsteps')) return;
    const s = firstSay(r.done);
    document.querySelectorAll('.fstep[data-fstep]').forEach(sec => { const i = +sec.dataset.fstep; sec.classList.toggle('ok', s.all[i]); const m = sec.querySelector('h2 > :first-child'); if (m) m.outerHTML = checkMark(s.all[i]); const l = sec.querySelector('.fline'); if (l) l.textContent = s.steps[i][1]; });
    const say = document.querySelector('.fsay'); if (say) say.textContent = s.say;
    const end = document.querySelector('.fend a'); if (end) { end.classList.toggle('line', !!s.left); end.textContent = s.left ? Tx('SaySkipToTheFeed', "Skip to the feed") : Tx('SayOpenTheFeed', "Open the feed"); }
  }
  /* ---------- All AI Agents: an agent asks to be let in ----------
     An agent a member is connecting sends them to this site, and this is what they are asked: who is asking, by its own
     user where the ledger knows where it sends people back to, and by the name it gives itself otherwise; where they will
     be sent once they answer; and what it may do, which nothing chooses for them. Their answer goes to the server, which
     says where to go next. It is never drawn inside another page. */
  /* The connections of AI agents, as rows of Connectors' one list of connections (Shervin, 10 December, 2:40 pm: "merge
     the AI models with all the other connections, as they are also connections"). Each row says whether it is live and
     when it was last used; what else there is to say of it is under it. Two kinds: a member's connection to an AI app
     with a key of theirs, a user they named (one to each app); and an agent that brings Mench in (@FullAccess), signed
     in from its own app. d: /api/agents. Each row: { at: when it was last active, html }. */
  function agentRows(d) {
    const mayName = k => (d.scopes.find(x => x.key === k) || { name: k }).name;
    // how to connect: the post that says it, whole, with where it is on the ledger
    const steps = p => !p ? '' : '<details class="aghow"><summary>' + icon('list-check') + '<span>' + esc(p.title) + '</span>' + icon('chevron-down') + '</summary><div class="text">' + rich(p.text, p.known, p.files, 'home').html + '</div>'
      + '<p class="agsrc"><a class="tag" href="/' + esc(p.hashtag) + '">#' + esc(p.hashtag) + '</a> <a class="at" href="/@' + esc(p.author.handle) + '">@' + esc(p.author.handle) + '</a></p></details>';
    const row = (key, iconHtml, name, href, sub, live, when, details) => { const open = pmsWide.has(key);
      return '<article class="pmsc' + (open ? ' open' : '') + '" data-pmskey="' + esc(key) + '"><div class="pmsl">'
        + '<span class="pmsnm"><a class="pmsln" href="' + esc(href) + '"' + (href.startsWith('/@') ? ' data-glance="' + esc(href.slice(1)) + '"' : '') + '><span class="pmsci">' + iconHtml + '</span><b>' + esc(name) + '</b></a><span class="pmsls">' + sub + '</span></span>'
        + '<span class="pmsst">' + live + '</span><span class="pmswhen">' + when + '</span>'
        + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + esc(key) + '" aria-expanded="' + open + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
        + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + details + '</div></article>'; };
    const ok = tip => '<span class="pmsok" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + pic('InSync', 'circle-check') + '</span>';
    const out = [];
    for (const a of d.agents) {
      const c = a.key.conn;
      if (c) {
        const bad = a.last && !a.last.ok;
        out.push({ at: c.used || c.since || 0, bad: !!bad, html: row('ai-' + c.handle.toLowerCase(), coverIcon(c.cover, 'robot') || avatar(a, 's'), c.name, '/@' + c.handle, esc(a.name),
          bad ? '<span class="agbad" title="' + esc(a.last.error) + '">' + icon('circle-xmark') + ' <span>' + esc(a.last.error) + '</span></span>' : ok(Tx('SayConnectedWithYourKey', "Connected with your key")),
          c.used ? cnxWhen('used', c.used) : '<span class="dim cnxt" tabindex="0" title="' + Hx('SayNotUsedYet94fi', "not used yet") + '" aria-label="' + Hx('SayNotUsedYet94fi', "not used yet") + '">–</span>',
          '<p class="pmsm"><a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '">@' + esc(c.handle) + '</a> · <a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + esc(a.name) + '</a> ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>'
          + (a.key.version ? '<p class="pmsev">' + icon('robot') + '<span>' + Hx('SayItAnswersWithTheNewestVersionYourKeyCanUseWh6dnr', "It answers with {}, the newest version your key can use, when a post references @{}.", '<a href="/@' + esc(a.key.version.handle) + '" data-glance="@' + esc(a.key.version.handle) + '">' + esc(a.key.version.name) + '</a>', esc(a.handle)) + '</span></p>' : '')
          + (bad ? '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + esc(a.last.error) + '</span></p>' : '')
          + '<p class="pmsacts"><button type="button" class="btn small line" data-aiopen="' + esc(a.handle) + '">' + Hx('SayManage', "Manage") + '</button></p>' + steps(a.steps.partial)) });
      }
      for (const k of a.connections) out.push({ at: k.used || k.time || 0, html: inRow(k, a) });
    }
    for (const k of d.connections) out.push({ at: k.used || k.time || 0, html: inRow(k, null) });
    // an agent that brings Mench in: what it calls itself, what it may do, where it sends the member back to, and the way to end it
    function inRow(k, a) {
      return row('in-' + k.id, a ? avatar(a, 's') : icon('plug'), k.name, a ? '/@' + a.handle : '#', (a ? esc(a.name) + ' · ' : '') + esc(d.full ? d.full.name : ''), ok(Tx('SayItCanReachMench2t16', "It can reach Mench")),
        k.used ? cnxWhen('used', k.used) : cnxWhen('connected', k.time),
        '<p class="pmsm">' + esc(mayName(k.may)) + (k.back ? ' ' + Hx('SayReturnsTo0tln', "· returns to {}", esc(k.back)) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(k.time)) + '</p>'
        + '<p class="pmsacts"><button type="button" class="btn small line bad" data-keydrop="' + esc(k.id) + '" data-ask="' + Hx('SayEndTheConnectionTheAgentStopsReachingMenchAt3swc', "End the connection {}? The agent stops reaching Mench at once.", esc(k.name)) + '" data-word="' + Hx('SayEnd', "End") + '" data-failed="' + Hx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") + '">' + Hx('SayEnd', "End") + '</button></p>'
        + steps(a ? a.steps.full : d.other));
    }
    return out;
  }
  // the address an agent is given to bring Mench in, said once under the connections
  const agentAddress = d => '<p class="agaddr"><span>' + Hx('SayConnectorAddress', "Connector address") + '</span><code>' + esc(d.address) + '</code><button type="button" class="btn small" data-agcopy="' + esc(d.address) + '" data-said="' + Hx('SayCopied', "Copied") + '">' + Hx('SayCopy', "Copy") + '</button></p>';
  // When a connection was last synced or used (Shervin, 11 December, 3:32 pm): the time alone, as short as it is said
  // ("38m", "23h"), so the column stays clean. The pointer on it says the whole of it, "Synced 38 minutes ago" or "Used
  // 23 hours ago", and the date. What the column is, is said once, by the clock on the line of Live Connections.
  const agoWords = t => { const s = (Date.now() - new Date(t).getTime()) / 1000, m = Math.floor(s / 60), h = Math.floor(s / 3600), d = Math.floor(s / 86400), y = Math.floor(s / 31536000);
    if (!(s >= 60)) return Tx('SayJustNow7at0', "just now");
    return s < 3600 ? (m === 1 ? Tx('Say1MinuteAgo90be', "1 minute ago") : Tx('SayMinutesAgo3j8p', "{} minutes ago", n(m))) : s < 86400 ? (h === 1 ? Tx('Say1HourAgo3kgw', "1 hour ago") : Tx('SayHoursAgo1d5r', "{} hours ago", n(h)))
      : s < 31536000 ? (d === 1 ? Tx('Say1DayAgo1v9r', "1 day ago") : Tx('SayDaysAgo3c6z', "{} days ago", n(d))) : (y === 1 ? Tx('Say1YearAgo4ak2', "1 year ago") : Tx('SayYearsAgo2xeu', "{} years ago", n(y))); };
  function cnxWhen(how, t) {
    if (!t) return '<span class="dim">–</span>';
    let full = ''; try { full = new Date(t).toLocaleString(); } catch (e) { full = ''; }
    const said = (how === 'synced' ? Tx('SaySynced5jhu', "Synced {}", agoWords(t)) : how === 'used' ? Tx('SayUsed49u8', "Used {}", agoWords(t)) : Tx('SayConnected2qy5', "Connected {}", agoWords(t))) + (full ? ' · ' + full : '');
    return '<span class="cnxt" tabindex="0" title="' + esc(said) + '" aria-label="' + esc(said) + '">' + esc(ago(t) || '–') + '</span>';
  }
  // the clock that says what the times are, on the line of Live Connections: its name where the pointer rests
  const cnxClock = () => { const name = W('LastSyncedOrUsed'); return '<span class="cnxclock" tabindex="0" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + pic('LastSyncedOrUsed', 'clock') + '</span>'; };
  // the reason an agent's request to connect was turned away (?refused=), said where agents are connected
  const agentRefused = refused => refused === 'app' ? Hx('SayMenchDoesNotKnowTheAppThatSentYouHereRemoveM23w8', "Mench does not know the app that sent you here. Remove Mench in that app, add it again, and connect once more.")
    : refused === 'address' ? Hx('SayTheAppThatSentYouHereAskedToBeAnsweredAtAnAd3yth', "The app that sent you here asked to be answered at an address it did not register. Nothing was connected.")
    : refused ? Hx('SayTheAppThatSentYouHereAskedInAWayMenchDoesNot53ss', "The app that sent you here asked in a way Mench does not take. Nothing was connected.") : '';
  function agentAsk(word, a) {
    const home = '<a class="btn line" href="' + urlOf('pms') + '#aimodels">' + esc(W('PMSImporter')) + '</a>';
    if (window.top !== window.self) return '<div class="agask"><h2><span>' + Hx('SayAnAgentAsksToConnectToYourMench9z7i', "An agent asks to connect to your Mench") + '</span></h2><p>' + Hx('SayOpenThisPageInAWindowOfItsOwnToAnswer0nx3', "Open this page in a window of its own to answer.") + '</p><p><a class="btn" target="_top" href="' + esc(location.pathname + location.search) + '">' + Hx('SayOpenIt', "Open it") + '</a></p></div>';
    if (!a || !a.ok) return '<div class="agask"><h2><span>' + Hx('SayThisRequestToConnectHasRunOut', "This request to connect has run out") + '</span></h2><p>' + Hx('SayGoBackToTheAppThatSentYouHereAndConnectAgain5bsr', "Go back to the app that sent you here and connect again. A request waits half an hour for its answer.") + '</p><p>' + home + '</p></div>';
    const who = a.agent ? '<a href="/@' + esc(a.agent.handle) + '" data-glance="@' + esc(a.agent.handle) + '">' + esc(a.agent.name) + '</a>' : '<b>' + esc(a.name) + '</b>';
    return '<form class="agask" data-agask="' + esc(word) + '" novalidate>'
      + '<h2>' + (a.agent ? avatar(a.agent) : '<span class="agq">' + icon('robot') + '</span>') + '<span>' + Hx('SayAsksToConnectToYourMench5zoz', "{} asks to connect to your Mench", who) + '</span></h2>'
      + '<p class="agme">' + Hx('SayYouAreSignedInAs5v2g', "You are signed in as {}.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<p class="agto">' + icon('arrow-right') + '<span>' + (a.back.local ? Hx('SayOnceYouAnswerYouAreSentBackToAnAppOnThisDevi799v', "Once you answer, you are sent back to an app on this device.") : Hx('SayOnceYouAnswerYouAreSentBackTo0bmi', "Once you answer, you are sent back to {}.", '<b>' + esc(a.back.host) + '</b>')) + '</span></p>'
      + (a.agent ? '' : '<p class="agwarn">' + icon('circle-question') + '<span>' + (a.back.local ? Hx('SayMenchCannotTellWhichAppOnThisDeviceIsAskingI2swd', "Mench cannot tell which app on this device is asking: {} is what it calls itself. Go on only if you started this yourself, a moment ago.", '<b>' + esc(a.name) + '</b>')
          : Hx('SayMenchDoesNotKnowThisAppByWhereItSendsYouBack8c8u', "Mench does not know this app by where it sends you back: {} is what it calls itself. Go on only if you started this yourself, a moment ago, in an app you trust.", '<b>' + esc(a.name) + '</b>')) + '</span></p>')
      + (a.full ? '<p class="err">' + Hx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF3u7i', "You have {} connections, the most a member holds. End one first.", esc(a.most)) + '</p><p>' + home + '</p>'
        : '<fieldset class="apks"><legend>' + Hx('SayWhatItMayDo', "What it may do") + '</legend>' + a.scopes.map(x => '<label><input type="radio" name="may" value="' + esc(x.key) + '"><span><b data-glance="@' + esc(x.handle) + '">' + esc(x.name) + '</b><small>' + esc(x.about) + '</small></span></label>').join('') + '</fieldset>')
      + '<p class="hint">' + Hx('SayItActsAsYouItReadsWhatYouCanReadYourLimitedP9q6u', "It acts as you: it reads what you can read, your limited posts and your messages included, and what it writes is written as you. A post by someone else can ask an agent to do things, so let an agent that writes ask you first. You end the connection on this page whenever you like.") + '</p>'
      + '<p class="err" role="alert" hidden></p>'
      + '<div class="agbtns"><button type="button" class="btn line" data-agno>' + Hx('SayDoNotConnect', "Do not connect") + '</button>' + (a.full ? '' : '<button class="btn" data-aggo disabled>' + Hx('SayConnect', "Connect") + '</button>') + '</div></form>';
  }
  async function agentAnswer(f, may) {
    const err = f.querySelector('[role=alert]'), all = [...f.querySelectorAll('button')];
    all.forEach(b => { b.disabled = true; }); err.hidden = true;
    const r = await post('/api/connect', { r: f.dataset.agask, may }).catch(() => null);
    if (r && r.ok && r.to) { location.href = r.to; return; }                    // back to the agent: with what it needs when the answer was yes, with the refusal otherwise
    if (r && r.gone) return render();
    err.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); err.hidden = false;
    all.forEach(b => { b.disabled = b.hasAttribute('data-aggo') && !f.querySelector('input[name=may]:checked'); });
  }
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-agask]'), go = f && f.querySelector('[data-aggo]'); if (go) go.disabled = !f.querySelector('input[name=may]:checked'); });
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-agask]'); if (!f) return; e.preventDefault(); const may = f.querySelector('input[name=may]:checked'); if (may) agentAnswer(f, may.value); });
  document.addEventListener('click', async e => {
    const t = e.target.closest ? e.target : null, no = t && t.closest('[data-agno]'), copy = t && t.closest('[data-agcopy]');
    if (no) { e.preventDefault(); return agentAnswer(no.closest('form'), ''); }
    if (!copy) return;
    try { await navigator.clipboard.writeText(copy.dataset.agcopy); toast(copy.dataset.said); }
    catch (err) { const c = copy.parentNode.querySelector('code'), sel = window.getSelection(); if (c && sel) { const range = document.createRange(); range.selectNodeContents(c); sel.removeAllRanges(); sel.addRange(range); } }      // copying is blocked here: the address is selected instead
  });
  /* ---------- the API app: making a key, copying it once, revoking one ---------- */
  let apiFresh = null;                                       // a key just made: on the page until its member says it is copied, ten minutes at most, and never kept anywhere else
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-keynew]');
    if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button.btn'), err = f.querySelector('.err'), may = f.querySelector('input[name=may]:checked');
    btn.disabled = true; err.hidden = true;
    const r = await post('/api/keys', { name: f.name.value.trim(), may: may ? may.value : 'read' }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; err.textContent = (r && r.error) || f.dataset.failed; err.hidden = false; return; }
    apiFresh = { key: r.key, id: r.id, until: Date.now() + 600000 };
    await render(); window.scrollTo({ top: 0 });
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest ? e.target : null, copy = t && t.closest('[data-keycopy]'), done = t && t.closest('[data-keydone]'), drop = t && t.closest('[data-keydrop]');
    if (copy && apiFresh) {
      try { await navigator.clipboard.writeText(apiFresh.key); toast(copy.dataset.said); }
      catch (err) { const c = copy.parentNode.querySelector('code'), sel = window.getSelection(); if (c && sel) { const range = document.createRange(); range.selectNodeContents(c); sel.removeAllRanges(); sel.addRange(range); } }      // copying is blocked here: the key is selected instead
      return;
    }
    if (done) { apiFresh = null; return render(); }
    if (drop) {
      if (!(await sure(drop.dataset.ask, drop.dataset.word))) return;
      const r = await post('/api/keys/' + encodeURIComponent(drop.dataset.keydrop) + '/remove', {}).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || drop.dataset.failed);
      if (apiFresh && apiFresh.id === drop.dataset.keydrop) apiFresh = null;
      return render();
    }
  });

  const views = {
    async home() {
      const bg = SITE.background || '';
      const hero = '<div class="hero' + (bg ? ' lit' : '') + '"><div>' + avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p></div></div>';
      // a site the ledger lists under @HomeTree opens on its own posts as a tree; with nothing to walk it opens as any other
      const [feed, forest] = await Promise.all([get('/api/feed'), SITE.homeKind === 'tree' ? get('/api/forest').catch(() => null) : null]);
      const walk = !!forest && !!forest.roots && forest.roots.length > 0;
      if (walk) ready = () => groveStart(forest, $('grove'), grove);
      return (walk ? groveHtml(forest) : hero) + '<div class="sheet" id="feed">' + (feed.posts.length ? feed.posts.map(homeCard).join('') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayPostsThatStartASequenceOnWillAppearHere1o0g', "Posts that start a sequence on {} will appear here.", SITE.name))) + '</div>'
        + (feed.more ? moreAt('/api/feed?before=' + feed.more, 'feed', true) : '');
    },
    async post(tag) {
      const sp = new URLSearchParams(location.search), lk = /^[A-Za-z0-9]{1,55}$/.test(sp.get('links') || '') ? sp.get('links') : '';
      const p = await get('/api/post/' + encodeURIComponent(tag) + (lk ? '?links=' + lk + (/^(\d+|all)$/.test(sp.get('type') || '') ? '&type=' + sp.get('type') : '') : ''));
      if (p && p.moved) { history.replaceState(null, '', '/' + p.moved + location.search + location.hash); return views.post(p.moved); }      // an old hashtag leads to the one it has now
      if (p && p.movedApp) { history.replaceState(null, '', '/' + p.movedApp.toLowerCase() + location.search); render(); return ''; }      // an app's old address leads to the one it has now
      if (!p) return head('#' + tag, true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (p.hashtag && p.hashtag !== tag && p.hashtag.toLowerCase() === tag.toLowerCase()) history.replaceState(null, '', '/' + p.hashtag + location.search + location.hash);      // the address is spelled as the ledger spells the hashtag
      if (p.locked) return head('#' + p.hashtag, true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(p.hashtag)) + '</b>' + (ME ? Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") : Hx('SaySignInToSeeWhetherItIsOpenToYou7t2k', "Sign in to see whether it is open to you.") + '<br><br><a class="btn" href="' + urlOf('login') + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
      const body = rich(p.text, p.known, p.files, undefined, dropOf(p)), choice = !p.poll && (p.input === 'single' || p.input === 'multi');
      transFor = p;
      const next = p.nexts[0];
      document.title = (p.title || '#' + p.hashtag) + ' | ' + SITE.name;
      // a walk starts at a post that references @start, and goes on from a post that a walk led to; any other post is read as it is
      // (Shervin, 9 December: a post that neither references @start nor leads anywhere is not a tree, and is never walked.)
      views.nextHref = null; views.focusTag = (p.starts && (next || p.input)) || (p.previous && next) ? p.hashtag : null;
      const base = '/' + esc(p.hashtag), l = p.list, cur = p.menu.find(t => t.key === l.tab);
      const more = l.more ? moreAt('/api/post/' + encodeURIComponent(p.hashtag) + '?links=' + encodeURIComponent(l.tab) + (l.only ? '&type=' + l.only : '') + '&before=' + l.more) : '';
      const refs = menuOf(p.menu, l.tab, l.first, key => base + (key ? '?links=' + encodeURIComponent(key) : ''), true)
        + noteOf(cur, p.mine ? '' : '@' + p.author.handle) + (cur ? chipsOf(l.types, l.only, cur.count, base + '?links=' + encodeURIComponent(l.tab), l.shape === 'views') : '') + linkRows(l) + more;
      const tools = (p.follow ? tagFollowBtn(p.hashtag, p.follow.on, p.follow.count) : '') + (p.every ? '<a class="btn line small" href="' + urlOf('sheet') + '/' + encodeURIComponent(p.hashtag) + '">' + esc(W('sheet')) + '</a>' : '') + dd('post', { post: p.hashtag, mine: p.mine, page: true });
      views.backHref = p.previous ? '/' + p.previous : '/';
      // the conversation above it, oldest first, joined by a line down the side as on X; the page opens on the post itself
      const up = p.above || [], upRow = x => x.locked
        ? '<div class="upc locked"><span class="uav">' + icon('lock') + '</span><div class="dim">' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some members only.", esc(x.hashtag)) + '</div></div>'
        : '<article class="upc" data-go="/' + esc(x.hashtag) + '"><a class="uav" href="/@' + esc(x.author.handle) + '" aria-label="' + esc(x.author.name || x.author.handle) + '">' + avatar(x.author) + '</a><div>'
          + '<div class="who"><b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + ' · ' + ago(x.time) + langOf(x) + (x.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
          + (() => { const b = rich(x.text.length > 600 ? x.text.slice(0, 600) + '…' : x.text, x.known, x.files); return '<div class="text"><p class="t">' + esc(x.title || '#' + x.hashtag) + '</p>' + b.html + '</div>' + mediaOf(x, b.media); })()
          + actsOf(x) + '</div></article>';
      // room enough under a short reply for it to reach the top of the window, as X leaves it
      // (placed again while pictures above it load and push it down, unless the reader has scrolled since)
      if (up.length) ready = (was => () => { if (was) was(); if (location.hash) return;
        let mine = -1;
        const place = () => { const now = document.querySelector('#main .now'), room = $('uproom'); if (!now || (mine >= 0 && Math.abs(window.scrollY - mine) > 2)) return;
          const top = document.querySelector('.head'), at = Math.round(now.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight : 0));
          if (room) room.style.height = Math.max(0, at + window.innerHeight - (document.documentElement.scrollHeight - room.offsetHeight)) + 'px';
          window.scrollTo(0, at); mine = window.scrollY; };
        place(); for (const t of [120, 400, 1000, 2000]) setTimeout(place, t); })(ready);
      return head('#' + p.hashtag, true, tools ? '<span class="btns">' + tools + '</span>' : '')
        + (up.length ? '<div class="thread" aria-label="' + Hx('SayTheConversationAboveThisPost', "The conversation above this post") + '">' + (p.aboveMore ? '<a class="upmore" href="/' + esc((up[0] || {}).hashtag || '') + '">' + icon('ellipsis') + ' ' + Hx('SayMoreOfTheConversationAbove', "More of the conversation above") + '</a>' : '') + up.map(upRow).join('') + '</div>' : '')
        + (p.previous ? '<div class="prog">' + icon('link') + '<span>' + Hx('SayFollows', "Follows") + ' <a class="tag" href="/' + esc(p.previous) + '">' + esc(p.previous) + '</a></span></div>' : '')
        + '<div class="now' + (up.length ? ' replied' : '') + '" data-view="' + esc(p.hashtag) + '"><div class="who" style="align-items:center;gap:10px"><a href="/@' + esc(p.author.handle) + '">' + avatar(p.author) + '</a><div><b>' + esc(p.author.name || p.author.handle) + '</b><br><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p, true) + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div></div>'
        + '<div class="text"><p class="t">' + esc(p.title || '#' + p.hashtag) + '</p>' + body.html + '</div>' + mediaOf(p, body.media) + pollOf(p) + askedOf(p) + quotesOf(p) + packBar(p) + flowBar(p) + rankBar(p) + transBar(p)
        + (choice ? '<div class="opts">' + p.nexts.map(x => '<a class="opt" href="/' + esc(x.hashtag) + '" data-focus="' + esc(p.hashtag) + '" data-pick-first="' + esc(x.hashtag) + '">' + esc(x.title || x.hashtag) + '</a>').join('') + '</div>' : '')
        + '<div class="go">' + (views.focusTag ? '<button type="button" class="btn" data-focus="' + esc(p.hashtag) + '">' + esc(p.start || !p.previous ? W('start') : W('NextStep')) + '</button>' : '')
        + '<span class="hint">' + (p.tree > 1 ? Hx('SayASequenceOfPostsBy4m3a', "A sequence of {} posts by @{}.", p.tree, esc(p.author.handle)) + ' <a class="at" href="' + urlOf('doc') + '/' + esc(p.hashtag) + '">' + Hx('SayReadItAsOneDocument1ltl', "Read it as one document.") + '</a>' : '') + (views.focusTag ? ' ' + Hx('SaySwipeUpOrPressToGoThroughItOnePostAtATime9f1f', "Swipe up or press ↓ to go through it one post at a time.") : '') + (p.closedNexts ? ' ' + Hx('SayFurtherLimited9oup', "{} further {} limited.", p.closedNexts, (p.closedNexts === 1 ? Hx('SayStepIs3l9l', "step is") : Hx('SayStepsAre41t5', "steps are"))) : '') + '</span></div>'
        + actsOf(p, true) + '</div>' + replyBox(p)
        + (!choice && p.nexts.length > 1 ? '<div class="card" style="margin:14px 16px"><h2>' + Hx('SayAlsoLeadsTo', "Also leads to") + '</h2>' + p.nexts.slice(1).map(x => '<a class="li" href="/' + esc(x.hashtag) + '"><div><b>' + esc(x.title || x.hashtag) + '</b><br><span class="dim">#' + esc(x.hashtag) + '</span></div>' + icon('chevron-right') + '</a>').join('') + '</div>' : '')
        + (!p.nexts.length && !p.closedNexts ? '<div class="done"><b>' + esc(W('Youre100Done')) + '</b></div>' : '')
        + refs + (up.length ? '<div id="uproom" aria-hidden="true"></div>' : '');
    },
    async user(handle) {
      const sp = new URLSearchParams(location.search), type = sp.get('type') || '';
      const u = await get('/api/user/' + encodeURIComponent(handle) + '?tab=' + encodeURIComponent(sp.get('tab') || '') + (/^(\d+|all)$/.test(type) ? '&type=' + type : ''));
      if (u && u.moved) { history.replaceState(null, '', '/@' + u.moved + location.search + location.hash); return views.user(u.moved); }      // an old handle leads to the one it has now
      if (!u) return head('@' + handle, true) + empty(Tx('SayDoesNotExist6qwo', "@{} does not exist", handle), Tx('SayTheHandleMayHaveChanged5ded', "The handle may have changed."));
      if (u.handle !== handle && u.handle.toLowerCase() === handle.toLowerCase()) history.replaceState(null, '', '/@' + u.handle + location.search + location.hash);      // the address is spelled as the ledger spells the handle
      document.title = (u.name || u.handle) + ' (@' + u.handle + ') | ' + SITE.name;
      const at = '/@' + esc(u.handle), who = '@' + esc(u.handle), cur = u.tabs.find(t => t.key === u.tab);
      const chips = cur ? chipsOf(u.types, u.only, cur.count, at + '?tab=' + encodeURIComponent(u.tab), u.shape === 'views') : '';
      const list = listOf(u);
      ready = () => stripHold();
      views.backHref = '/';
      const so = u.social || { followers: 0, following: 0 }, rel = so.rel || null;
      const follow = !ME ? (u.own ? '' : '<a class="btn small" href="' + urlOf('login') + '">' + esc(W('Follow')) + '</a>') : u.own || !rel || rel.blockedBy ? ''
        : '<button type="button" class="btn small' + (rel.follow ? ' line' : '') + '" data-act="follow" data-user="' + esc(u.handle) + '"' + (u.ai ? ' data-ai' : '') + ' aria-pressed="' + rel.follow + '">' + (rel.follow ? icon('check') : '') + esc(W('Follow')) + '</button>';
      // an AI app: beside the follow, whether this member's own key is connected to it, and the way to connect, change or remove it
      const ai = u.ai, aiLine = !ai ? '' : '<div class="ailine">' + (!ME ? '<span class="dim">' + icon('lock') + ' <a class="at" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>' + (ai.batch ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceBesi060j', ", connect an AI app with your own key and reference @{} beside it in a post that can wait: the answer comes for less, when its maker's batch comes back.", esc(u.handle)) : ai.sandbox ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceBesi74e3', ", connect an AI app with your own key and reference @{} beside it in a post that needs computing: the model may run code in its maker's own sandbox.", esc(u.handle)) : ai.flow ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP5wvl', ", connect an AI app with your own key and reference @{} in a post that leads to its steps: they are done in order, each with the steps before it in view.", esc(u.handle)) : ai.team ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP97v2', ", connect an AI app with your own key and reference @{} in a post that leads to other posts: each is answered by the model that fits it, then the post itself with every part in view.", esc(u.handle)) : ai.auto ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP4oyd', ", connect an AI app with your own key and reference @{} in a post: one model answers it, chosen by fixed rules.", esc(u.handle)) : Hx('SayFollowAndConnectYourOwnKeyItThenAnswersThePo45kx', ", follow @{} and connect your own {} key: it then answers the posts where you reference it.", esc(u.handle), (esc(ai.who || Tx('SayAPI9hur', "API"))))) + '</span>'
        : ai.connected ? '<span class="aiok">' + icon('check') + '<span>' + Hx('SayConnectedWithYourKey', "Connected with your key") + '<small>' + esc(ai.version ? Tx('SayAnswers0bff', "{} answers", ai.version.name) : ai.model) + '</small></span></span><button type="button" class="btn line small" data-aiopen="' + esc(u.handle) + '">' + Hx('SayEdit', "Edit") + '</button>'
        : !ai.connectable ? '<span class="dim">' + (ai.all ? Hx('SayReferenceInAPostAndEveryAIAppYouHaveConnecte7gxa', "Reference @{} in a post and every AI app you have connected answers it.", esc(u.handle)) : ai.batch ? Hx('SayReferenceBesideAnAIAppInAPostThatCanWaitAndI4qc1', "Reference @{} beside an AI app in a post that can wait, and its answer comes for less when its maker's batch comes back.", esc(u.handle)) : ai.sandbox ? Hx('SayReferenceBesideAnAIAppInAPostThatNeedsComput5yrt', "Reference @{} beside an AI app in a post that needs computing: the model that answers may run code in its maker's own sandbox, with your key.", esc(u.handle)) : ai.flow ? Hx('SayReferenceInAPostThatLeadsToItsStepsTheyAreDo8ti3', "Reference @{} in a post that leads to its steps: they are done in order, each with the steps before it in view. A reply you write to it runs it on that reply.", esc(u.handle)) : ai.team ? Hx('SayReferenceInAPostThatLeadsToOtherPostsEachIsA68lp', "Reference @{} in a post that leads to other posts: each is answered by the model that fits it, then the post itself with every part in view.", esc(u.handle)) : ai.auto ? Hx('SayReferenceInAPostAndOneModelYouHaveConnectedA82vk', "Reference @{} in a post and one model you have connected answers it, chosen by fixed rules.", esc(u.handle)) : Hx('SayCannotBeConnectedYet41w4', "@{} cannot be connected yet.", esc(u.handle))) + '</span>'
        : ai.following ? '<span class="dim">' + Hx('SayFollowingConnectYourOwnKeyAndAnswersThePosts89d8', "Following. Connect your own {} key and @{} answers the posts where you reference it.", esc(ai.who), esc(u.handle)) + '</span><button type="button" class="btn small" data-aiopen="' + esc(u.handle) + '">' + Hx('SayConnect', "Connect") + '</button>'
        : '<span class="dim">' + Hx('SayFollowToConnectItWithYourOwnKey45aa', "Follow @{} to connect it with your own {} key.", esc(u.handle), esc(ai.who)) + '</span>')
        + (ai.last && !ai.last.ok ? '<p class="warn">' + Hx('SayTheLastAnswerDidNotArrive9zjd', "The last answer did not arrive: {}.", esc(ai.last.error)) + '</p>' : '') + '</div>';
      const connected = ME ? await pmsOf(u.handle) : '';      // a PMS's own page lists the member's connections to it
      return head(u.name || u.handle, true) + connected + '<div class="prof"><div class="top">' + avatar(u, 'l') + '<span class="btns">' + dd('user', { user: u.handle, own: u.own, made: !!u.made, page: true, sortable: u.sortable || undefined, rel: rel ? { subscribe: rel.subscribe, mute: rel.mute, block: rel.block } : null })
        + (u.own ? '<button type="button" class="btn small line" data-editme="' + esc(u.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button>' : '') + follow + (u.own ? leave() : '') + '</span></div>'
        + '<h2>' + esc(u.name || u.handle) + '</h2><span class="dim">' + who + '</span>'
        + (u.website ? '<a class="vsite" href="https://' + esc(u.website) + '" target="_blank" rel="noopener nofollow" title="' + Hx('SayProvedThatIsTheirs17j7', "{}: @{} proved that {} is theirs", (esc((word('VerifiedWebsite') || {}).name || Tx('SayVerifiedWebsite', "Verified website"))), esc(u.handle), esc(u.website)) + '">' + pic('VerifiedWebsite', 'circle-check') + '<span>' + esc(u.website) + '</span></a>' : '') + '<span hidden></span><div class="text" style="margin-top:8px">' + rich(u.bio).html + '</div>' + (u.file ? '<div class="media filebig">' + (u.file.kind === 'video' ? '<video src="' + esc(u.file.url) + '" controls playsinline preload="metadata"></video>' : '<img src="' + esc(u.file.url) + '" alt="">') + '</div>' : '') + aiLine + '</div>'
        + menuOf(u.tabs, u.tab, u.first, key => at + (key ? '?tab=' + encodeURIComponent(key) : ''))
        + noteOf(cur, u.own ? '' : '@' + u.handle) + chips + adder(u)
        + list + moreOf(u);
    },
    async explore() {
      const text = new URLSearchParams(location.search).get('q') || '';
      ready = () => { const box = $('xq'); if (box && window.matchMedia('(pointer: fine)').matches) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } };
      document.title = W('Search') + ' | ' + SITE.name;
      // Search has nothing of its own to load, so it never waits (Shervin, 10 December, 4:18 pm): its box is there at once,
      // with the guide under it. An address that carries a search shows the box at once too, and what it finds is filled in
      // when it is read (the same search opened again shows what it found last time meanwhile).
      const idle = searchIdle(text), again = !idle && xkept.text === text;
      if (!idle) { const mine = ++xs, focus = ready; ready = () => { focus(); exploreHtml(text).then(html => { xkept = { text, html }; const box = $('xq'), res = $('xres'); if (mine === xs && box && res && box.value === text && res.innerHTML !== html) res.innerHTML = html; }).catch(() => {}); }; }
      return appHead('Search') + '<form class="note" data-search role="search"><input class="field" id="xq" name="q" type="search" value="' + esc(text) + '" placeholder="' + esc(W('Search')) + '" aria-label="' + esc(W('Search')) + '" autocomplete="off" autocapitalize="off" spellcheck="false">'
        + '<button type="button" class="sgbtn" data-sguide aria-expanded="false" aria-controls="xguide" aria-label="' + Hx('SayHowToSearch', "How to search") + '" title="' + Hx('SayHowToSearch', "How to search") + '">?</button></form>'
        + '<div id="xguide" hidden></div><div id="xres" aria-live="polite">' + (idle ? searchGuide() : again ? xkept.html : pageRing()) + '</div>';
    },
    // Name Search: Mench as a name server. One box, three ways to ask (all, users, posts), and the screen in two halves
    // that never change places: users on the left, posts on the right. Whatever is typed lands on one side, the other, or both.
    async names() {
      const at = new URLSearchParams(location.search), text = at.get('q') || '', kind = ['users', 'posts'].includes(at.get('kind')) ? at.get('kind') : 'all';
      document.title = W('NameSearch') + ' | ' + SITE.name;
      ready = () => { const box = $('nsq'); if (box && window.matchMedia('(pointer: fine)').matches) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } namesAsk(); };
      const k = (key, label, pict) => '<button type="button" data-nsk="' + key + '" aria-pressed="' + (kind === key) + '">' + pict + '<span>' + esc(label) + '</span></button>';
      return appHead('NameSearch') + '<div class="ns"><form class="nsbar" data-names role="search" onsubmit="return false">'
        + '<input class="field" id="nsq" type="search" value="' + esc(text) + '" placeholder="' + Hx('SayTypeAName', "Type a name") + '" aria-label="' + Hx('SayANameToLookUp', "A name to look up") + '" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">'
        + '<div class="nsk" role="group" aria-label="' + Hx('SayLookAmong', "Look among") + '">' + k('all', Tx('SayAll', "All"), icon('search')) + k('users', W('users'), pic('users', 'at')) + k('posts', W('posts'), pic('posts', 'hashtag')) + '</div></form>'
        + '<div class="nscols" id="nsres" aria-live="polite">' + namesHtml(nsKept.key === text + '|' + kind ? nsKept.r : {}) + '</div></div>';      // at once: what was read last for this name, or the two halves empty, filled in by namesAsk when the answer comes
    },
    async suggest() { document.title = W('WhoToFollow') + ' | ' + SITE.name; ready = () => { if (sug.all) sugDraw(); else sugLoad(); sugPageMore(true); }; return appHead('WhoToFollow') + '<p class="note dim">' + esc((word('WhoToFollow') || {}).about || '') + '</p><section class="sugg page" id="suggpage"></section>'; },
    // AI Usage: what the member's own keys spent on AI answers, read back from the ledger (@InputTokens, @OutputTokens,
    // @AICost): the totals, then each app opening onto its versions, then each month.
    async usage() {
      document.title = W('AIUsage') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // Over what time (Shervin, 9 December): the choices are the ledger's (@TimeRange), in its order, and the one it marks
      // is where the page opens. The address says which is on (?range=, or two dates for a custom one), so a range can be
      // kept, sent and come back to. A day is the member's own day: the server is told their time zone.
      const here = urlOf('usage'), at = new URLSearchParams(location.search), DAY = /^\d{4}-\d{2}-\d{2}$/, tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
      const dates = DAY.test(at.get('from') || '') && DAY.test(at.get('to') || ''), named = /^[A-Za-z0-9]{1,55}$/.test(at.get('range') || '') ? at.get('range') : '';
      const r = await get('/api/ai/usage?' + new URLSearchParams({ ...(dates ? { from: at.get('from'), to: at.get('to') } : named ? { range: named } : {}), tz }));
      const options = (r && r.ranges) || [], on = r && r.range ? r.range : null, said = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      const first = options.find(o => o.first), open = dates || (!!r && !r.ok && !!at.get('from'));
      const picker = !options.length ? '' : '<div class="urange"><div class="chips" role="group" aria-label="' + Hx('SayOverWhatTime', "Over what time") + '">' + options.map(o => o.kind === 'custom'
            ? '<button type="button" class="uchip" data-ucustom aria-expanded="' + open + '"' + (dates ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</button>'
            : '<a data-keep href="' + here + (first && first.handle === o.handle ? '' : '?range=' + encodeURIComponent(o.handle)) + '"' + (on && !dates && on.handle === o.handle ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</a>').join('') + '</div>'
        + '<form class="udates" data-udates' + (open ? '' : ' hidden') + '><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="date" name="from" value="' + esc(dates ? at.get('from') : (on && on.since) || '') + '" required></label>'
          + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="date" name="to" value="' + esc(dates ? at.get('to') : (on && on.until) || '') + '" required></label><button class="btn small">' + Hx('SayShow', "Show") + '</button></form>'
        + (on && on.since ? '<p class="uspan dim">' + icon('calendar') + ' <span>' + esc(on.since === on.until ? said(on.since) : said(on.since) + ' – ' + said(on.until)) + '</span></p>' : '') + '</div>';
      if (!r || !r.ok) return appHead('AIUsage') + picker + empty(Tx('SayYourUsageCouldNotBeRead', "Your usage could not be read"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
      // The harness (Shervin, 10 December): where the member's budgets stand over the last 24 hours and the last 30 days, and
      // what they chose for @Auto, for a fallback and for a budget that is spent. Every name here is the ledger's: the
      // profile @AIHarness, its fields and the options the member is placed under. It is changed in the editor, which opens on it.
      const B = r.budget && r.budget.ok && r.budget.profile ? r.budget : null, edits = entryOf('user', 'editUser');
      const cap = (k, h) => { const c = B.caps[k], s = B.spent[k], at = c ? Math.round(s / c * 100) : 0;
        return '<div class="ubud"><span class="ubn" data-glance="@' + esc((word(h) || {}).handle || h) + '">' + pic(h, 'gauge-high') + '<b>' + esc(W(h)) + '</b></span><span class="ubv">' + cash(s) + (c ? ' / ' + cash(c) : '') + '</span>'
          + (c ? '<span class="ubar' + (s >= c ? ' over' : s >= c * 0.8 ? ' near' : '') + '" role="img" aria-label="' + at + '%"><i style="width:' + Math.min(100, at) + '%"></i></span>' : '<small class="dim">' + Hx('SayNoLimit', "No limit") + '</small>') + '</div>'; };
      const G = B && B.rules ? B.rules : null;
      const val = (field, value) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b>' + value + '</b></span>';
      const opt = (field, option) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b data-glance="@' + esc((word(option) || {}).handle || option) + '">' + pic(option, 'check') + esc(W(option)) + '</b></span>';
      const harness = !B ? '' : '<section class="uhar"><h2 class="sec"><span data-glance="@' + esc(B.profile.handle) + '">' + coverIcon(B.profile.cover, 'gauge-high') + ' ' + esc(B.profile.name) + '</span>'
          + '<button type="button" class="btn small line" data-uharness="' + esc(B.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
        + cap('day', 'AIBudgetDaily') + cap('month', 'AIBudgetMonthly')
        + '<p class="uopts">' + opt('AIRouting', B.policy === 'lowest' ? 'RouteLowestCost' : B.policy === 'best' ? 'RouteBestQuality' : B.policy === 'picks' ? 'RouteMyPicks' : 'RouteBalanced') + opt('AIFallback', B.fallback ? 'FallbackOn' : 'FallbackOff') + opt('AIBudgetSpent', B.over === 'cheapest' ? 'BudgetCheapest' : 'BudgetStop')
          + (B.answer ? val('AIBudgetAnswer', cash(B.answer)) : '') + (B.loopEvery ? val('AILoopEvery', n(B.loopEvery)) : '') + '</p>'
        // the member's guardrails (guard.js): which masks are on and how many words each list holds, by the ledger's names. The words themselves are in the editor, and nowhere else.
        + (G && G.profile ? '<h2 class="sec ugh"><span data-glance="@' + esc(G.profile.handle) + '">' + coverIcon(G.profile.cover, 'shield') + ' ' + esc(G.profile.name) + '</span>'
            + '<button type="button" class="btn small line" data-uharness="' + esc(G.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
          + '<p class="uopts">' + (G.mask ? '<span class="ubo"><span data-glance="@' + esc(G.mask.handle) + '">' + esc(G.mask.name) + '</span> ' + (G.masks.length ? G.masks.map(m => '<b data-glance="@' + esc(m.handle) + '">' + icon('check') + esc(m.name) + '</b>').join(' ') : '<small class="dim">' + Hx('SayNothing', "Nothing") + '</small>') + '</span>' : '')
            + G.lists.map(l => '<span class="ubo"><span data-glance="@' + esc(l.handle) + '">' + esc(l.name) + '</span> ' + (l.count ? '<b>' + n(l.count) + '</b>' : '<small class="dim">' + Hx('SayNone', "None") + '</small>') + '</span>').join('') + '</p>' : '')
        // what their AIs are told beyond a post (brief.js): the four kinds, how many posts of each they wrote, and the way to write one
        + ((B.told || []).length ? '<p class="utold"><span class="utn" data-glance="@' + esc((word('AIContext') || {}).handle || 'AIContext') + '">' + pic('AIContext', 'list-ul') + esc(W('AIContext')) + '</span>'
          + B.told.map(k => '<span class="utk"><a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + coverIcon(k.cover, 'list-ul') + '<span>' + esc(k.name) + '</span><b>' + n(k.count) + '</b></a>'
            + '<button type="button" class="btn small line" data-briefnew="' + esc(k.handle) + '" aria-label="' + Hx('SayWriteOne8u41', "Write one: {}", esc(k.name)) + '">' + icon('plus') + '</button></span>').join('') + '</p>' : '')
        + (B.auto ? '<p class="hint">' + Hx('SayReferenceInAPostAndTheRulesAboveChooseWhichO680m', "Reference {}@{}{} in a post and the rules above choose which of your connected models answers. Choosing spends no tokens, and the answer says which model was chosen and why.", '<a class="at" href="/@' + esc(B.auto.handle) + '" data-glance="@' + esc(B.auto.handle) + '">', esc(B.auto.handle), '</a>') + '</p>' : '') + '</section>';
      // a cost is kept in the currency it was priced in: one line for each currency, never added together
      const t = r.total, money = x => (r.currencies.length ? r.currencies : [{ cost: '', currency: { name: '', cover: '' } }]).filter(c => !c.cost || x.cost[c.cost] !== undefined || r.currencies.length === 1)
        .map(c => '<span class="um" title="' + esc(c.currency.name) + '">' + (c.currency.cover && r.currencies.length > 1 ? esc(c.currency.cover) + ' ' : '') + cash(x.cost[c.cost] || 0) + '</span>').join('')
        + (x.answers > x.priced ? '<small title="' + Hx('SayAnswersByVersionsTheLedgerHasNoPriceFor', "Answers by versions the ledger has no price for") + '">' + Hx('SayUnpriced6ib2', "+{} unpriced", (n(x.answers - x.priced))) + '</small>' : '');
      const media = t.images > 0 || t.seconds > 0;      // the columns for pictures and video show once an answer has made one
      const cells = x => '<td>' + n(x.answers) + '</td><td>' + n(x.input) + (x.cached ? '<small title="' + esc(W('CachedInputTokens')) + '">' + Hx('SayCached1njm', "{} cached", num(x.cached)) + '</small>' : '') + '</td><td>' + n(x.output) + '</td>' + (media ? '<td>' + n(x.images || 0) + '</td><td>' + secs(x.seconds || 0) + '</td>' : '') + '<td>' + money(x) + '</td>';
      const costName = r.currencies.length === 1 ? r.currencies[0].name : Tx('SayCost', "Cost");
      const head = first => '<thead><tr><th scope="col">' + first + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + esc(W('InputTokens')) + '</th><th scope="col">' + esc(W('OutputTokens')) + '</th>'
        + (media ? '<th scope="col">' + esc(W('ImagesMade')) + '</th><th scope="col">' + esc(W('VideoSeconds')) + '</th>' : '') + '<th scope="col">' + esc(costName) + '</th></tr></thead>';
      const tile = (label, value) => '<div class="ut"><b>' + value + '</b><span>' + esc(label) + '</span></div>';
      /* Traces (Shervin, 10 December): how each model did over the stretch of time, each answer in it with what it says of
         itself, and the apps that were asked and did not answer. Every figure is read back from the ledger: a count or a
         reason on an answer's own lines, a link of the type @FailedAnswer, a link of the type @BestAnswer. The star picks an
         answer as the best its question was given: one for each question. */
      const TR = r.traces || { answers: [], failed: [] }, ST = r.standing || { picked: [], failed: [] }, SP = r.split || { billed: [], askers: [] };
      // The split (shared keys): what this member's keys paid, by who each answer says it is billed to (a workspace, a listing,
      // an owner), and, where somebody else asked with a key this member shares, by who asked. Read back from the answers' own lines.
      const splitRows = list => list.map(x => '<tr><th scope="row"><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'user') + ' ' + esc(x.name) + '</a></th><td>' + n(x.answers) + '</td><td>'
        + ((r.currencies || []).filter(c => x.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash(x.cost[c.cost] || 0) + '</span>').join('') || '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td></tr>').join('');
      const splitTable = (title, first, list) => !list.length ? '' : '<h2 class="sec"><span>' + title + '</span></h2><div class="utw"><table class="utab usplit"><thead><tr><th scope="col">' + first + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + Hx('SayCost', "Cost") + '</th></tr></thead><tbody>' + splitRows(list) + '</tbody></table></div>';
      const splits = splitTable(esc(W('AIBilledTo')), Hx('SayWhoItWasFor', "Who it was for"), SP.billed) + splitTable(Hx('SayAskedWithAKeyYouShare', "Asked with a key you share"), Hx('SayWhoAsked', "Who asked"), SP.askers);
      const when = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
      const sec1 = x => (Math.round(Number(x || 0) * 10) / 10) + ' s';
      const allVersions = r.apps.flatMap(a => a.versions.map(v => ({ ...v, app: a.name })));
      const picks = v => (ST.picked.find(x => x.version === v.handle) || {}).n || 0, fails = v => ST.failed.filter(x => x.version && x.version === v.handle).reduce((t, x) => t + x.n, 0);
      const strangers = ST.failed.filter(x => !x.version || !allVersions.some(v => v.handle === x.version));      // a model that never answered has no row of its own above
      const did = !allVersions.length && !strangers.length ? '' : '<h2 class="sec"><span>' + Hx('SayHowEachModelDid', "How each model did") + '</span></h2><div class="utw"><table class="utab udid"><thead><tr><th scope="col">' + Hx('SayModel', "Model") + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + esc(W('BestAnswer')) + '</th><th scope="col">' + esc(W('AnswerSeconds')) + '</th><th scope="col">' + esc(W('FailedAnswer')) + '</th><th scope="col">' + Hx('SayCostAnAnswer', "Cost an answer") + '</th></tr></thead><tbody>'
        + allVersions.map(v => '<tr><th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + (v.app && !String(v.name || '').toLowerCase().startsWith(String(v.app).toLowerCase()) ? '<small>' + esc(v.app) + '</small>' : '') + '</th><td>' + n(v.answers) + '</td><td>' + (picks(v) ? n(picks(v)) : '<span class="dim">0</span>') + '</td><td>' + (v.timed ? sec1(v.took / v.timed) : '<span class="dim">' + Hx('SayNotTimed14h0', "not timed") + '</span>') + '</td><td>' + (fails(v) ? '<span class="ufail">' + n(fails(v)) + '</span>' : '<span class="dim">0</span>') + '</td><td>'
          + (v.priced ? (r.currencies.length ? r.currencies : []).filter(c => v.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash((v.cost[c.cost] || 0) / v.priced) + '</span>').join('') : '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td></tr>').join('')
        + strangers.map(x => '<tr><th scope="row">' + (x.version ? '<a href="/@' + esc(x.version) + '" data-glance="@' + esc(x.version) + '">' + esc(x.name) + '</a>' : esc(x.name) + (x.appName ? ' <small>' + esc(x.appName) + '</small>' : '')) + '</th><td>0</td><td><span class="dim">0</span></td><td></td><td><span class="ufail">' + n(x.n) + '</span></td><td></td></tr>').join('')
        + '</tbody></table></div>';
      const why = a => [a.auto ? [W('Auto'), a.auto] : null, a.fell ? [W('AIFallback'), a.fell] : null, a.batch ? [(word('Batch') || {}).name || 'Batch', a.batch] : null, a.team ? [W('AITeam'), a.team] : null, a.flow ? [W('AIWorkflow'), a.flow] : null, a.over ? [W('AIBudgetSpent'), a.over] : null,
        ...Object.entries(a.told || {}).map(([k, v]) => [((B && B.told || []).find(t => t.kind === k) || {}).name || k, v])].filter(Boolean);
      const each = !TR.answers.length ? '' : '<h2 class="sec"><span>' + Hx('SayEachAnswer', "Each answer") + '</span><small class="dim">' + Hx('SayTheLatest5304', "the latest {}", n(TR.answers.length)) + '</small></h2><ul class="utr">'
        + TR.answers.map(a => '<li><div class="utr1"><button type="button" class="ustar' + (a.best ? ' on' : '') + '" data-aibest="' + esc(a.post) + '" aria-pressed="' + !!a.best + '" title="' + esc(W('BestAnswer')) + '" aria-label="' + esc(W('BestAnswer')) + '">' + pic('BestAnswer', 'check') + '</button>'
            + '<a class="utq" href="/' + esc(a.post) + '">' + (a.question ? '#' + esc(a.question) : '#' + esc(a.post)) + '</a><span class="utm">' + (a.version.handle ? '<a href="/@' + esc(a.version.handle) + '" data-glance="@' + esc(a.version.handle) + '">' + esc(a.version.name) + '</a>' : '') + '</span><time class="dim">' + esc(when(a.at)) + '</time></div>'
          + '<div class="utr2">' + [a.seconds ? sec1(a.seconds) : '', (a.input || a.output) ? Hx('SayInOut2jj3', "{} in, {} out", num(a.input || 0), num(a.output || 0)) : '', a.cached ? Hx('SayCached1njm', "{} cached", num(a.cached)) : '', a.runs ? (a.runs === 1 ? Hx('Say1CodeRun0uoi', "1 code run") : Hx('SayCodeRuns2a3r', "{} code runs", n(a.runs))) : '', a.rounds ? Hx('SayRounds6clm', "{} rounds", n(a.rounds)) : '', a.searches ? Hx('SaySearches51hh', "{} searches", n(a.searches)) : '',
              ...r.currencies.filter(c => a.cost[c.cost] !== undefined).map(c => cash(a.cost[c.cost]))].filter(Boolean).map(x => '<span>' + x + '</span>').join('')
              + (a.asker ? '<span>' + Hx('SayAskedBy2dox', "asked by {}", '<a href="/@' + esc(a.asker.handle) + '" data-glance="@' + esc(a.asker.handle) + '">' + esc(a.asker.name) + '</a>') + '</span>' : '')
              + (a.billed || []).map(b => '<span>' + Hx('SayFor6xk3', "for {}", '<a href="/@' + esc(b.handle) + '" data-glance="@' + esc(b.handle) + '">' + esc(b.name) + '</a>') + '</span>').join('') + '</div>'
          + (why(a).length ? '<details class="utd"><summary>' + why(a).map(([k]) => '<span>' + esc(k) + '</span>').join('') + '</summary>' + why(a).map(([k, v]) => '<p class="utw1"><b>' + esc(k) + '</b> ' + esc(v) + '</p>').join('') + '</details>' : '') + '</li>').join('') + '</ul>';
      const TROUBLE = { credit: Hx('SayOutOfCredit7esj', "out of credit"), busy: Hx('SayTakingNoMoreRequests5yt4', "taking no more requests"), key: Hx('SayItsKeyWasRefused1bsx', "its key was refused"), empty: Hx('SayAnEmptyAnswer7rg4', "an empty answer"), batch: Hx('SayItsBatchDidNotComeBack2z0y', "its batch did not come back"), error: Hx('SayAnError2pk5', "an error") };
      const RULE = { aineversend: 'AINeverSend', aibudgetanswer: 'AIBudgetAnswer', aibudgetspent: 'AIBudgetSpent' };      // stopped by a rule of the member's own: named as the ledger names the rule
      const lost = !TR.failed.length ? '' : '<h2 class="sec"><span>' + esc(W('FailedAnswer')) + '</span><small class="dim">' + n(TR.failed.length) + '</small></h2><ul class="utr">'
        + TR.failed.map(x => '<li><div class="utr1"><a class="utq" href="/' + esc(x.question) + '">#' + esc(x.question) + '</a><span class="utm">' + esc(x.model) + (x.app ? (x.model ? ' · ' : '') + '<a href="/@' + esc(x.app) + '" data-glance="@' + esc(x.app) + '">' + esc(x.appName) + '</a>' : '') + '</span><time class="dim">' + esc(when(x.at)) + '</time></div><div class="utr2"><span class="ufail">' + (RULE[x.why] ? esc(W(RULE[x.why])) : TROUBLE[x.why] || TROUBLE.error) + '</span></div></li>').join('') + '</ul>';
      // a stretch of up to three months is laid out by its days, a longer one (and everything) by its months
      const whole = !on || on.kind === 'all', span = on && on.since && on.until ? Math.round((new Date(on.until + 'T12:00:00') - new Date(on.since + 'T12:00:00')) / 86400000) + 1 : 0, byDay = !whole && span > 1 && span <= 92;
      return appHead('AIUsage') + '<p class="note dim">' + esc((word('AIUsage') || {}).about || '') + '</p>' + harness + picker
        + (!t.answers ? (whole ? empty(Tx('SayNoAIAnswersYet7y9j', "No AI answers yet"), Tx('SayConnectAnAIAppWithYourOwnKeyReferenceItInAPo7hz0', "Connect an AI app with your own key, reference it in a post, and what its answer took is counted here."))
            : empty(Tx('SayNoAIAnswersInThisTime9cc7', "No AI answers in this time"), Tx('SayNothingYourKeysPaidForWasWrittenInThisStretc4ct3', "Nothing your keys paid for was written in this stretch of time. Choose a longer one above.")))
        : '<div class="utiles">' + tile(Tx('SayAnswers', "Answers"), n(t.answers)) + tile(W('InputTokens'), num(t.input)) + (t.cached ? tile(W('CachedInputTokens'), num(t.cached)) : '') + tile(W('OutputTokens'), num(t.output))
            + (t.images ? tile(W('ImagesMade'), n(t.images)) : '') + (t.seconds ? tile(W('VideoSeconds'), secs(t.seconds)) : '')
            + (r.currencies.length ? r.currencies.map(c => tile(c.name, cash(t.cost[c.cost] || 0))).join('') : tile(Tx('SayCost', "Cost"), cash(0))) + '</div>'
          + '<h2 class="sec"><span>' + Hx('SayByAppAndVersion', "By app and version") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayApp', "App")) + '<tbody>'
          + r.apps.map(a => '<tr class="uapp"><th scope="row">' + (a.handle ? '<a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'robot') + ' ' + esc(a.name) + '</a>' : esc(a.name)) + '</th>' + cells(a) + '</tr>'
            + a.versions.map(v => '<tr class="uver"><th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover) + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + '</th>' + cells(v) + '</tr>').join('')).join('')
          + '</tbody></table></div>' + did + splits
          + (byDay ? '<h2 class="sec"><span>' + Hx('SayByDay', "By day") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayDay', "Day")) + '<tbody>' + (r.days || []).map(d => '<tr><th scope="row">' + esc(new Date(d.day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })) + '</th>' + cells(d) + '</tr>').join('') + '</tbody></table></div>'
            : whole || span > 92 ? '<h2 class="sec"><span>' + Hx('SayByMonth', "By month") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayMonth', "Month")) + '<tbody>' + r.months.map(m => '<tr><th scope="row">' + esc(new Date(m.month + '-15').toLocaleDateString(undefined, { year: 'numeric', month: 'long' })) + '</th>' + cells(m) + '</tr>').join('') + '</tbody></table></div>' : '')
          + each + lost
          + '<p class="hint pad">' + Hx('SayEveryAnswerSaysOnItsOwnPostWhatItTookItRefer8rs5', "Every answer says on its own post what it took: it references {}@InputTokens{} and {}@OutputTokens{} with the counts its provider reported, {}@ImagesMade{} and {}@VideoSeconds{} for the pictures and video it made, and a cost user in the currency its models are priced in: one total for the words, pictures and video together. The cost is at list price on the day of the answer, from {}@InputPrice{}, {}@OutputPrice{}, {}@ImagePrice{} and {}@VideoPrice{}. What was read from a maker's cache, and an answer that came through a batch, are priced as the maker prices them where the ledger holds those prices. Your provider's bill is the final word: taxes, and a price the ledger does not hold, can change it.", '<a class="u" href="/@InputTokens">', '</a>', '<a class="u" href="/@OutputTokens">', '</a>', '<a class="u" href="/@ImagesMade">', '</a>', '<a class="u" href="/@VideoSeconds">', '</a>', '<a class="u" href="/@InputPrice">', '</a>', '<a class="u" href="/@OutputPrice">', '</a>', '<a class="u" href="/@ImagePrice">', '</a>', '<a class="u" href="/@VideoPrice">', '</a>') + '</p>');
    },
    // PMS Importer (Shervin, 8 December): the PMSs the ledger lists under @PMSApps, as a shelf like the apps', the member's
    // own connections, and for each what it has brought in, a preview of what it holds, and the import of what is left
    // ticked there. A connection's credentials are typed into a window and sent once, and the server keeps them as private values: nothing here
    // keeps them, and nothing the server answers holds one.
    /* All AI Agents (Shervin, 8 December; a dashboard since 10 December, 2:16 pm: "simplified to just the view-only dashboard
       that links to the Connectors app for managing those AI agents"). How many AI agents there are, which this member has
       connected and how, and the way to Connectors, where every key is added, changed and removed and agents are let in.
       Referenced in a post, @AllAIAgents still has every agent the member connected answer it (ai.js). */
    async agents() {
      document.title = W('AllAIAgents') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const manage = urlOf('pms') + '#aimodels';
      // an agent's sign-in that still comes here (an address given out before) goes on to Connectors, as it was asked
      const at = new URLSearchParams(location.search);
      if (at.has('connect') || at.has('refused')) { location.replace(urlOf('pms') + location.search); return appHead('AllAIAgents') + '<p class="hint pad">' + Hx('SayTakingYouTo3bpy', "Taking you to {}…", esc(W('PMSImporter'))) + '</p>'; }
      const d = await get('/api/agents');
      if (!d || !d.agents) return appHead('AllAIAgents') + empty(W('AllAIAgents'), '');
      const conn = a => a.key && a.key.conn, mine = d.agents.filter(a => conn(a) || a.connections.length);
      const inside = d.agents.reduce((t, a) => t + a.connections.length, 0) + d.connections.length;
      const go = '<a class="btn" href="' + esc(manage) + '">' + pic('PMSImporter', 'plug') + '<span>' + Hx('SayManageIn3udo', "Manage in {}", esc(W('PMSImporter'))) + '</span></a>';
      const card = (big, what) => '<li><span class="pfbig">' + n(big) + '</span><small>' + what + '</small></li>';
      // a connected agent, as it stands: its connection (a user of the member's), the version that answers, and the agents that bring Mench in through it
      const line = a => '<li><a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span><b>' + esc(a.name) + '</b><small>'
        + [conn(a) ? esc(conn(a).name) + (a.key.version ? ' · ' + Hx('SayAnswersWith49le', "answers with {}", esc(a.key.version.name)) : '') : '',
            a.connections.length ? esc(d.full ? d.full.name : '') + ' ' + n(a.connections.length) : '', a.last && !a.last.ok ? icon('circle-xmark') + ' ' + esc(a.last.error) : ''].filter(Boolean).join(' · ') + '</small></span></a></li>';
      const chip = a => '<li><a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span>' + (mine.includes(a) ? icon('circle-check') : '') + '</a></li>';
      return appHead('AllAIAgents') + '<div class="agdash">'
        + '<p class="lead">' + esc((d.app && d.app.about) || '') + '</p>'
        + '<ul class="pfcards">' + card(d.agents.length, Hx('SayAIAgentsAvailable4efm', "AI agents available")) + card(mine.length, Hx('SayConnectedByYou01ij', "connected by you"))
          + card(inside, Hx('SayAgentsThatBringMenchIn2dc8', "agents that bring Mench in")) + '</ul>'
        + '<p class="agdgo">' + go + '<span class="hint">' + Hx('SayConnectionsAreMadeChangedAndRemovedInWhereAg8p5o', "Connections are made, changed and removed in {}, where agents are let into Mench too.", esc(W('PMSImporter'))) + '</span></p>'
        + '<h2 class="sec"><span>' + icon('circle-check') + Hx('SayYourAgents', "Your agents") + '</span><b>' + n(mine.length) + '</b></h2>'
        + (mine.length ? '<ul class="agdl">' + mine.map(line).join('') + '</ul>' : '<p class="hint pad">' + Hx('SayNoneYetConnectOneInAndReferenceItInAPost72a5', "None yet. Connect one in {} and reference it in a post.", '<a class="u" href="' + esc(manage) + '">' + esc(W('PMSImporter')) + '</a>') + '</p>')
        + '<h2 class="sec"><span>' + pic('AIApps', 'robot') + esc(W('AIApps')) + '</span><b>' + n(d.agents.length) + '</b></h2><ul class="agdc">' + d.agents.map(chip).join('') + '</ul></div>';
    },
    /* The API (Shervin, 8 December): a member's own keys, and every endpoint the API answers at. Every word here is the name
       or the description of a user on the ledger: the endpoints, what a key may do, the use cases and the page's own
       sentences (apiv1.js says what each is born as). {} in a sentence is where a value goes. */
    async api() {
      document.title = W('API') + ' | ' + SITE.name;
      const [d, mine] = await Promise.all([get('/api/apidocs'), ME ? get('/api/keys') : null]);
      if (!d || !d.endpoints) return appHead('API') + empty(W('API'), '');
      const say = (k, ...f) => { let i = 0; return esc(d.words[k] || k).replace(/\{\}/g, () => f[i++] ?? ''); };
      const code = s => '<code>' + esc(s) + '</code>', named = u => '<span data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</span>';
      const sec = (u, extra = '') => '<h2 class="sec"><span>' + (u.handle ? '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>' : esc(u.name)) + '</span>' + extra + '</h2>';
      const day = t => { try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
      if (apiFresh && apiFresh.until < Date.now()) apiFresh = null;
      // the member's keys
      const scopeName = k => (d.scopes.find(s => s.key === k) || { name: k }).name;
      const keys = !ME ? '<p><a class="btn" href="' + esc(loginFor()) + '">' + say('APISaySignIn') + '</a></p>'
        : (apiFresh ? '<div class="apknew" role="status"><p class="warn">' + say('APISayOnce') + '</p><p class="apkval"><code>' + esc(apiFresh.key) + '</code>'
            + '<button type="button" class="btn small" data-keycopy data-said="' + say('APISayCopied') + '">' + say('APISayCopy') + '</button><button type="button" class="btn small line" data-keydone>' + say('APISayDone') + '</button></p></div>' : '')
          + (mine && mine.keys && mine.keys.length ? '<ul class="apkl">' + mine.keys.map(k => '<li><span><b>' + esc(k.name) + '</b><small>' + esc(scopeName(k.may)) + ' · ' + say('APISayEnds', code(k.ends)) + ' · ' + say('APISayMade', esc(day(k.time))) + '</small></span>'
              + '<button type="button" class="btn small line bad" data-keydrop="' + esc(k.id) + '" data-ask="' + say('APISayRevokeAsk', esc(k.name)) + '" data-word="' + say('APISayRevoke') + '" data-failed="' + say('APISayFailed') + '">' + say('APISayRevoke') + '</button></li>').join('') + '</ul>'
            : '<p class="dim">' + say('APISayNoKeys') + '</p>')
          + '<form class="apkf" data-keynew data-failed="' + say('APISayFailed') + '"><h3>' + say('APISayNewKey') + '</h3>'
          + '<label class="fl" for="apk_n"><span>' + say('APISayKeyName') + '</span><input class="field" id="apk_n" name="name" maxlength="60" placeholder="' + say('APISayKeyNameHint') + '" autocomplete="off" required></label>'
          + '<fieldset class="apks"><legend>' + say('APISayKeyMay') + '</legend>' + d.scopes.filter(s => s.key !== 'admin' || (mine && mine.admin)).map((s, i) => '<label><input type="radio" name="may" value="' + esc(s.key) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + named(s) + '</b><small>' + esc(s.about) + '</small></span></label>').join('') + '</fieldset>'
          + '<p class="err" role="alert" hidden></p><p class="apkgo"><button class="btn">' + say('APISayCreate') + '</button><small class="dim">' + say('APISayMost', esc((mine && mine.most) || 10)) + '</small></p></form>';
      // how it works, in the ledger's own sentences
      const first = d.endpoints.find(e => e.key === 'APILedger') || d.endpoints[0], asMe = d.endpoints.find(e => e.key === 'APIMe');
      const how = '<ul class="aph">' + [say('APISayBase', code(d.base)), say('APISaySend', code(Hx('SayAuthorizationBearer9yc2', "Authorization: Bearer") + ' <key>')), say('APISayOpen', esc(d.limits.open), esc(d.limits.key)), say('APISayAs'),
        say('APISayTwice', code('?confirm=')), say('APISayPages', code('next')), say('APISayErrors', code('error'))].map(x => '<li>' + x + '</li>').join('') + '</ul>'
        + '<pre class="apc">' + esc(first.curl) + (asMe ? '\n' + esc(asMe.curl) : '') + '</pre>';
      const where = { path: 'APISayInPath', query: 'APISayInQuery', body: 'APISayInBody' };
      const endpoint = e => '<details class="ape" id="' + esc(e.key) + '"><summary>' + e.methods.map(m => '<span class="apm ' + esc(m) + '">' + esc(m) + '</span>').join('') + code(e.path) + '<span class="apt">' + esc(e.name) + ' ' + coverIcon(e.cover, 'link') + '</span></summary>'
        + '<div class="apb"><p>' + esc(e.about) + '</p><p class="apneed"><b>' + esc(d.needs[e.needs] || '') + '</b> · <a class="at" href="/@' + esc(e.handle) + '">@' + esc(e.handle) + '</a></p>'
        + (e.params.length ? '<h4>' + say('APISayTakes') + '</h4><dl class="aparg">' + e.params.map(p => '<dt>' + code(p.name) + '<small>' + say(where[p.in]) + (p.required ? ' · ' + say('APISayRequired') : '') + '</small></dt><dd>' + esc(p.about) + '</dd>').join('') + '</dl>' : '')
        + '<h4>' + say('APISayExample') + '</h4><pre class="apc">' + esc(e.curl) + '</pre><h4>' + say('APISayAnswer') + '</h4><pre class="apc">' + esc(JSON.stringify(e.answer, null, 2)) + '</pre></div></details>';
      const group = (key, word) => '<h3>' + say(word) + '</h3>' + d.endpoints.filter(e => e.group === key).map(endpoint).join('');
      return appHead('API') + '<div class="api"><p class="lead">' + esc(d.app.about) + '</p>'
        + sec(d.lists.keys) + keys
        + sec({ name: d.words.APISayStart }) + how
        + sec(d.lists.endpoints, '<b>' + n(d.endpoints.length) + '</b>') + group('read', 'APISayReading') + group('write', 'APISayWriting')
        + sec(d.lists.cases) + '<ul class="apcs">' + d.cases.map(u => '<li><span class="apci">' + coverIcon(u.cover, 'user') + '</span><span><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '"><b>' + esc(u.name) + '</b></a><small>' + esc(u.about) + '</small></span></li>').join('') + '</ul>'
        + sec({ name: d.words.APISayMachines }) + '<p class="apmd">' + say('APISayMachinesHow', '<a href="/api.md">' + esc(d.md) + '</a>', '<a href="/openapi.json">' + esc(d.openapi) + '</a>') + '</p></div>';
    },
    async pms() {
      document.title = W('PMSImporter') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // an agent sends a member here to be let in (?connect=): the page asks that and nothing else (Shervin, 10 December:
      // agents are connected in Connectors, under AI Models, no longer in All AI Agents)
      const at = new URLSearchParams(location.search), asking = at.get('connect') || '';      // (not `word`: that reads the ledger's words here)
      const fresh = !$('cnq'), typing = !fresh && document.activeElement === $('cnq'); if (fresh) { cnQ = ''; cnG = ''; cnP = 0; }      // arriving starts on every connector; a page drawn again keeps what was chosen
      if (asking) return appHead('PMSImporter') + agentAsk(asking, await get('/api/connect?r=' + encodeURIComponent(asking)).catch(() => null));
      const [r, ag] = await Promise.all([get('/api/pms'), get('/api/agents').catch(() => null)]);
      // AI Models, the first group, for every member: what the ledger names it, and every AI app as its models
      const aiG = ((r && r.groups) || []).find(g => g.born === 'aimodels') || { handle: 'AIModels', name: Tx('SayAIModels9f7d', "AI Models"), cover: '', about: '', apps: [] };
      agSeen = ag && ag.agents ? ag : null;
      // Live Connections (Shervin, 11 December): one list of every connection, whatever its app, the latest active first.
      // Each is live, so no column says so. One with something wrong (a sign-in to finish, a key refused, a reading that
      // failed) stands in a list of its own above, Connection Errors, which is not there when nothing is wrong.
      const why = agentRefused(at.get('refused') || ''), refused = why ? '<p class="agno" role="status">' + icon('circle-xmark') + '<span>' + why + '</span></p>' : '';
      // One whose app has no connector yet is not live: it is Initiating, in a list of its own between the two, there
      // only while something waits (Shervin, 11 December, 5:55 pm: "it would show the user that it is initiating").
      const list = (mine = []) => { const rows = [...mine.map(c => ({ at: pmsAt$(c), html: pmsCard(c, r), bad: pmsBad(c), wait: !c.reads })), ...(agSeen ? agentRows(agSeen) : [])].sort((x, y) => (new Date(y.at || 0) - new Date(x.at || 0)));
        const wrong = rows.filter(x => x.bad), waits = rows.filter(x => !x.bad && x.wait), live = rows.filter(x => !x.bad && !x.wait);
        return (wrong.length ? '<h2 class="sec cnxbadh" id="connectionerrors"><span>' + icon('circle-xmark') + Hx('SayConnectionErrors8wyc', "Connection Errors") + '</span><b>' + n(wrong.length) + '</b></h2><div class="pmscs cnx cnxbad">' + wrong.map(x => x.html).join('') + '</div>' : '')
          // the title, its number and the clock over the times are one line (Shervin, 11 December, 3:32 pm): the list has no line of column titles
          + (waits.length ? '<h2 class="sec cnxh cnxwaith" id="initiating"><span>' + pic('ConnectorRequests', 'clock') + Hx('SayInitiating', "Initiating") + '<b>' + n(waits.length) + '</b></span></h2><div class="pmscs cnx cnxwait">' + waits.map(x => x.html).join('') + '</div>' : '')
          + '<h2 class="sec cnxh" id="connections"><span>' + pic('PMSConnections', 'link') + Hx('SayLiveConnections6h2o', "Live Connections") + '<b>' + n(live.length) + '</b></span>' + (live.length ? cnxClock() : '') + '</h2>'
          + (live.length ? '<div class="pmscs cnx">' + live.map(x => x.html).join('') + '</div>' : rows.length ? '' : empty(Tx('SayNoConnectionsYet', "No connections yet"), Tx('SayChooseAConnectorAboveToAddYourFirstConnectio29sx', "Choose a connector above to add your first connection.")))
          + (agSeen ? agentAddress(agSeen) : ''); };
      // a member who may not connect the other apps yet: AI Models, which every member connects, and their connections
      const aiOnly = () => { cnSet(null, agSeen, aiG); ready = cnReady(fresh); return (agSeen ? cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>' : '') + refused + list(); };
      const about = '<p class="note dim">' + esc((word('PMSImporter') || {}).about || '') + '</p>';
      // which site this is: a connection belongs to the site it is made on, and what it imports is placed under that site's user
      const here = r && r.site ? '<p class="pmssite">' + coverIcon(r.site.cover, 'home') + '<span>' + Hx('SayYouAreOnAConnectionMadeHereBelongsToThisSite651a', "You are on {}. A connection made here belongs to this site for good, and imports for a company you choose when you make it. The connection is placed under three users: this site ({}), that company, and you ({}). Everything it brings in is placed under the connection alone. The members of the company read it too. Your connections are listed and managed from every site you sign in on; each stays with the site it was made on.", '<b>' + esc(r.site.name) + '</b>' + (r.site.host ? ' (' + esc(r.site.host) + ')' : ''), pmsAt(r.site), pmsAt(ME)) + '</span></p>' : '';
      // what the companies this member belongs to brought in through other members' connections: read here, nothing else
      const sharedCard = c => pmsCard(c, r, true);
      const shared = r && r.shared && r.shared.length ? '<h2 class="sec cnxh"><span>' + pic('PMSCompanyOf', 'user') + Hx('SayFromYourCompanies', "From your companies") + '<b>' + n(r.shared.length) + '</b></span>' + cnxClock() + '</h2><div class="pmscs cnx">' + r.shared.map(sharedCard).join('') + '</div>' : '';
      if (r && r.ready) pmsSeen = r;
      if (!r || !r.ready) return appHead('PMSImporter') + about + aiOnly() + empty(Tx('SayNotReadyYet', "Not ready yet"), Tx('SayTheLedgerDoesNotHoldThisAppsListsYetTheyAreW34zs', "The ledger does not hold this app's lists yet. They are written when the server next starts."));
      if (!r.allowed) return appHead('PMSImporter') + about + aiOnly() + (shared || empty(Tx('SayForAdministratorsForNow5hhi', "For administrators, for now"), Tx('SayPMSImporterOpensToEveryMemberOnceItsFirstImp49cw', "PMS Importer opens to every member once its first imports are checked.")))
        + (shared ? '<p class="hint pad">' + Hx('SayConnectingAndImportingAreForAdministratorsFo2zwc', "Connecting and importing are for administrators for now. What your companies brought in is yours to read.") + '</p>' : '');
      pmsSeen = r;
      for (const c of r.connections) if (!c.run) pmsKept.delete(c.handle.toLowerCase());
      // back from signing in at an app's maker: what came of it is said once, and that connection's details stand open
      if (new URLSearchParams(location.search).has('signed')) history.replaceState(null, '', location.pathname);
      if (r.came && r.came.at !== pmsCame) { pmsCame = r.came.at; if (r.came.connection) pmsWide.add(String(r.came.connection).toLowerCase()); const say = r.came.say; if (say) setTimeout(() => toast(say), 50); }
      cnSet(r, agSeen, aiG);
      const shelfReady = cnReady(fresh || typing);
      ready = () => { shelfReady(); for (const c of r.connections) if (c.run && c.run.how !== 'sync') pmsReport(c.handle); const oq = new URLSearchParams(location.search), d = $('dlg'); if (oq.has('occupancy') && !pmsOccAuto && r.connections.some(c => c.perf) && !(d && d.open)) { pmsOccAuto = true; pmsOccOpen({ tag: oq.get('occupancy') || '', syncing: oq.get('syncing') !== '0' }); } };
      // Every connector on one shelf, as the apps are (Shervin, 11 December): mixed together whatever their group, a filter
      // that opens on All Connectors, a box to find one by its name, and a page at a time. Pressing one opens its window.
      const reads = r.pmss.filter(p => p.reads).map(p => p.name), waits = r.pmss.filter(p => p.connectable && !p.reads).length, later = r.pmss.filter(p => !p.connectable).length;
      return appHead('PMSImporter') + about
        + cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>'
        + '<p class="hint pad">' + Hx('SayChooseAConnectorToAddAConnectionFromThenOnIt78sq', "Choose a connector to add a connection: from then on it stays in sync by itself. Add as many connections as you like, of the same connector or of another.")
          + (reads.length ? ' ' + Hx('SayReadFromToday8ndv', "Read from today: {}.", esc(reads.join(', '))) : '') + (waits ? ' ' + Hx('SayMoreCanBeRequestedTheFirstRequestForOneSends9zdn', "{} more can be requested: the first request for one sends it to an administrator to have its connector built.", n(waits)) : '')
          + (later === 1 ? ' ' + Hx('SayOneIsListedAndCannotBeConnectedYet0qui', "One is listed and cannot be connected yet.") : later ? ' ' + Hx('SayAreListedAndCannotBeConnectedYet6dfa', "{} are listed and cannot be connected yet.", n(later)) : '') + '</p>'
        + refused + list(r.connections)
        + shared
        + here
        + '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsKeptOnTheLedgerAsPrivateValues9mry', "What you enter is kept on the ledger as private values, after it is tried with the app where Mench can ask it. A key, a secret, a token or a password is never shown again, here or anywhere. A connection reads and changes only what you gave it, and removing it keeps what it brought in.") + '</p>';
    },
    // restored (8 December): these views were lost by mistake in 8557d94
    // The apps that read what the ledger already holds (built 7 December): one table each, read live, with the app's own
    // name and description. A post or a search goes in the address: /flattentree/Hashtag, /iconsearch?q=robot.
    async flattentree(arg) { return reportPage('FlattenTree', arg); },
    async treelister(arg) { return reportPage('TreeLister', arg); },
    async treeinfo(arg) { return reportPage('DiscoveryTreeInfo', arg); },
    async monthlytokens(arg) { return reportPage('MonthlyTokens', arg); },
    async postdupes(arg) { return reportPage('IdeaDuplicates', arg); },
    async postorphans(arg) { return reportPage('IdeaOrphaned', arg); },
    async userdupes(arg) { return reportPage('SourceDuplicates', arg); },
    async userorphans(arg) { return reportPage('SourceOrphaned', arg); },
    async iconsearch(arg) { return reportPage('IconSearch', arg); },
    // Messages: direct and group chats. A chat is the posts limited with ;@ to the same members; a message is one of them,
    // read by its members alone. /messages lists the chats; /messages/Ana+Bo is the chat with @Ana and @Bo.
    async messages(arg) {
      document.title = W('Messages') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // two columns, as Tasks: every conversation on the left, the open one beside it (on a phone, one or the other)
      const key = arg ? decodeURIComponent(arg) : '', at = key ? chatHref(key) : '';
      // what the member's connections brought in is asked for too (Shervin, 9 December): one inbox for every source
      const src = chatState.source && chatState.source !== 'dm' ? chatState.source : '';
      const [list, box, main] = await Promise.all([get('/api/messages'), get('/api/inbox?source=' + encodeURIComponent(src) + '&state=' + (chatState.done ? 'done' : '')).catch(() => null), key ? (/^ai:/i.test(key) ? aiThreadPage(key.slice(3)) : /^in:/i.test(key) ? inThreadPage(key.slice(3)) : chatPage(key)) : Promise.resolve('')]);
      return appHead('Messages', (box && (box.sources || []).some(x => x.lines === 'twilio') ? '<button type="button" class="btn small line" data-innewtext>' + pic('PMSNewThread', 'comment') + '<span>' + esc(W('PMSNewThread')) + '</span></button>' : '') + '<button type="button" class="btn small" data-chatnew>New message</button>')
        + '<div class="mcols' + (key ? ' open' : '') + (fold2('messages') ? ' f2' : '') + '"' + sideStyle('messages') + '>' + sideGrip('messages') + '<nav class="mside" aria-label="' + Hx('SayYourConversations', "Your conversations") + '">' + fold2Btn('messages') + chatList(list, at, box) + '</nav><section class="mmain">'
        + (main || '<div class="mnone">' + icon('comment') + '<b>' + Hx('SayYourConversations', "Your conversations") + '</b><span class="dim">' + icon('lock') + ' ' + Hx('SayAMessageIsAPostLimitedWithToThePeopleInItsCh401f', "A message is a post limited with {} to the people in its chat: only they can read it. A conversation with an AI holds everything you asked it and everything it answered you.", '<code>;@</code>') + '</span></div>') + '</section></div>';
    },
    async ledger(id) { return /^\d{1,18}$/.test(id || '') ? chainPage(id) : ledgerPage(); },

    // The apps, as a shelf of them: an icon and a name each, six to a row where there is room. What an app is called by
    // (@handle) and what it does show when the pointer rests on it, as for any user. A press opens it; an app that
    // works on a post or a user asks for that first.
    async apps() {
      const r = await get('/api/apps');
      const GROUP = [['live', Tx('SayLive', "Live"), Tx('SayWorkingHereNow25wt', "Working here now.")], ['ready', Tx('SayReadyToBuild', "Ready to build"), Tx('SayTheyReadWhatTheLedgerAlreadyHolds5jv4', "They read what the ledger already holds.")], ['waiting', Tx('SayWaiting', "Waiting"), Tx('SayEachOneNamesThePieceItWaitsFor15g5', "Each one names the piece it waits for.")], ['retire', Tx('SayToRetire', "To retire"), Tx('SayReplacedByHowThisPlatformWorks9e3u', "Replaced by how this platform works.")]];
      appShelf = new Map(r.apps.map(x => [x.handle.toLowerCase(), x]));
      const tile = x => { const can = !!(x.href || x.open), tag = can ? 'a' : 'div', flags = [x.power ? 'Needs ' + x.power : '', x.scheduled ? 'Runs on a schedule' : '', x.hidden ? 'Hidden' : ''].filter(Boolean).join(' · ');
        return '<' + tag + ' class="app' + (can ? '' : ' off') + '"' + (can ? ' href="' + esc(x.href || '/@' + x.handle) + '"' : ' tabindex="0"') + ' data-glance="@' + esc(x.handle) + '" data-appq="' + esc([x.name, x.handle, x.about || x.bio || ''].join(' ').toLowerCase()) + '"' + (x.open && x.inputs ? ' data-appin="' + esc(x.handle) + '"' : '')
          + (r.admin && (x.note || flags) ? ' title="' + esc([x.note, flags].filter(Boolean).join(' · ')) + '"' : '') + '><span class="appic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><b>' + esc(x.name) + '</b>' + '</' + tag + '>'; };
      document.title = W('apps') + ' | ' + SITE.name;
      // the featured apps first, in the order @FeaturedApps lists them, then the rest. Leaving is an app for a member only.
      const usable = x => x.status === 'live' && (x.href || x.open), apps = r.apps.filter(x => ME || x.handle.toLowerCase() !== String(H('logout')).toLowerCase());
      const top = apps.filter(x => x.featured && usable(x)).sort((a, b) => a.featured - b.featured), rest = apps.filter(x => !top.includes(x));
      const shelfOf = list => '<div class="shelf">' + list.map(tile).join('') + '</div>';
      // a search box at the top, ready to type in when the page opens: the apps below narrow as it is typed (Shervin, 8 December)
      const fresh = !$('appq'); if (fresh) appsQuery = '';      // a page drawn again as the ledger moves keeps what was typed; arriving starts empty
      ready = (was => () => { if (was) was(); const b = $('appq'); if (!b) return; b.value = appsQuery; appsFilter(); if (fresh || document.activeElement === document.body) b.focus({ preventScroll: true }); })(ready);
      return appHead('apps') + '<div class="appqbox"><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + Hx('SaySearchApps', "Search apps") + '" aria-label="' + Hx('SaySearchApps', "Search apps") + '" autocomplete="off" spellcheck="false" enterkeyhint="go"></label><p class="appnone dim" id="appnone" hidden>' + Hx('SayNoAppIsCalledThat381n', "No app is called that.") + '</p></div>'
        + (r.admin ? '<div class="sample">' + icon('lock') + ' ' + Hx('SayMembersSeeTheLiveAppsOnlyYouSeeAllThatTheOld3ti3', "Members see the live apps only. You see all {} that the old platform registered, and where each one stands.", r.apps.length) + '</div>' : '')
        + (top.length ? '<h2 class="sec"><span>' + esc(W('FeaturedApps')) + '</span><b>' + top.length + '</b></h2>' + shelfOf(top) + (r.admin || !rest.length ? '' : '<h2 class="sec"><span>' + Hx('SayMoreApps', "More apps") + '</span><b>' + rest.length + '</b></h2>') : '')
        + GROUP.map(([k, title, line]) => { const list = rest.filter(x => x.status === k); return !list.length ? '' : (r.admin ? '<h2 class="sec"><span>' + title + '</span><b>' + list.length + '</b></h2><p class="hint pad">' + line + '</p>' : '') + '<div class="shelf">' + list.map(tile).join('') + '</div>'; }).join('')
        + (r.apps.length ? '' : empty(Tx('SayNoAppsYet', "No apps yet"), Tx('SayAppsWillBeListedHereAsTheyOpen1pvy', "Apps will be listed here as they open.")));
    },
    // First steps (Shervin, 8 December): what a new member can do first, each ticked once it is done, read from the ledger
    /* Loops (Shervin, 9 December): the posts that run again and again. A member's own loops (every loop, for an
       administrator), each with when it runs, when next, who it asks, and the log of its last runs. A new loop is a post
       like any other, begun here with its @Loops line in place. */
    /* Test Cases (Shervin, 9 December): everything that has to hold for the site and its chain to work, checked as the page
       opens. The groups and the cases are users on the ledger, each shown under its own name and picture: the cases of
       Pages, The API and Sites are the ledger's own apps, endpoints and sites. Who reads the cases is the ledger's to say
       (the app sits under a superpower); everyone else is told how many pass. */
    async testcases() {
      document.title = W('TestCases') + ' | ' + SITE.name;
      const fresh = tcFresh; tcFresh = false;
      const r = await get('/api/testcases' + (fresh ? '?fresh=1' : '')).catch(() => null);
      if (!r || !r.ok) return appHead('TestCases') + empty(Tx('SayTheTestCasesCouldNotBeRun', "The test cases could not be run"), 'Try again in a moment.');
      if (r.never) return appHead('TestCases') + '<div class="tcs"><p class="hint">' + icon('lock') + ' ' + Hx('SayNotCheckedSinceTheServerStartedTheCasesAreCh9fe9', "Not checked since the server started. The cases are checked when an administrator opens this page.") + '</p></div>';
      tcKept = r;
      const whole = !r.failed, sum = '<div class="tcsum' + (whole ? ' ok' : ' bad') + '"><b>' + (whole ? '100' : esc(String(r.healthy))) + '%</b><div><span>' + (whole ? Hx('SayEveryOneOfTheTestCasesPasses8hbz', "Every one of the {} test cases passes.", n(r.total)) : r.failed === 1 ? Hx('Say1OfTestCasesDoesNotPass9tp4', "1 of {} test cases does not pass.", n(r.total)) : Hx('SayOfTestCasesDoNotPass03mo', "{} of {} test cases do not pass.", n(r.failed), n(r.total)))
        + '</span><small>' + Hx('SayCheckedNothingWasWrittenAndNothingWasSent2ucf', "Checked {}. Nothing was written, and nothing was sent.", '' + pmsAgo(r.at) + (r.took ? ' ' + Hx('SayInSeconds1vc9', "in {} seconds", (esc((r.took / 1000).toFixed(1)))) : '')) + '</small></div></div>';
      if (r.locked) return appHead('TestCases') + '<div class="tcs">' + sum + '<div class="tcgs">' + r.groups.map(g => '<div class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.passed + g.failed) + '</b></h2></div>').join('') + '</div>'
        + '<p class="hint">' + icon('lock') + ' ' + Hx('SayTheCasesAndWhatEachOneFoundAreReadByAdminist8xuk', "The cases, and what each one found, are read by administrators.") + '</p></div>';
      const row = c => '<li class="tcc' + (c.ok ? '' : ' bad') + '"><span class="tck">' + icon(c.ok ? 'circle-check' : 'circle-xmark') + '</span><span class="tcn">' + coverIcon(c.cover, '') + '<a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '" title="' + esc(c.about || '') + '">' + esc(c.name) + '</a></span>'
        + '<span class="tcw">' + esc(c.says) + '</span></li>';
      const group = g => '<section class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.cases.length) + '</b></h2>'
        + (g.about ? '<p class="dim tca">' + esc(g.about) + '</p>' : '') + '<ul>' + [...g.cases.filter(c => !c.ok), ...g.cases.filter(c => c.ok)].map(row).join('') + '</ul></section>';
      return appHead('TestCases') + '<div class="tcs">' + sum
        + '<p class="tcb"><button type="button" class="btn small" data-tcagain>' + pic('TestRunAgain', 'redo') + '<span>' + esc(W('TestRunAgain')) + '</span></button>'
        + (r.failed ? '<button type="button" class="btn small line" data-tccopy>' + pic('TestCopyFailures', 'copy') + '<span>' + esc(W('TestCopyFailures')) + '</span></button>' : '') + '</p>'
        + r.groups.map(group).join('') + '</div>';
    },
    async loops() {
      document.title = W('Loops') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const r = await get('/api/loops'), h = H('Loops') || 'Loops';
      loopsNow = { app: r.app, open: {}, asked: loopsNow.asked };
      const asked = new URLSearchParams(location.search).get('loop'); if (asked) loopWide.add(asked.replace(/^#/, '').toLowerCase());      // /loops?loop=… opens that one
      const paused = r.loops.filter(l => l.paused).length;
      // One line a loop (Shervin, 11 December, 5:45 pm), as Live Connections are: what its last run came to, its name and
      // when it runs, when it runs next and when it last ran. Its line opens on its views, what it asks, and what can be done with it.
      const one = l => {
        const key = l.hashtag.toLowerCase(), open = loopWide.has(key), last = l.views[0], st = last ? last.state : 'never', tag = esc(l.hashtag);
        const lastSaid = !last ? Tx('SayItHasNotRunYet', "It has not run yet") : Tx('SayLastRun63t5', "Last run {}", agoWords(last.at)) + ' · ' + new Date(last.at).toLocaleString() + ': ' + (st === 'none' && !last.said ? Tx('SayNothingToAddOrChange3v3k', "nothing to add or change") : st === 'trouble' ? Tx('SayNotDone8zc0', "not done: {}", last.said) : st === 'open' ? Tx('SayUnderWay6dc1', "under way: {}", last.said) : last.said);
        const dotSaid = st === 'found' ? Tx('SayItsLastRunAddedOrChangedSomething', "Its last run added or changed something") : st === 'trouble' ? Tx('SayItsLastRunWasNotDone', "Its last run was not done") : st === 'open' ? Tx('SayItsLastRunIsUnderWay', "Its last run is under way") : st === 'none' ? Tx('SayItsLastRunFoundNothingToAddOrChange', "Its last run found nothing to add or change") : Tx('SayItHasNotRunYet', "It has not run yet");
        const next = !l.ok ? '<span class="lpnext bad" title="' + esc(Tx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) + '">' + Hx('SayNotSet', "Not set") + '</span>'
          : l.paused ? '<span class="lpnext paused" title="' + esc(Tx('SayPausedBy6sxo', "Paused {} by @{}", loopWhen(l.paused.at), l.paused.by)) + '">' + icon('pause') + '<span>' + Hx('SayPaused', "Paused") + '</span></span>'
          : l.next ? '<span class="lpnext" tabindex="0" title="' + esc(Tx('SayNextRun5qa7', "Next run {}", loopWhen(l.next))) + '">' + Hx('SayIn2tg4', "in {}", esc(loopUntil(l.next))) + '</span>' : '<span class="lpnext dim">–</span>';
        const line = '<div class="lpl"><span class="lpn"><span class="lpdot ' + st + '" role="img" title="' + esc(dotSaid) + '" aria-label="' + esc(dotSaid) + '"></span>'
            + '<a class="lpt" href="/' + tag + '">' + (l.limited ? icon('lock') + '<span>#' + tag + '</span>' : '<span>' + esc(l.title || '#' + l.hashtag) + '</span>') + '</a>'
            + '<span class="lps">' + esc(l.ok ? l.says || l.cron : l.cron) + (l.mine ? '' : ' · @' + esc(l.author.handle)) + '</span></span>'
          + next + '<span class="lpwhen" tabindex="0" title="' + esc(lastSaid) + '" aria-label="' + esc(lastSaid) + '">' + esc(last ? ago(last.at) || Tx('SayNow3bn6', "now") : '–') + '</span>'
          + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-loopwide="' + tag + '" aria-expanded="' + open + '" title="' + esc(Tx('SayDetails', "Details")) + '" aria-label="' + esc(Tx('SayDetails', "Details")) + '">' + icon('chevron-down') + '</button></span></div>';
        const edit = !l.limited && (l.mine || ME.admin);       // its writer edits it, as any post of theirs; an administrator may too
        const details = '<div class="lpd"' + (open ? '' : ' hidden') + '>'
          + '<p class="lwhen"><code>' + esc(l.cron) + '</code>' + (l.ok ? (l.says ? '<span>' + esc(l.says) + '</span>' : '')
              + (l.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItDoesNotRunUntilItIsResumed65uz', "Paused {} by {}: it does not run until it is resumed", esc(loopWhen(l.paused.at)), '<a href="/@' + esc(l.paused.by) + '">@' + esc(l.paused.by) + '</a>') + '</span></span>'
                : l.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(loopWhen(l.next))) + '</span>' : '<span class="dim">' + Hx('SayItHasNoNextTime', "It has no next time") + '</span>')
            : '<span class="bad">' + Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run") + '</span>')
            + (l.mine ? '' : '<a class="lby" href="/@' + esc(l.author.handle) + '">' + Hx('SayBy0l3o', "by {}", '@' + esc(l.author.handle)) + '</a>') + '</p>'
          + '<p class="lasks">' + (l.asks.length ? l.asks.map(a => '<a class="lask" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></a>').join('') : '<span class="dim">' + Hx('SayItReferencesNoAIAppSoARunAsksNobody1gv1', "It references no AI app, so a run asks nobody.") + '</span>') + '</p>'
          + '<section class="lviews" data-lviews>' + loopViewsHTML(l, '', l.views, l.more, l.count) + '</section>'
          + '<div class="lbtns">' + (edit ? '<button type="button" class="btn small" data-loopedit="' + tag + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEditLoop', "Edit loop") + '</span></button>' : '')
          + (l.ok ? '<button type="button" class="btn small line" data-looprun="' + tag + '">' + pic('RunLoopNow', 'play') + '<span>' + esc(W('RunLoopNow')) + '</span></button>' : '')
          + (l.ok ? l.paused ? '<button type="button" class="btn small line" data-loopgo="' + tag + '">' + pic('ResumeLoop', 'play') + '<span>' + esc(W('ResumeLoop')) + '</span></button>'
              : '<button type="button" class="btn small line" data-looppause="' + tag + '">' + pic('PauseLoop', 'pause') + '<span>' + esc(W('PauseLoop')) + '</span></button>' : '')
          + '<a class="btn small line" href="/' + tag + '">' + Hx('SayOpenThePostAndItsAnswers', "Open the post and its answers") + '</a></div></div>';
        return '<article class="loop' + (open ? ' open' : '') + (l.ok ? '' : ' bad') + (l.paused ? ' paused' : '') + '" data-loop="' + tag + '">' + line + details + '</article>';
      };
      const lastName = Tx('SayLastRun', "Last run");
      return appHead('Loops') + '<div class="loops"><p class="say">' + esc((word('Loops') || {}).about || '') + '</p>'
        + '<p class="say lhow">' + Hx('SayEveryRunLeavesAViewOnItsLoopWrittenByWhoStar3poa', "Every run leaves a view on its loop, written by who started it: {} when its time came, or the member who ran it by hand. A blank view looked and found nothing to add or change. A view with words says what it added or changed.", '<b>' + esc(r.app ? r.app.name : W('Loops')) + '</b>') + '</p>'
        + '<p class="ltop"><button type="button" class="btn" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button></p>'
        + (r.loops.length ? '<div class="lph"><span class="lphn">' + pic('Loops', 'redo') + '<span>' + (r.loops.length === 1 ? Hx('Say1Loop61ru', "1 loop") : Hx('SayLoops0o5x', "{} loops", n(r.loops.length))) + '</span>' + (paused ? '<small class="dim">' + Hx('SayPaused3i1f', "{} paused", n(paused)) + '</small>' : '') + '</span>'
            + '<span class="lphc">' + Hx('SayNext', "Next") + '</span><span class="lphc cnxclock" tabindex="0" title="' + esc(lastName) + '" aria-label="' + esc(lastName) + '">' + icon('clock') + '</span><span></span></div>'
            + '<div class="lps0">' + r.loops.map(one).join('') + '</div>'
          : '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No loops yet") + '</b>' + Hx('SayStartOneAPostWithALineSuchAsAndTheAIAppsToAs0u83', "Start one: a post with a line such as {} and the AI apps to ask.", '<code>@' + esc(h) + ' 0 9 * * *</code>') + '</div>') + '</div>';
    },
    async firststeps() {
      document.title = W('FirstSteps') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const r = await get('/api/firststeps'), s = firstSay(r.done);
      const step = (i, body) => '<section class="fstep' + (s.all[i] ? ' ok' : '') + '" data-fstep="' + i + '"><h2>' + checkMark(s.all[i]) + '<span>' + esc(s.steps[i][0]) + '</span></h2><p class="dim fline">' + esc(s.steps[i][1]) + '</p>' + body + '</section>';
      const person = u => '<div class="frow"><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span></a>'
        + '<button type="button" class="btn small" data-act="follow" data-user="' + esc(u.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button></div>';
      const app = a => '<div class="frow"><a href="/@' + esc(a.handle) + '">' + avatar(a) + '<span><b>' + esc(a.name) + '</b><small>@' + esc(a.handle) + '</small></span></a>'
        + (a.following ? '<button type="button" class="btn small" data-aiopen="' + esc(a.handle) + '">' + Hx('SayConnect', "Connect") + '</button>' : '<button type="button" class="btn small" data-act="follow" data-ai data-user="' + esc(a.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button>') + '</div>';
      return appHead('FirstSteps') + '<div class="fsteps"><p class="fsay">' + esc(s.say) + '</p>'
        + step(0, '<div class="fgrid">' + r.people.map(person).join('') + '</div><p><a class="at" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>')
        + step(1, r.tags.length ? '<div class="ftags">' + r.tags.map(t => '<span class="ftag"><a class="tag" href="/' + esc(t.hashtag) + '">#' + esc(t.hashtag) + '</a>' + tagFollowBtn(t.hashtag, t.on, 0) + '</span>').join('') + '</div>' : '<p class="dim">' + Hx('SayOpenAnyPostAndPressFollowAtItsTop2x7b', "Open any post and press Follow at its top.") + '</p>')
        + step(2, '<div class="fgrid">' + r.apps.map(app).join('') + '</div>')
        + step(3, '<p><button type="button" class="btn small line" data-editme="' + esc(ME.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button></p>')
        + step(4, '<p><button type="button" class="btn small" data-compose>' + pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span></button></p>')
        + '<p class="fend"><a class="btn' + (s.left ? ' line' : '') + '" href="' + urlOf('feed') + '">' + (s.left ? Hx('SaySkipToTheFeed', "Skip to the feed") : Hx('SayOpenTheFeed', "Open the feed")) + '</a></p></div>';
    },
    async doc(tag) {
      const t = tag ? await get('/api/tree/' + encodeURIComponent(tag)) : null;
      if (!t) return head(W('doc'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (t.posts[0] && t.posts[0].closed) return head(W('doc'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(t.root)) + '</b>' + Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") + '</div>';
      document.title = ((t.posts[0] || {}).title || '#' + t.root) + ' | ' + SITE.name;
      return head(W('doc'), true, '<a class="btn line small" href="/' + esc(t.root) + '">#' + esc(t.root) + '</a>') + '<div class="doc">' + t.posts.map(p => {
        if (p.closed) return '<p class="hint">' + icon('lock') + ' ' + Hx('SayIsLimited05yz', "#{} is limited.", esc(p.hashtag)) + '</p>';
        const body = rich(p.text, p.known, p.files), h = 'h' + Math.min(p.depth + 2, 5);
        return '<section class="d' + Math.min(p.depth, 3) + '"><' + h + '><a href="/' + esc(p.hashtag) + '">' + esc(p.title || '#' + p.hashtag) + '</a></' + h + '><div class="text">' + body.html + '</div>' + mediaOf(p, body.media) + '</section>';
      }).join('') + '<p class="hint">' + n(t.count) + (t.count === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) + (t.more ? Hx('SayAndTheSequenceGoesOnBeyondWhatIsShownHere31ym', ", and the sequence goes on beyond what is shown here") : '') + '.</p></div>';
    },
    async sheet(tag) {
      const s = tag ? await get('/api/sheet/' + encodeURIComponent(tag)) : null;
      if (!s || s.locked) sheet.data = null;
      if (!s) return head(W('sheet'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (s.locked) return head(W('sheet'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayASheetIsForThePostsAuthor44x7', "A sheet is for the post's author") + '</b>' + (ME ? Hx('SayItListsTheMembersOfAPostWithWhatEachOfThemAn8edq', "It lists the members of a post with what each of them answered, so only its author and administrators may open it.") : Hx('SaySignInAsTheAuthorOfThisPostToOpenIt46yx', "Sign in as the author of this post to open it.") + '<br><br><a class="btn" href="' + urlOf('login') + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
      if (sheet.tag !== s.hashtag) { sheet.by = ''; sheet.down = false; sheet.full = false; }       // another post's sheet starts in the order of arrival
      sheet.data = s; sheet.tag = s.hashtag;
      if (sheet.by && sheet.by !== 'name' && !s.columns.some(c => c.key === sheet.by)) sheet.by = '';
      document.title = W('sheet') + ': ' + s.title + ' | ' + SITE.name;
      const h = s.hidden, notes = [
        s.capped ? 'Only the latest ' + n(s.count) + ' members are listed.' : '',
        h.users ? n(h.users) + (h.users === 1 ? ' column that is' : ' columns that are') + ' members\' own details ' + (h.users === 1 ? 'is' : 'are') + ' shown to administrators only.' : '',
        h.posts ? n(h.posts) + (h.posts === 1 ? ' column is a post by someone else with nothing in it that is yours to see.' : ' columns are posts by someone else with nothing in them that is yours to see.') : '',
        h.apps ? 'The ' + (h.apps === 1 ? 'column for an app is' : n(h.apps) + ' columns for apps are') + ' left out until that app is rebuilt.' : '',
        h.more ? n(h.more) + ' more columns do not fit and are left out.' : ''].filter(Boolean);
      return head(W('sheet'), true, '<a class="btn line small" href="/' + esc(s.hashtag) + '">#' + esc(s.hashtag) + '</a>')
        + '<div class="sheethead"><h2><a href="/' + esc(s.hashtag) + '">' + esc(s.title) + '</a></h2><p>' + ruleOf(s) + '</p>'
        + '<p class="dim">' + icon('lock') + ' ' + (s.admin ? Hx('SayOnlyAdministratorsCanOpenThisSheet2h01', "Only administrators{} can open this sheet.", (s.mine ? ' ' + Hx('SayAndYouAsItsAuthor8axz', "and you, as its author,") : ' ' + Hx('SayAndThePostsAuthor6u5g', "and the post's author"))) : Hx('SayOnlyYouAsItsAuthorAndAdministratorsCanOpenTh91cw', "Only you, as its author, and administrators can open this sheet."))
        + (s.pinned.length ? ' ' + Hx('SayColumnsComeFrom03vx', "Columns come from {}.", (s.pinned.map(x => '<a class="at" href="/' + esc(x) + '">' + esc(x) + '</a>').join(', '))) : s.columns.length ? ' ' + Hx('SayColumnsAreThePostsItLeadsToAndTheUsersItMent3m1o', "Columns are the posts it leads to and the users it mentions.") : '') + '</p>'
        + notes.map(x => '<p class="dim">' + esc(x) + '</p>').join('')
        + (s.columns.some(c => c.kind === 'post') || s.rows.some(r => Object.values(r.c).some(c => c !== 1 && c.t)) ? '<button type="button" class="btn line small" data-full aria-pressed="' + sheet.full + '">' + (sheet.full ? Hx('SayShortenAnswers', "Shorten answers") : Hx('SayShowWholeAnswers', "Show whole answers")) + '</button>' : '') + '</div>'
        + (s.count ? sheetTable(s) : empty(Tx('SayNobodyYet', "Nobody yet"), s.rule.length ? Tx('SayNoMemberFitsWhatThisPostAsksFor10cy', "No member fits what this post asks for.") : Tx('SayNobodyHasGoneThroughThisPostYet2uhk', "Nobody has gone through this post yet.")));
    },
    async stats() {
      const s = await get('/api/stats');
      ready = () => { live = setInterval(tick, s.every || 8000); };      // how often is the ledger's to say (@PlatformDefault lists it for @stats)
      return statsPage(s);
    },
    async about() {
      const [a, forest] = await Promise.all([get('/api/about'), get('/api/forest').catch(() => null)]);
      document.title = Tx('SayAbout6yr0', "About | {}", SITE.name);
      aboutShape = shapeOfAbout(a);
      aboutForest = forest && forest.roots && forest.roots.length ? forest : null;
      ready = () => { watchParts(); live = setInterval(aboutTick, 5000); if (aboutForest && $('abtree')) groveStart(aboutForest, $('abtree'), aboutGrove); };
      return aboutHtml(a);
    },
    async login() {
      // an invite link (Shervin, 8 December): ?invite=handle is kept through the sign-up, so whoever joins is linked to who invited them
      { const inv = new URLSearchParams(location.search).get('invite') || ''; if (/^[A-Za-z0-9]{1,55}$/.test(inv)) { try { sessionStorage.setItem('mench.invite', inv); } catch (e) { /* kept in the address only */ } } }
      // said here and nowhere else, and not on Mench's own site, which has no need to say what it runs on
      const powered = SITE.home ? '' : '<p class="powered">' + Hx('SayPoweredByMenchComOpenSource87l9', "Powered by {}mench.com{} · {}open source{}", '<a href="https://mench.com" target="_blank" rel="noopener">', '</a>', '<a href="https://github.com/askmench/webapp" target="_blank" rel="noopener">', '</a>') + '</p>';
      document.title = W('login') + ' | ' + SITE.name;
      if (ME && onward()) { const next = onward(); if (passing(next)) { location.replace(next); return appHead('login') + empty(Tx('SayOneMoment', "One moment"), Tx('SayTakingYouOn3kds', "Taking you on.")); } history.replaceState(null, '', next); render(); return ''; }      // already signed in, and on the way somewhere
      if (ME) return appHead('login') + '<div class="empty">' + avatar(ME, 'l') + '<b style="margin-top:12px">' + esc(ME.name || ME.handle) + '</b>@' + esc(ME.handle) + '<br><br><a class="btn" href="/@' + esc(ME.handle) + '">@' + esc(ME.handle) + '</a> ' + leave() + '</div>' + powered;
      // One box for members and for someone new alike: an address, a code sent to it, and no password. A member is signed in;
      // someone new is asked for the rest of their profile, and the account is made from that. The fields are named as the ledger names them.
      const app = bound(), why = app === null ? '' : '<p class="why" role="status">' + (app ? pic(app, 'lock') : icon('lock')) + '<span>' + (app ? Hx('SayIsForMembersSignInAndYouGoStraightToIt3rz2', "{} is for members. Sign in and you go straight to it.", '<b>' + (esc(W(app))) + '</b>') : Hx('SaySignInAndYouGoStraightBackToWhereYouWere01kw', "Sign in and you go straight back to where you were.")) + '</span></p>';
      // On its own, with no menu around it (Shervin, 8 December): one box, one button, and the next step where the eye is.
      ready = () => { const c = $('contact'); if (c && !c.value) c.focus(); };
      return '<div class="lonely"><form class="signin solo" data-signin novalidate>' + avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h1>' + esc(SITE.name) + '</h1>' + why
        + (inviteNow() ? '<p class="invby" role="status">' + icon('user') + '<span>' + Hx('SayInvitedYouJoinAndYouFollowEachOtherFromTheSt6ast', "{} invited you. Join, and you follow each other from the start.", '<b>@' + (esc(inviteNow())) + '</b>') + '</span></p>' : '')
        + '<div data-step1><label for="contact">' + Hx('SayOr6hra', "{} or {}", (esc(W('EmailAddress'))), (esc(W('Phone')))) + '</label>'
        + '<input class="field big" id="contact" name="contact" autocomplete="username" inputmode="email" placeholder="' + Hx('SayYouExampleComOr1604555010021sd', "you@example.com or +1 604 555 0100") + '" required autofocus>'
        + '<button class="btn big" name="by" value="auto" data-send>' + Hx('SaySendMeACode', "Send me a code") + '</button>'
        + (window.PublicKeyCredential ? '<button type="button" class="btn big line pkin" data-pksignin>' + pic('PasskeySignIn', 'key') + '<span>' + esc(W('PasskeySignIn')) + '</span></button>' : '')
        + '<p class="dim small">' + Hx('SayASixDigitCodeComesToYouByEmailOrByTextThereI20j2', "A six-digit code comes to you by email or by text. There is no password, and if you are new here, this is also how an account begins.") + '</p></div>'
        + '<div data-step2 hidden><p class="sent" data-sent></p><label for="code">' + esc(W('LoginCode')) + '</label>'
        + '<input class="field big code" id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">'
        + '<button class="btn big" name="go" value="verify">' + esc(W('login')) + '</button>'
        + '<p class="dim small"><button type="button" class="linkish" data-again>' + Hx('SayUseAnotherEmailOrNumber', "Use another email or number") + '</button></p></div>'
        + '<p class="err" data-msg role="status"></p></form>' + powered + '</div>';
    }
  };
  /* ---------- the feed (@feed): For You and Following ----------
     The two lists are users the ledger places under @feed: their names, and which opens first, are read from there.
     Each post is a card like any other, so when it comes on screen its videos play and a member's View Post is written
     (see "in view" below): a view in the feed counts with the views of the post's own page and of a walk. */
  const feedRead = { tab: '', seed: 0, at: 0 };
  document.addEventListener('click', e => { const a = e.target.closest('#nav a, #tabbar a'); if (a && a.getAttribute('href') === urlOf('feed')) feedRead.seed = 0; }, true);
  views.feed = async () => {
    const asked = new URLSearchParams(location.search).get('tab') || '';
    // What a reader was given stays as it is: the page is not drawn again when the ledger moves (it is one of the quiet
    // pages), and if something else draws it again within the hour it asks for the same reading, so the order holds.
    // Only more posts are added, at the end. Pressing Feed in the menu, or loading the page, starts a new reading.
    const keep = feedRead.tab === asked && Date.now() - feedRead.at < 3600000 ? feedRead.seed : 0;
    const f = await get('/api/timeline?' + (asked ? 'tab=' + encodeURIComponent(asked) + '&' : '') + (keep ? 'seed=' + keep + '&keep=1' : ''));
    feedRead.tab = asked; feedRead.seed = f.seed || 0; if (!keep) feedRead.at = Date.now();
    document.title = W('feed') + ' | ' + SITE.name;
    const first = (f.tabs[0] || {}).key, hrefOf = t => urlOf('feed') + (t.key === first ? '' : '?tab=' + encodeURIComponent(t.handle.toLowerCase()));
    const bar = f.tabs.length > 1 ? '<div class="tabs" role="tablist">' + f.tabs.map(t => '<a data-keep role="tab" href="' + esc(hrefOf(t)) + '"' + (t.key === f.tab ? ' aria-current="page"' : '') + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><span>' + esc(t.name) + '</span></a>').join('') + '</div>' : '';
    const now = f.tabs.find(t => t.key === f.tab) || { name: W('feed') };
    const next = f.tab === 'following' ? '/api/timeline?tab=following&before=' : f.tab === 'trending' ? '/api/timeline?tab=trending&before=' : '/api/timeline?seed=' + f.seed + '&before=';
    // Trending: the hashtags most referenced today, above the posts that moved most (Shervin, 8 December)
    const trend = f.tags && f.tags.length ? '<div class="trtags" aria-label="' + Hx('SayHashtagsReferencedMostToday', "Hashtags referenced most today") + '">' + f.tags.map(t => '<a class="trtag" href="/' + esc(t.hashtag) + '"><b>#' + esc(t.hashtag) + '</b>' + (t.title && t.title.toLowerCase() !== t.hashtag.toLowerCase() ? '<span>' + esc(t.title) + '</span>' : '') + '<i>' + Hx('SayPosts47n1', "{} posts", num(t.count)) + '</i></a>').join('') + '</div>' : '';
    const body = f.signin ? empty(now.name, Tx('SaySignInToSeeThePostsOfTheUsersYouFollow1blg', "Sign in to see the posts of the users you follow.")) + '<p class="center"><a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a></p>'
      : f.nobody ? empty(now.name, Tx('SayYouFollowNobodyYetFollowSomeoneOrAHashtagAnd30fz', "You follow nobody yet. Follow someone, or a #hashtag, and their posts show here.")) + '<p class="center"><a class="btn line" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>'
      : f.posts.length ? trend + listOf(f) + (f.more ? moreAt(next + f.more) : '') : trend + empty(Tx('SayNothingHereYet', "Nothing here yet"), f.tab === 'following' ? Tx('SayTheUsersAndHashtagsYouFollowHaveNothingNewYe5ifs', "The users and hashtags you follow have nothing new yet.") : f.tab === 'trending' ? Tx('SayNothingHasMovedOnInTheLastDay8x7t', "Nothing has moved on {} in the last day.", SITE.name) : Tx('SayNoPostIsOpenToShowYet0v4h', "No post is open to show yet."));
    return appHead('feed') + bar + body;
  };
  views.tasks = tasksView;
  /* ---------- Notifications (@Notifications) ----------
     What others did that concerns the member, as the ledger holds it: tasks that name them, messages, mentions, replies to
     their posts, new followers. Opening the page marks them seen (a View User of @Notifications); the bell counts the rest. */
  /* ---------- the number beside each entry of the left menu (menucount.js; Shervin, 9 December) ----------
     The server says what each entry counts, by the handle its app was born with; the page asks for the entries it drew, at
     most every twenty seconds, and draws each number at the entry's right edge (on the icon's corner when the menu is
     folded; in a phone's bar only what is new). Every number is the same gray, and zero shows as 0 (Shervin, 10 December,
     12:25 pm), except on an icon's corner (the folded menu, a phone's bar), where a 0 would only crowd the icon. A number
     that could not be read shows nothing. A large number is shortened, whole where the pointer rests.
     Messages: the messages others sent since the member last wrote in that chat, less those they have looked at in this browser. */
  let menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }, menuNumsAt = 0, menuNumsWho = 0;
  const chatSeen = () => { try { return JSON.parse(localStorage.getItem('mench.chatseen') || '{}') || {}; } catch (e) { return {}; } };
  function chatLooked(key, msgs) {                           // a chat opened: what it showed is looked at, in this browser
    const top = Math.max(0, ...(msgs || []).map(m => Number(m.id) || 0)); if (!key || !top) return;
    const s = chatSeen(); if ((Number(s[key]) || 0) >= top) return; s[key] = top;
    try { const keys = Object.keys(s); if (keys.length > 400) delete s[keys[0]]; localStorage.setItem('mench.chatseen', JSON.stringify(s)); } catch (e) { /* kept for this page alone */ }
    menuPaint();
  }
  const shortNum = v => v >= 1e6 ? (Math.round(v / 1e5) / 10 + 'M').replace('.0M', 'M') : v >= 1e4 ? Math.round(v / 1e3) + 'K' : v >= 1e3 ? (Math.round(v / 100) / 10 + 'K').replace('.0K', 'K') : String(v);
  function menuPaint() {
    const g = menuNumsGot, seen = chatSeen();
    const val = k => k === 'messages' ? (g.chats ? g.chats.reduce((t, ch) => t + ch.ids.filter(id => Number(id) > (Number(seen[ch.key]) || 0)).length, 0) : null) : g.counts[k];
    document.querySelectorAll('[data-mkey]').forEach(a => {
      const k = a.dataset.mkey, b = a.querySelector('[data-mnum]'); if (!b) return;
      const v = ME ? val(k) : null, isNew = g.kinds[k] === 'new', inBar = !!a.closest('#tabbar');
      b.hidden = !Number.isFinite(v) || (inBar && (!isNew || !v)) || (k === 'notifications' && inBar);      // the bar keeps the bell's own badge
      if (b.hidden) return;
      b.textContent = isNew && v > 99 ? '99+' : k === 'channels' ? Number(v).toFixed(1) : shortNum(v); b.classList.toggle('new', isNew); b.classList.toggle('zero', !v);      // Ratings: an average out of 10, to one decimal
      // where the pointer rests: what the number is, in words (Shervin, 10 December, 4:21 pm), and the whole number
      const said = g.means[k] ? g.means[k] + ': ' + Number(v).toLocaleString() : Number(v).toLocaleString();
      b.title = said; b.setAttribute('aria-label', said);
    });
  }
  async function menuNums(force) {
    if (!ME) return;
    if (menuNumsWho !== ME.id) { menuNumsGot = { counts: {}, kinds: {}, means: {}, chats: null }; menuNumsWho = ME.id; }
    if (!force && Date.now() - menuNumsAt < 20000) return;
    menuNumsAt = Date.now();
    const keys = [...new Set([...document.querySelectorAll('[data-mkey]')].map(a => a.dataset.mkey).filter(k => k && k !== 'notifications'))];
    if (!keys.length) return;
    const who = ME.id, r = await ask('/api/menucounts?for=' + keys.map(encodeURIComponent).join(',') + '&day=' + pfToday()).catch(() => null);
    if (!r || !r.counts || !ME || ME.id !== who) return;
    Object.assign(menuNumsGot.counts, r.counts); Object.assign(menuNumsGot.kinds, r.kinds || {}); Object.assign(menuNumsGot.means, r.means || {}); if (r.chats) menuNumsGot.chats = r.chats;
    menuPaint();
  }
  setInterval(() => { if (document.visibilityState === 'visible') menuNums(); }, 60000);
  let bellAt = 0;
  async function bell(force) {
    if (!ME) return;
    if (!force && Date.now() - bellAt < 4000) return;
    bellAt = Date.now();
    const r = await ask('/api/notifications/count').catch(() => null), n = r && r.unread ? r.unread : 0;
    document.querySelectorAll('[data-nbadge]').forEach(b => { b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); });
    if (r) menuNumsGot.counts.notifications = n; menuNumsGot.kinds.notifications = 'new'; menuPaint();      // none unread: 0
    document.querySelectorAll('a[href="' + urlOf('notifications') + '"]').forEach(a => a.setAttribute('aria-label', W('Notifications') + (n ? ', ' + n + ' new' : '')));
  }
  /* ---------- Calendar (@calendar) ----------
     A month of every date that bears on the member: the dates on the links of their posts and of the posts that name them
     (a task's due date, when it may start, a date a form asked for), and the days they wrote posts. A day opens its list. */
  const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  views.calendar = async () => {
    if (!ME) return signInFirst();
    document.title = W('calendar') + ' | ' + SITE.name;
    const sp = new URLSearchParams(location.search), today = ymd(new Date());
    const m = /^(\d{4})-(\d{2})$/.exec(sp.get('m') || '') || /^(\d{4})-(\d{2})/.exec(today), year = Number(m[1]), month = Number(m[2]) - 1;
    const first = new Date(year, month, 1), start = new Date(year, month, 1 - first.getDay()), end = new Date(start); end.setDate(start.getDate() + 41);
    const r = await get('/api/calendar?from=' + ymd(start) + '&to=' + ymd(end));
    if (!r || !r.items) return appHead('calendar') + empty(Tx('SayTheCalendarCouldNotBeRead', "The calendar could not be read"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const byDay = new Map(), put = (d, x) => { if (!byDay.has(d)) byDay.set(d, { dates: [], posted: [] }); byDay.get(d)[x.kind === 'date' ? 'dates' : 'posted'].push(x); };
    for (const x of r.items) put(x.kind === 'date' ? x.date : ymd(new Date(x.at)), x);
    for (const v of byDay.values()) v.dates.sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const pick = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('d') || '') ? sp.get('d') : (today.slice(0, 7) === year + '-' + pad(month + 1) ? today : ymd(first));
    const monthHref = (y, mo) => { const d = new Date(y, mo, 1); return urlOf('calendar') + '?m=' + d.getFullYear() + '-' + pad(d.getMonth() + 1); };
    const label = new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const hrefOf = p => p.task ? urlOf('tasks') + '?task=' + encodeURIComponent(p.hashtag) : '/' + p.hashtag;
    const named = p => p.closed ? '#' + esc(p.hashtag) : esc(p.title || '#' + p.hashtag);
    const chip = x => '<a class="cchip' + (x.post.task ? ' task' : '') + '" href="' + esc(hrefOf(x.post)) + '" title="' + esc(x.field.name + ': ' + (x.post.title || '#' + x.post.hashtag)) + '">' + (x.time ? '<b>' + esc(x.time) + '</b>' : '') + named(x.post) + '</a>';
    const days = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = ymd(d), v = byDay.get(key) || { dates: [], posted: [] }, out = d.getMonth() !== month;
      days.push('<div class="cday' + (out ? ' out' : '') + (key === today ? ' today' : '') + (key === pick ? ' on' : '') + '" role="gridcell">'
        + '<a class="cnum" href="' + esc(urlOf('calendar') + '?m=' + year + '-' + pad(month + 1) + '&d=' + key) + '" aria-label="' + esc(d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + (v.dates.length ? ', ' + v.dates.length + ' dated' : '') + '">' + d.getDate() + '</a>'
        + v.dates.slice(0, 3).map(chip).join('') + (v.dates.length > 3 ? '<span class="cmore">' + (v.dates.length - 3) + ' more</span>' : '')
        + (v.posted.length ? '<span class="cposted" title="' + v.posted.length + ' posts written">' + v.posted.length + ' written</span>' : '') + '</div>');
    }
    const heads = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return '<div class="chead" role="columnheader">' + esc(d.toLocaleDateString(undefined, { weekday: 'short' })) + '</div>'; }).join('');
    const sel = byDay.get(pick) || { dates: [], posted: [] }, pickDate = new Date(pick + 'T12:00:00');
    const agenda = '<section class="cagenda" aria-live="polite"><h2>' + esc(pickDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</h2>'
      + (sel.dates.length || sel.posted.length ? '<ul>' + sel.dates.map(x => '<li><span class="ctime">' + esc(x.time || Tx('SayAllDay', "All day")) + '</span><a href="' + esc(hrefOf(x.post)) + '">' + (x.post.task ? icon('list-check') : icon('hashtag')) + '<span><b>' + named(x.post) + '</b><small>' + esc(x.field.name) + '</small></span></a></li>').join('')
          + sel.posted.map(x => '<li class="wrote"><span class="ctime">' + esc(new Date(x.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })) + '</span><a href="/' + esc(x.post.hashtag) + '">' + icon('feather') + '<span><b>' + named(x.post) + '</b><small>' + Hx('SayYouWroteIt', "You wrote it") + '</small></span></a></li>').join('') + '</ul>'
        : '<p class="dim">' + Hx('SayNothingOnThisDay7r0e', "Nothing on this day.") + '</p>') + '</section>';
    return appHead('calendar', '<span class="cnav"><a class="btn line small" href="' + esc(monthHref(year, month - 1)) + '" aria-label="The month before">' + icon('chevron-left') + '</a><a class="btn line small" href="' + esc(urlOf('calendar')) + '">Today</a><a class="btn line small" href="' + esc(monthHref(year, month + 1)) + '" aria-label="The month after">' + icon('chevron-right') + '</a></span>')
      + '<div class="cal"><div class="cmonth"><h2 class="ctitle">' + esc(label) + '</h2><div class="cgrid" role="grid" aria-label="' + esc(label) + '">' + heads + days.join('') + '</div></div>' + agenda + '</div>';
  };
  /* ---------- Listings, People, Reservations and Channels (Shervin, 9 December, 9:35 and 10:28 pm) ----------
     What a member's PMS connections brought in, opened for them by the server (portfolio.js). Listings come whole and
     are filtered here, so a filter answers at once and a mass change takes exactly what it shows; people and bookings
     are many, so the server filters them and sends a page at a time. While the server is still opening them the first
     time, the page says how far it has come and asks again. */
  const pf = {
    l: { data: null, q: '', tag: '', type: 'main', genie: '', src: '', active: '', listed: '' },
    p: { q: '', kind: '', rows: [], total: 0, more: false, kinds: [], skip: 0, seq: 0 },
    r: { view: 'list', q: '', f: {}, sort: '', from: '', days: 30, rows: [], skip: 0, seq: 0 }
  };
  const PF_KIND = { Guests: 'user', TeamUsers: 'id-badge', HomeOwners: 'house-user', Vendors: 'screwdriver-wrench', PhoneBook: 'address-book' };
  const pfMoney = (v, cur) => { if (v === null || v === undefined || v === '') return ''; const x = Number(v); try { return cur ? new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(x) >= 1000 || Number.isInteger(x) ? 0 : 2 }).format(x) : n(Math.round(x * 100) / 100); } catch (e) { return n(Math.round(x * 100) / 100) + ' ' + cur; } };
  const pfDay = (d, year) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? d : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year || t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const pfToday = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const pfShift = (d, days) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + days); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  // a rating as the booking site gives it: out of 10 on Booking.com, in stars elsewhere (they are kept from 1 to 10)
  const pfRate = (site, v) => v === null || v === undefined ? '' : /booking/i.test(site) ? (Math.round(v * 10) / 10).toFixed(1) + '/10' : (Math.round(v / 2 * 100) / 100).toFixed(2) + ' ★';
  const pfX = () => '<button type="button" class="pfx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
  // a picture a booking site or a PMS no longer serves: its place stays, empty
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && (t.classList.contains('pfpic') || t.classList.contains('pfface'))) { t.removeAttribute('src'); t.classList.add('none'); } }, true);
  const pfPic = (src, cls) => src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="' + cls + ' none" aria-hidden="true">' + icon('house') + '</span>';
  // the first time a member's connections are opened, the server reads them in parts: the page says how far it is, and asks again
  function pfLoading(handle, view, r) {
    const p = Object.values(r.progress || {}).find(x => x.total) || null;
    setTimeout(() => { if (route()[0] === view) render(); }, 1200);
    return appHead(handle) + '<div class="empty pfload" role="status"><b>' + Hx('SayOpeningWhatYourConnectionsBroughtIn', "Opening what your connections brought in") + '</b>'
      + (p ? Hx('SayOfRead4q6z', "{} of {} read", n(p.done), n(p.total)) + '<span class="pfbar" aria-hidden="true"><i style="width:' + Math.round(p.done / Math.max(1, p.total) * 100) + '%"></i></span>' : Hx('SayThisTakesAMomentTheFirstTime6zyo', "This takes a moment the first time.")) + '</div>';
  }
  const pfNone = handle => appHead(handle) + '<div class="empty"><b>' + Hx('SayNothingBroughtInYet', "Nothing brought in yet") + '</b>' + Hx('SayConnectYourPMSInAndBringItsListingsGuestsAnd01op', "Connect your PMS in {} and bring its listings, guests and bookings in.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') + '</div>';

  /* Listings */
  views.listings = async () => {
    document.title = W('Listings') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listings');
    if (r && r.loading) return pfLoading('Listings', 'listings', r);
    if (!r || r.none || !r.listings.length) return pfNone('Listings');
    pf.l.data = r;
    ready = () => { pfListDraw(); const i = $('pflq'); if (i) i.value = pf.l.q; };
    return appHead('Listings', '<span class="pfsum" id="pflsum"></span>') + '<div class="pf"><div class="pfbarq">' + '<div class="tfind pffind">' + icon('search') + '<input type="search" id="pflq" class="field" placeholder="' + Hx('SaySearchByNameCityOrTag1u1v', "Search by name, city or tag") + '" aria-label="' + Hx('SaySearchTheListings', "Search the listings") + '" autocomplete="off"></div>'
      + '<div id="pflchips"></div></div><div id="pflist"></div></div>';
  };
  const pfListHas = (x, tag) => x.tags.some(t => t.toLowerCase() === tag);
  function pfListFit(x) {
    const s = pf.l;
    if (s.type === 'main' && x.type === 'sub') return false;
    if (s.type !== 'main' && s.type && x.type !== s.type) return false;
    if (s.genie === 'on' && !x.genie) return false;
    if (s.genie === 'off' && x.genie) return false;
    if (s.src && !x.src.includes(s.src)) return false;
    // active in its PMS, and listed on its channels: the two switches a PMS keeps on a listing (Shervin, 9 December, 11:49 pm). One the PMS did not say counts as off
    if (s.active && (x.active === true) !== (s.active === 'on')) return false;
    if (s.listed && (x.listed === true) !== (s.listed === 'on')) return false;
    if (s.tag && !pfListHas(x, s.tag)) return false;
    const q = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (q.length) { const hay = [x.t, x.full, x.where, x.ptype, x.parent && x.parent.t, ...x.tags, ...x.ch].join(' ').toLowerCase(); if (!q.every(w => hay.includes(w))) return false; }
    return true;
  }
  /* One line of filters (Shervin, 11 December, 12:36 pm): each is its name with a menu that drops down from it, one choice
     at a time, and it shows what it is set to. Where they do not all fit the line is moved left and right. A filter that
     narrows anything stands out. `options`: [value, words, how many]; `base`: the value that narrows nothing. */
  const pfPill = (attr, name, options, now, base = '') => '<label class="fpill' + (now !== base ? ' on' : '') + '"><span>' + name + '</span><select ' + attr + ' aria-label="' + name + '">'
    + options.map(([v, label, count]) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + (count !== undefined ? ' (' + n(count) + ')' : '') + '</option>').join('') + '</select></label>';
  function pfListChips() {
    const s = pf.l, all = s.data.listings, by = f => all.filter(f).length, tags = new Map(), held = s.tag; s.tag = '';
    const fit = all.filter(pfListFit); s.tag = held;
    for (const x of fit) for (const t of x.tags) { const k = t.toLowerCase(), had = tags.get(k); if (had) had.n++; else tags.set(k, { name: t, n: 1 }); }
    if (held && !tags.has(held)) tags.set(held, { name: held, n: 0 });      // the tag chosen stays in its menu when the other filters leave it no listing
    const list = [...tags.entries()].sort((a, b) => b[1].n - a[1].n || a[1].name.localeCompare(b[1].name));
    const srcs = [...new Set(all.flatMap(x => x.src))];
    const set = s.tag || s.genie || s.type !== 'main' || s.src || s.active || s.listed;
    // six filters on the one line, each narrowing what the others left: the tags, Genie, the kind of unit, the source it
    // came from, whether it is active in its PMS, and whether it is listed on its channels (9 December, 11:49 pm)
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + (list.length ? pfPill('data-pflsel="tag"', Hx('SayTags', "Tags"), [['', Hx('SayAll', "All")], ...list.map(([k, t]) => [k, esc(t.name), t.n])], s.tag) : '')
      + pfPill('data-pflsel="genie"', Hx('SayGenieStatus', "Genie status"), [['', Hx('SayOnOrOff', "On or off")], ['on', Hx('SayOn', "On"), by(x => !!x.genie)], ['off', Hx('SayOff', "Off"), by(x => !x.genie)]], s.genie)
      + pfPill('data-pflsel="type"', Hx('SayTypeOfUnit', "Type of unit"), [['main', Hx('SaySingleAndMultiUnit8o3x', "Single and multi-unit"), by(x => x.type !== 'sub')], ['single', Hx('SaySingleUnits', "Single units"), by(x => x.type === 'single')],
        ['multi', Hx('SayMultiUnits0rbm', "Multi-units"), by(x => x.type === 'multi')], ['sub', Hx('SayUnitsOfMultiUnits8q1h', "Units of multi-units"), by(x => x.type === 'sub')]], s.type, 'main')
      + (srcs.length ? pfPill('data-pflsel="src"', Hx('SaySource', "Source"), [['', Hx('SayAllSources', "All sources")], ...srcs.map(c => [c, esc(c), by(x => x.src.includes(c))])], s.src) : '')
      + pfPill('data-pflsel="active"', Hx('SayActiveInThePMS5w2k', "Active in the PMS"), [['', Hx('SayActiveOrNot', "Active or not")], ['on', Hx('SayActive', "Active"), by(x => x.active === true)], ['off', Hx('SayNotActive', "Not active"), by(x => x.active !== true)]], s.active)
      + pfPill('data-pflsel="listed"', Hx('SayListedOnChannels', "Listed on channels"), [['', Hx('SayListedOrNot', "Listed or not")], ['on', Hx('SayListed', "Listed"), by(x => x.listed === true)], ['off', Hx('SayNotListed', "Not listed"), by(x => x.listed !== true)]], s.listed)
      + (set ? '<button type="button" class="pfchip clear" data-pflclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  function pfListRow(x) {
    const g = x.genie, via = g && g.via, meta = [x.where, [x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : '', x.guests !== null ? Tx('SayGuests4wwl', "{} guests", x.guests) : ''].filter(Boolean).join(' · '), x.price !== null ? Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur)) : ''].filter(Boolean);
    const kind = x.type === 'multi' ? '<span class="pfkind">' + icon('building') + Hx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) + '</span>' : x.type === 'sub' && x.parent ? '<span class="pfkind">' + icon('door-open') + Hx('SayUnitOf2cb5', "Unit of {}", esc(x.parent.t)) + '</span>' : '';
    const pms = (x.active === false ? '<span class="pfdot off">' + Hx('SayInactiveInThePMS6syx', "Inactive in the PMS") + '</span>' : '') + (x.listed === false ? '<span class="pfdot off">' + Hx('SayUnlisted', "Unlisted") + '</span>' : '');
    const say = g ? (via ? Tx('SayGenieIsOnThroughItsMultiUnit5u7w', "Genie is on through its multi-unit") : Tx('SayGenieIsOn22zq', "Genie is on{}", g.by ? Tx('SayTurnedOnBy79af', ", turned on by @{}", g.by.handle) : '')) : Tx('SayGenieIsOff', "Genie is off");
    return '<li class="pfl' + (g ? ' on' : '') + '" data-pfone="' + esc(x.h) + '">' + pfPic(x.pic, 'pfpic')
      + '<div class="pfm"><a class="pft" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a>' + (x.full ? '<small class="pffull">' + esc(x.full) + '</small>' : '')
      + '<p class="pfmeta">' + meta.map(m => '<span>' + esc(m) + '</span>').join('') + kind + pms + '</p>'
      + (x.tags.length || x.ch.length ? '<p class="pftags">' + x.ch.map(c => '<span class="pfch">' + esc(c) + '</span>').join('') + x.tags.map(t => '<button type="button" class="pftag" data-pfltag="' + esc(t.toLowerCase()) + '" aria-pressed="' + (pf.l.tag === t.toLowerCase()) + '">' + esc(t) + '</button>').join('') + '</p>' : '') + '</div>'
      + '<button type="button" class="pfsw" role="switch" aria-checked="' + !!g + '" data-pfgenie="' + esc(x.h) + '"' + (via ? ' disabled' : '') + ' title="' + esc(say) + '" aria-label="' + esc(Tx('SayGenieFor2pwj', "Genie for {}", x.t || x.h) + ': ' + say) + '"><i></i><span>' + Hx('SayGenie', "Genie") + '</span></button></li>';
  }
  function pfListDraw() {
    const s = pf.l; if (!s.data || !$('pflist')) return;
    const shown = s.data.listings.filter(pfListFit), on = shown.filter(x => x.genie && !x.genie.via).length, off = shown.filter(x => !x.genie).length;
    // the line of filters is drawn again where it stood: as far along as it was moved, and with the menu just used still held
    const line = $('pflchips').querySelector('.fline'), left = line ? line.scrollLeft : 0, held = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pflsel : '';
    $('pflchips').innerHTML = pfListChips();
    const now = $('pflchips').querySelector('.fline'); if (now) now.scrollLeft = left;
    if (held) { const again = $('pflchips').querySelector('[data-pflsel="' + held + '"]'); if (again) again.focus({ preventScroll: true }); }
    const all = s.data.listings, live = all.filter(x => x.genie).length;
    if ($('pflsum')) $('pflsum').innerHTML = Hx('SayGenieOnOf9per', "Genie on {} of {}", '<b>' + n(live) + '</b>', n(all.length));
    $('pflist').innerHTML = '<div class="pfbulk"><span>' + Hx('SayListingsShown9mv1', "{} listings shown", '<b>' + n(shown.length) + '</b>') + (shown.length ? ' · ' + Hx('SayGenieOnFor51zq', "Genie on for {}", n(shown.length - off)) : '') + '</span>'
      + (shown.length ? '<button type="button" class="btn small" data-pfbulk="on"' + (off ? '' : ' disabled') + '>' + icon('wand-magic-sparkles') + '<span>' + Hx('SayTurnGenieOnFor48ly', "Turn Genie on for {}", n(off)) + '</span></button>'
        + '<button type="button" class="btn small line" data-pfbulk="off"' + (on ? '' : ' disabled') + '><span>' + Hx('SayTurnGenieOffFor60v7', "Turn Genie off for {}", n(on)) + '</span></button>' : '') + '</div>'
      + (shown.length ? '<ul class="pfls">' + shown.map(pfListRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No listing fits these filters") + '</b></div>');
  }
  async function pfGenie(handles, on, busy) {
    if (!handles.length) return;
    if (!on && !(await sure(handles.length === 1 ? Tx('SayTurnGenieOffForThisListing3x4j', "Turn Genie off for this listing?") : Tx('SayTurnGenieOffForListings8o67', "Turn Genie off for {} listings?", n(handles.length)), Tx('SayTurnOff', "Turn off"), Tx('SayGenieStopsWorkingOnUntilItIsTurnedOnAgain6ath', "Genie stops working on {} until it is turned on again.", handles.length === 1 ? Tx('SayIt0208', "it") : Tx('SayThem5n8j', "them"))))) return;
    if (on && handles.length > 1 && !(await sure(Tx('SayTurnGenieOnForListings40vn', "Turn Genie on for {} listings?", n(handles.length)), Tx('SayTurnOn', "Turn on")))) return;
    if (busy) busy.disabled = true;
    const r = await post('/api/listings/genie', { on, listings: handles, confirmed: !on }).catch(() => null);
    if (!r || !r.ok) { if (busy) busy.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayGenieIsOnFor3oby', "Genie is on for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 listing") : Tx('SayListings8f6b', "{} listings", n(r.changed))) : Tx('SayGenieIsOffFor7hhn', "Genie is off for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 listing") : Tx('SayListings8f6b', "{} listings", n(r.changed))));
    const again = await ask('/api/listings');
    if (again && again.listings) { pf.l.data = again; pfListDraw(); }
  }
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.pflsel; if (!k || !pf.l.data) return; pf.l[k] = e.target.value; pfListDraw(); });
  document.addEventListener('input', e => {
    if (e.target.id === 'pflq') { pf.l.q = e.target.value; clearTimeout(pf.l.timer); pf.l.timer = setTimeout(pfListDraw, 120); }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pfltag],[data-pflclear],[data-pfgenie],[data-pfbulk]');
    if (!t || !pf.l.data) return;
    const s = pf.l, d = t.dataset;
    if (d.pfltag !== undefined) s.tag = s.tag === d.pfltag ? '' : d.pfltag;      // a tag on a listing's row sets the Tags filter to it; pressed again, it is let go
    else if (d.pflclear !== undefined) Object.assign(s, { tag: '', type: 'main', genie: '', src: '', active: '', listed: '' });
    else if (d.pfgenie !== undefined) { const x = s.data.listings.find(y => y.h === d.pfgenie); if (x) pfGenie([x.h], !x.genie, t); return; }
    else if (d.pfbulk !== undefined) { const on = d.pfbulk === 'on', list = s.data.listings.filter(pfListFit).filter(x => on ? !x.genie : x.genie && !x.genie.via).map(x => x.h); pfGenie(list, on, t); return; }
    pfListDraw();
  });

  /* People */
  const pfKindName = k => W(k) || k;
  views.people = async () => {
    document.title = W('People') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get(pfPeopleUrl(0));
    if (r && r.loading) return pfLoading('People', 'people', r);
    if (!r || r.none) return pfNone('People');
    Object.assign(pf.p, { rows: r.rows, total: r.total, more: r.more, kinds: r.kinds, skip: 0 });
    ready = () => { const i = $('pfpq'); if (i) i.value = pf.p.q; };
    return appHead('People') + '<div class="pf"><div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="pfpq" class="field" placeholder="' + Hx('SaySearchByNameEmailOrPhone2ivn', "Search by name, email or phone") + '" aria-label="' + Hx('SaySearchThePeople', "Search the people") + '" autocomplete="off"></div>'
      + '<div id="pfpchips">' + pfPeopleChips() + '</div></div><div id="pfplist">' + pfPeopleList() + '</div></div>';
  };
  const pfPeopleUrl = skip => '/api/people?q=' + encodeURIComponent(pf.p.q) + '&kind=' + encodeURIComponent(pf.p.kind) + '&skip=' + skip;
  function pfPeopleChips() {
    const s = pf.p, all = s.kinds.reduce((t, k) => t + k.n, 0), chip = (k, label, count) => '<button type="button" class="pfchip" data-pfpkind="' + esc(k) + '" aria-pressed="' + (s.kind === k) + '">' + label + ' <i>' + n(count) + '</i></button>';
    return '<div class="pfchips" role="group" aria-label="' + Hx('SayKindOfPerson', "Kind of person") + '">' + chip('', Hx('SayEveryone', "Everyone"), all) + s.kinds.map(k => chip(k.kind, icon(PF_KIND[k.kind] || 'user') + esc(pfKindName(k.kind)), k.n)).join('') + '</div>';
  }
  const pfFace = (name, pic) => pic ? '<img class="pfface" src="' + esc(pic) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="pfface" aria-hidden="true">' + esc((String(name || '?').trim()[0] || '?').toUpperCase()) + '</span>';
  function pfPeopleList() {
    const s = pf.p;
    if (!s.rows.length) return '<div class="empty"><b>' + (s.q ? Hx('SayNobodyFitsThatSearch', "Nobody fits that search") : Hx('SayNobodyHereYet', "Nobody here yet")) + '</b></div>';
    return '<p class="hint pfcount">' + Hx('SayPeople4zq0', "{} people", n(s.total)) + '</p><ul class="pfps">' + s.rows.map(x => '<li><button type="button" class="pfp" data-pfperson="' + esc(x.h) + '">' + pfFace(x.name, x.pic)
      + '<span class="pfm"><b>' + esc(x.name || Tx('SayNoName', "No name")) + '</b><small>' + esc(x.sub || x.where || '') + '</small></span>'
      + '<span class="pfkind">' + icon(PF_KIND[x.k] || 'user') + esc(pfKindName(x.k)) + '</span>' + (x.n ? '<span class="pfnum" title="' + Hx('SayBookings', "Bookings") + '">' + icon('calendar') + n(x.n) + '</span>' : '') + '</button></li>').join('') + '</ul>'
      + (s.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfpmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '');
  }
  async function pfPeopleLoad(more) {
    const s = pf.p, seq = ++s.seq, skip = more ? s.skip + 60 : 0, r = await ask(pfPeopleUrl(skip));
    if (seq !== s.seq || !r || !$('pfplist')) return;
    if (r.loading) { setTimeout(() => { if (seq === s.seq) pfPeopleLoad(more); }, 1200); return; }
    Object.assign(s, { rows: more ? [...s.rows, ...r.rows] : r.rows, total: r.total, more: r.more, kinds: r.kinds, skip });
    $('pfpchips').innerHTML = pfPeopleChips(); $('pfplist').innerHTML = pfPeopleList();
  }
  // one person in a window: what they are, then their bookings, the tasks given to them and the listings they own
  async function pfPersonOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningWhatYourConnectionsHoldOnThisPerson0zfe', "Opening what your connections hold on this person…") + '</p>');
    const r = await ask('/api/people/one?person=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.person) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatPersonCouldNotBeOpened9ztd', "That person could not be opened.")) + '</p>');
    const p = r.person, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>';
    const open = t => !/finish|cancel/i.test(t.state), tasks = r.tasks.slice().sort((a, b) => (open(b) - open(a)) || (open(a) ? String(a.due || '9').localeCompare(String(b.due || '9')) : String(b.due).localeCompare(String(a.due))));
    dialog(p.name || Tx('SayNoName', "No name"), '', pfX() + '<div class="pfwho">' + pfFace(p.name, p.pic) + '<div><span class="pfkind">' + icon(PF_KIND[p.k] || 'user') + esc(pfKindName(p.k)) + '</span><small class="dim">' + esc(p.src.join(', ')) + '</small></div></div>'
      + '<p class="pfbtns">' + pfEditBtn(p.h) + '</p>' + pfFields(r.fields)
      + (p.k === 'Guests' || r.stays.length || !r.staysReady ? sec(Hx('SayBookings', "Bookings"), !r.staysReady ? '<p class="hint">' + Hx('SayTheBookingsAreStillBeingOpenedOpenThisPerson1jsr', "The bookings are still being opened. Open this person again in a moment.") + '</p>' : r.stays.length ? '<ul class="pfrs mini">' + r.stays.map(b => pfResRow(b, true)).join('') + '</ul>' : '<p class="hint">' + Hx('SayNoBookings2tr9', "No bookings.") + '</p>') : '')
      + (tasks.length || p.k === 'TeamUsers' || p.k === 'Vendors' ? sec(Hx('SayTasksGivenToThem', "Tasks given to them"), tasks.length ? '<ul class="pftk">' + tasks.map(t => '<li><a href="' + esc(urlOf('tasks') + '?task=' + encodeURIComponent(t.hashtag)) + '">' + esc(t.title || '#' + t.hashtag) + '</a><small class="dim">' + esc([W(t.state), t.due ? pfDay(t.due.slice(0, 10)) : '', t.workspace].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ul>'
        : '<p class="hint">' + Hx('SayNoTaskNamesThemTasksAPMSKeepsShowHereOnceIts8xzl', "No task names them. Tasks a PMS keeps show here once its tasks are brought in.") + '</p>') : '')
      + (r.owns.length ? sec(Hx('SayListingsTheyOwn', "Listings they own"), '<ul class="pftk">' + r.owns.map(x => '<li><a href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a><small class="dim">' + esc(x.where) + '</small></li>').join('') + '</ul>') : ''));
  }
  const pfFields = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt>' + esc(f.name) + '</dt><dd>' + (f.type === 'url' && /^https:\/\//.test(f.value) ? '<a href="' + esc(f.value) + '" target="_blank" rel="noopener noreferrer">' + esc(f.value.replace(/^https:\/\/(www\.)?/, '').slice(0, 60)) + '</a>' : esc(f.value)) + '</dd>').join('') + '</dl>' : '';
  document.addEventListener('input', e => {
    if (e.target.id === 'pfpq') { pf.p.q = e.target.value; clearTimeout(pf.p.timer); pf.p.timer = setTimeout(() => pfPeopleLoad(false), 220); }
  });
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-pfpkind]'), more = e.target.closest('[data-pfpmore]'), one = e.target.closest('[data-pfperson]');
    if (k) { pf.p.kind = k.dataset.pfpkind; return pfPeopleLoad(false); }
    if (more) { more.disabled = true; return pfPeopleLoad(true); }
    if (one) return pfPersonOpen(one.dataset.pfperson);
  });

  /* Reservations */
  /* Reservations (Shervin, 11 December, 12:39 pm): three lines. The search with the two views; then the filters; then
     what fits, with its order. The filters' line starts with the quick ones (today's check-ins, which the app opens on,
     tomorrow's, today's check-outs, who is staying today, every date), then each filter that was added, as its name and
     what it is set to, then the menu that adds one. Choosing a filter there opens its window: a date is on a day, between
     two, before one or after one, with the usual spans one press away; a status, a channel or a listing is picked from
     its list; nights, guests and the price are exactly, at least, at most or between. A filter is changed by pressing it
     and removed by its ×. The calendar has its own days, so the filters by date are for the list. */
  const PFR_KIND = { in: 'date', out: 'date', stay: 'stay', booked: 'date', status: 'pick', channel: 'pick', listing: 'pick', nights: 'count', guests: 'count', price: 'price' };
  const PFR_DATES = ['in', 'out', 'stay'];
  const pfrNames = () => ({ in: Hx('SayCheckIn5ykm', "Check-in"), out: Hx('SayCheckOut8nax', "Check-out"), stay: Hx('SayStaying', "Staying"), booked: Hx('SayBookedOn', "Booked on"), status: Hx('SayStatus', "Status"), channel: Hx('SayChannel', "Channel"), listing: Hx('SayListing', "Listing"),
    nights: Hx('SayNights', "Nights"), guests: Hx('SayGuests', "Guests"), price: Hx('SayPrice', "Price") });
  const pfrQuick = () => { const t = pfToday(); return [['in-today', Hx('SayTodaysCheckIns5mro', "Today's check-ins"), { in: { mode: 'on', a: t } }], ['in-tomorrow', Hx('SayTomorrowsCheckIns3ovx', "Tomorrow's check-ins"), { in: { mode: 'on', a: pfShift(t, 1) } }],
    ['out-today', Hx('SayTodaysCheckOuts20yu', "Today's check-outs"), { out: { mode: 'on', a: t } }], ['staying', Hx('SayStayingToday', "Staying today"), { stay: { mode: 'on', a: t } }], ['all', Hx('SayAllDates', "All dates"), {}]]; };
  const pfrSame = (x, y) => (!x && !y) || (!!x && !!y && x.mode === y.mode && x.a === y.a && (x.b || '') === (y.b || ''));
  const pfrQuickNow = () => { const hit = pfrQuick().find(q => PFR_DATES.every(k => pfrSame(pf.r.f[k], q[2][k]))); return hit ? hit[0] : ''; };
  const pfrDayWord = d => { const t = pfToday(); return d === t ? Tx('SayToday8syn', "today") : d === pfShift(t, 1) ? Tx('SayTomorrow2gtm', "tomorrow") : d === pfShift(t, -1) ? Tx('SayYesterday3oq2', "yesterday") : pfDay(d); };
  // what a filter is set to, in a few words
  function pfrSays(k, v) {
    const kind = PFR_KIND[k];
    if (kind === 'date' || kind === 'stay') return v.mode === 'between' ? pfDay(v.a) + ' – ' + pfDay(v.b) : v.mode === 'before' ? Tx('SayBefore0goh', "before {}", pfDay(v.a)) : v.mode === 'after' ? Tx('SayAfter5eut', "after {}", pfDay(v.a)) : pfrDayWord(v.a);
    if (k === 'status') return v === 'all' ? Tx('SayEveryStatus', "Every status") : v;
    if (k === 'channel') return v;
    if (k === 'listing') return v.name || v.h;
    const num = x => k === 'price' ? n(Number(x)) : n(Number(x));
    const words = v.mode === 'is' ? num(v.a) : v.mode === 'min' ? Tx('SayOrMore9e0l', "{} or more", num(v.a)) : v.mode === 'max' ? Tx('SayOrLess9199', "{} or less", num(v.a)) : num(v.a) + ' – ' + num(v.b);
    return k === 'price' ? words + ' · ' + (v.per === 'night' ? Tx('SayANight', "A night") : v.per === 'payout' ? Tx('SayThePayout', "The payout") : Tx('SayTheWholeStay', "The whole stay")).toLowerCase() : words;
  }
  const pfResQuery = () => {
    const s = pf.r, f = s.f, cal = s.view === 'calendar', p = f.price || {};
    const dates = v => !v ? '' : v.mode === 'between' ? v.a + '..' + v.b : v.mode === 'before' ? '..' + pfShift(v.a, -1) : v.mode === 'after' ? pfShift(v.a, 1) + '..' : v.a + '..' + v.a;
    const count = v => !v ? '' : v.mode === 'is' ? v.a + '..' + v.a : v.mode === 'min' ? v.a + '..' : v.mode === 'max' ? '..' + v.a : v.a + '..' + v.b;
    return new URLSearchParams(Object.entries({ view: s.view, q: s.q, status: f.status || 'booked', channel: f.channel || '', listing: f.listing ? f.listing.h : '', in: cal ? '' : dates(f.in), out: cal ? '' : dates(f.out), stay: cal ? '' : dates(f.stay),
      booked: dates(f.booked), nights: count(f.nights), guests: count(f.guests), min: p.mode === 'min' || p.mode === 'between' ? p.a : '', max: p.mode === 'max' ? p.a : p.mode === 'between' ? p.b : '', per: p.per || 'total',
      sort: s.sort, from: s.from || pfToday(), days: s.days }).filter(([, v]) => v !== '' && v !== undefined)).toString();
  };
  views.reservations = async () => {
    document.title = W('Reservations') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    // it opens on the list of today's check-ins (Shervin, 10 December); a listing's window that asks for its bookings keeps its own filter
    if (pf.r.keep) pf.r.keep = false;
    else Object.assign(pf.r, { view: 'list', q: '', sort: '', f: { in: { mode: 'on', a: pfToday() } } });
    const r = await get('/api/reservations?' + pfResQuery());
    if (r && r.loading) return pfLoading('Reservations', 'reservations', r);
    if (!r || r.none) return pfNone('Reservations');
    pf.r.last = r; pf.r.rows = r.rows || []; pf.r.skip = 0;
    return appHead('Reservations') + '<div class="pf"><form class="pfbarq pfrf" id="pfrf" autocomplete="off">' + pfResForm(r) + '</form><div id="pfrout">' + pfResOut(r) + '</div></div>';
  };
  function pfResForm(r) {
    const s = pf.r, f = s.f, cal = s.view === 'calendar', names = pfrNames(), quick = cal ? '' : pfrQuickNow();
    const mine = k => !(cal && PFR_DATES.includes(k)), shown = Object.keys(names).filter(k => f[k] !== undefined && mine(k) && !(quick && PFR_DATES.includes(k)));
    const chip = k => '<span class="fpill on fset"><button type="button" data-pfredit="' + k + '" title="' + Hx('SayChangeThisFilter', "Change this filter") + '"><span>' + names[k] + '</span><b>' + esc(pfrSays(k, f[k])) + '</b></button>'
      + '<button type="button" class="fdrop" data-pfrdrop="' + k + '" aria-label="' + Hx('SayRemoveTheFilter2awl', "Remove the filter {}", names[k]) + '" title="' + Hx('SayRemoveTheFilter2awl', "Remove the filter {}", names[k]) + '">' + icon('times') + '</button></span>';
    return '<div class="pfrow"><div class="tfind pffind">' + icon('search') + '<input type="search" name="q" class="field" value="' + esc(s.q) + '" placeholder="' + Hx('SayGuestCodeOrListing3rsi', "Guest, code or listing") + '" aria-label="' + Hx('SaySearchTheBookings', "Search the bookings") + '"></div>'
      + '<div class="pfchips" role="group" aria-label="' + Hx('SayView', "View") + '"><button type="button" class="pfchip" data-pfrview="list" aria-pressed="' + (s.view === 'list') + '">' + icon('list-ul') + Hx('SayList', "List") + '</button>'
      + '<button type="button" class="pfchip" data-pfrview="calendar" aria-pressed="' + (s.view === 'calendar') + '">' + icon('calendar') + Hx('SayCalendar', "Calendar") + '</button></div></div>'
      + (cal ? '' : '<div class="fline" role="group" aria-label="' + Hx('SayDates', "Dates") + '">' + pfrQuick().map(q => '<button type="button" class="pfchip" data-pfrquick="' + q[0] + '" aria-pressed="' + (quick === q[0]) + '">' + q[1] + '</button>').join('') + '</div>')
      + '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + '<label class="fpill fadd">' + icon('filter') + '<select data-pfradd aria-label="' + Hx('SayAddAFilter', "Add a filter") + '"><option value="">' + Hx('SayAddAFilter', "Add a filter") + '</option>' + Object.keys(names).filter(mine).map(k => '<option value="' + k + '">' + names[k] + '</option>').join('') + '</select></label>'
      + shown.map(chip).join('')
      + (shown.length ? '<button type="button" class="pfchip clear" data-pfrclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  // The window of one filter: what it can be set to. Applied, the list is read again; a filter that was set can be removed here too.
  function pfrOpen(k) {
    const s = pf.r, r = s.last || {}, names = pfrNames(), v = s.f[k], kind = PFR_KIND[k], t = pfToday();
    const d = document.createElement('dialog'); d.className = 'dlg fdlg'; d.setAttribute('aria-label', names[k].replace(/<[^>]*>/g, ''));
    const radio = (val, label, on) => '<label class="fopt"><input type="radio" name="mode" value="' + val + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>';
    const month = add => { const x = new Date(t + 'T12:00:00'); x.setDate(1); x.setMonth(x.getMonth() + add); const a = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-01'; x.setMonth(x.getMonth() + 1); x.setDate(0); return [a, a.slice(0, 8) + String(x.getDate()).padStart(2, '0')]; };
    let body = '', quick = [];
    if (kind === 'date' || kind === 'stay') {
      const mode = (v && v.mode) || 'on';
      quick = [[Hx('SayToday', "Today"), 'on', t], [Hx('SayTomorrow', "Tomorrow"), 'on', pfShift(t, 1)], ...(kind === 'stay' ? [] : [[Hx('SayYesterday', "Yesterday"), 'on', pfShift(t, -1)]]), [Hx('SayNext7Days0wbs', "Next 7 days"), 'between', t, pfShift(t, 6)], [Hx('SayNext30Days4dr9', "Next 30 days"), 'between', t, pfShift(t, 29)],
        [Hx('SayThisMonth', "This month"), 'between', ...month(0)], [Hx('SayNextMonth', "Next month"), 'between', ...month(1)], ...(kind === 'stay' ? [] : [[Hx('SayLast7Days3yby', "Last 7 days"), 'between', pfShift(t, -6), t], [Hx('SayLast30Days7cgu', "Last 30 days"), 'between', pfShift(t, -29), t], [Hx('SayLastMonth', "Last month"), 'between', ...month(-1)]])];
      body = '<div class="fquick" role="group" aria-label="' + Hx('SayQuickChoices', "Quick choices") + '">' + quick.map((q, i) => '<button type="button" class="pfchip" data-fq="' + i + '">' + q[0] + '</button>').join('') + '</div>'
        + '<div class="fmodes" role="radiogroup" aria-label="' + Hx('SayHowToNarrowIt', "How to narrow it") + '">' + (kind === 'stay' ? [['on', Hx('SayOnADay', "On a day")], ['between', Hx('SayBetweenTwoDays', "Between two days")]]
          : [['on', Hx('SayOnADate', "On a date")], ['between', Hx('SayBetweenTwoDates', "Between two dates")], ['before', Hx('SayBeforeADate', "Before a date")], ['after', Hx('SayAfterADate', "After a date")]]).map(m => radio(m[0], m[1], mode === m[0])).join('') + '</div>'
        + '<div class="fvals"><label class="pfdate"><span data-fla></span><input class="field" type="date" name="a" value="' + esc((v && v.a) || t) + '" required></label><label class="pfdate" data-fb><span>' + Hx('SayTo', "To") + '</span><input class="field" type="date" name="b" value="' + esc((v && v.b) || '') + '"></label></div>';
    } else if (kind === 'pick') {
      const booked = (r.statuses || []).filter(x => x.booked).reduce((a, x) => a + x.n, 0);
      const opts = k === 'status' ? [['booked', Hx('SayBooked', "Booked"), booked], ['all', Hx('SayEveryStatus', "Every status"), r.of], ...(r.statuses || []).map(x => [x.name, esc(x.name), x.n])]
        : k === 'channel' ? [['', Hx('SayEveryChannel', "Every channel")], ...(r.channels || []).map(x => [x.name, esc(x.name), x.n])]
        : [['', Hx('SayEveryListing', "Every listing")], ...(r.places || []).map(x => [x.h, esc(x.t)])];
      const now = k === 'status' ? (v || 'booked') : k === 'channel' ? (v || '') : (v ? v.h : '');
      body = (k === 'listing' ? '<div class="tfind ffind">' + icon('search') + '<input type="search" class="field" data-ffind placeholder="' + Hx('SaySearchTheListings', "Search the listings") + '" aria-label="' + Hx('SaySearchTheListings', "Search the listings") + '" autocomplete="off"></div>' : '')
        + '<ul class="flist">' + opts.map(o => '<li><button type="button" data-fpick="' + esc(o[0]) + '" aria-pressed="' + (String(o[0]).toLowerCase() === String(now).toLowerCase()) + '"><span>' + o[1] + '</span>' + (o[2] !== undefined ? '<i>' + n(o[2]) + '</i>' : '') + '</button></li>').join('') + '</ul>';
    } else {
      const mode = (v && v.mode) || (kind === 'price' ? 'min' : 'min'), per = (v && v.per) || 'total', opt = (val, label) => '<option value="' + val + '"' + (per === val ? ' selected' : '') + '>' + label + '</option>';
      body = (kind === 'price' ? '<label class="pfdate fper"><span>' + Hx('SayPriceOf', "Price of") + '</span><select class="field" name="per">' + opt('total', Hx('SayTheWholeStay', "The whole stay")) + opt('night', Hx('SayANight', "A night")) + opt('payout', Hx('SayThePayout', "The payout")) + '</select></label>' : '')
        + '<div class="fmodes" role="radiogroup" aria-label="' + Hx('SayHowToNarrowIt', "How to narrow it") + '">' + [...(kind === 'price' ? [] : [['is', Hx('SayExactly', "Exactly")]]), ['min', Hx('SayAtLeast', "At least")], ['max', Hx('SayAtMost', "At most")], ['between', Hx('SayBetween', "Between")]].map(m => radio(m[0], m[1], mode === m[0])).join('') + '</div>'
        + '<div class="fvals"><label class="pfdate"><span data-fla></span><input class="field" type="number" min="0" step="' + (kind === 'price' ? 'any' : '1') + '" name="a" value="' + esc((v && v.a) || '') + '" inputmode="decimal" required></label><label class="pfdate" data-fb><span>' + Hx('SayAnd', "And") + '</span><input class="field" type="number" min="0" step="' + (kind === 'price' ? 'any' : '1') + '" name="b" value="' + esc((v && v.b) || '') + '" inputmode="decimal"></label></div>';
    }
    d.innerHTML = '<form method="dialog" class="sortform fform"><div class="dhead"><b>' + names[k] + '</b><button type="button" class="tdots" data-fclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="fbody">' + body + '<p class="err" data-msg role="status"></p></div>'
      + '<div class="dfoot">' + (v !== undefined ? '<button type="button" class="btn line" data-fremove>' + Hx('SayRemoveThisFilter', "Remove this filter") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-fclose>' + Hx('SayCancel', "Cancel") + '</button>' + (kind === 'pick' ? '' : ' <button type="submit" class="btn">' + Hx('SayApply', "Apply") + '</button>') + '</span></div></form>';
    document.body.appendChild(d);
    const form = d.querySelector('form'), done = () => { d.close(); pfResRedraw(); };
    // the second box is for "between" alone, and the first says what it stands for
    const fit = () => { if (kind === 'pick') return; const m = form.mode.value, b = d.querySelector('[data-fb]'); b.hidden = m !== 'between'; form.b.required = m === 'between';
      d.querySelector('[data-fla]').innerHTML = m === 'between' ? Hx('SayFrom', "From") : kind === 'date' || kind === 'stay' ? Hx('SayDate', "Date") : kind === 'price' ? Hx('SayAmount', "Amount") : Hx('SayNumber', "Number"); };
    fit(); d.showModal();
    d.addEventListener('change', e => { if (e.target.name === 'mode') fit(); });
    d.addEventListener('input', e => { if (!e.target.matches('[data-ffind]')) return; const want = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean); d.querySelectorAll('.flist li').forEach(li => { li.hidden = !want.every(w => li.textContent.toLowerCase().includes(w)); }); });
    d.addEventListener('click', e => {
      if (e.target.closest('[data-fclose]')) return d.close();
      if (e.target.closest('[data-fremove]')) { delete s.f[k]; return done(); }
      const q = e.target.closest('[data-fq]'), pick = e.target.closest('[data-fpick]');
      if (q) { const x = quick[Number(q.dataset.fq)]; s.f[k] = { mode: x[1], a: x[2], ...(x[3] ? { b: x[3] } : {}) }; return done(); }      // a usual span is applied with the one press
      if (pick) { const val = pick.dataset.fpick;
        if (k === 'status') { if (val === 'booked') delete s.f.status; else s.f.status = val; }
        else if (k === 'channel') { if (val) s.f.channel = val; else delete s.f.channel; }
        else if (val) s.f.listing = { h: val, name: pick.querySelector('span').textContent }; else delete s.f.listing;
        return done(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault(); if (kind === 'pick') return;
      const m = form.mode.value, say = w => { d.querySelector('[data-msg]').textContent = w; }; let a = form.a.value, b = m === 'between' ? form.b.value : '';
      if (!a || (m === 'between' && !b)) return say(m === 'between' ? Tx('SayFillInBothEnds', "Fill in both ends") : Tx('SayFillItIn', "Fill it in"));
      if (m === 'between' && (kind === 'date' || kind === 'stay' ? a > b : Number(a) > Number(b))) [a, b] = [b, a];      // the two ends in either order
      s.f[k] = { mode: m, a, ...(m === 'between' ? { b } : {}), ...(kind === 'price' ? { per: form.per.value } : {}) };
      done();
    });
    d.addEventListener('close', () => d.remove());
  }
  function pfResSums(r) {
    const parts = Object.entries(r.sums || {}).map(([cur, x]) => Hx('SayBookingsNightsPayout1xj6', "{}: {} bookings, {} nights, {} (payout {})", esc(cur || '–'), n(x.n), n(x.nights), pfMoney(x.total, cur), pfMoney(x.payout, cur)));
    return '<p class="pfrsum">' + Hx('SayBookings1nhn', "{} bookings", '<b>' + n(r.total) + '</b>') + (parts.length > 1 ? '<span class="pfcur">' + parts.join('</span><span class="pfcur">') + '</span>' : parts.length ? ' · ' + parts[0] : '') + ' <span class="dim">· ' + Hx('SayGenieOnListings11d4', "Genie on {} listings", n(r.activated)) + '</span></p>';
  }
  function pfResRow(b, mini) {
    return '<li><button type="button" class="pfr" data-pfbook="' + esc(b.h) + '"><span class="pfrd"><b>' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) + '</b><small>' + (b.nights !== null ? Hx('SayNights2p49', "{} nights", n(b.nights)) : '') + (b.guests ? ' · ' + Hx('SayGuests4wwl', "{} guests", n(b.guests)) : '') + '</small></span>'
      + '<span class="pfm"><b>' + esc(b.guest || b.code || '') + '</b><small>' + esc(b.listing ? b.listing.t + (b.listing.parent ? ' · ' + b.listing.parent : '') : '') + '</small></span>'
      + (mini ? '' : '<span class="pfrc">' + (b.ch ? '<span class="pfch">' + esc(b.ch) + '</span>' : '') + '<small>' + esc(b.code) + '</small></span>')
      + '<span class="pfst' + (/cancel|declin|expir|inquir|clos/i.test(b.status) ? ' off' : '') + '">' + esc(b.status) + '</span>'
      + '<span class="pfrt"><b>' + esc(pfMoney(b.total, b.cur)) + '</b>' + (b.night !== null ? '<small>' + Hx('SayANight0z88', "{} a night", pfMoney(b.night, b.cur)) + '</small>' : '') + '</span></button></li>';
  }
  function pfResOut(r) {
    if (!r.activated) return '<div class="empty"><b>' + Hx('SayGenieIsOnForNoListingYet', "Genie is on for no listing yet") + '</b>' + Hx('SayTurnItOnInAndTheirBookingsShowHere30hj', "Turn it on in {} and their bookings show here.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</div>';
    if (r.view === 'calendar') return pfResSums(r) + pfCal(r);
    const s = pf.r, opt = (v, label) => '<option value="' + v + '"' + (s.sort === v ? ' selected' : '') + '>' + label + '</option>';
    const order = '<select class="field" data-pfrsort aria-label="' + Hx('SayOrder', "Order") + '">' + opt('', Hx('SayComingUpFirst', "Coming up first")) + opt('in', Hx('SayByCheckIn4xbe', "By check-in")) + opt('booked', Hx('SayNewestBookedFirst', "Newest booked first")) + opt('price', Hx('SayHighestPriceFirst', "Highest price first")) + '</select>';
    return '<div class="pfrhead">' + pfResSums(r) + order + '</div>' + (pf.r.rows.length ? '<ul class="pfrs">' + pf.r.rows.map(b => pfResRow(b)).join('') + '</ul>' + (r.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfrmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
      : '<div class="empty"><b>' + Hx('SayNoBookingFitsTheseFilters', "No booking fits these filters") + '</b></div>');
  }
  // the calendar: a row for each listing, a column for each day, each booking a bar from its check-in to its check-out
  function pfCal(r) {
    const days = r.days, from = r.from, today = pfToday(), cols = [];
    for (let i = 0; i < days; i++) cols.push(pfShift(from, i));
    const at = d => { const i = Math.round((Date.parse(d + 'T12:00:00') - Date.parse(from + 'T12:00:00')) / 86400000); return i; };
    const head = cols.map(d => { const t = new Date(d + 'T12:00:00'), w = t.getDay(); return '<span class="pfcd' + (d === today ? ' now' : '') + (w === 0 || w === 6 ? ' we' : '') + '"><small>' + esc(t.toLocaleDateString(undefined, { weekday: 'narrow' })) + '</small>' + t.getDate() + '</span>'; }).join('');
    // a multi-unit and its units are one group: the multi-unit is the head, its units stand under it, and a group opens and closes
    const heads = new Map(r.lanes.filter(l => l.multi).map(l => [l.h, []])), shut = pf.r.shut || (pf.r.shut = new Set());
    for (const l of r.lanes) if (l.ph && heads.has(l.ph)) heads.get(l.ph).push(l);
    const off = b => /cancel|declin|expir|inquir|clos/i.test(b.status);
    // on the head's row, each day says how many of its units are booked that night
    const taken = units => '<div class="pfocc" aria-hidden="true">' + cols.map(d => { const n = units.filter(u => u.bars.some(b => !off(b) && b.in <= d && b.out > d)).length; return '<span' + (n ? (n === units.length ? ' class="full"' : '') : ' class="none"') + '>' + (n || '') + '</span>'; }).join('') + '</div>';
    const lane = l => { const units = heads.get(l.h), closed = units && shut.has(l.h), kid = !units && l.ph && heads.has(l.ph);
      return '<div class="pfcl' + (units ? ' head' : kid ? ' kid' : '') + '"><div class="pfcn">' + (units ? '<button type="button" class="pfctog" data-pfrfold="' + esc(l.h) + '" aria-expanded="' + (closed ? 'false' : 'true') + '" aria-label="' + esc(closed ? Tx('SayShowTheUnitsOf1tm5', "Show the units of {}", l.t) : Tx('SayHideTheUnitsOf0typ', "Hide the units of {}", l.t)) + '">' + icon(closed ? 'chevron-right' : 'chevron-down') + '</button>' : '')
      + '<button type="button" class="pfcname" data-pfone="' + esc(l.h) + '" title="' + esc(l.t + (l.parent ? ' · ' + l.parent : '')) + '"><b>' + esc(l.t || '@' + l.h) + '</b>' + (units ? '<small>' + Hx('SayUnits0xo1', "{} units", units.length) + '</small>' : l.parent && !kid ? '<small>' + esc(l.parent) + '</small>' : '') + '</button></div><div class="pfcb">' + (units ? taken(units) : '')
      + l.bars.map(b => { const a = Math.max(0, at(b.in)) + (at(b.in) >= 0 ? .5 : 0), z = Math.min(days, at(b.out) + .5), w = Math.max(.6, z - a);
        return '<button type="button" class="pfbar2' + (off(b) ? ' off' : '') + '" data-pfbook="' + esc(b.h) + '" style="left:calc(' + a + ' * var(--pfday));width:calc(' + w + ' * var(--pfday))" title="' + esc(b.guest + ' · ' + pfDay(b.in) + ' → ' + pfDay(b.out) + (b.ch ? ' · ' + b.ch : '') + (b.total !== null ? ' · ' + pfMoney(b.total, b.cur) : '')) + '"><span>' + esc(b.guest || b.code) + '</span></button>'; }).join('') + '</div></div>'; };
    const open = [...heads.keys()].some(h => !shut.has(h)), shown = r.lanes.filter(l => !(l.ph && heads.has(l.ph) && shut.has(l.ph)));
    return '<div class="pfcalnav">' + (heads.size ? '<button type="button" class="btn small line pfcall" data-pfrfoldall="' + (open ? '1' : '0') + '">' + icon(open ? 'chevron-right' : 'chevron-down') + '<span>' + (open ? Hx('SayMinimizeAll', "Minimize all") : Hx('SayExpandAll', "Expand all")) + '</span></button>' : '') + '<button type="button" class="btn small line" data-pfrshift="-1" aria-label="' + Hx('SayEarlier', "Earlier") + '">' + icon('chevron-left') + '</button><b>' + esc(pfDay(from, true)) + ' – ' + esc(pfDay(pfShift(from, days - 1), true)) + '</b>'
      + '<button type="button" class="btn small line" data-pfrshift="1" aria-label="' + Hx('SayLater', "Later") + '">' + icon('chevron-right') + '</button><button type="button" class="btn small line" data-pfrtoday>' + Hx('SayToday', "Today") + '</button>'
      + '<select class="field" data-pfrdays aria-label="' + Hx('SayDaysShown', "Days shown") + '">' + [14, 30, 60].map(d => '<option value="' + d + '"' + (d === days ? ' selected' : '') + '>' + Hx('SayDays8xns', "{} days", d) + '</option>').join('') + '</select></div>'
      + (r.lanes.length ? '<div class="pfcal" style="--pfdays:' + days + '"><div class="pfch2"><span class="pfcn"></span><div class="pfcds">' + head + '</div></div>' + shown.map(lane).join('') + '</div>' : '<div class="empty"><b>' + Hx('SayNoBookingInTheseDays', "No booking in these days") + '</b></div>');
  }
  async function pfResLoad(more) {
    const s = pf.r, seq = ++s.seq, skip = more ? s.skip + 60 : 0, r = await ask('/api/reservations?' + pfResQuery() + '&skip=' + skip);
    if (seq !== s.seq || !r || !$('pfrout')) return;
    if (r.loading) { setTimeout(() => { if (seq === s.seq) pfResLoad(more); }, 1200); return; }
    if (!r.ok) return toast(r.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    s.last = r; s.rows = more ? [...s.rows, ...(r.rows || [])] : (r.rows || []); s.skip = skip;
    $('pfrout').innerHTML = pfResOut(r);
  }
  const pfResRedraw = () => { const f = $('pfrf'); if (f && pf.r.last) f.innerHTML = pfResForm(pf.r.last); pfResLoad(false); };
  // A listing's window: its key details, its units or its multi-unit, and the way on to its user, where everything is
  const pfEditBtn = h => { const e = entryOf('user', 'editUser'); return '<button type="button" class="btn small line" data-pfedit="' + esc(h) + '">' + coverIcon(e.cover, 'pen') + '<span>' + (e.name ? esc(e.name) : Hx('SayEdit', "Edit")) + '</span></button>'; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-pfedit]'); if (!b) return; e.preventDefault(); act('editUser', { k: 'user', user: b.dataset.pfedit }); });
  // the AI connection window: share the connection with a workspace, or stop. Stopping is asked once more first.
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aishare-ws]'); if (!b || b.disabled) return;
    e.preventDefault();
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (!on && !(await sure(Tx('SayStopSharingThisKeyWith9684', "Stop sharing this key with {}?", b.innerText.trim()), Tx('SayStopSharing', "Stop sharing"), Tx('SayItsPeopleAreNoLongerAnsweredWithYourKeyWhatI32bz', "Its people are no longer answered with your key. What it paid for so far stays on your AI Usage.")))) return;
    b.disabled = true;
    const r = await post('/api/ai/share', { app: b.dataset.app, workspace: b.dataset.aishareWs, on }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    b.setAttribute('aria-pressed', r.on ? 'true' : 'false');
    toast(r.on ? Tx('SaySharedWith6c4p', "Shared with @{}", r.workspace) : Tx('SayNoLongerSharedWith0zz8', "No longer shared with @{}", r.workspace));
  });
  // AI Usage: the star on an answer picks it as the best its question was given (@BestAnswer); pressed again, it is taken back
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aibest]'); if (!b || b.disabled) return;
    e.preventDefault(); b.disabled = true;
    const r = await post('/api/ai/best', { post: b.dataset.aibest }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    render();
  });
  // AI Usage: the member's own editor, opened on the profile the button names (the AI Harness)
  document.addEventListener('click', e => { const b = e.target.closest('[data-uharness]'); if (!b || !ME) return; e.preventDefault(); act('editUser', { k: 'user', user: ME.handle, own: true, open: b.dataset.uharness }); });
  async function pfListingOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningTheListing0lgk', "Opening the listing…") + '</p>');
    const r = await ask('/api/listings/one?listing=' + encodeURIComponent(h));
    if (r && r.loading) { setTimeout(() => { if ($('dlg') && $('dlg').open) pfListingOpen(h); }, 1500); return; }
    if (!r || !r.ok || !r.listing) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatListingCouldNotBeOpened4pow', "That listing could not be opened.")) + '</p>');
    const pfAgo$ = t => { const a = ago(t); return a === 'now' ? 'just now' : a + ' ago'; };
    const act = (on, name, says) => '<li><span class="pfon' + (on ? ' on' : '') + '">' + icon(on ? 'circle-check' : 'circle-xmark') + '</span><b>' + name + '</b><span>' + says + '</span></li>';
    const x = r.listing, g = x.genie, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>', yn = v => v === true ? Hx('SayYes', "Yes") : v === false ? Hx('SayNo', "No") : '–';
    const rows = [[Hx('SayWhere', "Where"), esc(x.where)], [Hx('SayKind', "Kind"), x.type === 'multi' ? Hx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) : x.type === 'sub' && x.parent ? Hx('SayUnitOf2cb5', "Unit of {}", '<button type="button" class="pflink" data-pfone="' + esc(x.parent.h) + '">' + esc(x.parent.t) + '</button>') : esc(x.ptype)],
      [Hx('SayActiveInThePMS5w2k', "Active in the PMS"), yn(x.active)], [Hx('SayListedOnChannels', "Listed on channels"), yn(x.listed)],
      [Hx('SayGenie', "Genie"), g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its multi-unit") : Hx('SayOn', "On")) : Hx('SayOff', "Off")],
      [Hx('SaySleeps', "Sleeps"), [x.guests !== null ? Tx('SayGuests4wwl', "{} guests", x.guests) : '', x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : ''].filter(Boolean).map(esc).join(' · ')],
      [Hx('SayBasePrice', "Base price"), x.price !== null ? esc(Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur))) : ''], [Hx('SayChannels', "Channels"), esc(x.ch.join(', '))], [Hx('SayTags', "Tags"), esc(x.tags.join(', '))], [Hx('SayBroughtInBy', "Brought in by"), esc(x.src.join(', '))]].filter(k => k[1]);
    dialog(x.t || '@' + x.h, '', pfX() + '<div class="pfwho">' + pfPic(x.pic, 'pfpic') + '<div>' + (x.full ? '<b>' + esc(x.full) + '</b>' : '') + '<small class="dim">@' + esc(x.h) + '</small></div></div>'
      + '<p class="pfbtns"><a class="btn small" href="/@' + esc(x.h) + '">' + icon('arrow-up-right-from-square') + '<span>' + Hx('SayOpenTheListingsUser3ebu', "Open the listing's user") + '</span></a>' + pfEditBtn(x.h)
      + '<button type="button" class="btn small line" data-pfonebook="' + esc(x.h) + '" data-name="' + esc(x.t) + '">' + icon('calendar') + '<span>' + Hx('SayItsBookings', "Its bookings") + '</span></button></p>'
      + '<dl class="pfdl">' + rows.map(k => '<dt>' + k[0] + '</dt><dd>' + k[1] + '</dd>').join('') + '</dl>'
      + sec(Hx('SayActivatedOn', "Activated on"), '<ul class="pfact">' + act(!!g, Hx('SayGenie', "Genie"), g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its multi-unit") : Hx('SayOn', "On")) + (g.by ? ' · ' + esc(g.by.name) : '') + (g.at ? ' · ' + esc(pfAgo$(g.at)) : '') : Hx('SayOff', "Off"))
        + (r.activated || []).map(c => act(c.on, esc(c.name) + (c.app && c.app !== c.name ? ' <small class="dim">' + esc(c.app) + '</small>' : ''),
          !c.has ? Hx('SayThisListingIsNotOnIt', "This listing is not on it") : [c.sync !== null ? (c.sync ? Hx('SaySendingPrices', "Sending prices") : Hx('SayNotSendingPrices', "Not sending prices")) : '', c.active !== null ? (c.active ? Hx('SayActive', "Active") : Hx('SayInactive', "Inactive")) : '', c.listed !== null ? (c.listed ? Hx('SayListed', "Listed") : Hx('SayNotListed', "Not listed")) : '',
            c.sync === null && c.active === null ? Hx('SayOnIt', "On it") : '', c.at ? Hx('SayRecorded5lwn', "recorded {}", esc(pfAgo$(c.at))) : ''].filter(Boolean).join(' · '))).join('') + '</ul>')
      + (r.units.length ? sec(Hx('SayItsUnits', "Its units"), '<ul class="pftk">' + r.units.map(u => '<li><button type="button" class="pflink" data-pfone="' + esc(u.h) + '">' + esc(u.t || '@' + u.h) + '</button><small class="dim">' + (u.active === false ? Hx('SayInactiveInThePMS6syx', "Inactive in the PMS") : '') + '</small></li>').join('') + '</ul>') : '')
      + (r.fields.length ? sec(Hx('SayEverythingItsProfileHolds', "Everything its profile holds"), pfFields(r.fields)) : ''));
  }
  document.addEventListener('click', e => {                    // before the page's own links: a listing named anywhere opens its window
    const one = e.target.closest('[data-pfone]'), book = e.target.closest('[data-pfonebook]');
    if (book) { e.preventDefault(); e.stopPropagation(); Object.assign(pf.r, { view: 'list', q: '', sort: '', f: { listing: { h: book.dataset.pfonebook, name: book.dataset.name || '' } }, keep: true }); const d = book.closest('dialog'); if (d && d.close) d.close(); if (route()[0] === 'reservations') { pf.r.keep = false; return pfResRedraw(); } return go(urlOf('reservations')); }
    if (!one || e.metaKey || e.ctrlKey || (one.matches('li') && e.target.closest('button, a:not([data-pfone]), input, select'))) return;
    e.preventDefault(); e.stopPropagation(); pfListingOpen(one.dataset.pfone);
  }, true);
  async function pfBookOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningTheBooking7s89', "Opening the booking…") + '</p>');
    const r = await ask('/api/reservations/one?booking=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.booking) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatBookingCouldNotBeOpened3wx1', "That booking could not be opened.")) + '</p>');
    const b = r.booking;
    dialog((b.guest || b.code) + (b.code && b.guest ? ' · ' + b.code : ''), '', pfX() + '<p class="pfrsum"><b>' + esc(pfDay(b.in, true)) + ' → ' + esc(pfDay(b.out, true)) + '</b>' + (b.listing ? ' · <a href="/@' + esc(b.listing.h) + '" data-pfone="' + esc(b.listing.h) + '">' + esc(b.listing.t) + '</a>' : '') + (b.status ? ' · ' + esc(b.status) : '') + (b.ch ? ' · ' + esc(b.ch) : '') + '</p>'
      + '<p class="pfbtns">' + pfEditBtn(b.h) + (b.gh ? '<button type="button" class="btn small line" data-pfperson="' + esc(b.gh) + '">' + icon('user') + '<span>' + Hx('SayOpenTheGuest', "Open the guest") + '</span></button>' : '') + '</p>' + pfFields(r.fields));
  }
  document.addEventListener('input', e => {
    const f = e.target.closest('#pfrf'); if (!f || e.target.name !== 'q') return;
    pf.r.q = e.target.value; clearTimeout(pf.r.timer); pf.r.timer = setTimeout(() => pfResLoad(false), 250);
  });
  document.addEventListener('change', e => {
    if (e.target.matches('[data-pfrdays]')) { pf.r.days = Number(e.target.value) || 30; return pfResLoad(false); }
    if (e.target.matches('[data-pfrsort]')) { pf.r.sort = e.target.value; return pfResLoad(false); }
    if (e.target.matches('[data-pfradd]')) { const k = e.target.value; e.target.value = ''; if (k) pfrOpen(k); }      // the menu that adds a filter opens that filter's window
  });
  document.addEventListener('submit', e => { if (e.target.id === 'pfrf') { e.preventDefault(); pfResLoad(false); } });
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-pfrview]'), more = e.target.closest('[data-pfrmore]'), book = e.target.closest('[data-pfbook]'), shift = e.target.closest('[data-pfrshift]'), today = e.target.closest('[data-pfrtoday]'), clear = e.target.closest('[data-pfrclear]'), quick = e.target.closest('[data-pfrquick]'), edit = e.target.closest('[data-pfredit]'), drop = e.target.closest('[data-pfrdrop]');
    if (v) { pf.r.view = v.dataset.pfrview; return pfResRedraw(); }
    if (more) { more.disabled = true; return pfResLoad(true); }
    if (book) return pfBookOpen(book.dataset.pfbook);
    if (shift) { pf.r.from = pfShift(pf.r.from || pfToday(), Number(shift.dataset.pfrshift) * Math.max(7, Math.round(pf.r.days / 2))); return pfResLoad(false); }
    if (today) { pf.r.from = ''; return pfResLoad(false); }
    if (quick) { const want = (pfrQuick().find(q => q[0] === quick.dataset.pfrquick) || [])[2]; if (!want) return; for (const k of PFR_DATES) { if (want[k]) pf.r.f[k] = { ...want[k] }; else delete pf.r.f[k]; } return pfResRedraw(); }
    if (edit) return pfrOpen(edit.dataset.pfredit);
    if (drop) { delete pf.r.f[drop.dataset.pfrdrop]; return pfResRedraw(); }
    const fold = e.target.closest('[data-pfrfold]'), foldAll = e.target.closest('[data-pfrfoldall]'), out = $('pfrout');
    if ((fold || foldAll) && pf.r.last && out) {                // groups open and close on the page, from what was last read
      const shut = pf.r.shut || (pf.r.shut = new Set()), left = (out.querySelector('.pfcal') || {}).scrollLeft || 0;
      if (fold) shut.has(fold.dataset.pfrfold) ? shut.delete(fold.dataset.pfrfold) : shut.add(fold.dataset.pfrfold);
      else { shut.clear(); if (foldAll.dataset.pfrfoldall === '1') for (const l of pf.r.last.lanes || []) if (l.multi) shut.add(l.h); }
      out.innerHTML = pfResOut(pf.r.last); const cal = out.querySelector('.pfcal'); if (cal) cal.scrollLeft = left; return;
    }
    const lane = e.target.closest('[data-pfrlist]');
    if (lane) { pf.r.f.listing = { h: lane.dataset.pfrlist, name: lane.dataset.name || '' }; return pfResRedraw(); }
    if (clear) { const quickNow = pf.r.view === 'calendar' ? '' : pfrQuickNow(); for (const k of Object.keys(pf.r.f)) if (!(quickNow && PFR_DATES.includes(k)) && !(pf.r.view === 'calendar' && PFR_DATES.includes(k))) delete pf.r.f[k]; return pfResRedraw(); }      // every filter that was added goes; the quick one chosen stays
  });

  /* Channels */
  /* Ratings, the app born @Channels (Shervin, 11 December, 10:45 am). Its main number is the rolling average: the last 100
     ratings received, whatever the channel, out of 10. Four tabs: every rating, the latest first (more are read as the
     list is scrolled; narrowed by channel, connection or property from three short menus), then the same ratings added
     up by connection, by channel and by property. A tab or a filter is part of the address, so it can be kept or sent. */
  const rt = { q: { tab: 'ratings', channel: '', connection: '', property: '' }, eye: null, turn: 0 };
  const rtTen = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  const rtScore = (v, cls) => '<span class="rtscore' + (cls ? ' ' + cls : '') + (v === null || v === undefined ? ' none' : v >= 9 ? ' hi' : v >= 8 ? ' mid' : ' lo') + '">' + rtTen(v) + '</span>';
  const rtDay = t => { if (!t) return ''; try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
  const rtQuery = (extra = {}) => { const o = { ...rt.q, ...extra }, sp = new URLSearchParams(); for (const k of ['tab', 'channel', 'connection', 'property', 'skip']) if (o[k] && !(k === 'tab' && o[k] === 'ratings')) sp.set(k, o[k]); const t = sp.toString(); return t ? '?' + t : ''; };
  const rtRow = x => '<li><a class="rtrow" href="/' + esc(x.tag) + '">' + rtScore(x.rating) + '<span class="rtwho"><b>' + esc(x.property ? x.property.t : Tx('SayNoPropertyNamed', "No property named")) + '</b>'
    + '<small>' + [x.channel, x.guest, rtDay(x.at)].filter(Boolean).map(esc).join(' · ') + '</small>' + (x.words ? '<span class="rtwords">' + esc(x.words) + '</span>' : '') + '</span></a></li>';
  const rtMore = r => r.more ? '<div class="rtmore" data-rtmore="' + r.more + '" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>' : '';
  function rtList(r) {
    const any = rt.q.channel || rt.q.connection || rt.q.property;
    return '<p class="pfrsum rtsum">' + (any ? Hx('SayRatingsFitAveraging6das', "{} ratings fit, averaging {}.", '<b>' + n(r.total) + '</b>', '<b>' + rtTen(r.average) + '</b>') : Hx('SayRatingsTheLatestFirst9fex', "{} ratings, the latest first.", '<b>' + n(r.total) + '</b>')) + '</p>'
      + (r.rows.length ? '<ul class="rtlist" id="rtlist">' + r.rows.map(rtRow).join('') + '</ul>' + rtMore(r) : empty(Tx('SayNoRatingsHere', "No ratings here"), any ? Tx('SayNoRatingFitsTheseFilters18gu', "No rating fits these filters.") : Tx('SayRatingsComeFromTheGuestReviewsYourConnection6ouh', "Ratings come from the guest reviews your connections bring in.")));
  }
  function rtFilters(r) {
    const f = r.filters || { channels: [], connections: [], properties: [] }, opt = (v, label, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + label + '</option>';
    const sel = (name, every, list, now) => '<select class="field" name="' + name + '" aria-label="' + every + '">' + opt('', every, !now) + list.map(x => opt(x.v, esc(x.label) + ' (' + n(x.n) + ')', low(now) === low(x.v))).join('') + '</select>';
    return '<form class="pfbarq rtf" id="rtf" autocomplete="off"><div class="pfrow">'
      + sel('channel', Hx('SayEveryChannel', "Every channel"), f.channels.map(x => ({ v: x.name || '-', label: x.name || Tx('SayNoChannelNamed', "No channel named"), n: x.n })), rt.q.channel)
      + sel('connection', Hx('SayEveryConnection', "Every connection"), f.connections.map(x => ({ v: x.h, label: x.name, n: x.n })), rt.q.connection)
      + sel('property', Hx('SayEveryProperty', "Every property"), f.properties.map(x => ({ v: x.h, label: x.name, n: x.n })), rt.q.property)
      + (rt.q.channel || rt.q.connection || rt.q.property ? '<button type="button" class="btn small line" data-rtclear>' + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div></form>';
  }
  const low = v => String(v || '').toLowerCase();
  function rtTable(r) {
    const last = x => x.last ? rtDay(x.last) : '<span class="dim">–</span>', num$ = x => x.ratings ? n(x.ratings) : '<span class="dim">0</span>';
    const th = list => '<thead><tr>' + list.map(c => '<th scope="col"' + (c[1] ? ' class="num"' : '') + '>' + c[0] + '</th>').join('') + '</tr></thead>';
    const avg = Hx('SayAverageOutOf106uz6', "Average, out of 10"), tot = Hx('SayRatings', "Ratings"), latest = Hx('SayLatestRating', "Latest rating");
    // a row leads to its ratings: the first tab, narrowed to it
    const to = (key, v, label) => '<a href="' + urlOf('channels') + '?' + new URLSearchParams({ [key]: v }) + '">' + esc(label) + '</a>';
    if (r.tab === 'connections') return '<div class="pftable rttab"><table>' + th([[esc(W('PMSConnections'))], [tot, 1], [avg, 1], [latest, 1]]) + '<tbody>'
      + r.rows.map(x => '<tr><th scope="row">' + to('connection', x.h, x.name) + '<small>' + esc(x.app) + '</small></th><td class="num">' + num$(x) + '</td><td class="num">' + rtScore(x.rating) + '</td><td class="num">' + last(x) + '</td></tr>').join('') + '</tbody></table></div>';
    if (r.tab === 'channels') return '<div class="pftable rttab"><table>' + th([[Hx('SayChannel', "Channel")], [Hx('SayActiveListings', "Active listings"), 1], [tot, 1], [avg, 1], [latest, 1]]) + '<tbody>'
      + r.rows.map(x => '<tr><th scope="row">' + to('channel', x.name || '-', x.name || Tx('SayNoChannelNamed', "No channel named")) + '</th><td class="num">' + n(x.listings) + '</td><td class="num">' + num$(x) + '</td><td class="num">' + rtScore(x.rating) + '</td><td class="num">' + last(x) + '</td></tr>').join('') + '</tbody></table></div>';
    return '<div class="pftable rttab"><table>' + th([[Hx('SayProperty', "Property")], [tot, 1], [avg, 1], [Hx('SayAverageOnEachChannel', "Average on each channel")], [latest, 1]]) + '<tbody>'
      + r.rows.map(x => '<tr' + (x.active ? '' : ' class="off"') + '><th scope="row">' + to('property', x.h, x.t) + '<small>' + esc([x.where, x.multi ? Tx('SayMultiUnit5nk1', "Multi-unit") : '', x.active ? '' : Tx('SayNotActive', "Not active")].filter(Boolean).join(' · ')) + '</small></th><td class="num">' + num$(x) + '</td><td class="num">' + rtScore(x.rating) + '</td>'
        + '<td><span class="rtper">' + (x.channels.length ? x.channels.map(c => '<span>' + esc(c.name || Tx('SayNoChannelNamed', "No channel named")) + ' <b>' + rtTen(c.rating) + '</b> <small>' + n(c.ratings) + '</small></span>').join('') : '<span class="dim">' + Hx('SayNoneYet', "None yet") + '</span>') + '</span></td><td class="num">' + last(x) + '</td></tr>').join('')
      + '</tbody></table></div>' + (r.unplaced ? '<p class="hint pad">' + Hx('SayRatingsNameNoPropertyYourConnectionsBroughtI9y73', "{} ratings name no property your connections brought in. They are in the list, and count in the average.", n(r.unplaced)) + '</p>' : '');
  }
  // more of the list, read when its end comes near the screen
  function rtWatch() {
    if (rt.eye) { rt.eye.disconnect(); rt.eye = null; }
    const el = document.querySelector('[data-rtmore]'); if (!el) return;
    const more = async () => {
      if (el.dataset.busy) return; el.dataset.busy = '1';
      const mine = rt.turn; let r = null;
      try { r = await ask('/api/channels' + rtQuery({ skip: el.dataset.rtmore })); } catch (e) { r = null; }
      if (mine !== rt.turn || !el.isConnected) return;
      if (!r || !r.rows) { delete el.dataset.busy; return; }
      const list = $('rtlist'); if (list) list.insertAdjacentHTML('beforeend', r.rows.map(rtRow).join(''));
      grown = true; el.outerHTML = rtMore(r); rtWatch();
    };
    if (!('IntersectionObserver' in window)) { el.innerHTML = '<button type="button" class="btn line">' + esc(W('SeeMore')) + '</button>'; el.onclick = more; return; }
    rt.eye = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' });
    rt.eye.observe(el);
  }
  views.channels = async () => {
    document.title = W('Channels') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = new URLSearchParams(location.search);
    rt.q = { tab: ['connections', 'channels', 'properties'].includes(at.get('tab')) ? at.get('tab') : 'ratings', channel: at.get('channel') || '', connection: at.get('connection') || '', property: at.get('property') || '' };
    rt.turn++;
    const r = await get('/api/channels' + rtQuery());
    if (r && r.loading) return pfLoading('Channels', 'channels', r);
    if (!r || r.none) return pfNone('Channels');
    const roll = r.rolling || {}, tabs = [['ratings', Hx('SayRatings', "Ratings")], ['connections', esc(W('PMSConnections'))], ['channels', Hx('SayChannels', "Channels")], ['properties', Hx('SayProperties', "Properties")]];
    const headline = '<div class="rthead">' + rtScore(roll.rating, 'big') + '<span class="rtof">/10</span><p>' + (roll.of ? (roll.of < r.window ? Hx('SayTheAverageOfYourRatingsSoFarItBecomesTheAver3o1n', "The average of your {} ratings so far. It becomes the average of the last {} once there are more.", n(roll.of), n(r.window))
        : Hx('SayTheAverageOfTheLastRatingsOfTheListingsGenie28pe', "The average of the last {} ratings of the listings Genie is on for, from every channel. {} ratings in all.", n(r.window), n(roll.total)))
      : r.genie === 0 ? Hx('SayGenieIsOnForNoListingYetTurnItOnInRatingsAre90uv', "Genie is on for no listing yet. Turn it on in {}: ratings are counted for the listings Genie is on for.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>')
      : Hx('SayNoRatingsYetTheyComeFromTheGuestReviewsYourC1809', "No ratings yet. They come from the guest reviews your connections bring in: set Guest Reviews to Read for them in {}.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>')) + '</p></div>';
    const bar = '<div class="tabs rttabs" role="tablist">' + tabs.map(t => '<a data-keep role="tab" href="' + urlOf('channels') + (t[0] === 'ratings' ? '' : '?tab=' + t[0]) + '"' + (t[0] === r.tab ? ' aria-current="page"' : '') + '><span>' + t[1] + '</span></a>').join('') + '</div>';
    ready = rtWatch;
    return appHead('Channels') + '<div class="pf rt">' + headline + bar + (r.tab === 'ratings' ? rtFilters(r) + '<div id="rtout">' + rtList(r) + '</div>' : r.rows.length ? rtTable(r) : empty(Tx('SayNothingHere', "Nothing here"), '')) + '</div>';
  };
  // a filter chosen: the page at that address, so it can be kept, sent, and gone back from
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('#rtf'); if (!f) return; const d = new FormData(f); go(urlOf('channels') + rtQuery({ tab: 'ratings', channel: d.get('channel') || '', connection: d.get('connection') || '', property: d.get('property') || '' }), true); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-rtclear]')) { e.preventDefault(); go(urlOf('channels'), true); } });

  /* Channels, the app born @ListingChannels (Shervin, 11 December, 1:06 pm): how far the listings Genie is on for are
     seen. Its number is every live channel of every one of them, added up. Under it, each channel: how many listings
     are live on it, how many are connected and not live, how many are not on it, and its rating. Then each listing with
     the channels it is on: a green dot where it is live, amber where it is live and no reservation came for a while,
     red where it is connected and takes none, with its rating there; a dashed one for a channel it is not on yet. The
     line of filters narrows the list to a channel, to what needs attention, and puts it in order. */
  const chx = { data: null, q: '', channel: '', state: '', sort: '', tries: 0 };
  const chWhy = c => c.state === 'off' ? (c.why === 'inactive' ? Tx('SayInactiveInThePMS6syx', "Inactive in the PMS") : Tx('SayUnlistedInThePMS32mt', "Unlisted in the PMS")) : c.state === 'quiet' ? Tx('SayNoReservationInDays0xq4', "No reservation in {} days", chx.data.quietDays) : '';
  function chFit(x) {
    const s = chx, c = s.channel, has = c ? x.channels.find(k => k.name === c) : null, of = c ? (has ? [has] : []) : x.channels;
    if (s.state === 'missing') { if (c ? !x.missing.includes(c) : !x.missing.length) return false; }
    else {
      if (c && !has) return false;
      if (s.state === 'none' && x.channels.length) return false;
      if ((s.state === 'off' || s.state === 'quiet' || s.state === 'live') && !of.some(k => k.state === s.state)) return false;
    }
    const q = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return !q.length || q.every(w => [x.t, x.where, ...x.channels.map(k => k.name), ...x.src].join(' ').toLowerCase().includes(w));
  }
  function chRow(x) {
    const say = c => [c.state === 'off' ? Tx('SayNotLive', "Not live") : Tx('SayLive', "Live"), chWhy(c), c.unit ? Tx('SayThroughItsUnit8nzx', "through its unit {}", c.unit) : '', c.last ? Tx('SayLastReservation3lrr', "last reservation {}", pfDay(c.last, true)) : '', c.ahead ? Tx('SayConfirmedStaysAhead7nv4', "{} confirmed stays ahead", n(c.ahead)) : '',
      c.ratings ? Tx('SayRatings19bj', "{} ratings", n(c.ratings)) : Tx('SayNoRatingYet3p7d', "no rating yet"), c.page && c.page.id ? Tx('SayItsIdThere809n', "its id there: {}", c.page.id) : ''].filter(Boolean).join(' · ');
    const chip = c => { const inner = '<i class="chdot" aria-hidden="true"></i><span>' + esc(c.name) + '</span>' + (c.rating !== null ? '<b>' + esc(pfRate(c.name, c.rating)) + '</b>' : '') + (chWhy(c) ? '<small>' + esc(chWhy(c)) + '</small>' : '');
      return c.page && c.page.url ? '<a class="chc ' + c.state + '" href="' + esc(c.page.url) + '" target="_blank" rel="noopener" title="' + esc(say(c)) + '">' + inner + '</a>' : '<span class="chc ' + c.state + '" title="' + esc(say(c)) + '">' + inner + '</span>'; };
    const meta = [x.where, x.type === 'multi' ? Tx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) : '', x.rating !== null ? (x.ratings === 1 ? Tx('SayOver1Rating7xl0', "{} over 1 rating", rtTen(x.rating) + '/10') : Tx('SayOverRatings7amf', "{} over {} ratings", rtTen(x.rating) + '/10', n(x.ratings))) : ''].filter(Boolean);
    return '<li class="pfl chl"><button type="button" class="chpic" data-pfone="' + esc(x.h) + '" aria-label="' + esc(Tx('SayOpen3uj6', "Open {}", x.t)) + '">' + pfPic(x.pic, 'pfpic') + '</button>'
      + '<div class="pfm"><a class="pft" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t) + '</a><p class="pfmeta">' + meta.map(m => '<span>' + esc(m) + '</span>').join('') + '</p>'
      + '<p class="chcs">' + x.channels.map(chip).join('') + x.missing.map(c => '<span class="chc none" title="' + esc(Tx('SayNotOnYet9c49', "Not on {} yet", c)) + '">' + icon('plus') + '<span>' + esc(c) + '</span></span>').join('')
      + (x.channels.length || x.missing.length ? '' : '<span class="dim">' + Hx('SayNoChannelConnected', "No channel connected") + '</span>') + '</p></div>'
      + '<span class="chn' + (x.live ? '' : ' zero') + '" title="' + esc(Tx('SayOfItsChannelsAreLive4ol6', "{} of its {} channels are live", x.live, x.channels.length)) + '"><b>' + n(x.live) + '</b><small>' + (x.live === 1 ? Hx('SayChannel8yeu', "channel") : Hx('SayChannels9gce', "channels")) + '</small></span></li>';
  }
  function chFilters() {
    const s = chx, r = s.data, by = f => r.rows.filter(f).length;
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + pfPill('data-chsel="channel"', Hx('SayChannel', "Channel"), [['', Hx('SayAllChannels', "All channels")], ...r.channels.map(c => [c.name, esc(c.name), c.listings])], s.channel)
      + pfPill('data-chsel="state"', Hx('SayShow', "Show"), [['', Hx('SayEveryListing', "Every listing"), r.rows.length], ['live', Hx('SayWithALiveChannel', "With a live channel"), by(x => x.channels.some(c => c.state === 'live'))], ['off', Hx('SayWithAChannelNotLive', "With a channel not live"), by(x => x.channels.some(c => c.state === 'off'))],
        ['quiet', Hx('SayWithAQuietChannel', "With a quiet channel"), by(x => x.channels.some(c => c.state === 'quiet'))], ['missing', Hx('SayNotOnEveryChannel', "Not on every channel"), by(x => x.missing.length > 0)], ['none', Hx('SayWithNoChannel', "With no channel"), by(x => !x.channels.length)]], s.state)
      + pfPill('data-chsel="sort"', Hx('SayOrder', "Order"), [['', Hx('SayByName', "By name")], ['few', Hx('SayFewestLiveChannelsFirst', "Fewest live channels first")], ['many', Hx('SayMostLiveChannelsFirst', "Most live channels first")], ['low', Hx('SayLowestRatingFirst', "Lowest rating first")]], s.sort)
      + (s.channel || s.state ? '<button type="button" class="pfchip clear" data-chclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  function chDraw() {
    const s = chx, r = s.data; if (!r || !$('chlist')) return;
    const shown = r.rows.filter(chFit), cmp = (a, b) => a.t.localeCompare(b.t, undefined, { numeric: true, sensitivity: 'base' });
    if (s.sort === 'few') shown.sort((a, b) => a.live - b.live || cmp(a, b)); else if (s.sort === 'many') shown.sort((a, b) => b.live - a.live || cmp(a, b));
    else if (s.sort === 'low') shown.sort((a, b) => (a.rating === null) - (b.rating === null) || (a.rating ?? 0) - (b.rating ?? 0) || cmp(a, b));
    const line = $('chfilters').querySelector('.fline'), left = line ? line.scrollLeft : 0, held = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.chsel : '';
    $('chfilters').innerHTML = chFilters();
    const now = $('chfilters').querySelector('.fline'); if (now) now.scrollLeft = left;
    if (held) { const again = $('chfilters').querySelector('[data-chsel="' + held + '"]'); if (again) again.focus({ preventScroll: true }); }
    $('chlist').innerHTML = '<div class="pfbulk"><span>' + Hx('SayListingsShown9mv1', "{} listings shown", '<b>' + n(shown.length) + '</b>') + ' · ' + Hx('SayLiveChannels1kdb', "{} live channels", n(shown.reduce((t, x) => t + x.live, 0))) + '</span></div>'
      + (shown.length ? '<ul class="pfls">' + shown.map(chRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No listing fits these filters") + '</b></div>');
  }
  views.listingchannels = async () => {
    document.title = W('ListingChannels') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listingchannels?day=' + pfToday());
    if (r && r.loading) return pfLoading('ListingChannels', 'listingchannels', r);
    if (!r || r.none) return pfNone('ListingChannels');
    chx.data = r;
    // the reservations say which channels bring them: while they are still being opened the page asks again, a few times
    if (!r.booked && chx.tries < 6) { chx.tries++; setTimeout(() => { if (route()[0] === 'listingchannels') render(); }, 3000); } else if (r.booked) chx.tries = 0;
    const off = r.connected - r.total, quiet = r.channels.reduce((t, c) => t + c.quiet, 0);
    const headline = '<div class="rthead chhead"><span class="rtscore big">' + n(r.total) + '</span><p>' + (r.genie
        ? Hx('SayLiveChannelsAcrossTheListingsGenieIsOnForALi8eaj', "live channels across the {} listings Genie is on for: {} a listing. The more are live, the more your listings are seen.", '<b>' + n(r.genie) + '</b>', r.average === null ? '0' : r.average.toFixed(1))
          + (off ? ' ' + Hx('SayMoreAreConnectedAndNotLive5nib', "{} more are connected and not live.", '<b>' + n(off) + '</b>') : '') + (quiet ? ' ' + Hx('SayAreLiveWithNoReservationInDays2uxz', "{} are live with no reservation in {} days.", '<b>' + n(quiet) + '</b>', r.quietDays) : '')
        : Hx('SayGenieIsOnForNoListingYetTurnItOnInChannelsAr77ul', "Genie is on for no listing yet. Turn it on in {}: channels are counted for the listings Genie is on for.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>')) + '</p></div>';
    const cell = (v, cls) => '<td class="num' + (v && cls ? ' ' + cls : '') + '">' + (v ? n(v) : '<span class="dim">0</span>') + '</td>';
    const table = r.channels.length ? '<div class="pftable rttab chtab"><table><thead><tr><th scope="col">' + Hx('SayChannel', "Channel") + '</th><th scope="col" class="num">' + Hx('SayLive', "Live") + '</th><th scope="col" class="num">' + Hx('SayNotLive', "Not live") + '</th><th scope="col" class="num" title="' + Hx('SayOfTheLiveOnesNoReservationInDaysAndNoneAhead117z', "Of the live ones: no reservation in {} days and none ahead", r.quietDays) + '">' + Hx('SayQuiet', "Quiet")
        + '</th><th scope="col" class="num">' + Hx('SayNotOnIt', "Not on it") + '</th><th scope="col" class="num">' + Hx('SayStaysAhead', "Stays ahead")  + '</th><th scope="col" class="num">' + Hx('SayRating', "Rating") + '</th></tr></thead><tbody>'
      + r.channels.map(c => '<tr><th scope="row"><button type="button" class="chname" data-chpick="' + esc(c.name) + '">' + esc(c.name) + '</button><small>' + Hx('SayOfListings11mx', "{} of {} listings", n(c.listings), n(r.genie)) + '</small></th>' + cell(c.live + c.quiet, 'chgood') + cell(c.off, 'chbad') + cell(c.quiet, 'chwarn') + cell(c.missing)
        + cell(c.ahead) + '<td class="num">' + (c.rating !== null ? '<b>' + esc(pfRate(c.name, c.rating)) + '</b> <small class="dim">' + n(c.ratings) + '</small>' : '<span class="dim">–</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '';
    ready = () => { chDraw(); const i = $('chq'); if (i) i.value = chx.q; };
    return appHead('ListingChannels') + '<div class="pf rt">' + headline + table + (r.genie ? '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="chq" class="field" placeholder="' + Hx('SaySearchByListingCityOrChannel3yv3', "Search by listing, city or channel") + '" aria-label="' + Hx('SaySearchTheListings', "Search the listings") + '" autocomplete="off"></div>'
      + '<div id="chfilters"></div></div><div id="chlist"></div>' : '') + '</div>';
  };
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.chsel; if (!k || !chx.data) return; chx[k] = e.target.value; chDraw(); });
  document.addEventListener('input', e => { if (e.target.id === 'chq') { chx.q = e.target.value; clearTimeout(chx.timer); chx.timer = setTimeout(chDraw, 120); } });
  document.addEventListener('click', e => {
    const pick = e.target.closest('[data-chpick]');
    if (pick && chx.data) { chx.channel = chx.channel === pick.dataset.chpick ? '' : pick.dataset.chpick; chDraw(); const l = $('chlist'); if (l) l.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }      // a channel of the table narrows the list to it
    if (e.target.closest('[data-chclear]') && chx.data) { chx.channel = ''; chx.state = ''; chDraw(); }
  });

  /* All Models, the index (Shervin, 9 December, 11:09 pm): every model on Mench in one table, ranked by total score,
     open to everyone. What is known of each is read from the ledger (models.js); Artificial Analysis and Arena are named
     as the sources. An administrator connects the Artificial Analysis key here, and can have the sources read again. */
  const am = { sort: 'score', dir: -1, maker: '', data: null };
  const AM_COLS = [['rank', () => Tx('SayRank', "Rank")], ['name', () => Tx('SayModel', "Model")], ['score', () => Tx('SayTotalScore', "Total score")], ['released', () => W('ReleasedOn')], ['index', () => W('IntelligenceIndex')], ['arena', () => W('ArenaScore')], ['picked', () => W('BestAnswer')],
    ['input', () => Tx('SayPricePer1MTokens1s2u', "Price per 1M tokens")], ['perTask', () => W('CostPerTask')], ['latency', () => W('FirstTokenSeconds')], ['speed', () => W('OutputSpeed')]];
  const amMoney = v => v === null || v === undefined ? '–' : '$' + (v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  /* Relaunch: the briefing for whoever joins the work, as the server wrote it (relaunch.js) */
  views.relaunch = async () => {
    document.title = W('Relaunch') + ' | ' + SITE.name;
    const r = await get('/api/relaunch');
    return appHead('Relaunch', '<a class="btn line small" href="' + esc(r.text) + '">' + icon('file-lines') + '<span>' + Hx('SayPlainText', "Plain text") + '</span></a>') + '<div class="relaunch">' + r.html + '</div>';
  };
  // The fork (fork.js; Shervin, 10 December): a Mench of your own, from the open code and one file with the basic users
  views.fork = async () => {
    document.title = W('fork') + ' | ' + SITE.name;
    const r = await get('/api/fork').catch(() => null);
    const code = t => '<pre class="forkcode"><code>' + esc(t) + '</code></pre>', file = r && r.ok ? r.file : 'mench-basic.sql';
    const facts = r && r.ok ? '<p class="hint">' + Hx('SayUsersAndLinksInChainsKBMadeFromThisLedgerAga40lt', "{} users and {} links, in {} chains ({} KB). Made from this ledger {}, again at most every six hours.", r.users.toLocaleString(), r.links.toLocaleString(), r.chains.toLocaleString(), Math.round(r.bytes / 1024).toLocaleString(), ago(r.made)) + '</p>'
      : '<p class="err">' + esc((r && r.error) || Tx('SayTheBasicMenchCouldNotBeMadeJustNowTryAgainIn078t', "The basic Mench could not be made just now. Try again in a minute")) + '</p>';
    return appHead('fork') + '<div class="relaunch forkpg">'
      + '<p>' + Hx('SayStartAMenchOfYourOwnTheSameCodeOnYourOwnData4mw6', "Start a Mench of your own: the same code, on your own database, beginning from the users every Mench needs. Nothing of anyone on {} comes with it.", esc(SITE.name)) + '</p>'
      + '<h2>' + Hx('Say1TheCode6gka', "1. The code") + '</h2>'
      + '<p>' + Hx('SayItIsOpenForkItOnGitHubAndYourCopyIsYoursToCh1y7l', "It is open. Fork it on GitHub, and your copy is yours to change.") + '</p>'
      + '<p class="forkbtns"><a class="btn" href="' + esc(r && r.repo ? r.repo + '/fork' : 'https://github.com/askmench/webapp/fork') + '" target="_blank" rel="noopener">' + icon('code-fork') + '<span>' + Hx('SayForkTheCodeOnGitHub9oqz', "Fork the code on GitHub") + '</span></a></p>'
      + '<h2>' + Hx('Say2TheLedger3rgw', "2. The ledger") + '</h2>'
      + '<p>' + Hx('SayOneSQLFileTheSchemaAndTheUsersTheCodeFindsBy68td', "One SQL file: the schema, and the users the code finds by their ids and names, as they read here today: its words, its link types, its apps, menus, icons and settings.") + '</p>'
      + '<p>' + Hx('SayNotInItNoMemberNoPostNoWorkspaceNoOtherSiteN4ghj', "Not in it: no member, no post, no workspace, no other site, no private value and no key. Your Mench makes its own key the first time it starts.") + '</p>'
      + '<p class="forkbtns"><a class="btn" href="/fork.sql" download="' + esc(file) + '">' + icon('download') + '<span>' + Hx('SayDownloadTheBasicMench9qql', "Download the basic Mench") + '</span></a></p>' + facts
      + '<h2>' + Hx('Say3StartIt7lt3', "3. Start it") + '</h2>'
      + '<p>' + Hx('SayLoadTheFileOnceIntoAnEmptyPostgreSQLDatabase1bxv', "Load the file once, into an empty PostgreSQL database (version 14 or later):") + '</p>'
      + code('psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ' + file)
      + '<p>' + Hx('SayThenInYourCopyOfTheCodeRunItOnThatDatabaseWi3tos', "Then, in your copy of the code, run it on that database. With MENCH_DEV=1 on your own computer, each sign-in code is printed in the log instead of sent:") + '</p>'
      + code('npm install\nDATABASE_URL=postgres://… MENCH_DEV=1 node server.js')
      + '<p>' + Hx('SaySignUpOnItAsItsFirstMemberYourMemberIdIsAtAp0bcr', "Sign up on it as its first member. Your member id is at /api/me: put it in ADMINS and start it again, and you are its administrator.") + '</p>'
      + '<h2>' + Hx('Say4MakeItYours2df7', "4. Make it yours") + '</h2>'
      + '<ul><li>' + Hx('SayYourSiteIsUserGiveItYourNameAndPictureInTheU3rq4', "Your site is user {}: give it your name and picture in the User Editor, and its name in HOME at the top of server.js.", r && r.home ? r.home : 2738) + '</li>'
      + '<li>' + Hx('SayYourMenuIsTheAppsLeftMenuListsFollowAnAppToA7g9r', "Your menu is the apps @LeftMenu lists: follow an app to add it, block one to take it out.") + '</li>'
      + '<li>' + Hx('SayToPutItOnlineSetEMAILFROMAndTheAWSKeysSoSign460v', "To put it online, set EMAIL_FROM and the AWS keys so sign-in codes go out by email (Twilio for texts), and leave out MENCH_DEV.") + '</li></ul>'
      + '</div>';
  };
  views.allmodels = async () => {
    document.title = W('AllModels') + ' | ' + SITE.name;
    const r = await get('/api/allmodels');
    am.data = r;
    ready = () => amDraw();
    const makers = [...new Set(r.models.map(m => m.app.who || m.app.name))];
    return appHead('AllModels', r.admin ? '<span class="btns"><button type="button" class="btn small line" data-amkey>' + icon('key') + '<span>' + (r.sources.aa.connected ? Hx('SayArtificialAnalysisConnected0csd', "Artificial Analysis connected") : Hx('SayConnectArtificialAnalysis7dic', "Connect Artificial Analysis")) + '</span></button>'
        + '<button type="button" class="btn small line" data-amread>' + icon('redo') + '<span>' + Hx('SayReadTheSourcesNow', "Read the sources now") + '</span></button></span>' : '')
      + '<div class="am"><p class="amlead">' + Hx('SayAIModelsOnRankedByTotalScoreWhatEachCostsWhe0fgl', "{} AI models on {}, ranked by total score: what each costs, when it came out, how it scores and how fast it answers. Reference {} in a post and every version you have connected answers it.", '<b>' + n(r.models.length) + '</b>', esc(SITE.name), '<a class="at" href="/@' + esc(H('AllModels')) + '">@' + esc(H('AllModels')) + '</a>') + '</p>'
      + '<div id="ampromo"></div>'
      + '<div class="pfchips amchips" role="group" aria-label="' + Hx('SayMaker', "Maker") + '"><button type="button" class="pfchip" data-ammaker="" aria-pressed="true">' + Hx('SayEveryMaker', "Every maker") + '</button>' + makers.map(m => '<button type="button" class="pfchip" data-ammaker="' + esc(m) + '" aria-pressed="false">' + esc(m) + '</button>').join('') + '</div>'
      + '<div class="pftable amtable" id="amtable"></div>'
      + '<p class="hint amsrc">' + Hx('SayTotalScoreTheIntelligenceIndexAndTheArenaSco8ro1', "Total score: the Intelligence Index and the Arena score, each as a share of the best on this list (the Arena score from 1,000 up), then their mean; a model with one of them has that one.") + '</p>'
      + '<p class="hint amsrc">' + Hx('SayHowManyOfAModelsAnswersOnTheMemberWhoAskedPi4ci9', "{}: how many of a model's answers on {} the member who asked picked as the best. It is shown beside the scores and is no part of the total score.", esc(W('BestAnswer')), esc(SITE.name)) + '</p>'
      + '<p class="hint amsrc">' + Hx('SayIntelligenceIndexCostPerTaskLatencyAndSpeedR3z18', "Intelligence Index, cost per task, latency and speed: {}, read {}. Arena score: {}, text leaderboard with style control, read {}. Prices are the makers' list prices in US dollars.", '<a class="at" href="https://artificialanalysis.ai/" target="_blank" rel="noopener">Artificial Analysis</a>', esc(r.sources.aa.at ? ago(r.sources.aa.at) : Tx('SayNotYet2nm1', "not yet")), '<a class="at" href="https://arena.ai/leaderboard/text" target="_blank" rel="noopener">Arena</a>', esc(r.sources.arena.at ? ago(r.sources.arena.at) : Tx('SayNotYet2nm1', "not yet"))) + '</p></div>';
  };
  function amDraw() {
    const r = am.data; if (!r || !$('amtable')) return;
    const list = r.models.filter(m => !am.maker || (m.app.who || m.app.name) === am.maker), key = am.sort;
    const val = m => key === 'name' ? m.name.toLowerCase() : key === 'rank' ? (m.rank ?? 1e9) : m[key];
    list.sort((a, b) => { const x = val(a), y = val(b); if (x === null || x === undefined || x === '') return 1; if (y === null || y === undefined || y === '') return -1; return (x < y ? -1 : x > y ? 1 : 0) * (key === 'rank' ? 1 : am.dir) || ((a.rank ?? 1e9) - (b.rank ?? 1e9)); });
    const promos = r.models.filter(m => m.promo);
    $('ampromo').innerHTML = promos.length ? '<section class="ampromo"><h2>' + icon('badge-percent') + Hx('SayFreePeriodsAndPromotions', "Free periods and promotions") + '</h2><ul>' + promos.map(m => '<li><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><span>' + esc(m.promo) + '</span></li>').join('') + '</ul></section>' : '';
    const th = ([k, label]) => '<th scope="col"' + (am.sort === k ? ' aria-sort="' + (am.dir < 0 && k !== 'rank' ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-amsort="' + k + '">' + esc(label()) + (am.sort === k ? (am.dir < 0 && k !== 'rank' ? ' ↓' : ' ↑') : '') + '</button></th>';
    const best = Math.max(0, ...list.map(m => m.score || 0));
    $('amtable').innerHTML = '<table><thead><tr>' + AM_COLS.map(th).join('') + '</tr></thead><tbody>' + list.map(m => '<tr' + (m.first ? ' class="amfirst"' : '') + '>'
      + '<td class="amrank">' + (m.rank ?? '–') + '</td>'
      + '<th scope="row"><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><small>' + esc(m.app.who || m.app.name) + ' · <code>' + esc(m.model) + '</code></small>' + (m.first ? '<small class="amnow">' + Hx('SayAnswersWithIt7w18', "{} answers with it", '@' + esc(m.app.handle)) + '</small>' : '') + (m.promo ? '<small class="ampr">' + icon('badge-percent') + esc(m.promo) + '</small>' : '') + '</th>'
      + '<td>' + (m.score === null ? '–' : '<span class="amscore"><b>' + m.score + '</b><i style="width:' + Math.round(m.score / Math.max(1, best) * 100) + '%"></i></span>') + '</td>'
      + '<td>' + esc(m.released ? pfDay(m.released, true) : '–') + '</td><td>' + (m.index ?? '–') + '</td><td>' + (m.arena ?? '–') + '</td><td>' + (m.picked ? n(m.picked) : '–') + '</td>'
      + '<td>' + amMoney(m.input) + ' <span class="dim">/</span> ' + amMoney(m.output) + '</td><td>' + (m.perTask === null ? '–' : '$' + m.perTask) + '</td>'
      + '<td>' + (m.latency === null ? '–' : Hx('SayS4n1c', "{} s", m.latency)) + '</td><td>' + (m.speed === null ? '–' : n(m.speed)) + '</td></tr>').join('') + '</tbody></table>';
    document.querySelectorAll('[data-ammaker]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ammaker === am.maker)));
  }
  document.addEventListener('click', async e => {
    const s = e.target.closest('[data-amsort]'), mk = e.target.closest('[data-ammaker]'), key = e.target.closest('[data-amkey]'), read = e.target.closest('[data-amread]');
    if (s) { const k = s.dataset.amsort; if (am.sort === k) am.dir = -am.dir; else { am.sort = k; am.dir = ['name', 'released', 'latency', 'input', 'perTask'].includes(k) ? (k === 'released' ? -1 : 1) : -1; } return amDraw(); }
    if (mk) { am.maker = mk.dataset.ammaker; return amDraw(); }
    if (key) {
      const on = am.data && am.data.sources.aa.connected;
      return dialog(W('ArtificialAnalysis'), pic('ArtificialAnalysis', 'key'), '<p class="hint">' + Hx('SayTheIntelligenceIndexCostPerTaskLatencyAndSpe7wl4', "The Intelligence Index, cost per task, latency and speed come from Artificial Analysis's free API. Make a key in their Insights Platform and paste it here. It is kept on the ledger as a private value, never shown again, and used once a day by the loop that adds new models.") + '</p>'
        + fl('amk', Tx('SayAPIKey67x3', "API key"), '<input class="field" id="amk" name="key" type="password" autocomplete="off" spellcheck="false" required>')
        + (on ? '<p><button type="button" class="u bad" data-amkeyrm>' + Hx('SayRemoveTheConnectedKey', "Remove the connected key") + '</button></p>' : '') + dlgEnd(Tx('SayConnect', "Connect")), { amkeyform: '1' });
    }
    if (e.target.closest('[data-amkeyrm]')) {
      e.preventDefault();
      if (!(await sure(Tx('SayRemoveTheArtificialAnalysisKey2hf7', "Remove the Artificial Analysis key?"), Tx('SayRemove', "Remove"), Tx('SayTheIndexKeepsWhatItReadAndIsNotReadFromArtif8uje', "The index keeps what it read, and is not read from Artificial Analysis again until a key is connected.")))) return;
      const r = await post('/api/allmodels/key', { remove: true, confirmed: true });
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      const d = $('dlg'); if (d) d.close(); toast(Tx('SayTheKeyIsRemoved', "The key is removed")); return render();
    }
    if (read) {
      read.disabled = true; toast(Tx('SayReadingArtificialAnalysisAndArena3ao9', "Reading Artificial Analysis and Arena…"));
      const r = await post('/api/allmodels/read', {});
      read.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      toast(Tx('SayFactsWritten3kcb', "{} facts written", n(r.wrote))); return render();
    }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-amkeyform]')) return;
    e.preventDefault();
    const b = f.querySelector('button[type=submit]'); if (b) b.disabled = true;
    const r = await post('/api/allmodels/key', { key: f.elements.key.value });
    if (b) b.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const d = $('dlg'); if (d) { d.dataset.dirty = ''; d.close(); }
    toast(Tx('SayConnectedTheIndexIsBeingReadFromArtificialAn0icj', "Connected. The index is being read from Artificial Analysis")); setTimeout(() => { if (route()[0] === 'allmodels') render(); }, 8000);
  });

  views.notifications = async () => {
    if (!ME) return signInFirst();
    document.title = W('Notifications') + ' | ' + SITE.name;
    const r = await get('/api/notifications');
    if (!r || !r.items) return appHead('Notifications') + empty(Tx('SayNotificationsCouldNotBeRead', "Notifications could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    ready = () => { if (r.unread) post('/api/notifications/opened', {}).then(() => bell(true)).catch(() => {}); };
    const who = u => u ? '<b>' + esc(u.name || u.handle) + '</b>' : Tx('SaySomeone', "Someone");
    const titled = c => c ? (c.closed ? '#' + esc(c.hashtag) : esc(c.title || '#' + c.hashtag)) : '';
    const line = x => {
      const [ic, says, href] = x.kind === 'task' ? ['list-check', who(x.by) + ' gave you a task', urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]
        : x.kind === 'message' ? ['comment', who(x.by) + ' sent you a message' + (x.more ? ' <span class="dim">' + Hx('SayAndMore9k2r', "and {} more", x.more) + '</span>' : ''), x.chat ? chatHref(x.chat) : '/' + x.post.hashtag]
        : x.kind === 'reply' ? ['share', who(x.by) + ' replied to ' + (x.yours ? '<i>' + titled(x.yours) + '</i>' : 'your post'), '/' + x.post.hashtag]
        : x.kind === 'follow' ? ['user', who(x.by) + ' followed you', '/@' + x.by.handle]
        : x.kind === 'available' ? ['hand', (x.more ? Hx('SayTasksNobodyHasTakenYet3wa6', "{} tasks nobody has taken yet", x.more + 1) : Hx('SayANewTaskNobodyHasTakenYet', "A new task nobody has taken yet")) + (x.ws ? ' ' + Hx('SayIn2tg4', "in {}", '<b>' + esc(x.ws.name) + '</b>') : ''),
          x.more || !x.post ? urlOf('tasks') + '?' + (x.ws ? 'ws=' + encodeURIComponent(x.ws.handle) + '&' : '') + 'view=free' : urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]
        : ['at', who(x.by) + ' mentioned you', '/' + x.post.hashtag];
      const quote = x.post && x.kind !== 'follow' ? '<span class="ntext">' + titled(x.post) + '</span>' : '';
      return '<li' + (x.fresh ? ' class="fresh"' : '') + '><a href="' + esc(href) + '"><span class="nic">' + icon(ic) + '</span>' + (x.by ? avatar(x.by) : '')
        + '<span class="nmid"><span>' + says + '</span>' + quote + '</span><span class="dim nwhen">' + (x.at ? ago(x.at) : '') + '</span></a></li>';
    };
    return appHead('Notifications') + (r.items.length ? '<ul class="notes">' + r.items.map(line).join('') + '</ul>'
      : empty(Tx('SayNothingYet', "Nothing yet"), Tx('SayWhenSomeoneGivesYouATaskMessagesYouMentionsY9gou', "When someone gives you a task, messages you, mentions you, replies to your posts or follows you, it shows here.")));
  };
  views.saved = async () => {
    if (!ME) return signInFirst();
    document.title = W('saved') + ' | ' + SITE.name;
    const s = await get('/api/saved');
    return appHead('saved') + (s.posts.length ? listOf(s) + (s.more ? moreAt('/api/saved?before=' + s.more) : '') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayPressTheBookmarkUnderAPostAndItIsKeptHere0k42', "Press the bookmark under a post and it is kept here.")));
  };
  views.reports = async () => {
    document.title = W('moderation') + ' | ' + SITE.name;
    if (!ME || !ME.admin) return appHead('moderation') + empty(Tx('SayForAdministrators', "For administrators"), Tx('SayReportsGoToTheModeratorsOfTheSite9w9c', "Reports go to the moderators of the site."));
    const r = await get('/api/reports');
    return appHead('moderation') + '<div class="sample">' + Hx('SayEachReportIsAPostItsReporterWroteLimitedToTh39j3', "Each report is a post its reporter wrote, limited to the moderators. Newest first.") + '</div>'
      + (r.reports.length ? r.reports.map(x => '<a class="rel" href="/' + esc(x.hashtag) + '"><span class="av sq">?</span><div><div class="who"><b>' + esc(x.about) + '</b><span>' + ago(x.time) + '</span></div><div class="ctx"><span class="dim">' + Hx('SayBy46km', "by @{}", esc(x.by.handle)) + '</span></div><div class="val">' + esc(x.title) + '</div></div></a>').join('') : empty(Tx('SayNoReports', "No reports"), Tx('SayNothingHasBeenReported9bmr', "Nothing has been reported.")));
  };

  /* ---------- PMS Importer: connecting, previewing, importing, reading back, removing ---------- */
  let pmsSeen = null, pmsTimer = 0, agSeen = null;      // agSeen: the AI models of Connectors' first group, as /api/agents last said
  // A connection is one line (Shervin, 9 December, 12:45 pm): its name, which opens its user; what is under way or what it
  // holds, in a few words; and a button for everything that can be done with it. The rest (the kinds it brought in, its
  // loops, a preview or an import as it goes) stands under the line, closed until it is opened or a preview starts. Drawn
  // in the app and on the page of the app it connects to; `shared` is one another member made, which is read and nothing else.
  const pmsWide = new Set();                                   // the connections whose details stand open, by handle in small letters: kept while the page is open
  const pmsTip = label => ' title="' + label + '" aria-label="' + label + '"';
  // What its line says of a connection: what is under way, what is wrong, or when it last took something in and what it holds.
  const pmsState = (c, run, shared = false) => {
    run = shared ? null : run === undefined ? c.run : run;
    const bad = t => '<span class="bad">' + icon('circle-xmark') + ' ' + t + '</span>', of = run ? [n(run.done), n(run.of)] : [];
    // a run the clock started is not news: the line says so only while something is brought in for the first time
    if (run && run.state === 'running' && run.how !== 'sync') return '<span class="pmsdot"></span> ' + (run.what !== 'import' ? Hx('SayReadingOfKinds9ka4', "Reading: {} of {} kinds", of[0], of[1]) : Hx('SayBringingInOfKinds60cg', "Bringing in: {} of {} kinds", of[0], of[1]));
    if (!shared && c.signin && c.company) return '<button type="button" class="u bad" data-pmssignin="' + esc(c.handle) + '">' + Hx('SaySignInAtToFinish6jsn', "Sign in at {} to finish", (esc(c.pms ? c.pms.name : ''))) + '</button>';
    if (!shared && !c.reads) return '<span class="pmsinit" title="' + Hx('SayItsConnectorIsNotBuiltYetAnAdministratorRevi7v0l', "Its connector is not built yet. An administrator reviews the request, and it starts working once the connector is built") + '">' + pic('ConnectorRequests', 'clock') + ' ' + Hx('SayInitiating', "Initiating") + '</span>';
    if (!shared && !c.company) return '<button type="button" class="u bad" data-pmscompany="' + esc(c.handle) + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button>';
    if (run && run.state === 'failed') return bad(esc(run.error || Tx('SayItCouldNotBeReadJustNowItIsTriedAgainByItsel80he', "It could not be read just now. It is tried again by itself")));
    const t = c.totals, reads = shared ? null : (c.elements || []).filter(e => e.perm !== 'none');
    if (reads && !reads.length) return icon('pause') + ' ' + Hx('SayNothingIsGivenToReadOpenItsDetailsToChoose2gfj', "Nothing is given to read. Open its details to choose");
    if (!t || !t.kinds.length) return reads ? '<span class="pmsdot"></span> ' + Hx('SayConnectedItsFirstReadingIsAboutToStart0u2y', "Connected. Its first reading is about to start") : Hx('SayNothingBroughtInYet', "Nothing brought in yet");
    if (shared) return (c.last ? Hx('SayUpdated27h9', "Updated {}", pmsAgo(c.last.at)) + ' · ' : '') + pmsHolds(t);
    return '<span class="ok">' + icon('check') + ' ' + Hx('SayInSync', "In sync") + '</span>' + (c.checked ? ' · ' + Hx('SayChecked4pkj', "checked {}", pmsAgo(c.checked)) : '') + ' · ' + pmsHolds(t);
  };
  // The row's own word on a connection: the In Sync icon where it is in sync (said in full where the pointer rests), and
  // otherwise what stands in its way, as the line under its name used to say
  const pmsMark = (c, run, shared = false) => {
    const said = pmsState(c, run, shared), t = c.totals;
    const synced = !!t && t.kinds && t.kinds.length && (shared ? !(run && run.state) : /class="ok"/.test(said));
    if (!synced) return said;
    const tip = W('InSync') + (c.checked ? ' · ' + Tx('SayChecked4pkj', "checked {}", ago(c.checked)) : c.last ? ' · ' + Tx('SayUpdated27h9', "Updated {}", ago(c.last.at)) : '');
    return '<span class="pmsok" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + pic('InSync', 'circle-check') + '</span>';
  };
  // the head of the list of connections (Shervin, 10 December, 2:40 pm): whether each is live, and when it was last synced
  // or used. What one holds (its properties, its people) is said under it: not every connection holds such things
  // (11 December: in Connectors every connection listed is live, so the column that said so is gone there; a PMS's own page keeps it)
  const pmsHead = (live = false) => '<div class="pmsth" aria-hidden="true"><span></span><span>' + (live ? Hx('SayLive', "Live") : '') + '</span><span>' + Hx('SayLastSyncedOrUsed', "Last synced or used") + '</span><span></span></div>';
  // whether something is wrong with a connection: what its line says is said as an error
  const pmsBad = (c, run) => /class="(?:u )?bad"/.test(pmsState(c, run));
  // when a connection of an app Mench reads was last in step with it: its last look, or its last report; else when it was made
  const pmsWhen = c => c.checked ? cnxWhen('synced', c.checked) : c.last && c.last.at ? cnxWhen('synced', c.last.at) : cnxWhen('connected', c.since);
  const pmsAt$ = c => c.checked || (c.last && c.last.at) || c.since || 0;
  const pmsNum = v => v ? n(v) : '<span class="dim">–</span>';
  // What a connection does with each kind of thing its app holds (Shervin, 9 December, 3:35 pm): none, read, or read and
  // write, a dropdown for each. Read and write is offered only where Mench can change that kind at the app. How often a
  // kind is read is not a choice: the line under its name says what the server does.
  // A new connection starts each kind at the most it allows (Shervin, 11 December, 3:30 pm: "always assume the maximum
  // permission of read and write if available per connector. From there, if the user wants, they can reduce that"): read
  // and write where Mench can change that kind at the app, read where it can only read. The window says so, and each
  // can be lowered there before connecting or from the connection afterwards.
  const pmsPermPick = (k, perm, attrs) => '<select class="field pmsps" ' + attrs + ' aria-label="' + esc(k.name) + '">'
    + [['none', 'ConnectorNone'], ['read', 'ConnectorRead'], ...(k.sends ? [['write', 'ConnectorReadWrite']] : [])].map(([v, h]) => '<option value="' + v + '"' + (v === perm ? ' selected' : '') + '>' + esc(W(h)) + '</option>').join('') + '</select>';
  const pmsEveryWords = m => m % 60 ? Hx('SayEveryMinutes3667', "every {} minutes", n(m)) : m === 60 ? Hx('SayEveryHour29og', "every hour") : Hx('SayEveryHours5bdh', "every {} hours", n(m / 60));
  const pmsPace = (k, on) => k.arrives ? Hx('SayWrittenAsItArrivesOnceItsNumberIsAnsweredOnM0rxz', "Written as it arrives, once its number is answered on Mench") : k.calls && on ? Hx('SayTheMomentItChangesAndChecked09gq', "The moment it changes, and checked {}", pmsEveryWords(k.every)) : Hx('SayChecked67ue', "Checked {}", pmsEveryWords(k.every));
  const pmsElements = c => !c.elements || !c.elements.length ? '' : '<div class="pmsel" data-pmsperms="' + esc(c.handle) + '"><p class="pmselh"><b>' + Hx('SayWhatItSyncs', "What it syncs") + '</b><span class="dim">' + Hx('SayChooseForEachWhatMenchMayDoItIsKeptInStepByI3fve', "Choose for each what Mench may do. It is kept in step by itself: how often is not a setting.") + '</span></p>'
    + c.elements.map(k => '<div class="pmselr' + (k.perm === 'none' ? ' off' : '') + '"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>'
      + (k.perm === 'none' ? Hx('SayNotSynced', "Not synced") : pmsPace(k, c.calls && c.calls.on))
      + (k.n ? ' · ' + (k.opens ? '<button type="button" class="u" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayOnTheLedger88kz', "{} on the ledger", n(k.n)) + '</button>' : Hx('SayOnTheLedger88kz', "{} on the ledger", n(k.n))) : '') + '</small></span>'
      + pmsPermPick(k, k.perm, 'data-pmsperm="' + esc(k.handle) + '"') + '</div>').join('') + '</div>';
  const pmsCard = (c, r, shared = false) => {
    const h = esc(c.handle), key = c.handle.toLowerCase(), open = pmsWide.has(key), loops = shared ? [] : ((r && r.loops) || {})[c.handle] || [];
    const acts = shared ? '' : (c.perf ? '<button type="button" class="pmsib" data-pmsocc="' + h + '"' + pmsTip(esc(W('PMSOccupancy'))) + '>' + pic('PMSOccupancy', 'chart-bar') + '</button>' : '') + '<button type="button" class="pmsib danger" data-pmsremove="' + h + '" data-name="' + esc(c.name) + '"' + pmsTip(esc(W('PMSRemove'))) + '>' + coverIcon('far fa-trash', 'times') + '</button>';
    const holds = c.totals && (c.totals.properties || c.totals.people) ? '<p class="pmsm pmsholds">' + (c.totals.properties ? pic('Listings', 'house') + ' ' + n(c.totals.properties) + ' ' + esc(W('Listings')) : '') + (c.totals.properties && c.totals.people ? ' · ' : '') + (c.totals.people ? pic('People', 'user') + ' ' + n(c.totals.people) + ' ' + esc(W('People')) : '') + '</p>' : '';
    const meta = '<p class="pmsm"><a href="/@' + h + '" data-glance="@' + h + '">@' + h + '</a>' + (c.pms ? ' · ' + esc(c.pms.name) : '') + (c.account ? ' · ' + esc(c.account) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>' + holds;
    const details = shared
      // what a company this member belongs to brought in through another member's connection: read here, nothing else
      ? meta + '<p class="pmsm">' + icon('eye') + ' ' + Hx('SayConnectedByForYouReadWhatItBroughtInBecauseY3htt', "Connected by {} for {}. You read what it brought in because you belong to {}.", (c.by ? pmsAt(c.by) : Hx('SayAnotherMember2mdq', "another member")), '' + (c.company ? pmsAt(c.company) : Hx('SayACompany38h8', "a company")) + (c.site ? Hx('SayOn83xo', ", on {}", esc(c.site.name)) : ''), (c.company ? pmsAt(c.company) : Hx('SayThatCompany9a4l', "that company"))) + '</p>'
        + (pmsBrought(c) || '<p class="hint">' + Hx('SayNothingHasBeenBroughtInThroughItYet8f6f', "Nothing has been brought in through it yet.") + '</p>')
      : meta
      // made before a company was asked for: it is chosen here, and nothing is previewed or brought in before it is
      + (c.company ? '' : '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayThisConnectionHasNoCompanyYetAConnectionIsPl6r6w', "This connection has no company yet. A connection is placed under its site, its company and you before it brings anything in, so the company comes first.") + ' <button type="button" class="btn small" data-pmscompany="' + h + '" data-name="' + esc(c.name) + '">' + Hx('SayChooseIts0c5b', "Choose its {}", (esc(W('PMSCompanyOf')).toLowerCase())) + '</button></span></p>')
      // a PMS Mench cannot read from yet: its credentials are kept, and that is all there is to show
      + (!c.reads ? '<p class="pmsrun">' + icon('lock') + ' <span>' + Hx('SayInitiatingTheConnectorForIsNotBuiltYetAnAdmi77vs', "Initiating: the connector for {} is not built yet. An administrator reviews the request and has it built; this connection then starts working by itself. What you entered is kept on the ledger as private values and was not tried with {}.", (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS"))), (esc(c.pms ? c.pms.name : Tx('SayItsPMS1vmy', "its PMS")))) + '</span></p>'
        : pmsElements(c)
        + (c.changes && (c.changes.waiting || c.changes.refused) ? '<p class="pmsev"><span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span></p>' : '')
        + (c.lines ? pmsLines(c) : '')
        // an app signed in to at its maker: when its maker stops taking the sign-in, it is signed in to again from here
        + (c.signs && !c.signin ? '<p class="pmsev">' + icon('right-to-bracket') + '<span class="dim">' + Hx('SaySignedInAtAs92dr', "Signed in at {} as {}.", esc(c.pms ? c.pms.name : ''), esc(c.account || '')) + ' <button type="button" class="u" data-pmssignin="' + h + '">' + Hx('SaySignInAgain', "Sign in again") + '</button></span></p>' : '')
        // what is being brought in for the first time is shown as it goes; a reading the clock started is not
        + '<div class="pmsr" id="pmsr-' + esc(key) + '" aria-live="polite">' + (c.run && c.run.how !== 'sync' && (c.run.state === 'running' || Date.now() - new Date(c.run.finished || 0).getTime() < 9e5) ? (pmsKept.has(key) ? pmsHtml(c.handle, pmsKept.get(key)) : pmsRunLine(c.run, c.handle)) : '') + '</div>');
    return '<article class="pmsc' + (open ? ' open' : '') + '" ' + (shared ? 'data-pmsshared' : 'data-pmsconn') + '="' + h + '" data-pmskey="' + esc(key) + '"><div class="pmsl">'
      + '<span class="pmsnm"><a class="pmsln" href="/@' + h + '" data-glance="@' + h + '"><span class="pmsci">' + coverIcon(c.cover, 'link') + '</span><b>' + esc(c.name) + '</b></a><span class="pmsls">' + esc(c.pms ? c.pms.name : '') + '</span></span>'
      + '<span class="pmsst" data-pmsstate>' + pmsMark(c, undefined, shared) + '</span><span class="pmswhen">' + pmsWhen(c) + '</span>'
      + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + h + '" aria-expanded="' + (open ? 'true' : 'false') + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
      + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + (acts ? '<p class="pmsacts">' + acts + '</p>' : '') + details + '</div></article>';
  };
  // Open or close what stands under a connection's line, and remember it while the page is open.
  let pmsCame = 0;                                            // what came of a sign-in at an app's maker is said once: this is the one that was
  function pmsOpenUp(handle, open = true) {
    const key = String(handle).toLowerCase();
    if (open) pmsWide.add(key); else pmsWide.delete(key);
    for (const a of document.querySelectorAll('.pmsc')) {
      if (a.dataset.pmskey !== key) continue;
      a.classList.toggle('open', open);
      const d = a.querySelector('.pmsd'), t = a.querySelector('[data-pmswide]');
      if (d) d.hidden = !open;
      if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  }
  // a press anywhere on a connection's row opens or closes its details, as its arrow does (its name still leads to its user)
  document.addEventListener('click', e => { const row = !e.target.closest('[data-pmswide], a, button, select, input') && e.target.closest('.pmsl'), t = e.target.closest('[data-pmswide]') || (row && row.querySelector('[data-pmswide]')); if (t) pmsOpenUp(t.dataset.pmswide, t.getAttribute('aria-expanded') !== 'true'); });
  // The line of a connection says how its run stands, as its report does under it.
  const pmsSay = (handle, run) => {
    const key = String(handle).toLowerCase(), c = ((pmsSeen && pmsSeen.connections) || []).find(x => x.handle.toLowerCase() === key);
    let moved = false;
    for (const a of document.querySelectorAll('.pmsc[data-pmsconn]')) { const at = a.dataset.pmskey === key ? a.querySelector('[data-pmsstate]') : null; if (at && c) { at.innerHTML = pmsMark(c, run); if (a.closest('.cnx') && pmsBad(c, run) !== !!a.closest('.cnxbad')) moved = true; } }
    // one that went wrong, or came right, belongs in the other list: the page is drawn again, once
    if (moved && !pmsMoving) { pmsMoving = true; setTimeout(() => { pmsMoving = false; if (route()[0] === 'pms') render(); }, 400); }
  };
  let pmsMoving = false;
  const pmsHere = () => route()[0] === 'pms' || !!document.querySelector('.pmsc');
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('select[data-pmsperm]'); if (!sel) return;
    const box = sel.closest('[data-pmsperms]'), handle = box && box.dataset.pmsperms; if (!handle) return;
    const was = [...sel.options].find(o => o.defaultSelected), row = sel.closest('.pmselr');
    sel.disabled = true;
    const r = await post('/api/pms/permit', { connection: handle, set: { [sel.dataset.pmsperm]: sel.value } }).catch(() => null);
    sel.disabled = false;
    if (!r || !r.ok) { if (was) sel.value = was.value; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    for (const o of sel.options) o.defaultSelected = o.value === sel.value;
    if (row) row.classList.toggle('off', sel.value === 'none');
    toast(sel.value === 'none' ? Tx('SayIsNoLongerSyncedWhatWasBroughtInStays8oes', "{} is no longer synced. What was brought in stays", sel.getAttribute('aria-label')) : sel.value === 'write' ? Tx('SayReadAndWhatYouChangeHereIsSent7dij', "{}: read, and what you change here is sent", sel.getAttribute('aria-label')) : Tx('SayReadAndKeptInStep1dc3', "{}: read, and kept in step", sel.getAttribute('aria-label')));
    if (pmsHere()) render();
  });
  // On the page of a PMS (Shervin, 9 December): the member's connections to it, each managed there as in the app, and a way to add one.
  async function pmsOf(handle) {
    const r = await get('/api/pms').catch(() => null);
    if (!r || !r.ready) return '';
    const p = (r.pmss || []).find(x => x.handle.toLowerCase() === String(handle).toLowerCase());
    if (!p) return '';
    const mine = (r.connections || []).filter(c => c.pms && c.pms.handle === p.handle);
    if (!r.allowed && !mine.length) return '';
    pmsSeen = r;
    for (const c of mine) if (!c.run) pmsKept.delete(c.handle.toLowerCase());
    ready = () => { for (const c of mine) if (c.run && c.run.how !== 'sync') pmsReport(c.handle); };
    return '<section class="pmsat"><h2 class="sec"><span>' + pic('PMSConnections', 'link') + esc(W('PMSConnections')) + '</span><b>' + n(mine.length) + '</b></h2>'
      + (mine.length ? '<div class="pmscs">' + pmsHead(true) + mine.map(c => pmsCard(c, r)).join('') + '</div>' : '')
      + (r.allowed && p.connectable ? '<p class="pad"><button type="button" class="btn small" data-pmsopen="' + esc(p.handle) + '">' + pic('PMSConnect', 'plus') + esc(W('PMSConnect')) + '</button></p>' : '') + '</section>';
  }
  const pmsKept = new Map(), pmsOpened = new Map();           // by connection: its latest report, and the kinds standing open in it (kept while the page is open, so a page drawn again shows it as it was)
  const pmsOff = new Map(), pmsLive = new Set();              // by connection: the kinds a member unticked in its preview; the connections with an import under way
  const pmsBox = handle => $('pmsr-' + String(handle).toLowerCase());
  const pmsAgo = t => ago(t) === 'now' ? 'just now' : esc(ago(t)) + ' ago';
  const pmsAgoText = t => ago(t) === 'now' ? 'just now' : ago(t) + ' ago';
  // the site PMS Importer is open on, as the ledger names it: what is connected and imported here is placed under its user
  // a report names the site its connection belongs to; with none, the site the page is open on
  const pmsSiteOf = r => (r && r.site) || (pmsSeen && pmsSeen.site) || { handle: SITE.handle, name: SITE.name, cover: '', host: '' };
  const pmsAt = s => s.handle ? '<a class="u" href="/@' + esc(s.handle) + '" data-glance="@' + esc(s.handle) + '">@' + esc(s.handle) + '</a>' : esc(s.name || 'this site');
  const pmsMany = (count, one, many) => '<b>' + n(count) + '</b> ' + (count === 1 ? one : many);
  // (a connection that holds no property, person, booking or post, such as a hosting or a code account, is said by the kinds it does hold, as the ledger names them)
  const pmsHolds = t => { if (!t.properties && !t.people && !t.reservations && !t.posts && t.kinds && t.kinds.length) return t.kinds.map(k => '<b>' + n(k.n) + '</b> ' + esc(k.name)).join(', ');
    const parts = [pmsMany(t.properties, 'property', 'properties'), pmsMany(t.people, 'person', 'people'), pmsMany(t.reservations, 'reservation', 'reservations'), ...(t.posts ? [pmsMany(t.posts, 'post', 'posts')] : [])]; return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]; };
  // What a connection has brought in so far, counted on the ledger: the three totals, then each kind, a press away from reading it.
  const pmsBrought = c => { const t = c.totals; if (!t || !t.kinds.length) return '';
    return '<div class="pmst"><p>' + Hx('SayOnTheLedgerFromThisConnection0oqj', "On the ledger from this connection: {}", '' + pmsHolds(t) + (c.last ? '<span class="dim"> ' + Hx('SayLastImport7emv', "· last import {}", '' + pmsAgo(c.last.at) + (c.last.state === 'done' ? '' : ' (' + esc(c.last.state) + ')')) + '</span>' : '')) + '</p><div class="pmschips">'
      + t.kinds.map(k => (k.opens ? '<button type="button" class="pmschip" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '" title="' + Hx('SayReadThem', "Read them") + '">' : '<a class="pmschip" href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">')
        + coverIcon(k.cover, 'cube') + '<b>' + n(k.n) + '</b>' + esc(k.name) + (k.opens ? '</button>' : '</a>')).join('') + '</div></div>'; };
  // What keeps a connection up to date is a loop (Shervin, 9 December): a post of its member's that names it and says when,
  // which the Loops app lists with every run and what it came to. The card names the loops that update it, says what the
  // last run came to, and starts a new one: a post with its lines in place, private to its writer, for them to publish.
  const pmsLoops = (c, loops) => !c.updates ? '' : '<p class="pmsev">' + pic('Loops', 'clock-rotate-left') + '<a class="u" href="' + urlOf('loops') + '"><b>' + esc(W('Loops')) + '</b></a>'
    + (loops.length ? loops.map(l => '<a class="tag" href="/' + esc(l.hashtag) + '">#' + esc(l.hashtag) + '</a><span class="dim">' + esc(l.ok ? l.says || l.cron : l.cron) + (l.paused ? ' · ' + Hx('SayPaused96st', "paused") : '') + (l.last ? ' · ' + esc(pmsAgo(l.last.at)) + ': ' + (l.last.state === 'none' && !l.last.said ? Hx('SayNothingToAddOrChange3v3k', "nothing to add or change") : l.last.state === 'trouble' ? Hx('SayNotDone8zc0', "not done: {}", esc(l.last.said)) : l.last.state === 'open' ? Hx('SayUnderWay6dc1', "under way: {}", esc(l.last.said)) : esc(l.last.said)) : '') + '</span>').join('')
      : '<span class="dim">' + Hx('SayNoLoopKeepsItUpToDateYetOnItsLineStartsOne9zk8', "No loop keeps it up to date yet. {} on its line starts one.", esc(W('NewLoop'))) + '</span>') + '</p>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-pmsloop]'); if (!b) return;
    e.preventDefault();
    draft = BLANK(); await composer();
    const ta = $('ta'); if (!ta) return;
    // every day at 10:00 UTC, private to its writer: theirs to change before they publish it
    ta.value = Tx('SayKeepUpToDate2ii2', "Keep @{} up to date", b.dataset.pmsloop) + '\n@' + (H('Loops') || 'Loops') + ' 0 10 * * *\n@' + b.dataset.pmsloop + (ME ? '\n;@' + ME.handle : '') + '\n';
    ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus();
  });
  // (The schedule a connection kept of its own, every hour or every day, gave way to loops. Its control is not drawn any more.)
  // Both ways (Shervin, 9 December): whether the PMS calls the moment something changes there, switched by the connection's
  // member; and what was changed on Mench that the PMS has not taken yet.
  const pmsBoth = c => !c.updates || (!c.calls && !c.changes) ? '' : '<p class="pmsev">'
    + (c.calls ? pic('PMSWebhook', 'lightbulb') + '<b>' + esc(W('PMSWebhook')) + '</b><span class="dim">'
      + (c.calls.asks && c.lines ? (!c.calls.on ? Hx('SayOffNewTextsAndCallsComeWhenYouPress6vch', "Off: new texts and calls come when you press {}.", esc(W('PMSUpdate'))) : c.calls.last ? Hx('SayOnAskedForNewTextsAndCallsEveryMinuteTheLast0g2g', "On: asked for new texts and calls every minute, the last time {}. {} threads with something new since the server started.", pmsAgo(c.calls.last), String(c.calls.read)) : Hx('SayOnAskedForNewTextsAndCallsEveryMinute4r6f', "On: asked for new texts and calls every minute."))
        : c.calls.asks ? (!c.calls.on ? Hx('SayOffNewMailComesWhenYouPress8up9', "Off: new mail comes when you press {}.", esc(W('PMSUpdate'))) : c.calls.last ? Hx('SayOnAskedForNewMailEveryMinuteTheLastTimeThrea2pvo', "On: asked for new mail every minute, the last time {}. {} threads with new mail since the server started.", pmsAgo(c.calls.last), String(c.calls.read)) : Hx('SayOnAskedForNewMailEveryMinute7amm', "On: asked for new mail every minute."))
        : !c.calls.on ? Hx('SayOffChangesComeWithItsLoopOrWhenYouPress6rot', "Off: changes come with its loop, or when you press {}.", esc(W('PMSUpdate')))
        : c.calls.last ? Hx('SayCallsSinceTheServerStartedTheLast2ob2', "{} calls since the server started, the last {}.", String(c.calls.count), pmsAgo(c.calls.last))
        : Hx('SayOnCallsTheMomentSomethingChangesThere1y6n', "On: {} calls the moment something changes there.", esc(c.pms ? c.pms.name : ''))) + '</span>' : '')
    + (c.changes && (c.changes.waiting || c.changes.refused) ? '<span>' + pic('PMSChanges', 'right-left') + ' ' + Hx('SayChangedHereWaitingToBeSentNotTaken0565', "Changed here: {} waiting to be sent, {} not taken.", String(c.changes.waiting), String(c.changes.refused)) + '</span>' : '') + '</p>';
  // The numbers of a messaging connection (Shervin, 9 December): each as its service holds it now, where what it receives
  // goes, and what of it is answered on Mench. Asked for when its member opens them, since that asks the service itself,
  // and kept while the page is open. Nothing at the service changes before a switch here is pressed and confirmed.
  const pmsNums = new Map();
  const pmsSwitch = (c, nu, what, x, label, note, may = true) => !x || !x.can ? '' : '<label class="pmsnsw' + (!may && !x.on ? ' off' : '') + '"><input type="checkbox" data-pmsline="' + esc(c.handle) + '" data-number="' + esc(nu.number) + '" data-what="' + what + '" data-goes="' + esc(x.goes || '') + '"' + (x.on ? ' checked' : '') + (!may && !x.on ? ' disabled' : '') + '><span>' + label + '</span>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</label>';
  const pmsLines = c => {
    const r = pmsNums.get(c.handle.toLowerCase()), h = esc(c.handle);
    const head = '<p class="pmsev">' + pic('PMSLines', 'comment') + '<b>' + esc(W('PMSLines')) + '</b><span class="dim">' + (r ? (r.numbers.length === 1 ? Hx('Say1Number5b74', "1 number") : Hx('SayNumbers3wde', "{} numbers", n(r.numbers.length))) : esc((word('PMSLines') || {}).about || '').split('. ')[0] + '.') + '</span>'
      + '<button type="button" class="u" data-pmsnums="' + h + '">' + (r ? Hx('SayReadAgain', "Read again") : Hx('SayShowItsNumbers', "Show its numbers")) + '</button></p>';
    if (!r) return '<div class="pmsnum">' + head + '</div>';
    const wa = r.app === 'whatsapp', may = r.may || {}, sw = !!may.switch && !!may.read;
    return '<div class="pmsnum">' + head
      // what its member gave it decides: its numbers at read and write to switch one over, its texts or chats at read for what arrives to be written, at read and write to send
      + (!may.switch ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayToSwitchANumberOverGiveReadAndWriteAboveThat8hwp', "To switch a number over, give {} Read and write above: that is what lets Mench change where a number answers.", '<b>' + esc(W('PhoneNumbers')) + '</b>') + '</p>'
        : !may.read ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayGiveReadAboveFirstWhatANumberReceivesWouldNo5egd', "Give {} Read above first: what a number receives would not be written here otherwise.", '<b>' + esc(r.kind || '') + '</b>') + '</p>' : '')
      + (wa && r.subscribed === false ? '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + Hx('SayMetaDoesNotCallYourAppForThisWhatsAppAccount835a', "Meta does not call your app{} for this WhatsApp account yet. In Meta for Developers, subscribe the app to this account with the messages field switched on. Until then nothing a number receives is passed on.", r.metaApp ? ' (' + esc(r.metaApp) + ')' : '') + '</span></p>' : '')
      + (r.numbers.length ? '<ul class="pmsnl">' + r.numbers.map(nu => '<li><span class="pmsnn"><b>' + esc(nu.number) + '</b>' + (nu.name && nu.name !== nu.number ? '<small class="dim">' + esc(nu.name) + '</small>' : '') + (wa && (nu.quality || nu.status) ? '<small class="dim">' + esc([nu.status, nu.quality ? Tx('SayQuality81qh', "quality {}", nu.quality) : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>'
          + (wa ? pmsSwitch(c, nu, 'chats', nu.chats, Hx('SayAnsweredOnMench05cy', "Answered on Mench"), nu.chats.on ? Hx('SayItsMessagesComeHereAsTheyArrive6o7w', "its messages come here as they arrive") : nu.chats.goes ? Hx('SayItsMessagesNowGoTo0j64', "its messages now go to {}", '<b>' + esc(nu.chats.goes) + '</b>') : '', sw)
              + pmsSwitch(c, nu, 'assistant', { can: true, on: nu.assistant.on }, pic('PMSAssistant', 'robot') + esc(W('PMSAssistant')), nu.assistant.on ? Hx('SayAnswersWith49le', "answers with {}", '<b>@' + esc(nu.assistant.app) + '</b>') + ' <button type="button" class="u" data-pmsaiset="' + h + '" data-number="' + esc(nu.number) + '">' + Hx('SayChange', "Change") + '</button>' : '', !!may.send)
            : pmsSwitch(c, nu, 'texts', nu.texts, Hx('SayTextsAnsweredOnMench632r', "Texts answered on Mench"), nu.texts.on ? Hx('SayTheyComeHereTheMomentTheyArrive7bt6', "they come here the moment they arrive") : nu.texts.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.texts.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), sw)
              + pmsSwitch(c, nu, 'calls', nu.calls, Hx('SayCallsAnsweredOnMench3jt9', "Calls answered on Mench"), nu.calls.on ? Hx('SayPassedOnTo1zf6', "passed on to {}", '<b>' + esc(nu.calls.to) + '</b>') : nu.calls.goes ? Hx('SayTheyNowGoTo0jty', "they now go to {}", '<b>' + esc(nu.calls.goes) + '</b>') : Hx('SayTheyAnswerNowhereYet5v55', "they answer nowhere yet"), sw))
          + '</li>').join('') + '</ul>' : '<p class="hint">' + Hx('SayThisAccountHoldsNoNumber8hp9', "This account holds no number.") + '</p>')
      + (!wa ? '<p class="hint">' + Hx('SayTextsAndCallsAreReadFromTwilioWhetherANumber0db8', "Texts and calls are read from Twilio whether a number is answered here or not: they follow within a minute. Answering a number on Mench brings them the moment they arrive, and lets it pass calls on to a phone.") + '</p>' : '') + '</div>';
  };
  async function pmsReadNums(handle, quiet) {
    const r = await get('/api/msg/lines?connection=' + encodeURIComponent(handle)).catch(() => null);
    if (!r || !r.ok) { if (!quiet) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    pmsNums.set(handle.toLowerCase(), r); return true;
  }
  const pmsLineOf = (handle, number) => ((pmsNums.get(handle.toLowerCase()) || {}).numbers || []).find(x => x.number === number) || null;
  async function pmsLineSet(body, done) {
    const r = await post('/api/msg/line', body).catch(() => null);
    if (!r || !r.ok) return (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    toast(done); await pmsReadNums(body.connection, true); render();
    return '';
  }
  // the window that sets what the assistant of a number is there for, and which of the member's AI apps answers
  function pmsAiOpen(handle, number) {
    const r = pmsNums.get(handle.toLowerCase()) || {}, nu = pmsLineOf(handle, number), apps = r.assistants || [];
    if (!nu) return;
    if (!apps.length) return toast(Tx('SayConnectAnAIAppWithYourOwnKeyFirstUnderTheAss0ri4', "Connect an AI app with your own key first, under {}: the assistant answers with it", W('AIApps')));
    dialog(W('PMSAssistant') + ': ' + number, pic('PMSAssistant', 'robot'), '<p class="hint">' + esc((word('PMSAssistant') || {}).about || '') + '</p>'
      + fl('pmsaiapp', Tx('SayAnsweredBy', "Answered by"), '<select class="field" id="pmsaiapp" name="app">' + apps.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === nu.assistant.app ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>', Hx('SayWithYourOwnKeyForItEveryAnswerIsCountedInYou9ixi', "With your own key for it: every answer is counted in your AI usage."))
      + fl('pmsaiabout', Tx('SayWhatItIsThereFor', "What it is there for"), '<textarea class="field" id="pmsaiabout" name="about" rows="8" maxlength="4000" required>' + esc(nu.assistant.about || '') + '</textarea>', Hx('SayWhatTheBusinessIsWhatTheAssistantMayAnswerAn79am', "What the business is, what the assistant may answer, and when a person takes over. It answers for the business alone: WhatsApp does not allow a general-purpose AI."))
      + dlgEnd(W('Save')), { pmsaiform: handle, number });
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !(f.matches('form[data-pmsaiform]') || f.matches('form[data-pmscallsto]'))) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
    sayIn(f, ''); btn.disabled = true;
    const bad = f.matches('form[data-pmsaiform]')
      ? await pmsLineSet({ connection: f.dataset.pmsaiform, number: f.dataset.number, what: 'assistant', on: true, app: f.app.value, about: f.about.value }, Tx('SayTheAssistantAnswers3rj9', "The assistant answers {}", f.dataset.number))
      : await pmsLineSet({ connection: f.dataset.pmscallsto, number: f.dataset.number, what: 'calls', on: true, to: f.to.value.trim(), confirmed: true }, Tx('SayCallsToAreAnsweredOnMench00am', "Calls to {} are answered on Mench", f.dataset.number));
    btn.disabled = false;
    if (bad) return sayIn(f, bad);
    $('dlg').close();
  });
  document.addEventListener('click', async e => {
    const show = e.target.closest('[data-pmsnums]'), set = e.target.closest('[data-pmsaiset]');
    if (set) return pmsAiOpen(set.dataset.pmsaiset, set.dataset.number);
    if (!show || show.disabled) return;
    show.disabled = true; const ok = await pmsReadNums(show.dataset.pmsnums); show.disabled = false;
    if (ok) render();
  });
  // a switch of one number: asked about first, since it changes where the number answers at its service
  document.addEventListener('change', async e => {
    const box = e.target; if (!box.matches || !box.matches('input[data-pmsline]')) return;
    const on = box.checked, what = box.dataset.what, number = box.dataset.number, h = box.dataset.pmsline, goes = box.dataset.goes || '';
    box.checked = !on;                                       // it shows what is so: turned once the service has taken the change
    if (what === 'assistant' && on) return pmsAiOpen(h, number);
    if (what === 'calls' && on) return dialog(Tx('SayCallsTo798v', "Calls to {}", number), pic('PMSCall', 'microphone'), '<p class="hint">' + (goes ? Hx('SayItsCallsNowGoToTheyStopGoingThereUntilYouSwi19nl', "Its calls now go to {}. They stop going there until you switch this back; what it answered at is kept, and put back then.", '<b>' + esc(goes) + '</b>') + ' ' : '') + Hx('SayACallToThisNumberIsPassedOnToThePhoneYouGive4doq', "A call to this number is passed on to the phone you give here, which sees who is calling. When nobody answers, the caller is told to send a text.") + '</p>'
      + fl('pmscallto', Tx('SayPassItsCallsOnTo', "Pass its calls on to"), '<input class="field" id="pmscallto" name="to" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 604 555 0123" required>', Hx('SayAPhoneNumberWithItsCountryCode0bey', "A phone number, with its country code."))
      + dlgEnd(Tx('SayAnswerOnMench1igd', "Answer on Mench")), { pmscallsto: h, number });
    const things = what === 'texts' ? Tx('SayTexts5bph', "texts") : what === 'calls' ? Tx('SayCalls42c1', "calls") : Tx('SayMessages9p5q', "messages");
    const yes = on ? (!goes || await sure(Tx('SayAnswerTheOfOnMench6qsf', "Answer the {} of {} on Mench?", things, number), Tx('SaySwitchOver', "Switch over"), Tx('SayTheyNowGoToThatStopsUntilYouSwitchThisBack47rr', "They now go to {}. That stops until you switch this back.", goes)))
      : await sure(what === 'assistant' ? Tx('SayStopTheAssistantOf8u4r', "Stop the assistant of {}?", number) : Tx('SayGiveTheOfBack43pn', "Give the {} of {} back?", things, number), what === 'assistant' ? Tx('SayStopIt', "Stop it") : Tx('SaySwitchBack', "Switch back"),
        what === 'assistant' ? Tx('SayPeopleWhoWriteToItAreAnsweredByAPersonAgain75s6', "People who write to it are answered by a person again.") : what === 'chats' ? Tx('SayItsMessagesGoWhereTheyWentBeforeItWasAnswere3sha', "Its messages go where they went before it was answered on Mench. Its assistant stops.") : Tx('SayTheyGoWhereTheyWentBeforeTheyWereAnsweredOnM3a8c', "They go where they went before they were answered on Mench."));
    if (!yes) return;
    box.disabled = true;
    const bad = await pmsLineSet({ connection: h, number, what, on, confirmed: true }, on ? Tx('SayIsAnsweredOnMench61k1', "{} is answered on Mench", number) : what === 'assistant' ? Tx('SayTheAssistantHasStopped', "The assistant has stopped") : Tx('SayIsSwitchedBack704k', "{} is switched back", number));
    box.disabled = false;
    if (bad) toast(bad);
  });
  const pmsEvery = (c, options) => !c.updates || !options.length ? '' : '<p class="pmsev"><label>' + pic('PMSUpdateSchedule', 'clock') + '<span>' + esc(W('PMSUpdateSchedule')) + '</span><select class="field" data-pmsevery="' + esc(c.handle) + '">'
    + '<option value=""' + (c.every ? '' : ' selected') + '>' + Hx('SayOnlyWhenIAsk1qtf', "Only when I ask") + '</option>' + options.map(o => '<option value="' + esc(o.handle) + '"' + (c.every === o.handle ? ' selected' : '') + '>' + esc(o.name) + '</option>').join('') + '</select></label>'
    + '<span class="dim">' + (c.every ? Hx('SayItUpdatesByItselfWhatChangedInThePMSIsWritte3xhg', "It updates by itself: what changed in the PMS is written, nothing else.") : Hx('SayItIsUpdatedOnlyWhenYouPressOrImportAgain5ule', "It is updated only when you press {} or import again.", (esc(W('PMSUpdate'))))) + (c.checked ? ' ' + Hx('SayLastLookedAt4lk4', "Last looked at {}.", pmsAgo(c.checked)) : '') + '</span></p>';
  const pmsRunLine = (run, handle) => {
    const live = run.state === 'running', mark = live ? '<span class="pmsdot"></span>' : icon(run.state === 'done' ? 'check' : 'circle-xmark'), what = run.how ? Tx('SayUpdate', "Update") : Tx('SayImport', "Import");
    const text = run.what === 'import'
      ? (live ? (run.how ? Tx('SayUpdating', "Updating") + (run.how === 'schedule' ? ' by itself' : '') : Tx('SayImporting', "Importing")) + ': ' + n(run.done) + ' of ' + n(run.of) + ' kinds, ' + n(run.requests) + ' requests, ' + n(run.chains) + ' chains written'
          + (run.again ? ' (taken up again after a restart)' : '') + (run.stopping ? ' ' + Tx('SayStoppingAfterThisPart5czz', "· stopping after this part…") : ' <button type="button" class="btn small line" data-pmsstop="' + esc(handle || '') + '">' + esc(W('PMSStop')) + '</button>')
        : run.state === 'done' ? Tx('SayFinishedAfterRequests5i94', "{} finished {}: {} after {} requests.", what, pmsAgo(run.finished), (run.chains ? n(run.chains) + ' chains written' : 'nothing had changed, so nothing was written'), n(run.requests))
        : run.state === 'stopped' ? Tx('SayStoppedAfterChainsWhatItWroteStaysAndTheNext4eaj', "{} stopped {} after {} chains. What it wrote stays, and the next one goes on from there.", what, pmsAgo(run.finished), n(run.chains))
        : esc(run.error || Tx('SayTheImportStopped', "The import stopped")))
      : (live ? Tx('SayReadingOfKindsRequestsSoFar4hf4', "Reading: {} of {} kinds, {} requests so far", n(run.done), n(run.of), n(run.requests))
        : run.state === 'done' ? Tx('SayPreviewFinishedAfterRequestsNothingWasWritte60m5', "Preview finished {} after {} requests. Nothing was written.", pmsAgo(run.finished), n(run.requests))
        : esc(run.error || Tx('SayThePreviewStopped', "The preview stopped")));
    return '<p class="pmsrun' + (run.state === 'failed' ? ' bad' : '') + '">' + mark + '<span>' + text + '</span></p>';
  };
  const pmsCopy = r => r.name + ': preview\n' + r.kinds.map(k => k.name + ': ' + (k.state === 'read' ? (k.exact ? '' : 'at least ') + k.total + (k.note ? ' (' + k.note + ')' : '') : k.note || k.state)
    + (k.est ? ' · would write about ' + k.est.users + ' users, ' + k.est.posts + ' posts, ' + k.est.links + ' links' + (pmsHeld(k.est.held, r) ? ' (' + pmsHeld(k.est.held, r) + ')' : '') : '')
    + (k.fields.length ? '\n  fields (of ' + k.sampled + ' read): ' + k.fields.map(f => f.path + ' ' + f.filled).join(', ') : '')).join('\n');
  // about what a kind would write: users, posts and links, as the import counts them
  // who holds what a run brings in, as its report names them: "@Site, @Company and @Member"
  const pmsHolders = r => { const hs = ((r && r.holders) || []).map(h => h.handle ? '@' + h.handle : h.name).filter(Boolean); return hs.length > 1 ? hs.slice(0, -1).join(', ') + ' and ' + hs[hs.length - 1] : hs[0] || 'its holders'; };
  // how many links go to each of them: "43 each to …" when they are the same number, as they are for anything new
  const pmsHeld = (held, r) => { const hs = (r && r.holders) || [], ns = (held || []).slice(0, hs.length); if (!ns.some(Boolean)) return '';
    return ns.every(x => x === ns[0]) ? n(ns[0]) + (ns.length > 1 ? ' each' : '') + ' to ' + pmsHolders(r) : ns.map((x, i) => n(x) + ' to ' + (hs[i].handle ? '@' + hs[i].handle : hs[i].name)).join(', '); };
  const pmsEst = (k, r) => !k.can ? (k.state === 'read' && k.total ? Tx('SayCountedOnlyItsImportIsNotBuiltYet7376', "Counted only: its import is not built yet") : '') : !k.est ? '' : (k.est.users || k.est.posts || k.est.links)
    ? '≈ ' + [k.est.users ? n(k.est.users) + (k.est.users === 1 ? ' user' : ' users') : '', k.est.posts ? n(k.est.posts) + (k.est.posts === 1 ? ' post' : ' posts') : '', k.est.links ? n(k.est.links) + (k.est.links === 1 ? ' link' : ' links') + (pmsHeld(k.est.held, r) ? ' (' + pmsHeld(k.est.held, r) + ')' : '') : ''].filter(Boolean).join(', ')
    : k.have ? Tx('SayOnTheLedgerAlreadyOnlyWhatChangedIsWritten3dv1', "On the ledger already: only what changed is written") : Tx('SayNothingToWrite', "Nothing to write");
  // What a pricing tool holds that no PMS connection of its company has brought in: it is left out, and named here so it can be looked into.
  const pmsLeft = k => !k.missing || !k.missing.length ? '' : '<p class="hint pmsfh">' + Hx('SayLeftOutNoPMSConnectionOfThisCompanyHasBrough7mh3', "{} left out: no PMS connection of this company has brought them in.", (n(k.left || k.missing.length))) + '</p><ul class="pmsf">'
    + k.missing.map(m => '<li><b>' + esc(m.name || '—') + '</b><span>' + esc([m.where, m.pms].filter(Boolean).join(' · ')) + '</span></li>').join('') + ((k.left || 0) > k.missing.length ? '<li><span>' + Hx('SayAndMore9k2r', "and {} more", (n(k.left - k.missing.length))) + '</span></li>' : '') + '</ul>';
  const pmsTicked = (handle, r) => { const off = pmsOff.get(String(handle).toLowerCase()) || new Set(); return r.kinds.filter(k => k.can && k.state === 'read' && !off.has(k.handle)); };
  const pmsSum = (handle, r) => { const ks = pmsTicked(handle, r), sum = key => ks.reduce((t, k) => t + ((k.est || {})[key] || 0), 0);
    const held = ((r && r.holders) || []).map((h, i) => ks.reduce((t, k) => t + (((k.est || {}).held || [])[i] || 0), 0));
    return ks.some(k => !k.required) ? Hx('SayWhatIsTickedComesToAboutUsersPostsAndLinksOn3byb', "What is ticked comes to about {} users, {} posts and {} links on the ledger, written as @{} and kept to its readers.", '<b>' + (n(sum('users'))) + '</b>', '<b>' + (n(sum('posts'))) + '</b>', '<b>' + (n(sum('links'))) + '</b>', esc(handle))
      + (pmsHeld(held, r) ? ' ' + Hx('SayOfThoseLinksPlaceWhatItBringsInUnderTheConne78em', "Of those links, {} place what it brings in under the connection.", '<b>' + (esc(pmsHeld(held, r))) + '</b>') : '') : Tx('SayNothingIsTicked0ba2', "Nothing is ticked."); };
  function pmsHtml(handle, r) {
    if (r.run.what === 'import') return pmsImportHtml(handle, r);
    const open = pmsOpened.get(String(handle).toLowerCase()) || new Set(), off = pmsOff.get(String(handle).toLowerCase()) || new Set(), done = r.run.state === 'done';
    const row = k => { const count = k.state === 'read' ? (k.exact ? '' : '≥ ') + n(k.total) : k.state === 'reading' ? '…' : k.state === 'waiting' ? '' : '—';
      const tick = '<span class="pmsck">' + (k.can && k.state === 'read' ? '<input type="checkbox" data-pmstick="' + esc(handle) + '" data-kind="' + esc(k.handle) + '"' + (off.has(k.handle) ? '' : ' checked') + ' aria-label="' + Hx('SayImport4ffu', "Import {}", esc(k.name)) + '">' : '') + '</span>';
      const head = tick + '<span class="pmsk">' + coverIcon(k.cover, 'cube') + '<a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + esc(k.name) + '</a></span><span class="pmsn">' + count + '</span><span class="pmsw dim">' + esc([k.note, k.state === 'read' ? pmsEst(k, r) : ''].filter(Boolean).join(' · ')) + '</span>';
      return k.fields.length ? '<details data-k="' + esc(k.handle) + '"' + (open.has(k.handle) ? ' open' : '') + '><summary>' + head + '</summary><p class="hint pmsfh">' + Hx('SayFilledInTheRead5t2s', "{} filled in the {} read:", '' + n(k.fields.length) + (k.fields.length === 1 ? ' ' + Hx('SayField94rn', "field") : ' ' + Hx('SayFields0sva', "fields")), n(k.sampled)) + '</p><ul class="pmsf">' + k.fields.map(f => '<li><code>' + esc(f.path) + '</code><span>' + Hx('SayOf0d97', "{} of {}", n(f.filled), n(k.sampled)) + '</span></li>').join('') + '</ul>' + pmsLeft(k) + '</details>'
        : '<div class="pmsrow' + (k.state === 'refused' || k.state === 'failed' ? ' off' : '') + '">' + head + '</div>'; };
    return pmsRunLine(r.run, handle) + '<div class="pmsks">' + r.kinds.filter(k => !k.required).map(row).join('') + '</div>'
      + (done ? '<div class="pmsgo"><p class="hint" data-pmssum="' + esc(handle) + '">' + pmsSum(handle, r) + '</p><button type="button" class="btn" data-pmsimport="' + esc(handle) + '"' + (pmsTicked(handle, r).some(k => !k.required) ? '' : ' disabled') + '>' + pic('PMSImport', 'arrow-right') + esc(W('PMSImport')) + '</button></div>'
        + '<p class="hint">' + Hx('SayEverythingIsTickedUntickWhatYouDoNotWantAndW5me7', "Everything is ticked: untick what you do not want, and what stays ticked is brought in, in full. Counts and the names of fields only were kept: no value.") + ' <button type="button" class="u" data-pmscopy="' + esc(handle) + '">' + Hx('SayCopyThisReport', "Copy this report") + '</button></p>' : '');
  }
  // An import as far as it has come: each kind with what was read, written new, found already there, changed and left as it was.
  function pmsImportHtml(handle, r) {
    const live = r.run.state === 'running', sum = key => r.kinds.reduce((t, k) => t + (k[key] || 0), 0), t = r.totals;
    const said = k => [k.made ? n(k.made) + ' new' + (k.posts && k.posts !== k.made ? ' (in ' + n(k.posts) + ' posts)' : '') : '', k.matched ? n(k.matched) + ' already on the ledger' : '', k.changed ? n(k.changed) + ' changed' : '', k.same ? n(k.same) + ' unchanged' : '', k.failed ? n(k.failed) + ' failed' : '', k.gone ? n(k.gone) + ' no longer in the PMS' : '', k.left ? n(k.left) + ' left out' : ''].filter(Boolean).join(', ');
    const row = k => '<div class="pmsrow' + (k.state === 'refused' || k.state === 'failed' ? ' off' : '') + '"><span class="pmsck">' + (k.state === 'done' ? icon('check') : k.state === 'reading' ? '<span class="pmsdot"></span>' : k.state === 'waiting' ? '' : icon('circle-xmark')) + '</span>'
      + '<span class="pmsk">' + coverIcon(k.cover, 'cube') + '<a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + esc(k.name) + '</a></span><span class="pmsn">' + (k.state === 'waiting' ? '' : n(k.read) + (live && k.state === 'reading' && k.total ? ' / ' + n(k.total) : '')) + '</span>'
      + '<span class="pmsw dim">' + esc(k.note || said(k) || (k.state === 'done' ? Tx('SayNothingThere', "Nothing there") : '')) + (k.opens && !live && (k.made || k.same || k.changed || k.matched) ? ' · <button type="button" class="u" data-pmsbrowse="' + esc(handle) + '" data-kind="' + esc(k.handle) + '">' + Hx('SayReadThem', "Read them") + '</button>' : '') + '</span></div>' + pmsLeft(k);
    return pmsRunLine(r.run, handle) + '<div class="pmsks">' + r.kinds.map(row).join('') + '</div>'
      + (live ? '' : '<p class="hint">' + Hx('SayNewAlreadyOnTheLedgerChangedUnchangedWritten0e03', "{} new, {} already on the ledger, {} changed, {} unchanged{}. Written as {}, kept to its readers.{} From here on it stays in step by itself.", '<b>' + (n(sum('made'))) + '</b>', '<b>' + (n(sum('matched'))) + '</b>', '<b>' + (n(sum('changed'))) + '</b>', '<b>' + (n(sum('same'))) + '</b>', (sum('failed') ? Hx('SayFailed08db', ", {} failed", '<b>' + (n(sum('failed'))) + '</b>') : ''), '<a href="/@' + esc(handle) + '">@' + esc(handle) + '</a>', (t ? ' ' + Hx('SayThisConnectionNowHolds7px0', "This connection now holds {}.", pmsHolds(t)) : '')) + '</p>');
  }
  function pmsDraw(handle, r) {
    if (!r || !r.run) return;
    pmsKept.set(String(handle).toLowerCase(), r);
    const box = pmsBox(handle);
    if (box) box.innerHTML = pmsHtml(handle, r);
    pmsSay(handle, r.run);
  }
  // which kinds a reader opened: remembered, so the same ones stand open when the report is drawn again
  document.addEventListener('toggle', e => {
    const d = e.target, box = d.closest && d.closest('.pmsr');
    if (!box || !d.matches('.pmsks details')) return;
    const key = box.id.replace(/^pmsr-/, ''), set = pmsOpened.get(key) || new Set();
    if (d.open) set.add(d.dataset.k); else set.delete(d.dataset.k);
    pmsOpened.set(key, set);
  }, true);
  // a kind ticked or unticked in a preview: remembered while the page is open, and the sum under the list follows
  document.addEventListener('change', async e => {
    const pick = e.target;
    if (pick.matches && pick.matches('input[data-pmslive]')) {      // live updates: the PMS is given this connection's address to call, or told to stop
      pick.disabled = true;
      const r = await post('/api/pms/live', { connection: pick.dataset.pmslive, on: pick.checked }).catch(() => null);
      if (!r || !r.ok) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return render();
    }
    if (pick.matches && pick.matches('select[data-pmsevery]')) {      // the schedule of a connection: written on the ledger as it is chosen
      const r = await post('/api/pms/schedule', { connection: pick.dataset.pmsevery, every: pick.value }).catch(() => null);
      if (!r || !r.ok) { toast((r && r.error) || Tx('SayTheScheduleWasNotSet', "The schedule was not set")); return render(); }
      toast(r.every ? Tx('SayNowUpdatesByItself3la3', "@{} now updates by itself", pick.dataset.pmsevery) : Tx('SayIsUpdatedOnlyWhenYouAsk6mhk', "@{} is updated only when you ask", pick.dataset.pmsevery)); return render();
    }
    const i = e.target; if (!i.matches || !i.matches('input[data-pmstick]')) return;
    const key = i.dataset.pmstick.toLowerCase(), set = pmsOff.get(key) || new Set(), r = pmsKept.get(key);
    if (i.checked) set.delete(i.dataset.kind); else set.add(i.dataset.kind);
    pmsOff.set(key, set);
    const box = pmsBox(i.dataset.pmstick), line = box && box.querySelector('[data-pmssum]'), go = box && box.querySelector('[data-pmsimport]');
    if (r && line) line.innerHTML = pmsSum(i.dataset.pmstick, r);
    if (r && go) go.disabled = !pmsTicked(i.dataset.pmstick, r).some(k => !k.required);
  });
  async function pmsReport(handle) {
    const r = await ask('/api/pms/report?connection=' + encodeURIComponent(handle));
    if (!r || !r.ok) return;
    pmsDraw(handle, r);
    clearTimeout(pmsTimer);
    const key = String(handle).toLowerCase(), live = !!(r.run && r.run.state === 'running');
    if (live && r.run.what === 'import') pmsLive.add(key);
    if (live && pmsHere()) pmsTimer = setTimeout(() => pmsReport(handle), 2000);
    else if (pmsLive.delete(key) && pmsHere()) render();      // an import just ended: the page is drawn again with what the connection now holds
  }
  // What a connection brought in of one kind, opened for its member: thirty at a time, each with every value it holds.
  async function pmsBrowse(handle, kind, skip, into) {
    const r = await ask('/api/pms/objects?connection=' + encodeURIComponent(handle) + '&kind=' + encodeURIComponent(kind) + '&skip=' + (skip || 0));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayTheyCouldNotBeRead', "They could not be read"));
    const chips = (list, title) => list.length ? '<div class="pmschips">' + list.map(o => '<a class="pmschip" href="/@' + esc(o.handle) + '" data-glance="@' + esc(o.handle) + '">' + coverIcon(o.cover, 'cube') + esc(title ? o.title || o.name : o.name) + '</a>').join('') + '</div>' : '';
    const one = o => '<details class="pmso"><summary><b>' + esc(o.title || (o.post ? '#' + o.post : '@' + o.handle)) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</summary>'
      + (o.post && o.text ? '<div class="pmswords">' + esc(o.text) + '</div>' : '') + '<dl>'
      + o.values.map(v => '<dt>' + coverIcon(v.cover, '') + esc(v.name) + '</dt><dd>' + esc(v.value) + '</dd>').join('') + '</dl>' + chips(o.chosen) + chips(o.tied, true)
      + (r.sets && !o.post ? '<p class="pmsset"><button type="button" class="btn small" data-pmsset="' + esc(handle) + '" data-listing="' + esc(o.handle) + '" data-title="' + esc(o.title || '@' + o.handle) + '" data-kind="' + esc(kind) + '">' + pic('PMSChangePrices', 'chart-bar') + esc(W('PMSChangePrices')) + '</button></p>' : '')
      + (o.post ? '<p class="hint">' + Hx('SayOnTheLedgerAsThePostItsWordsAreReadThereByIt7r55', "On the ledger as the post {}: its words are read there by its readers alone, you among them.", '<a href="/' + esc(o.post) + '">#' + esc(o.post) + '</a>' + (o.under && o.under.length ? Hx('SayWhichNames0671', ", which names {}", (o.under.map(pmsAt).join(', '))) : '')) + '</p></details>'
        : '<p class="hint">' + Hx('SayOnTheLedgerAsWhatItIsCalledAndEveryValueAbov4wav', "On the ledger as {}: what it is called and every value above are private values there, shown here for you.", '<a href="/@' + esc(o.handle) + '">@' + esc(o.handle) + '</a>' + (o.under && o.under.length ? Hx('SayUnder5zep', ", under {}", (o.under.map(pmsAt).join(' and '))) : '')) + '</p></details>');
    const more = r.more ? '<button type="button" class="btn line small" data-pmsmore="' + esc(handle) + '" data-kind="' + esc(kind) + '" data-skip="' + ((skip || 0) + r.rows.length) + '">' + esc(W('SeeMore')) + '</button>' : '';
    if (into) { into.insertAdjacentHTML('beforebegin', r.rows.map(one).join('')); if (r.more) into.dataset.skip = (skip || 0) + r.rows.length; else into.remove(); return; }
    dialog(r.kind.name, coverIcon(r.kind.cover, 'cube'), '<p class="hint">' + icon('lock') + ' ' + Hx('SayBroughtInByNewestFirstReadByWhoeverMadeTheCo6292', "Brought in by @{}, newest first. Read by whoever made the connection and by the members of the company it imports for.", esc(handle)) + '</p><div class="pmsobjs">' + (r.rows.length ? r.rows.map(one).join('') + more : empty(Tx('SayNothingHere', "Nothing here"), Tx('SayThisConnectionHasBroughtInNoneOfThese30c9', "This connection has brought in none of these."))) + '</div>' + dlgEnd(''));
  }
  // Test Cases: Run Again checks every case afresh; Copy What Failed puts the cases that did not pass, each with what it
  // found, on the clipboard as plain text, for whoever will put them right.
  let tcFresh = false, tcKept = null;
  document.addEventListener('click', async e => {
    const again = e.target.closest('[data-tcagain]'), copy = e.target.closest('[data-tccopy]');
    if (again) { if (again.disabled) return; again.disabled = true; tcFresh = true; return render(); }
    if (copy && tcKept) {
      const lines = tcKept.groups.flatMap(g => g.cases.filter(c => !c.ok).map(c => '- ' + g.name + ' › ' + c.name + ' (@' + c.handle + '): ' + c.says));
      const text = SITE.name + ', ' + W('TestCases') + ', ' + new Date(tcKept.at).toISOString() + ': ' + tcKept.failed + ' of ' + tcKept.total + ' do not pass\n' + lines.join('\n');
      try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (err) { toast('Copying is not allowed here'); }
    }
  });
  // Occupancy (Shervin, 9 December, 12:46 pm): the listings the member's pricing tools price, read from them as they stand,
  // from the least booked over the next 30 days. A tag narrows them (the pricing tool's or the PMS's), and so does Syncing
  // Only. Each is shown beside its user on the ledger, with what the PMS and the pricing tool say of it. Nothing is written.
  let pmsOcc = { tag: '', syncing: true }, pmsOccAuto = false;      // what the window was last asked; whether /connectors?occupancy=… has opened it once on this visit
  const pmsPct = v => v === null || v === undefined ? '—' : (Math.round(v * 10) / 10) + '%';
  const pmsMoney = v => v === null || v === undefined ? '' : Number(v).toLocaleString();
  const pmsDay = d => d ? new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString([], { dateStyle: 'medium' }) : '';
  function pmsOccRow(x, i, r) {
    const f = k => (r.fields[k] || {}).name || k, yes = v => v === 'Yes' ? icon('check') : v === 'No' ? icon('xmark') : '';
    const occ = '<span class="pmsoccn' + (x.occupancy !== null && x.market !== null && x.occupancy < x.market ? ' low' : '') + '">' + esc(pmsPct(x.occupancy)) + '</span>'
      + '<small>' + Hx('SayMarket9ovb', "market {}", esc(pmsPct(x.market))) + (x.mpi !== null ? ' ' + Hx('SayMPI0lgf', "· MPI {}", (esc(String(x.mpi)))) : '') + ' · ' + Hx('SayNext7Days807a', "next 7 days {}", esc(pmsPct(x.occupancy7))) + (x.adjusted ? ' · ' + Hx('SayAdjusted1fn7', "adjusted") : '') + '</small>';
    const who = x.listing ? '<a href="/@' + esc(x.listing.handle) + '" data-glance="@' + esc(x.listing.handle) + '"><b>' + esc(x.listing.title || x.name || '@' + x.listing.handle) + '</b></a> <small>@' + esc(x.listing.handle) + '</small>'
      : '<b>' + esc(x.name || '—') + '</b> <small class="bad">' + Hx('SayNotOnTheLedgerNoPMSConnectionOfItsCompanyBro1sve', "not on the ledger: no PMS connection of its company brought it in") + '</small>';
    const pms = x.listing && (x.listing.active || x.listing.listed) ? '<span>' + esc((r.fields.Active || {}).name || '') + ' ' + (yes(x.listing.active) || esc(x.listing.active || '—')) + ' · ' + esc((r.fields.Listed || {}).name || '') + ' ' + (yes(x.listing.listed) || esc(x.listing.listed || '—')) + '</span>' : '';
    const tool = '<span>' + esc(x.app) + ': ' + (x.syncing ? Hx('SaySyncing0wlz', "syncing") : '<b class="bad">' + Hx('SayNotSyncing9s7d', "not syncing") + '</b>') + (x.hidden ? ' · ' + Hx('SayHidden3ijj', "hidden") : '') + (x.pushedAt ? ' · ' + Hx('SayPricesSent113k', "prices sent {}", esc(pmsAgo(x.pushedAt))) : '') + '</span>';
    const prices = x.base !== null || x.min !== null || x.max !== null ? '<span>' + [[f('BasePrice'), x.base], [f('MinPrice'), x.min], [f('MaxPrice'), x.max], [f('RecommendedBasePrice'), x.recommended]].filter(p => p[1] !== null).map(p => esc(p[0]) + ' ' + esc(pmsMoney(p[1]))).join(' · ') + (x.currency ? ' ' + esc(x.currency) : '') + '</span>' : '';
    const booked = '<span>' + (x.lastBooked ? Hx('SayLastBooked13e2', "Last booked {}", esc(pmsDay(x.lastBooked))) : Hx('SayNoLastBookingGiven', "No last booking given")) + (x.pickup7 !== null ? ' · ' + Hx('SayBookedInTheLast7Days717h', "{} booked in the last 7 days", n(x.pickup7)) : '') + (x.pickup30 !== null ? ' · ' + Hx('SayInTheLast304uom', "{} in the last 30", n(x.pickup30)) : '') + '</span>';
    const tags = [...x.tags.map(t => ({ t, from: x.app })), ...x.pmsTags.filter(t => !x.tags.some(u => u.toLowerCase() === t.toLowerCase())).map(t => ({ t, from: 'PMS' }))];
    return '<li class="pmsocc"><span class="pmsocci">' + (i + 1) + '</span><div class="pmsoccm">' + occ + '</div><div class="pmsoccb"><div>' + who + (x.listing && x.name && x.name !== x.listing.title ? ' <small>' + Hx('SayCallsIt9yv3', "{} calls it {}", esc(x.app), esc(x.name)) + '</small>' : '') + '</div>'
      + '<div class="pmsocct">' + [pms, tool, prices, booked].filter(Boolean).join('') + '</div>'
      + (tags.length ? '<div class="pmschips">' + tags.map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.t) + '" title="' + esc(t.from) + '">' + icon('tag') + esc(t.t) + '</button>').join('') + '</div>' : '') + '</div></li>';
  }
  async function pmsOccOpen(want, fresh) {
    pmsOcc = { tag: String(want.tag || '').trim(), syncing: want.syncing !== false };
    const r = await ask('/api/pms/occupancy?tag=' + encodeURIComponent(pmsOcc.tag) + '&syncing=' + (pmsOcc.syncing ? '1' : '0') + (fresh ? '&fresh=1' : ''));
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayHowBookedTheListingsAreCouldNotBeRead', "How booked the listings are could not be read"));
    const conns = r.connections.map(c => '<li>' + coverIcon(c.cover, 'link') + ' <a href="/@' + esc(c.handle) + '">@' + esc(c.handle) + '</a>: '
      + (c.error ? '<span class="bad">' + esc(c.error) + '</span>' : Hx('SayReadFromOfThemOnTheLedgerRead5jlp', "{} read from {}, {} of them on the ledger, read {}", n(c.read), esc(c.app), n(c.met), esc(pmsAgo(c.at))) + (c.adjusted ? ' · ' + Hx('SayItsAccountGivesAdjustedOccupancyWhichCountsB78cw', "its account gives adjusted occupancy, which counts blocked nights out") : '')) + '</li>').join('');
    const tagList = '<datalist id="pmsocctags">' + r.tags.map(t => '<option value="' + esc(t.name) + '">').join('') + '</datalist>';
    const none = pmsOcc.tag && !r.shown ? '<p class="hint">' + Hx('SayNoListingHasTheTagTheTagsTheyHave7519', "No listing has the tag {}{}. The tags they have:", '<b>' + esc(pmsOcc.tag) + '</b>', pmsOcc.syncing ? ' ' + Hx('SayAndIsSyncing55vh', "and is syncing") : '') + '</p><div class="pmschips">'
      + r.tags.slice(0, 60).map(t => '<button type="button" class="pmschip" data-pmsocctag="' + esc(t.name) + '">' + icon('tag') + esc(t.name) + ' <small>' + n(t.pricing + t.pms) + '</small></button>').join('') + '</div>' : '';
    dialog(W('PMSOccupancy'), pic('PMSOccupancy', 'chart-bar'), '<p class="hint">' + esc((word('PMSOccupancy') || {}).about || '') + '</p>'
      + '<div class="pmsoccq"><input class="field" type="search" name="tag" list="pmsocctags" value="' + esc(pmsOcc.tag) + '" placeholder="' + Hx('SayAnyTag', "Any tag") + '" aria-label="' + esc((r.fields.ListingTags || {}).name || Tx('SayTag', "Tag")) + '" autocomplete="off">' + tagList
      + '<label class="pmsoccs"><input type="checkbox" name="syncing"' + (pmsOcc.syncing ? ' checked' : '') + '> ' + Hx('SaySyncingOnly', "Syncing only") + '</label><button type="submit" class="btn small">' + Hx('SayShow', "Show") + '</button>'
      + '<button type="button" class="btn small line" data-pmsoccfresh title="' + Hx('SayAskEachPricingToolAgainNow', "Ask each pricing tool again now") + '">' + icon('redo') + '</button></div>'
      + '<ul class="pmsoccc">' + conns + '</ul>'
      + '<p class="pmsoccsum">' + Hx('SayOfListingsFromTheLeastBookedOverTheNext30Day7l3e', "{} of {} listings{}{}, from the least booked over the next 30 days.", '<b>' + n(r.shown) + '</b>', n(r.total), pmsOcc.tag ? ' ' + Hx('SayTagged1wrd', "tagged {}", '<b>' + esc(pmsOcc.tag) + '</b>') : '', pmsOcc.syncing ? ' ' + Hx('SayThatAreSyncing9i9v', "that are syncing") : '') + '</p>'
      + (none || (r.rows.length ? '<ol class="pmsoccl">' + r.rows.map((x, i) => pmsOccRow(x, i, r)).join('') + '</ol>' : ''))
      + '<p class="hint">' + icon('lock') + ' ' + Hx('SayReadFromThePricingToolsJustNowOrInTheLastTen0ipn', "Read from the pricing tools just now or in the last ten minutes, and written nowhere. A listing's name and status open here for you from the connection that brought it in.") + '</p>' + dlgEnd(''), { pmsoccform: '1' });
  }
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('form[data-pmsoccform]')) return;
    e.preventDefault();
    pmsOccOpen({ tag: f.elements.tag.value, syncing: f.elements.syncing.checked });
  });
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-pmsocc]'), tag = e.target.closest('[data-pmsocctag]'), fresh = e.target.closest('[data-pmsoccfresh]');
    if (open) { if (open.disabled) return; open.disabled = true; pmsOccOpen(pmsOcc).finally(() => { open.disabled = false; }); return; }
    if (tag) { e.preventDefault(); return pmsOccOpen({ tag: tag.dataset.pmsocctag, syncing: pmsOcc.syncing }); }
    if (fresh) { e.preventDefault(); const f = fresh.closest('form'); fresh.disabled = true; return pmsOccOpen({ tag: f ? f.elements.tag.value : pmsOcc.tag, syncing: f ? f.elements.syncing.checked : pmsOcc.syncing }, true); }
  });
  // A pricing tool's settings for one listing (Shervin, 9 December): asked for when the window opens, and changed in two
  // steps. The first shows what the tool holds right now; the second shows the change, old beside new, and only there, by
  // an administrator, is it sent. Then the tool is read again and the window says what it took.
  let pmsSet = null;                                          // the listing whose settings are open: { conn, listing, title, kind, set, typed, seen }
  const pmsSaid = v => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : v;
  const pmsSetHead = () => [W('PMSChangePrices') + ': ' + pmsSet.title, pic('PMSChangePrices', 'chart-bar')];
  // the changes an administrator approved for it before, as the ledger keeps them: who, when and what
  const pmsChanged = list => !list || !list.length ? '' : '<details class="pmsph"><summary>' + pic('PMSPriceChanges', 'list-check') + '<span>' + esc(W('PMSPriceChanges')) + '</span><b>' + n(list.length) + '</b></summary>'
    + list.map(c => '<div class="pmsphi"><small>' + (c.by && c.by.handle ? '<a class="u" href="/@' + esc(c.by.handle) + '" data-glance="@' + esc(c.by.handle) + '">@' + esc(c.by.handle) + '</a> · ' : '') + pmsAgo(c.at) + '</small>' + c.lines.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>').join('') + '</details>';
  async function pmsSetOpen(conn, listing, title, kind, typed) {
    const r = await post('/api/pms/settings', { connection: conn, listing }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayItsSettingsCouldNotBeAskedFor', "Its settings could not be asked for"));
    pmsSet = { conn, listing, title, kind, typed: typed || {} };
    const was = h => (typed && typed[h.key] !== undefined ? typed[h.key] : h.value);
    const field = (h, i) => h.sets === 'flag'
      ? fl('pmsp' + i, h.name, '<select class="field" id="pmsp' + i + '" name="' + esc(h.key) + '" data-was="' + esc(h.value) + '">' + (h.value ? '' : '<option value=""></option>') + ['Yes', 'No'].map(o => '<option' + (was(h) === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>')
      : fl('pmsp' + i, h.name, '<input class="field" id="pmsp' + i + '" name="' + esc(h.key) + '" inputmode="decimal" autocomplete="off" maxlength="12" value="' + esc(was(h)) + '" data-was="' + esc(h.value) + '">');
    const rest = r.holds.filter(h => !h.sets && h.value);
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsWhatHoldsForThisListingRightNowChangeW43iz', "This is what {} holds for this listing right now. Change what you want, then review it. Nothing is sent until an administrator confirms the change.", esc(r.app)) + '</p>'
      + r.holds.filter(h => h.sets).map(field).join('')
      + (rest.length ? '<dl class="pmspdl">' + rest.map(h => '<dt>' + coverIcon(h.cover, '') + esc(h.name) + '</dt><dd>' + esc(pmsSaid(h.value)) + '</dd>').join('') + '</dl>' : '')
      + pmsChanged(r.changes) + dlgEnd(Tx('SayReviewTheChange', "Review the change")), { pmssetform: conn });
  }
  // the change, old beside new: nothing has been sent, and only an administrator is offered the button that sends it
  function pmsSetReview(r) {
    pmsSet.seen = Object.fromEntries(r.review.map(c => [c.key, c.from]));
    dialog(...pmsSetHead(), '<p class="hint">' + Hx('SayThisIsTheChangeAsItWouldBeSentToNothingHasBe9css', "This is the change as it would be sent to {}. Nothing has been sent.", esc(r.app)) + '</p>'
      + '<table class="pmspt"><thead><tr><td></td><th>' + Hx('SayNow', "Now") + '</th><th>' + Hx('SayAfter', "After") + '</th></tr></thead><tbody>' + r.review.map(c => '<tr><th>' + coverIcon(c.cover, '') + esc(c.name) + '</th><td>' + esc(c.from || '—') + '</td><td><b>' + esc(c.to) + '</b></td></tr>').join('') + '</tbody></table>'
      + (r.may ? '<p class="hint">' + icon('arrow-right') + ' ' + Hx('SaySendingItChangesItselfForThisListingAtOnceMe611w', "Sending it changes {} itself, for this listing, at once. Mench then reads the listing again, and the ledger takes what {} holds.", esc(r.app), esc(r.app)) + '</p>'
        : '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyAnAdministratorSendsAChangeAskOneToOpenT1m76', "Only an administrator sends a change. Ask one to open this listing here and confirm it.") + '</p>')
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-pmssetback>' + Hx('SayChangeIt', "Change it") + '</button>' + (r.may ? '<button type="button" class="btn" data-pmssetsend>' + Hx('SaySendTo0w8o', "Send to {}", esc(r.app)) + '</button>' : '') + '</div>', {});
  }
  // what the tool took, read back from it, and what it did not
  function pmsSetSent(r) {
    const p = pmsSet;
    dialog(...pmsSetHead(), (r.took.length ? '<p class="pmsrun">' + icon('check') + '<span>' + Hx('SayTookTheChangeAndTheLedgerHoldsItNow9gje', "{} took the change, and the ledger holds it now.", esc(r.app)) + '</span></p><ul class="pmspl">' + r.took.map(c => '<li>' + esc(c.name) + ': ' + esc(c.from || '—') + ' → <b>' + esc(c.to) + '</b></li>').join('') + '</ul>' : '')
      + (r.kept.length ? '<p class="pmsrun bad">' + icon('circle-xmark') + '<span>' + (r.unread ? Hx('SayItWasSentButCouldNotBeReadAfterwardsPressUpd3r3b', "It was sent, but {} could not be read afterwards. Press Update on the connection to bring in what it holds.", esc(r.app)) : Hx('SayDidNotTakeThis835n', "{} did not take this:", esc(r.app))) + '</span></p><ul class="pmspl">'
        + r.kept.map(c => r.unread ? '<li>' + Hx('SayWasAskedFor339f', "{}: {} was asked for", esc(c.name), esc(c.to)) + '</li>' : '<li>' + Hx('SayWasAskedForAndItHolds5w8d', "{}: {} was asked for, and it holds {}", esc(c.name), esc(c.to), (esc(c.holds || '—'))) + '</li>').join('') + '</ul>' : '')
      + (r.errors && r.errors.length ? '<p class="hint">' + Hx('SaySaid29zt', "{} said: {}", esc(r.app), (esc(r.errors.join(' · ')))) + '</p>' : '') + pmsChanged(r.changes)
      + '<div class="dlgbtns"><button type="button" class="btn line" data-pmsbrowse="' + esc(p.conn) + '" data-kind="' + esc(p.kind) + '">' + Hx('SayBackToTheListings', "Back to the listings") + '</button></div>', {});
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmssetform]') || !pmsSet) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const set = {}, typed = {};
    for (const i of f.querySelectorAll('[data-was]')) { const v = i.value.trim(); typed[i.name] = v; if (v !== i.dataset.was) set[i.name] = v; }
    if (!Object.keys(set).length) return sayIn(f, Tx('SayNothingIsChangedYet', "Nothing is changed yet"));
    if (Object.values(set).some(v => !v)) return sayIn(f, Tx('SayAPriceCannotBeLeftEmpty', "A price cannot be left empty"));
    sayIn(f, ''); go.disabled = true;
    const r = await post('/api/pms/settings', { connection: pmsSet.conn, listing: pmsSet.listing, set }).catch(() => null);
    go.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || 'That did not reach the server. Try again');
    if (!r.review.length) return sayIn(f, Tx('SayNothingWouldChangeItAlreadyHoldsThis6v6z', "Nothing would change: it already holds this"));
    pmsSet.set = set; pmsSet.typed = typed;
    pmsSetReview(r);
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-pmsset]'), back = e.target.closest('[data-pmssetback]'), send = e.target.closest('[data-pmssetsend]');
    if (open) { if (open.disabled) return; open.disabled = true; await pmsSetOpen(open.dataset.pmsset, open.dataset.listing, open.dataset.title, open.dataset.kind); open.disabled = false; return; }
    if (back && pmsSet) return pmsSetOpen(pmsSet.conn, pmsSet.listing, pmsSet.title, pmsSet.kind, pmsSet.typed);
    if (send && pmsSet) {
      if (send.disabled) return; send.disabled = true;
      const f = send.closest('form'), p = pmsSet, r = await post('/api/pms/settings', { connection: p.conn, listing: p.listing, set: p.set, seen: p.seen, confirmed: true }).catch(() => null);
      if (!r || !r.ok) { send.disabled = false; return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerOpenThisListingAgain0y3h', "That did not reach the server. Open this listing again to see what it holds now")); }
      pmsSetSent(r);
    }
  });
  // The company a connection imports for: searched by name among the users of the ledger, and one chosen. The ones the
  // member belongs to come first; an administrator may choose any other and is placed under it; anyone else may not.
  const pmsCompanyField = () => '<div class="pmsco" data-pmsco><span class="pmscolabel">' + esc(W('PMSCompanyOf')) + '</span><input type="hidden" name="company" data-pmscoval>'
    + '<div class="pmscochosen" data-pmscochosen hidden></div>'
    + '<input class="field" type="search" data-pmscoq placeholder="' + Hx('SaySearchForTheCompanyByItsName', "Search for the company by its name") + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SaySearchForTheCompanyByItsName', "Search for the company by its name") + '">'
    + '<div class="pmscol" data-pmscolist aria-live="polite"></div><small>' + Hx('SayWhatThisConnectionBringsInIsPlacedUnderThisC4km6', "What this connection brings in is placed under this company, and the members of the company read it too. It cannot be changed once something is imported.") + '</small></div>';
  let pmsCoAsked = 0;
  async function pmsCompanySearch(box) {
    const input = box.querySelector('[data-pmscoq]'), list = box.querySelector('[data-pmscolist]'), asked = ++pmsCoAsked;
    const r = await get('/api/pms/companies?q=' + encodeURIComponent(input.value.trim())).catch(() => null);
    if (asked !== pmsCoAsked || !list.isConnected) return;      // a later search has been asked since
    if (!r || !r.ok) { list.innerHTML = '<p class="hint">' + esc((r && r.error) || Tx('SayTheCompaniesCouldNotBeRead', "The companies could not be read")) + '</p>'; return; }
    list.innerHTML = r.companies.length ? r.companies.map(c => '<button type="button" class="pmscoi" data-pmscopick="' + esc(c.handle) + '" data-name="' + esc(c.name) + '" data-cover="' + esc(c.cover) + '" data-belongs="' + (c.belongs ? '1' : '') + '"' + (c.can ? '' : ' disabled') + '>'
        + '<span class="pmscoic">' + (coverIcon(c.cover, '') || avatar({ cover: c.cover, name: c.name })) + '</span><span><b>' + esc(c.name) + '</b> <small>@' + esc(c.handle) + '</small><small>' + (c.belongs ? Hx('SayYouBelongToIt', "You belong to it") : c.can ? Hx('SayYouAreNotUnderItYetChoosingItPlacesYouThere088v', "You are not under it yet: choosing it places you there") : Hx('SayYouDoNotBelongToItAnAdministratorPlacesYouUn7trb', "You do not belong to it: an administrator places you under it first")) + '</small></span></button>').join('')
      : '<p class="hint">' + (r.typed ? Hx('SayNoUserIsCalledThatACompanyIsAUserOnTheLedger0bti', "No user is called that. A company is a user on the ledger: an administrator makes one with New User.") : Hx('SayTypeTheNameOfTheCompanyTheOnesYouBelongToAre45cz', "Type the name of the company. The ones you belong to are offered first.")) + '</p>';
  }
  document.addEventListener('input', e => {
    const input = e.target.closest && e.target.closest('[data-pmscoq]'); if (!input) return;
    clearTimeout(input._t); input._t = setTimeout(() => pmsCompanySearch(input.closest('[data-pmsco]')), 220);
  });
  document.addEventListener('focusin', e => { const input = e.target.closest && e.target.closest('[data-pmscoq]'); if (input && !input.closest('[data-pmsco]').querySelector('[data-pmscolist]').innerHTML) pmsCompanySearch(input.closest('[data-pmsco]')); });
  document.addEventListener('click', e => {
    const pick = e.target.closest('[data-pmscopick]'), clear = e.target.closest('[data-pmscoclear]'), box = (pick || clear) && (pick || clear).closest('[data-pmsco]');
    if (!box) return;
    const chosen = box.querySelector('[data-pmscochosen]'), input = box.querySelector('[data-pmscoq]'), list = box.querySelector('[data-pmscolist]'), val = box.querySelector('[data-pmscoval]');
    if (clear) { val.value = ''; chosen.hidden = true; chosen.innerHTML = ''; input.hidden = false; list.hidden = false; input.focus(); return; }
    if (pick.disabled) return;
    val.value = pick.dataset.pmscopick;
    chosen.innerHTML = '<span class="pmschip">' + (coverIcon(pick.dataset.cover, '') || avatar({ cover: pick.dataset.cover, name: pick.dataset.name })) + '<b>' + esc(pick.dataset.name) + '</b>@' + esc(pick.dataset.pmscopick) + '</span> <button type="button" class="u" data-pmscoclear>' + Hx('SayChange', "Change") + '</button>'
      + (pick.dataset.belongs ? '' : '<small>' + Hx('SayYouAreNotUnderYetSavingPlacesYouUnderItAsAnA89yb', "You are not under @{} yet. Saving places you under it, as an administrator may.", esc(pick.dataset.pmscopick)) + '</small>');
    chosen.hidden = false; input.hidden = true; list.hidden = true;
    const form = box.closest('form'); if (form) sayIn(form, '');      // what was missing is there now
  });
  // Choose the company of a connection made before one was asked for.
  // Before a preview (Shervin, 8 December, 11:06 pm): everything the PMS offers, each ticked, with all or none in one press.
  // Only what stays ticked is previewed, and then imported. The account itself is not listed: it is always brought in.
  function pmsChoose(handle) {
    const c = ((pmsSeen && pmsSeen.connections) || []).find(x => x.handle.toLowerCase() === String(handle).toLowerCase()), p = c && c.pms ? ((pmsSeen.pmss || []).find(x => x.handle === c.pms.handle) || {}) : {}, kinds = p.kinds || [];
    if (kinds.length < 2) return pmsPreview(handle, null);      // nothing to choose between: a pricing tool is read for its listings alone
    dialog(W('PMSPreview') + ': ' + (c.name || handle), pic('PMSPreview', 'eye'), '<p class="hint">' + Hx('SayTickWhatToPreviewAndImportFromItsAccountDeta1upe', "Tick what to preview and import from {}. Its account details are always brought in.", esc(c.pms.name)) + '</p>'
      + '<p class="pmspickall"><button type="button" class="btn line small" data-pmsall="1">' + Hx('SaySelectAll', "Select all") + '</button><button type="button" class="btn line small" data-pmsall="0">' + Hx('SayNone', "None") + '</button><span class="dim" data-pmscount></span></p>'
      + '<div class="pmspick">' + kinds.map(k => '<label class="pmspk"><input type="checkbox" name="kind" value="' + esc(k.handle) + '" checked>' + coverIcon(k.cover, 'cube') + '<span><b>' + esc(k.name) + '</b>' + (k.about ? '<small>' + esc(k.about) + '</small>' : '') + '</span></label>').join('') + '</div>'
      + dlgEnd(W('PMSPreview')), { pmspick: handle });
    pmsChosen($('dlg').querySelector('form'));
  }
  const pmsChosen = f => { const all = f.querySelectorAll('input[name=kind]'), on = f.querySelectorAll('input[name=kind]:checked').length, out = f.querySelector('[data-pmscount]'); if (out) out.textContent = Tx('SayOfChosen4zi0', "{} of {} chosen", on, all.length); if (on) sayIn(f, ''); };
  async function pmsPreview(handle, kinds) {
    const r = await post('/api/pms/preview', kinds ? { connection: handle, kinds } : { connection: handle }).catch(() => null);
    if (!r || !r.ok) return (r && r.error) || Tx('SayThePreviewDidNotStart', "The preview did not start");
    pmsOff.delete(String(handle).toLowerCase());                 // a new preview starts with everything it reads ticked
    pmsOpenUp(handle); pmsSay(handle, r.run);                    // a preview opens what stands under the connection's line
    const box = pmsBox(handle); if (box) box.innerHTML = pmsRunLine(r.run, handle);
    pmsReport(handle);
    return '';
  }
  document.addEventListener('change', e => { const i = e.target; if (i.matches && i.matches('form[data-pmspick] input[name=kind]')) pmsChosen(i.closest('form')); });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmspick]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const kinds = [...f.querySelectorAll('input[name=kind]:checked')].map(i => i.value);
    if (!kinds.length) return sayIn(f, Tx('SayTickAtLeastOneThingToPreview', "Tick at least one thing to preview"));
    go.disabled = true;
    const bad = await pmsPreview(f.dataset.pmspick, kinds);
    go.disabled = false;
    if (bad) return sayIn(f, bad);
    $('dlg').close();
  });
  function pmsCompanyOpen(handle, name) {
    dialog(W('PMSCompanyOf') + ': ' + name, coverIcon((word('PMSCompanyOf') || {}).cover, 'user'), '<p class="hint">' + esc((word('PMSCompanyOf') || {}).about || '') + '</p>' + pmsCompanyField() + dlgEnd(W('PMSCompanyOf')), { pmscoform: handle });
    const q = document.querySelector('#dlg [data-pmscoq]'); if (q) q.focus();
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmscoform]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    if (!f.company.value) return sayIn(f, Tx('SaySearchForTheCompanyAndChooseIt', "Search for the company and choose it"));
    sayIn(f, ''); go.disabled = true;
    const r = await post('/api/pms/company', { connection: f.dataset.pmscoform, company: f.company.value }).catch(() => null);
    if (!r || !r.ok) { sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); go.disabled = false; return; }
    $('dlg').close(); toast(Tx('SayImportsFor0flz', "@{} imports for @{}", f.dataset.pmscoform, r.company.handle)); render();
  });
  // AI Usage, a range of the member's own (Shervin, 9 December): the custom choice opens two dates, and showing them puts
  // them in the address, where the page reads its range from
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ucustom]'); if (!b) return;
    const f = document.querySelector('form[data-udates]'); if (!f) return;
    f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
    if (!f.hidden) f.querySelector('input').focus();
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-udates]')) return;
    e.preventDefault();
    const from = f.from.value, to = f.to.value;
    if (!from || !to) return toast(Tx('SayChooseBothDates', "Choose both dates"));
    if (from > to) return toast(Tx('SayTheFirstDateComesBeforeTheSecond', "The first date comes before the second"));
    go(urlOf('usage') + '?from=' + from + '&to=' + to, true);
  });
  // The shelf of connectors (Shervin, 11 December): every connector the ledger lists, of every group, drawn as the apps
  // are. The filter opens on All Connectors and narrows to a group; the box finds one by its name; 24 show at a time,
  // with the next page a press away. The pointer on one fades it under a plus: pressing it opens its window to add a
  // connection. The ones Mench reads from today come first, then by name.
  const CN_PAGE = 24;
  let cnAll = [], cnGroups = [], cnQ = '', cnG = '', cnP = 0;
  function cnSet(r, ag, aiG) {
    const by = new Map(), groups = [];
    const put = (g, it) => { const had = by.get(it.key); if (had) { if (g && !had.groups.includes(g.handle)) had.groups.push(g.handle); return; } by.set(it.key, { ...it, groups: g ? [g.handle] : [], find: (it.name + ' ' + it.handle + (g ? ' ' + g.name : '')).toLowerCase() }); };
    const ai = g => { for (const a of (ag ? ag.agents : [])) put(g, { key: 'a:' + a.handle, handle: a.handle, name: a.name, cover: a.cover, ai: true, connectable: !!a.key.can, rank: a.key.can ? 0 : 2, about: '' }); };
    for (const g of (r && r.groups) || []) {
      if (g.born === 'aimodels') { if (ag) { groups.push(g); ai(g); } continue; }
      groups.push(g);
      for (const h of g.apps) { const p = r.pmss.find(x => x.handle === h); if (p) put(g, { key: 'p:' + p.handle, handle: p.handle, name: p.name, cover: p.cover, ai: false, connectable: !!p.connectable, rank: p.reads ? 0 : p.connectable ? 1 : 2, about: p.about || '' }); }
    }
    if (ag && !groups.some(g => g.born === 'aimodels')) { groups.unshift(aiG); ai(aiG); }
    for (const p of (r && r.pmss) || []) put(null, { key: 'p:' + p.handle, handle: p.handle, name: p.name, cover: p.cover, ai: false, connectable: !!p.connectable, rank: p.reads ? 0 : p.connectable ? 1 : 2, about: p.about || '' });      // one no group lists
    cnAll = [...by.values()].sort((x, y) => x.rank - y.rank || x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
    cnGroups = groups.map(g => ({ handle: g.handle, name: g.name, n: cnAll.filter(x => x.groups.includes(g.handle)).length })).filter(g => g.n);
    if (cnG && !cnGroups.some(g => g.handle === cnG)) cnG = '';
  }
  const cnBar = () => '<div class="cnbar">'
    + (cnGroups.length > 1 ? '<label class="cnpick">' + icon('link') + '<select id="cng" aria-label="' + Hx('SayShowWhichConnectors', "Show which connectors") + '"><option value="">' + Hx('SayAllConnectors44cw', "All Connectors") + ' (' + n(cnAll.length) + ')</option>' + cnGroups.map(g => '<option value="' + esc(g.handle) + '"' + (g.handle === cnG ? ' selected' : '') + '>' + esc(g.name) + ' (' + n(g.n) + ')</option>').join('') + '</select>' + icon('chevron-down') + '</label>' : '')
    + '<label class="appqin cnqin">' + pic('Search', 'search') + '<input id="cnq" type="search" placeholder="' + Hx('SaySearchConnectors', "Search connectors") + '" aria-label="' + Hx('SaySearchConnectors', "Search connectors") + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label></div>';
  function cnShelf() {
    const words = cnQ.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const hits = cnAll.filter(x => (!cnG || x.groups.includes(cnG)) && words.every(w => x.find.includes(w)));
    const pages = Math.max(1, Math.ceil(hits.length / CN_PAGE)); cnP = Math.min(Math.max(0, cnP), pages - 1);
    const add = Tx('SayAddConnection076m', "Add Connection"), ask = Tx('SayRequestConnection4jej', "Request Connection"), not = Tx('SayCannotBeConnectedYet', "Cannot be connected yet");
    const say = x => (!x.connectable ? not : x.ai || x.rank === 0 ? add : ask) + ': ' + x.name;      // (rank 0: Mench reads from it today)
    const tile = x => '<button type="button" class="app cnt' + (x.connectable ? '' : ' off') + '" ' + (!x.connectable ? 'data-pmswait' : x.ai ? 'data-aiopen' : 'data-pmsopen') + '="' + esc(x.handle) + '" title="' + esc(say(x)) + '" aria-label="' + esc(say(x)) + '">'
      + '<span class="appic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + (x.connectable ? '<span class="cnplus" aria-hidden="true">' + icon('plus') + '</span>' : '') + '</span><b>' + esc(x.name) + '</b></button>';
    if (!hits.length) return '<p class="appnone dim cnnone">' + Hx('SayNoConnectorIsCalledThat3b99', "No connector is called that.") + '</p>';
    return '<div class="shelf cnshelf">' + hits.slice(cnP * CN_PAGE, (cnP + 1) * CN_PAGE).map(tile).join('') + '</div>'
      + (pages > 1 ? '<nav class="cnpages" aria-label="' + Hx('SayPagesOfConnectors', "Pages of connectors") + '"><button type="button" class="btn small line" data-cnpage="-1"' + (cnP ? '' : ' disabled') + '>' + icon('chevron-left') + '<span>' + Hx('SayPrevious', "Previous") + '</span></button>'
        + '<span class="dim" aria-live="polite">' + Hx('SayPageOf3lh9', "Page {} of {}", n(cnP + 1), n(pages)) + ' · ' + n(hits.length) + '</span>'
        + '<button type="button" class="btn small line" data-cnpage="1"' + (cnP < pages - 1 ? '' : ' disabled') + '><span>' + Hx('SayNext', "Next") + '</span>' + icon('chevron-right') + '</button></nav>' : '');
  }
  const cnDraw = () => { const at = $('cnshelf'); if (at) at.innerHTML = cnShelf(); };
  // a connector's picture that does not load (its maker's icon is fetched from the maker's own address): its first letter stands in, as for an app with no picture
  document.addEventListener('error', e => { const t = e.target, tile = t && t.tagName === 'IMG' && t.classList.contains('cvi') ? t.closest('.cnt') : null; if (!tile) return; const b = tile.querySelector('b'); t.outerHTML = avatar({ cover: '', name: b ? b.textContent : '' }); }, true);
  // once the page stands: what was typed is in its box again, and the box is ready to type in
  const cnReady = focus => () => { const b = $('cnq'); if (!b) return; b.value = cnQ; const d = $('dlg'); if (focus && !(d && d.open) && document.activeElement === document.body && matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); };      // (not on a phone, where its keyboard would cover the shelf)
  document.addEventListener('input', e => { if (e.target.id !== 'cnq') return; cnQ = e.target.value; cnP = 0; cnDraw(); });
  document.addEventListener('change', e => { if (e.target.id !== 'cng') return; cnG = e.target.value; cnP = 0; cnDraw(); });
  document.addEventListener('click', e => {
    const pg = e.target.closest && e.target.closest('[data-cnpage]');
    if (pg) { e.preventDefault(); cnP += Number(pg.dataset.cnpage) || 0; cnDraw(); const bar = document.querySelector('.cnbar'); if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' }); return; }
    const wait = e.target.closest && e.target.closest('.cnt[data-pmswait]');
    if (wait) { e.preventDefault(); pmsWait(wait.dataset.pmswait); }
  });
  // An app the ledger lists that cannot be connected yet: what it is and what it waits for, in the ledger's own words
  function pmsWait(handle) {
    const p = pmsSeen && pmsSeen.pmss.find(x => x.handle === handle);
    if (!p) return;
    dialog(p.name, coverIcon(p.cover, 'link'), '<p class="say">' + esc(p.about || Tx('SayCannotBeConnectedYet', "Cannot be connected yet")) + '</p>'
      + '<p class="hint">' + icon('link') + ' <a href="/@' + esc(p.handle) + '" data-glance="@' + esc(p.handle) + '">@' + esc(p.handle) + '</a></p>' + dlgEnd(), {});
  }
  function pmsOpen(handle) {
    const p = pmsSeen && pmsSeen.pmss.find(x => x.handle === handle);
    if (!p || !p.connectable) return;
    const verb = p.reads ? W('PMSConnect') : Tx('SayRequest', "Request");      // an app with no connector yet is asked for
    dialog(verb + ' ' + p.name, coverIcon(p.cover, 'link'),
      '<p class="hint">' + esc(p.where || p.about) + '</p>'
      + (p.reads ? '' : '<p class="hint pmsinitsay">' + pic('ConnectorRequests', 'clock') + ' <span>' + (p.asked
        ? Hx('SayHasBeenRequestedAndItsConnectorIsNotBuiltYet9a8y', "{} has been requested and its connector is not built yet. Your request joins the others: this connection starts working once it is built.", esc(p.name))
        : Hx('SayIsNotConnectedToMenchYetYoursWouldBeTheFirst5j04', "{} is not connected to Mench yet. Yours would be the first request: it goes to an administrator to review and have its connector built. This connection then starts working.", esc(p.name))) + '</span></p>')
      + fl('pmsname', Tx('SayNameOfThisConnection', "Name of this connection"), '<input class="field" id="pmsname" name="name" maxlength="60" placeholder="' + (p.example ? esc(p.example) : esc(p.name) + ' ' + Hx('SayCanada', "Canada")) + '" autocomplete="off" required>', Tx('SayYouCanConnectSeveralAccountsOfOneAppTheNameT2ecf', "You can connect several accounts of one app: the name tells them apart."))
      + pmsCompanyField()
      + '<p class="hint">' + icon('home') + ' ' + Hx('SayItWillBelongToPlacedUnderTheCompanyAboveAndY1dk6', "It will belong to {}: placed under @{}, the company above and you. Everything it imports is placed under the connection itself.", (esc(pmsSiteOf().name)), (esc(pmsSiteOf().handle))) + '</p>'
      + (p.signs ? '<p class="hint pmsret">' + icon('link') + ' <span>' + Hx('SayReturnAddressToListInItsApplicationAuthorize5jmg', "Return address to list in its application (authorized redirect URI): {}", '<code>' + (esc(/^https?:/.test(p.returns) ? p.returns : location.origin + p.returns)) + '</code>') + '</span></p>' : '')
      + p.asks.map((a, i) => fl('pmsv' + i, a.name, '<input class="field" id="pmsv' + i + '" name="v' + i + '" data-field="' + esc(a.handle) + '" type="' + (a.secret ? 'password' : 'text') + '" maxlength="' + (Number(a.most) || 400) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"' + (a.optional ? '' : ' required') + '>', esc(a.about) + (a.optional ? ' ' + Hx('SayOptional72u3', "Optional.") : ''))).join('')
      // a mailbox asks how far back to go (Shervin, 9 December): a day, a week, or a month at the most
      + (p.back ? '<fieldset class="pmsback"><legend>' + Hx('SayHowFarBackShouldIGo8g2b', "How far back should I go?") + '</legend>' + p.back.map(d => '<label><input type="radio" name="back" value="' + d + '" required><span>' + (d === 1 ? Hx('Say1Day0k2j', "1 day") : d === 7 ? Hx('Say1Week8i14', "1 week") : d === 30 ? Hx('Say1Month20j8', "1 month") : Hx('SayDays8xns', "{} days", esc(d))) + '</span></label>').join('') + '<small>' + (p.lines ? Hx('SayTextsAndCallsSinceThenAreBroughtInWhenItIsCo5pif', "Texts and calls since then are brought in when it is connected. What comes after follows by itself.") : Hx('SayMailSinceThenIsBroughtInOnceYouHaveSignedInN0ga1', "Mail since then is brought in once you have signed in. New mail then follows by itself.")) + '</small></fieldset>' : '')
      + (p.reads && p.kinds && p.kinds.length ? '<fieldset class="pmsel pmself"><legend>' + Hx('SayWhatShouldItSync552j', "What should it sync?") + '</legend><small class="dim">' + Hx('SayEachStartsAtTheMostMenchCanDoWithItReadAndWr1kiz', "Each starts at the most Mench can do with it: read and write where it can change it at the app, read where it can only read. Lower any of them now, or at any time later. Once connected, it is brought in and kept in step by itself.") + '</small>'
        + p.kinds.map(k => '<label class="pmselr"><span class="pmseli">' + coverIcon(k.cover, 'cube') + '</span><span class="pmseln"><b>' + esc(k.name) + '</b><small>' + esc(k.about || '') + '</small></span>' + pmsPermPick(k, k.sends ? 'write' : 'read', 'name="perm" data-kind="' + esc(k.handle) + '"') + '</label>').join('') + '</fieldset>' : '')
      + (p.signs ? '<p class="hint">' + icon('lock') + ' ' + (p.kinds && p.kinds.some(k => k.sends)
          ? Hx('SayKeptAsAPrivateValueAsSoonAsItIsSentYouAreThe397p', "Kept as a private value as soon as it is sent. You are then taken to {} to sign in as the mailbox: no password of it is ever seen here. With Read and write, an AI app you ask can propose an email, and it is sent from the mailbox only once you approve it; with Read it is only read. Nothing in it is changed or removed.", esc(p.name))
          : Hx('SayKeptAsAPrivateValueAsSoonAsItIsSentYouAreThe2zxc', "Kept as a private value as soon as it is sent. You are then taken to {} to sign in as the mailbox: no password of it is ever seen here, and it is read only, never sent from or changed.", esc(p.name))) + '</p>' : p.reads ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayTriedWithFirstThenKeptAsAPrivateValueWhatYou3we5', "Tried with {} first, then kept as a private value. What you gave it to read is then brought in, and kept in step from there on.", esc(p.name)) + '</p>'
        : '<p class="hint">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsKeptAsAPrivateValueAsSoonAsItI7uqd', "What you enter is kept as a private value as soon as it is sent, for when the connector is built. It is not tried with {} until then, so a mistake in it will not show before.", esc(p.name)) + '</p>')
      + dlgEnd(verb), { pmsform: p.handle });
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pmsform]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (go.disabled) return;
    const values = {}; for (const i of f.querySelectorAll('[data-field]')) values[i.dataset.field] = i.value.trim();
    if (!f.name.value.trim()) return sayIn(f, Tx('SayGiveTheConnectionAName', "Give the connection a name"));
    if (!f.company.value) return sayIn(f, Tx('SaySearchForTheCompanyThisConnectionImportsForA43z5', "Search for the company this connection imports for, and choose it"));
    if ([...f.querySelectorAll('[data-field][required]')].some(i => !i.value.trim())) return sayIn(f, Tx('SayFillInEveryField', "Fill in every field"));
    const pms = pmsSeen && pmsSeen.pmss.find(x => x.handle === f.dataset.pmsform), called = pms ? pms.name : f.dataset.pmsform;
    sayIn(f, ''); go.disabled = true; const was = go.textContent; go.textContent = pms && !pms.reads ? Tx('SaySendingYourRequest1lgj', "Sending your request…") : Tx('SayCheckingWith3wj2', "Checking with {}…", called);
    try {
      const back = f.querySelector('input[name=back]:checked');
      if (f.querySelector('input[name=back]') && !back) { go.disabled = false; go.textContent = was; return sayIn(f, Tx('SaySayHowFarBackToGo', "Say how far back to go")); }
      const permissions = {}; for (const sel of f.querySelectorAll('select[name=perm]')) permissions[sel.dataset.kind] = sel.value;      // what it may do with each kind its app holds
      const today = new Date(), day = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');      // the member's own day: a first request is reviewed the day it was made
      const r = await post('/api/pms/connect', { pms: f.dataset.pmsform, name: f.name.value.trim(), company: f.company.value, values, permissions, day, ...(back ? { back: Number(back.value) } : {}) });
      for (const i of f.querySelectorAll('[data-field]')) i.value = '';      // what was typed is not kept on the page a moment longer than it takes to send
      if (!r.ok) { sayIn(f, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); go.disabled = false; go.textContent = was; return; }
      if (r.signin) { go.textContent = Tx('SayTakingYouToSignIn7rel', "Taking you to sign in…"); location.href = r.signin; return; }      // on to the app's maker, to sign in there: it sends the member back to Connectors
      if (r.connection && r.reads !== false) pmsWide.add(String(r.connection).toLowerCase());      // its details stand open, so what is being brought in shows as it goes
      $('dlg').close(); toast(r.reads === false ? (r.first ? Tx('SayIsInitiatingYourRequestForWentToAnAdministra051w', "@{} is initiating. Your request for {} went to an administrator to review", r.connection, called) : Tx('SayIsInitiatingItStartsWorkingOnceTheConnectorF89ao', "@{} is initiating. It starts working once the connector for {} is built", r.connection, called)) : Tx('SayIsConnected20we', "@{} is connected", r.connection) + (r.account ? ' ' + Tx('SayTo8yns', "to {}", r.account) : '')); render();
    } catch (err) { sayIn(f, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); go.disabled = false; go.textContent = was; }
  });
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-pmsopen]'), look = e.target.closest('[data-pmspreview]'), rm = e.target.closest('[data-pmsremove]'), copy = e.target.closest('[data-pmscopy]');
    const go = e.target.closest('[data-pmsimport]'), halt = e.target.closest('[data-pmsstop]'), read = e.target.closest('[data-pmsbrowse]'), more = e.target.closest('[data-pmsmore]'), fresh = e.target.closest('[data-pmsupdate]');
    if (fresh) {
      if (fresh.disabled) return; fresh.disabled = true;
      const r = await post('/api/pms/update', { connection: fresh.dataset.pmsupdate }).catch(() => null);
      fresh.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayTheUpdateDidNotStart', "The update did not start"));
      pmsOpenUp(fresh.dataset.pmsupdate); pmsSay(fresh.dataset.pmsupdate, r.run);
      const box = pmsBox(fresh.dataset.pmsupdate); if (box) box.innerHTML = pmsRunLine(r.run, fresh.dataset.pmsupdate);
      return pmsReport(fresh.dataset.pmsupdate);
    }
    if (open) return pmsOpen(open.dataset.pmsopen);
    const sign = e.target.closest('[data-pmssignin]');
    if (sign) { if (sign.disabled) return; sign.disabled = true; const r = await post('/api/pms/signin', { connection: sign.dataset.pmssignin }).catch(() => null); if (!r || !r.ok || !r.signin) { sign.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } location.href = r.signin; return; }
    const co = e.target.closest('[data-pmscompany]'); if (co) return pmsCompanyOpen(co.dataset.pmscompany, co.dataset.name || co.dataset.pmscompany);
    if (read) return pmsBrowse(read.dataset.pmsbrowse, read.dataset.kind, 0);
    if (more) { if (more.disabled) return; more.disabled = true; await pmsBrowse(more.dataset.pmsmore, more.dataset.kind, Number(more.dataset.skip) || 0, more); more.disabled = false; return; }
    if (go) {
      const had = pmsKept.get(go.dataset.pmsimport.toLowerCase()); if (!had || go.disabled) return;
      const kinds = pmsTicked(go.dataset.pmsimport, had).map(k => k.handle);      // what it will write is said beside the button, and an import can be stopped: it is not asked twice
      go.disabled = true;
      const r = await post('/api/pms/import', { connection: go.dataset.pmsimport, kinds }).catch(() => null);
      if (!r || !r.ok) { go.disabled = false; return toast((r && r.error) || Tx('SayTheImportDidNotStart', "The import did not start")); }
      const box = pmsBox(go.dataset.pmsimport); if (box) box.innerHTML = pmsRunLine(r.run, go.dataset.pmsimport);
      return pmsReport(go.dataset.pmsimport);
    }
    if (halt) { halt.disabled = true; const r = await post('/api/pms/stop', { connection: halt.dataset.pmsstop }).catch(() => null); if (!r || !r.ok) toast((r && r.error) || Tx('SayItCouldNotBeStopped', "It could not be stopped")); return pmsReport(halt.dataset.pmsstop); }
    if (copy) { const had = pmsKept.get(copy.dataset.pmscopy.toLowerCase()); if (had) { try { await navigator.clipboard.writeText(pmsCopy(had)); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayCopyingIsNotAllowedHere', "Copying is not allowed here")); } } return; }
    if (look) { if (!look.disabled) pmsChoose(look.dataset.pmspreview); return; }
    const every = e.target.closest('[data-pmsall]');
    if (every) { for (const i of every.closest('form').querySelectorAll('input[name=kind]')) i.checked = every.dataset.pmsall === '1'; pmsChosen(every.closest('form')); return; }
    if (rm) {
      if (!(await sure(Tx('SayRemove0tja', "Remove {}?", rm.dataset.name), W('PMSRemove'), Tx('SayItStopsSyncingAndItsCredentialsAndTokenAreVo4air', "It stops syncing, and its credentials and token are voided. What it brought in stays on the ledger.")))) return;
      const r = await post('/api/pms/remove', { connection: rm.dataset.pmsremove, confirmed: true }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayItWasNotRemoved', "It was not removed"));
      toast(Tx('SayWasRemoved6f33', "{} was removed", rm.dataset.name)); render();
    }
  });

  /* ---------- the words of the page: Alt and a click on any of them opens its user on the ledger ---------- */
  document.addEventListener('click', e => {
    if (!e.altKey || e.button || !e.target || !e.target.closest) return;
    const el = e.target, flat = s => String(s || '').replace(/\s+/g, ' ').trim(), near = el.closest('button, a, label, p, li, h1, h2, h3, th, td, summary, small, b, span, div');
    // what was pressed: the words under the pointer, what its element says to a screen reader, then the element whole
    const range = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null, under = range && range.startContainer && range.startContainer.nodeType === 3 ? range.startContainer.textContent : '';
    const tries = [under, el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('placeholder'), el.textContent, near && near.textContent].map(flat).filter(Boolean);
    const said = [...SAID].flatMap(([handle, name]) => [[handle, flat(name)], [handle, flat(name.replace(/<\/?[a-z]+>/g, ''))]]);      // as it is named, and as it reads when its <b> and <i> are drawn
    let found = '';
    for (const t of tries) { const hit = said.find(([, name]) => name === t); if (hit) { found = hit[0]; break; } }
    if (!found) for (const t of tries) {
      const hit = said.find(([, name]) => name.includes('{}') && new RegExp('^' + name.split('{}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$').test(t));
      if (hit) { found = hit[0]; break; }
    }
    if (!found) return;
    e.preventDefault(); e.stopPropagation();
    go('/@' + found);
  }, true);

  /* ---------- shell and routing ---------- */
  function route() {
    const path = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '');
    if (!path) return ['home'];
    if (path.startsWith('@')) return ['user', path.slice(1)];
    const [first, second] = path.split('/'), spelled = '/' + first.toLowerCase();
    for (const view of PAGES) if (spelled === urlOf(view)) return [view === 'list' ? 'sheet' : view, second || ''];      // an app, at the handle the ledger gives it
    return ['post', first];
  }
  // The menu has no Home: the logo at its top leads there, and on the home page itself the logo steps aside for the page's own.
  // Every entry stands for a user on the ledger and is named, drawn and addressed by it: Search is @Search, the stats page
  // is @stats, leaving is @logout. [the page in this code, the user on the ledger, an icon of the small free set]
  const NAV = [['explore', 'Search', 'search'], ['notifications', 'Notifications', 'bell'], ['messages', 'Messages', 'comment'], ['saved', 'saved', 'bookmark'], ['tasks', 'tasks', 'check'], ['apps', 'apps', 'grid']];      // the stats are an app among the others (Shervin, 7 December)      // Feed is in Apps only, for now (Shervin, 8 December); a member who follows it has it in their menu
  const OUT = ['logout', 'logout', 'arrow-left'];
  /* The menu folds to its icons, and it stays as the reader left it on every page (Shervin, 11 December, 12:28 pm): open
     stays open and folded stays folded whichever entry is opened, Tasks and Messages among them. Only its own control
     changes it. A small screen shows it folded, or as the bar at the foot, whatever is kept here. Kept in this browser. */
  let chromeAt = '', chromeMenu = { ledgers: false, fold: null, foot: null, now: [] };      // what the ledger's list of the menu says of its fold and its foot, as last drawn
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* a browser that keeps nothing: the choice lasts the visit */ } };
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const FOLD_KEY = 'mench.fold';
  const folded = () => { const v = stored(FOLD_KEY), was = v === null ? stored('mench.fold.pages') : v; return was === '1'; };      // what was kept for ordinary pages before there was one choice for all is the choice
  /* Appearance is a field of every member's profile (Shervin, 8 December): Device (the default), Light or Dark. The page
     wears the member's choice; choosing in the User Editor shows it at once, and Save keeps it. A visitor's page is as
     their device is set. The choice is also kept in this browser, so the next visit opens in it before anything loads. */
  const LOOKS = { appearancedevice: '', appearancelight: 'light', appearancedark: 'dark' };
  let lookTry = null;                                                      // a look being tried in the editor, not saved yet
  function lookSet(t) {
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  }
  function lookOwn() {
    if (lookTry !== null) return;
    const t = ME ? (ME.appearance || '') : '';
    lookSet(t); store('mench.theme', t || null);
  }
  document.addEventListener('change', e => { const r = e.target; if (!r.matches || !r.matches('[data-dph="Appearance"] input[data-look]') || !r.checked) return; lookTry = r.dataset.look; lookSet(lookTry); });
  document.addEventListener('close', e => { if (lookTry === null || !e.target.matches || !e.target.matches('dialog')) return; lookTry = null; setTimeout(async () => { const r = await get('/api/me').catch(() => null); if (r) ME = r.user; lookOwn(); }, 300); }, true);
  /* The header font, the body font and the size of the text (Shervin, 9 December): a member's choices in their profile,
     and where they made none the site's own, each an option the ledger says how to draw (fonts.js). The server puts the
     reader's design in the page as it sends it; this keeps the page in step when the member signs in or out, when a
     choice is saved here or anywhere else, and while one is tried in the editor before it is saved. */
  let designTry = null, designSeen = null, designAll = null;
  // the rules a design comes to: the same text the server writes (fonts.js, rules)
  const designRules = d => { const root = (d.head ? '--head:' + d.head.css + ';' : '') + (d.body ? '--font:' + d.body.css + ', system-ui, -apple-system, "Segoe UI", sans-serif;' : '') + (d.size && d.size.scale !== 1 ? '--fs:' + d.size.scale + ';' : '');
    return (root ? ':root{' + root + '}' : '') + (d.head ? 'h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2,.about h2{font-family:var(--head)}' : '')
      + (d.size && d.size.scale < 1 ? '@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' : ''); };
  function designSet(d) {
    const key = JSON.stringify(d);
    if (key === designSeen) return;
    designSeen = key;
    const sheet = (id, f) => { let l = document.getElementById(id);
      if (!f || !f.href) { if (l) l.remove(); return; }
      if (!l) { l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id; document.head.appendChild(l); }
      if (l.getAttribute('href') !== f.href) l.setAttribute('href', f.href); };
    sheet('design-head', d.head); sheet('design-body', d.body);
    const css = designRules(d); let st = document.getElementById('design');
    if (!css) { if (st) st.remove(); return; }
    if (!st) { st = document.createElement('style'); st.id = 'design'; document.head.appendChild(st); }
    if (st.textContent !== css) st.textContent = css;
  }
  function designOwn() {
    const pick = k => (designTry && designTry[k]) || (ME && ME.design && ME.design[k]) || (SITE.design && SITE.design[k]) || null;
    designSet({ head: pick('head'), body: pick('body'), size: pick('size') });
  }
  // choosing a font or a size in the editor shows it at once; Save keeps it, and closing without saving puts the page back
  document.addEventListener('change', async e => { const r = e.target; if (!r.matches || !r.matches('.dpf input[type="radio"]') || !r.checked) return;
    designAll = designAll || get('/api/fonts').catch(() => null);
    const all = await designAll, o = all && all.options && all.options[r.value];
    if (!o || !r.checked) return;
    designTry = { ...(designTry || {}), [o.kind]: o }; designOwn(); });
  document.addEventListener('close', e => { if (!designTry || e.target.id !== 'dlg') return; designTry = null;      // the editor itself, not a question asked over it
    setTimeout(async () => { const [me, site] = await Promise.all([get('/api/me').catch(() => null), get('/site.json').catch(() => null)]); if (me) ME = me.user; if (site && site.design !== undefined) SITE.design = site.design; designOwn(); }, 300); }, true);
  function tools() {
    let box = document.querySelector('.railtools');
    if (!box) { box = document.createElement('div'); box.className = 'railtools'; ($('userbtn') || $('postbtn')).after(box); }
    // the control that folds the menu is an entry of the ledger's list too: its name and its picture are that user's. A list without it has no fold, and the menu stays open
    const fe = chromeMenu.fold, none = chromeMenu.ledgers && !fe;
    if (none) document.body.classList.remove('folded');
    const f = document.body.classList.contains('folded');
    // beside it, in the open menu alone, the cog: a member's own menu for this site (11 December, 12:32 pm)
    const cog = ME && !ME.viaKey ? '<button type="button" class="mcog" data-mymenu aria-label="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '" title="' + Hx('SayCustomizeThisMenu', "Customize this menu") + '">' + icon('gear') + '</button>' : '';
    box.innerHTML = (none ? '' : '<button type="button" data-fold aria-expanded="' + !f + '" aria-label="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '" title="' + (f ? Hx('SayOpenTheMenu', "Open the menu") : Hx('SayMinimizeTheMenuToItsIcons', "Minimize the menu to its icons")) + '">'
      + (fe ? '<b class="foldic">' + coverIcon(fe.cover, 'chevron-left') + '</b><span>' + esc(fe.name) + '</span>' : icon(f ? 'chevron-right' : 'chevron-left') + '<span>' + Hx('SayMinimizeMenu285r', "Minimize Menu") + '</span>') + '</button>') + cog;
    const old = document.querySelector('.mhead .mtheme'); if (old) old.remove();      // Appearance is in the member's profile now
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-fold]')) { const f = !document.body.classList.contains('folded'); store(FOLD_KEY, f ? '1' : '0'); document.body.classList.toggle('folded', f); tools(); if (!f) sugDraw(); fold2Fit(); return; }
  });
  /* The second menu, of an app that has one (Tasks' lists and workspaces, Messages' conversations), folds to its icons
     like the first, each with its count (Shervin, 8 December). It never changes the first (11 December, 12:28 pm). Beside
     an open first menu it starts folded, and beside a folded one it starts open; the reader's own choice is kept for
     each of the two, so folding or opening the first shows the second as they last had it that way. */
  const railOpen = () => innerWidth > 960 && !(folded() && !(chromeMenu.ledgers && !chromeMenu.fold));      // at 960 and under the first menu is its icons whatever is kept
  const fold2Key = kind => 'mench.side.' + kind + (railOpen() ? '.wide' : '.slim');
  const fold2 = kind => { const v = stored(fold2Key(kind)); return v === null ? railOpen() : v === '1'; };
  // The second menu's width (Shervin, 8 December): dragged by its edge, or moved with the arrow keys there, and kept on the
  // member's profile (@SecondMenuWidth), one width for each app.
  const SIDE_DEFAULT = { tasks: 216, messages: 340 };
  const sideWidth = kind => (ME && ME.widths && ME.widths[kind]) || SIDE_DEFAULT[kind];
  const sideStyle = kind => ME && ME.widths && ME.widths[kind] ? ' style="--side-w:' + ME.widths[kind] + 'px"' : '';
  const sideGrip = kind => '<div class="sgrip" data-sgrip="' + kind + '" role="separator" aria-orientation="vertical" tabindex="0" aria-label="' + Hx('SayDragOrUseTheArrowKeys1kil', "{}: drag, or use the arrow keys", (esc((word('SecondMenuWidth') || {}).name || Tx('SayWidthOfThisList', "Width of this list")))) + '" aria-valuemin="160" aria-valuemax="560" aria-valuenow="' + sideWidth(kind) + '"></div>';
  let sideSave = 0;
  function sideSet(grip, w, keep) {
    const box = grip.parentElement, kind = grip.dataset.sgrip; w = Math.max(160, Math.min(560, Math.round(w)));
    box.style.setProperty('--side-w', w + 'px'); grip.setAttribute('aria-valuenow', String(w));
    if (!keep) return;
    ME.widths = { ...(ME.widths || {}), [kind]: w };
    clearTimeout(sideSave); sideSave = setTimeout(() => post('/api/menuwidth', { kind, width: w }).then(r => { if (!r || !r.ok) toast((r && r.error) || Tx('SayTheWidthWasNotSaved', "The width was not saved")); }).catch(() => toast(Tx('SayTheWidthDidNotReachTheServer', "The width did not reach the server"))), 400);
  }
  document.addEventListener('pointerdown', e => {
    const grip = e.target.closest('[data-sgrip]'); if (!grip || e.button !== 0) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('on'); document.body.classList.add('resizing');
    const left = grip.parentElement.getBoundingClientRect().left;
    const move = ev => sideSet(grip, ev.clientX - left, false);
    const up = ev => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); grip.classList.remove('on'); document.body.classList.remove('resizing'); sideSet(grip, ev.clientX - left, true); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  document.addEventListener('keydown', e => {
    const grip = e.target.closest && e.target.closest('[data-sgrip]'); if (!grip || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); sideSet(grip, Number(grip.getAttribute('aria-valuenow')) + (e.key === 'ArrowRight' ? 16 : -16), true);
  });
  const fold2Btn = kind => { const f = fold2(kind); return '<button type="button" class="f2btn" data-fold2="' + kind + '" aria-expanded="' + !f + '" aria-label="' + (f ? Hx('SayOpenThisList', "Open this list") : Hx('SayFoldThisListToItsIcons', "Fold this list to its icons")) + '" title="' + (f ? Hx('SayOpenThisList', "Open this list") : Hx('SayFoldThisListToItsIcons', "Fold this list to its icons")) + '">' + icon(f ? 'chevron-right' : 'chevron-left') + '</button>'; };
  function fold2Set(kind, f, keep) {
    if (keep !== false) store(fold2Key(kind), f ? '1' : '0');
    const box = document.querySelector(kind === 'tasks' ? '.tasks' : '.mcols'); if (box) box.classList.toggle('f2', f);
    const b = document.querySelector('[data-fold2="' + kind + '"]'); if (b) b.outerHTML = fold2Btn(kind);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fold2]');
    if (b) { const kind = b.dataset.fold2; fold2Set(kind, !fold2(kind)); }
  }, true);
  // the second menu of the page open, shown as it is kept for the first menu's way now: after the first is folded or opened, and when the window crosses the width where the first becomes its icons
  function fold2Fit() { const kind = document.querySelector('.tasks') ? 'tasks' : document.querySelector('.mcols') ? 'messages' : ''; if (kind) fold2Set(kind, fold2(kind), false); }
  let railWas = null; addEventListener('resize', () => { const o = railOpen(); if (o !== railWas) { railWas = o; fold2Fit(); } });
  function chrome(name) {
    /* The left menu is the ledger's (Shervin, 9 December): every entry and every button of it is a user placed under
       @LeftMenu, in its order, and what the link that places one says decides whose menu it is in (leftmenu.js). So the
       menu is changed on the ledger: its entries, their order, their names and their covers. The page holds no list of
       its own; NAV is what it falls back on only where a ledger has no such list. */
    const listed = LEDGER.leftMenu || [], role = k => listed.filter(e => e.says && e.says[k]);
    const plain = e => !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot;
    const opens = e => !!e.page || Object.values(APP_VIEWS).some(v => String(v).toLowerCase() === e.key);      // a page of its own that a menu can lead to
    const ledgers = listed.some(e => plain(e) && !e.says.follow && opens(e));
    const hrefOf = e => e[0].startsWith('/') ? e[0] : urlOf(e[0]);
    // the open page: its own entry, or the member's own profile when that is what is open
    const isCur = e => e[0] === name || (!!e[5] && !!APP_VIEWS[name] && String(APP_VIEWS[name]).toLowerCase() === e[5]) || (!!ME && e[0] === '/@' + ME.handle && name === 'user' && decodeURIComponent(location.pathname).toLowerCase() === ('/@' + ME.handle).toLowerCase());
    const cur = e => isCur(e) ? ' aria-current="page"' : '';
    const label = e => e[1] ? W(e[1]) : e[3], draw = e => (e[4] || (e[1] ? pic(e[1], e[2]) : icon(e[2]))) + (e[0] === 'notifications' || e[5] === 'notifications' ? '<i class="nbadge" data-nbadge hidden></i>' : '');
    // The menu as the site and the member shape it on the ledger: an app either of them blocks is left out, and an entry
    // that is had by following is in the menu of a member who follows it and of everyone on a site that follows it
    // (Shervin, 7 December).
    const hide = new Set([...((SITE.menu && SITE.menu.hide) || []), ...((ME && ME.menu && ME.menu.hide) || [])]), bornOf = e => String(e[1]).toLowerCase();
    // an app the site follows is in the menu of everyone there who can open it: not a visitor's when it asks for a sign-in,
    // and an administrator's alone while it sits under a superpower (Shervin, 8 December: PMS Importer on Talk To Genie)
    const sites = ((SITE.menu && SITE.menu.add) || []).filter(a => (ME || !a.members) && (!a.gated || (ME && ME.admin)));
    const follows = new Set([...sites, ...((ME && ME.menu && ME.menu.add) || [])].map(a => a.born));
    // an entry as it is drawn: where it leads, no name of this code's (the ledger's own is shown), an icon to fall back on, its name, its picture, what the open page is matched by, the entry itself
    const spare = Object.fromEntries(NAV.map(x => [String(x[1]).toLowerCase(), x[2]]));      // the picture drawn where an entry's own cover cannot be: the one this page drew for it before the list was the ledger's
    const entry = e => [e.href, '', 'grid', e.name, coverIcon(e.cover, spare[e.key] || 'grid'), e.key || e.born, e];
    const profile = role('profile')[0], mine = ME ? ['/@' + ME.handle, '', 'user', ME.name || ME.handle, profile ? coverIcon(profile.cover, 'user') : '', '', profile || null] : null;
    let menu, all;
    /* The member's own menu on this site (Shervin, 11 December, 12:32 pm): where they made one, from the cog at the foot of
       the open menu, it is the menu: the apps they chose, in their order, then their profile. The big button, the fold
       and the list at the foot stay as the ledger has them. An entry keeps what the ledger's own list calls it here. */
    const own = ME && ME.menu && Array.isArray(ME.menu.own) && ME.menu.own.length ? ME.menu.own : null;
    if (own) {
      menu = own.map(o => { const known = listed.find(x => x.born === o.born); return entry({ ...o, key: known ? known.key : '', says: {} }); });
      all = [...menu, ...(mine ? [mine] : [])];
    } else if (ledgers) {
      // an entry of everyone's menu is offered to whoever can open it: a visitor is not offered one the ledger keeps for members. An entry had by
      // following is in the menu of whoever follows it (a site's follows are already held to who may open the app, above)
      const shown = e => opens(e) && !hide.has(e.born) && (e.says.follow ? follows.has(e.born) : (!!ME || !e.members));
      // An app the site follows is in its menu whether or not the ledger's list names it (Shervin, 10 December, 3:59 pm:
      // Talk To Genie's own menu is made by links from its user to the apps): after the list's entries, before the profile
      const extra = sites.filter(a => !hide.has(a.born) && !listed.some(e => e.born === a.born)).map(a => entry({ ...a, key: '', says: {} }));
      menu = [...listed.filter(e => plain(e) && shown(e)).map(entry), ...extra];
      // the member's own profile stands where the ledger places it among the entries
      all = listed.flatMap(e => e.says.profile ? [...extra, ...(mine ? [mine] : [])] : plain(e) && shown(e) ? [entry(e)] : []);
      if (!listed.some(e => e.says.profile)) all.push(...extra);
    } else {
      const seen = new Set(), added = [...sites, ...((ME && ME.menu && ME.menu.add) || [])].filter(a => !hide.has(a.born) && !NAV.some(e => bornOf(e) === a.born) && !seen.has(a.born) && seen.add(a.born)).map(a => [a.href, '', 'grid', a.name, coverIcon(a.cover, 'grid'), a.born]);
      menu = [...NAV.filter(e => !hide.has(bornOf(e))), ...added];
      all = ME ? [...menu, mine] : menu.filter(x => x[0] !== 'saved' && x[0] !== 'messages' && x[0] !== 'tasks' && x[0] !== 'notifications');
    }
    const button = k => role('button').find(e => (k === 'member' ? !e.says.visitor && !e.says.admin : e.says[k])) || null;      // the big button under the menu: a member's, a visitor's, an administrator's second one
    // the list at the foot: an entry that says "site" is offered only on a site that follows it (Who to Follow, on the four sites that adopted it)
    const adopted = new Set(((SITE.menu && SITE.menu.add) || []).map(a => a.born)), footOf = role('foot')[0] || null;
    // `now`: the entries drawn, as what a member's own menu starts from
    chromeMenu = { ledgers, fold: role('fold')[0] || null, foot: footOf && (!footOf.says.site || adopted.has(footOf.born)) ? footOf : null, now: menu.map(e => e[6]).filter(e => e && e.handle).map(e => ({ handle: e.handle, name: e.name, cover: e.cover })) };
    document.body.classList.toggle('at-home', name === 'home');
    // Every page keeps the site's one width, so nothing moves left or right from page to page (Shervin, 8 December). Only a
    // sheet takes the whole screen, over everything, with its back arrow to return; Focus is a window over the page.
    document.body.classList.remove('wide');
    document.body.classList.toggle('full', name === 'sheet');
    // the entry of the page open wears its icon solid: where its classes say "far " (regular), they say "fas " (solid)
    // instead, and nothing changes for an icon that is not regular (Shervin, 8 December)
    const drawn = e => { const h = draw(e); return isCur(e) ? h.replace(/(<i class="(?:[^"]*\s)?)far (?=[^"]*")/, '$1fas ') : h; };
    const numKey = e => e === mine ? 'myprofile' : e[6] && e[6].born ? String(e[6].born).toLowerCase() : String(e[5] || e[0] || '').toLowerCase(), num = e => '<b class="mnum" data-mnum hidden></b>';
    $('nav').innerHTML = all.map(e => '<a href="' + esc(hrefOf(e)) + '"' + cur(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '<span>' + esc(label(e)) + '</span></a>').join('');
    const sign = button('visitor'), bar = ledgers ? (ME ? [...menu.filter(x => !x[6].says.nobar).slice(0, 6), mine] : [...all, ...(sign ? [[sign.href, '', 'user', sign.name, coverIcon(sign.cover, 'user'), sign.key || sign.born, sign]] : [])])
      : (ME ? [...menu.filter(x => x[0] !== 'saved').slice(0, 6), mine] : [...all, ['login', 'login', 'user']]);
    $('tabbar').innerHTML = bar.map(e => '<a href="' + esc(hrefOf(e)) + '" aria-label="' + esc(label(e)) + '"' + cur(e) + ' data-mkey="' + esc(numKey(e)) + '">' + drawn(e) + num(e) + '</a>').join('');
    if (!sug.all && (chromeMenu.foot || !ledgers)) sugLoad(); else sugDraw();
    if (ME && !refRead) setTimeout(() => { if (!refRead) refData(); }, 1500);      // the writing window's menus, read once the page has settled, so they open at once      // a site that does not offer the list does not ask for it
    bell(); menuNums(); menuPaint();
    chromeAt = name; document.body.classList.toggle('folded', folded()); tools(); lookOwn(); designOwn();
    // the one big button: write when signed in, sign in when not. On a ledger that lists the menu, it is the entry the list marks as the button
    const big = ledgers ? button(ME ? 'member' : 'visitor') : null, bigName = big ? big.name : ME ? W('NewIdea') : W('login');
    $('postbtn').innerHTML = big ? coverIcon(big.cover, ME ? 'feather' : 'user') + '<span>' + esc(big.name) + '</span>' : ME ? pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span>' : pic('login', 'user') + '<span>' + esc(W('login')) + '</span>';
    $('postbtn').href = ME ? '#' : big ? big.href : urlOf('login'); $('postbtn').toggleAttribute('data-compose', !!ME);      // signed in, it opens the composer over the page; it has no page of its own
    $('postbtn').setAttribute('aria-label', bigName);
    $('postbtn').title = ME ? bigName + ' (N)' : '';      // the key that does the same
    $('postbtn').hidden = (!ME && name === 'login') || (ledgers && !big);      // a ledger that lists the menu and no button has none
    document.body.classList.toggle('bare', name === 'login' && !ME);      // the sign-in page stands alone: no menu, no tabs
    let ub = $('userbtn');                                   // an administrator's second button: a new user, in a window
    if (ME && ME.admin && !ub) { ub = document.createElement('button'); ub.type = 'button'; ub.id = 'userbtn'; ub.className = 'btn line big'; ub.setAttribute('data-newuser', ''); $('postbtn').after(ub); }
    const second = ledgers ? button('admin') : null, secondName = second ? second.name : W('NewSource');
    if (ub) { ub.hidden = !(ME && ME.admin) || (ledgers && !second); ub.innerHTML = (second ? coverIcon(second.cover, 'user') : pic('NewSource', 'user')) + '<span>' + esc(secondName) + '</span>'; ub.setAttribute('aria-label', secondName); ub.title = secondName + ' (U)'; }          // on the sign-in page itself the button would lead nowhere new
    $('fab').innerHTML = icon('plus');
    $('fab').href = '#'; $('fab').setAttribute('data-compose', '');
    $('fab').hidden = !ME || name === 'messages' || name === 'tasks';               // the floating button writes a post, so it shows only to someone signed in (and not over a chat's own box)
    for (const el of [$('brand'), $('mbrand')]) {            // every site wears its own name and logo
      el.innerHTML = avatar({ cover: SITE.logo, name: SITE.name }, 'b') + '<span>' + esc(SITE.name) + '</span>';
      el.classList.toggle('long', String(SITE.name).length > 11);
    }
  }
  // On a site's home page its background picture or video fills the whole window, behind the three columns.
  function backdrop(on) {
    const box = $('backdrop'), bg = SITE.background || '';
    document.body.classList.toggle('lit', on && !!bg);
    document.body.classList.toggle('ink-dark', on && !!bg && SITE.ink === 'dark');     // a bright picture: the ledger says to write over it in black
    if (!box || !bg) return;
    let v = box.querySelector('video');
    if (on && !box.firstChild) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.innerHTML = /\.(mp4|webm|mov)(\?|$)/i.test(bg) ? '<video src="' + esc(bg) + (still ? '#t=0.1' : '') + '" muted loop playsinline preload="auto"' + (still ? '' : ' autoplay') + '></video>' : '<img src="' + esc(bg) + '" alt="">';
      v = box.querySelector('video');
      box.firstChild.addEventListener('error', () => { SITE.background = ''; box.innerHTML = ''; document.body.classList.remove('lit'); if (route()[0] === 'home') render(); });   // a background that is gone
    }
    if (v && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { if (on) v.play().catch(() => {}); else v.pause(); }
  }
  /* ---------- in view: a post counts as seen, and its videos play ----------
     A post is seen when at least half of it (or half the screen, for a tall one) is on screen. At that moment, together,
     its videos start, muted, and a member's View Post is written to the ledger (the server keeps it to one per half hour
     per post). Leaving the screen pauses them; a video the reader paused stays paused. Asked for less motion, the videos
     wait for a press, and the view is still written. A message from someone else counts the same way, while the page is in
     front: that view is the read receipt its sender sees (Shervin, 7 December). The reader's own messages write none. */
  const inView = (() => {
    const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, told = new Map();
    const keyOf = el => el.dataset.view || (el.matches('article.post[data-go]') ? el.dataset.go.slice(1) : el.matches('li.msg:not(.own)') && !document.hidden ? el.dataset.mid : '');
    const vids = el => [...el.querySelectorAll('video')].filter(v => !v.closest('article.post') || v.closest('article.post') === el || !el.matches('article.post'))
      .filter(v => !v.closest('.glance, .peek, dialog'));
    const io = new IntersectionObserver(es => es.forEach(e => {
      const el = e.target, seen = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5);
      if (!seen) { vids(el).forEach(v => { if (!v.paused) { v.dataset.auto = '1'; v.pause(); } }); return; }
      const key = keyOf(el);
      if (ME && key && /^[A-Za-z0-9]{1,55}$/.test(key)) {
        const k = key.toLowerCase(), t = told.get(k) || 0;
        if (Date.now() - t > 1800000) { told.set(k, Date.now()); post('/api/seen', { post: key }).catch(() => told.delete(k)); }
      }
      if (calm()) return;
      vids(el).forEach(v => { if (v.dataset.held) return; v.muted = true; const go = v.play(); if (go && go.catch) go.catch(() => {}); });
    }), { threshold: [0, 0.5, 0.75, 1] });
    // a pause the reader makes is theirs: the video waits for them after that
    document.addEventListener('pause', e => { const v = e.target; if (v.tagName === 'VIDEO') { if (v.dataset.auto) delete v.dataset.auto; else if (!v.ended && document.contains(v)) v.dataset.held = '1'; } }, true);
    document.addEventListener('play', e => { const v = e.target; if (v.tagName === 'VIDEO') delete v.dataset.held; }, true);
    const SEL = 'article.post[data-go], .now[data-view], li.msg[data-mid]';
    const watch = root => { if (root.matches && root.matches(SEL)) io.observe(root); if (root.querySelectorAll) root.querySelectorAll(SEL).forEach(x => io.observe(x)); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watch(n); }))).observe(document.body, { childList: true, subtree: true });
    watch(document.body);
    return { watch };
  })();
  // drawnPage: the page on screen, by its app and what it opens on (its tab or filters aside). Opening another one empties the
  // page at once, with a mark that it is coming, so a press is answered before the server is (Shervin, 10 December, 3:11 pm)
  let drawnPage = '';                                       // empty until the first drawing, which leaves what the server sent with the page in place
  let turn = 0, read = '', grown = false;                   // read: what the server answered for the page on screen; grown: its list was lengthened with "Show more"
  async function render() {
    const [name, arg] = route(), mine = ++turn, said = heard = [];
    closeDd();
    // a member's visit to a profile or a post is written to the ledger, once per arrival: drawing the same page again is not another visit
    if (ME && name === 'user' && arg) { const at = name + ':' + String(arg).toLowerCase(); if (at !== render.at) { render.at = at; post('/api/seen', name === 'user' ? { user: String(arg).split('?')[0] } : { post: String(arg).split('?')[0] }).catch(() => {}); } } else render.at = '';
    ask('/api/pulse').then(p => { if (p && mine === turn) pulseSeen = p.v; });       // read as the page starts to load, so a change made meanwhile is not missed
    clearInterval(live); live = 0; ready = null;
    for (const g of [grove, aboutGrove]) if (g.stop) g.stop(); // a tree stops listening when its page is left or drawn again
    if (spy) { spy(); spy = null; }
    chrome(name); backdrop(name === 'home');
    document.title = SITE.name;
    const page = name + '/' + String(arg || '').split(/[?#]/)[0].toLowerCase();
    if (drawnPage && page !== drawnPage && $('main')) $('main').innerHTML = '<div class="pageload" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>';
    try {
      const html = await (views[name] || views.home)(arg);
      if (heard === said) heard = null;
      if (mine !== turn) return;
      $('main').innerHTML = html; read = said.join('\n'); grown = false; drawnPage = page;
      if (ready) ready();
      watchMore();
      if (location.hash.length > 1) { const part = document.getElementById(location.hash.slice(1)); if (part) part.scrollIntoView({ block: 'start' }); }   // an address that names a part of the page goes to that part
    } catch (e) { if (heard === said) heard = null; if (mine === turn) { drawnPage = page; $('main').innerHTML = head(SITE.name) + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment60t2', "{}. Try again in a moment.", e.message)); read = ''; } }
  }

  /* ---------- staying current ----------
     Every five seconds an open page asks the server for the ledger's pulse. When the pulse has moved, the page reads its
     content again, and if the server now answers differently it shows the new reading in place. The reader keeps their
     place. Nothing is touched while someone is typing, pressing or selecting, and a list the reader lengthened with
     "Show more" is not pulled from under them: they are offered the latest instead. The site's own name and pictures and
     the signed-in member's name are read again the same way. */
  const QUIET = new Set(['login', 'explore', 'stats', 'about', 'ledger', 'feed', 'api', 'agents', 'listings', 'people', 'reservations', 'channels', 'listingchannels']);      // the last four are read again by their own filters and switches: a sync writes often, and a whole list should not be read again each time    // pages someone types on, and the three that already keep themselves current
  let pulseSeen = '', stale = false, syncing = false, pressed = false, siteSeen = JSON.stringify(window.MENCH_SITE || null);
  document.addEventListener('pointerdown', () => { pressed = true; }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { pressed = false; }, true);
  function swap(html) {
    const main = $('main'), y = window.scrollY, on = document.activeElement, focus = on && main.contains(on) ? on.getAttribute('href') : null;
    let key = '', top = 0;
    if (y > 0) for (const el of main.querySelectorAll('[data-go]')) { const r = el.getBoundingClientRect(); if (r.bottom > 60) { key = el.dataset.go; top = r.top; break; } }
    main.innerHTML = html;
    if (key) { const now = [...main.querySelectorAll('[data-go]')].find(el => el.dataset.go === key); if (now) window.scrollBy(0, now.getBoundingClientRect().top - top); }   // the row being read stays where it was
    if (focus) { const a = [...main.querySelectorAll('a[href]')].find(x => x.getAttribute('href') === focus); if (a) a.focus({ preventScroll: true }); }
  }
  function offer() {
    if (document.querySelector('[data-fresh]')) return;
    const b = document.createElement('button');
    b.className = 'fresh'; b.type = 'button'; b.setAttribute('data-fresh', ''); b.textContent = Tx('SayThisPageHasChangedShowTheLatest9j2j', "This page has changed. Show the latest");
    $('main').prepend(b);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-fresh]')) { window.scrollTo(0, 0); render(); } });
  async function sync() {
    if (document.hidden || syncing) return;
    syncing = true;
    try {
      const p = await ask('/api/pulse');
      if (!p) return;
      if (!pulseSeen) { pulseSeen = p.v; return; }
      if (p.v !== pulseSeen) { pulseSeen = p.v; stale = true; bell(); }
      if (!stale || pressed || window.getSelection().toString() || (fx.box && fx.box.open)) return;     // nothing new, or someone is busy, or the page is out of sight under a walk: the next beat tries again
      const [name, arg] = route(), mine = turn;
      const [site, me, legend] = await Promise.all([ask('/site.json'), ask('/api/me'), ask('/api/legend')]);
      if (mine !== turn) return;
      let frame = false, renamed = false;
      if (legend && JSON.stringify(legend) !== JSON.stringify(LEDGER)) { LEDGER = legend; frame = renamed = true; }      // something the page names was renamed on the ledger
      if (site && JSON.stringify(site) !== siteSeen) {         // the site was renamed, or its logo or background changed
        siteSeen = JSON.stringify(site);
        const was = SITE.background;
        Object.assign(SITE, site);
        if (SITE.background !== was) $('backdrop').innerHTML = '';
        frame = true;
      }
      if (me && JSON.stringify(me.user || null) !== JSON.stringify(ME)) { ME = me.user || null; frame = true; }      // signed out elsewhere, or renamed
      if (frame) { chrome(name); backdrop(name === 'home'); }
      if (QUIET.has(name)) { stale = false; if (renamed && name !== 'explore') render(); else if (frame) document.title = SITE.name; return; }
      // a box someone is typing in (the one that adds to a list) and an open dropdown are not pulled from under them: the next beat tries again
      if (shown || tk.menu || tk.pop || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && ($('main').contains(document.activeElement) || ($('tdlg') && $('tdlg').contains(document.activeElement))))) return;
      const kept = ready, said = heard = [];
      ready = null;
      let html, after;
      try { html = await (views[name] || views.home)(arg); } finally { after = ready; ready = kept; if (heard === said) heard = null; }
      if (mine !== turn) return;                               // the reader moved on meanwhile, and that page was read fresh
      stale = false;
      if (said.join('\n') === read && !frame) return;          // the server answers as before: leave the page alone
      if (pressed || window.getSelection().toString()) { stale = true; return; }
      if (grown && window.scrollY > 400) return offer();        // deep in a list that has grown: offer the latest; at its top, simply show it
      swap(html); read = said.join('\n'); grown = false;
      if (after) after();
      watchMore();
    } catch (e) { /* the next beat tries again */ } finally { syncing = false; }
  }
  setInterval(sync, 5000);
  window.addEventListener('pageshow', async e => {
    if (!e.persisted) return;
    const me = await ask('/api/me');
    if (me && JSON.stringify(me.user || null) !== JSON.stringify(ME)) { ME = me.user || null; render(); }
  });
  function go(href, keep) { if (sel.on && !keep) selStop(); history.pushState(null, '', href); if (!keep) window.scrollTo(0, 0); render(); }   // keep: stay where you are, for tabs lower on a page
  document.addEventListener('click', e => {
    if (e.target.closest('.dd, .ddmenu, dialog, [data-adder], [data-act], [data-zoom], .reply')) return;      // a dropdown, a dialog, a button, a box to type in: not a press on what lies under them
    const a = e.target.closest('a');
    if (a) {
      const href = a.getAttribute('href') || '';
      if (a.hasAttribute('data-back') && history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); return history.back(); }
      if (href === urlOf('logout')) return;                         // the server answers this one itself: it removes the session and sends the reader home
      if (href.startsWith('/') && !a.target && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(href, a.hasAttribute('data-keep')); }
      return;
    }
    const post = e.target.closest('[data-go]');
    if (post && !window.getSelection().toString()) { if (post.dataset.start && !e.target.closest('video, button')) return focusOpen(post.dataset.start); go(post.dataset.go); }      // a home page's post that starts a walk opens the walk
  });
  /* ---------- lists that go on ----------
     The next batch of a list loads by itself when the reader comes within a window's height of its end, on every list
     that has more: a profile's posts and links, a post's links, the home feed. Nothing is pressed. */
  async function loadMore(b) {
    if (!b || b.disabled || !b.isConnected) return;
    b.disabled = true; b.textContent = Tx('SayLoading7x3t', "Loading…");
    const mine = turn;
    try {
      const u = await ask(b.dataset.more);
      if (mine !== turn || !b.isConnected) return;           // the reader has moved on
      if (!u) throw new Error('no answer');
      if (u.locked) return render();                        // the reader was signed out meanwhile: the page is drawn again as it now is for them
      const more = u.list ? u.list.more : u.more;           // a post's list of links, or a profile's, the home feed's or the ledger's
      const chains = Array.isArray(u.rows) && u.tip !== undefined;      // a batch of chains, on the ledger page
      if (chains) lgKeep(u);
      const html = chains ? u.rows.map(x => chainRow(x)).join('') : u.list ? linkRows(u.list) : b.hasAttribute('data-bare') ? u.posts.map(homeCard).join('') : listOf(u);
      const into = b.dataset.into && $(b.dataset.into);
      if (into) into.insertAdjacentHTML('beforeend', html); else b.parentElement.insertAdjacentHTML('beforebegin', html);
      grown = true;
      if (more) { b.dataset.more = b.dataset.more.replace(/before=[^&]*/, 'before=' + encodeURIComponent(more)); b.disabled = false; b.textContent = W('SeeMore'); watchMore(); }
      else b.parentElement.remove();
    } catch (err) { b.disabled = false; b.textContent = W('SeeMore'); }      // left as a button to press; the next scroll does not hammer a server that is not answering
  }
  let moreEye = null;
  function watchMore() {
    decorate();                                              // every time a page or a batch is drawn: mark what this member has liked and saved
    selBar();                                                // and, for an administrator, offer to pick many of what is listed
    if (!('IntersectionObserver' in window)) return;
    if (moreEye) moreEye.disconnect();
    moreEye = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) loadMore(s.target.querySelector('[data-more]')); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' });
    document.querySelectorAll('#main .more').forEach(el => moreEye.observe(el));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (b) loadMore(b); });
  // Someone new, once the code has shown the address is theirs: the rest of the profile, then the account.
  // Signed in. A reader who was sent here on the way to an app beside this site (its address asks for a pass, see pass.js on
  // the server) goes on to it; everyone else lands on their profile. Only this site's own pass address is followed.
  // A page of this site is followed too: the one a reader opened before being asked to sign in. Only an address on this
  // site, never the sign-in or sign-out page itself.
  const inviteNow = () => { let v = ''; try { v = sessionStorage.getItem('mench.invite') || ''; } catch (e) { v = ''; } v = v || new URLSearchParams(location.search).get('invite') || ''; return /^[A-Za-z0-9]{1,55}$/.test(v) ? v : ''; };
  const passing = next => next.startsWith(urlOf('pass') + '?');
  const onward = () => {
    const next = new URLSearchParams(location.search).get('next') || '';
    if (passing(next)) return /^\?to=[a-z0-9.:-]{4,260}&state=[A-Za-z0-9_-]{16,128}$/.test(next.slice(urlOf('pass').length)) ? next : '';
    const page = next.split(/[?#]/)[0].toLowerCase();
    // an agent's request to connect is long, and comes back whole once its member has signed in (Connectors; All AI Agents before 10 December)
    const most = (page === urlOf('pms') || page === urlOf('agents')) && /^\?connect=[A-Za-z0-9_-]{40,6000}$/.test(next.slice(page.length)) ? 6200 : 600;
    return next.length <= most && /^\/(?![\/\\])/.test(next) && !/[\s\\]/.test(next) && page !== urlOf('login') && page !== urlOf('logout') ? next : '';
  };
  // the app a reader was on the way to, by the name the ledger gives it, for the line that says why they are asked to sign in
  const bound = () => { const next = onward(); if (!next || passing(next)) return null; const page = next.split(/[?#]/)[0].toLowerCase(); const k = Object.keys(APP_VIEWS).find(v => urlOf(v) === page); return k ? APP_VIEWS[k] : ''; };
  const arrived = () => { const next = onward(); if (next && passing(next)) location.assign(next); else go(next || (ME ? '/@' + ME.handle : '/')); };
  const joinForm = (contact, ticket, suggest) => '<form class="signin" data-join data-ticket="' + esc(ticket) + '"><h2>' + pic('NewSource') + ' ' + esc(W('NewSource')) + '</h2>'
    + '<p class="dim">' + Hx('SayIsConfirmedTellUsWhoYouAreAndYourAccountIsRe42j6', "{} is confirmed. Tell us who you are and your account is ready.", esc(contact)) + '</p>'
    + '<label for="jname">' + esc(W('username')) + '</label><input class="field" id="jname" name="name" required maxlength="233" autocomplete="name" value="' + esc(suggest || '') + '">'
    + '<label for="jhandle">' + esc(W('userhandle')) + '</label><div class="tagin"><span>@</span><input id="jhandle" name="handle" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayMadeFromYourNameIfLeftEmpty9q61', "made from your name if left empty") + '"></div>'
    + '<label for="jbio">' + esc(W('UserBio')) + '</label><textarea class="field" id="jbio" name="bio" rows="3" maxlength="2000"></textarea>'
    + '<div class="row"><button class="btn">' + esc(W('login')) + '</button></div><p class="err" data-msg role="alert"></p></form>';
  document.addEventListener('input', e => { if (e.target.id === 'jhandle') { const clean = e.target.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== e.target.value) e.target.value = clean; } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-join]')) return;
    e.preventDefault();
    const msg = f.querySelector('[data-msg]'), btn = f.querySelector('button');
    if (btn.disabled) return;
    msg.textContent = ''; btn.disabled = true;
    try {
      const r = await post('/api/signup', { ticket: f.dataset.ticket, name: f.name.value, handle: f.handle.value, bio: f.bio.value, invite: inviteNow() || undefined });
      if (r.ok) { try { sessionStorage.removeItem('mench.invite'); } catch (e) { /* nothing kept */ } }
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); btn.disabled = false; return; }
      ME = (await get('/api/me')).user;
      if (onward()) arrived(); else go(urlOf('firststeps'));      // someone new starts at their first steps, unless they were on their way somewhere
    } catch (err) { msg.textContent = Tx('SayThatDidNotGoThroughTryAgainInAMoment6o3t', "That did not go through. Try again in a moment."); btn.disabled = false; }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-signin]')) return;
    e.preventDefault();
    const step2 = f.querySelector('[data-step2]'), msg = f.querySelector('[data-msg]'), verifying = e.submitter ? e.submitter.name === 'go' : !step2.hidden, contact = f.contact.value.trim();
    if (!verifying && !contact) { msg.className = 'err'; msg.textContent = Tx('SayTypeYourEmailOrMobileNumber', "Type your email or mobile number"); f.contact.focus(); return; }
    msg.textContent = ''; msg.className = 'err';
    try {
      if (verifying) {
        const r = await post('/api/login/verify', { contact, code: f.code.value });
        if (!r.ok) { msg.textContent = r.error; return; }
        if (r.fresh) { f.outerHTML = joinForm(contact, r.ticket, r.suggest); const first = $('jname'); if (first) { first.focus(); first.select(); } return; }      // not a member yet: the rest of the profile
        ME = (await get('/api/me')).user; arrived();
      } else {
        const want = e.submitter ? e.submitter.value : 'auto', by = want === 'auto' ? (contact.includes('@') ? 'email' : /^[+\d][\d\s().-]{6,}$/.test(contact) ? 'text' : 'email') : want;
        const r = await post('/api/login/start', { contact, by });
        if (!r.ok) { msg.textContent = r.error; return; }
        f.querySelector('[data-step1]').hidden = true; step2.hidden = false;
        const sent = f.querySelector('[data-sent]'); if (sent) sent.innerHTML = Hx('SayACodeIsOnItsWayToItExpiresIn10Minutes8wqd', "A code is on its way to {}. It expires in 10 minutes.", '<b>' + esc(contact) + '</b>');
        f.code.value = ''; f.code.focus();
      }
    } catch (err) { msg.textContent = Tx('SayThatDidNotGoThroughTryAgainInAMoment6o3t', "That did not go through. Try again in a moment."); }
  });
  // the code: six digits are enough, so it goes as soon as they are typed; another address starts again
  document.addEventListener('input', e => { const t = e.target; if (t.id !== 'code' || !t.form || !t.form.matches('[data-signin]')) return; const d = t.value.replace(/\D/g, '').slice(0, 6); if (d !== t.value) t.value = d; if (d.length === 6) t.form.requestSubmit(t.form.querySelector('[name=go]')); });
  document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.id === 'code' && t.form && t.form.matches('[data-signin]')) { e.preventDefault(); t.form.requestSubmit(t.form.querySelector('[name=go]')); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-again]'); if (!b) return; const f = b.closest('form'); f.querySelector('[data-step2]').hidden = true; f.querySelector('[data-step1]').hidden = false; f.querySelector('[data-msg]').textContent = ''; f.contact.focus(); f.contact.select(); });
  document.addEventListener('click', async e => {
    const tryIt = e.target.closest('[data-try]'), help = e.target.closest('[data-sguide]');
    if (tryIt) { const box = $('xq'); if (!box) return; e.preventDefault(); box.value = tryIt.dataset.try; const g = $('xguide'); if (g) { g.hidden = true; const b = document.querySelector('[data-sguide]'); if (b) b.setAttribute('aria-expanded', 'false'); }
      box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); return; }
    if (help) { const g = $('xguide'); if (!g) return; e.preventDefault(); if (g.hidden && !g.innerHTML) g.innerHTML = await searchGuide(); g.hidden = !g.hidden; help.setAttribute('aria-expanded', String(!g.hidden)); }
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-search]')) return;
    e.preventDefault();
    const text = String(new FormData(e.target).get('q') || '');
    if (e.target.querySelector('#xq')) return;              // on Explore the results already follow the typing
    go(urlOf('explore') + '?q=' + encodeURIComponent(text));
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'xq') {
      const text = e.target.value; clearTimeout(xt);
      xt = setTimeout(async () => {
        const mine = ++xs; history.replaceState(null, '', urlOf('explore') + (text.trim() ? '?q=' + encodeURIComponent(text.trim()) : ''));
        let html; try { html = await exploreHtml(text); } catch (err) { return; }
        if (mine === xs && $('xres')) { $('xres').innerHTML = html; if (!searchIdle(text)) xkept = { text: text.trim(), html }; }
      }, 180);
    }
  });
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (busy()) return;
    const bare = !typing && !e.metaKey && !e.ctrlKey && !e.altKey;
    // Cmd-K: search (S is below); "/": the apps (Shervin, 8 December)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const box = $('xq');
      if (box) { box.focus(); box.select(); } else go(urlOf('explore'));
    } else if (bare && e.key === '/') { e.preventDefault(); if (route()[0] !== 'apps') go(urlOf('apps')); }
    // N: a new post, for anyone signed in. U: a new user, for an administrator. Each does what its button in the menu does (Shervin, 9 December)
    else if (bare && !e.repeat && !document.activeElement.isContentEditable && ME && e.key.toLowerCase() === 'n') { e.preventDefault(); composer(); }
    else if (bare && !e.repeat && !document.activeElement.isContentEditable && ME && ME.admin && e.key.toLowerCase() === 'u') { e.preventDefault(); newUser(null); }
  });
  /* writing: typing, the list of names, the keyboard, and publishing */
  document.addEventListener('input', e => {
    if (e.target.id === 'ta') { draft.text = e.target.value; grow(e.target); suggestSoon(e.target); planSoon(); }
    if (e.target.id === 'tag') { const clean = e.target.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== e.target.value) e.target.value = clean; draft.hashtag = clean; tagCheck(); }
    // the post changed after it was named: the name was for the post as it stood, so it is asked for again at the next press
    if (e.target.id === 'ta' && e.target.form && e.target.form.dataset.named === '1') { const f = e.target.form, box = $('tag'); f.dataset.named = ''; $('naming').hidden = true; if (box.value === f.dataset.auto) { box.value = ''; draft.hashtag = ''; } const b = $('pub'); b.textContent = pubWord(); b.disabled = false; }
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'ta') return;
    if (sg.open && sg.items.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      sg.at = (sg.at + (e.key === 'ArrowDown' ? 1 : sg.items.length - 1)) % sg.items.length;
      document.querySelectorAll('#sug [role=option]').forEach((li, k) => { if (k === sg.at) { li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-selected'); });
      e.target.setAttribute('aria-activedescendant', 'sug' + sg.at);
    } else if (sg.open && sg.items.length && (e.key === 'Enter' || e.key === 'Tab') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(sg.at); }
    else if (sg.open && e.key === 'Escape') { e.preventDefault(); closeSug(); }
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('keyup', e => { if (e.target.id === 'ta' && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) suggestSoon(e.target); });
  document.addEventListener('mousedown', e => { const li = e.target.closest('#sug [role=option]'); if (li) { e.preventDefault(); pick(Number(li.dataset.k)); } });
  document.addEventListener('click', e => {
    if (e.target.id === 'ta') return suggestSoon(e.target);
    const whole = e.target.closest('[data-insline]');
    if (whole) { const ta = $('ta'); if (ta) { const at = ta.selectionStart, before = ta.value.slice(0, at), after = ta.value.slice(ta.selectionEnd);
      const line = whole.dataset.insline, lead = before && !before.endsWith('\n') ? '\n' : '';
      ta.setRangeText(lead + line + (after.startsWith('\n') ? '' : '\n'), at, ta.selectionEnd, 'end');
      if (/ $/.test(line)) { const caret = at + lead.length + line.length; ta.setSelectionRange(caret, caret); }      // a setting that takes a value: the caret waits after it, on its line
      ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); } return; }
    const ins = e.target.closest('[data-ins]');
    if (ins) insert(ins.dataset.ins); else if (sg.open && !e.target.closest('#sug')) closeSug();
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-write]')) return;
    e.preventDefault();
    const msg = f.querySelector('[data-msg]'), btn = $('pub');
    if (btn.disabled) return;
    msg.textContent = ''; closeSug();
    if (!draft.edit && f.dataset.named !== '1') return nameIt(f);      // the first press names the post; the second publishes it
    btn.disabled = true;
    try {
      const options = !draft.edit && draft.poll ? draft.poll.options.filter(o => o.trim()) : null;
      if (options && options.length < 2) { msg.textContent = Tx('SayAPollNeedsTwoOptionsAtLeast', "A poll needs two options at least"); btn.disabled = false; return; }
      // what the writer ticked of the reading of their post is referenced in it, each on a line of its own (readIt)
      const add = draft.edit || draft.reply ? { lines: [] } : await readLines();
      if (add.error) { msg.textContent = add.error; btn.disabled = false; return; }
      const words = add.lines.length ? String(f.text.value).replace(/\s+$/, '') + '\n' + add.lines.join('\n') : f.text.value;
      const r = await post('/api/posts', { text: fullText(words), hashtag: f.hashtag.value.trim(), edit: draft.edit, ...(options ? { options, multi: !!draft.poll.multi } : {}) });
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatWasNotPublished', "That was not published"); btn.disabled = false; return; }
      const saved = !!draft.edit, replied = draft.reply, was = draft.tag || '', win = $('wr'); draft = BLANK();
      // an agent the post names that was not sent it (a2aout.js), and why: its connection may only be read, say
      const notAsked = x => (x.held || []).slice(0, 3).map(h => Tx('SayWasNotAsked712c', ". @{} was not asked: {}", String(h.handle || ''), String(h.why || ''))).join('');
      if (win && win.open) { win.close();
        if (saved && was && decodeURIComponent(location.pathname.slice(1)).toLowerCase() === was.toLowerCase() && was.toLowerCase() !== r.hashtag.toLowerCase()) history.replaceState(null, '', '/' + r.hashtag + location.search);      // the page underneath is this post, under the hashtag it had
        render(); toast((saved ? Tx('SaySaved', "Saved") : replied ? W('PublicReply') : Tx('SayPublished', "Published")) + (() => { const later = r.batched || [], now = (r.asks || []).filter(a => !later.includes(a));      // an answer through a maker's batch service comes when the batch does (@Batch)
          return (now.length ? Tx('SayAnswering7aht', ". {} answering", '' + (now.map(a => '@' + a).join(' and ')) + (now.length > 1 ? ' ' + Tx('SayAre90sa', "are") : ' ' + Tx('SayIs3rzp', "is"))) : '')
            + (r.stopped ? Tx('SayNotSentToAnAIItHolds16zj', ". Not sent to an AI: it holds \u201c{}\u201d ({})", r.stopped.word, r.stopped.field) : '')
            + (later.length ? Tx('SayWhenItsBatchComesBackWithinADay5uld', ". {} when its batch comes back, within a day", later.map(a => '@' + a).join(' and ') + ' ' + (later.length > 1 ? Tx('SayAnswer3mty', "answer") : Tx('SayAnswers40m8', "answers"))) : '') + notAsked(r); })(), '/' + r.hashtag, '#' + r.hashtag); }      // written over a page: the page stays, with the way to the post
      else { go('/' + r.hashtag); toast((saved ? Tx('SaySaved', "Saved") : Tx('SayPublished', "Published")) + (r.stopped ? Tx('SayNotSentToAnAIItHolds16zj', ". Not sent to an AI: it holds \u201c{}\u201d ({})", r.stopped.word, r.stopped.field) : '') + notAsked(r), '/' + r.hashtag, '#' + r.hashtag); }
    } catch (err) { msg.textContent = Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment."); btn.disabled = false; }
  });

  const busy = () => !!document.querySelector('dialog[open]');
  // S goes to the search box, from anywhere a letter is not being typed
  document.addEventListener('keydown', e => {
    if ((e.key !== 's' && e.key !== 'S') || e.metaKey || e.ctrlKey || e.altKey || busy()) return;
    const t = document.activeElement; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
    e.preventDefault();
    const box = $('xq'); if (box) { box.focus(); box.select(); return; }
    go(urlOf('explore')); const wait = setInterval(() => { const b = $('xq'); if (b) { clearInterval(wait); b.focus(); } }, 40); setTimeout(() => clearInterval(wait), 3000);
  });     // an editor or a question is on screen: the page under it stays where it is
  document.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && views.focusTag && route()[0] === 'post' && !busy() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); focusOpen(views.focusTag); } });
  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (y0 === null || route()[0] !== 'post' || !views.focusTag || busy()) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd && y0 - e.changedTouches[0].clientY > 80) focusOpen(views.focusTag);
    y0 = null;
  }, { passive: true });
  document.addEventListener('error', e => { const img = e.target; if (img.tagName === 'IMG' && img.dataset.letter) img.replaceWith(img.dataset.letter); }, true);   // a picture that is gone
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (live) { tick(); lgTick(); } sync(); });
  window.addEventListener('popstate', () => { const d = $('dlg'); if (d && d.open) d.close(); if (fx.box && fx.box.open) { fx.box.close(); fx.data = null; } render(); });

  // The page is drawn once it knows who is reading (Shervin, 9 December). Drawn before, a member-only page showed the
  // sign-in screen for a moment to someone who was signed in. If the answer does not come, it is drawn for a visitor.
  get('/api/me').then(r => { ME = (r && r.user) || null; }, () => {}).then(() => { started = true; render(); });
})();
