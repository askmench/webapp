  /* Model Arena (apps/7694832.js; Shervin chose it on 15 December 2026 and greenlit it on 16 December): the posts several
     models answered for a member, each opened side by side: the answer, its tokens, its cost and its seconds, and the star
     that picks the best (@BestAnswer, as on AI Usage). The names can be hidden until the best is picked: that is the
     member's own choice on this page, kept in their browser and nowhere else. A review or a consensus is asked by a post
     the member publishes: the buttons only open the writing window with the reference in place. */
  const ma = { data: null, one: null, blind: false };
  try { ma.blind = localStorage.getItem('mench.arena.blind') === '1'; } catch (e) { /* a browser that keeps nothing: names are shown */ }
  const maCost = c => Object.values(c || {}).map(v => cash(v)).join(', ');      // what it cost, as AI Usage writes an amount
  const maLetter = i => String.fromCharCode(65 + (i % 26));
  function maOne(o, d) {
    const hide = ma.blind && !o.picked, dflt = (word('DefaultAI') || {}).handle || 'DefaultAI';
    return '<div class="maone"><p class="maback"><button type="button" class="btn small line" data-maclose>' + icon('arrow-left') + ' ' + Hx('SayAllPosts', "All posts") + '</button></p>'
      + '<h2 class="sec"><span><a class="u" href="/' + esc(o.question) + '">' + esc(o.title || '#' + o.question) + '</a></span></h2>'
      + (o.text && o.text.includes('\n') ? '<blockquote class="kssample maq">' + esc(o.text) + '</blockquote>' : '')
      + '<div class="mabar"><label class="maswitch"><button type="button" class="lmesw" role="switch" aria-checked="' + !!ma.blind + '" data-mablind aria-label="' + Hx('SayHideTheNamesUntilIPickTheBest98ry', "Hide the names until I pick the best") + '"><i></i></button><span>' + Hx('SayHideTheNamesUntilIPickTheBest98ry', "Hide the names until I pick the best") + '</span></label>'
        + (d.commands.consensus ? '<button type="button" class="btn small line" data-maconsensus="' + esc(o.question) + '">' + icon('scale-balanced') + ' ' + esc(d.commands.consensus.name) + '</button>' : '') + '</div>'
      + '<div class="macols" style="--n:' + Math.min(o.answers.length, 3) + '">' + o.answers.map((a, i) => '<article class="macol' + (a.best ? ' best' : '') + '"><header><b>' + (hide ? Hx('SayAnswer1jfi', "Answer {}", maLetter(i)) : '<a class="u" href="/@' + esc(a.version.handle) + '">' + esc(a.version.name) + '</a>') + '</b>'
          + '<button type="button" class="ustar' + (a.best ? ' on' : '') + '" data-mabest="' + esc(a.post) + '" aria-pressed="' + !!a.best + '" title="' + esc(W('BestAnswer')) + '" aria-label="' + esc(W('BestAnswer')) + '">' + icon('star') + '</button></header>'
          + '<dl class="mast"><div><dt>' + Hx('SayTokensIn', "Tokens in") + '</dt><dd>' + n(a.input) + '</dd></div><div><dt>' + Hx('SayTokensOut', "Tokens out") + '</dt><dd>' + n(a.output) + '</dd></div><div><dt>' + Hx('SayCost', "Cost") + '</dt><dd>' + (esc(maCost(a.cost)) || '–') + '</dd></div><div><dt>' + Hx('SaySeconds', "Seconds") + '</dt><dd>' + (a.seconds ? n(Math.round(a.seconds * 10) / 10) : '–') + '</dd></div></dl>'
          + '<div class="matext">' + esc(a.text) + (a.more ? ' …' : '') + '</div>'
          + '<footer>' + (hide ? '' : '<a class="u" href="/' + esc(a.post) + '">' + Hx('SayOpenTheAnswer', "Open the answer") + '</a>') + (d.commands.review && !hide ? '<button type="button" class="btn small line" data-mareview="' + esc(a.post) + '">' + icon('magnifying-glass-chart') + ' ' + esc(d.commands.review.name) + '</button>' : '') + '</footer></article>').join('') + '</div>'
      + '<p class="hint">' + (hide ? Hx('SayTheAnswersAreInAnOrderOfTheirOwnTheSameEachT9t9y', "The answers are in an order of their own, the same each time you open this post. Pick the best and the names show.") + ' ' : '')
        + Hx('SayAndOpenTheWritingWindowWithTheReferenceInPla88b6', "{} and {} open the writing window with the reference in place: the review or the consensus is asked when you publish, of your default AI ({}) unless you reference another AI app, and paid with your own key.", '<b>' + esc(d.commands.review ? d.commands.review.name : 'AI Review') + '</b>', '<b>' + esc(d.commands.consensus ? d.commands.consensus.name : 'AI Consensus') + '</b>', '@' + esc(dflt)) + '</p></div>';
  }
  function maHtml(d) {
    return appHead('ModelArena') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (ma.one ? maOne(ma.one, d) : (d.list.length ? d.list.map(x => '<article class="agc ksd"><div class="agh"><span class="agi">' + icon(x.picked ? 'star' : 'table-columns') + '</span><div class="agn"><b>' + esc(x.title || '#' + x.question) + '</b>'
            + '<p class="dim ksfrom"><span>' + esc(x.models.join(', ')) + '</span></p></div></div>'
            + '<div class="agr aga"><span class="dim">' + Hx('SayAnswers0bff', "{} answers", n(x.answers)) + (maCost(x.cost) ? ' · ' + esc(maCost(x.cost)) : '') + ' · ' + (x.picked ? Hx('SayBestPicked9rt4', "best picked") : Hx('SayNoBestPickedYet8g5z', "no best picked yet")) + '</span><span><button type="button" class="btn small line" data-maopen="' + esc(x.question) + '">' + icon('table-columns') + ' ' + Hx('SaySideBySide', "Side by side") + '</button></span></div></article>').join('')
          : empty(Tx('SayNoPostOfYoursWasAnsweredBySeveralModelsYet', "No post of yours was answered by several models yet"), Tx('SayReferenceTwoAIAppsOrMoreInOnePostOrAllAIAgen6lcc', "Reference two AI apps or more in one post, or All AI Agents, and it opens here once they have answered.")))
        + '<p class="hint">' + Hx('SayNothingIsAskedOfAModelHereTheArenaReadsTheAn13pp', "Nothing is asked of a model here: the arena reads the answers you already have. Not built yet: asking more models from this page, and scoring a set of saved prompts.") + '</p>') + '</div>';
  }
  views.modelarena = async () => {
    if (!ME) return signInFirst();
    document.title = W('ModelArena') + ' | ' + SITE.name;
    const r = await get('/api/modelarena').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ModelArena') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ma.data = r;
    if (ma.one) { const again = await get('/api/modelarena?post=' + encodeURIComponent(ma.one.question)).catch(() => null); ma.one = again && again.ok && again.one ? again.one : null; }      // (drawn again when the ledger moves: a pick or a new answer shows)
    return maHtml(r);
  };
  const maAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-maopen]'), close = e.target.closest('[data-maclose]'), blind = e.target.closest('[data-mablind]'), best = e.target.closest('[data-mabest]'), review = e.target.closest('[data-mareview]'), consensus = e.target.closest('[data-maconsensus]');
    if (!ma.data || !(open || close || blind || best || review || consensus)) return;
    e.preventDefault();
    if (close) { ma.one = null; return maAgain(); }
    if (blind) { ma.blind = !ma.blind; try { localStorage.setItem('mench.arena.blind', ma.blind ? '1' : '0'); } catch (err) { /* kept for this visit only */ } return maAgain(); }
    if (open) { if (open.disabled) return; open.disabled = true; const r = await get('/api/modelarena?post=' + encodeURIComponent(open.dataset.maopen)).catch(() => null);
      if (!r || !r.ok || !r.one) { open.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      ma.one = r.one; await maAgain(); return window.scrollTo(0, 0); }
    if (best) { if (best.disabled) return; best.disabled = true; const r = await post('/api/ai/best', { post: best.dataset.mabest }).catch(() => null);
      if (!r || !r.ok) { best.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      return maAgain(); }
    // a review of one answer, or a consensus of them all: a reply its member writes and publishes, with the command referenced. Nothing is asked until then
    const cmd = review ? ma.data.commands.review : ma.data.commands.consensus; if (!cmd) return;
    return composer({ text: '\n+#' + (review ? review.dataset.mareview : consensus.dataset.maconsensus) + '\n@' + cmd.handle, atStart: true });
  });
