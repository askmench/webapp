// An intent in another language, by an AI model its reader connected. What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const { idsOf } = require('../born'), harness = require('./5705434'), guardRules = require('./5706500'), { askWhole, planOf } = require('./3467924.makers'), { AI_LINKS } = require('./7880038');
const { tally, SAID } = require('./3895805.tally'), { REPLY, GRANT } = require('../ids'), HOUR = require('../numbers')({ answers: 'AIAnswersAnHour' }), N = Number;
const skill = require('../skills').reads({
  TranslateANoteFaithfully: { needs: 'language, words', may: 'ai, model, member, intent', holds: ['"title"', '"text"'], both: true }
});
module.exports = ({ q, pub, OPEN, LIMITS, settings, pool, log, apps, held, asked, harnessOf, budgetOf, fields, spentSays, latest, marks, guardOf, protocol, modelEntity, priceOf,
  standsNow, paid }) => {
  const { Say, Refuse } = pub;
  // Translation: a member who has connected an AI app has an intent put into another language by it, with their own key.
  // Mench pays for no AI: a member with no app connected is not offered it. The translation is published like an answer,
  // by the version that made it, so everyone can read it and nobody pays for the same one twice: it replies to the intent,
  // references @Translation, names the member who asked, references its language (English is assumed, as on any intent),
  // and ends with the tokens it took and their cost.
  const TRANSLATION = 'translation';
  async function mine(me) {
    if (!me) return [];
    const out = [];
    for (const a of await apps()) if (a.service && await held(q, me, a.id)) out.push(a);
    return out;
  }
  async function translationsOf(intentId) {
    const L = await pub.languages(q);
    const rows = await q(`SELECT t.id, t.hashtag, t.entity_creator AS creator, cu.handle AS by, cu.name AS byname,
        (SELECT array_agg(l.entity_in) FROM mench.active_links l WHERE l.intent_in = t.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS refs
      FROM mench.active_links r JOIN mench.active_intents t ON t.id = r.intent_in JOIN mench.active_entities cu ON cu.id = t.entity_creator
      WHERE r.intent_out = $1 AND r.entity_type = $2 AND r.entity_in IS NULL AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = t.id AND k.entity_in = $3 AND k.entity_out IS NULL AND k.intent_out IS NULL)
      ORDER BY t.id`, [intentId, REPLY, (await idsOf(q, [TRANSLATION]))[TRANSLATION] || 0]);
    return rows.map(r => { const lang = (r.refs || []).map(N).map(id => L.byId.get(id)).find(Boolean); return { hashtag: r.hashtag, by: { handle: r.by, name: r.byname || r.by }, lang: lang ? { handle: lang.handle, name: lang.name, code: lang.code } : { handle: 'English', name: Sx('SayEnglish', "{English}"), code: 'en' } }; });
  }
  async function translate(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase();
    const to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguageToTranslateInto', "Choose a language to translate into"));
    const [p] = await mench.intents(q, { named: String(body.intent || '').replace(/^#/, ''), given: { limits: LIMITS } }, `p.id, p.hashtag, p.body, p.entity_creator AS creator, (${OPEN.replace('$L', ':limits')}) AS open`);
    if (!p || (!p.open && N(p.creator) !== me.id)) throw new Say(Sx('SayThatIntentDoesNotExist', "That {intent} does not exist"));
    if (!p.open) throw new Say(Sx('SayALimitedIntentIsNotTranslatedItsTranslationW04tk', "A limited {intent} is not translated: its translation would be open to everyone"));
    const had = (await translationsOf(p.id)).find(t => t.lang.handle.toLowerCase() === to.handle.toLowerCase());
    if (had) return { ok: true, hashtag: had.hashtag, existing: true };
    const own = (await mench.links(q, { intent_in: p.id, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in')).map(r => N(r.entity_in)).filter(id => L.ids.has(id));
    if ((own.length ? own.includes(to.id) : to.code === 'en')) throw new Say(Sx('SayIsAlreadyIn7zx0', "#{} is already in {}", p.hashtag, to.name));
    const connected = await mine(me);
    if (!connected.length) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTranslati3wqm', "Connect {an AI model} with your own key first: translations are made with it"));
    const app = connected.find(a => a.handle.toLowerCase() === String(body.app || '').replace(/^@/, '').toLowerCase()) || connected[0];
    const h = await held(q, me, app.id);
    if (!h) throw new Say(Sx('SayConnectWithYourOwnKeyFirst1k31', "Connect @{} with your own key first", app.handle));
    if (!asked(me.id, HOUR.answers)) throw new Say(Sx('SayThatIsALotOfQuestionsInOneHourTryAgainALittl59xk', "That is a lot of questions in one hour. Try again a little later"));
    { const set = await harnessOf(me), b = await budgetOf(me, await fields(), set); if (b.state === 'spent' && set.over === 'stop') throw new Say(await spentSays(b)); }      // a budget that is spent stops a translation too
    const model = await latest(me, app, h), m = await marks();
    const names = await pub.lookup(q, [p.body], []), langLines = new Set([...L.byId.values()].map(x => '@' + x.handle.toLowerCase()));
    const source = pub.named(String(p.body || ''), names).split('\n').filter(line => !langLines.has(line.trim().toLowerCase())).join('\n').trim().slice(0, 12000);
    // Guardrails (apps/5706500.js): the intent's words are sent to a model, so the member's rules hold here too. A stand-in is put back in the translation.
    const g = await guardOf(me), barred = g.set.never.length ? guardRules.holds(source, g.set.never) : '';
    if (barred) throw new Say(harness.neverSays(app.service.who, barred, g.field('never')));
    const asks = skill.both('TranslateANoteFaithfully', { ai: app.name, model, language: to.name, member: me.handle, intent: p.hashtag, words: g.mask.out(source) });
    let got = null; try { got = await askWhole(app.service, h.key, model, asks.system, [{ text: asks.text }]); } catch (e) { got = { error: Sx('SayCouldNotBeReachedTryAgainInAMoment1vax', "{} could not be reached. Try again in a moment", app.service.who) }; }
    if (got.error) throw new Say(got.error);
    if (got.short) throw new Say(Sx('SayTheTranslationBrokeOffBeforeItsEndSoNothingW924g', "The translation broke off before its end, so nothing was written. Try again, or choose another {model}"));
    const plan = g.mask.on ? g.mask.backIn(planOf(got.text)) : planOf(got.text);
    if (!plan.title) throw new Say(Sx('SaySentBackAnEmptyTranslation7ku1', "{} sent back an empty translation", app.service.who));
    let text = '';
    try { const j = JSON.parse(String(got.text).slice(String(got.text).indexOf('{'), String(got.text).lastIndexOf('}') + 1)); text = String(j.text || '').replace(/\r/g, '').trim().slice(0, 15000); } catch (e) { text = plan.summary; }
    // what it may point to: what the intent itself points to (its references are its own, carried into the translation)
    const f = await fields(), quiet = [f.input, f.output, f.cached, f.wrote, f.inPrice, f.outPrice, f.cachedPrice, f.writePrice, f.image, f.video, f.imgPrice, f.vidPrice, ...f.costs].filter(Boolean).map(x => N(x.id));
    const theirs = (await mench.links(q, { intent_in: p.id, intent_out: mench.SOME, entity_out: mench.NONE }, 'intent_out')).map(r => N(r.intent_out));
    const marksOf = new Set(await mench.links(q, { intent_in: p.id, entity_out: mench.NONE }, 'DISTINCT entity_type AS type').then(rs => rs.map(r => m.mark(N(r.type))).filter(Boolean)));
    for (const id of AI_LINKS) if (m.mark(id)) marksOf.add(m.mark(id));
    const ok = { marks: marksOf, settings: new Set([...await settings(), ...quiet, ...L.ids]), intents: new Set(theirs) };
    const head = (await protocol(plan.title, ok, { left: 0 })).replace(/\n/g, ' '), said = await protocol(text, ok, { left: 40 });
    const by = await modelEntity(site, app, model, h.key), price = await priceOf(f, by.id);
    const took = got.used ? tally(f, { used: got.used, price }, []) : [];
    const tid = (await idsOf(q, [TRANSLATION]))[TRANSLATION], [t] = tid ? await mench.entities(q, { id: tid }, 'handle') : [];
    const stands = await standsNow(p, me, m), limited = stands.keep.length > 0;      // open when it was asked: should it have been limited since, so is its translation
    const full = [head, said, stands.hashtag ? m.mark(REPLY) + stands.hashtag : '', t ? m.mark(AI_LINKS[0]) + t.handle : '', (limited ? m.mark(GRANT) : m.mark(AI_LINKS[0])) + me.handle + ' ' + SAID.asked, ...stands.keep, ...took].filter(x => x && x.trim()).join('\n');
    const tagBase = pub.intentTag(head + '\n' + said, head).base;
    let done = null;
    for (let turn = 0; !done; turn++) {
      try { done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: limited ? undefined : await pub.freeTag(q, tagBase), language: to.code }); }      // the language it was asked for, not read from the words
      catch (e) { if (!(e instanceof Say) || !e.taken || turn >= 5) throw e; }
    }
    paid.delete(me.id);
    log('[ai] @' + by.handle + ' translated #' + p.hashtag + ' into ' + to.name + ' as #' + done.hashtag + ', asked by member ' + me.id);
    return { ok: true, hashtag: done.hashtag, by: by.handle, existing: false };
  }
  return { mine, translationsOf, translate };
};
