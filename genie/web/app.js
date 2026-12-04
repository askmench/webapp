/* Genie's dashboard: the Talk To Genie sites as the Mench ledger records them. Everything on screen is read from the
   ledger when the page opens; nothing is typed in here, and this page changes nothing. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = x => Number(x || 0).toLocaleString('en');
  const GENIE = '\u{1F9DE}‍♂️';
  let ME = null, MENCH = 'https://mench.com', DATABASE = '';

  class Stop extends Error { constructor(status, text) { super(text); this.status = status; } }
  async function get(path) {
    const r = await fetch(path, { headers: { accept: 'application/json' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Stop(r.status, j.error || 'The server did not answer');
    return j;
  }
  const day = t => new Date(t).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
  const ago = t => { const s = (Date.now() - new Date(t).getTime()) / 1000; if (!(s >= 0)) return ''; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : s < 2592000 ? Math.floor(s / 86400) + ' d ago' : day(t); };
  // The picture of a person or a site: an image, an emoji, or failing those a first letter. (Icon names are Mench's own and are not drawn here.)
  const avatar = (u, sq) => {
    const c = String(u.cover || '').trim(), letter = esc((u.name || u.handle || '?').trim().slice(0, 1).toUpperCase());
    return '<span class="av' + (sq ? ' sq' : '') + '" aria-hidden="true">' + (/^https:\/\/\S+$/.test(c) ? '<img src="' + esc(c) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : c && c.length <= 16 && !/[\w<>&\s]/.test(c) ? esc(c) : letter) + '</span>';
  };
  const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
  const first = name => String(name || '').trim().split(/\s+/)[0] || '';
  const none = (title, line) => '<div class="none"><b>' + esc(title) + '</b>' + line + '</div>';
  const KINDS = [['person', 'A person joined or changed'], ['post', 'A post was written or changed'], ['link', 'A link was made'], ['voided', 'Something was removed']];

  /* ---------- the lamp line: every chain written on Genie's sites, placed by when it was written ---------- */
  function lamp(o) {
    const pts = o.line, W = 1000, H = 76, top = 14, base = 58;
    if (!pts.length) return none('Nothing has been written on Genie\'s sites yet', 'The first sign-up, post or view on talktogenie.ai will show here as a mark in time.');
    const t0 = new Date(pts[0].t).getTime(), t1 = Math.max(new Date(pts[pts.length - 1].t).getTime(), t0 + 1), x = t => 6 + (new Date(t).getTime() - t0) / (t1 - t0) * (W - 12);
    const ticks = pts.map(p => '<line class="tick k-' + p.k + '" x1="' + x(p.t).toFixed(1) + '" x2="' + x(p.t).toFixed(1) + '" y1="' + (p.k === 'link' ? top + 14 : top) + '" y2="' + base + '"><title>' + esc(day(p.t) + ': ' + (KINDS.find(k => k[0] === p.k) || ['', ''])[1].toLowerCase()) + '</title></line>').join('');
    return '<figure class="lamp" aria-label="When each of the ' + n(o.totals.chains) + ' chains on Genie\'s sites was written"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img"><line class="base" x1="0" x2="' + W + '" y1="' + (base + 6) + '" y2="' + (base + 6) + '"/>' + ticks + '</svg>'
      + '<div class="ends"><span>' + esc(day(o.first)) + '</span><span>' + esc(day(o.last)) + '</span></div>'
      + '<div class="key">' + KINDS.filter(k => pts.some(p => p.k === k[0])).map(k => '<span><i class="k-' + k[0] + '"></i>' + esc(k[1]) + '</span>').join('') + '</div></figure>';
  }

  /* ---------- the pages ---------- */
  const views = {
    async overview() {
      const o = await get('/api/overview'), t = o.totals;
      return '<header><h1>' + esc(greet() + (first(ME.name) ? ', ' + first(ME.name) : '')) + '</h1><p>What the Mench ledger holds for Genie\'s sites, read a moment ago' + (o.last ? '. The newest chain was written ' + esc(ago(o.last)) + '.' : '.') + '</p></header>'
        + lamp(o)
        + '<div class="count"><div><b>' + n(t.chains) + '</b><span>' + (t.chains === 1 ? 'chain' : 'chains') + ' written on Genie\'s sites</span></div><div><b>' + n(t.people) + '</b><span>' + (t.people === 1 ? 'person' : 'people') + ' under the sites</span></div>'
        + '<div><b>' + n(t.posts) + '</b><span>' + (t.posts === 1 ? 'post' : 'posts') + ' written there</span></div><div><b>' + n(t.views) + '</b><span>' + (t.views === 1 ? 'view' : 'views') + ' recorded there</span></div></div>'
        + '<h2>The sites</h2><div class="list">' + o.sites.map(s => '<a class="item" href="' + esc(MENCH + '/@' + s.handle) + '" target="_blank" rel="noopener">' + avatar(s) + '<div><div class="t">' + esc(s.name) + '</div><div class="s">' + esc([s.host, '@' + s.handle].filter(Boolean).join(' · ')) + '</div></div>'
          + '<div class="r"><b>' + n(s.people) + '</b>' + (s.people === 1 ? 'person' : 'people') + (s.pinned ? ', ' + n(s.pinned) + ' pinned' : '') + '</div></a>').join('') + '</div>'
        + '<p class="note">The whole ledger holds ' + n(t.ledger) + ' chains. A chain belongs to Genie when it was written on one of Genie\'s sites.</p>';
    },
    async people() {
      const d = await get('/api/people');
      return '<header><h1>People</h1><p>Everyone the ledger places under one of Genie\'s sites, newest first, with how each is placed. Emails and phone numbers are sealed on the ledger and are not shown here.</p></header>'
        + '<h2>' + n(d.people.length) + (d.people.length === 1 ? ' person' : ' people') + '</h2>'
        + (d.people.length ? '<div class="list">' + d.people.map(p => '<a class="item" href="' + esc(MENCH + '/@' + p.handle) + '" target="_blank" rel="noopener">' + avatar(p) + '<div><div class="t">' + esc(p.name || p.handle) + (p.admin ? '<span class="tag">Admin</span>' : '') + '</div>'
          + '<div class="s">@' + esc(p.handle) + ' · ' + esc(p.ways.map(w => w.how).filter((x, i, a) => a.indexOf(x) === i).join(', ')) + '</div></div><div class="r"><b>' + esc(day(p.since)) + '</b>since</div></a>').join('') + '</div>'
          : none('Nobody yet', 'People appear here when they sign up on talktogenie.ai, or when someone places them under <code>@TalkToGenieAI</code> on Mench.'))
        + '<p class="note">To let someone into this dashboard, place them under <code>@TalkToGenieAI</code> on Mench with the link type <code>Admin</code>. Remove that link and they are out within a minute.</p>';
    },
    async posts() {
      const d = await get('/api/posts');
      return '<header><h1>Posts</h1><p>The posts Genie\'s sites pin, and the posts written on them. Views count the times a member started or continued through a post.</p></header>'
        + '<h2>' + n(d.posts.length) + (d.posts.length === 1 ? ' post' : ' posts') + '</h2>'
        + (d.posts.length ? '<div class="list">' + d.posts.map(p => '<a class="item" href="' + esc(MENCH + '/' + p.hashtag) + '" target="_blank" rel="noopener"><span class="av sq" aria-hidden="true">#</span><div><div class="t">' + esc(p.title || '#' + p.hashtag) + (p.pinned ? '<span class="tag">Pinned</span>' : '') + (p.limited ? '<span class="tag">Limited</span>' : '') + '</div>'
          + '<div class="s">#' + esc(p.hashtag) + (p.by.handle ? ' · by @' + esc(p.by.handle) : '') + ' · ' + esc(day(p.time)) + (p.leads ? ' · leads to ' + n(p.leads) : '') + '</div></div><div class="r"><b>' + n(p.views) + '</b>' + (p.views === 1 ? 'view' : 'views') + '</div></a>').join('') + '</div>'
          : none('No posts yet', 'A post appears here when it is written on talktogenie.ai, or when a Genie site pins it.'));
    },
    async activity() {
      const d = await get('/api/activity');
      return '<header><h1>Activity</h1><p>The newest chains written on Genie\'s sites: what kind, who wrote it, and what it joined. What a link says is not shown here.</p></header>'
        + '<h2>' + (d.chains.length ? 'The newest ' + n(d.chains.length) : 'Nothing yet') + '</h2>'
        + (d.chains.length ? '<div class="list">' + d.chains.map(c => '<div class="item"><span class="av sq" aria-hidden="true">' + (c.kind === 'person' ? '@' : c.kind === 'post' ? '#' : c.kind === 'voided' ? '×' : '↔') + '</span><div><div class="t"><span class="dot k-' + c.kind + '"></span>' + esc(c.what) + (c.replaces && c.kind !== 'voided' ? '<span class="tag">New version</span>' : '') + '</div>'
          + '<div class="s">' + esc([c.by.handle ? 'by @' + c.by.handle : '', c.joins.join(' → ')].filter(Boolean).join(' · ')) + '</div></div><div class="r" title="' + esc(new Date(c.time).toLocaleString('en')) + '"><b>' + esc(ago(c.time)) + '</b>chain ' + esc(c.id) + '</div></div>').join('') + '</div>'
          : none('Nothing has been written on Genie\'s sites yet', 'Every sign-up, post, view and link made on talktogenie.ai will be listed here.'));
    }
  };
  const NAV = [['/', 'overview', 'Overview'], ['/people', 'people', 'People'], ['/posts', 'posts', 'Posts'], ['/activity', 'activity', 'Activity']];
  const where = () => (NAV.find(x => x[0] === location.pathname) || NAV[0]);

  function gate(title, line, button) {
    document.body.className = 'gate';
    $('app').className = '';
    $('app').innerHTML = '<main class="door"><div class="mark" aria-hidden="true">' + GENIE + '</div><h1>' + esc(title) + '</h1><p>' + esc(line) + '</p>' + (button ? '<a class="go" href="' + button[0] + '">' + esc(button[1]) + '</a>' : '')
      + '<small>Sign-in goes through Mench: a one-time code, and no password.</small></main>';
  }
  let turn = 0;
  async function render() {
    const mine = ++turn, [href, name, label] = where();
    document.title = label + ' | Genie';
    document.body.className = '';
    $('app').className = 'frame';
    $('app').innerHTML = '<aside class="rail"><a class="brand" href="/"><span aria-hidden="true">' + GENIE + '</span><b>Genie</b></a><nav aria-label="Sections">' + NAV.map(x => '<a href="' + x[0] + '"' + (x[0] === href ? ' aria-current="page"' : '') + '>' + x[2] + '</a>').join('') + '</nav>'
      + '<div class="who"><b>' + esc(ME.name || '@' + ME.handle) + '</b><a href="/logout">Sign out</a></div></aside><main class="page" id="page"><p class="quiet">Reading the ledger…</p></main>';
    try {
      const html = await views[name]();
      if (mine !== turn) return;
      $('page').innerHTML = html + '<p class="foot">Read-only. This dashboard reads the <a href="' + esc(MENCH) + '" target="_blank" rel="noopener">Mench</a> ledger and writes nothing to it.</p>';
    } catch (e) {
      if (mine !== turn) return;
      if (e.status === 401) return gate('Genie', 'The dashboard for Genie\'s admins.', ['/login', 'Sign in with Mench']);
      if (e.status === 403) return gate('This is no longer open to you', 'Your place among Genie\'s admins was removed on the ledger.', ['/logout', 'Sign out']);
      $('page').innerHTML = '<header><h1>' + esc(label) + '</h1></header>' + (e.status === 503
        ? '<div class="none"><b>The database is not connected yet</b>This service needs one setting on Render: <code>DATABASE_URL</code>, the internal address of the Mench database. Once it is saved the service restarts and this page fills in.</div>'
        : none('That did not load', esc(e.message) + '. Try again in a moment.'));
    }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || a.target || e.metaKey || e.ctrlKey) return;
    const to = a.getAttribute('href') || '';
    if (!NAV.some(x => x[0] === to)) return;                 // signing in and out, and links to Mench, are the browser's to follow
    e.preventDefault();
    if (to !== location.pathname) history.pushState(null, '', to);
    window.scrollTo(0, 0);
    render();
  });
  window.addEventListener('popstate', render);

  (async () => {
    try {
      const me = await get('/api/me');
      ME = me.user; MENCH = me.mench || MENCH; DATABASE = me.database;
      render();
    } catch (e) {
      if (e.status === 403) return gate('This is not open to you', 'You are signed in on Mench, and you are not listed as an admin of Genie.', ['/logout', 'Sign out']);
      gate('Genie', 'The dashboard for Genie\'s admins: the people, posts and activity on Genie\'s sites, as the Mench ledger records them.', ['/login', 'Sign in with Mench']);
    }
  })();
})();
