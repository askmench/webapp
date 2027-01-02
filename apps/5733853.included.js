// App 5733853 on mench.com: Billing (@GenieBilling). The AI that is in what Genie costs. What Mench is, in full: https://mench.com/about
'use strict';
/* A company Genie works for needs no AI model of its own. Genie answers its guests, and Genie and the agents everybody may ask answer its people and do what they were started for, with an AI model whoever runs Mench gives for all of them.

     the AI model     the entity @AIInGeniesPrice stands under the connection to it, by the connection's own maker, as a project does that somebody shares an AI model with (3900164.aimodels.js, sharedFor). Of whoever may not speak for Mench it counts for
                      nothing. Several can be given: the rules choose among them
     for whom         somebody who has no AI model of their own, in the nearest project of theirs that has a home Genie is on for. What they connect themselves answers them instead
     for what         what stands by itself under @AIInGeniesPrice, a feature such as @GenieGuestReplies, and the agents everybody may ask, a loop of theirs and a task given to one included. No AI model they name themselves, and no agent a member made
     the most         of each company, in any 30 days, in US dollars: what the link from @AIInGeniesPrice to it says, by whoever gives the AI model; else what @AIBudgetMonthly says of @AIInGeniesPrice by them; else @DollarsOfAIForACompany. Then it waits, and a model of their own answers
     what it cost     is read from the answers: each says which company it is billed to, and whose key paid (3895805.tally.js). Nothing else is kept
     who reads it     nobody it was not for. With a shared AI model whoever pays can read what was asked; here they are told what it cost, and the answer names them with a plain reference, which opens nothing */
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), together = require('../together'), { made } = require('../memory');
const { INCLUDE } = require('../ids'), MOST = require('../numbers')({ company: 'DollarsOfAIForACompany' });
const Sx = require('../say');
const N = Number, FIELD = 'AIInGeniesPrice', BUDGET = 'AIBudgetMonthly', ON = 'GenieActivated', FOR = 'PMSCompanyOf', low = h => String(h || '').replace(/^@/, '').toLowerCase(), NONE = new Map();
const dollars = v => { const n = Number(String(v ?? '').replace(/[$,\s]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : 0; };
const alone = a => `${a}.entity_type = ${INCLUDE} AND ${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

/* q, pool        the database
   sharedFor      the connections somebody shared with one of these, each opened (3900164.aimodels.js);  given: which there are, without opening one
   makers         who may speak for Mench, and so give one: [ids]
   paid           what the answers that name this company cost, where that member's key paid, in the last 30 days: paid(company, member) (3895805.costs.js, paidAs)
   mine           the AI models a member connected: [{ app: { id, handle, name, cover }, conn }]
   Say, Refuse    what is said where something cannot be done */
module.exports = ({ q, pool, sharedFor, given, makers = async () => [], paid = async () => 0, mine = async () => [], Say = Error, Refuse = Error, log = () => {} }) => {
  const ids = async () => { const at = await born.idsOf(q, [FIELD, BUDGET, ON, FOR]), of = h => N(at[h.toLowerCase()]) || 0; return { field: of(FIELD), budget: of(BUDGET), on: of(ON), brings: of(FOR) }; }, givers = async () => [...new Set((await makers()).map(N))].filter(Boolean);
  // which connections are given, and by whom: [{ app, conn, owner }]
  const gives = async at => (at.field ? made('the AI model that is in what Genie costs', async () => (await given([{ id: at.field, by: await givers() }])).get(at.field) || [], { of: list => [at.field, ...list.flatMap(x => [x.conn, x.owner.id])] }) : []);
  /** The companies Genie works for, among these or all of them: those a connection brings homes in for (@PMSCompanyOf, as they are billed), one of which Genie is on for: Set of ids @param {any} at @param {number[] | null} [among] */
  const worksFor = async (at, among = null) => (!at.on || !at.brings || (among && !among.length) ? new Set() : new Set((await mench.links(q, { entity_type: INCLUDE, entity_in: at.brings, entity_out: mench.SOME, num: among || mench.SOME, alone: true,
    if: `l.entity_out IN (SELECT h.entity_in FROM mench.active_links g JOIN mench.active_links h ON h.entity_out = g.entity_out AND h.entity_in IS NOT NULL AND ${alone('h')} WHERE g.entity_in = :on AND g.entity_out IS NOT NULL AND ${alone('g')})`, given: { on: at.on } }, 'DISTINCT l.num AS id')).map(r => N(r.id))));
  /** For which company somebody is answered: the project that is asked for, or else the nearest of theirs, where Genie works for it, or themselves, where they brought the homes in for nobody else; or null @param {any} me @param {any} [at] @param {number} [space] */
  async function companyOf(me, at, space = 0) { const near = [...(await spaces.told(me)).map(t => ({ id: N(t.id), handle: t.handle, name: t.name })), { id: N(me.id), handle: me.handle, name: me.name || me.handle }], on = await worksFor(at || await ids(), near.map(t => t.id)); return near.find(t => on.has(t.id) && (!space || t.id === N(space))) || null; }

  /** What answers a member who has no AI model of their own: Map(the AI app → the connection), as sharedFor hands one over, for their company @param {any} me @param {number} [space] the company, where it is known @returns {Promise<Map<number, any>>} */
  async function of(me, space = 0) {
    if (!me || !me.id || me.viaKey) return NONE; const at = await ids(), all = (await gives(at)).filter(x => x.owner.id !== N(me.id)); if (!all.length) return NONE;
    const company = await companyOf(me, at, space); if (!company) return NONE; const got = await sharedFor(me, [{ id: at.field, handle: FIELD, name: '', by: await givers() }]);
    return new Map([...got].filter(([, h]) => h.shared.owner.id !== N(me.id)).map(([app, h]) => [app, { ...h, shared: { owner: h.shared.owner, space: { ...company, by: [h.shared.owner.id] }, included: true } }]));
  }
  /** Whether anybody gives one that could answer them, now or once Genie is on for a home of theirs: then there is none they have to connect @param {any} me */
  const given$ = async me => !!me && !!me.id && !me.viaKey && (await gives(await ids())).some(x => x.owner.id !== N(me.id));
  /** Whether one answers somebody only from the day Genie is on for a home of theirs, and nobody until then: for what is said to whoever begins @param {any} me */
  const soon = async me => await given$(me) && !(await mine(me)).length && !(await companyOf(me));
  /** Whether something the site does by itself is among what is included: it stands under @AIInGeniesPrice @param {string} feature the handle it was born with */
  const does = async feature => { const at = await ids(), id = N((await born.idsOf(q, [feature]))[feature.toLowerCase()]) || 0; return !!at.field && !!id && (await mench.links(q, { entity_type: INCLUDE, entity_in: at.field, entity_out: id, alone: true }, '1', '', 1)).length > 0; };
  /** The most one company may cost whoever gives it, in any 30 days: { most, own: said of that company alone } @param {number} company @param {number} owner */
  async function most(company, owner, at) {
    const a = at || await ids(), said = async (by, of) => (by && of ? dollars(((await mench.links(q, { entity_type: INCLUDE, entity_in: by, entity_out: of, alone: true, entity_creator: N(owner) }, 'l.value', 'l.id DESC', 1))[0] || {}).value) : 0), [own, all] = await Promise.all([said(a.field, company), said(a.budget, a.field)]); return { most: own || all || MOST.company, own };
  }
  /** Why it answers that company no more just now, or '' @param {any} h a connection as `of` hands it over */
  async function stop(h) {
    const { space, owner } = h.shared, { most: cap } = await most(space.id, owner.id), spent = await paid(space.id, owner.id);
    return spent < cap ? '' : Sx('SayHasUsedUpTheAIThatIsInWhatGenieCostsUSIn30Da1311', "{} has used up the AI that is in what {Genie} costs, US${} in 30 days. Connect {an AI model} of your own in {Apps} and it goes on at once.", space.name, cap);
  }

  /* ---------- for whoever gives it ---------- */
  const may = async me => !!me && !me.viaKey && !me.viaLoop && (await givers()).includes(N(me.id));
  /** What they see in Billing: { models: [{ handle, name, cover, on }], most, companies: [{ handle, name, spent, most, own }] }, or undefined for anybody else @param {any} me */
  async function page(me) {
    if (!(await may(me))) return undefined; const at = await ids(); if (!at.field) return undefined; const on = new Set((await gives(at)).filter(x => x.owner.id === N(me.id)).map(x => x.conn)), list = [...await worksFor(at)], rows = list.length ? await mench.entities(q, { id: list }, `id, handle, coalesce(nullif(name, ''), handle) AS name`, 'id') : [];
    const companies = []; for (const r of rows) { const m = await most(N(r.id), me.id, at); companies.push({ handle: r.handle, name: r.name, spent: Math.round(await paid(N(r.id), N(me.id)) * 100) / 100, most: m.most, own: m.own || undefined }); }
    return { models: (await mine(me)).map(x => ({ handle: x.app.handle, name: x.app.name, cover: x.app.cover || '', on: on.has(N(x.conn)) })), most: (await most(0, me.id, at)).most, companies: companies.sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name)) };
  }
  /** { do: 'give', model: an AI model they connected, on } | { do: 'most', value: US dollars in 30 days, '' for what Mench holds, company: of this one alone } @param {any} site @param {any} me @param {any} body */
  async function act(site, me, body) {
    if (!(await may(me))) throw new Refuse(Sx('SayOnlyWhoeverRunsThisMenchGivesThat931o', "Only whoever runs this {Mench} gives that")); const at = await ids(); if (!at.field || !at.budget) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const set = (ends, value) => together(pool, async run => {      // one link of theirs between these two says it, or none
      const had = (await mench.links(run, { entity_type: INCLUDE, ...ends, alone: true, entity_creator: N(me.id) }, 'l.id, l.value', 'l.id')).map(r => ({ id: N(r.id), value: String(r.value ?? '') })), keep = value === null ? null : had.find(r => r.value === value); await mench.takeBack(run, site.id, me.id, had.filter(r => r !== keep).map(r => r.id));
      if (value !== null && !keep) await mench.write(run, site.id, me.id, INCLUDE, { ...ends, value: value || null }); return had.length + (value === null ? 0 : 1); });
    if (body.do === 'give') {
      const x = (await mine(me)).find(m => low(m.app.handle) === low(body.model)); if (!x) throw new Say(Sx('SayConnectThatAIModelFirst5o7h', "Connect that {AI model} first")); await set({ entity_in: N(x.conn), entity_out: at.field }, body.on ? '' : null); log('member ' + me.id + (body.on ? ' gives' : ' no longer gives') + ' every company Genie works for their connection to @' + x.app.handle); return { ok: true };
    }
    if (body.do === 'most') {
      const typed = String(body.value ?? '').trim(), v = dollars(typed); let to = null; if (typed && !v) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
      if (body.company) { const [u] = await mench.entities(q, { named: low(body.company) }, 'id'); if (!u || !(await worksFor(at, [N(u.id)])).size) throw new Say(Sx('SayGenieWorksForNoSuchSpace', "{Genie} works for no such {space}")); to = N(u.id); }
      await set(to ? { entity_in: at.field, entity_out: to } : { entity_in: at.budget, entity_out: at.field }, v ? String(v) : null); return { ok: true, most: (await most(to || 0, me.id, at)).most };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }
  return { of, given: given$, soon, does, stop, most, companyOf, companies: async () => [...await worksFor(await ids())], page, act };      // (companies: every one Genie works for)
};
Object.assign(module.exports, { FIELD });
