  views.agreements = agreementsView; views.drive = driveView; views.presentation = presView; views.forms = formView;      // Drive, and the presentation of a post (drawn above, beside Recently Created)
  views.recent = recentView; views.aichats = aiChatsView;                                 // Recently Created (drawn with its list at the foot of the menu, above)
  views.notifications = async () => {
    if (!ME) return signInFirst();
    document.title = W('Notifications') + ' | ' + SITE.name;
    const r = await get('/api/notifications');
    if (!r || !r.items) return appHead('Notifications') + empty(Tx('SayNotificationsCouldNotBeRead', "Notifications could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    // What is new stands out in the list itself, and nowhere else. Once it has been shown the server is told it was opened;
    // then each new line flashes once and settles to read like the rest (Shervin, 12 December, 1:29 pm). A line keeps its
    // mark when the server could not be told.
    ready = () => { if (r.unread) post('/api/notifications/opened', {}).then(() => { bell(true); setTimeout(notesRead, 1400); }).catch(() => {}); };
    const who = u => u ? '<b>' + esc(u.name || u.handle) + '</b>' : Tx('SaySomeone', "Someone");
    const titled = c => c ? (c.closed ? '#' + esc(c.hashtag) : esc(c.title || '#' + c.hashtag)) : '';
    const line = x => {
      const [ic, says, href] = x.kind === 'task' ? ['list-check', Hx('SayGaveYouATask9cjh', "{} gave you a task", who(x.by)), urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]
        : x.kind === 'message' ? ['comment', Hx('SaySentYouAMessage6f6g', "{} sent you a message", who(x.by)) + (x.more ? ' <span class="dim">' + Hx('SayAndMore9k2r', "and {} more", x.more) + '</span>' : ''), x.chat ? chatHref(x.chat) : '/' + x.post.hashtag]
        : x.kind === 'reply' ? ['share', (x.yours ? Hx('SayRepliedTo102n', "{} replied to {}", who(x.by), '<i>' + titled(x.yours) + '</i>') : Hx('SayRepliedToYourNote4lq0', "{} replied to your note", who(x.by))), '/' + x.post.hashtag]
        : x.kind === 'closed' ? ['circle-check', Hx('SaySetYourTaskTo4uaf', "{} set your task to {}", who(x.by), '<b>' + esc(x.state) + '</b>'), urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]      // a task they wrote, finished or called off by somebody else
        : x.kind === 'handed' ? ['list-check', x.to && x.by && x.to.handle === x.by.handle ? Hx('SayTookYourTask0ui2', "{} took your task", who(x.by)) : Hx('SayGaveYourTaskTo19cm', "{} gave your task to {}", who(x.by), who(x.to)), urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]      // a task they wrote, with somebody else now
        : x.kind === 'moved' ? ['calendar', Hx('SayMovedTheDateTo82rc', "{} moved the date to {}", who(x.by), '<b>' + esc(dueLabel(x.day)) + '</b>'), urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]
        : x.kind === 'placed' ? ['users', x.role === 'admin' ? Hx('SayMadeYouAnAdministratorOf2zs2', "{} made you an administrator of {}", who(x.by), who(x.ws)) : Hx('SayAddedYouTo53s5', "{} added you to {}", who(x.by), who(x.ws)), urlOf('workspaces') + (x.ws ? '?team=' + encodeURIComponent(x.ws.handle) : '')]
        : x.kind === 'follow' ? ['user', Hx('SayFollowedYou044k', "{} followed you", who(x.by)), '/@' + x.by.handle]
        : x.kind === 'available' ? ['hand', (x.more ? Hx('SayTasksNobodyHasTakenYet3wa6', "{} tasks nobody has taken yet", x.more + 1) : Hx('SayANewTaskNobodyHasTakenYet', "A new task nobody has taken yet")) + (x.ws ? ' ' + Hx('SayIn2tg4', "in {}", '<b>' + esc(x.ws.name) + '</b>') : ''),
          x.more || !x.post ? urlOf('tasks') + '?' + (x.ws ? 'ws=' + encodeURIComponent(x.ws.handle) + '&' : '') + 'view=free' : urlOf('tasks') + '?task=' + encodeURIComponent(x.post.hashtag)]
        : ['at', Hx('SayMentionedYou9hpm', "{} mentioned you", who(x.by)), '/' + x.post.hashtag];
      const quote = x.post && x.kind !== 'follow' ? '<span class="ntext">' + titled(x.post) + '</span>' : '';
      return '<li' + (x.fresh ? ' class="unread"' : '') + '><a href="' + esc(href) + '"><span class="nic">' + icon(ic) + '</span>' + (x.by ? avatar(x.by) : '')
        + '<span class="nmid"><span>' + says + '</span>' + quote + '</span><span class="dim nwhen">' + (x.at ? ago(x.at) : '') + '</span></a></li>';
    };
    return appHead('Notifications') + (r.items.length ? '<ul class="notes">' + r.items.map(line).join('') + '</ul>'
      : empty(Tx('SayNothingYet', "Nothing yet"), Tx('SayWhenSomeoneGivesYouATaskMessagesYouMentionsY9gou', "When someone gives you a task, messages you, mentions you, replies to your posts or follows you, it shows here.")));
  };
  views.saved = async () => {
    if (!ME) return signInFirst();
    document.title = W('saved') + ' | ' + SITE.name;
    const s = await get('/api/saved');
    return appHead('saved') + (s.posts.length ? listOf(s) + (s.more ? moreAt('/api/saved?before=' + s.more) : '') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayPressTheBookmarkUnderAPostAndItIsKeptHere0k42', "Press the bookmark under a post and it is kept here.")));
  };
  views.reports = async () => {
    document.title = W('moderation') + ' | ' + SITE.name;
    if (!ME || !ME.admin) return appHead('moderation') + empty(Tx('SayForAdministrators', "For administrators"), Tx('SayReportsGoToTheModeratorsOfTheSite9w9c', "Reports go to the moderators of the site."));
    const r = await get('/api/reports');
    return appHead('moderation') + '<div class="sample">' + Hx('SayEachReportIsAPostItsReporterWroteLimitedToTh39j3', "Each report is a post its reporter wrote, limited to the moderators. Newest first.") + '</div>'
      + (r.reports.length ? r.reports.map(x => '<a class="rel" href="/' + esc(x.hashtag) + '"><span class="av sq">?</span><div><div class="who"><b>' + esc(x.about) + '</b><span>' + ago(x.time) + '</span></div><div class="ctx"><span class="dim">' + Hx('SayBy46km', "by @{}", esc(x.by.handle)) + '</span></div><div class="val">' + esc(x.title) + '</div></div></a>').join('') : empty(Tx('SayNoReports', "No reports"), Tx('SayNothingHasBeenReported9bmr', "Nothing has been reported.")));
  };

