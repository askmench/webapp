// App 13790 on mench.com: Sheet (@sheet).
// The sheet of an intent: a row for each member who answered it or each intent that answers, a column for each thing they say.
'use strict';
const answersOf = require('../answers'), ledgerOrder = require('../ledgerorder'), pub = require('../publish');
const ID = require('../ids');

const SHOWS = require('../numbers')({ rows: 'RowsInASheet', columns: 'ColumnsInASheet' });
module.exports = ({ LIMITS, T, TITLE, agreements, hiddenValue, isAdmin, limitedOf, lookup, named, privateFields, q, tasks,
  typesNow }) => {
  // The sheet of an intent (the old platform's "sheet" and "list" apps). Down the side: the members the intent's limits name, or
  // with no limits whoever went through it. Across the top: the entities listed under the groups that pin the intent, and the intents
  // that mention those groups; with nothing pinned, the intents it leads to and the entities it mentions. A cell holds what that
  // member has under that column: a mark, a value, a written answer, the options they chose.
  // The whole sheet is for the members in ADMINS. The intent's author gets the members and the columns that are intents of their
  // own; what a member has under an entity (a name, a status) is for that member and the administrators. A private value, and
  // anything under the email and phone fields, is only ever reported as hidden.
  async function sheet(site, tag, me) {
    if (!me) return { locked: true };
    const N = Number, admin = isAdmin(me), NONE = new Set();
    const [p] = await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [tag]);
    if (!p) return null;
    if (N(p.creator) !== me.id && !admin && !(await tasks.adminOf(me, p))) return { locked: true, hashtag: p.hashtag };      // (a task's admins, the members it names with _@, read who went through it as its author does)
    const intent = N(p.id);
    // what the ledger itself lists under each of those groups
    const listed = await q(`SELECT entity_in AS grp, entity_out AS id FROM mench.links WHERE entity_in = ANY($1) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL AND type = $2`,
      [[T.interactions, T.adds, T.domains, T.apps, T.sheetIntents, T.sheetEntities], pub.INCLUDE]);
    const under = g => listed.filter(r => N(r.grp) === g).map(r => N(r.id));
    const went = under(T.interactions), sites = new Set(under(T.domains)), apps = new Set(under(T.apps));

    // 1. the members: the same eight limits that open or close an intent decide who is on its sheet
    const lim = await q(`SELECT type, entity_in, intent_out FROM mench.links WHERE intent_in = $1 AND type = ANY($2) AND entity_out IS NULL`, [intent, LIMITS]);
    const L = type => [...new Set(lim.filter(l => N(l.type) === type).map(l => N(l.entity_in ?? l.intent_out)).filter(Boolean))];
    const allU = L(ID.INCLUDES_ALL), anyU = L(ID.INCLUDES_ANY), notAllU = L(ID.EXCLUDES_ALL), notAnyU = L(ID.EXCLUDES_ANY), anyP = L(ID.VIEWED_ANY), allP = L(ID.VIEWED_ALL), notAllP = L(ID.UNVIEWED_ALL), notAnyP = L(ID.UNVIEWED_ANY);
    const intents = [...new Set([intent, ...anyP, ...allP, ...notAllP, ...notAnyP])], groups = [...new Set([...allU, ...anyU, ...notAllU, ...notAnyU])];
    const saw = new Map(), within = new Map(), put = (map, key, member, last) => { if (!map.has(key)) map.set(key, new Map()); map.get(key).set(member, last); };
    for (const r of await q(`SELECT intent_in, entity_in, max(id) AS last FROM mench.links WHERE intent_in = ANY($1) AND type = ANY($2) AND entity_in IS NOT NULL GROUP BY 1, 2`, [intents, went])) put(saw, N(r.intent_in), N(r.entity_in), N(r.last));
    if (groups.length) for (const r of await q(`SELECT entity_in AS grp, entity_out, max(id) AS last FROM mench.links WHERE entity_in = ANY($1) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL AND type = $2 GROUP BY 1, 2`, [groups, pub.INCLUDE])) put(within, N(r.grp), N(r.entity_out), N(r.last));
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
    const people = new Map((ask.length ? await q(`SELECT id, handle, name, cover FROM mench.entities WHERE id = ANY($1)`, [ask]) : []).map(u => [N(u.id), u]));
    const members = ask.filter(m => people.has(m));

    // 2. the columns
    const typeTree = await typesNow();
    const mentionTypes = typeTree.kinds.find(k => k.key === 'mentions').types.map(x => x.id);
    const pins = (await q(`SELECT entity_in FROM mench.links WHERE type = $1 AND intent_out = $2 AND entity_in IS NOT NULL ORDER BY ${ledgerOrder.LEADS('')}`, [T.pin, intent])).map(r => N(r.entity_in)).filter(g => !sites.has(g));
    let cols = [];                                         // ['u', id] or ['p', id], in the order they are shown
    if (pins.length) {
      const us = await q(`SELECT l.entity_out AS id FROM mench.links l WHERE l.entity_in = ANY($1) AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.type = $2
        ORDER BY array_position($1::bigint[], l.entity_in), ${ledgerOrder.UNDER('l')}`, [pins, pub.INCLUDE]);
      const ps = await q(`SELECT x.id FROM mench.intents x WHERE x.id <> $2 AND x.id IN (SELECT l.intent_in FROM mench.links l WHERE l.entity_in = ANY($1) AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.type = ANY($3)) ORDER BY x.hashtag`, [pins, intent, mentionTypes]);
      cols = [...us.map(r => ['u', N(r.id)]), ...ps.map(r => ['p', N(r.id)])];
    } else {
      const own = await q(`SELECT l.type, l.entity_in, l.intent_out FROM mench.links l WHERE l.intent_in = $1 AND l.entity_out IS NULL
          AND ((l.type = ANY($2) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL) OR (l.type = ANY($3) AND l.entity_in IS NOT NULL AND l.intent_out IS NULL AND NOT l.entity_in = ANY($4)))
        ORDER BY ${ledgerOrder.LEADS('l')}`, [intent, under(T.sheetIntents), under(T.sheetEntities), [T.single, T.multi, T.text, T.required, T.startEntity]]);
      cols = own.map(l => l.intent_out ? ['p', N(l.intent_out)] : ['u', N(l.entity_in)]);
    }
    const once = new Set(); cols = cols.filter(([k, id]) => !once.has(k + id) && once.add(k + id));
    const hidden = { apps: cols.filter(([k, id]) => k === 'u' && apps.has(id)).length, entities: 0, intents: 0, more: 0 };
    cols = cols.filter(([k, id]) => !(k === 'u' && apps.has(id)));
    const colIntents = new Map((cols.some(c => c[0] === 'p') ? await q(`SELECT x.id, x.hashtag, x.creator, ${TITLE('x.body')} AS title FROM mench.intents x WHERE x.id = ANY($1)`, [cols.filter(c => c[0] === 'p').map(c => c[1])]) : []).map(x => [N(x.id), x]));
    const colEntities = new Map((cols.some(c => c[0] === 'u') ? await q(`SELECT id, handle, name, cover FROM mench.entities WHERE id = ANY($1)`, [cols.filter(c => c[0] === 'u').map(c => c[1])]) : []).map(u => [N(u.id), u]));
    cols = cols.filter(([k, id]) => (k === 'u' ? colEntities : colIntents).has(id));
    // The author's own sheet: nothing a member keeps under an entity; and in a column that is an intent, an answer to an intent of the
    // author's own, or one given inside a sequence of the author's own (as when an application reuses someone else's question).
    const ownIntent = id => N(colIntents.get(id).creator) === me.id;
    if (!admin) { hidden.entities = cols.filter(c => c[0] === 'u').length; cols = cols.filter(c => c[0] === 'p'); }
     if (cols.length > SHOWS.columns) { hidden.more = cols.length - SHOWS.columns; cols = cols.slice(0, SHOWS.columns); }
    const entityCols = cols.filter(c => c[0] === 'u').map(c => c[1]), intentCols = cols.filter(c => c[0] === 'p').map(c => c[1]);
    const adders = under(T.adds), sums = new Set(entityCols.length && adders.length ? (await q(`SELECT DISTINCT entity_out FROM mench.links WHERE entity_in = ANY($1) AND entity_out = ANY($2) AND intent_in IS NULL AND intent_out IS NULL AND type = $3`, [adders, entityCols, pub.INCLUDE])).map(r => N(r.entity_out)) : []);

    // 3. the cells
    const cells = new Map(members.map(m => [m, {}])), texts = [], optionIds = new Set();
    await privateFields();
    if (entityCols.length && members.length) for (const r of await q(`SELECT DISTINCT ON (entity_in, entity_out) entity_in, entity_out, value FROM mench.links
        WHERE entity_out = ANY($1) AND entity_in = ANY($2) AND intent_in IS NULL AND intent_out IS NULL AND type = $3 ORDER BY entity_in, entity_out, id DESC`, [members, entityCols, pub.INCLUDE])) {
      const v = String(r.value || '').trim(), field = N(r.entity_in);
      cells.get(N(r.entity_out))['u' + field] = hiddenValue({ type: pub.INCLUDE, entity_in: field }) ? { s: 1 } : !v ? 1 : /^https?:\/\/\S+$/.test(v) ? { u: v.slice(0, 500) } : { t: v.slice(0, 500) };
    }
    if (intentCols.length && members.length) {
      for (const r of await q(`SELECT l.type, l.entity_in, l.intent_in, l.intent_out, l.value, (SELECT x.creator FROM mench.intents x WHERE x.id = l.intent_out) AS top_by
          FROM mench.links l WHERE l.intent_in = ANY($1) AND l.entity_in = ANY($2) AND l.type = ANY($3) AND NOT (l.type = ${T.choose} AND coalesce(l.num, 0) > 0) ORDER BY l.id`, [intentCols, members, went])) {      // (a choice with a number is one among new versions of the intent: versions.js)
        if (!admin && !ownIntent(N(r.intent_in)) && N(r.top_by) !== me.id) continue;
        const row = cells.get(N(r.entity_in)), key = 'p' + r.intent_in, cell = row[key] && row[key] !== 1 ? row[key] : {};
        const v0 = String(r.value || '').trim(), many = answersOf.unpack(v0), sg = !many && v0.includes('\n') ? agreements.parse(v0) : null, v = many ? answersOf.plain(v0) : sg && sg.drawn ? sg.name : v0;      // (several answers kept together read as their parts; a signature as its name)      // a drawn signature (apps/7660434.js) is its name here: the drawing is shown in Agreements
        if (v) cell.t = v.slice(0, 500);                                                 // a written answer: the latest one stands
        if (N(r.type) === T.choose && r.intent_out && N(r.intent_out) !== intent) { (cell.c = cell.c || []).includes(N(r.intent_out)) || cell.c.push(N(r.intent_out)); optionIds.add(N(r.intent_out)); }
        row[key] = cell.t || cell.c ? cell : 1;
      }
      // an answer written as an intent of the member's own, linked to the question
      const answers = await q(`SELECT l.intent_out, l.creator, b.id AS bid, left(b.body, 600) AS body FROM mench.links l JOIN mench.intents b ON b.id = l.intent_in AND b.creator = l.creator
          WHERE l.type = $1 AND l.intent_out = ANY($2) AND l.creator = ANY($3) AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY l.id`, [T.next, intentCols, members]), shut = await limitedOf(answers.map(r => r.bid));
      for (const r of answers) {
        if (!admin && !ownIntent(N(r.intent_out))) continue;
        const row = cells.get(N(r.creator)), key = 'p' + r.intent_out, cell = row[key] && row[key] !== 1 ? row[key] : {};
        cell.r = shut.has(String(r.bid)) ? '' : String(r.body || '').trim(); texts.push(cell.r); row[key] = cell;
      }
    }
    if (!admin) {                                          // an intent by someone else with nothing in it for this author is not a column of theirs
      const bare = new Set(intentCols.filter(id => !ownIntent(id) && !members.some(m => cells.get(m)['p' + id] !== undefined)));
      hidden.intents = bare.size; cols = cols.filter(c => !bare.has(c[1]));
    }
    const optionRows = optionIds.size ? await q(`SELECT x.id, x.hashtag, ${TITLE('x.body')} AS title FROM mench.intents x WHERE x.id = ANY($1)`, [[...optionIds]]) : [];
    const names = await lookup([p.title, ...texts, ...optionRows.map(o => o.title), ...[...colIntents.values()].map(x => x.title)], [...groups, ...pins]);
    const say = s => named(String(s || ''), names).trim(), options = new Map(optionRows.map(o => [N(o.id), say(o.title) || '#' + o.hashtag]));
    for (const row of cells.values()) for (const key of Object.keys(row)) {
      const cell = row[key]; if (cell === 1) continue;
      if (cell.r !== undefined) { if (!cell.t) cell.t = say(cell.r).slice(0, 500); delete cell.r; }
      if (cell.c) cell.c = cell.c.map(id => options.get(id)).filter(Boolean);
      if (!cell.t && !(cell.c && cell.c.length) && !cell.s && !cell.u) row[key] = 1;
    }

    // 4. the answer: columns with their totals, rows, and the rule in words
    const amount = v => { const x = parseFloat(String(v).replace(/[^0-9.-]+/g, '')); return Number.isFinite(x) ? x : 0; };
    const columns = cols.map(([k, id]) => {
      const key = k + id, filled = members.filter(m => cells.get(m)[key] !== undefined);
      if (k === 'p') { const x = colIntents.get(id); return { key, kind: 'intent', hashtag: x.hashtag, title: say(x.title) || '#' + x.hashtag, count: filled.length }; }
      const u = colEntities.get(id), sum = sums.has(id);
      return { key, kind: 'entity', handle: u.handle, name: u.name || u.handle, cover: u.cover || '', count: filled.length, hidden: hiddenValue({ type: pub.INCLUDE, entity_in: id }) || undefined,
        sum: sum ? Math.round(filled.reduce((s, m) => { const c = cells.get(m)[key]; return s + (c === 1 ? 1 : amount(c.t || '')); }, 0) * 100) / 100 : undefined };
    });
    const tags = new Map((intents.length > 1 ? await q(`SELECT id, hashtag FROM mench.intents WHERE id = ANY($1)`, [intents]) : []).map(x => [N(x.id), x.hashtag]));
    const pn = list => list.map(x => tags.get(x)).filter(Boolean).map(h => '#' + h), un = list => list.map(g => (names.un.get(g) || {}).handle).filter(Boolean).map(h => '@' + h);
    const rule = [[allP, 'all', pn], [anyP, 'any', pn], [notAllP, 'notAll', pn], [notAnyP, 'notAny', pn], [allU, 'allU', un], [anyU, 'anyU', un], [notAllU, 'notAllU', un], [notAnyU, 'notAnyU', un]]
      .filter(([list]) => list.length).map(([list, how, name]) => ({ how, names: name(list) }));
    return { hashtag: p.hashtag, title: say(p.title) || '#' + p.hashtag, admin, mine: N(p.creator) === me.id, rule, pinned: un(pins), columns,
      rows: members.map(m => { const u = people.get(m); return { id: m, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', c: cells.get(m) }; }),
      count: members.length, capped, hidden };
  }
  return { sheet };
};
