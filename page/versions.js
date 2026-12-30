  // https://mench.com/@7775451 Versions
  /* Versions (apps/7775451.js): from the dropdown of an intent that was changed, for whoever may change it. Every version, the newest first:
     who wrote it, when, through which app, where its words came from, and what it changed (page/changes.js). One press brings an
     earlier one back, which is a new version again: nothing is ever taken off Mench. */
  const nv = { data: null };
  // what a version changed of the one before it: the parts it left alone are one line, the others as they went
  function nvChanges(was, now) {
    return chParts(was, [now]).map(p => p.same ? (chPieces(p.base).length > 1 ? '<p class="dim">' + Hx('SaySentencesStayAsTheyAre0gea', "{} sentences stay as they are", n(chPieces(p.base).length)) + '</p>' : '<p class="dim">' + esc(p.base.trim()) + '</p>')
      : (m => (p.base.trim() ? '<p class="nvwas">' + m[0] + '</p>' : '') + (p.alts[0].trim() ? '<p class="nvnow">' + m[1] + '</p>' : ''))(chMarks(p.base, p.alts[0]))).join('');
  }
  function nvDraw(entry, open) {
    const d0 = nv.data, all = d0.versions, tag = '<a class="u" href="/' + esc(d0.intent) + '">#' + esc(d0.intent) + '</a>';
    const rows = all.map((v, i) => { const before = all[i + 1];
      const says = '<b>' + (v.id === d0.version ? Hx('SayVersionTheOneEveryoneReads8oso', "{Version} {}, the one everyone reads", n(v.n)) : Hx('SayVersion7qsb', "{Version} {}", n(v.n))) + '</b> <span class="dim">' + ago(v.at) + ' · ' + esc(v.by.name) + (v.app ? ' · ' + esc(v.app) : '') + '</span>'
        + (v.from.length ? ' <span class="dim">' + Hx('SayWith1333', "with {}", v.from.map(f => '<a class="u" href="/' + esc(f.hashtag) + '">' + esc(f.by) + '</a>').join(', ')) + '</span>' : '');
      return '<details class="nvrow"' + (i === (open || 0) ? ' open' : '') + '><summary>' + says + '</summary><div class="nvsays">' + (before ? nvChanges(before.text, v.text) : v.n === 1 ? '<p class="nvtext">' + esc(v.text) + '</p>' : '<p class="nvtext">' + esc(v.text) + '</p>') + '</div>'
        + (v.id === d0.version ? '' : '<p><button type="button" class="btn line small" data-nvback="' + v.id + '" data-n="' + v.n + '">' + icon('rotate-left') + ' ' + Hx('SayBringItBack', "Bring it back") + '</button></p>') + '</details>'; }).join('');
    const d = dialog((entry && entry.name) || doName('versions'), coverIcon(entry && entry.cover, 'clock'), '<p class="say dim">' + tag + ' ' + esc(d0.title.slice(0, 120)) + '</p><div class="nvlist">' + rows + '</div>'
      + (d0.more ? '<p class="hint">' + Hx('SayOlderVersionsAreOnMenchAsWell2rx9', "{} older {versions} are on {Mench} as well", n(d0.more)) + '</p>' : '') + dlgEnd(''), {});
    d.classList.add('wide', 'nvdlg'); d.addEventListener('close', () => { d.classList.remove('wide', 'nvdlg'); nv.data = null; }, { once: true });
  }
  let versionsOpen = async (tag, entry) => {
    const r = await post('/api/versions', { intent: tag }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    nv.data = r; nvDraw(entry);
  };
  versionsOpen = windowOnce(versionsOpen);
  document.addEventListener('click', async e => {
    const b = e.target.closest('.nvdlg [data-nvback]'); if (!b || !nv.data || b.disabled) return;
    const d0 = nv.data; if (!(await sure(Tx('SayBringVersionBack1kds', "Bring {version} {} back?", b.dataset.n), Tx('SayBringItBack', "Bring it back"), Tx('SayItBecomesTheIntentsNewestVersionReadByTheSam6eol', "It becomes the {intent}'s newest {version}, read by the same people as now. The one it takes the place of stays in this list.")))) return;
    b.disabled = true; const r = await post('/api/versions', { do: 'back', intent: d0.intent, to: b.dataset.nvback, version: d0.version }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    $('dlg').close(); toast(r.same ? Tx('SayItSaysThatAlready', "It says that already") : Tx('SayVersionIsBack6v80', "{Version} {} is back", b.dataset.n), '/' + r.hashtag, '#' + r.hashtag); render();
  });
