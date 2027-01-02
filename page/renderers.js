  // https://mench.com/@3898679 Interface
  /* ---------- small renderers ---------- */
  const ago = t => { const s = (Date.now() - new Date(t).getTime()) / 1000; if (!(s >= 0)) return ''; return s < 60 ? Tx('SayNow3bn6', "now") : s < 3600 ? Tx('SayM26r3', "{}m", Math.floor(s / 60)) : s < 86400 ? Tx('SayH7zlk', "{}h", Math.floor(s / 3600)) : s < 31536000 ? Tx('SayD9grl', "{}d", Math.floor(s / 86400)) : Tx('SayY2e51', "{}y", Math.floor(s / 31536000)); };
  const secs = x => { const d = Math.round(Number(x || 0) * 10) / 10; return d < 60 ? Tx('SayS4n1c', "{} s", d) : Tx('SayMinS6f9y', "{} min {} s", Math.floor(d / 60), Math.round(d % 60)); };      // seconds of video
  const listed = list => list.length > 1 ? Tx('SayAnd8uyy', "{} and {}", list.slice(0, -1).join(', '), list[list.length - 1]) : list[0] || '';      // "@A, @B and @C"
  const cash = x => { const d = Number(x || 0); return '$' + (d && d < 1 ? d.toFixed(4).replace(/0{1,2}$/, '') : d.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })); };      // an amount of money: under a dollar, to as many as four places
  // a large number said short, as the reader's own language does: 1.2K, 3.4M. `shortNum` leaves out the tenths where there is little room: 12K
  const COMPACT = [0, 1].map(d => new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: d }));
  const num = x => COMPACT[1].format(x || 0), shortNum = x => COMPACT[x >= 1e4 && x < 1e6 ? 0 : 1].format(x || 0);
  // a sum in US dollars, as the reader's own language writes one: short, $217K, and to the dollar
  const [shortUSD, wholeUSD] = [{ notation: 'compact', maximumSignificantDigits: 3, currencyDisplay: 'narrowSymbol' }, { minimumFractionDigits: 0, maximumFractionDigits: 0 }].map(how => { let f; try { f = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', ...how }); } catch (e) { f = { format: v => '$' + num(v) }; } return x => f.format(x || 0); });      // (an older browser knows no short sign)
  // Is this entity an organisation? Mench says (LEGEND.orgs: the entities placed under a kind of @OrganizationTypes), by handle.
  let orgsOf = null, orgSet = new Set();
  const isOrg = u => { if (orgsOf !== LEGEND.orgs) { orgsOf = LEGEND.orgs; orgSet = new Set(orgsOf || []); } const h = String(u.handle || u.entity || '').toLowerCase(); return !!h && orgSet.has(h); };
  // The picture of a person, an entity or a site: an image, an icon, an emoji, or failing those a first letter. An
  // organisation's is square, everyone else's round: the one view serves both, and the shape says which it is.
  const isEmoji = c => !!c && c.length <= 16 && !/[\w<>&\s]/.test(c);
  const avatar = (u, size = '') => {
    const c = String(u.cover || '').trim(), letter = esc((u.name || u.handle || '?').trim().slice(0, 1).toUpperCase());
    const inner = /^https:\/\/\S+$/.test(c) && isVideo(c) ? icon('play')      // an entity that stands for a video
      : /^(https:\/\/|\/)\S+$/.test(c) ? '<img src="' + esc(c) + '" alt="" loading="lazy" data-letter="' + letter + '">'
      : ICON_CLASS.test(c) ? kit ? iconBy(c) : '<span data-fa="' + esc(c) + '">' + letter + '</span>'
      : isEmoji(c) ? esc(c) : letter;
    return '<span class="av ' + size + (isOrg(u) ? ' org' : '') + '">' + inner + '</span>';
  };
  // A site's own logo: wherever it stands it has no line around it, and one that is an emoji stands by itself (web/styles.css)
  const siteLogo = (size = '', site = SITE) => avatar({ cover: site.logo, name: site.name }, size + ' logo' + (isEmoji(String(site.logo || '').trim()) ? ' emoji' : ''));
  const MEDIA = /^https:\/\/\S+\.(jpe?g|png|gif|webp|mp4|webm|mov)(\?\S*)?$/i;
  const isVideo = u => /\.(mp4|webm|mov)(\?|$)/i.test(u);
  /* Whoever keeps a picture learns from its address that the intent was opened, by whom it was asked for, and whatever words were put
     in the address: an AI model that a web page took over could send out what it was told that way. So a line that is the address
     of a picture or a video loads by itself only where Mench keeps the file (LEGEND.pics, from the server). Any other waits for a
     press, and says whose it is. */
  const picOurs = u => { try { const { hostname: h } = new URL(u); return h === location.hostname || (!!LEGEND.pics && u.startsWith(LEGEND.pics)); } catch (e) { return false; } };
  const picHost = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const picWaits = u => '<p class="picwait"><button type="button" class="btn small line" data-picwait="' + esc(u) + '" title="' + esc(u.slice(0, 300)) + '">' + icon(isVideo(u) ? 'film' : 'image') + ' '
    + (isVideo(u) ? Hx('SayShowTheVideoFrom6oxd', "Show the video from {}", esc(picHost(u))) : Hx('SayShowThePictureFrom9fo6', "Show the picture from {}", esc(picHost(u)))) + '</button></p>';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-picwait]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const u = b.dataset.picwait; b.closest('.picwait').outerHTML = mediaBlock([{ url: u, kind: isVideo(u) ? 'video' : 'photo', handle: '', says: '', out: true }]);
  }, true);
  // The photos and videos of an intent, where the intent references them: each is an entity on Mench (older intents hold a
  // file's address on a line instead). Referenced one after another, they stand together like this; with words between
  // them, each stands where it is referenced. One is shown whole. Two, three or four stand beside each other, cropped to
  // fit: two side by side, three as one tall and two stacked, four as two rows. More than four show the first four, the
  // last of them counting the rest. A press opens the one pressed, large, with the others of its group a step to either side.
  const voiceBlock = f => '<figure class="media voice"><audio controls preload="metadata" src="' + esc(f.url) + '"></audio>' + (f.says ? '<figcaption>' + esc(f.says) + '</figcaption>' : '') + '</figure>';
  // a PDF is opened by the browser itself, in a tab of its own
  const paperLink = f => '<a class="btn small line" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + icon('file') + ' ' + Hx('SayOpenThePDF0e50', "Open the PDF") + '</a>';
  function mediaBlock(all) {
    if (!all || !all.length) return '';
    const items = all.filter(f => f.kind !== 'audio' && f.kind !== 'document'), sound = all.filter(f => f.kind === 'audio').map(voiceBlock).join('') + all.filter(f => f.kind === 'document').map(f => '<p>' + paperLink(f) + (f.says ? ' ' + esc(f.says) : '') + '</p>').join('');      // a voice note plays where it stands
    if (!items.length) return sound;
    return sound + mediaGrid(items);
  }
  function mediaGrid(items) {
    const cell = (f, i, extra) => '<button type="button" class="mcell' + (f.kind === 'video' ? ' vid' : '') + '" data-zoom="' + i + '" aria-label="' + Hx('SayOpenOf29ba', "Open {} {} of {}", (f.kind === 'video' ? Hx('SayVideo4m90', "video") : Hx('SayPhoto793q', "photo")), (i + 1), '' + items.length + (f.says || f.shows ? ': ' + esc(f.says || f.shows) : '')) + '">'
      + (f.kind === 'video' ? '<video src="' + esc(f.url) + '#t=0.1" muted playsinline preload="none" tabindex="-1"></video><span class="mplay">' + icon('play') + '</span>' : '<img src="' + esc(f.url) + '" alt="' + esc(f.says || f.shows) + '" loading="lazy"' + (f.out ? ' referrerpolicy="no-referrer"' : '') + '>')
      + (extra ? '<span class="mmore">+' + extra + '</span>' : '') + '</button>';
    const data = ' data-media="' + esc(JSON.stringify(items)) + '"';
    if (items.length === 1) { const f = items[0];
      return '<figure class="media one"' + data + '>' + (f.kind === 'video' ? '<video src="' + esc(f.url) + '" controls muted playsinline preload="none"></video>' : cell(f, 0))
        + (f.says || f.handle ? '<figcaption>' + (f.handle ? '<a class="at" href="/@' + esc(f.handle) + '">@' + esc(f.handle) + '</a>' + (f.says ? ' ' : '') : '') + esc(f.says) + '</figcaption>' : '') + '</figure>'; }
    const shown = items.slice(0, 4);
    return '<div class="media mgrid n' + shown.length + '"' + data + '>' + shown.map((f, i) => cell(f, i, i === 3 && items.length > 4 ? items.length - 4 : 0)).join('') + '</div>';
  }
  // one that is taller than it is wide is whole as well: it stands at its own width, and nothing of it is cut off to fill the column
  for (const kind of ['load', 'loadedmetadata']) document.addEventListener(kind, e => { const m = e.target, fig = m.closest && m.closest('.media.one'); if (fig) fig.classList.toggle('tall', (m.videoHeight || m.naturalHeight || 0) > (m.videoWidth || m.naturalWidth || 0)); }, true);
  // the ones an intent's text did not place (cut short on a card, or never referenced in its words): together, under it
  const mediaOf = (p, rest) => mediaBlock(rest || p.files || []);
  // one of them, large: the others a press or an arrow key away, with what its intent says about it and the entity it is
  const zoom = { items: [], at: 0, box: null };
  function zoomShow() {
    const f = zoom.items[zoom.at], many = zoom.items.length > 1, box = zoom.box;
    box.querySelector('.zstage').innerHTML = f.kind === 'video' ? '<video src="' + esc(f.url) + '" controls autoplay playsinline></video>' : '<img src="' + esc(f.url) + '" alt="' + esc(f.says || f.shows) + '"' + (f.out ? ' referrerpolicy="no-referrer"' : '') + '>';
    box.querySelector('.zfoot').innerHTML = (many ? '<span class="zn">' + (zoom.at + 1) + ' / ' + zoom.items.length + '</span>' : '') + (f.says || f.shows ? '<span class="zsays">' + esc(f.says || f.shows) + '</span>' : '') + (f.handle ? '<a href="/@' + esc(f.handle) + '">@' + esc(f.handle) + '</a>' : '');
    for (const b of box.querySelectorAll('[data-zstep]')) b.hidden = !many;
  }
  function zoomOpen(items, at) {
    if (!zoom.box) {
      const d = document.createElement('dialog'); d.className = 'zoom'; d.setAttribute('aria-label', Tx('SayPhotosAndVideos', "Photos and videos"));
      d.innerHTML = '<button type="button" class="zx" data-zclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button><button type="button" class="zprev" data-zstep="-1" aria-label="' + Hx('SayTheOneBefore', "The one before") + '">' + icon('chevron-left') + '</button>'
        + '<div class="zstage"></div><button type="button" class="znext" data-zstep="1" aria-label="' + Hx('SayTheNextOne', "The next one") + '">' + icon('chevron-right') + '</button><div class="zfoot"></div>';
      document.body.appendChild(d); zoom.box = d;
      d.addEventListener('click', e => {
        const step = e.target.closest('[data-zstep]');
        if (step) { zoom.at = (zoom.at + Number(step.dataset.zstep) + zoom.items.length) % zoom.items.length; return zoomShow(); }
        if (e.target.closest('a')) return d.close();                                   // on to the entity that stands for the file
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
  // the icon of a type of link: its mark where it has one
  const typeIcon = t => t.mark ? '<code>' + esc(t.mark) + '</code>' : coverIcon(t.icon);
  // the row of tabs of an app that has them (TABS, page/start.js), the one open marked: each says its own name and its number (tabsDrawn, page/menucount.js), an app's the one the left menu would show of it (the Calendar in Tasks is of tasks alone, and so is its number), a part's the one its page read last. An app may say itself which part is open, and what stands after them all (`tabs` on its view: Messages, with the views a member made)
  const tabRow = view => { const app = overOf(view) || view, menu = TABS[app], own = WHOLE.has(app), its = (views[app] || {}).tabs, at = () => (its ? its.at() : partAt(app)), tab = (e, href, on, key, num) => '<a data-keep href="' + href + '"' + (on ? ' aria-current="page"' : WHILE_ANY.has(e.key) && !(WHILE_ANY.get(e.key) && given(WHILE_ANY.get(e.key))) ? ' data-whileany hidden' : '') + key + '><span>' + esc(e.name) + '<i ' + num + ' hidden></i></span></a>';      // own: Marketplace counts its tabs itself, and none is open while the page of one app is
    return !menu ? '' : '<nav class="tabs sub apptabs" aria-label="' + esc(W(menu)) + '">' + tabsOf(app).map(e => APP_VIEWS[e.key] && !own ? tab(e, urlOf(e.key), e.key === view, ' data-mkey="' + (e.key === 'calendar' ? 'taskcalendar' : String(APP_VIEWS[e.key]).toLowerCase()) + '"', 'data-mnum')
      : tab(e, partUrl(app, e), (own || view === app) && e.key === at() && !(own && route()[1]), '', 'data-part="' + esc(e.key) + '"')).join('') + (its ? its.more() : '') + '</nav>'; };
  // an app's own name and icon over its page; over a tab of an app, that app's and the row of its tabs, and under that row what belongs to the tab (`extra`). `top`: what stands beside the name whichever tab is open. Two tabs at the most stand on the line of the name, at its far end (`few`), and so do those of an app Mench lists for it (BESIDE)
  const appHead = (handle, extra = '', top = '') => { const view = Object.keys(APP_VIEWS).find(v => APP_VIEWS[v] === handle), over = overOf(view) ? APP_VIEWS[overOf(view)] : handle, tabs = tabRow(view), few = !!tabs && !SHEETS.has(view) && (BESIDE.has(overOf(view) || view) || tabsOf(overOf(view) || view).length < 3), one = few || SHEETS.has(view);      // (over a sheet, which needs the height, on the line of the name)
    return '<div class="head' + (few ? ' few' : one ? ' one' : '') + '"><h1><a class="apn" href="/@' + esc(H(over)) + '" data-appdoes="' + esc(H(over)) + '">' + pic(over) + esc(W(over)) + '</a>' + (tabs ? top : extra + top) + '</h1>' + (one ? tabs + '</div>' : '</div>' + tabs) + (tabs && extra ? '<div class="tabbar2">' + extra + '</div>' : ''); };
