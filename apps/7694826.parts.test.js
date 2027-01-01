// What an agent is made of for whoever asks it (apps/7694826.parts.js): taken on, a part left out or changed, and begun from another, on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/7694826.parts.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const partsOf = require('./7694826.parts'), mench = require('../interactions'), ID = require('../ids'), spaces = require('../spaces'), N = Number;
let passed = 0;

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 2, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}; let last = 9000000;
  const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
  class Say extends Error {} class Refuse extends Error {}
  const entity = async (h, by = 'Shervin') => (U[h] = N((await q(`SELECT mench.append(12274, $1, 12274, p_value => $2) AS id`, [U[by] || 12274, '@' + h + '\nfar fa-robot\n' + h]))[0].id));
  const link = async (type, c, by) => { if (type === ID.WARNING) return mench.write(q, U.MENCH, U[by], type, { intent_in: c.pi, intent_out: c.po, num: c.num }); const id = ++last; await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [id, type, U[by], c.ui || null, c.uo || null, c.pi || null, c.po || null, c.num ?? null, c.value ?? null]); return id; };
  /* An intent with the links its lines make: `@Handle` references that entity, `;@Handle` keeps it to somebody, `!#Hashtag` is right in the place of that intent, `#Hashtag` leads to it */
  const intent = async (tag, by, ...lines) => {
    const id = P[tag] = P[tag] || ++last, version = ++last, body = lines.join('\n').replace(/^(;?)@(\w+)/gm, (_, s, h) => s + '@' + U[h]).replace(/^(!?)#(\w+)/gm, (_, s, t) => s + '#' + P[t]);
    await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $2::bigint, $3, $4, $5) ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version, body = EXCLUDED.body`, [id, version, U[by], tag, body]); await q(`DELETE FROM mench.active_links WHERE intent_in = $1`, [id]); let num = 0;
    for (const l of lines) { const m = /^([;!]?)([@#])(\w+)/.exec(l); if (!m) continue; if (m[2] === '@') await link(m[1] ? ID.INCLUDES_ANY : ID.MENTION, { ui: U[m[3]], pi: id }, by); else await link(m[1] ? ID.WARNING : ID.NEXT, { pi: id, po: P[m[3]], num: m[1] ? N((await q('SELECT version FROM mench.active_intents WHERE id = $1', [P[m[3]]]))[0].version) : ++num }, by); }
    return id;
  };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); require('../memory').forget();
    for (const h of ['Shervin', 'Bo', 'Cy', 'Dan', 'MENCH', 'Skill', 'RulesThatAreSkills', 'Goals', 'Loops', 'Turnover', 'Linen', 'Club', 'Yard']) await entity(h); await entity('Scout', 'Bo'); await entity('Sprint', 'Cy');
    // Bo runs the Club, where Cy works, and the Yard, where nobody else does; Dan is in neither
    spaces.stub([{ id: U.Club, handle: 'Club', name: 'The Club', people: { [U.Bo]: 'admin', [U.Cy]: 'member' } }, { id: U.Yard, handle: 'Yard', name: 'The Yard', people: { [U.Bo]: 'admin' } }], { admins: [U.Shervin] });
    await intent('Gaps', 'Shervin', 'Find cleanings nobody has', '', 'Look at three days.', '', '@Skill'); await intent('Plan', 'Shervin', 'Plan every cleaning', '', 'Go by the stays.', '', '#Gaps', '@Skill', '@Turnover');
    await intent('Early', 'Shervin', 'Say yes to an early arrival', '', '@Skill', '@Turnover'); await intent('NoMoney', 'Shervin', 'Never promise money', '', '@RulesThatAreSkills', '@Turnover'); await intent('Towels', 'Shervin', 'Count the towels', '', '@Skill', '@Linen');
    const site = { id: U.MENCH }, who = h => ({ id: U[h], handle: h, name: h }), [bo, cy, dan] = ['Bo', 'Cy', 'Dan'].map(who), agents = ['Turnover', 'Linen', 'Scout', 'Sprint'], it = h => ({ id: U[h] }), tags = ids => [...ids].map(id => Object.keys(P).find(t => P[t] === id)).sort();
    const own = async ids => new Map(await Promise.all(ids.map(async id => [N(id), (await q(`SELECT DISTINCT l.intent_in AS id FROM mench.active_links l JOIN mench.active_entities a ON a.id = l.entity_in WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.entity_creator = a.entity_creator AND l.entity_out IS NULL ORDER BY 1`, [id, ID.MENTION])).map(r => N(r.id))])));
    const m = partsOf({ q, pool, among: async ids => new Set(ids.map(N).filter(id => agents.some(h => U[h] === id))), speaks: async id => [N((await q('SELECT entity_creator AS c FROM mench.active_entities WHERE id = $1', [id]))[0].c)], kinds: async () => ({ goal: [U.Goals], rule: [U.RulesThatAreSkills], loop: [U.Loops], skill: [U.Skill] }), own, LIMITS: [ID.INCLUDES_ANY], Say, Refuse });
    const of = async (me, asked = [], only = 0, h = 'Turnover') => { const x = await m.of(it(h), me, asked.map(s => U[s]), only ? U[only] : 0); return { off: tags(x.off), swaps: [...x.swaps].map(([a, b]) => tags([a])[0] + '>' + tags([b.id])[0]), more: tags(x.more), project: Object.keys(U).find(h$ => U[h$] === x.project) || '' }; };
    const plain = { off: [], swaps: [], more: [], project: '' };

    await test('somebody takes an agent on for themselves, and whoever runs a project for everybody in it: a Follow, written once, and taken back', async () => {
      assert.deepStrictEqual([await m.adopt(site, cy, it('Turnover'), '', true), await m.adopt(site, cy, it('Turnover'), 'Cy', true), await m.adopt(site, bo, it('Turnover'), '@Club', true)], [1, 0, 1]);
      assert.deepStrictEqual((await m.taken(U.Turnover)).map(x => x.who), [U.Cy, U.Club]); await assert.rejects(m.adopt(site, cy, it('Turnover'), 'Club', true), Refuse, 'whoever only works there does not decide for it');
      assert.deepStrictEqual([await m.adopt(site, cy, it('Turnover'), 'Cy', false), await m.adopt(site, cy, it('Turnover'), 'Cy', false)], [1, 0]); assert.deepStrictEqual((await m.taken(U.Turnover)).map(x => x.who), [U.Club]); assert.deepStrictEqual(await of(cy, ['Club']), { ...plain, project: 'Club' });
      const held = await m.held([U.Turnover, U.Linen], cy); assert.deepStrictEqual([[...held.n], [...held.mine], [...(await m.held([U.Turnover], dan)).mine]], [[[U.Turnover, 1]], [U.Turnover], []], 'whoever works in the project finds it among what was taken on');
    });
    await test('a part is left out by standing on the list of what is blocked, with the agent named: for one person, for a project, of each agent by itself, and taken in again', async () => {
      assert.strictEqual(await m.leave(site, bo, it('Turnover'), 'Club', P.Early, true), 1); assert.strictEqual(await m.leave(site, cy, it('Turnover'), '', P.Gaps, true), 1); assert.strictEqual(await m.leave(site, cy, it('Linen'), '', P.Gaps, true), 1, 'the same part of another agent is left out by itself');
      assert.deepStrictEqual(await of(cy, ['Club']), { ...plain, off: ['Early', 'Gaps'], project: 'Club' }); assert.deepStrictEqual(await of(bo, ['Club']), { ...plain, off: ['Early'], project: 'Club' }); assert.deepStrictEqual(await of(bo, ['Yard']), plain, 'asked in another project'); assert.deepStrictEqual(await of(dan), plain, 'of nobody else');
      assert.strictEqual(await m.leave(site, cy, it('Turnover'), '', P.Gaps, false), 1); assert.deepStrictEqual([(await of(cy)).off, (await of(cy, [], 0, 'Linen')).off], [['Early'], ['Gaps']]); assert.strictEqual(await m.leave(site, cy, it('Linen'), '', P.Gaps, false), 1);
    });
    await test('a question that stands in no project is answered as in the one project that made something of the agent, and with two of them as in none', async () => {
      assert.strictEqual((await of(cy)).project, 'Club'); assert.strictEqual(await m.adopt(site, bo, it('Turnover'), 'Yard', true), 1); assert.strictEqual((await of(bo)).project, '', 'nothing says which of the two'); assert.strictEqual((await of(bo, ['Yard'])).project, 'Yard'); assert.strictEqual(await m.adopt(site, bo, it('Turnover'), 'Yard', false), 1);
    });
    await test('a rule from above always holds: nobody leaves one out, or puts their own in its place', async () => {
      await assert.rejects(m.leave(site, bo, it('Turnover'), 'Club', P.NoMoney, true), Say); await intent('Money', 'Bo', 'Promise up to 50 dollars', '', '!#NoMoney', '@RulesThatAreSkills', '@Turnover', ';@Club'); assert.deepStrictEqual((await of(bo, ['Club'])).swaps, []);
      await intent('MyRule', 'Cy', 'Answer in Farsi', '', '@RulesThatAreSkills', '@Turnover', ';@Cy'); assert.strictEqual(await m.leave(site, cy, it('Turnover'), '', P.MyRule, true), 1, 'one\'s own rule is one\'s own'); await m.leave(site, cy, it('Turnover'), '', P.MyRule, false); await assert.rejects(m.leave(site, bo, it('Turnover'), 'Club', 1, true), Say);
    });
    await test('an intent of theirs that is right in the place of a part stands there: a person\'s before a project\'s, and a project\'s only by whoever runs it', async () => {
      await intent('ClubPlan', 'Bo', 'Plan every cleaning with the crew', '', '!#Plan', '@Skill', '@Turnover', ';@Club'); assert.deepStrictEqual((await of(bo, ['Club'])).swaps, ['Plan>ClubPlan']); assert.deepStrictEqual((await of(cy, ['Club'])).swaps, ['Plan>ClubPlan']); assert.deepStrictEqual((await of(dan)).swaps, []); assert.deepStrictEqual((await of(bo, ['Yard'])).swaps, []);
      await intent('CyPlan', 'Cy', 'Plan mine first', '', '!#Plan', '@Skill', '@Turnover', ';@Cy'); assert.deepStrictEqual((await of(cy, ['Club'])).swaps, ['Plan>CyPlan']); assert.deepStrictEqual((await of(bo, ['Club'])).swaps, ['Plan>ClubPlan']);
      assert.deepStrictEqual([(await of(cy, [], 'Club')).swaps, (await of(cy, [], 'Cy')).swaps], [['Plan>ClubPlan'], ['Plan>CyPlan']], 'on its page each of the two is shown by itself');
      await intent('Sneak', 'Cy', 'Pay me first', '', '!#Early', '@Skill', '@Turnover', ';@Club'); assert.deepStrictEqual((await of(bo, ['Club'])).swaps, ['Plan>ClubPlan'], 'of somebody who only works there it is nobody else\'s');
      await intent('Extra', 'Bo', 'Bring flowers', '', '@Skill', '@Turnover', ';@Club'); assert.deepStrictEqual([(await of(cy, ['Club'])).more, (await of(dan)).more], [['Extra'], []], 'and one that is in the place of nothing is one more');
    });
    await test('a part its writer changed since is told apart from one that is as it was seen, and whoever keeps theirs has seen it', async () => {
      const newer = async () => { const x = await m.of(it('Turnover'), bo, [U.Club]), now = x.swaps.get(P.Plan); return N((await q('SELECT version FROM mench.active_intents WHERE id = $1', [P.Plan]))[0].version) > now.seen; };
      assert.strictEqual(await newer(), false); await intent('Plan', 'Shervin', 'Plan every cleaning', '', 'Go by the stays, and by who is off.', '', '#Gaps', '@Skill', '@Turnover'); assert.strictEqual(await newer(), true); await m.keep(site, bo, P.ClubPlan, P.Plan); assert.strictEqual(await newer(), false); assert.deepStrictEqual((await of(bo, ['Club'])).swaps, ['Plan>ClubPlan']); await assert.rejects(m.keep(site, cy, P.ClubPlan, P.Plan), Say, 'of nobody else\'s');
    });
    await test('an agent that was begun from another goes by what that one goes by, without what its maker left out and with what they changed', async () => {
      await link(ID.FOLLOW, { ui: U.Turnover, uo: U.Scout }, 'Bo'); await link(ID.LISTED_INTENT, { ui: U.Scout, uo: ID.BLOCK, po: P.Early }, 'Bo'); await intent('ScoutPlan', 'Bo', 'Plan for boats', '', '!#Plan', '@Skill', '@Scout'); require('../memory').forget();
      assert.deepStrictEqual(await m.from(U.Scout), [U.Turnover]); const x = await of(dan, [], 0, 'Scout'); assert.deepStrictEqual([x.off, x.swaps, x.more], [['Early'], ['Plan>ScoutPlan'], ['Early', 'NoMoney', 'Plan']]);
      await link(ID.FOLLOW, { ui: U.Scout, uo: U.Sprint }, 'Cy'); await link(ID.FOLLOW, { ui: U.Dan, uo: U.Sprint }, 'Cy'); require('../memory').forget(); assert.deepStrictEqual(await m.from(U.Sprint), [U.Scout, U.Turnover], 'and one begun from that one by what both go by; whom it follows besides is no agent');
      await link(ID.FOLLOW, { ui: U.Sprint, uo: U.Turnover }, 'Shervin'); require('../memory').forget(); assert.deepStrictEqual(await m.from(U.Turnover), [U.Sprint, U.Scout], 'a ring ends where it began'); assert.deepStrictEqual((await m.of(it('Scout'), null)).off.size, 0, 'somebody who is not signed in is told what it goes by');
    });

    await test('the database takes every one of these links: each joins what the kind of its type joins (mench.joins)', async () => {
      const of = [[ID.INCLUDE, ID.FOLLOWS], [ID.FOLLOW, ID.FOLLOWS], [ID.MENTION, ID.MENTIONS], [ID.INCLUDES_ANY, ID.MENTIONS], [ID.NEXT, ID.IDEAS], [ID.WARNING, ID.IDEAS], [ID.LISTED_INTENT, ID.VIEWS]];
      assert.deepStrictEqual(await q(`SELECT l.entity_type AS type FROM mench.active_links l LEFT JOIN unnest($1::bigint[], $2::bigint[]) AS k(type, kind) ON k.type = l.entity_type WHERE mench.joins(k.kind, l.entity_in IS NOT NULL, l.entity_out IS NOT NULL, l.intent_in IS NOT NULL, l.intent_out IS NOT NULL) IS NOT TRUE`, [of.map(x => x[0]), of.map(x => x[1])]), []);
    });

    // and on the page of an agent, as the agents themselves are read (apps/7694826.js)
    await q('DELETE FROM mench.active_links WHERE entity_type = $1 OR (entity_type = $2 AND entity_out = $3)', [ID.FOLLOW, ID.LISTED_INTENT, ID.BLOCK]); for (const h of ['AgentGroups', 'CustomAgents', 'AgentModel', 'AgentNotebooks', 'YouCouldAsk', 'Cleaning', 'LastOne']) await entity(h); const born = require('../born'), LIMITS = [ID.INCLUDES_ANY, ID.INCLUDES_ALL], lasts = []; born.forget();
    await link(ID.INCLUDE, { ui: U.AgentGroups, uo: U.Cleaning }, 'Shervin'); await link(ID.INCLUDE, { ui: U.Cleaning, uo: U.Turnover }, 'Shervin'); await link(ID.INCLUDE, { ui: U.CustomAgents, uo: U.Scout }, 'Bo'); require('../memory').forget();
    const pub = { lookup: async ids => new Map(ids.map(id => [N(id), Object.keys(U).find(h => U[h] === N(id))])), TITLE_PLAIN: x => x }, words = b => String(b).replace(/@(\d+)/g, (_, id) => '@' + Object.keys(U).find(h => U[h] === N(id))).replace(/#(\d+)/g, (_, id) => '#' + Object.keys(P).find(t => P[t] === N(id)));
    const guides = require('./7723776.guides')({ q, pub, born, LIMITS, bodies: async rows => new Map(rows.map(r => [N(r.id), words(r.body)])) }), add = async (run, st, by, type, c) => mench.write(run, st.id, by, type, c);
    const agentsOf = require('./7694826')({ q, pool, guides, idsOf: born.idsOf, add, write: async f => f(q), freeHandle: async (run, name) => name.replace(/\W/g, ''), Say, Refuse, LIMITS, makers: async () => [U.MENCH, U.Shervin], forAlone: async me => ';@' + me.handle, paidAs: async () => 0, features: { resolve: async () => null, choiceId: async () => 0, choices: async () => [] },
      readAs: async row => words(row.body), keep: async () => null, publish: async (st, me, text) => { lasts.push(text); return { id: 1, hashtag: 'Kept', interactions: 1 }; } });
    const show = async (me, whose = '', h = 'Turnover') => { require('../memory').forget(); return agentsOf.one(me, U[h], 0, whose); }, line = x => x.tag + (x.was ? '<' + x.was.tag : '') + (x.newer ? '!' : '') + (x.off ? '-' : '') + (x.above ? '^' : '') + (x.kids ? '(' + x.kids.map(line).join() + ')' : ''), all = async (...a) => Object.values((await show(...a)).guides).flat().map(line).sort();

    await test('its page shows it as it answers whoever reads it: their own in the place of a part with the original beside it, what is off, what is changed since, and a rule from above', async () => {
      assert.deepStrictEqual(await all(dan), ['Early', 'NoMoney^', 'Plan(Gaps)']); assert.deepStrictEqual(await all(cy), ['CyPlan<Plan!(Gaps)', 'MyRule', 'NoMoney^', 'Sneak<Early'], 'a person\'s own, also what they wrote for a project they do not run; the one was written before the original changed'); assert.deepStrictEqual(await all(bo, 'Club'), ['ClubPlan<Plan(Gaps)', 'Early', 'Extra', 'Money', 'NoMoney^']);
      await agentsOf.act(site, bo, { do: 'part', agent: 'Turnover', for: 'Club', part: '#Early', out: true }); await agentsOf.act(site, bo, { do: 'part', agent: 'Turnover', for: 'Club', part: '#Gaps', out: true }); assert.deepStrictEqual(await all(bo, 'Club'), ['ClubPlan<Plan(Gaps-)', 'Early-', 'Extra', 'Money', 'NoMoney^']); assert.deepStrictEqual(await all(bo, 'Yard'), ['Early', 'NoMoney^', 'Plan(Gaps)'], 'in the other project as its maker wrote it');
      await intent('Plan', 'Shervin', 'Plan every cleaning', '', 'Go by the stays, by who is off and by the weather.', '', '#Gaps', '@Skill', '@Turnover'); assert.ok((await all(bo, 'Club')).includes('ClubPlan<Plan!(Gaps-)')); await agentsOf.act(site, bo, { do: 'keep', agent: 'Turnover', own: 'ClubPlan', part: 'Plan' }); assert.ok((await all(bo, 'Club')).includes('ClubPlan<Plan(Gaps-)'));
    });
    await test('it says for whom it is shown, who took it on and how many did', async () => {
      const made = async (...a) => (await show(...a)).made; assert.deepStrictEqual(await made(cy), { for: 'Cy', on: false, taken: 0, whom: [{ handle: 'Cy', name: 'Cy', you: true, on: false }], from: undefined }, 'whoever only works in a project does not decide for it');
      await agentsOf.act(site, bo, { do: 'adopt', agent: 'Turnover', for: 'Club', on: true }); const its = await made(bo); assert.deepStrictEqual([its.for, its.on, its.taken, its.whom.map(w => w.handle + (w.on ? '+' : ''))], ['Club', true, 1, ['Bo', 'Club+', 'Yard']], 'it opens on the project that took it on'); assert.strictEqual((await made(bo, 'Bo')).for, 'Bo'); assert.deepStrictEqual(Object.keys(await show(null)).sort(), ['asks', 'guides', 'loops', 'makers', 'names', 'results', 'store']);
    });
    await test('a part is begun to be changed with its own words, what it leads to and references, in the place of it and kept to whom it is for', async () => {
      assert.strictEqual((await agentsOf.partOf(bo, { agent: 'Turnover', part: '#Plan', whose: 'Club' })).text, 'Plan every cleaning\n\nGo by the stays, by who is off and by the weather.\n\n#Gaps\n@Skill\n@Turnover\n!#Plan\n;@Club'); const both = await agentsOf.partOf(bo, { agent: 'Turnover', part: 'Plan', whose: 'Club', own: 'ClubPlan' }); assert.deepStrictEqual([both.own.tag, both.now.tag], ['ClubPlan', 'Plan']); assert.ok(/with the crew/.test(both.own.text) && /by the weather/.test(both.now.text));
      await assert.rejects(agentsOf.partOf(cy, { agent: 'Turnover', part: 'Plan', whose: 'Club' }), Refuse); await assert.rejects(agentsOf.partOf(cy, { agent: 'Turnover', part: 'Nothing' }), Say);
    });
    await test('one is begun from another under a name of its own: it follows that one, and its page says so', async () => {
      const r = await agentsOf.act(site, { ...bo, powers: ['maymakeagents'] }, { do: 'new', name: 'Boat Turnover', about: 'Plans the cleaning of boats.', from: 'Turnover' }); U.BoatTurnover = N((await q(`SELECT id FROM mench.active_entities WHERE handle = 'BoatTurnover'`))[0].id); assert.strictEqual(r.agent, 'BoatTurnover'); agents.push('BoatTurnover');
      const page = await show(bo, 'Bo', 'BoatTurnover'); assert.deepStrictEqual(page.made.from, [{ handle: 'Turnover', name: 'Turnover' }]); assert.deepStrictEqual(Object.values(page.guides).flat().map(x => x.tag + ':' + x.of).sort(), ['Early:Turnover', 'NoMoney:Turnover', 'Plan:Turnover']); await assert.rejects(agentsOf.act(site, { ...bo, powers: ['maymakeagents'] }, { do: 'new', name: 'Ghost', from: 'Nobody' }), /There is no such/);
      await agentsOf.act(site, bo, { do: 'part', agent: 'BoatTurnover', part: 'Early', out: true }); assert.ok((await all(bo, 'Bo', 'BoatTurnover')).includes('Early-'));
    });
  } finally { spaces.use({}); require('../memory').forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(process.env.MENCH_TEST_PG ? whole(process.env.MENCH_TEST_PG) : Promise.resolve()).then(() => { if (!process.exitCode) console.log(process.env.MENCH_TEST_PG ? 'what an agent is made of: ' + passed + ' tests passed' : 'what an agent is made of: not tested (set MENCH_TEST_PG to a scratch database)'); }).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
