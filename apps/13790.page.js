  /* ---------- the sheet of an intent: its members down the side, its columns across the top ---------- */
  const sheet = { data: null, by: '', down: false, full: false };      // by: the column the rows are ordered by ('' is the order they arrived in)
  const isEmoji = c => !!c && c.length <= 16 && !/[\w<>&\s]/.test(c);
  const HOW = () => ({ all: [Tx('SayWentThrough66f4', "went through"), Tx('SayWentThroughAllOf0rtv', "went through all of")], any: [Tx('SayWentThrough66f4', "went through"), Tx('SayWentThroughAnyOf568c', "went through any of")], notAll: [Tx('SayDidNotGoThrough2aza', "did not go through"), Tx('SayDidNotGoThroughAllOf6tp4', "did not go through all of")], notAny: [Tx('SayDidNotGoThrough2aza', "did not go through"), Tx('SayWentThroughNoneOf5l9m', "went through none of")],
    allU: [Tx('SayAreUnder14fh', "are under"), Tx('SayAreUnderAllOf37tf', "are under all of")], anyU: [Tx('SayAreUnder14fh', "are under"), Tx('SayAreUnderAnyOf48fx', "are under any of")], notAllU: [Tx('SayAreNotUnder81tj', "are not under"), Tx('SayAreNotUnderAllOf6njk', "are not under all of")], notAnyU: [Tx('SayAreNotUnder81tj', "are not under"), Tx('SayAreUnderNoneOf4gpy', "are under none of")] });
  const ruleOf = s => !s.rule.length ? Tx('SayMembersWhoWentThroughThis18pi', "{Members} who went through this.")
    : Tx('SayMembersWho63f4', "{Members} who {}.", (s.rule.map(r => HOW()[r.how][r.names.length > 1 ? 1 : 0] + ' ' + r.names.map(x => '<a class="at" href="/' + esc(x[0] === '#' ? x.slice(1) : x) + '">' + esc(x) + '</a>').join(', ')).join(', ' + Tx('SayAnd698w', "and") + ' ')));
  const cellText = c => c === undefined ? '' : c === 1 ? '✓' : c.s ? 'private' : c.u ? c.u : [c.t, ...(c.c || [])].filter(Boolean).join(' · ');
  function sheetRows(s) {
    if (!sheet.by) return s.rows;
    const col = s.columns.find(c => c.key === sheet.by), dir = sheet.down ? -1 : 1;
    const amount = c => c === undefined ? null : c === 1 ? 1 : parseFloat(String(c.t || '').replace(/[^0-9.-]+/g, '')) || 0;
    return [...s.rows].sort((a, b) => {
      if (sheet.by === 'name') return dir * a.name.localeCompare(b.name);
      const x = a.c[sheet.by], y = b.c[sheet.by];
      if ((x === undefined) !== (y === undefined)) return x === undefined ? 1 : -1;             // a member with nothing in this column goes last, either way
      if (x === undefined) return 0;
      return dir * (col && col.sum !== undefined ? amount(x) - amount(y) : cellText(x).localeCompare(cellText(y)));
    });
  }
  function sheetTable(s) {
    const arrow = key => sheet.by === key ? '<i class="ord">' + (sheet.down ? '↓' : '↑') + '</i>' : '';
    const th = c => {
      const label = c.kind === 'intent' ? c.title : c.name, pic = c.kind === 'intent' ? '<code>#</code>' : isEmoji(c.cover) ? esc(c.cover) : ICON_CLASS.test(c.cover || '') && kit ? iconBy(c.cover) : '<code>@</code>';
      const total = c.sum !== undefined ? n(c.sum) : n(c.count);
      return '<th scope="col" data-sort="' + c.key + '" title="' + esc(label) + (c.kind === 'intent' ? ' (#' + esc(c.hashtag) + ')' : ' (@' + esc(c.handle) + ')') + ': ' + total + (c.sum !== undefined ? ' ' + Hx('SayInAll35n7', "in all") : ' ' + Hx('SayOf8utm', " of {}", n(s.count))) + '"><span class="ci">' + pic + '</span><span class="cn">' + esc(label) + '</span><b>' + total + '</b>' + arrow(c.key) + '</th>';
    };
    const td = (c, col) => {
      if (c === undefined) return '<td></td>';
      if (c === 1) return '<td class="on">' + (col.kind === 'entity' && isEmoji(col.cover) ? esc(col.cover) : '✓') + '</td>';
      if (c.s) return '<td class="dim" title="' + Hx('SayPrivateKeptOnTheLedgerAndNotShownHere6d2d', "Private: kept on the {ledger}, and not shown here") + '">' + icon('lock') + '</td>';
      if (c.u) return '<td><a class="at" href="' + esc(c.u) + '" target="_blank" rel="noopener nofollow" title="' + esc(c.u) + '">' + icon('link') + '</a></td>';
      const text = cellText(c);
      return '<td><span class="tx" title="' + esc(text) + '">' + esc(text) + '</span></td>';
    };
    return '<div class="sheetbox" id="sheetbox"><table class="sheet' + (sheet.full ? ' full' : '') + '"><thead><tr><th scope="col" class="mem" data-sort="name">' + n(s.count) + (s.count === 1 ? ' ' + Hx('SayMember1l2l', "{member}") : ' ' + Hx('SayMembers4jv2', "{members}")) + arrow('name') + '</th>' + s.columns.map(th).join('') + '</tr></thead><tbody>'
      + sheetRows(s).map(r => '<tr><th scope="row" class="mem"><a href="/@' + esc(r.handle) + '">' + avatar(r, 's') + '<span>' + esc(r.name) + '</span></a></th>' + s.columns.map(c => td(r.c[c.key], c)).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  document.addEventListener('click', e => {
    const th = e.target.closest('th[data-sort]'), full = e.target.closest('[data-full]');
    if (!sheet.data || (!th && !full)) return;
    if (full) { sheet.full = !sheet.full; full.setAttribute('aria-pressed', String(sheet.full)); full.textContent = sheet.full ? Tx('SayShortenAnswers', "Shorten answers") : Tx('SayShowWholeAnswers', "Show whole answers"); }
    else if (sheet.by === th.dataset.sort) { if (sheet.down) { sheet.by = ''; sheet.down = false; } else sheet.down = true; }         // up, then down, then back to the order of arrival
    else { sheet.by = th.dataset.sort; sheet.down = false; }
    const box = $('sheetbox'), x = box.scrollLeft; box.outerHTML = sheetTable(sheet.data); $('sheetbox').scrollLeft = x;
  });

  views.sheet = async tag => {
    const s = tag ? await get('/api/sheet/' + encodeURIComponent(tag)) : null;
    if (!s || s.locked) sheet.data = null;
    if (!s) return head(W('sheet'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The {hashtag} may have been renamed or removed."));
    if (s.locked) return head(W('sheet'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayASheetIsForTheIntentsAuthor6yfo', "{A sheet} is for the {intent}'s author") + '</b>' + (ME ? Hx('SayItListsTheMembersOfAnIntentWithWhatEachOfThe0av6', "It lists the {members} of {an intent} with what each of them answered, so only its author and {administrators} may open it.") : Hx('SaySignInAsItsAuthorToOpenIt8fo8', "Sign in as its author to open it.") + '<br><br><a class="btn" href="' + urlOf('login') + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
    if (sheet.tag !== s.hashtag) { sheet.by = ''; sheet.down = false; sheet.full = false; }       // another intent's sheet starts in the order of arrival
    sheet.data = s; sheet.tag = s.hashtag;
    if (sheet.by && sheet.by !== 'name' && !s.columns.some(c => c.key === sheet.by)) sheet.by = '';
    document.title = W('sheet') + ': ' + s.title + ' | ' + SITE.name;
    const h = s.hidden, notes = [
      s.capped ? Tx('SayOnlyTheLatestMembersAreListed5tu0', "Only the latest {} {members} are listed.", n(s.count)) : '',
      h.entities ? (h.entities === 1 ? Tx('Say1ColumnThatIsMembersOwnDetailsIsShownToAdmin581l', "1 column that is {members}' own details is shown to {administrators} only.") : Tx('SayColumnsThatAreMembersOwnDetailsAreShownToAdm5j15', "{} columns that are {members}' own details are shown to {administrators} only.", n(h.entities))) : '',
      h.intents ? (h.intents === 1 ? Tx('Say1ColumnIsAnIntentBySomeoneElseWithNothingInI3x7g', "1 column is {an intent} by someone else with nothing in it that is yours to see.") : Tx('SayColumnsAreIntentsBySomeoneElseWithNothingInT6rm8', "{} columns are {intents} by someone else with nothing in them that is yours to see.", n(h.intents))) : '',
      h.apps ? (h.apps === 1 ? Tx('SayTheColumnForAnAppIsLeftOutUntilThatAppIsRebu7p7m', "The column for {an app} is left out until that {app} is rebuilt.") : Tx('SayTheColumnsForAppsAreLeftOutUntilThoseAppsAre3rh0', "The {} columns for {apps} are left out until those {apps} are rebuilt.", n(h.apps))) : '',
      h.more ? Tx('SayMoreColumnsDoNotFitAndAreLeftOut81px', "{} more columns do not fit and are left out.", n(h.more)) : ''].filter(Boolean);
    return head(W('sheet'), true, '<a class="btn line small" href="/' + esc(s.hashtag) + '">#' + esc(s.hashtag) + '</a>')
      + '<div class="sheethead"><h2><a href="/' + esc(s.hashtag) + '">' + esc(s.title) + '</a></h2><p>' + ruleOf(s) + '</p>'
      + '<p class="dim">' + icon('lock') + ' ' + (s.admin ? Hx('SayOnlyAdministratorsCanOpenThisSheet2h01', "Only {administrators}{} can open this {sheet}.", (s.mine ? ' ' + Hx('SayAndYouAsItsAuthor8axz', "and you, as its author,") : ' ' + Hx('SayAndTheIntentsAuthor2x9k', "and the {intent}'s author"))) : Hx('SayOnlyYouAsItsAuthorAndAdministratorsCanOpenTh91cw', "Only you, as its author, and {administrators} can open this {sheet}."))
      + (s.pinned.length ? ' ' + Hx('SayColumnsComeFrom03vx', "Columns come from {}.", (s.pinned.map(x => '<a class="at" href="/' + esc(x) + '">' + esc(x) + '</a>').join(', '))) : s.columns.length ? ' ' + Hx('SayColumnsAreTheIntentsItLeadsToAndTheEntitiesI4tao', "Columns are the {intents} it leads to and the {entities} it mentions.") : '') + '</p>'
      + notes.map(x => '<p class="dim">' + esc(x) + '</p>').join('')
      + (s.columns.some(c => c.kind === 'intent') || s.rows.some(r => Object.values(r.c).some(c => c !== 1 && c.t)) ? '<button type="button" class="btn line small" data-full aria-pressed="' + sheet.full + '">' + (sheet.full ? Hx('SayShortenAnswers', "Shorten answers") : Hx('SayShowWholeAnswers', "Show whole answers")) + '</button>' : '') + '</div>'
      + (s.count ? sheetTable(s) : empty(Tx('SayNobodyYet', "Nobody yet"), s.rule.length ? Tx('SayNoMemberFitsWhatThisIntentAsksFor91mo', "No {member} fits what this {intent} asks for.") : Tx('SayNobodyHasGoneThroughThisYet4n52', "Nobody has gone through this yet.")));
  };
