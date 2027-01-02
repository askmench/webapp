// How a number is worked out from others: sums.js. What Mench is, in full: https://mench.com/about
// Run: node sums.test.js. With MENCH_TEST_PG naming a scratch database (postgres://…, everything under mench in it is dropped), a sum is changed on a real Mench too.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), test = require('node:test'), url = process.env.MENCH_TEST_PG, { read, of, parts, said, linesOf } = require('./sums');
const at = (words, values) => { const s = read(words); assert.strictEqual(s.error, '', words); return of(s, values); };
test('a line is worked out as somebody reads it: × and ÷ before + and −, brackets first, and a number with a percent is its hundredth', () => {
  const v = { a: 10, b: 4, c: 2 };
  for (const [words, is] of [['@a + @b × @c', 18], ['(@a + @b) × @c', 28], ['@a − @b − @c', 4], ['@a - @b / @c', 8], ['@a * 3%', 0.3], ['1,200.50 + @a', 1210.5], ['−@b + @a', 6], ['@a ÷ @b ÷ @c', 1.25], ['@A.', 10], ['@a − (@b − @c)', 8]]) assert.ok(Math.abs(at(words, v) - is) < 1e-9, words);
});
test('a number that is not known makes none of it, and what stands after "or" counts then; nothing is divided by nothing', () => {
  const words = '@sub, or @fare + @clean, or @paid − @tax';
  assert.deepStrictEqual([at(words, { sub: 0, fare: 5, clean: 1 }), at(words, { sub: null, fare: 5, clean: 1 }), at(words, { fare: 5, paid: 9, tax: 2 }), at(words, { paid: 9 }), at('@a ÷ @b', { a: 1, b: 0 })], [0, 6, 7, null, null]);
});
test('what is not understood is named, and the line says which numbers it rests on', () => {
  assert.deepStrictEqual(['@a + ', '@a @b', '(@a + 1', '@a & @b', '', '@a + or 2', '@a = 3'].map(w => read(w).error !== ''), Array(7).fill(true)); assert.strictEqual(read('@a & @b').error, '&'); assert.deepStrictEqual([...read('@Rent × 2 + @rent − @Hydro').names], ['rent', 'hydro']);
});
test('it is said again in words or in numbers, what is left empty goes with its sign, and each part can stand by itself', () => {
  const s = read('@income × @share * @rate'), names = { income: '$1,200', share: '', rate: '2.5%' }; assert.strictEqual(said(s, h => names[h]), '$1,200 × 2.5%'); assert.strictEqual(said(read('@a - (@b + 2) / 3, or @c'), h => h.toUpperCase()), 'A − (B + 2) ÷ 3, or C');
  const left = read('@in − @rent − (@hydro + 5) − 40 × @stays'); assert.deepStrictEqual(parts(left, { in: 900, rent: 500, hydro: 60, stays: 3 }).map(p => [said(p.node, h => h), p.value]), [['in', 900], ['rent', -500], ['hydro', -60], ['5', -5], ['40 × stays', -120]]);
});
test('the lines of a skill that work something out are found by the sign after the name they begin with, and nothing else is', () => {
  assert.deepStrictEqual(linesOf('- @Left = @In − @Out\nwhat @Left is = no line\n* @B=2 × @C\n@D = 3\n- @E is 4'), [{ of: 'left', words: '@In − @Out' }, { of: 'b', words: '2 × @C' }, { of: 'd', words: '3' }]);
});
test('on a real database: a sum is followed as its skill changes, by what its numbers are called that day; what was settled before is as it was worked out then; and a change that breaks it is not taken', { skip: !url }, async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('./interactions'), pub = require('./publish'), born = require('./born'), ID = require('./ids'), S = require('./skills'), N = Number, U = {}, was = new Map(S.declared);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8')); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    if (!(await mench.entities(q, { id: ID.MENTION }, 'id')).length) await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@Mention\\n@\\nMention')`, [ID.MENTION]); await mench.write(q, 12274, 12274, ID.INCLUDE, { entity_in: ID.MENTIONS, entity_out: ID.MENTION });
    for (const h of ['Skill', 'MENCH', 'Left', 'Paid', 'Rent', 'Stays', 'Other']) U[h] = N(await born.idOf(q, h)) || await mench.write(q, 12274, 12274, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h + ' by name' }) });
    S.declared.clear(); const logs = [], site = { id: 12274, host: 'mench.test' }, me = { id: 12274, admin: true }, sums = S.reads({ WorkItOut: { sums: { Left: 'Paid, Rent, Stays, Extra' } } }), v = { Paid: 1000, Rent: 300, Stays: 2 }, text = line => 'Work it out\nWhen it is asked for\n\n' + line + '\n\nMore words.\n\n@Skill\n@MENCH';
    pub.editWith({ check: (id, parsed) => S.refusal(id, parsed), changed: id => S.changed(id) }); const made = await pub.publish(pool, q, { site, me, text: text('- @Left = @Paid − @Rent'), hashtag: 'WorkItOut', language: 'en', trusted: true }), put = line => pub.publish(pool, q, { site, me, text: text(line), edit: N(made.id), language: 'en', trusted: true });
    await S.start({ q, pub, by: async () => [12274], log: l => logs.push(l), every: 1e9 }); assert.deepStrictEqual([sums.sum('WorkItOut', 'Left', v), sums.formula('WorkItOut', 'Left')], [700, 'Paid by name − Rent by name']);
    // one of its numbers goes by another handle and name from now on
    await new Promise(r => setTimeout(r, 20)); const then = Date.now(); await new Promise(r => setTimeout(r, 20)); const [u] = await mench.entities(q, { id: U.Rent }, 'version'); await mench.write(q, 12274, 12274, ID.ENTITY, { entity_in: U.Rent, value: mench.entityOf({ handle: 'Lease', name: 'The lease' }), replaces: N(u.version) }); await S.again(); assert.deepStrictEqual([sums.sum('WorkItOut', 'Left', v), sums.formula('WorkItOut', 'Left')], [700, 'Paid by name − The lease']);
    await put('- @Left = @Paid × 90% − @Lease − 40 × @Stays'); await S.changed(N(made.id)); assert.deepStrictEqual([sums.sum('WorkItOut', 'Left', v), sums.sum('WorkItOut', 'Left', v, { at: then }), sums.sum('WorkItOut', 'Left', v, { at: 5 }), sums.sum('WorkItOut', 'Left', v, { at: Date.now() + 9e6 })], [520, 700, 700, 520]); assert.deepStrictEqual(sums.parts('WorkItOut', 'Left', v), [{ says: 'Paid by name × 90%', of: undefined, value: 900 }, { says: 'The lease', of: 'rent', value: -300 }, { says: '40 × Stays by name', of: undefined, value: -80 }]);
    assert.strictEqual(sums.worked('WorkItOut', 'Left', v, (h, n) => h + ':' + n), 'paid:1000 × 90% − rent:300 − 40 × stays:2');
    for (const [line, why] of [['- @Left = @Paid − @Other', /can name @Paid, @Lease, @Stays, @Extra, and nothing else/], ['- @Paid = 3', /how @Left is worked out/], ['- @Left = @Paid &', /not understood: &/]]) await assert.rejects(put(line), e => e instanceof pub.Say && why.test(e.message), line); assert.strictEqual(sums.sum('WorkItOut', 'Left', v), 520);
    // a change of the code may name a number whose entity is laid at the same start, right before it
    await mench.write(q, 12274, 12274, ID.ENTITY, { value: mench.entityOf({ handle: 'Extra', name: 'Extra' }) }); born.forget(); assert.strictEqual(await S.sayAnew({ pool, q, pub, site, by: '', changes: [{ intent: 'WorkItOut', was: '− 40 × @Stays', now: '+ @Extra − 40 × @Stays', by: '' }], log: l => logs.push(l) }), 1, logs.join('\n')); await S.again(); assert.strictEqual(sums.sum('WorkItOut', 'Left', { ...v, Extra: 7 }), 527); await put('- @Left = @Paid × 90% − @Lease − 40 × @Stays'); await S.changed(N(made.id));
    // one that came some other way, and cannot be worked out: the newest that can is read in its place, and that is said
    const [p] = await mench.intents(q, { id: N(made.id) }, 'version, body'); await mench.write(q, 12274, 12274, ID.INTENT, { intent_in: N(made.id), value: '#WorkItOut\n' + String(p.body).replace('= ', '= & '), replaces: N(p.version) }); await S.again(); assert.strictEqual(sums.sum('WorkItOut', 'Left', v), 520); assert.ok(S.health().troubles.length === 1 && logs.some(l => /WorkItOut is read as it was before its last change/.test(l)), logs.join('\n'));
  } finally { S.declared.clear(); for (const [k, x] of was) S.declared.set(k, x); await pool.end(); }
});
