// App 3895805 on mench.com: AI Settings (@AISettings, born @AIUsage). What Mench is, in full: https://mench.com/about
// What answers took and what that cost, read back from Mench; a member's settings; and the budgets and limits that keep to them.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const listOrder = require('../listorder'), { ANSWERS } = require('../readers');
const { BORN, idsOf } = require('../born'), harness = require('./5705434'), failures = require('./5706136'), guardRules = require('./5706500'), route = require('./5705432');
const { PAYS, ASKS, SAID } = require('./3895805.tally'), { INCLUDE, PIN_ENTITY, REMOVAL, REPLY, CURRENCIES, LISTED_INTENT: LISTED } = require('../ids'), { onList, saysFor } = require('../listed');
const HOUR = require('../numbers')({ picks: 'AnswersPickedAnHour' }), PICKS = require('../numbers')({ days: 'DaysAPickCounts' }), BUDGET = require('../numbers')({ near: ['PercentOfABudgetThatIsNear', 0.01] }), PLACED = [INCLUDE, PIN_ENTITY], N = Number, MINUTE = 60000;
const { made } = require('../memory');
module.exports = ({ q, log, scores, pub, apps, agentRules, listedOn, picking, write, add, agents, guard, connections, features, versions, plainId }) => {
  const { Say, Refuse } = pub;
  // What an answer took, kept on Mench by the answer itself: its lead intent references the entity that stands for each
  // measure, with the number after it, as any intent may ("@InputTokens 1300"). The cost is worked out at the list price of
  // the version that wrote it, where Mench prices that version (@InputPrice, @OutputPrice: dollars a million tokens,
  // as the value of the link that lists the version), and logged to the cost entity of the currency those prices are in:
  // the entity listed both under @AIUsage and under that currency. All of these are entities and links on Mench (registry.js).
  // Pictures and video are measured the same way (@ImagesMade, @VideoSeconds) and priced from @ImagePrice (a picture) and
  // @VideoPrice (a second), or by the token for a picture model priced that way; their cost is added to the answer's. Sound put
  // into words is measured by @SoundSeconds and priced from @SoundPrice, a second of it.
  const FIELD = { input: 'inputtokens', output: 'outputtokens', app: 'aiusage', inPrice: 'inputprice', outPrice: 'outputprice', perToken: 'characterspertoken', image: 'imagesmade', video: 'videoseconds', imgPrice: 'imageprice', vidPrice: 'videoprice', sound: 'soundseconds', soundPrice: 'soundprice', search: 'websearches', searchPrice: 'websearchprice', usd: 'usdollars', time: harness.BORN.seconds, rounds: harness.BORN.rounds,
    cached: 'cachedinputtokens', wrote: 'cachewritetokens', cachedPrice: 'cachedinputprice', writePrice: 'cachewriteprice',
    auto: harness.BORN.auto, batch: harness.BORN.batch, team: harness.BORN.team, flow: harness.BORN.flowRun, runs: harness.BORN.runs, sandbox: harness.BORN.sandbox, rank: harness.BORN.rank, things: harness.BORN.things, fell: harness.BORN.fallback, dayCap: harness.BORN.day, weekCap: harness.BORN.week, monthCap: harness.BORN.month, overCap: harness.BORN.spent, appCap: harness.BORN.appBudget, modelCap: harness.BORN.modelBudget };      // @PaymentCurrency lists the currencies
  // the entities an answer is measured by and says of itself: they are the platform's to reference, not an AI's in its own words
  const measured = f => [f.rank, f.things, f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, f.sound, f.soundPrice, f.auto, f.batch, f.team, f.flow, f.runs, f.sandbox, f.fell, f.dayCap, f.weekCap, f.monthCap, f.overCap, f.appCap, f.modelCap, f.time, f.rounds, f.search, ...f.costs].filter(Boolean).map(x => N(x.id));
  async function fields() {
    // found by the handles they were born with, so each can be renamed on Mench
    const ids = await idsOf(q, Object.values(FIELD)), rows = await mench.entities(q, { id: Object.values(ids) }, 'id, handle');
    const of = h => rows.find(x => N(x.id) === ids[h]) || null;
    const f = { costs: [] }; for (const k of Object.keys(FIELD)) f[k] = of(FIELD[k]);
    // every cost entity, with its currency: an entity under @AIUsage that a currency lists as well
    if (f.app) f.costs = (await q(`SELECT u.id, u.handle, u.name, c.id AS cid, c.handle AS chandle, c.name AS cname, coalesce(c.cover, '') AS ccover FROM mench.active_links a JOIN mench.active_entities u ON u.id = a.entity_out
        JOIN mench.active_links b ON b.entity_out = u.id AND b.entity_type = $2 AND b.intent_in IS NULL AND b.intent_out IS NULL JOIN mench.active_entities c ON c.id = b.entity_in
        JOIN mench.active_links pc ON pc.entity_out = c.id AND pc.entity_in = $3 AND pc.entity_type = $2 AND pc.intent_in IS NULL AND pc.intent_out IS NULL
        WHERE a.entity_in = $1 AND a.entity_type = $2 AND a.intent_in IS NULL AND a.intent_out IS NULL ORDER BY ${listOrder.UNDER('a')}`, [f.app.id, INCLUDE, CURRENCIES]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, currency: { id: N(r.cid), handle: r.chandle, name: r.cname, cover: r.ccover } }));
    return f;
  }
  // What a version or a media model costs, from the price lists that list it: { input, output } dollars a million tokens, { each }
  // a picture, { second } a second of video, and the one currency all of those lists are under. Null when unpriced. An AI app is
  // asked what a look at the web costs with a key of its maker: { search }.
  async function priceOf(f, entityId) {
    const lists = [['input', f.inPrice], ['output', f.outPrice], ['cached', f.cachedPrice], ['wrote', f.writePrice], ['each', f.imgPrice], ['second', f.vidPrice], ['heard', f.soundPrice], ['search', f.searchPrice]].filter(x => x[1]);
    if (!lists.length || !entityId) return null;
    const rows = await mench.links(q, { entity_in: lists.map(x => x[1].id), entity_out: entityId, entity_type: INCLUDE, alone: true }, 'entity_in, value', 'id DESC');
    const at = id => { const r = rows.find(x => N(x.entity_in) === N(id)), v = r ? Number(String(r.value || '').replace(/[$,\s]/g, '')) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
    const p = {}, from = [];
    for (const [k, u] of lists) { const v = at(u.id); if (v !== null) { p[k] = v; from.push(N(u.id)); } }
    const tokenLists = [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id));
    if (p.input === undefined || p.output === undefined) { from.splice(0, from.length, ...from.filter(id => !tokenLists.includes(id))); delete p.input; delete p.output; delete p.cached; delete p.wrote; }      // tokens are priced both ways or not at all, and the cache's prices only beside them
    if (!from.length) return null;
    const cur = await q(`SELECT l.entity_out AS list, l.entity_in AS currency FROM mench.active_links l JOIN mench.active_links pc ON pc.entity_out = l.entity_in AND pc.entity_in = $2 AND pc.entity_type = $3 AND pc.intent_in IS NULL AND pc.intent_out IS NULL
      WHERE l.entity_out = ANY($1) AND l.entity_type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL`, [from, CURRENCIES, INCLUDE]);
    const sets = from.map(id => cur.filter(c => N(c.list) === id).map(c => N(c.currency))), both = sets[0].filter(c => sets.every(x => x.includes(c)));
    return both.length === 1 ? { ...p, currency: both[0] } : null;      // priced in one known currency, or not costed at all
  }
  // A member's own usage: every answer their keys paid for, by app, by version and by month, read back from Mench:
  // the answers that name them as the one who asked, and what each references under @InputTokens, @OutputTokens and a cost entity.
  // `range`: { from, to, tz } (apps/3904641.js). The answers written from one instant up to another, either left open, and the
  // time zone whose days and months they are counted by. Without one: everything, by the days of UTC.
  async function spent(me, range = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), zero = () => ({ answers: 0, input: 0, output: 0, cached: 0, images: 0, seconds: 0, took: 0, timed: 0, priced: 0, cost: {} });
    if (!f.input || !f.output) return { ok: true, apps: [], months: [], days: [], total: zero(), currencies: [] };
    const rows = await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.active_links lu ON lu.entity_in = v.id AND lu.entity_type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($5) AND lv.entity_type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT a.entity_creator AS version, (SELECT app FROM versions WHERE id = a.entity_creator LIMIT 1) AS app, to_char((c.time AT TIME ZONE $6)::date, 'YYYY-MM-DD') AS day, l.entity_in AS field, count(*)::int AS n,
        sum(CASE WHEN l.value ~ '^[0-9]+(\.[0-9]+)?$' THEN l.value::numeric ELSE 0 END)::float8 AS total
      FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
        JOIN mench.active_links l ON l.intent_in = a.id AND l.entity_in = ANY($3) AND l.entity_out IS NULL AND l.intent_out IS NULL
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.entity_creator IN (SELECT id FROM versions)
        AND ($7::timestamptz IS NULL OR c.time >= $7) AND ($8::timestamptz IS NULL OR c.time < $8)
      GROUP BY 1, 2, 3, 4 ORDER BY 3 DESC`, [me.id, PAYS(), [f.input.id, f.output.id, ...[f.image, f.video, f.cached, f.time].filter(Boolean).map(x => x.id), ...f.costs.map(c => c.id)], INCLUDE, all.map(a => a.id), range.tz || 'UTC', range.from || null, range.to || null]);
    const ids = [...new Set(rows.map(r => N(r.version)))];
    const who = ids.length ? await mench.entities(q, { id: ids }, 'id, handle, name, cover') : [];
    const plus = (t, r) => {
      const field = N(r.field), c = f.costs.find(x => x.id === field);
      if (field === N(f.input.id)) { t.answers += r.n; t.input += r.total; } else if (field === N(f.output.id)) t.output += r.total;
      else if (f.cached && field === N(f.cached.id)) t.cached += r.total;      // of the input: what its maker read from its cache, at a lower price
      else if (f.time && field === N(f.time.id)) { t.took = Math.round((t.took + r.total) * 10) / 10; t.timed += r.n; }      // how long its answers took, and how many said so
      else if (f.image && field === N(f.image.id)) t.images += r.total; else if (f.video && field === N(f.video.id)) t.seconds = Math.round((t.seconds + r.total) * 10) / 10;
      else if (c) { t.priced += r.n; t.cost[c.handle] = Math.round(((t.cost[c.handle] || 0) + r.total) * 1e6) / 1e6; }
    };
    const byApp = new Map(), months = new Map(), days = new Map(), total = zero();
    for (const r of rows) {
      r.month = String(r.day).slice(0, 7);
      const v = who.find(x => N(x.id) === N(r.version)) || { id: r.version, handle: '', name: '' }, app = all.find(a => a.id === N(r.app)) || { id: 0, handle: '', name: Sx('SayOther', "Other"), cover: '' };
      if (!byApp.has(app.id)) byApp.set(app.id, { handle: app.handle, name: app.name, cover: app.cover, ...zero(), versions: new Map() });
      const A = byApp.get(app.id); plus(A, r);
      if (!A.versions.has(N(v.id))) A.versions.set(N(v.id), { handle: v.handle, name: v.name || v.handle, cover: v.cover || '', ...zero() });
      plus(A.versions.get(N(v.id)), r);
      if (!months.has(r.month)) months.set(r.month, zero()); plus(months.get(r.month), r);
      if (!days.has(r.day)) days.set(r.day, zero()); plus(days.get(r.day), r);
      plus(total, r);
    }
    // what was paid for and came to nothing: in the total, and said by itself
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, lost = (await nothingBy(me, range)).reduce((t, x) => ({ n: t.n + 1, input: t.input + x.took.input, output: t.output + x.took.output, cost: t.cost + (x.took.cost || 0) }), { n: 0, input: 0, output: 0, cost: 0 });
    if (lost.cost && usd) total.cost[usd.handle] = Math.round(((total.cost[usd.handle] || 0) + lost.cost) * 1e6) / 1e6;
    const weight = x => Object.values(x.cost).reduce((s, n) => s + n, 0);
    return { ok: true, total, lost: { ...lost, cost: Math.round(lost.cost * 1e6) / 1e6 }, currencies: f.costs.filter(c => total.cost[c.handle] !== undefined).map(c => ({ cost: c.handle, name: c.name, currency: c.currency })),
      apps: [...byApp.values()].map(a => ({ ...a, versions: [...a.versions.values()].sort((x, y) => weight(y) - weight(x) || y.input - x.input) })).sort((x, y) => weight(y) - weight(x) || y.input - x.input),
      months: [...months.entries()].map(([month, m]) => ({ month, ...m })), days: [...days.entries()].slice(0, 370).map(([day, d]) => ({ day, ...d })) };
  }

  /* ---------- traces, and the answer its asker picks ----------
     A run is already intents and links: the answer, by the model that wrote it, with what it took, why it was chosen and
     what it was told on its own lines; an app that did not answer, its intent on the list @FailedAnswer.
     These read them back for the member whose keys paid: each answer in a stretch of time, and how each model did. */
  // each answer a member's keys paid for, newest first, with what it says of itself; and the apps that did not answer
  async function traces(me, range = {}, most = 60) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const f = await fields(), all = await apps(), B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer, 'context']);
    const empty = { answers: [], failed: [], models: [] };
    if (!f.input || !all.length) return empty;
    const rows = await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out AND ${BORN('v')} LIKE '%versions'
          JOIN mench.active_links lu ON lu.entity_in = v.id AND lu.entity_type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($4) AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT a.id, a.hashtag, a.entity_creator AS version, (SELECT app FROM versions WHERE id = a.entity_creator LIMIT 1) AS app, c.time,
        (SELECT b.hashtag FROM mench.active_links r JOIN mench.active_intents b ON b.id = r.intent_out WHERE r.intent_in = a.id AND r.entity_type = $7 AND r.entity_in IS NULL AND r.entity_out IS NULL ORDER BY r.id LIMIT 1) AS question
      FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.entity_creator IN (SELECT id FROM versions)
        AND ($5::timestamptz IS NULL OR c.time >= $5) AND ($6::timestamptz IS NULL OR c.time < $6)
      ORDER BY a.id DESC LIMIT ${Number(most) || 60}`, [me.id, PAYS(), INCLUDE, all.map(a => a.id), range.from || null, range.to || null, REPLY]);
    const ids = rows.map(r => N(r.id)), who = ids.length ? await mench.entities(q, { id: [...new Set(rows.map(r => N(r.version)))] }, 'id, handle, name, cover') : [];
    // what each says of itself: the values of its lines that name a measure, a choice of the harness, or what it was told of its context
    const measures = { input: f.input, output: f.output, cached: f.cached, wrote: f.wrote, seconds: f.time, rounds: f.rounds, runs: f.runs, searches: f.search, images: f.image, auto: f.auto, fell: f.fell, batch: f.batch, over: f.overCap, team: f.team, flow: f.flow };
    const name = new Map([[N(T.context) || 0, 'told']]); for (const [k, u] of Object.entries(measures)) if (u) name.set(N(u.id), k);
    for (const c of f.costs) name.set(c.id, 'cost:' + c.handle);
    const lines = ids.length ? await mench.links(q, { intent_in: ids, entity_in: [...name.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id') : [];
    const best = new Set(ids.length && T[B.bestAnswer] ? (await mench.links(q, { entity_type: LISTED, entity_out: T[B.bestAnswer], entity_in: me.id, intent_out: ids, intent_in: mench.NONE }, 'l.intent_out')).map(r => N(r.intent_out)) : []);
    const num = v => { const x = Number(String(v || '').replace(/[$,\s]/g, '')); return Number.isFinite(x) ? x : 0; };
    // who each was for, and who asked where it was somebody else with a key this member shares: the lines that say so
    const people = ids.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE, value: SAID.all('billed', 'shared') }, 'l.intent_in, l.value, u.id, u.handle, u.name', 'l.id') : [];
    const answers = rows.map(r => {
      const v = who.find(x => N(x.id) === N(r.version)) || {}, app = all.find(a => a.id === N(r.app)) || {}, out = { intent: r.hashtag, question: r.question || '', at: r.time, version: { handle: v.handle || '', name: v.name || v.handle || '', cover: v.cover || '' }, app: app.handle || '', best: best.has(N(r.id)), cost: {}, told: '' };
      for (const l of lines) if (N(l.intent_in) === N(r.id)) { const k = name.get(N(l.entity_in)) || '';
        if (k.startsWith('cost:')) out.cost[k.slice(5)] = num(l.value); else if (['auto', 'fell', 'batch', 'over', 'team', 'flow', 'told'].includes(k)) out[k] = String(l.value || ''); else if (k) out[k] = num(l.value); }
      const mine = people.filter(x => N(x.intent_in) === N(r.id)), asker = mine.find(x => SAID.of(x.value) === 'shared' && N(x.id) !== me.id);
      out.billed = mine.filter(x => SAID.of(x.value) === 'billed').map(x => ({ handle: x.handle, name: x.name || x.handle }));
      if (asker) out.asker = { handle: asker.handle, name: asker.name || asker.handle };
      return out;
    });
    // the apps that were asked and did not answer, in the same stretch of time
    const failed = T[B.failed] ? (await mench.links(q, { with: { p: 'intent_out', c: 'id' }, entity_type: LISTED, entity_out: T[B.failed], entity_in: me.id, intent_in: mench.NONE, if: '(:x::timestamptz IS NULL OR c.time >= :x) AND (:x2::timestamptz IS NULL OR c.time < :x2)', given: { x: range.from || null, x2: range.to || null, ...await failures.given(q) } }, 'p.hashtag, l.num AS app, l.value, c.time, ' + failures.SAID, 'l.id DESC', 200))
      .map(r => ({ question: r.hashtag, at: r.time, app: (all.find(a => a.id === N(r.app)) || {}).handle || '', appName: (all.find(a => a.id === N(r.app)) || {}).name || '', ...failures.read(r) })) : [];
    return { answers, failed };
  }
  // an intent whose answer was emailed to its asker (@AIAnswerNotifications): once for an intent, as far as this server remembers (the last 2,000)
  // is this the first answer an AI wrote this member to the intent? Read from Mench, so a restart between two answers sends no second email
  const firstToStand = async (me, asked, answer) => !(await q(`SELECT 1 FROM mench.active_links r JOIN mench.active_links k ON k.intent_in = r.intent_in AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($5)
    WHERE r.intent_out = $1 AND r.entity_type = $4 AND r.entity_in IS NULL AND r.entity_out IS NULL AND r.intent_in < $2 LIMIT 1`, [N(asked), N(answer), me.id, REPLY, ASKS()])).length;
  // @AIShowCost: the handles, as they are today, of the entities an answer says what it took with (its counts and its costs),
  // for a member who chose not to be shown them on intents; nothing for everyone else
  async function hiddenCounts(me) {
    if (!me || (await harnessOf(me)).showCost) return undefined;
    const f = await fields();
    return [f.input, f.output, f.cached, f.wrote, f.time, f.rounds, f.runs, f.search, f.image, f.video, f.sound, ...f.costs].filter(x => x && x.handle).map(x => String(x.handle).toLowerCase());
  }
  const RULE_STOPS = [guardRules.BORN.never, harness.BORN.answerCap, harness.BORN.spent, harness.BORN.askedBy, harness.BORN.quiet, agentRules.BORN.limit, agentRules.BORN.price];      // an intent one of its member's own rules stopped: noted like an app that did not answer, and not a failure of a model
  // The split (shared keys, and who an answer is billed to): what this member's keys paid for over a stretch of time, added
  // up by each entity an answer says it is billed to (a space, a listing, an owner) and, where somebody else asked with
  // a key this member shares, by who asked. { billed: [{ handle, name, cover, answers, cost: { cost entity's handle: sum } }], askers: [...] }
  async function split(me, range = {}) {
    const f = await fields(), all = await apps(), none = { billed: [], askers: [] };
    if (!me || !f.costs.length || !all.length) return none;
    const rows = await q(`WITH makers AS (SELECT lu.entity_out AS id FROM mench.active_links lv JOIN mench.active_entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
          JOIN mench.active_links lu ON lu.entity_in = x.id AND lu.entity_type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($5::bigint[]) AND lv.entity_type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT unnest($5::bigint[])),
        mine AS (SELECT DISTINCT a.id FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
          WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.entity_creator IN (SELECT id FROM makers)
            AND ($6::timestamptz IS NULL OR c.time >= $6) AND ($7::timestamptz IS NULL OR c.time < $7))
      SELECT t.value AS kind, t.entity_in AS who, n.entity_in AS cost, count(DISTINCT m.id)::int AS answers, coalesce(sum(CASE WHEN n.value ~ '^[0-9]+([.][0-9]+)?$' THEN n.value::numeric ELSE 0 END), 0)::float8 AS total
      FROM mine m JOIN mench.active_links t ON t.intent_in = m.id AND t.entity_out IS NULL AND t.intent_out IS NULL AND t.value = ANY($8) AND t.entity_in <> $1
        LEFT JOIN mench.active_links n ON n.intent_in = m.id AND n.entity_in = ANY($3::bigint[]) AND n.entity_out IS NULL AND n.intent_out IS NULL
      GROUP BY 1, 2, 3`, [me.id, PAYS(), f.costs.map(c => c.id), INCLUDE, all.map(a => a.id), range.from || null, range.to || null, SAID.all('billed', 'shared')]);
    if (!rows.length) return none;
    const entities = await mench.entities(q, { id: [...new Set(rows.map(r => N(r.who)))] }, `id, handle, name, coalesce(cover, '') AS cover`);
    const by = { billed: new Map(), shared: new Map() };
    for (const r of rows) { const u = entities.find(x => N(x.id) === N(r.who)); if (!u) continue;
      const kind = SAID.of(r.kind), row = by[kind].get(N(r.who)) || { handle: u.handle, name: u.name || u.handle, cover: u.cover, answers: 0, cost: {} }; by[kind].set(N(r.who), row);
      row.answers = Math.max(row.answers, r.answers);
      const c = f.costs.find(x => x.id === N(r.cost)); if (c) row.cost[c.handle] = Math.round(((row.cost[c.handle] || 0) + N(r.total)) * 1e6) / 1e6; }
    const sorted = m => [...m.values()].sort((a, b) => Object.values(b.cost).reduce((t, x) => t + x, 0) - Object.values(a.cost).reduce((t, x) => t + x, 0) || b.answers - a.answers).slice(0, 60);
    return { billed: sorted(by.billed), askers: sorted(by.shared) };
  }
  // How each model did for a member over a stretch of time: how often its answer was picked as the best, and how often it
  // was asked and did not answer. { picked: Map(version entity → times), failed: Map(app id:model → times) }
  async function standing(me, range = {}) {
    const B = harness.BORN, T = await idsOf(q, [B.failed, B.bestAnswer]), picked = new Map(), failed = new Map();
    if (T[B.bestAnswer]) for (const r of await mench.links(q, { with: { p: 'intent_out', c: 'p.id' }, entity_type: LISTED, entity_out: T[B.bestAnswer], entity_in: me.id, intent_in: mench.NONE, if: '(:x::timestamptz IS NULL OR c.time >= :x) AND (:x2::timestamptz IS NULL OR c.time < :x2)', by: '1', given: { x: range.from || null, x2: range.to || null } }, 'p.entity_creator AS version, count(*)::int AS n')) picked.set(N(r.version), r.n);
    if (T[B.failed]) for (const r of await mench.links(q, { with: { c: 'id' }, intent_in: mench.NONE, if: saysFor('l', ':list', ':me') + ` AND (:x::timestamptz IS NULL OR c.time >= :x) AND (:x2::timestamptz IS NULL OR c.time < :x2) AND NOT ${harness.WHY.at('l.value', ...RULE_STOPS)}`, by: '1, 2', given: { list: T[B.failed], me: me.id, x: range.from || null, x2: range.to || null, ...await failures.given(q) } }, `l.num AS app, ${failures.MODEL} AS model, count(*)::int AS n`)) failed.set(N(r.app) + ':' + (r.model || '-'), r.n);
    // by the handles a page knows them by: a version's entity, or (for a model that never answered) its app and its own name
    const all = await apps(), entities = picked.size ? await mench.entities(q, { id: [...picked.keys()] }, 'id, handle') : [], out = { picked: [], failed: [] };
    for (const [id, n] of picked) { const u = entities.find(x => N(x.id) === id); if (u) out.picked.push({ version: u.handle, n }); }
    const lists = new Map();
    for (const [k, n] of failed) { const i = k.indexOf(':'), app = all.find(a => a.id === N(k.slice(0, i))), model = k.slice(i + 1);
      if (app && !lists.has(app.id)) lists.set(app.id, await listedOn(app));
      const v = app ? lists.get(app.id).find(x => x.model === model) : null;
      out.failed.push({ app: app ? app.handle : '', appName: app ? app.name : '', model, version: v ? v.handle : '', name: v ? v.name : model, n }); }
    return out;
  }
  // Every member's picks, by the version that wrote the answer: for the index of every model (apps/3895802.js)
  const picksAll = () => made('the answers that were picked as the best', async () => {
    const list = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], by = new Map();
    if (list) for (const r of await mench.links(q, { with: { p: 'intent_out' }, entity_type: LISTED, entity_out: list, intent_in: mench.NONE, entity_in: mench.SOME, by: '1' }, 'p.entity_creator AS version, count(*)::int AS n')) by.set(N(r.version), r.n);
    return by;
  }, { of: [] });
  // The answer its asker picks as the best of those their intent was given: it stands on the list @BestAnswer (listed.js), put
  // there by them. One for each question: picking another moves it, and picking the same again takes it back.
  async function pickBest(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const list = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer];
    if (!list) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!picking(me.id, HOUR.picks)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    // an answer: an intent by a version of an AI app, that says it was written for this member (the line that names who asked)
    const [a] = await mench.intents(q, { named: String(body.intent || '').replace(/^#/, '').slice(0, 80), if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :me AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY(:asks)) AND EXISTS (SELECT 1 FROM mench.active_links lu JOIN mench.active_entities v ON v.id = lu.entity_in AND ${BORN('v')} LIKE '%versions' JOIN mench.active_links lv ON lv.entity_out = v.id AND lv.entity_in = ANY(:x::bigint[]) AND lv.entity_type = :include AND lv.intent_in IS NULL AND lv.intent_out IS NULL WHERE lu.entity_out = p.entity_creator AND lu.entity_type = :include AND lu.intent_in IS NULL AND lu.intent_out IS NULL)`, given: { me: me.id, asks: ASKS(), x: (await apps()).map(x => x.id), include: INCLUDE } }, 'p.id, p.hashtag');
    if (!a) throw new Say(Sx('SayOnlyTheMemberAnAnswerWasWrittenForChoosesItA00zs', "Only the {member} an answer was written for chooses it as the best"));
    return write(async run => {
      const has = await mench.links(run, { entity_type: LISTED, entity_out: list, entity_in: me.id, intent_out: a.id, intent_in: mench.NONE }, 'l.id');
      if (has.length) { for (const l of has) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); return { ok: true, intent: a.hashtag, on: false }; }
      // the other answers to the same question that this member picked before: let go, so each question has one
      const others = await run(`SELECT b.id FROM mench.active_links b JOIN mench.active_links r1 ON r1.intent_in = b.intent_out AND r1.entity_type = $4 AND r1.entity_in IS NULL AND r1.entity_out IS NULL
          JOIN mench.active_links r0 ON r0.intent_in = $3 AND r0.entity_type = $4 AND r0.intent_out = r1.intent_out AND r0.entity_in IS NULL AND r0.entity_out IS NULL
        WHERE ${onList('b', '$1')} AND b.entity_in = $2 AND b.intent_in IS NULL AND b.intent_out <> $3`, [list, me.id, a.id, REPLY]);
      for (const l of others) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: list, intent_out: a.id });
      return { ok: true, intent: a.hashtag, on: true, moved: others.length };
    });
  }

  /* ---------- the harness (apps/5705434.js, apps/5705432.js) ----------
     Which model answers, what answers may cost, and who answers when an app cannot: each a choice its member makes under
     @AIHarness, read here from the links that place them under its options and fields, and each thing decided for them
     said on the answer it was decided for. Nothing below asks an AI anything. */
  // What a member chose: { policy: balanced | lowest | best, fallback, day, month (US dollars, or null), over: stop | cheapest }
  // `intent`: the intent, or intents, being answered (an id, a list of them, or { rows } for a draft): what it says of a setting holds over the member's own (apps/5705434.js, settings)
  async function harnessOf(me, intent) {
    const B = harness.BORN, at = await idsOf(q, [...harness.CHOSEN, ...Object.keys(harness.TWINS), B.lead]), ids = Object.values(at).filter(id => id !== at[B.lead]);
    // the AI app chosen to go first in a ranking (@AIOrchestrator): this entity is placed under one of the field's choices (the
    // newest, should there be two), and that choice is placed under its AI app (server.js, leadChoices)
    const [lead] = at[B.lead] ? await q(`SELECT a.entity_in AS app FROM mench.active_links l JOIN mench.active_links o ON o.entity_in = $2 AND o.entity_out = l.entity_in AND o.entity_type = ANY($3) AND o.intent_in IS NULL AND o.intent_out IS NULL
        JOIN mench.active_links a ON a.entity_out = l.entity_in AND a.entity_in = ANY($4::bigint[]) AND a.entity_type = ANY($3) AND a.intent_in IS NULL AND a.intent_out IS NULL
      WHERE l.entity_out = $1 AND l.entity_type = ANY($3) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id + 0 DESC LIMIT 1`, [me.id, at[B.lead], PLACED, (await apps()).filter(x => x.service).map(x => x.id)]) : [];
    const rows = ids.length ? await mench.links(q, { entity_out: me.id, entity_in: ids, entity_type: PLACED, alone: true }, 'l.entity_in, l.value', 'l.id') : [];
    return harness.settings(at, rows, intent && ids.length ? await refsIn(intent, ids) : [], { lead: lead ? N(lead.app) : null, byKey: !!me.viaKey });
  }
  // the references of an intent, or of several, that name one of these, in the order they are written: [{ entity_in, value }]
  const refsIn = async (intent, ids) => { if (intent && intent.rows) return intent.rows.filter(r => ids.includes(N(r.entity_in)));
    const intents = [...new Set((Array.isArray(intent) ? intent : [intent]).map(N).filter(Boolean))]; if (!intents.length) return [];
    return mench.links(q, { intent_in: intents, entity_in: ids, entity_out: mench.NONE, intent_out: mench.NONE, given: { intents } }, 'l.entity_in, l.value', `array_position(:intents::bigint[], l.intent_in), ${listOrder.LEADS('l')}`); };
  // What a member paid for and got nothing: a service that had begun and gave no answer, a new model tried, a reading for an AI
  // feature that came back empty (@FailedAnswer, failedAt). It counts toward their budgets as an answer does
  async function nothingBy(me, { from = null, to = null } = {}) {
    const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!list) return [];
    return (await mench.links(q, { with: { c: 'id' }, intent_in: mench.NONE, if: saysFor('l', ':list', ':me') + ` AND (:from::timestamptz IS NULL OR c.time >= :from) AND (:to::timestamptz IS NULL OR c.time < :to)`, given: { list, me: me.id, from, to, ...await failures.given(q) } }, 'l.num AS app, l.value, c.time, ' + failures.SAID)).map(r => ({ app: N(r.app), at: +new Date(r.time), ...failures.read(r) })).filter(x => x.took);
  }
  // What a member's answers cost in the last 24 hours and the last 30 days, in US dollars: the @AICostUSD values on the
  // intents an AI's own entities wrote (a version, a picture or video model, an app) that name the member as the one who
  // asked. An intent anyone else wrote does not count, whatever it says.
  const flying = new Map();                // flying: what the answers being written right now are taken to cost, for each member
  // `kinds`: the values of the lines that count an intent to this entity: PAYS for a member (they asked with their own key, or their shared key paid) where none is given, what says that it is billed for a space
  const paidBy = (me, f, kinds = null) => made('what ' + me.id + ' paid for answers' + (kinds ? ' of ' + kinds.join('|') : ''), async () => {
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps();
    let v = { day: 0, week: 0, month: 0 };
    if (usd && all.length) {
      const [r] = await q(`WITH makers AS (SELECT lu.entity_out AS id FROM mench.active_links lv JOIN mench.active_entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.active_links lu ON lu.entity_in = x.id AND lu.entity_type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
            WHERE lv.entity_in = ANY($5::bigint[]) AND lv.entity_type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT unnest($5::bigint[]))
        SELECT coalesce(sum(CASE WHEN c.time >= now() - interval '24 hours' THEN n.v ELSE 0 END), 0)::float8 AS day, coalesce(sum(CASE WHEN c.time >= now() - interval '7 days' THEN n.v ELSE 0 END), 0)::float8 AS week, coalesce(sum(n.v), 0)::float8 AS month
        FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.active_links l WHERE l.intent_in = a.id AND l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.entity_creator IN (SELECT id FROM makers)`, [me.id, kinds || PAYS(), usd.id, INCLUDE, all.map(a => a.id)]);
      v = { day: N(r.day), week: N(r.week), month: N(r.month) };
      if (!kinds) for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) { const c = x.took.cost || 0, ago = Date.now() - x.at; v.month += c; if (ago < 7 * 86400000) v.week += c; if (ago < 86400000) v.day += c; }
    }
    return v;
  }, { of: [me.id], lasts: MINUTE });
  // What Mench calls entities of the harness at this moment, by the handles they were born with: every name the harness
  // says is Mench's, so a renamed option is called what it is called now.
  async function titles(borns) {
    const at = await idsOf(q, borns), rows = Object.keys(at).length ? await mench.entities(q, { id: Object.values(at) }, 'id, handle, name') : [], out = {};
    for (const b of borns) { const r = rows.find(x => N(x.id) === at[b]); out[b] = r ? (r.name || r.handle) : ''; }
    return out;
  }
  const POLICY = { balanced: harness.BORN.balanced, lowest: harness.BORN.lowest, best: harness.BORN.best, picks: harness.BORN.picks };
  const spentSays = async b => harness.spentSays(b, (await titles(['aiusage'])).aiusage);      // the budget is raised on AI Settings, by the name Mench gives it
  // Where a member's budgets stand: { caps, spent, which, share, state }. state: none (no budget set), ok, near (@PercentOfABudgetThatIsNear
  // of one spent) or spent; `which` is the budget nearest its end, day or month.
  async function budgetOf(me, f, set, always = false, kinds = null) {
    const caps = { day: set.day, week: set.week || null, month: set.month };      // the week (@AIBudgetFor7Days)
    if (!caps.day && !caps.week && !caps.month && !always) return { caps, spent: { day: 0, week: 0, month: 0 }, which: '', share: 0, state: 'none' };      // with no budget set, an answer does not wait for the sum
    const had = await paidBy(me, f, kinds), air = flying.get(me.id) || 0, spent = { day: had.day + air, week: (had.week || 0) + air, month: had.month + air };
    if (!caps.day && !caps.week && !caps.month) return { caps, spent, which: '', share: 0, state: 'none' };
    const [which, share] = ['day', 'week', 'month'].filter(k => caps[k]).map(k => [k, spent[k] / caps[k]]).sort((a, b) => b[1] - a[1])[0];
    return { caps, spent, which, share, state: share >= 1 ? 'spent' : share >= BUDGET.near ? 'near' : 'ok' };
  }
  /* ---------- the limits on one AI app and on one model (AI Settings) ----------
     A member's limit on an app or a model is what @AIAppBudget or @AIModelBudget says of them (listed.js): its number the app or
     the model, its value the most its answers may cost in any 30 days, in US dollars (apps/5705434.js LIMITS). The newest stands. What each app and
     each model cost is read back from the answers in US dollars, as paidBy reads the whole: by the version or model that
     wrote each answer, and the app that lists it. */
  async function limitsOf(me) {
    const B = harness.BORN, t = await idsOf(q, [B.appBudget, B.modelBudget]), out = { apps: new Map(), models: new Map(), fields: t };
    const fields = [t[B.appBudget], t[B.modelBudget]].filter(Boolean);
    if (!me || !fields.length) return out;
    const rows = await mench.links(q, { entity_type: INCLUDE, entity_in: fields, alone: true, entity_out: me.id, num: mench.SOME }, 'l.entity_in AS field, l.num AS of, l.value', 'l.id');
    for (const r of rows) { const v = Number(String(r.value || '').replace(/[$,\s]/g, '')); const to = N(r.field) === t[B.appBudget] ? out.apps : out.models;
      if (Number.isFinite(v) && v > 0) to.set(N(r.of), v); else to.delete(N(r.of)); }
    return out;
  }
  const paidEach = (me, f) => made('what ' + me.id + ' paid each app and each model', async () => {
    const usd = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, all = await apps(), v = { apps: new Map(), models: new Map() };
    if (usd && all.length) {
      const rows = await q(`WITH makers AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.active_links lv JOIN mench.active_entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
            JOIN mench.active_links lu ON lu.entity_in = x.id AND lu.entity_type = $4 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
            WHERE lv.entity_in = ANY($5::bigint[]) AND lv.entity_type = $4 AND lv.intent_in IS NULL AND lv.intent_out IS NULL UNION SELECT a, a FROM unnest($5::bigint[]) a)
        SELECT a.entity_creator AS model, (SELECT m.app FROM makers m WHERE m.id = a.entity_creator ORDER BY m.app LIMIT 1) AS app, coalesce(sum(n.v), 0)::float8 AS v
        FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
          JOIN LATERAL (SELECT sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END) AS v FROM mench.active_links l WHERE l.intent_in = a.id AND l.entity_in = $3 AND l.entity_out IS NULL AND l.intent_out IS NULL) n ON true
        WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND c.time >= now() - interval '30 days' AND a.entity_creator IN (SELECT id FROM makers)
        GROUP BY a.entity_creator`, [me.id, PAYS(), usd.id, INCLUDE, all.map(a => a.id)]);
      for (const r of rows) { const x = N(r.v) || 0; v.models.set(N(r.model), (v.models.get(N(r.model)) || 0) + x); if (r.app) v.apps.set(N(r.app), (v.apps.get(N(r.app)) || 0) + x); }
      for (const x of await nothingBy(me, { from: new Date(Date.now() - 30 * 86400000) })) if (x.took.cost) { const app = all.find(a => a.id === x.app), of = app && (await listedOn(app)).find(u => u.model.replace(/\s+/g, '') === x.model);
        if (app) v.apps.set(app.id, (v.apps.get(app.id) || 0) + x.took.cost); if (of) v.models.set(N(of.id), (v.models.get(N(of.id)) || 0) + x.took.cost); }
    }
    return v;
  }, { of: [me.id], lasts: MINUTE });
  // What the answers written as an agent cost in the last 30 days, in US dollars, with what is in the air: whoever asked and whoever paid, or, of an agent everybody may ask, what one member paid
  async function paidAs(agentId, memberId = 0) {
    const f = await fields(), field = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, usd = field ? N(field.id) : 0; if (!usd) return 0;
    const [r] = await q(`SELECT coalesce(sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END), 0)::float8 AS v FROM mench.active_links g JOIN mench.interactions c ON c.id = g.intent_in JOIN mench.active_links l ON l.intent_in = g.intent_in AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL
      WHERE g.entity_in = $1 AND g.intent_in IS NOT NULL AND g.entity_out IS NULL AND g.intent_out IS NULL AND c.time >= now() - interval '30 days'
        AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = g.intent_in AND k.entity_in IS NOT NULL AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($3) AND ($4 = 0 OR k.entity_in = $4))`, [N(agentId), usd, PAYS(), N(memberId)]);
    return (r ? N(r.v) || 0 : 0) + (flying.get(memberId ? N(agentId) + ':' + N(memberId) : N(agentId)) || 0);
  }
  /** What the answers to each of these intents cost, in US dollars at list price, whoever asked: of a loop, what its runs took. In the last so many days, between two moments, or since there are any @param {number[]} intents @param {number | [Date, Date]} [when] @returns {Promise<Map<number, number>>} */
  async function paidForEach(intents, when = 0) {
    const f = await fields(), field = f.usd ? f.costs.find(c => c.currency.id === N(f.usd.id)) : null, out = new Map(); if (!field || !intents.length) return out;
    for (const r of await q(`SELECT x.intent, coalesce(sum(CASE WHEN l.value ~ '^[0-9]+([.][0-9]+)?$' THEN l.value::numeric ELSE 0 END), 0)::float8 AS v FROM (SELECT DISTINCT a.intent_out AS intent, a.intent_in AS id FROM mench.active_links a${!when ? '' : ' JOIN mench.interactions c ON c.id = a.intent_in AND c.time ' + (Array.isArray(when) ? '>= $4 AND c.time < $5' : '> now() - make_interval(days => $4)')}
        WHERE a.intent_out = ANY($1::bigint[]) AND a.entity_type = ANY($3::bigint[]) AND a.intent_in IS NOT NULL AND a.entity_in IS NULL AND a.entity_out IS NULL) x
      JOIN mench.active_links l ON l.intent_in = x.id AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL GROUP BY 1`, [intents.map(N), N(field.id), ANSWERS, ...(when ? [when].flat() : [])])) out.set(N(r.intent), N(r.v) || 0);
    return out;
  }
  const paidFor = async (/** @type {number} */ intent) => (await paidForEach([intent])).get(N(intent)) || 0;
  /* How often an agent answered with an AI model it was given, one somebody else pays for: { answers, people }. In the last 30 days, or, of one person, in the last 24 hours. Only the intent an answer begins with says who it is billed to */
  async function askedOf(agentId, memberId = 0) {
    const [r] = await q(`SELECT count(DISTINCT b.intent_in)::int AS answers, count(DISTINCT a.entity_in)::int AS people FROM mench.active_links b JOIN mench.interactions c ON c.id = b.intent_in JOIN mench.active_links a ON a.intent_in = b.intent_in AND a.entity_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL AND a.value = ANY($3)
      WHERE b.entity_in = $1 AND b.intent_in IS NOT NULL AND b.entity_out IS NULL AND b.intent_out IS NULL AND b.value = ANY($2) AND c.time > now() - make_interval(hours => $5) AND ($4 = 0 OR a.entity_in = $4)`, [N(agentId), SAID.all('billed'), SAID.all('shared'), N(memberId), memberId ? 24 : 720]);
    return { answers: r ? N(r.answers) : 0, people: r ? N(r.people) : 0 };
  }
  // what is said where an agent's limit is reached, or ''
  async function agentPast(agent, me = null) { const owes = me ? await agents.unpaid(me, agent) : ''; if (owes) return owes; const past = await agents.over(agent, me);      // (what one costs, before what it may cost: apps/7694826.price.js)
    if (!past) return ''; const born = agentRules.BORN.limit; return harness.limitSays(agent.name, past.spent, past.cap, (await titles([born]))[born] || ''); }
  // whether a limit the member set stops this app or this model: { kind: 'app' | 'model', id, spent, cap }, or null
  async function overLimit(me, f, appId, versionId, lim = null) {
    lim = lim || await limitsOf(me);
    const cap = lim.apps.get(N(appId)) || null, mcap = versionId ? lim.models.get(N(versionId)) || null : null;
    if (!cap && !mcap) return null;
    const each = await paidEach(me, f), a = each.apps.get(N(appId)) || 0, m = versionId ? each.models.get(N(versionId)) || 0 : 0;
    if (cap && a >= cap) return { kind: 'app', id: N(appId), spent: a, cap };
    if (mcap && m >= mcap) return { kind: 'model', id: N(versionId), spent: m, cap: mcap };
    return null;
  }
  // Set, change or take off the member's limit on one app or one model, from AI Settings: { to: the app's or the model's
  // handle, value: US dollars, empty to take it off }. Written as the member; the limit before it is replaced.
  async function setLimit(site, me, body) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const B = harness.BORN, t = await idsOf(q, [B.appBudget, B.modelBudget]);
    const [u] = await mench.entities(q, { named: String(body && body.to || '').replace(/^@/, '').slice(0, 60) }, 'id, handle, name');
    if (!u) throw new Say(Sx('SayNoSuchEntity', "No such {entity}"));
    const all = await apps(), app = all.find(a => a.id === N(u.id));
    let field = app ? t[B.appBudget] : 0;
    if (!app) { const [v] = await q(`SELECT 1 FROM mench.active_links lv JOIN mench.active_entities x ON x.id = lv.entity_out AND (${BORN('x')} LIKE '%versions' OR ${BORN('x')} LIKE '%models')
        JOIN mench.active_links lu ON lu.entity_in = x.id AND lu.entity_out = $2 AND lu.entity_type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
      WHERE lv.entity_in = ANY($1::bigint[]) AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL LIMIT 1`, [all.map(a => a.id), u.id, INCLUDE]);
      if (v) field = t[B.modelBudget]; }
      if (!field) throw new Say(Sx('SayALimitIsSetOnAnAIModelOrOneOfItsVersions3okz', "A limit is set on {an AI model} or one of its {versions}"));
    const typed = String(body.value ?? '').replace(/[$,\s]/g, ''), value = typed === '' ? null : Number(typed);
    if (value !== null && !(Number.isFinite(value) && value > 0 && value < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
    const kept = value === null ? null : String(Math.round(value * 100) / 100);
    return write(async run => {
      const had = await mench.links(run, { entity_type: INCLUDE, entity_in: field, alone: true, entity_out: me.id, num: u.id }, 'l.id, l.value', 'l.id');
      if (kept === null ? !had.length : had.length === 1 && String(had[0].value) === kept) return { ok: true, interactions: 0, to: u.handle, value: kept };
      for (const l of had) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      if (kept !== null) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: field, entity_out: me.id, num: u.id, value: kept });
      return { ok: true, interactions: had.length + (kept === null ? 0 : 1), to: u.handle, value: kept };
    });
  }
  // what a member is shown of their budgets and choices (AI Usage): never a key
  async function budget(me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const set = await harnessOf(me), f = await fields(), b = await budgetOf(me, f, set, true), at = await idsOf(q, [harness.BORN.profile, harness.BORN.auto, harness.BORN.guard]);
    const named = async id => id ? (await mench.entities(q, { id }, `handle, name, coalesce(cover, '') AS cover`))[0] || null : null;
    // the member's guardrails (apps/5706500.js), as AI Usage says them: which masks are on by the names Mench gives them, and how many words each list holds (never the words)
    const gs = await guard.of(me).catch(() => null), gu = gs ? gs.entities : {};
    const rules = !gs ? null : { profile: await named(at[harness.BORN.guard]), masks: guardRules.KINDS.filter(k => gs.kinds.has(k) && gu[k]).map(k => ({ handle: gu[k].handle, name: gu[k].name })),
      lists: [['words', gs.words], ['never', gs.never], ['neverAnswer', gs.neverAnswer]].filter(([k]) => gu[k]).map(([k, list]) => ({ handle: gu[k].handle, name: gu[k].name, count: list.length })), mask: gu.mask ? { handle: gu.mask.handle, name: gu.mask.name } : null };
    // the limits on one app or one model, with what each cost in the last 30 days, by the names Mench gives them (AI Settings)
    // every app the member connected and every model that answered them in the last 30 days, with any they set a limit on
    const lim = await limitsOf(me), each = await paidEach(me, f), all = await apps(), mine = new Set((await connections(q, me).catch(() => [])).map(c => N(c.app)));
    const appIds = [...new Set([...mine, ...lim.apps.keys(), ...[...each.apps.keys()].filter(id => each.apps.get(id) > 0)])].filter(id => all.some(a => a.id === id));
    const modelIds = [...new Set([...lim.models.keys(), ...[...each.models.keys()].filter(id => each.models.get(id) > 0 && !all.some(a => a.id === id))])];
    const ids = [...appIds, ...modelIds], who = ids.length ? await mench.entities(q, { id: ids }, `id, handle, name, coalesce(cover, '') AS cover`) : [];
    const said = (list, caps, spentOf) => list.map(id => { const u = who.find(x => N(x.id) === id); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover, cap: caps.get(id) || null, spent: Math.round((spentOf.get(id) || 0) * 1e6) / 1e6 } : null; })
      .filter(Boolean).sort((x, y) => (y.cap ? 1 : 0) - (x.cap ? 1 : 0) || y.spent - x.spent || String(x.name).localeCompare(String(y.name)));
    const T = lim.fields, field = async id => id ? (await mench.entities(q, { id }, `handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about`))[0] || null : null;
    return { ok: true, policy: set.policy, fallback: set.fallback, over: set.over, caps: b.caps, spent: { day: Math.round(b.spent.day * 1e6) / 1e6, week: Math.round((b.spent.week || 0) * 1e6) / 1e6, month: Math.round(b.spent.month * 1e6) / 1e6 }, state: b.state, which: b.which,
      limits: { apps: said(appIds, lim.apps, each.apps), models: said(modelIds, lim.models, each.models), app: await field(T[harness.BORN.appBudget]), model: await field(T[harness.BORN.modelBudget]) },
      alerts: set.alerts,
      profile: await named(at[harness.BORN.profile]), auto: await named(at[harness.BORN.auto]),
      fields: { day: f.dayCap ? { handle: f.dayCap.handle } : null, week: f.weekCap ? { handle: f.weekCap.handle } : null, month: f.monthCap ? { handle: f.monthCap.handle } : null },
      answer: set.answer, loopEvery: set.loopEvery, rules,
      features: await features.shown(me).catch(e => { log('[ai] the AI features of member ' + me.id + ' could not be read: ' + String(e && e.message || e).slice(0, 160)); return null; }),      // AI Features (apps/3895805.js)
    };
  }
  // each version's score, as All Models adds it up (apps/3895802.js)
  const ratings = async () => (!scores ? new Map() : made('how every version scores', async () => scores(), { behind: true }).catch(e => { log('[ai] the scores of the models could not be read: ' + String(e && e.message).slice(0, 160)); return new Map(); }));
  // A model reached through another service ("anthropic/claude-opus-5.5" at @OpenRouter) is the same model as the one
  // its maker lists ("claude-opus-5-5" under @Claude), so it is taken to score the same: matched by its id without the
  // maker's name in front, dots and dashes read alike
  const twins = all => made('how a model scores that another service lends', async () => {
    const m = new Map(), by = await ratings(); for (const a of all.filter(x => x.service && !x.service.open)) for (const v of await versions(a)) if (v.handle && by.has(v.handle.toLowerCase())) m.set(plainId(v.model), by.get(v.handle.toLowerCase())); return m; });
  const sameModel = async (all, model) => { const hit = (await twins(all)).get(plainId(model)); return hit === undefined ? null : hit; };
  // The answers a member picked as best in the last 180 days (@BestAnswer), counted for each model as @Auto names its
  // candidates (app id:model id): { by: Map, kind }. For intents of one kind (the first word of the question's hashtag)
  // where the member has picks of that kind, else over all their picks, with kind ''.
  async function picksOf(me, kind) {
    const list = (await idsOf(q, [harness.BORN.bestAnswer]))[harness.BORN.bestAnswer], none = { by: new Map(), kind: '' };
    if (!list) return none;
    const rows = await q(`SELECT a.entity_creator AS version, qp.hashtag FROM mench.active_links b JOIN mench.active_intents a ON a.id = b.intent_out JOIN mench.interactions c ON c.id = b.id
        LEFT JOIN mench.active_links r ON r.intent_in = a.id AND r.entity_type = $3 AND r.entity_in IS NULL AND r.entity_out IS NULL LEFT JOIN mench.active_intents qp ON qp.id = r.intent_out
      WHERE ${onList('b', '$1')} AND b.entity_in = $2 AND b.intent_in IS NULL AND c.time >= now() - interval '1 day' * $4`, [list, me.id, REPLY, PICKS.days]);
    if (!rows.length) return none;
    const idOf = new Map();                                  // a version's entity → the candidate it is
    for (const a of (await apps()).filter(x => x.service)) for (const v of await versions(a)) idOf.set(v.id, a.id + ':' + v.model);
    const count = list => { const by = new Map(); for (const r of list) { const id = idOf.get(N(r.version)); if (id) by.set(id, (by.get(id) || 0) + 1); } return by; };
    const same = kind ? rows.filter(r => route.kindOf(r.hashtag) === kind) : [], ofKind = count(same);
    return ofKind.size ? { by: ofKind, kind } : { by: count(rows), kind: '' };
  }
  // how many characters a model counts as one token, as Mench says for it or, where it says nothing, for its maker's models; null: four, as anywhere
  async function perToken(f, id) {
    if (!f.perToken || !id) return null;
    const [r] = await mench.links(q, { entity_in: N(f.perToken.id), entity_type: INCLUDE, alone: true, if: '(l.entity_out = :id OR l.entity_out IN (SELECT a.entity_in FROM mench.active_links v JOIN mench.active_links a ON a.entity_out = v.entity_in AND a.entity_type = :include AND a.intent_in IS NULL AND a.intent_out IS NULL WHERE v.entity_out = :id AND v.entity_type = :include AND v.intent_in IS NULL AND v.intent_out IS NULL))', given: { id: N(id), include: INCLUDE } }, 'l.value', '(l.entity_out = :id) DESC, l.id DESC', 1), v = Number(r && r.value);
    return v >= 1 && v <= 8 ? v : null;
  }
  return { measured, fields, priceOf, spent, traces, firstToStand, hiddenCounts, split, standing, picksAll, pickBest, harnessOf, refsIn, flying,
    paidBy, titles, POLICY, spentSays, budgetOf, limitsOf, paidEach, paidAs, paidFor, paidForEach, askedOf, agentPast, overLimit, setLimit, budget, ratings, sameModel, picksOf,
    perToken };
};
