  /* Genie AI (Shervin, 16 December 2026, 1:44 am; apps/7704294.js): "a portal, similar to how you see a user interface for
     ChatGPT or Claude, where you have this chat interface". Three parts, a tab each:
       the chat          the member asks as a guest would, about a property of the project and, where they choose one, a
                         stay of it. Each answer says the skill it went by and how sure it is, or that no skill fits, with
                         a way to add one. A chat is kept, and the earlier ones are a press away
       waiting for you   Genie AI's answers to guests' messages that no person has sent yet: the message, what the guest
                         wants, the skill, the answer to change or send as it is, or to set aside
       how it works      who reads for the member, whether guests' messages are read by themselves (an AI feature of
                         theirs), and, for whoever runs the project, whether Genie AI sends by itself and how sure it must be */
  const ga = { project: '', tab: 'chat', listing: '', stay: '', stays: null, chat: '', turns: [], busy: false, data: null, hot: -1, text: '' };
  views.genieai = async () => {
    document.title = W('GenieAI') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/genieai?project=' + encodeURIComponent(ga.project) + (ga.chat ? '&chat=' + encodeURIComponent(ga.chat) : ''));
    if (!r || !r.ok) return appHead('GenieAI') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('GenieAI') + empty(Tx('SayGenieAIIsNotOnThisSiteYet4nrq', "Genie AI is not on this site yet"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    ga.data = r; ga.project = r.project;
    if (!r.projects.length) return appHead('GenieAI') + empty(Tx('SayNoTeamWithPropertiesYet', "No team with properties yet"), Tx('SayGenieAIAnswersForThePropertiesOfATeamThatGen5y9f', "Genie AI answers for the properties of a team that Genie is on for. Ask whoever runs this team to add you to it in Teams."));
    if (r.loading) setTimeout(() => { if (route()[0] === 'genieai' && !ga.busy && !ga.text) render(); }, 4000);
    if (r.chat) { ga.turns = r.chat.turns; if (r.chat.listing && r.listings.some(l => l.h === r.chat.listing)) { if (ga.listing !== r.chat.listing) ga.stays = null; ga.listing = r.chat.listing; ga.stay = r.chat.stay || ''; } }
    else if (ga.chat) { ga.chat = ''; ga.turns = []; }
    if (ga.listing && !r.listings.some(l => l.h === ga.listing)) { ga.listing = ''; ga.stay = ''; ga.stays = null; }
    if (ga.listing && ga.stays === null) gaStays();
    if (ga.tab === 'how') gaTells();
    const on = k => ' data-gatab="' + k + '"' + (ga.tab === k ? ' aria-current="page"' : '');
    // the tabs are the ledger's (@GenieAITabs, menus.js): its entries in the order of its followers, each under its own name
    const tabs = '<nav class="chips gatabs">' + menuChoices('GenieAITabs').map(e => '<a href="#"' + on(e.key) + '>' + esc(e.name) + (e.key === 'waiting' && r.waiting.length ? ' <i>' + n(r.waiting.length) + '</i>' : '') + '</a>').join('') + '</nav>';
    const pick = r.projects.length > 1 ? '<select class="field gaproj" data-gaproj aria-label="' + Hx('SayTeam', "Team") + '">' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.project ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '';
    return appHead('GenieAI') + '<div class="pf ex sk ga">' + tabs + (pick ? '<div class="gabar">' + pick + '</div>' : '') + (ga.tab === 'waiting' ? gaWaiting(r) : ga.tab === 'how' ? gaHow(r) : gaChat(r)) + '</div>';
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
    : '<select class="field" data-gastay aria-label="' + Hx('SayStay', "Stay") + '"><option value="">' + Hx('SaySomeoneWhoHasNotBooked', "Someone who has not booked") + '</option>' + ga.stays.map(s => '<option value="' + esc(s.h) + '"' + (s.h === ga.stay ? ' selected' : '') + '>' + esc((s.guest || s.code || Tx('SayAGuest', "A guest")) + ' ' + Tx('SayTo3o6n', "· {} to {}", gaDay(s.in), gaDay(s.out))) + '</option>').join('') + '</select>';
  function gaChat(r) {
    const where = ga.listing ? '<p class="exchosen"><span><b>' + esc(gaTitle(ga.listing)) + '</b><small>' + Hx('SayThePropertyTheGuestWritesAbout', "The property the guest writes about") + '</small></span><button type="button" class="btn small line" data-gaclear>' + Hx('SayChange', "Change") + '</button></p><div id="gastayat">' + gaStayPick() + '</div>'
        + '<details class="gaknown" id="gaknown"><summary>' + Hx('SayWhatGenieAIKnowsAboutIt9z7n', "What Genie AI knows about it") + '</summary><pre id="gaknowntext"></pre></details>'
      : '<div class="excombo gacombo">' + icon('search') + '<input class="field" id="gaq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="galist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your listings are being read…") : Tx('SayChooseThePropertyTheGuestWritesAbout', "Choose the property the guest writes about")) + '"><ul id="galist" class="exlist" role="listbox" hidden></ul></div>';
    const chats = r.chats.length ? '<nav class="chips gachats"><a href="#" data-ganew' + (ga.chat ? '' : ' aria-current="page"') + '>' + icon('plus') + ' ' + Hx('SayNewChat', "New chat") + '</a>' + r.chats.map(c => '<a href="#" data-gachat="' + esc(c.key) + '"' + (c.key === ga.chat ? ' aria-current="page"' : '') + ' title="' + esc(tmStamp(c.time)) + '">' + esc(c.title) + '</a>').join('') + '</nav>' : '';
    const intro = '<div class="gaintro"><b>' + Hx('SayAskAsAGuestWould', "Ask as a guest would") + '</b><span>' + Hx('SayGenieAIReadsYourMessageAsItReadsAGuestsItFin39i9', "Genie AI reads your message as it reads a guest's: it finds the skill of this team that answers it and writes the reply from that skill and from what is known of the property and the stay. Where no skill fits, it says so.") + '</span></div>';
    const who = r.reader ? '<span>' + Hx('SayAnsweredByWithYourOwnKey1ixz', "Answered by {}, with your own key", esc(r.reader.name)) + '</span>' : '<span class="bad">' + Hx('SayConnectAnAIAppWithYourOwnKeyFirstGenieAIAnsw7r05', "Connect an AI app with your own key first: Genie AI answers with it") + '</span>';
    return '<div class="gawhere">' + where + '</div>' + chats + '<div class="gathread" id="gathread">' + (ga.turns.length ? ga.turns.map(gaTurn).join('') : intro) + '</div>'
      + '<form class="gaask" id="gaask"><textarea class="field" id="gatext" rows="2" maxlength="2000" placeholder="' + Hx('SayWriteWhatAGuestWouldAsk', "Write what a guest would ask") + '">' + esc(ga.text) + '</textarea><button class="btn" type="submit" id="gago">' + icon('paper-plane') + ' ' + Hx('SayAsk', "Ask") + '</button></form>'
      + '<p class="ganote" id="ganote" role="status">' + who + (r.skills === 1 ? '<span>' + Hx('Say1SkillInThisTeam5i00', "1 skill in this team") + '</span>' : '<span>' + Hx('SaySkillsInThisTeam19a8', "{} skills in this team", n(r.skills)) + '</span>') + '</p>';
  }
  const gaSure = v => v >= 85 ? ' good' : v >= 60 ? '' : ' warn';
  function gaTurn(t) {
    const meta = t.skill ? '<a class="skchip" href="/' + esc(t.skill.tag) + '">' + icon('book') + ' ' + esc(t.skill.name) + '</a><i class="skchip' + gaSure(t.confidence) + '">' + Hx('SaySure1xk2', "{}% sure", n(t.confidence)) + '</i>'
      : '<i class="skchip warn">' + Hx('SayNoSkillAnswersThis', "No skill answers this") + '</i><button type="button" class="linkish" data-gaskill="' + esc(t.intent || t.asked) + '">' + Hx('SayAddASkillForIt', "Add a skill for it") + '</button>';
    return '<div class="gaturn"><div class="gamsg in"><p>' + skText(t.asked) + '</p></div><div class="gamsg out' + (t.skill ? '' : ' none') + '"><p>' + skText(t.reply) + '</p><div class="gameta">' + meta + (t.intent ? '<small>' + esc(t.intent) + '</small>' : '') + '</div></div></div>';
  }
  // Is it ready to send by itself? Said to whoever runs the team, from what people did with its drafts (apps/7704294.js record)
  function gaRecord(rec) {
    if (!rec) return '';
    return '<div class="garec' + (rec.ready ? ' good' : '') + '"><p><b>' + (rec.ready ? Hx('SayReady4yzl', "Ready.") : Hx('SayOfGoodDraftsSoFar2z7y', "{} of {} good drafts so far.", n(rec.good), n(rec.need.good))) + '</b> '
      + (rec.ready ? Hx('SayOfItsDraftsWereSentAsGenieAIWroteThemOfAllYo41j6', "{} of its drafts were sent as Genie AI wrote them, {}% of all your team handled. Whether it sends by itself from now on is yours to decide.", n(rec.good), n(rec.share))
        : Hx('SayADraftIsGoodWhenYourTeamSendsItAsGenieAIWrot1pte', "A draft is good when your team sends it as Genie AI wrote it. With {} good ones, and at least {}% of all your team handled, it is ready, and says so here and under Waiting for you.", n(rec.need.good), n(rec.need.share))) + '</p>'
      + (rec.handled ? '<p class="dim">' + Hx('SaySentAsWrittenChangedFirstSetAsideAnsweredAno9shc', "Sent as written: {}. Changed first: {}. Set aside: {}. Answered another way: {}.", n(rec.good), n(rec.edited), n(rec.aside), n(rec.passed)) + '</p>' : '')
      + (rec.skills.length ? '<details><summary>' + Hx('SayBySkill', "By skill") + '</summary><ul>' + rec.skills.map(x => '<li><a href="/' + esc(x.tag) + '">' + esc(x.name) + '</a><span>' + Hx('SayOfAsWritten9dlk', "{} of {} as written", n(x.good), n(x.handled)) + '</span></li>').join('') + '</ul></details>' : '') + '</div>';
  }
  function gaWaiting(r) {
    const ready = r.record && r.record.ready ? '<div class="garec good ganotice"><p><b>' + Hx('SayGenieAIIsReadyToSendByItself1d01', "Genie AI is ready to send by itself.") + '</b> ' + Hx('SayOfItsDraftsWentOutAsItWroteThem0fbl', "{} of its drafts went out as it wrote them.", n(r.record.good)) + '</p><button type="button" class="btn small" data-gatab="how">' + Hx('SayDecide', "Decide") + '</button></div>' : '';
    if (!r.waiting.length) return ready + '<div class="empty"><b>' + Hx('SayNothingWaitsForYou', "Nothing waits for you") + '</b>' + (r.reader && r.reader.on ? Hx('SayEachNewMessageAndReviewOfAGuestOfAPropertyGe4czk', "Each new message and review of a guest of a property Genie is on for is read as it arrives. An answer no person has sent yet is listed here.") : Hx('SayGenieAIReadsNoGuestMessageByItselfYetHowItWo5qhe', "Genie AI reads no guest message by itself yet. How it works says how to turn that on.")) + '</div>';
    // a guest's message is answered from here; a review is answered in public, where it stands: its draft is copied (Shervin, 22 December 2026, 1:18 pm: "Drafts for guest reviews")
    return ready + '<ul class="galist">' + r.waiting.map(w => { const review = w.kind === 'review', sure = '<i class="skchip' + gaSure(w.confidence) + '">' + Hx('SaySure1xk2', "{}% sure", n(w.confidence)) + '</i>'; return '<li class="gawait" data-gaw="' + esc(w.reading) + '"><p class="gawhead"><b>' + esc(w.title) + '</b>' + (review ? '<i class="skchip">' + Hx('SayReview', "Review") + '</i>' : w.kind === 'text' ? '<i class="skchip">' + Hx('SayText', "Text") + '</i>' : '') + (w.listing ? '<i class="skchip">' + esc(w.listing) + '</i>' : '') + '<small>' + esc(w.time ? ago(w.time) : '') + '</small><a href="' + esc(chatHref('in:' + w.thread)) + '">' + (review ? Hx('SayOpenTheReview', "Open the review") : Hx('SayOpenTheConversation', "Open the conversation")) + '</a></p>'
      + '<div class="gamsg in"><p>' + skText(w.asked) + '</p></div>'
      + '<p class="gameta">' + (w.skill ? '<a class="skchip" href="/' + esc(w.skill.tag) + '">' + icon('book') + ' ' + esc(w.skill.name) + '</a>' + sure : review && w.reply ? sure : '<i class="skchip warn">' + Hx('SayNoSkillAnswersThis', "No skill answers this") + '</i><button type="button" class="linkish" data-gaskill="' + esc(w.intent || w.asked) + '">' + Hx('SayAddASkillForIt', "Add a skill for it") + '</button>') + (w.intent ? '<small>' + esc(w.intent) + '</small>' : '') + '</p>'
      + '<textarea class="field" data-gawtext rows="4" maxlength="5000" placeholder="' + esc(w.reply ? Tx('SayTheAnswerToSend', "The answer to send") : w.note || Tx('SayWriteTheAnswerYourself', "Write the answer yourself")) + '">' + esc(w.reply || '') + '</textarea>'
      + '<p class="gawgo"><span class="exsay" data-gawsay role="status" hidden></span><button type="button" class="btn small line" data-gawdrop>' + Hx('SaySetAside', "Set aside") + '</button>'
      + (review ? '<button type="button" class="btn small" data-gawcopy>' + icon('copy') + ' ' + Hx('SayCopyTheReply', "Copy the reply") + '</button>' : '<button type="button" class="btn small" data-gawsend>' + icon('paper-plane') + ' ' + Hx('SaySendToTheGuest', "Send to the guest") + '</button>') + '</p></li>'; }).join('') + '</ul>';
  }
  function gaHow(r) {
    const p = r.projects.find(x => x.handle === r.project) || {}, a = r.auto || { on: false, sure: 85 };
    const reads = !r.reader ? '<p>' + Hx('SayNoAIAppIsConnectedWithYourOwnKeyYetSoGenieAI02vd', "No AI app is connected with your own key yet, so Genie AI cannot answer. Connect one in Connectors.") + '</p>'
      : r.reader.on ? '<p><b>' + Hx('SayOn2x70', "On.") + '</b> ' + Hx('SayReadsEachNewMessageOfAGuestOfAPropertyGenieI6blh', "{} reads each new message of a guest of a property Genie is on for, once the guest has stopped writing, and drafts the answer. Each message is one question to it, paid with your own key. Turn it off, or choose another model, under AI Features in AI Settings.", esc(r.reader.name)) + '</p>'
      : '<p><b>' + Hx('SayOff4w0k', "Off.") + '</b> ' + Hx('SayGenieAIReadsNoGuestMessageByItselfToStartItT0dad', "Genie AI reads no guest message by itself. To start it, turn on Genie Guest Replies under AI Features in AI Settings and choose the model that reads: each message is one question to it, paid with your own key. The chat here works either way.") + '</p>';
    const sends = r.can.set ? '<label class="skopt"><input type="checkbox" data-gaauto' + (a.on ? ' checked' : '') + '><span>' + Hx('SayGenieAISendsItsAnswerToTheGuestByItselfIn9xp5', "Genie AI sends its answer to the guest by itself in {}", (esc(p.name || ''))) + '</span></label>'
        + '<label class="gasure"><span>' + Hx('SayWhenItIsAtLeast0eyf', "when it is at least") + '</span><input class="field" type="number" min="50" max="100" step="1" value="' + esc(a.sure) + '" data-gasure><span>' + Hx('SaySure7c7f', "% sure") + '</span></label>'
        + '<p class="gawgo"><span class="exsay" id="gaautosay" role="status" hidden></span><button type="button" class="btn small" data-gaautosave>' + Hx('SaySave', "Save") + '</button></p>'
      : '<p>' + (a.on ? Hx('SayOnInWhenItIsAtLeastSure6qod', "On in {}, when it is at least {}% sure.", (esc(p.name || '')), n(a.sure)) : Hx('SayOffIn1jgt', "Off in {}.", (esc(p.name || '')))) + ' ' + Hx('SayOnlyWhoeverRunsTheTeamChangesThis81kt', "Only whoever runs the team changes this.") + '</p>';
    return '<div class="gahow"><section><h3>' + Hx('SayHowGenieAIAnswers468l', "How Genie AI answers") + '</h3><p>' + Hx('SayItReadsAGuestsMessageWorksOutWhatTheyWantAnd0zq3', "It reads a guest's message, works out what they want, and looks for the one skill of this team that answers it, among those in force for the property. Where one does, it writes the reply from that skill and from what is known of the property and the stay, and says how sure it is. Where none does, it writes nothing, and the conversation stays pending for a person.") + '</p>'
      + '<p>' + Hx('SayWhatItIsToldOfAStayDependsOnTheGuestWhatTheL71y3', "What it is told of a stay depends on the guest: what the listing says to anyone; a guest with a confirmed booking, their own booking and the address; and how to get in only from three days before a confirmed stay until it ends. A guest who only asked, or has yet to pay, is told the dates they asked about and no more.") + '</p><p><a href="' + esc(urlOf('skills')) + '">' + Hx('SayOpenSkills9qlo', "Open Skills") + '</a></p></section>'
      + '<section><h3>' + Hx('SayWhatElseItMayTellAGuest', "What else it may tell a guest") + '</h3><p>' + Hx('SayYourPMSKeepsMoreAboutAPropertyAndABookingInI8xzc', "Your PMS keeps more about a property and a booking in its custom fields: some of it is written for guests, some of it is your team's own. Genie AI is told none of it until whoever runs the team says who may be told each field.") + '</p><div id="gatells"><p class="dim">' + Hx('SayReadingTheCustomFields28th', "Reading the custom fields…") + '</p></div></section>'
      + '<section><h3>' + Hx('SayReadingGuestsMessages5lhz', "Reading guests' messages") + '</h3>' + reads + '<p><a href="' + esc(urlOf('usage')) + '">' + Hx('SayOpenAISettings20ps', "Open AI Settings") + '</a></p></section>'
      + '<section><h3>' + Hx('SaySendingByItself', "Sending by itself") + '</h3><p>' + Hx('SayWithThisOnGenieAISendsItsAnswerToTheGuestIts4pq3', "With this on, Genie AI sends its answer to the guest itself when a skill answers the message, nothing is left for a person to do, and it is at least as sure as you say. Everything else waits under Waiting for you. A conversation is never marked done by it.") + '</p>' + (r.can.set && !a.on ? gaRecord(r.record) : '') + sends + '</section></div>';
  }
  // The custom fields of the project's connections, each with who Genie AI may tell it: read when How it works is opened
  const GA_TIERS = () => menuChoices('GenieMayTell').map(e => [e.key, e.name]);
  async function gaTells() {
    const project = ga.data && ga.data.project;      // (asked for as the view is drawn: its place on the page is looked for once the answer is here)
    if (!project) return;
    const r = await ask('/api/genieai/tells?project=' + encodeURIComponent(project));
    const now = $('gatells');
    if (!now || !ga.data || ga.data.project !== project) return;
    if (!r || !r.ok) { now.innerHTML = '<p class="dim">' + esc((r && r.error) || Tx('SayTheCustomFieldsCouldNotBeReadTryAgainInAMome88dj', "The custom fields could not be read. Try again in a moment")) + '</p>'; return; }
    if (!r.fields.length) { now.innerHTML = '<p class="dim">' + (r.can ? Hx('SayTheConnectionsOfThisTeamBroughtInNoCustomFie942a', "The connections of this team brought in no custom field you can choose from here.") : Hx('SayNothingBesidesInThisTeamOnlyWhoeverRunsTheTe2gq2', "Nothing besides, in this team. Only whoever runs the team changes this.")) + '</p>'; return; }
    const tiers = GA_TIERS(), row = f => '<li><span><b>' + esc(f.name) + '</b><small>' + esc(menuSay('GenieFieldOf', f.of === 'Reservations' ? 'Reservations' : 'Listings')) + (f.values === undefined ? '' : ' · ' + (f.values === 1 ? Hx('Say1HoldsAValue2nqr', "1 holds a value") : Hx('SayHoldAValue2wxz', "{} hold a value", n(f.values)))) + '</small></span>'
      + (r.can ? '<select class="field" data-gatell="' + esc(f.handle) + '" data-was="' + esc(f.tier) + '" aria-label="' + Hx('SayWhoIsTold2kvm', "Who is told {}", esc(f.name)) + '">' + tiers.map(([k, name]) => '<option value="' + k + '"' + (k === f.tier ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select>'
        : '<i class="skchip">' + esc((tiers.find(t => t[0] === f.tier) || tiers[0])[1]) + '</i>') + '</li>';
    now.innerHTML = '<ul class="gatells">' + r.fields.map(row).join('') + '</ul>' + (r.can ? '' : '<p class="dim">' + Hx('SayOnlyWhoeverRunsTheTeamChangesThis81kt', "Only whoever runs the team changes this.") + '</p>');
  }
  // who is told a custom field, changed: said to the server at once; telling anyone who asks is confirmed first
  async function gaTell(sel) {
    const field = sel.dataset.gatell, was = sel.dataset.was || 'off', tier = sel.value, li = sel.closest('li'), name = ((li && li.querySelector('b')) || {}).textContent || '';
    if (tier === was) return;
    if (tier === 'anyone' && !(await sure(Tx('SayTellToAnyoneWhoAsks49o0', "Tell {} to anyone who asks?", name), Tx('SayTellAnyone', "Tell anyone"), Tx('SayWhoeverWritesAboutAPropertyOfThisTeamBookedO2gwi', "Whoever writes about a property of this team, booked or not, can be told what this field holds for it.")))) { sel.value = was; return; }
    sel.disabled = true;
    const done = await post('/api/genieai', { do: 'tell', project: ga.data.project, field, tier, confirmed: tier === 'anyone' }).catch(() => null);
    sel.disabled = false;
    if (!done || !done.ok) { sel.value = was; toast((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return; }
    sel.dataset.was = tier;
    toast(tier === 'off' ? Tx('SayGenieAINoLongerTellsIt6jkl', "Genie AI no longer tells it") : Tx('SayGenieAITellsItNow2w2b', "Genie AI tells it now"));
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
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No listing Genie is on for fits") + '</li>';
    if (ga.hot >= 0) q.setAttribute('aria-activedescendant', 'gao' + ga.hot); else q.removeAttribute('aria-activedescendant');
  }
  const gaKeep = () => { const t = $('gatext'); if (t) ga.text = t.value; };
  function gaPick(h) { gaKeep(); ga.listing = h; ga.stay = ''; ga.stays = null; render(); }
  const gaNote = (text, bad) => { const s = $('ganote'); if (s) s.innerHTML = '<span' + (bad ? ' class="bad"' : '') + '>' + text + '</span>'; };
  async function gaAsk() {
    if (ga.busy) return;
    gaKeep();
    const text = ga.text.trim();
    if (text.length < 2) return gaNote(esc(Tx('SayWriteWhatTheGuestAsks', "Write what the guest asks")), true);
    ga.busy = true; const go$ = $('gago'), box = $('gathread'); if (go$) go$.disabled = true;
    if (box) { if (!ga.turns.length) box.innerHTML = ''; box.insertAdjacentHTML('beforeend', '<div class="gaturn" id="gapending"><div class="gamsg in"><p>' + skText(text) + '</p></div><div class="gamsg out wait"><p>' + Hx('SayGenieAIIsReading74kk', "Genie AI is reading…") + '</p></div></div>'); box.lastElementChild.scrollIntoView({ block: 'nearest' }); }
    const done = await post('/api/genieai', { do: 'ask', project: ga.data.project, listing: ga.listing, stay: ga.stay, chat: ga.chat, text }).catch(() => null);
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
    toast(what === 'send' ? Tx('SaySentToTheGuest', "Sent to the guest") : Tx('SaySetAside', "Set aside"));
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
    if (add) { sk.draft = { name: '', when: add.dataset.gaskill, how: '' }; sk.form = true; sk.project = ga.project; return go(urlOf('skills')); }      // New skill, with what the guest wanted as when it applies
    const li = e.target.closest('[data-gaw]');
    if (li && e.target.closest('[data-gawsend]')) return gaAct(li, 'send');
    if (li && e.target.closest('[data-gawcopy]')) { const box = li.querySelector('[data-gawtext]'); return copyText(box ? box.value.trim() : ''); }
    if (li && e.target.closest('[data-gawdrop]')) return gaAct(li, 'dismiss');
    if (e.target.closest('[data-gaautosave]')) {
      const on = !!(document.querySelector('[data-gaauto]') || {}).checked, sureAt = Number((document.querySelector('[data-gasure]') || {}).value) || 85, say = $('gaautosay');
      if (on && !(await sure(Tx('SayHaveGenieAIAnswerGuestsByItself18ik', "Have Genie AI answer guests by itself?"), Tx('SayTurnItOn', "Turn it on"), gaAutoNote(sureAt)))) return;
      const done = await post('/api/genieai', { do: 'auto', project: ga.data.project, on, sure: sureAt, confirmed: on }).catch(() => null);
      if (!done || !done.ok) { if (say) { say.hidden = false; say.className = 'exsay bad'; say.textContent = (done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); } return; }
      toast(on ? Tx('SayGenieAISendsByItselfNow4f60', "Genie AI sends by itself now") : Tx('SayGenieAISendsNothingByItselfNow7lyx', "Genie AI sends nothing by itself now"));
      return render();
    }
    if (!e.target.closest('.gacombo')) { const box = $('galist'); if (box) box.hidden = true; }
  });
  const gaAutoNote = sureAt => Tx('SayWhereASkillAnswersTheMessageNothingIsLeftFor2viz', "Where a skill answers the message, nothing is left for a person to do and it is at least {}% sure, its answer goes to the guest with nobody reading it first. Everything else still waits for you.", n(sureAt));
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-gaproj]')) { Object.assign(ga, { project: e.target.value, listing: '', stay: '', stays: null, chat: '', turns: [], text: '' }); render(); }
    else if (e.target.matches('[data-gastay]')) { ga.stay = e.target.value; const known = $('gaknown'); if (known && known.open) gaKnown(); }
    else if (e.target.matches('[data-gatell]')) gaTell(e.target);
  });
  document.addEventListener('submit', e => { if (e.target.id === 'gaask') { e.preventDefault(); gaAsk(); } });
