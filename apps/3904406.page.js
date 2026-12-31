  /* Loops (apps/3904406.js), the intents that run again and again. Marketplace lists them in a tab of their own, each with when it runs next and how its last run stands (apps/6287.page.js).
     A loop's own page says the rest, under what the intent says: when it runs, what can be done with it, who it asks, its notebook, and the log of its runs. Its writer is shown it, and whoever
     manages the loops of others. A new loop is an intent like any other, begun here with its @Loops line in place. */
  // The views of a loop: every run leaves one. A blank one found nothing to add or change; one with words says what was
  // added or changed, or why the run was not done. They are filtered by which of those they are.
  let loopsNow = { app: null, open: {}, asked: 0, tag: '', html: '' };
  // its notebook (apps/7694826.js): on or off, and what each AI app wrote down on the last run, theirs to rewrite
  document.addEventListener('click', async e => {
    const sw = e.target.closest('[data-loopbookon]'), open = e.target.closest('[data-loopbook]'), of = t => (loopsNow.loops || []).find(l => l.hashtag === t); if (!sw && !open) return;
    e.preventDefault();
    if (open) { const l = of(open.dataset.loopbook), b = l && l.notebook.books[Number(open.dataset.i)]; return b ? late('agBook', { name: (l.title || '#' + l.hashtag) + ', ' + b.app.name, text: b.text, form: 'data-loopnsave="' + esc(l.hashtag) + '" data-app="' + esc(b.app.handle) + '"',
      hint: Hx('SayWhatItReportedWhatItLearnedWhatIsPendingYour7lot', "What it reported, what it learned, what is pending. Your words stand until its next run, which starts from them. Emptied, it starts again from nothing.") }) : undefined; }
    const l = of(sw.dataset.loopbookon), on = !!(l && l.notebook.on); if (!l) return;
    if (on && l.notebook.books.length && !(await sure(Tx('SayTurnTheNotebookOffWhatItWroteDownIsLetGoOf0ybn', "Turn the {notebook} off? What it wrote down is let go of."), Tx('SayTurnItOff', "Turn it off")))) return;
    toast(on ? Tx('SayItKeepsNoNotebookNow', "It keeps no {notebook} now") : Tx('SayItKeepsANotebookFromItsNextRun', "It keeps {a notebook} from its next run"));
    loopTell(l, { notebook: { ...l.notebook, on: !on } }, { to: '/api/loops/notebook', body: { hashtag: l.hashtag, on: !on }, yes: loopFill });
  });
  // What is changed of the loop on the page shows at once (atOnce, page/atonce.js). Its history is drawn by its own code (loopViewsLoad) and stays as it is
  function loopTell(l, now, c) {
    const [part] = Object.keys(now), was = { [part]: l[part], woken: l.woken };
    return atOnce({ on: 'loop/' + l.hashtag, part, show: is => { const at = (loopsNow.loops || []).find(x => x.hashtag === l.hashtag), box = $('loopat'); for (const x of new Set([l, at || l])) Object.assign(x, is ? now : was); if (box && at) drawIn(box, loopsNow.html = loopPanel(at)); }, ...c });
  }
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-loopnsave]') ? e.target : null; if (!f) return;
    e.preventDefault(); const btn = f.querySelector('button.btn:not(.line)'), msg = f.querySelector('[data-msg]'); if (btn.disabled) return; btn.disabled = true; msg.textContent = '';
    const r = await post('/api/loops/notebook', { hashtag: f.dataset.loopnsave, app: f.dataset.app, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    const d = f.closest('dialog'); if (d && d.open) d.close(); toast(r.interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); loopFill();
  });
  // how a run stands, by the name of the entity its view names (@LoopViewKinds); what was found is said by its own words
  const loopStands = v => v.state === 'open' ? menuSay('LoopViewKinds', 'open') : v.state === 'waits' ? menuSay('LoopViewKinds', 'waits') : v.cut ? menuSay('LoopViewKinds', 'cut') : ['trouble', 'part', 'error'].includes(v.state) ? menuSay('LoopViewKinds', v.state) : '';
  const loopSays = v => v.state === 'none' ? (v.said ? esc(v.said) : Hx('SayNothingToAddOrChange', "Nothing to add or change")) : loopStands(v) ? '<b class="lvlab">' + esc(loopStands(v)) + '</b> ' + (v.of ? '<a class="u" href="/@' + esc(v.of.handle) + '">' + esc(v.of.name) + '</a>: ' : '') + esc(v.said) : esc(v.said);
  const loopView = v => '<li class="lv ' + esc(v.state) + '" data-lv="' + esc(v.id) + '"><span class="lvdot" title="' + esc(loopStands(v) || menuSay('LoopViewKinds', v.state) || menuSay('LoopViewKinds', '')) + '"></span>'
    + '<time datetime="' + esc(v.at) + '">' + esc(loopWhen(v.at)) + '</time>'
    + (v.itself ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunBecauseThisHappened', "Run because this happened")) + '">' + coverIcon(v.by.cover, 'bolt') + '<span>' + esc(v.by.name) + '</span></a>'
      : v.hand ? '<a class="lvby" href="/@' + esc(v.by.handle) + '" data-glance="@' + esc(v.by.handle) + '" title="' + esc(Tx('SayRunByHandBy7fx6', "Run by hand by {}", v.by.name)) + '">' + avatar(v.by, 's') + '<span>' + esc(v.by.name) + '</span></a>'
      : '<span class="lvby" title="' + esc(Tx('SayRunWhenItsTimeCame', "Run when its time came")) + '">' + pic('Loops', 'redo') + '<span>' + esc(loopsNow.app ? loopsNow.app.name : W('Loops')) + '</span></span>')
    + '<span class="lvsaid">' + loopSays(v) + '</span></li>';
  const loopViewsHTML = (l, only, list, more, count) => {
    const num = { '': count.all, said: count.all - count.none, found: count.found, ...(count.part ? { part: count.part } : {}), trouble: count.trouble, none: count.none, ...(count.error ? { error: count.error } : {}) };
    return '<h3 class="lvh">' + pic('Loops', 'redo') + '<span>' + (l.ours ? Hx('SayKeptOnMench3lnf', "Kept on {Mench}") : Hx('SayRuns', "Runs")) + '</span><b>' + n(count.all) + '</b>'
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
    const l = (loopsNow.loops || []).find(x => x.hashtag === tag); if (!l) return; toast(stop ? Tx('SayPaused', "Paused") : Tx('SayItRunsOnItsTimesAgain', "It runs on its times again"));
    loopTell(l, { paused: stop ? { at: new Date().toISOString(), by: ME.handle } : undefined, woken: !stop }, { to: '/api/loops/pause', body: { hashtag: tag, pause: !!stop }, yes: () => { loopFill(); beat(); } });
  });
  /* A new loop: an intent with what makes it one in place, its first line left to its writer. It is a skill, it says when it runs, and it asks their default AI model. How often it runs is chosen under the words, by the clock of whoever
     writes it (@LoopTimes): the line of the loop says it in UTC, as every loop's does, and is written anew with each choice (loopSpec), or, where their AI model wrote it out, the choice follows the line (loopWhenIs). Another app begins one that does a work of its own: `says` is its first line, and `lines` what stands under its times in place of that model: what it references, whom it is given to, whom it is kept to; `at` is when it runs */
  async function loopAdd({ says = '', lines = ['@' + H('DefaultAI')], at = '09:00' } = {}) {
    if (!given('MayStartLoops')) return toast(Tx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are"));
    const pick = (id, label, list) => '<select class="field" id="' + id + '" aria-label="' + esc(label) + '">' + list.map(([v, name]) => '<option value="' + esc(v) + '">' + esc(name) + '</option>').join('') + '</select>';
    const can = ((await get('/api/loops/starts').catch(() => null)) || {}).starts || [];
    const when = '<p class="lwhow">' + pick('lwhow', W('LoopTimes'), menuChoices('LoopTimes').filter(e => e.key !== 'happens' || can.length).map(e => [e.key, e.name])) + pick('lwev', Tx('SayWhatStartsIt', "What starts it"), can.map(e => [e.handle, e.name])) + pick('lwday', W('DaysOfTheWeek'), [1, 2, 3, 4, 5, 6, 0].map(d => [String(d), menuSay('DaysOfTheWeek', d)])) + '<input class="field" id="lwat" type="time" value="' + esc(at) + '" aria-label="' + Hx('SayAtWhatTime', "At what time") + '"></p><p class="hint" id="lwsay" hidden>' + Hx('SayYourAIModelIsToldWhatHappenedAndOnlyWhereEve9wxd', "Your {AI model} is told what happened, and only where everybody who reads this {loop} may read it too: keep it to yourself for what is yours alone. Name {a space}, a person or {a listing} in it to be told of what is theirs alone.") + '</p>';
    const help = await late('adHelp', 'loop', when, can.map(e => e.handle)); await composer({ fresh: true, atStart: !says, called: W('NewLoop'), help, text: says + '\n@' + H('Skill') + '\n@' + H('Loops') + ' ' + loopSpec('daily', at, 1) + lines.map(l => '\n' + l).join('') }); loopShown();
  }
  // five fields in UTC, of how often, the time and the day by the clock here. A day of the month stays, as an hour further off may be in the day before or after it: it then runs in the first or the last minute that day has in UTC
  function loopSpec(how, time, day, off = new Date().getTimezoneOffset()) {
    const [h, m] = String(time || '09:00').split(':').map(Number), t = h * 60 + m + off, by = Math.floor(t / 1440), at = t - by * 1440, hm = at % 60 + ' ' + Math.floor(at / 60), move = d => (d + by + 7) % 7;
    return how === 'hourly' ? at % 60 + ' * * * *' : how === 'weekdays' ? hm + ' * * ' + [1, 2, 3, 4, 5].map(move).sort((a, b) => a - b).join(',') : how === 'weekly' ? hm + ' * * ' + move(Number(day)) : how === 'monthly' ? (by ? (by < 0 ? '0 0' : '59 23') : hm) + ' 1 * *' : hm + ' * * *';
  }
  // the same read back: { how, time, day }, with no `how` where the choice cannot say it
  function loopSaid(times, off = new Date().getTimezoneOffset()) {
    const [mi, h, dom, , dow] = String(times).trim().split(/\s+/); if (!/^\d+$/.test(mi) || !/^(\d+|\*)$/.test(h)) return { how: '', time: '09:00', day: 1 };
    const t = Number(h === '*' ? 0 : h) * 60 + Number(mi) - off, by = Math.floor(t / 1440), at = t - by * 1440, days = dow === '*' ? null : /^[\d,]+$/.test(dow) ? dow.split(',').map(d => (Number(d) + by + 7) % 7).sort((a, b) => a - b) : [], time = [Math.floor(at / 60), at % 60].map(v => String(v).padStart(2, '0')).join(':');
    return { how: h === '*' ? 'hourly' : dom === '1' && !days ? 'monthly' : dom !== '*' ? '' : !days ? 'daily' : days.length === 1 ? 'weekly' : String(days) === '1,2,3,4,5' ? 'weekdays' : '', time, day: days && days.length === 1 ? days[0] : 1 };
  }
  const loopShown = () => { const how = $('lwhow'); if (!how) return; const on = how.value === 'happens'; $('lwday').hidden = how.value !== 'weekly'; $('lwat').hidden = on || how.value === 'own'; $('lwev').hidden = $('lwsay').hidden = !on; };
  function loopWhenIs(times, often, starts) {
    const how = $('lwhow'); if (!how) return; if (starts) { how.value = 'happens'; $('lwev').value = starts; return loopShown(); } const own = how.querySelector('[value=own]'), said = loopSaid(times); if (own) own.remove();
    if (!said.how) how.insertAdjacentHTML('afterbegin', '<option value="own">' + esc(loopOften({ cron: times, often })) + '</option>'); how.value = said.how || 'own'; $('lwat').value = said.time; $('lwday').value = String(said.day); loopShown();
  }
  document.addEventListener('change', e => { if (!e.target.closest || !e.target.closest('.lwhow')) return; loopShown(); const how = $('lwhow').value; if (how === 'own') return; if (how === 'happens') return late('adTime', '', $('lwev').value); const spec = loopSpec(how, $('lwat').value, $('lwday').value); if (how === 'monthly') $('lwat').value = loopSaid(spec).time; late('adTime', spec); });
  document.addEventListener('click', async e => {
    const run = e.target.closest('[data-looprun], [data-loopleave]'), leave = !!run && run.dataset.loopleave !== undefined; if (!run) return;
    e.preventDefault(); run.disabled = true;
    const r = await post('/api/loops/run', leave ? { hashtag: run.dataset.loopleave, leave } : { hashtag: run.dataset.looprun }).catch(() => null);
    run.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (leave) { toast(Tx('SayLeftItLooksAgainAtItsNextTime2byd', "Left. It looks again at its next time")); loopFill(); return; }
    toast(r.state === 'none' ? Tx('SayItRanAndFoundNothingToAddOrChange', "It ran and found nothing to add or change") : r.state === 'trouble' ? Tx('SayNotDone8sxc', "Not done: {}", r.said) : r.state === 'open' ? Tx('SayUnderWay0cu0', "Under way: {}", r.said) : r.said || Tx('SayItRan', "It ran")); loopFill(); beat();
  });
  // what the tab of the loops says where there is none
  // Where it stands on the page of an intent that references @Loops: as it was drawn last while it is read again
  const loopAt = p => { if (!loopOf(p)) return ''; const had = loopsNow.tag === p.hashtag ? loopsNow.html : ''; return '<section class="loop lpat" id="loopat" data-loop="' + esc(p.hashtag) + '"' + (had ? '' : ' hidden') + '>' + had + '</section>'; };
  async function loopFill() {
    const box = $('loopat'); if (!box) return;
    const tag = box.dataset.loop, r = await get('/api/loops?of=' + encodeURIComponent(tag)).catch(() => null), l = r && (r.loops || [])[0], other = r && (r.others || [])[0]; if (!box.isConnected || !r) return;
    if (l) { loopsNow = { app: r.app || null, open: {}, asked: loopsNow.asked, loops: [l], tag, html: '' }; drawIn(box, loopsNow.html = loopPanel(l)); if (l.views[0]) loopViewsLoad(box, 'auto'); }      // (its history opens on the runs that said something)
    else if (other && other.why === 'model') box.innerHTML = '<p class="dim">' + Hx('SayWrittenByAnAIModelSoItNeverRuns0umf', "Written by {an AI model}, so it never runs") + '</p>';
    box.hidden = !box.innerHTML;
  }
  // when it ends by itself (apps/3904406.ends.js): what it works toward, each with how far that is, and the most all its runs together may cost, with what they did
  function loopUntil$(l, tag) {
    const e = l.ends; if (!e || !l.ok) return ''; const said = t => '<a class="u" href="/' + esc(t.tag) + '" data-glance="#' + esc(t.tag) + '">' + esc(t.title) + '</a> <span class="dim">(' + (t.done ? Hx('SayDone', "Done") : t.past ? Hx('SayItsDayIsPast1bth', "its day is past") : t.goal ? plainly(Math.round((t.far || 0) * 100)) + '%' : Hx('SayNotDoneYet0j7w', "not done yet")) + ')</span>';
    return '<div class="lends">' + (e.towards.length ? '<p>' + icon('flag') + ' ' + Hx('SayItEndsOnceThisIsDone1c45', "It ends once this is done: {}", e.towards.map(said).join(', ')) + '</p>' : '')
      + '<form data-loopmost="' + tag + '"><label for="loopmost">' + Hx('SayMayCostInAll', "May cost in all") + '</label><span class="dim">' + Hx('SayUS91jn', "US$") + '</span><input class="field" id="loopmost" name="most" type="number" min="0" step="0.01" inputmode="decimal" value="' + (e.most || '') + '" placeholder="' + Hx('SayNoLimit', "No limit") + '"><span class="dim">' + Hx('SaySoFar8eco', "{} so far", esc(cxCost(e.spent || 0) || '$0')) + '</span><button class="btn small line">' + Hx('SaySave', "Save") + '</button></form></div>';
  }
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-loopmost]') ? e.target : null; if (!f) return; e.preventDefault(); const btn = f.querySelector('button'); if (btn.disabled) return; btn.disabled = true;
    const r = await post('/api/loops/limit', { hashtag: f.dataset.loopmost, most: f.elements.most.value }).catch(() => null); btn.disabled = false; if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    toast(r.interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); loopFill();
  });
  // A loop begun from what it works toward, a goal or a task: it leads to that, so it ends once that is done. `who`: whom it asks how far it is, their handles; `space`: the one it is kept to
  const loopFor = ({ tag, title, who = [], space = '' }) => loopAdd({ says: who.length ? Tx('SayAskHowFarThisIsUntilItIsDone04av', "Ask {} how far this is, until it is done: {}", who.map(h => '@' + h).join(', '), title) : Tx('SaySeeToThisUntilItIsDone8eef', "See to this until it is done: {}", title), lines: ['@' + H('DefaultAI'), '#' + tag, ...(space ? [space] : [...(ME ? [ME.handle] : []), ...who]).map(h => ';@' + h)] });      // (read by whoever is in that space, else by its writer and whom it asks: what it says names a task or a goal that may be kept to a few)
  document.addEventListener('click', e => { const b = e.target.closest('[data-loopfor]'); if (!b) return; e.preventDefault(); loopFor(JSON.parse(b.dataset.loopfor)); });
  /* The four kinds of line a loop has (3904406.lines.js), each beside what it says: when, only if, do, ask first. Whoever wrote the loop changes them here, and the words of its intent change with them */
  const LOOP_IS = { '>=': "≥", '<=': "≤", '>': ">", '<': "<", '=': "=" };
  const loopAsk = (m, may) => { const v = m.op ? m.op + ' ' + m.n : '', at = ' data-loopset="' + esc(m.handle) + '" aria-label="' + esc(m.name) + '"';
    const says = !may ? '<b>' + (m.yes ? esc(menuSay('LoopYesOrNo', v) || m.op + ' ' + m.n) : m.op ? esc(LOOP_IS[m.op] + ' ' + m.n) : '') + '</b>' : m.yes ? '<select class="field"' + at + '>' + menuOpts('LoopYesOrNo', v || '>= 0') + '</select>'
      : '<span class="lif"><span>' + (m.op && m.op !== '>=' ? esc(LOOP_IS[m.op]) : Hx('SayAtLeast50uy', "at least")) + '</span><input class="field" type="number" min="0" max="400" value="' + (m.op ? esc(m.n) : '') + '" data-op="' + esc(m.op || '>=') + '"' + at + '></span>';
    return !may && !m.op ? '' : '<label class="lsay" title="' + esc(m.about) + '"><span>' + esc(m.name) + '</span>' + says + '</label>'; };
  const loopNumber = (m, may) => '<label class="lsay" title="' + esc(m.about) + '"><span>' + esc(m.name) + '</span>' + (may ? '<input class="field" type="number" min="0" max="400" step="any" value="' + (m.own ? esc(m.n) : '') + '" placeholder="' + esc(m.n) + '" data-loopset="' + esc(m.handle) + '" aria-label="' + esc(m.name) + '">' : '<b>' + esc(m.n) + '</b>') + '</label>';
  function loopRows(l, when, asks) {
    const s = l.lines || { does: [] }, may = l.mine, ifs = s.does.flatMap(d => d.if.map(m => loopAsk(m, may))).join(''), chip = d => '<a class="lask" href="/@' + esc(d.handle) + '" data-glance="@' + esc(d.handle) + '">' + avatar(d, 's') + '<span>' + esc(d.name) + '</span></a>';
    const says = { when, if: ifs, do: '<p class="lasks">' + s.does.map(chip).join('') + (l.asks.length || s.does.length ? l.asks.map(chip).join('') : asks) + '</p>' + s.does.map(d => (d.odd.length ? '<p class="bad">' + Hx('SayThisLineCannotBeReadSoTheWorkIsNotDone6pso', "This line cannot be read, so the work is not done: {}", esc(d.odd.join(', '))) + '</p>' : '') + d.by.map(m => loopNumber(m, may)).join('')).join(''),
      ask: !s.ask ? '' : '<p class="lsay"><button type="button" class="lmesw" role="switch" aria-checked="' + !!s.asks + '" data-loopask="' + esc(s.ask.handle) + '" aria-label="' + esc(s.ask.name) + '"' + (may ? '' : ' disabled') + '><i></i></button><span>' + (s.asks ? Hx('SayAtItsTimesItLooksAndSaysWhatItWouldDoItDoesI2lz2', "At its times it looks and says what it would do. It does it once you say yes.") : Hx('SayNoItDoesItsWorkAtItsTimes4ghi', "No: it does its work at its times.")) + '</span></p>' };
    return (l.waits ? '<div class="lyes"><p><b>' + Hx('SayItWaitsForYourYes', "It waits for your yes") + '</b> ' + esc(l.waits.value) + '</p><p class="lbtns"><button type="button" class="btn small" data-looprun="' + esc(l.hashtag) + '">' + Hx('SayYesDoIt88cp', "Yes, do it") + '</button><button type="button" class="btn small line" data-loopleave="' + esc(l.hashtag) + '">' + Hx('SayNotThisTime', "Not this time") + '</button></p></div>' : '')
      + '<dl class="lrows">' + menuChoices('LoopLines').map(e => (says[e.key] ? '<dt title="' + esc(e.about || '') + '">' + esc(e.name) + '</dt><dd>' + says[e.key] + '</dd>' : '')).join('') + '</dl>';
  }
  // (what is chosen shows at once, and the rest of the loop is read again once it is written)
  const loopSet = (el, value) => { const card = el.closest('[data-loop]'); if (card) flipTell(el, { says: W('Updated'), stays: true, to: '/api/loops/says', body: { hashtag: card.dataset.loop, set: { [el.dataset.loopset || el.dataset.loopask]: value } }, yes: () => loopFill() }); };
  document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('[data-loopset]'); if (el) loopSet(el, el.dataset.op && el.value ? el.dataset.op + ' ' + el.value : el.value); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-loopask]'); if (el && !el.disabled) loopSet(el, el.getAttribute('aria-checked') !== 'true'); });
  function loopPanel(l) {
    const tag = esc(l.hashtag), views = '<section class="lviews" data-lviews data-own>' + loopViewsHTML(l, '', l.views, l.more, l.count) + '</section>'; if (l.ours) return bgStands(l) + views;
    const when = '<p class="lwhen">' + pic('Loops', 'arrows-rotate') + (l.ok ? (l.cron ? '<b title="' + esc(l.cron) + '">' + esc(loopOften(l)) + '</b>' : '') + (l.starts || []).map(e => '<a class="lstart" href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '">' + coverIcon(e.cover, 'bolt') + '<span>' + esc(e.name) + '</span></a>').join('')
          + (l.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItDoesNotRunUntilItIsResumed65uz', "Paused {} by {}: it does not run until it is resumed", esc(loopWhen(l.paused.at)), '<a href="/@' + esc(l.paused.by) + '">@' + esc(l.paused.by) + '</a>') + '</span></span>'
            : l.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(loopWhen(l.next))) + ' (' + Hx('SayIn2tg4', "in {}", esc(loopUntil(l.next))) + ')</span>' : l.cron && !l.woken ? '<span class="dim">' + Hx('SayItHasNoNextTime', "It has no next time") + '</span>' : '')
        : '<code>' + esc(l.cron) + '</code><span class="bad">' + Hx('SayItSaysNeitherWhenItRunsAsFiveCronFieldsNorWh0vgg', "It says neither when it runs, as five cron fields, nor what starts it, so it does not run") + '</span>') + '</p>';
    const does = !l.ok ? '' : '<p class="lbtns"><button type="button" class="btn small" data-looprun="' + tag + '">' + pic('RunLoopNow', 'play') + '<span>' + esc(W('RunLoopNow')) + '</span></button>' + (l.paused ? '<button type="button" class="btn small line" data-loopgo="' + tag + '">' + pic('ResumeLoop', 'play') + '<span>' + esc(W('ResumeLoop')) + '</span></button>' : '<button type="button" class="btn small line" data-looppause="' + tag + '">' + pic('PauseLoop', 'pause') + '<span>' + esc(W('PauseLoop')) + '</span></button>') + '</p>';
    const none = '<span class="dim">' + (l.itself ? Hx('SayItNamesNoAIModelSoItAsksTheOneThatAnswersFor6epy', "It names no {AI model}, so it asks the one that answers for you.") : Hx('SayItReferencesNoAIModelSoARunAsksNobody5qki', "It references no {AI model}, so a run asks nobody.")) + '</span>';
    const book = !l.notebook || !l.asks.length ? '' : '<p class="lbook"><button type="button" class="lmesw" role="switch" aria-checked="' + !!l.notebook.on + '" data-loopbookon="' + tag + '" aria-label="' + Hx('SayKeepsANotebookBetweenItsRuns7qey', "{} keeps {a notebook} between its runs", esc(l.title || '#' + l.hashtag)) + '"><i></i></button><span>' + icon('book') + ' ' + (l.notebook.on ? Hx('SayItKeepsANotebookEachRunGoesOnFromTheLastOne65uj', "It keeps {a notebook}: each run goes on from the last one.") : Hx('SayNoNotebookEachRunStartsAfreshWithOneItIsTold5ekg', "No {notebook}: each run starts afresh. With one, it is told what it wrote down on the last run, for a few more tokens.")) + '</span>'
      + l.notebook.books.map((b, i) => '<button type="button" class="btn small line" data-loopbook="' + tag + '" data-i="' + i + '">' + esc(b.app.name) + (b.mine ? ' <small class="dim">' + Hx('SayYourWords3c38', "your words") + '</small>' : '') + '</button>').join('') + '</p>';
    const asked = !l.asked ? '' : (l.asked.open.length ? '<h3 class="lvh">' + icon('circle-question') + '<span>' + Hx('SayItAsksYou', "It asks you") + '</span><b>' + n(l.asked.open.length) + '</b></h3>' + askedList(l.asked.open) : '')
      + (l.asked.said.length ? '<details class="lsaid"><summary>' + (l.asked.said.length === 1 ? Hx('SayYouDecided1Question73ip', "You decided 1 question") : Hx('SayYouDecidedQuestions3gw7', "You decided {} questions", n(l.asked.said.length))) + '</summary>' + askedList(l.asked.said) + '</details>' : '');
    return loopRows(l, when, none) + (l.lately ? '<p class="llate">' + pic('Stats', 'chart-simple') + '<span>' + loopLately(l.lately, true) + '</span></p>' : '') + asked + does + loopUntil$(l, tag) + book + views;
  }
