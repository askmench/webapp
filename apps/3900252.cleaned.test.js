'use strict';
// App 3900252 on mench.com: Reviews. Whose cleaning a review is of: by hand, and on a Mench of its own (MENCH_TEST_PG).  What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./3900252.cleaned'), { nextStay, didIt, openly } = make;
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// who comes next, who did it, and what a guest wrote for everybody
{ const stays = [{ id: 1, in: '2026-12-06', taken: true }, { id: 2, in: '2026-12-10', taken: false }, { id: 3, in: '2026-12-10', taken: true }, { id: 4, in: '2026-12-14', taken: true }], next = (day, own = []) => (nextStay(stays, { day, own }) || {}).id;
  is([next('2026-12-10', [1]), next('2026-12-10', [3]), next('2026-12-11'), next('2026-12-06', [1]), next('2026-12-15')], [3, 4, 4, 3, undefined], 'on the day of the cleaning or after it, one that goes ahead, and never the one it was the cleaning of');
  is([didIt([5, 6], new Set([6, 9])), didIt([5], new Set([9])), didIt([5, 6], new Set([9])), didIt([], new Set([9]))], [[6], [5], [], []], 'of several, whoever worked on it; and nobody where none of them did');
  is([openly('Lovely.\n\nPrivate feedback: the tap drips\n\nand the door', ['Private feedback:']), openly('Private feedback: x', ['Private feedback:']), openly('Said in private feedback: no', ['Private feedback:', '']), openly('Alles gut\nNur für Sie: x', ['Private feedback:', 'Nur für Sie:'])], ['Lovely.', '', 'Said in private feedback: no', 'Alles gut']); }

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('whose cleaning a review is of: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the homes and gives the cleanings; Bo and Cy clean; Di has nothing to do with them
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8) AS id', [by, type, c.ei, c.eo, c.pi, c.po, c.v, c.d]))[0].id), under = (up, one, v = null, by = 12274) => add(by, ID.INCLUDE, { ei: H[up] || up, eo: H[one] || one, v });
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['AdminEntity', ID.GRANT, ID.MENTIONS, '_@'], ['EntityInclude', ID.ENTITY_INCLUDE, ID.MENTIONS, '+@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['Reply', ID.REPLY, ID.IDEAS, '+#'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['CleanedBy', 'CleanedBeforeTheStay', 'StarsAnAnswerGives', 'Channels', 'todo', 'StartAfter', 'DueDate', 'TimeTracked', 'TimeTracking', 'Listings', 'Reservations', 'PMSConnections', 'Pending', 'Working', 'Finished', 'Cancelled', 'GuestReviews', 'ReviewRating', 'ReviewedAt', 'RatingCleanliness', 'BookingSites', 'ActiveUsers', 'Company', 'CleanTeam', 'Repairs', 'Conn', 'Loft', 'Flat', 'Guest', 'R1', 'R2', 'R3', 'F1', 'F2', 'Ann', 'Bo', 'Cy', 'Di']) await E(h, null, '', h === 'Loft' ? 'The Loft' : h);
    await E('SayPrivateFeedback9ikc', null, '', 'Private feedback: {}'); await E('Airbnb'); for (const h of ['Loft', 'Flat']) await under('Listings', h, null, H.Conn); for (const h of ['R1', 'R2', 'R3', 'F1', 'F2']) await under('Reservations', h); await under('BookingSites', 'Airbnb'); await under('PMSConnections', 'Conn'); for (const h of ['Ann', 'Bo', 'Cy', 'Di']) await under('ActiveUsers', h);
    await under('Company', 'Conn'); spaces.stub([{ id: H.Company, handle: 'Company', people: { [H.Ann]: 'admin' } }, { id: H.CleanTeam, handle: 'CleanTeam', up: H.Company, people: { [H.Bo]: 'member', [H.Cy]: 'member' } }]);

    // the homes as whoever runs them reads them: R1 leaves the Loft on the 10th, R2 comes that afternoon and R3 on the 20th
    let clock = Date.UTC(2026, 11, 10, 20), reading = false; const stay = (h, home, a, z) => ({ id: H[h], home: H[home], in: '2026-12-' + a, out: '2026-12-' + z, taken: true }), stays = [stay('R3', 'Loft', 20, 23), stay('R1', 'Loft', '05', 10), stay('R2', 'Loft', 10, 14), stay('F1', 'Flat', '01', '08'), stay('F2', 'Flat', 27, 29)];
    const portfolio = { stays: async me => (reading ? null : { stays: me.id === H.Ann ? stays : [], home: id => ([H.Loft, H.Flat].includes(id) ? id : 0), zone: () => 'UTC', listings: [H.Loft, H.Flat], teams: ['@CleanTeam'] }) };
    const engine = { ids: async () => ({ field: new Map([['ReviewRating', H.ReviewRating], ['ReviewedAt', H.ReviewedAt], ['RatingCleanliness', H.RatingCleanliness]]), kind: new Map([['GuestReviews', H.GuestReviews]]), choice: new Map([['Channels', H.BookingSites]]) }) };
    const called = async (who, rows) => new Map(rows.filter(r => r.handle === 'Flat').map(r => [r.id, who.id === H.Bo ? 'FLAT-12' : '']));      // (the flat was brought in by a connection: Bo looks after it)
    const at = make({ q, pool, portfolio, members: async () => [H.ActiveUsers], born, engine, called, opens: who => `p.entity_creator = ${N(who.id)}`, now: () => clock }), site = { id: 12274 }, me = h => ({ id: H[h], handle: h });
    const intent = async (by, tag, body, links) => { const id = await add(H[by], ID.INTENT, { v: '#' + tag + '\n' + body }); for (const [type, e, v] of links) await add(H[by], type, { ei: H[e], pi: id, v }); return id; }, says = (task, step, who, state, over) => add(H[who], ID.LISTED_INTENT, { ei: H[who], eo: H[state], pi: step, po: task, d: over });
    const M = ID.MENTION, clean = (tag, home, stay$, day, team = 'CleanTeam') => intent('Ann', tag, 'Clean it', [[M, 'todo'], [M, 'StartAfter', day + ' 11:00'], [M, home], [M, stay$], [ID.INCLUDES_ANY, team], [ID.ENTITY_INCLUDE, 'Bo'], [ID.GRANT, 'Cy']]), names = Object.fromEntries(Object.entries(H).map(([h, id]) => [id, h]));
    const lists = async () => (await q(`SELECT l.entity_out AS list, l.entity_in AS e, p.hashtag, l.entity_creator AS creator FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_type = ${ID.LISTED_INTENT} AND l.entity_out = ANY($1) ORDER BY p.hashtag, l.entity_out, l.entity_in`, [[H.CleanedBy, H.CleanedBeforeTheStay]])).map(l => l.hashtag + ' ' + names[l.list] + ' ' + names[l.e] + (N(l.creator) === H.Channels ? '' : ' by ' + names[l.creator]));
    const all = { cleaned: 0, tied: 0, back: 0 }, runs = async () => ({ ...await at.link(site, me('Ann')) });

    const loft = await clean('LoftTen', 'Loft', 'R1', '2026-12-10'), flat = await clean('FlatEight', 'Flat', 'F1', '2026-12-08'), sink = await clean('SinkTen', 'Loft', 'R1', '2026-12-10', 'Repairs'); is(await runs(), all, 'nothing is done yet');
    const done = await says(loft, loft, 'Bo', 'Finished'); await says(sink, sink, 'Bo', 'Finished'); await says(flat, flat, 'Ann', 'Finished');
    reading = true; is(await at.link(site, me('Ann')), null, 'the reservations are still being read: at the next turn'); reading = false;
    is([await runs(), await lists()], [{ cleaned: 1, tied: 1, back: 0 }, ['LoftTen CleanedBy Bo', 'LoftTen CleanedBeforeTheStay R2']], 'whoever worked on it, and nobody where neither of the two who have it did; a repair is no cleaning; nobody came to the flat since');
    const time = (who, task) => add(H[who], ID.LISTED_INTENT, { ei: H[who], eo: H.TimeTracked, pi: task, v: '2026-12-08T10:00:00.000Z' }); for (const who of ['Bo', 'Cy']) await time(who, flat); is([(await runs()).cleaned, (await lists()).filter(l => /Flat/.test(l))], [1, ['FlatEight CleanedBy Bo', 'FlatEight CleanedBy Cy']], 'both have time on it');
    is([await runs(), (await at.link(site, me('Bo'))).cleaned], [all, 0], 'said once; and Bo gave none');
    clock = Date.UTC(2026, 11, 27, 15); is((await runs()).tied, 0, 'the next guest of the flat comes at four'); clock = Date.UTC(2026, 11, 27, 17); is([(await runs()).tied, (await lists()).filter(l => /Stay/.test(l))], [1, ['FlatEight CleanedBeforeTheStay F2', 'LoftTen CleanedBeforeTheStay R2']]);
    // a guest who did not come after all, a cleaning opened again, and somebody else who did it
    stays[2].taken = false; is([await runs(), (await lists()).filter(l => /LoftTen/.test(l))], [{ cleaned: 0, tied: 1, back: 1 }, ['LoftTen CleanedBy Bo', 'LoftTen CleanedBeforeTheStay R3']]); stays[2].taken = true; await runs();
    const open = await says(loft, loft, 'Bo', 'Pending', done); is([(await runs()).back, (await lists()).filter(l => /LoftTen/.test(l))], [2, []]); const again = await says(loft, loft, 'Cy', 'Finished', open); is([await runs(), (await lists()).filter(l => /LoftTen/.test(l))], [{ cleaned: 1, tied: 1, back: 0 }, ['LoftTen CleanedBy Cy', 'LoftTen CleanedBeforeTheStay R2']]);
    await time('Bo', loft); is([(await runs()).cleaned, (await lists()).filter(l => /LoftTen CleanedBy/.test(l))], [1, ['LoftTen CleanedBy Bo', 'LoftTen CleanedBy Cy']], 'time on it is work on it'); assert.ok(again);

    // what the guests wrote: brought in by the connection, and one that somebody made up
    const review = async (by, tag, stay$, rating, day, words, more = []) => { const id = await add(H.Guest, ID.INTENT, { v: '#' + tag + '\n' + rating + ' out of 10 · Airbnb review\n[2026-12-15 · Guest · Airbnb review]\n' + words }); for (const [e, v] of [['GuestReviews'], ['ReviewRating', String(rating)], ['ReviewedAt', day], [stay$], ['Conn'], ['Airbnb'], ...more]) await add(H[by], M, { ei: H[e], pi: id, v }); return id; };
    await review('Conn', 'RevLoft', 'R2', 9, '2026-12-15T10:00:00Z', 'So clean!\n\nPrivate feedback: ask Bo about my ring', [['RatingCleanliness', '10']]); await review('Conn', 'RevFlat', 'F2', 6, '2026-12-30T10:00:00Z', 'Dusty'); await review('Conn', 'RevOther', 'R1', 2, '2026-12-11T10:00:00Z', 'Dirty'); await review('Cy', 'MadeUp', 'R2', 1, '2026-12-31T10:00:00Z', 'Bad');
    const bo = await at.mine(site, me('Bo')); is([bo.mine, bo.rolling, bo.spread, bo.window], [true, { rating: 7.5, of: 2, total: 2 }, [0, 0, 0, 0, 0, 1, 0, 0, 1, 0], 10]);
    is(bo.rows, [{ listing: { t: 'FLAT-12' }, channel: 'Airbnb', words: 'Dusty', clean: undefined, cleaning: { tag: 'FlatEight', day: '2026-12-08' }, rating: 6, at: '2026-12-30T10:00:00.000Z', rank: 1, counts: true }, { listing: { t: 'The Loft' }, channel: 'Airbnb', words: 'So clean!', clean: 10, cleaning: { tag: 'LoftTen', day: '2026-12-10' }, rating: 9, at: '2026-12-15T10:00:00.000Z', rank: 2, counts: true }], 'the stays they cleaned for and no others, without what was written to the host alone or whose it is');
    is((await at.mine(site, me('Cy'))).rows.map(r => r.listing.t), ['Clean it', 'The Loft'], 'a home they are not told the name of is said by what they were given to do');
    is([(await at.mine(site, me('Bo'), { min: '9', max: '9', inwindow: '1' })).rows.map(r => r.rating), await at.average(me('Bo')), await at.average(me('Ann'))], [[9], 7.5, null]);
    is([await at.mine(site, me('Di')), (await at.mine({ id: H.Company }, me('Di'))).rolling.total], [{ ok: true, none: true }, 0], 'somebody who works for nobody is shown how to connect; on the site of the company there are none for them yet');

    // for whoever reads all of them
    const of = await at.of({ stays: [H.R2, H.F2, H.R1], listings: [H.Loft, H.Flat] }); is([[...of.stays].map(([s, l]) => [names[s], l.map(c => c.tag + ' ' + c.by.map(u => u.h).join('+'))]).sort(), of.people.map(u => [u.h, u.done]).sort()], [[['F2', ['FlatEight Bo+Cy']], ['R2', ['LoftTen Cy+Bo']]], [['Bo', 2], ['Cy', 2]]]);
    is((await at.of({ stays: [], listings: [H.Flat] })).people.map(u => [u.h, u.done]).sort(), [['Bo', 1], ['Cy', 1]], 'the cleanings of these homes alone');

    // how their cleanings were found by whoever looked at one afterwards: what answers a cleaning with an answer that gives stars, as far as its reader may open it
    const gives = (tag, stars) => intent('Ann', tag, tag, stars ? [[M, 'StarsAnAnswerGives', stars]] : []), five = await gives('FiveStars', '5'), two = await gives('TwoStars', '2'), many = await gives('ManyStars', '50'), bare = await gives('NoStars', '');
    const looked = async (by, tag, cleaning, answer) => { const id = await intent(by, tag, 'Looked at it', []); await add(H[by], ID.REPLY, { pi: id, po: cleaning }); await add(H[by], ID.NEXT, { pi: id, po: answer }); return id; };
    await looked('Ann', 'LookLoft', loft, two); await looked('Ann', 'LookFlat', flat, five); await looked('Ann', 'LookFlatAgain', flat, five); await looked('Ann', 'LookSink', sink, two); await looked('Ann', 'LookBare', loft, bare); await looked('Ann', 'LookMany', loft, many); await looked('Di', 'LookDi', loft, two);
    const found = async (who, listings = [H.Loft, H.Flat]) => Object.fromEntries((await at.of({ stays: [], listings, me: who && me(who) })).people.map(u => [u.h, u.found])), both = f => ({ Bo: f, Cy: f });
    is(await found('Ann'), both({ rating: 4, of: 3, total: 3, cleanings: 2, latest: [{ tag: 'LookFlatAgain', stars: 5, home: H.Flat }, { tag: 'LookFlat', stars: 5, home: H.Flat }, { tag: 'LookLoft', stars: 2, home: H.Loft }] }), 'the stars of what answers their cleanings, each once for each who did it: none of a repair, of an answer that gives no stars or more than five, or of what this reader may not open');
    is([await found('Ann', [H.Flat]), await found('Di'), await found('Bo'), await found(null)], [both({ rating: 5, of: 2, total: 2, cleanings: 1, latest: [{ tag: 'LookFlatAgain', stars: 5, home: H.Flat }, { tag: 'LookFlat', stars: 5, home: H.Flat }] }), both({ rating: 2, of: 1, total: 1, cleanings: 1, latest: [{ tag: 'LookDi', stars: 2, home: H.Loft }] }), both(undefined), both(undefined)], 'of these homes alone, and to each reader what they may open: nobody learns here of a review they could not read');

    // the work of the loop: for everybody who gave one
    await q('SELECT mench.append(12274, 12274, 44395, p_replaces => l.id) FROM mench.active_links l WHERE l.entity_out = $1', [H.CleanedBy]); const said = []; is([await make({ q, pool, portfolio, members: async () => [H.ActiveUsers], born, engine, now: () => clock, log: l => said.push(l) }).look(site, async id => ({ id })), said.length, await at.look(site, async id => ({ id }))], ['2 cleanings say who did them', 1, '']);
    is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
