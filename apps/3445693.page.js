  /* ---------- history: the numbers for everyone, and every interaction for whoever may read it (the History app) ----------
     The app @history shows what Mench holds and its latest hash. An administrator also gets Mench itself there, one interaction
     after another, newest first. The list goes on by itself as the reader scrolls. It is narrowed and ordered from the bar above
     it, and what was asked for is in the address, so a narrowed list can be bookmarked and sent: every interaction of one entity or one
     intent stands behind the app (/history/@Handle, /history/Hashtag), and what else after a ? (kind= type= not= site= by= up= down=
     left= right= from= to= state= q= order=). An interaction opens in place to show every field it has,
     and its hash is checked there, in the browser. Its address followed by a number is one interaction on its own. Every five seconds an open page
     asks for what was written since, and shows it.
     The app (@history), the fields of an interaction (the entities under @Interactions), the kinds, and the words Sort By and Filter By
     are entities on Mench: each is shown under its own name and icon, in Mench's order. So are the words for leaving
     types out (@ExcludesAny) and the list of types that can be left out in one press (@HiddenLinks). */
  const HS_KEYS = ['kind', 'type', 'not', 'site', 'app', 'by', 'up', 'down', 'left', 'right', 'entity', 'intent', 'from', 'to', 'state', 'q', 'order', 'at'];
  const HS_AT = ['app', 'by', 'up', 'down', 'entity'], HS_TAG = ['left', 'right', 'intent'];     // the filters that name an entity, and the ones that name an intent
  const HS_BY = { new: 'id', old: 'id', late: 'time', early: 'time', long: 'value' };      // the field each order goes by; the orders themselves are Mench's (@InteractionOrders, apps/7748583.js)
  const hs = { open: false, rows: new Map(), entities: {}, intents: {}, types: {}, fields: [], nodes: [], kinds: [], sites: [], lists: [], out: [], tip: 0, pulse: '', order: 'new', again: '', seq: 0 };
  const hsParams = () => { const sp = new URLSearchParams(location.search), on = onOf(route()[1]), p = {}; for (const k of HS_KEYS) { const v = ((k === 'q' && typedAt()) || (k === 'entity' && on.entity) || (k === 'intent' && hsNamed(on.intent) && on.intent) || sp.get(k) || '').trim(); if (v) p[k] = v; } return p; };
  const hsNamed = tag => /\D/.test(tag || '');                // (an intent named by its number is asked for in a field: a number alone behind the app is an interaction)
  const hsHref = ({ q, entity, intent, ...p }) => appOn('history', [entity && '@' + entity, hsNamed(intent) && intent], hsNamed(intent) ? p : { ...p, intent }) + typedTo(q);      // (the words looked for stand after the #: page/start.js, question)
  // The types left out (?not=, with commas between), and the same address with one more left out or one let back in.
  const hsNot = p => String(p.not || '').split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean);
  const hsWithout = (p, ref, back) => {
    const q = { ...p }, rest = hsNot(p).filter(x => x.toLowerCase() !== String(ref).toLowerCase());
    if (!back) rest.push(String(ref));
    delete q.at; delete q.not;
    return rest.length ? { ...q, not: rest.join(',') } : q;
  };
  // What the server is asked: the same, with each day turned into the instant it starts or ends where the reader is.
  function hsQuery(p, extra) {
    const s = new URLSearchParams(p), day = (v, add) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3] + add).toISOString() : ''; };
    for (const [k, add] of [['from', 0], ['to', 1]]) if (p[k]) { const t = day(p[k], add); if (t) s.set(k, t); else s.delete(k); }
    for (const k in extra || {}) s.set(k, extra[k]);
    return '/api/interactions?' + s.toString();
  }
  // What came with a batch is kept, so an interaction can be drawn again when it is opened.
  function hsKeep(r, start) {
    if (start) { hs.rows.clear(); hs.entities = {}; hs.intents = {}; hs.types = {}; hs.gone = {}; hs.tip = 0; hs.out = (r.on || {}).not || []; }
    Object.assign(hs.entities, r.entities); Object.assign(hs.intents, r.intents); Object.assign(hs.types, r.types); Object.assign(hs.gone, r.gone || {});
    for (const k of ['fields', 'nodes', 'kinds', 'sites', 'lists']) if (r[k]) hs[k] = r[k];
    for (const row of r.rows) hs.rows.set(row.id, row);
    if (r.tip > hs.tip) hs.tip = r.tip;
  }
  // A field of an interaction as Mench has it: its name, and its icon. A field Mench does not list is not shown.
  const hsField = key => hs.fields.find(f => f.key === key), hsName = key => (hsField(key) || {}).name || key;
  const hsTime = us => new Date(Number(String(us).slice(0, -3) || 0));
  const hsEntity = id => { const u = hs.entities[id]; return u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(u[0]) + '</a>' : '<span class="gone" title="' + Hx('SayThisEntityIsNoLongerOnMench4ufh', "This {entity} is no longer on {Mench}") + '">@' + esc(hs.gone['@' + id] || id) + '</span>'; };
  const hsIntent = id => { const h = hs.intents[id]; return h ? '<a class="tag" href="/' + esc(h) + '">#' + esc(h) + '</a>' : '<span class="gone" title="' + Hx('SayThisWasRemoved', "This was removed") + '">#' + esc(hs.gone['#' + id] || id) + '</span>'; };
  const hsInteraction = id => '<a class="cid" href="' + appOn('history', id) + '">' + esc(id) + '</a>';
  // An entity interaction holds a handle, a picture, a name and a bio, one to a line.
  const hsProfile = r => { const l = String(r.text || r.value || '').split('\n'), u = hs.entities[r.ui] || [];
    return r.value === undefined ? { handle: u[0] || String(r.ui), name: u[1] || '', cover: u[2] || '', bio: '' } : { handle: l[0].replace(/^@/, ''), cover: l[1] || '', name: l[2] || '', bio: l.slice(3).join('\n').trim() }; };
  // The filled places of a link, in the direction its kind reads.
  const HS_SLOTS = { follows: ['ui', 'uo', 'pi', 'po'], views: ['ui', 'pi', 'po', 'uo'], mentions: ['pi', 'ui', 'po', 'uo'], ideas: ['pi', 'po', 'ui', 'uo'] };
  const hsSlots = (r, t) => (HS_SLOTS[t.kind] || HS_SLOTS.views).filter(k => r[k] !== null).map(k => k[0] === 'u' ? hsEntity(r[k]) : hsIntent(r[k])).join('<i class="to">→</i>');
  // One interaction as a line: what it is, between what, its type, who wrote it and where, and when. Its type is named as Mench names it.
  function interactionRow(r, opened, alone) {
    const t = hs.types[r.type] || { name: '', mark: '', icon: '', kind: '' }, when = hsTime(r.us);
    let badge, title, sub = '';
    if (r.is === 'entity') {
      const v = hsProfile(r), u = hs.entities[r.ui];
      badge = avatar(v); sub = v.bio;
      title = (u ? '<a class="at" href="/@' + esc(u[0]) + '">@' + esc(v.handle) + '</a>' : '<span class="gone">@' + esc(v.handle) + '</span>') + (v.name ? '<span class="nm">' + esc(v.name) + '</span>' : '');
    } else if (r.is === 'intent') {
      badge = '<span class="av sq">#</span>'; sub = r.text || '';
      title = '<span class="tt">' + esc(r.title || String(r.value || '').split('\n')[0]) + '</span>' + hsIntent(r.pi);
    } else if (r.is === 'removal') {
      badge = '<span class="av sq dark">×</span>';
      title = '<span class="tt">' + Hx('SayTakesBack4ew5', "Takes back {}", hsInteraction(r.replaces)) + '</span>';
    } else {
      badge = '<span class="av sq soft">' + (t.mark ? esc(t.mark) : typeIcon({ icon: t.icon }) || esc((t.name || '?').slice(0, 1))) + '</span>';
      sub = r.title || r.value || ''; title = hsSlots(r, t);
    }
    const site = (hs.entities[r.site] || [])[1] || (hs.entities[r.site] || [])[0] || '';
    const app = r.app && hsField('app') ? '<span title="' + esc(hsName('app')) + '">' + esc((hs.entities[r.app] || [])[1] || (hs.entities[r.app] || [])[0] || String(r.app)) + '</span>' : '';      // the app it was written through, where it names one
    const facts = [hsEntity(r.by), esc(site), app, '<span title="' + esc(hsName('id')) + '">' + r.id + '</span>'].filter(Boolean).join(' · ');
    const flags = (r.replacedBy !== null ? '<em class="out" title="' + Hx('SayInteractionReplacedOrRemovedIt19g0', "{Interaction} {} replaced or removed it", esc(r.replacedBy)) + '">' + esc(W('ArchivedInteractions')) + '</em>' : '')
      + (r.replaces !== null && r.is !== 'removal' ? '<em title="' + Hx('SayItTookThePlaceOfInteraction4mwy', "It took the place of {interaction} {}", esc(r.replaces)) + '">' + Hx('SayReplaces69gj', "replaces {}", esc(r.replaces)) + '</em>' : '');
    return '<details class="interaction' + (alone ? ' one' : '') + '" data-interaction="' + r.id + '"' + (opened ? ' open' : '') + '><summary>' + badge + '<div><div class="who"><b>' + title + '</b><span title="' + esc(when.toLocaleString()) + '">' + ago(when) + '</span></div>'
      + '<div class="ctx">' + via({ name: t.name || String(r.type), mark: r.is === 'link' ? t.mark : '' }) + '<span class="dim">' + facts + '</span>' + flags + '</div>'
      + (r.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : r.empty ? '<div class="val dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</div>' : sub ? '<div class="val">' + esc(sub) + '</div>' : '')
      + '</div></summary><div class="cbody">' + (opened ? interactionBody(r, alone) : '') + '</div></details>';
  }
  const DIR = { follows: '@ \u2192 @', views: '@ \u2192 #', mentions: '# \u2192 @', ideas: '# \u2192 #' };      // what each kind of link joins
  // Every field of one interaction, each under the name Mench gives it, in Mench's order. Drawn when the interaction is opened.
  function interactionBody(r, alone) {
    const t = hs.types[r.type] || { name: '' }, when = hsTime(r.us), utc = when.toISOString().replace(/\.\d+Z$/, '.' + String(r.us).padStart(6, '0').slice(-6) + 'Z');
    const stored = (sign, x) => ' <code class="dim" title="' + Hx('SayHowMenchStoresIt5okk', "How {Mench} stores it") + '">' + sign + esc(x) + '</code>';
    const entity = x => hsEntity(x) + ((hs.entities[x] || [])[1] ? ' <span class="dim">' + esc(hs.entities[x][1]) + '</span>' : '') + stored('@', x), intent = x => hsIntent(x) + stored('#', x);
    const show = {
      id: () => '<b>' + r.id + '</b>' + (alone ? '' : ' <a class="btn line small" href="' + appOn('history', r.id) + '">' + Hx('SayOpenOnItsOwn', "Open on its own") + '</a>'),
      replaces: () => [r.replaces === null ? '' : hsInteraction(r.replaces) + ' <span class="dim">' + (r.is === 'removal' ? Hx('SayWhichItRemoves2eia', "which it removes") : Hx('SayWhichItReplaces4a8o', "which it replaces")) + '</span>', r.replacedBy === null ? '' : Hx('SayRemovedOrReplacedBy762k', "Removed or replaced by {}", hsInteraction(r.replacedBy))].filter(Boolean).join('<br>'),
      time: () => esc(when.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })) + ' <code class="dim" title="' + Hx('SayTheTimeOfTheInteractionInUTCToTheMicrosecond4iuf', "The time of the {interaction}, in UTC, to the microsecond") + '">' + esc(utc) + '</code>',
      type: () => via({ name: t.name || '', mark: t.mark }) + stored('@', r.type) + (DIR[t.kind] ? ' <span class="dim">' + DIR[t.kind] + '</span>' : ''),
      site: () => entity(r.site), by: () => entity(r.by),
      app: () => r.app ? entity(r.app) : '<span class="dim">' + Hx('SayNoneItIsFromBeforeInteractionsNamedTheirAppO7zav', "None: it is from before {interactions} named their {app}, or the server made it by itself") + '</span> <code class="dim">0</code>',
      ui: () => r.ui === null ? '' : entity(r.ui), uo: () => r.uo === null ? '' : entity(r.uo), pi: () => r.pi === null ? '' : intent(r.pi), po: () => r.po === null ? '' : intent(r.po),
      num: () => r.num === null ? '' : '<code>' + esc(r.num) + '</code>',
      value: () => r.hidden ? '<span class="dim">' + icon('lock') + ' ' + Hx('SayAPrivateValueItIsKeptOnMenchAndIsNotShownHer24p1', "{A private value}. It is kept on {Mench} and is not shown here.") + '</span>'
        : r.value === undefined ? (r.empty ? '<span class="dim">' + Hx('SayItsContentWasTakenDown', "Its content was taken down") + '</span>' : '')
        : '<pre>' + esc(r.value) + '</pre>' + (r.cut ? '<a class="at" href="' + appOn('history', r.id) + '">' + Hx('SayTheValueGoesOnOpenTheInteractionOnItsOwnToRe039p', "The value goes on. Open the {interaction} on its own to read all of it.") + '</a>' : '') + '<span class="sub">' + n(r.size) + (r.size === 1 ? ' ' + Hx('SayByte3kza', "byte") : ' ' + Hx('SayBytes0viy', "bytes")) + '</span>',
    };
    // the same interaction, looked for from each of its fields: one press narrows the list to the interactions that share it (what is left out stays left out)
    const stay = !alone && hsParams().not ? { not: hsParams().not } : {};
    const u = x => (hs.entities[x] || [])[0], p = x => hs.intents[x], near = [], add = (label, q) => near.push('<a href="' + esc(hsHref({ ...q, ...stay })) + '">' + esc(label) + '</a>');
    if (hsField('type')) add(hsName('type') + ': ' + (t.name || r.type), { type: r.type });
    if (hsField('site') && u(r.site)) add(hsName('site') + ': ' + (hs.entities[r.site][1] || u(r.site)), { site: u(r.site) });
    if (hsField('app')) { if (r.app && u(r.app)) add(hsName('app') + ': ' + (hs.entities[r.app][1] || u(r.app)), { app: u(r.app) }); else if (!r.app) add(hsName('app') + ': ' + Tx('SayNone9j2t', "none"), { app: '0' }); }
    if (hsField('by') && u(r.by)) add(hsName('by') + ': @' + u(r.by), { by: u(r.by) });
    for (const [key, name] of [['ui', 'up'], ['uo', 'down']]) if (hsField(key) && r[key] !== null && u(r[key])) add(hsName(key) + ': @' + u(r[key]), { [name]: u(r[key]) });
    for (const [key, name] of [['pi', 'left'], ['po', 'right']]) if (hsField(key) && r[key] !== null && p(r[key])) add(hsName(key) + ': #' + p(r[key]), { [name]: p(r[key]) });
    for (const x of new Set([r.ui, r.uo].filter(x => x !== null && u(x)))) add(W('entities') + ': @' + u(x), { entity: u(x) });
    for (const x of new Set([r.pi, r.po].filter(x => x !== null && p(x)))) add(W('intents') + ': #' + p(x), { intent: p(x) });
    // and the other way: one press leaves this interaction's type out of the list being read, or every type of a list Mench keeps it in
    const base = alone ? {} : hsParams(), off = new Set(alone ? [] : hs.out.map(x => String(x.id))), out = [];
    if (hsField('type') && !off.has(String(r.type))) out.push('<a href="' + esc(hsHref(hsWithout(base, r.type))) + '">' + esc(hsName('type') + ': ' + (t.name || r.type)) + '</a>');
    for (const l of hs.lists) if (l.types.includes(r.type) && !off.has(String(l.id))) out.push('<a href="' + esc(hsHref(hsWithout(base, l.id))) + '"' + (l.about ? ' title="' + esc(l.about) + '"' : '') + '>' + coverIcon(l.cover) + ' ' + esc(l.name) + '</a>');
    return '<dl>' + hs.fields.map(f => { const html = show[f.key] ? show[f.key]() : ''; return html === '' ? '' : '<dt' + (f.about ? ' title="' + esc(f.about) + '"' : '') + '>' + coverIcon(f.cover) + ' ' + esc(f.name) + '</dt><dd>' + html + '</dd>'; }).join('') + '</dl>'
      + (near.length ? '<div class="near"><span>' + pic('FilterBy') + ' ' + esc(W('FilterBy')) + '</span>' + near.join('') + '</div>' : '')
      + (out.length ? '<div class="near out"><span>' + esc(W('ExcludesAny')) + '</span>' + out.join('') + '</div>' : '');
  }
  async function interactionOpened(d) {
    const r = hs.rows.get(Number(d.dataset.interaction)), body = d.querySelector('.cbody');
    if (r && body && !body.firstChild) body.innerHTML = interactionBody(r, d.classList.contains('one'));
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.interaction') && d.open) interactionOpened(d); }, true);

  // The numbers at the top, each under the name Mench gives what it counts, and the line under them.
  const since = t => { const a = ago(t); return a === 'now' ? Tx('SayJustNow7at0', "just now") : a ? Tx('SayAgo072k', "{} ago", a) : ''; };          // nothing is said of a time this clock has not reached
  const hsLast = l => !l.last ? Tx('SayThereAreNoInteractionsYet5bqu', "There are no {interactions} yet.") : Hx('SayTheLatestIsInteraction5m4d', "The latest is {interaction} {}.", '<code>' + esc(l.last.id) + '</code>' + (since(l.last.time) ? Hx('SayWritten4v6e', ", written {}", esc(since(l.last.time))) : ''));
  function hsSummary(l) {
    const tile = (key, about) => '<a href="/@' + esc(H(key)) + '"' + (about ? ' title="' + esc(about) + '"' : '') + '><b data-n="' + key + '">' + n(l[key]) + '</b>' + esc(W(key)) + '</a>';
    return '<div class="hssum"><div class="tiles">' + tile('interactions', ofItself('interactions')) + tile('entities', ofItself('entities')) + tile('intents', ofItself('intents')) + tile('links', ofItself('links')) + '</div>'
      + '<p class="hint"><span class="pulse"></span>' + Hx('SayEveryInteractionEachWrittenAfterTheOneBefore4o68', "Every {interaction}, each written after the one before it and never changed once written.") + ' <span data-last>' + hsLast(l) + '</span>'
      + '</p></div>';
  }
  // The bar over the list. First what an interaction is: entities, intents and the kinds of link, as chips. Then, behind one button, a
  // filter for each field Mench lists, in its order. What is on shows as chips that can be taken off one by one.
  // the address without some of its filters
  const hsDrop = (p, ...keys) => { const q = { ...p }; for (const k of [...keys, 'at']) delete q[k]; return q; };
  const hsSiteOf = h => hs.sites.find(s => s.handle.toLowerCase() === String(h || '').toLowerCase());
  // every filter that is on: [what it is, how it is said, and the address without it where that is more than leaving it out]
  function hsOn(p, r) {
    const typeName = id => { const node = hs.nodes.find(x => String(x.id) === String(id)); if (node) return node.name; for (const k of hs.kinds) for (const t of k.types) if (String(t.id) === String(id)) return (t.mark ? t.mark + ' ' : '') + t.name; return String(id); };
    const o = r.on || {};
    const at = k => '@' + String(o[k] || p[k]).replace(/^@/, ''), tag = k => '#' + String(o[k] || p[k]).replace(/^#/, '');
    return [p.type ? ['type', hsName('type') + ': ' + typeName(p.type)] : null, p.site ? ['site', hsName('site') + ': ' + ((hsSiteOf(p.site) || {}).name || p.site)] : null,
      p.app ? ['app', hsName('app') + ': ' + (/^(0|none)$/i.test(p.app) ? Tx('SayNone9j2t', "none") : at('app'))] : null, p.by ? ['by', hsName('by') + ': ' + at('by')] : null, p.up ? ['up', hsName('ui') + ': ' + at('up')] : null, p.down ? ['down', hsName('uo') + ': ' + at('down')] : null,
      p.left ? ['left', hsName('pi') + ': ' + tag('left')] : null, p.right ? ['right', hsName('po') + ': ' + tag('right')] : null,
      p.entity ? ['entity', W('entities') + ': ' + at('entity')] : null, p.intent ? ['intent', W('intents') + ': ' + tag('intent')] : null,
      p.q ? ['q', hsName('value') + ': “' + p.q + '”'] : null, p.from ? ['from', Tx('SayFrom9g2s', "{} from {}", hsName('time'), p.from)] : null, p.to ? ['to', Tx('SayTo22du', "{} to {}", hsName('time'), p.to)] : null,
      p.state === 'live' || p.state === 'archived' ? ['state', W('ArchivedInteractions') + ': ' + (p.state === 'live' ? Tx('SayNo8o11', "no") : Tx('SayYes472m', "yes"))] : null, p.at ? ['at', Tx('SayFrom9g2s', "{} from {}", hsName('id'), p.at)] : null,
      // a type left out, each taken back on its own (a whole list left out shows among the chips above instead)
      ...(o.not || []).filter(x => !hs.lists.some(l => l.id === x.id)).map(x => ['not', hsName('type') + ', ' + W('ExcludesAny') + ': ' + (typeName(x.id) === String(x.id) ? x.name : typeName(x.id)), hsWithout(p, x.ref, true)])].filter(Boolean);
  }
  function hsFilters(p, r) {
    const drop = (...keys) => hsDrop(p, ...keys), on = hsOn(p, r), o = r.on || {};
    const chip = (x, q, on) => '<a data-keep href="' + esc(hsHref(q)) + '"' + (on ? ' aria-current="true"' : '') + (x.about ? ' title="' + esc(x.about) + '"' : '') + '>' + esc(x.name) + '</a>';
    const whole = hs.lists.map(l => { const now = (o.not || []).find(x => x.id === l.id); return chip({ name: W('ExcludesAny') + ': ' + l.name, about: l.about }, hsWithout(p, now ? now.ref : l.id, !!now), !!now); }).join('');
    const text = (name, hint, list) => '<input class="field" name="' + name + '" value="' + esc(p[name] || '') + '" placeholder="' + esc(hint) + '" autocomplete="off" autocapitalize="off" spellcheck="false"' + (list ? ' list="' + list + '"' : '') + '>';
    const pick = (name, opts) => '<select class="field" name="' + name + '">' + opts + '</select>', opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (String(cur || '') === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>';
    const date = name => '<input class="field" type="date" name="' + name + '" value="' + esc(p[name] || '') + '">';
    const siteNow = (hsSiteOf(p.site) || {}).handle || p.site || '';
    // the control each field is narrowed with; a field without one (a number, a hash) is not offered
    const control = {
      id: f => [[f.name, '<input class="field" name="interaction" inputmode="numeric" placeholder="' + Hx('SayItsNumber4hn3', "its number") + '" autocomplete="off">']],
      replaces: f => [[W('ArchivedInteractions'), pick('state', menuOpts('InteractionStanding', p.state || '')), word('ArchivedInteractions') || f]],      // (what no longer stands, as Stats calls it)
      time: f => [[Tx('SayFrom3k5z', "{}, from", f.name), date('from')], [Tx('SayTo80kk', "{}, to", f.name), date('to')]],
      type: f => [[f.name, pick('type', opt('', Tx('SayAny', "Any")) + hs.nodes.map(x => opt(x.id, x.name, p.type)).join('') + hs.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name, p.type)).join('') + '</optgroup>').join(''))],
        // one more type to leave out each time one is chosen here; what is left out shows below, and comes back one at a time
        [f.name + ', ' + W('ExcludesAny'), pick('out', opt('', Tx('SayNone', "None")) + hs.lists.map(l => opt(l.id, l.name)).join('') + hs.nodes.map(x => opt(x.id, x.name)).join('') + hs.kinds.map(k => '<optgroup label="' + esc(k.name) + '">' + k.types.map(t => opt(t.id, (t.mark ? t.mark + '  ' : '') + t.name)).join('') + '</optgroup>').join(''))]],
      site: f => [[f.name, pick('site', opt('', Tx('SayAny', "Any")) + hs.sites.map(s => opt(s.handle, s.name, siteNow)).join('') + (siteNow && !hsSiteOf(siteNow) ? opt(siteNow, siteNow, siteNow) : ''))]],
      app: f => [[f.name, text('app', Tx('SayHandleOfAnAppOr0ForNone2yo2', "@{handle} of {an app}, or 0 for none"), 'hsentities')]],
      by: f => [[f.name, text('by', '@handle', 'hsentities')]], ui: f => [[f.name, text('up', '@handle', 'hsentities')]], uo: f => [[f.name, text('down', '@handle', 'hsentities')]],
      pi: f => [[f.name, text('left', '#hashtag', 'hsintents')]], po: f => [[f.name, text('right', '#hashtag', 'hsintents')]],
      value: f => [[f.name, text('q', Tx('SayWordsInItThreeLettersOrMore12x0', "words in it, three letters or more"))]] };
    const panel = hs.fields.flatMap(f => control[f.key] ? control[f.key](f).map(([label, html, as = f]) => '<label' + (as.about ? ' title="' + esc(as.about) + '"' : '') + '><span>' + coverIcon(as.cover) + ' ' + esc(label) + '</span>' + html + '</label>') : []).join('');
    return '<form class="hsf" data-hsf>'
      + '<div class="chips">' + chip({ name: Tx('SayAll', "All") }, drop('kind', 'type'), !p.kind && !p.type) + [...hs.nodes.filter(x => x.key !== 'removal'), ...hs.kinds].map(x => chip(x, { ...drop('type'), kind: x.key }, p.kind === x.key)).join('') + whole + '</div>'
      + '<div class="hsbar" data-viewsat><button type="button" class="btn line small" data-hsopen aria-expanded="' + hs.open + '" aria-controls="hspanel">' + pic('FilterBy') + esc(W('FilterBy')) + (on.length ? ' <b class="cnt">' + on.length + '</b>' : '') + '</button>'
      + '<label class="ord"><span>' + pic('SortBy') + esc(W('SortBy')) + '</span>' + pick('order', menuChoices('InteractionOrders').map(e => opt(e.key, hsName(HS_BY[e.key]) + ', ' + e.name, p.order || 'new')).join('')) + '</label></div>'
      + '<div class="hspanel" id="hspanel"' + (hs.open ? '' : ' hidden') + '>' + panel
      + '<datalist id="hsentities"></datalist><datalist id="hsintents"></datalist>'
      + '<div class="row"><button class="btn small">' + esc(W('Search')) + '</button>' + (on.length || p.kind || p.not ? '<a class="btn line small" data-keep href="' + urlOf('history') + '">' + Hx('SayClearAll', "Clear all") + '</a>' : '') + '</div></div>'
      + (on.length ? '<div class="chips on">' + on.map(([k, label, without]) => '<a data-keep href="' + esc(hsHref(without || drop(k))) + '" title="' + Hx('SayTakeThisFilterOff', "Take this filter off") + '" aria-label="' + Hx('SayTakeThisFilterOff1n6v', "{}. Take this filter off", esc(label)) + '">' + esc(label) + ' <i>×</i></a>').join('') + '</div>' : '')
      + '</form>';
  }
  // How many interactions the list holds in all, asked for apart so the list itself is not kept waiting.
  async function hsCount(p) {
    const mine = ++hs.seq, r = await ask(hsQuery(p, { count: 1 })), out = $('hstotal');
    if (mine !== hs.seq || !out || !r || r.total === undefined) return;
    out.textContent = n(r.total) + ' ' + W('interactions');
  }
  // everything that narrows the list, its kind too: [how it is said, the address without it]. In those words a search that is kept under a name says what it shows, too (page/keptviews.js)
  const hsNarrows = (p, r) => { const kind = p.kind && !p.type && [...hs.nodes, ...hs.kinds].find(x => x.key === p.kind); return [...(kind ? [[kind.name, hsDrop(p, 'kind', 'type')]] : []), ...hsOn(p, r).map(([k, label, without]) => [label, without || hsDrop(p, k)])]; };
  viewWords('history', () => (hs.shows ? hsNarrows(...hs.shows).filter(([says]) => !/“/.test(says)).map(([says]) => says) : []));
  // where none is left: every filter that is on, and the names nobody and nothing has, in the red box of every page (page/narrow.js). This page keeps them in its address by itself, so each is a link
  function hsEmpty(p, r) {
    const on = hsNarrows(p, r).map(([says, q]) => [says, 'href="' + esc(hsHref(q)) + '" data-keep']);
    const more = (r.missing || []).map(x => esc((x[0] === '@' ? Tx('SayNobodyIsCalled', "Nobody is called") : Tx('SayNoIntentIsCalled', "No {intent} is called")) + ' ' + x) + '.').join(' ');
    return on.length ? fitBox({ on, all: 'href="' + urlOf('history') + '" data-keep', more }) : empty(Tx('SayNothingHere', "Nothing here"), Tx('SayMenchHoldsNoInteractionsYet0xkb', "{Mench} holds no {interactions} yet."));
  }
  const hsClosed = () => notGiven('MayReadHistory') + (ME ? '' : '<p class="pad"><a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a></p>');
  async function historyPage() {
    const p = hsParams(), [l, r] = await Promise.all([get('/numbers.json'), get(hsQuery(p))]); hs.shows = r ? [p, r] : null;      // the server says whether this reader gets the list
    const side = '<span class="btns"><a class="btn line small" href="' + urlOf('stats') + '">' + esc(W('stats')) + '</a><a class="btn line small" href="' + urlOf('apps') + '">' + esc(W('apps')) + '</a></span>';
    hs.pulse = '';
    if (r.locked) {                                          // the numbers alone: the list is for administrators
      document.title = W('history') + ' | ' + SITE.name;
      ready = () => { live = setInterval(hsTick, 5000); };
      return appHead('history', side) + hsSummary(l) + (ME ? hsClosed() : '');
    }
    hsKeep(r, true); hs.order = r.order;
    document.title = W('history') + ' | ' + SITE.name;
    ready = () => {
      live = setInterval(hsTick, 5000); hsCount(p);
      const el = hs.again && document.querySelector('.hsf [name="' + hs.again + '"]');     // the field being used keeps the caret when the list is drawn again
      hs.again = '';
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* a date or a list has no caret */ } }
    };
    const timed = (r.order === 'late' || r.order === 'early') && (p.from || p.to) && !['late', 'early'].includes(p.order || '');
    return appHead('history', side) + hsSummary(l) + hsFilters(p, r)
      + '<div class="sample hsnote"><span>' + icon('lock') + ' ' + Hx('SayOnlyMembersWhoWereGivenItSeeThisListEmailsPh05h1', "Only {members} who were given it see this list. Emails, phone numbers and other {private values} are never shown in it.") + (timed ? ' ' + Hx('SayWithDatesSetTheListFollowsTheTimeOfEachInter9z7f', "With dates set, the list follows the time of each {interaction}.") : '') + '</span><b id="hstotal"></b></div>'
      + '<div id="interactions">' + (r.rows.length ? r.rows.map(x => interactionRow(x)).join('') : hsEmpty(p, r)) + '</div>'
      + (r.more ? moreAt(hsQuery(p, { before: r.more }), 'interactions') : '');
  }
  // One interaction on its own, shown whole.
  async function interactionPage(id) {
    const r = await get('/api/interactions?id=' + id);
    const top = (title, extra) => '<div class="head"><h1><a href="' + urlOf('history') + '" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a><span>' + esc(title) + '</span>' + (extra || '') + '</h1></div>';
    if (r.locked) { document.title = W('history') + ' | ' + SITE.name; return top(W('history')) + hsClosed(); }
    hsKeep(r, true);
    const c = r.rows[0], title = hsName('id') + ' ' + id;
    document.title = title + ' | ' + SITE.name;
    if (!c) return top(title) + empty(Tx('SayDoesNotExist4ivq', "{} does not exist", title), Tx('SayMenchHoldsNoInteractionWithThisNumber0nl6', "{Mench} holds no {interaction} with this number."));
    ready = () => { const d = document.querySelector('details.interaction'); if (d) interactionOpened(d); };
    const step = (to, label) => to === null || to === undefined ? '' : '<a class="btn line small" href="' + appOn('history', to) + '">' + label + '</a>';
    return top(title, '<span class="btns">' + step(c.before, Tx('SayBefore', "Before")) + step(c.next, Tx('SayAfter', "After")) + '</span>') + interactionRow(c, true, true)
      + '<div class="note"><a class="btn line small" href="' + esc(hsHref({ at: id })) + '">' + pic('history') + esc(W('history')) + '</a><span class="dim">' + Hx('SayTheListStartingAtThisInteraction3kuw', "The list, starting at this {interaction}.") + '</span></div>';
  }
  const interactionRows = u => { hsKeep(u); return u.rows.map(x => interactionRow(x)).join(''); };      // the next batch of the list (page/lists.js)
  // Staying current: when Mench has moved, the numbers are read again and whatever was written since is asked for.
  // Read newest first and near the top, the new interactions simply arrive; otherwise the reader is told and decides.
  async function hsTick() {
    if (document.hidden || route()[0] !== 'history' || route()[1]) return;
    const beat = await ask('/api/pulse');
    if (!beat || beat.v === hs.pulse) return;
    hs.pulse = beat.v;
    const p = hsParams(), at = turn, box = $('interactions'), [l, r] = await Promise.all([ask('/numbers.json'), box && hs.tip ? ask(hsQuery(p, { after: hs.tip })) : null]);
    if (at !== turn || route()[0] !== 'history') return;
    if (r && r.locked) return render();                     // signed out meanwhile: the list is no longer this reader's to see
    if (l) {
      for (const el of document.querySelectorAll('.hssum [data-n]')) { const text = n(l[el.dataset.n]); if (el.textContent !== text) { el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
      const last = document.querySelector('.hssum [data-last]');
      if (last) last.innerHTML = hsLast(l);
    }
    const fresh = r && r.rows ? r.rows.filter(x => !hs.rows.has(x.id)) : [];
    if (!box || !box.isConnected || !fresh.length) return;
    if (hs.order === 'new' && !r.more && window.scrollY < 400 && !p.at) {
      hsKeep(r);
      if (!box.querySelector('details.interaction')) box.innerHTML = '';
      box.insertAdjacentHTML('afterbegin', fresh.map(x => interactionRow(x)).join(''));
      for (const x of fresh) { const d = box.querySelector('[data-interaction="' + x.id + '"]'); if (d) d.classList.add('new'); }
      hsCount(p);
    } else if (!document.querySelector('[data-fresh]')) {
      const b = document.createElement('button');
      b.className = 'fresh'; b.type = 'button'; b.setAttribute('data-fresh', ''); b.textContent = Tx('SayThereAreNewInteractionsShowTheLatest14dw', "There are new {interactions}. Show the latest");
      $('main').prepend(b);
    }
  }
  // The filters: a list or a date applies as soon as it is chosen, a typed field when Enter is pressed or the field is left.
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-hsf]')) return;
    e.preventDefault();
    const d = new FormData(f), interaction = String(d.get('interaction') || '').replace(/\D/g, ''), p = {}, now = hsParams();
    if (interaction) return go(appOn('history', interaction));
    for (const k of HS_KEYS) { const v = String(d.get(k) || '').trim().replace(HS_TAG.includes(k) ? /^#/ : HS_AT.includes(k) ? /^@/ : /^$/, ''); if (v && !(k === 'order' && v === 'new')) p[k] = v; }
    for (const k of ['entity', 'intent']) if (now[k]) p[k] = now[k];      // these two come with the address (the History of an entity, of an intent) and stay until taken off
    const outs = [...new Set([...hsNot(now), String(d.get('out') || '').trim()].filter(Boolean))];      // what is left out stays too, with the one just chosen
    if (outs.length) p.not = outs.join(','); else delete p.not;
    if (now.kind && !p.type) p.kind = now.kind;             // the kind is chosen with the chips; choosing a type takes its place
    if (hsHref(p) === hsHref(now)) return;
    // once this press or tap has run its course: the field the reader is in, if they are still in one, is where the caret goes back to
    setTimeout(() => { const el = document.activeElement; hs.again = el && el.closest && el.closest('[data-hsf]') ? el.name || '' : ''; }, 0);
    go(hsHref(p), true);
  });
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-hsf]'); if (f && e.target.name !== 'interaction') f.requestSubmit(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hsopen]'); if (!b) return;
    hs.open = !hs.open; b.setAttribute('aria-expanded', String(hs.open)); $('hspanel').hidden = !hs.open;
  });
  let hst = 0;
  document.addEventListener('input', e => {                 // names offered while typing, from the same place the writing page asks
    const el = e.target, sign = HS_TAG.includes(el.name) ? '#' : HS_AT.includes(el.name) ? '@' : '';
    if (!sign || !el.closest('[data-hsf]')) return;
    clearTimeout(hst);
    hst = setTimeout(async () => {
      const typed = el.value.trim().replace(/^[@#]/, ''), list = $(sign === '@' ? 'hsentities' : 'hsintents');
      if (!list || typed.length < 2) return;
      const items = await ask('/api/suggest?sign=' + encodeURIComponent(sign) + '&q=' + encodeURIComponent(typed)) || [];
      if ($(list.id) === list) list.innerHTML = items.map(i => '<option value="' + esc(sign + i.name) + '">' + esc(i.title || '') + '</option>').join('');
    }, 160);
  });

  views.history = async id => { return /^\d{1,18}$/.test(id || '') ? interactionPage(id) : historyPage(); };
  beats.set('history', hsTick);
