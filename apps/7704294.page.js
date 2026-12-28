  /* Genie AI (apps/7704294.js): "a portal, similar to how you see an entity interface for ChatGPT or Claude, where you have this
     chat interface". Four parts, a tab each:
       the chat          the member asks as a guest would, about a property of the space and, where they choose one, a
                         stay of it. Each answer says the skill it went by, or that it is from the listing and the stay alone, how sure
                         it is and what is left for a person. Where nothing answers, it says so, with a way to add a skill. A chat is kept, and the earlier ones are a press away
       waiting for you   Genie AI's answers to guests' messages that no person has sent yet: the message, what the guest
                         wants, the skill, the answer to change or send as it is, or to set aside. Under them the drafts the
                         team wrote past, each beside what they wrote, for somebody to say which were as good
       what guests want  the tree of what guests want, each with the skill that answers it in the space, for whoever runs the space to
                         write one, choose one it has, or take one out; and the facts its skills work with (apps/7704294.wants.js)
       how it works      who reads for the member, whether guests' messages are read by themselves (an AI feature of
                         theirs), and, for whoever runs the space, how many of its drafts were good, whether Genie AI sends by
                         itself and how sure it must be */
  const ga = { space: '', tab: 'chat', listing: '', stay: '', stays: null, chat: '', turns: [], busy: false, data: null, hot: -1, text: '', wants: null };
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
    if (ga.tab === 'how') gaTells();
    if (ga.tab === 'wants') gaWants();
    const on = k => ' data-gatab="' + k + '"' + (ga.tab === k ? ' aria-current="page"' : '');
    // the tabs are the ledger's (@GenieAITabs, menus.js): its entries in the order of its followers, each under its own name
    const tabs = '<nav class="chips gatabs">' + menuChoices('GenieAITabs').map(e => '<a href="#"' + on(e.key) + '>' + esc(e.name) + (e.key === 'waiting' && r.waiting.length ? ' <i>' + n(r.waiting.length) + '</i>' : '') + '</a>').join('') + '</nav>';
    const pick = r.spaces.length > 1 ? '<select class="field gaspace" data-gaspace aria-label="' + Hx('SaySpace', "{Space}") + '">' + r.spaces.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '';
    return appHead('GenieAI') + '<div class="pf ex sk ga">' + tabs + (pick ? '<div class="gabar">' + pick + '</div>' : '') + (ga.tab === 'waiting' ? gaWaiting(r) : ga.tab === 'how' ? gaHow(r) : ga.tab === 'wants' ? '<div class="gawants" id="gawants">' + (ga.wants && ga.wants.space === r.space ? gaTree(ga.wants) : '<p class="dim">' + Hx('SayReading92hy', "Reading…") + '</p>') + '</div>' : gaChat(r)) + '</div>';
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
    const who = r.reader ? '<span>' + Hx('SayAnsweredByWithYourOwnKey1ixz', "Answered by {}, with your own key", esc(r.reader.name)) + '</span>' : '<span class="bad">' + Hx('SayConnectAnAIModelWithYourOwnKeyFirstGenieAIAn31m8', "Connect {an AI model} with your own key first: {Genie AI} answers with it") + '</span>';
    return '<div class="gawhere">' + where + '</div>' + chats + '<div class="gathread" id="gathread">' + (ga.turns.length ? ga.turns.map(gaTurn).join('') : intro) + '</div>'
      + '<form class="gaask" id="gaask"><textarea class="field" id="gatext" rows="2" maxlength="2000" placeholder="' + Hx('SayWriteWhatAGuestWouldAsk', "Write what {a guest} would ask") + '">' + esc(ga.text) + '</textarea><button class="btn" type="submit" id="gago">' + icon('paper-plane') + ' ' + Hx('SayAsk', "Ask") + '</button></form>'
      + '<p class="ganote" id="ganote" role="status">' + who + (r.skills === 1 ? '<span>' + Hx('Say1SkillInThisSpace8af9', "1 {skill} in this {space}") + '</span>' : '<span>' + Hx('SaySkillsInThisSpace86u7', "{} {skills} in this {space}", n(r.skills)) + '</span>') + '</p>';
  }
  // what the guest wants, as the tree has it
  const gaWant = w => (w ? '<a class="skchip" href="/' + esc(w.tag) + '">' + pic('GuestWants') + ' ' + esc(w.name) + '</a>' : '');
  /* What guests want: the tree, each with the skill that answers it in the space chosen, and the facts its skills work with. Read when the tab is opened, and again after a change */
  async function gaWants() {
    const space = ga.data && ga.data.space, r = space ? await ask('/api/genieai/wants?space=' + encodeURIComponent(space)) : null, at = $('gawants');
    if (!at || !ga.data || ga.data.space !== space) return;
    if (!r || !r.ok) { at.innerHTML = '<p class="dim">' + esc((r && r.error) || Tx('SayThatCouldNotBeReadTryAgainInAMoment8e6z', "That could not be read. Try again in a moment")) + '</p>'; return; }
    ga.wants = r; at.innerHTML = gaTree(r);
  }
  function gaTree(r) {
    if (!r.wants.length) return '<div class="empty"><b>' + Hx('SayNothingHereYet', "Nothing here yet") + '</b><span>' + Hx('SayAnIntentThatReferencesGuestWantsIsSomethingA66hy', "{An intent} that references @{@GuestWants} is something {a guest} may want.") + '</span></div>';
    const chip = (w, s) => '<span class="gawby"><a class="skchip' + (s.old ? ' soft' : '') + '" href="/' + esc(s.tag) + '">' + icon('book') + ' ' + esc(s.name) + '</a>' + (s.homes ? '<small>' + (s.homes === 1 ? Hx('SayFor1Listing3uhg', "for 1 {listing}") : Hx('SayForListings7r1n', "for {} {listings}", n(s.homes))) + '</small>' : s.old ? '<small>' + Hx('SayANewerOneAnswers61l4', "a newer one answers") + '</small>' : '')
      + (r.can && s.put ? '<button type="button" class="linkish" data-gaunput="' + esc(s.tag) + '" data-want="' + esc(w.tag) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", esc(s.name)) + '">×</button>' : '') + '</span>';
    const broad = w => w.group && !w.depth;                      // (a group at the top gathers wants, and is not answered by itself)
    const row = w => '<li class="gawrow' + (w.group ? ' top' : '') + '" style="--at:' + n(Math.min(w.depth, 4)) + '"><div class="gawish"><a href="/' + esc(w.tag) + '">' + esc(w.name) + '</a>' + (w.says ? '<small>' + esc(w.says) + '</small>' : '') + '</div>'
      + '<div class="gawdoes">' + w.by.map(s => chip(w, s)).join('') + (w.by.length ? '' : w.above ? '<small>' + Hx('SayByTheOneAbove49xi', "by the one above:") + '</small>' + chip(w, { ...w.above, put: false }) : broad(w) ? '' : '<small>' + Hx('SayNoSkillYet', "No {skill} yet") + '</small>')
      + (r.can && !w.by.length && !broad(w) ? '<select class="field" data-gaput="' + esc(w.tag) + '" aria-label="' + Hx('SayASkillYouHaveFor1l9g', "{A skill} you have, for {}", esc(w.name)) + '"><option value="">' + Hx('SayChooseOneYouHave', "Choose one you have") + '</option></select><button type="button" class="linkish" data-gawrite="' + esc(w.tag) + '">' + Hx('SayWriteOne', "Write one") + '</button>' : '') + '</div></li>';
    const leaves = r.wants.filter(w => !broad(w)), done = leaves.filter(w => w.by.length || w.above).length;
    return '<p class="gawsays">' + Hx('SayGenieAIFindsWhatAGuestWantsInThisListAndAnsw2mo5', "{Genie AI} finds what {a guest} wants in this list, and answers by the {skill} beside it. {A skill} for the {listing} itself comes before one for its building, and that before one for the whole {space}. Of two, the newer one answers.") + '</p>'
      + '<p class="gawsays"><b>' + Hx('SayOfHaveASkill0rtj', "{} of {} have {a skill}", n(done), n(leaves.length)) + '</b>' + (r.free.length ? ' · ' + (r.free.length === 1 ? Hx('Say1SkillOfThisSpaceAnswersNoneOfThemByNameAndI2z98', "1 {skill} of this {space} answers none of them by name, and is still looked through") : Hx('SaySkillsOfThisSpaceAnswerNoneOfThemByNameAndAr15sk', "{} {skills} of this {space} answer none of them by name, and are still looked through", n(r.free.length))) : '') + '</p>'
      + '<ul class="gawtree">' + r.wants.map(row).join('') + '</ul>' + gaFacts(r);
  }
  // the listings of which a fact says something else than of the whole space; for whoever runs the space, each to change or take out, and one more to add
  const gaHomes = (f, can) => (!f.homes.length && !can ? '' : '<details class="gahomes"' + (ga.homes === f.handle ? ' open' : '') + ' data-gahomes="' + esc(f.handle) + '"><summary>' + (!f.homes.length ? Hx('SaySayItForOneListing', "Say it for one {listing}") : f.homes.length === 1 ? Hx('Say1ListingSaysOtherwise6yyc', "1 {listing} says otherwise") : Hx('SayListingsSayOtherwise9bg1', "{} {listings} say otherwise", n(f.homes.length))) + '</summary>'
    + f.homes.map(x => '<p><span>' + esc(x.t || '@' + x.h) + '</span>' + (can ? '<input class="field" type="text" maxlength="500" value="' + esc(x.value) + '" data-gafact="' + esc(f.handle) + '" data-home="' + esc(x.h) + '" data-was="' + esc(x.value) + '" aria-label="' + esc(f.name + ', ' + x.t) + '"><button type="button" class="linkish" data-gahomeout="' + esc(x.h) + '" data-of="' + esc(f.handle) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", esc(x.t || x.h)) + '">×</button>' : '<i class="skchip">' + esc(x.value) + '</i>') + '</p>').join('')
    + (can ? '<p><input class="field" type="text" list="gahomelist" data-gahome="' + esc(f.handle) + '" placeholder="' + Hx('SayChooseAListing', "Choose {a listing}") + '"><input class="field" type="text" maxlength="500" data-gahomesays placeholder="' + Hx('SayWhatItSaysThere', "What it says there") + '"><button type="button" class="btn small line" data-gahomeadd="' + esc(f.handle) + '">' + Hx('SayAdd', "Add") + '</button></p>' : '') + '</details>');
  // the facts a skill works with: what each says in the whole space, where the listing itself says nothing else
  function gaFacts(r) {
    if (!r.facts.length) return '';
    return '<section class="gafacts"><h3>' + esc(W('SkillFacts')) + '</h3><p>' + Hx('SayWriteAndTheNameOfOneInASkillAndGenieAISaysWh4ahr', "Write @ and the name of one in {a skill}, and {Genie AI} says what stands here in its place, or on the {listing} itself where that says otherwise. Where nothing stands, the answer waits for a person.") + '</p>' + (r.can ? '<datalist id="gahomelist">' + ((ga.data || {}).listings || []).map(l => '<option value="' + esc(l.t) + '">' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</option>').join('') + '</datalist>' : '') + '<ul class="gatells">'
      + r.facts.map(f => '<li><span><b><a href="/@' + esc(f.handle) + '">' + esc(f.name) + '</a></b><small>@' + esc(f.handle) + (f.about ? ' · ' + esc(f.about) : '') + '</small></span>'
        + (r.can ? '<input class="field" type="text" maxlength="500" value="' + esc(f.value) + '" data-gafact="' + esc(f.handle) + '" data-was="' + esc(f.value) + '" aria-label="' + esc(f.name) + '">' : '<i class="skchip">' + (f.value ? esc(f.value) : Hx('SayNotSaid59ep', "not said")) + '</i>') + gaHomes(f, r.can) + '</li>').join('') + '</ul></section>';
  }
  // the skills a want can be given: the nearest first, read once somebody opens the list
  async function gaFill(sel) {
    if (sel.dataset.full) return; sel.dataset.full = '1';
    const r = await ask('/api/genieai/fits?space=' + encodeURIComponent(ga.data.space) + '&want=' + encodeURIComponent(sel.dataset.gaput)); if (!r || !r.ok) { delete sel.dataset.full; return; }
    const of = list => list.map(s => '<option value="' + esc(s.tag) + '">' + esc(s.name) + '</option>').join('');
    sel.insertAdjacentHTML('beforeend', (r.near.length ? '<optgroup label="' + Hx('SayTheNearest', "The nearest") + '">' + of(r.near) + '</optgroup>' : '') + (r.rest.length ? '<optgroup label="' + Hx('SayAllOthers', "All others") + '">' + of(r.rest) + '</optgroup>' : ''));
  }
  async function gaPut(body, done) {
    const r = await post('/api/genieai', { ...body, space: ga.data.space }).catch(() => null);
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return false; }
    toast(done); await gaWants(); return true;
  }
  // a fact said for one listing more, chosen by its name
  function gaHome(btn) {
    const row = btn.closest('p'), name = low(row.querySelector('[data-gahome]').value.trim()), says = row.querySelector('[data-gahomesays]').value.trim(), l = ((ga.data || {}).listings || []).find(x => low(x.t) === name);
    if (!l) return toast(Tx('SayChooseAListingFromTheList', "Choose {a listing} from the list")); if (!says) return toast(Tx('SayWriteSomethingFirst', "Write something first"));
    ga.homes = btn.dataset.gahomeadd; return gaPut({ do: 'fact', field: btn.dataset.gahomeadd, value: says, homes: [l.h] }, Tx('SaySaved', "Saved"));
  }
  const gaSure = v => v >= 85 ? ' good' : v >= 60 ? '' : ' warn';
  // what an answer stands on, a skill or the listing and the stay alone, and how sure it is; where there is none, a way to add a skill. Then what is left for a person
  const gaMeta = t => (t.reply ? (t.skill ? '<a class="skchip" href="/' + esc(t.skill.tag) + '">' + icon('book') + ' ' + esc(t.skill.name) + '</a>' : t.review ? '' : '<i class="skchip">' + pic('GenieAnsweredFromFacts') + ' ' + esc(W('GenieAnsweredFromFacts')) + '</i>') + '<i class="skchip' + gaSure(t.confidence) + '">' + Hx('SaySure1xk2', "{}% sure", n(t.confidence)) + '</i>'
      : '<i class="skchip warn">' + Hx('SayNothingAnswersThisYet', "Nothing answers this yet") + '</i><button type="button" class="linkish" data-gaskill="' + esc(t.intent || t.asked) + '" data-want="' + esc(t.want ? t.want.tag : '') + '">' + Hx('SayAddASkillForIt', "Add {a skill} for it") + '</button>')
    + gaWant(t.want) + (t.intent ? '<small>' + esc(t.intent) + '</small>' : '');
  const gaLeft = t => (t.reply && t.person ? '<p class="galeft">' + pic('GenieWaitsForAPerson') + ' <span>' + esc(t.person) + '</span></p>' : '');
  const gaTurn = t => '<div class="gaturn"><div class="gamsg in"><p>' + gaText(t.asked) + '</p></div><div class="gamsg out' + (t.reply ? '' : ' none') + '"><p>' + gaText(t.reply || t.note || '') + '</p>' + gaLeft(t) + '<div class="gameta">' + gaMeta(t) + '</div></div></div>';
  // the drafts the team wrote past, each beside what they wrote: read once this is opened, and again as somebody says how one was
  const gaPastBox = r => (r.reader && r.reader.on ? '<details class="gaknown" id="gapast"><summary>' + Hx('SayAnsweredWithoutItWasItsAnswerAsGood81y6', "Answered without it: was its answer as good?") + '</summary><p class="gawsays">' + Hx('SayOneOfYouAnsweredTheseInWordsOfYourOwnSayWhic6h4t', "One of you answered these in words of your own. Say which answers of {Genie AI} you would have sent as well: they count as good ones, and once there are enough, whoever runs the {space} is asked whether it may send by itself.") + '</p><ul class="galist" id="gapastlist"></ul></details>' : '');
  async function gaPast() {
    const space = ga.data && ga.data.space, at = $('gapastlist'); if (!space || !at) return;
    at.innerHTML = '<li class="dim">' + Hx('SayReading92hy', "Reading…") + '</li>';
    const r = await ask('/api/genieai/past?space=' + encodeURIComponent(space)), now = $('gapastlist'); if (!now || !ga.data || ga.data.space !== space) return;
    if (!r || !r.ok) { now.innerHTML = '<li class="dim">' + esc((r && r.error) || Tx('SayThatCouldNotBeReadTryAgainInAMoment8e6z', "That could not be read. Try again in a moment")) + '</li>'; return; }
    now.innerHTML = r.past.length ? r.past.map(x => '<li class="gawait" data-gap="' + esc(x.reading) + '"><p class="gawhead"><b>' + esc(x.title) + '</b><a href="' + esc(chatHref('in:' + x.thread)) + '">' + Hx('SayOpenTheConversation', "Open the {conversation}") + '</a></p>'
      + '<div class="gamsg in"><p>' + gaText(x.asked) + '</p></div><div class="gaduo"><div><b>' + Hx('SayOneOfYouWrote', "One of you wrote") + '</b><p>' + gaText(x.ours) + '</p></div><div><b>' + Hx('SayGenieAIWouldHaveSent21vg', "{Genie AI} would have sent") + '</b><p>' + gaText(x.reply) + '</p></div></div>'
      + '<p class="gameta">' + gaMeta(x) + '</p>' + gaLeft(x) + '<p class="gawgo"><button type="button" class="btn small line" data-gajudge="bad">' + Hx('SayNotGood', "Not good") + '</button><button type="button" class="btn small" data-gajudge="good">' + Hx('SayAsGood', "As good") + '</button></p></li>').join('')
      + (r.more ? '<li class="dim">' + (r.more === 1 ? Hx('Say1MoreOnceTheseAreDone5kqy', "1 more once these are done") : Hx('SayMoreOnceTheseAreDone2pbs', "{} more once these are done", n(r.more))) + '</li>' : '') : '<li class="dim">' + Hx('SayNoneLeftToLookAt', "None left to look at") + '</li>';
  }
  async function gaJudge(btn) {
    const li = btn.closest('[data-gap]'), both = [...li.querySelectorAll('[data-gajudge]')]; both.forEach(b => { b.disabled = true; });
    const done = await post('/api/genieai', { do: btn.dataset.gajudge, reading: li.dataset.gap }).catch(() => null); both.forEach(b => { b.disabled = false; });
    if (!done || !done.ok) { toast((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return; }
    const list = li.parentNode; li.remove(); if (!list.querySelector('[data-gap]')) gaPast();
  }
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'gapast' && e.target.open) gaPast(); }, true);
  const gaWaiting = r => (r.waiting.length ? gaWaits(r) : '<div class="empty"><b>' + Hx('SayNothingWaitsForYou', "Nothing waits for you") + '</b>' + (r.reader && r.reader.on ? Hx('SayEachNewMessageAndReviewOfAGuestOfAListingGen7ggd', "Each new {message} and {review} of {a guest} of {a listing} {Genie} is on for is read as it arrives. An answer no person has sent yet is listed here.") : Hx('SayGenieAIReadsNoGuestMessageByItselfYetHowItWo5qhe', "{Genie AI} reads no {guest} {message} by itself yet. How it works says how to turn that on.")) + '</div>') + gaPastBox(r);
  function gaWaits(r) {
    return '<ul class="galist">' + r.waiting.map(w => '<li class="gawait" data-gaw="' + esc(w.reading) + '"><p class="gawhead"><b>' + esc(w.page ? [w.title, pfDay(w.in) + ' → ' + pfDay(w.out)].filter(Boolean).join(', ') : w.title) + '</b>'
      + (w.page ? '<i class="skchip">' + pic('YourStay') + ' ' + Hx('SayTheirPage', "Their page") + '</i>' : w.review ? '<i class="skchip">' + Hx('SayReview', "{Review}") + '</i>' : w.text ? '<i class="skchip">' + Hx('SayText', "Text") + '</i>' : '') + (w.listing ? '<i class="skchip">' + esc(w.listing) + '</i>' : '') + '<small>' + esc(w.time ? ago(w.time) : '') + '</small>'
      + (w.page ? '<button type="button" class="gawopen" data-pfbook="' + esc(w.stay) + '">' + Hx('SayOpenTheReservation', "Open the {reservation}") + '</button>' : '<a href="' + esc(chatHref('in:' + w.thread)) + '">' + (w.review ? Hx('SayOpenTheReview', "Open the {review}") : Hx('SayOpenTheConversation', "Open the {conversation}")) + '</a>') + '</p>'
      + '<div class="gamsg in"><p>' + gaText(w.asked) + '</p></div>'
      + '<p class="gameta">' + gaMeta(w) + '</p>' + gaLeft(w)
      + '<textarea class="field" data-gawtext rows="4" maxlength="5000" placeholder="' + esc(w.reply ? w.review ? Tx('SayTheAnswerToPublish', "The answer to publish") : Tx('SayTheAnswerToSend', "The answer to send") : w.note || Tx('SayWriteTheAnswerYourself', "Write the answer yourself")) + '">' + esc(w.reply || '') + '</textarea>'
      + (w.review && w.reply ? '<p class="hint">' + Hx('SayEveryoneReadsItBesideTheReviewCopyItAndPubli7q1j', "Everyone reads it beside the {review}. Copy it, and publish it where the {review} stands.") + '</p>' : '')
      + '<p class="gawgo"><span class="exsay" data-gawsay role="status" hidden></span><button type="button" class="btn small line" data-gawdrop>' + Hx('SaySetAside', "Set aside") + '</button>' + (w.review ? '<button type="button" class="btn small" data-gawcopy>' + icon('copy') + ' ' + Hx('SayCopyTheAnswer', "Copy the answer") + '</button>' : '<button type="button" class="btn small" data-gawsend>' + icon('paper-plane') + ' ' + Hx('SaySendToTheGuest', "Send to the {guest}") + '</button>') + '</p></li>').join('') + '</ul>';
  }
  function gaHow(r) {
    const p = r.spaces.find(x => x.handle === r.space) || {}, a = r.auto || { on: false, sure: 85 }, d = r.record;
    // how its drafts did, while it only drafts: how many were good, of the ones it takes until whoever runs the space is asked; and the skills behind the ones that were not
    const did = !d ? '' : '<p><b>' + Hx('SayOfGoodAnswersSoFar118z', "{} of {} good answers so far.", n(d.good), n(d.need)) + '</b> ' + Hx('SayGoodIsOneThatWasSentAsGenieAIWroteItOrThatSo0637', "Good is one that was sent as {Genie AI} wrote it, or that somebody said was good. Once there are {}, whoever runs the {space} is asked whether it may send by itself.", n(d.need))
        + (d.changed + d.aside ? ' ' + Hx('SayChangedBeforeTheyWereSentSetAsideOrSaidNotTo9ek9', "Changed before they were sent: {}. Set aside, or said not to be good: {}.", n(d.changed), n(d.aside)) : '') + (d.skills.length ? ' ' + Hx('SayBehindThose40gn', "Behind those:") + ' ' + d.skills.map(s => (s.tag ? '<a href="/' + esc(s.tag) + '">' + esc(s.name) + '</a>' : esc(W('GenieAnsweredFromFacts'))) + ' (' + n(s.n) + ')').join(', ') : '') + '</p>';
    const reads = !r.reader ? '<p>' + Hx('SayNoAIModelIsConnectedWithYourOwnKeyYetSoGenie859k', "No {AI model} is connected with your own key yet, so {Genie AI} cannot answer. Connect one in {Connectors}.") + '</p>'
      : r.reader.on ? '<p><b>' + Hx('SayOn2x70', "On.") + '</b> ' + Hx('SayReadsEachNewMessageOfAGuestOfAListingGenieIs870m', "{} reads each new {message} of {a guest} of {a listing} {Genie} is on for, once the {guest} has stopped writing, and each {review}, and {drafts} the answer. Each is one question to it, paid with your own key. Turn it off, or choose another {model}, under {AI Features} in {AI Settings}.", esc(r.reader.name)) + '</p>'
      : '<p><b>' + Hx('SayOff4w0k', "Off.") + '</b> ' + Hx('SayGenieAIReadsNoGuestMessageByItselfToStartItT0dad', "{Genie AI} reads no {guest} {message} by itself. To start it, turn on {Genie Guest Replies} under {AI Features} in {AI Settings} and choose the {model} that reads: each {message} is one question to it, paid with your own key. The chat here works either way.") + '</p>';
    const sends = r.can.set ? '<label class="skopt"><input type="checkbox" data-gaauto' + (a.on ? ' checked' : '') + '><span>' + Hx('SayGenieAISendsItsAnswerToTheGuestByItselfIn9xp5', "{Genie AI} sends its answer to the {guest} by itself in {}", (esc(p.name || ''))) + '</span></label>'
        + '<label class="gasure"><span>' + Hx('SayWhenItIsAtLeast0eyf', "when it is at least") + '</span><input class="field" type="number" min="50" max="100" step="1" value="' + esc(a.sure) + '" data-gasure><span>' + Hx('SaySure7c7f', "% sure") + '</span></label>'
        + '<p class="gawgo"><span class="exsay" id="gaautosay" role="status" hidden></span><button type="button" class="btn small" data-gaautosave>' + Hx('SaySave', "Save") + '</button></p>'
      : '<p>' + (a.on ? Hx('SayOnInWhenItIsAtLeastSure6qod', "On in {}, when it is at least {}% sure.", (esc(p.name || '')), n(a.sure)) : Hx('SayOffIn1jgt', "Off in {}.", (esc(p.name || '')))) + ' ' + Hx('SayOnlyWhoeverRunsTheSpaceChangesThis13hy', "Only whoever runs the {space} changes this.") + '</p>';
    return '<div class="gahow"><section><h3>' + Hx('SayHowGenieAIAnswers468l', "How {Genie AI} answers") + '</h3><p>' + Hx('SayItReadsAGuestsMessageWorksOutWhatTheyWantAnd222n', "It reads {a guest}'s {message}, works out what they want, and looks for the one {skill} of this {space} that answers it, among those in force for the {listing}. Where one does, it writes the {reply} from that {skill} and from what is known of the {listing} and the stay, and says how sure it is. Where none does, it writes it from what is known alone, as far as that answers. The rest is left to a person.") + '</p>'
      + '<p>' + Hx('SayWhatItIsToldDependsOnTheGuestWhoeverAsksIsTo386q', "What it is told depends on the {guest}. Whoever asks is told what the {listing} says of itself, and the dates they asked about. {A guest} with a confirmed {reservation} is told that {reservation} and the address, until the stay is over. How to get in is told only shortly before a confirmed stay and until it ends.") + '</p><div id="gaalways"></div><p><a href="' + esc(urlOf('skills')) + '">' + Hx('SayOpenSkills9qlo', "Open {Skills}") + '</a></p></section>'
      + '<section><h3>' + Hx('SayWhatElseItMayTellAGuest', "What else it may tell {a guest}") + '</h3><p>' + Hx('SayYourPMSKeepsMoreAboutAListingAndAReservation173w', "Your {PMS} keeps more about {a listing} and {a reservation} in its {custom fields}: some of it is written for {guests}, some of it is your team's own. {Genie AI} is told none of it until whoever runs the {space} says who may be told each field.") + '</p><div id="gatells"><p class="dim">' + Hx('SayReadingTheCustomFields28th', "Reading the {custom fields}…") + '</p></div></section>'
      + '<section><h3>' + Hx('SayReadingGuestsMessages5lhz', "Reading {guests}' {messages}") + '</h3>' + reads + '<p><a href="' + esc(urlOf('usage')) + '">' + Hx('SayOpenAISettings20ps', "Open {AI Settings}") + '</a></p></section>'
      + '<section><h3>' + Hx('SaySendingByItself', "Sending by itself") + '</h3><p>' + Hx('SayWithThisOnGenieAISendsItsAnswerToTheGuestIts9s74', "With this on, {Genie AI} sends its answer to the {guest} itself when {a skill}, or what is known of the {listing} and the stay, answers the {message}, nothing is left for a person to do, and it is at least as sure as you say. Everything else waits under {Waiting for you}. {A conversation} is never marked done by it.") + '</p>' + did + sends + '</section>'
      // the page of each guest (apps/7966811.js), which hears the press itself
      + (r.pages === undefined ? '' : '<section><h3>' + Hx('SayAPageForEachGuest', "A page for each {guest}") + '</h3><p>' + Hx('SayEachGuestWithAConfirmedReservationCanHaveAPa5vzd', "Each {guest} with a confirmed {reservation} can have a page of their own, with no account: their stay, how to get in shortly before it, what the {listing} says, and {Genie AI} to ask. It opens by a private link alone, which stands in the window of their {reservation} for you to send. What they ask there is answered as their {messages} are: at once where sending by itself is on, and otherwise once one of you sends it. Each question is one question to your {model}.") + '</p>'
        + (r.can.set ? '<label class="skopt"><input type="checkbox" data-yson="' + esc(r.space) + '"' + (r.pages ? ' checked' : '') + '><span>' + Hx('SayEachGuestOfHasAPage1ked', "Each {guest} of {} has a page", esc(p.name || '')) + '</span></label>' : '<p>' + (r.pages ? Hx('SayOnIn995c', "On in {}.", esc(p.name || '')) : Hx('SayOffIn1jgt', "Off in {}.", esc(p.name || ''))) + ' ' + Hx('SayOnlyWhoeverRunsTheSpaceChangesThis13hy', "Only whoever runs the {space} changes this.") + '</p>') + '</section>') + '</div>';
  }
  // The custom fields of the space's connections, each with who Genie AI may tell it: read when How it works is opened
  const GA_TIERS = () => menuChoices('GenieMayTell').map(e => [e.key, e.name]);
  async function gaTells() {
    const space = ga.data && ga.data.space;      // (asked for as the view is drawn: its place on the page is looked for once the answer is here)
    if (!space) return;
    const r = await ask('/api/genieai/tells?space=' + encodeURIComponent(space));
    const now = $('gatells');
    if (!now || !ga.data || ga.data.space !== space) return;
    // what it tells in every space, each field under who is told: changed on the ledger, by whoever may
    const always = $('gaalways'), names = new Map(GA_TIERS());
    if (always && r && r.always) always.innerHTML = '<ul class="gatells">' + r.always.map(a => '<li><span><b>' + esc(names.get(a.tier) || '') + '</b><small>' + (a.tier === 'near' ? Hx('SayFromDaysBefore774v', "From {} days before", n(r.near)) + ' · ' : '') + esc(a.fields.join(', ')) + '</small></span>'
      + (r.sets && a.handle ? '<a class="btn ghost small" href="/@' + esc(a.handle) + '">' + Hx('SayChange', "Change") + '</a>' : '') + '</li>').join('') + '</ul>';
    if (!r || !r.ok) { now.innerHTML = '<p class="dim">' + esc((r && r.error) || Tx('SayTheCustomFieldsCouldNotBeReadTryAgainInAMome88dj', "The {custom fields} could not be read. Try again in a moment")) + '</p>'; return; }
    if (!r.fields.length) { now.innerHTML = '<p class="dim">' + (r.can ? Hx('SayTheConnectionsOfThisSpaceBroughtInNoCustomFi8ml2', "The {connections} of this {space} brought in no {custom field} you can choose from here.") : Hx('SayNothingBesidesInThisSpaceOnlyWhoeverRunsTheS2ylt', "Nothing besides, in this {space}. Only whoever runs the {space} changes this.")) + '</p>'; return; }
    const tiers = GA_TIERS(), row = f => '<li><span><b>' + esc(f.name) + '</b><small>' + esc(menuSay('GenieFieldOf', f.of === 'Reservations' ? 'Reservations' : 'Listings')) + (f.values === undefined ? '' : ' · ' + (f.values === 1 ? Hx('Say1HoldsAValue2nqr', "1 holds a value") : Hx('SayHoldAValue2wxz', "{} hold a value", n(f.values)))) + '</small></span>'
      + (r.can ? '<select class="field" data-gatell="' + esc(f.handle) + '" data-was="' + esc(f.tier) + '" aria-label="' + Hx('SayWhoIsTold2kvm', "Who is told {}", esc(f.name)) + '">' + tiers.map(([k, name]) => '<option value="' + k + '"' + (k === f.tier ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select>'
        : '<i class="skchip">' + esc((tiers.find(t => t[0] === f.tier) || tiers[0])[1]) + '</i>') + '</li>';
    now.innerHTML = '<ul class="gatells">' + r.fields.map(row).join('') + '</ul>' + (r.can ? '' : '<p class="dim">' + Hx('SayOnlyWhoeverRunsTheSpaceChangesThis13hy', "Only whoever runs the {space} changes this.") + '</p>');
  }
  // who is told a custom field, changed: said to the server at once; telling anyone who asks is confirmed first
  async function gaTell(sel) {
    const field = sel.dataset.gatell, was = sel.dataset.was || 'off', tier = sel.value, li = sel.closest('li'), name = ((li && li.querySelector('b')) || {}).textContent || '';
    if (tier === was) return;
    if (tier === 'anyone' && !(await sure(Tx('SayTellToAnyoneWhoAsks49o0', "Tell {} to anyone who asks?", name), Tx('SayTellAnyone', "Tell anyone"), Tx('SayWhoeverWritesAboutAListingOfThisSpaceBookedO0oum', "Whoever writes about {a listing} of this {space}, booked or not, can be told what this field holds for it.")))) { sel.value = was; return; }
    sel.disabled = true;
    const done = await post('/api/genieai', { do: 'tell', space: ga.data.space, field, tier, confirmed: tier === 'anyone' }).catch(() => null);
    sel.disabled = false;
    if (!done || !done.ok) { sel.value = was; toast((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return; }
    sel.dataset.was = tier;
    toast(tier === 'off' ? Tx('SayGenieAINoLongerTellsIt6jkl', "{Genie AI} no longer tells it") : Tx('SayGenieAITellsItNow2w2b', "{Genie AI} tells it now"));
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
  async function gaAct(li, what) {
    const say = li.querySelector('[data-gawsay]'), box = li.querySelector('[data-gawtext]'), text = box ? box.value.trim() : '';
    const tell = (words, bad) => { if (say) { say.hidden = !words; say.className = 'exsay' + (bad ? ' bad' : ''); say.textContent = words; } };
    if (what === 'send' && !text) return tell(Tx('SayWriteTheAnswerFirst', "Write the answer first"), true);
    li.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const done = await post('/api/genieai', { do: what, reading: li.dataset.gaw, text }).catch(() => null);
    if (!done || !done.ok) { li.querySelectorAll('button').forEach(b => { b.disabled = false; }); return tell((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"), true); }
    toast(what === 'send' ? Tx('SaySentToTheGuest', "Sent to the {guest}") : Tx('SaySetAside', "Set aside"));
    render();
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
    const tab = e.target.closest('[data-gatab]');
    if (tab) { e.preventDefault(); gaKeep(); ga.tab = tab.dataset.gatab; return render(); }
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
    const un = e.target.closest('[data-gaunput]');
    if (un) { un.disabled = true; if (!(await gaPut({ do: 'answers', want: un.dataset.want, skill: un.dataset.gaunput, off: true }, Tx('SayTakenOut', "Taken out")))) un.disabled = false; return; }
    const li = e.target.closest('[data-gaw]');
    if (li && e.target.closest('[data-gawsend]')) return gaAct(li, 'send');
    if (li && e.target.closest('[data-gawcopy]')) return copyText(li.querySelector('[data-gawtext]').value.trim());      // a review is answered in public, where it stands
    const says = e.target.closest('[data-gajudge]'); if (says) return gaJudge(says);
    const out = e.target.closest('[data-gahomeout]'); if (out) { ga.homes = out.dataset.of; return gaPut({ do: 'fact', field: out.dataset.of, value: '', homes: [out.dataset.gahomeout] }, Tx('SaySaved', "Saved")); }
    const more = e.target.closest('[data-gahomeadd]'); if (more) return gaHome(more);
    if (li && e.target.closest('[data-gawdrop]')) return gaAct(li, 'dismiss');
    if (e.target.closest('[data-gaautosave]')) {
      const on = !!(document.querySelector('[data-gaauto]') || {}).checked, sureAt = Number((document.querySelector('[data-gasure]') || {}).value) || 85, say = $('gaautosay');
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
    else if (e.target.matches('[data-gaput]')) { const s = e.target; if (s.value) { s.disabled = true; gaPut({ do: 'answers', want: s.dataset.gaput, skill: s.value }, Tx('SayGenieAIAnswersByItNow640o', "{Genie AI} answers by it now")).then(ok => { if (!ok) { s.disabled = false; s.value = ''; } }); } }
    else if (e.target.matches('[data-gafact]')) { const f = e.target; ga.homes = f.dataset.home ? f.dataset.gafact : ga.homes; if (f.value.trim() !== f.dataset.was) gaPut({ do: 'fact', field: f.dataset.gafact, value: f.value, ...(f.dataset.home ? { homes: [f.dataset.home] } : {}) }, Tx('SaySaved', "Saved")).then(ok => { if (!ok) f.value = f.dataset.was; }); }
  });
  for (const on of ['focusin', 'pointerdown']) document.addEventListener(on, e => { if (e.target.matches && e.target.matches('[data-gaput]')) gaFill(e.target); });
  document.addEventListener('submit', e => { if (e.target.id === 'gaask') { e.preventDefault(); gaAsk(); } });
