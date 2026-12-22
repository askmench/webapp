  /* Issues (Shervin, 18 and 22 December 2026; issues.js, whose name this part shares until the app has its number): what went wrong
     in a home, from the report to the fix. The open ones come first, those whose owner has not been told at the top. Each says
     its one next step as a button: told the owner, who fixes it, fixed. Its tabs, stages and choices are lists of the ledger. */
  const issue = { tab: 'open', adding: false, home: '', stay: '', text: '', said: '', data: null };
  const issueName = (menu, key) => esc(menuSay(menu, key)), issueSelect = (name, menu, now, none) => '<select class="field" data-is="' + name + '" aria-label="' + issueName('IssueFields', name) + '"><option value="">' + esc(none) + '</option>' + menuOpts(menu, now) + '</select>';
  // a message for the owner, to copy: what is wrong and where, and what is asked of them
  const issueTell = i => Tx('SayHiSomethingNeedsFixingAtWouldYouLikeToTakeCa8pfg', "Hi {}, something needs fixing at {}: {}. Would you like to take care of it yourself, or send somebody? Tell us when they can come and we will find a time between guests.", (i.owners[0] || {}).name || '', i.home ? i.home.t : '', [i.title, i.words].filter(Boolean).join('. ').replace(/\.\s*$/, '')).replace(/^(\S+) ,/, '$1,');
  function issueCard(i) {
    const next = i.closed ? '<button type="button" class="btn small line" data-isstage="reported">' + Hx('SayOpenAgain', "Open again") + '</button>'
      : i.stage === 'reported' ? '<button type="button" class="btn small" data-isstage="told">' + Hx('SayIToldTheOwner', "I told the owner") + '</button><button type="button" class="btn small line" data-istell>' + Hx('SayCopyAMessageForTheOwner', "Copy a message for the owner") + '</button>'
      : i.stage === 'fixing' ? '<button type="button" class="btn small" data-isstage="fixed">' + Hx('SayItIsFixed', "It is fixed") + '</button>' : '';
    const asks = i.closed ? '' : '<div class="isasks"><label><small>' + issueName('IssueFields', 'fixer') + '</small>' + issueSelect('fixer', 'IssueFixers', i.fixer, Tx('SayNotDecided', "Not decided")) + '</label><label><small>' + issueName('IssueFields', 'payer') + '</small>' + issueSelect('payer', 'IssuePayers', i.payer, Tx('SayNotDecided', "Not decided"))
      + '</label><label><small>' + issueName('IssueFields', 'cost') + (i.cur ? ' (' + esc(i.cur) + ')' : '') + '</small><input class="field" data-is="cost" inputmode="decimal" value="' + esc(i.cost === null ? '' : i.cost) + '"></label></div>';
    const facts = !i.closed ? '' : [i.fixer && menuSay('IssueFixers', i.fixer), i.payer && Tx('SayPaidBy6ov4', "Paid by: {}", menuSay('IssuePayers', i.payer)), i.cost !== null && pfMoney(i.cost, i.cur)].filter(Boolean).map(x => tdChip('', x)).join('');
    return '<li class="iscard" data-issue="' + esc(i.hashtag) + '"><div class="istop"><a href="' + esc(taskHref(i.hashtag)) + '"><b>' + esc(i.title) + '</b></a>' + tdChip(i.stage === 'reported' ? 'tdwarn' : i.stage === 'fixed' ? 'tdok' : '', menuSay('IssueStages', i.stage) + (i.since ? ' · ' + ago(i.since) : '')) + '</div>'
      + '<p class="iswhere">' + [i.home ? '<button type="button" data-pfone="' + esc(i.home.h) + '">' + esc(i.home.t) + '</button>' : '', i.stay ? '<button type="button" data-pfbook="' + esc(i.stay.h) + '">' + esc(i.stay.guest + ', ' + pfDay(i.stay.in) + ' – ' + pfDay(i.stay.out)) + '</button>' : '',
        i.owners.length ? Hx('SayOwner2ci2', "Owner: {}", i.owners.map(o => esc(o.name)).join(', ')) : '', i.by ? Hx('SayReportedBy1a5e', "Reported by {}", esc(i.by.name)) : ''].filter(Boolean).join(' · ') + '</p>'
      + (i.words ? '<p class="iswords">' + esc(i.words) + '</p>' : '') + asks + (facts ? '<div class="tdsay">' + facts + '</div>' : '')
      + '<div class="isgo">' + next + (i.closed ? '' : '<button type="button" class="btn small line" data-isstage="dropped">' + Hx('SayDropIt', "Drop it") + '</button>') + '<span class="issaid" role="status"></span></div></li>';
  }
  // a list to choose one of, its first line saying that none is chosen
  const issuePick = (id, none, list, now) => '<select class="field" id="' + id + '"><option value="">' + none + '</option>' + list.map(([v, t]) => '<option value="' + esc(v) + '"' + (now === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>';
  function issueForm(r) {
    const stays = r.stays.filter(s => s.home === issue.home), field = (key, box) => '<label class="exf"><span>' + issueName('IssueFields', key) + '</span>' + box + '</label>';
    return '<form class="exform isform" id="isform">' + field('home', issuePick('ishome', Hx('SayChooseAHome', "Choose a home"), r.homes.map(h => [h.h, h.t + (h.parent ? ' · ' + h.parent : '')]), issue.home))
      + (stays.length ? field('stay', issuePick('isstay', Hx('SayNoStayInParticular', "No stay in particular"), stays.map(s => [s.h, s.guest + ', ' + pfDay(s.in) + ' – ' + pfDay(s.out)]), issue.stay)) : '')
      + field('text', '<textarea class="field" id="istext" rows="4" maxlength="4200" placeholder="' + Hx('SayTheFirstLineIsItsTitleTheShowerDrainIsBlocke33c3', "The first line is its title: The shower drain is blocked") + '">' + esc(issue.text) + '</textarea>')
      + '<p class="exsay bad" id="issaid" role="alert">' + esc(issue.said) + '</p><div class="isgo"><button type="submit" class="btn">' + Hx('SayReportIt', "Report it") + '</button><button type="button" class="btn line" data-isnew>' + Hx('SayCancel', "Cancel") + '</button></div></form>';
  }
  views.homeissues = async () => {
    document.title = W('HomeIssues') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = issue.data = await get('/api/homeissues');
    if (!r || r.none) return pfNone('HomeIssues');
    if (!r.ok || r.ready === false) return appHead('HomeIssues') + empty(r.ok ? Tx('SayNotReadyOnThisSiteYet', "Not ready on this site yet") : Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    const closed = r.issues.length - r.open, rows = r.issues.filter(i => i.closed === (issue.tab === 'closed'));
    const tabs = '<nav class="chips">' + menuChoices('IssueTabs').map(e => '<a href="#" data-istab="' + esc(e.key) + '"' + (issue.tab === e.key ? ' aria-current="page"' : '') + '>' + esc(e.name) + ' <i>' + n(e.key === 'closed' ? closed : r.open) + '</i></a>').join('') + '</nav>';
    return appHead('HomeIssues', issue.adding ? '' : '<button type="button" class="btn small" data-isnew>' + Hx('SayReportAnIssue', "Report an issue") + '</button>') + '<div class="pf ex tdy is">' + (issue.adding ? issueForm(r) : '') + tabs
      + (rows.length ? '<ul class="islist">' + rows.map(issueCard).join('') + '</ul>' : '<p class="tdnone">' + (issue.tab === 'closed' ? Hx('SayNoneClosedYet9ccp', "None closed yet.") : Hx('SayNothingIsBrokenAsFarAsMenchKnows5bzc', "Nothing is broken, as far as Mench knows.")) + '</p>') + '</div>';
  };
  // what a member says of an issue: written, then the page is drawn again as the ledger holds it
  async function issueSay(card, what, value) {
    const say = card.querySelector('.issaid'); say.textContent = Tx('SaySaving9f5e', "Saving…");
    const r = await post('/api/homeissues', { do: 'say', issue: card.dataset.issue, what, value }).catch(() => null);
    if (r && r.ok) return render();
    say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
  }
  document.addEventListener('click', async e => {
    const at = s => e.target.closest && e.target.closest(s), tab = at('[data-istab]'), stage = at('[data-isstage]'), card = at('[data-issue]');
    if (tab) { e.preventDefault(); issue.tab = tab.dataset.istab; return render(); }
    if (at('[data-isnew]')) { issue.adding = !issue.adding; issue.said = ''; return render(); }
    if (at('[data-istell]')) { const i = ((issue.data || {}).issues || []).find(x => x.hashtag === card.dataset.issue); if (i) { await copyText(issueTell(i)); toast(Tx('SayCopiedTheMessageForTheOwner', "Copied the message for the owner")); } return; }
    if (!stage) return;
    if (stage.dataset.isstage === 'dropped' && !(await sure(Tx('SayDropThisIssue6l3r', "Drop this issue?"), Tx('SayDropIt', "Drop it"), Tx('SayItsTaskIsCancelledYouCanOpenItAgainUnderClos77rv', "Its task is cancelled. You can open it again under Closed.")))) return;
    issueSay(card, 'stage', stage.dataset.isstage);
  });
  document.addEventListener('change', e => {
    const f = e.target.closest && e.target.closest('[data-is]');
    if (f) { if (f.dataset.is !== 'fixer' || f.value) issueSay(f.closest('[data-issue]'), f.dataset.is, f.value); return; }
    if (e.target.id === 'ishome') { issue.text = $('istext').value; issue.home = e.target.value; issue.stay = ''; render(); }
    else if (e.target.id === 'isstay') issue.stay = e.target.value;
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'isform') return;
    e.preventDefault(); issue.text = $('istext').value; const go = e.target.querySelector('[type="submit"]'); go.disabled = true;
    const r = await post('/api/homeissues', { do: 'add', home: issue.home, stay: issue.stay, text: issue.text }).catch(() => null); go.disabled = false;
    if (r && r.ok) { Object.assign(issue, { adding: false, home: '', stay: '', text: '', said: '', tab: 'open' }); render(); }
    else { issue.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); $('issaid').textContent = issue.said; }
  });
