  /* ---------- Genie Home: a site's home page that shows what Genie does (apps/7970506.js) ----------
     Everything it tells is a tree of intents: the pitch, and under it the parts of the page, in their order. GH_DRAWS draws each by what the server says it is (`part`); one that is
     nothing special is its words. What a visitor types is looked for among the requests of the tree, here in the page: it is sent nowhere.

     A request is drawn as a hotel folio: a line for each step, in the app it is done in, with the name of the person who checked, until nothing is left to do. The lines come one after the other by
     the sheet alone (--i), so a folio is whole for whoever wants no motion. A line of an app leads to that app in the menu below, and what stops at the answer to the part about that. */
  const ghAt = { d: null, done: new Set(), pick: {}, said: {}, began: {}, path: null, share: decides('PercentAnsweredOnGenieHome'), many: decides('MessagesAMonthOnGenieHome'), month: decides('EarningsAMonthOnGenieHome'), watch: null, drawn: '' };      // what the page is drawn from, and what its visitor chose
  const ghPart = key => ghAt.d.intents.find(p => p.part === key), ghNode = tag => ghAt.d.intents.find(p => p.tag === tag), ghKids = p => p ? ghAt.d.intents.filter(x => x.up === p.tag) : [];
  const ghIs = k => ghAt.d.entities[k] || {}, ghIcon = k => '<span class="ghi">' + coverIcon(ghIs(k).cover, 'grid') + '</span>', ghCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ghPlain = (p, but = () => false) => p.lines.filter(l => !l[0] && !but(l[1])).map(l => '<p>' + esc(l[1]) + '</p>').join('');
  const ghPairs = lines => lines.map(([at, t]) => { const m = /^(.{1,60}?): (.+)$/.exec(t); return m ? { at, name: m[1], says: m[2] } : null; }).filter(Boolean);
  const ghMoney = v => '$' + n(Math.round(v)), ghPick = (key, of) => of.some(p => p.tag === ghAt.pick[key]) ? ghAt.pick[key] : of[0].tag;

  /* ---------- a request, step by step ---------- */
  const ghGroups = () => ghKids(ghPart('requests')).filter(g => ghKids(g).length), ghAsks = () => ghGroups().flatMap(ghKids), ghNone = () => ghKids(ghPart('requests')).find(g => !ghKids(g).length);
  // who wrote and where, what they said, and the steps
  const ghAsk = p => { const at = p.lines.findIndex(l => !l[0] && /^["“]/.test(l[1])); return { from: p.lines[0] || ['', ''], says: at > 0 ? p.lines[at][1].replace(/^["“]|["”]$/g, '') : '', steps: p.lines.slice(at > 0 ? at + 1 : 1) }; };
  // where software that only answers would stop: after the answer, once somebody has read it
  const ghStop = steps => { const said = steps.findIndex(l => ghApp(l[0]) === 'messages'), read = steps.findIndex(l => l[0] === '!'), at = Math.max(said, read); return said >= 0 && at < steps.length - 1 ? at : -1; };
  const ghApp = k => Object.keys(GH_TRIES).find(b => low(H(b)) === k) || '';
  const ghSigned = text => { const m = /^([A-Z][a-zé]{2,}) (.+)$/.exec(text); return m ? '<em>' + esc(m[1]) + '</em> ' + esc(m[2]) : esc(text); };
  function ghFolio(p, said) {
    const a = ghAsk(p), stop = ghStop(a.steps); let i = 0;
    const row = ([k, text], at) => { const app = ghApp(k), name = k === '!' ? '' : app ? '<button type="button" data-ghapp="' + app + '">' + esc(ghIs(k).name) + '</button>' : '<b>' + esc(ghIs(k).name || '') + '</b>';
      return '<li style="--i:' + (++i) + '"' + (k === '!' ? ' class="ghsign"' : '') + '>' + (k === '!' ? '<span class="ghi">' + icon('check') + '</span><p>' + ghSigned(text) + '</p>' : ghIcon(k) + '<p>' + name + ' ' + esc(text) + '</p>') + '</li>'
        + (at === stop ? '<li class="ghcut" style="--i:' + (++i) + '"><button type="button" data-ghgo="checked">' + Hx('SayAChatbotStopsHere', "A chatbot stops here") + '</button></li>' : ''); };
    const rows = a.steps.map(row).join('');
    return '<article class="ghfolio" data-ghof="' + esc(p.tag) + '" style="--n:' + (i + 1) + '"><header><p>' + ghIcon(a.from[0]) + '<span>' + esc(said ? Tx('SayAQuestionOfYours', "A question of yours") : a.from[1]) + '</span></p><blockquote>' + esc(said || a.says || p.title) + '</blockquote></header>'
      + '<ol>' + rows + '</ol><footer><span>' + Hx('SayLeftToDo', "Left to do") + '</span><b>' + Hx('SayNothing', "Nothing") + '</b><i class="ghstamp">' + Hx('SayFinished', "Finished") + '</i></footer></article>';
  }
  // the folio is put where it is to be read, and plays there; `on`: it goes on from where it was, where the page is drawn again under it
  function ghPlay(where, tag, said, on) {
    const box = document.querySelector('[data-ghplay="' + where + '"]'), p = ghNode(tag); if (!box || !p) return;
    if (!on || !ghAt.began[where]) ghAt.began[where] = Date.now(); ghAt.pick[where] = tag; ghAt.said[where] = said || '';
    box.innerHTML = ghFolio(p, said); box.firstChild.style.setProperty('--gone', (Date.now() - ghAt.began[where]) / 1000 + 's'); ghMark();
    if (ghCalm()) ghFinish(tag);
  }
  const ghFinish = tag => { if (!ghAsks().some(p => p.tag === tag) || ghAt.done.has(tag)) return; ghAt.done.add(tag); ghMark(); };
  function ghMark() {
    const all = ghAsks().length, out = document.querySelector('[data-ghcount]'); if (!out) return;
    document.querySelectorAll('.ghtag').forEach(b => { b.classList.toggle('fin', ghAt.done.has(b.dataset.ghask)); b.setAttribute('aria-pressed', b.dataset.ghask === ghAt.pick.rack ? 'true' : 'false'); });
    out.innerHTML = Hx('SayOfFinished6pfz', "{} of {} finished", '<b>' + n(ghAt.done.size) + '</b>', n(all)); document.querySelector('[data-ghall]').hidden = ghAt.done.size === all;
  }
  /* The close of the day: every request of the board one after the other, and what all of them came to */
  function ghCloseDay() {
    const all = ghAsks(), board = document.querySelector('.ghboard'), by = new Map(); let signed = 0;
    for (const p of all) for (const [k] of ghAsk(p).steps) if (k === '!') signed++; else if (k) by.set(k, (by.get(k) || 0) + 1);
    board.classList.add('wave'); setTimeout(() => board.classList.remove('wave'), 2600);
    for (const p of all) ghAt.done.add(p.tag); ghAt.pick.rack = ''; let i = 0;
    const rows = [...by].sort((a, b) => b[1] - a[1]).map(([k, many]) => '<li style="--i:' + (++i) + '">' + ghIcon(k) + '<p>' + (ghApp(k) ? '<button type="button" data-ghapp="' + ghApp(k) + '">' + esc(ghIs(k).name) + '</button>' : '<b>' + esc(ghIs(k).name) + '</b>') + '</p><b>' + n(many) + '</b></li>').join('');
    document.querySelector('[data-ghplay="rack"]').innerHTML = '<article class="ghfolio ghday" style="--n:' + (i + 2) + '"><header><p>' + Hx('SayTheCloseOfTheDay', "The close of the day") + '</p><blockquote>' + Hx('SayRequestsAndWhatItTookToFinishThem8zd1', "{} requests, and what it took to finish them", n(all.length)) + '</blockquote></header><ol>' + rows
      + '<li class="ghsign" style="--i:' + (i + 1) + '"><span class="ghi">' + icon('check') + '</span><p>' + Hx('SayCheckedByAPerson', "Checked by a person") + '</p><b>' + n(signed) + '</b></li></ol><footer><span>' + Hx('SayLeftToDo', "Left to do") + '</span><b>' + Hx('SayNothing', "Nothing") + '</b><i class="ghstamp">' + Hx('SayFinished', "Finished") + '</i></footer></article>';
    ghMark();
  }
  /* A question in a visitor's own words: the requests closest to it, the closest first, each as [its hashtag, how close]. What is typed is held against every way a request is asked, its title and
     what the line of @GenieHomeHears lists, one after a comma each: by how many of its words are known there, the rare ones counting more, and by the ways of asking that stand in it whole. The words
     @GenieHomeSmallWords lists say nothing of what is asked, and are passed over */
  const ghCut = s => (String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').match(/[a-z0-9]+/g) || []).map(w => w.length < 4 ? w : w.replace(/(?:ing|ed|es|s)$/, '').replace(/e$/, '').replace(/([^aeiou])y$/, '$1i'));
  function ghNear(text) {
    const small = new Set(ghCut(ghAt.d.intents.map(p => p.small || '').join(' '))), typed = ghCut(text), said = [...new Set(typed.filter(w => !small.has(w) && !/^\d/.test(w)))];
    const known = ghAsks().map(p => { const ways = [p.title, ...(p.hears || '').split(',')].map(ghCut).filter(w => w.length); return { p, ways, asked: new Set(ways.flat()), wrote: new Set(ghCut(ghAsk(p).says)) }; });
    const of = said.map(w => { const n = known.filter(k => k.asked.has(w) || k.wrote.has(w)).length; return [w, n ? Math.log(1 + known.length / n) : Math.log(1 + known.length) * 0.65]; }), all = of.reduce((v, x) => v + x[1], 0) || 1;
    const whole = way => { let i = 0; for (const w of typed) if (w === way[i]) i++; return i === way.length && (i > 1 || typed.length === 1) ? way.reduce((v, w) => v + (small.has(w) ? 0.06 : 0.1), 0) : 0; };
    return known.map(k => [k.p.tag, of.reduce((v, [w, r]) => v + (k.asked.has(w) ? r : k.wrote.has(w) ? r * 0.4 : 0), 0) / all + Math.max(...k.ways.map(whole))]).filter(x => x[1] > 0.12).sort((a, b) => b[1] - a[1]);
  }
  const ghFind = text => { const [first] = ghNear(text); return first && first[1] > 0.62 ? first[0] : ''; };
  const ghTags = of => of.map(tag => '<button type="button" data-ghtry="' + esc(tag) + '">' + esc(ghNode(tag).title) + '</button>').join('');

  /* ---------- the parts of the page ---------- */
  const ghSection = (p, html, how = '', words = ghPlain(p)) => '<section class="ghs ' + how + '" id="' + esc(p.tag) + '" data-ghs="' + esc(p.part || '') + '"><header><h2>' + esc(p.title) + '</h2>' + words + '</header>' + html + '</section>';
  const ghDetails = of => '<div class="ghasks">' + of.map(p => '<details><summary>' + esc(p.title) + '</summary>' + ghPlain(p) + '</details>').join('') + '</div>';
  const ghGo = (key, how = 'ghgold') => { const p = ghPart(key), name = (ghAt.d.names[key] || {}).name; return p ? '<a class="' + how + '" href="#' + esc(p.tag) + '" data-ghgo="' + key + '">' + esc(key === 'signup' && ME ? Tx('SayAddASpace', "Add {a space}") : name || p.title) + '</a>' : ''; };
  const GH_DRAWS = {
    requests: p => { let i = 0; return ghSection(p, '<div class="ghrack"><div class="ghboard"><p class="ghtally"><span data-ghcount role="status"></span><button type="button" class="ghline" data-ghall>' + Hx('SayFinishAllOfThem', "Finish all of them") + '</button></p>'
      + ghGroups().map(g => '<div><h3>' + esc(g.title) + '</h3><p>' + ghKids(g).map(x => '<button type="button" class="ghtag" data-ghask="' + esc(x.tag) + '" style="--i:' + (i++) + '">' + esc(x.title) + '</button>').join('') + '</p></div>').join('') + '</div><div class="ghside"><div data-ghplay="rack" aria-live="polite"></div></div></div>', 'ghmarble'); },
    // a house of a hundred windows, one for each request of a hundred: lit where it was finished
    checked: p => { const hard = ghAsks().filter(x => { const a = ghAsk(x), at = ghStop(a.steps); return at >= 0 && a.steps.length - at > 2; });
      return ghSection(p, '<div class="ghhouse"><div class="ghwin" data-ghwin>' + Array.from({ length: 100 }, (_, i) => { const x = hard[(i * 7) % Math.max(1, hard.length)]; return '<button type="button" tabindex="-1" style="--i:' + i + '" data-ghask="' + esc(x ? x.tag : '') + '" title="' + esc(x ? x.title : '') + '"></button>'; }).join('') + '</div>'
        + '<div class="ghsets"><p class="ghtwo" role="group"><button type="button" data-ghwho="0">' + Hx('SaySoftwareAlone', "Software alone") + '</button><button type="button" data-ghwho="1">' + Hx('SayGenieAndAPerson', "{Genie} and a person") + '</button></p>'
        + '<label><span>' + Hx('SayAnsweredWithoutAPerson', "Answered without a person") + ' <output data-ghshare></output></span><input type="range" min="60" max="99" step="1" value="' + ghAt.share + '" data-ghset="share"></label><label><span>' + Hx('SayMessagesInAMonth', "{Messages} in a month") + ' <output data-ghmany></output></span><input type="range" min="50" max="5000" step="50" value="' + ghAt.many + '" data-ghset="many"></label>'
        + '<p class="ghsay" data-ghleft role="status"></p></div></div><div class="ghthree">' + ghKids(p).map(x => '<div><h3>' + esc(x.title) + '</h3>' + ghPlain(x) + '</div>').join('') + '</div>', 'ghdusk'); },
    menu: p => { const of = ghKids(p), on = ghPick('menu', of); return ghSection(p, '<div class="ghmenu"><div class="ghapps" role="tablist" aria-label="' + esc(p.title) + '">' + of.map(x => { const k = (x.lines.find(l => l[0] && !l[1]) || [''])[0]; return '<button type="button" role="tab" data-ghtab="' + esc(x.tag) + '" aria-selected="' + (x.tag === on) + '">' + ghIcon(k) + '<span>' + esc(ghIs(k).name || x.title) + '</span></button>'; }).join('') + '</div><div class="ghpanel" role="tabpanel" data-ghpanel>' + ghPanel(on) + '</div></div>'); },
    rules: p => { const of = ghKids(p), on = ghPick('rules', of), says = p.lines.find(l => /^["“]/.test(l[1])); return ghSection(p, '<div class="ghrules"><div role="radiogroup" aria-label="' + esc(p.title) + '">' + of.map(x => '<button type="button" role="radio" data-ghrule="' + esc(x.tag) + '" aria-checked="' + (x.tag === on) + '">' + esc(x.title) + '</button>').join('') + '</div>'
      + '<div class="ghchat"><p class="ghthem">' + esc(says ? says[1].replace(/^["“]|["”]$/g, '') : '') + '</p><div data-ghanswer aria-live="polite">' + ghAnswer(on) + '</div></div></div>', 'ghmarble', ghPlain(p, t => /^["“]/.test(t))); },
    connects: p => { const c = ghAt.d.connects || { list: [], groups: [] }; return ghSection(p, '<div class="ghplugs"><label class="ghseek">' + icon('search') + '<input type="search" data-ghseek placeholder="' + Hx('SayLookForAServiceYouUse', "Look for {a service} you use") + '" aria-label="' + Hx('SayLookForAServiceYouUse', "Look for {a service} you use") + '" autocomplete="off"></label><p class="ghsay" data-ghfound role="status"></p><div class="ghwall" data-ghwall></div></div>', '', ghPlain(p)); },
    price: p => ghSection(p, ghPrice() + ghDetails(ghKids(p)), 'ghdusk'),
    who: p => { const of = ghKids(p), on = ghPick('who', of); return ghSection(p, '<div class="ghwho"><div role="tablist" aria-label="' + esc(p.title) + '">' + of.map(x => '<button type="button" role="tab" data-ghkind="' + esc(x.tag) + '" aria-selected="' + (x.tag === on) + '">' + esc(x.title) + '</button>').join('') + '</div><div role="tabpanel" data-ghkindis>' + ghKind(on) + '</div></div>', 'ghmarble'); },
    start: p => ghSection(p, '<ol class="ghsteps">' + ghKids(p).map(x => '<li><h3>' + esc(x.title) + '</h3>' + ghPlain(x) + '</li>').join('') + '</ol><p>' + ghGo('signup') + '</p>'),
    asks: p => ghSection(p, ghDetails(ghKids(p)), 'ghtwice ghmarble'),
    tree: p => ghSection(p, '<div class="ghtree" data-ghtree>' + ghTree() + '</div>', '', ghPlain(p) + '<p><a class="ghline" href="' + esc(appOn('doc', ghAt.d.root)) + '">' + Hx('SayReadItAsADocument', "Read it as {a document}") + '</a></p>'),
    signup: p => '<section class="ghs ghend" id="' + esc(p.tag) + '" data-ghs="signup">' + ghCard(p) + '</section>',
  };
  const ghAnswer = tag => { const p = ghNode(tag); return '<div class="ghus"><p>' + esc(p.lines.map(l => l[1]).join(' ')) + '</p><small>' + icon('check') + ' ' + esc((ghAt.d.names.signed || {}).name || '') + '</small></div>'; };
  const ghKind = tag => { const p = ghNode(tag), first = p.lines.filter(l => l[0] && !l[1]); return ghPlain(p) + (first.length ? '<p class="ghfirst">' + Hx('SayLookAtTheseFirst', "Look at these first") + '</p><p class="ghlooks">' + first.map(([k]) => '<button type="button" class="ghline" data-ghapp="' + ghApp(k) + '">' + ghIcon(k) + esc(ghIs(k).name) + '</button>').join('') + '</p>' : ''); };
  /* What a month costs, beside what a manager takes of it: a bar for the manager and one for each package of Genie, each with its rate and where it begins, as Mench says them today */
  const ghPacks = () => (ghAt.d.rates || {}).packages || [];
  const ghWhen = k => [k.pms ? Hx('SayWithAPMSOfYourOwn2e9o', "with {a PMS} of your own") : '', k.from > 0 ? (k.from === 1 ? Hx('SayFrom1HomeWithGenieOn09so', "from 1 home with {Genie} on") : Hx('SayFromHomesWithGenieOn685c', "from {} homes with {Genie} on", n(k.from))) : ''].filter(Boolean).join(', ') || Hx('SayForEverybodyElse05dm', "for everybody else");
  const ghOffer = () => { const of = ghPacks(); return of.length ? '<ul class="ghpacks">' + of.map(k => '<li><b>' + esc(k.name) + '</b> ' + k.rate + '% <span>' + ghWhen(k) + '</span></li>').join('') + '</ul>' : ''; };
  const ghMonth = at => Math.round((1000 * Math.pow(250, at / 1000)) / 100) * 100;      // the slider goes from a thousand to a quarter of a million, and most of the way is the first fifty thousand
  const ghPrice = () => '<div class="ghprice"><label><span>' + Hx('SayWhatYourGuestsPayInAMonth', "What your {guests} pay in a month") + ' <output data-ghmonth></output></span><input type="range" min="0" max="1000" step="1" value="' + Math.round(1000 * Math.log(ghAt.month / 1000) / Math.log(250)) + '" data-ghset="month"></label>'
    + '<div class="ghbars"><p><span>' + Hx('SayAManagerTakes', "A manager takes") + ' <b data-ghm></b></span><i data-ghmbar></i></p>' + ghPacks().map((k, i) => '<p class="ours"><span><span>' + esc(k.name) + ' <small>' + ghWhen(k) + '</small></span> <b data-ghg="' + i + '"></b></span><i data-ghgbar="' + i + '"></i></p>').join('') + '</div><p class="ghkeep" data-ghkeep></p></div>';
  /* The whole tree: the pitch over it, a column for each step taken into it, and beside them what the last one says. On a phone the last column that has something to choose, with the way back */
  function ghTree() {
    const root = ghAt.d.intents[0], mine = ghPart('tree'); if (!ghAt.path || ghAt.path.some(t => !ghNode(t))) ghAt.path = [root.tag, ...(mine ? [mine.tag] : [])];
    const way = ghAt.path, cols = way.map(t => ghKids(ghNode(t))).filter(c => c.length), last = ghNode(way[way.length - 1]), row = (p, i, up) => '<button type="button" data-ghway="' + i + '" data-tag="' + esc(p.tag) + '"' + (up ? ' data-up' : way[i] === p.tag ? ' aria-current="true"' : '') + '>';
    return row(root, 0).replace('<button', '<button class="ghroot"') + '<span>' + esc(root.title) + '</span><small>' + Hx('SayAnswersUnderIt9i4w', "{} answers under it", n(ghAt.d.intents.length - 1)) + '</small></button><div class="ghcols">'
      + cols.map((c, i) => '<ul' + (i === cols.length - 1 ? ' class="ghlast"' : '') + '>' + (i ? '<li class="ghback">' + row(ghNode(way[i]), i, true) + icon('chevron-left') + ' <span>' + esc(ghNode(way[i]).title) + '</span></button></li>' : '')
        + c.map(p => '<li>' + row(p, i + 1) + '<span>' + esc(p.title) + '</span>' + (ghKids(p).length ? '<small>' + n(ghKids(p).length) + '</small>' + icon('chevron-right') : '') + '</button></li>').join('') + '</ul>').join('')
      + '<div class="ghleaf" aria-live="polite"><h3>' + esc(last.title) + '</h3>' + last.lines.filter(l => l[1]).slice(0, 14).map(([k, t]) => '<p>' + (k && k !== '!' ? ghIcon(k) + ' <b>' + esc(ghIs(k).name) + '</b> ' : '') + esc(t) + '</p>').join('') + '<p><a class="u" href="/' + esc(last.tag) + '">#' + esc(last.tag) + '</a></p></div></div>';
  }

  /* ---------- signing up, on the card a hotel has filled in: the company, the address, the code, the name. A company with no PMS of its own says so here, where this Mench has the app that takes its homes in (Genie PMS, which has no code) ---------- */
  const ghCard = p => '<form class="ghcard" data-ghjoin novalidate><h2><label for="ghco">' + esc(p.title) + '</label></h2><p><input id="ghco" name="company" maxlength="' + longest('CharactersInAName') + '" autocomplete="organization" required></p>'
    + (ghAt.d.hosts ? '<p class="ghnone"><label><input type="checkbox" name="nopms"> <span>' + Hx('SayIHaveNoPMSOfMyOwn0o7y', "I have no {PMS} of my own") + '</span></label></p>' : '')
    + (ME ? '' : '<p data-ghstep="1" hidden><label for="ghmail">' + esc(W('EmailAddress')) + '</label><input id="ghmail" name="contact" type="email" inputmode="email" autocomplete="username" placeholder="' + Hx('SayYouExampleCom1r9s', "you@example.com") + '"></p>'
      + '<p data-ghstep="2" hidden><label for="ghcode">' + esc(W('LoginCode')) + '</label><input id="ghcode" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></p><p data-ghstep="3" hidden><label for="ghname">' + Hx('SayYourName', "Your name") + '</label><input id="ghname" name="name" maxlength="' + longest('CharactersInAName') + '" autocomplete="name"></p>')
    + '<p class="ghdo"><button class="ghgold">' + Hx('SayNext', "Next") + '</button></p><p class="ghmsg" data-msg role="status"></p><div class="ghwords">' + ghPlain(p) + ghOffer() + '</div>' + (ME ? '' : '<p class="ghin"><a class="u" href="' + esc(urlOf('login')) + '">' + Hx('SayIHaveAnAccountAlready', "I have an account already") + '</a></p>') + '</form>';
  async function ghJoin(f) {
    const msg = f.querySelector('[data-msg]'), btn = f.querySelector('button'), at = Number(f.dataset.at || 0), say = t => { msg.textContent = t || ''; }, company = f.company.value.trim();
    const open = i => { f.dataset.at = String(i); const s = f.querySelector('[data-ghstep="' + i + '"]'); if (s) { s.hidden = false; const box = s.querySelector('input'); box.focus(); box.select(); } if (i > 1) f.contact.readOnly = true; btn.textContent = i === 3 ? Tx('SayStart', "Start") : Tx('SayNext', "Next"); };
    if (btn.disabled) return; say('');
    if (company.length < 2) { say(Tx('SayTypeTheNameOfYourCompanyOrYourOwn0o61', "Type the name of your company, or your own")); return f.company.focus(); }
    btn.disabled = true;
    try {
      if (ME) return await ghMade(f, company);
      if (at === 0) return open(1);
      const contact = f.contact.value.trim();
      if (at === 1) { if (!/^\S+@\S+\.\S+$/.test(contact)) return say(Tx('SayTypeYourEmailAddress', "Type your email address")); const r = await post('/api/login/start', { contact, by: 'email' }); if (!r.ok) return say(r.error); f.dataset.ticket = r.ticket || ''; open(2); return say(Tx('SayASixDigitCodeIsOnItsWayTo0o6r', "A six-digit code is on its way to {}", contact)); }
      if (at === 2) { const r = await post('/api/login/verify', { contact, code: f.code.value.replace(/\D/g, ''), ticket: f.dataset.ticket }); if (!r.ok) return say(r.error); if (r.fresh) { f.dataset.pass = r.ticket; open(3); f.name.value = r.suggest || ''; return f.name.select(); } }      // (somebody who has an account is signed in to it, and the company is one more space of theirs)
      if (at === 3) { const r = await post('/api/signup', { ticket: f.dataset.pass, name: f.name.value, handle: '', bio: '' }); if (!r.ok) return say(r.error); }
      ME = (await get('/api/me')).entity; await ghMade(f, company);
    } catch (e) { say(Tx('SayThatDidNotGoThroughTryAgainInAMoment6o3t', "That did not go through. Try again in a moment.")); } finally { btn.disabled = false; }
  }
  // the company is made, and its maker goes on to where the booking system is connected; one that has none of its own, to where it says which homes it lets; and where connecting is not theirs to do yet, to the space itself
  async function ghMade(f, company) {
    const r = await post('/api/spaces', { do: 'new', name: company }); if (!r.ok) { f.querySelector('[data-msg]').textContent = r.error; menuDraw(route()[0]); return; }
    const c = ghAt.d.connects, first = c && c.groups[0], may = (c && c.open) || given('MayConnectApps'), none = !!(ghAt.d.hosts && f.nopms && f.nopms.checked);
    toast(Tx('SayIsReady4mqe', "{} is ready", company)); go(none ? urlOf(ghAt.d.hosts) : may ? urlOf('pms') + (first ? '&group=' + plainly(first[0]) : '') : '/@' + r.handle);
    if (none) late('sapOpen', ghAt.d.hosts);      // (its form opens over its page, for the space that was just made: the newest comes first there)
  }

  /* ---------- drawing it, and what is set on it ---------- */
  function ghSet() {
    const root = document.querySelector('.gh'); if (!root) return; const at = s => root.querySelector(s), put = (s, v) => { const el = at(s); if (el) el.textContent = v; };
    const all = ghAt.pick.who2 === '1', left = all ? 0 : 100 - ghAt.share, dark = new Set(Array.from({ length: left }, (_, i) => (i * 37 + 11) % 100)), house = at('[data-ghwin]');      // (37 and 100 share no divisor, so no window is met twice)
    if (house) { house.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('dark', dark.has(i)); b.disabled = !dark.has(i); }); root.querySelectorAll('[data-ghwho]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.ghwho === '1') === all)));
      put('[data-ghshare]', ghAt.share + '%'); put('[data-ghmany]', n(ghAt.many)); const wait = Math.round(ghAt.many * (100 - ghAt.share) / 100); at('[data-ghleft]').innerHTML = all ? Hx('SayOfFinishedWhatGenieCannotDoAPersonDoes7i71', "{} of {} finished. What {Genie} cannot do, a person does.", '<b>' + n(ghAt.many) + '</b>', n(ghAt.many)) : Hx('SayOfAreLeftOverPressADarkWindowToSeeOne39uh', "{} of {} are left over. Press a dark window to see one.", '<b>' + n(wait) + '</b>', n(ghAt.many)); }
    const r = ghAt.d.rates || {}, m = ghAt.month, theirs = m * (r.manager || 0) / 100, ours = ghPacks().map(k => m * (k.rate || 0) / 100);
    if (at('[data-ghmonth]')) { put('[data-ghmonth]', ghMoney(m)); put('[data-ghm]', (r.manager || 0) + '%, ' + ghMoney(theirs)); at('[data-ghmbar]').style.width = '100%';
      ghPacks().forEach((k, i) => { put('[data-ghg="' + i + '"]', k.rate + '%, ' + ghMoney(ours[i])); at('[data-ghgbar="' + i + '"]').style.width = theirs ? Math.min(100, 100 * ours[i] / theirs) + '%' : 0; });
      const more = ours.map(x => (theirs - x) * 12).sort((a, b) => a - b), most = more[more.length - 1], keep = at('[data-ghkeep]');      // (what is kept, from the package that takes the most to the one that takes the least)
      if (keep) keep.innerHTML = !more.length ? '' : more[0] === most ? Hx('SayYouKeepMoreInAYear9sbs', "You keep {} more in a year", '<b>' + esc(ghMoney(most)) + '</b>') : Hx('SayYouKeepToMoreInAYear4t9k', "You keep {} to {} more in a year", '<b>' + esc(ghMoney(more[0])) + '</b>', '<b>' + esc(ghMoney(most)) + '</b>'); }
  }
  function ghWall(q = '') {
    const box = document.querySelector('[data-ghwall]'), c = ghAt.d.connects; if (!box || !c) return; const want = low(q).trim(), all = c.list.filter(x => !want || low(x.name).includes(want) || low((c.groups.find(g => g[0] === x.group) || [])[1]).includes(want)), few = want || ghAt.pick.wall ? all : all.slice(0, 30);
    box.innerHTML = few.map(x => '<a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '" title="' + esc(x.about) + '">' + ghCover(x.cover, x.name) + '<span>' + esc(x.name) + '</span></a>').join('') + (few.length < all.length ? '<button type="button" class="ghline" data-ghmore>' + Hx('SayShowAll3ddl', "Show all {}", n(all.length)) + '</button>' : '');
    document.querySelector('[data-ghfound]').textContent = !want ? Tx('SayServicesConnectToday6ztt', "{} {services} connect today", n(c.list.length)) : all.length ? Tx('SayFound1vw0', "{} found", n(all.length)) : Tx('SayNotThereYetAskForItOnceYouHaveSignedUpAndWeA4bez', "Not there yet. Ask for it once you have signed up, and we are told.");
  }
  const ghCover = (cover, name) => '<span class="ghlogo">' + (/^https:\/\//.test(cover) ? '<img src="' + esc(cover) + '" alt="" loading="lazy">' : coverIcon(cover, 'plug') || esc(name.slice(0, 1))) + '</span>';
  const ghTo = (key, then, at = false) => { const p = ghPart(key), el = p && document.getElementById(p.tag); if (!el) return; el.scrollIntoView({ behavior: at || ghCalm() ? 'auto' : 'smooth', block: 'start' }); if (then) then(el); };
  const ghSeeAsk = tag => { ghPlay('rack', tag); const board = document.querySelector('.ghrack'), side = document.querySelector('.ghside'), one = getComputedStyle(board).display !== 'grid'; (one ? side : board).scrollIntoView({ behavior: ghCalm() ? 'auto' : 'smooth', block: 'start' }); };
  const ghShowApp = app => { const p = ghKids(ghPart('menu')).find(x => x.lines.some(l => l[0] && !l[1] && ghApp(l[0]) === app)); if (p) { ghTab(p.tag); ghTo('menu'); } };
  function ghTab(tag) { ghAt.pick.menu = tag; document.querySelectorAll('[data-ghtab]').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.ghtab === tag)); if (b.dataset.ghtab === tag) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); document.querySelector('[data-ghpanel]').innerHTML = ghPanel(tag); ghTried(); }
  // which part is being read, for the bar at the top
  function ghWatch() {
    ghAt.watch = new IntersectionObserver(es => es.forEach(e => { const b = document.querySelector('.ghbar [data-ghgo="' + e.target.dataset.ghs + '"]'); if (!b) return; b.toggleAttribute('aria-current', e.isIntersecting); if (e.isIntersecting && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.offsetLeft - 20, behavior: ghCalm() ? 'auto' : 'smooth' }); }), { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.ghs[data-ghs]').forEach(s => ghAt.watch.observe(s));
  }
  // of these requests, the one that goes through the most apps, and through the most of them after the answer: the page opens on that one, and offers the one of each group
  const ghMost = of => { const apps = l => new Set(l.map(x => x[0]).filter(k => k && k !== '!')).size, much = p => { const s = ghAsk(p).steps, at = ghStop(s); return apps(s) + (at < 0 ? 0 : apps(s.slice(at + 1))); }; return of.reduce((a, b) => much(b) > much(a) ? b : a); };
  async function genieHome() {
    const d = await get('/api/geniehome'); if (!d || !d.intents || !d.intents.length) return empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayItsIntentsAreStillBeingWrittenLookAgainInAMi36a4', "Its {intents} are still being written. Look again in a minute."));
    ghAt.d = d; const top = d.intents[0], parts = ghKids(top), asks = ghAsks(), first = ghNode(ghAt.pick.hero) ? ghAt.pick.hero : asks.length ? ghMost(asks).tag : '', tries = ghGroups().map(g => ghMost(ghKids(g))).slice(0, 5);
    document.title = top.title + ' | ' + SITE.name;
    ready = () => { if (first) { ghPlay('hero', first, ghAt.said.hero, true); ghAt.began.rack = ghAt.began.rack || 1; ghPlay('rack', ghNode(ghAt.pick.rack) ? ghAt.pick.rack : first, '', true); } ghMark(); ghSet(); ghWall(); ghTried(); ghWatch(); if (location.hash === '#signup') ghTo('signup', el => { const box = el.querySelector('input'); if (box) box.focus({ preventScroll: true }); }, true); };      // (the board shows the one the page opened on, as it stands when it is done)
    return '<div class="gh"><div class="ghhero"><div class="ghpitch"><h1>' + top.title.split(/(?<=[.!?])\s+/).map(s => '<span>' + esc(s) + '</span>').join(' ') + '</h1>' + ghPlain(top) + (top.demo && !(ME && ME.demo) ? '<p class="ghdemo"><a class="ghline" target="_self" href="/demo">' + esc(top.demo) + '</a></p>' : '')
      + (asks.length ? '<form class="ghask" data-ghasked><label for="ghq">' + Hx('SayWhatWouldYourGuestAsk3yll', "What would your {guest} ask?") + '</label><p><input id="ghq" name="q" maxlength="' + longest('CharactersOfAGuestQuestion') + '" autocomplete="off" enterkeyhint="go" placeholder="' + Hx('SayTypeItTheWayAGuestWould', "Type it the way {a guest} would") + '"><button class="ghgold">' + Hx('SayAskGenie8e3n', "Ask {Genie}") + '</button></p></form><p class="ghtry" data-ghnear>' + ghTags(tries.map(x => x.tag)) + '</p>' : '') + '</div><div data-ghplay="hero" aria-live="polite"></div></div>'
      + '<nav class="ghbar" aria-label="' + Hx('SayPartsOfThisPage', "Parts of this page") + '"><div>' + parts.filter(p => p.part && p.part !== 'signup').map(p => ghGo(p.part, '')).join('') + '</div>' + ghGo('signup') + '</nav>'
      + parts.map(p => (GH_DRAWS[p.part] || (x => ghSection(x, '<div class="ghthree">' + ghKids(x).map(k => '<div><h3>' + esc(k.title) + '</h3>' + ghPlain(k) + '</div>').join('') + '</div>')))(p)).join('') + '</div>';
  }
  views.geniehome = genieHome;
  leaving.push(() => { if (ghAt.watch) ghAt.watch.disconnect(); ghAt.watch = null; });
  holds.push(() => !!document.querySelector('.gh') && (window.scrollY > 0 || !!document.querySelector('.ghcard[data-at]')));      // (whoever is on the way down the page, or signing up, is not taken back to its beginning)
  document.addEventListener('click', e => {
    const t = e.target.closest('.gh button, .gh a'); if (!t) return; const d = t.dataset;
    if (d.ghgo) { e.preventDefault(); return ghTo(d.ghgo, el => { const box = d.ghgo === 'signup' && el.querySelector('input'); if (box) box.focus({ preventScroll: true }); }); }
    if (d.ghtry) { const q = $('ghq'); q.value = ''; return ghPlay('hero', d.ghtry); }
    if (d.ghask) return ghSeeAsk(d.ghask);
    if (d.ghapp) return ghShowApp(d.ghapp);
    if ('ghall' in d) return ghCloseDay();
    if (d.ghwho) { ghAt.pick.who2 = d.ghwho; return ghSet(); }
    if (d.ghtab) return ghTab(d.ghtab);
    if (d.ghrule) { ghAt.pick.rules = d.ghrule; document.querySelectorAll('[data-ghrule]').forEach(b => b.setAttribute('aria-checked', String(b === t))); document.querySelector('[data-ghanswer]').innerHTML = ghAnswer(d.ghrule); return; }
    if (d.ghkind) { ghAt.pick.who = d.ghkind; document.querySelectorAll('[data-ghkind]').forEach(b => b.setAttribute('aria-selected', String(b === t))); document.querySelector('[data-ghkindis]').innerHTML = ghKind(d.ghkind); return; }
    if ('ghmore' in d) { ghAt.pick.wall = '1'; return ghWall(document.querySelector('[data-ghseek]').value); }
    if (d.ghway) { ghAt.path = [...ghAt.path.slice(0, Number(d.ghway)), d.tag]; if ('up' in d && ghAt.path.length > 1) ghAt.path.pop(); document.querySelector('[data-ghtree]').innerHTML = ghTree(); const now = document.querySelector('[data-ghtree] [aria-current][data-tag="' + CSS.escape(d.tag) + '"]'); if (now) now.focus({ preventScroll: true }); }
  });
  // a press on a folio that is still being filled in shows the whole of it
  document.addEventListener('click', e => { const f = e.target.closest('.ghfolio'); if (f && !e.target.closest('button')) f.classList.add('whole'); });
  document.addEventListener('animationend', e => { if (e.target.matches && e.target.matches('.ghstamp')) { const f = e.target.closest('[data-ghof]'); if (f) ghFinish(f.dataset.ghof); } });
  document.addEventListener('input', e => { const t = e.target; if (!t.closest('.gh')) return;
    if (t.dataset.ghset) { ghAt[t.dataset.ghset] = t.dataset.ghset === 'month' ? ghMonth(Number(t.value)) : Number(t.value); if (t.dataset.ghset !== 'month') ghAt.pick.who2 = '0'; return ghSet(); }
    if ('ghseek' in t.dataset) return ghWall(t.value);
    if (t.id === 'ghcode') { const v = t.value.replace(/\D/g, '').slice(0, 6); if (v !== t.value) t.value = v; if (v.length === 6) t.form.requestSubmit(); } });
  document.addEventListener('submit', e => { const f = e.target; if (f.matches('[data-ghjoin]')) { e.preventDefault(); return ghJoin(f); } if (!f.matches('[data-ghasked]')) return; e.preventDefault();
    const text = f.q.value.trim(); if (!text) return f.q.focus(); const none = ghNone(), tag = ghFind(text) || (none ? none.tag : ''), near = ghNear(text).map(x => x[0]).filter(t => t !== tag).slice(0, Number(decides('QuestionsNearAnAnswer'))); ghPlay('hero', tag, text);
    if (near.length) document.querySelector('[data-ghnear]').innerHTML = '<span>' + Hx('SayOrDidYouMean', "Or did you mean") + '</span>' + ghTags(near); const box = document.querySelector('[data-ghplay="hero"]'); if (box.getBoundingClientRect().top > window.innerHeight * .6) box.scrollIntoView({ behavior: ghCalm() ? 'auto' : 'smooth', block: 'start' }); });
