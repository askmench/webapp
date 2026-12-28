  /* Erase, in a member's own dropdown, and in anybody's for whoever may (apps/7663199.erase.js): what goes, what stays and from which day, said before it is asked for.
     It is asked for by typing the handle, and taken back in the same window until that day. */
  const eraseDay = day => { const [y, m, d] = String(day).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); };
  eraseOpen = windowOnce(eraseOpen);                        // it reads before it opens (page/onewindow.js)
  async function eraseOpen(handle, entry) {
    const r = await get('/api/mydata/erase?entity=' + encodeURIComponent(handle)).catch(e => ({ error: e.message })), title = entry.name, mark = coverIcon(entry.cover, 'user');
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    const g = r.goes, s = r.stays, at = '<b>@' + esc(r.entity.handle) + '</b>', data = { erase: r.entity.handle }, some = (k, one, more) => (k ? k === 1 ? one() : more(n(k)) : ''), list = rows => '<ul class="erlist">' + rows.filter(Boolean).map(x => '<li>' + x + '</li>').join('') + '</ul>';
    if (r.asked) return dialog(title, mark, '<p class="say">' + Hx('SayWillBeErasedOn7n07', "{} will be erased on {}.", at, '<b>' + esc(eraseDay(r.asked.day)) + '</b>') + ' ' + Hx('SayUntilThenItCanBeTakenBack42jn', "Until then it can be taken back.") + '</p>' + dlgEnd(Tx('SayTakeItBack', "Take it back")), { ...data, back: '1' });
    if (r.why.length) return dialog(title, mark, '<p class="say">' + Hx('SayThisHasToBeSettledFirst6sbe', "This has to be settled first:") + '</p>' + list(r.why.map(esc)) + dlgEnd(''), {});
    return dialog(title, mark, '<p class="say">' + Hx('SayWhatIsAndWroteHereIsBlankedOnUntilThenItCanB21xs', "What {} is and wrote here is blanked on {}. Until then it can be taken back, and after it never.", at, '<b>' + esc(eraseDay(r.day)) + '</b>') + '</p>'
      + '<h3>' + Hx('SayWhatGoes', "What goes") + '</h3>' + list([
        Hx('SayNameHandlePictureAndDescriptionEmailAddressA345e', "Name, {handle}, picture and description, email address and phone number"),
        [some(g.intents, () => Hx('Say1IntentWithEveryVersionOfIt38ui', "1 {intent}, with every version of it"), k => Hx('SayIntentsWithEveryVersionOfThem6pf3', "{} {intents}, with every version of them", k)), some(g.answers, () => Hx('Say1AnswerAnAIModelWrote1tks', "1 answer {an AI model} wrote"), k => Hx('SayAnswersAIModelsWrote3yfy', "{} answers {AI models} wrote", k))].filter(Boolean).join('; '),
        some(g.work, () => Hx('Say1OfThemWrittenForASpaceThatOthersReadTheSpac4nfr', "1 of them written for {a space} that others read. The {space} loses it"), k => Hx('SayOfThemWrittenForSpacesThatOthersReadTheSpace8iac', "{} of them written for {spaces} that others read. The {spaces} lose them", k)),
        some(g.shared, () => Hx('Say1CredentialSharedWithASpaceTheSpaceLosesIt11z6', "1 {credential} shared with {a space}. The {space} loses it"), k => Hx('SayCredentialsSharedWithSpacesTheSpacesLoseThem6ew8', "{} {credentials} shared with {spaces}. The {spaces} lose them", k)),
        some(g.files, () => Hx('Say1PhotoVideoOrFile6mxy', "1 photo, video or file"), k => Hx('SayPhotosVideosAndFiles0fgm', "{} photos, videos and files", k)), some(g.made, () => Hx('Say1EntityNobodyElseUses9vke', "1 {entity} nobody else uses"), k => Hx('SayEntitiesNobodyElseUses8d5e', "{} {entities} nobody else uses", k)),
        some(g.connections, () => Hx('Say1ConnectionWithWhatItBroughtIn9v3c', "1 {connection}, with what it brought in"), k => Hx('SayConnectionsWithWhatTheyBroughtIn6ib1', "{} {connections}, with what they brought in", k)), Hx('SayPasswordsAndKeysTheSpacesJoinedAndEveryAnswe81lp', "Passwords and keys, the {spaces} joined, and every answer, like and save")])
      + '<h3>' + Hx('SayWhatStays', "What stays") + '</h3>' + list([
        some(s.kept, () => Hx('Say1IntentThatWasSignedOrPaidFor6uw3', "1 {intent} that was signed, or paid for"), k => Hx('SayIntentsThatWereSignedOrPaidFor632k', "{} {intents} that were signed, or paid for", k)), some(s.made, () => Hx('Say1EntityOthersUse1mek', "1 {entity} others use"), k => Hx('SayEntitiesOthersUse44uc', "{} {entities} others use", k)),
        Hx('SayWhatOthersWroteAndThatSomethingStoodHereAndW9zep', "What others wrote, and that something stood here, and when"), Hx('SayTheCopiesMadeEachNightLockedForMoreDays6vmi', "The copies made each night, locked, for {} more days", n(r.copies))])
      + (r.tells.length ? '<p class="dim">' + Hx('SayWhoeverRunsIsToldTodaySoThatTheyCanKeepWhatT9iru', "Whoever runs {} is told today, so that they can keep what they still need.", '<b>' + esc(listed(r.tells)) + '</b>') + '</p>' : '')
      + (r.from ? '<p class="dim">' + Hx('SayTheyCameInThroughHaveThemErasedThereTooOrIts06ir', "They came in through {}. Have them erased there too, or its next update brings them back.", '<b>' + esc(r.from) + '</b>') + '</p>' : '')      // a guest of a booking system, say
      + (r.own ? '<p class="dim">' + Hx('SayTakeACopyAlongFirst936h', "Take a copy along first: {}", '<a href="/api/export.json" download>' + esc(W('DownloadMyData')) + '</a>') + '</p>' : r.told ? '<p class="dim">' + Hx('SayTheyAreToldByEmailAndCanTakeItBackThemselves7c8s', "They are told by email, and can take it back themselves.") + '</p>' : '')
      + fl('erc', Tx('SayTypeToGoOn7ja6', "Type {} to go on", '@' + r.entity.handle), '<input class="field" id="erc" name="confirm" autocomplete="off" autocapitalize="off" spellcheck="false">') + dlgEnd(Tx('SayEraseOn0w1j', "Erase on {}", eraseDay(r.day)), true), data);
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.dataset || !f.dataset.erase) return; e.preventDefault();
    const btn = f.querySelector('button[type=submit]'), back = f.dataset.back === '1'; btn.disabled = true; sayIn(f, '');
    const r = await post('/api/mydata/erase', back ? { entity: f.dataset.erase, back: true } : { entity: f.dataset.erase, confirm: f.confirm.value }).catch(() => null); btn.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    $('dlg').close(); toast(back ? Tx('SayTakenBackNothingIsErased8cis', "Taken back. Nothing is erased") : Tx('SayWillBeErasedOn5pn5', "@{} will be erased on {}", f.dataset.erase, eraseDay(r.day)));
  });
