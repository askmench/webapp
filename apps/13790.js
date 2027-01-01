// App 13790 on mench.com: Sheet (@sheet).
// The sheet of an intent: a row for each member who answered it or each intent that answers, a column for each thing they say.
'use strict';
const mench = require('../interactions');
const { may } = require('../rights');
const answersOf = require('./6016312.answers'), leftmenu = require('./3904759'), listOrder = require('../listorder'), pub = require('../publish');
const ID = require('../ids'), limits = require('../limits');

const SHOWS = require('../numbers')({ rows: 'RowsInASheet', columns: 'ColumnsInASheet', changes: 'CellsChangedAtOnce' }), WHOLE = 20000;      // WHOLE: longer than any value and any answer may be
// how a value of each data type is typed in a column (grFit, 13790.page.grid.js); an entity of none is stood under, or not
const TYPED = new Map([[ID.DATA_TEXT, 'words'], [ID.DATA_URL, 'words'], [ID.DATA_EMAIL, 'words'], [ID.DATA_PHONE, 'words'], [ID.DATA_TIME, 'words'], [ID.DATA_DECIMAL, 'number'], [ID.DATA_PERCENT, 'number'], [ID.DATA_DATE, 'date']]), WRITES = { text: 'words', url: 'words', number: 'number', date: 'date' };
module.exports = ({ LIMITS, T, TITLE, agreements, asks = async () => new Map(), edits = null, hiddenValue, limitedOf, live = null, lookup, named, privateFields, q, tasks,
  typesNow }) => {
  // The sheet of an intent (the old platform's "sheet" and "list" apps). Down the side: the members the intent's limits name, or
  // with no limits whoever went through it. Across the top: the entities listed under the groups that pin the intent, and the intents
  // that mention those groups; with nothing pinned, the intents it leads to and the entities it mentions. A cell holds what that
  // member has under that column: a mark, a value, a written answer, the options they chose.
  // The whole sheet is for whoever may read private values (rights.js). The intent's author gets the members and the columns that are intents of their
  // own; what a member has under an entity (a name, a status) is for that member and for them. A private value, and
  // anything under the email and phone fields, is only ever reported as hidden.
  async function sheet(site, tag, me) {
    if (!me) return { locked: true };
    const N = Number, all = may(me, 'MayReadPrivateValues'), NONE = new Set();
    const [p] = await mench.intents(q, { named: tag }, `p.id, p.hashtag, p.entity_creator AS creator, ${TITLE('p.body', me)} AS title`);
    if (!p) return null;
    if (N(p.creator) !== me.id && !all && !(await tasks.adminOf(me, p))) return { locked: true, hashtag: p.hashtag };      // (a task's admins, the members it names with _@, read who went through it as its author does)
    const intent = N(p.id);
    // what Mench itself lists under each of those groups
    const listed = await mench.links(q, { entity_in: [T.interactions, T.adds, T.domains, T.apps, T.sheetIntents, T.sheetEntities], entity_out: mench.SOME, alone: true, entity_type: pub.INCLUDE }, 'entity_in AS grp, entity_out AS id');
    const under = g => listed.filter(r => N(r.grp) === g).map(r => N(r.id));
    const went = under(T.interactions), sites = new Set(under(T.domains)), apps = new Set(under(T.apps));

    // 1. the members: the same limits that open or close an intent (limits.js) decide who is on its sheet
    const lim = await mench.links(q, { intent_in: intent, entity_type: LIMITS, entity_out: mench.NONE }, 'entity_type AS type, entity_in, intent_out');
    const L = (by, out, all) => { const types = limits.of({ by, out, all }); return [...new Set(lim.filter(l => types.includes(N(l.type))).map(l => N(l.entity_in ?? l.intent_out)).filter(Boolean))]; };
    const [anyU, allU, notAnyU, notAllU, anyP, allP, notAnyP, notAllP] = ['entity', 'intent'].flatMap(by => [L(by, false, false), L(by, false, true), L(by, true, false), L(by, true, true)]);
    const intents = [...new Set([intent, ...anyP, ...allP, ...notAllP, ...notAnyP])], groups = [...new Set([...allU, ...anyU, ...notAllU, ...notAnyU])];
    const saw = new Map(), within = new Map(), put = (map, key, member, last) => { if (!map.has(key)) map.set(key, new Map()); map.get(key).set(member, last); };
    for (const r of await mench.links(q, { intent_in: intents, entity_type: went, entity_in: mench.SOME, by: '1, 2' }, 'intent_in, entity_in, max(id) AS last')) put(saw, N(r.intent_in), N(r.entity_in), N(r.last));
    if (groups.length) for (const r of await mench.links(q, { entity_in: groups, entity_out: mench.SOME, alone: true, entity_type: pub.INCLUDE, by: '1, 2' }, 'entity_in AS grp, entity_out, max(id) AS last')) put(within, N(r.grp), N(r.entity_out), N(r.last));
    const has = (x, m) => (saw.get(x) || NONE).has(m), isIn = (g, m) => m === g || (within.get(g) || NONE).has(m);
    // who is considered at all: the first of these the intent names (as the old platform did), else whoever went through the intent itself
    const from = anyP.length ? [saw, anyP] : allP.length ? [saw, allP] : anyU.length ? [within, anyU] : allU.length ? [within, allU] : [saw, [intent]];
    const latest = new Map();
    for (const key of from[1]) for (const [m, last] of from[0].get(key) || []) if (!(latest.get(m) > last)) latest.set(m, last);
    const passes = m => (!allP.length || allP.every(x => has(x, m))) && (!anyP.length || anyP.some(x => has(x, m)))
      && (!notAllP.length || !notAllP.every(x => has(x, m))) && !notAnyP.some(x => has(x, m))
      && (!anyU.length || anyU.some(g => isIn(g, m))) && (!allU.length || allU.every(g => isIn(g, m)))
      && !notAnyU.some(g => isIn(g, m)) && (!notAllU.length || !notAllU.every(g => isIn(g, m)));
    const chosen = [...latest.keys()].filter(passes).sort((a, b) => latest.get(b) - latest.get(a));       // the latest to arrive comes first
    const capped = chosen.length > SHOWS.rows, ask = chosen.slice(0, SHOWS.rows);
    const people = new Map((ask.length ? await mench.entities(q, { id: ask }, 'id, handle, name, cover') : []).map(u => [N(u.id), u]));
    const members = ask.filter(m => people.has(m));

    // 2. the columns
    const typeTree = await typesNow();
    const mentionTypes = typeTree.kinds.find(k => k.key === 'mentions').types.map(x => x.id);
    // (a left menu an intent is pinned in is no group of it)
    const by = (await mench.links(q, { entity_type: T.pin, intent_out: intent, entity_in: mench.SOME }, 'entity_in', listOrder.LEADS(''))).map(r => N(r.entity_in)).filter(g => !sites.has(g)), menus = by.length ? await leftmenu.entities(q) : new Set(), pins = by.filter(g => !menus.has(g));
    let cols = [];                                         // ['u', id] or ['p', id], in the order they are shown
    if (pins.length) {
      const us = await mench.links(q, { entity_in: pins, entity_out: mench.SOME, alone: true, entity_type: pub.INCLUDE, given: { pins } }, 'l.entity_out AS id', `array_position(:pins::bigint[], l.entity_in), ${listOrder.UNDER('l')}`);
      const ps = await mench.intents(q, { id: { not: intent }, if: 'p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = ANY(:pins) AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.entity_type = ANY(:mentionTypes))', given: { pins, mentionTypes } }, 'p.id', 'p.hashtag');
      cols = [...us.map(r => ['u', N(r.id)]), ...ps.map(r => ['p', N(r.id)])];
    } else {
      const own = await mench.links(q, { intent_in: intent, entity_out: mench.NONE, if: '((l.entity_type = ANY(:x) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL) OR (l.entity_type = ANY(:x2) AND l.entity_in IS NOT NULL AND l.intent_out IS NULL AND NOT l.entity_in = ANY(:x3)))', given: { x: under(T.sheetIntents), x2: under(T.sheetEntities), x3: [T.single, T.multi, T.text, T.required, T.startEntity] } }, 'l.entity_in, l.intent_out', listOrder.LEADS('l'));
      cols = own.map(l => l.intent_out ? ['p', N(l.intent_out)] : ['u', N(l.entity_in)]);
    }
    const once = new Set(); cols = cols.filter(([k, id]) => !once.has(k + id) && once.add(k + id));
    const hidden = { apps: cols.filter(([k, id]) => k === 'u' && apps.has(id)).length, entities: 0, intents: 0, more: 0 };
    cols = cols.filter(([k, id]) => !(k === 'u' && apps.has(id)));
    const columnIds = kind => cols.filter(([k]) => k === kind).map(([, id]) => id);
    const intentIds = columnIds('p'), entityIds = columnIds('u');
    const colIntents = new Map((intentIds.length ? await mench.intents(q, { id: intentIds }, `p.id, p.hashtag, p.entity_creator AS creator, ${TITLE('p.body', me)} AS title`) : []).map(x => [N(x.id), x]));
    const colEntities = new Map((entityIds.length ? await mench.entities(q, { id: entityIds }, 'id, handle, name, cover') : []).map(u => [N(u.id), u]));
    cols = cols.filter(([k, id]) => (k === 'u' ? colEntities : colIntents).has(id));
    // The author's own sheet: nothing a member keeps under an entity; and in a column that is an intent, an answer to an intent of the
    // author's own, or one given inside a sequence of the author's own (as when an application reuses someone else's question).
    const ownIntent = id => N(colIntents.get(id).creator) === me.id;
    if (!all) { hidden.entities = cols.filter(c => c[0] === 'u').length; cols = cols.filter(c => c[0] === 'p'); }
    if (cols.length > SHOWS.columns) { hidden.more = cols.length - SHOWS.columns; cols = cols.slice(0, SHOWS.columns); }
    const entityCols = columnIds('u'), intentCols = columnIds('p');
    const adders = under(T.adds), sums = new Set(entityCols.length && adders.length ? (await mench.links(q, { entity_in: adders, entity_out: entityCols, alone: true, entity_type: pub.INCLUDE }, 'DISTINCT entity_out')).map(r => N(r.entity_out)) : []);

    // 3. the cells
    const cells = new Map(members.map(m => [m, {}])), texts = [], optionIds = new Set();
    await privateFields();
    if (entityCols.length && members.length) for (const r of await mench.links(q, { entity_out: members, entity_in: entityCols, alone: true, entity_type: pub.INCLUDE }, 'DISTINCT ON (entity_in, entity_out) entity_in, entity_out, value', 'entity_in, entity_out, id DESC')) {
      const v = String(r.value || '').trim(), field = N(r.entity_in);
      cells.get(N(r.entity_out))['u' + field] = hiddenValue({ type: pub.INCLUDE, entity_in: field }) ? { s: 1 } : !v ? 1 : /^https?:\/\/\S+$/.test(v) ? { u: v.slice(0, WHOLE) } : { t: v.slice(0, WHOLE) };
    }
    if (intentCols.length && members.length) {
      for (const r of await mench.links(q, { intent_in: intentCols, entity_in: members, entity_type: went, if: `NOT (l.entity_type = ${T.choose} AND coalesce(l.num, 0) > 0)` }, `l.entity_type AS type, l.entity_in, l.intent_in, l.intent_out, ${answersOf.SAID('l')} AS value, (SELECT x.entity_creator FROM mench.active_intents x WHERE x.id = l.intent_out) AS top_by`, 'l.id')) {      // (a choice with a number is one among new versions of the intent: apps/7775451.js)
        if (!all && !ownIntent(N(r.intent_in)) && N(r.top_by) !== me.id) continue;
        const row = cells.get(N(r.entity_in)), key = 'p' + r.intent_in, cell = row[key] && row[key] !== 1 ? row[key] : {};
        const v0 = String(r.value || '').trim(), many = answersOf.unpack(v0), sg = !many && v0.includes('\n') ? agreements.parse(v0) : null, v = many ? answersOf.plain(v0) : sg && sg.drawn ? sg.name : v0;      // (several answers read as their parts; a signature as its name)      // a drawn signature (apps/7660434.js) is its name here: the drawing is shown in Agreements
        if (v) cell.t = v.slice(0, WHOLE);                                               // a written answer: the latest one stands
        if (N(r.type) === T.choose && r.intent_out && N(r.intent_out) !== intent) { (cell.c = cell.c || []).includes(N(r.intent_out)) || cell.c.push(N(r.intent_out)); optionIds.add(N(r.intent_out)); }
        row[key] = cell.t || cell.c ? cell : 1;
      }
      // an answer written as an intent of the member's own, linked to the question
      const answers = await q(`SELECT l.intent_out, l.entity_creator AS creator, b.id AS bid, left(b.body, 20000) AS body FROM mench.active_links l JOIN mench.active_intents b ON b.id = l.intent_in AND b.entity_creator = l.entity_creator
          WHERE l.entity_type = $1 AND l.intent_out = ANY($2) AND l.entity_creator = ANY($3) AND l.entity_in IS NULL AND l.entity_out IS NULL AND l.intent_in <> $4 ORDER BY l.id`, [T.next, intentCols, members, intent]), shut = await limitedOf(answers.map(r => r.bid));
      for (const r of answers) {
        if (!all && !ownIntent(N(r.intent_out))) continue;
        const row = cells.get(N(r.creator)), key = 'p' + r.intent_out, cell = row[key] && row[key] !== 1 ? row[key] : {};
        cell.r = shut.has(String(r.bid)) ? '' : String(r.body || '').trim(); texts.push(cell.r); row[key] = cell;
      }
    }
    if (!all) {                                            // an intent by someone else with nothing in it for this author is not a column of theirs
      const bare = new Set(intentCols.filter(id => !ownIntent(id) && !members.some(m => cells.get(m)['p' + id] !== undefined)));
      hidden.intents = bare.size; cols = cols.filter(c => !bare.has(c[1]));
    }
    // what may be changed here, and how it is typed. Who stands under an entity, and what that link says, is changed by whoever may place entities; what somebody answered, by whoever may change an intent of somebody else
    const places = all && may(me, 'MayPlaceEntities'), corrects = all && may(me, 'MayChangeIntents'), kinds = new Map((entityCols.length ? await mench.links(q, { entity_in: [...TYPED.keys()], entity_out: entityCols, alone: true, entity_type: pub.INCLUDE }, 'entity_in, entity_out') : []).map(r => [N(r.entity_out), TYPED.get(N(r.entity_in))]));
    const asked = corrects && intentCols.length ? await asks(intentCols) : new Map(), askOf = id => { const all = (asked.get(String(id)) || {}).inputs || []; return all.length === 1 ? all[0] : ''; }, picked = intentCols.filter(id => ['single', 'multi'].includes(askOf(id))), leads = new Map(picked.map(id => [id, []]));
    if (picked.length) for (const r of await mench.links(q, { intent_in: picked, entity_type: T.next, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', listOrder.LEADS('l'))) { leads.get(N(r.intent_in)).push(N(r.intent_out)); optionIds.add(N(r.intent_out)); }
    const optionRows = optionIds.size ? await mench.intents(q, { id: [...optionIds] }, `p.id, p.hashtag, ${TITLE('p.body', me)} AS title`) : [];
    const names = await lookup([p.title, ...texts, ...optionRows.map(o => o.title), ...[...colIntents.values()].map(x => x.title)], [...groups, ...pins]);
    const say = s => named(String(s || ''), names).trim(), options = new Map(optionRows.map(o => [N(o.id), say(o.title) || '#' + o.hashtag]));
    for (const row of cells.values()) for (const key of Object.keys(row)) {
      const cell = row[key]; if (cell === 1) continue;
      if (cell.r !== undefined) { if (!cell.t) { cell.t = say(cell.r).slice(0, WHOLE); cell.own = 1; } delete cell.r; }      // (own: an intent of theirs, which is changed where it stands)
      if (cell.c) cell.c = cell.c.map(id => options.get(id)).filter(Boolean);
      if (!cell.t && !(cell.c && cell.c.length) && !cell.s && !cell.u) row[key] = 1;
    }

    // 4. the answer: columns with their totals, rows, and the rule in words
    const amount = v => { const x = parseFloat(String(v).replace(/[^0-9.-]+/g, '')); return Number.isFinite(x) ? x : 0; };
    const columns = cols.map(([k, id]) => {
      const key = k + id, filled = members.filter(m => cells.get(m)[key] !== undefined), says = filled.some(m => cells.get(m)[key] !== 1) ? 'words' : 'marks';
      if (k === 'p') { const x = colIntents.get(id), a = askOf(id), offers = leads.get(id); return { key, kind: 'intent', hashtag: x.hashtag, title: say(x.title) || '#' + x.hashtag, count: filled.length, is: WRITES[a] || (offers ? 'words' : says), may: !!WRITES[a] || !!offers || undefined, options: offers && offers.filter(o => options.has(o)).map(o => [o, options.get(o)]), many: a === 'multi' || undefined }; }
      const u = colEntities.get(id), sum = sums.has(id);
      return { key, kind: 'entity', handle: u.handle, name: u.name || u.handle, cover: u.cover || '', count: filled.length, hidden: hiddenValue({ type: pub.INCLUDE, entity_in: id }) || undefined, is: kinds.get(id) || says, may: (places && !hiddenValue({ type: pub.INCLUDE, entity_in: id })) || undefined,
        sum: sum ? Math.round(filled.reduce((s, m) => { const c = cells.get(m)[key]; return s + (c === 1 ? 1 : amount(c.t || '')); }, 0) * 100) / 100 : undefined };
    });
    const tags = new Map((intents.length > 1 ? await mench.intents(q, { id: intents }, 'id, hashtag') : []).map(x => [N(x.id), x.hashtag]));
    const pn = list => list.map(x => tags.get(x)).filter(Boolean).map(h => '#' + h), un = list => list.map(g => (names.un.get(g) || {}).handle).filter(Boolean).map(h => '@' + h);
    const rule = [[allP, 'all', pn], [anyP, 'any', pn], [notAllP, 'notAll', pn], [notAnyP, 'notAny', pn], [allU, 'allU', un], [anyU, 'anyU', un], [notAllU, 'notAllU', un], [notAnyU, 'notAnyU', un]]
      .filter(([list]) => list.length).map(([list, how, name]) => ({ how, names: name(list) }));
    return { id: intent, hashtag: p.hashtag, title: say(p.title) || '#' + p.hashtag, all, mine: N(p.creator) === me.id, rule, pinned: un(pins), columns,
      rows: members.map(m => { const u = people.get(m); return { id: m, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', c: cells.get(m) }; }),
      count: members.length, capped, hidden };
  }
  /* The sheet as whoever has it open asks for it (13790.live.js): whole, or what is new since the mark they have. It is that of one reader, by what they may see and do */
  const sheetOpen = (site, tag, me, { since, wait, gone } = {}) => !me || !live ? sheet(site, tag, me) : live.open([site.id, String(tag).toLowerCase(), me.id, me.viaKey ? 'key' : '', ...['MayReadPrivateValues', 'MayPlaceEntities', 'MayChangeIntents'].map(what => (may(me, what) ? 1 : 0))].join(' '), () => sheet(site, tag, me), { id: r => r.id, of: s => [s.id], since, wait, gone });
  return { sheet, sheetOpen, ...(edits && require('./13790.edit')({ ...edits, q, pub, went: async () => (await mench.links(q, { entity_in: T.interactions, entity_out: mench.SOME, alone: true, entity_type: pub.INCLUDE }, 'entity_out AS id')).map(r => Number(r.id)), choose: T.choose, sheet, most: () => SHOWS.changes })) };
};
