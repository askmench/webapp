  /* Genie AI (apps/7704294.js): "a portal, similar to how you see an entity interface for ChatGPT or Claude, where you have this
     chat interface". Four parts, a tab each (partAt, page/start.js), and Genie Scorecard beside them, an app of its own (apps/7970735.page.js):
       the chat          the member asks as a guest would, about a property of the space and, where they choose one, a
                         stay of it. Each answer says the skill it went by, or that it is from the listing and the stay alone, how sure
                         it is and what is left for a person. Where nothing answers, it says so, with a way to add a skill. A chat is kept, and the earlier ones are a press away
       waiting for you   Genie AI's answers to guests' messages that no person has sent yet: the message, what the guest
                         wants, the skill, the answer to change or send as it is, or to set aside. Over them, for whoever runs the space, the
                         skills it learned and suggests, and the topics it asks to answer alone (apps/7704294.learns.js)
       what guests want  the tree of what guests want, each with the skill that answers it in the space, for whoever runs the space to
                         write one, choose one it has, or take one out; and the facts its skills work with (apps/7704294.wants.js)
       how it works      who reads for the member, whether guests' messages are read by themselves (an AI feature of
                         theirs), and, for whoever runs the space, whether Genie AI sends by itself and how sure it must be */
  const ga = { space: '', listing: '', stay: '', stays: null, chat: '', turns: [], busy: false, data: null, hot: -1, text: '', wants: null };
  const gaText = t => esc(t || '').replace(/\n/g, '<br>');
  views.genieai = async () => {
    document.title = W('GenieAI') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/genieai?space=' + encodeURIComponent(ga.space) + (ga.chat ? '&chat=' + encodeURIComponent(ga.chat) : ''));
    if (!r || !r.ok) return appHead('GenieAI') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('GenieAI') + empty(Tx('SayGenieAIIsNotOnThisSiteYet4nrq', "{Genie AI} is not on this {site} yet"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    ga.data = r; ga.space = r.space;
    if (!r.spaces.length) return appHead('GenieAI') + empty(Tx('SayNoSpaceWithListingsYet', "No {space} with {listings} yet"), Tx('SayGenieAIAnswersForTheListingsOfASpaceThatGeni0ng0', "{Genie AI} answers for the {listings} of {a space} that {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}."));
    if (r.loading) setTimeout(() => { if (route()[0] === 'genieai' && !ga.busy && !ga.text) render(); }, 4000);
    if (r.chat) { ga.turns = r.chat.turns; if (r.chat.listing && r.listings.some(l => l.h === r.chat.listing)) { if (ga.listing !== r.chat.listing) ga.stays = null; ga.listing = r.chat.listing; ga.stay = r.chat.stay || ''; } }
    else if (ga.chat) { ga.chat = ''; ga.turns = []; }
    if (ga.listing && !r.listings.some(l => l.h === ga.listing)) { ga.listing = ''; ga.stay = ''; ga.stays = null; }
    if (ga.listing && ga.stays === null) gaStays();
    const tab = partAt('genieai'); partNums.waiting = r.waiting.length + (r.learned ? r.learned.skills.length + r.learned.outs.length : 0);
    if (tab === 'how') gaTells();
    if (tab === 'wants') gaWants();
    const pick = r.spaces.length > 1 ? '<select class="field gaspace" data-gaspace aria-label="' + Hx('SaySpace', "{Space}") + '">' + r.spaces.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '';
    return appHead('GenieAI', pick) + '<div class="pf ex sk ga">' + (tab === 'waiting' ? gaWaiting(r) : tab === 'how' ? gaHow(r) : tab === 'wants' ? '<div class="gawants" id="gawants">' + (ga.wants && ga.wants.space === r.space ? gaTree(ga.wants) : '<p class="dim">' + Hx('SayReading92hy', "Reading…") + '</p>') + '</div>' : gaChat(r)) + '</div>';
  };
  const gaTitle = h => { const l = ga.data && ga.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  const gaDay = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  async function gaStays() {
    const h = ga.listing, r = await ask('/api/genieai/stays?listing=' + encodeURIComponent(h));
    if (ga.listing !== h) return;
    ga.stays = r && r.ok && !r.loading ? r.stays : [];
    if (ga.stay && !ga.stays.some(s => s.h === ga.stay)) ga.stay = '';
    const at = $('gastayat'); if (at) at.innerHTML = gaStayPick();
  }
  // What Genie AI is told of the property and the stay chosen, as it is told it: read when this is opened, and again when the stay changes
  async function gaKnown() {
    const box = $('gaknowntext'), h = ga.listing, s = ga.stay;
    if (!box || !h) return;
    box.textContent = Tx('SayReading92hy', "Reading…");
    const r = await ask('/api/genieai/facts?listing=' + encodeURIComponent(h) + (s ? '&stay=' + encodeURIComponent(s) : ''));
    const now = $('gaknowntext');
    if (!now || ga.listing !== h || ga.stay !== s) return;
    now.textContent = r && r.ok && !r.loading ? r.text : (r && r.error) || Tx('SayThatCouldNotBeReadTryAgainInAMoment8e6z', "That could not be read. Try again in a moment");
  }
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'gaknown' && e.target.open) gaKnown(); }, true);      // (a toggle does not bubble: caught on its way down)
  const gaStayPick = () => ga.stays === null ? '<select class="field" disabled><option>' + Hx('SayReadingItsStays7qe1', "Reading its stays…") + '</option></select>'
    : '<select class="field" data-gastay aria-label="' + Hx('SayStay', "Stay") + '"><option value="">' + Hx('SaySomeoneWhoHasNotBooked', "Someone who has not booked") + '</option>' + ga.stays.map(s => '<option value="' + esc(s.h) + '"' + (s.h === ga.stay ? ' selected' : '') + '>' + esc((s.guest || s.code || Tx('SayAGuest', "{A guest}")) + ' ' + Tx('SayTo3o6n', "· {} to {}", gaDay(s.in), gaDay(s.out))) + '</option>').join('') + '</select>';
  function gaChat(r) {
    const where = ga.listing ? '<p class="exchosen"><span><b>' + esc(gaTitle(ga.listing)) + '</b><small>' + Hx('SayTheListingTheGuestWritesAbout', "The {listing} the {guest} writes about") + '</small></span><button type="button" class="btn small line" data-gaclear>' + Hx('SayChange', "Change") + '</button></p><div id="gastayat">' + gaStayPick() + '</div>'
        + '<details class="gaknown" id="gaknown"><summary>' + Hx('SayWhatGenieAIKnowsAboutIt9z7n', "What {Genie AI} knows about it") + '</summary><pre id="gaknowntext"></pre></details>'
      : '<div class="excombo gacombo">' + icon('search') + '<input class="field" id="gaq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="galist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Tx('SayChooseTheListingTheGuestWritesAbout', "Choose the {listing} the {guest} writes about")) + '"><ul id="galist" class="exlist" role="listbox" hidden></ul></div>';
    const chats = r.chats.length ? '<nav class="chips gachats"><a href="#" data-ganew' + (ga.chat ? '' : ' aria-current="page"') + '>' + icon('plus') + ' ' + Hx('SayNewChat', "New chat") + '</a>' + r.chats.map(c => '<a href="#" data-gachat="' + esc(c.key) + '"' + (c.key === ga.chat ? ' aria-current="page"' : '') + ' title="' + esc(tmStamp(c.time)) + '">' + esc(c.title) + '</a>').join('') + '</nav>' : '';
    const intro = '<div class="gaintro"><b>' + Hx('SayAskAsAGuestWould', "Ask as {a guest} would") + '</b><span>' + Hx('SayGenieAIReadsYourMessageAsItReadsAGuestsItFin5bi9', "{Genie AI} reads your {message} as it reads {a guest}'s: it finds the {skill} of this {space} that answers it and writes the {reply} from that {skill} and from what is known of the {listing} and the stay. Where no {skill} fits, it answers from what is known alone, and leaves the rest to a person.") + '</span></div>';
    const who = r.reader && r.reader.stops ? '<span class="bad">' + esc(r.reader.stops) + '</span>' : r.reader && r.reader.included ? '<span>' + Hx('SayAnsweredByWhichIsInWhatGenieCosts3qwi', "Answered by {}, which is in what {Genie} costs", esc(r.reader.name)) + '</span>' : r.reader ? '<span>' + Hx('SayAnsweredByWithYourOwnKey1ixz', "Answered by {}, with your own key", esc(r.reader.name)) + '</span>' : r.later ? '<span>' + Hx('SayItAnswersFromTheDayGenieIsOnForOneOfYourHome6cle', "It answers from the day {Genie} is on for one of your homes") + '</span>' : '<span class="bad">' + Hx('SayConnectAnAIModelWithYourOwnKeyFirstGenieAIAn31m8', "Connect {an AI model} with your own key first: {Genie AI} answers with it") + '</span>';
    return '<div class="gawhere">' + where + '</div>' + chats + '<div class="gathread" id="gathread">' + (ga.turns.length ? ga.turns.map(gaTurn).join('') : intro) + '</div>'
      + '<form class="gaask" id="gaask"><textarea class="field" id="gatext" rows="2" maxlength="' + longest('CharactersOfAGuestQuestion') + '" placeholder="' + Hx('SayWriteWhatAGuestWouldAsk', "Write what {a guest} would ask") + '">' + esc(ga.text) + '</textarea><button class="btn" type="submit" id="gago">' + icon('paper-plane') + ' ' + Hx('SayAsk', "Ask") + '</button></form>'
      + '<p class="ganote" id="ganote" role="status">' + who + (r.skills === 1 ? '<span>' + Hx('Say1SkillInThisSpace8af9', "1 {skill} in this {space}") + '</span>' : '<span>' + Hx('SaySkillsInThisSpace86u7', "{} {skills} in this {space}", n(r.skills)) + '</span>') + '</p>';
  }
  // what the guest wants, as the tree has it
  const gaWant = w => (w ? '<a class="skchip" href="/' + esc(w.tag) + '">' + pic('GuestWants') + ' ' + esc(w.name) + '</a>' : '');
  /* What guests want: the tree, each with the skill that answers it in the space chosen, and the facts its skills work with. Read when the tab is opened, and again after a change */
  async function gaWants() {
    const began = Date.now(), space = ga.data && ga.data.space, r = space ? await ask('/api/genieai/wants?space=' + encodeURIComponent(space)) : null, at = $('gawants');
    if (!at || !ga.data || ga.data.space !== space) return;
    if (!r || !r.ok) { at.innerHTML = '<p class="dim">' + esc((r && r.error) || Tx('SayThatCouldNotBeReadTryAgainInAMoment8e6z', "That could not be read. Try again in a moment")) + '</p>'; return; }
    ga.wants = r; at.innerHTML = gaTree(r); shownOver(began);
  }
  function gaTree(r) {
    if (!r.wants.length) return '<div class="empty"><b>' + Hx('SayNothingHereYet', "Nothing here yet") + '</b><span>' + Hx('SayAnIntentThatReferencesGuestWantsIsSomethingA66hy', "{An intent} that references @{@GuestWants} is something {a guest} may want.") + '</span></div>';
    const chip = (w, s) => '<span class="gawby"><a class="skchip' + (s.old ? ' soft' : '') + '" href="/' + esc(s.tag) + '">' + icon('book') + ' ' + esc(s.name) + '</a>' + (s.homes ? '<small>' + (s.homes === 1 ? Hx('SayFor1Listing3uhg', "for 1 {listing}") : Hx('SayForListings7r1n', "for {} {listings}", n(s.homes))) + '</small>' : s.old ? '<small>' + Hx('SayANewerOneAnswers61l4', "a newer one answers") + '</small>' : s.set ? '<small>' + Hx('SayComesWithGenie6yhy', "comes with {Genie}") + '</small>' : '')
      + (r.can && s.put ? '<button type="button" class="linkish" data-gaunput="' + esc(s.tag) + '" data-want="' + esc(w.tag) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", esc(s.name)) + '">×</button>' : r.can && s.set ? '<button type="button" class="linkish" data-galeave="' + esc(s.tag) + '" data-name="' + esc(s.name) + '" aria-label="' + Hx('SayLeaveOut66ah', "Leave {} out", esc(s.name)) + '">×</button>' : '') + '</span>';
    const broad = w => w.group && !w.depth;                      // (a group at the top gathers wants, and is not answered by itself)
    const row = w => '<li class="gawrow' + (w.group ? ' top' : '') + '" style="--at:' + n(Math.min(w.depth, 4)) + '"><div class="gawish"><a href="/' + esc(w.tag) + '">' + esc(w.name) + '</a>' + (w.says ? '<small>' + esc(w.says) + '</small>' : '') + '</div>'
      + '<div class="gawdoes">' + w.by.map(s => chip(w, s)).join('') + (w.by.length ? '' : w.above ? '<small>' + Hx('SayByTheOneAbove49xi', "by the one above:") + '</small>' + chip(w, { ...w.above, put: false }) : broad(w) ? '' : '<small>' + Hx('SayNoSkillYet', "No {skill} yet") + '</small>')
      + (r.can && !w.by.length && !broad(w) ? '<select class="field" data-gaput="' + esc(w.tag) + '" aria-label="' + Hx('SayASkillYouHaveFor1l9g', "{A skill} you have, for {}", esc(w.name)) + '"><option value="">' + Hx('SayChooseOneYouHave', "Choose one you have") + '</option></select><button type="button" class="linkish" data-gawrite="' + esc(w.tag) + '">' + Hx('SayWriteOne', "Write one") + '</button>' : '') + '</div></li>';
    const leaves = r.wants.filter(w => !broad(w)), done = leaves.filter(w => w.by.length || w.above).length;
    return '<p class="gawsays">' + Hx('SayGenieAIFindsWhatAGuestWantsInThisListAndAnsw2mo5', "{Genie AI} finds what {a guest} wants in this list, and answers by the {skill} beside it. {A skill} for the {listing} itself comes before one for its building, and that before one for the whole {space}. Of two, the newer one answers.") + '</p>'
      + '<p class="gawsays"><b>' + Hx('SayOfHaveASkill0rtj', "{} of {} have {a skill}", n(done), n(leaves.length)) + '</b>' + (r.free.length ? ' · ' + (r.free.length === 1 ? Hx('Say1SkillOfThisSpaceAnswersNoneOfThemByNameAndI2z98', "1 {skill} of this {space} answers none of them by name, and is still looked through") : Hx('SaySkillsOfThisSpaceAnswerNoneOfThemByNameAndAr15sk', "{} {skills} of this {space} answer none of them by name, and are still looked through", n(r.free.length))) : '') + '</p>'
      + '<ul class="gawtree">' + r.wants.map(row).join('') + '</ul>' + gaFree(r) + gaFacts(r);
  }
  const gaHomeRow = (f, x, can) => '<p><span>' + esc(x.t || '@' + x.h) + '</span>' + (can ? '<input class="field" type="text" maxlength="' + longest('CharactersInAFactOfASkill') + '" value="' + esc(x.value) + '" data-gafact="' + esc(f.handle) + '" data-home="' + esc(x.h) + '" data-was="' + esc(x.value) + '" aria-label="' + esc(f.name + ', ' + x.t) + '"><button type="button" class="linkish" data-gahomeout="' + esc(x.h) + '" data-of="' + esc(f.handle) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", esc(x.t || x.h)) + '">×</button>' : '<i class="skchip">' + esc(x.value) + '</i>') + '</p>';  // the skills that answer nothing on the list by name, and are looked through all the same: whoever runs the space leaves out what nobody there wrote, such as a saved reply a connection brought in
  // ...and what was left out, of those and of what comes with Genie, to be put back
  const gaSome = (kind, title, list, act) => (!list.length ? '' : '<details class="gafree"' + (ga[kind] ? ' open' : '') + ' data-gasome="' + kind + '"><summary>' + title + '</summary><ul>' + list.map(s => '<li><a href="/' + esc(s.tag) + '">' + esc(s.name) + '</a>' + act(s) + '</li>').join('') + '</ul></details>');
  const gaFree = r => gaSome('free', r.free.length === 1 ? Hx('Say1SkillThatAnswersNothingOnThisListByName771x', "1 {skill} that answers nothing on this list by name") : Hx('SaySkillsThatAnswerNothingOnThisListByName8wt7', "{} {skills} that answer nothing on this list by name", n(r.free.length)), r.free, s => (r.can && s.out ? '<button type="button" class="linkish" data-galeave="' + esc(s.tag) + '" data-name="' + esc(s.name) + '">' + Hx('SayLeaveOut', "Leave out") + '</button>' : ''))
    + gaSome('left', r.left.length === 1 ? Hx('Say1SkillLeftOut241g', "1 {skill} left out") : Hx('SaySkillsLeftOut4pxx', "{} {skills} left out", n(r.left.length)), r.left, s => (r.can ? '<button type="button" class="linkish" data-gaback="' + esc(s.tag) + '">' + Hx('SayPutBack', "Put back") + '</button>' : ''));
  document.addEventListener('toggle', e => { const kind = e.target.dataset && e.target.dataset.gasome; if (kind) ga[kind] = e.target.open; }, true);
  // the listings of which a fact says something else than of the whole space; for whoever runs the space, each to change or take out, and one more to add
  const gaHomes = (f, can) => (!f.homes.length && !can ? '' : '<details class="gahomes"' + (ga.homes === f.handle ? ' open' : '') + ' data-gahomes="' + esc(f.handle) + '"><summary>' + (!f.homes.length ? Hx('SaySayItForOneListing', "Say it for one {listing}") : f.homes.length === 1 ? Hx('Say1ListingSaysOtherwise6yyc', "1 {listing} says otherwise") : Hx('SayListingsSayOtherwise9bg1', "{} {listings} say otherwise", n(f.homes.length))) + '</summary>'
    + f.homes.map(x => gaHomeRow(f, x, can)).join('')
    + (can ? '<p><input class="field" type="text" list="gahomelist" data-gahome="' + esc(f.handle) + '" placeholder="' + Hx('SayChooseAListing', "Choose {a listing}") + '"><input class="field" type="text" maxlength="' + longest('CharactersInAFactOfASkill') + '" data-gahomesays placeholder="' + Hx('SayWhatItSaysThere', "What it says there") + '"><button type="button" class="btn small line" data-gahomeadd="' + esc(f.handle) + '">' + Hx('SayAdd', "Add") + '</button></p>' : '') + '</details>');
  // the facts a skill works with: what each says in the whole space, where the listing itself says nothing else
  function gaFacts(r) {
    if (!r.facts.length) return '';
    return '<section class="gafacts"><h3>' + esc(W('SkillFacts')) + '</h3><p>' + Hx('SayWriteAndTheNameOfOneInASkillAndGenieAISaysWh4ahr', "Write @ and the name of one in {a skill}, and {Genie AI} says what stands here in its place, or on the {listing} itself where that says otherwise. Where nothing stands, the answer waits for a person.") + '</p>' + (r.can ? '<datalist id="gahomelist">' + ((ga.data || {}).listings || []).map(l => '<option value="' + esc(l.t) + '">' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</option>').join('') + '</datalist>' : '') + '<ul class="gatells">'
      + r.facts.map(f => '<li><span><b><a href="/@' + esc(f.handle) + '">' + esc(f.name) + '</a></b><small>@' + esc(f.handle) + (f.about ? ' · ' + esc(f.about) : '') + '</small></span>'
        + (r.can ? '<input class="field" type="text" maxlength="' + longest('CharactersInAFactOfASkill') + '" value="' + esc(f.value) + '" data-gafact="' + esc(f.handle) + '" data-was="' + esc(f.value) + '" aria-label="' + esc(f.name) + '">' : '<i class="skchip">' + (f.value ? esc(f.value) : Hx('SayNotSaid59ep', "not said")) + '</i>') + gaHomes(f, r.can) + '</li>').join('') + '</ul></section>';
  }
  // the skills a want can be given: the nearest first, read once somebody opens the list
  async function gaFill(sel) {
    if (sel.dataset.full) return; sel.dataset.full = '1';
    const r = await ask('/api/genieai/fits?space=' + encodeURIComponent(ga.data.space) + '&want=' + encodeURIComponent(sel.dataset.gaput)); if (!r || !r.ok) { delete sel.dataset.full; return; }
    const of = list => list.map(s => '<option value="' + esc(s.tag) + '">' + esc(s.name) + '</option>').join('');
    sel.insertAdjacentHTML('beforeend', (r.near.length ? '<optgroup label="' + Hx('SayTheNearest', "The nearest") + '">' + of(r.near) + '</optgroup>' : '') + (r.rest.length ? '<optgroup label="' + Hx('SayAllOthers', "All others") + '">' + of(r.rest) + '</optgroup>' : ''));
  }
  // what is said of a want: a skill for it, one taken out, a fact. It shows at once, and the wants are read again once it is written
  const gaPut = (body, says) => ({ says, stays: true, to: '/api/genieai', body: { ...body, space: ga.data.space }, yes: () => gaWants() });
  // a fact said for one listing more, chosen by its name
  function gaHome(btn) {
    const row = btn.closest('p'), pick = row.querySelector('[data-gahome]'), words = row.querySelector('[data-gahomesays]'), chosen = pick.value.trim(), says = words.value.trim(), l = ((ga.data || {}).listings || []).find(x => low(x.t) === low(chosen)), f = ((ga.wants || {}).facts || []).find(x => x.handle === btn.dataset.gahomeadd);
    if (!l) return toast(Tx('SayChooseAListingFromTheList', "Choose {a listing} from the list")); if (!says || !f) return toast(Tx('SayWriteSomethingFirst', "Write something first"));
    const line = drawnOf(gaHomeRow(f, { h: l.h, t: l.t, value: says }, true)).firstChild; ga.homes = f.handle;
    return tellAt({ on: 'fact/' + f.handle + '/' + l.h, ...gaPut({ do: 'fact', field: f.handle, value: says, homes: [l.h] }, Tx('SaySaved', "Saved")), show: is => { if (is) row.before(line); else line.remove(); pick.value = is ? '' : chosen; words.value = is ? '' : says; } });
  }
  const gaSure = v => v >= decides('PercentSureToAnswerByItself') ? ' good' : v >= decides('PercentSureThatIsLow') ? '' : ' warn';
  // what an answer stands on, a skill or the listing and the stay alone, and how sure it is; where there is none, a way to add a skill. Then what is left for a person
  const gaMeta = t => (t.reply ? (t.skill ? '<a class="skchip" href="/' + esc(t.skill.tag) + '">' + icon('book') + ' ' + esc(t.skill.name) + '</a>' : t.review ? '' : '<i class="skchip">' + pic('GenieAnsweredFromFacts') + ' ' + esc(W('GenieAnsweredFromFacts')) + '</i>') + '<i class="skchip' + gaSure(t.confidence) + '">' + Hx('SaySure1xk2', "{}% sure", n(t.confidence)) + '</i>'
      : '<i class="skchip warn">' + Hx('SayNothingAnswersThisYet', "Nothing answers this yet") + '</i>' + (((ga.data || {}).can || {}).teach ? '<button type="button" class="linkish" data-gaskill="' + esc(t.intent || t.asked) + '" data-want="' + esc(t.want ? t.want.tag : '') + '">' + Hx('SayAddASkillForIt', "Add {a skill} for it") + '</button>' : ''))
    + gaWant(t.want) + (t.intent ? '<small>' + esc(t.intent) + '</small>' : '');
  const gaLeft = t => (t.reply && t.person ? '<p class="galeft">' + pic('GenieWaitsForAPerson') + ' <span>' + esc(t.person) + '</span></p>' : '');
  const gaTurn = t => '<div class="gaturn"><div class="gamsg in"><p>' + gaText(t.asked) + '</p></div><div class="gamsg out' + (t.reply ? '' : ' none') + '"><p>' + gaText(t.reply || t.note || '') + '</p>' + gaLeft(t) + '<div class="gameta">' + gaMeta(t) + '</div>' + gaStands(t) + lawKept(t.law) + '</div></div>';
  /* What it asks whoever runs the space (apps/7704294.learns.js): a skill it learned from what guests were answered by a person, to read whole, change and approve, with the one it betters and those answers a press away; and
     a topic it was right about often enough to answer it alone */
  function gaLearned(r) {
    const l = r.learned || { skills: [], outs: [] }; if (!l.skills.length && !l.outs.length) return '';
    const field = (what, label, value, rows) => '<label><b>' + label + '</b>' + (rows ? '<textarea class="field" data-galf="' + what + '" rows="' + rows + '">' + esc(value) + '</textarea>' : '<input class="field" type="text" data-galf="' + what + '" value="' + esc(value) + '">') + '</label>';
    return '<ul class="galist galearn">' + l.outs.map(o => '<li class="gawait" data-gaout="' + esc(o.topic) + '"><p class="gawhead"><b>' + Hx('SayMayGenieAIAnswerThisAlone81gh', "May {Genie AI} answer this alone?") + '</b></p><p>' + gaWant({ tag: o.topic, name: o.name }) + ' ' + Hx('SayInTheLastDaysOfItsAnswersAboutThisWereLooked1l5o', "In the last {} days {} of its answers about this were looked at, and at least {} of 100 were right.", n(l.days), n(o.looked), n(l.right)) + ' <a href="' + esc(urlOf('geniescorecard')) + '">' + Hx('SayReadThem', "Read them") + '</a></p>'
        + '<label class="gasure"><span>' + Hx('SayItSendsItsAnswerToTheGuestByItselfWhenItIsAt8xbw', "It sends its answer to the {guest} by itself when it is at least") + '</span><input class="field" type="number" min="50" max="100" step="1" value="' + esc(o.sure) + '" data-gaoutsure><span>' + Hx('SaySure7c7f', "% sure") + '</span></label>'
        + '<p class="gawgo"><button type="button" class="btn small line" data-gaoutno>' + Hx('SayGoOnAskingMe', "Go on asking me") + '</button><button type="button" class="btn small" data-gaoutyes>' + icon('check') + ' ' + Hx('SayLetItAnswer', "Let it answer") + '</button></p></li>').join('')
      + l.skills.map(s => '<li class="gawait" data-galearned="' + esc(s.tag) + '" data-version="' + esc(s.version) + '"><p class="gawhead"><b>' + (s.was ? Hx('SayABetterSkillFromWhatYourGuestsWereAnswered5wh5', "A better {skill}, from what your {guests} were answered") : Hx('SayANewSkillFromWhatYourGuestsWereAnswered9psh', "A new {skill}, from what your {guests} were answered")) + '</b>' + gaWant(s.want) + '<small>' + esc(ago(s.time)) + '</small></p>'
        + '<p>' + (s.guests === 1 ? Hx('Say1GuestAskedAboutThis9ain', "1 {guest} asked about this.") : Hx('SayGuestsAskedAboutThis9a94', "{} {guests} asked about this.", n(s.guests))) + (s.why ? ' ' + esc(s.why) : '') + '</p>'
        + field('name', Hx('SayName', "Name"), s.name) + field('when', Hx('SayWhenItApplies', "When it applies"), s.when, 2) + field('how', Hx('SayWhatGenieSaysOrDoes5ey1', "What {Genie} says or does"), s.how, Math.min(14, 3 + Math.ceil(s.how.length / 90)))
        + (s.was ? '<details><summary>' + Hx('SayTheSkillToday45t1', "The {skill} today: {}", esc(s.was.name)) + '</summary><p class="dim">' + esc(s.was.when) + '</p><p class="galtext">' + gaText(s.was.how) + '</p></details>' : '')
        + '<details data-galcases><summary>' + Hx('SayWhatTheyAskedAndWhatTheyWereAnswered0nm8', "What they asked, and what they were answered") + '</summary><div><p class="dim">' + Hx('SayReading92hy', "Reading…") + '</p></div></details>'
        + '<p class="gawgo"><button type="button" class="btn small line" data-galno>' + Hx('SayNotASkill', "Not {a skill}") + '</button><button type="button" class="btn small" data-galyes>' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button></p></li>').join('') + '</ul>';
  }
  // the conversations it learned from, read when they are asked for
  document.addEventListener('toggle', async e => { const d = e.target; if (!d.dataset || d.dataset.galcases === undefined || !d.open || d.dataset.read) return; d.dataset.read = '1';
    const r = await ask('/api/genieai/learned?space=' + encodeURIComponent(ga.data.space) + '&skill=' + encodeURIComponent(d.closest('[data-galearned]').dataset.galearned)), at = d.lastElementChild; if (!at) return;
    at.innerHTML = !r || !r.ok ? '<p class="dim">' + esc((r && r.error) || Tx('SayThatCouldNotBeReadTryAgainInAMoment8e6z', "That could not be read. Try again in a moment")) + '</p>' : r.cases.map(c => '<div class="galcase"><p class="gawhead"><b>' + esc(c.listing) + '</b><small>' + esc(ago(c.time)) + '</small><a href="' + esc(chatHref('in:' + c.thread)) + '">' + Hx('SayOpenTheConversation', "Open the {conversation}") + '</a></p><div class="gamsg in"><p>' + gaText(c.asked) + '</p></div><div class="gamsg out"><p>' + gaText(c.answered) + '</p></div></div>').join(''); }, true);
  // what whoever runs the space says to one of them: it is gone from the list at once, and back where that is refused
  const gaSay = (li, body, says) => void goneTell(li, { says, to: '/api/genieai', body: { ...body, space: ga.data.space } });
  document.addEventListener('click', async e => {
    const out = e.target.closest && e.target.closest('[data-gaout]'), li = out || (e.target.closest && e.target.closest('[data-galearned]')); if (!li || !e.target.closest('button')) return; const is = k => !!e.target.closest('[data-' + k + ']'), name = (li.querySelector('.skchip') || {}).textContent || '';
    if (is('gaoutno')) return gaSay(li, { do: 'alone', topic: out.dataset.gaout, yes: false }, Tx('SayItGoesOnAskingYou', "It goes on asking you"));
    if (is('gaoutyes')) { const k = Number(li.querySelector('[data-gaoutsure]').value) || 0; if (await sure(Tx('SayLetGenieAIAnswerAloneAboutThis9ku0', "Let {Genie AI} answer alone about this?"), Tx('SayLetItAnswer', "Let it answer"), Tx('SayWhenItIsAtLeastSureItsAnswerGoesToTheGuestWi7ztb', "{}: when it is at least {}% sure, its answer goes to the {guest} with nobody reading it first. What comes under a rule still waits for you, and you take this back in {Genie Scorecard}.", name.trim(), n(k)))) gaSay(li, { do: 'alone', topic: out.dataset.gaout, yes: true, sure: k, confirmed: true }, Tx('SayItAnswersTheseAloneNow', "It answers these alone now")); return; }
    const of = { do: 'learned', skill: li.dataset.galearned, version: li.dataset.version }, val = k => li.querySelector('[data-galf="' + k + '"]').value.trim();
    if (is('galno')) return gaSay(li, { ...of, yes: false }, Tx('SaySetAsideTheSkillStaysAsItIs6lzg', "Set aside. The {skill} stays as it is"));
    if (is('galyes')) return gaSay(li, { ...of, yes: true, name: val('name'), when: val('when'), how: val('how') }, Tx('SayApprovedItIsInPlaceFromNowOn8j3q', "Approved. It is in place from now on"));
  });
  const gaWaiting = r => { const learned = gaLearned(r); return learned + (r.waiting.length || !learned ? gaDrafts(r) : ''); };
  function gaDrafts(r) {
    if (!r.waiting.length) return '<div class="empty"><b>' + Hx('SayNothingWaitsForYou', "Nothing waits for you") + '</b>' + (r.reader && r.reader.on ? Hx('SayEachNewMessageAndReviewOfAGuestOfAListingGen7ggd', "Each new {message} and {review} of {a guest} of {a listing} {Genie} is on for is read as it arrives. An answer no person has sent yet is listed here.") : Hx('SayGenieAIReadsNoGuestMessageByItselfYetHowItWo5qhe', "{Genie AI} reads no {guest} {message} by itself yet. How it works says how to turn that on.")) + '</div>';
    return '<ul class="galist">' + r.waiting.map(w => '<li class="gawait" data-gaw="' + esc(w.reading) + '"><p class="gawhead"><b>' + esc(w.page ? [w.title, pfDay(w.in) + ' → ' + pfDay(w.out)].filter(Boolean).join(', ') : w.home ? Tx('SaySomebodyInTheHome', "Somebody in the home") : w.title) + '</b>' + (w.page ? '<i class="skchip">' + pic('YourStay') + ' ' + Hx('SayTheirPage', "Their page") + '</i>' : w.home ? '<i class="skchip">' + pic('HomeCodes') + ' ' + esc(W('HomeCodes')) + '</i>' : w.text ? '<i class="skchip">' + Hx('SayText', "Text") + '</i>' : w.review ? '<i class="skchip">' + Hx('SayReview', "{Review}") + '</i>' : '') + (w.listing ? '<i class="skchip">' + esc(w.listing) + '</i>' : '') + '<small>' + esc(w.time ? ago(w.time) : '') + '</small>' + (w.page ? '<button type="button" class="linkish gawopen" data-pfbook="' + esc(w.stay) + '">' + Hx('SayOpenTheReservation', "Open the {reservation}") + '</button>' : w.home ? '' : '<a href="' + esc(chatHref('in:' + w.thread)) + '">' + (w.review ? Hx('SayOpenTheReview', "Open the {review}") : Hx('SayOpenTheConversation', "Open the {conversation}")) + '</a>') + '</p>'
      + '<div class="gamsg in"><p>' + gaText(w.asked) + '</p></div>'
      + '<p class="gameta">' + gaMeta(w) + '</p>' + gaStands(w) + lawKept(w.law) + gaLeft(w)
      + '<textarea class="field" data-gawtext rows="4"' + (r.can.answer ? '' : ' readonly') + ' maxlength="' + longest('CharactersInAMessage') + '" placeholder="' + esc(w.reply ? w.review ? Tx('SayTheAnswerToPublish', "The answer to publish") : Tx('SayTheAnswerToSend', "The answer to send") : w.note || Tx('SayWriteTheAnswerYourself', "Write the answer yourself")) + '">' + esc(w.reply || '') + '</textarea>'
      + (w.review && w.reply ? '<p class="hint">' + Hx('SayEveryoneReadsItBesideTheReviewCopyItAndPubli7q1j', "Everyone reads it beside the {review}. Copy it, and publish it where the {review} stands.") + '</p>' : '')
      + '<p class="gawgo"><span class="exsay" data-gawsay role="status" hidden></span>' + (r.can.answer ? '<button type="button" class="btn small line" data-gawdrop>' + Hx('SaySetAside', "Set aside") + '</button>' + (w.review ? '<button type="button" class="btn small" data-gawcopy>' + icon('copy') + ' ' + Hx('SayCopyTheAnswer', "Copy the answer") + '</button>' : '<button type="button" class="btn small" data-gawsend>' + icon('paper-plane') + ' ' + Hx('SaySendToTheGuest', "Send to the {guest}") + '</button>') : '') + '</p></li>').join('') + '</ul>';
  }
  function gaHow(r) {
    const p = r.spaces.find(x => x.handle === r.space) || {}, a = { on: false, sure: decides('PercentSureToAnswerByItself'), topics: [], ...r.auto };
    const reads = !r.reader && r.later ? '<p>' + Hx('SayItAnswersFromTheDayGenieIsOnForOneOfYourHome0ihz', "It answers from the day {Genie} is on for one of your homes, and that is in what {Genie} costs. To have it answer sooner, connect {an AI model} of your own in {Connectors}.") + '</p>' : !r.reader ? '<p>' + Hx('SayNoAIModelIsConnectedWithYourOwnKeyYetSoGenie859k', "No {AI model} is connected with your own key yet, so {Genie AI} cannot answer. Connect one in {Connectors}.") + '</p>'
      : r.reader.stops ? '<p class="bad">' + esc(r.reader.stops) + '</p>'
      : r.reader.included ? '<p><b>' + (r.reader.on ? Hx('SayOn2x70', "On.") : Hx('SayOff4w0k', "Off.")) + '</b> ' + (r.reader.on ? Hx('SayReadsEachNewMessageOfAGuestOfAListingGenieIs1f55', "{} reads each new {message} of {a guest} of {a listing} {Genie} is on for, once the {guest} has stopped writing, and writes an answer for you to look at. It is in what {Genie} costs, so you need no {AI model} of your own. Turn it off under {AI Features} in {AI Settings}.", esc(r.reader.name))
        : Hx('SayGenieAIReadsNoGuestMessageByItselfToStartItT31ud', "{Genie AI} reads no {guest} {message} by itself. To start it, turn on {Genie Guest Replies} under {AI Features} in {AI Settings}. It is in what {Genie} costs, so you need no {AI model} of your own. The chat here works either way.")) + '</p>'
      : r.reader.on ? '<p><b>' + Hx('SayOn2x70', "On.") + '</b> ' + Hx('SayReadsEachNewMessageOfAGuestOfAListingGenieIs870m', "{} reads each new {message} of {a guest} of {a listing} {Genie} is on for, once the {guest} has stopped writing, and each {review}, and {drafts} the answer. Each is one question to it, paid with your own key. Turn it off, or choose another {model}, under {AI Features} in {AI Settings}.", esc(r.reader.name)) + '</p>'
      : '<p><b>' + Hx('SayOff4w0k', "Off.") + '</b> ' + Hx('SayGenieAIReadsNoGuestMessageByItselfToStartItT0dad', "{Genie AI} reads no {guest} {message} by itself. To start it, turn on {Genie Guest Replies} under {AI Features} in {AI Settings} and choose the {model} that reads: each {message} is one question to it, paid with your own key. The chat here works either way.") + '</p>';
    const sends = r.can.set ? '<label class="skopt"><input type="checkbox" data-gaauto' + (a.on ? ' checked' : '') + '><span>' + Hx('SayGenieAISendsItsAnswerToTheGuestByItselfIn9xp5', "{Genie AI} sends its answer to the {guest} by itself in {}", (esc(p.name || ''))) + '</span></label>'
        + '<label class="gasure"><span>' + Hx('SayWhenItIsAtLeast0eyf', "when it is at least") + '</span><input class="field" type="number" min="50" max="100" step="1" value="' + esc(a.sure) + '" data-gasure><span>' + Hx('SaySure7c7f', "% sure") + '</span></label>'
        + '<p class="gawgo"><span class="exsay" id="gaautosay" role="status" hidden></span><button type="button" class="btn small" data-gaautosave>' + Hx('SaySave', "Save") + '</button></p>'
        + (a.on ? '' : '<p>' + (a.topics.length === 1 ? Hx('Say1TopicGoesOutAlone65ys', "1 topic goes out alone.") + ' ' : a.topics.length ? Hx('SayTopicsGoOutAlone2o7y', "{} topics go out alone.", n(a.topics.length)) + ' ' : '') + Hx('SaySaysHowOftenItWasRightTopicByTopicAndLetsOne7v48', "{} says how often it was right, topic by topic, and lets one topic out alone.", '<a href="' + esc(urlOf('geniescorecard')) + '">' + esc(W('GenieScorecard')) + '</a>') + '</p>')
      : '<p>' + (a.on ? Hx('SayOnInWhenItIsAtLeastSure6qod', "On in {}, when it is at least {}% sure.", (esc(p.name || '')), n(a.sure)) : Hx('SayOffIn1jgt', "Off in {}.", (esc(p.name || '')))) + ' ' + Hx('SayOnlyWhoeverRunsTheSpaceAndMembersWhoWereGive9kef', "Only whoever runs the {space}, and {members} who were given it, change this.") + '</p>';
    return '<div class="gahow"><section><h3>' + Hx('SayHowGenieAIAnswers468l', "How {Genie AI} answers") + '</h3><p>' + Hx('SayItReadsAGuestsMessageWorksOutWhatTheyWantAnd222n', "It reads {a guest}'s {message}, works out what they want, and looks for the one {skill} of this {space} that answers it, among those in force for the {listing}. Where one does, it writes the {reply} from that {skill} and from what is known of the {listing} and the stay, and says how sure it is. Where none does, it writes it from what is known alone, as far as that answers. The rest is left to a person.") + '</p>'
      + '<p>' + Hx('SayWhatItIsToldDependsOnTheGuestWhoeverAsksIsTo386q', "What it is told depends on the {guest}. Whoever asks is told what the {listing} says of itself, and the dates they asked about. {A guest} with a confirmed {reservation} is told that {reservation} and the address, until the stay is over. How to get in is told only shortly before a confirmed stay and until it ends.") + '</p><div id="gaalways"></div><p><a href="' + esc(urlOf('skills')) + '">' + Hx('SayOpenSkills9qlo', "Open {Skills}") + '</a></p></section>'
      + '<section><h3>' + esc(W('GenieRules')) + '</h3><p>' + Hx('SayWhateverASkillOrAFactSaysGenieAINeverBreaksO4yj0', "Whatever {a skill} or a fact says, {Genie AI} never breaks one of these. What comes under one waits for a person, and is never sent by itself.") + '</p><div id="garules"></div></section>'
      + '<section><h3>' + Hx('SayWhatElseItMayTellAGuest', "What else it may tell {a guest}") + '</h3><p>' + Hx('SayYourPMSKeepsMoreAboutAListingAndAReservation173w', "Your {PMS} keeps more about {a listing} and {a reservation} in its {custom fields}: some of it is written for {guests}, some of it is your team's own. {Genie AI} is told none of it until whoever runs the {space} says who may be told each field.") + '</p><div id="gatells"><p class="dim">' + Hx('SayReadingTheCustomFields28th', "Reading the {custom fields}…") + '</p></div></section>'
      + '<section><h3>' + Hx('SayReadingGuestsMessages5lhz', "Reading {guests}' {messages}") + '</h3>' + reads + '<p><a href="' + esc(urlOf('usage')) + '">' + Hx('SayOpenAISettings20ps', "Open {AI Settings}") + '</a></p></section>'
      + '<section><h3>' + Hx('SaySendingByItself', "Sending by itself") + '</h3><p>' + Hx('SayWithThisOnGenieAISendsItsAnswerToTheGuestIts9s74', "With this on, {Genie AI} sends its answer to the {guest} itself when {a skill}, or what is known of the {listing} and the stay, answers the {message}, nothing is left for a person to do, and it is at least as sure as you say. Everything else waits under {Waiting for you}. {A conversation} is never marked done by it.") + '</p>' + sends + '</section></div>';
  }
  // The custom fields of the space's connections, each with who Genie AI may tell it: read when How it works is opened
  const GA_TIERS = () => menuChoices('GenieMayTell').map(e => [e.key, e.name]);
  async function gaTells() {
    const space = ga.data && ga.data.space;      // (asked for as the view is drawn: its place on the page is looked for once the answer is here)
    if (!space) return;
    const r = await ask('/api/genieai/tells?space=' + encodeURIComponent(space));
    const now = $('gatells');
    if (!now || !ga.data || ga.data.space !== space) return;
    // what it tells in every space, each field under who is told: changed on Mench, by whoever may
    const always = $('gaalways'), names = new Map(GA_TIERS());
    if (always && r && r.always) always.innerHTML = '<ul class="gatells">' + r.always.map(a => '<li><span><b>' + esc(names.get(a.tier) || '') + '</b><small>' + (a.tier === 'near' ? Hx('SayFromDaysBefore774v', "From {} days before", n(r.near)) + ' · ' : '') + esc(a.fields.join(', ')) + '</small></span>'
      + (r.sets && a.handle ? '<a class="btn ghost small" href="/@' + esc(a.handle) + '">' + Hx('SayChange', "Change") + '</a>' : '') + '</li>').join('') + '</ul>';
    // the rules that beat every skill: those of every space, and this space's own
    const rules = $('garules'); if (rules && r && r.rules) rules.innerHTML = (r.rules.length ? '<ol class="garules">' + r.rules.map(x => '<li><a href="/' + esc(x.tag) + '">' + esc(x.says) + '</a>' + (x.own ? ' <small>' + Hx('SayOfThisSpaceAlone9m6k', "of this {space} alone") + '</small>' : '') + '</li>').join('') + '</ol>' : '<p class="dim">' + Hx('SayNothingHereYet', "Nothing here yet") + '</p>') + (r.can && r.rules.length ? '<p><button type="button" class="btn small line" data-garule>' + icon('plus') + ' ' + Hx('SayAddARuleOfThisSpace', "Add a rule of this {space}") + '</button></p>' : '');
    if (!r || !r.ok) { now.innerHTML = '<p class="dim">' + esc((r && r.error) || Tx('SayTheCustomFieldsCouldNotBeReadTryAgainInAMome88dj', "The {custom fields} could not be read. Try again in a moment")) + '</p>'; return; }
    if (!r.fields.length) { now.innerHTML = '<p class="dim">' + (r.can ? Hx('SayTheConnectionsOfThisSpaceBroughtInNoCustomFi8ml2', "The {connections} of this {space} brought in no {custom field} you can choose from here.") : Hx('SayNothingBesidesInThisSpaceOnlyWhoeverRunsTheS014c', "Nothing besides, in this {space}. Only whoever runs the {space}, and {members} who were given it, change this.")) + '</p>'; return; }
    const tiers = GA_TIERS(), row = f => '<li><span><b>' + esc(f.name) + '</b><small>' + esc(menuSay('GenieFieldOf', f.of === 'Reservations' ? 'Reservations' : 'Listings')) + (f.values === undefined ? '' : ' · ' + (f.values === 1 ? Hx('Say1HoldsAValue2nqr', "1 holds a value") : Hx('SayHoldAValue2wxz', "{} hold a value", n(f.values)))) + '</small></span>'
      + (r.can ? '<select class="field" data-gatell="' + esc(f.handle) + '" data-was="' + esc(f.tier) + '" aria-label="' + Hx('SayWhoIsTold2kvm', "Who is told {}", esc(f.name)) + '">' + tiers.map(([k, name]) => '<option value="' + k + '"' + (k === f.tier ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select>'
        : '<i class="skchip">' + esc((tiers.find(t => t[0] === f.tier) || tiers[0])[1]) + '</i>') + '</li>';
    now.innerHTML = '<ul class="gatells">' + r.fields.map(row).join('') + '</ul>' + (r.can ? '' : '<p class="dim">' + Hx('SayOnlyWhoeverRunsTheSpaceAndMembersWhoWereGive9kef', "Only whoever runs the {space}, and {members} who were given it, change this.") + '</p>');
  }
  // who is told a custom field, changed; telling anyone who asks is confirmed first
  async function gaTell(sel) {
    const field = sel.dataset.gatell, was = sel.dataset.was || 'off', tier = sel.value, li = sel.closest('li'), name = ((li && li.querySelector('b')) || {}).textContent || '';
    if (tier === 'anyone' && !(await sure(Tx('SayTellToAnyoneWhoAsks49o0', "Tell {} to anyone who asks?", name), Tx('SayTellAnyone', "Tell anyone"), Tx('SayWhoeverWritesAboutAListingOfThisSpaceBookedO0oum', "Whoever writes about {a listing} of this {space}, booked or not, can be told what this field holds for it.")))) { sel.value = was; return; }
    flipTell(sel, { stays: true, to: '/api/genieai', body: { do: 'tell', space: ga.data.space, field, tier, confirmed: tier === 'anyone' }, says: tier === 'off' ? Tx('SayGenieAINoLongerTellsIt6jkl', "{Genie AI} no longer tells it") : Tx('SayGenieAITellsItNow2w2b', "{Genie AI} tells it now") });
  }
  function gaFind(typed) {
    const r = ga.data, words = low(typed).split(/\s+/).filter(Boolean);
    if (!r || !words.length) return [];
    return r.listings.filter(l => (hay => words.every(w => hay.includes(w)))(low([l.t, l.address, l.parent].join(' ')))).slice(0, 30);
  }
  function gaOffer() {
    const box = $('galist'), q = $('gaq'); if (!box || !q) return;
    const found = gaFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    ga.hot = found.length ? Math.min(Math.max(ga.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="gao' + i + '" data-gapick="' + esc(l.h) + '"' + (i === ga.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No {listing} {Genie} is on for fits") + '</li>';
    if (ga.hot >= 0) q.setAttribute('aria-activedescendant', 'gao' + ga.hot); else q.removeAttribute('aria-activedescendant');
  }
  const gaKeep = () => { const t = $('gatext'); if (t) ga.text = t.value; };
  function gaPick(h) { gaKeep(); ga.listing = h; ga.stay = ''; ga.stays = null; render(); }
  const gaNote = (text, bad) => { const s = $('ganote'); if (s) s.innerHTML = '<span' + (bad ? ' class="bad"' : '') + '>' + text + '</span>'; };
  async function gaAsk() {
    if (ga.busy) return;
    gaKeep();
    const text = ga.text.trim();
    if (text.length < 2) return gaNote(esc(Tx('SayWriteWhatTheGuestAsks', "Write what the {guest} asks")), true);
    ga.busy = true; const go$ = $('gago'), box = $('gathread'); if (go$) go$.disabled = true;
    if (box) { if (!ga.turns.length) box.innerHTML = ''; box.insertAdjacentHTML('beforeend', '<div class="gaturn" id="gapending"><div class="gamsg in"><p>' + gaText(text) + '</p></div><div class="gamsg out wait"><p>' + Hx('SayGenieAIIsReading74kk', "{Genie AI} is reading…") + '</p></div></div>'); box.lastElementChild.scrollIntoView({ block: 'nearest' }); }
    const done = await post('/api/genieai', { do: 'ask', space: ga.data.space, listing: ga.listing, stay: ga.stay, chat: ga.chat, text }).catch(() => null);
    ga.busy = false; if (go$) go$.disabled = false;
    const wait = $('gapending');
    if (!done || !done.ok) { if (wait) wait.remove(); if (box && !ga.turns.length) render(); return gaNote(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true); }
    ga.chat = done.chat; ga.turns = [...ga.turns, done.turn]; ga.text = '';
    if (wait) wait.outerHTML = gaTurn(done.turn);
    const t = $('gatext'); if (t) { t.value = ''; t.focus(); }
    if (box && box.lastElementChild) box.lastElementChild.scrollIntoView({ block: 'nearest' });
  }
  // the answer to a guest goes out, or is set aside: its line is gone at once. Refused, it is there again, with why. One that goes to a guest is sent once, and never again by itself
  function gaAct(li, what) {
    const say = li.querySelector('[data-gawsay]'), box = li.querySelector('[data-gawtext]'), text = box ? box.value.trim() : '';
    const tell = (words, bad) => { if (say) { say.hidden = !words; say.className = 'exsay' + (bad ? ' bad' : ''); say.textContent = words; } };
    if (what === 'send' && !text) return tell(Tx('SayWriteTheAnswerFirst', "Write the answer first"), true);
    const send = what === 'send'; tell('');
    goneTell(li, { to: '/api/genieai', body: { do: what, reading: li.dataset.gaw, text }, again: !send, says: send ? '' : Tx('SaySetAside', "Set aside"), yes: () => { if (send) toast(Tx('SaySentToTheGuest', "Sent to the {guest}")); },
      no: r => { tell((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"), true); return true; } });
  }
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('.pf.ga')) return;
    if (e.target.id === 'gaq') { ga.hot = 0; gaOffer(); }
    else if (e.target.id === 'gatext') ga.text = e.target.value;
  });
  document.addEventListener('keydown', e => {
    if (e.target.id === 'gatext' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); return gaAsk(); }
    if (e.target.id !== 'gaq') return;
    const found = gaFind(e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; ga.hot = (ga.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; gaOffer(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[ga.hot]) gaPick(found[ga.hot].h); }
    else if (e.key === 'Escape') { const box = $('galist'); if (box) box.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', async e => {
    if (!e.target.closest || !document.querySelector('.pf.ga')) return;
    const chat = e.target.closest('[data-gachat]');
    if (chat) { e.preventDefault(); gaKeep(); ga.chat = chat.dataset.gachat; ga.turns = []; return render(); }
    if (e.target.closest('[data-ganew]')) { e.preventDefault(); ga.chat = ''; ga.turns = []; ga.text = ''; return render(); }
    const pick = e.target.closest('[data-gapick]');
    if (pick) { e.preventDefault(); return gaPick(pick.dataset.gapick); }
    if (e.target.closest('[data-gaclear]')) { gaKeep(); ga.listing = ''; ga.stay = ''; ga.stays = null; return render(); }
    const add = e.target.closest('[data-gaskill]');
    if (add) return late('skBegin', { draft: { name: '', when: add.dataset.want ? '' : add.dataset.gaskill, how: '' }, want: add.dataset.want || '', space: ga.space });      // New skill, for what the guest wanted, or with it as when it applies
    const write = e.target.closest('[data-gawrite]');
    if (write) return late('skBegin', { draft: { name: '', when: '', how: '' }, want: write.dataset.gawrite, space: ga.space });
    // a rule of this space alone: its words go on the first line
    if (e.target.closest('[data-garule]')) return composer({ fresh: true, atStart: true, called: W('GenieRules'), text: '\n@' + H('GenieRules') + '\n;@' + ga.data.space });
    const un = e.target.closest('[data-gaunput]');
    if (un) return void goneTell(un.parentElement, gaPut({ do: 'answers', want: un.dataset.want, skill: un.dataset.gaunput, off: true }, Tx('SayTakenOut', "Taken out")));
    const li = e.target.closest('[data-gaw]');
    if (li && e.target.closest('[data-gawsend]')) return gaAct(li, 'send');
    if (li && e.target.closest('[data-gawdrop]')) return gaAct(li, 'dismiss');
    if (li && e.target.closest('[data-gawcopy]')) return copyText(li.querySelector('[data-gawtext]').value.trim());      // a review is answered in public, where it stands
    const leave = e.target.closest('[data-galeave]');
    if (leave) { if (await sure(Tx('SayLeaveOut7xx3', "Leave {} out?", leave.dataset.name), Tx('SayLeaveItOut', "Leave it out"), Tx('SayGenieAnswersNoGuestOfThisSpaceByItAnyMoreItS2gkz', "{Genie} answers no {guest} of this {space} by it any more. It stands under this list, where you can put it back."))) goneTell(leave.parentElement, gaPut({ do: 'leave', skills: [leave.dataset.galeave] }, Tx('SayLeftOut', "Left out"))); return; }
    const back = e.target.closest('[data-gaback]'); if (back) return void goneTell(back.parentElement, gaPut({ do: 'leave', skills: [back.dataset.gaback], back: true }, Tx('SayBackInPlace', "Back in place")));
    const out = e.target.closest('[data-gahomeout]'); if (out) { ga.homes = out.dataset.of; return void goneTell(out.parentElement, gaPut({ do: 'fact', field: out.dataset.of, value: '', homes: [out.dataset.gahomeout] }, Tx('SayTakenOut', "Taken out"))); }
    const more = e.target.closest('[data-gahomeadd]'); if (more) return void gaHome(more);
    if (e.target.closest('[data-gaautosave]')) {
      const on = !!(document.querySelector('[data-gaauto]') || {}).checked, sureAt = Number((document.querySelector('[data-gasure]') || {}).value) || decides('PercentSureToAnswerByItself'), say = $('gaautosay');
      if (on && !(await sure(Tx('SayHaveGenieAIAnswerGuestsByItself18ik', "Have {Genie AI} answer {guests} by itself?"), Tx('SayTurnItOn', "Turn it on"), gaAutoNote(sureAt)))) return;
      const done = await post('/api/genieai', { do: 'auto', space: ga.data.space, on, sure: sureAt, confirmed: on }).catch(() => null);
      if (!done || !done.ok) { if (say) { say.hidden = false; say.className = 'exsay bad'; say.textContent = (done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); } return; }
      toast(on ? Tx('SayGenieAISendsByItselfNow4f60', "{Genie AI} sends by itself now") : Tx('SayGenieAISendsNothingByItselfNow7lyx', "{Genie AI} sends nothing by itself now"));
      return render();
    }
    if (!e.target.closest('.gacombo')) { const box = $('galist'); if (box) box.hidden = true; }
  });
  const gaAutoNote = sureAt => Tx('SayWhereASkillOrWhatIsKnownOfTheListingAndTheSt31td', "Where {a skill}, or what is known of the {listing} and the stay, answers the {message}, nothing is left for a person to do and it is at least {}% sure, its answer goes to the {guest} with nobody reading it first. Everything else still waits for you.", n(sureAt));
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-gaspace]')) { Object.assign(ga, { space: e.target.value, listing: '', stay: '', stays: null, chat: '', turns: [], text: '' }); render(); }
    else if (e.target.matches('[data-gastay]')) { ga.stay = e.target.value; const known = $('gaknown'); if (known && known.open) gaKnown(); }
    else if (e.target.matches('[data-gatell]')) gaTell(e.target);
    else if (e.target.matches('[data-gaput]')) { const s = e.target; if (s.value) flipTell(s, gaPut({ do: 'answers', want: s.dataset.gaput, skill: s.value }, Tx('SayGenieAIAnswersByItNow640o', "{Genie AI} answers by it now"))); }
    else if (e.target.matches('[data-gafact]')) { const f = e.target; ga.homes = f.dataset.home ? f.dataset.gafact : ga.homes; flipTell(f, gaPut({ do: 'fact', field: f.dataset.gafact, value: f.value, ...(f.dataset.home ? { homes: [f.dataset.home] } : {}) }, Tx('SaySaved', "Saved"))); }
  });
  for (const on of ['focusin', 'pointerdown']) document.addEventListener(on, e => { if (e.target.matches && e.target.matches('[data-gaput]')) gaFill(e.target); });
  document.addEventListener('submit', e => { if (e.target.id === 'gaask') { e.preventDefault(); gaAsk(); } });
