  /* ---------- Map custom fields ----------
     A connection whose PMS has custom fields says how many it has of each kind, bookings' and listings', and opens a window
     that maps them: each field as the PMS names it, the entity on Mench it is mapped to, how many records hold a value in it,
     and which fields of the member's other connections are mapped to the same entity. Its member maps a field to another. */
  const pmsCfKind = born => born === 'ReservationCustomFields' ? Hx('SayReservations2yw6', "{reservations}") : Hx('SayListings6vyr', "{listings}");
  const pmsCfLine = c => !c.custom || !c.custom.length ? '' : '<p class="pmsev">' + coverIcon('🧩', 'puzzle-piece') + '<span>' + Hx('SayCustomFields7o5k', "{Custom fields}:")
    + ' ' + c.custom.map(k => Hx('SayOn2yf6', "{} on {}", n(k.n), pmsCfKind(k.born)) + (k.perm === 'none' ? ' <span class="dim">(' + Hx('SayNotSynced', "Not synced") + ')</span>' : '')).join(', ') + '</span>'
    + '<button type="button" class="btn small line" data-pmscf="' + esc(c.handle) + '">' + Hx('SayMapCustomFields', "Map {custom fields}") + '</button></p>';
  // the button over Live Connections: there when a connection of the member's has any
  const pmsCfAllBtn = mine => { const t = (mine || []).reduce((s, c) => s + (c.custom || []).reduce((a, k) => a + (Number(k.n) || 0), 0), 0);
    return t ? '<button type="button" class="btn small line cnxcf" data-pmscf="">' + coverIcon('🧩', 'puzzle-piece') + '<span>' + Hx('SayCustomFields7p3s', "{Custom Fields}") + '</span><b>' + n(t) + '</b></button>' : ''; };
  const pmscf = { data: null, tab: '', q: '', edit: '', conns: [] };
  async function pmsCfOpen(handle, keep = false) {
    if (!keep) Object.assign(pmscf, { data: null, tab: '', q: '', edit: '' });
    if (!keep) dialog(Tx('SayMapCustomFields', "Map {custom fields}"), coverIcon('🧩', 'puzzle-piece'), '<p class="hint">' + Hx('SayLoading7x3t', "Loading…") + '</p>' + dlgEnd(), { pmscfdlg: handle });
    const r = await ask('/api/pms/customfields?connection=' + encodeURIComponent(handle));
    if (!r || !r.ok) return dialog(Tx('SayMapCustomFields', "Map {custom fields}"), coverIcon('🧩', 'puzzle-piece'), '<p class="hint">' + esc((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p>' + dlgEnd(), { pmscfdlg: handle });
    if (r.all && !r.kinds.length) return dialog(Tx('SayCustomFields', "{Custom fields}"), coverIcon('🧩', 'puzzle-piece'), '<p class="hint">' + Hx('SayNoneOfYourConnectionsHasCustomFields8vh8', "None of your {connections} has {custom fields}.") + '</p>' + dlgEnd(), { pmscfdlg: '' });
    if (r.all) pmscf.conns = r.connections;
    pmscf.data = r; if (!pmscf.tab || !r.kinds.some(k => k.born === pmscf.tab)) pmscf.tab = r.kinds[0].born;
    pmsCfDraw();
  }
  // the chips that move between every connection and one of them, over the window
  const pmsCfWho = r => !pmscf.conns.length && !r.all ? '<div class="pfchips pmscfw"><button type="button" class="pfchip" data-pmscfgo="">' + Hx('SayAllConnections', "All {connections}") + '</button></div>'
    : '<div class="pfchips pmscfw" role="group" aria-label="' + Hx('SayConnection', "{Connection}") + '"><button type="button" class="pfchip" data-pmscfgo="" aria-pressed="' + !!r.all + '">' + Hx('SayAllConnections', "All {connections}") + '</button>'
      + pmscf.conns.map(c => '<button type="button" class="pfchip" data-pmscfgo="' + esc(c.connection) + '" aria-pressed="' + (!r.all && r.connection === c.connection) + '">' + esc(c.name) + '</button>').join('') + '</div>';
  const pmsCfTabs = (r, k, count) => '<div class="pfchips" role="tablist">' + r.kinds.map(x => '<button type="button" class="pfchip" role="tab" data-pmscfk="' + esc(x.born) + '" aria-pressed="' + (x.born === k.born) + '">' + esc(W(x.born === 'ReservationCustomFields' ? 'Reservations' : 'Listings')) + ' <small>' + n(count(x)) + '</small></button>').join('') + '</div>';
  // every connection: one row an entity, and under it each connection's field mapped to it
  function pmsCfDrawAll() {
    const r = pmscf.data, k = r.kinds.find(x => x.born === pmscf.tab) || r.kinds[0], q = pmscf.q.toLowerCase();
    const rows = k.entities.filter(u => !q || (u.entity.handle + ' ' + u.entity.name + ' ' + u.fields.map(f => f.name).join(' ')).toLowerCase().includes(q));
    const row = u => '<li class="pmscfr"><div class="pmscfa"><a class="pmscfu" href="/@' + esc(u.entity.handle) + '" data-glance="@' + esc(u.entity.handle) + '"><b>@' + esc(u.entity.handle) + '</b> <span class="dim">' + esc(u.entity.name) + '</span></a>'
      + '<small class="dim">' + pmsCfType(u.type) + ' · ' + (u.fields.length > 1 ? Hx('SayConnections8lre', "{} {connections}", n(u.fields.length)) : Hx('Say1Connection6h2b', "1 {connection}")) + ' · ' + (u.values ? Hx('SayHeldBy75xo', "held by {} {}", n(u.values), pmsCfKind(k.born)) : Hx('SayNoValuesYet61tg', "no values yet")) + '</small></div>'
      + '<ul class="pmscfc">' + u.fields.map(f => '<li><button type="button" class="u" data-pmscfgo="' + esc(f.connection) + '">' + esc(f.connectionName) + '</button><span>' + esc(f.name) + '</span><small class="dim">' + (f.values ? n(f.values) : '0') + '</small></li>').join('') + '</ul></li>';
    const body = pmsCfWho(r)
      + '<p class="hint">' + Hx('SayEveryCustomFieldYourConnectionsBroughtInByTh3wq2', "Every {custom field} your {connections} brought in, by the {entity} on {Mench} it is mapped to. Fields of the same name are one {entity}. Open {a connection} to change what its fields are mapped to.") + '</p>'
      + pmsCfTabs(r, k, x => x.entities.length)
      + k.conns.filter(c => c.perm === 'none').map(c => '<p class="hint">' + icon('circle-info') + ' ' + Hx('SayDoesNotSyncTheseGiveReadUnderWhatItSyncs1ja5', "{} does not sync these: give {} {Read} under What it syncs.", esc(c.name), esc(k.name)) + '</p>').join('')
      + (k.entities.length > 8 ? '<input class="field pmscfq" type="search" data-pmscfq value="' + esc(pmscf.q) + '" placeholder="' + Hx('SayFindAField', "Find a field") + '" aria-label="' + Hx('SayFindAField', "Find a field") + '">' : '')
      + '<p class="pmscfsum dim">' + Hx('SayEntitiesFromFieldsInConnections5tbo', "{} {entities} from {} fields in {} {connections}.", n(k.entities.length), n(k.fields), n(k.conns.length)) + '</p>'
      + (rows.length ? '<ul class="pmscf">' + rows.map(row).join('') + '</ul>' : '<p class="hint">' + (k.entities.length ? Hx('SayNoFieldByThatName3fr4', "No field by that name.") : Hx('SayNoCustomFieldsOnYet94bh', "No {custom fields} on {} yet.", pmsCfKind(k.born))) + '</p>')
      + dlgEnd();
    const d = dialog(Tx('SayCustomFields', "{Custom fields}"), coverIcon('🧩', 'puzzle-piece'), body, { pmscfdlg: '' });
    d.dataset.dirty = '';
    const qbox = d.querySelector('[data-pmscfq]'); if (qbox && pmscf.q) { qbox.focus(); qbox.setSelectionRange(qbox.value.length, qbox.value.length); }
  }
  function pmsCfDraw() {
    if (pmscf.data && pmscf.data.all) return pmsCfDrawAll();
    const r = pmscf.data, k = r.kinds.find(x => x.born === pmscf.tab) || r.kinds[0], q = pmscf.q.toLowerCase();
    const entities = new Set(k.fields.map(f => f.entity.id)), shared = k.fields.filter(f => f.also.length).length;
    const rows = k.fields.filter(f => !q || (f.name + ' ' + f.entity.handle + ' ' + f.entity.name).toLowerCase().includes(q));
    const also = f => f.also.map(a => a.other ? Hx('SayMoreOfOtherMembersConnections0nkn', "{} more of other {members}' {connections}", n(a.n)) : '<a href="/@' + esc(a.connection) + '" data-glance="@' + esc(a.connection) + '">' + esc(a.name) + '</a>' + (a.field && a.field.toLowerCase() !== f.name.toLowerCase() ? ' (' + esc(a.field) + ')' : '')).join(', ');
    const row = f => {
      const editing = pmscf.edit === f.id;
      const to = '<a class="pmscfu" href="/@' + esc(f.entity.handle) + '" data-glance="@' + esc(f.entity.handle) + '"><b>@' + esc(f.entity.handle) + '</b>' + (f.entity.name.toLowerCase() !== f.name.toLowerCase() ? ' <span class="dim">' + esc(f.entity.name) + '</span>' : '') + '</a>';
      return '<li class="pmscfr' + (editing ? ' on' : '') + '"><div class="pmscfa"><span class="pmscfn"><b>' + esc(f.name) + '</b><small>' + pmsCfType(f.type) + '</small></span><span class="pmscfto" aria-hidden="true">→</span>' + to
        + (r.mine && !editing ? '<button type="button" class="u" data-pmscfe="' + esc(f.id) + '">' + Hx('SayChange', "Change") + '</button>' : '') + '</div>'
        + '<p class="pmscfm dim">' + (f.values ? Hx('SayHeldBy7isc', "Held by {} {}", n(f.values), pmsCfKind(k.born)) : Hx('SayNoHoldAValueYet7my4', "No {} hold a value yet", pmsCfKind(k.born))) + (f.also.length ? ' · ' + Hx('SayAlsoMappedFrom1qrq', "Also mapped from {}", also(f)) : '') + '</p>'
        + (editing ? '<div class="pmscfx"><select class="field" data-pmscft aria-label="' + Hx('SayMapTo0ptq', "Map {} to", esc(f.name)) + '"><option value="">' + Hx('SayMapItTo3p8f', "Map it to…") + '</option>'
          + k.choices.filter(u => u.id !== f.entity.id).map(u => '<option value="' + esc(u.handle) + '">' + esc(u.name) + ' · @' + esc(u.handle) + '</option>').join('')
          + '<option value="new">' + Hx('SayAnEntityOfItsOwn0okj', "{An entity} of its own: {}", esc(f.name)) + '</option></select>'
          + '<button type="button" class="btn small" data-pmscfs="' + esc(f.id) + '">' + Hx('SayMapIt', "Map it") + '</button><button type="button" class="btn small line" data-pmscfc>' + Hx('SayCancel', "Cancel") + '</button>'
          + '<small class="dim">' + Hx('SayWhatHoldInItMovesToTheEntityYouChoose1kc9', "What {} hold in it moves to the {entity} you choose.", pmsCfKind(k.born)) + '</small></div>' : '') + '</li>';
    };
    const body = pmsCfWho(r) + '<p class="hint">' + Hx('SayEachCustomFieldOfIsAnEntityOnMenchWhichHolds5xt4', "Each {custom field} of {} is {an entity} on {Mench}, which holds what your {} hold in it. A field of the same name in another {connection} is the same {entity}, until you map it to another.", esc(r.name), pmsCfKind(k.born)) + '</p>'
      + pmsCfTabs(r, k, x => x.fields.length)
      + (k.perm === 'none' ? '<p class="hint">' + icon('circle-info') + ' ' + Hx('SayNotSyncedGiveReadUnderWhatItSyncsToBringThem476i', "Not synced: give {} {Read} under What it syncs to bring them in.", esc(k.name)) + '</p>' : '')
      + (r.running ? '<p class="hint">' + icon('rotate') + ' ' + Hx('SayIsSyncingRightNowAFieldCanBeMappedOnceItIsDo73a1', "{} is syncing right now: a field can be mapped once it is done.", esc(r.name)) + '</p>' : '')
      + (k.fields.length > 8 ? '<input class="field pmscfq" type="search" data-pmscfq value="' + esc(pmscf.q) + '" placeholder="' + Hx('SayFindAField', "Find a field") + '" aria-label="' + Hx('SayFindAField', "Find a field") + '">' : '')
      + (k.fields.length ? '<p class="pmscfsum dim">' + Hx('SayFieldsMappedToEntitiesSharedWithAnotherConne37vt', "{} fields, mapped to {} {entities}. {} shared with another {connection}.", n(k.fields.length), n(entities.size), n(shared)) + '</p>' : '')
      + (rows.length ? '<ul class="pmscf">' + rows.map(row).join('') + '</ul>' : '<p class="hint">' + (k.fields.length ? Hx('SayNoFieldByThatName3fr4', "No field by that name.") : Hx('SayHasNoCustomFieldsOnYet9hhe', "{} has no {custom fields} on {} yet.", esc(r.pms), pmsCfKind(k.born))) + '</p>')
      + dlgEnd();
    const d = dialog(Tx('SayMapCustomFieldsOf6e54', "Map {custom fields} of {}", r.name), coverIcon('🧩', 'puzzle-piece'), body, { pmscfdlg: r.connection });
    d.dataset.dirty = '';
    const qbox = d.querySelector('[data-pmscfq]'); if (qbox && pmscf.q) { qbox.focus(); qbox.setSelectionRange(qbox.value.length, qbox.value.length); }
  }
  const pmsCfType = t => t === 'decimal' ? Hx('SayNumber', "Number") : t === 'date' ? Hx('SayDate', "Date") : t === 'time' ? Hx('SayTime', "Time") : Hx('SayText', "Text");
  document.addEventListener('click', async e => {
    const open = e.target.closest('[data-pmscf]'); if (open) { e.preventDefault(); e.stopPropagation(); return pmsCfOpen(open.dataset.pmscf); }
    const box = e.target.closest('form[data-pmscfdlg]'); if (!box || !pmscf.data) return;
    const go = e.target.closest('[data-pmscfgo]');
    if (go) { e.preventDefault(); const tab = pmscf.tab; Object.assign(pmscf, { q: '', edit: '' }); pmscf.tab = tab; return pmsCfOpen(go.dataset.pmscfgo, true); }
    const tab = e.target.closest('[data-pmscfk]'), edit = e.target.closest('[data-pmscfe]'), cancel = e.target.closest('[data-pmscfc]'), save = e.target.closest('[data-pmscfs]');
    if (tab) { pmscf.tab = tab.dataset.pmscfk; pmscf.edit = ''; pmscf.q = ''; return pmsCfDraw(); }
    if (edit) { pmscf.edit = edit.dataset.pmscfe; return pmsCfDraw(); }
    if (cancel) { pmscf.edit = ''; return pmsCfDraw(); }
    if (save) {
      const sel = box.querySelector('[data-pmscft]'), to = sel ? sel.value : '';
      if (!to) return sayIn(box, Tx('SayChooseWhatToMapItTo', "Choose what to map it to"));
      const k = pmscf.data.kinds.find(x => x.born === pmscf.tab), f = k.fields.find(x => x.id === save.dataset.pmscfs);
      if (f && f.values && !(await sure(Tx('SayMapToAnotherEntity3dle', "Map {} to another {entity}?", f.name), Tx('SayMapIt', "Map it"), Tx('SayTheThatHoldAValueInItMoveToItCanBeMappedBack6h0n', "The {} {} that hold a value in it move to {}. It can be mapped back the same way.", n(f.values), pmsCfKind(k.born), to === 'new' ? Tx('SayAnEntityOfItsOwn2nvt', "{an entity} of its own") : '@' + to)))) return;
      save.disabled = true; sayIn(box, '');
      const r = await post('/api/pms/mapcustom', { connection: pmscf.data.connection, kind: pmscf.tab, field: save.dataset.pmscfs, to }).catch(() => null);
      if (!r || !r.ok) { save.disabled = false; return sayIn(box, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      toast(Tx('SayMappedToValuesMoved0dvv', "Mapped to @{}: {} values moved", r.to ? r.to.handle : '', n(r.moved)));
      pmscf.edit = '';
      return pmsCfOpen(pmscf.data.connection, true);
    }
  });
  document.addEventListener('input', e => {
    const q = e.target.closest && e.target.closest('[data-pmscfq]'); if (!q || !pmscf.data) return;
    pmscf.q = q.value.trim(); pmsCfDraw();
  });
  // Open or close what stands under a connection's line, and remember it while the page is open.
  let pmsCame = 0;                                             // what came of a sign-in at an app's maker is said once: this is the one that was
  function pmsOpenUp(handle, open = true) {
    const key = String(handle).toLowerCase();
    if (open) pmsWide.add(key); else pmsWide.delete(key);
    for (const a of document.querySelectorAll('.pmsc')) {
      if (a.dataset.pmskey !== key) continue;
      a.classList.toggle('open', open);
      const d = a.querySelector('.pmsd'), t = a.querySelector('[data-pmswide]');
      if (d) d.hidden = !open;
      if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (open) pmsMailOpen();
  }
  // a press anywhere on a connection's row opens or closes its details, as its arrow does (its name still leads to its entity)
  document.addEventListener('click', e => { const row = !e.target.closest('[data-pmswide], a, button, select, input') && e.target.closest('.pmsl'), t = e.target.closest('[data-pmswide]') || (row && row.querySelector('[data-pmswide]')); if (t) pmsOpenUp(t.dataset.pmswide, t.getAttribute('aria-expanded') !== 'true'); });
  // The line of a connection says how its run stands, as its report does under it.
  const pmsSay = (handle, run) => {
    const key = String(handle).toLowerCase(), c = ((pmsSeen && pmsSeen.connections) || []).find(x => x.handle.toLowerCase() === key);
    let moved = false;
    for (const a of document.querySelectorAll('.pmsc[data-pmsconn]')) { const at = a.dataset.pmskey === key ? a.querySelector('[data-pmsstate]') : null; if (at && c) { at.innerHTML = pmsMark(c, run); if (a.closest('.cnx') && pmsBad(c, run) !== !!a.closest('.cnxbad')) moved = true; } }
    // one that went wrong, or came right, belongs in the other list: the page is drawn again, once
    if (moved && !pmsMoving) { pmsMoving = true; setTimeout(() => { pmsMoving = false; if (onApp()) render(); }, 400); }
  };
  let pmsMoving = false;
  const pmsHere = () => onApp() || !!document.querySelector('.pmsc');
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('select[data-pmsperm]'); if (!sel) return;
    const box = sel.closest('[data-pmsperms]'), handle = box && box.dataset.pmsperms; if (!handle) return;
    const was = [...sel.options].find(o => o.defaultSelected), row = sel.closest('.pmselr');
    sel.disabled = true;
    const r = await post('/api/pms/permit', { connection: handle, set: { [sel.dataset.pmsperm]: sel.value } }).catch(() => null);
    sel.disabled = false;
    if (!r || !r.ok) { if (was) sel.value = was.value; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    for (const o of sel.options) o.defaultSelected = o.value === sel.value;
    if (row) row.classList.toggle('off', sel.value === 'none');
    toast(sel.value === 'none' ? Tx('SayIsNoLongerSyncedWhatWasBroughtInStays8oes', "{} is no longer synced. What was brought in stays", sel.getAttribute('aria-label')) : sel.value === 'write' ? Tx('SayReadAndWhatYouChangeHereIsSent7dij', "{}: read, and what you change here is sent", sel.getAttribute('aria-label')) : Tx('SayReadAndKeptInStep1dc3', "{}: read, and kept in step", sel.getAttribute('aria-label')));
    if (pmsHere()) render();
  });
  document.addEventListener('change', async e => {      // how much an agent is told of what an intent names (pmsTold, apps/3900164.page.js)
    const sel = e.target.closest && e.target.closest('select[data-pmstold]'); if (!sel) return;
    const box = sel.closest('[data-pmsperms]'), handle = box && box.dataset.pmsperms; if (!handle) return;
    const was = [...sel.options].find(o => o.defaultSelected);
    sel.disabled = true;
    const r = await post('/api/pms/permit', { connection: handle, told: Number(sel.value) }).catch(() => null);
    sel.disabled = false;
    if (!r || !r.ok) { if (was) sel.value = was.value; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    for (const o of sel.options) o.defaultSelected = o.value === sel.value;
    toast(Tx('SayFromNowOnItIsTold6zz7', "From now on it is told: {}", sel.options[sel.selectedIndex].text));
  });
  // On the page of a PMS: the member's connections to it, each managed there as in the app, and a way to add one.
  async function pmsOf(handle) {
    const r = await get('/api/pms?app=' + encodeURIComponent(handle)).catch(() => null), p = r && r.ready ? (r.pmss || [])[0] : null, mine = p ? r.connections || [] : [];
    if (!p || (!r.allowed && !mine.length)) return '';
    ready = cnLive(r);
    return '<section class="pmsat"><h2 class="sec cnxh"><span>' + pic('PMSConnections', 'link') + esc(W('PMSConnections')) + '<b>' + n(mine.length) + '</b></span>' + (mine.length ? cnxClock() : '') + '</h2>'
      + (mine.length ? '<div class="pmscs cnx">' + mine.map(c => pmsCard(c, r)).join('') + '</div>' : '')
      + (r.allowed && p.connectable ? '<p class="pad"><button type="button" class="btn small" data-pmsopen="' + esc(p.handle) + '">' + pic('PMSConnect', 'plus') + esc(W('PMSConnect')) + '</button></p>' : '') + '</section>';
  }
  const pmsKept = new Map(), pmsOpened = new Map();           // by connection: its latest report, and the kinds standing open in it (kept while the page is open, so a page drawn again shows it as it was)
  const pmsOff = new Map(), pmsLive = new Set();              // by connection: the kinds a member unticked in its preview; the connections with an import under way
  const pmsBox = handle => $('pmsr-' + String(handle).toLowerCase());
  const pmsAgoText = t => ago(t) === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", ago(t));
  // the site PMS Importer is open on, as Mench names it: what is connected and imported here is placed under its entity
  // a report names the site its connection belongs to; with none, the site the page is open on
  const pmsSiteOf = r => (r && r.site) || (pmsSeen && pmsSeen.site) || { handle: SITE.handle, name: SITE.name, cover: '', host: '' };
  const pmsAt = s => s.handle ? '<a class="u" href="/@' + esc(s.handle) + '" data-glance="@' + esc(s.handle) + '">@' + esc(s.handle) + '</a>' : esc(s.name || Tx('SayThisSite8caw', "this {site}"));
  const pmsMany = (count, one, many) => count === 1 ? one('<b>1</b>') : many('<b>' + n(count) + '</b>');
  // (a connection that holds no property, person, booking or intent, such as a hosting or a code account, is said by the kinds it does hold, as Mench names them)
  const pmsHolds = t => { if (!t.properties && !t.people && !t.reservations && !t.intents && t.kinds && t.kinds.length) return t.kinds.map(k => '<b>' + n(k.n) + '</b> ' + esc(k.name)).join(', ');
    return listed([pmsMany(t.properties, b => Hx('SayListing5l8u', "{} {listing}", b), b => Hx('SayListings8f6b', "{} {listings}", b)), pmsMany(t.people, b => Hx('SayPerson6wt2', "{} person", b), b => Hx('SayPeople4zq0', "{} people", b)),
      pmsMany(t.reservations, b => Hx('SayReservation913v', "{} {reservation}", b), b => Hx('SayReservations8a6i', "{} {reservations}", b)), ...(t.intents ? [pmsMany(t.intents, b => Hx('SayIntent9vsm', "{} {intent}", b), b => Hx('SayIntents0htp', "{} {intents}", b))] : [])]); };
  // What a connection has brought in so far, counted on Mench: the three totals, then each kind, a press away from reading it.
  const pmsBrought = c => { const t = c.totals; if (!t || !t.kinds.length) return '';
    return '<div class="pmst"><p>' + Hx('SayOnMenchFromThisConnection31ic', "On {Mench} from this {connection}: {}", '' + pmsHolds(t) + (c.last ? '<span class="dim"> ' + Hx('SayLastImport7emv', "· last import {}", '' + pmsAgo(c.last.at) + (c.last.state === 'done' ? '' : ' ' + (c.last.state === 'stopped' ? Hx('SayStoppedBeforeItsEnd1tdh', "(stopped before its end)") : Hx('SayStoppedOnAnError7g4h', "(stopped on an error)")))) + '</span>' : '')) + '</p><div class="pmschips">'
      + t.kinds.map(k => (k.opens ? '<button type="button" class="pmschip" data-pmsbrowse="' + esc(c.handle) + '" data-kind="' + esc(k.handle) + '" title="' + Hx('SayReadThem', "Read them") + '">' : '<a class="pmschip" href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">')
        + coverIcon(k.cover, 'cube') + '<b>' + n(k.n) + '</b>' + esc(k.name) + (k.opens ? '</button>' : '</a>')).join('') + '</div></div>'; };
