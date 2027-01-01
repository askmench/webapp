  /* Send to a List (apps/7817951.js): an intent goes out as a newsletter or a text to a space its writer runs or a list they made. From the dropdown of an intent, for whoever wrote it: whom, how, who gets it and who does not and why, and what
     they read, all before anything goes. While the window is open it says how far a sending is. */
  const tl = { tag: '', d0: null, list: '', by: 'email', address: null, look: null, said: '', ask: 0, timer: 0 };
  const tlPeople = v => v === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", n(v));
  // who did not get a sending, by why, each by name; and of a text what Twilio said of it
  const tlMissed = x => { const all = x.not || []; return !all.length ? '' : '<details class="tlmiss"><summary>' + Hx('SayDidNotGetIt698c', "{} did not get it", tlPeople(all.reduce((a, r) => a + r.n, 0))) + '</summary><ul>' + all.map(r => '<li>' + esc(menuSay('NotReached', r.why, n(r.n))) + ': ' + r.names.map(u => '<a class="u" href="/@' + esc(u.handle) + '">' + esc(u.name) + '</a>' + (u.said ? ' <span class="dim">(' + esc(u.said) + ')</span>' : '')).join(', ') + (r.n > r.names.length ? ' ' + Hx('SayAndMore9k2r', "and {} more", n(r.n - r.names.length)) : '') + '</li>').join('') + '</ul></details>'; };
  // how many of its texts arrived, and of how many Twilio has not said it yet
  const tlArrived = x => { const lost = (x.not || []).filter(r => r.why === 'lost').reduce((a, r) => a + r.n, 0); return x.arrived === undefined || !x.sent ? '' : ' · ' + (x.arrived >= x.sent ? (lost ? Hx('SayArrivedDidNot4ews', "{} arrived, {} did not", n(x.arrived), n(lost)) : Hx('SayAllArrived9flq', "all arrived")) : Hx('SayArrivedNotConfirmedYet4gxd', "{} arrived, {} not confirmed yet", n(x.arrived), n(x.sent - x.arrived))); };
  const tlSent = x => '<li><span><b>' + esc(menuSay('SendToListWays', x.by)) + '</b> ' + (x.list ? '<a class="u" href="/@' + esc(x.list.handle) + '">' + esc(x.list.name) + '</a>' : '') + '<small class="dim">' + esc(new Date(x.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + ' · ' + esc(menuSay('SendToListStates', x.state)) + tlArrived(x) + '</small>' + tlMissed(x) + '</span>'
    + '<span class="tln"><b>' + n(x.sent) + '</b> / ' + n(x.people) + '</span>' + (x.state === 'going' ? '<button type="button" class="btn small line" data-tlturn="stop" data-id="' + esc(x.id) + '">' + Hx('SayStop', "Stop") + '</button>' : ['stopped', 'unsaid', 'failing', 'noway'].includes(x.state) ? '<button type="button" class="btn small line" data-tlturn="on" data-id="' + esc(x.id) + '">' + Hx('SaySendToTheRest', "Send to the rest") + '</button>' : '') + '</li>';
  const tlFound = () => { const r = tl.look; if (!r) return tl.list ? '<p class="dim">' + icon('spinner') + ' ' + Hx('SayLookingWhoGetsIt0yto', "Looking who gets it…") + '</p>' : '';
    const not = Object.entries(r.not || {}).map(([k, v]) => '<li>' + esc(menuSay('NotReached', k, n(v))) + '</li>').join('');
    return '<div class="tlwho"><p><b>' + Hx('SayItGoesToOf2n32', "It goes to {} of {}", tlPeople(r.get), n(r.people)) + '</b></p>' + (r.from ? '<p class="dim">' + Hx('SayItGoesOutFrom0toi', "It goes out from {}.", esc(r.from)) + '</p>' : '') + (not ? '<ul>' + not + '</ul>' : '')
      + (r.over ? '<p class="err">' + Hx('SayTheListIsLongerThanOneSendingGoesToMorePeopl0gtc', "The list is longer than one sending goes to: {} more people are left out.", n(r.over)) + '</p>' : '')
      + (r.by === 'email' && r.get > tl.d0.first ? '<p class="dim">' + (tl.d0.keeps ? Hx('SayTheFirstGoNowTheRestFollowTenMinutesLaterOnc6y7a', "The first {} go now. The rest follow ten minutes later, once Amazon has said which addresses took no mail.", n(tl.d0.first)) : Hx('SayOnlyTheFirstGoAmazonDoesNotSayYetWhoseAddres1iyl', "Only the first {} go: Amazon does not say yet whose address takes no mail. Have it keep them, on the Amazon connection in {}, and the rest can follow.", n(tl.d0.first), '<a class="u" href="' + urlOf('pms') + '">' + esc(W(APP_VIEWS.pms)) + '</a>')) + '</p>' : '') + '</div>'
      + (r.by === 'email' ? fl('tladdr', Tx('SayYourPostalAddress', "Your postal address"), '<input class="field" id="tladdr" maxlength="' + longest('CharactersInAValue') + '" value="' + esc(tl.address === null ? r.address : tl.address) + '" autocomplete="street-address">', Hx('SayItStandsAtTheFootOfTheEmailTheLawAsksForOneI1gtj', "It stands at the foot of the email. The law asks for one in Canada and the United States.")) : '')
      + '<details class="tlreads"><summary>' + (r.by === 'email' ? Hx('SayWhatTheyRead', "What they read") : r.parts === 1 ? Hx('SayWhatTheyReadOneTextEach5g0f', "What they read, one text each") : Hx('SayWhatTheyReadTextsEach0wpn', "What they read, {} texts each", n(r.parts))) + '</summary>' + (r.subject ? '<p><b>' + esc(r.subject) + '</b></p>' : '') + '<pre>' + esc(r.words) + '</pre>' + (r.each ? '<p class="dim small">' + Hx('SayTheEmailOrPhoneNumberInItIsYoursHereEachPers5e5r', "The email or phone number in it is yours here. Each person reads their own, and a line for one they do not have is left out.") + '</p>' : '') + '</details>'; };
  const tlGroup = (label, rows) => rows.length ? '<optgroup label="' + label + '">' + rows.map(x => '<option value="' + x.id + '"' + (String(x.id) === tl.list ? ' selected' : '') + '>' + esc(x.name) + (x.n ? ' (' + n(x.n) + ')' : '') + '</option>').join('') + '</optgroup>' : '';
  function tlDraw() {
    const r = tl.d0, any = r.lists.length > 0;
    const d = dialog((tl.entry && tl.entry.name) || W('SendToList'), coverIcon(tl.entry && tl.entry.cover, 'paper-plane'), pfX() + '<p class="say dim"><a class="u" href="/' + esc(tl.tag) + '">#' + esc(tl.tag) + '</a> ' + esc(r.title) + '</p>'
      + (r.limited ? '<p class="err">' + Hx('SayThisIntentIsLimitedWhoeverItGoesToReadsItsWo3o6h', "This {intent} is limited: whoever it goes to reads its words, and may not be able to open its page.") + '</p>' : '')
      + (any ? fl('tllist', Tx('SayWhoGetsIt', "Who gets it"), '<select class="field" id="tllist"><option value="">' + Hx('SayChooseASpaceOrAList', "Choose {a space} or a list") + '</option>' + tlGroup(Tx('SaySpacesYouRun', "{Spaces} you run"), r.lists.filter(x => x.space)) + tlGroup(Tx('SayListsYouMade', "Lists you made"), r.lists.filter(x => !x.space)) + '</select>')
        + '<div class="aeopts" role="group" aria-label="' + Hx('SayHowItIsSent', "How it is sent") + '">' + menuChoices('SendToListWays').map(e => '<button type="button" class="aeopt' + (tl.by === e.key ? ' on' : '') + '" data-tlby="' + e.key + '" aria-pressed="' + (tl.by === e.key) + '"' + (e.key === 'text' && r.noText ? ' disabled title="' + esc(r.noText) + '"' : '') + '>' + coverIcon(e.cover, 'paper-plane') + ' ' + esc(e.name) + '</button>').join('') + '</div>' + (r.noText ? '<p class="dim small">' + esc(r.noText) + '</p>' : '')
        + '<div id="tlfound" aria-live="polite">' + tlFound() + '</div>' : '<p>' + Hx('SayYouRunNoSpaceAndMadeNoListWithPeopleOnItYetP8pq9', "You run no {space}, and made no list with people on it yet. Place people under {an entity} of yours, and it is a list.") + '</p>')
      + '<div id="tlend">' + tlEnd() + '</div>'
      + '<p class="dim small">' + Hx('SaySendOnlyToPeopleWhoAgreedToHearFromYouEachCa1c0x', "Send only to people who agreed to hear from you. Each can stop this list with one press.") + '</p>' + '<div id="tlbefore">' + tlBefore() + '</div>', {});
    d.classList.add('wide', 'aedlg', 'tldlg'); return d;
  }
  const tlEnd = () => '<p class="err" data-msg role="alert">' + esc(tl.said) + '</p><div class="dlgbtns"><button type="button" class="btn line" data-tlgo="first"' + (tl.look ? '' : ' disabled') + '>' + Hx('SaySendItToMeFirst', "Send it to me first") + '</button><button type="button" class="btn" data-tlgo="send"' + (tl.look && tl.look.get ? '' : ' disabled') + '>' + (tl.look && tl.look.get ? Hx('SaySendItTo9lfz', "Send it to {}", tlPeople(tl.look.get)) : Hx('SaySend', "Send")) + '</button></div>';
  // what the window says of the list and the way chosen, drawn again; the rest of it stays as it is
  function tlShow() { if (!$('tlfound')) return; $('tlfound').innerHTML = tlFound(); $('tlend').innerHTML = tlEnd(); $('tlbefore').innerHTML = tlBefore(); if ($('tllist').value !== tl.list) $('tllist').value = tl.list;
    for (const b of document.querySelectorAll('[data-tlby]')) { const on = b.dataset.tlby === tl.by; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
  const tlBefore = () => (tl.d0.before || []).length ? '<h3>' + Hx('SaySentBefore', "Sent before") + '</h3><ul class="tlsent">' + tl.d0.before.map(tlSent).join('') + '</ul>' : '';
  // while one is on its way, or its texts are still to arrive, how far it is is asked every few seconds
  function tlWatch() { clearTimeout(tl.timer); if (!(tl.d0.before || []).some(x => x.state === 'going' || (x.arrived < x.sent && Date.now() - new Date(x.at) < 600000))) return;
    tl.timer = setTimeout(async () => { if (!$('dlg').open || !$('tlbefore')) return; const r = await post('/api/tolist', { do: 'open', intent: tl.tag }).catch(() => null); if (r && r.ok && $('tlbefore')) { tl.d0.before = r.before; $('tlbefore').innerHTML = tlBefore(); } tlWatch(); }, 4000); }
  async function tlLook() {
    tl.look = null; tl.said = ''; tlShow(); if (!tl.list) return; const mine = ++tl.ask;
    const r = await post('/api/tolist', { do: 'look', intent: tl.tag, list: tl.list, by: tl.by, address: tl.address || '' }).catch(() => null); if (mine !== tl.ask || !$('tlfound')) return;
    if (r && r.ok) tl.look = r; else tl.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
    if (!tl.look) tl.list = ''; tlShow();
  }
  async function toListOpen(tag, entry) {
    Object.assign(tl, { tag, entry, d0: null, list: '', by: 'email', address: null, look: null, said: '' });
    const d = dialog((entry && entry.name) || W('SendToList'), coverIcon(entry && entry.cover, 'paper-plane'), pfX() + '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>', {});
    d.addEventListener('close', () => { d.classList.remove('wide', 'aedlg', 'tldlg'); clearTimeout(tl.timer); }, { once: true });
    const r = await post('/api/tolist', { do: 'open', intent: tag }).catch(() => null); if (!d.open || tl.tag !== tag) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    tl.d0 = r; tlDraw(); tlWatch();
  }
  document.addEventListener('change', e => { if (e.target.id === 'tllist') { tl.list = e.target.value; tlLook(); } });
  document.addEventListener('input', e => { if (e.target.id === 'tladdr') tl.address = e.target.value; });
  document.addEventListener('click', async e => {
    const by = e.target.closest('[data-tlby]'), go = e.target.closest('[data-tlgo]'), turn = e.target.closest('[data-tlturn]'), bad = r => { tl.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); };
    if (by) { tl.by = by.dataset.tlby; return tlLook(); }
    if (turn) { turn.disabled = true; const r = await post('/api/tolist', { do: turn.dataset.tlturn, intent: tl.tag, id: turn.dataset.id }).catch(() => null); if (r && r.ok) { tl.d0.before = r.before; tl.said = ''; } else bad(r); tlShow(); return tlWatch(); }
    if (!go || !tl.look) return;
    go.disabled = true; const what = go.dataset.tlgo, r = await post('/api/tolist', { do: what, intent: tl.tag, list: tl.list, by: tl.by, address: tl.address === null ? tl.look.address : tl.address, get: tl.look.get }).catch(() => null);
    if (!$('tlfound')) return;
    if (!r || !r.ok) { bad(r); const say = tl.said; if (r && r.again) { await tlLook(); tl.said = say; } return tlShow(); }
    if (what === 'first') { tl.said = ''; tlShow(); return toast(Tx('SaySentToYou', "Sent to you")); }
    Object.assign(tl, { list: '', look: null, said: '' }); tl.d0.before = r.before; $('dlg').dataset.dirty = ''; tlShow(); tlWatch(); });
