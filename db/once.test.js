// What stands on the ledger in an older form is written again as it is written today (db/once.js): contacts, what AI models proposed, and tasks from before +@ gave one.
// On a real ledger, in the scratch PostgreSQL database named in MENCH_TEST_PG (it is emptied). Run: node db/once.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), once = require('./once'), sitekey = require('../sitekey'), ID = require('../ids');
const N = Number, sql = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), SITE = 12274, OLD = '2026-12-02T10:00:00.000001Z';

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (text, args) => (await pool.query(text, args)).rows, one = async (text, ...args) => (await q(text, args))[0];
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(sql(f));
    const add = async (by, type, c = {}) => N((await one(`SELECT mench.append_via(0, $1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_num => $7, p_value => $8, p_voids => $9, p_id => $10, p_time => $11) AS id`,
      SITE, by, type, c.ui ?? null, c.uo ?? null, c.pi ?? null, c.num ?? null, c.v ?? null, c.voids ?? null, c.id ?? null, c.time ?? OLD)).id), entity = async (h, id) => { const u = await add(SITE, ID.ENTITY, { id, v: '@' + h + '\n\n' + h }); return u; };
    await q(`SELECT setval('mench.chains_id_seq', 9000000)`);
    for (const [h, id, kind] of [['EmailAddress', ID.EMAIL], ['Phone', ID.PHONE], ['Mention', ID.MENTION, ID.MENTIONS], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS], ['EntityInclude', ID.ENTITY_INCLUDE, ID.MENTIONS], ['AdminEntity', ID.GRANT, ID.MENTIONS]]) {
      if (!(await one('SELECT 1 FROM mench.entities WHERE id = $1', id))) await entity(h, id); if (kind && !(await one('SELECT 1 FROM mench.links WHERE entity_in = $1 AND entity_out = $2', kind, id))) await add(SITE, ID.INCLUDE, { ui: kind, uo: id }); }
    const active = await entity('Active'), todo = await entity('todo'), room = await entity('Room'), list = await entity('PMSActions'), conn = await entity('Conn'), who = {};
    for (const h of ['Ann', 'Ben', 'Cy']) { who[h] = await entity(h); await add(SITE, ID.INCLUDE, { ui: active, uo: who[h] }); } const { Ann, Ben, Cy } = who;
    const right = async () => (await q('SELECT cache FROM mench.compare() WHERE held <> same OR lacks + extra + differ > 0')).map(r => r.cache), at = async id => (await one(`SELECT creator, time FROM mench.chains WHERE id = $1`, id));

    // Ann had her number first and as she typed it, then a second email; Ben has the same number in its plain form; Cy's is no number at all
    const say = (ui, uo, v) => add(uo, ID.INCLUDE, { ui, uo, v }); await say(ID.PHONE, Ann, '604 555 0142'); await say(ID.PHONE, Ben, '+16045550142'); await say(ID.PHONE, Cy, 'ask me'); await say(ID.PHONE, Cy, '+16045550199'); await say(ID.EMAIL, Ann, 'Ann@Example.COM'); await say(ID.EMAIL, Ann, 'ann@new.example');
    const kept = async f => (await q(`SELECT l.entity_out AS who, l.value FROM mench.links l WHERE l.entity_in = $1 ORDER BY l.id`, [f])).map(r => N(r.who) + ' ' + r.value), plain = (f, t) => (f === ID.EMAIL ? sitekey.email : sitekey.phone)(t);
    assert.deepStrictEqual(await once.contacts(pool, plain), { done: 2, odd: 1 });
    assert.deepStrictEqual([await kept(ID.PHONE), await kept(ID.EMAIL)], [[Cy + ' ask me', Cy + ' +16045550199', Ann + ' +16045550142', Ben + ' +16045550142'], [Ann + ' ann@example.com', Ann + ' ann@new.example']], 'she is still the first who had it, and her newest email is still her newest');
    const mine = await one(`SELECT id FROM mench.links WHERE entity_in = $1 AND entity_out = $2`, ID.PHONE, Ann), was = await at(mine.id); assert.deepStrictEqual([N(was.creator), was.time.toISOString()], [Ann, new Date(OLD).toISOString()], 'by whom, and when, as before');
    assert.deepStrictEqual([await once.contacts(pool, plain), await right()], [{ done: 0, odd: 1 }, []], 'a second start finds nothing to do');

    // what a model proposed: one in the older words, one in those of today. Both are written again, in their order
    const blind = async (l, t) => sitekey.blind({ index: Buffer.alloc(32, 3) }, l, t), note = async (num, v) => add(Ann, ID.INCLUDE, { ui: list, uo: conn, num, v: JSON.stringify(v) });
    await note(await blind(list, 'post:55'), { v: 1, i: 1, post: 55, says: 'Send it', by: { user: 3 } }); await note(await blind(list, 'intent:56'), { v: 1, i: 1, intent: 56, says: 'Send that' });
    assert.strictEqual(await once.proposals(pool, { list, blind }), 1); const notes = await q('SELECT num, value FROM mench.links WHERE entity_in = $1 ORDER BY id', [list]);
    assert.deepStrictEqual(notes.map(r => [r.num, JSON.parse(r.value)]), [[await blind(list, 'intent:55'), { v: 1, i: 1, intent: 55, says: 'Send it', by: { entity: 3 } }], [await blind(list, 'intent:56'), { v: 1, i: 1, intent: 56, says: 'Send that' }]]);
    assert.deepStrictEqual([await once.proposals(pool, { list, blind }), await once.proposals(pool, { list: 0, blind })], [0, 0]);

    // tasks. refs: [the mark, whom], each a line of its own under the title
    const TYPE = { '@': ID.MENTION, ';@': ID.INCLUDES_ANY, '+@': ID.ENTITY_INCLUDE, '_@': ID.GRANT }; let n = 0;
    const task = async (by, title, refs) => { const id = await add(by, ID.INTENT, { v: '#T' + (++n) + '\n' + title + '\n' + refs.map(([m, x]) => m + x).join('\n') }); let k = 0; for (const [m, x] of refs) await add(by, TYPE[m], { ui: x, pi: id, num: ++k }); return id; };
    const own = await task(Ann, 'mine', [[';@', Ann], ['@', todo], ['@', room]]), other = await task(Ann, 'for Ben', [[';@', Ben], ['@', todo]]), both = await task(Ann, 'for both', [['@', todo], [';@', Ann], [';@', Ben]]), said = await task(Ann, 'ask @' + Cy + ' for it', [['@', Cy], ['@', todo]]);
    const fine = await task(Ann, 'given', [['+@', Ben], [';@', Ann], ['@', todo]]), free = await task(Ann, 'nobody', [['@', todo], ['@', room]]), brought = await task(conn, 'brought in', [[';@', Ben], ['@', todo]]), before = await entity('UnassignedTasks'), since = await task(Ann, 'since', [[';@', Ben], ['@', todo]]);
    const is = async id => { const [p] = await q('SELECT hashtag, body, creator FROM mench.intents WHERE id = $1', [id]); return p.body + ' | ' + (await q('SELECT type, entity_in FROM mench.links WHERE intent_in = $1 ORDER BY num, id', [id])).map(l => Object.keys(TYPE).find(m => TYPE[m] === N(l.type)) + N(l.entity_in)).join(' '); };
    const same = await Promise.all([fine, free, brought, since].map(is)), limit = await one(`SELECT id FROM mench.links WHERE intent_in = $1 AND entity_in = $2`, other, Ben), given = { todo, before, members: [active], puts: Object.values(TYPE), limits: [ID.INCLUDES_ANY] };
    assert.strictEqual(await once.tasks(pool, given), 4);
    assert.deepStrictEqual([await is(own), await is(other), await is(both), await is(said)], [
      `mine\n;@${Ann}\n@${todo}\n@${room}\n+@${Ann} | ;@${Ann} @${todo} @${room} +@${Ann}`,
      `for Ben\n+@${Ben}\n@${todo}\n;@${Ann} | +@${Ben} @${todo} ;@${Ann}`,
      `for both\n@${todo}\n;@${Ann}\n+@${Ben}\n+@${Ann} | @${todo} ;@${Ann} +@${Ben} +@${Ann}`,
      `ask +@${Cy} for it\n@${Cy}\n@${todo} | +@${Cy} @${todo}`], 'whoever was named has it, and a closed one stays closed');
    assert.deepStrictEqual([await Promise.all([fine, free, brought, since].map(is)), await right()], [same, []], 'the others stand as they stood');
    const [now] = await q(`SELECT c.voids, c.creator FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.intent_in = $1 AND l.type = $2`, [other, ID.ENTITY_INCLUDE]); assert.deepStrictEqual([N(now.voids), N(now.creator)], [N(limit.id), Ann], 'and what names Ben takes the place of what named him: nobody is told a second time');
    assert.deepStrictEqual([await once.tasks(pool, given), await once.tasks(pool, { ...given, before: 0 })], [0, 0]);

    // all of it at one start, and what it says of it
    await say(ID.PHONE, Cy, '(604) 555-0111'); const lines = []; await once(pool, { plain, proposed: { list, blind }, given, log: x => lines.push(x) });
    assert.deepStrictEqual(lines, ['1 email addresses and phone numbers stand in their plain form now; 1 are neither, and stay as they are']); await q('SELECT mench.rebuild()'); assert.deepStrictEqual(await right(), []);
    console.log('once: contacts, proposals and tasks from before stand as they are written today: all passed');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e); process.exitCode = 1; }); else console.log('once: name a scratch database in MENCH_TEST_PG to run this test');
