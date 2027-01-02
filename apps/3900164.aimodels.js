// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What Mench is, in full: https://mench.com/about
// A member's connections to AI models: made with a key of theirs, tried, shared with a space, ended; which model each answers with, and what a key can use.
'use strict';
const mench = require('../interactions'), { picture, plain } = require('./3898679.pictures'), sitekey = require('../sitekey');
const { saysFor, firstId } = require('../listed');
const Sx = require('../say');
const { made } = require('../memory'), { needs } = require('../rights');
const { BORN, idsOf } = require('../born'), harness = require('./5705434'), failures = require('./5706136'), spaces = require('../spaces'), misses = require('./3467924.misses'), together = require('../together'), outbound = require('../outbound');
const { amount, SAID, ASKS } = require('./3895805.tally'), { has, GENERIC, ALLOWS } = require('./3467924.makers'), { AI_LINKS } = require('./7880038'), { INCLUDE, PIN_ENTITY, FOLLOW, ENTITY, REMOVAL, GRANT, LISTED_INTENT: LISTED } = require('../ids');
const HOUR = require('../numbers')({ keys: 'AIKeysTriedAnHour' }), PLACED = [INCLUDE, PIN_ENTITY], N = Number;
const TYPED = require('../numbers')({ name: 'CharactersInAName', value: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
const skill = require('../skills').reads({
  TryWhetherAModelAnswers: { both: true }
});
module.exports = ({ q, log, home, pool, keys, freeHandle, readers, filesAmong, pub, versions, apps, writersOf, features, last, fields, costNow, failedAt, tries, defaultSays, listedOn,
  retired, treeOf, talk }) => {
  const { Say, Refuse } = pub;
  // The models a member's key can use with an app, asked of the service at most every ten minutes, and once however many ask
  // meanwhile. What it said last is given at once, and it is asked again behind whoever asks: only the first who asks waits for it.
  // Null when it never said. `ask` false: what it said last, and null where it was not asked yet: nobody waits
  const offers = new Map();
  async function offered(me, app, key, ask = true) {
    const k = me.id + ':' + app.id + ':' + key; let it = offers.get(k);
    if (!it) { if (!ask) return null; if (offers.size > 5000) offers.clear(); offers.set(k, it = { at: 0, models: null, asking: null }); }
    if (!ask || (!it.asking && Date.now() - it.at < 600000)) return it.models;
    if (!it.asking) it.asking = Promise.resolve().then(() => app.service.models(key)).then(got => (got && !got.error ? got.models : null), () => null).then(models => { it.at = Date.now(); it.asking = null; return (it.models = models || it.models); });
    return it.models || it.asking;
  }
  // The latest version for this key: the first on the app's list the key can use. Without a list, or when the service
  // would not say what the key can use, the first on the list, then the model chosen when the key was connected.
  async function latest(me, app, h) {
    if (app.service && app.service.open && h.model) return h.model;      // a service whose list Mench does not mirror (@OpenRouter, an address): the model its member chose
    const vs = await versions(app), can = await offered(me, app, h.key);
    const v = can ? vs.find(x => has(can, x.model)) : vs[0];
    return v ? v.model : GENERIC(h.model) && vs[0] ? vs[0].model : h.model;      // a shortcut the member once chose is routed to the app's first version
  }
  /* A member's connection to an AI app. An entity of its own that its member names, made as every connection in Connectors
     is: placed under @Connections (Connections), under the AI app and under the site it was made on. Its key is the
     value of its link under @AIAPIKey, a private value that lies locked; the model it answers with, the value of its link under the app.
     One for each AI app a member connects. Following the app is a thing apart: unfollowing it leaves the connection be. */
  const follows = (run, me, appId) => mench.links(run, { entity_type: FOLLOW, entity_in: appId, entity_out: me.id, alone: true }, 'id, value', 'id');
  const at = async () => idsOf(q, ['PMSConnections', 'AIAPIKey']);
  const add = async (run, site, by, type, c) => await mench.write(run, N(site.id), by, type, { entity_in: c.entity_in, entity_out: c.entity_out, num: c.num, value: c.value, replaces: c.replaces });
  const shut = async (conn, key) => sitekey.lock(await keys(), conn, key), opened = async (conn, value) => sitekey.unlock(await keys(), conn, value);      // the key itself: null where the site key does not open it
  const live = (run, inId, outId) => mench.links(run, { entity_in: inId, entity_out: outId, entity_type: INCLUDE, alone: true }, 'id', 'id');
  // the member's connections, one for each AI app they connected (the newest, should there be two): { id, handle, name, cover, app, key, model, since }
  async function connections(run, me) {
    const a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !a.pmsconnections || !a.aiapikey || !all.length) return [];
    const rows = await run(`SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, p.entity_in AS app, p.value AS model, k.value AS key, k.id AS keyed, (SELECT bc.time FROM mench.interactions bc WHERE bc.id = c.id) AS since
      FROM mench.active_links l JOIN mench.active_entities c ON c.id = l.entity_out AND c.entity_creator = $3
        JOIN mench.active_links p ON p.entity_out = c.id AND p.entity_in = ANY($4::bigint[]) AND p.entity_type = $2 AND p.intent_in IS NULL AND p.intent_out IS NULL
        JOIN mench.active_links k ON k.entity_out = c.id AND k.entity_in = $5 AND k.entity_type = $2 AND k.intent_in IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') <> ''
      WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY c.id DESC, k.id DESC`, [a.pmsconnections, INCLUDE, me.id, all.map(x => x.id), a.aiapikey]);
    const seen = new Set(), out = [];
    for (const r of rows) { if (seen.has(N(r.app))) continue; const key = await opened(r.id, r.key); if (key === null) continue; seen.add(N(r.app)); out.push({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, app: N(r.app), key, keyed: N(r.keyed), model: String(r.model || ''), since: r.since }); }
    return out;
  }
  // The member's key and model for an app, from their connection to it: { key, model, conn, handle, name }. Null when they have none.
  async function held(run, me, appId) {
    const c = (await connections(run, me)).find(x => x.app === N(appId));
    return c ? { key: c.key, model: c.model, conn: c.id, handle: c.handle, name: c.name } : null;
  }
  /* ---------- shared keys, and who an answer is billed to ----------
     A member shares a connection of theirs with a space by placing the space under the connection: a link only the
     connection's own maker writes, so nobody shares a key that is not theirs. An intent that names that space, written by
     somebody who opens it (spaces.js: placed in it, or in a space above it), is then answered with the shared key where its
     writer asks for that app or for @Auto. The key never leaves the server and is never shown, to the people of the space
     least of all. The answer says who asked, whose key paid, and who it is billed to, on its own intent: the cost counts
     against the budgets of the member whose key it is, and of the space. */
  // the spaces among these entities that this member opens, four at the most: [{ id, handle, name }]
  const spacesAmong = async (me, ids) => { const p = await spaces.now(), { opens } = await spaces.of(me); return [...new Set(ids.map(N))].filter(id => opens.has(id)).sort((a, b) => a - b).slice(0, 4).map(id => p.byId.get(id)).map(t => ({ id: t.id, handle: t.handle, name: t.name })); };
  // those an intent names
  const spacesFor = async (me, intentId) => (me ? spacesAmong(me, (await mench.links(q, { intent_in: intentId, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in')).map(r => r.entity_in)) : []);
  /* An agent is given one the same way, to answer whoever asks it with (apps/7694826.js): it is placed under the connection. Whoever pays for an agent reads what
     it is asked, so only whoever may speak for it gives it one: `by`, their ids, stands beside the agent wherever it takes the place of a space here. */
  // the connections shared with those spaces: app id → { key, model, conn, handle, name, shared: { owner: { id, handle, name }, space: { id, handle, name, by } } }.
  // The member's own shared connection comes first, then the oldest share.
  async function sharedFor(me, spaces) {
    const out = new Map(), a = await at(), all = (await apps()).filter(x => x.service);
    if (!me || !spaces.length || !a.pmsconnections || !a.aiapikey || !all.length) return out;
    const rows = await q(`SELECT s.entity_out AS wid, c.id, c.handle, c.name, c.entity_creator AS creator, o.handle AS oh, coalesce(nullif(o.name, ''), o.handle) AS oname, p.entity_in AS app, p.value AS model, k.value AS key
      FROM mench.active_links s JOIN mench.active_entities c ON c.id = s.entity_in AND s.entity_creator = c.entity_creator
        JOIN mench.active_links cl ON cl.entity_in = $2 AND cl.entity_out = c.id AND cl.entity_type = $3 AND cl.intent_in IS NULL AND cl.intent_out IS NULL
        JOIN mench.active_links p ON p.entity_out = c.id AND p.entity_in = ANY($4::bigint[]) AND p.entity_type = $3 AND p.intent_in IS NULL AND p.intent_out IS NULL
        JOIN mench.active_links k ON k.entity_out = c.id AND k.entity_in = $5 AND k.entity_type = $3 AND k.intent_in IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') <> ''
        JOIN mench.active_entities o ON o.id = c.entity_creator
      WHERE s.entity_out = ANY($1::bigint[]) AND s.entity_type = $3 AND s.intent_in IS NULL AND s.intent_out IS NULL ORDER BY (c.entity_creator = $6) DESC, s.id, k.id DESC`, [spaces.map(w => w.id), a.pmsconnections, INCLUDE, all.map(x => x.id), a.aiapikey, me.id]);
    for (const r of rows) { const w = spaces.find(x => x.id === N(r.wid)), key = out.has(N(r.app)) || (w.by && !w.by.includes(N(r.creator))) ? null : await opened(r.id, r.key); if (key === null) continue;
      out.set(N(r.app), { key, model: String(r.model || ''), conn: N(r.id), handle: r.handle, name: r.name || r.handle, app: N(r.app), id: N(r.id), shared: { owner: { id: N(r.creator), handle: r.oh, name: r.oname }, space: { id: w.id, handle: w.handle, name: w.name, ...(w.by ? { by: w.by } : {}) } } }); }
    return out;
  }
  // which AI models each of these agents ([{ id, by }]) was given, without a key being opened: Map(agent → [{ app, conn, owner: { id, handle, name } }])
  async function givenTo(agents) {
    const out = new Map(), a = await at(), all = (await apps()).filter(x => x.service); if (!agents.length || !a.pmsconnections || !a.aiapikey || !all.length) return out;
    const rows = await q(`SELECT s.entity_out AS agent, c.id AS conn, c.entity_creator AS creator, o.handle, coalesce(nullif(o.name, ''), o.handle) AS name, p.entity_in AS app FROM mench.active_links s JOIN mench.active_entities c ON c.id = s.entity_in AND s.entity_creator = c.entity_creator JOIN mench.active_entities o ON o.id = c.entity_creator
        JOIN mench.active_links p ON p.entity_out = c.id AND p.entity_in = ANY($4::bigint[]) AND p.entity_type = $3 AND p.intent_in IS NULL AND p.intent_out IS NULL
      WHERE s.entity_out = ANY($1::bigint[]) AND s.entity_type = $3 AND s.intent_in IS NULL AND s.intent_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.active_links cl WHERE cl.entity_in = $2 AND cl.entity_out = c.id AND cl.entity_type = $3 AND cl.intent_in IS NULL AND cl.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = $5 AND k.entity_out = c.id AND k.entity_type = $3 AND k.intent_in IS NULL AND k.intent_out IS NULL AND coalesce(k.value, '') <> '') ORDER BY s.id`, [agents.map(x => N(x.id)), a.pmsconnections, INCLUDE, all.map(x => x.id), a.aiapikey]);
    for (const r of rows) { const x = agents.find(y => N(y.id) === N(r.agent)); if (!x.by.includes(N(r.creator))) continue; out.set(N(x.id), [...(out.get(N(x.id)) || []), { app: N(r.app), conn: N(r.conn), owner: { id: N(r.creator), handle: r.handle, name: r.name } }]); }
    return out;
  }
  // the spaces a member may share a connection with (those they open), each with whether this connection is shared with it
  async function shares(me, name) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null, p = await spaces.now(), list = [...(await spaces.of(me)).opens].map(id => p.byId.get(id)).filter(t => !t.archived);
    if (!h || !list.length) return { ok: true, connected: !!h, spaces: [] };
    const on = new Set((await mench.links(q, { entity_in: h.conn, entity_out: list.map(t => t.id), entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'entity_out')).map(r => N(r.entity_out)));
    return { ok: true, connected: true, connection: { handle: h.handle, name: h.name }, spaces: list.sort((a, b) => a.name.localeCompare(b.name)).map(t => ({ handle: t.handle, name: t.name, cover: t.cover, shared: on.has(t.id) })) };
  }
  // share a connection with a space, or stop: { app, space, on }
  async function share(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Refuse(Sx('SayAKeyIsSharedByItsMemberSignedInOnTheSite3wg9', "A key is shared by its {member}, signed in on the {site}"));
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    const w = spaces.find(await spaces.now(), body.space), mine = w && (await spaces.of(me)).opens.has(w.id);
    if (!mine) throw new Say(Sx('SayShareAKeyWithASpaceYouAreIn', "Share a key with {a space} you are in"));
    const on = body.on !== false;
    return write(async run => {
      const has = await mench.links(run, { entity_in: h.conn, entity_out: w.id, entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'id');
      if (on && !has.length) await add(run, site, me.id, INCLUDE, { entity_in: h.conn, entity_out: N(w.id) });
      if (!on) for (const l of has) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      log('[ai] member ' + me.id + (on ? ' shares' : ' no longer shares') + ' their connection to @' + app.handle + ' with the space @' + w.handle);
      return { ok: true, on, space: w.handle };
    });
  }
  // Who an answer is billed to: the entities its intent names that are placed under one of the lists under @AIBilledTo (a
  // space, a listing, an owner), three at the most: [{ id, handle, name }]
  async function billedOf(intentId) {
    const top = (await idsOf(q, [harness.BORN.billedTo]))[harness.BORN.billedTo]; if (!top) return [];
    return (await q(`SELECT u.id, u.handle, u.name, min(m.id) AS first FROM mench.active_links m JOIN mench.active_entities u ON u.id = m.entity_in
        JOIN mench.active_links pl ON pl.entity_out = u.id AND pl.entity_type = ANY($3) AND pl.intent_in IS NULL AND pl.intent_out IS NULL
        JOIN mench.active_links tl ON tl.entity_out = pl.entity_in AND tl.entity_in = $2 AND tl.entity_type = ANY($3) AND tl.intent_in IS NULL AND tl.intent_out IS NULL
      WHERE m.intent_in = $1 AND m.entity_out IS NULL AND m.intent_out IS NULL GROUP BY 1, 2, 3 ORDER BY 4 LIMIT 3`, [intentId, top, PLACED])).map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle }));
  }
  // the lines every intent of an answer names its people with: who asked, and, when the key of a connection somebody else shared paid, whose key it is
  const peopleLines = (me, h, limited, m) => { const mark = limited ? m.mark(GRANT) : m.mark(AI_LINKS[0]), other = h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner : null;
    return mark + me.handle + ' ' + (other ? SAID.shared : SAID.asked) + (other ? '\n' + (h.shared.included ? m.mark(AI_LINKS[0]) : mark) + other.handle + ' ' + SAID.paid : ''); };      // (included: the AI that is in what Genie costs. Whoever pays is named, and reads nothing of it: apps/5733853.included.js)
  const payerOf = (me, h) => (h && h.shared && h.shared.owner.id !== me.id ? h.shared.owner.id : me.id);

  // When each AI app last answered this member, from the answers on Mench: app id → time
  const usedAt = me => made('when each AI model last answered ' + me.id, async () => {
    const all = await apps(), v = new Map();
    const rows = all.length ? await q(`WITH versions AS (SELECT lu.entity_out AS id, lv.entity_in AS app FROM mench.active_links lv JOIN mench.active_entities x ON x.id = lv.entity_out AND ${BORN('x')} LIKE '%versions'
          JOIN mench.active_links lu ON lu.entity_in = x.id AND lu.entity_type = $3 AND lu.intent_in IS NULL AND lu.intent_out IS NULL
          WHERE lv.entity_in = ANY($4) AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL)
      SELECT (SELECT app FROM versions WHERE id = a.entity_creator LIMIT 1) AS app, max(c.time) AS at FROM mench.active_links k JOIN mench.active_intents a ON a.id = k.intent_in JOIN mench.interactions c ON c.id = a.id
      WHERE k.entity_in = $1 AND k.entity_out IS NULL AND k.intent_out IS NULL AND k.value = ANY($2) AND a.entity_creator IN (SELECT id FROM versions) GROUP BY 1`, [me.id, ASKS(), INCLUDE, all.map(a => a.id)]) : [];
    for (const r of rows) if (r.app) v.set(N(r.app), r.at);
    return v;
  }, { of: [me.id] });
  // What did not come of the answers this member asked for (apps/3467924.misses.js): the AI models that have stopped, and how the last answer of each app went wrong.
  const NOTHING = { stopped: [], late: new Map() };
  const stoppedFor = async me => (await missedOf(me)).stopped;
  const missedOf = async me => (!me || !me.id ? NOTHING : made('what did not come of what ' + me.id + ' asked', async () => {
    const list = (await idsOf(q, [harness.BORN.failed]))[harness.BORN.failed]; if (!list) return NOTHING;
    const rows = (await mench.links(q, { with: { c: 'id' }, intent_in: mench.NONE, if: saysFor('l', ':list', ':me') + ' AND c.time > now() - make_interval(days => :days)', given: { list, me: me.id, days: misses.DAYS, ...await failures.given(q) } }, firstId('c') + ` AS id, l.num AS app, l.value, ${failures.MODEL} AS model, c.time`, '1 DESC', 400))
      .map(r => { const x = failures.read(r); return { id: N(r.id), app: N(r.app), model: x.model, why: x.why, at: r.time }; });
    const keys = new Map((rows.length ? await connections(q, me) : []).map(c => [c.app, c.keyed])), late = misses.lately(rows, keys), from = misses.since(rows); if (!from) return { stopped: [], late };
    const wrote = new Map((await mench.links(q, { with: { p: 'intent_in' }, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE, value: ASKS(), intent_in: { over: from }, by: '1' }, 'p.entity_creator AS creator, max(p.id) AS id')).map(r => [N(r.creator), N(r.id)]));
    const came = (await writersOf([...wrote.keys()], await apps())).map(w => ({ app: w.app, model: w.was || w.model, id: wrote.get(w.id) }));
    return { stopped: misses.stopped(rows, came, keys), late };
  }, { of: [me.id], lasts: 60000 }).catch(e => { log('[ai] what has stopped answering member ' + me.id + ' could not be read: ' + String(e && e.message).slice(0, 160)); return NOTHING; }));
  // How the last answer of an app went wrong, as Mench has it: { ok, at, error, told: which kind of trouble, whose entity says what to do }, or null, as it is once the app has answered since. used: when it last answered
  async function wentWrong(me, app, model, used) {
    const { stopped, late } = await missedOf(me); if (used === undefined && (stopped.length || late.size)) used = (await usedAt(me)).get(app.id);
    const stop = misses.among(stopped, app.id, model), x = stop || late.get(app.id); if (!x || misses.over(x, used)) return null;
    return { ok: false, at: x.at, told: x.why, ...(['credit', 'busy', 'key'].includes(x.why) ? { trouble: x.why } : {}), error: stop ? Sx('SayDidNotAnswerTheLastTimesItWasAsked0z1m', "{} did not answer the last {} times it was asked", app.service.who, stop.times) : Sx('SayDidNotAnswerTheLastTimeItWasAsked5we4', "{} did not answer the last time it was asked", app.service.who) };
  }
  // What a member sees of an app: do they follow it, is it connected, with which model, and how the last answer went. Never the key.
  async function state(me, app) {
    const out = { ai: true, connectable: !!app.service, all: app.all || undefined, every: app.every || undefined, makes: app.makes || undefined, auto: app.auto || undefined, dflt: app.dflt || undefined, batch: app.batch || undefined, team: app.team || undefined, flow: app.flow || undefined, sandbox: app.sandbox || undefined, who: app.service ? app.service.who : '', where: app.service ? app.service.where : '', open: (app.service && app.service.open) || undefined, own: (app.service && app.service.own) || undefined, following: false, connected: false, model: '' };
    if (!me) return out;
    if (app.dflt) { const d = await features.defaultOf(me).catch(() => null); out.default = d ? { handle: d.handle, name: d.name, first: d.how === 'first' } : null; }      // Default AI: who it is for this member
    const rows = await follows(q, me, app.id);
    out.following = rows.length > 0;
    if (app.service) { const c = (await connections(q, me)).find(x => x.app === app.id); if (c) {
      const had = offers.get(me.id + ':' + app.id + ':' + c.key), can = had ? had.models : null, vs = await versions(app), v = can ? vs.find(x => has(can, x.model)) : vs[0];
      const used = (await usedAt(me)).get(app.id);
      out.connected = true; out.model = v ? v.model : c.model; out.version = v ? { handle: v.handle, name: v.name } : undefined;
      if (app.service.open) { const mine = vs.find(x => x.model === c.model); out.model = c.model; out.version = mine ? { handle: mine.handle, name: mine.name } : undefined; }      // the model they chose, a version once it has answered
      if (app.service.own) out.host = app.service.hostOf(c.key);                                 // where their own service is: its name, never its key
      // the connection as its member sees it: its entity, since when, when the app last answered them. Never its key
      out.connection = { handle: c.handle, name: c.name, cover: c.cover, since: c.since, used: used || undefined };      // when the app last answered them: their one connection to it
    } }
    const k = me.id + ':' + app.id, was = last.get(k); if (was && !was.ok && out.connected && misses.over(was, out.connection.used)) last.delete(k);      // its key has answered since
    const how = out.connected && !last.has(k) ? await wentWrong(me, app, out.model, out.connection.used) : null; if (how) last.set(k, how);      // what this server has not seen itself, as Mench has it
    const l = last.get(k); if (l) out.last = l;
    if (l && !l.ok && l.trouble && out.connected) again(me, app, out.model).catch(() => {});
    return out;
  }
  // A connection that was refused for its credit, its key or too many requests: while its member's pages ask how it is, it
  // is tried again, at most once in ten minutes, and the refusal is cleared the moment it answers. A key refusal is tried
  // with the key's list of models, which costs nothing. A credit or busy refusal needs a real question, since a list of
  // models arrives without credit: one short question on the member's own key, a few tokens, asked only while the refusal
  // stands. What comes back as another refusal replaces the words shown, so they always say what is wrong now.
  // (what it took is written down like any use of their key: at the app, since no intent asked. A model tried for the first time has no
  // price on Mench yet, so it is counted at the dearest of its maker's until it has one)
  const tryIt = async (site, me, app, key, model) => { const s = skill.both('TryWhetherAModelAnswers', {}), got = await app.service.ask(key, model, s.system, [{ text: s.text }], { most: ALLOWS.small });
    if (got && got.used) try { const f = await fields(), all = await versions(app), own = all.find(v => v.model === model), costs = (await Promise.all((own ? [own] : all).map(v => costNow(f, v.id, got.used)))).filter(c => c !== null);
      await failedAt(site || home(), me, 0, app.id, model, 'trial', { used: got.used, cost: costs.length ? Math.max(...costs) : null }); } catch (e) { log('[ai] what trying a model of @' + app.handle + ' took was not noted: ' + String(e && e.message).slice(0, 120)); }
    return got; };
  async function again(me, app, model) {
    const k = me.id + ':' + app.id, l = last.get(k);
    if (!l || l.ok || !l.trouble || !app.service || (l.tried && Date.now() - l.tried < 600000)) return;
    l.tried = Date.now();
    const h = await held(q, me, app.id);
    if (!h || !h.key) return;
    let r = null;
    try { r = l.trouble === 'key' && app.service.models ? await app.service.models(h.key) : await tryIt(null, me, app, h.key, model || h.model); } catch (e) { r = null; }
    if (last.get(k) !== l) return;                            // an answer came in meanwhile: it says how the key is
    if (r && !r.error && (r.models || String(r.text || '').trim())) { last.set(k, { ok: true, at: Date.now(), again: true });
      if (!r.used && misses.among(await stoppedFor(me), app.id, model || h.model)) await failedAt(home(), me, 0, app.id, model || h.model, 'trial');      // (one that took something is noted already: tryIt)
      log('[ai] @' + app.handle + ' answers member ' + me.id + ' again: its ' + l.trouble + ' refusal is cleared'); return; }
    if (r && r.error) { l.error = r.error; delete l.told; if (r.trouble) l.trouble = r.trouble; else delete l.trouble; }
  }
  async function stateOf(me, entityId) { const app = (await apps()).find(a => a.id === N(entityId)); return app ? state(me, app) : null; }
  const appFor = async name => { const h = String(name || '').replace(/^@/, '').toLowerCase(); const app = (await apps()).find(a => a.handle.toLowerCase() === h); if (!app) throw new Say(Sx('SayThatIsNotOneOfTheAIModels3n4r', "That is not one of the {AI models}")); return app; };

  async function write(work) {
    return together(pool, work);
  }
  const nameOk = v => String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TYPED.name);
  const coverOf = app => app.cover && !/^https?:/i.test(app.cover) ? app.cover : picture('PictureOfAnAIModel');
  const about = app => Sx('SayAKeyConnectedToMenchByItsMemberWhoNamedItThe75ay', "A {} key connected to {Mench} by its {member}, who named it. Their {intents} that reference @{} are answered with it. Its key is kept locked.", app.name, app.handle);
  // the model it answers with: the value of its link under its app, written again when it changes
  async function modelLink(run, site, by, appId, connId, model) {
    for (const r of await live(run, appId, connId)) await add(run, site, by, REMOVAL, { replaces: N(r.id) });
    await add(run, site, by, INCLUDE, { entity_in: appId, entity_out: connId, value: model });
  }
  // the entity of a connection, with its places: under Connections, its app and its site, and its key under @AIAPIKey
  async function makeConnection(run, site, by, a, app, name, key, model) {
    const handle = await freeHandle(run, name);
    const id = await add(run, site, by, ENTITY, { value: '@' + handle + '\n' + coverOf(app) + '\n' + name + '\n' + about(app) });
    await add(run, site, by, INCLUDE, { entity_in: a.pmsconnections, entity_out: id });
    await add(run, site, by, INCLUDE, { entity_in: app.id, entity_out: id, value: model });
    await add(run, site, by, INCLUDE, { entity_in: N(site.id), entity_out: id });      // under the site it was made on, as every connection is
    await add(run, site, by, INCLUDE, { entity_in: a.aiapikey, entity_out: id, value: await shut(id, key) });
    return { id, handle };
  }

  // Connect: the member names a connection and gives its key; the key is tried with the service, and only when it is
  // accepted is the connection made, an entity of its own. body.conn: the handle of the member's connection to this app, to
  // give it a new key instead. One connection to each AI app: a second is refused until the first is removed.
  async function connect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app);
    if (!app.service) throw new Say(Sx('SayCannotBeConnectedYet2t1g', "@{} cannot be connected yet", app.handle));
    const a = await at();
    if (!a.pmsconnections || !a.aiapikey) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const typed = String(body.key || '').trim();
    if (typed.length < 12 || typed.length > TYPED.value || /\s/.test(typed)) throw new Say(Sx('SayThatDoesNotLookLikeAnAPIKey0i93', "That does not look like an API key"));
    // a service of the member's own: its address is kept with its key, as one private value. A new key alone keeps the address it had
    const before = app.service.own ? (await connections(q, me)).find(x => x.app === app.id) : null, was = before && before.key.includes(' ') ? before.key.slice(0, before.key.indexOf(' ')) : '';
    const address = app.service.own ? outbound.endpoint(body.address) || (String(body.address || '').trim() ? null : outbound.endpoint(was)) : null;
    if (app.service.own && !address) throw new Say(Sx('SayGiveTheAddressOfYourServiceHttpsAndItsNameSu6qvd', "Give the address of your service: https and its name, such as https://api.example.com/v1. An address inside a private network is not asked"));
    const key = address ? address + ' ' + typed : typed;
    const had = (await connections(q, me)).find(x => x.app === app.id), conn = String(body.conn || '').replace(/^@/, '').toLowerCase();
    if (had && conn !== had.handle.toLowerCase()) throw new Say(Sx('SayYouHaveAConnectionToAlreadyGiveItANewKeyTher4to7', "You have {a connection} to @{} already, @{}: give it a new key there, or remove it first", app.handle, had.handle));
    if (!had && conn) throw new Say(Sx('SayThatConnectionIsNotThereAnyMore', "That {connection} is not there any more"));
    if (!had) needs(me, 'MayConnectAIModels');               // one more AI model: for whoever was given it (rights.js). One they have gets a new key from whoever made it
    const name = nameOk(body.name);
    if (!had && name.length < 2) throw new Say(Sx('SayGiveTheConnectionANameSuchAsWork3fsb', "Give the {connection} a name, such as \"{} Work\"", app.name));
    if (!tries(me.id, HOUR.keys)) throw new Say(Sx('SayThatIsALotOfKeysInOneHourTryAgainALittleLate4lsj', "That is a lot of keys in one hour. Try again a little later"));
    const got = await app.service.models(key);
    if (got.error) throw new Say(got.error);
    if (!got.models.length) throw new Say(Sx('SayAcceptedTheKeyButOffersItNoModelThatAnswersI11c5', "{} accepted the key but offers it no {model} that answers in text", app.service.who));
    offers.set(me.id + ':' + app.id + ':' + key, { at: Date.now(), key, models: got.models });
    const top = (await versions(app)).find(v => has(got.models, v.model));                 // what the app alone answers with: its latest version this key can use
    const model = got.models.includes(String(body.model || '')) ? String(body.model) : app.service.open ? (had && got.models.includes(had.model) ? had.model : got.first) : top ? top.model : got.first;
    const firstEver = !had && !(await connections(q, me)).length;      // their first AI app: they are told what it can do by itself, none of which is on until they turn it on (apps/3895805.js)
    const made = await write(async run => {
      if (!had) return makeConnection(run, site, me.id, a, app, name, key, model);
      // a new key for the same connection: the old key's link is taken back, nothing is edited
      for (const r of await live(run, a.aiapikey, had.id)) await add(run, site, me.id, REMOVAL, { replaces: N(r.id) });
      await add(run, site, me.id, INCLUDE, { entity_in: a.aiapikey, entity_out: had.id, value: await shut(had.id, key) });
      if (model !== had.model) await modelLink(run, site, me.id, app.id, had.id, model);
      return { id: had.id, handle: had.handle };
    });
    last.delete(me.id + ':' + app.id); 
    log('[ai] member ' + me.id + (had ? ' gave @' + made.handle + ' a new key' : ' connected @' + app.handle + ' as @' + made.handle + ' (entity ' + made.id + ')') + ' (' + model + ')');
    return { ok: true, app: app.handle, connected: true, connection: made.handle, model, open: app.service.open || undefined, models: got.models.filter(m => !GENERIC(m)).slice(0, 60),
      features: firstEver ? await features.offered().catch(() => []) : undefined,
      // every new connection says who the member's default AI is, so they can switch to this one
      default: had ? undefined : await defaultSays(me, app) };
  }
  // The models the member's key can use, for choosing another.
  async function models(me, name) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayIsNotConnected3uws', "@{} is not connected", app.handle));
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    offers.set(me.id + ':' + app.id + ':' + h.key, { at: Date.now(), key: h.key, models: got.models });
    const vs = (await versions(app)).map(v => ({ handle: v.handle, name: v.name, cover: v.cover, model: v.model, can: has(got.models, v.model) })), top = vs.find(v => v.can);
    if (app.service.open) { const mine = vs.find(v => v.model === h.model); return { ok: true, app: app.handle, connection: h.handle, open: true, model: h.model, latest: mine ? mine.handle : undefined, versions: vs, models: got.models.slice(0, 1500) }; }
    return { ok: true, app: app.handle, connection: h.handle, model: top ? top.model : h.model, latest: top ? top.handle : undefined, versions: vs, models: got.models.filter(m => !GENERIC(m)).slice(0, 60) };
  }
  async function setModel(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say(Sx('SayIsNotConnected3uws', "@{} is not connected", app.handle));
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    const model = String(body.model || '');
    if (!got.models.includes(model)) throw new Say(Sx('SayDoesNotOfferThatModelToYourKey4r9y', "{} does not offer that {model} to your key", app.service.who));
    if (model !== h.model) await write(run => modelLink(run, site, me.id, app.id, h.conn, model));
    return { ok: true, app: app.handle, connected: true, connection: h.handle, model };
  }
  // Remove the connection: its places on the lists and its key are taken back, as for every connection. The entity stays, with
  // what it was; the member's follow of the app is not touched.
  async function disconnect(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await appFor(body.app), a = await at(), h = await held(q, me, app.id);
    if (!h) return { ok: true, app: app.handle, connected: false };
    await write(async run => { for (const from of [a.pmsconnections, app.id, a.aiapikey]) for (const r of await live(run, from, h.conn)) await add(run, site, me.id, REMOVAL, { replaces: N(r.id) }); });
    last.delete(me.id + ':' + app.id); 
    log('[ai] member ' + me.id + ' removed their connection to @' + app.handle + ', @' + h.handle);
    return { ok: true, app: app.handle, connected: false, connection: h.handle };
  }


  // The same model, whoever serves it: its id without the maker's name in front or a route's ending, dots and dashes
  // read alike ("meta/muse-ember-1.1:free" and "muse-ember-1.1" are one model).
  const plainId = id => String(id).toLowerCase().replace(/^.*\//, '').replace(/:.*$/, '').replace(/[._]/g, '-');
  // Of these versions ([{ id, handle, model }]), the one that is this model
  const twinAmong = (list, model) => { const k = plainId(model); return (k && list.find(v => v.model && plainId(v.model) === k)) || null; };
  // For a service that is a route to other makers' models (`open`): the entity its maker's own app lists for this model
  async function twinOf(app, model) {
    if (!app || !app.service || !app.service.open) return null;
    const theirs = [];
    for (const a of (await apps()).filter(x => x.service && !x.service.open && x.id !== app.id)) theirs.push(...await listedOn(a));
    const t = twinAmong(theirs, model);
    return t ? { id: t.id, handle: t.handle, name: t.name } : null;
  }
  /* One model, several services: "The same model can be offered from different providers. In that case, we should have the
     single entity for the model ... and have the same model followed by different providers", and "Since OpenRouter offers
     many different models, you can make it follow those models that it offers ... If OpenRouter has a specific
     identification for that model, when you create the following link between OpenRouter and that model, you can store
     that unique data in the link message value (so that you can later use that as needed)."
     So a service that is a route to other makers' models follows each maker's model it answers with:
       Follow   entity_in = the model's entity, entity_out = the route (@OpenRouter), value = the id the route knows the model by
     ("meta/muse-ember-1.1:free"; where it knows it by more than one, a link for each). Written by the route, the first
     time the model answers through it under that id. The model's maker is the app whose list of versions holds it. */
  async function routeFollows(site, app, entityId, model) {
    const id = String(model || '').trim().slice(0, TYPED.name);
    if (!app || !app.service || !app.service.open || !entityId || !id) return 0;
    const does = async run => (await mench.links(run, { entity_type: FOLLOW, entity_in: entityId, entity_out: app.id, alone: true, value: id }, '1', '', 1)).length > 0;
    if (await does(q)) return 0;                             // it follows the model under this id already
    return write(async run => {
      if (await does(run)) return 0;
      const [{ n }] = await mench.links(run, { entity_in: entityId, entity_type: [FOLLOW, INCLUDE], entity_out: mench.SOME, alone: true }, 'coalesce(max(num), 0) + 1 AS n');
      await mench.write(run, site.id, app.id, FOLLOW, { entity_in: entityId, entity_out: app.id, num: n, value: id });
      log('[ai] @' + app.handle + ' follows entity ' + entityId + ' as ' + id);
      return 1;
    });
  }
  // The routes that follow each of these models: a model's entity id → [{ handle, name, who, ids }], in the order they began to
  async function offeredBy(entityIds) {
    const routes = (await apps()).filter(a => a.service && a.service.open), out = new Map();
    if (!routes.length || !entityIds.length) return out;
    for (const l of await mench.links(q, { entity_type: FOLLOW, entity_in: entityIds, entity_out: routes.map(a => a.id), alone: true }, 'entity_in, entity_out, value', 'id')) {
      const a = routes.find(x => x.id === N(l.entity_out)), list = out.get(N(l.entity_in)) || [], had = list.find(x => x.handle === a.handle) || { handle: a.handle, name: a.name, who: a.service.who || a.name, ids: [] };
      if (!list.includes(had)) list.push(had); if (l.value) had.ids.push(String(l.value).trim());
      out.set(N(l.entity_in), list);
    }
    return out;
  }
  // The models a route made an entity for that their maker's own app lists too: two entities, one model. The route's own entity is
  // taken off the route's list, as `me`, and the route follows the maker's entity instead, under the id it knew the model by.
  // The entity taken off stays on Mench with the answers it wrote; nothing lists it any more. Returns what was done.
  // A model wears the icon of its AI app. The app's own picture or icon where it has one; else that of the company the app
  // is placed under (an entity under one of the kinds @OrganizationTypes lists); else the one every model has (@PictureOfAnAIModel).
  const NOBODYS = ['PictureOfAnAIModel', 'PictureOfAPictureModel', 'PictureOfAVideoModel', 'PictureOfAnEarlierModel', 'PictureOfAnEntity'], PLAIN = { has: cover => plain(cover, NOBODYS) };      // what a model was given when nobody chose, today or ever before (apps/3898679.pictures.js)
  async function iconOf(app, run = q) {
    const own = String(app.cover || '').trim();
    if (own && !PLAIN.has(own)) return own;
    const [firm] = await mench.links(run, { with: { u: 'entity_in' }, entity_out: app.id, entity_type: INCLUDE, alone: true, if: `coalesce(u.cover, '') <> '' AND EXISTS (SELECT 1 FROM mench.active_links k JOIN mench.active_links t ON t.entity_out = k.entity_in AND t.entity_type = :include AND t.intent_in IS NULL AND t.intent_out IS NULL JOIN mench.active_entities o ON o.id = t.entity_in WHERE k.entity_out = u.id AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL AND ${BORN('o')} = 'organizationtype')`, given: { include: INCLUDE } }, 'u.cover', 'l.id', 1);
    const theirs = firm ? String(firm.cover || '').trim() : '';
    return theirs && !PLAIN.has(theirs) ? theirs : picture('PictureOfAnAIModel');
  }
  // The models already on Mench, set right: every entity on an app's lists (its versions, its picture models, its video
  // models) whose icon is a plain one, or one its app wore before, is written again with the app's icon, as `me`. An icon
  // a person chose for one model is neither: it stays. So the icon follows its app when the app's changes, and nothing is
  // written when all is as it should be. A maker's lists are read before a route's, and an entity is written once.
  // -> [{ app, handle, from, to }]
  async function icons(site, me) {
    const all = await apps(), out = [], seen = new Set();
    for (const app of [...all.filter(a => !(a.service && a.service.open)), ...all.filter(a => a.service && a.service.open)]) {
      const to = await iconOf(app); if (PLAIN.has(to)) continue;                       // the app has no icon of its own to hand on
      const was = new Set((await mench.interactions(q, { entity_type: ENTITY, entity_out: mench.NONE, alone: true, if: '(id = :app OR entity_in = :app)', given: { app: app.id } }, 'value'))
        .map(c => String(String(c.value || '').split('\n')[1] || '').trim()));          // every icon the app has worn
      const rows = await q(`SELECT DISTINCT u.id, u.handle FROM mench.active_links lv JOIN mench.active_entities v ON v.id = lv.entity_out
          JOIN mench.active_links lu ON lu.entity_in = v.id AND lu.entity_type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.active_entities u ON u.id = lu.entity_out
        WHERE lv.entity_in = $1 AND lv.entity_type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND (${BORN('v')} LIKE '%versions' OR ${BORN('v')} LIKE '%imagemodels' OR ${BORN('v')} LIKE '%videomodels') ORDER BY u.id`, [app.id, INCLUDE]);
      const todo = rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id)));
      if (!todo.length) continue;
      const made = await write(async run => {
        const done = [];
        for (const r of todo) {
          const [u] = await mench.entities(run, { id: r.id }, 'id, version, handle, name, cover, bio'); if (!u) continue;
          const from = String(u.cover || '').trim();
          if (from === to || !(PLAIN.has(from) || was.has(from))) continue;
          await mench.write(run, site.id, me.id, ENTITY, { entity_in: u.id, value: '@' + u.handle + '\n' + to + '\n' + (u.name || '') + '\n' + (u.bio || ''), replaces: u.version });
          done.push({ app: app.handle, handle: u.handle, from, to });
        }
        return done;
      });
      out.push(...made);
    }
    if (out.length) log('[ai] ' + out.length + ' models wear the icon of their AI app, written as member ' + me.id + ': ' + [...new Set(out.map(x => x.app))].map(a => '@' + a + ' ' + out.filter(x => x.app === a).length).join(', '));
    return out;
  }
  // The models among these entities: each listed under an AI app's list of versions (@ClaudeOpus55 under Claude's). An intent, a
  // loop among them, that references one is answered as that model (answers, below), so a loop says it asks it
  async function modelsAmong(ids) {
    const off = await retired.off(); return modelsUnder((ids || []).map(N).map(id => off.get(id) || id));
  }
  // the same of these very entities, whatever took the place of one since. It is kept by the memory: who is a model is asked of every page that lists what models wrote
  async function modelsUnder(ids) {
    const want = [...new Set(ids.filter(Boolean))].sort((a, b) => a - b); if (!want.length) return [];
    return (await made('the models among ' + want, () => mench.links(q, { with: { u: 'entity_out', u2: 'entity_in' }, entity_type: INCLUDE, entity_out: want, alone: true, if: `${BORN('u2')} LIKE '%versions'` }, `DISTINCT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`))).map(m => ({ ...m, id: N(m.id) }));
  }
  // What a draft brings with it: the intents it leads to, the conversation it replies in, and every photo and video the three of them show (`d`: apps/7724804.js, refsOf)
  async function broughtBy(me, d) {
    const them = await readers.everyone({ by: me.id, limits: d.limits, work: d.work, runs: d.links.filter(l => N(l[0]) === GRANT).map(l => l[1]), about: d.entities }), tree = d.leads.length ? await treeOf(me, { id: 0, leads: d.leads }, them) : { text: '', files: [], ids: [], intents: 0, levels: 0 };
    const shown = d.entities.length ? await filesAmong(d.entities).catch(() => new Map()) : new Map(), files = [...[...shown.values()].slice(0, 12), ...tree.files];
    const over = d.replies.length ? await talk.read(me, d.replies[0], { from: true, them, also: d.replies.slice(1) }) : { intents: [], ids: [], depth: 0, passed: 0 };
    files.unshift(...over.intents.flatMap(n => n.files).filter(f => !files.some(x => x.handle === f.handle)));
    return { them, tree, over, files };
  }
  // What a model is called on Mench: by this app's own list, or by its maker's where this app is a route to it
  const titleOf = async (app, model) => { const v = [...await listedOn(app).catch(() => []), ...await listedOn(app, 'image').catch(() => []), ...await listedOn(app, 'video').catch(() => [])].find(x => x.model === model) || await twinOf(app, model).catch(() => null); return (v && v.name) || model; };
  // The entity that stands for one exact model: found by its name in the app's list of versions, or by its handle, or
  // written under that list the first time that model answers (the list itself is written under the app when
  // Mench has none).
  // `key`: the member's key, for a service that lists its models' names and prices itself (@OpenRouter): a version is then
  // written under the name its service gives it, with its model id on the link that lists it and its prices under
  // @InputPrice, @OutputPrice, @CachedInputPrice and @CacheWritePrice, read from that list, which costs no tokens.
  async function modelEntity(site, app, model, key = '') {
    if (GENERIC(model)) { const top = (await versions(app))[0]; return top ? { id: top.id, handle: top.handle } : { id: N(app.id), handle: app.handle }; }      // a shortcut is never written as a model: Mench's own first version stands for it
    const tidy = model.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(''), named = [app.handle, app.name.replace(/[^A-Za-z0-9]/g, '')].some(n => n && tidy.toLowerCase().startsWith(n.toLowerCase())),
      handle = ((named ? '' : app.handle) + tidy).slice(0, 55);      // "claude-opus-4" is @ClaudeOpus4; a model whose name does not say whose it is gets the app's handle in front
    // the app's list of versions: the entity under the app that was born with a handle ending in "Versions", whatever it is called now
    const listHandle = app.handle + 'Versions';
    const [found] = await mench.links(q, { with: { u: 'entity_out' }, entity_in: app.id, entity_type: INCLUDE, alone: true, if: `${BORN('u')} LIKE '%versions'` }, 'u.id', 'l.id', 1);
    const listId = found ? N(found.id) : 0;
    // One model, one entity: a model its maker lists is that entity, by whatever service it was reached. Asked through a
    // route (@OpenRouter's "meta/muse-ember-1.1:free"), it answers as @MuseEmber11, and no second entity is written for
    // it.
    const twin = await twinOf(app, model);
    if (twin) { await routeFollows(site, app, twin.id, model).catch(e => log('[ai] @' + app.handle + ' could not follow @' + twin.handle + ': ' + e.message)); return twin; }      // and the route follows it, under its own id for it
    return write(async run => {
      const [known] = await run(`SELECT u.id, u.handle FROM mench.active_entities u JOIN mench.active_links l ON l.entity_out = u.id AND l.entity_type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL
        JOIN mench.active_entities v ON v.id = l.entity_in WHERE l.entity_in = $1 AND lower(coalesce(nullif(l.value, ''), u.name)) = lower($2) ORDER BY u.id LIMIT 1`, [listId, model, INCLUDE]);
      if (known) return { id: N(known.id), handle: known.handle };
      const [have] = await mench.entities(run, { named: handle }, 'id, handle');
      if (have) return { id: N(have.id), handle: have.handle };
      let [list] = listId ? [{ id: listId }] : [];
      if (!list) {
        const id = await mench.write(run, site.id, app.id, ENTITY, { value: '@' + listHandle + '\n' + picture('PictureOfAnEntity') + '\n' + Sx('SayVersions6smw', "{} {Versions}", app.name) + '\n' + Sx('SayEachModelOfThatHasAnsweredOnMenchAsAnEntityO1fbc', "Each {model} of {} that has answered on {Mench}, as {an entity} of its own.", app.name) });
        await mench.write(run, site.id, app.id, INCLUDE, { entity_in: app.id, entity_out: id });
        list = { id };
      }
      let listed = null;
      if (key && app.service && app.service.listing) { try { listed = await app.service.listing(key, model); } catch (e) { listed = null; } }
      const name = (listed && listed.name) || model.slice(0, TYPED.name);
      const id = await mench.write(run, site.id, app.id, ENTITY, { value: '@' + handle + '\n' + (app.cover || picture('PictureOfAnAIModel')) + '\n' + name + '\n' + Sx('SayTheModelOfItAnswersIntentsThatReferenceOrThi1qde', "The {model} {} of {}. It answers {intents} that reference @{} or this {entity}, with the key of the {member} who asks.", model.slice(0, 120), app.name, app.handle) });
      await mench.write(run, site.id, app.id, INCLUDE, { entity_in: list.id, entity_out: id, value: listed && listed.name ? model : null });
      let priced = 0;
      if (listed) {
        const f = await fields();
        for (const [to, v] of [[f.inPrice, listed.input], [f.outPrice, listed.output], [f.cachedPrice, listed.cached], [f.writePrice, listed.wrote]]) {
          if (!to || v === null || v === undefined || (listed.input === null || listed.output === null)) continue;      // a model with no price for its tokens is left unpriced
          await mench.write(run, site.id, app.id, INCLUDE, { entity_in: to.id, entity_out: id, value: amount(v) }); priced++;
        }
      }
      log('[ai] wrote @' + handle + ' under @' + listHandle + (priced ? ' with ' + priced + ' prices from the list of ' + app.service.who : ''));
      return { id: N(id), handle };
    });
  }
  return { offered, latest, add, connections, held, spacesAmong, spacesFor, sharedFor, givenTo, shares, share, billedOf, peopleLines, payerOf, stoppedFor, wentWrong,
    state, tryIt, stateOf, write, connect, models, setModel, disconnect, plainId, twinAmong, routeFollows, offeredBy, PLAIN, iconOf, icons, modelsAmong, modelsUnder,
    broughtBy, titleOf, twinOf, modelEntity };
};
