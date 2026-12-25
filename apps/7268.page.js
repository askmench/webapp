  // Duplicate Entities: the entities that share a name, hidden from the App Store
  views.entitydupes = async () => {
    const app = 'SourceDuplicates', about = (word(app) || {}).about;
    document.title = W(app) + ' | ' + SITE.name;
    const r = await get('/api/duplicateentities');
    if (!r) return appHead(app) + empty(Tx('SayThisAppCouldNotBeRead', "This {app} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const cell = c => Array.isArray(c) ? c.map(cell).join(' ') : c && c.h ? '<a class="at" href="' + esc(c.h) + '">' + esc(c.t) + '</a>' : esc(typeof c === 'number' ? n(c) : c);
    return appHead(app) + (about ? '<p class="note dim">' + esc(about) + '</p>' : '') + (r.note ? '<p class="hint pad">' + esc(r.note) + '</p>' : '')
      + (r.rows.length ? '<div class="utw"><table class="utab rtab"><thead><tr>' + r.cols.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>'
        + r.rows.map(row => '<tr>' + row.map((c, i) => i === 0 ? '<th scope="row">' + cell(c) + '</th>' : '<td>' + cell(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'
        : r.cols.length ? empty(Tx('SayNothingHere', "Nothing here"), Tx('SayTheLedgerHoldsNothingOfThisKindRightNow3vgs', "The {ledger} holds nothing of this kind right now.")) : '');
  };
