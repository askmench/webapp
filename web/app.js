/* Mench web app: reads the ledger through the server's API.
   Addresses: /            the home feed of the site you are on
              /hashtag     one post; opening it enters discovery mode, where its author's sequence decides what comes next
              /@handle     one person or source
              /login, /explore, /ledger   built-in apps, which take precedence over a hashtag of the same name */
(() => {
  'use strict';
  const SITE = window.MENCH_SITE || { name: 'Mench', handle: 'MENCH' };
  const APPS = ['explore', 'ledger', 'login', 'notifications', 'saved'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = async path => { const r = await fetch(path, { headers: { accept: 'application/json' } }); if (r.status === 404) return null; if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The server did not answer'); return r.json(); };

  /* ---------- icons: the Font Awesome kit when it loads, a small free set otherwise ---------- */
  let kit = false;
  const icon = name => {
    if (kit) return '<i class="far fa-' + name.replace(/-on$/, '') + (/-on$/.test(name) ? ' fas' : '') + '" aria-hidden="true"></i>';
    const d = (window.MENCH_ICONS || {})[name] || (window.MENCH_ICONS || {})[name.replace(/-on$/, '')];
    return d ? '<svg class="ic" viewBox="0 0 ' + d[0] + ' ' + d[1] + '" aria-hidden="true"><path d="' + d[2] + '"/></svg>' : '';
  };
  let tries = 0;
  const probe = setInterval(() => {
    if (window.FontAwesome || window.FontAwesomeKitConfig) { kit = true; clearInterval(probe); render(); } else if (++tries > 20) clearInterval(probe);
  }, 300);

  /* ---------- small renderers ---------- */
  const ago = t => { const s = (Date.now() - new Date(t).getTime()) / 1000; if (!(s >= 0)) return ''; return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : s < 31536000 ? Math.floor(s / 86400) + 'd' : Math.floor(s / 31536000) + 'y'; };
  const num = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n || 0);
  const avatar = (u, size = '') => {
    const pic = /^https:\/\/\S+$/.test(u.cover || '') ? '<img src="' + esc(u.cover) + '" alt="" loading="lazy">' : esc((u.name || u.handle || '?').trim().slice(0, 1).toUpperCase());
    return '<span class="av ' + size + '">' + pic + '</span>';
  };
  const MEDIA = /^https:\/\/\S+\.(jpe?g|png|gif|webp|mp4|webm|mov)(\?\S*)?$/i;
  function rich(text) {
    const media = [];
    const html = String(text || '').split('\n').map(line => {
      const t = line.trim();
      if (MEDIA.test(t)) { media.push(t); return ''; }
      return '<p>' + esc(line).replace(/(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9][A-Za-z0-9._]{0,80})/g, (all, lead, prefix, sign, name) => {
        name = name.replace(/[._]+$/, '');
        return lead + prefix + '<a class="' + (sign === '#' ? 'tag' : 'at') + '" href="/' + (sign === '@' ? '@' : '') + name + '">' + (sign === '@' ? '@' : '') + name + '</a>';
      }).replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (all, lead, url) => lead + '<a href="' + url + '" rel="noopener nofollow" target="_blank">' + url.replace(/^https?:\/\//, '').slice(0, 48) + '</a>') + '</p>';
    }).join('');
    const shown = media.map(u => '<div class="media">' + (/\.(mp4|webm|mov)(\?|$)/i.test(u) ? '<video src="' + esc(u) + '" controls playsinline preload="metadata"></video>' : '<img src="' + esc(u) + '" alt="" loading="lazy">') + '</div>').join('');
    return { html, media: shown };
  }
  function card(p) {
    const body = rich(p.text.length > 420 ? p.text.slice(0, 420) + '…' : p.text);
    return '<article class="post" data-go="/' + esc(p.hashtag) + '">' + '<a href="/@' + esc(p.author.handle) + '" aria-label="' + esc(p.author.name) + '">' + avatar(p.author) + '</a><div>'
      + '<div class="who"><b>' + esc(p.author.name || p.author.handle) + '</b><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + (p.pinned ? ' · Pinned' : '') + '</span></div>'
      + '<div class="text"><p class="t">' + esc(p.title) + '</p>' + body.html + '</div>' + body.media
      + (p.counts.next ? '<div class="seq">' + icon('play') + '<b>Sequence</b><span class="dim">' + p.counts.next + (p.counts.next === 1 ? ' post follows' : ' posts follow') + '</span></div>' : '')
      + '<div class="acts"><span>' + icon('comment') + '</span><span>' + icon('retweet') + ' ' + num(p.counts.next) + '</span><span>' + icon('heart') + ' ' + num(p.counts.likes) + '</span><span>' + icon('chart-bar') + ' ' + num(p.counts.views) + '</span><span>' + icon('bookmark') + '</span></div>'
      + '</div></article>';
  }
  const empty = (title, line) => '<div class="empty"><b>' + esc(title) + '</b>' + esc(line) + '</div>';
  const head = (title, back) => '<div class="head"><h1>' + (back ? '<a href="/" data-back aria-label="Back">' + icon('arrow-left') + '</a>' : '') + esc(title) + '</h1></div>';

  /* ---------- views ---------- */
  const views = {
    async home() {
      const bg = SITE.background || '', video = /\.(mp4|webm|mov)(\?|$)/i.test(bg);
      const hero = '<div class="hero">' + (!bg ? '' : video ? '<video src="' + esc(bg) + '" autoplay muted loop playsinline></video>' : '<img src="' + esc(bg) + '" alt="">')
        + '<div>' + avatar(SITE, 'l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p></div></div>';
      const tabs = '<div class="head"><div class="tabs"><a href="/" aria-current="page"><span>For you</span></a><a href="/login"><span>Following</span></a></div></div>';
      const feed = await get('/api/feed');
      return tabs + hero + (feed.posts.length ? feed.posts.map(card).join('') : empty('Nothing here yet', 'Posts that start a sequence on ' + SITE.name + ' will appear here.'));
    },
    async post(tag) {
      const p = await get('/api/post/' + encodeURIComponent(tag));
      if (!p) return head('Post', true) + empty('#' + tag + ' does not exist', 'The hashtag may have been renamed or removed.');
      if (p.locked) return head('Post', true) + '<div class="empty">' + icon('lock') + '<b>#' + esc(p.hashtag) + ' is limited</b>Sign in to see whether it is open to you.<br><br><a class="btn" href="/login">Sign in</a></div>';
      const body = rich(p.text), choice = p.input === 'single' || p.input === 'multi';
      const next = p.nexts[0];
      document.title = p.title + ' | ' + SITE.name;
      views.nextHref = !choice && next ? '/' + next.hashtag : null;
      return head('Discovery', true)
        + (p.previous ? '<div class="prog">' + icon('link') + '<span>Follows <a class="tag" href="/' + esc(p.previous) + '">' + esc(p.previous) + '</a></span></div>' : '')
        + '<div class="now"><div class="who" style="align-items:center;gap:10px"><a href="/@' + esc(p.author.handle) + '">' + avatar(p.author) + '</a><div><b>' + esc(p.author.name || p.author.handle) + '</b><br><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + '</span></div></div>'
        + '<div class="text"><p class="t">' + esc(p.title) + '</p>' + body.html + '</div>' + body.media
        + (choice ? '<div class="opts">' + p.nexts.map(n => '<a class="opt" href="/' + esc(n.hashtag) + '">' + esc(n.title || n.hashtag) + '</a>').join('') + '</div>' : '')
        + (p.input === 'text' ? '<p class="hint">This step asks for a written answer. <a class="at" href="/login">Sign in</a> to answer it.</p>' : '')
        + '<div class="go">' + (views.nextHref ? '<a class="btn" href="' + esc(views.nextHref) + '">' + (p.start ? 'Start' : 'Next') + '</a>' : '')
        + '<span class="hint">' + (p.tree > 1 ? 'A sequence of ' + p.tree + ' posts by @' + esc(p.author.handle) + '.' : '') + (views.nextHref ? ' Swipe up or press ↓ to continue.' : choice ? ' Pick one to continue.' : '') + (p.closedNexts ? ' ' + p.closedNexts + ' further ' + (p.closedNexts === 1 ? 'step is' : 'steps are') + ' limited.' : '') + '</span></div>'
        + '<div class="acts"><span>' + icon('retweet') + ' ' + num(p.counts.next) + '</span><span>' + icon('heart') + ' ' + num(p.counts.likes) + '</span><span>' + icon('chart-bar') + ' ' + num(p.counts.views) + '</span><span>' + icon('bookmark') + ' ' + num(p.counts.saves) + '</span></div></div>'
        + (!choice && p.nexts.length > 1 ? '<div class="card" style="margin:14px 16px"><h2>Also leads to</h2>' + p.nexts.slice(1).map(n => '<a class="li" href="/' + esc(n.hashtag) + '"><div><b>' + esc(n.title || n.hashtag) + '</b><br><span class="dim">#' + esc(n.hashtag) + '</span></div>' + icon('chevron-right') + '</a>').join('') + '</div>' : '')
        + (!p.nexts.length && !p.closedNexts ? '<div class="done"><b>End of this sequence</b><span class="dim">' + (p.previous ? 'You reached the last post.' : 'This post stands on its own.') + '</span></div>' : '');
    },
    async user(handle) {
      const u = await get('/api/user/' + encodeURIComponent(handle));
      if (!u) return head('Profile', true) + empty('@' + handle + ' does not exist', 'The handle may have changed.');
      document.title = u.name + ' (@' + u.handle + ') | ' + SITE.name;
      return head(u.name || u.handle, true) + '<div class="cover"></div><div class="prof"><div class="top">' + avatar(u, 'l') + '</div><h2>' + esc(u.name || u.handle) + '</h2><span class="dim">@' + esc(u.handle) + '</span>'
        + '<div class="text" style="margin-top:8px">' + rich(u.bio).html + '</div><div class="nums"><span><b>' + num(u.postCount) + '</b> posts</span></div></div>'
        + (u.posts.length ? u.posts.map(card).join('') : empty('No public posts', '@' + u.handle + ' has not published anything open to everyone.'));
    },
    async explore() {
      const text = new URLSearchParams(location.search).get('q') || '';
      const r = text.trim().length >= 2 ? await get('/api/search?q=' + encodeURIComponent(text)) : { posts: [], users: [] };
      return head('Explore') + '<form class="note" data-search><input class="field" name="q" value="' + esc(text) + '" placeholder="Search posts and people" aria-label="Search posts and people"></form>'
        + r.users.map(u => '<a class="post" href="/@' + esc(u.handle) + '">' + avatar(u) + '<div><b>' + esc(u.name || u.handle) + '</b><br><span class="dim">@' + esc(u.handle) + '</span></div></a>').join('')
        + r.posts.map(card).join('') + (text && !r.posts.length && !r.users.length ? empty('No results', 'Try a different word.') : !text ? empty('Search ' + SITE.name, 'Find a post by its hashtag or first line, or a person by name.') : '');
    },
    async ledger() {
      const l = await get('/ledger.json');
      return head('Ledger') + '<div class="note"><span>Everything on Mench is one chain of records. Each record carries the hash of the one before it, so nothing can be changed without it showing.</span></div>'
        + '<div class="scroll"><table class="ledger"><tr><th>Chains</th><td>' + l.chains.toLocaleString() + '</td></tr><tr><th>People and sources</th><td>' + l.users.toLocaleString() + '</td></tr><tr><th>Posts</th><td>' + l.posts.toLocaleString() + '</td></tr><tr><th>Live links</th><td>' + l.links.toLocaleString() + '</td></tr>'
        + '<tr><th>Latest chain</th><td>' + esc(l.last.id) + '</td></tr><tr><th>Its hash</th><td>' + esc(l.last.hash) + '</td></tr></table></div>';
    },
    async login() {
      return head('Sign in') + '<div class="empty"><b>Sign in to ' + esc(SITE.name) + '</b>You will enter your email and receive a one-time code. This is being connected and will open here shortly.</div>';
    }
  };
  views.notifications = views.saved = async () => head('Sign in') + '<div class="empty"><b>Sign in to see this</b><a class="btn" href="/login" style="margin-top:12px">Sign in</a></div>';

  /* ---------- shell and routing ---------- */
  function route() {
    const path = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '');
    if (!path) return ['home'];
    if (path.startsWith('@')) return ['user', path.slice(1)];
    if (APPS.includes(path.toLowerCase())) return [path.toLowerCase()];
    return ['post', path.split('/')[0]];
  }
  const NAV = [['/', 'home', 'Home'], ['/explore', 'search', 'Explore'], ['/notifications', 'bell', 'Notifications'], ['/saved', 'bookmark', 'Saved'], ['/ledger', 'link', 'Ledger'], ['/login', 'user', 'Sign in']];
  function chrome(name) {
    const cur = href => (href === '/' ? name === 'home' : href.slice(1) === name) ? ' aria-current="page"' : '';
    $('nav').innerHTML = NAV.map(([href, ic, label]) => '<a href="' + href + '"' + cur(href) + '>' + icon(ic) + '<span>' + label + '</span></a>').join('');
    $('tabbar').innerHTML = [NAV[0], NAV[1], NAV[4], NAV[5]].map(([href, ic, label]) => '<a href="' + href + '" aria-label="' + label + '"' + cur(href) + '>' + icon(ic) + '</a>').join('');
    $('postbtn').innerHTML = icon('feather') + '<span>Post</span>';
    $('fab').innerHTML = icon('plus');
  }
  let turn = 0;
  async function render() {
    const [name, arg] = route(), mine = ++turn;
    chrome(name);
    document.title = SITE.name;
    try {
      const html = await (views[name] || views.home)(arg);
      if (mine !== turn) return;
      $('main').innerHTML = html;
    } catch (e) { if (mine === turn) $('main').innerHTML = head(SITE.name) + empty('That did not load', e.message + '. Try again in a moment.'); }
  }
  function go(href) { history.pushState(null, '', href); window.scrollTo(0, 0); render(); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a) {
      const href = a.getAttribute('href') || '';
      if (a.hasAttribute('data-back') && history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); return history.back(); }
      if (href.startsWith('/') && !a.target && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(href); }
      return;
    }
    const post = e.target.closest('[data-go]');
    if (post && !window.getSelection().toString()) go(post.dataset.go);
  });
  document.addEventListener('submit', e => { if (e.target.matches('[data-search]')) { e.preventDefault(); go('/explore?q=' + encodeURIComponent(new FormData(e.target).get('q') || '')); } });
  document.addEventListener('keydown', e => { if ((e.key === 'ArrowDown' || e.key === 'Enter') && views.nextHref && route()[0] === 'post' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && e.key !== 'Enter') { e.preventDefault(); go(views.nextHref); } });
  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (y0 === null || route()[0] !== 'post' || !views.nextHref) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd && y0 - e.changedTouches[0].clientY > 80) go(views.nextHref);
    y0 = null;
  }, { passive: true });
  window.addEventListener('popstate', render);

  $('brand').innerHTML = '<img src="/logo.svg" alt="" width="34" height="34"><span>' + esc(SITE.name) + '</span>';
  $('mbrand').innerHTML = $('brand').innerHTML;
  $('side').innerHTML = '<form class="search" data-search><input name="q" placeholder="Search" aria-label="Search"></form>'
    + '<div class="card"><h2>' + esc(SITE.name) + '</h2><div class="li"><div>' + esc(SITE.tagline || 'A site on the Mench network.') + '</div></div><a class="li" href="/@' + esc(SITE.handle) + '"><div class="dim">@' + esc(SITE.handle) + ' on Mench</div></a></div>'
    + '<div class="card"><h2>How it works</h2><div class="li"><div>Every <b>#hashtag</b> is one post and every <b>@handle</b> is one source. Open a post and its author decides what you discover next.</div></div><a class="li" href="/ledger"><div class="dim">See the ledger</div></a></div>'
    + '<div class="foot"><a href="https://github.com/askmench/webapp" target="_blank" rel="noopener">Open source</a><span>Runs on the Mench ledger</span></div>';
  render();
})();
