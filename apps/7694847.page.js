  /* Context Store (apps/7694847.js; Shervin chose it on 15 December 2026 and greenlit it on 16 December): the packs and
     skills that are open to everyone, as a shelf. Following one is the Save press every post has (/api/act): the member's
     AIs then draw on it as its maker keeps it. Copying a pack is the copy every pack has (/api/packs/copy); copying a
     skill opens the writing window with its words, for the member to publish as their own. The store itself writes
     nothing. What is shown is drawn from `cs`, since the page is drawn again each time the ledger moves. */
  const cs = { data: null, kind: '', find: '' };
  const csShown = d => d.shelf.filter(x => (!cs.kind || x.kind === cs.kind) && (!cs.find || (x.title + ' ' + x.about + ' ' + x.by.name + ' ' + x.by.handle).toLowerCase().includes(cs.find.toLowerCase())));
  function csCard(x, d) {
    const kind = d.kinds[x.kind] ? d.kinds[x.kind].name : '';
    return '<article class="agc ksd csd" data-cspost="' + esc(x.post) + '"><div class="agh"><span class="agi">' + icon(x.kind === 'pack' ? 'box-open' : 'wand-magic-sparkles') + '</span><div class="agn"><a class="u" href="/' + esc(x.post) + '"><b>' + esc(x.title) + '</b></a>'
      + '<p class="dim ksfrom"><span>' + esc(kind) + ' · ' + Hx('SayBy0l3o', "by {}", '<a class="u" href="/@' + esc(x.by.handle) + '">' + esc(x.by.name) + '</a>') + (x.mine ? ' · ' + Hx('SayYours1xm1', "yours") : '') + '</span></p></div></div>'
      + (x.about ? '<p class="csabout">' + esc(x.about) + '</p>' : '')
      + '<div class="agr aga"><span class="dim">' + (x.kind === 'pack' ? (x.holds === 1 ? Hx('SayHolds1Note2avi', "holds 1 note") : Hx('SayHoldsNotes855t', "holds {} notes", n(x.holds))) + ' · ' : '') + Hx('SayAboutTokens8r9c', "about {} tokens", n(x.tokens)) + ' · ' + (x.users === 1 ? Hx('Say1MemberFollowsIt9jz8', "1 member follows it") : Hx('SayMembersFollowIt61y3', "{} members follow it", n(x.users))) + '</span><span>'
      + (x.mine ? '' : '<button type="button" class="btn small' + (x.saved ? '' : ' line') + '" data-csfollow="' + esc(x.post) + '" aria-pressed="' + !!x.saved + '">' + icon(x.saved ? 'check' : 'plus') + ' ' + (x.saved ? Hx('SayFollowing', "Following") : Hx('SayFollow', "Follow")) + '</button> '
        + '<button type="button" class="btn small line" data-cscopy="' + esc(x.post) + '">' + icon('copy') + ' ' + Hx('SayCopy', "Copy") + '</button>') + '</span></div></article>';
  }
  function csHtml(d) {
    const list = csShown(d), chip = (k, text) => '<button type="button" class="pfchip" data-cskind="' + k + '" aria-pressed="' + (cs.kind === k) + '">' + text + '</button>';
    return appHead('ContextStore') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + '<div class="csbar"><span class="cxchips" role="group">' + chip('', Hx('SayAll', "All")) + (d.kinds.pack ? chip('pack', esc(d.kinds.pack.name)) : '') + (d.kinds.skill ? chip('skill', esc(d.kinds.skill.name)) : '') + '</span>'
        + '<input class="field csfind" type="search" id="csfind" autocomplete="off" placeholder="' + Hx('SayFindOnTheShelf', "Find on the shelf") + '" aria-label="' + Hx('SayFindOnTheShelf', "Find on the shelf") + '" value="' + esc(cs.find) + '"></div>'
      + '<div id="cslist">' + (list.length ? list.map(x => csCard(x, d)).join('') : empty(d.shelf.length ? Tx('SayNothingOnTheShelfMatchesThat', "Nothing on the shelf matches that") : Tx('SayTheShelfIsEmpty', "The shelf is empty"), d.shelf.length ? '' : Tx('SayAPackOrASkillThatEveryoneCanReadIsOnTheShelf4626', "A pack or a skill that everyone can read is on the shelf by itself."))) + '</div>'
      + '<p class="hint">' + Hx('SayAPackOrASkillOfYoursIsOnTheShelfAsSoonAsEver114k', "A pack or a skill of yours is on the shelf as soon as everyone can read it, and off it when you limit or remove it. What you follow is told to your AIs as its maker keeps it; {} lists it and switches any of it off.", '<a class="u" href="' + urlOf('contexthub') + '">' + esc(W('ContextHub')) + '</a>') + '</p>'
      + '<p class="hint">' + Hx('SayNothingHereAsksAModelNotBuiltYetAgentsOnTheS7j5g', "Nothing here asks a model. Not built yet: agents on the shelf. An agent answers only its maker today.") + '</p></div>';
  }
  views.contextstore = async () => {
    if (!ME) return signInFirst();
    document.title = W('ContextStore') + ' | ' + SITE.name;
    const r = await get('/api/contextstore').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ContextStore') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    cs.data = r;
    return csHtml(r);
  };
  const csAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  document.addEventListener('input', e => { if (e.target.id !== 'csfind' || !cs.data) return; cs.find = e.target.value; const box = document.getElementById('cslist'), list = csShown(cs.data);      // found as it is typed, without drawing the page again
    if (box) box.innerHTML = list.length ? list.map(x => csCard(x, cs.data)).join('') : empty(Tx('SayNothingOnTheShelfMatchesThat', "Nothing on the shelf matches that"), ''); });
  document.addEventListener('click', async e => {
    const kind = e.target.closest('[data-cskind]'), follow = e.target.closest('[data-csfollow]'), copy = e.target.closest('[data-cscopy]');
    if (!cs.data || !(kind || follow || copy)) return;
    e.preventDefault();
    if (kind) { cs.kind = kind.dataset.cskind; return csAgain(); }
    const btn = follow || copy, x = cs.data.shelf.find(v => v.post === (follow ? follow.dataset.csfollow : copy.dataset.cscopy)); if (!x || btn.disabled) return;
    if (follow) { btn.disabled = true; const r = await post('/api/act', { verb: 'save', post: x.post, on: !x.saved }).catch(() => null);
      if (!r || !r.ok) { btn.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      toast(x.saved ? Tx('SayYouNoLongerFollowItYourAIsAreToldNoneOfIt3m7b', "You no longer follow it: your AIs are told none of it") : Tx('SayFollowingYourAIsNowDrawOnItAsItsMakerKeepsIt5gqv', "Following: your AIs now draw on it, as its maker keeps it")); return csAgain(); }
    if (x.kind === 'skill') return composer({ text: x.copy + (cs.data.mark ? '\n' + cs.data.mark + x.post : ''), atStart: true });      // its words in the writing window, joined to the original: read, changed and published as their own
    if (!(await sure(Tx('SayCopyThisPack4s3v', "Copy this pack?"), Tx('SayCopy', "Copy"), Tx('SayEachNoteInItThatIsNotYoursIsWrittenAgainAsYo3gtl', "Each note in it that is not yours is written again as yours, joined to its original. Your copy no longer follows its maker's changes.")))) return;
    btn.disabled = true; const r = await post('/api/packs/copy', { post: x.post }).catch(() => null); btn.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    toast(Tx('SayCopiedNotesWrittenAsYours1pr1', "Copied: {} notes written as yours", n(r.wrote)), '/' + r.hashtag, '#' + r.hashtag); return csAgain();
  });
