// Connectors: the look at what changed and the proof of the day (3900164.instep.js), and a field changed on both sides (3900164.both.js). An app, Mench and the clock are
// stood in for. Run: node apps/3900164.instep.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const { fits, writes } = require('../tools/standin');
const { PmsError } = require('./43017'), instepOf = require('./3900164.instep'), doingOf = require('./3900164.doing'), sides = require('./3900164.both'), Changes = require('./3900164.changes');
const { INCLUDE, REMOVAL, NEXT, CHOOSE, LISTED_INTENT: LISTED } = require('../ids'), mench = require('../interactions');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n' + (e && e.stack)); process.exitCode = 1; } };
const MINUTE = 60000, T0 = Date.parse('2026-12-27T18:00:00Z'), PROOFS = 70, KIND = { Reservations: 301, Listings: 302, PMSTasks: 303 }, at = { pmsproofs: PROOFS, recordsread: 71, recordsnew: 72, recordsputright: 73, recordsnotwritten: 74, recordsgone: 75, recordsleftout: 76 }, BOTH = Object.keys(KIND);

// a connection to an app that says what changed as `says` gives it, and a Mench of links and interactions
function stand({ says = {}, wrote = T0 - 5 * MINUTE, faster = 1 } = {}) {
  const w = { t: T0, asked: [], read: [], soon: [], line: new Set(), said: [], links: [], ids: 1000 };
  const q = async (sql, args) => {
    const made = writes(sql, args, c => { const id = ++w.ids; if (c.replaces) w.links = w.links.filter(l => l.id !== c.replaces); if (c.type !== REMOVAL) w.links.push({ ...c, id, creator: c.by, at: new Date(w.t) }); return id; }); if (made) return made;
    if (/FROM mench\.interactions/.test(sql) && !/FROM mench\.active_links/.test(sql)) return [{ time: new Date(wrote) }];
    return w.links.filter(fits(sql, args)).map(l => ({ ...l }));
  };
  const looks = Object.fromEntries(Object.keys(says).map(b => [b, async (app, since) => { w.asked.push(b + ' ' + since.slice(11, 16)); const x = says[b]; if (x instanceof Error) throw x; return typeof x === 'function' ? x(since) : x; }]));
  const adapter = { looks }, conn = { id: 7, site: 2738, pms: { handle: 'Guesty', name: 'Guesty', adapter } }, reads = Object.keys(KIND).map(born => ({ born }));
  const doing = doingOf({ q, write: f => f(q), kinds: async () => new Map(Object.entries(KIND)), now: () => w.t });
  const s = instepOf({ q, doing, kinds: async () => reads, client: async () => ({}), ours: () => false, faster,
    read: (id, born, of, hint, event, more) => w.read.push([born, of, more.raw ? 'whole' : ''].filter(Boolean).join(' ')), soon: (id, item, wait) => w.soon.push(item.born + ' ' + item.id + ' in ' + wait / 1000 + ' s'), waits: (id, born, of) => w.line.has(born + of), log: l => w.said.push(l), now: () => w.t });
  return Object.assign(w, { s, doing, conn, adapter, reads, look: () => s.look(at, conn, { id: 1 }, reads) });
}
const min = m => new Date(T0 + m * MINUTE).toISOString();

(async () => {
  await test('a look asks from the last thing the connection wrote, ten minutes further back, and reads each change on its own', async () => {
    const w = stand({ says: { Reservations: [{ id: 'r1', at: min(-3), also: [{ born: 'PMSBlocks', id: 'l1', wait: 60000 }] }], Listings: [] } });
    assert.strictEqual(await w.look(), 0, 'what the first look after a start reads again is not counted: the server before had read it');
    assert.deepStrictEqual([w.asked, w.read, w.soon], [['Reservations 17:45', 'Listings 17:45'], ['Reservations r1'], []]);
    assert.ok(/asked what changed every 60 seconds: Reservations, Listings/.test(w.said.join('\n')));
    assert.strictEqual(await w.look(), 0); assert.strictEqual(w.asked.length, 2, 'once a minute, however often the connections are looked at');
  });
  await test('what no call told of is counted, what a call told of is not, and what was read since it changed is not read again', async () => {
    let list = []; const w = stand({ says: { Reservations: () => list } }); await w.look(); w.t += MINUTE; w.asked.length = 0;
    list = [{ id: 'told', at: min(0.5) }, { id: 'read', at: min(0.5) }, { id: 'waits', at: min(0.6) }, { id: 'new', at: min(0.7), also: [{ born: 'PMSBlocks', id: 'l1', beside: true, wait: 60000 }] }];
    w.t = T0 + 0.5 * MINUTE + 1000; w.s.touch(7, 'Reservations', 'told'); w.t += 5000; w.s.touch(7, 'Reservations', 'read'); w.line.add('Reservationswaits'); w.t = T0 + MINUTE;
    assert.strictEqual(await w.look(), 1); assert.deepStrictEqual(w.read, ['Reservations told', 'Reservations waits', 'Reservations new'], 'one read within two seconds of its change is read once more');
    assert.deepStrictEqual(w.soon, ['PMSBlocks l1 in 60 s'], 'and the calendar a booking changes');
    assert.ok(/found what no call had told of: 1 Reservations/.test(w.said.pop()));
    w.t += MINUTE; list = []; await w.look(); assert.strictEqual(w.asked.pop(), 'Reservations 17:50', 'the next look goes on from the last change');
  });
  await test('a kind whose times the app does not give goes on being read on its clock, and so does one that could not be asked for a while', async () => {
    const refused = new PmsError('no', { kind: 'error', status: 400 }), w = stand({ says: { Reservations: null, Listings: refused } }); await w.look();
    assert.ok(/gives no times for the Reservations/.test(w.said.join('\n')) && /does not say what changed \(400\) of the Listings/.test(w.said.join('\n')));
    assert.deepStrictEqual(['Reservations', 'Listings'].map(b => w.s.looksAt(7, w.adapter, b)), [false, false]); w.t += MINUTE; await w.look(); assert.strictEqual(w.asked.length, 2, 'and it is not asked again');
    let down = null; const v = stand({ says: { Reservations: () => { if (down) throw down; return []; } } }); await v.look(); assert.strictEqual(v.s.looksAt(7, v.adapter, 'Reservations'), true); assert.strictEqual(v.s.looksAt(7, v.adapter, 'PMSTasks'), false);
    down = new PmsError('Guesty does not answer', { kind: 'network' }); for (let i = 0; i < 14; i++) { v.t += MINUTE; await v.look(); } assert.strictEqual(v.s.looksAt(7, v.adapter, 'Reservations'), true, 'a quarter of an hour is not over');
    assert.strictEqual(v.said.filter(l => /could not be asked for/.test(l)).length, 1, 'the same trouble is said once'); v.t += 2 * MINUTE; await v.look(); assert.strictEqual(v.s.looksAt(7, v.adapter, 'Reservations'), false);
    assert.strictEqual((await v.s.says(at, v.conn, BOTH)).look.why, 'Guesty does not answer'); down = null; v.t += MINUTE; await v.look(); assert.deepStrictEqual([v.s.looksAt(7, v.adapter, 'Reservations'), (await v.s.says(at, v.conn, BOTH)).look.why], [true, undefined]);
    down = new PmsError('Guesty answered 500', { kind: 'error', status: 500 }); v.t += MINUTE; await v.look(); assert.strictEqual(v.s.looksAt(7, v.adapter, 'Reservations'), true, 'a fault of the app for a moment changes nothing'); assert.strictEqual((await v.s.says(at, v.conn, BOTH)).look.why, undefined);
    down = new Error('a fault of ours'); v.t += MINUTE; await assert.rejects(v.look(), /a fault of ours/);
  });
  await test('until the first look since a start has come back, the clock leaves alone what is looked for', async () => {
    const w = stand({ says: { Reservations: () => [], Listings: null } }), kinds = ['Reservations', 'Listings', 'PMSTasks'], waits = () => kinds.map(b => w.s.awaits(7, w.adapter, b)); assert.deepStrictEqual(waits(), [true, true, false], 'tasks are not looked for');
    await w.look(); assert.deepStrictEqual(waits(), [false, false, false]); assert.deepStrictEqual(kinds.map(b => w.s.looksAt(7, w.adapter, b)), [true, false, false], 'and one whose times are not given is read on the clock');
    const v = stand({ says: { Reservations: () => { throw new PmsError('Guesty does not answer', { kind: 'network' }); } } }); await v.look(); assert.strictEqual(v.s.awaits(7, v.adapter, 'Reservations'), true); v.t += 16 * MINUTE; assert.strictEqual(v.s.awaits(7, v.adapter, 'Reservations'), false, 'a quarter of an hour, and no longer');
  });
  await test('looks that do not list what the calls tell of are not relied on', async () => {
    let list = []; const w = stand({ says: { Reservations: () => list } }); await w.look(); for (const id of ['a', 'b', 'c']) w.s.told(7, 'Reservations', id); w.t += MINUTE; await w.look(); w.t += MINUTE; await w.look(); assert.strictEqual(w.s.looksAt(7, w.adapter, 'Reservations'), true, 'they have three looks');
    w.t += 2 * MINUTE; await w.look(); assert.strictEqual(w.s.looksAt(7, w.adapter, 'Reservations'), false); assert.ok(/does not list what its calls tell of, of the Reservations of connection 7: they go on being read whole/.test(w.said.join('\n')), w.said.join('\n'));
    const v = stand({ says: { Reservations: () => list } }); await v.look(); for (const id of ['a', 'b', 'c', 'd', 'e']) v.s.told(7, 'Reservations', id); list = [{ id: 'c', at: min(0.5) }]; for (let i = 0; i < 6; i++) { v.t += MINUTE; await v.look(); } assert.strictEqual(v.s.looksAt(7, v.adapter, 'Reservations'), true, 'one that was listed is enough: some calls are about what a list does not date');
  });
  await test('forty at a time: the rest is found by the next look', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ id: 'r' + i, at: min(i / 100) })), w = stand({ says: { Reservations: () => many } }); await w.look(); assert.strictEqual(w.read.length, 40);
    for (let i = 0; i < 40; i++) w.s.touch(7, 'Reservations', 'r' + i); w.t += MINUTE; for (let i = 0; i < 40; i++) w.s.touch(7, 'Reservations', 'r' + i); await w.look(); assert.deepStrictEqual([w.read.length, w.read[40], w.read[59]], [60, 'Reservations r40', 'Reservations r59']);
  });
  await test('once a day each kind is due its proof, the one longest without first, and what it came to is kept on the connection', async () => {
    const w = stand({ says: { Reservations: [], Listings: [] } }); await w.look(); assert.strictEqual(await w.s.due(at, w.conn, w.reads), null, 'not before the server has run for a while');
    w.t += 21 * MINUTE; assert.strictEqual(await w.s.due(at, w.conn, w.reads), null, 'nor for a kind the last looks did not go through for'); await w.look(); const first = await w.s.due(at, w.conn, w.reads); assert.strictEqual(first.born, 'Reservations');
    w.s.trying(w.conn, 'Reservations'); assert.strictEqual((await w.s.due(at, w.conn, w.reads)).born, 'Listings', 'one cut short is not begun again at once');
    const said = num => w.links.filter(l => l.num === num).map(l => [l.entity_in, l.value]).sort((a, b) => a[0] - b[0]), row = (born, read, more = {}) => ({ born, read, made: 0, changed: 0, matched: 0, failed: 0, gone: 0, left: 0, ...more });
    await w.s.proved(at, w.conn, row('Reservations', 1200, { past: 200, made: 1, changed: 3 }), w.t); assert.deepStrictEqual(said(301), [[PROOFS, new Date(w.t).toISOString()], [71, '1000'], [72, '1'], [73, '3']]); assert.ok(w.links.every(l => l.entity_out === 7 && l.creator === 7 && l.type === INCLUDE));
    await w.s.proved(at, w.conn, row('Listings', 160), w.t); const says = await w.s.says(at, w.conn, BOTH); assert.deepStrictEqual(says.proof, { at: new Date(w.t).toISOString(), read: 1160, put: 4, new: 1 }); assert.ok(/160 Listings .* and none differed/.test(w.said.pop())); assert.strictEqual((await w.s.says(at, w.conn, ['Listings'])).proof.read, 160, 'of what it reads today');
    assert.strictEqual(await w.s.due(at, w.conn, w.reads), null); w.t += 24 * 60 * MINUTE + MINUTE; await w.look(); assert.strictEqual((await w.s.due(at, w.conn, w.reads)).born, 'Reservations');
    const n = w.ids; await w.s.proved(at, w.conn, row('Reservations', 1000), w.t); assert.deepStrictEqual(said(301), [[PROOFS, new Date(w.t).toISOString()], [71, '1000']], 'the new proof takes the place of the last'); assert.strictEqual(w.ids - n, 3, 'and what it says as before is not written again');
    assert.strictEqual(w.s.readSince(7, 'Reservations', 'any', w.t - 5000), true, 'and whatever changed before it began was in it');
    w.said.length = 0; await w.s.proved(at, w.conn, row('PMSTasks', 5), w.t); assert.deepStrictEqual([w.said, said(303).map(x => x[1]).pop()], [[], '5'], 'a kind that is read on its clock is kept as well');
  });

  await test('what is read on the clock does not wait for a proof, nor a proof for it, and there are never more than two at once', () => {
    const run = (how, state = 'running', what = 'import') => ({ how, state, what }), room = instepOf.room;
    assert.deepStrictEqual([room([], 'sync'), room([run('proof')], 'sync'), room([run('sync')], 'proof'), room([run('')], 'sync')], [true, true, true, true]);
    assert.deepStrictEqual([room([run('sync')], 'sync'), room([run('proof')], 'proof'), room([run('proof'), run('sync')], 'sync'), room([run(''), run('update')], 'proof')], [false, false, false, false]);
    assert.deepStrictEqual([room([run('sync', 'done'), run('proof', 'failed')], 'sync'), room([run('', 'running', 'preview'), run('proof')], 'sync')], [true, true], 'one that ended, and a preview, take no room');
  });
  await test('whoever waits for a first reading goes first, and then what brings the least, so that a long one keeps nobody waiting', () => {
    const come = [{ conn: 'homes', first: false, size: 4000 }, { conn: 'code', first: false, size: 5 }, { conn: 'new', first: true, size: 0 }, { conn: 'servers', first: false, size: 3 }];
    assert.deepStrictEqual([instepOf.inOrder(come).map(c => c.conn), come[0].conn], [['new', 'servers', 'code', 'homes'], 'homes']);
  });
  await test('what the app holds is compared with what stood here as the change was made', () => {
    const ch = { set: { Title: 'New', MinNights: '3', Summary: 'Same as there' }, from: { Title: 'Old', MinNights: '2', Summary: '' } };
    assert.deepStrictEqual(sides.elsewhere(ch, { Title: 'Old', MinNights: 2 }), {}, 'nobody changed it there'); assert.deepStrictEqual(sides.elsewhere(ch, { Title: 'Theirs', MinNights: 2, Summary: 'Same as there' }), { Title: 'Theirs' }); assert.deepStrictEqual(sides.elsewhere(ch, { MinNights: 2 }), { Title: '' }, 'emptied there');
    const both = { ...ch, both: { Title: 'Theirs' } }; assert.deepStrictEqual(sides.chosen(both, true), { set: ch.set, from: { ...ch.from, Title: 'Theirs' } }); assert.deepStrictEqual(sides.chosen(both, false), { set: { MinNights: '3', Summary: 'Same as there' }, from: { MinNights: '2', Summary: '' } });
    assert.strictEqual(sides.plain('Ask @Bo about\n#Keys, _@Ann'), 'Ask Bo about Keys, Ann', 'a name in a value is not made a reference of the task');
    assert.deepStrictEqual([sides.unmoved(ch, { Title: 'New', MinNights: 2 }), sides.unmoved(ch, { Title: 'New', MinNights: 3, Summary: 'Same as there' })], [['MinNights', 'Summary'], []], 'said yes to and passed over');
    assert.deepStrictEqual(sides.unmoved({ set: { Fee: '90.00', Notes: 'Two  words' }, from: { Fee: '90', Notes: 'Two words' } }, { Fee: 90, Notes: 'Two words' }), [], 'the same number, and a blank more'); assert.deepStrictEqual(sides.part({ ...ch, c: 7 }, ['Summary']), { c: 7, set: { Summary: 'Same as there' }, from: { Summary: '' } });
  });
  await test('whoever changed it is asked in a task of theirs, and their choice is followed', async () => {
    const E = { field: new Map([['Nickname', 40], ['Title', 41], ['MinNights', 42]]), kind: new Map(), choice: new Map() }, lists = { pmschanges: 80, pmschangedfrom: 81, pmsholdsinstead: 82, pmssaidofachange: 83 }, engine = { ids: async () => E, valuesOf: async () => new Map([[40, 'Kits Loft']]) };
    const made = [], sent = [], links = [], add = c => { links.push({ entity_in: null, entity_out: null, intent_in: null, intent_out: null, num: null, value: null, creator: 1, ...c, id: links.length + 1 }); return links.length; };
    const start = () => { links.length = 0; for (const c of Changes.linksOf(E, lists, { c: 7, obj: 9, state: 'asks', set: { Title: 'New', MinNights: '3' }, from: { Title: 'Old', MinNights: '2' }, both: { Title: 'Theirs' } })) add(c); add({ type: LISTED, entity_out: 80, entity_in: 9, intent_in: 500, num: 7, task: 'WhichOne' }); };
    let pick = 502; const q = async (sql, args) => { const did = writes(sql, args, c => { if (!c.replaces) return add({ ...c, creator: c.by }); links.find(l => l.id === Number(c.replaces)).gone = true; return 0; }); if (did) return did;
      if (/FROM mench\.active_intents/.test(sql) && !/JOIN/.test(sql)) return [{ id: 500 }]; if (/intent_out/.test(sql) && args.map(String).includes(String(NEXT)) || new RegExp('type = ' + NEXT).test(sql)) return [{ id: 501 }, { id: 502 }]; if (new RegExp('type = ' + CHOOSE).test(sql) || args.map(String).includes(String(CHOOSE))) return [{ intent_out: pick }];
      const got = links.filter(l => !l.gone).filter(fits(sql, args)); return /DISTINCT l\.entity_out AS obj/.test(sql) ? [...new Set(got.map(l => l.entity_out))].map(obj => ({ obj })) : got; };
    const both = sides({ q, write: f => f(q), changes: Changes({ engine }), engine, entitiesSaid: async () => new Map([[1, { handle: 'Ann' }], [9, { name: 'x' }]]),
      task: async (site, me, body, form) => { made.push({ by: me.handle, ...body, ...form }); return { hashtag: 'WhichOne' }; }, send: id => sent.push(id), moved: () => {}, log: () => {} });
    require('../zones').stub({ site: 'America/Vancouver' });
    const conn = { id: 7, site: 2738, company: 5, pms: { name: 'Guesty' } }, ch = { by: 1, obj: 9, set: { Title: 'New' } };
    assert.strictEqual(await both.ask(conn, ch, { Title: 'Theirs' }, k => k), 'WhichOne'); const [t] = made; assert.deepStrictEqual([t.by, t.private, t.mine, t.options, t.due], ['Ann', true, true, ['Mine: New', 'Guesty: Theirs'], require('../zones').dayIn('America/Vancouver', Date.now())]); require('../zones').stub();
    assert.ok(/^Which one stands for Title of Kits Loft\?/.test(t.text) && /Nothing was sent/.test(t.text) && /Title: yours is New, Guesty holds Theirs\./.test(t.text), t.text);
    const decide = (tag, me = { id: 1 }) => both.decide(lists, async () => conn, { id: 2738 }, me, tag), stand = async () => (await Changes({ engine }).open(q, lists)).map(c => [c.state, c.set, c.from, c.t || '']); start();
    assert.strictEqual(await decide('#SomethingElse'), null, 'any other choice is none of its business'); assert.strictEqual(await decide('#WhichOne', { id: 1, viaKey: true }), null, 'nor is one made through a key'); assert.strictEqual(await decide('#WhichOne', { id: 2 }), null, 'nor what somebody else chose');
    assert.deepStrictEqual(await stand(), [['asks', { Title: 'New', MinNights: '3' }, { Title: 'Old', MinNights: '2' }, 'WhichOne']]);
    assert.deepStrictEqual(await decide('#WhichOne'), { mine: false, pms: 'Guesty' }); assert.deepStrictEqual(await stand(), [['waiting', { MinNights: '3' }, { MinNights: '2' }, '']], "the app's stands, and what else was changed still goes out");
    start(); pick = 501; assert.deepStrictEqual(await decide('whichone'), { mine: true, pms: 'Guesty' }); assert.deepStrictEqual([await stand(), sent], [[['waiting', { Title: 'New', MinNights: '3' }, { Title: 'Theirs', MinNights: '2' }, '']], [7, 7]]);
  });
  console.log(passed + ' tests of the look, the proof and both sides passed');
})();
