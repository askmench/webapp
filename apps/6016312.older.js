// App 6016312 on mench.com: Forms (@Forms). What people wrote into the forms of the earlier platform, put where an answer stands today. What Mench is, in full: https://mench.com/about
'use strict';
/* The earlier platform kept what somebody wrote at a step of a form as an intent of its own, leading to that step and open to everybody. An answer today is what the link says by which they went through the step (apps/44328.js), read by
   them and by whoever runs the form. So those of then lie open, and the sheet of their form does not show them. Whoever tied it to the step is its writer: of the earliest years, the intent itself stands in the name of whoever brought it over.

     moved      its words go onto its writer's own link to the step, where that says nothing yet, and the intent is archived. Of several answers of one person to one step the last one counts
     closed     where there is no such link, or it says something already, the intent is limited to whoever wrote it. So is one that leads to no step any more and is a phone number, an email address or what its writer answered elsewhere
     neither    one that somebody went through, picked, answered or is led to, or that asks something itself: that is a step of a form, and no answer. So is one that leads on to more than its writer went through, such as the first step of a form
                nobody began

   Asked by whoever may read private values and remove intents, who is shown first how many there are (`look`), and says that number to have it done (`settle`). It takes some minutes, and `look` says how far it is. */
const mench = require('../interactions'), together = require('../together'), { may } = require('../rights'), { FORM, written } = require('./6016312.answers');
const Sx = require('../say');
const { INTENT, INCLUDE, MENTION, NEXT, START, WENT, SKIP, CHOOSE, INCLUDES_ANY, SINGLE, MULTI, TEXT, DATE, NUMBER, URL: ADDRESS, FILE, FILE_AND_TEXT, SEEN_INTENT, LISTED_INTENT } = require('../ids');
const N = Number, UNTIL = '2026-12-01', PEOPLE_AT_ONCE = 25;                   // (nothing written since then is an answer of that kind)
const WRITTEN = [TEXT, DATE, NUMBER, ADDRESS, FILE_AND_TEXT], ASKS = [...WRITTEN, SINGLE, MULTI, FILE], WALKED = [START, WENT, SKIP, CHOOSE];
const FITS = { number: /^-?\d{1,15}([.,]\d{1,6})?$/, date: /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})?$/, url: /^https?:\/\/\S+$/i };
const REACHES = /^(?:\+?[\d\s().-]{7,20}|[^\s@]+@[^\s@]+\.[a-z]{2,})$/i;       // a phone number or an email address, and nothing else

/** the lines of an intent that are words, and not only the name of an entity or an intent, or a limit @param {any} body */
const wordsOf = body => String(body ?? '').split('\n').map(l => l.trim()).filter(l => l && !/^[^\w@#]{0,2}[@#]\d+$/.test(l)).join('\n');
/** the part of a step that asks several things which these words answer @param {string[]} asks @param {string} words */
const partFor = (asks, words) => Object.keys(FITS).find(k => asks.includes(k) && FITS[k].test(words)) || asks.find(k => k === 'text') || asks.find(k => FORM[k]) || 'text';

/* marksOf(ids): what each intent asks (apps/44328.js); limits: the types of link that limit an intent */
module.exports = ({ q, pool, marksOf, limits, Refuse, Say, until = UNTIL, log = () => {} }) => {
  let run = null;                                                              // what is on its way, or how the last one ended
  const asks = me => { if (!me || me.viaKey || !may(me, 'MayReadPrivateValues') || !may(me, 'MayRemoveIntents')) throw new Refuse(Sx('SayNotYoursToChange', "Not yours to change")); };

  /** What is to be done of each: moved: [{ …answer, words, to: [{ links: the writer's own to one step, part: which part of what it asks }] }], closed and gone: [answer], an answer being { id, version, hashtag, body, by } */
  async function plan() {
    const all = (await q(`WITH steps AS (SELECT DISTINCT m.intent_in AS id FROM mench.active_links m WHERE m.entity_type = ${MENTION} AND m.entity_in = ANY($1) AND m.intent_in IS NOT NULL AND m.intent_out IS NULL)
      SELECT DISTINCT ON (p.id, l.intent_out, l.entity_creator) p.id, p.version, p.hashtag, p.body, l.entity_creator AS by, l.intent_out AS step, o.entity_creator AS of, (SELECT count(DISTINCT x.intent_out)::int FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = l.entity_type) AS leads
        FROM mench.active_links l JOIN steps s ON s.id = l.intent_out JOIN mench.active_intents o ON o.id = s.id JOIN mench.active_intents p ON p.id = l.intent_in JOIN mench.interactions c ON c.id = p.id
      WHERE l.entity_type = ${NEXT} AND l.intent_in <> l.intent_out AND c.time < $2::timestamptz AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_out = p.id)
        AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND (x.entity_type = ANY($3) OR (x.entity_type = ${MENTION} AND x.entity_in = ANY($4)))) ORDER BY p.id, l.intent_out, l.entity_creator`, [WRITTEN, until, WALKED, ASKS])).map(r => ({ ...r, id: N(r.id), version: N(r.version), by: N(r.by), step: N(r.step) }));
    const key = r => r.by + ' ' + r.step, went = new Map(), parts = new Set(), each = f => [...new Set(all.map(f))];
    for (const l of all.length ? await mench.links(q, { entity_type: WENT, entity_in: each(r => r.by), intent_in: each(r => r.step) }, 'id, entity_in, entity_out, intent_in, intent_out, num, value', 'id') : []) went.set(l.entity_in + ' ' + l.intent_in, [...(went.get(l.entity_in + ' ' + l.intent_in) || []), l]);
    // an answer leads to what its writer went through and to nothing else, or to one step alone that somebody else wrote
    const through = new Map(); for (const r of all) if (went.has(key(r))) through.set(r.id, (through.get(r.id) || 0) + 1);
    const rows = all.filter(r => through.get(r.id) === r.leads || (r.leads === 1 && N(r.of) !== r.by)), people = [...new Set(rows.map(r => r.by))], steps = [...new Set(rows.map(r => r.step))];
    for (const l of rows.length ? await mench.links(q, { entity_type: LISTED_INTENT, entity_out: Object.values(FORM), entity_in: people, intent_in: steps }, 'entity_in, intent_in') : []) parts.add(l.entity_in + ' ' + l.intent_in);
    // what stands for a web address somebody gave, and what anybody else an answer names is called
    const named = [...new Set(rows.flatMap(r => [...String(r.body || '').matchAll(/(?:^|\n)\s*@(\d+)\s*(?=\n|$)/g)].map(m => N(m[1]))))], at = new Map(), called = new Map();
    for (const l of named.length ? await mench.links(q, { entity_type: INCLUDE, entity_out: named, alone: true, value: { match: '^https?://' } }, 'entity_out, value', 'id') : []) at.set(N(l.entity_out), l.value);
    for (const u of named.length ? await mench.entities(q, { id: named }, 'id, handle') : []) called.set(N(u.id), '@' + u.handle);
    const says = new Map((await q('SELECT x.i, mench.by_name(x.t) AS t FROM unnest($1::text[]) WITH ORDINALITY AS x(t, i)', [rows.map(r => wordsOf(r.body))])).map(r => [N(r.i) - 1, r.t]));
    const words = rows.map((r, i) => says.get(i) || [...String(r.body || '').matchAll(/(?:^|\n)\s*@(\d+)\s*(?=\n|$)/g)].map(m => at.get(N(m[1])) || called.get(N(m[1])) || '').find(Boolean) || '');
    const marks = steps.length ? await marksOf(steps.map(String)) : new Map(), last = new Map(); rows.forEach((r, i) => { const had = last.get(key(r)); if (words[i] && (had === undefined || rows[had].id < r.id)) last.set(key(r), i); });
    const out = { moved: [], closed: [], gone: [], people: people.length, steps: steps.length }, of = new Map(); rows.forEach((r, i) => of.set(r.id, [...(of.get(r.id) || []), i]));
    for (const at of of.values()) {                                            // (an answer that leads to several steps goes onto the link to each of them, or stays whole)
      const r = rows[at[0]], to = at.map(i => { const x = rows[i], own = went.get(key(x)) || [], free = own.filter(l => !String(l.value ?? '').trim() && !l.entity_out), kinds = (marks.get(String(x.step)) || {}).inputs || [];
        if (last.get(key(x)) !== i) return own.length ? { links: [] } : null;      // an earlier answer to the same step, or no words at all: the link says what counts
        return free.length && !parts.has(key(x)) ? { links: free.map(l => ({ ...l, id: N(l.id) })), part: kinds.length > 1 ? partFor(kinds, words[i]) : '' } : null; });
      if (to.some(x => !x)) out.closed.push(r); else if (to.some(x => x.links.length)) out.moved.push({ ...r, words: words[at[0]], to: to.filter(x => x.links.length) }); else out.gone.push(r);
    }
    // what leads to no step any more
    const told = new Map(); rows.forEach((r, i) => { if (words[i]) (told.get(r.by) || told.set(r.by, new Set()).get(r.by)).add(words[i].toLowerCase()); });
    const alone = await mench.intents(q, { with: { c: 'id' }, 'c.time': { under: until }, if: `length(p.body) < 200 AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.entity_in = p.entity_creator AND w.entity_type = ${WENT}) AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_out = p.id) AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type <> ALL(:x))`, given: { x: [SEEN_INTENT, LISTED_INTENT] } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS by');
    out.closed.push(...alone.filter(p => { const w = String(p.body || '').trim(); return REACHES.test(w) || (told.get(N(p.by)) || new Set()).has(w.toLowerCase()); }).map(p => ({ ...p, id: N(p.id), version: N(p.version), by: N(p.by), step: 0 })));
    out.alone = alone.length; [{ n: out.left }] = await mench.links(q, { with: { p: 'intent_in', p2: 'intent_out', c: 'p.id' }, entity_type: NEXT, intent_out: steps, 'c.time': { under: until }, 'p.id': { not: [...of.keys()] }, if: 'l.entity_creator <> p2.entity_creator' }, 'count(DISTINCT p.id)::int AS n');
    const shut = new Set((out.closed.length ? await mench.links(q, { intent_in: out.closed.map(r => r.id), entity_type: limits }, 'DISTINCT intent_in') : []).map(l => N(l.intent_in))); out.closed = out.closed.filter(r => !shut.has(r.id)); return out;
  }
  const sum = p => p.moved.length + p.closed.length + p.gone.length;

  /** How many there are, and how far it is @param {any} me */
  async function look(me) { asks(me); if (run && run.state === 'running') return { ok: true, run }; const p = await plan(); return { ok: true, intents: sum(p), moved: p.moved.length, earlier: p.gone.length, closed: p.closed.length, people: p.people, steps: p.steps, alone: p.alone, left: p.left, run }; }

  /** @param {{ id: number }} site @param {any} me @param {any} intents how many there are, as whoever asks was shown */
  async function settle(site, me, intents) {
    asks(me); if (run && run.state === 'running') return { ok: true, run };
    const p = await plan(); if (N(intents) !== sum(p)) throw new Say(Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now") + ': ' + sum(p));
    run = { state: 'running', of: sum(p), done: 0, interactions: 0, left: 0 }; work(site, me, p, run).then(() => { run.state = 'done'; }, e => { run.state = 'failed'; run.why = String(e.message || e).slice(0, 200); }).finally(() => log('[forms] older answers ' + run.state + ': ' + run.done + ' of ' + run.of + ', ' + run.interactions + ' interactions' + (run.left ? ', ' + run.left + ' left as they were' : '') + (run.why ? ': ' + run.why : '')));
    return { ok: true, run };
  }
  async function work(site, me, p, now) {
    const by = new Map(); for (const [how, list] of Object.entries({ moved: p.moved, gone: p.gone, closed: p.closed })) for (const r of list) by.set(r.by, [...(by.get(r.by) || []), { ...r, how }]);
    const all = [...by.values()];
    for (let i = 0; i < all.length; i += PEOPLE_AT_ONCE) await together(pool, async run$ => {
      const part = all.slice(i, i + PEOPLE_AT_ONCE).flat(), still = new Set((await mench.intents(run$, { id: part.map(r => r.id) }, 'version')).map(x => N(x.version))), own = r => (r.to || []).flatMap(t => t.links.map(l => ({ ...l, part: t.part }))), links = part.flatMap(own).map(l => l.id);
      const free = new Set((links.length ? await mench.links(run$, { id: links }, 'id') : []).map(l => N(l.id))), writes = [], gone = [];
      for (const r of part) {
        if (!still.has(r.version) || !own(r).every(l => free.has(l.id))) { now.left++; continue; }      // (changed since it was looked at)
        now.done++;
        if (r.how === 'closed') { writes.push({ type: INTENT, intent_in: r.id, replaces: r.version, value: '#' + r.hashtag + '\n' + String(r.body || '').replace(/\s+$/, '') + '\n;@' + r.by }, { type: INCLUDES_ANY, entity_in: r.by, intent_in: r.id }); continue; }
        for (const l of own(r)) { const to = { entity_in: l.entity_in, intent_in: l.intent_in, intent_out: l.intent_out };
          if (!l.part) writes.push({ type: WENT, ...to, num: l.num, value: r.words, replaces: l.id }); else for (const [list, value] of written({ [l.part]: r.words }).rest) writes.push({ type: LISTED_INTENT, ...to, entity_out: list, value }); }
        gone.push(r);
      }
      now.interactions += (await mench.writeAll(run$, site.id, me.id, writes)).length;
      if (gone.length) { const at = gone.map(r => r.id), ids = (await mench.links(run$, { if: '(intent_in = ANY(:at) OR intent_out = ANY(:at))', given: { at } }, 'id')).map(l => N(l.id)); now.interactions += await mench.takeBack(run$, site.id, me.id, [...ids, ...gone.map(r => r.version)]); }
    });
  }
  return { look, settle };
};
Object.assign(module.exports, { wordsOf, partFor });
