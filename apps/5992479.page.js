  /* AI Chats: the conversations the member started with AI agents. Its latest stand at the foot of the left menu, above
     Recently Created, one line each with how many answers it has, under a title that begins with how many chats there are ("78 AI
     Chats"); the plus, at the far right, opens the writing window with the reference to all the member's agents already in it, so
     they type the rest. The title leads to the page: every chat, and under it the
     agents themselves, each with the talk kept with it. Left out and put back as Recently Created is. */
  const ac = { at: '', rows: null, total: 0 };
  const acNew = () => composer({ text: '@' + H('AllAIAgents') + ' ' });
  const acAgents = x => (x.agents || []).map(a => '<span class="acav" title="' + esc(a.name) + '">' + avatar(a, 's') + '</span>').join('') + (x.more ? '<small class="dim">+' + n(x.more) + '</small>' : '');
  const acRow = x => '<li><a href="' + esc(acHref(x)) + '" title="' + esc(x.line) + '"><span>' + esc(x.line) + '</span>' + (x.answers ? '<b class="dim">' + n(x.answers) + '</b>' : '') + '</a></li>';
  const acHref = x => x.brought ? appOn('mydata', x.hashtag) : '/' + x.hashtag;      // one that was brought in opens as a conversation to read (My Data), since its own intent only wires it together
  const acLine = x => '<li><a href="' + esc(acHref(x)) + '"><span class="acl">' + esc(x.line) + (x.brought ? ' <i class="acin" title="' + Hx('SayBroughtInWithMyData7xv1', "Brought in with {My Data}") + '">' + icon('box-archive') + '</i>' : '') + '</span><span class="acw">' + acAgents(x) + '</span><b class="dim" title="' + Hx('SayAnswers', "Answers") + '">' + n(x.answers) + '</b><time class="dim">' + (x.at ? ago(x.at) : '') + '</time></a></li>';
  function aiChatsDraw() {
    let box = $('aichats'); const on = wdgOn('aichats') ? chromeMenu.aichats : null;
    if (!on) { if (box) box.hidden = true; return; }
    if (!box) { const rail = document.querySelector('.rail'); if (!rail) return; box = document.createElement('section'); box.id = 'aichats'; box.className = 'sugg recent aichats'; const s = $('recent') || $('sugg'); if (s) rail.insertBefore(box, s); else rail.appendChild(box); }
    wdgOrder(box, 'aichats');
    const key = pulseSeen + ':' + (ME ? ME.handle : '');
    if (ac.at !== key) { ac.at = key; get('/api/aichats?n=8').then(r => { if (r && r.rows) { ac.rows = r.rows; ac.total = r.total; aiChatsDraw(); } }).catch(() => {}); }
    box.setAttribute('aria-label', on.name);
    // drawn even with no chat yet, so the plus is there to start the first one
    box.innerHTML = ac.rows ? '<h2><a href="' + esc(on.href) + '">' + coverIcon(on.cover, 'comments') + '<span>' + wdgTitle('aichats', on.name, ac.total) + '</span></a><button type="button" class="tdots acplus" data-ainew aria-label="' + Hx('SayNewChatWithAllYourAIAgents77i4', "New chat with all your {AI agents}") + '" title="' + Hx('SayNewChatWithAllYourAIAgents77i4', "New chat with all your {AI agents}") + '">' + icon('plus') + '</button></h2>'
      + (ac.rows.length ? '<ul>' + ac.rows.map(acRow).join('') + '</ul>' : '<p class="dim acnone">' + Hx('SayNoChatsYetPressToAskAllYourAIAgents3r8s', "No chats yet. Press + to ask all your {AI agents}.") + '</p>') : '';
    box.hidden = !box.innerHTML;
  }
  const aiChatsSet = async show => { const r = await post('/api/act', { verb: 'block', entity: H('AIChats'), on: !show }).catch(() => null);
    if (!r || r.ok === false) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const me = await ask('/api/me'); if (me && me.entity) ME = me.entity; render(); };
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-ainew]')) { e.preventDefault(); return acNew(); }
    if (e.target.closest('[data-aion]')) { e.preventDefault(); return aiChatsSet(true); }
    const more = e.target.closest('[data-aimore]');
    if (more) { e.preventDefault(); more.disabled = true; const r = await get('/api/aichats?n=40&before=' + encodeURIComponent(more.dataset.aimore)).catch(() => null);
      if (!r || !r.rows) { more.disabled = false; return; }
      $('aclist').insertAdjacentHTML('beforeend', r.rows.map(acLine).join('')); if (r.more) { more.dataset.aimore = r.more; more.disabled = false; } else more.parentNode.remove(); }
  });
  const aiChatsView = async () => {
    if (!ME) return signInFirst();
    document.title = W('AIChats') + ' | ' + SITE.name;
    const [r, m] = await Promise.all([get('/api/aichats?n=40'), get('/api/messages').catch(() => null)]);
    if (!r || !r.rows) return appHead('AIChats') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const off = ((ME.menu && ME.menu.hide) || []).includes('aichats'), threads = ((m && m.ai) || []).filter(t => t && t.app);
    return appHead('AIChats', '<b class="hnum">' + n(r.total) + '</b>')
      + '<p class="sample">' + Hx('SayEveryConversationYouStartedWithAnAIAgentAVer88hr', "Every {conversation} you started with {an AI agent}, {a version} of one, or all of them at once, newest first.") + (off ? ' <button type="button" class="u" data-aion>' + Hx('SayShowTheLatestInMyLeftMenu', "Show the latest in my {left menu}") + '</button>' : '') + '</p>'
      + '<p class="acgo"><button type="button" class="btn" data-ainew>' + icon('plus') + '<span>' + Hx('SayNewChatWithAllYourAIAgents77i4', "New chat with all your {AI agents}") + '</span></button></p>'
      + '<h2 class="sec"><span>' + Hx('SayChats', "Chats") + '</span><b>' + n(r.total) + '</b></h2>'
      + (r.rows.length ? '<ul class="rclist aclist" id="aclist">' + r.rows.map(acLine).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-aimore="' + esc(r.more) + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNoChatsYet', "No chats yet"), Tx('SayReferenceAnAIAgentInAnIntentOrPressTheButton36kp', "Reference {an AI agent} in {an intent}, or press the button above, and the {conversation} shows here.")))
      + (threads.length ? '<h2 class="sec"><span>' + Hx('SayByAgent', "By {agent}") + '</span><b>' + n(threads.length) + '</b></h2><ul class="rclist aclist">' + threads.map(t => '<li><a href="' + chatHref('ai:' + t.app.handle) + '">' + avatar(t.app, 's') + '<span class="acl">' + esc(t.app.name) + '</span><b class="dim">' + n(t.count) + '</b><time class="dim">' + (t.last && t.last.time ? ago(t.last.time) : '') + '</time></a></li>').join('') + '</ul>' : '');
  };
 views.aichats = aiChatsView;                                 // Recently Created (drawn with its list at the foot of the menu, above)
