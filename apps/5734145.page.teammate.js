  /* A new teammate: somebody with no account yet is given one, and a place in a space, in one window (apps/5734145.js, `teammate`). It opens from a space's people and from People, for whoever may
     (@MayAddTeammates). Who has an account already is said to, and is added like any member. It ends on how they log in, in words that are sent from the member's own phone or mailbox: the site
     itself writes to nobody here.
       newTeammate({ space, typed, done, lead })     space: the one it begins with; typed: a name, an email address or a phone number that was typed already, or what is known of them, { name, email, phone }; lead: the one they are, whose entity the account is made of; done: what the page it was opened from does once somebody was added, with { handle } */
  const mateNow = { space: '', done: null, made: null, lead: '' };      // the space the last one went to is the one the next begins with
  newTeammate = windowOnce(newTeammate);
  async function newTeammate({ space = '', typed = '', done = null, lead = '', again = false } = {}) {
    if (!ME) return go(loginFor());
    const r = await get('/api/spaces').catch(() => null); if (!wsSeen || !ws.busy) spacesTake(r, ws.n);
    const list = spacesList().filter(w => w.runs && !w.shut && !spacesAway(w)), at = String(space || mateNow.space).toLowerCase(), title = Tx('SayNewTeammate', "New {teammate}"); mateNow.lead = lead; if (!again) mateNow.done = done;
    if (!list.length) return dialog(title, icon('user-plus'), '<p class="say">' + (given('MayStartSpaces') ? Hx('SayYouRunNoSpaceYetMakeOneFirstThenAddPeopleToI7qzc', "You run no {space} yet. Make one first, then add people to it.") : Hx('SayYouRunNoSpaceYetWhoeverRunsOneCanMakeYouAnAd3qov', "You run no {space} yet. Whoever runs one can make you {an administrator} of it.")) + '</p>' + dlgEnd(''), {});
    const say = String(typed).trim(), mail = /\S@\S+\.\S/.test(say), known = typed && typeof typed === 'object' ? typed : { [mail ? 'email' : /^[+(\d][\d\s().-]{6,}$/.test(say) ? 'phone' : 'name']: say }, roles = menuPairs('TeamRoles').filter(([k]) => k === 'member' || k === 'admin').sort((a, b) => (a[0] === 'admin') - (b[0] === 'admin'));
    dialog(title, icon('user-plus'),
      fl('mt_name', Tx('SayName', "Name"), '<input class="field" id="mt_name" name="name" maxlength="' + longest('CharactersInAName') + '" autocomplete="off" autocapitalize="words" value="' + esc(known.name || '') + '">')
      + fl('mt_email', Tx('SayEmailAddress', "Email address"), '<input class="field" id="mt_email" name="email" type="email" inputmode="email" maxlength="254" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(known.email || '') + '">')
      + fl('mt_phone', Tx('SayPhoneNumber', "Phone number"), '<input class="field" id="mt_phone" name="phone" type="tel" inputmode="tel" maxlength="60" autocomplete="off" value="' + esc(known.phone || '') + '">', Hx('SayOneOfTheTwoIsEnoughTheySignInWithEitherByACo9s9c', "One of the two is enough. They sign in with either, by a code we send them."))
      + fl('mt_space', Tx('SaySpace', "{Space}"), '<select class="field" id="mt_space" name="space"><option value="">' + Hx('SayChooseASpace', "Choose {a space}") + '</option>' + list.map(w => '<option value="' + esc(w.handle) + '"' + (w.handle.toLowerCase() === at ? ' selected' : '') + '>' + '\u2003'.repeat(w.depth) + esc(w.name) + '</option>').join('') + '</select>', Hx('SayTheyHaveAccessToItAndToEverySpaceUnderIt1he5', "They have access to it and to every {space} under it."))
      + fl('mt_role', Tx('SayRole', "Role"), '<select class="field" id="mt_role" name="role">' + roles.map(([k, name]) => '<option value="' + k + '">' + name + '</option>').join('') + '</select>')
      + dlgEnd(Tx('SayAddTeammate', "Add {teammate}")), { save: 'teammate' });
  }
  const mateAfter = r => { if (r.now && spacesTake(r.now, ws.n)) spacesDraw(); const w = spacesBy(ws.open); if (w && document.querySelector('.wstree')) spaceLook(w); if (mateNow.done) mateNow.done(r); };
  saves.teammate = async (form, d) => {
    const w = spacesList().find(x => x.handle === d.get('space')); if (!w) return Tx('SayChooseASpace', "Choose {a space}");
    const role = d.get('role'), r = await post('/api/spaces', { do: 'teammate', space: w.handle, name: d.get('name'), email: d.get('email'), phone: d.get('phone'), role, lead: mateNow.lead, list: true });
    if (r.there) {      // nobody is given a second account
      if (r.already) return Tx('SayIsInAlready41ih', "{} is in {} already", r.there.name, w.name);
      if (!(await sure(Tx('SayAddTo28a3', "Add {} to {}?", r.there.name, w.name), Tx('SayAdd', "Add"), r.ask, true))) return r.ask;
      $('dlg').close(); mateNow.space = w.handle; await spaceAdd(w, { k: 'member', handle: r.there.handle, name: r.there.name, role }); return void mateAfter({ handle: r.there.handle });
    }
    if (!r.ok) return r.error || '';
    mateNow.space = w.handle; mateNow.made = r; mateAfter(r); mateSay(r);
  };
  // who was made, and how they log in: words to change and to send, by the member's own phone or mailbox
  function mateSay(r) {
    const first = r.name.split(' ')[0], ways = r.contacts.join(' ' + Tx('SayOr8jty', "or") + ' '), [mail, tel] = [r.contacts.find(x => x.includes('@')), r.contacts.find(x => !x.includes('@'))];
    const words = Tx('SayHiYouHaveAnAccountOnNowGoToHttpsAndLogInWith53ph', "Hi {}, you have an account on {} now. Go to https://{} and log in with {}. You get a code, so there is no password.", first, r.site.name, r.site.host, ways);
    dialog(Tx('SayIsIn2g9e', "{} is in {}", r.name, r.in), icon('check'),
      '<p class="say">' + Hx('SayTheyCanSignInAtFromNowOnWith5h4a', "They can sign in at {} from now on, with {}.", '<b>' + esc(r.site.host) + '</b>', '<b>' + esc(ways) + '</b>') + '</p>'
      + fl('mt_words', Tx('SayTellThem', "Tell them"), '<textarea class="field" id="mt_words" rows="4" maxlength="' + longest('CharactersInAMessage') + '">' + esc(words) + '</textarea>', Hx('SayItGoesFromYourOwnPhoneOrMailboxChangeItAsYou9iu9', "It goes from your own phone or mailbox. Change it as you like."))
      + '<div class="mateways">' + (tel ? '<button type="button" class="btn small line" data-matesend="sms:' + esc(tel.replace(/\s/g, '')) + '">' + icon('comment') + Hx('SayTextIt', "Text it") + '</button>' : '') + (mail ? '<button type="button" class="btn small line" data-matesend="mailto:' + esc(mail) + '">' + icon('envelope') + Hx('SayEmailIt', "Email it") + '</button>' : '')
      + '<button type="button" class="btn small line" data-matesend="">' + icon('copy') + Hx('SayCopyIt', "Copy it") + '</button></div>'
      + '<div class="dlgbtns"><button type="button" class="btn line" data-matemore>' + Hx('SayAddAnother', "Add another") + '</button><button type="button" class="btn" data-mateend>' + Hx('SayDone', "Done") + '</button></div>', {});
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-matesend], [data-matemore], [data-mateend], [data-wsmate]'); if (!b) return; e.preventDefault();
    if (b.dataset.wsmate !== undefined) { const w = spacesBy(b.closest('[data-wsid]').dataset.wsid); return void newTeammate({ space: w ? w.handle : '' }); }
    if (b.dataset.mateend !== undefined) return $('dlg').close();
    if (b.dataset.matemore !== undefined) return void newTeammate({ again: true });
    const words = $('mt_words').value.trim(), to = b.dataset.matesend; if (!to) return void copyText(words);
    location.href = to + (to.startsWith('sms:') ? '?&body=' : '?subject=' + encodeURIComponent(mateNow.made.site.name) + '&body=') + encodeURIComponent(words);
  });
