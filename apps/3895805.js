// AI Settings (@AISettings, born @AIUsage): the AI Features a member's connected AI does for them by itself.
//
// Kept wholly on the ledger, as every setting is:
//
//   @AIFeatures               the list AI Settings shows: its name is the section's title, its description the line under
//                             it, and the entities placed under it are the features, in its order. The value of the link that
//                             places one here is how good a model it needs, in percent of the best its member connected: the
//                             cheapest that good does it, where they left the choice to @Auto
//   @IntentHashtagSuggestion    a feature: at Publish, the member's AI reads the draft for what it is for and suggests a hashtag
//   @IntentReferenceSuggestion  a feature: at Publish, the member's AI names the things in the draft, each an entity to reference
//                             (apps/44403.ai.js, readDraft)
//   @GenieGuestReplies        a feature: a guest's message about a property Genie is on for is read, matched to a skill of
//                             the space and answered in a draft (apps/7704294.js)
//   @AIFeatureOff             what a member's link for a feature points to once they turned that feature off
//   @DefaultAI                the member's default AI (below)
//
// Default AI: "Auto is something that automatically routes to certain models based on logic. Default is something that, when it's
// referenced, it's going to basically trigger the default AI agent. It has to be set before it shows up in the list of AI agents
// ... the first time an entity makes an AI connection, that's going to be their default AI. Every time they make a new connection,
// we're going to notify them of who the current default AI is, and they would have the chance to switch ... background kind of
// work, we would basically refer to that default AI ... toggled both in the AI settings and also in the connector list under the
// AI section."
//
// @DefaultAI is an entity under @AIApps, as @Auto is, and a hidden type of link, as a feature is: a member's link of that
// type points to the AI app, or the one version of it, that is their default. With no such link their default is the AI
// app they connected first, so a first connection is the default without a chain being written. An intent that references
// @DefaultAI is answered by it (ai.js), and a feature given to it is done by whoever it is that day.
//
// A feature is also a hidden type of link, as @AIAppBudget is (harness.js): a member's choice for it is a link of that type
// from them to who does it for them. The newest stands:
//   nothing at all    the feature is off
//   @Auto             the lowest cost of their models that is good enough for it, chosen by @Auto's rules each time
//                     (apps/5705432.js): what a feature is turned on with, until they choose somebody
//   @DefaultAI        whoever their Default AI is at that moment
//   an AI app         whichever model it answers with; or one version of an app
//   @AIFeatureOff     turned off by hand
//
// The one rule for what is on: nothing runs by itself until its member turns it on. Until that day the hashtag and the entities of
// a draft were on from the first connection, done by the newest and dearest model connected: a hashtag cost half a cent and came
// three to four seconds after the intent was out, so of the ten it did for him in a week none was ever used. Now a small model does
// them, asked as the writer leaves the words, so that what it says is there when Publish is pressed (page/composer.js).
//
// With no AI app connected a feature does nothing: Mench pays for no AI. Each use is asked with the member's own key, kept as an
// intent by the version that did it which only that member reads, with what it took on its own lines, so it counts in their
// budgets, is listed with their other answers, and is added up beside its feature in AI Settings (`did`).
'use strict';
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on the ledger
const { INCLUDE } = require('../ids');
const skill = require('../skills').reads({ SuggestAHashtagThatSaysWhatANoteIsFor: { needs: 'words', holds: ['"intent"', '"hashtag"'], both: true } });      // what a model is told, as the ledger has it
const N = Number;

// `writes`: asked by the New window, as its writer writes
const FEATURES = [{ handle: 'PostHashtagSuggestion', writes: 'hashtag' }, { handle: 'PostReferenceSuggestion', writes: 'refs' }, { handle: 'GenieGuestReplies' }];
// How good a model each needs, in percent of the best its member connected: the value of the link that places it in @AIFeatures. With none there, what a usual intent needs
const GOOD = require('../numbers').choices('AIFeatures'), USUAL = require('../numbers')({ share: 'PercentOfTheBestForAUsualIntent' });
// each, by the handle it was born with: what the code looks them up by
const BORN = { list: 'aifeatures', off: 'aifeatureoff', auto: 'auto', dflt: 'defaultai', hashtag: 'posthashtagsuggestion', refs: 'postreferencesuggestion', genie: 'genieguestreplies' };

/* Who does a feature for a member. Fixed rules, no AI:
     chosen     the entity their newest link of the feature's type points to (an id), or 0 where they never turned it on
     offId      @AIFeatureOff
     dfltId     @DefaultAI, and `dflt` what the member chose as their Default AI (an id), or 0
     connected  their connections, one for each AI app: [{ app, conn }] (conn: the id of the connection's entity, so the oldest is the lowest)
     versions   the versions of those apps, by the id of the entity that stands for each: Map(id → { app, model })
   Returns null where nobody does (never turned on, turned off, or no AI app connected), or
     { app, model, version, how }   model '' means whichever model that app answers with today;
                                    how: 'chosen', 'default' (their Default AI), or 'auto': @Auto's rules choose, and
                                    also where what they chose is gone: an app disconnected since, a version no longer listed */
function doer({ chosen = 0, offId = 0, dfltId = 0, dflt = 0, connected = [], versions = new Map() }) {
  if (!connected.length || !chosen || (offId && N(chosen) === N(offId))) return null;
  const app = connected.find(c => N(c.app) === N(chosen)), v = versions.get(N(chosen));
  if (app) return { app: N(app.app), model: '', version: 0, how: 'chosen' };
  if (v && v.model && connected.some(c => N(c.app) === N(v.app))) return { app: N(v.app), model: String(v.model), version: N(chosen), how: 'chosen' };
  if (dfltId && N(chosen) === N(dfltId)) { const d = defaultPick({ chosen: dflt, connected, versions }); return { app: d.app, model: d.model, version: d.version, how: 'default' }; }
  return { app: 0, model: '', version: 0, how: 'auto' };
}
/* A member's Default AI. Fixed rules, no AI:
     chosen     the entity their newest @DefaultAI link points to (an id), or 0
   Returns null with no AI app connected, or { app, model, version, how }: how 'chosen', or 'first' where they chose nothing
   (or what they chose is gone): the AI app they connected first. */
function defaultPick({ chosen = 0, connected = [], versions = new Map() }) {
  if (!connected.length) return null;
  if (chosen) {
    const app = connected.find(c => N(c.app) === N(chosen));
    if (app) return { app: N(app.app), model: '', version: 0, how: 'chosen' };
    const v = versions.get(N(chosen));
    if (v && v.model && connected.some(c => N(c.app) === N(v.app))) return { app: N(v.app), model: String(v.model), version: N(chosen), how: 'chosen' };
  }
  const first = [...connected].sort((a, b) => N(a.conn) - N(b.conn))[0];
  return { app: N(first.app), model: '', version: 0, how: 'first' };
}

// A hashtag a model suggested, made one the ledger can hold: letters and digits only, each word's first letter a capital
// where it wrote words apart, a letter in it, forty characters at the most. '' where nothing usable is left.
function tagOf(said) {
  const raw = String(said ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/^#+/, '').trim();
  const words = raw.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const joined = (words.length > 1 ? words.map(w => w[0].toUpperCase() + w.slice(1)) : words).join('').slice(0, 40);
  return /[A-Za-z]/.test(joined) && joined.length >= 3 ? joined : '';
}
// what a model answered when asked to name a draft: { intent, hashtag } or null (it may stand in a code fence, or between words)
function suggestionOf(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let j = null; try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const hashtag = tagOf(j.hashtag), intent = String(j.intent ?? '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
  return hashtag ? { hashtag, intent } : null;
}
// what the model is told and shown: { system, text }
const askTag = words => skill.both('SuggestAHashtagThatSaysWhatANoteIsFor', { words });

/* The part that reads and writes the ledger, handed what it needs from ai.js:
     q, idsOf, write, add    the ledger: a read, the ids of entities by the handles they were born with, the writer's lock, one chain
     apps()                  the AI apps as ai.js has them: [{ id, handle, name, cover, service }]
     connections(me)         the member's connections: [{ id, app, ... }]
     versions(app)           an app's versions as the ledger lists them: [{ id, handle, name, model }]
     auto(me, share)         who @Auto's rules would choose for work that needs a model this good, as a share of the best: { app, h, name, cost } or null (ai.js)
     did(me, ids)            what each of these features did for the member in the last 30 days: Map(id → { times, cost, last }) (ai.js)
     VOID, Say, Refuse       the type that takes a chain back, and the two refusals */
const featuresOf = ({ q, idsOf, write, add, apps, connections, versions, auto = async () => null, did = async () => new Map(), VOID, Say, Refuse }) => {
  const ids = () => idsOf(q, Object.values(BORN));
  const shareOf = born => (GOOD.of(String(born || '')) || USUAL.share) / 100;
  // what the member chose for each feature: feature id → the entity their newest link of that type points to
  async function chosenBy(me, types) {
    const out = new Map(); if (!me || !types.length) return out;
    for (const r of await q(`SELECT type, entity_out FROM mench.links WHERE entity_in = $1 AND type = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, types])) out.set(N(r.type), N(r.entity_out));
    return out;
  }
  // the member's connected AI apps, each with its versions: [{ app, conn, versions: [{ id, handle, name, model }] }]
  async function connectedOf(me) {
    const all = await apps(), out = [];
    for (const c of await connections(me)) { const app = all.find(a => a.id === N(c.app) && a.service); if (app) out.push({ app, conn: N(c.id), versions: await versions(app).catch(() => []) }); }
    return out;
  }
  // (one that took the place of a model its maker shut down answers for whoever chose that one: `was`, apps/3895802.retired.js)
  const versionMap = conns => new Map(conns.flatMap(c => c.versions.flatMap(v => [N(v.id), ...(v.was || [])].map(id => [id, { app: c.app.id, model: v.model, handle: v.handle, name: v.name }]))));
  // who does one feature for a member (see doer): null, or { app: the app as ai.js has it (null where @Auto's rules are to choose), model, version, how, share }
  async function doerOf(me, born) {
    const at = await ids(), type = at[born]; if (!me || !type) return null;
    const picks = await chosenBy(me, [type, at[BORN.dflt]].filter(Boolean)), chosen = picks.get(type) || 0; if (!chosen) return null;
    const conns = await connectedOf(me), d = doer({ chosen, offId: at[BORN.off] || 0, dfltId: at[BORN.dflt] || 0, dflt: picks.get(at[BORN.dflt]) || 0, connected: conns.map(c => ({ app: c.app.id, conn: c.conn })), versions: versionMap(conns) });
    return d ? { ...d, share: shareOf(born), app: d.app ? conns.find(c => c.app.id === d.app).app : null } : null;
  }
  // which of the features the New window asks are on for a member (FEATURES, writes): read with the member at every page, so it is one question to the ledger
  async function writing(me) {
    const at = await ids(), of = FEATURES.filter(f => f.writes && at[f.handle.toLowerCase()]), picks = await chosenBy(me, of.map(f => at[f.handle.toLowerCase()]));
    return of.filter(f => { const to = picks.get(at[f.handle.toLowerCase()]); return to && to !== at[BORN.off]; }).map(f => f.writes);
  }
  // the member's Default AI: null with no AI app connected, or { app: the app as ai.js has it, model, version, how, handle, name }
  // (handle and name: of the version where they chose one, else of the app)
  async function defaultOf(me, given) {
    const at = await ids(); if (!me) return null;
    const conns = given || await connectedOf(me), vmap = versionMap(conns), chosen = at[BORN.dflt] ? (await chosenBy(me, [at[BORN.dflt]])).get(at[BORN.dflt]) || 0 : 0;
    const d = defaultPick({ chosen, connected: conns.map(c => ({ app: c.app.id, conn: c.conn })), versions: vmap });
    if (!d) return null;
    const app = conns.find(c => c.app.id === d.app).app, v = d.version ? vmap.get(d.version) : null;
    return { ...d, app, handle: v ? v.handle : app.handle, name: v ? v.name : app.name };
  }
  // whether a member turned a feature off by hand: then not even a question of their own is answered through it (ai.js, feature)
  async function isOff(me, born) { const at = await ids(), type = at[born]; if (!me || !type || !at[BORN.off]) return false; return (await chosenBy(me, [type])).get(type) === at[BORN.off]; }
  // what AI Settings shows: the list, its features with what the member chose for each, and who can do them
  async function shown(me) {
    const at = await ids(); if (!me || !at[BORN.list]) return null;
    const named = async id => id ? (await q(`SELECT handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS about FROM mench.entities WHERE id = $1`, [id]))[0] || null : null;
    const listed = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [at[BORN.list]]);
    const mine = new Map(Object.entries(BORN).map(([k, b]) => [at[b], k])), feats = listed.filter(u => FEATURES.some(f => at[f.handle.toLowerCase()] === N(u.id)));      // only what the code can do is offered: an entity placed under the list by hand does nothing yet
    const conns = await connectedOf(me), vmap = versionMap(conns), chosen = await chosenBy(me, feats.map(u => N(u.id)));
    const dflt = await defaultOf(me, conns), dfltId = dflt && dflt.how === 'chosen' ? (dflt.version || dflt.app.id) : 0, du = await named(at[BORN.dflt]), of = u => FEATURES.find(x => at[x.handle.toLowerCase()] === N(u.id));
    const shares = [...new Set(feats.map(u => shareOf(of(u).handle)))], [done, ...picks] = await Promise.all([did(me, feats.map(u => N(u.id))).catch(() => new Map()), ...shares.map(w => conns.length ? auto(me, w).catch(() => null) : null)]), autos = new Map(shares.map((w, i) => [w, picks[i]]));
    return { list: await named(at[BORN.list]), connected: conns.length,
      // Default AI: its own name and description, what the member chose ('' where it is the app they connected first), and who it is now
      default: du ? { handle: du.handle, name: du.name || du.handle, cover: du.cover, about: du.about, to: dflt && dflt.how === 'chosen' ? dflt.handle : '', now: dflt ? { handle: dflt.handle, name: dflt.name, app: dflt.app.handle, first: dflt.how === 'first' } : null } : null,
      features: feats.map(u => {
        const pick = chosen.get(N(u.id)) || 0, a = autos.get(shareOf(of(u).handle));
        const d = doer({ chosen: pick, offId: at[BORN.off] || 0, dfltId: at[BORN.dflt] || 0, dflt: dfltId, connected: conns.map(c => ({ app: c.app.id, conn: c.conn })), versions: vmap });
        // `to`: '' is @Auto, which a feature is turned on with; else the handle of who they chose
        const to = !d || d.how === 'auto' ? '' : d.how === 'default' ? du.handle : d.version ? vmap.get(d.version).handle : conns.find(c => c.app.id === d.app).app.handle;
        return { handle: u.handle, name: u.name || u.handle, cover: u.cover, about: u.about, key: mine.get(N(u.id)) || '', on: !!d, to, good: Math.round(shareOf(of(u).handle) * 100), auto: a ? { name: a.name, cost: a.cost } : null, did: done.get(N(u.id)) || null };
      }),
      // who can be chosen: each connected app and its versions, the app connected first (their default) first
      choices: [...conns].sort((a, b) => (dflt && b.app.id === dflt.app.id ? 1 : 0) - (dflt && a.app.id === dflt.app.id ? 1 : 0) || a.conn - b.conn).map(c => ({ app: { handle: c.app.handle, name: c.app.name, cover: c.app.cover || '' }, versions: c.versions.map(v => ({ handle: v.handle, name: v.name })) })) };
  }
  // A member's choice for one feature: { feature, to } with `to` '' (on, and @Auto chooses who does it), 'off', or the handle
  // of @DefaultAI, of an AI app they connected or of one of its versions. The link before it is voided.
  async function set(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), want = String(body && body.feature || '').replace(/^@/, '').toLowerCase().slice(0, 60);
    const [fu] = await q(`SELECT id, handle FROM mench.entities WHERE lower(handle) = $1`, [want]);
    const isDefault = !!fu && N(fu.id) === N(at[BORN.dflt]);      // Default AI is set the same way: who it is, or '' for the AI app connected first again. It is never off
    if (!fu || !(isDefault || FEATURES.some(f => at[f.handle.toLowerCase()] === N(fu.id)))) throw new Say(Sx('SayThatIsNotAnAIFeature0se4', "That is not an AI feature"));
    const typed = String(body.to ?? '').replace(/^@/, '').trim().slice(0, 60);
    let to = 0;
    if (isDefault && typed.toLowerCase() === 'off') throw new Say(Sx('SayYourDefaultAIModelIsOneOfTheAIModelsYouConne6kjm', "Your default {AI model} is one of the {AI models} you connected: choose which"));
    const [du] = at[BORN.dflt] ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [at[BORN.dflt]]) : [];
    if (typed.toLowerCase() === 'off') { to = at[BORN.off] || 0; if (!to) throw new Say(Sx('SayAIFeaturesAreNotReadyOnThisLedgerYet0ns2', "AI features are not ready on this {ledger} yet")); }
    else if (typed && !isDefault && du && typed.toLowerCase() === du.handle.toLowerCase()) to = at[BORN.dflt];
    else if (typed) {
      const conns = await connectedOf(me), low = typed.toLowerCase();
      const app = conns.find(c => c.app.handle.toLowerCase() === low), v = app ? null : conns.flatMap(c => c.versions).find(x => String(x.handle).toLowerCase() === low);
      if (!app && !v) throw new Say(Sx('SayChooseAnAIModelYouHaveConnectedOrOneOfItsVer9xhv', "Choose {an AI model} you have connected, or one of its {versions}"));
      to = app ? app.app.id : N(v.id);
    }
    if (!to && !isDefault) {                                // turned on, with nobody chosen
      if (!(await connectedOf(me)).length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItDoesThi1c8m', "Connect {an AI model} with your own key first: it does this for you"));
      to = at[BORN.auto] || 0; if (!to) throw new Say(Sx('SayAIFeaturesAreNotReadyOnThisLedgerYet0ns2', "AI features are not ready on this {ledger} yet"));
    }
    return write(async run => {
      const had = await run(`SELECT id, entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [me.id, fu.id]);
      if (to ? had.length === 1 && N(had[0].entity_out) === to : !had.length) return { ok: true, chains: 0, feature: fu.handle };
      for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
      if (to) await add(run, site, me.id, N(fu.id), { entity_in: me.id, entity_out: to });
      return { ok: true, chains: had.length + (to ? 1 : 0), feature: fu.handle };
    });
  }
  // the features there are, by name: said once, as a member connects their first AI app, since none is on until they turn it on
  async function offered() {
    const at = await ids(), of = FEATURES.map(f => at[f.handle.toLowerCase()]).filter(Boolean); if (!of.length || !at[BORN.list]) return [];
    return (await q(`SELECT u.handle, u.name FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = ${INCLUDE} AND l.entity_out = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [at[BORN.list], of])).map(u => ({ handle: u.handle, name: u.name || u.handle }));
  }
  // Who answers where a member chose `chosen` (the id of an AI app they connected, or of one of its versions) for something
  // other than a feature, as a custom agent's model is (apps/7694826.js): that app or version while it is connected, else their
  // Default AI. Null with no AI app connected. { app, model, version, how: 'chosen' | 'default', handle, name }
  async function resolve(me, chosen) {
    const conns = await connectedOf(me); if (!me || !conns.length) return null;
    const vmap = versionMap(conns), app = chosen ? conns.find(c => c.app.id === N(chosen)) : null, v = chosen && !app ? vmap.get(N(chosen)) : null;
    if (app) return { app: app.app, model: '', version: 0, how: 'chosen', handle: app.app.handle, name: app.app.name };
    if (v && v.model && conns.some(c => c.app.id === N(v.app))) return { app: conns.find(c => c.app.id === N(v.app)).app, model: String(v.model), version: N(chosen), how: 'chosen', handle: v.handle, name: v.name };
    const d = await defaultOf(me, conns); return d ? { ...d, how: 'default' } : null;
  }
  // the id a member means by the handle of an AI app they connected or of one of its versions: 0 where it is neither
  async function choiceId(me, typed) {
    const low = String(typed || '').replace(/^@/, '').trim().toLowerCase(); if (!low) return 0;
    const conns = await connectedOf(me), app = conns.find(c => c.app.handle.toLowerCase() === low), v = app ? null : conns.flatMap(c => c.versions).find(x => String(x.handle).toLowerCase() === low);
    return app ? app.app.id : v ? N(v.id) : 0;
  }
  // who can be chosen: each connected app and its versions, as AI Settings lists them
  const choices = async me => { const s = await shown(me).catch(() => null); return s ? s.choices : []; };
  return { doerOf, writing, defaultOf, isOff, shown, set, offered, resolve, choiceId, choices };
};

module.exports = Object.assign(featuresOf, { BORN, FEATURES, askTag, doer, defaultPick, tagOf, suggestionOf });
