  // the lines that were new settle into the list: one flash each, then they read like the rest (at once, for a reader who asked for less motion)
  function notesRead() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.notes li.unread').forEach(li => {
      if (calm) return li.classList.remove('unread');
      li.addEventListener('animationend', () => li.classList.remove('unread', 'cleared'), { once: true });
      li.classList.add('cleared');
    });
  }
  /* At Work, a tab of Notifications (apps/3898351.work.js): what waits for the member, what is being done for them, what did not work and what is done, each under the name its
     entity has today. What waits for a word is answered where it stands. */
  function workLine(state, x) {
    const name = '<b>' + esc(x.name || '') + '</b>', titled = c => esc(c.title || '#' + c.hashtag), to = c => '/' + c.hashtag, said = x.said ? '<span class="ntext wrap">' + esc(x.said) + '</span>' : '';
    const [ic, says, href, more = '', about = x.intent] = x.kind === 'act' ? ['list-check', x.asks.length === 1 ? Hx('SayAChangeWaitsForYourYes', "A change waits for your yes") : Hx('SayChangesWaitForYourYes8rwh', "{} changes wait for your yes", x.asks.length), to(x.answer), askedOf({ id: x.answer.id, asked: x.asks }), x.answer]
      : x.kind === 'half' ? ['robot', Hx('SayBrokeOffBeforeItsEndOnlyYouReadWhatCameOfIt0goa', "{} broke off before its end. Only you read what came of it.", name), to(x.answer), '<p>' + halfBtns(x.answer.hashtag) + '</p>']
      : x.kind === 'job' ? ['list-check', state === 'waits' ? Hx('SayAJobWaitsForYourWord', "A job waits for your word") : state === 'now' ? Hx('SayAJobIsUnderWay', "A job is under way") : Hx('SayAJobIsDone', "A job is done"), to(x.answer), jobBar(x.job)]
      : x.kind === 'price' ? ['robot', aiMany(x.models, x.cost), to(x.intent), '<p>' + sureBtns(x.intent.hashtag) + '</p>']
      : x.kind === 'join' ? ['user', Hx('SayAsksToJoin0g81', "{} asks to join {}", '<b>' + esc(x.who.name) + '</b>', '<b>' + esc(x.space.name) + '</b>'), '/@' + x.who.handle, '<p><button type="button" class="btn small" data-workjoin="letin" data-space="' + esc(x.space.handle) + '" data-who="' + esc(x.who.handle) + '">' + Hx('SayLetIn', "Let in") + '</button> <button type="button" class="btn small line" data-workjoin="decline" data-space="' + esc(x.space.handle) + '" data-who="' + esc(x.who.handle) + '" data-name="' + esc(x.who.name) + '">' + Hx('SayDecline', "Decline") + '</button></p>']
      : x.kind === 'sign' ? ['file-signature', Hx('SayItWaitsForYourSignature', "It waits for your signature"), to(x.intent)]
      : x.kind === 'app' ? [pic(APP_VIEWS[x.app], 'list-check'), '<b>' + n(x.n) + '</b> ' + esc(x.says), urlOf(x.app)]
      : x.kind === 'sync' ? ['redo', Hx('SayIsBeingBroughtUpToDate5hmi', "{} is being brought up to date", '<b>@' + esc(x.connection) + '</b>'), '/@' + x.connection]
      : x.kind === 'loop' ? ['redo', state === 'now' ? Hx('SayALoopIsRunning', "{A loop} is running") : state === 'failed' ? Hx('SayALoopCouldNotDoItsWork', "{A loop} could not do its work") : Hx('SayALoopRan', "{A loop} ran"), to(x.intent), said]
      : x.kind === 'batch' ? ['robot', Hx('SayAnswersWithinADayAtHalfThePrice8gi2', "{} answers within a day, at half the price", name), to(x.intent)]
      : state === 'now' ? ['robot', x.kind === 'check' ? Hx('SayIsCheckingThisAnswer3ulz', "{} is checking this answer…", name) : Hx('SayIsAnswering5qcj', "{} is answering…", name), to(x.intent)]
      : state === 'failed' ? ['triangle-exclamation', aiMissed(x), to(x.intent), x.again ? '<p><button type="button" class="btn small line" data-aiagain="' + esc(x.intent.hashtag) + '">' + Hx('SayAskAgain', "Ask again") + '</button></p>' : '']
      : ['robot', Hx('SayAnswered6ay1', "{} answered", name), to(x.answer)];
    return '<li><a href="' + esc(href) + '"><span class="nic">' + (ic[0] === '<' ? ic : icon(ic)) + '</span><span class="nmid"><span>' + says + '</span>' + (about ? '<span class="ntext">' + titled(about) + '</span>' : '') + '</span><span class="dim nwhen">' + (x.at ? ago(x.at) : '') + '</span></a>' + (more ? '<div class="wkmore">' + more + '</div>' : '') + '</li>';
  }
  async function workPage() {
    const r = await get('/api/work?day=' + pfToday());
    if (!r || !r.waits) return appHead('Notifications') + empty(Tx('SayWhatIsAtWorkCouldNotBeRead', "What is at work could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    partNums.work = r.waits.length;
    const parts = menuChoices('AtWorkStates').filter(e => r[e.key] && (r[e.key].length || e.key === 'waits'));
    ready = () => phoneDraw();
    return appHead('Notifications') + parts.map(e => '<section class="work"><h2>' + esc(e.name) + (r[e.key].length ? ' <i>' + n(r[e.key].length) + '</i>' : '') + '</h2>' + (r[e.key].length ? '<ul class="notes">' + r[e.key].map(x => workLine(e.key, x)).join('') + '</ul>' : '<p class="hint pad">' + esc(e.about) + '</p>') + '</section>' + (e.key === 'waits' ? '<section class="work" data-phone></section>' : '')).join('');
  }
  /* The phones and computers that are told while Mench is not open on them (apps/3898351.phone.js on the server, web/sw.js in the browser). A browser is asked for its leave when the member presses, never before */
  const deviceKind = () => { const ua = navigator.userAgent; return /iPhone/.test(ua) ? 'iphone' : onApple() ? 'ipad' : /Android/.test(ua) ? 'android' : /Macintosh/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'other'; };
  const canTell = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const subHere = async () => { const reg = canTell() ? await navigator.serviceWorker.getRegistration('/').catch(() => null) : null; return reg ? reg.pushManager.getSubscription().catch(() => null) : null; };
  const subId = async sub => sub ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16) : '';
  async function phoneDraw(got) {
    const r = got || await ask('/api/phone').catch(() => null), here = r && r.ok ? await subId(await subHere().catch(() => null)).catch(() => '') : '', box = document.querySelector('[data-phone]'); if (!box || !r || !r.ok) return;
    const on = r.devices.some(d => d.id === here), name = d => esc(menuSay('DeviceKinds', d.kind) || menuSay('DeviceKinds', 'other'));
    const how = on ? '<button type="button" class="btn small line" data-phonetry>' + Hx('SayTryIt', "Try it") + '</button>' : !canTell() ? onApple() && !asAnApp() ? Mx('SayOnAnIPhoneOrAnIPadKeepOnThisDeviceFirstPress47th', "On an iPhone or an iPad, keep {} on this device first: press <b>Share</b>, then <b>Add to Home Screen</b>, and open it from there.", esc(SITE.name)) : Hx('SayThisBrowserCannotBeToldAnythingWhileIsClosed7082', "This browser cannot be told anything while {} is closed.", esc(SITE.name))
      : Notification.permission === 'denied' ? Hx('SayThisBrowserWasToldNotToShowAnythingOfAllowIt5oie', "This browser was told not to show anything of {}. Allow its {notifications} in the browser's own settings first.", esc(SITE.name)) : '<button type="button" class="btn small" data-phoneon data-key="' + esc(r.key) + '">' + Hx('SayTellThisDevice', "Tell this device") + '</button>';
    box.innerHTML = '<h2>' + esc(W('PhonesToTell')) + '</h2><p class="hint pad">' + Hx('SayToldWhenSomethingWaitsForYouAndWhenAnAnswerI1hru', "Told when something waits for you, and when an answer is ready while you are elsewhere.") + '</p>'
      + r.devices.map(d => '<p class="wkphone"><span>' + icon('mobile-screen') + ' <b>' + name(d) + '</b> <span class="dim">' + (d.id === here ? Hx('SayThisOne9lno', "this one") : Hx('SaySince7ive', "since {}", esc(new Date(d.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })))) + '</span></span><button type="button" class="linkbtn" data-phoneoff="' + esc(d.id) + '">' + Hx('SayStop', "Stop") + '</button></p>').join('') + '<p class="wkphone">' + how + '</p>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-phoneon], [data-phoneoff], [data-phonetry]'); if (!b) return; e.preventDefault(); b.disabled = true; const say = m => { toast(m); b.disabled = false; };
    const lost = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), send = body => post('/api/phone', body).catch(() => null);
    if (b.dataset.phonetry !== undefined) { const r = await send({ try: true, to: location.pathname + location.search }); return say(r && r.ok ? Tx('SaySentItShowsOnceIsNotInFront4ics', "Sent. It shows once {} is not in front.", SITE.name) : (r && r.error) || lost); }
    if (b.dataset.phoneoff) { const sub = await subHere().catch(() => null); if (sub && await subId(sub) === b.dataset.phoneoff) await sub.unsubscribe().catch(() => {}); const r = await send({ off: b.dataset.phoneoff }); return r && r.ok ? phoneDraw(r) : say((r && r.error) || lost); }
    let sub = null; try { if (await Notification.requestPermission() !== 'granted') return phoneDraw();
      const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; const key = Uint8Array.from(atob(b.dataset.key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe().catch(() => {}); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    } catch (x) { return say(Tx('SayThisBrowserCouldNotBeAsked6ca3', "This browser could not be asked: {}", String(x && x.message || x).slice(0, 160))); }
    const r = await send({ sub: sub.toJSON(), kind: deviceKind() }); return r && r.ok ? phoneDraw(r) : say((r && r.error) || lost);
  });
  // somebody who asks to join a space, let in or declined from here
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-workjoin]'); if (!b) return;
    e.preventDefault(); const no = b.dataset.workjoin === 'decline'; if (no && !(await sure(Tx('SayDecline6tyl', "Decline {}?", b.dataset.name), Tx('SayDecline', "Decline")))) return;
    b.disabled = true; const r = await post('/api/spaces', { do: b.dataset.workjoin, space: b.dataset.space, member: b.dataset.who, ...(no ? { confirmed: true } : {}) }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && (r.error || r.ask)) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    render();
  });
  views.notifications = async () => {
    if (!ME) return signInFirst();
    document.title = W('Notifications') + ' | ' + SITE.name;
    if (partAt('notifications') === 'work') return workPage();
    const r = await get('/api/notifications');
    if (!r || !r.items) return appHead('Notifications') + empty(Tx('SayNotificationsCouldNotBeRead', "{Notifications} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    // What is new stands out in the list itself, and nowhere else. Once it has been shown the server is told it was opened;
    // then each new line flashes once and settles to read like the rest. A line keeps its mark when the server could not be
    // told.
    ready = () => { ask('/api/work?day=' + pfToday()).then(w => { if (w && w.waits) { partNums.work = w.waits.length; menuPaint(); } }); if (r.unread) post('/api/notifications/opened', {}).then(() => { bell(true); setTimeout(notesRead, 1400); }).catch(() => {}); };
    const who = u => u ? '<b>' + esc(u.name || u.handle) + '</b>' : Tx('SaySomeone', "Someone");
    const titled = c => c ? (c.closed ? '#' + esc(c.hashtag) : esc(c.title || '#' + c.hashtag)) : '';
    const line = x => {
      const [ic, says, href] = x.kind === 'task' ? ['list-check', Hx('SayGaveYouATask9cjh', "{} gave you {a task}", who(x.by)), urlOf('tasks') + '?task=' + encodeURIComponent(x.intent.hashtag)]
        : x.kind === 'message' ? ['comment', Hx('SaySentYouAMessage6f6g', "{} sent you {a message}", who(x.by)) + (x.more ? ' <span class="dim">' + Hx('SayAndMore9k2r', "and {} more", x.more) + '</span>' : ''), x.chat ? chatHref(x.chat) : '/' + x.intent.hashtag]
        : x.kind === 'reply' ? ['share', (x.yours ? Hx('SayRepliedTo102n', "{} replied to {}", who(x.by), '<i>' + titled(x.yours) + '</i>') : Hx('SayRepliedToYou0z6p', "{} replied to you", who(x.by))), '/' + x.intent.hashtag]
        : x.kind === 'closed' ? ['circle-check', Hx('SaySetYourTaskTo4uaf', "{} set your {task} to {}", who(x.by), '<b>' + esc(x.state) + '</b>'), urlOf('tasks') + '?task=' + encodeURIComponent(x.intent.hashtag)]      // a task they wrote, finished or called off by somebody else
        : x.kind === 'handed' ? ['list-check', x.to && x.by && x.to.handle === x.by.handle ? Hx('SayTookYourTask0ui2', "{} took your {task}", who(x.by)) : Hx('SayGaveYourTaskTo19cm', "{} gave your {task} to {}", who(x.by), who(x.to)), urlOf('tasks') + '?task=' + encodeURIComponent(x.intent.hashtag)]      // a task they wrote, with somebody else now
        : x.kind === 'moved' ? ['calendar', Hx('SayMovedTheDateTo82rc', "{} moved the date to {}", who(x.by), '<b>' + esc(dueLabel(x.day)) + '</b>'), urlOf('tasks') + '?task=' + encodeURIComponent(x.intent.hashtag)]
        : x.kind === 'paid' ? ['file-invoice', Hx('SayPaid97g3', "{} paid {}", who(x.by), '<b>' + esc(x.sum) + '</b>'), urlOf('invoices') + '?tab=paid']
        : x.kind === 'placed' ? ['users', x.role === 'admin' ? Hx('SayMadeYouAnAdministratorOf2zs2', "{} made you {an administrator} of {}", who(x.by), who(x.ws)) : Hx('SayAddedYouTo53s5', "{} added you to {}", who(x.by), who(x.ws)), urlOf('spaces') + (x.ws ? '?space=' + encodeURIComponent(x.ws.handle) : '')]
        : x.kind === 'gone' ? ['robot', Hx('SayNoLongerOffersChooseAnotherModelForYourConne5t3z', "{} no longer offers {}. Choose another {model} for your {connection}", who(x.by), '<b>' + esc(x.model) + '</b>'), '/@' + x.by.handle]
        : x.kind === 'stopped' ? ['robot', Hx('SayDidNotAnswerYouTheLastTimes3bvy', "{} did not answer you the last {} times: {}. {}", x.model ? '<b>' + esc(x.model) + '</b>' : who(x.by), n(x.times), esc(menuSay('AIAnswerTroubles', x.why)), esc(aiTodo(x.why))), '/@' + x.by.handle]      // (misses.js)
        : x.kind === 'follow' ? ['user', Hx('SayFollowedYou044k', "{} followed you", who(x.by)), '/@' + x.by.handle]
        : x.kind === 'available' ? ['hand', (x.more ? Hx('SayTasksNobodyHasTakenYet3wa6', "{} {tasks} nobody has taken yet", x.more + 1) : Hx('SayANewTaskNobodyHasTakenYet', "A new {task} nobody has taken yet")) + (x.ws ? ' ' + Hx('SayIn2tg4', "in {}", '<b>' + esc(x.ws.name) + '</b>') : ''),
          x.more || !x.intent ? urlOf('tasks') + '?' + (x.ws ? 'ws=' + encodeURIComponent(x.ws.handle) + '&' : '') + 'view=free' : urlOf('tasks') + '?task=' + encodeURIComponent(x.intent.hashtag)]
        : ['at', Hx('SayMentionedYou9hpm', "{} mentioned you", who(x.by)), '/' + x.intent.hashtag];
      const quote = x.intent && x.kind !== 'follow' ? '<span class="ntext">' + titled(x.intent) + '</span>' : '';
      return '<li' + (x.fresh ? ' class="unread"' : '') + '><a href="' + esc(href) + '"><span class="nic">' + icon(ic) + '</span>' + (x.by ? avatar(x.by) : '')
        + '<span class="nmid"><span>' + says + '</span>' + quote + '</span><span class="dim nwhen">' + (x.at ? ago(x.at) : '') + '</span></a></li>';
    };
    return appHead('Notifications') + (r.items.length ? '<ul class="notes">' + r.items.map(line).join('') + '</ul>'
      : empty(Tx('SayNothingYet', "Nothing yet"), Tx('SayWhenSomeoneGivesYouATaskMessagesYouMentionsY1sqo', "When someone gives you {a task}, messages you, mentions you, replies to your {intents} or follows you, it shows here.")))
      + '<p class="hint pad nmail"><a class="u" href="/api/stop" target="_self">' + pic('EmailsYouGet', 'envelope') + ' ' + Hx('SayChooseWhichEmailsYouGet', "Choose which emails you get") + '</a></p>';      // (the page an email's own link opens: reach.js)
  };
