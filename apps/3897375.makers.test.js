// What makes tasks by itself, and the space its tasks go to (apps/3897375.makers.js). Run: node apps/3897375.makers.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG it is asked of a real Mench. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), Makers = require('./3897375.makers'), ID = require('../ids'), spaces = require('../spaces'), N = Number;
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// what holds at a space is what the nearest space says, from it upwards; and what says it is an intent that names the marker, the maker and the space its tasks go to, kept to the space it is said for
const tree = { byId: new Map([[1, { id: 1 }], [2, { id: 2, up: 1 }], [3, { id: 3, up: 2 }], [9, { id: 9 }]]) }, said$ = [{ of: 2, to: 7 }, { of: 1, to: 5 }];
is([1, 2, 3, 9].map(id => (Makers.nearest(tree, said$, id) || {}).to || 0), [5, 7, 7, 0]); is([[3, 1], [1, 1], [1, 3], [9, 1]].map(([id, of]) => Makers.within(tree, id, of)), [true, true, false, false], 'a space, or one under it');
const by = { maker: { handle: 'Unassigned', name: 'Unassigned' }, marker: 'WhereMadeTasksGo' }, co = { handle: 'Company', name: 'Company' };
is(Makers.written({ ...by, to: { handle: 'East', name: 'East' }, of: co }).split('\n'), ['Send the tasks that Unassigned makes in Company to East', '', '@WhereMadeTasksGo', '@Unassigned', '@East', ';@Company']);
is(Makers.written({ ...by, to: co, of: co }).split('\n'), ['Keep the tasks that Unassigned makes in Company there', '', '@WhereMadeTasksGo', '@Unassigned', '@Company', ';@Company']);
// every maker that asks says so where it makes its task. Reviews is named by the handle it was born with
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), asks = { Unassigned: '7703989.js', Inventory: '7929284.js', ChannelTask: '3900176.js' };
is(Makers.ASKS.filter(h => h !== 'Channels').map(h => read(asks[h]).includes("maker: '" + h + "'")), [true, true, true], 'the makers that can be told are the ones that ask'); assert.ok(read('3900252.ratingsread.js').includes('goesTo(me)') && read('../server.js').includes("tasks.makers.of('Channels', me)") && /\['WhatMakesTasks', 'Channels', \d+\]/.test(read('../tray.js'))); n++;

// on the page: a gear for whoever runs a space. Behind it the space it is read for, to choose another, and a line for each maker: where it asks, a choice of their spaces, what was chosen to take back, or what a space above says
const cut = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return t.slice(i, j); }, said = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), part = read('3897375.page.makers.js');
const page = tk => new Function('Tx', 'Hx', 'esc', 'icon', 'avatar', 'tk', cut(part, '  const makersSpaces = ', '  const makersNot = ') + cut(part, '  const makersCog = ', "  document.addEventListener('change'") + 'return { makersDrawn, makersCog };')(said, said, String, x => '<' + x + '>', u => '(' + u.name + ')', tk);
const shown = { in: { h: 'Company', t: 'Company' }, spaces: [{ h: 'Top', t: 'Top', level: 0 }, { h: 'Company', t: 'Company', level: 1 }, { h: 'East', t: 'East', level: 2 }], under: [{ h: 'Company', t: 'Company', level: 0 }, { h: 'East', t: 'East', level: 1 }], makers: [{ h: 'Unassigned', t: 'Unassigned', cover: '', says: 'No home yet', asks: true, to: { h: 'East', t: 'East' } }, { h: 'Reviews', t: 'Reviews', cover: '', says: '', asks: true, above: { h: 'East', t: 'East', by: 'Above' } }, { h: 'Fix', t: 'Request Fix', cover: '', says: '' }] };
const drawn = page({ data: { spaces: [{ runs: true }] } }).makersDrawn(shown), count = (t, re) => (t.match(re) || []).length;
is([count(drawn, /<li /g), count(drawn, /<select /g), count(drawn, /<option /g), count(drawn, /data-tmakerback/g), /<option value="Company" selected>/.test(drawn), /data-tmakersin="Company"/.test(drawn), /As Above says: East/.test(drawn), /It says itself where its \{tasks\} go/.test(drawn), /No home yet/.test(drawn), /holds in Company and in every/.test(drawn)], [3, 3, 9, 1, true, true, true, true, true, true]);
is(count(page({ data: null }).makersDrawn({ ...shown, spaces: shown.spaces.slice(0, 1) }), /data-tmakerin/g), 0, 'whoever runs one space is not asked which');
is([/data-tmakers/.test(page({ data: { spaces: [{ runs: true }] } }).makersCog()), page({ data: { spaces: [{ member: true }] } }).makersCog(), page({ data: null }).makersCog()], [true, '', ''], 'nobody else has the gear');
// what is chosen stands in the window at once, and the server is told behind it (atOnce, page/atonce.js)
const box = { innerHTML: '' }, told = [], live = new Function('Tx', 'Hx', 'esc', 'icon', 'avatar', 'tk', 'document', 'windowOnce', 'atOnce', 'toast', 'ask', 'dialog', 'dlgEnd', 'dlgApp', 'plainly', cut(part, '  const makersSpaces = ', '  // the gear, for whoever runs a space') + 'return { makersPut, makersSay };')(said, said, String, x => '<' + x + '>', u => '(' + u.name + ')', {}, { querySelector: () => box }, f => f, c => { told.push(c); c.show(true); }, () => {}, async () => null, () => {}, () => '', () => {}, String);
live.makersPut(shown); live.makersSay('Reviews', { h: 'East', t: 'East' });
is([told.length, told[0].to, told[0].body, count(box.innerHTML, /data-tmakerback/g), /As Above says/.test(box.innerHTML)], [1, '/api/tasks/makers', { in: 'Company', maker: 'Reviews', space: 'East' }, 2, false], 'what is chosen stands at once');
told[0].show(false); is([count(box.innerHTML, /data-tmakerback/g), /As Above says/.test(box.innerHTML)], [1, true], 'what the server refuses is put back');
live.makersSay('Unassigned', null); is([told[1].body, count(box.innerHTML, /data-tmakerback/g)], [{ in: 'Company', maker: 'Unassigned', space: undefined }, 0], 'and so does what is taken back');
told[1].yes({ ...shown, ok: true, makers: [] }); is(count(box.innerHTML, /<li /g), 0, 'what the server answers is the window from then on');
live.makersPut(shown); live.makersSay('Reviews', { h: 'East', t: 'East' }); live.makersPut({ ...shown, in: { h: 'East', t: 'East' } }); told[2].show(false); told[2].yes({ ...shown, ok: true, makers: [] }); is([/data-tmakersin="East"/.test(box.innerHTML), count(box.innerHTML, /<li /g)], [true, 3], 'a window that was read for another space since is left as it stands');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what makes tasks: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs Company, with East and West under it and Far under East, and Zoe runs Others. Company said that a booking with no home goes to East, and East that its own go to Far
async function whole(url) {
  const { Pool } = require('pg'), born = require('../born'), memory = require('../memory'), pool = new Pool({ connectionString: url, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  class Say extends Error {} class Refuse extends Error {}
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); memory.forget();
    const H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id]))[0].id)), under = (up, id, num) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_num => $3)', [up, id, num]);
    await E('Mention', ID.MENTION, '@').catch(() => 0); await under(ID.MENTIONS, ID.MENTION, 1).catch(() => 0); await E('IncludesAny', ID.INCLUDES_ANY, ';@').catch(() => 0); await under(ID.MENTIONS, ID.INCLUDES_ANY, 2).catch(() => 0);
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['WhatMakesTasks', 'WhereMadeTasksGo', 'Unassigned', 'Fix', 'Channels', 'Ann', 'Zoe', 'Bo', 'Cy', 'Company', 'East', 'West', 'Far', 'Others']) await E(h);
    for (const [i, h] of ['Unassigned', 'Fix', 'Channels'].entries()) await under(H.WhatMakesTasks, H[h], i + 1);
    // an intent that names these, and is kept to the space it is said for
    const rule = async (tag, by, refs, kept) => { const id = N((await q('SELECT mench.append(12274, $2, $3, p_value => $1) AS id', ['#' + tag + '\n' + tag, H[by], ID.INTENT]))[0].id); for (const [h, type] of [...refs.map(h => [h, ID.MENTION]), ...(kept ? [[kept, ID.INCLUDES_ANY]] : [])]) await q('SELECT mench.append(12274, $3, $4, p_entity_in => $1, p_intent_in => $2)', [H[h], id, H[by], type]); return id; };
    const first = await rule('ToEast', 'Ann', ['WhereMadeTasksGo', 'Unassigned', 'East'], 'Company'), far = await rule('FarOwn', 'Ann', ['WhereMadeTasksGo', 'Unassigned', 'Far'], 'East'); await rule('OfOthers', 'Zoe', ['WhereMadeTasksGo', 'Channels', 'Others'], 'Others');
    await rule('NotHers', 'Zoe', ['WhereMadeTasksGo', 'Channels', 'East'], 'Company'); await rule('NamesNoSpace', 'Ann', ['WhereMadeTasksGo', 'Fix'], 'Company'); await rule('KeptNowhere', 'Ann', ['WhereMadeTasksGo', 'Channels', 'West']); await rule('OutOfIt', 'Ann', ['WhereMadeTasksGo', 'Channels', 'West'], 'East'); born.forget(); memory.forget();
    spaces.stub([{ id: H.Company, handle: 'Company', name: 'Company', people: { [H.Ann]: 'admin' } }, { id: H.East, handle: 'East', name: 'East', up: H.Company, people: { [H.Bo]: 'member', [H.Cy]: 'member' } }, { id: H.Far, handle: 'Far', name: 'Far', up: H.East, people: {} }, { id: H.West, handle: 'West', name: 'West', up: H.Company, people: { [H.Cy]: 'member' } }, { id: H.Others, handle: 'Others', name: 'Others', people: { [H.Zoe]: 'admin' } }]);
    const wrote = [], removed = [], makers = Makers({ q, pool, pub: { Say, Refuse, publishTogether: async (p, work) => work(async w => { wrote.push(w); }) }, remove: async (site, me, r) => { removed.push([me.id, r.id, r.h]); } }), ann = { id: H.Ann }, zoe = { id: H.Zoe }, site = { id: 12274 };
    const to = async (...a) => { const x = await makers.of(...a); return x && x.handle; };
    is([await to('Unassigned', ann, H.Company), await to('Unassigned', ann, H.West), await to('Unassigned', ann, H.East), await to('Unassigned', ann, H.Far), await to('Unassigned', ann, H.Others), await to('Fix', ann, H.Company), await to('Nothing', ann)], ['East', 'East', 'Far', 'Far', null, null, null],
      'near a space, what the nearest space says from there upwards: what one company says moves nothing of another, and what names no space says nothing');
    is([await to('Unassigned', ann), await to('Unassigned', { id: H.Bo }), await to('Unassigned', { id: H.Cy }), await to('Unassigned', zoe), await to('Channels', zoe), await to('Channels', ann)], ['East', 'Far', null, null, 'Others', null],
      'near none, what holds where its writer is: nothing where that is two things, and nothing that whoever did not run the space wrote, that is kept to none, or that sends them out of the space it is kept to');
    const page = await makers.list(ann);
    is([page.in, page.makers.map(m => [m.h, m.asks, m.to && m.to.h, m.above])], [{ h: 'Company', t: 'Company' }, [['Unassigned', true, 'East', undefined], ['Fix', undefined, undefined, undefined], ['Channels', true, undefined, undefined]]], 'each maker in the order of Mench, with what the first space they run says, and whether it asks');
    is([page.spaces.map(w => w.h + ' ' + w.level), page.under.map(w => w.h + ' ' + w.level), (await makers.list(ann, 'East')).under.map(w => w.h + ' ' + w.level)], [['Company 0', 'East 1', 'Far 2', 'West 1'], ['Company 0', 'East 1', 'Far 2', 'West 1'], ['East 0', 'Far 1']], 'to choose from: the spaces they run, as the tree has them, and for where its tasks go that space and those under it');
    is([(await makers.list(ann, 'East')).makers[0].to, (await makers.list(ann, 'West')).makers[0], (await makers.list(ann, 'Others')).in.h, (await makers.list(ann, '', { id: H.West })).in.h, (await makers.list(ann, '1', { id: H.Others })).in.h].map(x => (x && x.above ? [x.to, x.above] : x)),
      [{ h: 'Far', t: 'Far' }, [undefined, { h: 'East', t: 'East', by: 'Company' }], 'Company', 'West', 'Company'], 'read for another of their spaces, or for that of the site: what it says itself, or what holds above it');
    const own = Makers({ q, pool, pub: { Say, Refuse }, remove: async () => {}, order: async () => [H.West, 12] }), theirs = await own.list(ann); is([theirs.in.h, theirs.spaces.map(w => w.h + ' ' + w.level)], ['West', ['West 1', 'Company 0', 'East 1', 'Far 2']], 'in the order they gave their spaces, as Tasks and Spaces have them');
    await assert.rejects(makers.list({ id: H.Unassigned }), Refuse, 'for whoever runs a space'); n++;
    await assert.rejects(makers.say(site, ann, { in: 'Company', maker: 'Fix', space: 'East' }), Say, 'a maker that does not ask is not told'); await assert.rejects(makers.say(site, zoe, { in: 'Others', maker: 'Unassigned', space: 'East' }), Refuse, 'nobody sends tasks to a space they do not run');
    await assert.rejects(makers.say(site, zoe, { in: 'Company', maker: 'Unassigned', space: 'Others' }), Refuse, 'or says it for one'); await assert.rejects(makers.say(site, ann, { maker: 'Unassigned', space: 'West' }), Refuse, 'or for none'); await assert.rejects(makers.say(site, ann, { in: 'East', maker: 'Unassigned', space: 'West' }), Refuse, 'or sends them out of it'); await assert.rejects(makers.say(site, { ...ann, viaLoop: true }, { in: 'Company', maker: 'Unassigned', space: 'West' }), Refuse, 'and no loop does'); n += 6;
    await makers.say(site, ann, { in: 'Company', maker: 'Unassigned', space: 'West' });
    is(wrote.map(w => [w.me.id, w.edit, w.closed, w.text.split('\n').slice(2)]), [[H.Ann, String(first), true, ['@WhereMadeTasksGo', '@Unassigned', '@West', ';@Company']]], 'said anew in the intent the space said it in before');
    await makers.say(site, ann, { in: 'West', maker: 'Unassigned', space: 'West' }); is([wrote.length, wrote[1].edit, wrote[1].text.split('\n')[0], wrote[1].text.split('\n').pop()], [2, undefined, 'Keep the tasks that Unassigned makes in West there', ';@West'], 'and as an intent of its own for a space that said nothing');
    await makers.say(site, ann, { in: 'East', maker: 'Unassigned' }); is(removed, [[H.Ann, far, 'FarOwn']], 'taken back, it is removed');
    await makers.say(site, ann, { in: 'West', maker: 'Unassigned' }); is(removed.length, 1, 'and nothing is, where that space said nothing');
  } finally { spaces.stub(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
