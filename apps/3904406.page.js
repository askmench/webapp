  /* Loops (apps/3904406.js), the intents that run again and again. Apps lists them among the other intents there, each with when it runs next and how its last run stands (apps/6287.page.js).
     A loop's own page says the rest, under what the intent says: when it runs, what can be done with it, who it asks, its notebook, and the log of its runs. Its writer is shown it, and whoever
     manages the loops of others. A new loop is an intent like any other, begun here with its @Loops line in place. */
  // The views of a loop: every run leaves one. A blank one found nothing to add or change; one with words says what was
  // added or changed, or why the run was not done. They are filtered by which of those they are.
  let loopsNow = { app: null, open: {}, asked: 0, tag: '', html: '' };
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Tx('SayM26r3', "{}m", Math.max(1, Math.round(s / 60))) : s < 86400 ? Tx('SayH7zlk', "{}h", Math.round(s / 3600)) : Tx('SayD9grl', "{}d", Math.round(s / 86400)); };
  // its notebook (apps/7694826.js): on or off, and what each AI app wrote down on the last run, theirs to rewrite
  document.addEventListener('click', async e => {
    const sw = e.target.closest('[data-loopbookon]'), open = e.target.closest('[data-loopbook]'), of = t => (loopsNow.loops || []).find(l => l.hashtag === t); if (!sw && !open) return;
    e.preventDefault();
    if (open) { const l = of(open.dataset.loopbook), b = l && l.notebook.books[Number(open.dataset.i)]; return b ? agBook({ name: (l.title || '#' + l.hashtag) + ', ' + b.app.name, text: b.text, form: 'data-loopnsave="' + esc(l.hashtag) + '" data-app="' + esc(b.app.handle) + '"',
      hint: Hx('SayWhatItReportedWhatItLearnedWhatIsPendingYour7lot', "What it reported, what it learned, what is pending. Your words stand until its next run, which starts from them. Emptied, it starts again from nothing.") }) : undefined; }
    const l = of(sw.dataset.loopbookon), on = !!(l && l.notebook.on); if (!l || sw.disabled) return;
    if (on && l.notebook.books.length && !(await sure(Tx('SayTurnTheNotebookOffWhatItWroteDownIsLetGoOf0ybn', "Turn the {notebook} off? What it wrote down is let go of."), Tx('SayTurnItOff', "Turn it off")))) return;
    sw.disabled = true; const r = await post('/api/loops/notebook', { hashtag: l.hashtag, on: !on }).catch(() => null);
    if (!r || !r.ok) { sw.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayItKeepsNoNotebookNow', "It keeps no {notebook} now") : Tx('SayItKeepsANotebookFromItsNextRun', "It keeps {a notebook} from its next run")); loopFill();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-loopnsave]') ? e.target : null; if (!f) return;
    e.preventDefault(); const btn = f.querySelector('button.btn:not(.line)'), msg = f.querySelector('[data-msg]'); if (btn.disabled) return; btn.disabled = true; msg.textContent = '';
    const r = await post('/api/loops/notebook', { hashtag: f.dataset.loopnsave, app: f.dataset.app, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    const d = f.closest('dialog'); if (d && d.open) d.close(); toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); loopFill();
  });
  // How often a loop runs, said shortly and in the reader's own clock: "Daily 5:00 pm", "Hourly :34", "Mondays 5:01 pm",
  // "Every 15 min". The ledger keeps the schedule in UTC; the day and the hour here are moved to where the reader is, so a
  // loop of Monday 00:01 UTC reads "Sundays 5:01 pm" in Vancouver. Any other schedule is its five fields.
  const loopOften = l => {
    if (l.every !== undefined) return l.every > 0 ? bgOften(l.every) : Tx('SayAtAStart', "At a start");      // one Mench keeps for itself: so many seconds, or once at each start of a server
    const o = l.often; if (!o) return l.cron;
    const two = v => String(v).padStart(2, '0'), at = new Date(); at.setUTCHours(o.hour || 0, o.minute || 0, 0, 0);
    const clock = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).replace(/\s?([ap])\.?\s?m\.?$/i, (m, a) => ' ' + a.toLowerCase() + 'm');
    const shift = at.getDay() - at.getUTCDay(), moved = shift > 1 ? -1 : shift < -1 ? 1 : shift;      // the reader's day against UTC's, at that hour: a day before, the same, or a day after
    const DAYS = [0, 1, 2, 3, 4, 5, 6].map(d => menuSay('DaysOfTheWeek', d)), SHORT = [0, 1, 2, 3, 4, 5, 6].map(d => menuSay('DaysInShort', d));
    if (o.kind === 'minute') return Tx('SayEveryMinute', "Every minute");
    if (o.kind === 'minutes') return Tx('SayEveryMin6vab', "Every {} min", o.every);
    if (o.kind === 'hourly') return Tx('SayHourly88ob', "Hourly :{}", two(o.minute));
    if (o.kind === 'hours') return Tx('SayEveryH0iuf', "Every {}h :{}", o.every, two(o.minute));
    if (o.kind === 'daily') return Tx('SayDaily45g7', "Daily {}", clock);
    if (o.kind === 'weekly') { const days = o.days.map(d => (d + moved + 7) % 7); if (days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))) return Tx('SayWeekdays0gdv', "Weekdays {}", clock); return days.length === 7 ? Tx('SayDaily45g7', "Daily {}", clock) : (days.length === 1 ? DAYS[days[0]] : days.map(d => SHORT[d]).join(', ')) + ' ' + clock; }
    if (o.kind === 'monthly') return moved ? l.cron : Tx('SayMonthlyDay279v', "Monthly, day {} {}", o.day, clock);
    return l.cron;
  };
  const loopWhen = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  // how a run stands, by the name of the entity its view names (@LoopViewKinds); what was found is said by its own words
  const loopStands = v => v.state === 'open' ? menuSay('LoopViewKinds', 'open') : v.cut ? menuSay('LoopViewKinds', 'cut') : v.state === 'trouble' ? menuSay('LoopViewKinds', 'trouble') : '';
  const loopSays = v => v.state === 'none' ? (v.said ? esc(v.said) : Hx('SayNothingToAddOrChange', "Nothing to add or change")) : loopStands(v) ? '<b class="lvlab">' + esc(loopStands(v)) + '</b> ' + esc(v.said) : esc(v.said);
  const loopView = v => '<li class="lv ' + esc(v.state) + '" data-lv="' + esc(v.id) + '"><span class="lvdot" title="' + esc(loopStands(v) || menuSay('LoopViewKinds', v.state) || menuSay('LoopViewKinds', '')) + '"></span>'
    + '<time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.itself ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunBecauseThisHappened', "Run because this happened")) + '">' + coverIcon(v.by.cover, 'bolt') + '<span>' + esc(v.by.name) + '</span></a>'
      : v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
      : '<span class="lvby" title="' + esc(Tx('SayRunWhenItsTimeCame', "Run when its time came")) + '">' + pic('Loops', 'redo') + '<span>' + esc(loopsNow.app ? loopsNow.app.name : W('Loops')) + '</span></span>')
    + '<span class="lvsaid">' + loopSays(v) + '</span></li>';
  const loopViewsHTML = (l, only, list, more, count) => {
    const num = { '': count.all, said: count.all - count.none, found: count.found, trouble: count.trouble, none: count.none };
    return '<h3 class="lvh">' + pic('Loops', 'redo') + '<span>' + (l.ours ? Hx('SayKeptOnTheLedger', "Kept on the {ledger}") : Hx('SayRuns', "Runs")) + '</span><b>' + n(count.all) + '</b>'
        + (l.ours ? '<small class="dim">' + (l.every > 0 ? Hx('SayAFailureTheTurnThatWorksAgainARunByHand7xwx', "A failure, the turn that works again, a run by hand") : Hx('SayEachStartOfAServer', "Each start of a server")) + '</small>' : count.lastFound ? '<small class="dim">' + Hx('SayLastAddedOrChangedSomething2ian', "Last added or changed something {}", esc(loopWhen(count.lastFound))) + '</small>' : '') + '</h3>'
      + (count.all ? '<p class="lvf" role="group" aria-label="' + esc(W('LoopViewKinds')) + '">' + menuPairs('LoopViewKinds').filter(([k]) => k in num).map(([k, name]) => '<button type="button" data-lvonly="' + k + '" aria-pressed="' + (k === only) + '"' + (k && !num[k] ? ' disabled' : '') + '>' + name + '<i>' + n(num[k]) + '</i></button>').join('') + '</p>' : '')
      + (list.length ? '<ul class="lvl">' + list.map(loopView).join('') + '</ul>' + (more ? '<p class="lvmore"><button type="button" class="btn small line" data-lvmore>' + Hx('SayShowEarlierRuns', "Show earlier runs") + '</button></p>' : '')
        : '<p class="dim lnone">' + (count.all ? Hx('SayNoRunOfThisKindYet4j23', "No run of this kind yet.") : l.ours ? Hx('SayNothingKeptYet8zlf', "Nothing kept yet.") : Hx('SayItHasNotRunYet6z5h', "It has not run yet.")) + '</p>');
  };
  // one loop's views, asked again: another kind of them, or earlier ones added below those shown
  async function loopViewsLoad(card, only, add) {
    const tag = card.dataset.loop, box = card.querySelector('[data-lviews]'), last = add ? [...box.querySelectorAll('[data-lv]')].pop() : null, asked = String(++loopsNow.asked);
    card.dataset.lvasked = asked;                              // the answer to an earlier press is dropped when a later one was made meanwhile
    // A history opens on the views that said something: the runs that added, changed, sent or could not. The blank ones,
    // when nothing happened, are one press away (All, Nothing new). A loop whose views are all blank, or all say something,
    // opens on all of them. `auto`: that choice, made once the counts are known.
    const auto = only === 'auto'; if (auto) only = 'said';
    if (!add) for (const b of box.querySelectorAll('[data-lvonly]')) b.setAttribute('aria-pressed', String(b.dataset.lvonly === only));
    const r = await get('/api/loops/views?loop=' + encodeURIComponent(tag) + (only ? '&only=' + only : '') + (last ? '&before=' + last.dataset.lv : '')).catch(() => null);
    if (card.dataset.lvasked !== asked) return;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (auto && !(r.count.none > 0 && r.count.all > r.count.none)) return loopViewsLoad(card, '');
    loopsNow.open[tag] = only;
    if (!add) { box.innerHTML = loopViewsHTML((loopsNow.loops || []).find(l => l.hashtag === tag) || {}, only, r.views, r.more, r.count); return; }
    const ul = box.querySelector('.lvl'), btn = box.querySelector('.lvmore');
    if (ul) ul.insertAdjacentHTML('beforeend', r.views.map(loopView).join(''));
    if (btn && !r.more) btn.remove();
  }
  document.addEventListener('click', async e => {
    const kind = e.target.closest('[data-lvonly]'), more = e.target.closest('[data-lvmore]'), stop = e.target.closest('[data-looppause]'), go = e.target.closest('[data-loopgo]');
    if (!kind && !more && !stop && !go) return;
    e.preventDefault();
    const card = e.target.closest('[data-loop]'); if (!card) return;
    if (kind) return loopViewsLoad(card, kind.dataset.lvonly, false);
    if (more) { more.disabled = true; await loopViewsLoad(card, loopsNow.open[card.dataset.loop] || '', true); more.disabled = false; return; }
    const tag = (stop || go).dataset.looppause || (stop || go).dataset.loopgo;
    // pausing stops something that runs, so it is asked once more; setting it going again is not
    if (stop && !(await sure(Tx('SayPause982m', "Pause #{}?", tag), Tx('SayPauseIt', "Pause it"), Tx('SayItWillNotRunWhenItsTimeComesUntilYouResumeIt8yjt', "It will not run when its time comes until you resume it. Running it by hand still works, and its runs stay listed.")))) return;
    (stop || go).disabled = true;
    const r = await post('/api/loops/pause', { hashtag: tag, pause: !!stop }).catch(() => null);
    if (!r || !r.ok) { (stop || go).disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(stop ? Tx('SayPaused', "Paused") : Tx('SayItRunsOnItsTimesAgain', "It runs on its times again")); loopFill(); bgTick();
  });
  document.addEventListener('click', async e => {
    const fresh = e.target.closest('[data-loopnew]'), run = e.target.closest('[data-looprun]');
    if (fresh) {                                             // a new loop: a new intent with its line in place, the caret above it
      e.preventDefault();
      draft = BLANK(); await composer();
      const ta = $('ta'); if (!ta) return;
      ta.value = '\n@' + (H('Loops') || 'Loops') + ' 0 9 * * *\n'; ta.setSelectionRange(0, 0);      // the first line is theirs to write: what the loop is for
      ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return;
    }
    if (!run) return;
    e.preventDefault(); run.disabled = true;
    const r = await post('/api/loops/run', { hashtag: run.dataset.looprun }).catch(() => null);
    run.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(r.state === 'none' ? Tx('SayItRanAndFoundNothingToAddOrChange', "It ran and found nothing to add or change") : r.state === 'trouble' ? Tx('SayNotDone8sxc', "Not done: {}", r.said) : r.state === 'open' ? Tx('SayUnderWay0cu0', "Under way: {}", r.said) : r.said || Tx('SayItRan', "It ran")); loopFill(); bgTick();
  });
  // what the tab of the loops says where there is none
  const loopNone = () => '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(H('Loops') || 'Loops') + ' 0 9 * * *</code>') + '</div>';
  // Where it stands on the page of an intent that references @Loops: as it was drawn last while it is read again
  const loopOf = p => !!ME && (p.known || []).some(k => low(k.split(' ')[0]) === '@' + low(H('Loops')));
  const loopAt = p => { if (!loopOf(p)) return ''; const had = loopsNow.tag === p.hashtag ? loopsNow.html : ''; return '<section class="loop lpat" id="loopat" data-loop="' + esc(p.hashtag) + '"' + (had ? '' : ' hidden') + '>' + had + '</section>'; };
  async function loopFill() {
    const box = $('loopat'); if (!box) return;
    const tag = box.dataset.loop, r = await get('/api/loops?of=' + encodeURIComponent(tag)).catch(() => null), l = r && (r.loops || [])[0], other = r && (r.others || [])[0]; if (!box.isConnected || !r) return;
    if (l) { loopsNow = { app: r.app || null, open: {}, asked: loopsNow.asked, loops: [l], tag, html: '' }; box.innerHTML = loopsNow.html = loopPanel(l); if (l.views[0]) loopViewsLoad(box, 'auto'); }      // (its history opens on the runs that said something)
    else if (other && other.why === 'model') box.innerHTML = '<p class="dim">' + Hx('SayWrittenByAnAIModelSoItNeverRuns0umf', "Written by {an AI model}, so it never runs") + '</p>';
    box.hidden = !box.innerHTML;
  }
  function loopPanel(l) {
    const tag = esc(l.hashtag), views = '<section class="lviews" data-lviews>' + loopViewsHTML(l, '', l.views, l.more, l.count) + '</section>'; if (l.ours) return bgStands(l) + views;
    const when = '<p class="lwhen">' + pic('Loops', 'arrows-rotate') + (l.ok ? '<b title="' + esc(l.cron) + '">' + esc(loopOften(l)) + '</b>' + (l.starts || []).map(e => '<a class="lstart" href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '">' + coverIcon(e.cover, 'bolt') + '<span>' + esc(e.name) + '</span></a>').join('')
          + (l.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItDoesNotRunUntilItIsResumed65uz', "Paused {} by {}: it does not run until it is resumed", esc(loopWhen(l.paused.at)), '<a href="/@' + esc(l.paused.by) + '">@' + esc(l.paused.by) + '</a>') + '</span></span>'
            : l.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(loopWhen(l.next))) + ' (' + Hx('SayIn2tg4', "in {}", esc(loopUntil(l.next))) + ')</span>' : '<span class="dim">' + Hx('SayItHasNoNextTime', "It has no next time") + '</span>')
        : '<code>' + esc(l.cron) + '</code><span class="bad">' + Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run") + '</span>') + '</p>';
    const does = !l.ok ? '' : '<p class="lbtns"><button type="button" class="btn small" data-looprun="' + tag + '">' + pic('RunLoopNow', 'play') + '<span>' + esc(W('RunLoopNow')) + '</span></button>' + (l.paused ? '<button type="button" class="btn small line" data-loopgo="' + tag + '">' + pic('ResumeLoop', 'play') + '<span>' + esc(W('ResumeLoop')) + '</span></button>' : '<button type="button" class="btn small line" data-looppause="' + tag + '">' + pic('PauseLoop', 'pause') + '<span>' + esc(W('PauseLoop')) + '</span></button>') + '</p>';
    const asks = '<p class="lasks">' + (l.asks.length ? l.asks.map(a => '<a class="lask" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></a>').join('') : '<span class="dim">' + Hx('SayItReferencesNoAIModelSoARunAsksNobody5qki', "It references no {AI model}, so a run asks nobody.") + '</span>') + '</p>';
    const book = !l.notebook || !l.asks.length ? '' : '<p class="lbook"><button type="button" class="lmesw" role="switch" aria-checked="' + !!l.notebook.on + '" data-loopbookon="' + tag + '" aria-label="' + Hx('SayKeepsANotebookBetweenItsRuns7qey', "{} keeps {a notebook} between its runs", esc(l.title || '#' + l.hashtag)) + '"><i></i></button><span>' + icon('book') + ' ' + (l.notebook.on ? Hx('SayItKeepsANotebookEachRunGoesOnFromTheLastOne65uj', "It keeps {a notebook}: each run goes on from the last one.") : Hx('SayNoNotebookEachRunStartsAfreshWithOneItIsTold5ekg', "No {notebook}: each run starts afresh. With one, it is told what it wrote down on the last run, for a few more tokens.")) + '</span>'
      + l.notebook.books.map((b, i) => '<button type="button" class="btn small line" data-loopbook="' + tag + '" data-i="' + i + '">' + esc(b.app.name) + (b.mine ? ' <small class="dim">' + Hx('SayYourWords3c38', "your words") + '</small>' : '') + '</button>').join('') + '</p>';
    return when + does + asks + book + views;
  }
