  // The views of a loop (Shervin, 11 December): every run leaves one. A blank one found nothing to add or change; one with
  // words says what was added or changed, or why the run was not done. They are filtered by which of those they are.
  let loopsNow = { app: null, open: {}, asked: 0 };
  const loopWide = new Set();                                  // the loops whose line stands open, by hashtag, while the page is open
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Math.max(1, Math.round(s / 60)) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };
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
  // a loop is edited as any post of its writer's: in the composer, and the list is drawn again when it is saved
  document.addEventListener('click', e => { const b = e.target.closest('[data-loopedit]'); if (!b) return; e.preventDefault(); if (!b.closest('.lpm')) loopWide.add(b.dataset.loopedit.toLowerCase()); composer({ edit: b.dataset.loopedit }); });
  // How often a loop runs, said shortly and in the reader's own clock: "Daily 5:00 pm", "Hourly :34", "Mondays 5:01 pm",
  // "Every 15 min". The ledger keeps the schedule in UTC; the day and the hour here are moved to where the reader is, so a
  // loop of Monday 00:01 UTC reads "Sundays 5:01 pm" in Vancouver. Any other schedule is its five fields.
  const loopOften = l => {
    const o = l.often; if (!o) return l.cron;
    const two = v => String(v).padStart(2, '0'), at = new Date(); at.setUTCHours(o.hour || 0, o.minute || 0, 0, 0);
    const clock = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).replace(/\s?([ap])\.?\s?m\.?$/i, (m, a) => ' ' + a.toLowerCase() + 'm');
    const shift = at.getDay() - at.getUTCDay(), moved = shift > 1 ? -1 : shift < -1 ? 1 : shift;      // the reader's day against UTC's, at that hour: a day before, the same, or a day after
    const DAYS = [Tx('SaySundays', "Sundays"), Tx('SayMondays', "Mondays"), Tx('SayTuesdays', "Tuesdays"), Tx('SayWednesdays', "Wednesdays"), Tx('SayThursdays', "Thursdays"), Tx('SayFridays', "Fridays"), Tx('SaySaturdays', "Saturdays")], SHORT = [Tx('SaySun', "Sun"), Tx('SayMon', "Mon"), Tx('SayTue', "Tue"), Tx('SayWed', "Wed"), Tx('SayThu', "Thu"), Tx('SayFri', "Fri"), Tx('SaySat', "Sat")];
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
  // the filters of a loop's views: the users under @LoopViewKinds, in their followers' order, by their own names (16 December 2026)
  const LOOP_KIND_LIST = [['', () => W('LoopViewsAll') || Tx('SayAll', "All"), 'LoopViewsAll'], ['said', () => W('LoopViewsSaid') || Tx('SaySaidSomething', "Said something"), 'LoopViewsSaid'], ['found', () => W('LoopViewsFound') || Tx('SayAddedOrChanged', "Added or changed"), 'LoopViewsFound'], ['trouble', () => W('LoopViewsTrouble') || Tx('SayNotDone', "Not done"), 'LoopViewsTrouble'], ['none', () => W('LoopViewsNone') || Tx('SayNothingNew', "Nothing new"), 'LoopViewsNone']];
  const LOOP_KINDS = { find: f => LOOP_KIND_LIST.find(f), map: f => inOrder('LoopViewKinds', LOOP_KIND_LIST, x => x[2]).map(f) };
  const loopSays = v => v.state === 'none' ? (v.said ? esc(v.said) : Hx('SayNothingToAddOrChange', "Nothing to add or change")) : v.state === 'trouble' ? '<b class="lvlab">' + Hx('SayNotDone', "Not done") + '</b> ' + esc(v.said) : v.state === 'open' ? '<b class="lvlab">' + Hx('SayUnderWay', "Under way") + '</b> ' + esc(v.said) : esc(v.said);
  const loopView = v => '<li class="lv ' + esc(v.state) + '" data-lv="' + esc(v.id) + '"><span class="lvdot" title="' + esc(LOOP_KINDS.find(k => k[0] === v.state) ? LOOP_KINDS.find(k => k[0] === v.state)[1]() : Tx('SayUnderWay', "Under way")) + '"></span>'
    + '<time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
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
    // when nothing happened, are one press away (All, Nothing new). A loop whose views are all blank, or all say
    // something, opens on all of them (Shervin, 12 December, 1:18 pm). `auto`: that choice, made once the counts are known.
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
    const fresh = e.target.closest('[data-loopnew]'), run = e.target.closest('[data-looprun]'), told = e.target.closest('[data-briefnew]');
    if (told) {                                              // a new post of a kind an AI is told (instructions, a skill, a memory, a document): its line in place, the caret above it
      e.preventDefault();
      draft = BLANK(); await composer();
      const ta = $('ta'); if (!ta) return;
      ta.value = '\n@' + told.dataset.briefnew + '\n'; ta.setSelectionRange(0, 0);
      ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return;
    }
    if (fresh) {                                             // a new loop: a new post with its line in place, the caret above it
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
