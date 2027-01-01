'use strict';
// App 3904406 on mench.com: Loops. What is tied together, as it is read and put right: on a Mench of its own (MENCH_TEST_PG).  What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./3904406.tied');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
is([make.LISTS.about, make.SAID.of(make.SAID.wrong)], ['IsAbout', 'wrong']);

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what is tied: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann wrote a review and Bo a message; Cy has nothing to do with either, and Di may change any intent
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); require('../memory').forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8) AS id', [by, type, c.ei || null, c.eo || null, c.pi || null, c.po || null, c.n || null, c.v || null]))[0].id);
    const under = (up, one, num = null) => add(12274, ID.INCLUDE, { ei: H[up] || up, eo: H[one] || one, n: num });
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['Reply', ID.REPLY, ID.IDEAS, '+#'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#'], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS, '']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of [...Object.values(make.LISTS), 'PMSObjects', 'KindsOfThings', 'Ann', 'Bo', 'Cy', 'Di', 'Dirty', 'Vancouver', 'SaidAgain', 'SentFromThis']) await E(h);
    await E('Invoices', null, '', 'Invoices and Bills'); await E('Numbers', null, '', 'Phone Numbers'); await under('PMSObjects', 'Invoices', 1); await under('KindsOfThings', 'Numbers', 1); await under('FirstSaidIn', 'SaidAgain'); await under('SentFromTemplate', 'SentFromThis');
    const P = {}, intent = async (by, tag, body, only = '') => { const id = P[tag] = await add(H[by], ID.INTENT, { v: '#' + tag + '\n' + body }); if (only) await add(H[by], ID.INCLUDES_ANY, { ei: H[only], pi: id }); return id; }, tie = (list, pi, c) => add(H.Cy, ID.LISTED_INTENT, { eo: H[make.LISTS[list]], pi: P[pi], ...c });
    await intent('Ann', 'Review', 'Not clean'); await intent('Bo', 'Message', 'The bathroom is dirty'); await intent('Bo', 'Closed', 'For Bo alone', 'Bo'); await intent('Ann', 'Template', 'Here are your codes'); await intent('Cy', 'Answer', 'A city by the sea');
    const first = await tie('first', 'Review', { ei: H.Dirty, po: P.Message }); await tie('first', 'Review', { ei: H.Vancouver }); const about = await tie('about', 'Review', { ei: H.Vancouver }); await tie('about', 'Closed', { ei: H.Vancouver }); await tie('about', 'Answer', { ei: H.Vancouver }); await tie('about', 'Template', {}); const sent = await tie('template', 'Message', { po: P.Template });
    const open = id => `(NOT EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = p.id AND g.entity_type = ${ID.INCLUDES_ANY})${id ? ` OR p.entity_creator = ${Number(id)}` : ''})`, tied = make({ q, born, readable: open }), me = h => ({ id: H[h], handle: h }), site = { id: 12274 }, says = (l, id) => l.map(x => x.name + ': ' + x.of.map(y => (y.why ? y.why + ' ' : '') + (y.tag || y.h) + (id && y.id ? ' *' : '')).join(', '));

    // what the page of an intent says, at either end, and who may take a link of it off
    is(says(await tied.of(null, P.Review), true), ['FirstSaidIn: Dirty Message', 'IsAbout: Vancouver'], 'what nobody had written of before is no link, and a visitor takes nothing off'); is(says(await tied.of(me('Ann'), P.Review, { mine: true }), true), ['FirstSaidIn: Dirty Message *', 'IsAbout: Vancouver *']);
    is(says(await tied.of(me('Bo'), P.Review), true), ['FirstSaidIn: Dirty Message *', 'IsAbout: Vancouver'], 'whoever wrote the other end may too'); is(says(await tied.of(null, P.Message)), ['SentFromTemplate: Template', 'SaidAgain: Dirty Review']);

    // what an AI model is told of several, in their order: of the other end only what says something of them
    const told = async (ids, ...more) => (await tied.among(ids.map(t => P[t]), 20, ...more)).map(r => [Object.keys(P).find(t => P[t] === r.near), r.list, Object.keys(H).find(h => H[h] === r.whom) || '', Object.keys(P).find(t => P[t] === r.at) || ''].join(' ').trim());
    is(await told(['Message', 'Review', 'Template']), ['Message SentFromTemplate  Template', 'Message SaidAgain Dirty Review', 'Review FirstSaidIn Dirty Message', 'Review IsAbout Vancouver'], 'a template is not told its messages, nor what was only looked at');
    const k = await tied.lists(); is((await tied.about(H.Vancouver, [k.about], 9)).sort((a, b) => a - b), [P.Review, P.Closed, P.Answer].sort((a, b) => a - b)); is(await tied.about(H.Vancouver, [], 9), []);
    is([...(await tied.aboutThese(me('Ann'), [H.Vancouver, H.Dirty]))].map(([id, l]) => [id, l.map(x => x.tag)]), [[H.Vancouver, ['Answer', 'Review']]], 'and only what its reader may read');
    is([await tied.worksOn(['bill', 'paid']), await tied.worksOn(['phone', 'numbers']), await tied.worksOn(['phone'])], [{ list: k.works, kinds: [H.Invoices], rest: ['paid'] }, { list: k.works, kinds: [H.Numbers], rest: [] }, null]);

    // one that is not right
    await assert.rejects(() => tied.off(site, null, { link: about }), pub.Refuse); await assert.rejects(() => tied.off(site, me('Cy'), { link: about }), pub.Refuse); await assert.rejects(() => tied.off(site, me('Ann'), { link: 1 }), pub.Say); await assert.rejects(() => tied.off(site, me('Ann'), {}), pub.Say); n += 4;
    is(await tied.off(site, me('Ann'), { link: about }), { ok: true }); is(await tied.off(site, me('Bo'), { link: first }), { ok: true }); is(await tied.off(site, { ...me('Di'), powers: ['maychangeintents'] }, { link: sent }), { ok: true }); await assert.rejects(() => tied.off(site, me('Ann'), { link: about }), pub.Say, 'it is there no more'); n++;
    is([await tied.of(me('Ann'), P.Review), await told(['Review', 'Message'])], [[], []]); is((await tied.wrong(me('Ann'))).map(x => [x.title, x.name, x.whom === H.Dirty ? 'Dirty' : '', x.at ? 'at an intent' : '']), [['The bathroom is dirty', 'Here are your codes', '', 'at an intent'], ['Not clean', 'The bathroom is dirty', 'Dirty', 'at an intent'], ['Not clean', 'Vancouver', '', '']], 'what was taken off, the newest first');
    is((await q(`SELECT l.entity_in, l.intent_out, l.value, l.entity_creator AS by FROM mench.active_links l WHERE l.intent_in = $1 AND l.value IS NOT NULL ORDER BY l.id`, [P.Review])).map(l => [N(l.entity_in) || 0, l.intent_out, l.value, N(l.by)]), [[0, null, make.SAID.wrong, H.Ann], [H.Dirty, null, make.SAID.wrong, H.Bo]], 'each stands on its list still, as one that was looked at');
    is((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), [], 'and the caches say what the interactions say');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
