  /* Forms: an intent that references @Start is a form, and the tree it leads to is the form. This page is the form as it
     stands now, read from the ledger each time: its steps in the order the tree is read, what each asks (a choice,
     several, words, or nothing but reading), which are required, and how far this member has come. The button fills it in,
     step by step; which step comes next follows what is picked, so the form changes with its tree. The answers are the
     form's sheet; those of a form of an app are what that app lists (forms.js on the server), and its page asks the same
     all at once. With no intent in the address it lists every form of an app its reader may fill in. */
  const formList = async () => {
    const r = await get('/api/forms').catch(() => null), all = (r && r.forms) || [], by = new Map(); for (const f of all) by.set(f.app.key, [...(by.get(f.app.key) || []), f]); document.title = W('Forms') + ' | ' + SITE.name;
    return head(W('Forms'), true, '<a class="btn line small" href="' + urlOf('drive') + '?tab=forms">' + Hx('SayFormsOfYours', "{Forms} of yours") + '</a>') + (r && r.signin ? signInFirst() : !all.length ? empty(W('Forms'), Tx('SayAFormIsAnIntentThatReferencesStartOpenOneAtT5kaa', "{A form} is {an intent} that references {@Start}. Open one at this address followed by its {hashtag}, or find yours in {Drive}."))
      : '<div class="formpg fmall"><p class="hint">' + Hx('SayEachIsATreeOfIntentsYouMayFillInOpenOneToRea92qg', "Each is a tree of {intents} you may fill in. Open one to read it and go through it one {step} at a time, or fill it in all at once on the page of its {app}.") + '</p>' + [...by.values()].map(list => '<h3 class="sec"><span>' + esc(list[0].app.name) + '</span></h3><ul class="fmlist">' + list.map(f => '<li><a href="' + esc(appOn('forms', f.hashtag)) + '"><b>' + esc(f.title) + '</b><small class="dim">' + (f.asks === 1 ? Hx('Say1Question6dwd', "1 question") : Hx('SayQuestions4iia', "{} questions", n(f.asks))) + (f.kept ? ' · ' + esc(f.kept.join(', ')) : '') + '</small></a>' + (f.app.href ? '<a class="btn line small" href="' + esc(f.app.href) + '">' + Hx('SayAllAtOnceIn3jww', "All at once in {}", esc(f.app.name)) + '</a>' : '') + '</li>').join('') + '</ul>').join('') + '</div>');
  };
  const formView = async tag => {
    if (!tag) return formList();
    const d = await get('/api/discover/' + encodeURIComponent(tag)).catch(() => null);
    if (!d || !d.intents) return head(W('Forms'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemovedOrItsAu2xko', "The {hashtag} may have been renamed or removed, or its author opened it only to certain people."));
    const steps = Object.values(d.intents), first = d.intents[d.root] || steps[0], asks = steps.filter(p => p.input), done = steps.filter(p => d.done && d.done[p.hashtag]).length;
    document.title = (first.title || '#' + d.root) + ' | ' + SITE.name;
    const KIND = Object.fromEntries(menuChoices('FormAnswers').map(e => [e.key, e.name]));
    const top = head(W('Forms'), true, '<a class="btn line small" href="/' + esc(d.root) + '">#' + esc(d.root) + '</a>');
    if (!d.form) return top + '<div class="empty">' + icon('list-check') + '<b>' + Hx('SayDoesNotStartAForm9n4y', "#{} does not start {a form}", esc(d.root)) + '</b>' + Hx('SayAFormBeginsAtAnIntentThatReferencesStartAddT548v', "{A form} begins at {an intent} that references {@Start}. Add that reference to this {intent} and it becomes one.") + '</div>';
    const body = rich(first.text, first.known, first.files);
    const added = p => { const into = ((d.app && d.app.steps[p.hashtag]) || {}).into; return into ? ' · ' + Hx('SayAddedTo2gtu', "added to {}", into.map(u => '<a class="at" href="/@' + esc(u.h) + '">' + esc(u.t) + '</a>').join(', ')) : ''; };
    const row = p => { const got = d.done && d.done[p.hashtag];
      return '<li' + (got ? ' class="got"' : '') + '><span class="fmk">' + (got ? icon('check') : '') + '</span><a class="fmt" href="/' + esc(p.hashtag) + '">' + esc(p.title || '#' + p.hashtag) + '</a>'
        + '<small class="dim">' + (p.input ? esc(KIND[p.input] || p.input) + (p.options ? ' · ' + n(p.options.length) : '') : Hx('SayToRead', "To read")) + (p.required ? ' · ' + Hx('SayRequired8dng', "required") : '') + added(p) + '</small></li>'; };
    return top + duo('<div class="formpg"><h2 class="fmh">' + esc(first.title || '#' + d.root) + '</h2><div class="text">' + body.html + '</div>'
      + '<p class="fmmeta dim">' + Hx('SayStepsOfThemAskSomething4pkq', "{} {steps}, {} of them ask something.", n(d.count), n(asks.length)) + (d.signed && done ? ' ' + Hx('SayYouHaveBeenThrough1v2j', "You have been through {}.", n(done)) : '') + (d.more ? ' ' + Hx('SayTheTreeGoesOnBeyondTheStepsShownHere11ht', "The tree goes on beyond the {steps} shown here.") : '') + '</p>'
      + '<p class="fmgo">' + (steps.length > 1 || first.input ? '<button type="button" class="btn" data-focus="' + esc(d.root) + '">' + icon('list-check') + '<span>' + (done ? Hx('SayGoOnWithTheForm', "Go on with the {form}") : Hx('SayFillInTheForm', "Fill in the {form}")) + '</span></button>' : '<span class="dim">' + Hx('SayThisFormHasOneStepAndAsksNothingYetGiveItsIn1a96', "This {form} has one {step} and asks nothing yet: give its {intent} a question, or {intents} to lead to.") + '</span>')
        + (d.app ? (d.app.href ? ' <a class="btn line" href="' + esc(d.app.href) + '">' + Hx('SayAllAtOnceIn3jww', "All at once in {}", esc(d.app.name)) + '</a>' : '') : ME && first.author && (ME.id === first.author.id || given('MayReadPrivateValues')) ? ' <a class="btn line" href="' + appOn('sheet', d.root) + '">' + Hx('SaySeeTheAnswers', "See the answers") + '</a>' : '') + '</p></div>',
      '<div class="formpg"><h3 class="sec"><span>' + Hx('SaySteps', "{Steps}") + '</span><b>' + n(steps.length) + '</b></h3><ol class="fmsteps">' + steps.map(row).join('') + '</ol>'
      + '<p class="hint">' + Hx('SayTheStepsAreReadFromTheTreeAsItStandsNowWhich44uh', "The {steps} are read from the tree as it stands now. Which ones you meet depends on what you pick.") + '</p></div>');
  };

  views.forms = formView;      // Drive, and the presentation of an intent (drawn above, beside Recently Created)
