// App 5699101 on mench.com: People (@People): Leads: whom an AI model found, until the one who asked it brings them in. What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that looks for leads hands whom it found over in a field of its answer (`leads`), and names none of them in its words: others may read the answer, and nobody found on a page agreed to stand there.

     who is asked for it    an agent of @LeadAgents that looks for leads (its link there says which kind; one that says none looks after the leads there are), and whichever AI model an intent asks that references @Leads. One person
                            its member tells it about it proposes to add in place of that, as any agent does (`add_lead`, apps/5699954.doing.js)
     in which words         the skill #HandOverTheLeadsYouFind
     what is kept           one private value at the answer, on the list @LeadsFound (listed.js), for whoever asked and nobody else: who found them, and a row for each. Nobody is a lead by that
     what comes of it       whoever asked looks at the rows, on the tab or at the answer. The ones left ticked come in as those of any list do (bring, apps/5699101.leads.js), and one link takes the place of the rows that says how many. Or
                            none of them does, and nothing stands there any more

   A loop asks and hands over the same way, so what an agent finds each week waits here for its writer. Nobody is written to. */
const mench = require('../interactions');
const skill = require('../skills').reads({ HandOverTheLeadsYouFind: { needs: 'most', may: 'member', holds: ['"leads"'] } });
const Sx = require('../say');
const { MENTION, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^#/, '').trim(), HOW = 'HandOverTheLeadsYouFind';
const MOST = require('../numbers')({ rows: 'LeadsOfAnAnswer' }), LISTS = 30;      // how many answers wait on the page at the most

/* `agents`: the ones this tab shows, each with the kind it looks for; the rest is of the leads themselves (apps/5699101.leads.js) */
module.exports = ({ q, pub, born, ids, load, bring, read, finder, phone = v => v, agents = async () => [], log = () => {} }) => {
  const at = async () => { const t = await born.idsOf(q, ['LeadsFound', 'Leads']); return { list: N(t.leadsfound) || 0, leads: N(t.leads) || 0 }; };
  const held = v => { try { const x = JSON.parse(v || ''); return x && Array.isArray(x.rows) ? x : null; } catch (e) { return null; } };

  /** What an answer is told of it, or '' where it is not asked for any */
  async function told(me, { agent = null, intent = 0 }) {
    const { list, leads } = await at(); if (!list || !leads || !skill.has(HOW)) return '';
    const looks = agent ? (await agents()).some(a => a.id === N(agent.id) && a.looks) : (await mench.links(q, { intent_in: N(intent), entity_in: leads, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;
    return looks ? skill(HOW, { most: MOST.rows, member: me.handle }) : '';
  }
  /** The rows an answer handed over, kept for whoever asked. `by`: the agent, or the model where none answered; a row that names nobody is left out */
  async function keep(site, me, { answer, by, rows }) {
    const { list } = await at(), some = []; if (!list) return 0;
    for (const values of rows) { const { f, none } = read(values); if (!none) some.push(f); if (some.length >= MOST.rows) break; }
    if (some.length) await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: list, intent_in: N(answer), value: JSON.stringify({ by: N(by) || 0, rows: some }) });
    log('[leads] an answer to member ' + me.id + ' found ' + some.length); return some.length;
  }

  // what answers found for this member: `answers`, or whatever still waits. `many`: how many came in, where that was settled
  async function lists(me, answers = null) {
    const { list } = await at(); if (!list || !me || me.viaKey || me.viaLoop || (answers && !answers.length)) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in', c: 'id' }, entity_type: LISTED, entity_out: list, entity_in: N(me.id), entity_creator: N(me.id), ...(answers ? { intent_in: answers.map(N) } : { value: mench.SOME }) }, 'l.id, l.intent_in, l.num, l.value, p.hashtag, c.time', 'l.id DESC', answers ? undefined : LISTS);
    return rows.map(r => ({ id: N(r.id), list, answer: N(r.intent_in), h: r.hashtag, time: new Date(r.time).toISOString(), many: r.num === null ? 0 : N(r.num), ...(held(r.value) || { by: 0, rows: [] }) }));
  }
  // who found them, and which kind of lead they look for
  async function finders(all) {
    const t = await ids(), some = [...new Set(all.map(x => N(x.by)).filter(Boolean))], who = new Map((some.length ? await mench.entities(q, { id: some }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover }])), looks = new Map((await agents()).map(a => [a.id, a.looks]));
    return x => ({ by: who.get(N(x.by)), kind: (t && t.kinds.get(looks.get(N(x.by)))) || '' });
  }
  /** What waits for a member, for the head of the tab: [{ h: the answer, by, kind, n, time }] */
  async function waiting(me) { const all = (await lists(me)).filter(x => x.rows.length), of = all.length ? await finders(all) : null; return all.map(x => ({ h: x.h, ...of(x), n: x.rows.length, time: x.time })); }
  /** What stands at these answers for whoever reads them: Map(an intent's id → { n: how many wait, many: how many came in }) */
  async function shown(me, answers) { return new Map((await lists(me, answers)).reverse().map(x => [x.answer, { n: x.rows.length, many: x.many || undefined }])); }
  const gone = () => new pub.Say(Sx('SayThoseLeadsDoNotWaitHereAnyMore', "Those {leads} do not wait here any more"));
  const one = async (me, h) => (await lists(me)).find(x => low(x.h) === low(h) && x.rows.length) || null;
  /** GET /api/people/leads?found=: the rows of one answer, each with the lead that is there already */
  async function rows(me, h) {
    const t = await ids(), x = t && await one(me, h); if (!x) return { ok: false, error: gone().message };
    const there = finder(await load(me, t, true)); return { ok: true, h: x.h, ...(await finders([x]))(x), time: x.time, rows: x.rows.map((f, i) => { const is = there.find({ ...f, title: f.name || f.place || '' }); return { i, ...f, phone: f.phone && phone(f.phone), there: is ? is.title : undefined }; }) };
  }
  /** Those left ticked come in, and nothing waits any more: { do: 'take', answer, rows: [which], space, kind } */
  async function take(site, me, t, body) {
    const x = await one(me, body.answer); if (!x) throw gone(); const some = [...new Set((Array.isArray(body.rows) ? body.rows : []).map(N))].filter(i => x.rows[i]).map(i => ({ n: i + 1, values: x.rows[i] })); if (!some.length) throw new pub.Say(Sx('SayTickWhomYouWouldLikeToBringIn', "Tick whom you would like to bring in"));
    const { by } = (await finders([x]))(x), got = await bring(site, me, t, { space: body.space, kind: body.kind, rows: some, from: by ? Sx('SayFoundBy4yvy', "Found by {}", by.name) : Sx('SayFoundByAnAIModel6p7w', "Found by {an AI model}") });
    await settle(site, me, x, got.made.length); log('[leads] member ' + me.id + ' brought in ' + got.made.length + ' of ' + x.rows.length + ' that were found'); return { ok: true, made: got.made, had: got.had, left: got.left, notes: got.notes };
  }
  async function leave(site, me, body) { const x = await one(me, body.answer); if (!x) throw gone(); await settle(site, me, x, 0); return { ok: true, left: x.rows.length }; }
  const settle = (site, me, x, many) => many ? mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: x.list, intent_in: x.answer, num: many, replaces: x.id }) : mench.takeBack(q, site.id, me.id, x.id);
  return { told, keep, waiting, shown, rows, take, leave };
};
