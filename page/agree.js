  // https://mench.com/@7880240 Side by Side
  /* What several AI models answered to one intent, side by side (apps/7880240.js on the server), under the intent: what most of them put first, each thing they name with
     the place every answer gave it, and under each thing what they say of it, a thought once with everybody who says it. One press of whoever asked has a
     small model find the thoughts that are the same. */
  const SBS_OPEN = 12;                                       // so many thoughts, or fewer, stand open
  function agreeBar(p) {
    const A = p.agree; if (!A) return '';
    const one = list => [...new Set(list)], who = list => '<span class="sbsw">' + one(list).map(i => '<a href="/' + esc(A.columns[i].hashtag) + '" title="' + esc(A.columns[i].name) + '">' + avatar(A.columns[i], 's') + '</a>').join('') + '</span>', named = t => t.handle ? isFace(t, 'at ref') + '@' + esc(t.handle) + '</a>' : '<b>' + esc(t.name) + '</b>';
    // each thought once: the ideas found to say the same, and every other alone; the shortest title says it for all of them, and what more answers say comes first
    const seen = new Set(), all = []; for (const g of [...(A.same ? A.same.groups : []), ...A.ideas.map((x, i) => [i])]) { const own = g.filter(i => !seen.has(i)).map(i => A.ideas[i]); g.forEach(i => seen.add(i)); if (own.length) all.push({ says: own.slice().sort((a, b) => a.title.length - b.title.length)[0], by: own.map(x => x.by), lead: own.every(x => x.lead), at: (own.find(x => x.about) || {}).about }); }
    all.sort((a, b) => one(b.by).length - one(a.by).length || a.says.kind - b.says.kind); const own = all.filter(t => !t.lead), whole = all.filter(t => t.lead && one(t.by).length > 1);
    const lines = (list, about) => '<ul class="sbsl">' + list.map(t => '<li>' + isSay({ is: { ...A.kinds[t.says.kind], about: about ? t.says.about : undefined } }) + '<a class="sbst" href="/' + esc(t.says.hashtag) + '">' + esc(t.says.title) + '</a> ' + who(t.by) + '</li>').join('') + '</ul>';
    const count = list => A.kinds.map((k, i) => [list.filter(t => t.says.kind === i).length, k]).filter(x => x[0]).map(([c, k]) => '<span class="sbsk">' + coverIcon(k.cover, 'hashtag') + c + ' ' + esc(k.name) + '</span>').join('');
    const part = (head, list, about) => !list.length ? '' : '<details class="sbsd"' + (own.length <= SBS_OPEN ? ' open' : '') + '><summary><b>' + head + '</b>' + count(list) + '</summary>' + lines(list, about) + '</details>';
    const first = A.first[0], next = A.first[1], top = first && A.of > 1 ? named(A.things[first.at]) : '', s = A.same, ask = A.press, at = t => (t.at && t.at.at !== undefined ? t.at.at : -1), shared = all.filter(t => one(t.by).length > 1).length;
    return '<div class="card rkc sbs" data-agree="' + esc(p.hashtag) + '"><h2>' + pic('LinedUp', 'list') + ' ' + esc(W('LinedUp')) + '</h2>'
      + (top ? '<p class="sbsf">' + (first.n === A.of ? Hx('SayAllPutFirst97ui', "All {} put {} first.", A.of, top) : next && next.n === first.n ? Hx('SayTheyDifferOnWhatComesFirst7ppc', "They differ on what comes first.") : Hx('SayComesFirstInOfAnswers9n6v', "{} comes first in {} of {} answers.", top, first.n, A.of)) + '</p>' : whole.length ? lines(whole) : '')
      + (A.things.length ? rankTable({ things: A.things.map(t => ({ ...t, facts: '' })), columns: A.columns }) : '') + (A.ones ? '<p class="dim rkn">' + (A.ones === 1 ? Hx('Say1MoreIsNamedByOneAnswerAlone6qmk', "1 more is named by one answer alone.") : Hx('SayMoreAreNamedByOneAnswerAlone7epc', "{} more are named by one answer alone.", A.ones)) + '</p>' : '')
      + A.things.map((t, i) => part(named(t), own.filter(x => at(x) === i))).join('') + part(Hx('SayEverythingElse', "Everything else"), own.filter(x => at(x) < 0), true)
      + (s ? '<p class="dim rkn">' + (shared === 1 ? Hx('Say1ThoughtIsInMoreThanOneAnswer8opt', "1 thought is in more than one answer.") : shared ? Hx('SayThoughtsAreInMoreThanOneAnswer83u3', "{} thoughts are in more than one answer.", shared) : Hx('SayNoTwoAnswersSayTheSameThing1wkp', "No two answers say the same thing.")) + ' ' + Hx('SayLinedUpByIn8i9r', "Lined up by {} in {}.", esc(s.name), '<a class="tag" href="/' + esc(s.hashtag) + '">' + esc(s.hashtag) + '</a>') + '</p>' : '')
      + (ask ? '<p class="sbsp"><button type="button" class="btn small" data-lineup="' + esc(p.hashtag) + '">' + Hx('SayLineThemUp', "Line them up") + '</button><span class="dim">' + (s ? (s.newer === 1 ? Hx('Say1AnswerCameSince2pdr', "1 answer came since.") : Hx('SayAnswersCameSince61o9', "{} answers came since.", s.newer)) + ' ' : '')
        + (ask.cost ? Hx('SayReadsTheTitlesOnceWithYourKeyAndPutsTheSameT8mha', "{} reads the titles once, with your key, and puts the same thoughts together. About US${}.", esc(ask.name), esc(String(Number(Number(ask.cost).toPrecision(1))))) : Hx('SayReadsTheTitlesOnceWithYourKeyAndPutsTheSameT7f4k', "{} reads the titles once, with your key, and puts the same thoughts together.", esc(ask.name))) + '</span></p>' : '') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-lineup]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); b.disabled = true; b.textContent = Tx('SayLiningThemUp13du', "Lining them up…");
    const r = await post('/api/ai/lineup', { intent: b.dataset.lineup }).catch(() => null), box = b.closest('[data-agree]');
    if (!r || !r.ok) { b.disabled = false; b.textContent = Tx('SayLineThemUp', "Line them up"); return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    if (box && document.contains(box)) box.outerHTML = agreeBar({ hashtag: b.dataset.lineup, agree: r.agree });
  });
