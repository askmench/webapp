  /* A made-up account that a link opens (apps/27238.link.js).
     Whoever was sent one comes to /login#link=…: the page says whom it opens and until when, and signs in once that is pressed. What stands after # is handed to
     the server with that question and with the press, and to nobody else.
     Whoever may sign in as others makes one on the page of Login As, with a name and a last day. The link is shown once; a new one takes its place, or it is closed. */
  const byLinkDay = day => { const [y, m, d] = String(day).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); };
  const byLinkWord = () => (/^#link=([^&]*)$/.exec(location.hash) || [])[1];      // '' where nothing stands there, undefined on any other address
  async function byLinkBox() {
    const r = await post('/api/login/link', { word: byLinkWord() }).catch(() => null), box = inside => '<div class="lonely"><form class="signin solo" data-bylink novalidate>' + inside + '<p class="err" data-msg role="alert"></p></form></div>'; document.title = W('login') + ' | ' + SITE.name;
    if (!r || !r.ok) return box(avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h1>' + esc(SITE.name) + '</h1><p class="sent">' + esc((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p><a class="btn big" href="/">' + Hx('SayGoTo0x22', "Go to {}", esc(SITE.name)) + '</a>');
    return box(avatar({ cover: r.cover, name: r.name }, 'l') + '<h1>' + Hx('SayTryAs8axf', "Try {} as {}", esc(SITE.name), esc(r.name)) + '</h1><p class="sent">' + Hx('SayThisLinkOpensAMadeUpAccountUntilEverybodyWho6qjn', "This link opens a made-up account until {}. Everybody who has it uses the same one, so keep nothing of your own in it.", '<b class="day">' + esc(byLinkDay(r.day)) + '</b>') + '</p>'
      + (ME ? '<p class="why" role="status">' + icon('user') + '<span>' + Hx('SayYouAreSignedInAsSigningInHereSignsYouOutOfTh8iyy', "You are signed in as {}. Signing in here signs you out of that.", '<b>@' + esc(ME.handle) + '</b>') + '</span></p>' : '') + '<button class="btn big">' + Hx('SaySignInAs1jr7', "Sign in as {}", esc(r.name)) + '</button>');
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-bylink]')) return; e.preventDefault();
    const b = f.querySelector('button'); if (!b || b.disabled) return; b.disabled = true;
    const r = await post('/api/login/link', { word: byLinkWord(), go: true }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; f.querySelector('[data-msg]').textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    location.replace(onward() || '/@' + r.handle);            // the whole page again, as them, and the word is no longer in its address
  });
  window.addEventListener('hashchange', () => { if (byLinkWord() !== undefined && location.pathname.toLowerCase() === urlOf('login')) render(); });      // pasted while the sign-in page was open: a browser loads nothing for it

  // ---- on the page of Login As ----
  const byLinkRow = u => '<li class="larow"><a class="lawho" href="/@' + esc(u.handle) + '">' + coverIcon(u.cover, 'user') + '<span><b>' + esc(u.name || '@' + u.handle) + '</b><small class="dim">' + (u.open ? Hx('SayOpenUntilByTheLinkThatEndsIn17qf', "Open until {}, by the link that ends in {}", esc(byLinkDay(u.day)), esc(u.ends)) : Hx('SayClosed', "Closed")) + '</small></span></a>'
    + '<button type="button" class="btn small line" data-linknew="' + esc(u.handle) + '">' + Hx('SayNewLink', "New link") + '</button>' + (u.open ? '<button type="button" class="btn small line" data-linkclose="' + esc(u.handle) + '">' + Hx('SayClose', "Close") + '</button>' : '') + '</li>';
  async function byLinkList() {
    const r = await get('/api/loginas/links').catch(() => null); if (!r || !r.ok) return '';
    return '<section class="lalinks" id="lalinks" data-day="' + esc(r.day) + '" data-last="' + esc(r.last) + '"' + (r.passwords ? ' data-passwords' : '') + '><h2>' + Hx('SayLetSomebodyTry1q5a', "Let somebody try {}", esc(SITE.name)) + '</h2><p class="dim small">' + Hx('SayForSomebodyWhoHasToTryItAndCannotBeSentACode77r0', "For somebody who has to try it and cannot be sent a code, such as the reviewer of an app store: an account that is nobody's, and a link that signs in as it until a day you choose.") + '</p>'
      + (r.rows.length ? '<ul class="lalist">' + r.rows.map(byLinkRow).join('') + '</ul>' : '') + '<button type="button" class="btn line" data-linknew="">' + Hx('SayNewAccountAndLink', "New account and link") + '</button></section>';
  }
  const byLinkAgain = async () => { const at = $('lalinks'); if (at) at.outerHTML = await byLinkList(); };
  function byLinkNew(handle) {
    const at = $('lalinks').dataset, title = handle ? Tx('SayANewLinkFor7tn9', "A new link for @{}", handle) : Tx('SayNewAccountAndLink', "New account and link");
    dialog(title, pic('LoginAs', 'user-secret'), (handle ? '<p class="say">' + Hx('SayTheLinkThereIsNowStopsWorkingAndWhoeverCameI21ax', "The link there is now stops working, and whoever came in by it is signed out.") + '</p>' : fl('lnn', Tx('SayWhatTheAccountIsCalled', "What the account is called"), '<input class="field" id="lnn" name="name" maxlength="60" required autocomplete="off">', Hx('SayItIsNobodysSoMakeANameUp0wu1', "It is nobody's, so make a name up.")))
      + fl('lnd', Tx('SayTheLastDayItOpens', "The last day it opens"), '<input class="field" type="date" id="lnd" name="day" min="' + esc(at.day) + '" max="' + esc(at.last) + '" value="' + esc(at.last) + '" required>')
      + (!handle && 'passwords' in at ? '<label class="tickline"><input type="checkbox" name="passwords" checked><span>' + Hx('SayItMayKeepPasswordsToTryMenchForChrome2u0q', "It may keep passwords, to try {Mench for Chrome}") + '</span></label>' : '') + dlgEnd(Tx('SayMakeTheLink', "Make the link")), { linkmake: handle || '' });
  }
  const byLinkShown = r => { const url = location.origin + urlOf('login') + '#link=' + r.word;
    dialog(Tx('SayTheLinkFor3wsz', "The link for {}", r.name), pic('LoginAs', 'user-secret'), '<p class="say">' + Hx('SayWhoeverHasItCanSignInAsUntilSendItOnlyToWhoI8237', "Whoever has it can sign in as {} until {}. Send it only to who it is for.", '<b>' + esc(r.name) + '</b>', '<b class="day">' + esc(byLinkDay(r.day)) + '</b>') + '</p>' + fl('lnu', Tx('SayItIsShownThisOnce', "It is shown this once"), '<input class="field" id="lnu" readonly value="' + esc(url) + '">') + '<div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayClose', "Close") + '</button><button type="button" class="btn" data-linkcopy>' + Hx('SayCopy', "Copy") + '</button></div>', { linkshown: '1' }); $('lnu').select(); };
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.dataset || f.dataset.linkmake === undefined) return; e.preventDefault(); const b = f.querySelector('button[type=submit]'); if (b.disabled) return; b.disabled = true; sayIn(f, '');
    const r = await post('/api/loginas/link', f.dataset.linkmake ? { entity: f.dataset.linkmake, day: f.day.value } : { name: f.name.value, day: f.day.value, passwords: !!(f.passwords && f.passwords.checked) }).catch(() => null); b.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); byLinkShown(r); byLinkAgain();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-linknew], [data-linkclose], [data-linkcopy]'); if (!b) return;
    if (b.dataset.linkcopy !== undefined) { const i = $('lnu'); i.select(); try { await navigator.clipboard.writeText(i.value); } catch (x) { document.execCommand('copy'); } return void (b.textContent = Tx('SayCopied', "Copied")); }
    if (b.dataset.linknew !== undefined) return byLinkNew(b.dataset.linknew);
    if (!(await sure(Tx('SayCloseTheLinkTo2un8', "Close the link to @{}?", b.dataset.linkclose), Tx('SayCloseIt', "Close it"), Tx('SayItOpensNothingFromThenOnAndWhoeverCameInByIt1itu', "It opens nothing from then on, and whoever came in by it is signed out, on every device and in every browser.")))) return;
    const r = await post('/api/loginas/link', { entity: b.dataset.linkclose, close: true, confirmed: true }).catch(() => null); if (!r || !r.ok) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); byLinkAgain();
  });
