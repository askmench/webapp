// A ranking (rank.js): what a post asks, what a model listed, the order it gave, and the table of every order. Pure: no ledger.
'use strict';
const assert = require('assert');
const rank = require('./rank'), { MOST, plain, key, handleFor, factsFor, thingsOf, ranksOf, placeOf, tableOf, meanSays } = rank;
const harness = require('./harness');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };

test('no word of a post asks for a ranking: the rules hold no test of its words, and the reference to @AIRanking is what asks (ai.js)', () => {
  assert.strictEqual(require('./rank').asksFor, undefined);
  assert.ok(/\nReference it in a post/.test(harness.RANKING.bio), 'its description on the ledger says how it is asked for, after the line that says what it does');
  assert.ok(!/\bthe word\b/i.test(harness.RANKING.bio), 'and names no word that would ask for it');
  // what the ledger held before is brought up to date where nobody changed it since: both earlier wordings lead to today's
  const moves = harness.REWORD.filter(r => r[0] === harness.RANKING.handle);
  assert.strictEqual(moves.length, 3);
  for (const [, was, now] of moves.slice(0, 2)) { assert.ok(/the word rank/.test(was)); assert.strictEqual(now, moves[2][1]); }
  assert.strictEqual(moves[2][2], harness.RANKING.bio);      // (since 22 December 2026 it begins with what it does, in a line)
  assert.notStrictEqual(moves[0][1], moves[1][1]);
});
test('plain words hold nothing a post would read as a reference, on one line, cut to their most', () => {
  assert.strictEqual(plain('  Dyson @R2\n#Nurovi\tWash  ', 80), 'Dyson R2 Nurovi Wash');
  assert.strictEqual(plain('x'.repeat(100), 10), 'x'.repeat(10));
  assert.strictEqual(plain('a​b c', 20), 'a b c');
  assert.strictEqual(plain(null, 5), '');
});
test('two names are the same thing when their letters and digits are, whatever the spacing, case and marks', () => {
  assert.strictEqual(key('Dyson R2 Nurovi Wash-Dry'), key('dyson r2 nurovi WASH DRY'));
  assert.strictEqual(key('Café Crème'), 'cafecreme');
  assert.notStrictEqual(key('Roomba Max 777Z'), key('Roomba Plus 575S'));
});
test('a new thing\'s handle is made from the first five words of its name: letters and digits, forty at most', () => {
  assert.strictEqual(handleFor('Ecovacs T90 PRO OMNI CARE Robot Vacuum & Roller Mop with PowerBoost Charging and 30,000 Pa Suction Power'), 'EcovacsT90PROOMNICARE');
  assert.strictEqual(handleFor('iRobot Roomba Plus 575S Combo Robot Vacuum and Mop + AutoWash Dock'), 'iRobotRoombaPlus575SCombo');
  assert.strictEqual(handleFor('Dyson R2 Nurovi Wash Dry Robot Vacuum'), 'DysonR2NuroviWashDry');
  assert.strictEqual(handleFor('Café Crème, the 2nd!'), 'CafeCremethe2nd');
  assert.strictEqual(handleFor('Supercalifragilisticexpialidocious Antidisestablishmentarianism'), 'SupercalifragilisticexpialidociousAntidi');
  assert.strictEqual(handleFor('!!!'), '');
  assert.ok(/^[A-Za-z0-9]*$/.test(handleFor('Mova Z60 Ultra Roller SA Robot Vacuum @x #y')));
});
test('the things a model listed: named, each once, twelve at most, with nothing in them that references', () => {
  const raw = JSON.stringify({ language: 'en', title: 'Three vacuums', summary: 'Read from the photo.', things: [
    { name: 'Dyson R2 Nurovi Wash Dry Robot Vacuum', about: 'A robot vacuum and mop by @Dyson.', facts: '$999.99 plus $5.75 eco fees; rated 2 of 5 by 72' },
    { name: 'dyson r2 nurovi wash dry robot vacuum', about: 'the same, again' },
    { name: '!', about: 'no letters' }, null, 'a string',
    { name: 'Ecovacs X8 PRO OMNI', handle: '@EcovacsX8', facts: '#1 seller\nsecond line' },
    { name: 'Roomba Plus 575S', handle: 'not a handle!' }] });
  const got = thingsOf('Here you go:\n```json\n' + raw + '\n```');
  assert.deepStrictEqual(got.map(t => t.name), ['Dyson R2 Nurovi Wash Dry Robot Vacuum', 'Ecovacs X8 PRO OMNI', 'Roomba Plus 575S']);
  assert.strictEqual(got[0].about, 'A robot vacuum and mop by Dyson.');
  assert.strictEqual(got[0].facts, '$999.99 plus $5.75 eco fees; rated 2 of 5 by 72');
  assert.strictEqual(got[1].handle, 'EcovacsX8');
  assert.strictEqual(got[1].facts, '1 seller second line');
  assert.strictEqual(got[2].handle, '');
  assert.strictEqual(thingsOf(JSON.stringify({ things: Array.from({ length: 30 }, (x, i) => ({ name: 'Thing number ' + i })) })).length, MOST.things);
  assert.strictEqual(thingsOf(JSON.stringify({ things: [{ name: 'x'.repeat(300) }] }))[0].name.length, MOST.name);
});
test('an answer with no list of things lists none', () => {
  for (const raw of ['', 'not json', '{"title": "An answer", "summary": "Paris."}', '{"things": "eight"}', '{"things": []}', '[1, 2]', null])
    assert.deepStrictEqual(thingsOf(raw), [], String(raw));
});
test('the order a model gave: only the things on the list, each once, numbered from 1 in its order', () => {
  const handles = ['DysonR2', 'NarwalFreoZ10', 'RoombaPlus575S'], names = { DysonR2: 'Dyson R2 Nurovi', NarwalFreoZ10: 'Narwal Freo Z10 Ultra', RoombaPlus575S: 'iRobot Roomba Plus 575S' };
  assert.deepStrictEqual(ranksOf('{"title": "x", "ranks": ["@roombaplus575s", "NarwalFreoZ10", "SomethingElse", "RoombaPlus575S", "Dyson R2 nurovi"]}', handles, names),
    [{ handle: 'RoombaPlus575S', n: 1 }, { handle: 'NarwalFreoZ10', n: 2 }, { handle: 'DysonR2', n: 3 }]);
  assert.deepStrictEqual(ranksOf('{"ranks": [{"handle": "DysonR2"}, {"thing": "@NarwalFreoZ10", "rank": 9}]}', handles), [{ handle: 'DysonR2', n: 1 }, { handle: 'NarwalFreoZ10', n: 2 }]);
  for (const raw of ['{"ranks": "DysonR2"}', '{"title": "no order"}', 'words', '', null]) assert.deepStrictEqual(ranksOf(raw, handles), [], String(raw));
});
test('things chosen before publishing are the set: every one, in their order, no other; a model only says what the post tells of each', () => {
  const given = [{ id: 11, handle: 'DysonR2NuroviWashDry', name: 'Dyson R2 Nurovi Wash Dry Robot Vacuum' }, { id: 12, handle: 'EcovacsX8PROOMNICARE', name: 'Ecovacs X8 PRO OMNI CARE Robot Vacuum and Instant Self-Washing Roller Mop Bundle' },
    { id: 13, handle: 'EcovacsX12PROOMNICARE', name: 'Ecovacs X12 PRO OMNI CARE Robot Vacuum & Mop with FocusJet Stain Spray' }, { id: 14, handle: 'MovaZ60UltraRollerSA', name: 'Mova Z60 Ultra Roller SA Robot Vacuum and Mop' }];
  const raw = JSON.stringify({ title: 'Four vacuums', summary: 'From the photo.', things: [
    { name: 'A fifth vacuum nobody chose', facts: 'never added' },
    { handle: '@ecovacsx12proomnicare', facts: '$899.99 after $300 off' },                         // by its handle, whatever the case
    { name: 'dyson r2 nurovi wash-dry robot vacuum', facts: '$999.99 @plus #fees\nrated 2 of 5' },   // by its name, whatever the spacing and case
    { name: 'Ecovacs X8 PRO OMNI CARE Robot Vacuum', facts: '$799.99' },                            // by a shorter form of its name, which fits no other
    { name: 'Ecovacs', facts: 'fits two, so it is nobody\'s' }, 'a string', null] });
  const got = factsFor(raw, given);
  assert.deepStrictEqual(got.map(t => t.id), [11, 12, 13, 14]);
  assert.deepStrictEqual(got.map(t => t.handle), given.map(g => g.handle));
  assert.deepStrictEqual(got.map(t => t.facts), ['$999.99 plus fees rated 2 of 5', '$799.99', '$899.99 after $300 off', '']);
  assert.ok(got.every(t => t.made === false));
  // a model that says nothing, or nothing that can be read, changes nothing of the set
  for (const none of ['', 'no json', '{"title": "an answer"}', '{"things": []}', null]) assert.deepStrictEqual(factsFor(none, given).map(t => [t.id, t.facts]), given.map(g => [g.id, '']), String(none));
  // an entry is used once: two things of the same name do not share it
  assert.deepStrictEqual(factsFor('{"things": [{"name": "Twin", "facts": "only one"}]}', [{ id: 1, handle: 'Twin', name: 'Twin' }, { id: 2, handle: 'Twin1', name: 'Twin' }]).map(t => t.facts), ['only one', '']);
  // the handle written where the name goes is read as the handle
  assert.strictEqual(factsFor('{"things": [{"name": "MovaZ60UltraRollerSA", "facts": "$749.99"}]}', given)[3].facts, '$749.99');
  assert.deepStrictEqual(factsFor('{"things": [{"name": "x"}]}', []), []);
});
test('a user the post references beside its things, the shop that sells them, is left out when the model that goes first says so', () => {
  const given = [{ id: 1, handle: 'CostcoCanada', name: 'Costco Canada' }, { id: 2, handle: 'DysonR2', name: 'Dyson R2 Nurovi' }, { id: 3, handle: 'NarwalFreo', name: 'Narwal Freo Z10' }, { id: 4, handle: 'MovaZ60', name: 'Mova Z60 Ultra' }];
  const say = things => JSON.stringify({ title: 'Three vacuums', things });
  // by its handle, with no facts kept even where some were written; the rest keep their order and their facts
  let got = factsFor(say([{ handle: 'CostcoCanada', ranked: false, facts: 'the shop' }, { handle: 'DysonR2', facts: '$999.99' }, { handle: 'NarwalFreo', facts: '$899.99' }, { handle: 'MovaZ60', facts: '$749.99' }]), given);
  assert.deepStrictEqual(got.map(t => [t.handle, t.ranked, t.facts]), [['CostcoCanada', false, ''], ['DysonR2', undefined, '$999.99'], ['NarwalFreo', undefined, '$899.99'], ['MovaZ60', undefined, '$749.99']]);
  assert.deepStrictEqual(got.filter(t => t.ranked !== false).map(t => t.id), [2, 3, 4]);
  // by its name, and said as a word
  got = factsFor(say([{ name: 'costco canada', ranked: 'false' }, { handle: 'DysonR2', ranked: true, facts: 'a' }, { handle: 'NarwalFreo', ranked: 'yes' }]), given);
  assert.deepStrictEqual(got.map(t => t.ranked), [false, undefined, undefined, undefined]);
  // anything but a plain no leaves a thing in: nothing said, null, 0, a word of its own
  for (const v of [undefined, null, 0, '', 'maybe', 'not sure', {}]) assert.strictEqual(factsFor(say([{ handle: 'CostcoCanada', ranked: v }]), given)[0].ranked, undefined, String(v));
  // an entry that is nobody's own leaves nothing out, and neither does one for a user the post does not reference
  assert.ok(factsFor(say([{ name: 'A shop', ranked: false }, { handle: 'Walmart', ranked: false }]), given).every(t => t.ranked === undefined));
  // a set is two things at least: where fewer would be left, nothing is left out, and every fact is kept
  got = factsFor(say([{ handle: 'CostcoCanada', ranked: false }, { handle: 'DysonR2', ranked: false, facts: 'a' }, { handle: 'NarwalFreo', ranked: false, facts: 'b' }, { handle: 'MovaZ60', facts: 'c' }]), given);
  assert.deepStrictEqual(got.map(t => [t.ranked, t.facts]), [[undefined, ''], [undefined, 'a'], [undefined, 'b'], [undefined, 'c']]);
  got = factsFor(say([{ handle: 'A', ranked: false }, { handle: 'B', facts: 'kept' }]), [{ id: 1, handle: 'A', name: 'A thing' }, { id: 2, handle: 'B', name: 'B thing' }]);
  assert.deepStrictEqual(got.map(t => [t.ranked, t.facts]), [[undefined, ''], [undefined, 'kept']]);
  // two of three may go only while two stay
  got = factsFor(say([{ handle: 'CostcoCanada', ranked: false }, { handle: 'DysonR2', ranked: false }]), given);
  assert.deepStrictEqual(got.map(t => t.ranked), [false, false, undefined, undefined]);
});
test('a place is a whole number from 1 and nothing else: a price, a sentence or an average is not one', () => {
  assert.strictEqual(placeOf('1'), 1);
  assert.strictEqual(placeOf('  12 '), 12);
  for (const v of ['0', '-1', '1.0', '2.5', '1 of 8', 'Place 1 of 8: average 1.5 across 2 rankings', '$999.99', '', null, '1000', 'first']) assert.strictEqual(placeOf(v), null, String(v));
});
test('the table: each thing with every order\'s place, its average, and the order that sets', () => {
  const things = [{ id: 1, handle: 'A' }, { id: 2, handle: 'B' }, { id: 3, handle: 'C' }, { id: 4, handle: 'D' }];
  const cols = [{ ranks: new Map([[1, 2], [2, 1], [3, 3], [4, 4]]) }, { ranks: new Map([[1, 1], [2, 3], [3, 2], [4, 4]]) }, { ranks: new Map([[1, 1], [2, 2], [3, 4]]) }];
  const t = tableOf(things, cols);
  assert.deepStrictEqual(t.map(r => r.handle), ['A', 'B', 'C', 'D']);
  assert.deepStrictEqual(t.map(r => r.place), [1, 2, 3, 4]);
  assert.deepStrictEqual(t[0].ranks, [2, 1, 1]);
  assert.deepStrictEqual(t[3].ranks, [4, 4, null]);
  assert.strictEqual(t[3].count, 2);
  assert.strictEqual(t[0].mean, 1.33);
  assert.strictEqual(t[3].mean, 4);
});
test('of equal averages the one placed first more often comes first; a true tie shares its place; a thing nobody ranked comes last', () => {
  const things = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];
  // 1 and 2 average 2: thing 2 was placed first once, thing 1 never. 3 and 4 average 3.5 with the same record. Nobody ranked 5.
  const cols = [{ ranks: new Map([[1, 2], [2, 1], [3, 3], [4, 4]]) }, { ranks: new Map([[1, 2], [2, 3], [3, 4], [4, 3]]) }];
  const t = tableOf(things, cols);
  assert.deepStrictEqual(t.map(r => r.id), [2, 1, 3, 4, 5]);
  assert.deepStrictEqual(t.map(r => r.place), [1, 2, 3, 3, null]);
  assert.strictEqual(t[4].mean, null);
  assert.deepStrictEqual(tableOf(things, []).map(r => r.place), [null, null, null, null, null]);
  assert.deepStrictEqual(tableOf([{ id: 7 }], [{ ranks: { 7: 1 } }])[0].ranks, [1], 'a plain object of places is read as a map is');
});
test('an average is said with one decimal, so it is never read as a place', () => {
  assert.strictEqual(meanSays(2), '2.0');
  assert.strictEqual(meanSays(1.75), '1.8');
  assert.strictEqual(placeOf(meanSays(3)), null);
});
test('what the ledger says of a ranking never reads as a reference, and a place the sum-up writes is not a place a model gave', () => {
  const says = [harness.rankListSays(8, 6, 2), harness.rankListSays(8, 8, 0), harness.rankListSays(3, 0, 3), harness.rankLeadSays('named', '@Claude #Fable', ''), harness.rankLeadSays('chosen', 'Claude Fable 5.2', 'AI Orchestrator'),
    harness.rankLeadSays('best', 'GPT-6.2 Astra', 5), harness.rankLeadSays('only', 'Grok 4.7', ''), harness.rankSays(8, 8, '#EightVacuums'), harness.rankSays(6, 8, 'EightVacuums'), harness.rankNoneSays('EightVacuums'),
    harness.rankSumSays(5, 8, 'EightVacuums'), harness.rankPlaceSays(1, 8, '1.6', 5), harness.rankNothingSays()];
  for (const s of says) { assert.ok(s && typeof s === 'string', s); assert.ok(!/[@#]/.test(s), s); assert.strictEqual(placeOf(s), null, s); }
  assert.ok(/8/.test(says[0]) && /6/.test(says[0]) && /2/.test(says[0]));
});
test('the ledger is asked to hold the ranking\'s three users: the app, the list, and who goes first as a choice of one', () => {
  const spec = harness.spec(), by = h => spec.users.find(u => u.handle === h);
  assert.deepStrictEqual(by('AIRanking').under, [['AICommands', 1]], 'first of the AI commands, and no longer among the AI apps');
  assert.strictEqual(harness.rankWordSays, undefined, 'no answer says a word asked for it');
  assert.ok(by('RankedThings') && !by('RankedThings').under, 'the list stands alone');
  const lead = by(harness.LEAD[0]);
  assert.deepStrictEqual(lead.under.map(u => u[0]), ['AIHarness', 42179, 33331], 'a field of AI Harness, a choice of one');
  assert.strictEqual(lead.under[0][1], 2, 'beside AI Fallback, and listed before it');
  assert.deepStrictEqual([harness.BORN.rank, harness.BORN.things, harness.BORN.lead], ['airanking', 'rankedthings', 'aiorchestrator']);
  assert.ok(!/(secret|token|password|passcode|api ?key|\bauth\b|credential|private ?key|\bsid\b)/i.test(lead.name + ' ' + lead.handle), 'not a field the editor locks');
});
test('who goes first offers a choice of its own for each AI app: under the field and under its app, named from the handle the app was born with', () => {
  const got = harness.leadOptions([{ id: 3467909, born: 'claude', name: 'Claude' }, { id: 42858, born: 'chatgpt', name: 'Chat GPT' }, { id: 7, born: 'open-router', name: '@Open #Router' }, { id: 0, born: 'nobody', name: 'No id' }, { id: 9, born: '', name: 'No birth' }, null]);
  assert.deepStrictEqual(got.map(o => o.handle), ['ClaudeGoesFirst', 'ChatgptGoesFirst', 'OpenrouterGoesFirst']);
  assert.deepStrictEqual(got.map(o => o.name), ['Claude Goes First', 'Chat GPT Goes First', '@Open #Router Goes First']);
  assert.deepStrictEqual(got[1].under, [['AIOrchestrator', 2], [42858]]);
  for (const o of got) { assert.ok(/^[A-Za-z0-9]{1,55}$/.test(o.handle)); assert.ok(!/[@#]/.test(o.bio), 'what it says of itself references nothing'); assert.ok(!/versions$|models$/i.test(o.handle), 'never read as a list of versions or of models'); }
  assert.deepStrictEqual(harness.leadOptions([]), []);
  assert.deepStrictEqual(harness.leadOptions(null), []);
});
test('the AI commands are a list of their own under the AI apps: the ranking first, then the four that stood among the apps with it', () => {
  const spec = harness.spec(), by = h => spec.users.find(u => u.handle === h);
  assert.deepStrictEqual(harness.COMMANDS_FIRST, ['AIRanking', 'AITeam', 'AIWorkflow', 'CodeSandbox', 'Batch']);
  assert.deepStrictEqual(by('AICommands').under, [['AIApps', 9]], 'the list is placed under the AI apps, after them');
  assert.strictEqual(harness.BORN.commands, 'aicommands');
  harness.COMMANDS_FIRST.forEach((h, i) => {
    assert.deepStrictEqual(by(h).under, [['AICommands', i + 1]], h + ' is born under the commands on a ledger that never held it');
    assert.ok(spec.place.some(p => p[0] === 'AICommands' && p[1] === h && p[2] === i + 1), h + ' is placed under them on a ledger that held it among the apps');
  });
  assert.deepStrictEqual(spec.users.filter(u => (u.under || []).some(x => x[0] === 'AIApps')).map(u => u.handle).sort(), ['AICommands', 'Auto', 'OpenAICompatible', 'OpenRouter'], 'what this file still places among the AI apps');
  assert.ok(!/[@#]/.test(harness.COMMANDS.bio) && /^[A-Za-z0-9]+$/.test(harness.COMMANDS.handle) && !/versions$|models$/i.test(harness.COMMANDS.handle));
  assert.ok(!/\n/.test(harness.COMMANDS.bio), 'one line: the first line is what a list says of itself');
});
test('a ranking referenced with no AI app beside it asks every connected app; a command that only says something beside an app is none', () => {
  const apps = [{ id: 1, service: {} }, { id: 2, auto: true }, { id: 3, all: true }, { id: 9, rank: true, command: true }, { id: 10, batch: true, command: true },
    { id: 11, command: true, asks: 'deep', beside: true }, { id: 12, command: true, emails: true, beside: true }];
  assert.strictEqual(rank.alone(apps, [9], 9), true, '@AIRanking by itself');
  assert.strictEqual(rank.alone(apps, [9, 500, 501], 9), true, 'the things it ranks are users too, and are no AI app');
  assert.strictEqual(rank.alone(apps, [9, 11], 9), true, '@AIRanking @DeepThinking');
  assert.strictEqual(rank.alone(apps, [9, 11, 12], 9), true, 'and with @EmailAnswer in a loop');
  assert.strictEqual(rank.alone(apps, [9, 1], 9), false, 'an AI app is named: it answers');
  assert.strictEqual(rank.alone(apps, [9, 2, 11], 9), false, '@Auto is named beside the command');
  assert.strictEqual(rank.alone(apps, [9, 10], 9), false, '@Batch beside it, as before 13 December');
  assert.strictEqual(rank.alone(apps, [9, 11], 9, 2), false, 'two versions are named: those answer');
});
console.log('rank: ' + n + ' tests passed');
