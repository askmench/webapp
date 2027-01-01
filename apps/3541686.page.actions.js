  /* ---------- what was done, between the messages ----------
     A conversation shows what either side did as one thin line among the messages, with the icon its kind has on Mench (the menus ActionsThatCount and
     ActionsOnlyShown). The server says which kind it is and whom it concerns (apps/3541686.actions.js); the sentence is said here. Beside every item stand when it was, an
     eye once somebody looked at it, and a lock: closed where only some can read it, open where everyone can. Each says more at a press (the bubble of data-rlock, page/intents.js). */
  const actEntry = kind => menuChoices('ActionsThatCount').find(e => e.key === kind) || menuChoices('ActionsOnlyShown').find(e => e.key === kind) || {};
  const actIcon = kind => coverIcon(actEntry(kind).cover, 'circle');
  const actWho = u => '<b>' + esc(u ? u.name || u.handle : Tx('SaySomeone', "Someone")) + '</b>', actTitle = c => !c ? '' : c.closed || !c.title ? '#' + esc(c.hashtag) : esc(shortOf(c.title, longest('CharactersInTheTitleOfAnAction')).text);      // (its first words: the whole of it is a press away)
  // a task whose last member left it, or was taken off; and one that is said to be free: by a loop that gives it to nobody, or by the agent of the site when it starts soon. Then who has it since
  const offSays = (x, by, to) => { const since = x.taken ? x.taken.handle === ME.handle ? Hx('SayYouHaveItNow', "You have it now") : Hx('SayHasItNow4ih5', "{} has it now", actWho(x.taken)) : x.now ? Hx('SayItIsNow6zav', "It is {} now", '<b>' + esc(x.now) + '</b>') : '';
    return (x.still ? since ? Hx('SayNobodyHadTakenThisTaskYet', "Nobody had taken this {task} yet") : Hx('SayNobodyHasTakenThisTaskYet', "Nobody has taken this {task} yet") : x.let ? since ? Hx('SayThisTaskWasFreeToTake', "This {task} was free to take") : Hx('SayThisTaskIsFreeToTake', "This {task} is free to take")
      : x.off === 'self' ? Hx('SayLeftATask88kt', "{} left {a task}", by) : x.off === 'you' ? Hx('SayTookYouOffATask0ebf', "{} took you off {a task}", by) : Hx('SayTookOffATask7gdi', "{} took {} off {a task}", by, to))
      + (since ? '. ' + since : x.off ? '. ' + Hx('SayNobodyHasItNow', "Nobody has it now") : ''); };
  // what an action says, as HTML with no link in it: the sentence, and of what
  function actSays(x) {
    const by = actWho(x.by), to = actWho(x.to), ws = x.ws ? actWho(x.ws) : '', yours = x.yours ? '<i>' + actTitle(x.yours) + '</i>' : '', mine = !!x.mine, of = x.intent ? actTitle(x.intent) : '';
    const day = x.day ? '<b>' + esc(dueLabel(x.day)) + '</b>' : '', state = '<b>' + esc(x.state || '') + '</b>', whom = x.whom ? actWho(x.whom) : '', itself = x.whom && x.by && x.whom.handle === x.by.handle, admin = x.role === 'admin';
    const said = {
      task: () => [mine ? Hx('SayYouGaveATask1l3u', "You gave {} {a task}", to) : Hx('SayGaveYouATask9cjh', "{} gave you {a task}", by), of],
      free: () => [x.off || x.let || x.still ? offSays(x, by, to) : x.taken && x.by && x.taken.handle === x.by.handle ? Hx('SayAddedATaskAndTookIt8gfe', "{} added {a task} and took it", by) : x.taken && x.taken.handle === ME.handle ? Hx('SayAddedATaskAndYouTookIt1gey', "{} added {a task}, and you took it", by) : x.taken ? Hx('SayAddedATaskAndTookIt4331', "{} added {a task}, and {} took it", by, actWho(x.taken)) : x.now ? Hx('SayAddedATaskItIsNow266u', "{} added {a task}. It is {} now", by, '<b>' + esc(x.now) + '</b>') : Hx('SayAddedATaskNobodyHasYet6sge', "{} added {a task} nobody has yet", by), of],
      sign: () => [mine ? Hx('SayYouAskedToSign09yz', "You asked {} to sign", to) : Hx('SayAsksYouToSign86ts', "{} asks you to sign", by), of],
      mention: () => [mine ? Hx('SayYouMentioned99yi', "You mentioned {}", to) : Hx('SayMentionedYou9hpm', "{} mentioned you", by), of],
      reply: () => [mine ? Hx('SayYouAnswered9wwm', "You answered {}", yours || to) : Hx('SayAnswered2639', "{} answered {}", by, yours || Hx('SayYou8pmq', "you")), of],
      closed: () => [mine ? Hx('SayYouSetTheTaskTo7qc2', "You set the {task} to {}", state) : Hx('SaySetYourTaskTo4uaf', "{} set your {task} to {}", by, state), of],
      state: () => [mine ? Hx('SayYouSetTheTaskTo7qc2', "You set the {task} to {}", state) : Hx('SaySetYourTaskTo4uaf', "{} set your {task} to {}", by, state), of],
      handed: () => [mine ? itself ? Hx('SayYouTookTheTask', "You took the {task}") : Hx('SayYouGaveTheTaskTo01du', "You gave the {task} to {}", whom) : itself ? Hx('SayTookYourTask0ui2', "{} took your {task}", by) : Hx('SayGaveYourTaskTo19cm', "{} gave your {task} to {}", by, whom), of],
      moved: () => [mine ? Hx('SayYouMovedTheDateTo5dg1', "You moved the date to {}", day) : Hx('SayMovedTheDateTo82rc', "{} moved the date to {}", by, day), of],
      paid: () => [mine ? Hx('SayYouPaid6p4o', "You paid {}", '<b>' + esc(x.sum) + '</b>') : Hx('SayPaid97g3', "{} paid {}", by, '<b>' + esc(x.sum) + '</b>'), of],
      placed: () => [mine ? admin ? Hx('SayYouMadeAnAdministratorOf01k6', "You made {} {an administrator} of {}", to, ws) : Hx('SayYouAddedTo5lv2', "You added {} to {}", to, ws) : admin ? Hx('SayMadeYouAnAdministratorOf2zs2', "{} made you {an administrator} of {}", by, ws) : Hx('SayAddedYouTo53s5', "{} added you to {}", by, ws), ''],
      left: () => [mine ? Hx('SayYouTookOutOf0i4d', "You took {} out of {}", to, ws) : Hx('SayTookYouOutOf60eb', "{} took you out of {}", by, ws), ''],
      asks: () => [mine ? Hx('SayYouAskedToJoin19yu', "You asked to join {}", ws) : Hx('SayAsksToJoin0g81', "{} asks to join {}", by, ws), ''],
      erase: () => [Hx('SayAskedToBeErasedOnWhatTheyWroteForIsErasedToo45ui', "{} asked to be erased. On {} what they wrote for {} is erased too. Keep what you still need", by, day, '<b>' + esc(listed(x.spaces)) + '</b>'), ''],
      erasing: () => [x.said === 'yes' ? Hx('SayAskedToBeErasedAndWasToldYes5cr6', "{} asked to be erased, and was told yes", by) : x.said === 'no' ? Hx('SayAskedToBeErasedAndWasToldNo3xa1', "{} asked to be erased, and was told no", by) : x.open ? Hx('SayAsksToBeErasedAndWaitsForAYes9dyu', "{} asks to be erased, and waits for a yes", by) : Hx('SayAskedToBeErased3cmw', "{} asked to be erased", by), ''],
      sides: () => [x.open ? Hx('SayChangedHereAndIn78mq', "Changed here and in {}", by) : Hx('SayChangedHereAndInAndYouSaidWhichOneStands6mpe', "Changed here and in {}, and you said which one stands", by), of],
      changed: () => [mine ? Hx('SayYouChangedAnIntentOf8aj4', "You changed {an intent} of {}", to) : Hx('SayChangedYourIntent8k19', "{} changed your {intent}", by), of],
      shelved: () => [mine ? Hx('SayYouArchivedAnIntentOf6a2a', "You archived {an intent} of {}", to) : Hx('SayArchivedYourIntent4iwt', "{} archived your {intent}", by), of],
      removed: () => [mine ? Hx('SayYouRemovedAnIntentOf88v4', "You removed {an intent} of {}", to) : Hx('SayRemovedYourIntent8zdt', "{} removed your {intent}", by), esc(x.said || '')],
      follow: () => [mine ? Hx('SayYouFollowed6mif', "You followed {}", to) : Hx('SayFollowedYou044k', "{} followed you", by), ''],
      like: () => [mine ? Hx('SayYouLikedThis', "You liked this") : Hx('SayLikedThis89je', "{} liked this", by), x.yours ? actTitle(x.yours) : ''],
      trouble: () => [x.why === 'gone' ? Hx('SayNoLongerOffersChooseAnotherModelForYourConne5t3z', "{} no longer offers {}. Choose another {model} for your {connection}", by, '<b>' + esc(x.model) + '</b>')
        : Hx('SayDidNotAnswerYouTheLastTimes3bvy', "{} did not answer you the last {} times: {}. {}", x.model ? '<b>' + esc(x.model) + '</b>' : by, n(x.times), esc(menuSay('AIAnswerTroubles', x.why)), esc(aiTodo(x.why))), ''],
      loop: () => [Hx('SayALoopRan', "{A loop} ran"), of], loopfail: () => [Hx('SayALoopCouldNotDoItsWork', "{A loop} could not do its work"), of],
      fixed: () => [mine ? Hx('SayYouFinishedTheTask', "You finished the {task}") : x.by ? Hx('SayFinishedTheTask7f08', "{} finished the {task}", by) : Hx('SayTheTaskIsFinished', "The {task} is finished"), of],
      review: () => [x.title ? esc(x.title) : esc(actEntry('review').name || ''), ''], arrive: () => [esc(actEntry('arrive').name || ''), ''], depart: () => [esc(actEntry('depart').name || ''), '']
    }[x.kind];
    return said ? said() : [esc(x.said || actEntry(x.kind).name || ''), ''];      // (a line of a PMS's log, in its own words)
  }
  // where an action leads: the task it is about, the intent, the space, the person
  const actHref = x => (x.kind === 'fixed' || ['task', 'free', 'closed', 'state', 'handed', 'moved', 'sides'].includes(x.kind)) && x.intent ? appOn('tasks', x.intent.hashtag) : x.kind === 'paid' ? urlOf('invoices') + '?tab=paid' : ['placed', 'left', 'asks'].includes(x.kind) && x.ws ? appOn('spaces', '@' + x.ws.handle)
    : ['follow', 'trouble', 'erase', 'erasing'].includes(x.kind) ? '/@' + (x.mine && x.to ? x.to : x.by).handle : ['loop', 'loopfail'].includes(x.kind) && x.intent ? appOn('loops', x.intent.hashtag) : x.kind === 'like' && x.yours ? '/' + x.yours.hashtag : x.intent ? '/' + x.intent.hashtag : x.tag ? '/' + x.tag : '';
  // the same in one line of a list, which is a link itself
  const actShort = x => { const [says, of] = actSays(x); return '<span class="acti">' + actIcon(x.kind) + '</span> ' + says + (of ? ': ' + of : ''); };

  const whenAt = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), hourAt = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const lockSays = l => { if (l.open) return Tx('SayEveryoneCanReadThis', "Everyone can read this"); const who = [...(l.who || []), ...(l.in || []).map(x => Tx('SayWhoeverIsIn4rtq', "whoever is in {}", x)), ...(l.runs || []).map(x => Tx('SayWhoeverRuns9bb0', "whoever runs {}", x))];
    if (l.free) return Tx('SayThisCanBeReadBy5xit', "This can be read by {}", readersSay(l.more || [])); const more = l.more || [], lets = more.filter(x => whoLets([x])); if (lets.length) who.push(readersSay(lets));
    return who.length ? Tx('SayOnlyYouAdministratorsAndCanReadThis96bd', "Only you, {administrators} and {} can read this", readersSay(more, who.join(', '))) : Tx('SayOnlyYouAndAdministratorsCanReadThis', "Only you and {administrators} can read this"); };
  const bub = (cls, ic, says) => '<button type="button" class="rlock ' + cls + '" data-rlock="' + esc(says) + '" title="' + esc(says) + '" aria-label="' + esc(says) + '">' + icon(ic) + '</button>';
  const seenSays = list => list.map(v => v.you ? Tx('SayYouLookedAtThisOn8kjd', "You looked at this on {}", whenAt(v.at)) : Tx('SayLookedAtThisOn9low', "{} looked at this on {}", v.name, whenAt(v.at))).join('\n');
  // when an item was, who looked at it and who can read it. `lead`: what stands before the time, such as the way a message came
  const itemEnd = (x, at, href, lead = '') => { const when = esc(at ? new Date(at).toLocaleString() : ''), said = esc(lead) + (at ? hourAt(at) : '');
    return '<span class="mend">' + (x.waits ? bub('mlock', 'clock', Tx('SaySending5hyx', "Sending…")) : x.lock ? bub('mlock' + (x.lock.open ? ' open' : ''), x.lock.open ? 'unlock' : 'lock', lockSays(x.lock)) : '') + (x.seen && x.seen.length ? bub('meye', 'eye', seenSays(x.seen)) : '') + (href ? '<a class="msgwhen" href="' + esc(href) + '" title="' + when + '">' + said + '</a>' : '<span class="msgwhen" title="' + when + '">' + said + '</span>') + '</span>'; };

  // One action between the messages: its line, the words it brought, and what can be done about it where it stands
  function actLine(x, hidden) {
    const [says, of] = actSays(x), href = actHref(x), words = x.kind === 'review' || x.kind === 'loop' || x.kind === 'loopfail' ? x.said : ['reply', 'mention', 'sign'].includes(x.kind) && x.intent && !x.closed ? x.intent.words : '';
    const tag = x.intent ? esc(x.intent.hashtag) : '', does = x.open && x.kind === 'asks' && x.ws ? '<button type="button" class="btn small" data-workjoin="letin" data-space="' + esc(x.ws.handle) + '" data-who="' + esc(x.by.handle) + '">' + Hx('SayLetIn', "Let in") + '</button><button type="button" class="btn small line" data-workjoin="decline" data-space="' + esc(x.ws.handle) + '" data-who="' + esc(x.by.handle) + '" data-name="' + esc(x.by.name) + '">' + Hx('SayDecline', "Decline") + '</button>'
      : x.open && x.kind === 'erasing' ? '<button type="button" class="btn small" data-eraseopen="' + esc(x.by.handle) + '">' + Hx('SaySeeWhatGoesAndConfirm7ccx', "See what goes, and confirm") + '</button>'
      : x.open && x.kind === 'free' ? '<button type="button" class="btn small" data-ttake="' + tag + '">' + Hx('SayTakeIt', "Take it") + '</button>' : x.mine || !tag ? '' : x.kind === 'sign' ? '<a class="btn small" href="/' + tag + '">' + Hx('SayOpenItToSign', "Open it to sign") + '</a>'
      : ['reply', 'mention'].includes(x.kind) ? '<a class="btn small line" href="/' + tag + '#reply">' + (x.lock && x.lock.open ? Hx('SayReplyPublicly', "Reply publicly") : Hx('SayReplyThere', "Reply there")) + '</a>' : '';
    return '<li class="mact' + (x.gone ? ' gone' : '') + '"' + (hidden ? ' hidden' : '') + '><span class="mactl"><span class="acti">' + actIcon(x.kind) + '</span><span class="mactt">' + says + (of ? ': ' + (href ? '<a href="' + esc(href) + '"' + (x.intent && x.intent.title ? ' title="' + esc(x.intent.title) + '"' : '') + '>' + of + '</a>' : of) : '')
      + (x.gone ? ' <span class="dim">' + Hx('SayTakenBackSince258y', "(taken back since)") + '</span>' : '') + '</span>' + itemEnd(x, x.at, of ? '' : href) + '</span>' + (words ? '<span class="mactw">' + esc(words) + '</span>' : '') + (does ? '<span class="mactb">' + does + '</span>' : '') + '</li>';
  }
  /* The items of a conversation, the oldest first: a heading for each day, a line where what is new begins, and several actions of one kind by one side, one after
     another in a day, folded into the last of them. `msg` draws a message; `fresh`: the number of the first new item, or (of a guest's) the second it was sent. Each is a line with a key and a mark of its own
     (talkLine, 3541686.page.atonce.js), so that as one comes, or changes, the others are not drawn again and a run that was opened stays open */
  function itemsHtml(items, msg, fresh, how = '') {
    let day = '', html = '', news = false; const now = new Date(), key = x => x.type === 'act' && !x.open ? x.kind + ':' + (x.mine ? 'me' : (x.by || {}).handle || '') : '';
    const dayOf = t => { const d = new Date(t), back = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return back === 0 ? W('MessagesToday') : back === 1 ? W('MessagesYesterday') : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) }); };
    for (let i = 0; i < items.length;) {
      const x = items[i], on = x.time || x.at, d = on ? dayOf(on) : day; if (d !== day) { day = d; html += '<li class="mday"><span>' + esc(d) + '</span></li>'; }
      if (fresh && !news && Number(x.id || x.sec) >= Number(fresh)) { news = true; html += '<li class="mnew"><span>' + Hx('SayNew', "New") + '</span></li>'; }
      if (x.type !== 'act') { html += talkLine('m/' + (wroteAs.get(nameOf(x)) || nameOf(x)), madeOnce(x, how, () => msg(x))); i++; continue; }
      let j = i + 1; while (j < items.length && key(x) && key(items[j]) === key(x) && dayOf(items[j].at) === day && !(fresh && !news && Number(items[j].id || items[j].sec) >= Number(fresh))) j++;
      const run = items.slice(i, j), actKey = y => y.kind + '/' + (y.id || y.tag || ''); if (run.length > longest('ActionsInARowBeforeTheyFold')) html += talkLine('f/' + actKey(run[0]), '<li class="mact mfold"><button type="button" class="linkbtn" data-mfold="' + (run.length - 1) + '" aria-expanded="false">' + Hx('SayMoreLikeTheOneBelow92wv', "{} more like the one below", n(run.length - 1)) + '</button></li>');
      html += run.map((y, k) => { const hidden = run.length > longest('ActionsInARowBeforeTheyFold') && k < run.length - 1; return talkLine('a/' + actKey(y), madeOnce(y, how + hidden, () => actLine(y, hidden))); }).join(''); i = j;
    }
    return html;
  }
  document.addEventListener('click', e => {
    const f = e.target.closest && e.target.closest('[data-mfold]'); if (!f) return; e.preventDefault(); const open = f.getAttribute('aria-expanded') !== 'true'; f.setAttribute('aria-expanded', String(open));
    let li = f.closest('li').nextElementSibling; for (let k = Number(f.dataset.mfold); k > 0 && li; k--, li = li.nextElementSibling) li.hidden = !open;
  });
  // an AI model's long answer shows its first lines, and the rest at a press
  const longFit = () => document.querySelectorAll('#main .msg .mlong:not(.whole)').forEach(b => { const cut = b.scrollHeight > b.clientHeight + 8; b.classList.toggle('cut', cut); const all = b.nextElementSibling; if (all && all.matches('[data-mall]')) all.hidden = !cut; });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-mall]'); if (!b) return; e.preventDefault(); b.previousElementSibling.classList.add('whole'); b.previousElementSibling.classList.remove('cut'); b.hidden = true; });
