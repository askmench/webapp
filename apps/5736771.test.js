// The page of an intent (apps/5736771.js): what comes next and what came before, for each who may read it, the menu that holds them, and where an address leads
// that no intent has any more. On a scratch PostgreSQL
// database named in MENCH_TEST_PG. Run: node apps/5736771.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), born = require('../born'), mench = require('../interactions'), listOrder = require('../listorder');
const N = Number, { ENTITY, INTENT, INCLUDE, MENTION, REPLY, NEXT, INCLUDES_ANY, VIEWED_ANY, LIKE, FOLLOW, SEEN_INTENT } = ID;
let passed = 0; const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n ', e); process.exitCode = 1; } };

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, spaces = require('../spaces');
  // the reading rule and the size of a tree, as server.js has them
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.')), reach = /const REACH = `([^`]+)`/.exec(src)[1];
  const { GRANTED, LIMITS, OPEN } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { GRANTED, LIMITS, OPEN };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); spaces.stub([]);
    const add = async (by, type, o = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_num => $8, p_value => $9, p_id => $10) AS id', [ENTITY, by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.num ?? null, o.v ?? null, o.id ?? null]))[0].id);
    const KIND = { mentions: ID.MENTIONS, ideas: ID.IDEAS, views: ID.VIEWS, follows: ID.FOLLOWS }, TYPES = { mentions: [MENTION, INCLUDES_ANY], ideas: [NEXT, REPLY, VIEWED_ANY], views: [LIKE, SEEN_INTENT], follows: [FOLLOW] };
    for (const id of [...Object.values(TYPES).flat(), ID.INTENT_ORDER, ID.START]) if (!(await mench.entities(q, { id }, '1')).length) await add(ENTITY, ENTITY, { v: '@T' + id + '\n\nT' + id, id });
    for (const [k, list] of Object.entries(TYPES)) for (const id of list) if (!(await mench.links(q, { entity_in: KIND[k], entity_out: id }, '1')).length) await add(ENTITY, INCLUDE, { ui: KIND[k], uo: id });
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT greatest(max(id), 9000000) FROM mench.interactions))`);
    const E = {}; for (const h of ['Ann', 'Bo', 'Cy', 'PageMenu', 'PreviousIntents', 'NextIntents']) E[h] = await add(ENTITY, ENTITY, { v: '@' + h + '\n\n' + (h.endsWith('Intents') ? h.slice(0, -7) : h) });
    // Ann's intent: it leads to two, answers one, is led to by one and answered by three (one of them for Bo alone), and one opens to whoever saw it
    const P = {}, intent = async (by, h) => (P[h] = await add(E[by], INTENT, { v: '#' + h + '\n' + h + ' says' })), link = (by, type, from, to, num) => add(E[by], type, { pi: P[from], po: P[to], num });
    for (const [by, h] of [['Bo', 'Question'], ['Ann', 'Second'], ['Ann', 'First'], ['Ann', 'Middle'], ['Bo', 'Above'], ['Bo', 'Old'], ['Cy', 'New'], ['Bo', 'Aside'], ['Cy', 'Later'], ['Ann', 'Hidden']]) await intent(by, h);
    await add(E.Bo, INCLUDES_ANY, { pi: P.Aside, ui: E.Bo }); await add(E.Ann, INCLUDES_ANY, { pi: P.Hidden, ui: E.Ann });
    await link('Ann', REPLY, 'Middle', 'Question', 1); await link('Ann', NEXT, 'Middle', 'First', 2); await link('Ann', NEXT, 'Middle', 'Second', 3); await link('Ann', NEXT, 'Middle', 'Hidden', 4); await link('Bo', NEXT, 'Above', 'Middle', 1); await link('Ann', NEXT, 'Hidden', 'Middle', 1);
    for (const [by, h] of [['Bo', 'Old'], ['Cy', 'New'], ['Bo', 'Aside']]) await link(by, REPLY, h, 'Middle', 1); await link('Cy', VIEWED_ANY, 'Later', 'Middle', 1); await add(E.Bo, ID.LISTED_INTENT, { ui: E.Bo, uo: FOLLOW, po: P.Middle }); await add(E.Cy, LIKE, { ui: E.Cy, pi: P.Middle });

    let perPage = 50, chosen = null; const word = e => ({ id: N(e.id), handle: e.handle, name: e.name, cover: '', about: e.handle }), entries = async ids => { const at = new Map((await mench.entities(q, { id: ids }, 'id, handle, name')).map(e => [N(e.id), word(e)])); return ids.map(id => at.get(id)); };
    const DEFAULT = [E.NextIntents, E.PreviousIntents, ID.MENTIONS, ID.VIEWS], kinds = { kinds: Object.entries(TYPES).map(([key, list]) => ({ key, types: list.map(id => ({ id })) })) }, nothing = async () => null, names = async ids => new Map((await mench.entities(q, { id: ids }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const page = require('./5736771')({ context: { tabOf: async () => 0 }, READABLE: () => 'true', listBar: { empties: async () => [], takes: async () => null }, fields: { writes: async me => !!me && me.id === E.Ann, lacking: async () => true }, agree: { of: nothing }, story: { mark: async () => 0 }, APPS_HOME: 1, CARD: 'p.id, p.hashtag, p.body, p.entity_creator AS creator', COUNTS_ONLY: 'counts only', EVERY_LIST: 'every list', GRANTED, INSIDE_ALL: 'a', INSIDE_LINES: 'b', INVOICE: 0,
      pageMenu: { parts: async () => [], of: async () => ({ own: !!chosen, entries: await entries(chosen || DEFAULT) }), offers: async () => entries([...DEFAULT, ID.FOLLOWS]), holds: async () => '', mayOf: async (kind, me, p) => !!me && me.id === N(p.creator) }, LEGEND: { intentOrder: ID.INTENT_ORDER }, LIMITS, NOISE: /^$/, OPEN, REACH: reach,
      T: { next: NEXT, reply: REPLY, mention: MENTION, start: ID.START, startEntity: ID.START, single: 0, multi: 0, text: 0, required: 0 }, TITLE: x => `split_part(${x}, E'\\n', 1)`, agreements: { at: nothing }, ai: { translationsOf: async () => [], mine: async () => [], flow: { card: nothing }, rankingFor: nothing, standingAt: nothing, checksOf: nothing },
      countOf: async (sql, args) => N((await q(sql, args))[0].n), counted: q, drive: { at: nothing }, formerly: nothing, hiddenTypes: async () => new Set([SEEN_INTENT]), legend: async () => ({ perPage }), lookup: async () => [], named: x => x, present: async (rows, how = {}) => { const who = await names(rows.map(r => N(r.creator))); return rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, author: { handle: who.get(N(r.creator)) }, via: r.via && N(r.via), embeds: how.embeds })); },
      q, quiet: String, opens: () => false, readers: { of: async () => [], count: async () => 0 }, social: { TYPE: { follow: FOLLOW }, FOLLOWS_IT: require('./3453406').FOLLOWS_IT, unheard: async me => (me && me.muted ? ` AND p.entity_creator <> ${me.muted}` : '') }, typesNow: async () => kinds, under: async id => (await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: INCLUDE, alone: true }, 'u.id, u.handle, u.name', listOrder.UNDER('l'))).map(word), viaOf: id => ({ name: 'T' + id }) });
    const me = (h, more) => (h ? { id: E[h], handle: h, powers: [], ...more } : null), open = (who, tab, more = {}, tag = 'Middle') => page.intent({ id: ENTITY }, tag, typeof who === 'object' ? who : me(who), tab, more.before, more.only), tabs = p => p.menu.map(t => [t.name, t.count]);
    const lists = p => [p.list.intents.map(x => x.hashtag), p.list.rows.map(r => (r.hashtag || r.handle) + (r.locked ? ' (closed)' : ''))];

    await test('what comes next: whoever answers it, the newest first, and then what it leads to, in the order its author gave them', async () => {
      const p = await open(''); assert.deepStrictEqual([p.list.tab, p.list.shape, ...lists(p)], ['NextIntents', 'next', ['New', 'Old'], ['First', 'Second', 'Hidden (closed)']]); assert.deepStrictEqual(tabs(p), [['Next', 5], ['Previous', 2], ['Views', 1]]);
      assert.strictEqual(p.customizes, undefined);
      const c = await open('Cy'); assert.deepStrictEqual(lists(c)[0], ['Later', 'New', 'Old'], 'one that opens to whoever saw it comes after it as well, for who may read it'); assert.deepStrictEqual(c.list.types.map(t => [t.id, t.count]).sort(), [[NEXT, 3], [REPLY, 2], [VIEWED_ANY, 1]].sort());
      assert.deepStrictEqual([(await open('Ann')).lacks, (await open('Bo')).lacks], [true, undefined], 'whoever may change it is told that it could have a field more');
      assert.deepStrictEqual(lists(await open('Bo'))[0], ['Aside', 'New', 'Old'], 'an answer for him alone is among them for him'); assert.deepStrictEqual(lists(await open('Ann')), [['New', 'Old'], ['First', 'Second', 'Hidden']]); assert.strictEqual((await open('Ann')).customizes, true);
      assert.deepStrictEqual(lists(await open({ ...me('Ann'), muted: E.Cy }))[0], ['Old'], 'whom she muted answers nothing to her');
    });
    await test('what came before: the one it answers, and then those that lead to it. One the reader may not open is not named by what it says itself', async () => {
      const p = await open('', 'previousintents'); assert.deepStrictEqual([p.list.tab, p.list.asked, ...lists(p)], ['PreviousIntents', true, [], ['Question', 'Above']]); assert.deepStrictEqual(p.list.rows.map(r => r.stored), ['#' + P.Question, undefined], 'how this intent keeps the reference, where it is its own'); assert.deepStrictEqual(lists(await open('Ann', 'PreviousIntents'))[1], ['Question', 'Hidden', 'Above']);
      assert.deepStrictEqual(lists(await open('', '', {}, 'First'))[1], ['Middle'], 'the one before it, seen from the next'); assert.strictEqual((await open('', '', {}, 'First')).list.tab, 'PreviousIntents'); assert.deepStrictEqual(lists(await open('Cy', '', {}, 'Later')), [[], ['Middle']]); assert.deepStrictEqual(await open('', '', {}, 'Later'), { locked: true, hashtag: 'Later' }); assert.deepStrictEqual(await open('Bo', '', {}, 'Later'), { locked: true, hashtag: 'Later', first: [['Middle']], past: [] }, 'whoever it opens to once they have read another is told which'); assert.deepStrictEqual(lists(await open('', '', {}, 'Question')), [['Middle'], []]);
      assert.deepStrictEqual((await open('', '', {}, 'Question')).list.intents[0].embeds, 'only', 'the only answer stands open'); assert.deepStrictEqual((await open('')).list.intents[0].embeds, 'else');
    });
    await test('a page at a time, and one type alone', async () => {
      perPage = 2; const got = []; let at; for (let i = 0; i < 9; i++) { const p = await open('', 'NextIntents', { before: at }); got.push(lists(p)); at = p.list.more; if (!at) break; } perPage = 50;
      assert.deepStrictEqual(got, [[['New', 'Old'], []], [[], ['First', 'Second']], [[], ['Hidden (closed)']]]); assert.deepStrictEqual(lists(await open('', 'NextIntents', { only: String(NEXT) })), [[], ['First', 'Second', 'Hidden (closed)']]); assert.deepStrictEqual(lists(await open('', 'NextIntents', { only: String(REPLY) })), [['New', 'Old'], []]);
    });
    await test('the steps of a walk are met one at a time, by everybody but its writer', async () => { const m = await add(E.Ann, MENTION, { pi: P.Middle, ui: ID.START }); assert.deepStrictEqual(lists(await open(''))[1], []); assert.strictEqual(lists(await open('Ann'))[1].length, 3); await mench.takeBack(q, ENTITY, E.Ann, m); });
    await test('a list its menu leaves out opens at its address, by the names it had as well, and who follows it is its writer\'s to see', async () => {
      chosen = [ID.VIEWS, ID.FOLLOWS]; const p = await open('Ann'); assert.deepStrictEqual(p.menu.map(t => [t.id, t.count, t.closed]), [[ID.VIEWS, 1, false], [ID.FOLLOWS, 1, true]]); assert.strictEqual(p.list.tab, p.menu[0].key); assert.deepStrictEqual(tabs(await open('Bo')).length, 1);
      for (const old of ['replies', 'references', 'quoted', 'refs', 'Next']) assert.deepStrictEqual([(await open('', old)).list.tab, (await open('', old)).list.asked], ['NextIntents', true], old); assert.strictEqual((await open('', 'nothing')).list.asked, undefined);
      const f = await open('Ann', p.menu[1].key); assert.deepStrictEqual([f.list.rows.map(r => r.handle), f.list.rows[0].hashtag], [['Bo'], '']); chosen = null;
      assert.deepStrictEqual((await open('Bo', 'counts only')).tabs.map(t => t.count), [6, 2, 1]); const all = await open('Ann', 'every list'); assert.deepStrictEqual([all.id, all.name, all.customizes, all.tabs.map(t => t.count)], [P.Middle, '#Middle', true, [5, 3, 0, 1, 1]], 'what it could hold, with nothing in it too');
    });
  } finally { spaces.stub([]); await pool.end(); }
}

// where an address leads that no intent has any more. `had`: which intent had each hashtag before ('#name'), and what it is called now; `app`: the app whose address it was (hadAddress, apps/6287.js)
const page = ({ had = {}, app = '' }) => require('./5736771')({ q: async () => [], formerly: async (sign, name) => had[sign + name.toLowerCase()] || null, hadAddress: async name => (name === 'reports' ? app : ''),
  LIMITS: [], OPEN: '$L', GRANTED: () => 'false', CARD: 'p.id', TITLE: '', T: {} }).intent({ id: 9 }, 'reports', null);
const moved = () => test('an address no intent has any more leads to the app or the intent that had it', async () => {
  assert.deepStrictEqual(await page({ had: { '#reports': 'ReportsPost' }, app: 'Operations' }), { movedApp: 'Operations' }, 'the old address of an app leads to the app, also where an intent once had that name');
  assert.deepStrictEqual(await page({ had: { '#reports': 'ReportsPost' } }), { moved: 'ReportsPost' }, 'else a hashtag an intent had before leads to that intent');
  assert.strictEqual(await page({}), null);
});

(async () => { await moved(); if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  if (!process.exitCode) console.log('the page of an intent: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database)')); })();
