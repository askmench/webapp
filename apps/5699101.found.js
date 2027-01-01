// App 5699101 on mench.com: People (@People): Leads: whom an AI model found, until the one who asked it brings them in. What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that looks for leads hands whom it found over in a field of its answer (`leads`), and names none of them in its words: others may read the answer, and nobody found on a page agreed to stand there.

     who is asked for it    an agent of @LeadAgents that looks for leads (its link there says which kind; one that says none looks after the leads there are), and whichever AI model an intent asks that references @Leads. One person
                            its member tells it about it proposes to add in place of that, as any agent does (`add_lead`, apps/5699954.doing.js)
     in which words         the skill #HandOverTheLeadsYouFind
     what is kept           each of them is somebody from then on, with a private link for each thing known of them (apps/5699101.who.js), and stands on the list @LeadsFound (listed.js) at the answer: written by whoever asked, and there for
                            nobody else. The value of that link says who found them. Nobody is a lead by that
     what comes of it       whoever asked looks at them, on the tab or at the answer. The ones left ticked come in as those of any list do (bring, apps/5699101.leads.js): the same entity, which a lead is about from then on. How many came in is
                            counted by that. All the others go, with what was said of them

   A loop asks and hands over the same way, so what an agent finds each week waits here for its writer. Nobody is written to. */
const mench = require('../interactions'), together = require('../together'), who = require('./5699101.who');
const skill = require('../skills').reads({ HandOverTheLeadsYouFind: { needs: 'most', may: 'member', holds: ['"leads"'] } });
const Sx = require('../say');
const { MENTION, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^#/, '').trim(), HOW = 'HandOverTheLeadsYouFind';
const MOST = require('../numbers')({ rows: 'LeadsOfAnAnswer' }), LISTS = 30;      // how many answers wait on the page at the most

/* `agents`: the ones this tab shows, each with the kind it looks for; the rest is of the leads themselves (apps/5699101.leads.js) */
module.exports = ({ q, pool, pub, ids, load, bring, read, finder, phone = v => v, agents = async () => [], log = () => {} }) => {
  /** What an answer is told of it, or '' where it is not asked for any */
  async function told(me, { agent = null, intent = 0 }) {
    const t = await ids(); if (!t || !skill.has(HOW)) return '';
    const looks = agent ? (await agents()).some(a => a.id === N(agent.id) && a.looks) : (await mench.links(q, { intent_in: N(intent), entity_in: t.of('Leads'), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;
    return looks ? skill(HOW, { most: MOST.rows, member: me.handle }) : '';
  }
  /** Whom an answer handed over, kept for whoever asked. `by`: the agent, or the model where none answered; a row that names nobody is left out */
  async function keep(site, me, { answer, by, rows }) {
    const t = await ids(), some = []; if (!t) return 0;
    for (const values of rows) { const { f, none } = read(values); if (!none) some.push(f); if (some.length >= MOST.rows) break; }
    if (some.length) await together(pool, async run => { for (const f of some) await mench.write(run, site.id, me.id, LISTED, { entity_in: await who.make(run, site.id, me.id, t, f, who.ALL), entity_out: t.of('LeadsFound'), intent_in: N(answer), value: N(by) ? '@' + N(by) : undefined }); });
    log('[leads] an answer to member ' + me.id + ' found ' + some.length); return some.length;
  }

  // what answers found for this member: `answers`, or whatever still waits. `rows`: those who wait, `many`: how many came in, which is whom a lead is about by now
  async function lists(me, answers = null) {
    const t = me && !me.viaKey && !me.viaLoop ? await ids() : null; if (!t || (answers && !answers.length)) return []; const all = new Map();
    for (const r of await mench.links(q, { with: { p: 'intent_in', c: 'id' }, entity_type: LISTED, entity_out: t.of('LeadsFound'), entity_in: mench.SOME, entity_creator: N(me.id), ...(answers ? { intent_in: answers.map(N) } : {}) },
      `l.entity_in, l.intent_in, l.value, p.hashtag, c.time, EXISTS (SELECT 1 FROM mench.active_links w WHERE w.entity_in = l.entity_in AND w.entity_type = ${LISTED} AND w.entity_out = ${N(t.of('Leads'))}) AS came`, 'l.id')) {
      const x = all.get(N(r.intent_in)) || { answer: N(r.intent_in), h: r.hashtag, time: new Date(r.time).toISOString(), by: N(String(r.value || '').slice(1)) || 0, rows: [], many: 0 }; all.set(x.answer, x); if (r.came) x.many++; else x.rows.push({ who: N(r.entity_in) }); }
    return [...all.values()].reverse().filter(x => answers || x.rows.length).slice(0, answers ? undefined : LISTS);
  }
  // who they are, of one answer
  const known = async (t, x) => { const them = await who.read(q, t, x.rows.map(r => r.who), who.ALL); return { ...x, rows: x.rows.map(r => ({ ...r, ...them.get(r.who), at: undefined })) }; };
  // who found them, and which kind of lead they look for
  async function finders(all) {
    const t = await ids(), some = [...new Set(all.map(x => N(x.by)).filter(Boolean))], who = new Map((some.length ? await mench.entities(q, { id: some }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover }])), looks = new Map((await agents()).map(a => [a.id, a.looks]));
    return x => ({ by: who.get(N(x.by)), kind: (t && t.kinds.get(looks.get(N(x.by)))) || '' });
  }
  /** What waits for a member, for the head of the tab: [{ h: the answer, by, kind, n, time }] */
  async function waiting(me) { const all = await lists(me), of = all.length ? await finders(all) : null; return all.map(x => ({ h: x.h, ...of(x), n: x.rows.length, time: x.time })); }
  /** What stands at these answers for whoever reads them: Map(an intent's id → { n: how many wait, many: how many came in }) */
  async function shown(me, answers) { return new Map((await lists(me, answers)).map(x => [x.answer, { n: x.rows.length, many: x.many || undefined }])); }
  const gone = () => new pub.Say(Sx('SayThoseLeadsDoNotWaitHereAnyMore', "Those {leads} do not wait here any more"));
  const one = async (me, h) => { const t = await ids(), x = t && (await lists(me)).find(x => low(x.h) === low(h)); return x ? known(t, x) : null; };
  /** GET /api/people/leads?found=: the rows of one answer, each with the lead that is there already */
  async function rows(me, h) {
    const t = await ids(), x = t && await one(me, h); if (!x) return { ok: false, error: gone().message };
    const there = finder(await load(me, t, true)); return { ok: true, h: x.h, ...(await finders([x]))(x), time: x.time, rows: x.rows.map(({ who: i, ...f }) => { const is = there.find({ ...f, title: f.name || f.place || '' }); return { i, ...f, phone: f.phone && phone(f.phone), there: is ? is.title : undefined }; }) };
  }
  /** Those left ticked come in, and nobody waits any more: { do: 'take', answer, rows: [the entity of each], space, kind } */
  async function take(site, me, t, body) {
    const x = await one(me, body.answer); if (!x) throw gone(); const ticked = new Set((Array.isArray(body.rows) ? body.rows : []).map(N)), some = x.rows.map((r, i) => ({ n: i + 1, values: r, who: r.who })).filter(r => ticked.has(r.who)); if (!some.length) throw new pub.Say(Sx('SayTickWhomYouWouldLikeToBringIn', "Tick whom you would like to bring in"));
    const { by } = (await finders([x]))(x), got = await bring(site, me, t, { space: body.space, kind: body.kind, rows: some, from: by ? Sx('SayFoundBy4yvy', "Found by {}", by.name) : Sx('SayFoundByAnAIModel6p7w', "Found by {an AI model}") });
    await rest(site, me, t, x.answer); log('[leads] member ' + me.id + ' brought in ' + got.made.length + ' of ' + x.rows.length + ' that were found'); return { ok: true, made: got.made, had: got.had, left: got.left, notes: got.notes };
  }
  async function leave(site, me, t, body) { const x = await one(me, body.answer); if (!x) throw gone(); await rest(site, me, t, x.answer); return { ok: true, left: x.rows.length }; }
  // whoever did not come in goes
  const rest = async (site, me, t, answer) => { const [x] = await lists(me, [answer]); if (x) await together(pool, run => who.drop(run, site.id, me.id, t, x.rows.map(r => r.who))); };
  return { told, keep, waiting, shown, rows, take, leave };
};
