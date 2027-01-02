  // https://mench.com/@7880038 Kinds of Intent
  /* What an answer of an AI model leaves to whoever asked (apps/7880038.left.js on the server): under a step two presses, it becomes a task or is not needed, and under a question a box to answer it in. The same stands under the answer, on the page of the
     step and in At Work, so what is done in one place shows in every other on the page. So does what a loop, an agent or somebody else asks them, with a Yes, a No and room for words (apps/7756197.js). */
  const leaveIs = new Map(), leaveSeen = new Map();      // what was done with each since this page was read, by its hashtag; and how each was drawn last
  const leaveSay = (tag, l) => { leaveSeen.set(tag, l); const at = ' data-left="' + esc(tag) + '">', did = (ic, says) => '<p class="leftby did"' + at + icon(ic) + ' ' + says + '</p>', no = ' <button type="button" class="linkbtn" data-leftdo="no">' + Hx('SayNotNeeded', "Not needed") + '</button>';
    return l.task ? did('check', l.task === '…' ? Hx('SayItIsATaskNow', "It is {a task} now") : '<a class="u" href="/' + esc(l.task) + '" data-lefttask="' + esc(l.task) + '">' + Hx('SayItIsATaskNow', "It is {a task} now") + '</a>')
      : l.said ? did('comment', l.said === '…' ? Hx('SayYouAnsweredIt', "You answered it") : '<a class="u" href="/' + esc(l.said) + '">' + Hx('SayYouAnsweredIt', "You answered it") + '</a>')
      : l.no ? did('ban', Hx('SayNotNeeded', "Not needed") + ' <button type="button" class="linkbtn" data-leftdo="back">' + Hx('SayBringBack', "Bring back") + '</button>')
      : l.kind === 'yesno' && l.say ? did(l.say === 'yes' ? 'check' : 'ban', '<span>' + Hx('SayYouSaid9irj', "You said {}", '<b>' + esc(menuSay('YesOrNo', l.say)) + '</b>') + (l.words ? ': ' + esc(l.words) : '') + '</span> <button type="button" class="linkbtn" data-leftsay="">' + Hx('SayChangeIt', "Change it") + '</button>')
      : l.kind === 'yesno' ? '<form class="leftby yn" data-yn' + at + menuChoices('YesOrNo').map(e => '<button type="button" class="btn small' + (e.key === 'yes' ? '' : ' line') + '" data-leftsay="' + esc(e.key) + '">' + esc(e.name) + '</button>').join('') + '<input class="field" name="says" autocomplete="off" maxlength="' + longest('CharactersSaidWithAYesOrNo') + '" value="' + esc(l.words || '') + '" placeholder="' + Hx('SayInYourWordsIfYouLike79su', "In your words, if you like") + '" aria-label="' + Hx('SayInYourWordsIfYouLike79su', "In your words, if you like") + '"></form>'
      : l.kind === 'question' ? '<form class="leftby"' + at + '<input class="field" name="says" autocomplete="off" maxlength="' + longest('CharactersInAnIntent') + '" placeholder="' + Hx('SayYourAnswer', "Your answer") + '" aria-label="' + Hx('SayYourAnswer', "Your answer") + '"><button type="submit" class="btn small line">' + Hx('SayAnswerIt', "Answer it") + '</button>' + no + '</form>'
      : '<p class="leftby"' + at + '<button type="button" class="btn small line" data-leftdo="task">' + Hx('SayMakeItATask', "Make it {a task}") + '</button>' + no + '</p>'; };
  // what everybody else said who was asked too: for whoever asked, and for whoever reads it with them
  const leaveOf = l => (l.of || []).map(x => { const who = '<a class="u" href="/@' + esc(x.handle) + '">' + esc(x.name) + '</a>'; return '<p class="leftby did">' + icon(x.say === 'yes' ? 'check' : x.say ? 'ban' : 'clock') + ' <span>' + (x.say ? Hx('SaySaid0fqb', "{} said {}", who, '<b>' + esc(menuSay('YesOrNo', x.say)) + '</b>') + (x.words ? ': ' + esc(x.words) : '') : Hx('SayHasNotSaidYesOrNoYet44ym', "{} has not said yes or no yet", who)) + '</span></p>'; }).join('');
  const leaveBar = x => (x && x.left ? (x.left.none ? '' : leaveSay(x.hashtag, leaveIs.get(x.hashtag) || x.left)) + leaveOf(x.left) : '');
  const leaveDraw = (tag, l) => { leaveIs.set(tag, l); for (const el of document.querySelectorAll('[data-left="' + CSS.escape(tag) + '"]')) el.outerHTML = leaveSay(tag, l); };
  // what somebody made of one of them stands there at once, and is told behind it. `now`: how it stands from then on
  const leaveTell = (tag, now, c) => { const kind = { kind: now.kind || 'step' }, was = leaveSeen.get(tag) || { kind: now.kind }; return atOnce({ on: 'left/' + tag, part: 'is', ...c, show: is => leaveDraw(tag, is ? now : was), yes: r => { if (c.yes) leaveDraw(tag, { ...kind, ...c.yes(r) }); setTimeout(() => leaveIs.delete(tag), 60000); } }); };
  const leaveKind = box => ({ kind: box.matches('form') || box.dataset.q ? 'question' : 'step' });
  // a yes or a no, with the words beside it, or back to where nothing was said, which keeps the words at hand
  const leaveYes = (box, say) => { const tag = box.dataset.left, words = say ? box.says.value.trim() : (leaveSeen.get(tag) || {}).words || ''; leaveTell(tag, { kind: 'yesno', say, words }, { to: '/api/yesorno', body: { intent: tag, say, words: say ? words : '' } }); };
  // what is asked of the reader, each with its words and its Yes and No: in At Work and on the page of the loop that asks
  const askedList = list => '<ul class="asklist">' + list.map(x => '<li><a href="/' + esc(x.hashtag) + '">' + esc(x.title) + '</a>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + leaveBar(x) + '</li>').join('') + '</ul>';
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-lefttask]'); if (t && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); return void late('taskOver', t.dataset.lefttask); }
    const yn = e.target.closest('[data-leftsay]'); if (yn) { e.preventDefault(); e.stopPropagation(); return leaveYes(yn.closest('[data-left]'), yn.dataset.leftsay); }
    const all = e.target.closest('[data-leftnone]'), b = e.target.closest('[data-leftdo]'); if (!all && !b) return; e.preventDefault(); e.stopPropagation();
    if (all) { const tags = [...all.closest('[data-lefts]').querySelectorAll('[data-left]:not(.did)')].map(x => [x.dataset.left, leaveKind(x)]); for (const [tag, k] of tags) leaveTell(tag, { ...k, no: true }, { to: '/api/ai/left', body: { intents: [tag], do: 'no' } }); return; }
    const box = b.closest('[data-left]'), tag = box.dataset.left, k = leaveIs.get(tag) || leaveKind(box), does = b.dataset.leftdo;
    if (does === 'task') leaveTell(tag, { kind: k.kind, task: '…' }, { to: '/api/tasks/message', body: { message: tag }, yes: r => ({ task: r.hashtag }) });
    else leaveTell(tag, { kind: k.kind, ...(does === 'no' ? { no: true } : {}) }, { to: '/api/ai/left', body: { intents: [tag], do: does } });
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-left]'); if (!f) return; e.preventDefault(); if (f.dataset.yn !== undefined) return toast(Tx('SayChooseYesOrNo', "Choose yes or no")); const tag = f.dataset.left, text = f.says.value.trim(), mark = ((word('PublicReply') || {}).cover || '').trim(); if (!text) return f.says.focus();
    leaveTell(tag, { kind: 'question', said: '…' }, { to: '/api/intents', body: { text: text + '\n' + (/^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#') + tag }, yes: r => ({ said: r.hashtag }) });
  });
