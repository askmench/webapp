// What people wrote into the forms of the earlier platform (apps/6016312.older.js). Run: MENCH_TEST_PG=<scratch database> node apps/6016312.older.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./6016312.older'); let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

is([make.wordsOf('Bo Miller\n#115594'), make.wordsOf('@77\n#12'), make.wordsOf('Up to 2 people\nand a dog\n;@5\n#12'), make.wordsOf('call @77 first\n#12')], ['Bo Miller', '', 'Up to 2 people\nand a dog', 'call @77 first'], 'the words, and not what an answer leads to, is limited to or names on a line of its own');
is([make.partFor(['text', 'url'], 'https://bo.example/me'), make.partFor(['text', 'url'], 'my page'), make.partFor(['url', 'date'], 'my page'), make.partFor(['text', 'number'], '12')], ['url', 'text', 'url', 'number']);

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), ID = require('../ids'), walk = require('./44328');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), at = h => H[h] || Number(h);
    const under = (up, one, value = null) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [at(up), at(one), value]);
    for (const [h, id, mark, kind] of [['Mention', ID.MENTION, '@', ID.MENTIONS], ['IncludesAny', ID.INCLUDES_ANY, ';@', ID.MENTIONS], ['LeadsTo', ID.NEXT, '#', ID.IDEAS], ['Start', ID.START, '', ID.VIEWS], ['Continue', ID.WENT, '', ID.VIEWS], ['ListIntent', ID.LISTED_INTENT, '', ID.VIEWS], ['Choose', ID.CHOOSE, '', ID.VIEWS]]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await under(kind, id); }
    for (const [h, id] of [['TextAnswer', ID.TEXT], ['NumberAnswer', ID.NUMBER], ['URLAnswer', ID.URL], ['Websites', null], ['Ann', null], ['Bo', null], ['Cy', null], ['Di', null], ['BosPage', null]]) await E(h, id); await under('Websites', 'BosPage', 'https://instagram.example/bo');
    const site = { id: 12274, host: 'site.test' }, who = h => ({ id: H[h], handle: h }), say = async (h, text) => { const r = await pub.writeOne(q, { site, me: who(h), text }); return N(r.id); }, tag = async id => (await q('SELECT hashtag FROM mench.active_intents WHERE id = $1', [id]))[0]?.hashtag;
    const link = (type, by, from, root, value = null) => q('SELECT mench.append(12274, $1, $2, p_entity_in => $1, p_intent_in => $3, p_intent_out => $4, p_value => $5)', [H[by], type, from, root, value]);

    const name = await say('Ann', 'What is your name\n@TextAnswer'), cell = await say('Ann', 'What is your number\n@NumberAnswer'), page = await say('Ann', 'Where can we see you\n@URLAnswer'), both = await say('Ann', 'Say more, or show it\n@TextAnswer\n@URLAnswer');
    const root = await say('Ann', 'A camp of last year\n#' + await tag(name) + '\n#' + await tag(cell) + '\n#' + await tag(page) + '\n#' + await tag(both)), other = await say('Ann', 'A camp of the year before\n#' + await tag(cell));
    const first = await say('Cy', 'Welcome to the camp\n#' + await tag(name)); await link(ID.WENT, 'Bo', first, root);      // a step somebody else wrote, that people went through
    for (const s of [name, cell, page, both]) await link(ID.WENT, 'Bo', s, root); await link(ID.WENT, 'Bo', cell, other); await link(ID.WENT, 'Di', name, root, 'Di of today');
    // brought over in the name of somebody else: only the link says who wrote it. And the first step of a form that nobody began, or that whoever wrote it tried alone
    const brought = async (h, text, step) => { const id = await say('Ann', text); for (const s of [step, step]) await q('SELECT mench.append(12274, $1, $2, p_intent_in => $3, p_intent_out => $4)', [H[h], ID.NEXT, id, s]); return id; };
    await link(ID.WENT, 'Cy', page, root); const long = await brought('Bo', 'Bo of long ago', name), cys = await brought('Cy', 'https://cy.example', page), unused = await say('Ann', 'A camp nobody joined\n#' + await tag(name)), tried = await say('Ann', 'A camp she tried\n#' + await tag(cell) + '\n#' + await tag(page)); await link(ID.WENT, 'Ann', cell, root);
    const early = await say('Bo', 'Bo\n#' + await tag(name)), bo = await say('Bo', 'Bo Miller\n#' + await tag(name)), num = await say('Bo', '6045550100\n#' + await tag(cell)), url1 = await say('Bo', '@BosPage\n#' + await tag(page)), more = await say('Bo', 'https://bo.example/me\n#' + await tag(both));
    const cy = await say('Cy', '6045550122\n#' + await tag(cell)), di = await say('Di', 'Di of then\n#' + await tag(name)), loose = await say('Bo', '604 555 0199'), again = await say('Bo', 'bo miller'), hello = await say('Bo', 'Hello everybody');
    const wait = () => new Promise(r => setTimeout(r, 30)); await wait(); const [{ t: until }] = await q('SELECT now() AS t'); await wait(); const later = await say('Cy', 'What a good question\n#' + await tag(name));

    const Refuse = pub.Refuse, lines = [], it = make({ q, pool, marksOf: walk({ pool, q, pub, LIMITS: [ID.INCLUDES_ANY], OPEN: 'true', IS_FILE: 'false' }).marksOf, limits: [ID.INCLUDES_ANY], Refuse, Say: pub.Say, until, log: l => lines.push(l) }), ann = { ...who('Ann'), admin: true };
    for (const me of [null, who('Bo'), { ...ann, viaKey: true }]) await assert.rejects(it.look(me), /Not yours/);
    const seen = await it.look(ann); is([seen.intents, seen.moved, seen.earlier, seen.closed, seen.alone, seen.left, seen.people], [11, 5, 2, 4, 3, 1, 3], 'five go onto their links, two were answered anew, four have no link to go to, and the step somebody wrote is left');
    await assert.rejects(it.settle(site, ann, 8), /: 11$/, 'as many as they were shown, and no other number'); is(await tag(num) !== undefined, true, 'and nothing is touched before');
    await it.settle(site, ann, 11); for (let i = 0; i < 100 && (await it.look(ann)).run.state === 'running'; i++) await wait();
    const now = await it.look(ann); is([now.run.state, now.run.done, now.run.left, now.intents], ['done', 11, 0, 0]); assert.match(lines[0], /older answers done: 11 of 11/);

    const says = (h, s) => q('SELECT intent_out, value FROM mench.active_links WHERE entity_type = $1 AND entity_in = $2 AND intent_in = $3 ORDER BY intent_out', [ID.WENT, H[h], s]).then(r => r.map(x => [N(x.intent_out), x.value]));
    is([await says('Bo', name), await says('Bo', cell), await says('Bo', page), await says('Bo', both), await says('Di', name), await says('Cy', page), await says('Ann', cell)], [[[root, 'Bo Miller']], [[root, '6045550100'], [other, '6045550100']], [[root, 'https://instagram.example/bo']], [[root, null]], [[root, 'Di of today']], [[root, 'https://cy.example']], [[root, null]]], 'the last answer, on each link of theirs to the step; what is said there already stays');
    is((await q('SELECT entity_out, value FROM mench.active_links WHERE entity_type = $1 AND entity_in = $2 AND intent_in = $3', [ID.LISTED_INTENT, H.Bo, both])).map(r => [N(r.entity_out), r.value]), [[ID.URL, 'https://bo.example/me']], 'a step that asks two things keeps each by itself');
    is((await Promise.all([early, bo, num, url1, more, long, cys].map(tag))).filter(Boolean), [], 'and none of them stands as an intent any more'); is((await q('SELECT count(*)::int AS n FROM mench.active_links WHERE intent_in = ANY($1) OR intent_out = ANY($1)', [[early, bo, num, url1, more]]))[0].n, 0);
    const limited = async id => (await q('SELECT entity_in FROM mench.active_links WHERE intent_in = $1 AND entity_type = $2', [id, ID.INCLUDES_ANY])).map(r => N(r.entity_in));
    is([await limited(cy), await limited(di), await limited(loose), await limited(again), await limited(hello), await limited(later), await limited(first), await limited(unused), await limited(tried)], [[H.Cy], [H.Di], [H.Bo], [H.Bo], [], [], [], [], []], 'the rest is for its writer alone; what is no answer, or is of today, stays as it is');
    is((await q('SELECT body FROM mench.active_intents WHERE id = $1', [cy]))[0].body, '6045550122\n#' + cell + '\n;@' + H.Cy, 'its words say so too'); is(N((await q('SELECT entity_creator AS by FROM mench.active_links WHERE intent_in = $1 AND entity_type = $2', [cy, ID.INCLUDES_ANY]))[0].by), H.Ann, 'written as whoever asked for it'); is([!!await tag(unused), !!await tag(tried)], [true, true], 'and a form nobody began is no answer');
    is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), [], 'and the caches say what the interactions say');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('older answers of forms: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
