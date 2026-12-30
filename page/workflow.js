  // https://mench.com/@5706747 AI Workflow
  /* A workflow (apps/5706747.js on the server): its steps and what each of them does, and a run of it as it stands: what came of every step, what is about to go and waits for its member's
     yes, and why it stopped. A run is shown at the intent that set it off, on the workflow's own page and in At Work. */
  const flowDoes = { task: ['MakeATask', 'square-check'], message: ['SendAMessage', 'comment'], value: ['ChangeAValue', 'pen'], yes: ['WaitForAYes', 'hand'] };
  const flowKind = s => { const all = [flowDoes[s.does], s.waits && s.does !== 'yes' && flowDoes.yes].filter(Boolean); return !all.length ? '' : '<span class="fldo">' + all.map(([h, or]) => pic(h, or) + ' ' + esc(W(h))).join(' · ') + '</span>'; };
  const flowStep = s => '<li' + (s.over ? ' class="did"' : s.now ? ' class="on"' : '') + '><a href="/' + esc(s.hashtag) + '">' + esc(s.title) + '</a> ' + flowKind(s) + (s.made ? ' <a class="dim" href="/' + esc(s.made) + '">' + Hx('SayWhatCameOfIt9f5c', "what came of it") + '</a>' : s.changed ? ' <span class="fldo">· ' + esc(s.changed) + '</span>' : '') + (s.strange ? ' <span class="jobl">' + Hx('SaySomebodyElseWroteItSoItWaitsForYourYes61m2', "Somebody else wrote it, so it waits for your yes") + '</span>' : '') + '</li>';
  function flowRunBar(r, { steps = true, home = false } = {}) {      // home: on the workflow's own page, where it says too which intent set it off
    const name = '<b>' + esc(r.flow.title || '#' + r.flow.hashtag) + '</b>', all = r.steps.length, i = r.steps.findIndex(s => !s.over), at = i < 0 ? all : i + 1, a = r.asks || {}, live = r.state === 'now' || r.state === 'waits';
    const says = r.ending ? Hx('SayEndsAfterTheStepItIsOn0nla', "{} ends after the {step} it is on.", name) : r.rests ? Hx('SayGoesOnOnceTheTaskOfStepIsFinished6jlr', "{} goes on once the {task} of {step} {} is finished.", name, at) : r.state === 'now' ? Hx('SayIsOnStepOf7zo5', "{} is on {step} {} of {}.", name, at, all)
      : r.needs ? Hx('SayWaitsForYourYesAtStepOf4x39', "{} waits for your yes at {step} {} of {}.", name, at, all) : r.state === 'waits' ? Hx('SayWaits9y1c', "{} waits: {}.", name, esc(r.why)) : r.state === 'done' ? Hx('SayIsDone5ktq', "{} is done.", name) : Hx('SayEnded9pez', "{} ended: {}.", name, esc(r.why));
    // what is about to go, as it would go: whoever says yes to a message may change its words first
    const about = !r.needs ? '' : a.error ? '<p class="jobl">' + esc(a.error) + '</p>'
      : a.to ? '<p><span>' + Hx('SayTo003r', "To {}:", '<b>' + a.to.map(u => esc(u.name)).join(', ') + '</b>') + '</span></p><textarea class="field flw" data-flowwords rows="4" aria-label="' + Hx('SayWhatItSays', "What it says") + '">' + esc(a.words) + '</textarea>'
      : a.changes ? '<ul class="flch">' + a.changes.map(c => '<li>' + Hx('SayOfBecomes29j6', "{} of {}: {} becomes {}", esc(c.label), '<b>' + esc(c.name) + '</b>', '<s>' + esc(c.was || Tx('SayNothing4bon', "nothing")) + '</s>', '<b>' + esc(c.to || Tx('SayNothing4bon', "nothing")) + '</b>') + '</li>').join('') + '</ul>' + (a.pms ? '<p class="dim">' + Hx('SayItIsSentToYourPMSAtOnce2ooc', "It is sent to your {PMS} at once.") + '</p>' : '')
      : a.text || a.words ? '<div class="flsay">' + esc(a.text || a.words) + '</div>' : '';
    const yes = { message: () => Hx('SaySendIt', "Send it"), value: () => Hx('SayChangeIt', "Change it"), task: () => Hx('SayMakeIt', "Make it") }[r.needs], btn = (what, text, line) => '<button type="button" class="btn small' + (line ? ' line' : '') + '" data-flowdo="' + what + '">' + text + '</button>';
    return '<div class="job flow" data-flow="' + Number(r.run) + '"><p class="jobh">' + (r.state === 'now' && !r.rests ? '<span class="pagespin" aria-hidden="true"></span>' : pic('AIWorkflow', 'list-check')) + '<span>' + says + (home && r.of ? ' <a class="dim" href="/' + esc(r.of.hashtag) + '">' + esc(r.of.title || '#' + r.of.hashtag) + '</a>' : '') + (live ? '' : ' <span class="dim">' + ago(r.at) + '</span>') + '</span></p>'
      + (steps ? '<ol>' + r.steps.map(flowStep).join('') + '</ol>' : '') + about
      + (live && !r.ending ? '<p class="jobb">' + (r.state === 'now' && !r.rests ? '' : btn('yes', r.rests ? Hx('SayGoOnWithoutIt', "Go on without it") : r.needs ? (yes ? yes() : Hx('SayYesGoOn72jc', "Yes, go on")) : Hx('SayTryAgain', "Try again"))) + btn('end', Hx('SayEndIt', "End it"), true) + '</p>' : '') + '</div>';
  }
  // under a workflow, on its own page: to anybody how many steps it has; to its writer what each does, the way to run it, and its latest runs
  function flowBar(p) {
    const f = p.flow; if (!f) return '';
    const runs = f.runs || [], live = runs.filter(r => r.state === 'now' || r.state === 'waits'), rest = runs.filter(r => !live.includes(r)), on = runs.some(r => r.state === 'now' && !r.rests); if (on) ready = (was => () => { if (was) was(); aiFollow(p.id); })(ready);
    const head = pic('AIWorkflow', 'list-check') + '<span>' + esc(W('AIWorkflow')) + ': ' + (f.steps === 1 ? Hx('Say1Step0div', "1 {step}") : Hx('SaySteps4j5b', "{} {steps}", n(f.steps))) + '</span>'; if (!f.mine) return '<div class="trn pkb">' + head + '</div>';
    return '<div class="flowb"' + (on ? ' data-aiof="' + p.id + '"' : '') + '>' + (live.some(r => !r.of) ? '' : '<div class="job flow"><p class="jobh">' + head + '</p>' + (live.length ? '' : '<ol>' + f.does.map(flowStep).join('') + '</ol>')      // one at the workflow itself says its steps, and is ended before the next is run
      + '<p class="jobb"><button type="button" class="btn small" data-flowrun="' + esc(p.hashtag) + '">' + Hx('SayRunIt', "Run it") + '</button> <span class="dim">' + Hx('SayOrReplyToItAndItRunsOnYourReply8ams', "Or reply to it, and it runs on your {reply}.") + '</span></p></div>') + live.map(r => flowRunBar(r, { home: true })).join('') + rest.map(r => flowRunBar(r, { steps: r === rest[0], home: true })).join('') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-flowdo], [data-flowrun]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const box = b.closest('[data-flow]'), words = box && box.querySelector('[data-flowwords]'), body = b.dataset.flowrun ? { do: 'run', intent: b.dataset.flowrun } : { do: b.dataset.flowdo, run: Number(box.dataset.flow), ...(words && b.dataset.flowdo === 'yes' ? { words: words.value } : {}) };
    b.disabled = true; const r = await post('/api/ai/flow', body).catch(() => null); b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    render();
  });
