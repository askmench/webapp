'use strict';
// App 44403 on mench.com: the names in an intent with no @ before them (apps/44403.names.js). Run: node apps/44403.names.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG they are found on a real database, which is emptied.  What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), names = require('./44403.names'), { stretches, decide } = names, N = Number;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
// how these words are written on a Mench: the share of capitals. What is not among them nobody has seen
const USED = { airbnb: 0.98, vancouver: 0.97, canada: 0.99, render: 0.35, genie: 0.8, status: 0.2, home: 0.1, the: 0.02, a: 0.1, new: 0.1, year: 0.05, of: 0, bank: 0.3, nice: 0.03, she: 0.1, call: 0.05, about: 0.01, support: 0.1, body: 0.1, energy: 0.1, club: 0.3, two: 0.1, line: 0.1 }, share = w => (Object.hasOwn(USED, w) ? USED[w] : undefined);
const may = text => stretches(text, share).map(s => s.name + ' ' + s.how), has = (text, ...want) => { const all = may(text); for (const w of want) assert.ok(all.includes(w), text + ': ' + w + ' is not in ' + all.join(' | ')); return all; };

(async () => {
  await test('a word is a name by how it is written everywhere, or by a capital where no sentence asks for one', () => {
    has('We list it on airbnb in Vancouver.', 'airbnb 3', 'Vancouver 3'); has('She uses GitHub, LOFT-5 and GPT-6', 'GitHub 3', 'LOFT-5 3', 'GPT-6 3'); has('It runs on Render', 'Render 2');
    assert.deepStrictEqual(may('Nice. Status of the home'), [], 'a capital at the start of a sentence says nothing'); has('Kazbah is ready', 'Kazbah 1'); assert.deepStrictEqual(may('kazbah is ready'), [], 'nor does a word nobody has seen, written small');
    assert.deepStrictEqual(may('CALL AIRBNB ABOUT THE HOME').filter(x => !/AIRBNB/.test(x)), [], 'where all is in capitals none of them says anything'); assert.ok(!may('Call Airbnb Support About The New Home').some(x => /^(Support|About|New|Home) /.test(x)), 'nor in a headline');
  });
  await test('a sentence with many names is no headline, and one word of a longer name says so of itself', () => {
    has('We met at Black Rock City, at Burning Man in Canada', 'Burning Man 3', 'Canada 3'); assert.ok(!may('Call Airbnb Support About The New Home').some(x => /^(Support|About|New|Home) /.test(x))); const part = t => stretches(t, share).filter(s => s.part).map(s => s.says);
    assert.deepStrictEqual(part('We met at Black Rock City'), ['Black', 'Rock', 'City']); assert.deepStrictEqual([part('Ask Genie about Airbnb'), part('Airbnb Canada is big'), part('on Airbnb, Genie and GitHub')], [['Ask'], ['Airbnb', 'Canada'], []], 'the capital a sentence begins with says nothing of the word after it');
  });
  await test('where nothing but words is shown, the line that says for which of them an entity stands is left out, and any other stays', () => {
    const { wordsAlone } = names; assert.strictEqual(wordsAlone('Is LOFT-5 free?\n@S0123456789abcd "LOFT-5"\n@Airbnb'), 'Is LOFT-5 free?\n@Airbnb'); assert.strictEqual(wordsAlone('@Airbnb "Vrbo"'), '@Airbnb "Vrbo"', 'its words stand nowhere else'); assert.strictEqual(wordsAlone(undefined), '');
  });
  await test('a name of several words begins and ends with one that can be a name', () => {
    has('Two items from Body Energy Club today', 'Body Energy Club 3'); has('the Bank of Canada said so', 'Bank of Canada 3', 'Canada 3'); has('a New Year party', 'New Year 3'); has('Costco, Body Energy Club, Airbnb', 'Body Energy Club 3', 'Airbnb 3'); has('Fable 5.2 is out', 'Fable 5.2 3'); has('talk to genie, please', 'talk to genie 3');
    assert.ok(!may('I asked about Airbnb in the morning').some(x => /about Airbnb|Airbnb in/.test(x))); assert.deepStrictEqual(may('Line 3 is late'), [], 'a word like any other and a number are none'); assert.ok(!may('We left Vancouver. Canada is cold').some(x => /Vancouver\. Canada/.test(x)), 'none goes on over the end of a sentence');
  });
  await test('code, addresses, what is referenced already and the lines of references are left alone, and the address of a site is its name', () => {
    assert.deepStrictEqual(may('See https://www.airbnb.com/rooms and `GitHub` or @Airbnb, ann@airbnb.com').filter(x => !/^See /.test(x)), []); assert.deepStrictEqual(may('@Airbnb in Vancouver\n;@Canada\n```\nGitHub\n```'), []); has('It is on airbnb.com now', 'airbnb.com 3', 'airbnb 3'); has("Airbnb's fee", 'Airbnb 3');
  });
  const E = (id, o = {}) => ({ id, h: 'E' + id, plain: true, ...o }), what = (text, by, o = {}) => decide(stretches(text, share), { of: s => by[s.name.toLowerCase()] || [], ...o }).map(x => [x.says, x.of.map(e => e.id).join('/'), x.on]);
  await test('ticked is what is sure: one entity by that name, or one far better known. Anything else is asked', () => {
    assert.deepStrictEqual(what('On Airbnb in Vancouver', { airbnb: [E(1)], vancouver: [E(2, { known: 5000 }), E(3, { known: 15000 })] }), [['Airbnb', '1', true], ['Vancouver', '2/3', true]]); assert.deepStrictEqual(what('In Vancouver', { vancouver: [E(2, { known: 5000 }), E(3, { known: 14000 })] }), [['Vancouver', '2/3', false]], 'one that is not that much better known is asked');
    assert.deepStrictEqual(what('On Airbnb in Vancouver', { airbnb: [E(1), E(4)], vancouver: [E(2, { known: 5000 }), E(3, { known: 6000 })] }), [['Airbnb', '1/4', false], ['Vancouver', '2/3', false]], 'two that are as likely');
    assert.deepStrictEqual(what('It runs on Render', { render: [E(5)] }), [['Render', '5', false]], 'a word like any other, with a capital'); assert.deepStrictEqual(what('I told Nadine', { nadine: [E(6, { tells: true })] }), [['Nadine', '6', false]], 'somebody who would be told');
    assert.deepStrictEqual(what('I told Charlotte', { charlotte: [E(7)] }, { first: w => w === 'Charlotte' }), [['Charlotte', '7', false]], 'a place that is a first name too'); assert.deepStrictEqual(what('I told Charlotte', { charlotte: [E(7, { used: true })] }, { first: () => true }), [['Charlotte', '7', true]], 'which its writer named before');
  });
  await test('the longest name counts, each thing once, and what was said before is not asked again', () => {
    assert.deepStrictEqual(what('We went to Body Energy Club, and Body Energy Club was full, in Canada', { 'body energy club': [E(1)], club: [E(2)], canada: [E(3)] }), [['Body Energy Club', '1', true], ['Canada', '3', true]]);
    assert.deepStrictEqual(what('Ask Genie, on Render', { genie: [E(1), E(2)], render: [E(3)] }, { meant: w => (w === 'Genie' ? E(2) : null), no: w => w === 'Render' }), [['Genie', '2/1', true]]);
    assert.deepStrictEqual(what('On Airbnb, airbnb.com', { airbnb: [E(1)] }), [['Airbnb', '1', true]]);
    assert.deepStrictEqual([what('We met at Black Rock City', { rock: [E(1, { plain: false })] }), what('We met at Black Rock City', { rock: [E(1)] }), what('We met at Black Rock City', { rock: [E(1, { plain: false, tells: true })] })], [[], [['Rock', '1', true]], [['Rock', '1', false]]], 'a part of a longer name is no question, but for somebody');
    assert.deepStrictEqual(what('On Airbnb', { airbnb: [E(1, { plain: false })] }), [['Airbnb', '1', false]], 'one whose handle is another is asked'); assert.deepStrictEqual(what('On Airbnb', { airbnb: [E(1, { plain: false, used: true })] }), [['Airbnb', '1', true]], 'unless its writer named it before');
  });
  await test('a home stands in a text by its whole nickname, whatever its words have between them', () => {
    const homes = [{ id: 1, h: 'L5', t: 'LOFT-5' }, { id: 2, h: 'E3', t: '5658 Elizabeth - Unit 3' }, { id: 3, h: 'L', t: 'Loft' }, { id: 4, h: 'L51', t: 'Loft 51' }], see = text => names.homesIn(text, homes).map(x => x.says + ' ' + x.home.id + ' ' + (text.slice(x.at, x.end) === x.says));
    assert.deepStrictEqual(see('The tap at loft 5 drips, and 5658 elizabeth unit 3 is out of soap'), ['loft 5 1 true', '5658 elizabeth unit 3 2 true']); assert.deepStrictEqual(see('LOFT-5, 5658 Elizabeth - Unit 3.'), ['LOFT-5 1 true', '5658 Elizabeth - Unit 3 2 true']);
    assert.deepStrictEqual(see('the loft, loft 512, @LOFT-5, `loft 5`, Loft\n5'), [], 'nor a word like any other, another number, what is referenced already, code, or one that goes on over the end of a line');
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('names as they are typed: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to find them on a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, born = require('../born'), spaces = require('../spaces'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['db/schema.sql', 'db/first.sql']) await q(read(f)); born.forget();
    const interaction = async (type, c = {}) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_num => $6, p_value => $7, p_id => $8) AS id', [c.by || U.Ann || 12274, type, c.ui || null, c.uo || null, c.pi || null, c.num || null, c.v ?? null, c.id || null]))[0].id);
    const entity = async (h, name, under = [], id) => { U[h] = await interaction(12274, { v: '@' + h + '\nfar fa-x\n' + name + '\nWhat it is', id }); for (const [p, v, num] of under) await interaction(4230, { ui: U[p], uo: U[h], v, num }); return U[h]; };
    await interaction(12274, { v: '@Mention\n\nMention', id: 31835 }); await interaction(4230, { ui: 13550, uo: 31835 }); await entity('ActiveMembers', 'Active Members', [], 4430);
    await entity('Ann', 'Ann', [['ActiveMembers']]); await entity('Bo', 'Bo Berg', [['ActiveMembers']]); await entity('Cy', 'Cy Stone', [['ActiveMembers']]);
    await entity('FoundAsItIsTyped', 'Found'); await entity('WordsThatStayWords', 'Words'); await entity('Encyclopedia', 'Encyclopedia'); for (const k of ['Cities', 'Companies', 'KnownPeople']) await entity(k, k, [['FoundAsItIsTyped'], ['Encyclopedia']]); await entity('ConnectorGroups', 'Groups', [['FoundAsItIsTyped', '2']]); await entity('Coding', 'Coding', [['ConnectorGroups']]); await entity('Foods', 'Foods', [['Encyclopedia']]);
    await entity('Airbnb', 'Airbnb', [['Companies', null, 9000]]); await entity('GitHub', 'GitHub', [['Coding']]); await entity('Charlotte', 'Charlotte', [['Cities', null, 20000]]); await entity('CharlotteGray', 'Charlotte Gray', [['KnownPeople', null, 20000]]); await entity('Bread', 'Sourdough', [['Foods']]); await entity('Own', 'Kazbah');
    await entity('FoundByTwoWordsOrMore', 'By two words'); await interaction(4230, { ui: U.FoundByTwoWordsOrMore, uo: U.KnownPeople }); await entity('Claude', 'Claude'); await entity('ClaudeFR', 'Claude', [['Cities', null, 9000]]); await entity('Prince', 'Prince', [['KnownPeople', null, 9000]]); await entity('BlackRock', 'BlackRock', [['Companies', null, 9000]]); await entity('GenesisMotor', 'Genesis', [['Companies', null, 9000]]); await entity('Richmond', 'Richmond', [['Cities', null, 15000]]); await entity('RichmondBC', 'Richmond', [['Cities', null, 16000]]);
    await entity('Paris', 'Paris', [['Cities', null, 3300]]); await entity('ParisTX', 'Paris', [['Cities', null, 14000]]); await entity('Acme', 'Acme', [['Companies']]); await entity('AcmeBo', 'Acme', [['Companies']]);
    const intent = async (tag, body, by, refs = []) => { const id = await interaction(12273, { v: '#' + tag + '\n' + body, by }); for (const [h, v] of refs) await interaction(31835, { ui: U[h], pi: id, v, by }); return id; };
    for (let i = 0; i < 5; i++) await intent('Use' + i, 'we met at airport and saw Airbnb people there, and Paris', U.Bo); const held = spaces.now; spaces.now = async () => ({ byId: new Map([[500, { id: 500, handle: 'Crew', people: new Map([[U.Ann, {}], [U.Bo, {}]]) }]]) });
    const things = require('./7880057')({ q, freeHandle: async (r, h) => h }), F = names({ q, pool, pub: { ...require('../publish'), MOST: { text: 20000 }, Refuse: Error, Say: Error }, homes: async () => [{ at: [500], all: [{ id: 901, h: 'LoftFive', t: 'LOFT-5' }, { id: 902, h: 'Kazbah2', t: 'Kazbah' }] }], room: async () => room, things, parts: async ids => new Set(ids.filter(id => id === U.GitHub)), people: async ids => new Set(ids.filter(id => [U.Ann, U.Bo, U.Cy].includes(id))), languages: async () => new Set(), connections: async () => new Set(), idsOf: born.idsOf }), me = { id: U.Ann }; let room = Infinity;
    await test('on a Mench: nothing is found before it is known how words are written', async () => { assert.deepStrictEqual(await F.found(me, 'We list on Airbnb'), []); });
    await F.ready(); const see = async (text, had) => (await F.found(me, text, had)).map(x => x.says + ' ' + x.of.map(u => u.h + (u.tells ? '!' : '')).join('/') + (x.on ? ' on' : ''));
    try {
      await test('on a Mench: what stands under the kinds that are found, each by what is known of it', async () => {
        assert.deepStrictEqual(await see('We list on airbnb and GitHub, near Paris'), ['airbnb Airbnb on', 'GitHub GitHub on', 'Paris Paris/ParisTX on']); assert.deepStrictEqual(await see('I told Charlotte of Sourdough, and Kazbah'), ['Charlotte Charlotte'], 'a city that is a first name is asked; what stands under no such kind is not found');
        assert.deepStrictEqual(await see('I asked Bo Berg and Cy Stone'), ['Bo Berg Bo!'], 'somebody of a project of theirs is offered and never ticked, and anybody else is not'); assert.deepStrictEqual(await see('We list on Airbnb', [U.Airbnb]), [], 'nor what it references already'); assert.deepStrictEqual(await F.found({ id: U.Ann, viaLoop: true }, 'on Airbnb'), []);
        assert.deepStrictEqual(await see('I asked Claude, and Prince, and Black Rock'), [], 'nothing else where the one with that very handle is left out, nor one word that only somebody known goes by, nor a company whose name is one word'); assert.deepStrictEqual(await see('We drove a Genesis to BlackRock'), ['Genesis GenesisMotor', 'BlackRock BlackRock on'], 'one with another handle is asked'); assert.deepStrictEqual([await see('We host in Richmond'), await see('Richmond is where we host')], [['Richmond Richmond/RichmondBC'], ['Richmond Richmond/RichmondBC']], 'which of two, asked wherever the name stands');
        await intent('Sang', 'He sang\n@Prince', U.Bo, [['Prince']]); assert.deepStrictEqual((await F.found({ id: U.Bo }, 'I asked Prince about it')).map(x => x.of.map(u => u.h).join() + ' ' + x.on), ['Prince true'], 'but whom its writer named before');
      });
      await test('on a Mench: what its writer meant before, and what they said no to', async () => {
        assert.deepStrictEqual(await see('We asked Acme'), ['Acme Acme/AcmeBo']); await intent('Said', 'We asked Acme\n@AcmeBo "Acme"', U.Ann, [['AcmeBo', '"Acme"']]); assert.deepStrictEqual(await see('We asked Acme, and ACME again'), ['Acme AcmeBo/Acme on']); assert.deepStrictEqual(await see('acme said no, we asked ACME'), ['ACME AcmeBo/Acme on'], 'however it is written now'); await intent('Went', 'Kazbah is there\n@Own', U.Ann, [['Own']]); assert.deepStrictEqual(await see('We saw Kazbah'), ['Kazbah Own on'], 'and what they referenced is found, whatever it stands under');
        await interaction(4230, { ui: U.WordsThatStayWords, uo: U.Ann, v: 'airbnb' }); assert.deepStrictEqual(await see('On Airbnb near Paris'), ['Paris Paris/ParisTX on']);
      });
      await test('on a Mench: a home is found in what is kept to a project that has it, and nowhere else', async () => {
        assert.deepStrictEqual(await see('Loft 5 and Kazbah are clean'), ['Kazbah Own on']); assert.deepStrictEqual(await F.found(me, 'loft 5 and Kazbah are clean', [], [500]).then(l => l.map(x => x.says + ' ' + x.of.map(u => u.h).join('/') + ' ' + !!x.on)), ['loft 5 LoftFive true', 'Kazbah Kazbah2/Own false'], 'one that is called as something else they named is asked');
        const two = await F.act({ id: 1 }, me, { text: 'loft 5 is clean', space: '@crew' }); assert.deepStrictEqual([two.ok, two.names.map(x => x.of[0].h)], [true, ['LoftFive']]); assert.deepStrictEqual((await F.act({ id: 1 }, me, { text: 'loft 5 is clean' })).names, []); assert.deepStrictEqual((await F.act({ id: 1 }, me, { text: 'loft 5 is clean', alone: true })).names.map(x => x.of[0].h + ' ' + !!x.on), ['LoftFive true'], 'in what nobody else reads, a home of theirs is found whichever project has it'); assert.deepStrictEqual((await F.act({ id: 1 }, me, { text: 'loft 5 is clean', alone: 'yes' })).names, []); room = 1; assert.strictEqual((await F.found(me, 'loft 5 and Kazbah are clean', [], [500])).length, 1, 'a new account names few'); room = Infinity;
      });
      await test('on a Mench: a word stays a word from the moment its writer says so, until they take that back', async () => {
        const kept = async () => (await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2 ORDER BY id`, [U.WordsThatStayWords, U.Ann])).map(r => r.value); assert.deepStrictEqual(await see('We asked Acme'), ['Acme AcmeBo/Acme on']);
        await F.act({ id: 1 }, me, { stays: ' ACME ' }); await F.act({ id: 1 }, me, { stays: 'Acme' }); assert.deepStrictEqual(await kept(), ['airbnb', 'acme'], 'each once'); assert.deepStrictEqual(await see('We asked Acme'), []); await F.act({ id: 1 }, me, { stays: 'Acme', off: true }); assert.deepStrictEqual(await kept(), ['airbnb']); assert.deepStrictEqual(await see('We asked Acme'), ['Acme AcmeBo/Acme on']);
        await assert.rejects(() => F.act({ id: 1 }, { id: U.Ann, viaKey: true }, { stays: 'Acme' })); await assert.rejects(() => F.act({ id: 1 }, null, { text: 'x' })); await assert.rejects(() => F.act({ id: 1 }, me, { stays: '  ' }));
      });
    } finally { spaces.now = held; }
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
