  views.allmodels = async () => {
    document.title = W('AllModels') + ' | ' + SITE.name;
    const r = await get('/api/allmodels');
    am.data = r;
    ready = () => amDraw();
    const makers = [...new Set(r.models.flatMap(m => [m.app.who || m.app.name, ...(m.offered || []).map(o => o.who)]))];
    const todo = r.admin ? '<p class="amdo"><button type="button" class="btn small line" data-amkey>' + icon('key') + '<span>' + (r.sources.aa.connected ? Hx('SayArtificialAnalysisConnected0csd', "{Artificial Analysis} connected") : Hx('SayConnectArtificialAnalysis7dic', "Connect {Artificial Analysis}")) + '</span></button>'
        + '<button type="button" class="btn small line" data-amread>' + icon('redo') + '<span>' + Hx('SayReadTheEntitiesNow', "Read the {entities} now") + '</span></button></p>' : '';
    return appHead('AllModels') + '<div class="am"><p class="amlead">' + Hx('SayAIModelsOnRankedByTotalScoreWhatEachCostsWhe0i3n', "{} {AI models} on {}, ranked by total score: what each costs, when it came out and how it scores. Reference {} in {an intent} and every {version} you have connected answers it.", '<b>' + n(r.models.length) + '</b>', esc(SITE.name), '<a class="at" href="/@' + esc(H('AllModels')) + '">@' + esc(H('AllModels')) + '</a>') + '</p>' + todo
      + '<div id="ampromo"></div>'
      + '<div class="pfchips amchips" role="group" aria-label="' + Hx('SayMaker', "Maker") + '"><button type="button" class="pfchip" data-ammaker="" aria-pressed="true">' + Hx('SayEveryMaker', "Every maker") + '</button>' + makers.map(m => '<button type="button" class="pfchip" data-ammaker="' + esc(m) + '" aria-pressed="false">' + esc(m) + '</button>').join('') + '</div>'
      + '<div class="pftable amtable" id="amtable"></div>' + '<div id="amretired"></div>'
      + '<p class="hint amsrc">' + Hx('SayTotalScoreTheArenaScoreAsAShareOfTheBestOnTh83wz', "Total score: the {Arena} score as a share of the best on this list, counted from 1,000 up. Press a column's name to order the list by it: {} puts the most recently released first.", esc(W('ReleasedOn'))) + '</p>'
      + '<p class="hint amsrc">' + Hx('SayArenaScoreTextLeaderboardWithStyleControlRea4o7s', "{Arena} score: {}, text leaderboard with style control, read {}. Release dates: {}, each maker's own list, and its announcement where neither says. Prices are the makers' list prices in US dollars.", '<a class="at" href="https://arena.ai/leaderboard/text" target="_blank" rel="noopener">' + Hx('SayArena', "{Arena}") + '</a>', esc(r.sources.arena.at ? ago(r.sources.arena.at) : Tx('SayNotYet2nm1', "not yet")), '<a class="at" href="https://artificialanalysis.ai/" target="_blank" rel="noopener">' + Hx('SayArtificialAnalysis9i2e', "{Artificial Analysis}") + '</a>') + '</p>'
      + '<p class="hint amsrc">' + Hx('SayAAItsIntelligenceIndexTheTimeOneOfItsTasksTo67un', "{} (AA): its {Intelligence Index}, the time one of its {tasks} took and what that {task} cost, read every day by the {loop} that looks for new {models}{}.", '<a class="at" href="https://artificialanalysis.ai/" target="_blank" rel="noopener">' + Hx('SayArtificialAnalysis9i2e', "{Artificial Analysis}") + '</a>', r.sources.aa.at ? ', ' + esc(Tx('SayLastChanged9jbj', "last changed {}", ago(r.sources.aa.at))) : r.admin && !r.sources.aa.connected ? '. ' + esc(Tx('SayNothingIsReadUntilItsKeyIsConnectedWithTheBu4xug', "Nothing is read until its key is connected with the button above; time per {task} comes with a Pro key")) : '') + '</p></div>';
  };
  function amDraw() {
    const r = am.data; if (!r || !$('amtable')) return;
    const list = r.models.filter(m => !am.maker || (m.app.who || m.app.name) === am.maker || (m.offered || []).some(o => o.who === am.maker)), key = am.sort;      // (a model is found under each service that offers it)
    const val = m => key === 'name' ? m.name.toLowerCase() : key === 'rank' ? (m.rank ?? 1e9) : m[key];
    list.sort((a, b) => { const x = val(a), y = val(b); if (x === null || x === undefined || x === '') return 1; if (y === null || y === undefined || y === '') return -1; return (x < y ? -1 : x > y ? 1 : 0) * (key === 'rank' ? 1 : am.dir) || ((a.rank ?? 1e9) - (b.rank ?? 1e9)); });
    const promos = r.models.filter(m => m.promo);
    $('ampromo').innerHTML = promos.length ? '<section class="ampromo"><h2>' + icon('badge-percent') + Hx('SayFreePeriodsAndPromotions', "Free periods and promotions") + '</h2><ul>' + promos.map(m => '<li><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><span>' + esc(m.promo) + '</span></li>').join('') + '</ul></section>' : '';
    $('amretired').innerHTML = amRetired((r.retired || []).filter(m => !am.maker || (m.app.who || m.app.name) === am.maker));
    const th = ({ key: k, name }) => '<th scope="col"' + (am.sort === k ? ' aria-sort="' + (am.dir < 0 && k !== 'rank' ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-amsort="' + k + '"' + (AM_AA[k] ? ' title="' + esc(Tx('SayFromArtificialAnalysisArtificialanalysisAi2ra2', "From {Artificial Analysis} (artificialanalysis.ai)")) + '"' : '') + '>' + esc(name) + (AM_AA[k] ? '<sup class="amaa">' + Hx('SayAA96vf', "AA") + '</sup>' : '') + (am.sort === k ? (am.dir < 0 && k !== 'rank' ? ' ↓' : ' ↑') : '') + '</button></th>';
    const best = Math.max(0, ...list.map(m => m.score || 0));
    $('amtable').innerHTML = '<table><thead><tr>' + menuChoices('ModelsColumns').map(th).join('') + '</tr></thead><tbody>' + list.map(m => '<tr' + (m.first ? ' class="amfirst"' : '') + '>' + menuCells('ModelsColumns', {
      rank: '<td class="amrank">' + (m.rank ?? '–') + '</td>',
      name: '<th scope="row"><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><small>' + esc(m.app.who || m.app.name) + ' · <code>' + esc(m.model) + '</code></small>' + (m.offered ? '<small class="amby">' + Hx('SayOfferedBy3cyq', "Offered by {}", m.offered.map(o => '<a href="/@' + esc(o.handle) + '"' + (o.ids ? ' title="' + esc(o.ids.join(', ')) + '"' : '') + '>' + esc(o.who) + '</a>').join(', ')) + '</small>' : '')
      + (m.first ? '<small class="amnow">' + Hx('SayAnswersWithIt7w18', "{} answers with it", '@' + esc(m.app.handle)) + '</small>' : '') + (m.promo ? '<small class="ampr">' + icon('badge-percent') + esc(m.promo) + '</small>' : '')
      + (m.until ? '<small class="amby">' + (m.next ? Hx('SayUntilThenAnswersInItsPlace7iuj', "Until {}, then {} answers in its place", esc(amDay(m.until)), amNext(m.next)) : Hx('SayUntil161y', "Until {}", esc(amDay(m.until)))) + '</small>' : '') + '</th>',
      score: '<td>' + (m.score === null ? '–' : '<span class="amscore"><b>' + m.score + '</b><i style="width:' + Math.round(m.score / Math.max(1, best) * 100) + '%"></i></span>') + '</td>',
      released: '<td class="amage">' + (m.released ? wage(m) : '–') + '</td>', arena: '<td>' + (m.arena ?? '–') + '</td>',      // its age as the New Intent menu says it: the day it was released on hovering
      iq: '<td>' + (m.iq ?? '–') + '</td>', tpt: '<td>' + amSecs(m.tpt) + '</td>', cpt: '<td>' + amCost(m.cpt) + '</td>', input: '<td>' + amPrice(m) + '</td>' }) + '</tr>').join('') + '</tbody></table>';
    document.querySelectorAll('[data-ammaker]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ammaker === am.maker)));
  }
  document.addEventListener('click', async e => {
    const s = e.target.closest('[data-amsort]'), mk = e.target.closest('[data-ammaker]'), key = e.target.closest('[data-amkey]'), read = e.target.closest('[data-amread]');
    if (s) { const k = s.dataset.amsort; if (am.sort === k) am.dir = -am.dir; else { am.sort = k; am.dir = ['name', 'released', 'latency', 'input', 'perTask', 'tpt', 'cpt'].includes(k) ? (k === 'released' ? -1 : 1) : -1; } return amDraw(); }
    if (mk) { am.maker = mk.dataset.ammaker; return amDraw(); }
    if (key) {
      const on = am.data && am.data.sources.aa.connected;
      return dialog(W('ArtificialAnalysis'), pic('ArtificialAnalysis', 'key'), '<p class="hint">' + Hx('SayTheIntelligenceIndexCostPerTaskLatencyAndSpe7wl4', "The {Intelligence Index}, cost per {task}, latency and speed come from {Artificial Analysis}'s free API. Make a key in their Insights Platform and paste it here. It is kept on the {ledger} as {a private value}, never shown again, and used once a day by the {loop} that adds new {models}.") + '</p>'
        + fl('amk', Tx('SayAPIKey67x3', "API key"), '<input class="field" id="amk" name="key" type="password" autocomplete="off" spellcheck="false" required>')
        + (on ? '<p><button type="button" class="u bad" data-amkeyrm>' + Hx('SayRemoveTheConnectedKey', "Remove the connected key") + '</button></p>' : '') + dlgEnd(Tx('SayConnect', "Connect")), { amkeyform: '1' });
    }
    if (e.target.closest('[data-amkeyrm]')) {
      e.preventDefault();
      if (!(await sure(Tx('SayRemoveTheArtificialAnalysisKey2hf7', "Remove the {Artificial Analysis} key?"), Tx('SayRemove', "Remove"), Tx('SayTheIndexKeepsWhatItReadAndIsNotReadFromArtif8uje', "The index keeps what it read, and is not read from {Artificial Analysis} again until a key is connected.")))) return;
      const r = await post('/api/allmodels/key', { remove: true, confirmed: true });
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      const d = $('dlg'); if (d) d.close(); toast(Tx('SayTheKeyIsRemoved', "The key is removed")); return render();
    }
    if (read) {
      read.disabled = true; toast(Tx('SayReadingArtificialAnalysisAndArena3ao9', "Reading {Artificial Analysis} and {Arena}…"));
      const r = await post('/api/allmodels/read', {});
      read.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      toast(Tx('SayFactsWritten3kcb', "{} facts written", n(r.wrote))); return render();
    }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-amkeyform]')) return;
    e.preventDefault();
    const b = f.querySelector('button[type=submit]'); if (b) b.disabled = true;
    const r = await post('/api/allmodels/key', { key: f.elements.key.value });
    if (b) b.disabled = false;
    if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const d = $('dlg'); if (d) { d.dataset.dirty = ''; d.close(); }
    toast(Tx('SayConnectedTheIndexIsBeingReadFromArtificialAn0icj', "Connected. The index is being read from {Artificial Analysis}")); setTimeout(() => { if (route()[0] === 'allmodels') render(); }, 8000);
  });

