  /* ---------- lists that go on ----------
     The next batch of a list loads by itself when the reader comes within a window's height of its end, on every list
     that has more: a profile's posts and links, a post's links, the home feed. Nothing is pressed. */
  async function loadMore(b) {
    if (!b || b.disabled || !b.isConnected) return;
    b.disabled = true; b.textContent = Tx('SayLoadingMore4lxg', "Loading more…");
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
      if (more) { b.dataset.more = b.dataset.more.replace(/before=[^&]*/, 'before=' + encodeURIComponent(more)); b.disabled = false; b.textContent = Tx('SayLoadingMore4lxg', "Loading more…"); watchMore(); }
      else b.parentElement.remove();
    } catch (err) { b.disabled = false; b.classList.remove('automore'); b.textContent = W('SeeMore'); }      // left as a button to press; the next scroll does not hammer a server that is not answering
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
  /* No Show more button anywhere (Shervin, 14 December 2026, 5:06 pm: "replace the "Show More" button at the bottom of the
     list with auto infinite loading that would load as the user keeps scrolling down and gets to the bottom ... across the
     board"). The lists drawn with [data-more] loaded themselves already (watchMore), as Channels and Messages do; every other
     list's button is pressed by itself when the end of its list comes near the screen, and again while it stays near, and it
     reads "Loading more…" in place of a button. Pressed by hand it still works, should the browser not say what is in view. */
  const AUTO_MORE = '[data-drvmore],[data-agrmore],[data-aimore],[data-recentmore],[data-lvmore],[data-pfpmore],[data-pfrmore],[data-pmsmore],[data-lmemore],[data-xmore]';
  const autoNear = b => { const r = b.getBoundingClientRect(); return r.width + r.height > 0 && r.top < window.innerHeight + Math.max(600, window.innerHeight); };
  async function autoPump(b) {
    if (b.dataset.pumping) return; b.dataset.pumping = '1';
    try {
      for (let i = 0; i < 25 && b.isConnected && autoNear(b); i++) {
        if (b.disabled) { await new Promise(r => setTimeout(r, 250)); continue; }
        const before = b.outerHTML; b.click();
        // until it has loaded: the button gone, replaced, enabled again or changed
        for (let t = 0; t < 80 && b.isConnected && (b.disabled || b.outerHTML === before); t++) await new Promise(r => setTimeout(r, 200));
        if (b.isConnected && b.outerHTML === before && !b.disabled) break;      // nothing came: left for a scroll or a press
        grown = true;                                         // the list has grown: the ledger moving does not draw it back to its first part under the reader
      }
    } finally { delete b.dataset.pumping; }
  }
  const autoEye = 'IntersectionObserver' in window ? new IntersectionObserver(seen => { for (const x of seen) if (x.isIntersecting) autoPump(x.target); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' }) : null;
  function autoWatch(root) {
    if (!autoEye || !root.querySelectorAll) return;
    const found = root.matches && root.matches(AUTO_MORE) ? [root] : [...root.querySelectorAll(AUTO_MORE)];
    for (const b of found) { if (b.dataset.auto) continue; b.dataset.auto = '1'; b.classList.add('automore'); if (b.tagName === 'BUTTON') b.textContent = Tx('SayLoadingMore4lxg', "Loading more…"); autoEye.observe(b); }
  }
  if (autoEye) new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) autoWatch(n); }).observe(document.documentElement, { childList: true, subtree: true });
  // Someone new, once the code has shown the address is theirs: the rest of the profile, then the account.
  // Signed in. A reader who was sent here on the way to an app beside this site (its address asks for a pass, see apps/3895572.js on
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
  const arrived = () => { const next = onward(); if (next && passing(next)) location.assign(next); else { go(next || (ME ? '/@' + ME.handle : '/')); composeWaiting(); keepWaiting(); } };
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
      xTyping(text);                                        // at once: the searching block in place of the guide, or the guide again
      if (searchIdle(text)) { history.replaceState(null, '', urlOf('explore') + (text.trim() ? '?q=' + encodeURIComponent(text.trim()) : '')); return; }
      xt = setTimeout(async () => {
        const mine = ++xs; history.replaceState(null, '', urlOf('explore') + '?q=' + encodeURIComponent(text.trim()));
        let html; try { html = await exploreHtml(text); } catch (err) { if (mine === xs) xShow('', (err && err.message) || Tx('SayTypeAgainToTryAgain7s92', "Type again to try again.")); return; }
        if (mine === xs && $('xres')) { xShow(html); xkept = { text: text.trim(), html }; }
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
    // N: a new post, for anyone signed in. U: a new user, where the New User button is shown (every member since 18 December 2026). Each does what its button in the menu does (Shervin, 9 December)
    else if (bare && !e.repeat && !document.activeElement.isContentEditable && ME && e.key.toLowerCase() === 'n') { e.preventDefault(); composer(); }
    else if (bare && !e.repeat && !document.activeElement.isContentEditable && ME && $('userbtn') && !$('userbtn').hidden && e.key.toLowerCase() === 'u') { e.preventDefault(); newUser(null); }
  });
