// What each widget of the left menu shows (apps/7661211.js). Run: node apps/7661211.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), menus = require('./3904759'), make = require('./7661211'), spaces = require('../spaces'), order = require('../listorder'), { fits } = require('../tools/standin');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const ME = { id: 9, handle: 'Maya' }, SITE = { id: 50 }, N = Number;
// what stands under @LeftMenuWidgets: [its number, its handle, what its link says], and the app the title of one leads to, under it
const LIST = [[70, 'AIChats'], [71, 'RecentlyCreated', '10'], [72, 'WhoToFollow', '6'], [74, 'MyTasksDue'], [75, 'UpcomingEvents', '2'], [76, 'RecentlySaved'], [60, 'Crew', '2'], [80, 'Supplies'], [81, 'Reservations'], [82, 'Tasks'], [83, 'Ann'], [84, 'Homes']], APPS = [[1, 'Tasks'], [2, 'calendar'], [3, 'Saved']];
const TASKS = [['T5', 'Night'], ['T4', 'Crew'], ['T3', 'Crew', { done: true }], ['T2', 'Desk'], ['T1', 'Crew', { due: '2027-01-02', archived: undefined }], ['T0', 'Crew', { archived: true }], ['Mine', '']].map(([hashtag, h, more]) => ({ hashtag, title: 'Do ' + hashtag, space: h ? { handle: h } : null, ...more }));
function world({ on = LIST.map(x => x[1]), intents = [], entity = null, intent = null, list = null } = {}) {
  spaces.stub([{ id: 60, handle: 'Crew', people: { 9: 'member' } }, { id: 61, handle: 'Night', up: 60, closed: true, people: {} }, { id: 62, handle: 'Desk', people: {} }], { admins: [] });
  const born = require('../born'); born.forget(); const U = new Map([[100, 'LeftMenu'], [101, 'LeftMenuWidgets'], ...LIST, ...APPS].map(([id, h]) => [id, h])), asked = [];
  const links = [...LIST.map(([id, , value], i) => [101, id, i + 1, value]), [74, 1, 1], [75, 2, 1], [76, 3, 1]].map(([entity_in, entity_out, num, value = null], i) => ({ id: 500 + i, type: 4230, entity_in, entity_out, intent_in: null, intent_out: null, num, value }));
  const q = async (sql, p = []) => { asked.push(sql);
    if (/AS born, c\.id/.test(sql)) return p[0].map(h => h.slice(1)).flatMap(b => [...U].filter(([, h]) => h.toLowerCase() === b).slice(0, 1).map(([id]) => ({ id, born: b, live: true })));
    if (/FROM mench\.active_links/.test(sql)) return order.under(links.filter(fits(sql, p, 'l'))).map(l => ({ ...l, at: l.entity_in, id: l.entity_out, born: U.get(l.entity_out).toLowerCase(), handle: U.get(l.entity_out), name: U.get(l.entity_out).replace(/(?<=[a-z])([A-Z])/g, ' $1'), cover: '', about: '' }));
    throw new Error('a question this test does not expect: ' + sql.slice(0, 90)); };
  const calls = { list: 0, pages: [] }, at = { entity: async (site, name, me, tab, before, only, how) => { calls.pages.push([name, tab, !!how]); return tab === 'COUNTS' ? entity && { tabs: entity.tabs, first: entity.first } : entity; }, intent: async (site, name, me, tab, before, only, how) => { calls.pages.push([name, tab, !!how]); return tab === 'COUNTS' ? intent && { tabs: intent.tabs, first: intent.first } : intent; } };
  const w = make({ q, T: {}, LIMITS: [], OPEN: '$L', GRANTED: () => 'false', READABLE: () => 'true', TITLE: () => "''", COUNTS: 'COUNTS', opensAny: () => false, lists: at, log: m => { calls.said = m; },
    widgetsOf: async () => [...(await menus.widgets(q)).map(x => ({ ...x, on: on.includes(x.handle) })), ...intents], said: { has: b => b === 'supplies', latest: async (me, b, most) => ({ total: 12, rows: Array.from({ length: most }, (_, i) => ({ href: '/P' + i, title: 'Towels ' + i })) }) },
    placeOf: async b => ({ tasks: '/tasks', calendar: '/calendar', saved: '/saved', supplies: '/supplies', reservations: '/reservations' }[b] || ''), tasks: { list: async () => { calls.list++; if (list) return list(); return { tasks: TASKS }; } },
    calendar: { range: async (site, me, from, to) => { calls.range = [from, to]; return { items: [['2027-01-03', '09:00', 'B'], ['2026-12-30', '', 'Over'], ['2027-01-03', '', 'A'], ['2027-01-09', '', 'C']].map(([date, time, t]) => ({ kind: 'date', date, time, intent: { hashtag: t, title: t }, field: { name: 'Due' } })) }; } }, zones: { today: async () => '2026-12-31' }, spent: async () => null });
  return { w, calls, asked, of: async h => (await w.of(SITE, ME)).widgets.find(x => x.key === h) };
}
const said = r => r.rows.map(x => x.title);

(async () => {
  await test('each shows as many lines as its link says, and @LinesOfAWidget where that says none; one its app draws itself is told so', async () => {
    const { w, of } = world(); assert.deepStrictEqual([await w.lines('recentlycreated'), await w.lines('whotofollow'), await w.lines('aichats')], [10, 6, 8]);
    assert.deepStrictEqual([await of('aichats'), (await of('recentlycreated')).lines], [{ key: 'aichats', name: 'AIChats', one: 'AIChat', cover: '', on: true, lines: 8 }, 10]); const s = await of('@supplies'); assert.deepStrictEqual([s.rows.length, s.total, s.href], [8, 12, '/supplies'], 'an app without code: what its page lists');
  });
  await test('the title of one leads to the app that stands under it', async () => {
    const { of, calls } = world(), e = await of('upcomingevents'); assert.deepStrictEqual([e.href, e.total, said(e), e.rows[0].sub], ['/calendar', 3, ['A', 'B'], '2027-01-03 \u00b7 Due'], 'the soonest first, and none that is over'); assert.deepStrictEqual(calls.range, ['2026-12-31', '2027-04-28'], 'as many days ahead as Mench says');
    const t = await of('mytasksdue'); assert.deepStrictEqual([t.href, t.total, said(t), t.rows[0].sub], ['/tasks', 1, ['Do T1'], '2027-01-02']);
  });
  await test('a space shows its open tasks and those of the spaces under it, the newest first, read once for all the widgets that need them', async () => {
    const { of, w, calls } = world(), c = await of('@crew'); assert.deepStrictEqual([c.href, c.total, said(c), c.name], ['/tasks/@Crew', 3, ['Do T5', 'Do T4'], 'Crew']); calls.list = 0; await w.of(SITE, ME); assert.strictEqual(calls.list, 1);
  });
  await test('an app with code shows what the one of the nine does whose title leads to it; the page of any other is no list a widget can read', async () => {
    const { of, w } = world(), t = await of('@tasks'); assert.deepStrictEqual([t.href, said(t)], ['/tasks', ['Do T1']]); assert.deepStrictEqual((await of('@reservations')).rows, []);
    const all = await menus.widgets(world().asked && (async () => [])).catch(() => []); assert.ok(Array.isArray(all)); const able = Object.fromEntries(await Promise.all([[81, 'Reservations'], [80, 'Supplies'], [82, 'Tasks'], [60, 'Crew'], [83, 'Ann'], [70, 'AIChats']].map(async ([id, handle]) => [handle, await w.able({ id, handle, born: handle.toLowerCase() })])));
    assert.deepStrictEqual(able, { Reservations: false, Supplies: true, Tasks: true, Crew: true, Ann: true, AIChats: true });
  });
  await test('anything else shows the list its own page opens on, as its reader may read it', async () => {
    const tabs = [{ key: 'Intents', count: 31 }, { key: 'Followers', count: 2 }], page = world({ entity: { tabs, first: 'Intents', intents: [{ hashtag: 'A', title: 'One' }, { hashtag: 'B', title: '', locked: true }, { hashtag: 'C', title: '' }], rows: [] } }), a = await page.of('@ann');
    assert.deepStrictEqual([a.href, a.total, a.rows], ['/@Ann', 31, [{ href: '/A', title: 'One' }, { href: '/C', title: '#C' }]], 'one whose words are kept from them is left out'); assert.deepStrictEqual(page.calls.pages.filter(x => x[0] === 'Ann'), [['Ann', 'COUNTS', false], ['Ann', 'Intents', true]], 'and nothing else of the page is read');
    const homes = world({ entity: { tabs, first: 'Followers', intents: [], rows: [{ handle: 'Pine', name: 'Pine Street', cover: 'far fa-house' }, { handle: 'Pine', name: 'Pine Street' }] } }), h = await homes.of('@homes'); assert.deepStrictEqual([h.total, h.rows], [2, [{ href: '/@Pine', title: 'Pine Street', cover: 'far fa-house', handle: 'Pine' }]]);
    assert.deepStrictEqual((await world({ entity: null }).of('@ann')).rows, [], 'a page there is no more'); assert.deepStrictEqual((await world({ entity: { tabs: [{ key: 'Intents', count: 0 }], first: 'Intents' } }).of('@ann')).rows, []);
    const n = { id: 900, intent: true, key: '#HouseRules', born: '', handle: 'HouseRules', name: '#HouseRules', cover: '', lines: 1, on: true }, i = await world({ intents: [n], intent: { tabs: [{ key: 'NextIntents', count: 4 }], first: 'NextIntents', list: { intents: [{ hashtag: 'R1', title: 'An answer' }], rows: [{ hashtag: 'R2', title: 'What it leads to' }] } } }).of('#houserules');
    assert.deepStrictEqual([i.href, i.total, said(i), i.one], ['/HouseRules', 4, ['An answer'], undefined]);
  });
  await test('only what is on is read, and one that cannot be read leaves the others standing', async () => {
    const off = world({ on: ['Ann'], entity: { tabs: [{ key: 'Intents', count: 1 }], first: 'Intents', intents: [{ hashtag: 'A', title: 'One' }] } }), all = (await off.w.of(SITE, ME)).widgets; assert.deepStrictEqual([off.calls.list, all.length, all.filter(x => x.rows).map(x => x.key)], [0, LIST.length, ['@ann']]);
    const bad = world({ list: () => { throw new Error('gone'); }, entity: { tabs: [{ key: 'Intents', count: 1 }], first: 'Intents', intents: [{ hashtag: 'A', title: 'One' }] } }); assert.deepStrictEqual([(await bad.of('mytasksdue')).rows, said(await bad.of('@ann')), bad.calls.said], [[], ['One'], '[widgets] @tasks: gone']);
    assert.deepStrictEqual([await off.w.of(SITE, null), await off.w.of(SITE, { ...ME, viaKey: 1 })], [{ ok: true, widgets: [] }, { ok: true, widgets: [] }]);
  });
  await test('the page types no number of lines of a widget, and draws one it never heard of as it draws the others', () => {
    const foot = fs.readFileSync(path.join(__dirname, '..', 'page', 'menufoot.js'), 'utf8'); assert.deepStrictEqual(foot.match(/get\('\/api\/\w+\?n=\d+'\)|\.slice\(0, \d+\)/g), null, 'a number of lines is typed in the page');
    const at = foot.indexOf('    const row = x => '), row = new Function('esc', 'avatar', 'icon', 'n', foot.slice(at, foot.indexOf('\n', at)) + '\nreturn row;')(String, u => '[' + u.cover + ']', k => '(' + k + ')', String);
    assert.strictEqual(row({ href: '/@Pine', title: 'Pine Street', cover: 'far fa-house', handle: 'Pine' }), '<li><a href="/@Pine" title="Pine Street" data-glance="@Pine">[far fa-house]<span>Pine Street</span></a></li>'); assert.strictEqual(row({ href: '/T1', title: 'Do T1', sub: '2027-01-02', count: 3 }), '<li><a href="/T1" title="Do T1"><span>Do T1 <small class="dim">2027-01-02</small></span><b>3</b></a></li>');
  });
  // on a Mench of its own (MENCH_TEST_PG)
  if (process.env.MENCH_TEST_PG) await test('an intent that references the list is a widget, by the hand of whoever the site works by; an update of the site names what it changed, and is no widget, no skill and no loop', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), q = async (sql, args) => (await pool.query(sql, args)).rows, pub = require('../publish'), ID = require('../ids'), born = require('../born');
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
      const HOME = 12274, H = {}, E = async (h, id = null, mark = '') => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, HOME]))[0].id));
      await E('Mention', ID.MENTION, '@'); await q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)', [ID.MENTIONS, ID.MENTION]); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
      for (const h of ['LeftMenuWidgets', 'Skill', 'Loops', 'SiteUpdates', 'ChangedByAnUpdate', 'Ann', 'Bo']) await E(h); pub.limitWith({ limits: [] }); await pub.types(q, true).catch(() => {}); await require('../named').look(q);
      const say = async (who, text) => N((await pub.publish(pool, q, { site: { id: HOME }, me: { id: H[who], handle: who }, text })).id), rules = await say('Ann', 'House rules\n@LeftMenuWidgets'), skill = await say('Ann', 'Answer a guest\n@Skill'), loop = await say('Ann', 'Look each morning\n@Loops 0 9 * * *'), other = await say('Bo', 'Look at me\n@LeftMenuWidgets');
      const update = await say('Ann', 'The menu is said on Mench\n@SiteUpdates 2026-12-31 22:25 e177a4ed\n' + ['LeftMenuWidgets', 'Skill', 'Loops'].map(h => '@' + h + ' @ChangedByAnUpdate').join('\n'));
      const placed = make.placed({ q, READABLE: () => 'true', TITLE: () => "''", hands: async () => [H.Ann], cover: "'' AS cover" }); assert.deepStrictEqual((await placed(ME)).map(x => N(x.id)), [rules]);
      assert.deepStrictEqual([...await menus.viewless(q, 'intent', [rules, skill, loop, other, update], () => true)].sort(), [skill, loop].sort()); const bare = await menus.viewlessWords(q);
      assert.deepStrictEqual((await q('SELECT id, body FROM mench.active_intents WHERE id = ANY($1) ORDER BY id', [[rules, skill, loop, other, update]])).map(p => [N(p.id), bare(p.body)]), [[rules, false], [skill, true], [loop, true], [other, false], [update, false]]);
    } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
  });
  console.log('widgets: ' + passed + ' tests passed');
})();
