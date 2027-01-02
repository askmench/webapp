  /* Login As: a member who holds the superpower of Ideation signs out of their own account and in as another member, to try the
     site as they see it and act on their behalf. From the dropdown of a member's profile, or from this app's page, which finds
     the members one may sign in as. Confirmed first; then the page opens again, signed in as them. To come back: Back to me, at
     the top of their profile and on no other page, so that every app is as they see it. */
  async function loginAsAsk(handle) {
    if (!handle) return;
    if (!(await sure(Tx('SaySignInAs4lfr', "Sign in as @{}?", handle), W('LoginAs') || Tx('SayLoginAs0wl1', "{Login As}"), Tx('SayYouWillBeSignedOutOfYourOwnAccountAndSignedI7oaw', "You will be signed out of your own account and signed in as @{}. Everything you do from then on is done as them. To come back, press Back to me at the top of their {profile}.", handle)))) return;
    const r = await post('/api/loginas', { entity: handle, confirmed: true }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    location.href = '/';                                     // the whole page again, as them
  }
  const laRow = u => '<li class="larow"><a class="lawho" href="/@' + esc(u.handle) + '">' + coverIcon(u.cover, 'user') + '<span><b>' + esc(u.name || '@' + u.handle) + '</b><small class="dim">@' + esc(u.handle) + '</small></span></a>'
    + '<button type="button" class="btn small line" data-loginas="' + esc(u.handle) + '">' + pic('LoginAs', 'user-secret') + '<span>' + esc(W('LoginAs') || Tx('SayLoginAs0wl1', "{Login As}")) + '</span></button></li>';
  const laList = r => r.rows.length ? '<ul class="lalist">' + r.rows.map(laRow).join('') + '</ul>' + (r.found > r.rows.length ? '<p class="dim small">' + Hx('SayMoreFitSearchToNarrowThemDown9lz2', "{} more fit. Search to narrow them down.", n(r.found - r.rows.length)) + '</p>' : '')
    : nothingFits('loginas') || '<div class="empty"><b>' + Hx('SayNobodyHereYet', "Nobody here yet") + '</b></div>';
  const la = { q: '', turn: 0, wait: 0 }, laGet = () => get('/api/loginas' + (la.q.trim() ? '?q=' + encodeURIComponent(la.q) : ''));
  async function laAsk() { const mine = ++la.turn, r = await laGet().catch(() => null); if (mine === la.turn && r && r.ok && $('laout')) $('laout').innerHTML = laList(r); }
  narrows('loginas', { in: la, redraw: laAsk, keys: { q: {} } });
  views.loginas = async () => {
    document.title = W('LoginAs') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await laGet();
    if (!r || !r.ok) return appHead('LoginAs') + (r && r.lacks ? notGiven(r.lacks.power) : empty(Tx('SayLoginAsIsNotOpenToYou1z3w', "{Login As} is not open to you"), (r && r.error) || ''));
    return appHead('LoginAs', '<b class="hnum">' + n(r.total) + '</b>') + '<div class="la"><p class="sample">' + Hx('SaySignOutOfYourOwnAccountAndInAsAnotherMemberT6h53', "Sign out of your own account and in as another {member}, to try the {site} as they see it and act on their behalf. You are asked first. To come back, press Back to me at the top of their {profile}. {Members} who hold the {superpower} of {Ideation} are not listed.") + '</p>'
      + await byLinkList() + '<div class="tfind">' + icon('search') + '<input type="search" class="field" id="laq" value="' + esc(la.q) + '" placeholder="' + Hx('SaySearchMembersByNameOrHandle', "Search {members} by name or {handle}") + '" aria-label="' + Hx('SaySearchMembersByNameOrHandle', "Search {members} by name or {handle}") + '" autocomplete="off"></div>'
      + '<div id="laout">' + laList(r) + '</div></div>';
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'laq') return;
    la.q = e.target.value; la.turn++; clearTimeout(la.wait); la.wait = setTimeout(laAsk, 160);
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-loginas]'); if (b) loginAsAsk(b.dataset.loginas); });
  // While a member is signed in as someone else through Login As, the profile of that one begins with a line that says so, with
  // Back to me, which signs the member who did it in again as themselves. Only that page draws it (views.entity,
  // apps/5736774.page.js). The server says who did it (/api/me, loginAs) only to the browser that took the other member's session over.
  const asBar = () => '<div class="asbar"><span class="asbar-who">' + pic('LoginAs', 'user-secret') + '<span>' + Hx('SayYouAreSignedInAsThroughLoginAs5mmn', "You are signed in as @{}, through {Login As}", esc(ME.handle)) + '</span></span>'
    + '<button type="button" class="asbar-back" data-asback>' + Hx('SayBackToMe8cq8', "Back to me (@{})", esc(ME.loginAs.handle)) + '</button></div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-asback]'); if (!b || b.disabled) return;
    b.disabled = true;
    const r = await post('/api/loginas/back', {}).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    location.href = '/';                                     // the whole page again, as themselves
  });
