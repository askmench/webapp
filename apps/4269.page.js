  /* Signing in, and a new member's first profile. */
  views.login = async () => {
    if (location.hash.startsWith('#link=')) return late('byLinkBox');      // a link to a made-up account (apps/27238.page.link.js)
    // an invite link: ?invite=handle is kept through the sign-up, so whoever joins is linked to who invited them
    { const inv = new URLSearchParams(location.search).get('invite') || ''; if (/^[A-Za-z0-9]{1,55}$/.test(inv)) { try { sessionStorage.setItem('mench.invite', inv); } catch (e) { /* kept in the address only */ } } }
    // said here and nowhere else, and not on Mench's own site, which has no need to say what it runs on
    const powered = SITE.home ? '' : '<p class="powered">' + Hx('SayPoweredByMenchComOpenSource87l9', "Powered by {}mench.com{} · {}open source{}", '<a href="https://mench.com" target="_blank" rel="noopener">', '</a>', '<a href="https://github.com/askmench/webapp" target="_blank" rel="noopener">', '</a>') + '</p>';
    document.title = W('login') + ' | ' + SITE.name;
    if (ME && onward()) { const next = onward(); history.replaceState(null, '', next); render(); return ''; }      // already signed in, and on the way somewhere
    if (ME) return appHead('login') + '<div class="empty">' + avatar(ME, 'l') + '<b style="margin-top:12px">' + esc(ME.name || ME.handle) + '</b>@' + esc(ME.handle) + '<br><br><a class="btn" href="/@' + esc(ME.handle) + '">@' + esc(ME.handle) + '</a> ' + leave() + (doName('leaveEverywhere') ? '<br><br><button type="button" class="linkish" data-leaveall>' + Hx('SaySignOutOnEveryDevice', "Sign out on every device") + '</button>' : '') + '</div>' + powered;
    // One box for members and for someone new alike: an address, a code sent to it, and no password. A member is signed in;
    // someone new is asked for the rest of their profile, and the account is made from that. The fields are named as Mench names them.
    const app = bound(), why = app === null ? '' : '<p class="why" role="status">' + (app ? pic(app, 'lock') : icon('lock')) + '<span>' + (app ? Hx('SayIsForMembersSignInAndYouGoStraightToIt3rz2', "{} is for {members}. Sign in and you go straight to it.", '<b>' + (esc(W(app))) + '</b>') : Hx('SaySignInAndYouGoStraightBackToWhereYouWere01kw', "Sign in and you go straight back to where you were.")) + '</span></p>';
    // On its own, with no menu around it: one box, one button, and the next step where the eye is.
    ready = () => { const c = $('contact'); if (c && !c.value) c.focus(); };
    return '<div class="lonely"><form class="signin solo" data-signin novalidate>' + siteLogo('l') + '<h1>' + esc(SITE.name) + '</h1>' + why
      + (inviteNow() ? '<p class="invby" role="status">' + icon('user') + '<span>' + Hx('SayInvitedYouJoinAndYouFollowEachOtherFromTheSt6ast', "{} invited you. Join, and you follow each other from the start.", '<b>@' + (esc(inviteNow())) + '</b>') + '</span></p>' : '')
      + '<div data-step1><label for="contact">' + Hx('SayOr6hra', "{} or {}", (esc(W('EmailAddress'))), (esc(W('Phone')))) + '</label>'
      + '<input class="field big" id="contact" name="contact" autocomplete="username" inputmode="email" placeholder="' + Hx('SayYouExampleComOr1604555010021sd', "you@example.com or +1 604 555 0100") + '" required autofocus>'
      + '<button class="btn big" name="by" value="auto" data-send>' + Hx('SaySendMeACode', "Send me a code") + '</button>'
      + '<p class="dim small">' + Hx('SayASixDigitCodeComesToYouByEmailOrByTextThereI20j2', "A six-digit code comes to you by email or by text. There is no password, and if you are new here, this is also how an account begins.") + '</p></div>'
      + '<div data-step2 hidden><p class="sent" data-sent></p><label for="code">' + esc(W('LoginCode')) + '</label>'
      + '<input class="field big code" id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">'
      + '<button class="btn big" name="go" value="verify">' + esc(W('login')) + '</button><p class="dim small" data-late></p>'
      + '<p class="dim small"><button type="button" class="linkish" data-again>' + Hx('SayUseAnotherEmailOrNumber', "Use another email or number") + '</button></p></div>'
      + '<p class="err" data-msg role="status"></p></form>' + powered + '</div>';
  };
  // Signed out of this site on every device, this one too: from the dropdown of a member's own page, and from here
  async function leaveEverywhere() {
    if (!(await sure(Tx('SaySignOutOfOnEveryDevice8yr8', "Sign out of {} on every device?", SITE.name), doName('leaveEverywhere'), Tx('SayEveryPhoneComputerAndBrowserSignedInHereAsIs7n0j', "Every phone, computer and browser signed in here as @{} is signed out, this one too. On other {sites} you stay signed in.", ME.handle)))) return;
    const r = await post('/api/logout/everywhere', { confirmed: true }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    location.href = '/';
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-leaveall]')) leaveEverywhere(); });
  // Someone new, once the code has shown the address is theirs: the rest of the profile, then the account.
  // Signed in: everyone lands on the app this site opens then, or else on their profile, unless a page of this site asked them to sign in.
  // That page is the one they opened before being asked to sign in. Only an address on this
  // site, never the sign-in or sign-out page itself.
  const inviteNow = () => { let v = ''; try { v = sessionStorage.getItem('mench.invite') || ''; } catch (e) { v = ''; } v = v || new URLSearchParams(location.search).get('invite') || ''; return /^[A-Za-z0-9]{1,55}$/.test(v) ? v : ''; };
  // the app a reader was on the way to, by the name Mench gives it, for the line that says why they are asked to sign in
  const bound = () => { const next = onward(); if (!next) return null; const page = next.split(/[?#]/)[0].toLowerCase(); const k = Object.keys(APP_VIEWS).find(v => appPath(v) === page); return k ? APP_VIEWS[k] : ''; };
  // the app the site chose to open then (opensOn, apps/4269.js), or ''
  const opensNow = () => { const v = SITE.opens && viewOf(SITE.opens); return v && APP_VIEWS[v] ? urlOf(v) : ''; };
  // (whom an agent of this site welcomed as they signed in is taken to what it said, unless they were on their way somewhere or the site opens an app: then it waits for them in Messages. apps/7694826.greet.js)
  const arrived = () => { const next = onward(); go(next || opensNow() || (ME && ME.welcomed) || (ME ? '/@' + ME.handle : '/')); try { if (sessionStorage.getItem('menchCompose') || sessionStorage.getItem('menchKeep') || sessionStorage.getItem('menchLead')) late('snapWaiting'); } catch (e) { /* a browser that keeps nothing */ } };
  const joinForm = (contact, ticket, suggest) => '<form class="signin" data-join data-ticket="' + esc(ticket) + '"><h2>' + pic('NewEntity') + ' ' + esc(W('NewEntity')) + '</h2>'
    + '<p class="dim">' + Hx('SayIsConfirmedTellUsWhoYouAreAndYourAccountIsRe42j6', "{} is confirmed. Tell us who you are and your account is ready.", esc(contact)) + '</p>'
    + '<label for="jname">' + esc(W('username')) + '</label><input class="field" id="jname" name="name" required maxlength="' + longest('CharactersInAName') + '" autocomplete="name" value="' + esc(suggest || '') + '">'
    + '<label for="jhandle">' + esc(W('entityhandle')) + '</label><div class="tagin"><span>@</span><input id="jhandle" name="handle" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayMadeFromYourNameIfLeftEmpty9q61', "made from your name if left empty") + '"></div>'
    + '<label for="jbio">' + esc(W('EntityBio')) + '</label><textarea class="field" id="jbio" name="bio" rows="3" maxlength="' + longest('CharactersInADescription') + '"></textarea>'
    + '<div class="row"><button class="btn">' + esc(W('login')) + '</button></div><p class="err" data-msg role="alert"></p></form>';
  document.addEventListener('input', e => { if (e.target.id === 'jhandle') { if (e.isTrusted) delete e.target.dataset.auto; const clean = e.target.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== e.target.value) e.target.value = clean; } });
  // the handle is made from the name, until somebody types one, as that of a new entity is (apps/6198.page.js)
  document.addEventListener('change', e => { if (e.target.id === 'jname') late('fromName', e.target); });
  document.addEventListener('focusin', e => { if (e.target.id === 'jhandle' && !e.target.value.trim() && $('jname').value.trim()) late('fromName', $('jname')); });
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
      ME = (await get('/api/me')).entity;
      if (onward() || opensNow() || (ME && ME.welcomed)) arrived(); else go(urlOf('firststeps'));      // someone new starts at their first steps, unless they were on their way somewhere, the site opens an app, or somebody welcomes them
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
        const r = await post('/api/login/verify', { contact, code: f.code.value, ticket: f.dataset.ticket });      // (the slip that came with the code, so that a deploy in between is not noticed)
        if (!r.ok) { msg.textContent = r.error; return; }
        if (r.fresh) { f.outerHTML = joinForm(contact, r.ticket, r.suggest); const first = $('jname'); if (first) { first.focus(); first.select(); } return; }      // not a member yet: the rest of the profile
        ME = (await get('/api/me')).entity; arrived();
      } else {
        const want = e.submitter ? e.submitter.value : 'auto', by = want === 'auto' ? (contact.includes('@') ? 'email' : /^[+\d][\d\s().-]{6,}$/.test(contact) ? 'text' : 'email') : want;
        const r = await post('/api/login/start', { contact, by });
        if (!r.ok) { msg.textContent = r.error; return; }
        f.dataset.ticket = r.ticket || ''; f.querySelector('[data-step1]').hidden = true; step2.hidden = false;
        const sent = f.querySelector('[data-sent]'), lasts = Math.round((LEGEND.codeSeconds || 600) / 60);      // (`log`: a new Mench nobody has joined has nothing to send a code with, and says it to whoever runs its server)
        if (sent) sent.innerHTML = r.log ? Hx('SayNobodyHasJoinedThisMenchYetWhoeverRunsItsSer9emm', "Nobody has joined this {Mench} yet. Whoever runs its server is the first to, so the code is in the log of that server. It expires in {} minutes.", lasts) : Hx('SayACodeIsOnItsWayToItExpiresInMinutes3i3j', "A code is on its way to {}. It expires in {} minutes.", '<b>' + esc(contact) + '</b>', lasts);
        const late = f.querySelector('[data-late]'); if (late) late.textContent = r.log ? '' : by === 'text' ? (r.from ? Tx('SayNothingAfterAMinuteLookInYourEmailTooIfYouOn1u9o', "Nothing after a minute? Look in your email too. If you once answered STOP to our texts, send START to {} and ask again.", r.from) : Tx('SayNothingAfterAMinuteLookInYourEmailToo37gl', "Nothing after a minute? Look in your email too.")) : Tx('SayNothingAfterAMinuteLookInYourSpamFolderToo6vu9', "Nothing after a minute? Look in your spam folder too.");
        f.code.value = ''; f.code.focus();
      }
    } catch (err) { msg.textContent = Tx('SayThatDidNotGoThroughTryAgainInAMoment6o3t', "That did not go through. Try again in a moment."); }
  });
  // the code: six digits are enough, so it goes as soon as they are typed; another address starts again
  document.addEventListener('input', e => { const t = e.target; if (t.id !== 'code' || !t.form || !t.form.matches('[data-signin]')) return; const d = t.value.replace(/\D/g, '').slice(0, 6); if (d !== t.value) t.value = d; if (d.length === 6) t.form.requestSubmit(t.form.querySelector('[name=go]')); });
  document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.id === 'code' && t.form && t.form.matches('[data-signin]')) { e.preventDefault(); t.form.requestSubmit(t.form.querySelector('[name=go]')); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-again]'); if (!b) return; const f = b.closest('form'); f.querySelector('[data-step2]').hidden = true; f.querySelector('[data-step1]').hidden = false; f.querySelector('[data-msg]').textContent = ''; f.contact.focus(); f.contact.select(); });
