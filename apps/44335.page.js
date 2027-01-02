  /* Tree Map: the whole tree of an intent in one window, every intent it leads to, nested as the author ordered them. An intent reached from two
     places sits under the first and is named again where it is reached once more. A press on an intent opens it. */
  async function treeMap(tag, entry) {
    tbdHead = entry;
    const d = dialog(entry.name, entry.cover ? coverIcon(entry.cover, 'circle') : pic('TreeMap', 'sitemap'), '<p class="say dim">' + Hx('SayReadingTheTree0b5u', "Reading the tree…") + '</p>' + dlgEnd(''), {});
    d.classList.add('wide');
    const t = await get('/api/tree/' + encodeURIComponent(tag));
    if (!d.open) return;
    if (!t) { d.querySelector('.say').textContent = Tx('SayNoLongerExists83fo', "#{} no longer exists.", tag); return; }
    const kids = new Map(), deepest = Math.max(0, ...t.intents.map(p => p.depth));
    for (const p of t.intents) { const k = p.parent || ''; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); }
    const node = p => {
      const under = kids.get(p.hashtag) || [], again = (p.next || []).filter(h => !under.some(u => u.hashtag === h));
      const ch = p.choose, st = p.steps, cs = p.choices;
      const row = '<span class="tn' + (ch ? ' choose' : '') + '"><a href="/' + esc(p.hashtag) + '" data-tree-go>' + (p.closed ? icon('lock') + ' ' : '') + esc(p.title || '#' + p.hashtag) + '</a>'
        + (ch ? '<span class="tchoose" title="' + esc(ch.kind === 'multi' ? Tx('SayTheReaderTakesAnyOrAllOfWhatFollows', "The reader takes any or all of what follows") : Tx('SayTheReaderTakesOneOfWhatFollows', "The reader takes one of what follows")) + '">' + coverIcon(ch.cover, 'code-branch') + ' ' + esc(ch.name || ch.handle) + '</span>' : '')
        + '<span class="dim">#' + esc(p.hashtag) + (p.limited && !p.closed ? ' ' + Hx('SayLimited02lo', "· Limited") : '')
        + (under.length && st ? ' · ' + span(st[0], st[1]) + (st[1] === 1 ? ' ' + Hx('SayIdea6ole', "idea") : ' ' + Hx('SayIdeas3rh0', "ideas")) + (cs && cs[1] ? ', ' + span(cs[0], cs[1]) + (cs[1] === 1 ? ' ' + Hx('SayChoice4ead', "choice") : ' ' + Hx('SayChoices7624', "choices")) : '') : '') + '</span></span>';
      const rest = again.map(h => '<li class="again"><a href="/' + esc(h) + '" data-tree-go>' + icon('redo') + ' #' + esc(h) + '</a><span class="dim"> ' + Hx('SayAlsoReachedFromHere26lg', "also reached from here") + '</span></li>').join('');
      return '<li>' + (under.length || rest ? '<details open><summary>' + row + '</summary><ul>' + under.map(node).join('') + rest + '</ul></details>' : '<span class="leaf">' + row + '</span>') + '</li>';
    };
    const root = (kids.get('') || [])[0];
    d.querySelector('form').innerHTML = '<h2>' + coverIcon(entry.cover, 'circle') + '<span>' + esc(entry.name) + '</span></h2>'
      + '<p class="say">' + Hx('SayDeepStartingAt28xb', "{}, {} deep, starting at {}.", '' + n(t.count) + (t.count === 1 ? ' ' + Hx('SayIntent7tbu', "{intent}") : ' ' + Hx('SayIntents4ffu', "{intents}")), '' + (deepest + 1) + (deepest ? ' ' + Hx('SayLevels8jb1', "levels") : ' ' + Hx('SayLevel5bp8', "level")), '<b>#' + esc(t.root) + '</b>')
      + (t.steps ? ' ' + Hx('SayAReaderGoesThrough8ah2', "A reader goes through {}.", '' + (t.steps[0] === t.steps[1] ? n(t.steps[0]) : Hx('SayAtLeastAndAtMost8von', "at least {} and at most {}", (n(t.steps[0])), (n(t.steps[1])))) + (t.steps[1] === 1 ? ' ' + Hx('SayIntent7tbu', "{intent}") : ' ' + Hx('SayIntents4ffu', "{intents}")) + (t.choices && t.choices[1] ? ' ' + Hx('SayAndMakesAtTheIntentsMarkedWithWhatTheyChoose836e', "and makes {}, at the {intents} marked with what they choose by", '' + (t.choices[0] === t.choices[1] ? n(t.choices[0]) : Hx('SayTo22du', "{} to {}", (n(t.choices[0])), (n(t.choices[1])))) + (t.choices[1] === 1 ? ' ' + Hx('SayChoice4ead', "choice") : ' ' + Hx('SayChoices7624', "choices"))) : '')) : '') + (t.more ? ' ' + Hx('SayOnlyTheFirstAreShown13ki', "Only the first {} are shown.", n(t.count)) : '') + '</p>'
      + '<p class="treebtns">' + (ME && root && !root.closed && (given('MayChangeIntents') || root.author.handle === ME.handle) ? '<button type="button" class="btn small" data-tree-build="' + esc(t.root) + '">' + Hx('SayBuild', "Build") + '</button>' : '') + '<button type="button" class="btn line small" data-tree-all="1">' + Hx('SayOpenAll', "Open all") + '</button><button type="button" class="btn line small" data-tree-all="0">' + Hx('SayCloseAll', "Close all") + '</button></p>'
      + '<ul class="tree" role="tree">' + (root ? node(root) : '') + '</ul>' + dlgEnd('');
  }
  document.addEventListener('click', e => {
    const all = e.target.closest('[data-tree-all]'), to = e.target.closest('[data-tree-go]');
    if (all) { e.preventDefault(); document.querySelectorAll('#dlg .tree details').forEach(x => { x.open = all.dataset.treeAll === '1'; }); }
    if (to) { e.preventDefault(); e.stopPropagation(); const d = $('dlg'); if (d) d.close(); go(to.getAttribute('href')); }
  }, true);
