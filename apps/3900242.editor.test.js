// Tests for apps/3900242.editor.js, the tab Editor of Listings, and the way its changes go: what one comes to beside the ones that wait (merged, apps/3900164.js), what Guesty is sent (apps/43017.js), and
// what the page works out by itself (apps/3900242.page.editor.js). Run: node apps/3900242.editor.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { merged, marksIn } = require('./3900164'), guesty = require('./43017'), menus = require('./3900242.menus');
let passed = 0; const test = async (what, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what + '\n  ' + (e.stack || e)); process.exitCode = 1; } };

(async () => {
  const can = new Map([[1, { key: 'Title', is: 'words', must: true }], [2, { key: 'Summary', is: 'words' }], [3, { key: 'CleaningFee', is: 'number', must: true }], [4, { key: 'CheckInTime', is: 'time', must: true }]]), was = new Map([[1, 'Loft'], [2, 'Bright'], [3, '90']]);
  const to = (list, olds = [], held = was) => { const r = merged(can, held, olds, list.map(([field, v]) => ({ field, name: 'It', to: v }))); return [r.set, r.from]; };
  await test('a change says what each field is to be and what it was; one that is so already, and one nobody may change, is none', () => {
    assert.deepStrictEqual(to([[1, ' Sky loft '], [3, '120'], [9, 'x']]), [{ Title: 'Sky loft', CleaningFee: '120' }, { Title: 'Loft', CleaningFee: '90' }]);
    assert.deepStrictEqual(to([[1, 'Loft'], [2, '']]), [{ Summary: '' }, { Summary: 'Bright' }], 'an emptied summary is a change, the same title is none');
  });
  await test('what does not fit its field is said, for each, and only the rest is a change', () => {
    const r = merged(can, was, [], [{ field: 1, name: 'Title', to: '' }, { field: 3, name: 'Cleaning Fee', to: 'ninety' }, { field: 4, name: 'Check-in', to: '3 pm' }, { field: 2, name: 'Summary', to: 'x'.repeat(16001) }]);
    assert.deepStrictEqual([r.set, r.nos.map(n => n.field)], [{}, [1, 3, 4, 2]]); assert.ok(r.nos.every(n => n.no));
  });
  await test('what an operator counts in a field of their own may be any number, and an amount of the listing is one', () => {
    const own = new Map([[1, { key: '@1', is: 'number' }], [3, can.get(3)]]), of = to => merged(own, new Map(), [], [{ field: 1, to }, { field: 3, to }]).nos.map(n => n.field); assert.deepStrictEqual([of('60412345678'), of('-3'), of('12.5'), of('a lot')], [[3], [3], [], [1, 3]]);
  });
  await test('one that still waits is taken in: what it set stands unless this one says otherwise, and what was there before it is kept', () => {
    const wait = { state: 'waiting', set: { Title: 'Second', CleaningFee: '100' }, from: { Title: 'Loft', CleaningFee: '90' } };
    assert.deepStrictEqual(to([[1, 'Third']], [wait]), [{ Title: 'Third', CleaningFee: '100' }, { Title: 'Loft', CleaningFee: '90' }]);
    assert.deepStrictEqual(to([[1, 'Loft']], [wait]), [{ CleaningFee: '100' }, { CleaningFee: '90' }], 'changed back: only the other is left to send');
  });
  await test('one that asks which of two values stands goes on asking, until each of them is said', () => {
    const asks = { state: 'asks', t: 'WhichOne', set: { Title: 'Mine', CleaningFee: '100' }, from: { Title: 'Old', CleaningFee: '90' }, both: { Title: 'Loft' } };
    const other = merged(can, was, [asks], [{ field: 2, to: 'New' }]); assert.deepStrictEqual([other.set, other.takes], [{ Summary: 'New' }, []]);
    const said = merged(can, was, [asks], [{ field: 1, to: 'Mine after all' }]); assert.deepStrictEqual([said.set, said.takes.map(o => o.t)], [{ Title: 'Mine after all', CleaningFee: '100' }, ['WhichOne']]);
  });
  await test('a list says what comes to it and what goes, only where that is not so already, and a later word stands over an earlier one', () => {
    const list = new Map([[50, { key: 'Amenities', is: 'marks' }]]), on = new Map([[50, new Set([1, 2])]]), of = (v, olds = []) => merged(list, on, olds, [{ field: 50, to: v }]).set;
    assert.deepStrictEqual([of('+@1 +@3 -@2 -@4'), of('+@1')], [{ Amenities: '+@3 -@2' }, {}]);
    assert.deepStrictEqual(of('+@2 +@5', [{ state: 'waiting', set: { Amenities: '+@3 -@2' } }]), { Amenities: '+@3 +@5' });
    assert.deepStrictEqual([...marksIn('+@3 -@3 +@4')], [[3, false], [4, true]]);
  });

  // Guesty, as far as these are concerned
  const world = () => {
    const sent = [], L = { s1: { _id: 's1', tags: ['House', 'Old'], amenities: ['TV', 'Pool', 'Odd one'] }, s2: { _id: 's2', tags: [], amenities: [] } }, ok = body => ({ status: 200, headers: { get: () => null }, text: async () => JSON.stringify(body) });
    const g = guesty({ sleep: async () => {}, fetch: async (url, o = {}) => { const u = new URL(url), p = u.pathname.replace('/v1', ''), how = o.method || 'GET'; if (how !== 'GET') sent.push([how, p, o.body ? JSON.parse(o.body) : undefined]); else sent.push(p + (u.searchParams.get('ids') ? ' ' + u.searchParams.get('ids') : ''));
      return ok(p === '/properties-api/amenities/supported' ? [{ name: 'TV' }, { name: 'Pool' }, { name: 'Wireless Internet' }] : /^\/accounts\/a\/custom-fields$/.test(p) ? [{ fieldId: 'n', type: 'number' }, { fieldId: 'b', type: 'boolean' }, { fieldId: 't', type: 'text' }] : p === '/listings' ? { results: u.searchParams.get('ids').split(',').map(id => L[id]).filter(Boolean).concat({ _id: 'nobodyAsked' }) }
        : p.startsWith('/properties-api/custom-fields/') ? [{ fieldId: 'n', value: 5 }] : L[p.split('/')[2]] || {}); } });
    return { g, sent, c: g.open({ lane: 'x', token: 't' }), ctx: { account: { id: 'a' }, custom: true } };
  };
  await test('a custom field is sent as it holds things, a number, yes or no, or words, and one that is emptied is taken off', async () => {
    const { g, sent, c, ctx } = world(); await g.writes.ListingCustomFields.send(c, 's1', { n: '95', b: 'Yes', t: 'Floor 3', gone: '' }, ctx);
    assert.deepStrictEqual(sent.filter(Array.isArray), [['PUT', '/properties-api/custom-fields/s1', { customFields: [{ fieldId: 'n', value: 95 }, { fieldId: 'b', value: true }, { fieldId: 't', value: 'Floor 3' }] }], ['DELETE', '/properties-api/custom-fields/s1/gone', undefined]]);
  });
  await test('tags and amenities are put in and taken out of what Guesty holds: what somebody added there stays, a name of before is still found, and nothing is sent where nothing changes', async () => {
    const { g, sent, c, ctx } = world(), did = () => sent.splice(0).filter(Array.isArray);
    await g.writes.ListingTags.send(c, 's1', { add: [['New']], drop: [['Aged', 'old']] }, ctx); assert.deepStrictEqual(did(), [['PUT', '/listings/s1', { tags: ['House', 'New'] }]]);
    await g.writes.Amenities.send(c, 's1', { add: [['Wifi', 'Wireless Internet']], drop: [['Pool']] }, ctx); assert.deepStrictEqual(did(), [['PUT', '/properties-api/amenities/s1', { amenities: ['TV', 'Odd one', 'Wireless Internet'] }]]);
    await g.writes.Amenities.send(c, 's1', { add: [['tv']], drop: [['Sauna']] }, ctx); assert.deepStrictEqual(did(), []);
    await assert.rejects(g.writes.Amenities.send(c, 's1', { add: [['Moat']], drop: [] }, ctx), e => e.status === 400, 'one Guesty has no word for is refused, not made up');
    for (const born of ['ListingCustomFields', 'ListingTags', 'Amenities']) assert.strictEqual(g.writes[born].on, 'Listings');
  });
  await test('several listings are read in one answer, each checked to be one that was asked for', async () => {
    const { g, sent, c, ctx } = world(), got = await g.writes.Listings.reads(c, { ...ctx, custom: false }, ['s1', 's2', 's9']);
    assert.deepStrictEqual([[...got.keys()], sent], [['s1', 's2'], ['/listings s1,s2,s9']], 's9 is left to be asked for by itself');
    assert.deepStrictEqual([...(await g.writes.Listings.reads(c, ctx, ['s1'])).values()][0].customFieldValues, [{ fieldId: 'n', value: 5 }]);
  });

  // the tab itself, over a portfolio, a connection and an import that stand in for theirs
  const room = () => {
    const did = [], names = { 1: 'Title', 2: 'Summary', 3: 'Cleaning Fee', 4: 'Check-in', 50: 'Amenities', 51: 'Tags', 71: 'TV', 72: 'Pool', 81: 'Downtown' }, conn = (id, own, perm = 'write') => ({ id, handle: 'C' + id, name: 'C' + id, pms: 'Guesty', own, running: false, perm: { Listings: perm, Amenities: 'read', ListingTags: 'read' }, can: new Map(own && perm === 'write' ? [['Listings', can]] : []), fields: [...can.values()] });
    const portfolio = { edited: async () => ({ any: true, listings: [{ id: 101, h: 'Loft', t: 'Loft', up: 0, keepers: [9, 7] }, { id: 102, h: 'House', t: 'House', up: 0, multi: true, keepers: [7], off: true }, { id: 103, h: 'Room', t: 'Room', up: 102, keepers: [7], inactive: true }, { id: 104, h: 'Theirs', t: 'Theirs', up: 0, keepers: [8] }, { id: 105, h: 'Priced', t: 'Priced', up: 0, keepers: [9] }] }) };
    const pms = { engine: { ids: async () => ({ field: new Map([...can].map(([id, f]) => [f.key, id])), choice: new Map([['Amenities', 50], ['ListingTags', 51]]), kind: new Map([['Amenities', 50], ['ListingTags', 51]]) }), valuesHeld: async (c, of) => new Map(of.map(id => [id, new Map([[1, 'T' + id], [3, '90']])])),
      optionsHeld: async (c, choice) => choice === 'Amenities' ? { all: [{ id: 71 }, { id: 72 }], on: new Map([[101, new Set([71])]]) } : { all: [{ id: 81 }], on: new Map([[101, new Set([81])], [103, new Set([81])]]) }, fieldsHeld: async () => [] }, editing: async () => [conn(7, true), conn(8, false)], waitsOf: async c => c === 7 ? [{ obj: 101, part: '', set: { CleaningFee: '100' }, state: 'waiting' }] : [], letGo: async (s, me, c, of) => of.length,
      recordAll: async (me, things, part, dry) => { if (!dry) did.push([part, [...things].map(([id, list]) => [id, list.map(i => [i.name, i.to])])]); return [...things].map(([id, list]) => ({ id, ...merged(part ? new Map([[50, { key: part, is: 'marks' }]]) : can, part ? new Map([[50, new Set([71])]]) : new Map([[1, 'T' + id], [3, '90']]), [], list) })); } };
    const Say = class extends Error {}, Refuse = class extends Error {}, q = async (sql, args) => { const ids = args.flat().map(Number); return Object.entries(names).filter(([id]) => ids.includes(Number(id))).map(([id, name]) => ({ id: Number(id), handle: name.replace(' ', ''), name, about: '' })); };
    return { did, Say, Refuse, tab: require('./3900242.editor')({ q, pub: { Say, Refuse }, pms, portfolio, born: { idOf: async () => 0 } }) };
  }, ME = { id: 5 };
  await test('the tab: the listings a connection to a PMS keeps, each through the member\'s own; and what they hold, of those that were asked for', async () => {
    const { tab } = room(), r = await tab.page(ME, { part: 'content', genie: 'on', active: 'active' });
    assert.deepStrictEqual(r.rows.map(l => [l.h, l.c, l.v]), [['Loft', 0, { 0: 'T101', 2: '90' }], ['House', 0, undefined], ['Room', 0, undefined], ['Theirs', 1, { 0: 'T104', 2: '90' }]], 'one that only a pricing tool keeps is none of them');
    assert.deepStrictEqual([r.cols.map(c => [c.k, c.p, c.is, c.ro]), r.connections.map(c => [c.h, c.can])], [[['Title', 'Listings', 'words', undefined], ['Summary', 'Listings', 'words', undefined], ['CleaningFee', 'Listings', 'number', undefined], ['CheckInTime', 'Listings', 'time', undefined]], [['C7', ['Listings']], ['C8', []]]]);
    assert.deepStrictEqual(r.rows[0].w, [{ k: 2, to: '100', state: 'waiting', error: undefined, task: undefined }]); assert.strictEqual(r.cols[0].most, 50);
    // the Checklist holds both lists, the amenities first, and of each listing the columns it has
    const list = await tab.page(ME, { part: 'checklist' }); assert.deepStrictEqual([list.cols.map(c => [c.k, c.p, c.is, c.n]), list.rows.map(l => l.v), list.kinds], [[['@71', 'Amenities', 'marks', 1], ['@72', 'Amenities', 'marks', 0], ['@81', 'ListingTags', 'marks', 2]], [[0, 2], [], [2], []], { Amenities: 'Amenities', ListingTags: 'Tags' }]);
    await assert.rejects(tab.page({ id: 5, viaKey: true }, {})); assert.strictEqual(await tab.count(ME), 1);
  });
  await test('nothing is sent until it is confirmed and all of it fits, and no listing of somebody else is changed', async () => {
    const { tab, did, Refuse } = room(), fee = to => ({ h: 'Loft', p: 'Listings', k: 'CleaningFee', to }), looked = await tab.act({}, ME, { changes: [fee('120'), { h: '@house', p: 'Listings', k: 'Title', to: 'T102' }] });
    assert.deepStrictEqual([looked.sent, looked.n, looked.says.map(s => [s.h, s.from, s.to, s.same])], [0, 1, [['Loft', '90', '120', undefined], ['@house', undefined, 'T102', true]]]); assert.deepStrictEqual(did, []);
    const bad = await tab.act({}, ME, { confirmed: true, changes: [fee('dear'), { h: 'House', p: 'Listings', k: 'Title', to: 'New' }] }); assert.deepStrictEqual([bad.sent, bad.bad, did], [0, 1, []]); assert.ok(bad.says[0].no);
    await assert.rejects(tab.act({}, ME, { confirmed: true, changes: [{ ...fee('1'), h: 'Theirs' }] }), Refuse); await assert.rejects(tab.act({}, ME, { confirmed: true, changes: [{ h: 'Room', p: 'Amenities', k: '@72', to: 1 }] })); assert.deepStrictEqual(did, []);
    const sent = await tab.act({}, ME, { confirmed: true, changes: [fee('120'), { h: 'Loft', p: 'Amenities', k: '@72', to: 1 }, { h: 'Loft', p: 'Amenities', k: '@71', to: 1 }] });
    assert.deepStrictEqual([sent.sent, did], [2, [['', [[101, [['Cleaning Fee', '120']]]]], ['Amenities', [[101, [['Amenities', ' +@72 +@71']]]]]]]);
  });

  // the page's side
  const src = fs.readFileSync(path.join(__dirname, '3900242.page.editor.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
  const { edGrid, edCsv, edMath, edParted, edFit, edTiles } = new Function(cut('  function edFit(', '  /* Cells changed in one go') + cut('  const edMath = ', '  function edColumn(') + cut('  const edCsv = ', '  const edClip = ') + cut('  function edParted(', '  function edSays(') + ' return { edGrid, edCsv, edMath, edParted, edFit, edTiles };')();
  await test('a table goes into a spreadsheet and comes back as it was, with its line breaks, tabs and quotation marks', () => {
    const table = [['a', 'say "hi"', 'two\nlines'], ['', 'tab\there', '5']]; assert.deepStrictEqual(edGrid(table.map(l => l.map(edCsv).join('\t')).join('\n')), table); assert.deepStrictEqual(edGrid('1\t2\r\n3\t4\r\n'), [['1', '2'], ['3', '4']]);
  });
  await test('a column of numbers is set, moved by an amount or by a part of each, and one that holds none stays as it is', () => {
    assert.deepStrictEqual([['90', '120'], ['90', '+10'], ['90', '-5'], ['90', '+10%'], ['5', '-20'], ['', '+10'], ['99.9', '−10%']].map(([v, by]) => edMath(v, by)), ['120', '100', '85', '99', '0', '', '89.91']);
  });
  await test('the window that reviews shows the words that go and come, and one that is all but new whole', () => {
    assert.deepStrictEqual(edParted('The pool is open from 7 to 22 every day of the year', 'The pool is open from 8 to 21 every day of the year'), [['', 'The pool is open from '], ['del', '7'], ['ins', '8'], ['', ' to '], ['del', '22'], ['ins', '21'], ['', ' every day of the year']]);
    assert.deepStrictEqual(edParted('one two three', 'one two three four'), [['', 'one two three'], ['ins', ' four']]); assert.deepStrictEqual(edParted('an old text of some length here', 'quite something else altogether now'), [['del', 'an old text of some length here'], ['ins', 'quite something else altogether now']]);
    const long = Array.from({ length: 1200 }, (_, i) => 'w' + i).join(' '); assert.strictEqual(edParted(long, long.replace('w600', 'x')).filter(p => p[0]).length, 2);
  });
  await test('what is typed or pasted is brought into the form its column holds, and what is none of that stays as it was written, for the server to say so', () => {
    const all = (is, list) => list.map(v => edFit(is, v));
    assert.deepStrictEqual(all('time', ['4 pm', '4:30 PM', '16:00', '11:00:00 a.m.', '12 am', '12pm', '9', 'late']), ['16:00', '16:30', '16:00', '11:00', '00:00', '12:00', '9', 'late']);
    assert.deepStrictEqual(all('number', ['$1,234.50', ' 90 ', '90%', 'CA$120.00', '-5', '119,50', 'ninety', '3 nights', '']), ['1234.5', '90', '90', '120', '-5', '119,50', 'ninety', '3 nights', '']);
    assert.deepStrictEqual(all('marks', ['TRUE', 'x', 'Yes', '✓', 'FALSE', '', 'no', 1, 0]), [1, 1, 1, 1, 0, 0, 0, 1, 0]); assert.deepStrictEqual(all('date', ['2027-01-31', 'Jan 5, 2027', 'soon']), ['2027-01-31', '2027-01-05', 'soon']); assert.strictEqual(edFit('words', ' two\r\nlines '), 'two\nlines');
  });
  await test('one cell goes into all that are chosen, a block as often as it fits them, and else once from the first of them on', () => {
    const to = (h, w, H, W) => edTiles(h, w, H, W).map(t => t.join('')); assert.deepStrictEqual(to(1, 1, 3, 1), ['0000', '1000', '2000']); assert.deepStrictEqual(to(2, 1, 4, 1), ['0000', '1010', '2000', '3010']); assert.deepStrictEqual(to(2, 2, 1, 1), ['0000', '0101', '1010', '1111']); assert.deepStrictEqual(to(2, 1, 3, 2), ['0000', '0100', '1010', '1110']);
  });
  await test('every part the page offers is one the server knows', () => { const { PARTS } = require('./3900242.editor'); assert.deepStrictEqual(Object.keys(menus.EditorParts).filter(k => k !== '_'), Object.keys(PARTS)); });
  console.log('Editor: ' + passed + ' tests passed');
})();
