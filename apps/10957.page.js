  /* Superpowers (rights.js): who holds each superpower and which key actions it gives them, and for every key action of the site who may take it: whoever was
     given it by itself, whoever holds a superpower that gives it, and whoever holds Ideation, which gives them all (the picture of the one they have it through
     is beside their name). The superpowers stand in groups, which are Mench's (@SuperpowerGroups), and a search finds one by its name, by what it does and by who holds it.
     + opens the window that gives one: to whom, for everything or for one space, and by themselves or with a yes first (apps/10957.asks.js). An administrator gives any, whoever was given Superpower Giving those they hold, and whoever runs a space those
     that hold within one, to its people. The dots beside a name change that or take it back. Somebody who does not hold one asks for it here. Ideation is given on its own page: it makes somebody an administrator of everything.
     Under them everything else the site gives and does (apps/10957.js), by whom it is open to: an administrator opens one to others from the list beside it. */
  const sup = { r: null, q: '' };
  const supOne = (p, e, over) => '<span class="supone' + (p.first ? ' first' : '') + '"><a href="/@' + esc(p.handle) + '" data-glance="@' + esc(p.handle) + '"' + (over ? ' title="' + esc(Tx('SayThrough6ifc', "Through {}", over.name)) + '"' : '') + '>' + avatar(p) + '<b>' + esc(p.name) + '</b>' + (over ? '<i>' + coverIcon(over.cover, 'star') + '</i>' : '')
    + (p.in || p.first ? '<small>' + [p.in ? esc(p.in.name) : '', p.first ? esc(menuSay('HowASuperpowerIsGiven', 'first')) : ''].filter(Boolean).join(', ') + '</small>' : '') + '</a>'
    + (!p.link || over || ME.viaKey || !(mayAll() || p.mine || p.yours) ? '' : e.all || p.all ? dd('entityLink', { entity: p.handle, link: p.link, between: true, ours: !mayAll() })
      : '<button type="button" class="dots" data-suphas="' + esc(p.link) + '" data-power="' + e.id + '" title="' + Hx('SayChangeItOrTakeItBack07s3', "Change it, or take it back") + '" aria-label="' + Hx('SayChangeItOrTakeItBack07s3', "Change it, or take it back") + '">' + icon('ellipsis-h') + '</button>') + '</span>';      // (changed by an administrator, by whoever gave it, and by whoever runs the space it is for)
  const supLacks = e => !e.one || sup.r.spaces.some(t => t.in && !t.runs);      // whoever runs every space they are in has there what holds within one
  const supNames = list => list.map(x => '<a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + esc(x.name) + '</a>').join(', ');
  // one of them: `says`, what it gives or comes with; `by`, the superpowers that give it, the closest first
  function supRow(e, { says = '', by = [] } = {}) {
    const has = new Set(e.people.filter(p => !p.in && !p.first).map(p => p.handle)), over = by.flatMap(s => s.people.filter(p => !p.in && !p.first && !has.has(p.handle) && has.add(p.handle)).map(p => [p, s])), every = [...e.people, ...over.map(x => x[0])].some(p => p.all), all = new Set([...has, ...e.people.map(p => p.handle)]).size;
    const gives = !e.all && !ME.viaKey && (mayAll() || e.give || e.heads), power = !e.from, asked = power && sup.r.asked.find(x => String(x.power) === String(e.id));
    return '<li class="supr" data-sup="' + e.id + '">' + avatar(e) + '<div class="supt"><a href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '"><b>' + esc(e.name) + '</b></a><p>' + esc(e.about) + '</p>' + (says ? '<p class="dim">' + says + '</p>' : '')
      + (supSkills(e) ? '<p class="dim">' + supSkills(e) + '</p>' : '') + (e.begun ? '<p class="dim">' + Hx('SayAndWhoeverSignedUpWithACompanyOn8xo5', "And whoever signed up with a company on {}", esc(e.begun)) + '</p>' : '')
      + (e.apps && e.apps.length ? '<p class="dim">' + Hx('SayOpens6drm', "Opens {}", e.apps.map(a => '<a href="/' + esc(a.handle.toLowerCase()) + '">' + esc(a.name) + '</a>').join(', ')) + '</p>' : '') + '</div>'
      + '<div class="supp"><small>' + (every ? Hx('SayEveryoneWithAnAccount', "Everyone with an account") : all === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", n(all))) + '</small>' + e.people.map(p => supOne(p, e)).join('') + over.map(([p, s]) => supOne(p, e, s)).join('')
      + (gives ? '<button type="button" class="supadd" data-supadd="' + e.id + '" title="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '" aria-label="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '">' + icon('plus') + '</button>' : '')
      + (!power || e.all || mayAll() || ME.viaKey || e.own === 'one' || (!asked && !supLacks(e)) ? '' : asked ? '<small>' + Hx('SayYouAskedForIt', "You asked for it") + '</small>' : '<button type="button" class="btn line small" data-supask="' + e.id + '">' + Hx('SayAskForIt', "Ask for it") + '</button>') + '</div></li>';
  }
  const supSeen = new Set();                                 // the lists that were opened, so that a change in one leaves it open
  const supOpen = (open, found) => { const mine = mayAll() && !ME.viaKey, name = Object.fromEntries(menuChoices('OpenTo').map(c => [c.key, c.name]));
    return menuChoices('OpenTo').map(c => { const rows = open.filter(e => e.who === c.key); return !rows.length ? '' : '<details class="opg" data-opg="' + esc(c.key) + '"' + (found || supSeen.has(c.key) ? ' open' : '') + '><summary>' + coverIcon(c.cover, 'user') + '<span><b>' + esc(c.name) + '</b><small>' + esc(c.about) + '</small></span><b class="opn">' + n(rows.length) + '</b></summary><ul>'
      + rows.map(e => '<li><span class="opi"' + (e.app ? ' title="' + esc(e.app.name) + '"' : '') + '>' + (e.app ? coverIcon(e.app.cover, 'circle') : '') + '</span><span class="opsay"><a href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '">' + esc(e.name) + '</a>' + (e.about ? '<small>' + esc(e.about) + '</small>' : '') + '</span>'
        + (mine && e.to.length > 1 ? '<select class="field" data-opento="' + e.id + '" data-was="' + esc(e.who) + '" aria-label="' + esc(Tx('SayWhoMay6fa1', "Who may: {}", e.name)) + '">' + e.to.map(k => '<option value="' + esc(k) + '"' + (k === e.who ? ' selected' : '') + '>' + esc(name[k] || k) + '</option>').join('') + '</select>' : '') + '</li>').join('') + '</ul></details>'; }).join(''); };
  // what the page shows of them, as far as what is looked for finds it: a word of its name, of what it does, or of who holds it
  function supList() {
    const r = sup.r, all = r.powers.find(p => p.all), want = spaceWords(sup.q).split(/\s+/).filter(Boolean), fits = e => { const has = want.length ? spaceWords([e.name, e.handle, e.about, ...e.people.flatMap(p => [p.name, p.handle, (p.in || {}).name])].filter(Boolean).join(' ')) : ''; return want.every(w => has.includes(w)); };
    const power = p => { const its = r.actions.filter(a => (p.gives || []).includes(a.id)); return supRow(p, { says: its.length ? Hx('SayGives3hs0', "Gives: {}", supNames(its)) : '' }); };
    const action = a => { const from = r.powers.filter(p => (a.from || []).includes(p.id)); return supRow(a, { says: from.length ? Hx('SayComesWith2t2b', "Comes with: {}", supNames(from)) : '', by: all ? [...from, all] : from }); };
    const sec = (cover, name, rows, about) => (!rows.length ? '' : '<h2 class="sec"><span>' + cover + esc(name) + '</span><b>' + n(rows.length) + '</b></h2>' + (about ? '<p class="supsay">' + esc(about) + '</p>' : '') + '<ul class="supl">' + rows.join('') + '</ul>'), powers = r.powers.filter(fits), stands = new Set(r.groups.flatMap(g => g.has));
    const open = (r.open || []).filter(e => fits({ ...e, people: [] }));
    const html = sec(pic('Superpowers', 'star'), W('Superpowers'), powers.filter(p => !stands.has(p.id)).map(power)) + r.groups.map(g => sec(coverIcon(g.cover, 'star'), g.name, g.has.map(id => powers.find(p => p.id === id)).filter(Boolean).map(power), g.about)).join('') + sec(pic('KeyActions', 'star'), W('KeyActions'), r.actions.filter(fits).map(action))
      + (open.length ? '<h2 class="sec"><span>' + pic('OpenTo', 'lock') + esc(W('OpenTo')) + '</span><b>' + n(open.length) + '</b></h2><p class="sample">' + (mayAll() ? Hx('SayEverythingElseTheSiteGivesAndDoesByWhoMayCho517j', "Everything else the {site} gives and does, by who may. Choose somebody else beside one and it holds within seconds. What was made for somebody signed in is never open to a visitor.") : Hx('SayEverythingElseTheSiteGivesAndDoesByWhoMay9iir', "Everything else the {site} gives and does, by who may.")) + '</p>' + supOpen(open, want.length > 0) : '');
    return html || nothingFits() || '';
  }
  const supDraw = () => { const box = document.querySelector('[data-suplist]'); if (box) box.innerHTML = supList(); };
  narrows('superpowers', { in: sup, redraw: supDraw, keys: { q: {} } });
  const supRead = async () => { sup.r = await get('/api/superpowers'); return sup.r; };
  views.superpowers = async () => {
    document.title = W('Superpowers') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await supRead(), all = r.powers.find(p => p.all), say = esc(Tx('SaySearchByNameByWhatItDoesOrByWhoHoldsIt5x2a', "Search by name, by what it does or by who holds it"));
    return appHead('Superpowers') + '<div class="sup"><p class="sample">' + (!all ? '' : mayAll() ? Hx('SayWhoeverHoldsMayDoAllOfThisEachOtherSuperpowe7r9n', "Whoever holds {} may do all of this. Each other {superpower} is for one thing: {an administrator} gives it to {a member} with the plus, and takes it back from the dots beside their name. A key action can also be given by itself.", '<b>' + esc(all.name) + '</b>')
        : Hx('SayWhoeverHoldsMayDoAllOfThisEachOtherSuperpowe5zdz', "Whoever holds {} may do all of this. Each other {superpower} is for one thing. Ask for one that you would need, and you have it as soon as somebody says yes.", '<b>' + esc(all.name) + '</b>')) + '</p>'
      + '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-supq autocomplete="off" value="' + esc(sup.q) + '" aria-label="' + say + '" placeholder="' + say + '"></div></div><div data-suplist>' + supList() + '</div></div>';
  };
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-supq]')) { sup.q = e.target.value; supDraw(); } });

  /* ---------- the windows: to give one, to change how somebody has it, and to ask for one ---------- */
  // how it is done here: the skills that come with it, which the AI model of whoever holds it goes by, and the way to write one (apps/10957.skills.js). One of an administrator's holds wherever somebody holds it, and one of whoever runs a space is kept to that space
  const supSkills = e => (e.skills && e.skills.length ? Hx('SayItsSkills759w', "Its {skills}: {}", e.skills.map(k => '<a href="/' + esc(k.tag) + '">' + esc(k.title) + '</a>' + (k.in ? ' <span class="dim">' + esc(k.in) + '</span>' : '')).join(', ')) : '');
  const supWhose = e => (e.from || e.all || ME.viaKey ? null : given('MayChangeRules') || given('MayChangeIntents') ? '' : e.heads ? (sup.r.spaces.find(t => t.runs) || {}).handle || null : null);
  const supAbout = (e, writes) => '<p class="say"><b>' + esc(e.name) + '</b><br><span class="dim">' + esc(e.about) + '</span></p>' + (supSkills(e) ? '<p class="say">' + supSkills(e) + '</p>' : '') + (!writes || supWhose(e) === null ? '' : '<p class="row"><button type="button" class="btn line small" data-supskill="' + e.id + '" title="' + Hx('SayWhoeverHoldsItHasAnAIThatGoesByWhatYouWriteH1ria', "Whoever holds it has an AI that goes by what you write here") + '">' + pic('Skill', 'book-open') + Hx('SayWriteHowItIsDoneHere', "Write how it is done here") + '</button></p>');
  // where it is to hold: everywhere, or in a space and those under it. `may`: which spaces there are to choose from; `whole`: everywhere is one of the choices
  const supWhere = (may, whole, now) => { const list = sup.r.spaces.filter(may); return !list.length ? '' : fl('supwhere', Tx('SayWhere', "Where"), '<select class="field" id="supwhere" name="space">' + (whole ? '<option value="">' + Hx('SayEverywhere', "Everywhere") + '</option>' : '') + list.map(t => '<option value="' + esc(t.handle) + '"' + (String(now || '').toLowerCase() === t.handle.toLowerCase() ? ' selected' : '') + '>' + '\u00a0\u00a0'.repeat(Math.max(0, t.deep - 1)) + esc(t.name) + '</option>').join('') + '</select>', Hx('SayInASpaceItHoldsForTheSpacesUnderItToo8kju', "In {a space} it holds for the {spaces} under it too.")); };
  const supHowSays = key => (menuChoices('HowASuperpowerIsGiven').find(c => c.key === key) || {}).about || '', supHow = now => fl('suphow', Tx('SayHow', "How"), '<select class="field" id="suphow" name="how">' + menuOpts('HowASuperpowerIsGiven', now) + '</select>', esc(supHowSays(now)));
  let supGive = async id => {
    const r = sup.r || await supRead(), e = [...r.powers, ...r.actions].find(x => String(x.id) === String(id)); if (!e) return; const whole = mayAll() || !!e.give;
    dialog(Tx('SayGiveItToAMember', "Give it to {a member}"), coverIcon(e.cover, 'star'), supAbout(e, true) + fl('supwho', Tx('SayToWhom', "To whom"), whomBox('who', Tx('SayToWhom', "To whom"))).replace('<input ', '<input id="supwho" ') + (e.one ? supWhere(t => t.runs, whole) : '') + (e.waits ? supHow('one') : '') + dlgEnd(Tx('SayGive', "Give")), { save: 'supgive', power: e.id });
  };
  supGive = windowOnce(supGive);
  saves.supgive = async (form, d) => {
    const who = String(d.get('who') || form.dataset.who || '').trim().replace(/^@/, ''); if (!who) return Tx('SaySayWhoItIsFor', "Say who it is for"); const r = await post('/api/superpowers', { do: 'give', power: form.dataset.power, who, space: d.get('space') ?? form.dataset.space ?? '', first: d.get('how') === 'first' }); if (!r.ok) return r.error || '';
    $('dlg').close(); toast(Tx('SayHasItNow4ih5', "{} has it now", r.who)); render();
  };
  let supHas = async (id, link) => {
    const r = sup.r || await supRead(), e = [...r.powers, ...r.actions].find(x => String(x.id) === String(id)), p = e && e.people.find(x => x.link === link); if (!p) return; const where = p.in ? Hx('SayHasItInAndInTheSpacesUnderIt4ehz', "{} has it in {} and in the {spaces} under it.", '<b>' + esc(p.name) + '</b>', esc(p.in.name)) : Hx('SayHasItEverywhere8vw5', "{} has it everywhere.", '<b>' + esc(p.name) + '</b>');
    dialog(e.name, coverIcon(e.cover, 'star'), '<p class="say">' + where + '</p>' + (e.waits ? supHow(p.first ? 'first' : 'one') : '') + '<p class="row"><button type="button" class="btn line small bad" data-suptake="' + esc(link) + '" data-power="' + e.id + '" data-name="' + esc(p.name) + '" data-of="' + esc(e.name) + '">' + Hx('SayTakeItBack', "Take it back") + '</button></p>' + dlgEnd(e.waits ? Tx('SaySave', "Save") : ''), { save: 'supgive', power: e.id, who: p.handle, space: p.in ? p.in.handle : '' });
  };
  supHas = windowOnce(supHas);
  // `of`: a superpower by its number, a key action by the handle it was born with, or what a press was refused for (refusal, page/start.js): { power, space }
  let supAsk = async of => {
    const r = await supRead(), key = String((of && of.power) || of), a = r.actions.find(x => x.born === key.toLowerCase()), e = r.powers.find(x => String(x.id) === (a ? String((a.from || [])[0]) : key)); if (!e) return toast(Tx('SayNoSuperpowerGivesThatAskAnAdministrator6cha', "No {superpower} gives that. Ask {an administrator}"));
    if (e.own === 'one') return toast(Tx('SayYouHaveItAlready', "You have it already")); const asked = r.asked.find(x => String(x.power) === String(e.id)); if (asked) return toast(Tx('SayYouAskedForItItWaitsForAnAnswer30dj', "You asked for it. It waits for an answer"));
    dialog(Tx('SayAskForIt', "Ask for it"), coverIcon(e.cover, 'star'), supAbout(e) + (e.one ? supWhere(t => t.in && !t.runs, true, (of && of.space) || (sup.r.spaces.find(t => t.in && !t.runs) || {}).handle) : '') + fl('supwhy', Tx('SayWhatFor', "What for"), '<textarea class="field" id="supwhy" name="why" rows="2" maxlength="' + longest('CharactersInWhyAChangeIsProposed') + '"></textarea>', Hx('SayWhoeverDecidesReadsItInMessages7xov', "Whoever decides reads it in {Messages}.")) + dlgEnd(Tx('SayAsk', "Ask")), { save: 'supask', power: e.id });
  };
  supAsk = windowOnce(supAsk);
  saves.supask = async (form, d) => { const r = await post('/api/superpowers', { do: 'ask', power: form.dataset.power, space: d.get('space') || '', why: d.get('why') || '' }); if (!r.ok) return r.error || ''; $('dlg').close(); toast(r.says, '/' + r.ask, Tx('SayOpenIt', "Open it")); if (route()[0] === 'superpowers') render(); };

  // the presses of this page, of a message that waits for a yes (waitsOf, page/alike.js), and of whatever asks for a superpower
  document.addEventListener('click', async e => {
    const on = e.target; if (!on.closest) return; const add = on.closest('[data-supadd]'), has = on.closest('[data-suphas]'), ask = on.closest('[data-supask]'), take = on.closest('[data-suptake]'), skill = on.closest('[data-supskill]'), b = on.closest('[data-supyes], [data-supno]'); if (!add && !has && !ask && !take && !skill && !b) return; e.preventDefault(); e.stopPropagation();
    if (add) return supGive(add.dataset.supadd); if (has) return supHas(has.dataset.power, has.dataset.suphas); if (ask) return supAsk({ power: ask.dataset.supask, space: ask.dataset.space });
    if (skill) { const e = sup.r.powers.find(x => String(x.id) === skill.dataset.supskill), d = $('dlg'); if (d && d.open) { d.dataset.dirty = ''; d.close(); } return late('guAdd', 'skill', { handle: e.handle, name: e.name, power: true, whose: supWhose(e) }); }
    if (take) { if (!(await sure(Tx('SayTakeBackFrom4c7b', "Take {} back from {}?", take.dataset.of, take.dataset.name), Tx('SayTakeItBack', "Take it back"), Tx('SayWhatTheyDidWithItStaysAsItIs0txt', "What they did with it stays as it is.")))) return; const d = $('dlg'), its = document.querySelector('.sup [data-suphas="' + CSS.escape(take.dataset.suptake) + '"]'); if (d && d.open) { d.dataset.dirty = ''; d.close(); }
      return void goneTell((its && its.closest('.supone')) || take, { to: '/api/superpowers', body: { do: 'take', power: take.dataset.power, link: take.dataset.suptake }, says: Tx('SayTakenBack', "Taken back") }); }
    // the answer stands in the place of the buttons, and what came of it is read again behind it
    const yes = b.dataset.supyes !== undefined, said = yes ? Tx('SayYes', "Yes") : Tx('SayNo', "No"), again = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
    return void atOnce({ on: 'superpower asked for/' + b.dataset.ask, quiet: true, to: '/api/superpowers', body: { do: 'answer', ask: b.dataset.ask, yes, first: b.dataset.supyes === 'first' },
      show: is => { for (const box of new Set([...document.querySelectorAll('.supwait [data-ask="' + CSS.escape(b.dataset.ask) + '"]')].map(x => x.closest('.supwait')))) { for (const x of box.querySelectorAll('button')) x.hidden = is; const had = box.querySelector('[data-supsaid]'); if (had) had.remove(); if (is) box.insertAdjacentHTML('beforeend', '<b data-supsaid>' + esc(said) + '</b>'); } },
      yes: r => { toast(said, r.into ? '/' + r.into : undefined, r.into ? Tx('SayOpenIt', "Open it") : undefined); again(); }, no: r => { if (r && r.state) again(); return false; } });      // (somebody else answered before: what they said is there then)
  }, true);
  document.addEventListener('toggle', e => { const d = e.target.matches && e.target.matches('.sup details[data-opg]') ? e.target : null; if (d) supSeen[d.open ? 'add' : 'delete'](d.dataset.opg); }, true);
  document.addEventListener('change', e => {
    if (e.target.id === 'suphow') e.target.closest('label').querySelector('small').textContent = supHowSays(e.target.value);
    const s = e.target.matches && e.target.matches('.sup select[data-opento]') ? e.target : null; if (!s) return;
    flipTell(s, { to: '/api/superpowers', body: c => ({ action: s.dataset.opento, who: c.now }), says: s.closest('li').querySelector('.opsay a').textContent + ': ' + s.options[s.selectedIndex].text });
  });
