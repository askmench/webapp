  // The fork (apps/5705313.js): a Mench of your own, from the open code and one file with the basic entities
  let forkLast = null;      // the fork just made, kept so the page still says it when it draws itself again
  const forkDone = r => '<div class="forkdone"><b>' + Hx('SayTheForkIsMade3qvz', "The {fork} {} is made", esc(r.postfix)) + '</b>'
      + '<ul><li>' + Hx('SayTables065b', "Tables: {}", '<code>' + esc(r.tables.join(', ')) + '</code>') + '</li>'
      + '<li>' + Hx('SayInteractionsEntitiesLinksIntentsSitesWithThe22w0', "{} {interactions}: {} {entities}, {} {links}, {} {intents}. {} {sites} with their {domains}.", n(r.interactions), n(r.entities), n(r.links), n(r.intents), n(r.sites)) + '</li>'
      + '<li>' + Hx('SayLaunchesOnTheSite9e68', "Launches on {}, the {site} {}.", '<b>' + esc(r.domain) + '</b>', esc(r.site.name)) + '</li>'
      + '<li>' + Hx('SayFirstAdministratorMemberUnderSuperpowerOfIde9h75', "First {administrator}: @{}, {member} {}, under {@SuperpowerOfIdeation}. They sign in with the email or the phone you gave.", esc(r.admin.handle), esc(r.admin.id)) + '</li>'
      + '<li>' + Hx('SayInteractionIdsRunFromTo5x29', "{Interaction} ids run from {} to {}.", esc(r.lowest), esc(r.highest)) + '</li></ul></div>';
  const forkRows = list => (list || []).map(f => '<li><b>' + esc(f.postfix) + '</b><span class="dim">' + Hx('SayInteractionsEntitiesLinksIntents9jop', "{} {interactions}, {} {entities}, {} {links}, {} {intents}", n(f.interactions), n(f.entities), n(f.links), n(f.intents)) + '</span><code>' + esc(f.tables.join(' ')) + '</code></li>').join('') || '<li class="dim">' + Hx('SayNoneYet39id', "None yet.") + '</li>';
  document.addEventListener('submit', async e => {
    const f = e.target.closest('#forkform'); if (!f) return; e.preventDefault();
    const v = k => f.elements[k].value.trim(), msg = f.querySelector('[data-forkmsg]'), b = f.querySelector('button[type=submit]'); msg.textContent = '';
    const sfx = v('postfix').toLowerCase();
    if (!(await sure(Tx('SayMakeTheFork1tpg', "Make the {fork} {}?", sfx), Tx('SayMakeTheFork', "Make the {fork}"), Tx('SayFourTablesNamedWithAreMadeInThisDatabaseLaun8vt9', "Four tables named with _{} are made in this database, launching on {}, with @{} as the first {administrator}. This {Mench}'s own tables are not changed.", sfx, v('domain'), v('handle').replace(/^@/, ''))))) return;
    b.disabled = true; const r = await post('/api/fork/make', { postfix: sfx, domain: v('domain'), handle: v('handle'), email: v('email'), phone: v('phone') }).catch(() => null); b.disabled = false;
    if (!r || !r.ok) return void (msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    forkLast = r; $('forkmade').innerHTML = forkDone(r);
    f.reset(); const again = await get('/api/fork').catch(() => null); if (again && again.forks) $('forklist').innerHTML = forkRows(again.forks);
  });
  views.fork = async () => {
    document.title = W('fork') + ' | ' + SITE.name;
    const r = await get('/api/fork').catch(() => null);
    const code = t => '<pre class="forkcode"><code>' + esc(t) + '</code></pre>', file = r && r.ok ? r.file : 'mench-basic.sql';
    const facts = '<p class="hint">' + Hx('SayItIsMadeFromThisMenchAsYouAskForItWhichTakes8q7e', "It is made from this {Mench} as you ask for it, which takes about half a minute.") + (r && r.made ? ' ' + Hx('SayTheLastOneWasMadeAndHoldsEntitiesAndLinksInI057u', "The last one was made {}, and holds {} {entities} and {} {links}, in {} {interactions} ({} KB).", ago(r.made), r.entities.toLocaleString(), r.links.toLocaleString(), r.interactions.toLocaleString(), Math.round(r.bytes / 1024).toLocaleString()) : '') + '</p>';
    // A fork inside this database: an administrator names a postfix, the domain it launches on and its first administrator,
    // and four tables are made under that postfix beside this Mench's own.
    const inside = !(r && r.domains) ? '' : '<section class="forkin"><h2>' + Hx('SayAForkInsideThisDatabase', "{A fork} inside this database") + '</h2>'
      + '<p>' + Hx('SayMakesFourTablesBesideThisMenchsOwnNamedWithY6z9p', "Makes four tables beside this {Mench}'s own, named with your postfix: mench.interactions_postfix, mench.active_entities_postfix, mench.active_intents_postfix and mench.active_links_postfix. They start with the basic {entities} every {Mench} needs, every {domain} this {Mench} serves, and the {fork}'s first {administrator}. No {member}, no {intent} and no {private value} of this {Mench} goes in.") + '</p>'
      + '<form class="forkform" id="forkform" autocomplete="off">'
      + '<label><span>' + Hx('SayPostfix', "Postfix") + '</span><input class="field" name="postfix" required pattern="[A-Za-z][A-Za-z0-9]{1,15}" maxlength="16" placeholder="' + Hx('SayGenie1gi5', "genie") + '" spellcheck="false"><small class="dim">' + Hx('SayRequired2To16LettersAndDigitsStartingWithALe1v4v', "Required. 2 to 16 letters and digits, starting with a letter.") + '</small></label>'
      + '<label><span>' + Hx('SayDomainItLaunchesOn', "{Domain} it launches on") + '</span><select class="field" name="domain" required><option value="">' + Hx('SayChooseADomain', "Choose {a domain}") + '</option>' + r.domains.map(d => '<option value="' + esc(d.host) + '">' + esc(d.host) + ' · ' + esc(d.site) + '</option>').join('') + '</select></label>'
      + '<label><span>' + Hx('SayFirstAdministratorsUsername683q', "First {administrator}'s username") + '</span><input class="field" name="handle" required pattern="[A-Za-z0-9]{1,55}" maxlength="55" spellcheck="false"></label>'
      + '<label><span>' + Hx('SayTheirEmail', "Their email") + '</span><input class="field" name="email" type="email" required></label>'
      + '<label><span>' + Hx('SayTheirPhoneNumber', "Their phone number") + '</span><input class="field" name="phone" type="tel" required placeholder="+1 604 555 0123"><small class="dim">' + Hx('SayWithItsCountryCode0y4a', "With its country code.") + '</small></label>'
      + '<p class="err" data-forkmsg role="status"></p><p><button type="submit" class="btn">' + icon('code-fork') + '<span>' + Hx('SayMakeTheFork', "Make the {fork}") + '</span></button></p></form>'
      + '<div id="forkmade">' + (forkLast ? forkDone(forkLast) : '') + '</div>'
      + '<h3>' + Hx('SayForksInThisDatabase', "{Forks} in this database") + '</h3><ul class="forklist" id="forklist">' + forkRows(r.forks) + '</ul>'
      + '<p class="hint">' + Hx('SayAForkKeepsTheIdsItsEntitiesHaveHereBecauseTh4dga', "{A fork} keeps the ids its {entities} have here, because the code names many of them by number; its own {interactions} are numbered on from there. Nothing on this page removes {a fork}.") + '</p></section>';
    return appHead('fork') + '<div class="relaunch forkpg">' + (r && r.keeps ? '<p>' + Hx('SayThisMenchBeganAsACopyOfAnotherOneAndKeepsUpW3f9l', "This {Mench} began as a copy of another one, and keeps up with it. What was new there on {} is here too, and whatever somebody here changed stays as they left it.", esc(new Date(r.keeps).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }))) + '</p>' : '') + inside
      + '<p>' + Hx('SayStartAMenchOfYourOwnTheSameCodeOnYourOwnData9c67', "Start {a Mench} of your own: the same code, on your own database, beginning from the {entities} every {Mench} needs. Nothing of anyone on {} comes with it.", esc(SITE.name)) + '</p>'
      + '<p>' + Hx('SayTheQuickestWayIsAPressOfAButtonRenderMakesTh1yz8', "The quickest way is a press of a button: {Render} makes the database, fills it and starts the code, in an account of your own, and says what that costs before anything begins. Then open its address and sign up: the code to join with stands in its log.") + '</p>'
      + '<p class="forkbtns"><a class="btn" href="https://render.com/deploy?repo=' + encodeURIComponent(r && r.repo ? r.repo : 'https://github.com/askmench/webapp') + '" target="_blank" rel="noopener">' + icon('arrow-up-right-from-square') + '<span>' + Hx('SayStartOneAtRender6no5', "Start one at {Render}") + '</span></a></p>'
      + '<p>' + Hx('SayOrDoItByHandAnywhere3evl', "Or do it by hand, anywhere:") + '</p>'
      + '<h2>' + Hx('Say1TheCode6gka', "1. The code") + '</h2>'
      + '<p>' + Hx('SayItIsOpenForkItOnGitHubAndYourCopyIsYoursToCh1y7l', "It is open. Fork it on {GitHub}, and your copy is yours to change.") + '</p>'
      + '<p class="forkbtns"><a class="btn" href="' + esc(r && r.repo ? r.repo + '/fork' : 'https://github.com/askmench/webapp/fork') + '" target="_blank" rel="noopener">' + icon('code-fork') + '<span>' + Hx('SayForkTheCodeOnGitHub9oqz', "Fork the code on {GitHub}") + '</span></a></p>'
      + '<h2>' + Hx('Say2TheDatabase5n1t', "2. The database") + '</h2>'
      + '<p>' + Hx('SayOneSQLFileTheSchemaAndTheEntitiesTheCodeFind172q', "One SQL file: the schema, and the {entities} the code finds by their ids and names, as they read here today: its words, its {link} types, its {apps}, menus, icons and settings.") + '</p>'
      + '<p>' + Hx('SayNotInItNoMemberNothingAMemberWroteForThemsel1og0', "Not in it: no {member}, nothing {a member} wrote for themself or for a few, no {space}, no other {site}, no {private value} and no key. Your {Mench}'s key is your own: you make it in step 3.") + '</p>'
      + '<p class="forkbtns"><a class="btn" href="/fork.sql" download="' + esc(file) + '">' + icon('download') + '<span>' + Hx('SayDownloadTheBasicMench9qql', "Download the basic {Mench}") + '</span></a></p>' + facts
      + '<h2>' + Hx('Say3StartIt7lt3', "3. Start it") + '</h2>'
      + '<p>' + Hx('SayLoadTheFileOnceIntoAnEmptyPostgreSQLDatabase1bxv', "Load the file once, into an empty {PostgreSQL} database (version 14 or later):") + '</p>'
      + code('psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ' + file)
      + '<p>' + Hx('SayThenMakeYourSitesKeyKeepACopyOfItSomewhereSa75ab', "Then make your {site}'s key, keep a copy of it somewhere safe (a password manager), and run your copy of the code on that database with it. With MENCH_DEV=1 on your own computer, each sign-in code is printed in the log instead of sent:") + '</p>'
      + code('npm install\nopenssl rand -base64 32\nDATABASE_URL=postgres://… MENCH_SITE_KEY=… MENCH_DEV=1 node server.js')
      + '<p>' + Hx('SayBeforeYouStartANewerVersionOfTheCodeRunThisI0a9t', "Before you start a newer {version} of the code, run this. It brings along what is new here since, and leaves alone what was changed on yours:") + '</p>'
      + code('DATABASE_URL=postgres://… node tools/begin.js')
      + '<p>' + Hx('SaySignUpOnItAsItsFirstMemberOnANewMenchTheFirs8lj1', "Sign up on it as its first {member}: on a new {Mench} the first {member} to join is given the {superpower} of {Ideation}, so they are its {administrator}. Others are made {administrators} on {Mench}, by placing them under {@SuperpowerOfIdeation}.") + ' ' + Hx('SayWhereNoEmailGoesOutYetTheCodeThatFirstMember9zoa', "Where no email goes out yet, the code that first {member} joins with stands in the log of the {site}.") + '</p>'
      + '<h2>' + Hx('Say4MakeItYours2df7', "4. Make it yours") + '</h2>'
      + '<ul><li>' + Hx('SayYourSiteIsEntityGiveItYourNameAndPictureInTh7ifc', "Your {site} is {entity} {}: give it your name and picture in the {Entity Editor}, and its name in HOME at the top of server.js.", r && r.home ? r.home : '') + '</li>'
      + '<li>' + Hx('SayYourMenuIsTheAppsLeftMenuListsFollowAnAppToA7g9r', "Your menu is the {apps} {@LeftMenu} lists: follow {an app} to add it, block one to take it out.") + '</li>'
      + '<li>' + Hx('SayBeforeItGoesOnlineWhileItStillRunsOnYourComp4ybr', "Before it goes online, while it still runs on your computer: in {Connectors}, connect {Amazon Web Services} (sign-in codes and notices by email, and the bucket photos and videos are kept in) and {Twilio} (codes by text), and in each {connection}'s details press \"Use it for\" your {site}. Then place your {site} under @EmailUs, with the address its email goes out from as the value of the {link}.") + '</li>'
      + '<li>' + Hx('SayToPutItOnlineSetDATABASEURLAndMENCHSITEKEYOn8xpd', "To put it online, set DATABASE_URL and MENCH_SITE_KEY on your host and leave out MENCH_DEV. No other setting is read: what your {site} sends goes through the {connections} it uses. Never change MENCH_SITE_KEY afterwards: a new key signs everyone out.") + '</li></ul>'
      + '</div>';
  };
