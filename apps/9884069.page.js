  /* Goals (apps/9884069.js): what a space wants to reach, by when, and how far it is. Its page is the dashboard of one space with those under it, or of all of a member's: how far their goals are together, how many keep up with their time,
     and each goal with its key results, whose numbers are changed where they stand. The space stands in the address, and so do the quarter the goals are due in and how they keep up, which narrow what is shown. A goal opens in the window of
     a task, which is what it is (taskOver, apps/3897375.page.task.js).

     In Marketplace it is a tab: the goals of whoever reads it, and those somebody shares for others to begin with (skBody, apps/7704290.page.js). The window of a new goal is one for both (goalAdd). */
  const glNow = { base: null, at: 0, r: null, most: 0 };          // what the server said last, and when it was asked; the same with what was changed here since; and how many key results a goal may have
  const glAsk = name => new URLSearchParams(location.search).get(name) || '';
  const glAt = ({ space = (glNow.r || {}).space || '', by = glAsk('by'), how = glAsk('how') } = {}) => { const more = Object.entries({ by, how }).filter(x => x[1]).map(([k, v]) => k + '=' + plainly(v)).join('&'); return appPath('goals') + (space ? '/@' + space : '') + (more ? '?' + more : ''); };
  const glQuarter = day => (day ? day.slice(0, 4) + '-' + Math.ceil(Number(day.slice(5, 7)) / 3) : 'none'), glQuarterSay = k => (k === 'none' ? menuSay('GoalPaces', 'open') : Tx('SayQ23jl', "Q{} {}", k.slice(5), k.slice(0, 4)));
  const glPart = v => Math.round(v * 100) + '%', glMean = list => list.reduce((a, b) => a + b, 0) / list.length;

  /* ---------- a goal ---------- */
  // How far something is, as a bar, with a line across it where its time stands: what is left of that line is behind its time
  const glBar = (far, pace, gone, what) => { const says = esc((what ? what + ': ' : '') + Tx('SayOfTheWay0tvn', "{} of the way", glPart(far)) + (gone === null || gone === undefined ? '' : ', ' + Tx('SayOfItsTimeIsOver758s', "{} of its time is over", glPart(gone))));
    return '<span class="pcb ' + (pace || '') + '" style="--b:' + glPart(far) + (gone === null || gone === undefined ? '' : ';--n:' + glPart(gone)) + '" role="img" aria-label="' + says + '" title="' + says + '"><i></i>' + (gone === null || gone === undefined ? '' : '<u></u>') + '</span>'; };
  const glPace = pace => { const e = menuEntry('GoalPaces', pace) || {}; return '<span class="glpc ' + pace + '" title="' + esc(e.about || '') + '">' + coverIcon(e.cover) + esc(e.name || '') + '</span>'; };      // (never by its color alone)
  // a number with what it counts: $1,200, 85%, 40 bookings
  const glSay = (v, aim) => (aim.sign ? aim.sign + (/[A-Za-z]$/.test(aim.sign) ? ' ' : '') : '') + n(v) + (aim.unit === '%' ? '%' : aim.unit ? ' ' + aim.unit : '');
  // The numbers that were said of a key result, one after the other, as a line: each is there under the pointer, with its day
  function glLine(r) {
    const all = (r.said || []).map(([t, v]) => [new Date(t).getTime(), v]); if (all.length < 2) return ''; const W$ = 76, H$ = 24, p = 4, [a, b] = [all[0][0], all[all.length - 1][0]], values = all.map(x => x[1]), low$ = Math.min(...values), high = Math.max(...values);
    const x = t => p + (b > a ? (t - a) / (b - a) : 0) * (W$ - 2 * p), y = v => (high > low$ ? H$ - p - (v - low$) / (high - low$) * (H$ - 2 * p) : H$ / 2), at = all.map(([t, v]) => [x(t).toFixed(1), y(v).toFixed(1)]), last = at[at.length - 1], says = all.map(([t, v]) => glSay(v, r.aim) + ', ' + tmStamp(t));
    return '<svg class="glline" viewBox="0 0 ' + W$ + ' ' + H$ + '" width="' + W$ + '" height="' + H$ + '" role="img" aria-label="' + esc(values.map(v => glSay(v, r.aim)).join(', ')) + '"><polyline points="' + at.map(q => q.join(',')).join(' ') + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3"/>'
      + at.map((q, i) => { const from = i ? (Number(at[i - 1][0]) + Number(q[0])) / 2 : 0, to = i < at.length - 1 ? (Number(q[0]) + Number(at[i + 1][0])) / 2 : W$; return '<rect x="' + from.toFixed(1) + '" y="0" width="' + Math.max(1, to - from).toFixed(1) + '" height="' + H$ + '"><title>' + esc(says[i]) + '</title></rect>'; }).join('') + '</svg>';
  }
  /* A key result: its name, how far it is, and where it stands: a number, changed in place by whoever has the goal; done or not, where it has none; as far as the goal it is itself; or, where it is a task, as that task stands */
  const glDots = (g, r) => { const may = { change: g.may.set && !r.task && !r.goal && !r.out, cancel: g.may.say && !r.task && !r.out, back: g.may.say && !r.task && r.out }, can = menuChoices('KeyResultActions').filter(e => may[e.key]);
    return '<span class="dotsel"' + (can.length ? '' : ' hidden') + '>' + icon('ellipsis') + '<select data-gldo="' + esc(r.tag) + '" aria-label="' + Hx('SayChangeOrLeaveItOut5ott', "Change “{}”, or leave it out", esc(r.title)) + '"><option value="">' + esc(r.title) + '</option>' + can.map(e => '<option value="' + e.key + '">' + esc(e.name) + '</option>').join('') + '</select></span>'; };
  function glResult(g, r) {
    const name = '<a class="gln" href="/' + esc(r.tag) + '" ' + (r.goal || r.task ? 'data-glopen="' + esc(r.tag) + '"' : 'data-glance="#' + esc(r.tag) + '"') + '>' + esc(r.title) + '</a>', may = g.may.say && !r.out;
    if (r.out) return '<li class="glr out">' + name + '<small>' + esc(W('Cancelled')) + '</small>' + glDots(g, r) + '</li>';
    if (!r.aim && !r.goal) return '<li class="glr tick' + (r.done ? ' done' : '') + '"><input type="checkbox" data-gltick="' + esc(r.tag) + '" aria-label="' + esc(r.title) + '"' + (r.done ? ' checked' : '') + (may ? '' : ' disabled') + '>' + name + glDots(g, r) + '</li>';
    const now = r.now === null || r.now === undefined ? null : r.now;
    return '<li class="glr">' + name + glBar(r.far, r.pace, g.gone, r.title) + (!r.aim ? '<span class="glv"><b>' + glPart(r.far) + '</b></span>' : '<span class="glv">' + (may ? (r.aim.sign ? '<small>' + esc(r.aim.sign) + '</small>' : '') + '<input class="field" type="number" step="any" inputmode="decimal" data-glsay="' + esc(r.tag) + '" value="' + (now === null ? '' : now) + '" placeholder="' + r.aim.from + '" aria-label="'
      + Hx('SayWhereItStands6ump', "{}: where it stands", esc(r.title)) + '">' : '<b>' + esc(glSay(now === null ? r.aim.from : now, r.aim)) + '</b>') + '<small>→ ' + esc(glSay(r.aim.to, r.aim)) + '</small></span>') + '<span class="glsa">' + (r.aim ? glLine(r) + '<small' + (r.by ? ' title="' + esc('@' + r.by) + '"' : '') + '>' + (r.at ? esc(agoWords(r.at)) : Hx('SayNotSaidYet', "Not said yet")) + '</small>' : '') + '</span>' + glDots(g, r) + '</li>';
  }
  const glWho = g => (g.people || []).slice(0, 4).map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '" title="' + esc(u.name) + '">' + avatar(u, 's') + '</a>').join('');
  function glCard(g) {
    const many = g.results.filter(r => !r.out).length, all = g.far >= 1 && !g.done && !g.out && many;
    return '<article class="glc" data-key="g/' + esc(g.tag) + '" data-gl="' + esc(g.tag) + '"><header><h3><a href="/' + esc(g.tag) + '" data-glopen="' + esc(g.tag) + '">' + esc(g.title) + '</a></h3><b>' + glPart(g.far) + '</b></header>' + glBar(g.far, g.pace, g.gone, '')
      + '<p class="glm">' + (g.out ? '<span class="glpc">' + esc(W('Cancelled')) + '</span>' : glPace(g.pace)) + (g.due ? '<span>' + Hx('SayDue7pum', "due {}", esc(dueLabel(g.due.slice(0, 10)))) + '</span>' : '') + (g.of || []).map(u => '<a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>').join('') + '<span class="glwho">' + glWho(g) + '</span></p>' + (g.about ? '<p class="glab">' + esc(g.about) + '</p>' : '')
      + (g.results.length ? '<ul class="glrs">' + g.results.map(r => glResult(g, r)).join('') + '</ul>' : '<p class="hint">' + Hx('SayNothingSaysYetHowYouWillKnowItIsReached7kki', "Nothing says yet how you will know it is reached.") + '</p>')
      + (ME && !g.out && !g.done || all && g.may.say || g.may.set && !g.out && g.results.length < glNow.most ? '<p class="glgo">' + (all && g.may.say ? '<button type="button" class="btn small" data-gldone>' + icon('check') + ' ' + Hx('SayItIsReached', "It is reached") + '</button>' : '') + (g.may.set && !g.out && g.results.length < glNow.most ? '<button type="button" class="linkish" data-glmore>' + icon('plus') + ' ' + Hx('SayAddAKeyResult', "Add a key result") + '</button>' : '')
        + (ME && !g.out && !g.done ? '<button type="button" class="linkish" data-loopfor="' + esc(JSON.stringify({ tag: g.tag, title: g.title, space: g.space ? g.space.handle : '' })) + '">' + icon('redo') + ' ' + Hx('SayHaveAnAIModelWorkOnItUntilItIsReached9h4w', "Have {an AI model} work on it until it is reached") + '</button>' : '') + '</p>' : '') + '</article>';
  }

  /* ---------- the dashboard ---------- */
  // How far all of them are together, and how many keep up with their time in which way, each of which narrows the page to those
  function glTop(all) {
    const of = all.filter(g => !g.out), how = glAsk('how'), timed = of.filter(g => g.gone !== null && g.gone !== undefined), gone = timed.length ? glMean(timed.map(g => g.gone)) : null, many = k => of.filter(g => g.pace === k).length; if (!of.length) return '';
    return '<section class="gltop"><div class="glhero"><b>' + glPart(glMean(of.map(g => g.far))) + '</b><span>' + (of.length === 1 ? Hx('SayOfTheWayWith1Goal47dv', "of the way with 1 {goal}") : Hx('SayOfTheWayWithGoals27xt', "of the way with {} {goals}", n(of.length))) + '</span>' + glBar(glMean(of.map(g => g.far)), '', gone, '') + (gone === null ? '' : '<small><u aria-hidden="true"></u>' + Hx('SayOfTheTimeIsOver29vv', "{} of the time is over", glPart(gone)) + '</small>') + '</div>'
      + '<nav class="glps" aria-label="' + esc(W('GoalPaces')) + '">' + menuChoices('GoalPaces').filter(e => many(e.key) || how === e.key).map(e => '<a data-keep class="' + e.key + '"' + (how === e.key ? ' aria-current="true"' : '') + ' href="' + esc(glAt({ how: how === e.key ? '' : e.key })) + '" title="' + esc(e.about || '') + '">' + coverIcon(e.cover) + '<b>' + n(many(e.key)) + '</b><span>' + esc(e.name) + '</span></a>').join('') + '</nav></section>';
  }
  function glBody() {
    const r = glNow.r, by = glAsk('by'), how = glAsk('how'), all = r.goals.filter(g => !by || glQuarter(g.due) === by), shown = all.filter(g => !how || (g.pace === how && !g.out)), old = g => g.done || g.out, spaces = new Map(r.spaces.map(s => [low(s.handle), s])), ORDER = ['late', 'behind', 'track', 'open', 'reached'];
    if (!r.goals.length) return '<div class="empty"><b>' + Hx('SayNoGoalsYet', "No {goals} yet") + '</b>' + Hx('SaySayWhatYouWantToReachByWhenAndTheNumbersThat4uvw', "Say what you want to reach, by when, and the numbers that show how far it is.") + '<p><button type="button" class="btn" data-gladd>' + icon('plus') + ' ' + Hx('SayAddAGoal', "Add {a goal}") + '</button></p></div>';
    const homes = new Map(); for (const g of shown) { const k = g.space ? low(g.space.handle) : ''; homes.set(k, [...(homes.get(k) || []), g]); }
    const keys = [...[...spaces.keys()].filter(k => homes.has(k)), ...[...homes.keys()].filter(k => k && !spaces.has(k)), ...(homes.has('') ? [''] : [])], cards = of => of.map(glCard).join('');
    const part = k => { const of = homes.get(k), s = spaces.get(k) || (of[0].space || {}), on = of.filter(g => !old(g)).sort((a, b) => ORDER.indexOf(a.pace) - ORDER.indexOf(b.pace) || String(a.due || '9').localeCompare(String(b.due || '9'))), rest = of.filter(old), far = of.filter(g => !g.out);
      return '<section class="glg">' + (keys.length > 1 || !k ? '<h2>' + (k ? avatar(s, 's sq') + '<a data-keep href="' + esc(glAt({ space: s.handle })) + '">' + esc(s.name || s.handle) + '</a>' : icon('lock') + '<span>' + Hx('SayOnlyYou', "Only you") + '</span>') + (far.length ? '<small>' + glPart(glMean(far.map(g => g.far))) + '</small>' : '') + '</h2>' : '')
        + cards(on) + (rest.length ? (on.length && !how ? '<details><summary>' + (rest.length === 1 ? Hx('Say1GoalThatIsOver60lw', "1 {goal} that is over") : Hx('SayGoalsThatAreOver6g06', "{} {goals} that are over", n(rest.length))) + '</summary>' + cards(rest) + '</details>' : cards(rest)) : '') + '</section>'; };
    return glTop(all) + (shown.length ? keys.map(part).join('') : fitBox({ on: [...(by ? [[glQuarterSay(by), 'href="' + esc(glAt({ by: '' })) + '" data-keep']] : []), ...(how ? [[menuSay('GoalPaces', how), 'href="' + esc(glAt({ how: '' })) + '" data-keep']] : [])], all: 'href="' + esc(glAt({ by: '', how: '' })) + '" data-keep' }));
  }
  // Drawn anew, it keeps what somebody types, and where they are
  function glDraw() {
    const box = $('gl'), on = document.activeElement, own = x => x.dataset.glsay || x.dataset.gltick, key = box && box.contains(on) ? own(on) : '', home = key && on.closest('[data-gl]').dataset.gl, typed = key ? on.value : ''; if (!box) return; drawIn(box, glBody());
    const now = key && [...box.querySelectorAll('[data-glsay], [data-gltick]')].find(x => own(x) === key && x.closest('[data-gl]').dataset.gl === home); if (now) { if (now.dataset.glsay) now.value = typed; now.focus({ preventScroll: true }); }
  }
  views.goals = async arg => {
    if (overOf('goals')) return late('stPage', 'goals'); document.title = W('Goals') + ' | ' + SITE.name; if (!ME) return signInFirst();
    const { r: base, at } = await readBehind('goals', '/api/goals?space=' + plainly(onOf(arg).entity)).catch(() => ({})), r = base && base.ok ? glTake(base, at) : base; if (!r || !r.ok) return appHead('Goals') + empty((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), '');
    glNow.most = r.most; const by = glAsk('by'), quarters = new Map(); for (const g of r.goals) { const k = glQuarter(g.due); quarters.set(k, (quarters.get(k) || 0) + 1); } if (by && !quarters.has(by)) quarters.set(by, 0);
    const picks = (r.spaces.length ? pfPill('data-glspace', Hx('SaySpace', "{Space}"), [['', Hx('SayAll', "All"), r.all], ...r.spaces.map(s => [s.handle, ' '.repeat(Math.max(0, s.level - 1)) + esc(s.name), s.n])], r.space) : '')
      + (quarters.size > 1 || by ? pfPill('data-glby', Hx('SayDue', "Due"), [['', Hx('SayAnyTime', "Any time"), r.goals.length], ...[...quarters].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k, esc(glQuarterSay(k)), v])], by) : '');
    return appHead('Goals', '', '<button type="button" class="btn small gladd" data-gladd>' + icon('plus') + ' ' + Hx('SayAddAGoal', "Add {a goal}") + '</button>') + (picks ? '<div class="tabbar2">' + picks + '</div>' : '') + '<div class="gl" id="gl">' + glBody() + '</div>';
  };
  views.goals.lays = true;      // (what was changed here is laid over what it reads: page/current.js)
  document.addEventListener('change', e => { const t = e.target; if (!t.matches) return; if (t.matches('[data-glspace]')) return go(glAt({ space: t.value, by: '', how: '' })); if (t.matches('[data-glby]')) return go(glAt({ by: t.value })); if (t.matches('[data-glsay]')) return glSaid(t); if (t.matches('[data-gltick]')) return glTicked(t); if (t.matches('[data-gldo]')) return glDoes(t); });
  const glOf = el => { const tag = el.closest('[data-gl]').dataset.gl; return glNow.r.goals.find(g => g.tag === tag); }, glNo = r => (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
  const glNew = g => { const i = glNow.base.goals.findIndex(x => x.tag === g.tag); if (i >= 0) glNow.base.goals[i] = g; glShow(); };
  /* What is changed of a goal shows at once, and the server is told behind it (atOnce, page/atonce.js). How far a key result is, and its goal with it, follows as the server reckons it (farOf, apps/9884069.js). Whether it keeps up
     with its time says the server */
  const glTake = (base, at) => { Object.assign(glNow, { base, at }); return glNow.r = laid('goals', structuredClone(base), at); }, glShow = () => { if (!glNow.base) return; glTake(glNow.base, glNow.at); glDraw(); };
  const glFar = (t, now) => (now === null || now === undefined ? 0 : t.to === t.from ? Number(now >= t.to) : Math.max(0, Math.min(1, (now - t.from) / (t.to - t.from))));
  function glCount(g) {
    const pace = (x, far) => (far >= 1 ? 'reached' : x.pace === 'reached' ? g.gone === null || g.gone === undefined ? 'open' : g.gone >= 1 ? 'late' : 'track' : x.pace), its = g.results.filter(r => !r.out);
    for (const r of its) { if (!r.goal) r.far = r.done ? 1 : r.aim ? glFar(r.aim, r.now) : 0; if (r.aim || r.goal) r.pace = pace(r, r.far); } g.far = g.done && !g.out ? 1 : its.length ? glMean(its.map(r => r.far)) : 0; g.pace = pace(g, g.far); return g;
  }
  const glTell = (g, r, does, c) => atOnce({ on: 'task/' + low(g.tag), part: 'goal/' + (r ? low(r.tag) : ''), show: glShow, to: '/api/tasks/state', lay(x, kind) { const t = kind === 'goals' && x.goals.find(y => y.tag === g.tag), its = t && r ? t.results.find(y => y.tag === r.tag) : null; if (t && (!r || its)) { does(its || t); glCount(t); } }, ...c });
  // where a key result stands, said by hand; and one that is done or not
  function glSaid(box) {
    const g = glOf(box), r = g.results.find(x => x.tag === box.dataset.glsay), value = box.value; if (value === '') { box.value = r.now === null || r.now === undefined ? '' : r.now; return; }
    glTell(g, r, x => Object.assign(x, { now: Number(value), at: new Date().toISOString(), by: ME.handle }), { quiet: true, to: '/api/goals', body: { do: 'say', goal: g.tag, result: r.tag, value }, yes: a => { if (a.goal) glNew(a.goal); } });
    const now = glNow.r.goals.find(x => x.tag === g.tag); toast(now && now.far >= 1 && g.far < 1 ? Tx('SayWellDoneAllOfItIsReached9cg9', "Well done! All of it is reached") : Tx('SaySaved', "Saved"));
  }
  const glTicked = box => { const g = glOf(box), r = g.results.find(x => x.tag === box.dataset.gltick), done = box.checked; glTell(g, r, x => { x.done = done || undefined; }, { body: { task: g.tag, step: r.tag, state: done ? 'Finished' : 'Pending' } }); };
  // what stands under the three dots of a key result. One that is canceled counts for nothing, and stays to be seen
  async function glDoes(sel) {
    const g = glOf(sel), r = g.results.find(x => x.tag === sel.dataset.gldo), what = sel.value; sel.value = ''; if (!r || !what) return; if (what === 'change') return glMore(g, r);
    if (what === 'cancel' && !(await sure(Tx('SayLeaveOut2qg5', "Leave out “{}”?", r.title), Tx('SayLeaveItOut', "Leave it out"), Tx('SayItCountsForNothingFromThenOnAndStaysToBeSeen5jn4', "It counts for nothing from then on, and stays to be seen. You can have it count again.")))) return;
    glTell(g, r, x => Object.assign(x, { out: what === 'cancel' || undefined, done: undefined }), { body: { task: g.tag, step: r.tag, state: what === 'cancel' ? 'Cancelled' : 'Pending' } });
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-gladd], [data-glfrom], [data-glopen], [data-glmore], [data-gldone]'); if (!b || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); const d = b.dataset;
    if (d.gladd !== undefined) return goalAdd(); if (d.glfrom) return goalAdd(d.glfrom); if (d.glopen) return late('taskOver', d.glopen); const g = glOf(b); if (d.glmore !== undefined) return glMore(g);
    glTell(g, null, x => { x.done = true; x.state = 'Finished'; }, { body: { task: g.tag, state: 'Finished' } }); toast(Tx('SayWellDoneItIs9i1b', "Well done! It is {}", W('Finished')));
  });

  /* ---------- the window of a new goal, and of one more key result ---------- */
  // a line of it: what is to be reached, from which number to which, and what they count
  const glRow = (x = {}, name = '') => '<div class="glk" data-glk><input class="field" data-k="name" maxlength="' + longest('CharactersInAName') + '" autocomplete="off" aria-label="' + Hx('SayWhatIsToBeReached', "What is to be reached") + '" placeholder="' + esc(name || Tx('SaySuchAsDirectBookingsAMonth66q6', "Such as: direct bookings a month")) + '" value="' + esc(x.name || '') + '"><input class="field" type="number" step="any" inputmode="decimal" data-k="from" aria-label="' + Hx('SayFromWhichNumber', "From which number") + '" placeholder="' + Hx('SayFrom', "From") + '" value="'
    + esc(x.from ?? '') + '"><input class="field" type="number" step="any" inputmode="decimal" data-k="to" aria-label="' + Hx('SayToWhichNumber', "To which number") + '" placeholder="' + Hx('SayTo', "To") + '" value="' + esc(x.to ?? '') + '"><input class="field" data-k="unit" maxlength="' + longest('CharactersInAUnit') + '" autocomplete="off" aria-label="' + Hx('SayWhatTheNumbersCount', "What the numbers count") + '" placeholder="%" value="' + esc(x.unit || '') + '">'
    + '<button type="button" class="ins" data-glout aria-label="' + Hx('SayTakeItOut', "Take it out") + '">' + icon('times') + '</button></div>';
  const glRows = () => [...document.querySelectorAll('#dlg [data-glk]')].map(row => Object.fromEntries([...row.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.value.trim()]))), glAim = a => (a ? { from: a.from, to: a.to, unit: a.sign || a.unit } : {});
  const glHint = () => Hx('SayEachSaysANumberToBeginAtAndOneToReachAndWhat5ct4', "Each says a number to begin at and one to reach, and what they count, such as % or $. With no number it is done or it is not.");
  function glFill(d) { for (const k of ['title', 'about', 'due']) if (d[k]) $('gl_' + k).value = d[k]; if ((d.results || []).length) $('gl_rows').innerHTML = d.results.slice(0, glNow.most).map(x => glRow(x)).join(''); glFull(); }
  const glFull = () => { const more = document.querySelector('#dlg [data-glone]'); if (more) more.hidden = document.querySelectorAll('#dlg [data-glk]').length >= glNow.most; };
  // the last days of the quarter somebody is in and of the next three, one press each
  const glEnds = today => { const [y, m] = today.split('-').map(Number), first = Math.floor((m - 1) / 3); return [0, 1, 2, 3].map(i => dayOf(new Date(y, (first + i + 1) * 3, 0))).filter(d => d > today); };
  /** `from`: the hashtag of one that somebody shares, to begin with */
  const goalAdd = windowOnce(async (from = '', of = null) => {      // of: what it is a goal of, where that is known: a space, or an agent, a home or anything else: { handle, name, space }
    const r = await get('/api/goals?add=1' + (from ? '&like=' + plainly(from) : '')).catch(() => null); if (!r || !r.ok) return toast(glNo(r)); const like = r.like || null, own = !like && await late('adSay', 'goal', glFill), here = of ? (of.space ? of.handle : '') : route()[0] === 'goals' && glNow.r ? glNow.r.space : ''; glNow.most = r.most;
    dialog(of ? Tx('SayNewGoalOf9g3l', "New {goal} of {}", of.name || '@' + of.handle) : Tx('SayNewGoal', "New {goal}"), pic('Goals', 'flag'), (own || '') + fl('gl_title', Tx('SayWhatYouWantToReach', "What you want to reach"), '<input class="field" id="gl_title" name="title" maxlength="' + longest('CharactersInAName') + '" autocomplete="off" value="' + esc(like ? like.title : '') + '">')
      + '<fieldset class="glks"><legend>' + Hx('SayHowYouWillKnowItIsReached', "How you will know it is reached") + '</legend><div id="gl_rows">' + (like ? like.results.map(x => glRow({ name: x.title, ...glAim(x.aim) })).join('') : glRow() + glRow({}, ' ')) + '</div><button type="button" class="linkish" data-glone>' + Hx('SayOneMore', "One more") + '</button><small>' + glHint() + '</small></fieldset>'
      + fl('gl_about', Tx('SayWhyItMatters', "Why it matters"), '<textarea class="field" id="gl_about" name="about" rows="2" maxlength="' + longest('CharactersInADescription') + '">' + esc(like ? like.about : '') + '</textarea>')
      + '<div class="glown" id="gl_own">' + fl('gl_due', Tx('SayByWhen', "By when"), '<span class="gldue"><input class="field" type="date" id="gl_due" name="due" min="' + esc(r.today) + '">' + glEnds(r.today).map(d => '<button type="button" class="pfchip" data-glday="' + d + '">' + esc(pfDay(d)) + '</button>').join('') + '</span>')
      + fl('gl_space', Tx('SaySpace', "{Space}"), '<select class="field" id="gl_space" name="space"><option value="">' + Hx('SayNoneOnlyYouSeeIt4d4p', "None, only you see it") + '</option>' + r.spaces.map(s => '<option value="' + esc(s.handle) + '"' + (low(s.handle) === low(here) ? ' selected' : '') + '>' + ' '.repeat(Math.max(0, s.level - 1)) + esc(s.name) + '</option>').join('') + '</select>')
      + '<div id="gl_whom"' + (here ? '' : ' hidden') + '>' + fl('gl_who', Tx('SayWhoSeesToIt', "Who sees to it"), '<select class="field" id="gl_who" name="who"></select>') + '</div></div>'
      + (like ? '' : '<label class="adfor"><input type="checkbox" id="gl_all" name="everybody" value="1"><span>' + Hx('SayShareItWithEverybody', "Share it with everybody") + '</span></label><p class="hint" id="gl_allsay" hidden>' + Hx('SayItStandsInMarketplaceForAnybodyToBeginWithAn05b9', "It stands in {Marketplace} for anybody to begin with, and is nobody's {task}. It has your name on it.") + '</p>')
      + dlgEnd(Tx('SayAddTheGoal', "Add the {goal}")), { save: 'newgoal', ...(of ? { of: of.handle, again: '1' } : {}) }); glFull(); if (here) glPeople();
  });
  async function glPeople() { const at = $('gl_space'), of = at.value, box = $('gl_who'); $('gl_whom').hidden = !of; if (!of) return; const r = await get('/api/goals?who=' + plainly(of)).catch(() => null); if (!box.isConnected || at.value !== of) return;
    const own = u => low(u.handle) === low(ME.handle); box.innerHTML = [ME, ...((r && r.people) || []).filter(u => !own(u))].map(u => '<option value="' + esc(u.handle) + '">' + esc(u.name || u.handle) + '</option>').join('') + '<option value="">' + Hx('SayNobodyYet', "Nobody yet") + '</option>'; }
  const glMore = (g, r = null) => { dialog(r ? Tx('SayChangeAKeyResult', "Change a key result") : Tx('SayAddAKeyResult', "Add a key result"), pic('Goals', 'flag'), '<div id="gl_rows" class="one">' + glRow(r ? { name: r.title, ...glAim(r.aim) } : {}) + '</div><p class="hint">' + glHint() + '</p>' + dlgEnd(r ? Tx('SaySave', "Save") : Tx('SayAddIt', "Add it")), { save: 'keyresult', goal: g.tag, ...(r ? { result: r.tag } : {}) }); };
  // (a wheel turned over a number that is typed in would change it)
  document.addEventListener('wheel', e => { const t = document.activeElement; if (t && e.target === t && t.matches('[data-glsay], [data-glk] [type=number]')) t.blur(); }, { passive: true });
  document.addEventListener('change', e => { if (e.target.id === 'gl_space') glPeople(); if (e.target.id === 'gl_all') { $('gl_own').hidden = e.target.checked; $('gl_allsay').hidden = !e.target.checked; } });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-glone], [data-glout], [data-glday]'); if (!b) return; e.preventDefault(); const d = $('dlg'); d.dataset.dirty = '1';
    if (b.dataset.glday) { $('gl_due').value = b.dataset.glday; return; } if (b.dataset.glone !== undefined) { $('gl_rows').insertAdjacentHTML('beforeend', glRow({}, ' ')); $('gl_rows').lastElementChild.querySelector('input').focus(); } else if (d.querySelectorAll('[data-glk]').length > 1) b.closest('[data-glk]').remove(); else b.closest('[data-glk]').querySelectorAll('input').forEach(i => { i.value = ''; }); glFull(); });
  saves.newgoal = async (form, d) => {
    const all = !!d.get('everybody'), r = await post('/api/goals', { do: 'add', title: d.get('title'), about: d.get('about'), results: glRows(), of: form.dataset.of || undefined, ...(all ? { everybody: true } : { due: d.get('due'), space: d.get('space'), who: d.get('space') ? d.get('who') : ME.handle }) }).catch(() => null); if (!r || !r.ok) return glNo(r);
    $('dlg').close(); toast(all ? Tx('SaySharedInMarketplace0trm', "Shared in {Marketplace}") : Tx('SayAdded', "Added"), '/' + r.tag, Tx('SayOpen', "Open")); if (route()[0] === 'goals') return go(all ? glAt({ space: glNow.r ? glNow.r.space : '' }) : glAt({ space: glNow.r && glNow.r.space ? d.get('space') : '', by: '', how: '' })); return form.dataset.again ? render() : late('stAnew');
  };
  saves.keyresult = async form => { const [x] = glRows(), of = form.dataset.result, r = await post('/api/goals', { do: of ? 'change' : 'result', goal: form.dataset.goal, ...(of ? { result: of } : {}), ...x }).catch(() => null); if (!r || !r.ok) return glNo(r); $('dlg').close(); toast(of ? Tx('SaySaved', "Saved") : Tx('SayAdded', "Added")); if (r.goal) glNew(r.goal); else render(); };
