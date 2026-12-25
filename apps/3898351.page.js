  // the lines that were new settle into the list: one flash each, then they read like the rest (at once, for a reader who asked for less motion)
  function notesRead() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.notes li.unread').forEach(li => {
      if (calm) return li.classList.remove('unread');
      li.addEventListener('animationend', () => li.classList.remove('unread', 'cleared'), { once: true });
      li.classList.add('cleared');
    });
  }
  views.notifications = async () => {
    if (!ME) return signInFirst();
    document.title = W('Notifications') + ' | ' + SITE.name;
    const r = await get('/api/notifications');
    if (!r || !r.items) return appHead('Notifications') + empty(Tx('SayNotificationsCouldNotBeRead', "{Notifications} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    // What is new stands out in the list itself, and nowhere else. Once it has been shown the server is told it was opened;
    // then each new line flashes once and settles to read like the rest. A line keeps its mark when the server could not be
    // told.
    ready = () => { if (r.unread) post('/api/notifications/opened', {}).then(() => { bell(true); setTimeout(notesRead, 1400); }).catch(() => {}); };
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
