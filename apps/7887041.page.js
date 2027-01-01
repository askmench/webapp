  /* At Work (apps/7887041.js): what waits for the member, what is being done for them, what did not work and what is done, each under the name its entity has today. What waits for
     a word is answered where it stands. */
  function workLine(state, x) {
    const name = '<b>' + esc(x.name || '') + '</b>', titled = c => esc(c.title || '#' + c.hashtag), to = c => '/' + c.hashtag, said = x.said ? '<span class="ntext wrap">' + esc(x.said) + '</span>' : '';
    const [ic, says, href, more = '', about = x.intent] = x.kind === 'act' ? ['list-check', x.asks.length === 1 ? Hx('SayAChangeWaitsForYourYes', "A change waits for your yes") : Hx('SayChangesWaitForYourYes8rwh', "{} changes wait for your yes", x.asks.length), to(x.answer), askedOf({ id: x.answer.id, asked: x.asks }), x.answer]
      : x.kind === 'offer' ? ['feather', x.offer.kind === 'part' ? Hx('SayProposesAPartOf1u5r', "{} proposes a part of {}", '<b>' + esc(x.offer.by.name) + '</b>', '<b>' + esc(x.offer.to.title) + '</b>') : x.offer.to ? Hx('SayProposesAChange3atn', "{} proposes a change", '<b>' + esc(x.offer.by.name) + '</b>') : Hx('SayProposesSomethingFor7kfp', "{} proposes something for {}", '<b>' + esc(x.offer.by.name) + '</b>', '<b>' + esc(x.offer.of.name) + '</b>'), '/' + x.offer.tag, proposalOf(x.offer, true), { title: x.offer.title, hashtag: x.offer.tag }]
      : x.kind === 'half' ? ['robot', Hx('SayBrokeOffBeforeItsEndOnlyYouReadWhatCameOfIt0goa', "{} broke off before its end. Only you read what came of it.", name), to(x.answer), '<p>' + halfBtns(x.answer.hashtag) + '</p>']
      : x.kind === 'job' ? ['list-check', state === 'waits' ? Hx('SayAJobWaitsForYourWord', "A job waits for your word") : state === 'now' ? Hx('SayAJobIsUnderWay', "A job is under way") : Hx('SayAJobIsDone', "A job is done"), to(x.answer), jobBar(x.job)]
      : x.kind === 'flow' ? [pic('AIWorkflow', 'list-check'), state === 'waits' ? x.flow.needs ? Hx('SayAWorkflowWaitsForYourYes', "A workflow waits for your yes") : Hx('SayAWorkflowWaitsForYourWord', "A workflow waits for your word") : state === 'now' ? Hx('SayAWorkflowIsUnderWay', "A workflow is under way") : Hx('SayAWorkflowIsDone', "A workflow is done"), to(x.intent), flowRunBar(x.flow)]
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
    return '<li data-wk="' + esc([state, x.kind, x.space ? x.space.handle : '', (x.who || x.intent || x.answer || {}).handle || (x.intent || x.answer || {}).hashtag || x.app || ''].join('/')) + '"><a href="' + esc(href) + '"><span class="nic">' + (ic[0] === '<' ? ic : icon(ic)) + '</span><span class="nmid"><span>' + says + '</span>' + (about ? '<span class="ntext">' + titled(about) + '</span>' : '') + '</span><span class="dim nwhen">' + (x.at ? ago(x.at) : '') + '</span></a>' + (more ? '<div class="wkmore">' + more + '</div>' : '') + '</li>';
  }
  views.atwork = async () => {
    document.title = W('AtWork') + ' | ' + SITE.name; if (!ME) return signInFirst();
    const r = await get('/api/work?day=' + pfToday());
    if (!r || !r.waits) return appHead('AtWork') + empty(Tx('SayWhatIsAtWorkCouldNotBeRead', "What is at work could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const parts = menuChoices('AtWorkStates').filter(e => r[e.key] && (r[e.key].length || e.key === 'waits'));
    ready = () => phoneDraw();
    return appHead('AtWork') + parts.map(e => '<section class="work"><h2>' + esc(e.name) + (r[e.key].length ? ' <i>' + n(r[e.key].length) + '</i>' : '') + '</h2>' + (r[e.key].length ? '<ul class="notes">' + r[e.key].map(x => workLine(e.key, x)).join('') + '</ul>' : '<p class="hint pad">' + esc(e.about) + '</p>') + '</section>' + (e.key === 'waits' ? '<section class="work" data-phone></section>' : '')).join('')
      + '<section class="work"><h2>' + esc(W('YourDay')) + '</h2><p class="hint pad">' + (r.day ? Hx('SayOneEmailADayComesToYou1k1f', "One email a day comes to you.") + ' <a class="u" href="/' + esc(r.day.hashtag) + '">' + (r.day.paused ? Hx('SayItIsPausedHaveItAgain91dn', "It is paused: have it again") : Hx('SayChangeItsTimeOrPauseIt0spi', "Change its time, or pause it")) + '</a>'
        : Hx('SayWhatWaitsForYouAndWhatIsNewToYouInOneEmailAD2h7o', "What waits for you and what is new to you, in one email a day. Nothing to say, no email.") + '</p><p class="pad"><button type="button" class="btn small" data-dayon>' + Hx('SayOneEmailADay', "One email a day") + '</button>') + '</p></section>'
      + '<p class="hint pad nmail"><a class="u" href="/api/stop" target="_self">' + pic('EmailsYouGet', 'envelope') + ' ' + Hx('SayChooseWhichEmailsYouGet', "Choose which emails you get") + '</a></p>';      // (the page an email's own link opens: apps/7817864.reach.js)
  };
  // the email of a day is a loop of their own (apps/3904406.day.js): its words stand ready in the window an intent is written in, and it is theirs once they publish it
  document.addEventListener('click', e => { if (e.target.closest('[data-dayon]')) { e.preventDefault(); late('loopAdd', { says: Tx('SayEmailMeOnceADayWhatMattersToMe', "Email me once a day what matters to me"), lines: ['@' + H('YourDay'), ';@' + ME.handle], at: '07:00' }); } });
  /* The phones and computers that are told while Mench is not open on them (apps/3541686.phone.js on the server, web/sw.js in the browser). A browser is asked for its leave when the member presses, never before */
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
    goneTell(b.closest('[data-wk]') || b.parentElement, { to: '/api/spaces', body: { do: b.dataset.workjoin, space: b.dataset.space, member: b.dataset.who, ...(no ? { confirmed: true } : {}) }, no: r => { if (r && !r.error && r.ask) toast(r.ask); return !!(r && !r.error && r.ask); } });
  });
