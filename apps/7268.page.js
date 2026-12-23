  // The apps that read what the ledger already holds (built 7 December): one table each, read live, with the app's own
  // name and description. One is left (Shervin, 13 December 2026: Duplicate Posts, Icon Search and Tree Lister are removed):
  // the users that share a name, an email or a phone number, hidden from the App Store.
  views.userdupes = async arg => { return reportPage('SourceDuplicates', arg); };
  async function reportPage(app, arg) {
    const sp = new URLSearchParams(location.search), post = arg || sp.get('post') || '', words = sp.get('q') || '';
    document.title = W(app) + ' | ' + SITE.name;
    const r = await get('/api/report/' + app.toLowerCase() + '?post=' + encodeURIComponent(post) + '&q=' + encodeURIComponent(words));
    if (!r) return appHead(app) + empty(Tx('SayThisAppCouldNotBeRead', "This app could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const cell = c => Array.isArray(c) ? c.map(cell).join(' ') : c && typeof c === 'object' ? (c.icon !== undefined ? '<span class="ico">' + coverIcon(c.icon, 'circle') + '</span>' : '<a class="' + (String(c.t)[0] === '@' ? 'at' : 'tag') + '" href="' + esc(c.h) + '">' + esc(c.t) + '</a>') : esc(typeof c === 'number' ? n(c) : c);
    const form = r.input ? '<form class="rpin" data-report="' + esc(app.toLowerCase()) + '" data-field="' + esc(r.input.name) + '"><input name="v" value="' + esc(r.input.value) + '" placeholder="' + esc(r.input.placeholder) + '" aria-label="' + esc(r.input.placeholder) + '" autocomplete="off"><button class="btn small">' + (r.input.name === 'q' ? Hx('SaySearch', "Search") : Hx('SayOpen', "Open")) + '</button></form>' : '';
    return appHead(app) + ((word(app) || {}).about ? '<p class="note dim">' + esc(word(app).about) + '</p>' : '') + form + (r.note ? '<p class="hint pad">' + esc(r.note) + '</p>' : '')
      + (r.rows.length ? '<div class="utw"><table class="utab rtab">' + (r.cols.some(Boolean) ? '<thead><tr>' + r.cols.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead>' : '') + '<tbody>'
        + r.rows.map(row => '<tr>' + row.map((c, i) => i === 0 ? '<th scope="row">' + cell(c) + '</th>' : '<td>' + cell(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : (r.cols.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayTheLedgerHoldsNothingOfThisKindRightNow3vgs', "The ledger holds nothing of this kind right now.")) : ''));
  }
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-report]')) return;
    e.preventDefault();
    const v = f.v.value.trim().replace(/^#/, '');
    go(f.dataset.field === 'post' ? '/' + f.dataset.report + (v ? '/' + encodeURIComponent(v) : '') : '/' + f.dataset.report + (v ? '?q=' + encodeURIComponent(v) : ''));
  });
