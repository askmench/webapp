  /* Custom Fields (apps/3900176.js customGrid): "a table showing the listings tightly per row and then the corresponding custom
     fields in the columns". A line a listing Genie is on for, a multi-unit before its rooms; a column a custom field, the
     fullest first; in each cell the newest value Mench holds, on one line, the whole of it where the pointer rests and
     in a window when pressed, with when it was written. A room with no value of its own shows its multi-unit's, in gray. The
     fields no Genie listing holds a value in are left out until asked for. A column's head puts the lines in the order of its
     values; the listings' head puts them back. The search narrows the lines. */
  const cf = { q: '', empty: false, sort: -1, dir: 1, data: null };
  views.customfields = async () => {
    document.title = W('CustomFields') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/customfields');
    if (r && r.loading) return pfLoading('CustomFields', 'customfields', r);
    if (!r || r.none) return pfNone('CustomFields');
    if (!r.ok) return appHead('CustomFields') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    cf.data = r; ready = cfFit; if (cf.want) { const i = r.fields.findIndex(f => f.h === cf.want.replace('-', '')); if (i >= 0) Object.assign(cf, { sort: i, dir: cf.want[0] === '-' ? -1 : 1 }); cf.want = ''; }
    return appHead('CustomFields') + '<div class="pf cfg">' + cfBar(r) + '<div id="cfout">' + cfGrid(r) + '</div></div>';
  };
  const cfLine = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
  const cfEmptySaid = k => cf.empty ? (k === 1 ? Tx('SayHideTheEmptyField', "Hide the empty field") : Tx('SayHideTheEmptyFields6m7v', "Hide the {} empty fields", k))
    : (k === 1 ? Tx('SayShowTheEmptyField', "Show the empty field") : Tx('SayShowTheEmptyFields9bbw', "Show the {} empty fields", k));
  const cfShown = r => r.fields.map((f, i) => i).filter(i => cf.empty || r.fields[i].n);
  function cfBar(r) {
    const full = r.fields.filter(f => f.n).length, none = r.fields.length - full, vals = r.rows.reduce((s, x) => s + x.cells.filter(c => c && !c.up).length, 0);
    return '<div class="cfhead"><p>' + Hx('SayListingsGenieIsOnForAndCustomFieldsThatHoldV509b', "{} {listings} {Genie} is on for, and {} {custom fields} that hold {} values.", '<b>' + n(r.rows.length) + '</b>', '<b>' + n(full) + '</b>', '<b>' + n(vals) + '</b>')
      + '<small class="dim">' + Hx('SayEachCellBeginsTheNewestValueOnMenchAsBrought3283', "Each cell begins the newest value on {Mench}, as {} brought it in: rest the pointer on it to read it, press it for the whole of it. A gray one is a room's {multi-unit}'s value.", esc(r.connections.map(c => c.name).join(', '))) + '</small></p></div>'
      + '<div class="pfbarq">' + (none ? '<div class="fline"><button type="button" class="pfchip" data-cfempty aria-pressed="' + cf.empty + '">' + esc(cfEmptySaid(none)) + '</button></div>' : '')
      + '<div class="tfind pffind">' + icon('search') + '<input class="field" id="cfq" type="search" value="' + esc(cf.q) + '" placeholder="' + esc(Tx('SayListingOrValue', "{Listing} or value")) + '" aria-label="' + esc(Tx('SaySearchTheListingsAndTheirValues', "Search the {listings} and their values")) + '"></div></div>';
  }
  function cfGrid(r) {
    if (!r.fields.length) return empty(Tx('SayNoCustomFieldsYet', "No {custom fields} yet"), Tx('SayNoneOfYourPMSConnectionsHasBroughtCustomFiel54l7', "None of your {PMS} {connections} has brought {custom fields} in. Give its {Listing} {Custom Fields} {Read} in its settings."));
    const cols = cfShown(r), want = low(cf.q).split(/\s+/).filter(Boolean);
    let rows = r.rows.filter(x => !want.length || want.every(w => low([x.t, x.parent, ...cols.map(i => x.cells[i] && x.cells[i].v)].filter(Boolean).join(' ')).includes(w)));
    if (cf.sort >= 0) { const i = cf.sort, val = x => x.cells[i] ? x.cells[i].v : null;
      rows = rows.slice().sort((a, b) => (val(a) === null) - (val(b) === null) || cf.dir * String(val(a) || '').localeCompare(String(val(b) || ''), undefined, { numeric: true, sensitivity: 'base' })); }
    const mark = i => cf.sort === i ? '<i class="cford">' + (cf.dir > 0 ? '↑' : '↓') + '</i>' : '';
    const head = '<thead><tr><th scope="col" class="cfl" data-cfsort="-1" title="' + esc(Tx('SayBackToTheListingsOrder0km7', "Back to the {listings}' order")) + '">' + esc(W('Listings')) + ' <small>' + n(rows.length) + '</small></th>'
      // the listing's custom fields at its PMS, a press away
      + '<th scope="col" class="cfh cfuh" title="' + esc(Tx('SayEachListingsCustomFieldsAtItsPMSOpenedInANew5eee', "Each {listing}'s {custom fields} at its {PMS}, opened in a new tab")) + '"><span class="cfv">' + esc(Tx('SayPMSURL6veg', "{PMS} URL")) + '</span></th>'
      + cols.map(i => { const f = r.fields[i]; return '<th scope="col" class="cfh" data-cfsort="' + i + '" title="' + esc([f.name, Tx('SayListings8f6b', "{} {listings}", n(f.n)), '@' + f.h, ...f.as.map(a => '@' + a.conn + (a.name ? ': ' + a.name : ''))].join('\n')) + '"><span class="cfv">' + esc(f.name) + ' <small>' + n(f.n) + '</small>' + mark(i) + '</span></th>'; }).join('') + '</tr></thead>';
    const cell = (x, i) => { const c = x.cells[i];
      if (!c) return '<td class="cfc none"></td>';
      return '<td class="cfc' + (c.up ? ' up' : '') + '" data-cfcell="' + esc(x.h) + ':' + i + '" tabindex="0" aria-label="' + esc(r.fields[i].name + ': ' + (cfLine(c.v)[0] || c.v)) + '"><span class="cfpv">' + esc([...(cfLine(c.v)[0] || c.v)].slice(0, 6).join('')) + '</span></td>'; };      // the first few characters, in a very small type
    return (rows.length ? '<div class="cfbox"><table class="cftab">' + head + '<tbody>' + rows.map(x => '<tr' + (x.multi ? ' class="cfmulti"' : x.parent ? ' class="cfunit"' : '') + '><th scope="row" class="cfl"><button type="button" data-cfone="' + esc(x.h) + '" title="' + esc([x.t, x.parent, ...x.src].filter(Boolean).join(' · ')) + '">' + esc(x.t) + '</button></th>'
        + (x.pms ? '<td class="cfc cfu"><a href="' + esc(x.pms.url) + '" target="_blank" rel="noopener" title="' + esc(x.pms.own ? Tx('SayOpenTheCustomFieldsOfIn07xc', "Open the {custom fields} of {} in {}", x.t, x.pms.name) : Tx('SayOpenIn0bbd', "Open {} in {}", x.t, x.pms.name)) + '" aria-label="' + esc(Tx('SayOpenTheCustomFieldsOfIn07xc', "Open the {custom fields} of {} in {}", x.t, x.pms.name)) + '">' + icon('arrow-up-right-from-square') + '</a></td>' : '<td class="cfc none"></td>')
        + cols.map(i => cell(x, i)).join('') + '</tr>').join('') + '</tbody></table></div>'
      : nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), Tx('SayNoListingFits6r0d', "No {listing} fits.")));
  }
  const cfRedraw = () => { const out = $('cfout'); if (out && cf.data) { const box = out.querySelector('.cfbox'), at = box ? box.scrollLeft : 0; out.innerHTML = cfGrid(cf.data); cfFit(); const nb = out.querySelector('.cfbox'); if (nb) nb.scrollLeft = at; } };
  // (the column it is in the order of, by its field: `-` before it, from the last to the first)
  narrows('customfields', { in: cf, redraw: cfRedraw, keys: { q: {}, empty: { get: () => (cf.empty ? '1' : ''), set: v => { cf.empty = !!v; }, wide: null }, sort: { wide: null, get: () => (cf.sort >= 0 && cf.data ? (cf.dir < 0 ? '-' : '') + cf.data.fields[cf.sort].h : cf.want || ''), set: v => { cf.want = v; cf.sort = -1; cf.dir = 1; } } } });
  // One scroll, the page's: the table is as tall as its lines, and its head stays in sight under the page's own title bar
  // as the page scrolls. Only a table wider than the page (the empty fields shown, or a phone) scrolls sideways in its
  // box, and there its head scrolls away with the page.
  function cfFit() {
    const box = document.querySelector('.pf.cfg .cfbox'); if (!box) return;
    const h = document.querySelector('#main .head'), t = box.querySelector('table');
    box.style.setProperty('--cftop', (h ? (parseFloat(getComputedStyle(h).top) || 0) + h.offsetHeight : 0) + 'px');
    box.classList.remove('cfwide');
    box.classList.toggle('cfwide', !!t && t.offsetWidth > box.clientWidth + 1);
  }
  window.addEventListener('resize', () => { if (document.querySelector('.pf.cfg')) cfFit(); });
  // the value a blob holds, shown beside it where the pointer rests (or the keyboard is): the field, the listing, the value,
  // and when it was written; its column's head is lit, since the names stand on their side
  function cfTip(td) {
    let tip = $('cftip');
    document.querySelectorAll('.cftab th.hot').forEach(t => t.classList.remove('hot'));
    const r = cf.data, key = td && td.dataset.cfcell, at = key ? key.lastIndexOf(':') : -1, x = r && key ? r.rows.find(y => y.h === key.slice(0, at)) : null, i = Number(key ? key.slice(at + 1) : -1), f = r && r.fields[i], c = x && x.cells[i];
    if (!c || !f) { if (tip) tip.hidden = true; return; }
    const th = td.closest('table').querySelector('thead th[data-cfsort="' + i + '"]'); if (th) th.classList.add('hot');
    if (!tip) { tip = document.createElement('div'); tip.id = 'cftip'; tip.className = 'cftip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    tip.innerHTML = '<b>' + esc(f.name) + '</b><small>' + esc(x.t) + (c.up ? ' · ' + esc(Tx('SayItsMultiUnitsValue6fik', "its {multi-unit}'s value")) : '') + '</small><div class="cftv">' + esc(c.v) + '</div><small>' + esc(Tx('SayWritten0fnm', "Written {}", tmStamp(c.at))) + '</small>';
    tip.hidden = false;
    const b = td.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let left = b.right + 8, top = b.top - 6;
    if (left + w > innerWidth - 8) left = b.left - w - 8;
    if (top + h > innerHeight - 8) top = innerHeight - h - 8;
    tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
  }
  document.addEventListener('mouseover', e => { if (!e.target.closest || !document.querySelector('.pf.cfg')) { const t = $('cftip'); if (t) t.hidden = true; return; } cfTip(e.target.closest('[data-cfcell]')); });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-cfcell]')) cfTip(e.target); });
  document.addEventListener('scroll', () => { const t = $('cftip'); if (t && !t.hidden) cfTip(null); }, true);
  // one value, whole, in a window: the field, the listing, when it was written, and a way to copy it
  function cfOpen(key) {
    const r = cf.data; if (!r) return;
    const at = key.lastIndexOf(':'), x = r.rows.find(y => y.h === key.slice(0, at)), i = Number(key.slice(at + 1)), f = r.fields[i], c = x && x.cells[i];
    if (!c || !f) return;
    const d = document.createElement('dialog'); d.className = 'dlg cfdlg'; d.setAttribute('aria-label', f.name);
    d.innerHTML = '<div class="sortform"><div class="dhead"><b>' + esc(f.name) + '</b><button type="button" class="tdots" data-close aria-label="' + esc(Tx('SayClose', "Close")) + '">' + icon('times') + '</button></div>'
      + '<div class="cfwin"><p class="dim">' + esc(x.t) + (c.up ? ' · ' + esc(Tx('SayTheValueOfItsMultiUnit8nld', "the value of its {multi-unit} {}", x.parent)) : '') + '</p><pre class="cfval">' + esc(c.v) + '</pre>'
      + '<p class="dim">' + esc(Tx('SayWritten0fnm', "Written {}", tmStamp(c.at))) + ' · <a class="u" href="/@' + esc(f.h) + '">@' + esc(f.h) + '</a>' + (f.as.length ? ' · ' + esc(f.as.map(a => a.name ? a.conn + ': ' + a.name : a.conn).join(', ')) : '') + '</p></div>'
      + '<div class="dfoot"><span></span><span><button type="button" class="btn line" data-cfcopy>' + icon('copy') + ' ' + esc(Tx('SayCopy', "Copy")) + '</button> <button type="button" class="btn" data-close>' + esc(Tx('SayDone', "Done")) + '</button></span></div></div>';
    cfTip(null); document.body.appendChild(d); d.showModal();
    d.addEventListener('click', async e => {
      if (e.target === d || e.target.closest('[data-close]')) return d.close();
      if (e.target.closest('[data-cfcopy]')) { try { await navigator.clipboard.writeText(c.v); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(Tx('SayItCouldNotBeCopiedHere', "It could not be copied here")); } }
    });
    d.addEventListener('close', () => d.remove());
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !document.querySelector('.pf.cfg')) return;
    const sort = e.target.closest('[data-cfsort]'), one = e.target.closest('[data-cfone]'), c = e.target.closest('[data-cfcell]'), emptyB = e.target.closest('[data-cfempty]');
    if (one) { e.preventDefault(); return late('pfListingOpen', one.dataset.cfone); }
    if (c) return cfOpen(c.dataset.cfcell);
    if (sort) { const i = Number(sort.dataset.cfsort); if (i < 0) { cf.sort = -1; cf.dir = 1; } else if (cf.sort === i) cf.dir = -cf.dir; else { cf.sort = i; cf.dir = 1; } return cfRedraw(); }
    if (emptyB) { cf.empty = !cf.empty; if (!cf.empty && cf.sort >= 0 && !cf.data.fields[cf.sort].n) cf.sort = -1; emptyB.setAttribute('aria-pressed', String(cf.empty)); const none = cf.data.fields.filter(f => !f.n).length; emptyB.textContent = cfEmptySaid(none); return cfRedraw(); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-cfcell]')) { e.preventDefault(); cfOpen(e.target.dataset.cfcell); } });
  document.addEventListener('input', e => { if (e.target.id !== 'cfq') return; cf.q = e.target.value.trim(); cfRedraw(); });

