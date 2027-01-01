// apps/4592.js: the fields of an intent. What a value has to be, what the page is told of each line, and one line changed where it stands and nothing besides.
// With a scratch PostgreSQL database named in MENCH_TEST_PG, a change is made on a real database. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./4592'), { fits, told, without } = make;
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]);
const got = (kind, v, was, more) => { const r = fits({ kind, ...more }, v, 'It', was); return r.no ? '! ' + r.no : r.value; };

test('a field that is not there yet: which, and where its line goes', () => {
  const { lacking, besides } = make, F = { of: new Map([[1, { kind: 'date' }], [2, { kind: 'decimal' }], [3, { kind: 'one', of: 9 }], [4, { kind: 'one', of: 9 }], [5, { kind: 'on' }]]), names: new Map([[9, 'Currency Currency']]), forms: new Map([[7, [1, 5, 9]], [8, [2]]]), any: [1, 2, 9] };
  assert.deepStrictEqual(['Hello', '@7', '@7\n@1 2027-01-01\n@4', 'Before @7 and @8', '@7\n@5\n@1 2027-01-01\n@2 5\n@3'].map(b => lacking(F, b)), [[1, 2, 9], [1, 5, 9, 2], [5, 2], [1, 5, 9, 2], []]);
  assert.deepStrictEqual(['Hello', 'Hello\n@7\nMore words\n#12', 'Hello\n@7\n@2 5\nMore words', '\nHello\n@1 2027-01-01\n\n#12\n', '@7 what it is\nHello'].map(b => besides(F, b)), [1, 2, 3, 2, 2]);
});
test('a web address is taken as people type it, and what is none is told', () => {
  const { web } = make;
  assert.deepStrictEqual(['instagram.com/ana', 'www.example.com', 'Example.com/@ana?x=1', '//example.com', 'example.com:8080/a', 'https://example.com/a', 'http://10.0.0.1/a', 'm\u00fcnchen.de/x', 'https://ana@example.com/'].map(web),
    ['https://instagram.com/ana', 'https://www.example.com', 'https://Example.com/@ana?x=1', 'https://example.com', 'https://example.com:8080/a', 'https://example.com/a', 'http://10.0.0.1/a', 'https://m\u00fcnchen.de/x', 'https://ana@example.com/']);
  assert.deepStrictEqual(['', 'yes', 'ana@example.com', '3.5', 'my page. Look', 'ftp://example.com', 'javascript:alert(1)', 'mailto:ana@example.com', 'https://', 'https://example', '@ana', null].map(web), Array(12).fill(''));
  assert.deepStrictEqual([require('./44328').clean('url', ' instagram.com/ana '), Object.keys(require('./44328').clean('url', 'ana'))], [{ v: 'https://instagram.com/ana' }, ['bad']], 'a step of a walk asks the same way');
});
test('a day is a day there is, with an hour only where one may follow it', () => {
  assert.deepStrictEqual(['2026-12-31', ' 2028-02-29 ', ''].map(v => got('date', v)), ['2026-12-31', '2028-02-29', '']);
  assert.deepStrictEqual(['2026-02-30', '2026-13-01', '31.12.2026', 'next Friday', '2026-12-31 17:00', '0026-12-31'].map(v => got('date', v)), Array(6).fill('! It is a day, as 2026-12-31'));
  assert.deepStrictEqual(['2026-12-31', '2026-12-31 17:00', '2026-12-31T07:05', '2026-12-31 24:00'].map(v => got('date', v, '', { hour: true })), ['2026-12-31', '2026-12-31 17:00', '2026-12-31 07:05', '! It is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00']);
});
test('a moment goes on being written as it was: its T, its seconds and the zone its writer named', () => {
  assert.deepStrictEqual([got('time', '2027-01-10 20:15'), got('time', '2027-01-10 20:15', '2027-01-09T19:30'), got('time', '2027-01-10 20:15', '2026-07-05 21:00:00 PST'), got('time', '2027-01-10 20:15 EST', '2026-07-05 21:00:00 PST'), got('time', '2027-01-10T20:15:00.000Z', '2027-01-09T19:30:00.000Z')],
    ['2027-01-10 20:15', '2027-01-10T20:15', '2027-01-10 20:15:00 PST', '2027-01-10 20:15:00 EST', '2027-01-10T20:15:00.000Z']);
  assert.strictEqual(got('time', '2027-01-10'), '! It is a day and an hour, as 2026-12-31 17:00');
});
test('a number is kept without the commas between its thousands, and everything else as it was typed', () => {
  assert.deepStrictEqual(['1,095', '1,234,567.50', '-3', '.5', '1,09', 'two hours', '1e3'].map(v => got('decimal', v)), ['1095', '1234567.50', '-3', '.5', ...Array(3).fill('! It is a number')]);
  assert.deepStrictEqual(['45%', '45', '101', '-1'].map(v => got('percent', v)), ['45', '45', ...Array(2).fill('! It is a number from 0 to 100')]);
  assert.deepStrictEqual([got('boolean', 'Yes'), got('phone', '+1 (604) 555-0123'), got('email', 'ana@example.com'), got('url', 'https://example.com/a b'), got('url', 'https://example.com/a'), got('text', ' two\n lines ')],
    ['yes', '+1 (604) 555-0123', 'ana@example.com', '! It is a web address, such as example.com', 'https://example.com/a', 'two lines']);
  assert.strictEqual(got('url', 'instagram.com/ana'), 'https://instagram.com/ana', 'https:// is put in front of it');
  for (const [kind, v] of [['boolean', 'maybe'], ['phone', '555'], ['email', 'ana'], ['url', 'ftp://example.com'], ['url', 'example']]) assert.ok(got(kind, v).startsWith('! It is '), kind);
});
const F = { of: new Map([[1, { kind: 'date', hour: true }], [2, { kind: 'decimal', unit: 'money' }], [3, { kind: 'decimal', unit: 'min' }], [4, { kind: 'one', of: 9, code: 'CAD' }], [5, { kind: 'one', of: 9, code: 'USD' }], [6, { kind: 'on' }], [7, { kind: 'text' }]]), names: new Map([[9, 'Currency Currency']]) };
test('the page is told what each line holds, and a choice, a switch and plain words only to whoever may change them', () => {
  const body = '#Seat\nA seat\n@2 1130\n@4\n@3 90\n@6\n@7 By the window\nask @1 first\n_@1 no\n  @1 2026-12-31\r\n';
  assert.deepStrictEqual([...told(F, body)], [[2, 'decimal CAD'], [3, 'decimal min'], [1, 'date hour']]);
  assert.deepStrictEqual([...told(F, body, true)], [[2, 'decimal CAD'], [4, 'one Currency Currency'], [3, 'decimal min'], [6, 'on'], [7, 'text'], [1, 'date hour']]);
  assert.deepStrictEqual([told(F, '@2 1130').get(2), told(F, '@2 1130\n@5').get(2), told(F, '@20 5\n@2x 5').size, told(F, null).size], ['decimal', 'decimal USD', 0, 0], 'an amount with no currency beside it is a number');
  assert.deepStrictEqual([told(F, '@7\n@1 \n@3', true).size, told(F, '@6 for all\n@4 or others', true).size, told(F, '@1\n@1 2026-12-31').get(1)], [0, 0, 'date hour'], 'a line that only names a field gives it nothing, and a choice says no more than its name');
});
test('a line taken out leaves no hole', () => {
  assert.strictEqual(without(['A', '', '@1', '', 'B'], 2), 'A\n\nB'); assert.strictEqual(without(['A', '', '@1'], 2), 'A');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: one line changes, by whoever wrote the intent or runs it, and nothing besides', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), ID = require('../ids'), born = require('../born'), pub = require('../publish'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), under = (up, one, value = null, num = null) => q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3, p_num => $4)`, [up, one, value, num]);
    for (const [h, id, kind, mark] of [['Mention', 31835, 13550, '@'], ['LeadsTo', 4228, 4486, '#'], ['AdminEntity', ID.GRANT, 13550, '_@']]) { await E(h, id, mark); await under(kind, id); }
    for (const [h, id] of [['DataDate', ID.DATA_DATE], ['DataURL', ID.DATA_URL], ['DataSingleChoice', ID.DATA_SINGLE], ['Forms', ID.FORMS], ['FormSettings', ID.FORM_SETTINGS]]) await E(h, id);
    for (const h of ['NumberUnits', 'UnitMinutes', 'UnitMoney', 'ToDo', 'Ticket', 'DueDate', 'CheckedOn', 'Minutes', 'Price', 'Site', 'Required', 'PMSRecordPrint', 'Loops', 'Ann', 'Bo', 'Cy', 'Model']) await E(h);
    await E('Currency', null, '', 'Currency'); await E('CanadianDollars', null, '', 'Canadian Dollars'); await E('USDollars', null, '', 'US Dollars');
    for (const [a, b, v, num] of [['DataDate', 'DueDate'], ['DataDate', 'CheckedOn'], ['DataURL', 'Site'], ['NumberUnits', 'UnitMinutes'], ['NumberUnits', 'UnitMoney'], ['UnitMinutes', 'Minutes'], ['UnitMoney', 'Price'], ['Forms', 'ToDo'], ['Forms', 'Ticket'], ['ToDo', 'DueDate'], ['Ticket', 'Required'], ['Ticket', 'Currency'], ['FormSettings', 'Required'], ['FormSettings', 'Currency'],
      ['DataSingleChoice', 'Currency'], ['Currency', 'USDollars', 'USD', 1], ['Currency', 'CanadianDollars', 'CAD', 2]]) await under(H[a], H[b], v, num);
    const site = { id: H.Ann }, ann = { id: H.Ann, admin: false }, bo = { id: H.Bo, admin: false }, cy = { id: H.Cy, admin: false }, handles = new Map(Object.entries(H).map(([h, id]) => [String(id), h]));
    const of = async id => (await q('SELECT id, hashtag, entity_creator AS creator, body FROM mench.active_intents WHERE id = $1', [id]))[0], words = async id => String((await of(id)).body).replace(/^#[^\n]*\n/, '').replace(/([@#])(\d+)/g, (a, s, n) => s + (handles.get(n) || n)), byTag = async tag => (await q('SELECT id FROM mench.active_intents WHERE lower(hashtag) = lower($1)', [tag]))[0];
    const asked = [], read = async (s, tag) => { const p = await byTag(tag), r = p && await of(p.id); return r ? { id: N(r.id), hashtag: r.hashtag, text: await words(r.id), by: N(r.creator) } : null; };
    // whom an intent names as its admin runs it, but for a loop; and @Model, who runs a space (as apps/3897375.js says it, adminOf)
    const runs = async (me, p) => me.id === H.Model || ((await q('SELECT entity_in, entity_type AS type FROM mench.active_links WHERE intent_in = $1', [p.id])).reduce((on, l) => (N(l.entity_in) === H.Loops ? -9 : on + (N(l.type) === ID.GRANT && N(l.entity_in) === me.id ? 1 : 0)), 0) > 0); pub.editWith({ editors: (run, me, p) => runs(me, p) });
    const fields = make({ q, pub, made: (name, m) => m(), idsOf: born.idsOf, source: async (s, tag, me) => { const p = await read(s, tag); return p && (p.by === me.id || me.admin || await runs(me, p)) ? { id: p.id, hashtag: p.hashtag, text: p.text } : null; }, opened: async () => new Set(), models: async () => new Set([H.Model]),
      write: async (s, me, body, how) => { asked.push(me.id); return pub.writeOne(q, { site: s, me, text: body.text, edit: body.edit, only: how.only }); }, again: async id => ({ now: { text: (await words(id)).split('\n').slice(1).join('\n') } }),
      leads: (me, ids) => me.id === H.Model && ids.includes(H.Cy),      // (@Cy stands here for a space, and @Model for whoever runs it)
      runs: async (me, some) => new Set((await Promise.all(some.map(async p => (await runs(me, p)) && N(p.id)))).filter(Boolean)) });
    const known = await fields.known(), says = h => { const f = known.of.get(H[h]); return f && [f.kind, f.unit || f.code || !!f.hour]; };
    assert.deepStrictEqual(['DueDate', 'Minutes', 'Price', 'Site', 'CanadianDollars', 'Required', 'Currency', 'ToDo', 'Ann'].map(says), [['date', true], ['decimal', 'min'], ['decimal', 'money'], ['url', false], ['one', 'CAD'], ['on', false], undefined, undefined, undefined]);
    assert.deepStrictEqual((await fields.options('currency')).options.map(o => [o.handle, o.says]), [['USDollars', 'USD'], ['CanadianDollars', 'CAD']]); assert.strictEqual(await fields.options('Required'), null);

    const made = await pub.writeOne(q, { site, me: ann, text: 'A seat for the evening\nBring a jacket.\n\n@DueDate 2026-12-31 17:00\n@CanadianDollars\n@Price 1130\n@Required\n@Site https://a.example.com\n@Site https://b.example.com\n@Minutes 90 @Cy\n_@Bo' }), tag = made.hashtag;
    const does = (me, body) => fields.change(site, me, { intent: tag, nth: 0, was: '', ...body }).then(r => r, e => ({ no: e.message })), rows = async () => (await words(made.id)).split('\n'), row = (await of(made.id)), mine = async me => [...await fields.theirs(me, [row], r => r.body, new Set())].length;
    assert.deepStrictEqual([await mine(ann), await mine(bo), await mine(cy), await mine(null), await mine({ ...ann, viaKey: true })], [1, 1, 0, 0, 0], 'its writer, and whom it names as its admin');
    assert.deepStrictEqual((await Promise.all([ann, bo, cy, null, { ...bo, viaKey: true }].map(me => fields.run(me, [row], r => r.body)))).map(x => [...x]), [[], [String(row.id)], [], [], []], 'of what others wrote: whose words they may change too');
    const day = await does(ann, { field: 'DueDate', was: '2026-12-31 17:00', value: '2027-01-02 09:30' }); assert.deepStrictEqual([day.ok, day.interactions, (await rows())[3]], [true, 2, '@DueDate 2027-01-02 09:30'], 'the words, and the one link that says it');
    assert.strictEqual((await does(ann, { field: 'duedate', was: '2027-01-02 09:30', value: '2027-01-02 09:30' })).interactions, 0, 'the same again writes nothing');
    const late = await does(ann, { field: 'DueDate', was: '2026-12-31 17:00', value: '2027-03-01' }); assert.ok(late.ok === false && late.stale && late.now.text.includes('2027-01-02 09:30'), 'it says something else by now: it is told how it stands');
    const run = await does(bo, { field: 'Price', was: '1130', value: '1,250' }); assert.deepStrictEqual([run.ok, (await rows())[5], asked[asked.length - 1]], [true, '@Price 1250', H.Bo], 'whoever runs it changes it, as themselves');
    assert.strictEqual(N((await q('SELECT entity_creator AS creator FROM mench.interactions WHERE intent_in = $1 ORDER BY id DESC LIMIT 1', [made.id]))[0].creator), H.Bo);
    for (const who of [cy, null]) assert.ok((await does(who, { field: 'Price', was: '1250', value: '1' })).no);
    const two = await does(ann, { field: 'Site', nth: 1, was: 'https://b.example.com', value: 'https://c.example.com' }); assert.ok(two.ok); assert.deepStrictEqual((await rows()).slice(7, 9), ['@Site https://a.example.com', '@Site https://c.example.com'], 'the second of two');
    const cur = await does(ann, { field: 'CanadianDollars', to: 'USDollars' }); assert.ok(cur.ok); assert.strictEqual((await rows())[4], '@USDollars');
    const again$ = await does(ann, { field: 'DueDate', was: '2027-01-02 09:30', to: 'CheckedOn', value: '2027-02-01' }); assert.deepStrictEqual([again$.ok, (await rows())[3]], [true, '@CheckedOn 2027-02-01'], 'a line becomes another field that holds the same'); await does(ann, { field: 'CheckedOn', was: '2027-02-01', to: 'DueDate', value: '2027-01-02 09:30' });
    const off = await does(ann, { field: 'Required', gone: true }); assert.deepStrictEqual([off.ok, off.at, (await rows()).includes('@Required')], [true, 6, false]);
    const on = await does(ann, { field: 'Required', on: off.at }); assert.deepStrictEqual([on.ok, (await rows())[6]], [true, '@Required'], 'back where it stood'); assert.strictEqual((await does(ann, { field: 'Required', on: 1 })).interactions, 0, 'on already');
    const whole = await words(made.id);
    for (const [body, why] of [[{ field: 'DueDate', was: '2027-01-02 09:30', value: 'tomorrow' }, /is a day/], [{ field: 'Minutes', was: '90 @Cy', value: '80' }, /names more/], [{ field: 'Site', was: 'https://a.example.com', value: 'https://a.example.com/ @Cy' }, /web address/], [{ field: 'Ann', value: 'x' }, /no field/],
      [{ field: 'USDollars', to: 'Required' }, /Nothing was changed/], [{ field: 'USDollars', value: 'x' }, /Nothing was changed/], [{ field: 'DueDate', was: '2027-01-02 09:30', to: 'Price', value: '5' }, /Nothing was changed/], [{ field: 'DueDate', was: '2027-01-02 09:30', to: 'CheckedOn', value: 'soon' }, /is a day/], [{ field: 'DueDate', on: 2 }, /Nothing was changed/]]) assert.ok(why.test((await does(ann, body)).no || ''), JSON.stringify(body));
    assert.strictEqual(await words(made.id), whole, 'and what is refused leaves it as it was');
    // what a connection keeps, and somebody else's loop
    const kept = await pub.writeOne(q, { site, me: ann, text: 'A stay\n@DueDate 2026-12-31\n@PMSRecordPrint abc' }), loop = await pub.writeOne(q, { site, me: ann, text: 'Every morning\n@Loops\n@DueDate 2026-12-31\n_@Bo' });
    assert.ok(/keeps it/.test((await fields.change(site, ann, { intent: kept.hashtag, field: 'DueDate', nth: 0, was: '2026-12-31', value: '2027-01-01' }).catch(e => e)).message));
    assert.ok(/Not yours/.test((await fields.change(site, bo, { intent: loop.hashtag, field: 'DueDate', nth: 0, was: '2026-12-31', value: '2027-01-01' }).catch(e => e)).message), 'a loop does what it says with the rights of whoever wrote it');
    assert.deepStrictEqual([...await fields.theirs(ann, [await of(kept.id), await of(loop.id)], r => r.body, new Set())], [String(loop.id)]); assert.strictEqual((await fields.theirs(bo, [await of(loop.id)], r => r.body, new Set())).size, 0);
    // a task: whoever runs its space changes its fields, though it does not name them
    const lead = { id: H.Model, admin: false }, job = await pub.writeOne(q, { site, me: ann, text: 'Wash the linen\n@ToDo\n@Cy\n@Minutes 40' }), talk = await pub.writeOne(q, { site, me: ann, text: 'About the linen\n@Cy\n@Minutes 40' }), sees = async (me, x) => (await fields.theirs(me, [await of(x.id)], r => r.body, new Set())).size;
    assert.deepStrictEqual([await sees(lead, job), await sees(lead, talk), await sees(bo, job)], [1, 0, 0]); const more = await fields.change(site, lead, { intent: job.hashtag, field: 'Minutes', nth: 0, was: '40', value: '50' }); assert.ok(more.ok); assert.ok((await words(job.id)).endsWith('@Minutes 50'));
    // an old intent whose words and links differ: a name that no link says, a hashtag nobody has, a link that the words do not say, and numbers of its links that are not their places
    const post = await pub.writeOne(q, { site, me: ann, text: 'Fifth of all', hashtag: 'Post5' }), old = N((await q('SELECT mench.append(12274, $1, 12273, p_value => $2) AS id', [H.Ann, '#Atlas\nAtlas #Post5 in July, #NotYetThere\nwith @Cy\n@' + H.Price + ' 130\n@' + H.CanadianDollars + '\n@' + H.Required]))[0].id);
    for (const [e, num, v] of [[H.Bo, 9, null], [H.Price, 4, '130'], [H.CanadianDollars, 7, null], [H.Required, 8, null]]) await q('SELECT mench.append(12274, $1, 31835, p_entity_in => $2, p_intent_in => $3, p_num => $4, p_value => $5)', [H.Ann, e, old, num, v]);
    const links = async () => (await q('SELECT entity_in, intent_out, num, value FROM mench.active_links WHERE intent_in = $1 ORDER BY num', [old])).map(l => [handles.get(String(l.entity_in)) || '#' + l.intent_out, N(l.num), l.value]), atlas = (me, body) => fields.change(site, me, { intent: 'Atlas', nth: 0, was: '', ...body });
    const cost = await atlas(ann, { field: 'Price', was: '130', value: '140' }); assert.deepStrictEqual([cost.ok, cost.interactions, await links()], [true, 2, [['Price', 4, '140'], ['CanadianDollars', 7, null], ['Required', 8, null], ['Bo', 9, null]]], 'only the link of that line, in its place');
    assert.strictEqual((await of(old)).body, 'Atlas #Post5 in July, #NotYetThere\nwith @Cy\n@' + H.Price + ' 140\n@' + H.CanadianDollars + '\n@' + H.Required, 'its words stay words'); assert.strictEqual((await q("SELECT 1 FROM mench.active_intents WHERE hashtag = 'NotYetThere'")).length, 0);
    const none = await atlas(ann, { field: 'Required', gone: true }); assert.deepStrictEqual([none.interactions, (await links()).length], [2, 3]); assert.deepStrictEqual([(await atlas(ann, { field: 'CanadianDollars', to: 'USDollars' })).interactions, (await links()).map(l => l.slice(0, 2))], [3, [['Price', 4], ['USDollars', 7], ['Bo', 9]]], 'another choice has the place of the one before it');
    assert.strictEqual((await q('SELECT 1 FROM mench.active_links WHERE intent_out = $1', [post.id])).length, 0);
    // what an AI model answered, though an administrator may change it in the Editor
    const boss = { id: H.Cy, admin: true }, said = await pub.writeOne(q, { site, me: { id: H.Model }, text: 'Go by train\n@Price 3\n_@Ann' }), answer = [await of(said.id)];
    assert.deepStrictEqual([(await fields.theirs(boss, answer, r => r.body, new Set())).size, (await fields.theirs(ann, answer, r => r.body, new Set())).size, (await fields.theirs(boss, [row], r => r.body, new Set())).size], [0, 0, 1]);
    assert.ok(/Not yours/.test((await fields.change(site, boss, { intent: said.hashtag, field: 'Price', nth: 0, was: '3', value: '1' }).catch(e => e)).message));
    // a field an intent does not have yet: what its forms ask first, then what is offered on every intent, and its line stands beside the others
    await E('FieldsToAdd'); for (const [h, num] of [['Site', 1], ['Minutes', 2], ['Currency', 3]]) await under(H.FieldsToAdd, H[h], null, num);
    const roof = await pub.writeOne(q, { site, me: ann, text: 'Mend the roof\n\n@ToDo\n@Minutes 60\nBefore it rains.\n#' + tag }), adds = (me, body) => fields.change(site, me, { intent: roof.hashtag, adds: true, ...body }).then(r => r, e => ({ no: e.message })), list = me => fields.lacks(site, me, '#' + roof.hashtag).then(r => r.fields.map(f => f.handle + ': ' + f.kind), e => e.message);
    assert.deepStrictEqual(await list(ann), ['DueDate: date hour', 'Site: url', 'Currency: one Currency Currency']); assert.ok(/Not yours/.test(await list(cy)) && /Sign in/.test(await list(null)) && /Not yours/.test((await adds(cy, { field: 'DueDate', value: '2027-02-01' })).no));
    const due = await adds(ann, { field: 'DueDate', value: '2027-02-01 10:00' }); assert.deepStrictEqual([due.ok, due.interactions], [true, 2], 'the words, and the one link that says it');
    assert.ok((await adds(ann, { field: 'DueDate', value: '2027-02-02' })).stale, 'it has one by now: it is told how it stands'); for (const [field, value] of [['Site', ''], ['Site', 'roof'], ['Site', '@Ann'], ['Ann', '1']]) assert.ok((await adds(ann, { field, value })).no, field + ' ' + value);
    assert.ok((await adds(ann, { field: 'Site', value: 'example.com/roof' })).ok && (await adds(ann, { field: 'CanadianDollars' })).ok); assert.ok((await adds(ann, { field: 'USDollars' })).stale, 'one choice of a setting');
    assert.deepStrictEqual((await words(roof.id)).split('\n'), ['Mend the roof', '', '@ToDo', '@Minutes 60', '@DueDate 2027-02-01 10:00', '@Site https://example.com/roof', '@CanadianDollars', 'Before it rains.', '#' + (await of(roof.id)).body.match(/#(\d+)$/)[1]]);
    assert.deepStrictEqual([await list(ann), await fields.lacking((await of(roof.id)).body), await fields.lacking((await of(made.id)).body)], [[], false, false]);
    assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { pub.editWith({ editors: null }); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('fields of an intent: ' + passed + ' tests passed'); })();
