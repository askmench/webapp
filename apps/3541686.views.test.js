// The views of Messages, each an intent (apps/3541686.views.js). Run: node apps/3541686.views.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG they are written on a real Mench, and read back by whom they are for. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), V = require('./3541686.views'), { written, read, parted, asks, MAY } = V, ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
const HAS = { space: [[71, 'Canada']], source: [[72, 'Guesty']], listing: [[73, 'S01']], kind: [[74, 'GuestReviews']], assignee: [[75, 'Bo']], who: [[76, 'Ana'], [77, 'Cy']], 9901: [[78, 'Airbnb'], [79, 'SMS']] };
const linesOf = said => said.map(l => { const [, id, more = ''] = /^@(\d+)(?: (.*))?$/.exec(l); return [Number(id), more]; });

// a line for each filter, by the entity it is: what they say is what was chosen, whatever anything is called by then
for (const w of [{ state: 'pending' }, { state: 'done', space: 'Canada', source: 'Guesty', listing: 'S01', kind: 'GuestReviews', assignee: 'Bo', mark: 'unread', date: '30', group: 'listing' }, { state: 'snoozed', source: '~people', date: 'yesterday', who: '@Ana' }, { state: 'all', listing: 'none', date: 'between', from: '2026-12-01', to: '' }, { state: 'pending', who: '@Ana+@Cy' }])
  is(read(linesOf(written(w, HAS)), HAS), { w, gone: false });
is(read(linesOf(written({ state: 'pending', 9901: 'Airbnb' }, HAS)), HAS), { w: { state: 'pending', by: '9901:Airbnb' }, gone: false }, 'one of a list of entities somebody placed among the filters');
{ const said = written({ state: 'pending', space: '@canada', assignee: 'bo' }, HAS); assert.ok(said.some(l => / @71$/.test(l)) && said.some(l => / @75$/.test(l)) && !/canada|bo/i.test(said.join()), 'a handle was kept, which can change'); is(read(linesOf(said), { ...HAS, space: [[71, 'NorthAmerica']] }).w.space, 'NorthAmerica', 'a rename changes nothing'); }
// what is not there is refused as it is made, and shows nothing once it is gone
is([written({ space: 'NoSuch' }, HAS), written({ source: '~requests' }, HAS), written({ state: 'later' }, HAS), written({ who: '@Ana+@Nobody' }, HAS), written({ 9901: 'Fax' }, HAS)], [{ lost: 'space' }, { lost: 'source' }, { lost: 'state' }, { lost: 'who' }, { lost: '9901' }], 'the requests are no kind of conversation, and stand in no view');
{ const said = linesOf(written({ space: 'Canada', listing: 'S01' }, HAS)); is(read(said, { ...HAS, space: [] }), { w: { space: '-', listing: 'S01' }, gone: true }); is(read(said, { ...HAS, listing: null }), { w: { space: 'Canada', listing: '-' }, gone: false }, 'what is still being read is not gone');
  is([asks([{ lines: said }], 'listing'), asks([{ lines: said }], 'assignee'), asks([], 'space')], [true, false, false]); is(read([[5, 'x'], ...said, [9902, '@78']], HAS), { w: { space: 'Canada', listing: 'S01' }, gone: false }, 'a line that is no filter says nothing of the list'); }
// an intent taken apart: its title, what it says of itself, and its lines
is(parted('Ask @\u2060home\n\nWhat I answer first.\nIn the morning.\n\n@99\n@31 @32\n;@5'), { name: 'Ask @home', words: 'What I answer first.\nIn the morning.', lines: [[99, ''], [31, '@32']] }); is(parted(null), { name: '', words: '', lines: [] });

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('views of Messages: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write them on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs Homes, and Bo is in it; Di is in neither
async function whole(url) {
  const { Pool } = require('pg'), app = require('./6287.layer'), pool = app.track(new Pool({ connectionString: url, max: 4 })), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born'), pub = require('../publish'), mench = require('../interactions'), together = require('../together');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { READABLE } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { READABLE };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', by = 12274) => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, by]))[0].id)), under = (up, one, value = null, by = 12274) => q('SELECT mench.append(12274, $4, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value, by]);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['IncludesAll', ID.INCLUDES_ALL, ID.MENTIONS, ':@'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#']]) { await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); const S = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'];
    for (const h of [...S, 'Domains', 'ActiveUsers', 'MessagesViews', 'Filter', 'Choice', 'Other', 'Ann', 'Bo', 'Di']) await E(h); await E('Homes', null, '', H.Ann); await under('Workspaces', 'Homes'); await under('Homes', 'Ann', 'admin', H.Ann); await under('Homes', 'Bo', 'member', H.Ann); for (const h of ['Ann', 'Bo', 'Di']) await under('ActiveUsers', h);
    let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(S.map(h => [h.toLowerCase(), H[h]])), admins: new Set(), members: async () => [H.ActiveUsers], domains: H.Domains, pulse: async () => String(++beat) });
    const views = V({ q, pool, pub, Say: pub.Say, idsOf: async (q$, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), H[h] || 0])), reads: me => READABLE(me), remove: async (site, me, v) => together(pool, async run => { const [p] = await mench.intents(run, { id: v.id }, 'version'); await mench.takeBack(run, site.id, me.id, N(p.version)); }) });
    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h, name: h }), no = p => p.then(() => 'done', e => (e instanceof pub.Say ? 'refused' : e.message)), line = '@' + H.Filter + ' @' + H.Choice, keep = (h, id, says) => views.keep(site, me(h), id, { lines: [line], share: '', ...says }), of = async h => (await views.of(me(h))).map(v => [v.name, v.mine, v.space && v.space.handle].filter(x => x !== null).join(' '));
    const bodyOf = async id => (await q('SELECT body FROM mench.active_intents WHERE id = $1', [id]))[0].body;

    // one of their own: kept to its writer, and nobody else's tab
    const one = await keep('Ann', 0, { name: 'Late @home' }); is([one.ok, await of('Ann'), await of('Bo'), await views.of(null)], [true, ['Late @home true'], [], []]); is(await bodyOf(one.view), 'Late @\u2060home\n\n@' + H.MessagesViews + '\n' + line + '\n;@' + H.Ann, 'a name is a name, and references nobody'); is((await views.of(me('Ann')))[0].lines, [[H.MessagesViews, ''], [H.Filter, '@' + H.Choice]]);
    // changed: the same intent, with the words somebody wrote in it
    await pub.publish(pool, q, { site, me: me('Ann'), text: 'Late\n\nWhat I answer first.\n\n@' + H.MessagesViews + '\n' + line + '\n;@' + H.Ann, edit: one.view, language: 'en' }); is([await keep('Ann', one.view, { name: 'Late again', lines: ['@' + H.Filter + ' @' + H.Other] }), await bodyOf(one.view)], [one, 'Late again\n\nWhat I answer first.\n\n@' + H.MessagesViews + '\n@' + H.Filter + ' @' + H.Other + '\n;@' + H.Ann]);
    // a tab of everybody in a space: from whoever runs it alone, and changed by its writer alone
    const all = await keep('Ann', 0, { name: 'Ours', share: 'Homes' }); is([await of('Ann'), await of('Bo'), await of('Di')], [['Late again true', 'Ours true Homes'], ['Ours false Homes'], []]); is([await views.runs(me('Ann')), await views.runs(me('Bo'))], [[H.Homes], []]);
    is(await Promise.all([keep('Bo', 0, { name: 'Mine for all', share: 'Homes' }), keep('Ann', 0, { name: 'x', share: 'NoSuch' }), keep('Bo', all.view, { name: 'Taken over' }), views.take(site, me('Bo'), all.view), views.take(site, me('Ann'), 7), keep('Di', one.view, { name: 'x' })].map(no)), Array(6).fill('refused'));
    // an intent somebody else writes to look like one is a tab of nobody but its writer: kept to the space by one who only is in it, or open to everybody
    for (const text of ['Read this\n\n@' + H.MessagesViews + '\n;@Homes', 'Read this too\n\n@' + H.MessagesViews]) await pub.publish(pool, q, { site, me: me('Bo'), text, language: 'en' }); is([await of('Ann'), await of('Bo')], [['Late again true', 'Ours true Homes'], ['Ours false Homes', 'Read this true Homes', 'Read this too true']]);
    // taken away, and as many as there can be
    is([await views.take(site, me('Ann'), all.view), await of('Bo'), await of('Ann')], [{ ok: true }, ['Read this true Homes', 'Read this too true'], ['Late again true']]);
    const few = MAY.views; Object.defineProperty(MAY, 'views', { value: 2, configurable: true }); try { await keep('Ann', 0, { name: 'Two' }); is([await no(keep('Ann', 0, { name: 'Three' })), (await keep('Ann', one.view, { name: 'Still changed' })).ok], ['refused', true]); } finally { Object.defineProperty(MAY, 'views', { value: few, configurable: true }); }
    const none = V({ q, pool, pub, Say: pub.Say, idsOf: async () => ({}), reads: () => 'true' }); is([await none.of(me('Ann')), await no(none.keep(site, me('Ann'), 0, { name: 'x', lines: [], share: '' }))], [[], 'refused'], 'before Mench holds what they reference');
    is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
