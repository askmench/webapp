// What makes tasks by itself, and the space its tasks go to (apps/3897375.makers.js). Run: node apps/3897375.makers.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is asked of a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), Makers = require('./3897375.makers'), ID = require('../ids'), spaces = require('../spaces'), N = Number;
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// the space on top of one, and what says where the tasks of a maker go: an intent that names the marker, the maker and the space, kept to the company
const tree = { byId: new Map([[1, { id: 1 }], [2, { id: 2, up: 1 }], [3, { id: 3, up: 2 }], [9, { id: 9 }]]) };
is([1, 2, 3, 9].map(id => Makers.topOf(tree, id)), [1, 1, 1, 9]);
is(Makers.written({ maker: { handle: 'Unassigned', name: 'Unassigned' }, to: { handle: 'East', name: 'East' }, top: 'Company', marker: 'WhereMadeTasksGo' }).split('\n'), ['Send the tasks that Unassigned makes to East', '', '@WhereMadeTasksGo', '@Unassigned', '@East', ';@Company']);
// every maker that asks says so where it makes its task
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), asks = { Unassigned: '7703989.js', Inventory: '7929284.js', ChannelTask: '3900176.js' };
is(Makers.ASKS.filter(h => h !== 'Reviews').map(h => read(asks[h]).includes("maker: '" + h + "'")), [true, true, true], 'the makers that can be told are the ones that ask'); assert.ok(read('3900252.ratingsread.js').includes('goesTo(me)') && read('../server.js').includes("tasks.makers.of('Reviews', me)")); n++;

// on the page: a gear for whoever runs a space; behind it a line for each maker, with a choice of their spaces where it asks, and what was chosen to take back
const cut = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return t.slice(i, j); }, said = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), part = read('3897375.page.makers.js');
const page = tk => new Function('Tx', 'Hx', 'esc', 'icon', 'avatar', 'tk', cut(part, '  const makersDrawn = ', '  const taskMakers = ') + cut(part, '  const makersCog = ', "  document.addEventListener('change'") + 'return { makersDrawn, makersCog };')(said, said, String, x => '<' + x + '>', u => '(' + u.name + ')', tk);
const drawn = page({ data: { spaces: [{ runs: true }] } }).makersDrawn({ makers: [{ h: 'Unassigned', t: 'Unassigned', cover: '', says: 'No home yet', asks: true, to: [{ h: 'East', t: 'East', top: 'Company' }] }, { h: 'Fix', t: 'Request Fix', cover: '', says: '', to: [] }], spaces: [{ h: 'Company', t: 'Company', level: 0 }, { h: 'East', t: 'East', level: 1 }] });
is([(drawn.match(/<li /g) || []).length, (drawn.match(/<select /g) || []).length, (drawn.match(/<option /g) || []).length, /data-tmakerback="East"/.test(drawn), /It says itself where its \{tasks\} go/.test(drawn), /No home yet/.test(drawn)], [2, 1, 3, true, true, true]);
is([/data-tmakers/.test(page({ data: { spaces: [{ runs: true }] } }).makersCog()), page({ data: { spaces: [{ member: true }] } }).makersCog(), page({ data: null }).makersCog()], [true, '', ''], 'nobody else has the gear');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what makes tasks: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs Company, with East and West under it, and Zoe runs Others. Company said that a booking with no home goes to East
async function whole(url) {
  const { Pool } = require('pg'), born = require('../born'), memory = require('../memory'), pool = new Pool({ connectionString: url, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  class Say extends Error {} class Refuse extends Error {}
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); memory.forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), under = (up, id, num) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_num => $3)', [up, id, num]);
    await E('Mention', ID.MENTION, '@').catch(() => 0); await under(ID.MENTIONS, ID.MENTION, 1).catch(() => 0);
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['WhatMakesTasks', 'WhereMadeTasksGo', 'Unassigned', 'Fix', 'Reviews', 'Ann', 'Zoe', 'Company', 'East', 'West', 'Others']) await E(h);
    for (const [i, h] of ['Unassigned', 'Fix', 'Reviews'].entries()) await under(H.WhatMakesTasks, H[h], i + 1);
    const rule = async (tag, by, refs) => { const id = N((await q('SELECT mench.append(12274, $2, $3, p_value => $1) AS id', ['#' + tag + '\n' + tag, H[by], ID.INTENT]))[0].id); for (const h of refs) await q('SELECT mench.append(12274, $3, $4, p_entity_in => $1, p_intent_in => $2)', [H[h], id, H[by], ID.MENTION]); return id; };
    const first = await rule('ToEast', 'Ann', ['WhereMadeTasksGo', 'Unassigned', 'East']); await rule('OfOthers', 'Zoe', ['WhereMadeTasksGo', 'Reviews', 'Others']); await rule('NamesNoSpace', 'Ann', ['WhereMadeTasksGo', 'Fix']); born.forget(); memory.forget();
    spaces.stub([{ id: H.Company, handle: 'Company', name: 'Company', people: { [H.Ann]: 'admin' } }, { id: H.East, handle: 'East', name: 'East', up: H.Company, people: {} }, { id: H.West, handle: 'West', name: 'West', up: H.Company, people: {} }, { id: H.Others, handle: 'Others', name: 'Others', people: { [H.Zoe]: 'admin' } }]);
    const wrote = [], removed = [], makers = Makers({ q, pool, pub: { Say, Refuse, publishTogether: async (p, work) => work(async w => { wrote.push(w); }) }, remove: async (site, me, r) => { removed.push([me.id, r.id, r.h]); } }), ann = { id: H.Ann }, zoe = { id: H.Zoe }, site = { id: 12274 };
    const to = async (...a) => { const x = await makers.of(...a); return x && x.handle; };
    is([await to('Unassigned', ann), await to('Unassigned', ann, H.West), await to('Unassigned', zoe), await to('Unassigned', ann, H.Others), await to('Fix', ann), await to('Reviews', zoe), await to('Reviews', ann), await to('Nothing', ann)], ['East', 'East', null, null, null, 'Others', null, null],
      'to the space their own company said, near the space the maker would choose: what one company says moves nothing of another, and what names no space says nothing');
    const page = await makers.list(ann);
    is(page.makers.map(m => [m.h, m.asks, m.to.map(x => x.h + ' of ' + x.top)]), [['Unassigned', true, ['East of Company']], ['Fix', undefined, []], ['Reviews', true, []]], 'each maker in the order of Mench, with what the reader\'s companies said, and whether it asks');
    is(page.spaces.map(w => w.h + ' ' + w.level), ['Company 0', 'East 1', 'West 1'], 'to choose from: the spaces they run');
    await assert.rejects(makers.list({ id: H.Unassigned }), Refuse, 'for whoever runs a space'); n++;
    await assert.rejects(makers.say(site, ann, { maker: 'Fix', space: 'East' }), Say, 'a maker that does not ask is not told'); await assert.rejects(makers.say(site, zoe, { maker: 'Unassigned', space: 'East' }), Refuse, 'nobody sends tasks to a space they do not run'); n += 2;
    await makers.say(site, ann, { maker: 'Unassigned', space: 'West' });
    is(wrote.map(w => [w.me.id, w.edit, w.closed, w.text.split('\n').slice(2)]), [[H.Ann, String(first), true, ['@WhereMadeTasksGo', '@Unassigned', '@West', ';@Company']]], 'said anew in the intent their company said it in before');
    await makers.say(site, zoe, { maker: 'Unassigned', space: 'Others' }); is([wrote.length, wrote[1].edit, wrote[1].text.split('\n').pop()], [2, undefined, ';@Others'], 'and as an intent of its own for another company');
    await makers.say(site, ann, { maker: 'Unassigned', from: 'East' }); is(removed, [[H.Ann, first, 'ToEast']], 'taken back, it is removed');
    await makers.say(site, ann, { maker: 'Unassigned', from: 'West' }); is(removed.length, 1, 'and nothing is, where that was not said');
  } finally { spaces.stub(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
