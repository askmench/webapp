  // https://mench.com/@7888390 AI Job
  /* A job (apps/7888390.js on the server): what a model plans to do, its member's yes with the most it may cost, and each step as it is done. It stands under the question, on the plan's own
     page and in At Work. What its member writes under the plan is told to the next step. */
  const jobMoney = v => '$' + (Number(v) || 0).toFixed(2);
  function jobBar(j) {
    const all = j.steps.length, done = j.steps.filter(s => s.answer).length, on = j.steps.findIndex(s => s.now) + 1, name = '<b>' + esc(j.name) + '</b>', open = j.state === 'plan' || j.state === 'closed';
    const says = j.state === 'plan' ? Hx('SayPlansStepsAboutInAllNothingOfItIsDoneBeforeY2nql', "{} plans {} {steps}, about {} in all. Nothing of it is done before you say yes.", name, all, jobMoney(j.guess))
      : j.state === 'closed' ? Hx('SayYouLeftThisPlanOfAsItIs68lc', "You left this plan of {} as it is.", name)
      : j.state === 'waits' ? Hx('SayWaitsAfterOfSteps1vtc', "{} waits after {} of {} {steps}: {}.", name, done, all, esc(j.why))
      : j.state === 'done' ? Hx('SayIsDoneWithAllSteps3bz2', "{} is done with all {} {steps}.", name, all)
      : j.stopping ? Hx('SayStopsAfterTheStepItIsOn50r5', "{} stops after the {step} it is on.", name) : done === all ? Hx('SayAnswersFromWhatAllStepsCameTo5eiq', "{} answers from what all {} {steps} came to.", name, all) : Hx('SayIsOnStepOf7zo5', "{} is on {step} {} of {}.", name, on || done + 1, all);
    const jobMissed = why => { const w = aiWhy(why); return Hx('SayItDidNotCome8j7z', "it did not come: {}", w.why) + (w.todo ? ' <span class="dim">' + esc(w.todo) + '</span>' : ''); };
    const least = Math.max(j.limit, Math.ceil((j.spent + (j.guess || 0)) * 100) / 100), btn = (what, text, line) => '<button type="button" class="btn small' + (line ? ' line' : '') + '" data-jobdo="' + what + '">' + text + '</button>';
    const start = text => '<label class="jobm">' + Hx('SayAtMost', "At most") + ' $<input type="number" min="0.01" step="0.01" inputmode="decimal" value="' + least.toFixed(2) + '" data-joblimit></label>' + btn('start', text);
    return '<div class="job" data-job="' + esc(j.tag) + '"><p class="jobh">' + (j.state === 'now' ? '<span class="pagespin" aria-hidden="true"></span>' : pic('AIJob', 'list-check')) + '<span>' + says + (open ? '' : ' <span class="dim">' + (j.state === 'done' ? Hx('SayInAll948r', "{} in all", jobMoney(j.spent)) : Hx('SaySoFarAtMost0nk2', "{} so far, at most {}", jobMoney(j.spent), jobMoney(j.limit))) + '</span>') + '</span></p>'
      + '<ol>' + j.steps.map(s => '<li' + (s.answer ? ' class="did"' : s.now ? ' class="on"' : '') + '><a href="/' + esc(s.hashtag) + '">' + esc(s.title || '#' + s.hashtag) + '</a>' + (s.answer ? ' <a class="dim" href="/' + esc(s.answer) + '">' + Hx('SayWhatCameOfIt9f5c', "what came of it") + (s.cost !== undefined ? ', ' + jobMoney(s.cost) : '') + '</a>' : s.missed && !s.now ? ' <span class="jobl">' + jobMissed(s.missed) + '</span>' : '') + '</li>').join('') + '</ol>'
      + (j.missed && j.state === 'waits' ? '<p class="jobl">' + jobMissed(j.missed) + '</p>' : '')
      + '<p class="jobb">' + (j.state === 'plan' ? start(Hx('SayStartIt', "Start it")) + btn('leave', Hx('SayLeaveIt', "Leave it"), true) : j.state === 'closed' ? start(Hx('SayStartIt', "Start it")) : j.state === 'waits' ? start(Hx('SayGoOn', "Go on")) + btn('leave', Hx('SayLeaveIt', "Leave it"), true)
        : j.state === 'now' && !j.stopping ? btn('stop', Hx('SayStop', "Stop"), true) : j.result ? '<a class="btn small" href="/' + esc(j.result) + '">' + Hx('SayReadWhatCameOfIt', "Read what came of it") + '</a>' : '') + '</p>'
      + (['plan', 'now', 'waits'].includes(j.state) ? '<p class="dim jobn">' + (j.state === 'plan' ? Hx('SayToChangeItWriteUnderWhatShouldBeDifferent79xl', "To change it, write under {} what should be different.", '<a href="/' + esc(j.tag) + '">' + Hx('SayThePlan1v0n', "the plan") + '</a>') : Hx('SayWhatYouWriteUnderIsToldToItsNextStep4azr', "What you write under {} is told to its next {step}.", '<a href="/' + esc(j.tag) + '">' + Hx('SayThePlan1v0n', "the plan") + '</a>')) + '</p>' : '') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-jobdo]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const box = b.closest('[data-job]'), what = b.dataset.jobdo, m = box.querySelector('[data-joblimit]');
    if (what === 'leave' && !(await sure(Tx('SayLeaveItAsItIs9w68', "Leave it as it is?"), Tx('SayLeaveIt', "Leave it"), Tx('SayNothingMoreOfItIsDoneWhatStandsThereStaysAnd7afn', "Nothing more of it is done. What stands there stays, and you can start it again later."), true))) return;
    b.disabled = true; const r = await post('/api/ai/job', { intent: box.dataset.job, do: what, ...(m ? { limit: m.value } : {}) }).catch(() => null); b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    render();
  });
