  /* ---------- history: the numbers for everyone, and every chain for whoever may read it (the History app) ----------
     The app @history shows what the ledger holds and its latest hash. An administrator also gets the ledger itself there, chain by
     chain, newest first. The list goes on by itself as the reader scrolls. It is narrowed and ordered from the bar above
     it, and what was asked for is in the address, so a narrowed list can be bookmarked and sent: every chain of one entity or one
     intent stands behind the app (/history/@Handle, /history/Hashtag), and what else after a ? (kind= type= not= site= by= up= down=
     left= right= from= to= state= q= order=). A chain opens in place to show every field it has,
     and its hash is checked there, in the browser. Its address followed by a number is one chain on its own. Every five seconds an open page
     asks for what was written since, and shows it.
     The app (@history), the fields of a chain (the entities under @ideachains), the kinds, and the words Sort By and Filter By
     are entities on the ledger: each is shown under its own name and icon, in the ledger's order. So are the words for leaving
     types out (@ExcludesAny) and the list of types that can be left out in one press (@HiddenTransaction). */
  const LG_KEYS = ['kind', 'type', 'not', 'site', 'app', 'by', 'up', 'down', 'left', 'right', 'entity', 'intent', 'from', 'to', 'state', 'q', 'order', 'at'];
  const LG_AT = ['app', 'by', 'up', 'down', 'entity'], LG_TAG = ['left', 'right', 'intent'];     // the filters that name an entity, and the ones that name an intent
  const LG_BY = { new: 'id', old: 'id', late: 'time', early: 'time', long: 'value' };      // the field each order goes by; the orders themselves are the ledger's (@LedgerOrders, menus.js)
  const lg = { open: false, rows: new Map(), entities: {}, intents: {}, types: {}, fields: [], nodes: [], kinds: [], sites: [], lists: [], out: [], tip: 0, pulse: '', order: 'new', again: '', seq: 0 };
  const lgParams = () => { const sp = new URLSearchParams(location.search), on = onOf(route()[1]), p = {}; for (const k of LG_KEYS) { const v = ((k === 'q' && typedAt()) || (k === 'entity' && on.entity) || (k === 'intent' && lgNamed(on.intent) && on.intent) || sp.get(k) || '').trim(); if (v) p[k] = v; } return p; };
  const lgNamed = tag => /\D/.test(tag || '');                // (an intent named by its number is asked for in a field: a number alone behind the app is a chain)
  const lgHref = ({ q, entity, intent, ...p }) => appOn('ledger', [entity && '@' + entity, lgNamed(intent) && intent], lgNamed(intent) ? p : { ...p, intent }) + typedTo(q);      // (the words looked for stand after the #: page/start.js, question)
  // The types left out (?not=, with commas between), and the same address with one more left out or one let back in.
  const lgNot = p => String(p.not || '').split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean);
  const lgWithout = (p, ref, back) => {
    const q = { ...p }, rest = lgNot(p).filter(x => x.toLowerCase() !== String(ref).toLowerCase());
    if (!back) rest.push(String(ref));
    delete q.at; delete q.not;
    return rest.length ? { ...q, not: rest.join(',') } : q;
  };
  // What the server is asked: the same, with each day turned into the instant it starts or ends where the reader is.
  function lgQuery(p, extra) {
    const s = new URLSearchParams(p), day = (v, add) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3] + add).toISOString() : ''; };
    for (const [k, add] of [['from', 0], ['to', 1]]) if (p[k]) { const t = day(p[k], add); if (t) s.set(k, t); else s.delete(k); }
    for (const k in extra || {}) s.set(k, extra[k]);
    return '/api/chains?' + s.toString();
  }
  // What came with a batch is kept, so a chain can be drawn again when it is opened.
  function lgKeep(r, start) {
    if (start) { lg.rows.clear(); lg.entities = {}; lg.intents = {}; lg.types = {}; lg.gone = {}; lg.tip = 0; lg.out = (r.on || {}).not || []; }
    Object.assign(lg.entities, r.entities); Object.assign(lg.intents, r.intents); Object.assign(lg.types, r.types); Object.assign(lg.gone, r.gone || {});
    for (const k of ['fields', 'nodes', 'kinds', 'sites', 'lists']) if (r[k]) lg[k] = r[k];
    for (const row of r.rows) lg.rows.set(row.id, row);
    if (r.tip > lg.tip) lg.tip = r.tip;
  }
  // A field of a chain as the ledger has it: its name, and its icon. A field the ledger does not list is not shown.
  const lgField = key => lg.fields.find(f => f.key === key), lgName = key => (lgField(key) || {}).name || key;
  const lgTime = us => new Date(Number(String(us).slice(0, -3) || 0));
  const lgEntity = id => { const u = lg.entities[id]; return u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(u[0]) + '</a>' : '<span class="gone" title="' + Hx('SayThisEntityIsNoLongerOnMench4ufh', "This {entity} is no longer on {Mench}") + '">@' + esc(lg.gone['@' + id] || id) + '</span>'; };
  const lgIntent = id => { const h = lg.intents[id]; return h ? '<a class="tag" href="/' + esc(h) + '">#' + esc(h) + '</a>' : '<span class="gone" title="' + Hx('SayThisWasRemoved', "This was removed") + '">#' + esc(lg.gone['#' + id] || id) + '</span>'; };
  const lgChain = id => '<a class="cid" href="' + appOn('ledger', id) + '">' + esc(id) + '</a>';
  // An entity chain holds a handle, a picture, a name and a bio, one to a line.
  const lgProfile = r => { const l = String(r.value || '').split('\n'), u = lg.entities[r.ui] || [];
    return r.value === undefined ? { handle: u[0] || String(r.ui), name: u[1] || '', cover: u[2] || '', bio: '' } : { handle: l[0].replace(/^@/, ''), cover: l[1] || '', name: l[2] || '', bio: l.slice(3).join('\n').trim() }; };
  // The filled places of a link, in the direction its kind reads.
  const LG_SLOTS = { follows: ['ui', 'uo', 'pi', 'po'], views: ['ui', 'pi', 'po', 'uo'], mentions: ['pi', 'ui', 'po', 'uo'], ideas: ['pi', 'po', 'ui', 'uo'] };
  const lgSlots = (r, t) => (LG_SLOTS[t.kind] || LG_SLOTS.views).filter(k => r[k] !== null).map(k => k[0] === 'u' ? lgEntity(r[k]) : lgIntent(r[k])).join('<i class="to">→</i>');
  // One chain as a line: what it is, between what, its type, who wrote it and where, and when. Its type is named as the ledger names it.
  function chainRow(r, opened, alone) {
    const t = lg.types[r.type] || { name: '', mark: '', icon: '', kind: '' }, when = lgTime(r.us);
    let badge, title, sub = '';
    if (r.is === 'entity') {
      const v = lgProfile(r), u = lg.entities[r.ui];
      badge = avatar(v); sub = v.bio;
      title = (u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(v.handle) + '</a>' : '<span class="gone">@' + esc(v.handle) + '</span>') + (v.name ? '<span class="nm">' + esc(v.name) + '</span>' : '');
    } else if (r.is === 'intent') {
      badge = '<span class="av sq">#</span>'; sub = r.text || '';
      title = '<span class="tt">' + esc(r.title || String(r.value || '').split('\n')[0]) + '</span>' + lgIntent(r.pi);
    } else if (r.is === 'void') {
      badge = '<span class="av sq dark">×</span>';
      title = '<span class="tt">' + Hx('SayTakesBack4ew5', "Takes back {}", lgChain(r.voids)) + '</span>';
    } else {
      badge = '<span class="av sq soft">' + (t.mark ? esc(t.mark) : typeIcon({ icon: t.icon }) || esc((t.name || '?').slice(0, 1))) + '</span>';
      sub = r.title || r.value || ''; title = lgSlots(r, t);
    }
    const site = (lg.entities[r.site] || [])[1] || (lg.entities[r.site] || [])[0] || '';
    const app = r.app && lgField('app') ? '<span title="' + esc(lgName('app')) + '">' + esc((lg.entities[r.app] || [])[1] || (lg.entities[r.app] || [])[0] || String(r.app)) + '</span>' : '';      // the app it was written through, where it names one
    const facts = [lgEntity(r.by), esc(site), app, '<span title="' + esc(lgName('id')) + '">' + r.id + '</span>'].filter(Boolean).join(' · ');
    const flags = (r.voidedBy !== null ? '<em class="out" title="' + Hx('SayInteractionReplacedOrRemovedIt19g0', "{Interaction} {} replaced or removed it", esc(r.voidedBy)) + '">' + Hx('SayRemoved99zp', "removed") + '</em>' : '')
      + (r.voids !== null && r.is !== 'void' ? '<em title="' + Hx('SayItTookThePlaceOfInteraction4mwy', "It took the place of {interaction} {}", esc(r.voids)) + '">' + Hx('SayReplaces69gj', "replaces {}", esc(r.voids)) + '</em>' : '');
    return '<details class="chain' + (alone ? ' one' : '') + '" data-chain="' + r.id + '"' + (opened ? ' open' : '') + '><summary>' + badge + '<div><div class="who"><b>' + title + '</b><span title="' + esc(when.toLocaleString()) + '">' + ago(when) + '</span></div>'
      + '<div class="ctx">' + via({ name: t.name || String(r.type), mark: r.is === 'link' ? t.mark : '' }) + '<span class="dim">' + facts + '</span>' + flags + '</div>'
      + (r.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : r.empty ? '<div class="val dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</div>' : sub ? '<div class="val">' + esc(sub) + '</div>' : '')
      + '</div></summary><div class="cbody">' + (opened ? chainBody(r, alone) : '') + '</div></details>';
  }
  const DIR = { follows: '@ \u2192 @', views: '@ \u2192 #', mentions: '# \u2192 @', ideas: '# \u2192 #' };      // what each kind of link joins
  // Every field of one chain, each under the name the ledger gives it, in the ledger's order. Drawn when the chain is opened.
  function chainBody(r, alone) {
    const t = lg.types[r.type] || { name: '' }, when = lgTime(r.us), utc = when.toISOString().replace(/\.\d+Z$/, '.' + String(r.us).padStart(6, '0').slice(-6) + 'Z');
    const stored = (sign, x) => ' <code class="dim" title="' + Hx('SayHowMenchStoresIt5okk', "How {Mench} stores it") + '">' + sign + esc(x) + '</code>';
    const entity = x => lgEntity(x) + ((lg.entities[x] || [])[1] ? ' <span class="dim">' + esc(lg.entities[x][1]) + '</span>' : '') + stored('@', x), intent = x => lgIntent(x) + stored('#', x);
    const show = {
      id: () => '<b>' + r.id + '</b>' + (alone ? '' : ' <a class="btn line small" href="' + appOn('ledger', r.id) + '">' + Hx('SayOpenOnItsOwn', "Open on its own") + '</a>'),
      voids: () => [r.voids === null ? '' : lgChain(r.voids) + ' <span class="dim">' + (r.is === 'void' ? Hx('SayWhichItRemoves2eia', "which it removes") : Hx('SayWhichItReplaces4a8o', "which it replaces")) + '</span>', r.voidedBy === null ? '' : Hx('SayRemovedOrReplacedBy762k', "Removed or replaced by {}", lgChain(r.voidedBy))].filter(Boolean).join('<br>'),
      time: () => esc(when.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })) + ' <code class="dim" title="' + Hx('SayTheTimeOfTheInteractionInUTCToTheMicrosecond4iuf', "The time of the {interaction}, in UTC, to the microsecond") + '">' + esc(utc) + '</code>',
      type: () => via({ name: t.name || '', mark: t.mark }) + stored('@', r.type) + (DIR[t.kind] ? ' <span class="dim">' + DIR[t.kind] + '</span>' : ''),
      site: () => entity(r.site), by: () => entity(r.by),
      app: () => r.app ? entity(r.app) : '<span class="dim">' + Hx('SayNoneItIsFromBeforeInteractionsNamedTheirAppO7zav', "None: it is from before {interactions} named their {app}, or the server made it by itself") + '</span> <code class="dim">0</code>',
      ui: () => r.ui === null ? '' : entity(r.ui), uo: () => r.uo === null ? '' : entity(r.uo), pi: () => r.pi === null ? '' : intent(r.pi), po: () => r.po === null ? '' : intent(r.po),
      num: () => r.num === null ? '' : '<code>' + esc(r.num) + '</code>',
      value: () => r.hidden ? '<span class="dim">' + icon('lock') + ' ' + Hx('SayAPrivateValueItIsKeptOnMenchAndIsNotShownHer24p1', "{A private value}. It is kept on {Mench} and is not shown here.") + '</span>'
        : r.value === undefined ? (r.empty ? '<span class="dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</span>' : '')
        : '<pre>' + esc(r.value) + '</pre>' + (r.cut ? '<a class="at" href="' + appOn('ledger', r.id) + '">' + Hx('SayTheValueGoesOnOpenTheInteractionOnItsOwnToRe039p', "The value goes on. Open the {interaction} on its own to read all of it.") + '</a>' : '') + '<span class="sub">' + n(r.size) + (r.size === 1 ? ' ' + Hx('SayByte3kza', "byte") : ' ' + Hx('SayBytes0viy', "bytes")) + '</span>',
    };
    // the same chain, looked for from each of its fields: one press narrows the list to the chains that share it (what is left out stays left out)
    const stay = !alone && lgParams().not ? { not: lgParams().not } : {};
    const u = x => (lg.entities[x] || [])[0], p = x => lg.intents[x], near = [], add = (label, q) => near.push('<a href="' + esc(lgHref({ ...q, ...stay })) + '">' + esc(label) + '</a>');
    if (lgField('type')) add(lgName('type') + ': ' + (t.name || r.type), { type: r.type });
    if (lgField('site') && u(r.site)) add(lgName('site') + ': ' + (lg.entities[r.site][1] || u(r.site)), { site: u(r.site) });
    if (lgField('app')) { if (r.app && u(r.app)) add(lgName('app') + ': ' + (lg.entities[r.app][1] || u(r.app)), { app: u(r.app) }); else if (!r.app) add(lgName('app') + ': ' + Tx('SayNone9j2t', "none"), { app: '0' }); }
    if (lgField('by') && u(r.by)) add(lgName('by') + ': @' + u(r.by), { by: u(r.by) });
    for (const [key, name] of [['ui', 'up'], ['uo', 'down']]) if (lgField(key) && r[key] !== null && u(r[key])) add(lgName(key) + ': @' + u(r[key]), { [name]: u(r[key]) });
    for (const [key, name] of [['pi', 'left'], ['po', 'right']]) if (lgField(key) && r[key] !== null && p(r[key])) add(lgName(key) + ': #' + p(r[key]), { [name]: p(r[key]) });
    for (const x of new Set([r.ui, r.uo].filter(x => x !== null && u(x)))) add(W('entities') + ': @' + u(x), { entity: u(x) });
    for (const x of new Set([r.pi, r.po].filter(x => x !== null && p(x)))) add(W('intents') + ': #' + p(x), { intent: p(x) });
    // and the other way: one press leaves this chain's type out of the list being read, or every type of a list the ledger keeps it in
    const base = alone ? {} : lgParams(), off = new Set(alone ? [] : lg.out.map(x => String(x.id))), out = [];
    if (lgField('type') && !off.has(String(r.type))) out.push('<a href="' + esc(lgHref(lgWithout(base, r.type))) + '">' + esc(lgName('type') + ': ' + (t.name || r.type)) + '</a>');
    for (const l of lg.lists) if (l.types.includes(r.type) && !off.has(String(l.id))) out.push('<a href="' + esc(lgHref(lgWithout(base, l.id))) + '"' + (l.about ? ' title="' + esc(l.about) + '"' : '') + '>' + coverIcon(l.cover) + ' ' + esc(l.name) + '</a>');
    return '<dl>' + lg.fields.map(f => { const html = show[f.key] ? show[f.key]() : ''; return html === '' ? '' : '<dt' + (f.about ? ' title="' + esc(f.about) + '"' : '') + '>' + coverIcon(f.cover) + ' ' + esc(f.name) + '</dt><dd>' + html + '</dd>'; }).join('') + '</dl>'
      + (near.length ? '<div class="near"><span>' + pic('FilterBy') + ' ' + esc(W('FilterBy')) + '</span>' + near.join('') + '</div>' : '')
      + (out.length ? '<div class="near out"><span>' + esc(W('ExcludesAny')) + '</span>' + out.join('') + '</div>' : '');
  }
  async function chainOpened(d) {
    const r = lg.rows.get(Number(d.dataset.chain)), body = d.querySelector('.cbody');
    if (r && body && !body.firstChild) body.innerHTML = chainBody(r, d.classList.contains('one'));
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.chain') && d.open) chainOpened(d); }, true);

  // The numbers at the top, each under the name the ledger gives what it counts, and the line under them.
  const since = t => { const a = ago(t); return a === 'now' ? Tx('SayJustNow7at0', "just now") : a ? Tx('SayAgo072k', "{} ago", a) : ''; };          // nothing is said of a time this clock has not reached
  const lgLast = l => !l.last ? Tx('SayThereAreNoInteractionsYet5bqu', "There are no {interactions} yet.") : Hx('SayTheLatestIsInteraction5m4d', "The latest is {interaction} {}.", '<code>' + esc(l.last.id) + '</code>' + (since(l.last.time) ? Hx('SayWritten4v6e', ", written {}", esc(since(l.last.time))) : ''));
  function lgSummary(l) {
    const tile = (key, handle) => '<a href="/@' + esc(H(handle)) + '"' + ((word(handle) || {}).about ? ' title="' + esc(word(handle).about) + '"' : '') + '><b data-n="' + key + '">' + n(l[key]) + '</b>' + esc(W(handle)) + '</a>';
    return '<div class="lsum"><div class="tiles">' + tile('chains', 'ideachains') + tile('entities', 'entities') + tile('intents', 'intents') + tile('links', 'links') + '</div>'
      + '<p class="hint"><span class="pulse"></span>' + Hx('SayEveryInteractionEachWrittenAfterTheOneBefore4o68', "Every {interaction}, each written after the one before it and never changed once written.") + ' <span data-last>' + lgLast(l) + '</span>'
      + '</p></div>';
  }
  // The bar over the list. First what a chain is: entities, intents and the kinds of link, as chips. Then, behind one button, a
  // filter for each field the ledger lists, in its order. What is on shows as chips that can be taken off one by one.
  function lgFilters(p, r) {
    const drop = (...keys) => { const q = { ...p }; for (const k of [...keys, 'at']) delete q[k]; return q; };
    const chip = (x, q, on) => '<a data-keep href="' + esc(lgHref(q)) + '"' + (on ? ' aria-current="true"' : '') + (x.about ? ' title="' + esc(x.about) + '"' : '') + '>' + esc(x.name) + '</a>';
    const typeName = id => { const node = lg.nodes.find(x => String(x.id) === String(id)); if (node) return node.name; for (const k of lg.kinds) for (const t of k.types) if (String(t.id) === String(id)) return (t.mark ? t.mark + ' ' : '') + t.name; return String(id); };
    const siteOf = h => lg.sites.find(s => s.handle.toLowerCase() === String(h || '').toLowerCase()), o = r.on || {};
    const at = k => '@' + String(o[k] || p[k]).replace(/^@/, ''), tag = k => '#' + String(o[k] || p[k]).replace(/^#/, '');
    const on = [p.type ? ['type', lgName('type') + ': ' + typeName(p.type)] : null, p.site ? ['site', lgName('site') + ': ' + ((siteOf(p.site) || {}).name || p.site)] : null,
      p.app ? ['app', lgName('app') + ': ' + (/^(0|none)$/i.test(p.app) ? Tx('SayNone9j2t', "none") : at('app'))] : null, p.by ? ['by', lgName('by') + ': ' + at('by')] : null, p.up ? ['up', lgName('ui') + ': ' + at('up')] : null, p.down ? ['down', lgName('uo') + ': ' + at('down')] : null,
      p.left ? ['left', lgName('pi') + ': ' + tag('left')] : null, p.right ? ['right', lgName('po') + ': ' + tag('right')] : null,
      p.entity ? ['entity', W('entities') + ': ' + at('entity')] : null, p.intent ? ['intent', W('intents') + ': ' + tag('intent')] : null,
      p.q ? ['q', lgName('value') + ': “' + p.q + '”'] : null, p.from ? ['from', Tx('SayFrom9g2s', "{} from {}", lgName('time'), p.from)] : null, p.to ? ['to', Tx('SayTo22du', "{} to {}", lgName('time'), p.to)] : null,
      p.state === 'live' || p.state === 'voided' ? ['state', lgName('voids') + ': ' + (p.state === 'live' ? Tx('SayNo8o11', "no") : Tx('SayYes472m', "yes"))] : null, p.at ? ['at', Tx('SayFrom9g2s', "{} from {}", lgName('id'), p.at)] : null,
      // a type left out, each taken back on its own (a whole list left out shows among the chips above instead)
      ...(o.not || []).filter(x => !lg.lists.some(l => l.id === x.id)).map(x => ['not', lgName('type') + ', ' + W('ExcludesAny') + ': ' + (typeName(x.id) === String(x.id) ? x.name : typeName(x.id)), lgWithout(p, x.ref, true)])].filter(Boolean);
    const whole = lg.lists.map(l => { const now = (o.not || []).find(x => x.id === l.id); return chip({ name: W('ExcludesAny') + ': ' + l.name, about: l.about }, lgWithout(p, now ? now.ref : l.id, !!now), !!now); }).join('');
    const text = (name, hint, list) => '<input class="field" name="' + name + '" value="' + esc(p[name] || '') + '" placeholder="' + esc(hint) + '" autocomplete="off" autocapitalize="off" spellcheck="false"' + (list ? ' list="' + list + '"' : '') + '>';
    const pick = (name, opts) => '<select class="field" name="' + name + '">' + opts + '</select>', opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (String(cur || '') === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>';
    const date = name => '<input class="field" type="date" name="' + name + '" value="' + esc(p[name] || '') + '">';
    const siteNow = (siteOf(p.site) || {}).handle || p.site || '';
    // the control each field is narrowed with; a field without one (a number, a hash) is not offered
    const control = {
      id: f => [[f.name, '<input class="field" name="chain" inputmode="numeric" placeholder="' + Hx('SayItsNumber4hn3', "its number") + '" autocomplete="off">']],
      voids: f => [[f.name, pick('state', menuOpts('LedgerStanding', p.state || ''))]],
      time: f => [[Tx('SayFrom3k5z', "{}, from", f.name), date('from')], [Tx('SayTo80kk', "{}, to", f.name), date('to')]],
      type: f => [[f.name, pick('type', opt('', Tx('SayAny', "Any")) + lg.nodes.map(x => opt(x.id, x.name, p.type)).join('') + lg.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name, p.type)).join('') + '</optgroup>').join(''))],
        // one more type to leave out each time one is chosen here; what is left out shows below, and comes back one at a time
        [f.name + ', ' + W('ExcludesAny'), pick('out', opt('', Tx('SayNone', "None")) + lg.lists.map(l => opt(l.id, l.name)).join('') + lg.nodes.map(x => opt(x.id, x.name)).join('') + lg.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name)).join('') + '</optgroup>').join(''))]],
      site: f => [[f.name, pick('site', opt('', Tx('SayAny', "Any")) + lg.sites.map(s => opt(s.handle, s.name, siteNow)).join('') + (siteNow && !siteOf(siteNow) ? opt(siteNow, siteNow, siteNow) : ''))]],
      app: f => [[f.name, text('app', Tx('SayHandleOfAnAppOr0ForNone2yo2', "@{handle} of {an app}, or 0 for none"), 'lgentities')]],
      by: f => [[f.name, text('by', '@handle', 'lgentities')]], ui: f => [[f.name, text('up', '@handle', 'lgentities')]], uo: f => [[f.name, text('down', '@handle', 'lgentities')]],
      pi: f => [[f.name, text('left', '#hashtag', 'lgintents')]], po: f => [[f.name, text('right', '#hashtag', 'lgintents')]],
      value: f => [[f.name, text('q', Tx('SayWordsInItThreeLettersOrMore12x0', "words in it, three letters or more"))]] };
    const panel = lg.fields.flatMap(f => control[f.key] ? control[f.key](f).map(([label, html]) => '<label' + (f.about ? ' title="' + esc(f.about) + '"' : '') + '><span>' + coverIcon(f.cover) + ' ' + esc(label) + '</span>' + html + '</label>') : []).join('');
    return '<form class="lgf" data-lgf>'
      + '<div class="chips">' + chip({ name: Tx('SayAll', "All") }, drop('kind', 'type'), !p.kind && !p.type) + [...lg.nodes.filter(x => x.key !== 'void'), ...lg.kinds].map(x => chip(x, { ...drop('type'), kind: x.key }, p.kind === x.key)).join('') + whole + '</div>'
      + '<div class="lgbar"><button type="button" class="btn line small" data-lgopen aria-expanded="' + lg.open + '" aria-controls="lgpanel">' + pic('FilterBy') + esc(W('FilterBy')) + (on.length ? ' <b class="cnt">' + on.length + '</b>' : '') + '</button>'
      + '<label class="ord"><span>' + pic('SortBy') + esc(W('SortBy')) + '</span>' + pick('order', menuChoices('LedgerOrders').map(e => opt(e.key, lgName(LG_BY[e.key]) + ', ' + e.name, p.order || 'new')).join('')) + '</label></div>'
      + '<div class="lgpanel" id="lgpanel"' + (lg.open ? '' : ' hidden') + '>' + panel
      + '<datalist id="lgentities"></datalist><datalist id="lgintents"></datalist>'
      + '<div class="row"><button class="btn small">' + esc(W('Search')) + '</button>' + (on.length || p.kind || p.not ? '<a class="btn line small" data-keep href="' + urlOf('ledger') + '">' + Hx('SayClearAll', "Clear all") + '</a>' : '') + '</div></div>'
      + (on.length ? '<div class="chips on">' + on.map(([k, label, without]) => '<a data-keep href="' + esc(lgHref(without || drop(k))) + '" title="' + Hx('SayTakeThisFilterOff', "Take this filter off") + '" aria-label="' + Hx('SayTakeThisFilterOff1n6v', "{}. Take this filter off", esc(label)) + '">' + esc(label) + ' <i>×</i></a>').join('') + '</div>' : '')
      + '</form>';
  }
  // How many chains the list holds in all, asked for apart so the list itself is not kept waiting.
  async function lgCount(p) {
    const mine = ++lg.seq, r = await ask(lgQuery(p, { count: 1 })), out = $('lgtotal');
    if (mine !== lg.seq || !out || !r || r.total === undefined) return;
    out.textContent = n(r.total) + ' ' + W('ideachains');
  }
  const lgEmpty = (p, r) => r.missing && r.missing.length ? empty(Tx('SayNothingByThatName', "Nothing by that name"), r.missing.map(x => x[0] === '@' ? Tx('SayNobodyIsCalled', "Nobody is called") + ' ' + x : Tx('SayNoIntentIsCalled', "No {intent} is called") + ' ' + x).join('. ') + '.')
    : empty(Tx('SayNothingHere', "Nothing here"), Object.keys(p).length ? Tx('SayNoInteractionOnMenchMatchesThisTakeAFilterOf1w29', "No {interaction} on {Mench} matches this. Take a filter off to see more.") : Tx('SayMenchHoldsNoInteractionsYet0xkb', "{Mench} holds no {interactions} yet."));
  const lgClosed = () => notGiven() + (ME ? '' : '<p class="pad"><a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a></p>');
  async function ledgerPage() {
    const p = lgParams(), [l, r] = await Promise.all([get('/ledger.json'), get(lgQuery(p))]);      // the server says whether this reader gets the list
    const side = '<span class="btns"><a class="btn line small" href="' + urlOf('stats') + '">' + esc(W('stats')) + '</a><a class="btn line small" href="' + urlOf('apps') + '">' + esc(W('apps')) + '</a></span>';
    lg.pulse = '';
    if (r.locked) {                                          // the numbers alone: the list is for administrators
      document.title = W('history') + ' | ' + SITE.name;
      ready = () => { live = setInterval(lgTick, 5000); };
      return appHead('history', side) + lgSummary(l);
    }
    lgKeep(r, true); lg.order = r.order;
    document.title = W('history') + ' | ' + SITE.name;
    ready = () => {
      live = setInterval(lgTick, 5000); lgCount(p);
      const el = lg.again && document.querySelector('.lgf [name="' + lg.again + '"]');     // the field being used keeps the caret when the list is drawn again
      lg.again = '';
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* a date or a list has no caret */ } }
    };
    const timed = (r.order === 'late' || r.order === 'early') && (p.from || p.to) && !['late', 'early'].includes(p.order || '');
    return appHead('history', side) + lgSummary(l) + lgFilters(p, r)
      + '<div class="sample lgnote"><span>' + icon('lock') + ' ' + Hx('SayOnlyMembersWhoWereGivenItSeeThisListEmailsPh05h1', "Only {members} who were given it see this list. Emails, phone numbers and other {private values} are never shown in it.") + (timed ? ' ' + Hx('SayWithDatesSetTheListFollowsTheTimeOfEachInter9z7f', "With dates set, the list follows the time of each {interaction}.") : '') + '</span><b id="lgtotal"></b></div>'
      + '<div id="chains" class="cards">' + (r.rows.length ? r.rows.map(x => chainRow(x)).join('') : lgEmpty(p, r)) + '</div>'
      + (r.more ? moreAt(lgQuery(p, { before: r.more }), 'chains') : '');
  }
  // One chain on its own, shown whole.
  async function chainPage(id) {
    const r = await get('/api/chains?id=' + id);
    const top = (title, extra) => '<div class="head"><h1><a href="' + urlOf('ledger') + '" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a><span>' + esc(title) + '</span>' + (extra || '') + '</h1></div>';
    if (r.locked) { document.title = W('history') + ' | ' + SITE.name; return top(W('history')) + lgClosed(); }
    lgKeep(r, true);
    const c = r.rows[0], title = lgName('id') + ' ' + id;
    document.title = title + ' | ' + SITE.name;
    if (!c) return top(title) + empty(Tx('SayDoesNotExist4ivq', "{} does not exist", title), Tx('SayMenchHoldsNoInteractionWithThisNumber0nl6', "{Mench} holds no {interaction} with this number."));
    ready = () => { const d = document.querySelector('details.chain'); if (d) chainOpened(d); };
    const step = (to, label) => to === null || to === undefined ? '' : '<a class="btn line small" href="' + appOn('ledger', to) + '">' + label + '</a>';
    return top(title, '<span class="btns">' + step(c.before, Tx('SayBefore', "Before")) + step(c.next, Tx('SayAfter', "After")) + '</span>') + chainRow(c, true, true)
      + '<div class="note"><a class="btn line small" href="' + esc(lgHref({ at: id })) + '">' + pic('history') + esc(W('history')) + '</a><span class="dim">' + Hx('SayTheListStartingAtThisInteraction3kuw', "The list, starting at this {interaction}.") + '</span></div>';
  }
  const chainRows = u => { lgKeep(u); return u.rows.map(x => chainRow(x)).join(''); };      // the next batch of the list (page/lists.js)
  // Staying current: when the ledger has moved, the numbers are read again and whatever was written since is asked for.
  // Read newest first and near the top, the new chains simply arrive; otherwise the reader is told and decides.
  async function lgTick() {
    if (document.hidden || route()[0] !== 'ledger' || route()[1]) return;
    const beat = await ask('/api/pulse');
    if (!beat || beat.v === lg.pulse) return;
    lg.pulse = beat.v;
    const p = lgParams(), at = turn, box = $('chains'), [l, r] = await Promise.all([ask('/ledger.json'), box && lg.tip ? ask(lgQuery(p, { after: lg.tip })) : null]);
    if (at !== turn || route()[0] !== 'ledger') return;
    if (r && r.locked) return render();                     // signed out meanwhile: the list is no longer this reader's to see
    if (l) {
      for (const el of document.querySelectorAll('.lsum [data-n]')) { const text = n(l[el.dataset.n]); if (el.textContent !== text) { el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
      const last = document.querySelector('.lsum [data-last]');
      if (last) last.innerHTML = lgLast(l);
    }
    const fresh = r && r.rows ? r.rows.filter(x => !lg.rows.has(x.id)) : [];
    if (!box || !box.isConnected || !fresh.length) return;
    if (lg.order === 'new' && !r.more && window.scrollY < 400 && !p.at) {
      lgKeep(r);
      if (!box.querySelector('details.chain')) box.innerHTML = '';
      box.insertAdjacentHTML('afterbegin', fresh.map(x => chainRow(x)).join(''));
      for (const x of fresh) { const d = box.querySelector('[data-chain="' + x.id + '"]'); if (d) d.classList.add('new'); }
      lgCount(p);
    } else if (!document.querySelector('[data-fresh]')) {
      const b = document.createElement('button');
      b.className = 'fresh'; b.type = 'button'; b.setAttribute('data-fresh', ''); b.textContent = Tx('SayThereAreNewInteractionsShowTheLatest14dw', "There are new {interactions}. Show the latest");
      $('main').prepend(b);
    }
  }
  // The filters: a list or a date applies as soon as it is chosen, a typed field when Enter is pressed or the field is left.
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-lgf]')) return;
    e.preventDefault();
    const d = new FormData(f), chain = String(d.get('chain') || '').replace(/\D/g, ''), p = {}, now = lgParams();
    if (chain) return go(appOn('ledger', chain));
    for (const k of LG_KEYS) { const v = String(d.get(k) || '').trim().replace(LG_TAG.includes(k) ? /^#/ : LG_AT.includes(k) ? /^@/ : /^$/, ''); if (v && !(k === 'order' && v === 'new')) p[k] = v; }
    for (const k of ['entity', 'intent']) if (now[k]) p[k] = now[k];      // these two come with the address (the History of an entity, of an intent) and stay until taken off
    const outs = [...new Set([...lgNot(now), String(d.get('out') || '').trim()].filter(Boolean))];      // what is left out stays too, with the one just chosen
    if (outs.length) p.not = outs.join(','); else delete p.not;
    if (now.kind && !p.type) p.kind = now.kind;             // the kind is chosen with the chips; choosing a type takes its place
    if (lgHref(p) === lgHref(now)) return;
    // once this press or tap has run its course: the field the reader is in, if they are still in one, is where the caret goes back to
    setTimeout(() => { const el = document.activeElement; lg.again = el && el.closest && el.closest('[data-lgf]') ? el.name || '' : ''; }, 0);
    go(lgHref(p), true);
  });
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-lgf]'); if (f && e.target.name !== 'chain') f.requestSubmit(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lgopen]'); if (!b) return;
    lg.open = !lg.open; b.setAttribute('aria-expanded', String(lg.open)); $('lgpanel').hidden = !lg.open;
  });
  let lgt = 0;
  document.addEventListener('input', e => {                 // names offered while typing, from the same place the writing page asks
    const el = e.target, sign = LG_TAG.includes(el.name) ? '#' : LG_AT.includes(el.name) ? '@' : '';
    if (!sign || !el.closest('[data-lgf]')) return;
    clearTimeout(lgt);
    lgt = setTimeout(async () => {
      const typed = el.value.trim().replace(/^[@#]/, ''), list = $(sign === '@' ? 'lgentities' : 'lgintents');
      if (!list || typed.length < 2) return;
      const items = await ask('/api/suggest?sign=' + encodeURIComponent(sign) + '&q=' + encodeURIComponent(typed)) || [];
      if ($(list.id) === list) list.innerHTML = items.map(i => '<option value="' + esc(sign + i.name) + '">' + esc(i.title || '') + '</option>').join('');
    }, 160);
  });

  views.ledger = async id => { return /^\d{1,18}$/.test(id || '') ? chainPage(id) : ledgerPage(); };
  beats.set('ledger', lgTick);
