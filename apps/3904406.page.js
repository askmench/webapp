  /* Loops: the intents that run again and again. A member's own loops (every loop, for an administrator), each with when
     it runs, when next, who it asks, and the log of its last runs. A new loop is an intent like any other, begun here
     with its @Loops line in place. */
  // The views of a loop: every run leaves one. A blank one found nothing to add or change; one with words says what was
  // added or changed, or why the run was not done. They are filtered by which of those they are.
  let loopsNow = { app: null, open: {}, asked: 0 };
  const loopWide = new Set();                                  // the loops whose line stands open, by hashtag, while the page is open
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Tx('SayM26r3', "{}m", Math.max(1, Math.round(s / 60))) : s < 86400 ? Tx('SayH7zlk', "{}h", Math.round(s / 3600)) : Tx('SayD9grl', "{}d", Math.round(s / 86400)); };
  // a loop's line opens on what stands under it, or closes; the page is not drawn again
  function loopOpenUp(card, open) {
    const key = card.dataset.loop.toLowerCase(); if (open) loopWide.add(key); else loopWide.delete(key);
    card.classList.toggle('open', open);
    const d = card.querySelector('.lpd'), t = card.querySelector('[data-loopwide]'); if (d) d.hidden = !open; if (t) t.setAttribute('aria-expanded', String(open));
    if (open && loopsNow.open[card.dataset.loop] === undefined && card.querySelector('[data-lviews]')) loopViewsLoad(card, 'auto');      // its history opens on the views that said something
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-loopwide]'), row = !t && !e.target.closest('a, button') && e.target.closest('.lpl');
    const card = (t || row) && (t || row).closest('[data-loop]'); if (!card) return;
    e.preventDefault(); loopOpenUp(card, !card.classList.contains('open'));
  });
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
    toast(on ? Tx('SayItKeepsNoNotebookNow', "It keeps no {notebook} now") : Tx('SayItKeepsANotebookFromItsNextRun', "It keeps {a notebook} from its next run")); if (route()[0] === 'loops') render();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-loopnsave]') ? e.target : null; if (!f) return;
    e.preventDefault(); const btn = f.querySelector('button.btn:not(.line)'), msg = f.querySelector('[data-msg]'); if (btn.disabled) return; btn.disabled = true; msg.textContent = '';
    const r = await post('/api/loops/notebook', { hashtag: f.dataset.loopnsave, app: f.dataset.app, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    const d = f.closest('dialog'); if (d && d.open) d.close(); toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); if (route()[0] === 'loops') render();
  });
  // a loop is edited as any intent of its writer's: in the composer, and the list is drawn again when it is saved
  document.addEventListener('click', e => { const b = e.target.closest('[data-loopedit]'); if (!b) return; e.preventDefault(); if (!b.closest('.lpm')) loopWide.add(b.dataset.loopedit.toLowerCase()); composer({ edit: b.dataset.loopedit }); });
  // How often a loop runs, said shortly and in the reader's own clock: "Daily 5:00 pm", "Hourly :34", "Mondays 5:01 pm",
  // "Every 15 min". The ledger keeps the schedule in UTC; the day and the hour here are moved to where the reader is, so a
  // loop of Monday 00:01 UTC reads "Sundays 5:01 pm" in Vancouver. Any other schedule is its five fields.
  const loopOften = l => {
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
  // the filters of a loop's views: the entities under @LoopViewKinds, in their followers' order, by their own names
  const LOOP_KIND_LIST = [['', () => W('LoopViewsAll') || Tx('SayAll', "All"), 'LoopViewsAll'], ['said', () => W('LoopViewsSaid') || Tx('SaySaidSomething', "Said something"), 'LoopViewsSaid'], ['found', () => W('LoopViewsFound') || Tx('SayAddedOrChanged', "Added or changed"), 'LoopViewsFound'], ['trouble', () => W('LoopViewsTrouble') || Tx('SayNotDone', "Not done"), 'LoopViewsTrouble'], ['none', () => W('LoopViewsNone') || Tx('SayNothingNew', "Nothing new"), 'LoopViewsNone']];
  const LOOP_KINDS = { find: f => LOOP_KIND_LIST.find(f), map: f => inOrder('LoopViewKinds', LOOP_KIND_LIST, x => x[2]).map(f) };
  // how a run stands, by the name of the entity its view names (apps/3904406.js); what was found is said by its own words
  const loopStands = v => v.state === 'open' ? W('LoopViewsUnderWay') : v.cut ? W('LoopViewsCutOff') : v.state === 'trouble' ? W('LoopViewsTrouble') : '';
  const loopSays = v => v.state === 'none' ? (v.said ? esc(v.said) : Hx('SayNothingToAddOrChange', "Nothing to add or change")) : loopStands(v) ? '<b class="lvlab">' + esc(loopStands(v)) + '</b> ' + esc(v.said) : esc(v.said);
  const loopView = v => '<li class="lv ' + esc(v.state) + '" data-lv="' + esc(v.id) + '"><span class="lvdot" title="' + esc(loopStands(v) || (LOOP_KINDS.find(k => k[0] === v.state) || LOOP_KIND_LIST[0])[1]()) + '"></span>'
    + '<time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.itself ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunBecauseThisHappened', "Run because this happened")) + '">' + coverIcon(v.by.cover, 'bolt') + '<span>' + esc(v.by.name) + '</span></a>'
      : v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
      : '<span class="lvby" title="' + esc(Tx('SayRunWhenItsTimeCame', "Run when its time came")) + '">' + pic('Loops', 'redo') + '<span>' + esc(loopsNow.app ? loopsNow.app.name : W('Loops')) + '</span></span>')
    + '<span class="lvsaid">' + loopSays(v) + '</span></li>';
  const loopViewsHTML = (l, only, list, more, count) => {
    const num = { '': count.all, said: count.all - count.none, found: count.found, trouble: count.trouble, none: count.none };
    return '<h3 class="lvh">' + pic('Loops', 'redo') + '<span>' + Hx('SayViews', "Views") + '</span><b>' + n(count.all) + '</b>'
        + (count.lastFound ? '<small class="dim">' + Hx('SayLastAddedOrChangedSomething2ian', "Last added or changed something {}", esc(loopWhen(count.lastFound))) + '</small>' : '') + '</h3>'
      + (count.all ? '<p class="lvf" role="group" aria-label="' + esc(W('LoopViewKinds') || Tx('SayWhichViewsToShow', "Which views to show")) + '">' + LOOP_KINDS.map(k => '<button type="button" data-lvonly="' + k[0] + '" aria-pressed="' + (k[0] === only) + '"' + (k[0] && !num[k[0]] ? ' disabled' : '') + '>' + esc(k[1]()) + '<i>' + n(num[k[0]]) + '</i></button>').join('') + '</p>' : '')
      + (list.length ? '<ul class="lvl">' + list.map(loopView).join('') + '</ul>' + (more ? '<p class="lvmore"><button type="button" class="btn small line" data-lvmore>' + Hx('SayShowEarlierViews', "Show earlier views") + '</button></p>' : '')
        : '<p class="dim lnone">' + (count.all ? Hx('SayNoViewOfThisKindYet8i1x', "No view of this kind yet.") : Hx('SayItHasNotRunYet6z5h', "It has not run yet.")) + '</p>');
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
    if (!add) { box.innerHTML = loopViewsHTML({ hashtag: tag }, only, r.views, r.more, r.count); return; }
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
    if (stop && !(await sure(Tx('SayPause982m', "Pause #{}?", tag), Tx('SayPauseIt', "Pause it"), Tx('SayItWillNotRunWhenItsTimeComesUntilYouResumeIt9xg7', "It will not run when its time comes until you resume it. Running it by hand still works, and its views stay.")))) return;
    (stop || go).disabled = true;
    const r = await post('/api/loops/pause', { hashtag: tag, pause: !!stop }).catch(() => null);
    if (!r || !r.ok) { (stop || go).disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(stop ? Tx('SayPaused', "Paused") : Tx('SayItRunsOnItsTimesAgain', "It runs on its times again")); if (route()[0] === 'loops') render();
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
    toast(r.state === 'none' ? Tx('SayItRanAndFoundNothingToAddOrChange', "It ran and found nothing to add or change") : r.state === 'trouble' ? Tx('SayNotDone8sxc', "Not done: {}", r.said) : r.state === 'open' ? Tx('SayUnderWay0cu0', "Under way: {}", r.said) : r.said || Tx('SayItRan', "It ran")); if (route()[0] === 'loops') render();
  });
  views.loops = async () => {
    document.title = W('Loops') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/loops'), h = H('Loops') || 'Loops';
    loopsNow = { app: r.app, open: {}, asked: loopsNow.asked, loops: r.loops };
    const asked = new URLSearchParams(location.search).get('loop'); if (asked) loopWide.add(asked.replace(/^#/, '').toLowerCase());      // /loops?loop=… opens that one
    const paused = r.loops.filter(l => l.paused).length;
    // One line a loop, as Live Connections are: what its last run came to, its name and when it runs, when it runs next and when
    // it last ran. Its line opens on its views, what it asks, and what can be done with it.
    const one = l => {
      const key = l.hashtag.toLowerCase(), open = loopWide.has(key), last = l.views[0], st = last ? last.state : 'never', tag = esc(l.hashtag);
      const lastSaid = !last ? Tx('SayItHasNotRunYet', "It has not run yet") : Tx('SayLastRun63t5', "Last run {}", agoWords(last.at)) + ' · ' + new Date(last.at).toLocaleString() + ': ' + (st === 'none' && !last.said ? Tx('SayNothingToAddOrChange3v3k', "nothing to add or change") : st === 'trouble' ? Tx('SayNotDone8zc0', "not done: {}", last.said) : st === 'open' ? Tx('SayUnderWay6dc1', "under way: {}", last.said) : last.said);
      const dotSaid = st === 'found' ? Tx('SayItsLastRunAddedOrChangedSomething', "Its last run added or changed something") : st === 'trouble' ? Tx('SayItsLastRunWasNotDone', "Its last run was not done") : st === 'open' ? Tx('SayItsLastRunIsUnderWay', "Its last run is under way") : st === 'none' ? Tx('SayItsLastRunFoundNothingToAddOrChange', "Its last run found nothing to add or change") : Tx('SayItHasNotRunYet', "It has not run yet");
      const next = !l.ok ? '<span class="lpnext bad" title="' + esc(Tx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) + '">' + Hx('SayNotSet', "Not set") + '</span>'
        : l.paused ? '<span class="lpnext paused" title="' + esc(Tx('SayPausedBy6sxo', "Paused {} by @{}", loopWhen(l.paused.at), l.paused.by)) + '">' + icon('pause') + '<span>' + Hx('SayPaused', "Paused") + '</span></span>'
        : l.next ? '<span class="lpnext" tabindex="0" title="' + esc(Tx('SayNextRun5qa7', "Next run {}", loopWhen(l.next))) + '">' + Hx('SayIn2tg4', "in {}", esc(loopUntil(l.next))) + '</span>' : '<span class="lpnext dim">–</span>';
      // who is asked, and how often, each in a column of its own and said shortly
      const agents = l.asks || [], agentSaid = agents.map(a => a.name).join(', ');
      const agent = agents.length ? '<span class="lpag" title="' + esc(agentSaid) + '">' + coverIcon(agents[0].cover, 'robot') + '<span>' + esc(agents[0].name) + (agents.length > 1 ? ' +' + (agents.length - 1) : '') + '</span></span>' : '<span class="lpag dim" title="' + esc(Tx('SayItNamesNoAgentSoNobodyIsAsked734r', "It names no {agent}, so nobody is asked")) + '">–</span>';
      // Two lines: the whole title across the row; under it, in gray, the agent the loop references, when it last ran (an arrow
      // back) and when it runs next (an arrow on). How often it runs is in the opened loop.
      const lastAt = last ? ago(last.at) || Tx('SayNow3bn6', "now") : Tx('SayNotYet2nm1', "not yet");
      // its writer edits it, as any intent of theirs; an administrator may too. On the gray line too, after when it runs next:
      // Edit opens the intent in the writing window
      const edit = !l.limited && (l.mine || !!ME.admin);      // (a loop acts for its writer, so nobody else but an administrator changes it)
      const line = '<div class="lpl lp2"><span class="lpdot ' + st + '" role="img" title="' + esc(dotSaid) + '" aria-label="' + esc(dotSaid) + '"></span>'
          + '<a class="lpt" href="/' + tag + '">' + (l.limited ? icon('lock') + '<span>#' + tag + '</span>' : '<span>' + esc(l.title || '#' + l.hashtag) + '</span>') + '</a>'
          + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-loopwide="' + tag + '" aria-expanded="' + open + '" title="' + esc(Tx('SayDetails', "Details")) + '" aria-label="' + esc(Tx('SayDetails', "Details")) + '">' + icon('chevron-down') + '</button></span>'
          + '<span class="lpm">' + agent
            + '<span class="lpwhen" tabindex="0" title="' + esc(lastSaid) + '" aria-label="' + esc(lastSaid) + '">' + icon('arrow-left') + '<span>' + esc(lastAt) + '</span></span>'
            + next.replace('<span class="lpnext', '<span class="lpnext lpgo').replace(/^(<span[^>]*>)/, '$1' + icon('arrow-right'))
            + (edit ? '<button type="button" class="lpedit" data-loopedit="' + tag + '" title="' + esc(Tx('SayEditLoop', "Edit {loop}")) + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEdit', "Edit") + '</span></button>' : '')
            + (l.mine ? '' : '<span class="lps">@' + esc(l.author.handle) + '</span>') + '</span></div>';
      const details = '<div class="lpd"' + (open ? '' : ' hidden') + '>'
        + '<p class="lwhen"><code>' + esc(l.cron) + '</code>' + (l.ok ? (l.says ? '<span>' + esc(l.says) + '</span>' : '') + (l.ok ? '<span class="dim">' + esc(loopOften(l)) + '</span>' : '')
            + (l.starts || []).map(e => '<a class="lstart" href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '">' + coverIcon(e.cover, 'bolt') + '<span>' + esc(e.name) + '</span></a>').join('')
            + (l.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItDoesNotRunUntilItIsResumed65uz', "Paused {} by {}: it does not run until it is resumed", esc(loopWhen(l.paused.at)), '<a href="/@' + esc(l.paused.by) + '">@' + esc(l.paused.by) + '</a>') + '</span></span>'
              : l.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(loopWhen(l.next))) + '</span>' : '<span class="dim">' + Hx('SayItHasNoNextTime', "It has no next time") + '</span>')
          : '<span class="bad">' + Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run") + '</span>')
          + (l.mine ? '' : '<a class="lby" href="/@' + esc(l.author.handle) + '">' + Hx('SayBy0l3o', "by {}", '@' + esc(l.author.handle)) + '</a>') + '</p>'
        + '<p class="lasks">' + (l.asks.length ? l.asks.map(a => '<a class="lask" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></a>').join('') : '<span class="dim">' + Hx('SayItReferencesNoAIModelSoARunAsksNobody5qki', "It references no {AI model}, so a run asks nobody.") + '</span>') + '</p>'
        + (l.notebook && l.asks.length ? '<p class="lbook"><button type="button" class="lmesw" role="switch" aria-checked="' + !!l.notebook.on + '" data-loopbookon="' + tag + '" aria-label="' + Hx('SayKeepsANotebookBetweenItsRuns7qey', "{} keeps {a notebook} between its runs", esc(l.title || '#' + l.hashtag)) + '"><i></i></button><span>' + icon('book') + ' ' + (l.notebook.on ? Hx('SayItKeepsANotebookEachRunGoesOnFromTheLastOne65uj', "It keeps {a notebook}: each run goes on from the last one.") : Hx('SayNoNotebookEachRunStartsAfreshWithOneItIsTold5ekg', "No {notebook}: each run starts afresh. With one, it is told what it wrote down on the last run, for a few more tokens.")) + '</span>'
            + l.notebook.books.map((b, i) => '<button type="button" class="btn small line" data-loopbook="' + tag + '" data-i="' + i + '">' + esc(b.app.name) + (b.mine ? ' <small class="dim">' + Hx('SayYourWords3c38', "your words") + '</small>' : '') + '</button>').join('') + '</p>' : '')
        + '<section class="lviews" data-lviews>' + loopViewsHTML(l, '', l.views, l.more, l.count) + '</section>'
        + '<div class="lbtns">' + (edit ? '<button type="button" class="btn small" data-loopedit="' + tag + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEditLoop', "Edit {loop}") + '</span></button>' : '')
        + (l.ok ? '<button type="button" class="btn small line" data-looprun="' + tag + '">' + pic('RunLoopNow', 'play') + '<span>' + esc(W('RunLoopNow')) + '</span></button>' : '')
        + (l.ok ? l.paused ? '<button type="button" class="btn small line" data-loopgo="' + tag + '">' + pic('ResumeLoop', 'play') + '<span>' + esc(W('ResumeLoop')) + '</span></button>'
            : '<button type="button" class="btn small line" data-looppause="' + tag + '">' + pic('PauseLoop', 'pause') + '<span>' + esc(W('PauseLoop')) + '</span></button>' : '')
        + '<a class="btn small line" href="/' + tag + '">' + Hx('SayOpenItAndItsAnswers', "Open it and its answers") + '</a></div></div>';
      return '<article class="loop' + (open ? ' open' : '') + (l.ok ? '' : ' bad') + (l.paused ? ' paused' : '') + '" data-loop="' + tag + '">' + line + details + '</article>';
    };
    // an intent that references @Loops and is no loop: what it is, and why it does not run
    const other = l => { const tag = esc(l.hashtag);
      return '<article class="loop"><div class="lpl lp2"><span class="lpdot never"></span>'
        + '<a class="lpt" href="/' + tag + '">' + (l.limited ? icon('lock') + '<span>#' + tag + '</span>' : '<span>' + esc(l.title || '#' + l.hashtag) + '</span>') + '</a>'
        + '<span class="lpm"><span>' + (l.why === 'model' ? Hx('SayWrittenByAnAIModelSoItNeverRuns0umf', "Written by {an AI model}, so it never runs") : Hx('SayAnInstructionMenchFollowsNotALoop1d3d', "An instruction {Mench} follows, not {a loop}")) + '</span>'
          + (!l.limited && (l.mine || ME.admin) ? '<button type="button" class="lpedit" data-loopedit="' + tag + '" title="' + Hx('SayEdit', "Edit") + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEdit', "Edit") + '</span></button>' : '')
          + (l.mine ? '' : '<span class="lps">@' + esc(l.author.handle) + '</span>') + '</span></div></article>'; };
    const others = r.others || [];
    return appHead('Loops') + '<div class="loops"><p class="say">' + esc((word('Loops') || {}).about || '') + '</p>'
      + '<p class="say lhow">' + Hx('SayEveryRunLeavesAViewOnItsLoopWrittenByWhatSta4wdh', "Every run leaves a view on its {loop}, written by what started it: {} when its time came, what happened where that started it, or the {member} who ran it by hand. A blank view looked and found nothing to add or change. A view with words says what it added or changed.", '<b>' + esc(r.app ? r.app.name : W('Loops')) + '</b>') + '</p>'
      + '<p class="ltop"><button type="button" class="btn" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button></p>'
      + (r.loops.length ? '<div class="lph"><span class="lphn">' + pic('Loops', 'redo') + '<span>' + (r.loops.length === 1 ? Hx('Say1Loop61ru', "1 {loop}") : Hx('SayLoops0o5x', "{} {loops}", n(r.loops.length))) + '</span>' + (paused ? '<small class="dim">' + Hx('SayPaused3i1f', "{} paused", n(paused)) + '</small>' : '') + '</span>'
          + '</div>'
          + '<div class="lps0">' + r.loops.map(one).join('') + '</div>'
        : '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No {loops} yet") + '</b>' + Hx('SayStartOneAnIntentWithALineSuchAsAndTheAIModel0gvl', "Start one: {an intent} with a line such as {} and the {AI models} to ask.", '<code>@' + esc(h) + ' 0 9 * * *</code>') + '</div>')
      + (others.length ? '<div class="lph lpo"><span class="lphn"><span>' + Hx('SayAlsoReferenceWithNoTimesToRun4r8b', "Also reference {}, with no times to run", '<b>@' + esc(h) + '</b>') + '</span><small class="dim">' + n(others.length) + '</small></span></div><div class="lps0">' + others.map(other).join('') + '</div>' : '') + '</div>';
  };
