// Two changes of one text that began from the same words (merge.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), { merge, onTop } = require('./merge'), t = (...lines) => lines.join('\n');
const WAS = t('Clean the loft', '', 'Bring the linen.', 'The key is in the box.', '@Tasks', '@DueDate 2027-01-05', '@CleanVancouver');

test('what each changed stands where they changed different lines', () => {
  const theirs = WAS.replace('2027-01-05', '2027-01-07'), mine = WAS.replace('Bring the linen.', 'Bring the linen and two towels.');
  assert.deepStrictEqual(merge(WAS, theirs, mine), { text: t('Clean the loft', '', 'Bring the linen and two towels.', 'The key is in the box.', '@Tasks', '@DueDate 2027-01-07', '@CleanVancouver') });
  assert.deepStrictEqual(merge(WAS, mine, theirs), merge(WAS, theirs, mine), 'whoever of them comes first');
  assert.deepStrictEqual(merge(WAS, WAS.replace('\n@CleanVancouver', ''), mine), { text: mine.replace('\n@CleanVancouver', '') }, 'a line that was taken out stays out');
});
test('one that changed nothing, or the same as the other, leaves what stands', () => {
  const theirs = WAS.replace('box', 'drawer'); for (const mine of [WAS, theirs]) assert.deepStrictEqual(merge(WAS, theirs, mine), { text: theirs }); assert.deepStrictEqual(merge(WAS, WAS, theirs), { text: theirs });
  assert.deepStrictEqual(merge(WAS, theirs, theirs.replace('@DueDate 2027-01-05', '@DueDate 2027-01-09')), { text: theirs.replace('2027-01-05', '2027-01-09') }, 'both changed one line in the same way, and one of them another as well');
});
test('lines that both added at one place stand one after the other', () => {
  assert.deepStrictEqual(merge('A list', 'A list\n#One', 'A list\n#Two'), { text: 'A list\n#One\n#Two' }); assert.deepStrictEqual(merge('', 'x', 'y'), { apart: [{ theirs: 'x', mine: 'y' }] }, 'a text that was empty is a line of its own');
});
test('a line that one added beside one the other changed stands beside it', () => {
  assert.deepStrictEqual(merge('a\nb', 'a\nnew\nb', 'A\nb'), { text: 'A\nnew\nb' }); assert.deepStrictEqual(merge('a\nb', 'a\nB', 'a\nnew\nb'), { text: 'a\nnew\nB' }); assert.deepStrictEqual(merge(WAS, WAS + '\n;@Ana', WAS.replace('@CleanVancouver', '@CleanWhistler')), { text: WAS.replace('@CleanVancouver', '@CleanWhistler') + '\n;@Ana' });
});
test('where both changed the same lines they are said, and nothing else is', () => {
  const theirs = WAS.replace('2027-01-05', '2027-01-07').replace('Bring the linen.', 'Bring clean linen.'), mine = WAS.replace('2027-01-05', '2027-01-09').replace('The key is in the box.', 'The key is under the mat.');
  assert.deepStrictEqual(merge(WAS, theirs, mine), { apart: [{ theirs: '@DueDate 2027-01-07', mine: '@DueDate 2027-01-09' }] }, 'and lines that stand side by side are one thing each');
  assert.deepStrictEqual(merge('a\nb\nc', 'x\ny\nc', 'z\nc'), { apart: [{ theirs: 'x\ny', mine: 'z' }] });
  assert.deepStrictEqual(merge('a\nb', 'a', 'a\nc'), { apart: [{ theirs: '', mine: 'c' }] }, 'one took out what the other changed');
});
test('any two changes of a text come to an end, and hold every line that only one of them wrote', () => {
  let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n, change = (lines, name) => { const out = [...lines]; for (let i = 0; i < 3; i++) { const at = rnd(out.length + 1), how = rnd(3); if (how === 0) out.splice(at, 0, name + rnd(1e6)); else if (how === 1) out.splice(at, 1); else if (at < out.length) out[at] = name + rnd(1e6); } return out; };
  for (let n = 0; n < 2000; n++) { const was = Array.from({ length: rnd(9) + 1 }, (_, i) => (rnd(4) ? 'line ' + i : '')), b = change(was, 'theirs '), c = change(was, 'mine '), m = merge(t(...was), t(...b), t(...c)), all = m.apart ? m.apart.map(x => x.theirs + '\n' + x.mine).join('\n') : m.text; if (!m.apart) for (const l of [...b, ...c]) if (/^(theirs|mine) /.test(l)) assert.ok(all.split('\n').includes(l), JSON.stringify([was, b, c, m])); }
  const long = Array.from({ length: 3000 }, (_, i) => 'line ' + i).join('\n'); assert.deepStrictEqual(merge(long, long + '\na', 'b\n' + long), { apart: [{ theirs: long + '\na', mine: 'b\n' + long }] }, 'one that is too long is shown whole');
});
test('with nobody in between nothing is read a second time, and what nobody says they began from is written as it is', async () => {
  const run = async () => { throw new Error('nothing is asked'); }, now = () => { throw new Error('nor read'); }; assert.deepStrictEqual([await onTop(run, { id: 1 }, 5, {}, now, { text: 'x' }), await onTop(run, { id: 1 }, 5, { from: 7, was: 'x' }, now, { text: 'x' })], [{ v: undefined }, { v: 7 }]);
  const stands = async sql => (/active_entities/.test(sql) ? [] : /active_intents/.test(sql) ? [{ version: '7' }] : assert.fail(sql)); for (const from of [7, '7', 9]) assert.deepStrictEqual(await onTop(stands, { id: 1 }, 5, { from, was: { text: 'a' } }, now, { text: 'x' }), { v: Number(from) });
});
if (process.env.MENCH_TEST_PG) test('on a Mench: two who began from the same words of an intent, or of an entity', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), run = async (sql, args) => (await pool.query(sql, args)).rows, pub = require('./publish'), mench = require('./interactions'), { MENTION, MENTIONS, NEXT, IDEAS, ENTITY } = require('./ids');
  try {
    await run('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await run(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const E = async (h, id = null, mark = '') => Number((await run(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id); for (const [h, id, kind, mark] of [['Mention', MENTION, MENTIONS, '@'], ['LeadsTo', NEXT, IDEAS, '#']]) { await E(h, id, mark); await run(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); }
    const ann = { id: await E('Ann'), handle: 'Ann', admin: true }, bo = { id: await E('Bo'), handle: 'Bo', admin: true }, site = { id: ann.id }, begun = t('The loft', 'The key is in the box.', 'Two towels.'), made = await pub.writeOne(run, { site, me: ann, text: begun });
    const stands = async () => { const [p] = await mench.intents(run, { id: made.id }, 'version, body'); return { v: Number(p.version), text: p.body }; }, from = (await stands()).v, write = (me, text, begins) => pub.writeOne(run, { site, me, text, edit: made.id, begins }), had = { from, was: { text: begun } }, top = (me, text, more) => onTop(run, me, made.id, { ...had, ...more }, stands, { text });
    await write(bo, t('The loft', 'The key is under the mat.', 'Two towels.'), from); const second = (await stands()).v, own = t('The loft', 'The key is in the box.', 'Three towels.');
    await assert.rejects(write(ann, own, from), e => e instanceof pub.Moved && e instanceof pub.Say, 'nothing is written on top of an interaction that stands no more'); assert.strictEqual((await stands()).v, second);
    const on = await top(ann, own); assert.deepStrictEqual(on, { v: second, texts: { text: t('The loft', 'The key is under the mat.', 'Three towels.') } }); await write(ann, on.texts.text, on.v); const third = (await stands()).v; assert.strictEqual((await stands()).text, on.texts.text);
    const { newer } = await top(bo, t('The loft', 'The key is with Bo.', 'Two towels.')); assert.deepStrictEqual([newer.v, newer.by, newer.own, newer.apart, Date.now() - Date.parse(newer.at) < 60000], [third, { id: ann.id, handle: 'Ann', name: 'Ann' }, false, [{ field: 'text', theirs: 'The key is under the mat.', mine: 'The key is with Bo.' }], true]);
    for (const [say, text] of [['mine', 'The key is with Bo.'], ['theirs', 'The key is under the mat.']]) assert.deepStrictEqual(await top(bo, t('The loft', 'The key is with Bo.', 'Two towels.'), { seen: third, stands: say }), { v: third, texts: { text: t('The loft', text, 'Three towels.') } }, 'the rest of both is kept either way');
    for (const says of [{ seen: second, stands: 'mine' }, { seen: third, stands: 'both' }]) assert.ok((await top(bo, t('The loft', 'Lost.', 'Two towels.'), says)).newer, 'a yes to what they were not shown is none'); assert.strictEqual((await top(ann, t('The loft', 'Lost.', 'Two towels.'))).newer.own, true, 'one that they wrote themselves, in another window');
    assert.deepStrictEqual([await onTop(run, bo, made.id, had, () => null, { text: 'x' }), await onTop(run, bo, made.id, had, () => ({ v: second, text: 'x' }), { text: 'x' })], [{}, { v: -1 }], 'not theirs to change, and changed once more between two looks');
    // an entity: each of its texts by itself
    const [cy] = [await E('Cy')], [e] = await mench.entities(run, { id: cy }, 'version'), was = { handle: 'Cy', name: 'Cy', bio: '' }; await mench.write(run, site.id, bo.id, ENTITY, { entity_in: cy, value: '@Cy\n\nCy Two\nCleans homes.', replaces: e.version }); const now = { handle: 'Cy', name: 'Cy Two', bio: 'Cleans homes.' }, by = (mine, more) => onTop(run, ann, cy, { from: e.version, was, ...more }, () => now, mine);
    assert.deepStrictEqual((await by({ ...was, handle: 'CyC' })).texts, { handle: 'CyC', name: 'Cy Two', bio: 'Cleans homes.' }); const two = (await by({ ...was, name: 'Cyrus', bio: 'Sings.' })).newer; assert.deepStrictEqual(two.apart, [{ field: 'name', theirs: 'Cy Two', mine: 'Cyrus' }, { field: 'bio', theirs: 'Cleans homes.', mine: 'Sings.' }]);
    assert.deepStrictEqual((await by({ ...was, name: 'Cyrus' }, { seen: two.v, stands: 'mine' })).texts, { handle: 'Cy', name: 'Cyrus', bio: 'Cleans homes.' });
  } finally { await run('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
