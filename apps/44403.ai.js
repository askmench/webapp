// App 44403 on mench.com: New (@New, born @NewIdea). What Mench is, in full: https://mench.com/about
// A draft before it is published: the things and the hashtag an AI model of its writer reads in it, and what an answer to it would be made of, counted (apps/7724804.js).
'use strict';
const mench = require('../interactions'), { made } = require('../memory');
const Sx = require('../say');
const often = require('../often'), { BORN, idsOf } = require('../born'), harness = require('./5705434'), guardRules = require('./5706500'), ranking = require('./5710276'), replying = require('./3467924.replies'), { ASKING } = replying;
const commands = require('./7661794'), talks = require('./7723776.conversation'), givenTo = require('../given'), route = require('./5705432'), { sized } = require('./5706584'), { has, LATEST, EACH, ALLOWS } = require('./3467924.makers');
const { INCLUDE, NEXT, TOP_MODELS: ALL } = require('../ids'), HOUR = require('../numbers')({ drafts: 'DraftsReadAnHour', named: 'DraftsNamedAnHour', held: ['MinutesAReadingIsHeld', 60000] }), MENTION_KIND = 'mentions', N = Number;
const skill = require('../skills').reads({
  FindWhatADraftNames: { needs: 'words, files', may: 'most things, name length, facts length', holds: ['"things"', '"name"', '"about"', '"facts"'], both: true }
});
module.exports = ({ pub, q, filesAmong, log, things, OPEN, LIMITS, acts, readers, context, mine, features, featuresOf, guardOf, harnessOf, fields, budgetOf, featureDoer,
  seeable, modelEntity, noNames, forAlone, kept, apps, titleOf, twinOf, aside, thingsMade, sharedFor, previewRules, tellsAI, guideIn, asNow, agents, wholesOf, agentDoer, nobodySays,
  writersOf, agentsOut, spacesAmong, held, offered, latest, versions, candidates, titles, spentSays, broughtBy, talkTold, agentRules, lineFor, askedSays,
  askedRule, shapeOf, picksOf, listPrice, agentPast, overLimit }) => {
  const { Say, Refuse } = pub;
  /* ---------- an intent read before it is published ----------
     "Any intent on Mench would first be deciphered using one of the AI agents that's connected... at the same stage that
     we're checking for the hashtag... Not only we check for the hashtag, but we also decipher all the other entities and
     intents that might be referenced in the text... decipher the photo and understand the 8 models, create them if
     necessary, or suggest that. And then by the time I send it to all the AIs, already the sequence of those 8 entities
     could be referenced directly."
     So when a new intent is named (the first press of Publish), one AI app its writer connected reads the draft and what
     it shows, on the writer's own key, and names the particular things in it: products, companies, people, places.
     Each is looked up on Mench: a thing under @RankedThings of the same name, an entity of that handle or name, an
     intent of that hashtag. The writer is shown what was found and what is not on Mench yet, and chooses; what they
     choose is referenced in the intent as it is published, and a thing not there yet is made an entity first (thingsMade,
     as a ranking makes its things: so the ranking that follows finds the very same entities, and every model is handed
     the same handles from the start).
     Who reads: whoever does the writer's AI feature for it (apps/3895805.js), with nobody chosen the lowest cost of their
     models that is good enough. Never read: a limited intent, a draft that holds a word its writer never sends, a
     draft once their budget is spent, and more than 60 drafts an hour. Nothing is written by the reading itself. */
  const draftsRead = often(), lastRead = new Map();      // drafts read in the last hour, by member; and what the last one of each member found (ten minutes), so what they choose is made by the model that read it
  async function readDraft(site, me, { text }) {
    const none = why => ({ ok: true, none: why, things: [], intents: [] });
    if (!me || !me.id || me.viaKey || me.viaLoop) return none('member');
    const words = pub.clean(String(text || '')).slice(0, pub.MOST.text);
    if (words.trim().length < 12) return none('short');
    const connected = await mine(me);
    if (!connected.length) return none('app');
    if (!(await features.doerOf(me, featuresOf.BORN.refs).catch(() => null))) return none('off');      // the member's AI feature @IntentReferenceSuggestion (apps/3895805.js): no draft is read until they turn it on
    const parsed = await pub.parse(q, words);
    if (pub.isLimited(parsed)) return none('limited');
    const g = await guardOf(me);
    if (g.set.never.length && guardRules.holds(words, g.set.never)) return none('guard');
    const set = await harnessOf(me), f = await fields();
    { const b = await budgetOf(me, f, set); if (b.state === 'spent' && set.over === 'stop') return none('budget'); }
    if (!draftsRead(me.id, HOUR.drafts)) return none('rest');
    // what the draft references already: the files it shows, and the entities it names
    const handles = [...new Set([...words.matchAll(/(?:^|[^A-Za-z0-9_])@([A-Za-z0-9]{1,80})/g)].map(m => m[1].toLowerCase()))];
    const refs = handles.length ? await mench.entities(q, { named: handles }, 'id, handle, name') : [];
    const fileMap = await filesAmong(refs.map(u => N(u.id))), files = refs.filter(u => fileMap.has(N(u.id))).map(u => fileMap.get(N(u.id))).slice(0, 6);
    const d = await featureDoer(me, featuresOf.BORN.refs, { chars: words.length, files: files.length, videos: files.filter(x => x.kind === 'video').length }); if (!d) return none('app');
    const { app, h } = d, model = h.model;
    const shown = await seeable(app.service, h.key, files, 6);
    const asks = skill.both('FindWhatADraftNames', { ...sized(), words: g.mask.out(pub.named(words, await pub.lookup(q, [words], []))), files: shown.said.join('\n') });
    let got = null; try { got = await app.service.ask(h.key, model, asks.system, [{ text: asks.text }, ...shown.parts]); } catch (e) { got = null; }
    if (!got || got.error || !String(got.text || '').trim()) { log('[ai] a draft of member ' + me.id + ' was not read by @' + app.handle + ' (' + model + '): ' + String((got && got.error) || 'no answer').slice(0, 160)); return none('answer'); }
    const raw = g.mask.back(String(got.text)), named = ranking.thingsOf(raw);
    const by = await modelEntity(site, app, model, h.key);
    // each thing, looked up: the entity of that name (apps/7880057.js), and an intent of that hashtag
    const keys = named.map(t => ranking.key(t.name)), has = things ? await things.pick(named, { me, never: new Set([...await noNames(), ...refs.map(u => N(u.id))]), people: 'any' }) : [];
    const intents = keys.length ? await q(`SELECT p.hashtag, ${pub.TITLE ? pub.TITLE('p.body') : "split_part(p.body, E'\\n', 1)"} AS title FROM mench.active_intents p WHERE lower(p.hashtag) = ANY($1) AND ${OPEN.replace('$L', '$2')} LIMIT 12`, [keys, LIMITS]).catch(() => []) : [];
    const out = named.map((t, i) => ({ t, u: has[i] })).filter(({ t }) => !refs.some(u => ranking.key(u.handle) === ranking.key(t.name) || ranking.key(u.name) === ranking.key(t.name)))
      .map(({ t, u }) => ({ name: t.name, about: t.about, facts: t.facts, handle: u ? u.handle : ranking.handleFor(t.name), found: u ? { handle: u.handle, name: u.name, thing: !!u.kind } : null }));
    if (lastRead.size > 3000) lastRead.clear();
    lastRead.set(me.id, { at: Date.now(), by, site: site.id, things: out });
    // what the reading took is kept as an intent by the version that read, which only its member opens: counted in their
    // budgets as any answer is
    try {
      const fid = (await idsOf(q, [featuresOf.BORN.refs]))[featuresOf.BORN.refs], [fu] = fid ? await mench.entities(q, { id: fid }, 'handle') : [], alone = await forAlone(me);
      if (fu && alone) await kept(site, me, { app, h, model, got, title: out.length ? Sx('SayNamedInADraft5oyv', "Named in {a draft}: {}", out.slice(0, 4).map(t => t.name).join(', ')) : Sx('SayNothingToReferenceWasNamedInADraft', "Nothing to reference was named in {a draft}"),
        body: out.map(t => t.name + (t.found ? ' (' + t.found.handle + ')' : '')).join('\n'), refs: [fu.handle], limits: [alone] });
    } catch (e) { log('[ai] what reading a draft of member ' + me.id + ' took was not kept: ' + String(e && e.message || e).slice(0, 160)); }
    log('[ai] @' + by.handle + ' read a draft of member ' + me.id + ': ' + out.length + ' things named, ' + out.filter(t => t.found).length + ' on Mench' + (files.length ? ', ' + files.length + ' files shown' : '') + (got.used ? '; ' + got.used.input + ' tokens in, ' + got.used.output + ' out' : ''));
    // `rank`: @AIRanking, by its name today. Where the draft references it every thing it names is one to rank, and each is
    // ticked: the reference says so, as it does once the intent is published, and the model that reads is not asked what the intent
    // is for
    const rankApp = (await apps()).find(a => a.rank);
    return { ok: true, by: { handle: by.handle, name: await titleOf(app, model), app: app.handle }, rank: rankApp ? rankApp.handle : '', things: out, intents: intents.map(x => ({ hashtag: x.hashtag, title: String(x.title || '').slice(0, 120) })),
      used: got.used ? { input: got.used.input, output: got.used.output } : null };
  }
  /* A hashtag suggested for an intent before it is published (apps/3895805.js). Asked as the writer leaves the words
     (apps/44403.page.window.js), where the member's AI feature @IntentHashtagSuggestion is on: of whoever they chose for it, or the
     lowest cost of their models, with their own key. Its words alone are sent, masked as their guardrails say. Never for a
     limited intent (it is named at random), a draft that holds a word its writer never sends, once their budget is spent, and
     more than 60 an hour.
     What was suggested is kept as an intent by the version that suggested it, which only its member opens, with what it
     took: it counts in their budgets as any answer does. The hashtag handed back is free to take.
     { ok, hashtag, intent, by: { handle, name }, kept } or { ok: true, none: why } */
  const draftsNamed = often();
  async function tagDraft(site, me, { text }) {
    const none = why => ({ ok: true, none: why });
    if (!me || !me.id || me.viaKey || me.viaLoop) return none('member');
    const words = pub.clean(String(text || '')).slice(0, pub.MOST.text);
    if (words.trim().length < 12) return none('short');
    if (pub.isLimited(await pub.parse(q, words))) return none('limited');
    const d = await featureDoer(me, featuresOf.BORN.hashtag);
    if (!d) return none('off');
    const fid = (await idsOf(q, [featuresOf.BORN.hashtag]))[featuresOf.BORN.hashtag], [fu] = fid ? await mench.entities(q, { id: fid }, 'handle') : [];
    const alone = await forAlone(me);
    if (!fu || !alone) return none('off');
    let found = null, made = null;
    try {
      made = await aside(site, me, { app: d.app.handle, model: d.h.model, may: () => draftsNamed(me.id, HOUR.named), ...featuresOf.askTag(pub.named(words, await pub.lookup(q, [words], [])).slice(0, 12000)), refs: [fu.handle], limits: [alone],
        reshape: raw => { found = featuresOf.suggestionOf(raw); return found ? found.intent || found.hashtag : ''; },
        title: () => Sx('SayHashtagSuggestedForADraft9434', "{Hashtag} suggested for {a draft}: {}", found.hashtag) });
    } catch (e) {
      if (!(e instanceof Say)) throw e;
      log('[ai] no hashtag was suggested for a draft of member ' + me.id + ' by @' + d.app.handle + ' (' + d.h.model + '): ' + String(e.message).slice(0, 160));
      return none('answer');
    }
    return { ok: true, hashtag: await pub.freeTag(q, found.hashtag), intent: found.intent, by: { handle: made.by.handle, name: await titleOf(d.app, d.h.model).catch(() => made.by.name) }, kept: made.hashtag };
  }
  // What the writer chose of the last reading: each is an entity to reference. One on Mench already is handed back as
  // it is; one that is not is made, by the model that read the draft, under @RankedThings, found again by its name where
  // somebody made it meanwhile. Only what that reading named can be asked for. { handles, made }
  async function draftThings(site, me, { names }) {
    const last = me && lastRead.get(me.id);
    if (!last || Date.now() - last.at > HOUR.held) throw new Say(Sx('SayThatReadingIsNoLongerHerePressPublishAgainTo1bul', "That reading is no longer here. Press {[Publish]} again to read the {intent} afresh"));
    const want = new Set((Array.isArray(names) ? names : []).slice(0, 40).map(n => ranking.key(n))), chosen = last.things.filter(t => want.has(ranking.key(t.name)));
    if (!chosen.length) return { ok: true, handles: [], made: 0 };
    const fresh = chosen.filter(t => !t.found);
    const done = fresh.length ? await thingsMade(site, me, last.by, null, fresh.map(t => ({ name: t.name, about: t.about, facts: t.facts, handle: '' }))) : { things: [], made: 0 };
    if (!done) throw new Say(Sx('SayThingsCannotBePutOnThisMenchYet92yv', "Things cannot be put on this {Mench} yet"));
    const made = new Map(done.things.map(t => [ranking.key(t.name), t.handle]));
    const handles = chosen.map(t => t.found ? t.found.handle : made.get(ranking.key(t.name))).filter(Boolean);
    if (done.made) log('[ai] @' + last.by.handle + ' put ' + done.made + ' things a draft of member ' + me.id + ' names on Mench: ' + done.things.filter(t => t.made).map(t => '@' + t.handle).join(', '));
    return { ok: true, handles: [...new Set(handles)], made: done.made };
  }

  /* ---------- the connections line (apps/5699954.js, lineFor) ----------
     "Every time I send an AI a message, how can I make sure that, in maybe a one-liner overview, they know all the
     connections that I have and what they can do with it (given the permission settings that they have)? ... The context
     provider has to make sure those are included." He then chose, in a form: the line on every answer to an intent he writes
     signed in; that an answer may act through a connection the intent does not name; that it says what is missing; the
     same line for apps outside Mench; a space's connections and AI keys marked as the space's; a switch in AI Settings.
       when        an intent its member wrote signed in on the site: never a loop's run, a key's or an agent's intent (they act
                   through no connection either). Not where they chose Nothing for @AIActions, nor with the line switched
                   off (@AIConnectionsLine)
       spaces       the spaces the intent names, of those its writer belongs to: their connections stand first, marked, and
                   the AI keys shared with them are said
       alone       the intent is its writer's alone to read: only then may a connection it does not name be opened
       outside     for an app outside Mench (Context Server), which decides by its own switch: said as what is connected
     { text, n, chars, list } or null. No model is asked, and nothing of a credential is read. */
  // (an intent asked of forty versions reads it once)
  async function connectionsLine({ me, spaces = [], alone = false, outside = false, among = null }) {      // among: the connections an agent may use, where its maker chose them
    if (!acts || typeof acts.lineFor !== 'function' || !me || !me.id) return null;
    if (!outside && (me.viaKey || me.viaLoop)) return null;
    const set = await harnessOf(me);
    if (!outside && (!set.line || set.actions === 'off')) return null;
    return made('the line of what is connected: ' + [me.id, spaces.map(t => N(t.id)).sort().join('.'), alone ? 1 : 0, outside ? 1 : 0, set.actions, among ? [...among].sort().join('.') || '-' : ''].join(':'), async () => {
      // the AI keys shared with a space the intent names: an answer for the space may be paid by one of them
      const keys = [];
      if (spaces.length) try { for (const [, c] of await sharedFor(me, spaces.map(t => ({ id: N(t.id), handle: t.handle, name: t.name || t.handle })))) { const app = (await apps()).find(a => a.id === N(c.app !== undefined ? c.app : 0)) || null; keys.push(Sx('SaySharedByWithTheSpace97yq', "{} (shared by @{} with the {space} @{})", app ? app.name : c.name, c.shared.owner.handle, c.shared.space.handle)); } } catch (e) { /* said without them */ }
      const line = await acts.lineFor(me, { spaces, readOnly: set.actions === 'read', reads: !!alone, outside, keys, among });
      if (!line) return null;
      return { text: line.text, n: line.n, chars: line.chars, list: line.list.map(c => ({ handle: c.handle, name: c.name, service: c.service, space: c.space || undefined, own: c.own, reads: c.reads.length, proposes: c.proposes.length })), keys: keys.length };
    }, { of: [me.id, ...spaces.map(t => t.id)] });
  }

  /* ---------- What an intent would be answered with (apps/7724804.js) ----------
     Before an intent that asks an AI is published its writer sees who would answer, what each would be told and what that is
     taken to cost. What follows reads Mench as publishing the draft would have it answered, and stops there: no model is asked, no token is spent, and nothing is
     written, not even what the page shows of an app (`last`). A draft has no links yet, so what it references is read
     from its words (pub.parse), as publishing reads them.
       who answers    as wakeApps chooses for an intent a person writes signed in on the site: the AI apps and versions it
                      references, every app where it asks for all of them, the member's Default AI, the model @Auto
                      chooses, an agent of theirs, and the AI whose intent it replies to; then what the member's own rules
                      hold back (their budgets, the most models for one intent, a limit on an app or a model, the most one
                      answer may cost, a word they never send). A team, a workflow and a ranking choose as they run: the
                      intent is said to set them off, and nothing is costed for it
       what is sent   the parts answerNow puts a question together from, each with its size, and what of each entity */
  async function previewDraft(site, me, body) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const words = pub.clean(String((body && body.text) || '')).slice(0, pub.MOST.text);
    const blank = { ok: true, asks: [], held: [], more: [], runs: [], parts: [], context: [], stop: '' };
    if (!words.trim()) return { ...blank, none: true };
    const theirs = body && body.public === true ? [] : await readers.due(words, me);      // a reply that does not say who reads it is read by whoever reads the intent it answers
    const parsed = await pub.parse(q, theirs.length ? words + '\n' + theirs.map(x => x.line).join('\n') : words), t = await pub.types(q), all = await apps(), flag = a => ({ handle: a.handle, name: a.name, cover: a.cover || '' });
    const d = previewRules.refsOf(parsed, { mention: t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), replies: talks.ANSWERS, asking: ASKING, next: NEXT, limits: LIMITS, work: givenTo.TYPES() });
    // the entities it asks: those it names, and the writers of the intents it replies to (unless its writer chose that a reply asks only what it references)
    const refs = [...d.mentions], replied = [];
    for (const r of d.asking.length ? await mench.intents(q, { id: d.asking }, 'DISTINCT entity_creator AS creator') : []) if (!refs.includes(N(r.creator))) { refs.push(N(r.creator)); replied.push(N(r.creator)); }
    const inDraft = ((parsed && parsed.refs) || []).filter(r => r && r.sign === '@' && !r.creates && r.node).map(r => ({ entity_in: N(r.node.id), value: r.value || '' })), set = await harnessOf(me, { rows: inDraft }), f = await fields();      // the entities it references, in its order: what it says of a setting itself holds over its writer's own
    if (await tellsAI(refs)) return { ...blank, none: true };       // a skill asks nobody
    // nor does a rule, and what a goal names on a line of its own is what it is a goal of
    const lines = new Set(words.split('\n').map(l => l.trim().toLowerCase())), guide = await guideIn(refs, async () => ((parsed && parsed.refs) || []).filter(r => r && r.sign === '@' && !r.prefix && r.node && lines.has('@' + String(r.name || '').toLowerCase())).map(r => N(r.node.id)));
    if (guide && guide.rule) return { ...blank, none: true }; if (guide) for (const id of guide.of) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); }
    let followUps = true;
    if (replied.length && !set.followUps) { followUps = false; for (const id of replied) { const i = refs.indexOf(id); if (i >= 0) refs.splice(i, 1); } replied.length = 0; }
    // what the AI commands it references ask of the model that answers (askedBy, read from the words)
    const asks = commands.read(all.filter(a => a.command && refs.includes(a.id)), inDraft);
    // what it sets off that chooses as it runs (a team, a workflow, a ranking), and what it asks for besides an answer
    const flowApp = all.find(a => a.flow), runs = all.filter(a => refs.includes(a.id) && (a.team || a.flow || a.rank)).map(flag);
    if (flowApp && d.asking.length && !runs.some(x => x.handle === flowApp.handle)) {      // a reply to a workflow of its writer's sets off a run
      const [w] = await q(`SELECT 1 AS n FROM mench.active_intents o JOIN mench.active_links k ON k.intent_in = o.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL WHERE o.id = ANY($1::bigint[]) AND o.entity_creator = $2 LIMIT 1`, [d.asking, me.id, flowApp.id]);
      if (w) runs.push(flag(flowApp)); }
    const more = all.filter(a => refs.includes(a.id) && (a.batch || a.sandbox || a.makes || a.asks === 'review' || a.asks === 'consensus')).map(flag);
    // which models, as wakeApps reads them
    const named = refs.length ? await asNow(await q(`SELECT u.id, u.handle, coalesce(nullif(lu.value, ''), u.name) AS name, lv.entity_in AS app FROM mench.active_links lu JOIN mench.active_entities u ON u.id = lu.entity_out JOIN mench.active_entities v ON v.id = lu.entity_in
      JOIN mench.active_links lv ON lv.entity_out = v.id AND lv.entity_type = $3 AND lv.intent_in IS NULL AND lv.intent_out IS NULL
      WHERE lu.entity_type = $3 AND lu.entity_out = ANY($1) AND lv.entity_in = ANY($2) AND ${BORN('v')} LIKE '%versions' AND lu.intent_in IS NULL AND lu.intent_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]), all) : [];
    const want = new Map(), how = new Map(), unasked = [];
    const add = (appId, model, why) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); if (!how.has(appId + ':' + model)) how.set(appId + ':' + model, why); };
    const drop = () => { for (const v of named) if (replied.includes(N(v.id))) { const s0 = want.get(N(v.app)); if (s0) { s0.delete(String(v.name)); if (!s0.size) want.delete(N(v.app)); } } replied.length = 0; };
    const say = (handle, why) => { if (!unasked.some(x => x.handle === handle)) unasked.push({ handle, why }); };
    const each = all.some(a => a.every && refs.includes(a.id)), everyone = refs.includes(ALL);
    for (const a of all) if (a.service) { if (refs.includes(a.id) || everyone) add(a.id, LATEST, refs.includes(a.id) ? (replied.includes(a.id) ? 'reply' : 'named') : 'every'); if (each) add(a.id, EACH, 'every'); }
    for (const v of named) { add(N(v.app), String(v.name), replied.includes(N(v.id)) ? 'reply' : 'named');
      if (v.gone && refs.includes(N(v.id))) say(v.handle, Sx('SayItsMakerShutItDownAndAnswersInItsPlace0pfk', "its maker shut it down, and {} answers in its place", v.by || (all.find(a => a.id === N(v.app)) || { name: '' }).name)); }
    { const dfltApp = all.find(a => a.dflt && refs.includes(a.id));
      if (dfltApp) { const dv = await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); else say(dfltApp.handle, Sx('SayYouHaveNoDefaultAIModelYetConnectAnAIModelWi36jw', "You have no default {AI model} yet: connect {an AI model} with your own key and it becomes your default")); } }
    if (all.some(a => (a.asks === 'review' || a.asks === 'consensus') && refs.includes(a.id))) { drop(); if (!want.size) { const dv = await features.defaultOf(me).catch(() => null); if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    let agent = null, gave = null;
    { const made = await agents.usable(me).catch(() => []);
      let ag = made.find(a => refs.includes(a.id)) || null;
      if (!ag && made.length && d.asking.length && followUps) { const [r] = await mench.links(q, { intent_in: [...d.asking, ...await wholesOf(d.asking, true)], entity_in: made.map(a => a.id), entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in', 'l.id', 1); ag = r ? made.find(a => a.id === N(r.entity_in)) || null : null; }
      if (ag) { const dv = await agentDoer(me, ag).catch(() => null);
        if (!refs.includes(ag.id) || replied.length) drop();
        if (dv && dv.how === 'given') { agent = { ...ag, spaces: [] }; gave = dv; }      // (with what it was given: for the agent alone, as wakeApps has it)
        else if (dv) { add(dv.app.id, dv.model || LATEST, 'agent'); agent = dv.spaces ? { ...ag, spaces: dv.spaces } : ag; }
        else say(ag.handle, await nobodySays(me, ag)); }
      // a command with no AI beside it: the writer's Default AI, as wakeApps has it
      if (!ag && !want.size && commands.alone(all, d.mentions)) { const others = [...d.mentions, ...replied].filter(id => !all.some(a => a.id === id));
        const theirs = (await writersOf(others, all).catch(() => [])).length > 0 || (agentsOut ? (await agentsOut.agentsAmong(me, others).catch(() => [])).length > 0 : false), dv = theirs ? null : await features.defaultOf(me).catch(() => null);
        if (dv) add(dv.app.id, dv.model || LATEST, 'default'); } }
    // a key shared with a space the draft names stands in for its writer's own, for the apps it covers
    const spaces = d.entities.length ? await spacesAmong(me, d.entities) : []; for (const t of (agent && agent.spaces) || []) if (!spaces.some(w => w.id === t.id)) spaces.push(t);
    const shared = await sharedFor(me, spaces), heldX = async appId => shared.get(N(appId)) || held(q, me, appId);
    // the writers of the intents it replies to (apps/3467924.replies.js)
    const again = new Map();
    { const wrote = replied.length ? replying.plans(replied, await writersOf(replied, all).catch(() => [])) : [], reached = new Set(), missed = [];
      for (const w of wrote) { const app = all.find(a => a.id === w.app); if (!app || !app.service) continue;
        if (!(await heldX(app.id))) { missed.push({ w, app }); continue; }
        reached.add(w.id);
        if (w.how === 'version') { if (!again.has(app.id)) again.set(app.id, new Set()); again.get(app.id).add(w.model); }
        else if (w.how !== 'make' || !all.some(a => a.makes && refs.includes(a.id))) add(app.id, LATEST, 'reply'); }
      for (const { w, app } of missed) if (!reached.has(w.id)) say(w.handle, Sx('SayConnectWithYourOwnKeyAndItAnswersYourReply9kzz', "connect {} with your own key and it answers your {reply}", app.name)); }
    let ready = [];
    for (const [appId, models] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await heldX(appId) : null;
      if (!h) { if (app && app.service && refs.includes(appId)) say(app.handle, Sx('SayYouHaveNotConnectedWithYourOwnKeySoItIsNotAs6grl', "You have not connected {} with your own key, so it is not asked", app.name)); continue; }
      const can = await offered(me, app, h.key), list = new Map();
      for (const m of models) { const why = how.get(appId + ':' + m) || 'named';
        if (m === LATEST) list.set(await latest(me, app, h), why);
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); for (const x of vs.length ? vs : [await latest(me, app, h)]) if (!list.has(x)) list.set(x, why); }
        else if (can && !has(can, m) && again.has(appId) && again.get(appId).has(m)) list.set(await latest(me, app, h), why);
        else if (can && !has(can, m)) say(app.handle, Sx('SayYourKeyCannotUseSoItIsNotAsked1zmq', "Your {} key cannot use {}, so it is not asked", app.service.who, m));
        else list.set(m, why); }
      for (const [model, why] of list) ready.push({ app, h: { key: h.key, model, conn: h.conn, ...(h.shared ? { shared: h.shared } : {}) }, how: why });
    }
    if (gave) ready.push({ app: gave.app, h: { key: gave.h.key, model: gave.model || await latest(me, gave.app, gave.h), conn: gave.h.conn, shared: gave.h.shared }, how: 'agent' });
    const boxApp = all.find(a => a.sandbox && refs.includes(a.id)), auto = all.find(a => a.auto && refs.includes(a.id)) || (boxApp && !ready.length && !runs.length ? boxApp : undefined);
    const makes = more.length > 0 && all.some(a => a.makes && refs.includes(a.id));
    if (!ready.length && !auto && !runs.length && !makes) return { ...blank, none: true, held: unasked };
    // the words as an answer reads them, and what its writer's rules hold back before anything is asked
    const text = pub.named(words, await pub.lookup(q, [words], [])).trim(), g = await guardOf(me, spaces), never = g.set.never.length ? x => guardRules.holds(x, g.set.never) : null;
    const out = { ...blank, held: unasked, more, runs };
    { const word = never ? never(text) : '';
      if (word) return { ...out, stop: harness.neverSays(ready[0] ? ready[0].app.service.who : auto ? auto.name : (runs[0] || more[0] || { name: '' }).name, word, g.field('never')) }; }
    if (set.maxModels && ready.length > set.maxModels) {
      const scores = new Map(); try { for (const c of await candidates(me, f, new Set(), shared)) scores.set(c.the.id + ':' + c.h.model, c.score === undefined ? null : c.score); } catch (e) { /* unscored: the order they were asked in */ }
      const cut = harness.most(ready, set.maxModels, r => scores.has(r.app.id + ':' + r.h.model) ? scores.get(r.app.id + ':' + r.h.model) : null), of = ready.length;
      ready = cut.kept;
      const field = (await titles([harness.BORN.maxModels]))[harness.BORN.maxModels] || '', f0 = (await idsOf(q, [harness.BORN.maxModels]))[harness.BORN.maxModels], [u] = f0 ? await mench.entities(q, { id: f0 }, 'handle') : [];
      say(u ? u.handle : 'AIMaxModels', set.inIntent.maxModels ? Sx('SayOfTheModelsThisIntentAsksWouldAnswerTheBestS4aua', "{} of the {} {models} this {intent} asks would answer, the best scored among them: it says so itself ({}).", cut.kept.length, of, field) : Sx('SayOfTheModelsThisIntentAsksWouldAnswerTheBestS2if9', "{} of the {} {models} this {intent} asks would answer, the best scored among them: {} in your {profile} says so.", cut.kept.length, of, field));
    }
    if (asks.unread.length) return { ...out, stop: commands.unreadSays(asks.unread[0]) };      // a value one of its commands cannot be read by: nobody would be asked
    const b = await budgetOf(me, f, set);
    const lent = b.state === 'spent' && gave ? ready.filter(r => r.h.shared && r.h.shared.space.by) : [];      // (their own budget is spent, and none of it goes to an agent that was given an AI model)
    if (b.state === 'spent' && set.over === 'stop' && !lent.length) return { ...out, stop: await spentSays(b) };
    // what the question is put together from
    const { them, tree, over, files } = await broughtBy(me, d), heard = await talkTold(null, over), aboveIds = new Set(over.ids);
    const above = heard.intents.map(n => ({ intent: n.hashtag, by: n.by, title: n.words.split('\n')[0].replace(/[@#]/g, '').slice(0, 120), short: n.short || undefined }));
    // what whoever asks pressed away or added over the box (apps/7723776.goesby.js): as they say it now, or as it stands in the conversation
    const said$ = await context.said(body.goes), shut = said$ ? said$.off : new Set((await context.away(me, over.ids)).keys()), record = !shut.has(N(me.id)), record$ = N((await idsOf(q, ['OffTheRecord'])).offtherecord) || 0, faces = ids => (ids.length ? mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []);
    const book = agent && record ? await agents.notebookOf(me, agent).catch(() => null) : null, notebook = book && (await readers.tells(them, book.from)).size === book.from.length ? book : null, role = agent ? await agents.roleOf(agent, notebook, me) : '';
    // the entities it references, and what an answer would be told of each (apps/7723776.context.js), and its member's connections
    const got = await context.of({ me, p: { id: 0 }, text, said: heard.text, them, also: [...over.ids, ...tree.ids], over: over.ids, drafted: [...d.links, ...(said$ ? said$.adds : [])], goes: { off: shut }, agent: await agents.told(agent, me), model: await context.hasRules(N(((ready[0] || {}).app || {}).id)) ? N(ready[0].app.id) : 0, depth: set.depth, skip: never ? x => !!never(x) : null }), lined = !record || runs.length || (gave && agents.makerPays(agent, gave.h.shared.owner.id, me)) ? null : await lineFor(me, { them, spaces, agent, never });
    const tells = runs.length ? [] : askedSays(asks, (ready[0] || {}).app || { service: {} }, me);      // what its commands say to the model, by the first that would answer
    const parts = [
      ...(role ? [{ key: 'agent', chars: role.length, name: agent.name }] : []),
      { key: 'intent', chars: Math.min(text.length, 8000) },
      ...(above.length ? [{ key: 'above', chars: heard.chars, list: above, left: heard.left, closed: heard.intents.filter(n => n.hidden).length }] : []),      // (closed: named and not told, since somebody who will read the answer may not read it)
      ...(tree.intents ? [{ key: 'tree', chars: tree.text.length, n: tree.intents, closed: tree.intents - tree.ids.length }] : []),
      ...(got.text ? [{ key: 'context', chars: got.chars, n: got.intents }] : []),
      ...(lined ? [{ key: 'line', chars: lined.chars, n: lined.n }] : []),
      ...(tells.length ? [{ key: 'asks', chars: askedRule(tells, me).length, list: tells.map(x => x.name) }] : [])];
    // how heavy the rules take the intent to be, and what an answer is taken to cost: the estimate budgets are checked against (shapeOf), and one over every part listed here
    const s = shapeOf(me, text, { tree: tree.intents ? tree : null, files, thread: over.depth, through: false, extra: Math.min(got.chars, 60000) + (lined ? lined.chars : 0) + heard.chars, asks });
    if (boxApp) s.need.code = true;
    const est = route.estimate(s.w.weight, parts.reduce((a, x) => a + x.chars, 0), files.length), rulesTokens = route.estimate(s.w.weight, 0, 0).input;
    parts.unshift({ key: 'rules', tokens: rulesTokens });
    if (files.length) parts.push({ key: 'shows', n: files.length, tokens: route.estimate(s.w.weight, 0, files.length).input - rulesTokens });
    // the choosing, where it is the rules' to make: the lowest cost model once a budget is spent, or @Auto's
    let note = '';
    if (!runs.length) {
      if (b.state === 'spent') {
        const r0 = set.over === 'stop' || (lent.length === ready.length && !auto) ? null : route.choose(await candidates(me, f, new Set(), shared), { policy: 'lowest', weight: s.w.weight, need: s.need, est: s.est, cap: set.answer });
        note = lent.length === ready.length && !auto ? '' : await spentSays(b); ready = [...(r0 && r0.pick ? [{ app: r0.pick.the, h: r0.pick.h, how: 'lowest' }] : []), ...lent];
        if (!ready.length) return { ...out, stop: note };
      } else if (auto) {
        const mine = set.policy === 'picks' ? await picksOf(me, route.kindOf(pub.intentTag(words, parsed.title).base)) : null;
        const r = route.choose(await candidates(me, f, new Set(), shared), { policy: set.policy, weight: s.w.weight, need: s.need, est: s.est, picks: mine ? mine.by : null, picksFor: mine ? mine.kind : '', cap: set.answer });
        if (!r) say(auto.handle, harness.noneSays(auto.handle));
        else if (!r.pick) say(auto.handle, harness.capNoneSays(r.capped.cap, r.capped.least, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || ''));
        else { const same = ready.find(x => x.app.id === r.pick.app && x.h.model === r.pick.h.model); if (same) same.how = 'auto'; else ready.push({ app: r.pick.the, h: r.pick.h, how: 'auto' }); }
      }
    } else ready = [];
    // each model that would be asked: its list price on Mench, and what its member's limits say of it
    const list = [];
    for (const r of ready.slice(0, 60)) {
      const v = (await versions(r.app)).find(x => x.model === r.h.model) || await twinOf(r.app, r.h.model).catch(() => null), price = v ? await listPrice(f, v.id) : null, title = await titleOf(r.app, r.h.model).catch(() => r.h.model);
      const row = { app: flag(r.app), model: r.h.model, title, how: r.how, agent: r.how === 'agent' && agent ? { handle: agent.handle, name: agent.name } : undefined, shared: r.h.shared && !r.h.shared.space.by ? r.h.shared.space.name : undefined, given: r.h.shared && r.h.shared.space.by && !r.h.shared.included ? r.h.shared.owner.name : undefined, included: (r.h.shared && r.h.shared.included) || undefined,
        tokens: { input: route.reads(price, est), output: route.writes(price, est) }, base: price && price.base, cost: route.costOf(price, est), stop: r.how === 'agent' && agent ? await agentPast(agent, me).catch(() => '') : '' };
      if (!row.stop && !r.h.shared && v) { const over = await overLimit(me, f, r.app.id, v.id).catch(() => null);
        if (over) { const B = harness.BORN, born = over.kind === 'app' ? B.appBudget : B.modelBudget; row.stop = harness.limitSays(over.kind === 'app' ? r.app.name : title, over.spent, over.cap, (await titles([born]))[born] || ''); } }
      if (!row.stop) { const cost0 = route.costOf(price, s.est), noted = !!set.inIntent.answer, own = r.h.shared ? (await harnessOf(r.h.shared.space)).answer : set.answer, cap = r.h.shared && noted ? Math.min(own || Infinity, set.answer) : own;
        if (cap && cost0 && cost0 > cap) row.stop = harness.capSays(title, cost0, cap, (await titles([harness.BORN.answerCap]))[harness.BORN.answerCap] || '', noted && cap === set.answer); }
      list.push(row);
    }
    // what it is told of each entity it references: how much, and how many of its intents
    const said = got.entities.map(x => ({ handle: x.handle, name: x.name, tokens: previewRules.tokensOf(x.chars), intents: x.intents, of: x.of, asks: x.asks, via: x.via ? x.by || x.via : undefined, answers: (agent && x.id === N(agent.id)) || undefined })), off = (await faces([...shut].filter(id => id !== record$))).map(u => ({ handle: u.handle, name: u.name, asks: N(u.id) === N(me.id) || undefined })), total = previewRules.sumOf(parts);
    // the connections line, where it is told: how many, how large, and which (theirs to see)
    const lineSaid = lined ? { n: lined.n, tokens: previewRules.tokensOf(lined.chars), list: lined.list, keys: lined.keys, opens: !them.open && them.who.length === 1 && them.who[0] === N(me.id) } : null;
    const { depths } = await context.known();                // how far the entities are followed, and the choices there are
    parts[0].tokens = Math.max(rulesTokens, ...list.map(r => r.base || 0));      // (the rules, and what the makers of these models add for their tools)
    return { ...out, depth: depths && { ...depths, now: set.depth }, line: lineSaid, asks: list, held: unasked, intent: note, parts, context: said, goes: { off, adds: said$ ? (await faces(said$.adds)).map(u => u.handle) : [] }, total: { tokens: Math.max(...list.map(r => r.tokens.input), list.length ? 0 : est.input), output: est.output, chars: total.chars }, weight: s.w.weight, most: ALLOWS.many };
  }
  return { readDraft, tagDraft, draftThings, connectionsLine, previewDraft };
};
