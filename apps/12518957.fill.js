// App 12518957 on mench.com: Fact Check (@FactCheck). How complete each list is, and an AI model that looks up what it lacks. What Mench is, in full: https://mench.com/about
'use strict';
/* What everybody knows stands in the lists of @Encyclopedia, and the apps in Marketplace. Each says some facts of most that stand in it: a company its website, a city its country. How many say which is counted here, so what is missing
   can be seen, and looked up.

   Whoever presses it has one fact looked up for those that lack it, the best known first, by a model of theirs that looks things up on the web, on their key and within their budgets (#LookUpWhatIsMissing says how). It is asked for some at a time
   (@FactsLookedUpAtOnce) and goes on until a page of what it found waits (@FactsOnAPage), or it was asked for as many as one press may (@FactsLookedUpForAPage). It answers with a line for each and the page that says so, and every line becomes a
   proposal in its name (12518957.js): nothing holds before a yes. One that waits already or got a no is not asked for again, and neither is one it found nothing for, or whose answer is the thing itself, as Spotify is who makes Spotify: that
   stands on @LookedUpInVain, until somebody takes it from there.
   Where a fact names somebody or something that Mench knows, the proposal leads to it. Where it does not, the yes makes it. */
const mench = require('../interactions'), facts = require('./5736774.facts'), together = require('../together');
const { idsOf } = require('../born'), { may } = require('../rights'), { INCLUDE } = require('../ids');
const Sx = require('../say');
const N = Number, HOUR = 3600000, OWN = '=';
const MOST = require('../numbers')({ once: 'FactsLookedUpAtOnce', most: 'FactsLookedUpForAPage', page: 'FactsOnAPage', shown: 'FieldsOfAListShown', searches: 'WebSearchesForAConnector', reads: 'WebPagesReadForAConnector' });
const skill = require('../skills').reads({ LookUpWhatIsMissing: { needs: ['field', 'things'], may: ['about'], both: true } });

/** What a model answered, a line for each it found: Map(the number of the thing → { value, source }), with = for a thing that is its own answer. What names no page is left out. Pure @param {string} text */
function readAnswer(text) {
  const out = new Map(); for (const l of String(text || '').split('\n')) { const m = /^[\s>*-]*(\d{1,4})\s*\|\s*([^|]{1,400}?)\s*\|\s*<?(https:\/\/[^\s|<>"']{4,480})>?\s*\|?\s*$/.exec(l); if (m && (m[2] === OWN || /[\p{L}\p{N}]/u.test(m[2]))) out.set(N(m[1]), { value: m[2].replace(/[*_`]+/g, '').trim(), source: m[3].replace(/[).,;]+$/, '') }); }
  return out;
}
/** How complete a list is: the share of those in it that say the facts most of them say, in percent. Pure @param {{ n: number, fields: { n: number }[] }} x @param {number} [of] */
const whole = (x, of = 5) => { const top = [...x.fields].sort((a, b) => b.n - a.n).slice(0, of); return !x.n || !top.length ? 0 : Math.floor(100 * top.reduce((t, f) => t + Math.min(f.n, x.n), 0) / (top.length * x.n)); };

/* q, pool           the database
   facts$            what proposes, 12518957.js
   apps()            the number of the list of apps
   ai                lookerOf, aside: a model of a member that looks things up, and what it is asked (3467924.js)
   found(names, how) the entities a name may be of (7880057.js) */
module.exports = ({ q, pool, Say, Refuse, facts: facts$, apps = () => 0, ai, found, moved = () => {}, log = () => {} }) => {
  const held = { at: 0, by: new Map(), busy: null }, looks = new Map();      // (what was counted last, and what is being looked up for whom)
  const lists = () => facts.lists(q, apps());
  // how many stand in each of these lists, and how many of those say which fact: Map(list → { n, fields: Map(field → n) })
  async function count(all) {
    const fields = (await facts.fields(q)).map(f => f.id), tags = fields.map(f => '@' + f), at = all.flatMap(l => l.ids.map(id => [id, l.id])), of = [at.map(x => x[0]), at.map(x => x[1])], out = new Map(all.map(l => [l.id, { n: 0, fields: new Map() }]));
    const IN = `mench.active_links l JOIN unnest($1::bigint[], $2::bigint[]) AS g(id, list) ON g.id = l.entity_in WHERE l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL AND NOT (coalesce(l.value, '') = ANY($3::text[]))`;
    const [n, said] = await Promise.all([q(`SELECT g.list, count(DISTINCT l.entity_out) AS n FROM ${IN} GROUP BY 1`, [...of, tags]),
      fields.length ? q(`SELECT m.list, CASE WHEN f.entity_in = ANY($4::bigint[]) THEN f.entity_in ELSE substr(f.value, 2)::bigint END AS field, count(DISTINCT f.entity_out) AS n FROM (SELECT DISTINCT g.list, l.entity_out AS id FROM ${IN}) m
        JOIN mench.active_links f ON f.entity_out = m.id AND f.entity_type = ${INCLUDE} AND f.intent_in IS NULL AND f.intent_out IS NULL AND (f.entity_in = ANY($4::bigint[]) OR (${facts.NAMES.replace(/\bl\./g, 'f.')} AND f.value = ANY($3::text[]))) GROUP BY 1, 2`, [...of, tags, fields]) : []]);
    for (const r of n) out.get(N(r.list)).n = N(r.n); for (const r of said) out.get(N(r.list)).fields.set(N(r.field), N(r.n)); return out;
  }
  // all of them counted once in some hours, behind whoever asks: it reads a million links
  const counted = async wait => { if (!held.busy && Date.now() - held.at > 6 * HOUR) held.busy = lists().then(count).then(by => { Object.assign(held, { at: Date.now(), by, busy: null }); }, e => { held.busy = null; log('the lists were not counted: ' + String(e && e.message).slice(0, 160)); }); if (wait && held.busy) await held.busy; return held.at > 0; };

  const shownOf = (l, c, fields) => { const its = [...c.fields].map(([id, n]) => ({ f: fields.find(f => f.id === id), n })).filter(x => x.f).sort((a, b) => b.n - a.n).map(x => ({ handle: x.f.handle, name: x.f.name, n: x.n })); return { handle: l.handle, name: l.name, cover: l.cover, n: c.n, whole: whole({ n: c.n, fields: its }), fields: its.slice(0, MOST.shown) }; };
  /** Every list with how complete it is, or one of them with every fact it could say @param {any} me @param {string} [want] */
  async function complete(me, want = '') {
    const all = await lists(), fields = await facts.fields(q), low = h => String(h || '').replace(/^@/, '').toLowerCase(), one = want ? all.find(l => low(l.handle) === low(want)) : null; if (want && !one) return { missing: want };
    if (!(await counted(false))) { if (!one) return { preparing: true }; }
    const c = one ? (held.by.get(one.id) && held.by.get(one.id).n ? held.by.get(one.id) : (await count([one])).get(one.id)) : null, look = me ? looks.get(N(me.id)) : undefined, d = one && me && may(me, 'MayChangeEntities') ? await ai.lookerOf(me, { chars: 6000, searches: MOST.once }).catch(() => null) : null;
    return { ...(one ? { list: { ...shownOf(one, c, fields), all: fields.map(f => ({ handle: f.handle, name: f.name, n: c.fields.get(f.id) || 0 })) } } : { lists: all.map(l => shownOf(l, held.by.get(l.id) || { n: 0, fields: new Map() }, fields)).filter(l => l.n) }), ...(one && me && may(me, 'MayChangeEntities') ? { fills: { once: MOST.once, most: MOST.most, page: MOST.page, by: d ? d.name : undefined, cost: d && N(d.cost) ? N(d.cost) : undefined } } : {}), looking: look && (!look.done || Date.now() - look.done < 5 * 60000) ? { list: look.list, field: look.field, n: look.n, found: look.found, cost: look.cost || undefined, error: look.error, done: !!look.done || undefined, hashtag: look.hashtag } : undefined };
  }

  /** Who in this list lacks this fact, the best known first, without those something waits for, was said no to or was looked up in vain @param {{ ids: number[] }} list @param {number} field @param {number} most */
  async function lacks(list, field, most) {
    const k = await facts$.known(), rank = await facts.rank(q, 'u'), naming = (await facts$.naming()).has(field);
    return (await mench.entities(q, { if: `u.id IN (SELECT l.entity_out FROM mench.active_links l WHERE l.entity_in = ANY(:ids::bigint[]) AND l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL)
      AND NOT EXISTS (SELECT 1 FROM mench.active_links f WHERE f.entity_out = u.id AND f.entity_type = ${INCLUDE} AND f.intent_in IS NULL AND f.intent_out IS NULL AND (f.entity_in = :field OR f.value = :tag${naming ? '' : ' AND false'} OR (f.entity_in = ANY(:said::bigint[]) AND (split_part(f.value, ' ', 1) = :tag OR split_part(f.value, ' ', 2) = :tag))))`,
      given: { ids: list.ids, field, tag: '@' + field, said: [k.waits, k.no, k.none].filter(Boolean) } }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, left(split_part(coalesce(u.bio, ''), E'\\n', 1), 200) AS about, ${rank} AS known`, 'known NULLS LAST, u.id', most))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name, about: u.about }));
  }
  /* POST { do: 'look', list, field }: looked up behind whoever asks, some at a time, until a page of it waits for a yes, in the name of the model. Nothing is marked where its answer could not be read */
  async function look(site, me, body) {
    if (!may(me, 'MayChangeEntities')) throw new Refuse(Sx('SayOnlyWhoeverMayChangeAnyEntityHasFactsLookedU69kn', "Only whoever may change any {entity} has facts looked up for a whole list")); const was = looks.get(N(me.id)); if (was && !was.done) throw new Say(Sx('SayOneIsBeingLookedUpAlready', "One is being looked up already"));
    const low = h => String(h || '').replace(/^@/, '').toLowerCase(), l = (await lists()).find(x => low(x.handle) === low(body.list)), f = (await facts.fields(q)).find(x => low(x.handle) === low(body.field)); if (!l || !f) throw new Say(Sx('SayChooseAListAndAFact', "Choose a list and a fact"));
    const d = await ai.lookerOf(me, { chars: 6000, ask: true }); if (!d) throw new Say(Sx('SayNoneOfYourAIModelsLooksThingsUpOnTheWebConne87ln', "None of your {AI models} looks things up on the web. Connect one that does, such as Claude or Gemini")); const some = await lacks(l, f.id, MOST.once); if (!some.length) throw new Say(Sx('SayEverythingInThisListSaysItOrWaitsForAYesOrAN3s06', "Everything in this list says it, or waits for a yes or a no"));
    const at = { list: l.handle, field: f.handle, n: 0, found: 0, cost: 0, done: 0, error: '', hashtag: '' }; looks.set(N(me.id), at);
    const work = (async () => {
      const k = await facts$.known(), naming = (await facts$.naming()).has(f.id), [about] = await mench.entities(q, { id: f.id }, 'bio');
      for (let next = some; next.length; next = at.found < MOST.page && at.n < MOST.most ? await lacks(l, f.id, Math.min(MOST.once, MOST.most - at.n)) : []) {
        at.n += next.length; const told = skill.both('LookUpWhatIsMissing', { field: f.name, about: String((about || {}).bio || '').split('\n')[0], things: next.map((u, i) => (i + 1) + ' | ' + u.name + ' | ' + u.about).join('\n') });
        let answer = new Map(); const done = await ai.aside(site, me, { app: d.app.handle, model: d.h.model, may: () => true, system: told.system, text: told.text, web: { searches: Math.max(MOST.searches, next.length), reads: MOST.reads }, limits: [';@' + me.id], refs: [f.handle], title: Sx('SayOfIn5ibv', "{} of {} in {}", f.name, next.length, l.name),
          reshape: said => { answer = readAnswer(said); return answer.size ? [...answer].map(([i, x]) => (next[i - 1] ? '- ' + next[i - 1].name + ': ' + (x.value === OWN ? next[i - 1].name : x.value) + ' (' + x.source + ')' : '')).filter(Boolean).join('\n') : ''; } });
        at.hashtag = done.hashtag; at.cost += N(done.cost) || 0; if (!answer.size) break; const [who] = await mench.entities(q, { named: String(done.by.handle).toLowerCase() }, 'id'), by = N((who || me).id), hits = [...answer].map(([i, x]) => ({ u: next[i - 1], ...x })).filter(x => x.u && x.value !== OWN), of = naming ? await found(hits.map(x => ({ name: x.value })), { me }) : [];
        const list = hits.map((x, i) => { const one = naming && of[i].find(e => e.id !== x.u.id && !e.person); return { of: x.u.id, ...(one ? { under: one.id, value: '@' + f.id } : { under: f.id, value: x.value }), source: x.source }; }), vain = next.filter(u => !hits.some(x => x.u.id === u.id));
        const ids = await together(pool, async run => { if (k.none) await mench.writeAll(run, N(site.id), by, vain.map(u => ({ type: INCLUDE, entity_in: k.none, entity_out: u.id, value: '@' + f.id }))); return facts$.propose(run, N(site.id), by, list); }); at.found += ids.filter(Boolean).length;
      }
      log('a model of member ' + me.id + ' looked up ' + f.handle + ' of ' + at.n + ' in ' + l.handle + ' and proposed ' + at.found);
    })().catch(e => { at.error = e instanceof Say || e instanceof Refuse ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment"); if (!(e instanceof Say) && !(e instanceof Refuse)) log('looking up ' + f.handle + ' of ' + l.handle + ': ' + String(e && e.message).slice(0, 200)); }).finally(() => { at.done = Date.now(); moved(); });
    await Promise.race([work, new Promise(go => { setTimeout(go, 1500).unref(); })]); return { ok: true, interactions: 1, looking: { list: at.list, field: at.field, n: at.n } };
  }
  /** What was taken counts at once: the list it is of is counted anew the next time it is opened @param {number[]} [ids] */
  const anew = ids => { for (const id of ids || held.by.keys()) held.by.delete(id); };
  return { complete, look, lacks, counted, anew, lists };
};
Object.assign(module.exports, { readAnswer, whole });
