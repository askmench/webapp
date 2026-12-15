  /* Forms (Shervin, 12 December 2026, 5:08 pm): a post that references @Start is a form, and the tree it leads to is the
     form. This page is the form as it stands now, read from the ledger each time: its steps in the order the tree is read,
     what each asks (a choice, several, words, or nothing but reading), which are required, and how far this member has
     come. The button fills it in, step by step; which step comes next follows what is picked, so the form changes with
     its tree. The answers are the form's sheet. */
  const formView = async tag => {
    const d = tag ? await get('/api/discover/' + encodeURIComponent(tag)).catch(() => null) : null;
    if (!tag) return head(W('Forms'), true) + empty(W('Forms'), Tx('SayAFormIsAPostThatReferencesStartOpenOneAtThis14cs', "A form is a post that references @Start. Open one at this address followed by its hashtag, or find yours in Drive.")) + '<p class="acgo"><a class="btn" href="' + urlOf('drive') + '?tab=forms">' + esc(W('Drive')) + '</a></p>';
    if (!d || !d.posts) return head(W('Forms'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemovedOrItsAu2xko', "The hashtag may have been renamed or removed, or its author opened it only to certain people."));
    const steps = Object.values(d.posts), first = d.posts[d.root] || steps[0], asks = steps.filter(p => p.input), done = steps.filter(p => d.done && d.done[p.hashtag]).length;
    document.title = (first.title || '#' + d.root) + ' | ' + SITE.name;
    const KIND = { single: Tx('SayOneChoice', "One choice"), multi: Tx('SaySeveralChoices', "Several choices"), text: Tx('SayWords', "Words"), number: Tx('SayANumber', "A number"), date: Tx('SayADate', "A date"), url: Tx('SayALink', "A link"), file: Tx('SayFilesToSend', "Files to send") };
    const top = head(W('Forms'), true, '<a class="btn line small" href="/' + esc(d.root) + '">#' + esc(d.root) + '</a>');
    if (!d.form) return top + '<div class="empty">' + icon('list-check') + '<b>' + Hx('SayDoesNotStartAForm9n4y', "#{} does not start a form", esc(d.root)) + '</b>' + Hx('SayAFormBeginsAtAPostThatReferencesStartAddThat3td5', "A form begins at a post that references @Start. Add that reference to this post and it becomes one.") + '</div>';
    const body = rich(first.text, first.known, first.files);
    const row = p => { const got = d.done && d.done[p.hashtag];
      return '<li' + (got ? ' class="got"' : '') + '><span class="fmk">' + (got ? icon('check') : '') + '</span><span class="fmt">' + esc(p.title || '#' + p.hashtag) + '</span>'
        + '<small class="dim">' + (p.input ? esc(KIND[p.input] || p.input) + (p.options ? ' · ' + n(p.options.length) : '') : Hx('SayToRead', "To read")) + (p.required ? ' · ' + Hx('SayRequired8dng', "required") : '') + '</small></li>'; };
    return top + '<div class="formpg"><h2 class="fmh">' + esc(first.title || '#' + d.root) + '</h2><div class="text">' + body.html + '</div>'
      + '<p class="fmmeta dim">' + Hx('SayStepsOfThemAskSomething4pkq', "{} steps, {} of them ask something.", n(d.count), n(asks.length)) + (d.signed && done ? ' ' + Hx('SayYouHaveBeenThrough1v2j', "You have been through {}.", n(done)) : '') + (d.more ? ' ' + Hx('SayTheTreeGoesOnBeyondTheStepsShownHere11ht', "The tree goes on beyond the steps shown here.") : '') + '</p>'
      + '<p class="fmgo">' + (steps.length > 1 || first.input ? '<button type="button" class="btn" data-focus="' + esc(d.root) + '">' + icon('list-check') + '<span>' + (done ? Hx('SayGoOnWithTheForm', "Go on with the form") : Hx('SayFillInTheForm', "Fill in the form")) + '</span></button>' : '<span class="dim">' + Hx('SayThisFormHasOneStepAndAsksNothingYetGiveItsPo9dam', "This form has one step and asks nothing yet: give its post a question, or posts to lead to.") + '</span>')
        + (ME && first.author && (ME.id === first.author.id || ME.admin) ? ' <a class="btn line" href="/sheet/' + esc(d.root) + '">' + Hx('SaySeeTheAnswers', "See the answers") + '</a>' : '') + '</p>'
      + '<h3 class="sec"><span>' + Hx('SaySteps', "Steps") + '</span><b>' + n(steps.length) + '</b></h3><ol class="fmsteps">' + steps.map(row).join('') + '</ol>'
      + '<p class="hint">' + Hx('SayTheStepsAreReadFromTheTreeAsItStandsNowWhich44uh', "The steps are read from the tree as it stands now. Which ones you meet depends on what you pick.") + '</p></div>';
  };

