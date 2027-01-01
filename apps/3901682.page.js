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
      const id = drop.dataset.keydrop, { failed } = drop.dataset;
      return void goneTell(drop.closest('li') || drop, { to: '/api/keys/' + encodeURIComponent(id) + '/remove', body: {}, yes: () => { if (apiFresh && apiFresh.id === id) apiFresh = null; }, no: r => { toast((r && r.error) || failed); return true; } });
    }
  });

  /* The API: a member's own keys, and every endpoint the API answers at. Every word here is the name or the description of
     an entity on Mench: the endpoints, what a key may do, the use cases and the page's own sentences (apps/3901682.js
     says what each is born as). {} in a sentence is where a value goes. */
  views.api = async () => {
    document.title = W('API') + ' | ' + SITE.name;
    const [d, mine] = await Promise.all([get('/api/apidocs'), ME ? get('/api/keys') : null]);
    if (!d || !d.endpoints) return appHead('API') + empty(W('API'), '');
    const say = (k, ...f) => { let i = 0; return esc(d.words[k] || k).replace(/\{\}/g, () => f[i++] ?? ''); };
    const code = s => '<code>' + esc(s) + '</code>', named = u => '<span data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</span>';
    // the examples are on Mench (apps/3901682.js): an address in one opens, and so does a request anybody may send
    const live = (t, on = true) => { const x = esc(t); return !on || t.includes('/{') ? x : x.replace(/https?:\/\/[^\s&<]+(?:&amp;[^\s&<]+)*/g, u => '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'); };
    const sec = (u, extra = '') => '<h2 class="sec"><span>' + (u.handle ? '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>' : esc(u.name)) + '</span>' + extra + '</h2>';
    const day = t => { try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
    if (apiFresh && apiFresh.until < Date.now()) apiFresh = null;
    // the member's keys
    const scopeName = k => (d.scopes.find(s => s.key === k) || { name: k }).name;
    const keys = !ME ? '<p><a class="btn" href="' + esc(loginFor()) + '">' + say('APISaySignIn') + '</a></p>'
      : (apiFresh ? '<div class="apknew" role="status"><p class="warn">' + say('APISayOnce') + '</p><p class="apkval"><code>' + esc(apiFresh.key) + '</code>'
          + '<button type="button" class="btn small" data-keycopy data-said="' + say('APISayCopied') + '">' + say('APISayCopy') + '</button><button type="button" class="btn small line" data-keydone>' + say('APISayDone') + '</button></p></div>' : '')
        + (mine && mine.keys && mine.keys.length ? '<ul class="apkl">' + mine.keys.map(k => '<li><span><b>' + esc(k.name) + '</b><small>' + esc(scopeName(k.may)) + ' · ' + say('APISayEnds', code(k.ends)) + ' · ' + say('APISayMade', esc(day(k.time))) + (k.used ? ' · ' + Hx('SayLastUsed06j6', "last used: {}", esc(usedWhen(k.used))) : '') + '</small></span>'
            + '<button type="button" class="btn small line bad" data-keydrop="' + esc(k.id) + '" data-ask="' + say('APISayRevokeAsk', esc(k.name)) + '" data-word="' + say('APISayRevoke') + '" data-failed="' + say('APISayFailed') + '">' + say('APISayRevoke') + '</button></li>').join('') + '</ul>'
          : '<p class="dim">' + say('APISayNoKeys') + '</p>')
        + (!given('MayMakeAPIKeys') ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are") + '</p>' : '<form class="apkf" data-keynew data-failed="' + say('APISayFailed') + '"><h3>' + say('APISayNewKey') + '</h3>'
        + '<label class="fl" for="apk_n"><span>' + say('APISayKeyName') + '</span><input class="field" id="apk_n" name="name" maxlength="' + longest('CharactersInAName') + '" placeholder="' + say('APISayKeyNameHint') + '" autocomplete="off" required></label>'
        + '<fieldset class="apks"><legend>' + say('APISayKeyMay') + '</legend>' + d.scopes.filter(s => s.key !== 'admin' || (mine && mine.admin)).map((s, i) => '<label><input type="radio" name="may" value="' + esc(s.key) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + named(s) + '</b><small>' + esc(s.about) + '</small></span></label>').join('') + '</fieldset>'
        + '<p class="err" role="alert" hidden></p><p class="apkgo"><button class="btn">' + say('APISayCreate') + '</button><small class="dim">' + say('APISayMost', esc((mine && mine.most) || 10)) + '</small></p></form>');
    // how it works, in Mench's own sentences
    const first = d.endpoints.find(e => e.key === 'APINumbers') || d.endpoints[0], asMe = d.endpoints.find(e => e.key === 'APIMe');
    const how = '<ul class="aph">' + [say('APISayBase', code(d.base)), say('APISaySend', code(Hx('SayAuthorizationBearer9yc2', "Authorization: Bearer") + ' <key>')), say('APISayOpen', esc(d.limits.open), esc(d.limits.key)), say('APISayAs'),
      say('APISayTwice', code('?confirm=')), say('APISayPages', code('next')), say('APISayErrors', code('error'))].map(x => '<li>' + x + '</li>').join('') + '</ul>'
      + '<pre class="apc">' + live(first.curl) + (asMe ? '\n' + esc(asMe.curl) : '') + '</pre>';
    const where = { path: 'APISayInPath', query: 'APISayInQuery', body: 'APISayInBody' };
    const endpoint = e => '<details class="ape" id="' + esc(e.key) + '"><summary>' + e.methods.map(m => '<span class="apm ' + esc(m) + '">' + esc(m) + '</span>').join('') + code(e.path) + '<span class="apt">' + esc(e.name) + ' ' + coverIcon(e.cover, 'link') + '</span></summary>'
      + '<div class="apb"><p>' + esc(e.about) + '</p><p class="apneed"><b>' + esc(d.needs[e.needs] || '') + '</b> · <a class="at" href="/@' + esc(e.handle) + '">@' + esc(e.handle) + '</a></p>'
      + (e.params.length ? '<h4>' + say('APISayTakes') + '</h4><dl class="aparg">' + e.params.map(p => '<dt>' + code(p.name) + '<small>' + say(where[p.in]) + (p.required ? ' · ' + say('APISayRequired') : '') + '</small></dt><dd>' + esc(p.about) + '</dd>').join('') + '</dl>' : '')
      + '<h4>' + say('APISayExample') + '</h4><pre class="apc">' + live(e.curl, e.needs === 'none') + '</pre>' + (e.answer ? '<h4>' + say('APISayAnswer') + '</h4><pre class="apc">' + live(JSON.stringify(e.answer, null, 2)) + '</pre>' : '') + '</div></details>';
    const group = (key, word) => '<h3>' + say(word) + '</h3>' + d.endpoints.filter(e => e.group === key).map(endpoint).join('');
    return appHead('API') + '<p class="note dim">' + esc(d.app.about) + '</p><div class="api">' + sec(d.lists.keys) + keys
      + sec({ name: d.words.APISayStart }) + how
      + sec(d.lists.endpoints, '<b>' + n(d.endpoints.length) + '</b>') + group('read', 'APISayReading') + group('write', 'APISayWriting')
      + sec(d.lists.cases) + '<ul class="apcs">' + d.cases.map(u => '<li><span class="apci">' + coverIcon(u.cover, 'user') + '</span><span><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '"><b>' + esc(u.name) + '</b></a><small>' + esc(u.about) + '</small></span></li>').join('') + '</ul>'
      + sec({ name: d.words.APISayMachines }) + '<p class="apmd">' + say('APISayMachinesHow', '<a href="/api.md">' + esc(d.md) + '</a>', '<a href="/openapi.json">' + esc(d.openapi) + '</a>') + '</p></div>';
  };
