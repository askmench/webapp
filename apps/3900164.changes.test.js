// Connectors: what a member changed of something a connection keeps, each value a link of its own, and read back as one change (3900164.changes.js). With MENCH_TEST_PG it is written to a real database (it is emptied).
// Run: node apps/3900164.changes.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), mench = require('../interactions'), Changes = require('./3900164.changes'), named = require('../named');
const { STATE, LIST, said, linksOf, changesIn } = Changes, N = Number;
const E = { field: new Map([['Title', 41], ['MinNights', 42], ['Notes', 43]]), kind: new Map([['Listings', 60], ['ListingTags', 61], ['ListingCustomFields', 62]]), choice: new Map([['ReservationStatus', 50]]) }, at = { pmschanges: 80, pmschangedfrom: 81, pmsholdsinstead: 82, pmssaidofachange: 83 };
let n = 0; const rows = (list, creator = 1) => list.map(l => ({ ...l, id: ++n, creator })), back = list => changesIn(E, at, list).map(({ links, ...ch }) => ch), says = l => [l.entity_in, l.value];

{ // each value on a link of its own, which names what it is about and then says it
  const ch = { c: 7, obj: 9, state: 'waiting', set: { Title: 'New', Notes: '' }, from: { Title: 'Old', Notes: 'By the door' } };
  assert.deepStrictEqual(linksOf(E, at, ch).map(says), [[80, STATE.waiting + ' @7 @41 New'], [81, '@41 Old'], [80, STATE.waiting + ' @7 @43'], [81, '@43 By the door']]);
  assert.deepStrictEqual(back(rows(linksOf(E, at, ch))), [{ ...ch, by: 1 }]);
  // sent and not read back, refused with what the app said, and changed there too
  for (const more of [{ s: true, state: 'waiting' }, { state: 'refused', e: 'Not a title\nTry another' }, { state: 'asks', both: { Title: '' } }]) assert.deepStrictEqual(back(rows(linksOf(E, at, { ...ch, ...more }))), [{ ...ch, ...more, by: 1 }], JSON.stringify(more));
  assert.strictEqual(said(linksOf(E, at, { ...ch, s: true })[0].value).how, 'sent'); assert.strictEqual(said('Title'), null); assert.strictEqual(said('@12 @7 @41 x'), null, 'a value that names something else says no change'); }
{ // what was typed may begin like a reference, hold lines, or be one that is no field of the model
  const ch = { c: 7, obj: 9, state: 'waiting', k: 'ListingCustomFields', set: { '@900': '@12 is the code', '@901': 'Line one\n\nLine two ' }, from: { '@900': '@13', '@901': '' } };
  assert.deepStrictEqual(back(rows(linksOf(E, at, ch))), [{ ...ch, by: 1 }]); assert.strictEqual(said(linksOf(E, at, ch)[0].value).words, '@12 is the code'); }
{ // of a list, what comes to it and what goes from it
  const ch = { c: 7, obj: 9, state: 'waiting', k: 'ListingTags', set: { ListingTags: '+@300 -@301' }, from: {} }, links = linksOf(E, at, ch);
  assert.deepStrictEqual(links.map(says), [[80, STATE.waiting + ' @7 @61 @300 ' + LIST.comes], [80, STATE.waiting + ' @7 @61 @301 ' + LIST.goes]]); assert.deepStrictEqual(back(rows(links)), [{ ...ch, from: { ListingTags: '' }, by: 1 }]); }
{ // several of one thing: each its own, what each was before with it, whoever wrote it
  const old = { c: 7, obj: 9, state: 'taken', set: { Title: 'Two' }, from: { Title: 'One' } }, waits = { c: 7, obj: 9, state: 'refused', set: { Title: 'Three' }, from: { Title: 'Two' }, e: 'No' }, theirs = { c: 8, obj: 9, state: 'waiting', set: { Title: 'Four' }, from: { Title: 'Two' } };
  const task = { id: 0, entity_in: 9, creator: 1, num: 7, task: 'WhichOne' }, asks = { c: 7, obj: 9, state: 'asks', k: 'ListingCustomFields', set: { '@900': 'x' }, from: { '@900': '' }, both: { '@900': 'y' } };
  const list = [...rows(linksOf(E, at, old)), ...rows(linksOf(E, at, waits)), ...rows(linksOf(E, at, theirs), 2), ...rows(linksOf(E, at, asks))]; list.push({ ...task, id: ++n }); list.push(...rows(linksOf(E, at, { ...old, set: { Title: 'Five' }, from: { Title: 'Three' } })));
  assert.deepStrictEqual(back(list).filter(c => c.state !== 'taken'), [{ ...waits, by: 1 }, { ...theirs, by: 2 }, { ...asks, t: 'WhichOne', by: 1 }]); assert.deepStrictEqual(changesIn(E, at, list).find(c => c.t).links.length, 3, 'the task that asks goes with it'); }
assert.strictEqual(Changes.fieldId(E, 'ReservationStatus'), 50); assert.strictEqual(Changes.fieldId(E, '@77'), 77); assert.strictEqual(Changes.fieldId(E, 'Nothing'), 0);

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, sql = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'), SITE = 12274;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f)); await q(`SELECT setval('mench.interactions_id_seq', 9000000)`); require('../born').told(null);
    const entity = async h => N((await q('SELECT mench.append($1, $1, $2, p_value => $3) AS id', [SITE, ID.ENTITY, '@' + h + '\n\n' + h]))[0].id), $ = {}; for (const h of ['Ann', 'Ben', 'Guesty', 'Loft', 'Title', 'MinNights', 'Listings', ...Changes.LISTS, 'ChangeWaits', 'ChangeWasSent', 'ChangeNotTaken', 'ChangeAsksWhichStands', 'ChangeTaken', 'ChangeAdds', 'ChangeTakesOff']) $[h] = await entity(h);
    if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.LISTED_INTENT])).length) await q('SELECT mench.append($1, $1, $2, p_value => $3, p_id => $4)', [SITE, ID.ENTITY, '@ListIntent\n\nList Intent', ID.LISTED_INTENT]); if (!(await q('SELECT 1 FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2', [ID.VIEWS, ID.LISTED_INTENT])).length) await q('SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4)', [SITE, ID.INCLUDE, ID.VIEWS, ID.LISTED_INTENT]);
    named.use(new Map(Object.entries($).map(([h, id]) => [h.toLowerCase(), { id, handle: h, name: h }])));
    const M = { field: new Map([['Title', $.Title], ['MinNights', $.MinNights]]), kind: new Map([['Listings', $.Listings]]), choice: new Map() }, lists = Object.fromEntries(Changes.LISTS.map(h => [h.toLowerCase(), $[h]])), changes = Changes({ engine: { ids: async () => M } }), own = { id: SITE };
    const put = (by, list, how) => changes.put(q, own, by, lists, list, how), open = how => changes.open(q, lists, how), short = async how => (await open(how)).map(c => [c.state + (c.s ? ', sent' : ''), c.set, c.from, c.e || '']);
    const first = { c: $.Guesty, obj: $.Loft, state: 'waiting', set: { Title: 'New', MinNights: '3' }, from: { Title: 'Old', MinNights: '2' } };
    assert.strictEqual(await put($.Ann, [{ now: first }]), 4); assert.deepStrictEqual(await short({ conn: $.Guesty }), [['waiting', first.set, first.from, '']]); assert.deepStrictEqual(await short({ conn: $.Ben }), []); assert.deepStrictEqual((await open({ obj: $.Loft, by: $.Ann })).length, 1); assert.deepStrictEqual(await open({ by: $.Ben }), []);
    const [a] = await open(); await put($.Ann, [{ now: { ...a, s: true }, was: [a] }], { still: true }); const [b] = await open({ states: ['waiting'] }); assert.strictEqual(b.s, true, 'sent and not read back still waits');
    // changed anew by its member while it was under way: the newer one stands, and the one it took in says nothing any more
    await put($.Ann, [{ now: { ...first, set: { Title: 'Newer' }, from: { Title: 'Old' } }, was: [b] }]); assert.strictEqual(await put($.Ann, [{ now: { ...b, state: 'taken', s: false }, was: [b] }], { still: true }), 0); assert.deepStrictEqual(await short(), [['waiting', { Title: 'Newer' }, { Title: 'Old' }, '']]);
    const [c] = await open(); await put($.Ann, [{ now: { ...c, state: 'refused', e: 'Too long' }, was: [c] }], { still: true }); assert.deepStrictEqual(await short({ states: ['refused'] }), [['refused', { Title: 'Newer' }, { Title: 'Old' }, 'Too long']]);
    // the task that asks which stands goes with the change, and is found by it
    const task = N((await q('SELECT mench.append($1, $2, $3, p_value => $4) AS id', [SITE, $.Ann, ID.INTENT, '#WhichOne\nWhich one stands?']))[0].id), [d] = await open(); await put($.Ann, [{ now: { ...d, state: 'asks', e: '', both: { Title: 'Theirs' }, t: 'WhichOne' }, was: [d] }], { still: true });
    const [e] = await open({ by: $.Ann, states: ['asks'] }); assert.deepStrictEqual([e.t, e.both, e.links.length], ['WhichOne', { Title: 'Theirs' }, 4]); assert.deepStrictEqual((await mench.links(q, { entity_type: ID.LISTED_INTENT, entity_out: $.PMSChanges }, 'entity_in, intent_in, num')).map(r => Object.values(r).map(N)), [[$.Loft, task, $.Guesty]]);
    await put($.Ann, [{ now: { ...e, state: 'taken', t: '', both: undefined }, was: [e] }], { still: true }); assert.deepStrictEqual(await open(), []); assert.strictEqual((await mench.links(q, { entity_type: ID.LISTED_INTENT, entity_out: $.PMSChanges }, 'id')).length, 0);
    // what was changed of it so far, the newest first, each with who and what it was before
    await put($.Ben, [{ now: { c: $.Guesty, obj: $.Loft, state: 'taken', set: { MinNights: '5' }, from: { MinNights: '3' }, words: ['Asked by the owner'] } }]);
    assert.deepStrictEqual((await changes.before(q, lists, $.Loft)).map(x => [x.by.handle, x.lines]), [['Ben', [{ field: $.MinNights, mark: '', from: '3', words: '5' }, { field: 0, mark: '', from: '', words: 'Asked by the owner' }]], ['Ann', [{ field: $.Title, mark: '', from: 'Old', words: 'Newer' }]]]); assert.strictEqual((await changes.before(q, lists, $.Loft, 1)).length, 1);
    // ...of several things at once, through one connection alone, and with what an app did not take, where that is asked for: what it holds instead, and what it said
    await put($.Ann, [{ now: { c: $.Ben, obj: $.Title, state: 'taken', set: { Title: 'Low' }, from: { Title: 'High' } } }, { now: { c: $.Ben, obj: $.Title, state: 'refused', set: { MinNights: '9' }, from: { MinNights: '2' }, both: { MinNights: '4' }, e: 'Too long a stay' } }]);
    const told = async (objs, how) => (await changes.before(q, lists, objs, 8, how)).map(x => [x.obj, x.by.handle, x.lines]), low = { field: $.Title, mark: '', from: 'High', words: 'Low' }, not = { field: $.MinNights, mark: '', from: '2', words: '9', how: 'refused', holds: '4', said: 'Too long a stay' };
    assert.deepStrictEqual(await told([$.Loft, $.Title], { conns: [$.Ben] }), [[$.Title, 'Ann', [low]]]); assert.deepStrictEqual(await told([$.Title], { conns: [$.Ben], how: ['taken', 'refused'] }), [[$.Title, 'Ann', [low, not]]]); assert.deepStrictEqual((await told([$.Loft, $.Title])).map(x => x[0]), [$.Title, $.Loft, $.Loft]); assert.deepStrictEqual(await told([]), []);
    assert.deepStrictEqual((await q('SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0')).map(r => r.cache), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => console.log('what was changed of something a connection keeps: all passed'), e => { console.error(e); process.exitCode = 1; });
