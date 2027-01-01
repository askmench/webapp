// The forms of the apps, each a tree of intents on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* What an app asks somebody to fill in is a tree of intents, and nowhere else is it said what is asked. The first intent references @Start, which makes it a form, and what it is a form of: @Expenses. Each intent under it
   asks what it references (@NumberAnswer), says what the answer is added to (+@Reimbursement), and leads to the next (apps/7938657.js says all that a step can say). So a question is said anew, left out or put elsewhere by whoever
   may change that intent; and the first one says whose form it is, ;@SuperhostCanada, as any intent says who reads it. Two trees can be forms of one app: one for each country, with the same steps under both.

   An app that is said on Mench (apps/7938657.js) names its form behind @AppForm. One with code of its own says in apps/<its id>.forms.js what its page sends with it, by what the first intent references, each by the handle that
   was born with:

     Expenses: { to: 'expenses',                 where it is sent (/api/expenses)
       with: { do: 'log' },                      what is always sent with it
       app: 'Expenses',                          the app it is on the page of. Left out: the one its first intent references
       kept: 'space',                            the part that says which space the form is kept to, where that decides something: a form of Superhost Canada takes no expense of a home that is paid for in the USA
       then: 'exWalked',                         what the page does with the answer, where that is more than saying it was sent: a function of the app's part (late, page/bring.js), given what was sent and what came back
       moments: true,                            a day and a time of it is sent as the moment it is by the clock of whoever fills it in. Left out: as it was typed
       zero: true,                               where something is counted, 0 is an answer and not what is left out
       made: 'ctxWalked',                        what makes of these parts what is sent: a function of the app's part, given them and giving it. Left out: they are sent as they are
       fields: { amount: 'PayrollExpense',       what each part of it is: the answer that is added to that entity, or picked from the ones under it. Several steps can ask for one part, each on a way of its own
                 name: '#TheNameOfYourSite',     or the step that was born with that hashtag,
                 words: 'text',                  or the first one of that kind that says neither,
                 way: ['PayrollAdds'],           or which entry of that menu the answer that was chosen stands for (+@ on each answer)
                 'guest.email': 'PMSEmail' } }   (a part of a part: { guest: { email } })

   What is picked from a list that is the member's own, such as their projects, the server gives it (`from`, by the form and by the handle the list was born with): rows { h, t, about, in }. `in`: this one is offered
   only once one of those was picked at a step before, such as the people of the project that pays. A form whose `can` says no is not offered to that member.

   Such an intent counts where an administrator or the site was the last to write it, as one behind @AppForm does; of an app with code, every such intent is a form of it.

   It is filled in at two places and sent to one: on the page of its app, all of it at once, and walked on Mench, one intent at a time (apps/44328.page.js). There nothing is written while somebody goes through it: at its
   end everything is shown once more, and sent. The page of the app asks in the words of the first of its trees that its reader may read (says), and in the site's own where there is none. */
const fs = require('fs'), path = require('path'), mench = require('../interactions'), { made } = require('../memory'), ID = require('../ids'), { births } = require('./7748583');
const entities = require('../entities');
const N = Number, WAITS = 4000, KINDS = ['text', 'number', 'date', 'url', 'file'];
const CODED = Object.assign({}, ...fs.readdirSync(__dirname).filter(f => /^\d+\.forms\.js$/.test(f)).map(f => require('./' + f)));
const spot = at => (Array.isArray(at) ? Object.values(births(at[0])) : KINDS.includes(at) ? [] : [at]);      // the entities and the intents a part of it is told by

/** The step each part of what is sent is answered at, and for a choice what each of its answers stands for: { fields: { a step's hashtag: the part }, values: { a step's hashtag: { an answer's hashtag: its key } } }
    @param {any[]} steps as apps/7938657.js shapes them @param {Record<string, any>} fields @param {(born: string) => number} id */
function bound(steps, fields, id) {
  const out = { fields: {}, values: {} }, free = s => !out.fields[s.hashtag];
  for (const [part, at] of Object.entries(fields)) {
    if (Array.isArray(at)) {
      const keys = new Map(Object.entries(births(at[0])).map(([k, h]) => [id(h), k])), of = o => (o.adds || []).map(a => keys.get(a)).find(k => k !== undefined), s = steps.find(x => x.options && x.options.some(o => of(o) !== undefined));
      if (s) { out.fields[s.hashtag] = part; out.values[s.hashtag] = Object.fromEntries(s.options.map(o => [o.hashtag, of(o)]).filter(([, k]) => k !== undefined)); } continue;
    }
    if (at[0] === '#') { const s = steps.find(x => free(x) && Number(x.id) === id(at)); if (s) out.fields[s.hashtag] = part; continue; }
    const n = KINDS.includes(at) ? 0 : id(at), added = n ? steps.filter(x => free(x) && (x.adds || []).includes(n)) : [];
    for (const s of n ? (added.length ? added : steps.filter(x => free(x) && x.list === n)) : steps.filter(x => free(x) && x.kind === at && !x.adds && !x.list).slice(0, 1)) out.fields[s.hashtag] = part;
  }
  return out;
}

/** @param {any} at what the server hands over: `said`: apps/7938657.js; `from`: what the lists that are a member's own hold, by what it is a form of and the handle the list was born with ({ Calendar: { PMSCalendars: async me => [{ h, t }] } }); `can`: whether
    a member has anything to fill it in for, by what it is a form of; `wordOf` and `placeOf`: what an app is called today, and where its page is */
module.exports = ({ q, born, said, byWhom, from = {}, can = {}, wordOf, placeOf }) => {
  const all$ = [...new Set([...Object.entries(CODED).flatMap(([h, x]) => [h, ...Object.values(x.fields).flatMap(spot)]), ...Object.values(from).flatMap(x => Object.keys(x))])], names = all$.filter(h => h[0] !== '#'), tags = all$.filter(h => h[0] === '#');
  const idOf = async () => { const ids = await born.idsOf(q, names), at = await born.intentsOf(q, tags); return h => (h[0] === '#' ? N(at.get(h.slice(1).toLowerCase())) : N(ids[String(h).toLowerCase()])) || -1; };
  /** Every tree that is a form of an app, by the number of its first intent: { key: what it is a form of, app, coded, kept: the spaces its first intent is kept to } */
  const look = () => made('the trees that are forms of the apps', async () => {
    const id = await idOf(), of = new Map(Object.keys(CODED).map(h => [id(h), h])), hands = new Set((await byWhom()).map(N)), all = new Map();
    for (const [key, d] of await said.look()) if (d.form) all.set(d.form, { key, app: key });
    const rows = await mench.links(q, { entity_type: ID.MENTION, entity_in: [...of.keys()].filter(x => x > 0), intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_type = ${ID.MENTION} AND s.entity_in = ${ID.START})` }, 'l.intent_in, l.entity_in', 'l.id');
    const tops = new Map((rows.length ? await mench.intents(q, { with: { c: 'version' }, id: [...new Set(rows.map(r => N(r.intent_in)))], body: mench.SOME }, 'p.id, p.entity_creator AS creator, c.entity_creator AS hand') : []).map(p => [N(p.id), p]));
    for (const r of rows) { const p = tops.get(N(r.intent_in)), key = of.get(N(r.entity_in)); if (p && !all.has(N(p.id)) && hands.has(N(p.creator)) && hands.has(N(p.hand))) all.set(N(p.id), { key, app: CODED[key].app || key, coded: CODED[key] }); }
    for (const l of all.size ? await mench.links(q, { with: { u: 'entity_in' }, entity_type: ID.INCLUDES_ANY, intent_in: [...all.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, "l.intent_in, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS t", 'l.id') : []) { const x = all.get(N(l.intent_in)); x.kept = [...(x.kept || []), { h: l.h, t: l.t }]; }
    return all;
  }, { of: [] });
  const whose = async (root, x) => (x.coded ? { form: root, app: { id: 0 }, goes: [], limits: null, from: await lists(x.key) } : { ...await said.of(x.key), form: root });
  const lists = async key => { const id = await idOf(); return new Map(Object.entries(from[key] || {}).map(([h, f]) => [id(h), f])); }, open = (x, me) => !x.coded || !can[x.key] || Promise.race([can[x.key](me).catch(() => false), new Promise(ok => setTimeout(ok, WAITS, false).unref())]);      // (what is still being read is not waited for)
  const where = x => ({ name: wordOf(x.app), href: placeOf(x.app) });

  /** What a walk of this tree needs to know where the tree is a form of an app, or null: what each step is to be drawn as and picked from, and how what was filled in is sent @param {any} me @param {any} root the number of its first intent */
  async function walk(me, root) {
    const x = (await look()).get(N(root)); if (!x) return null;
    const { f, shown } = await said.asks(me, await whose(N(root), x)), id = await idOf(), { form: steps, ...rest } = shown; if (!f || !steps) return null;
    return { ...rest, ...where(x), to: x.coded ? x.coded.to : 'app/' + x.key, with: x.coded && { ...x.coded.with, ...(x.coded.kept && x.kept && x.kept.length === 1 ? { [x.coded.kept]: x.kept[0].h } : {}) }, then: x.coded && x.coded.then, moments: (x.coded && x.coded.moments) || undefined, made: (x.coded && x.coded.made) || undefined, zero: (x.coded && x.coded.zero) || undefined, ...(x.coded ? { ...bound(f.steps, x.coded.fields, id), spaces: [], open: false } : {}),
      steps: Object.fromEntries(f.steps.map(s => [s.hashtag, { kind: s.kind, cover: s.cover, about: s.kind === 'number' ? s.text || undefined : undefined, into: s.into, time: s.time, day: s.day, out: s.day ? s.options.filter(o => o.out).map(o => o.hashtag) : undefined, says: s.options && s.options.some(o => o.text) ? Object.fromEntries(s.options.map(o => [o.hashtag, o.text])) : undefined }])) };
  }
  /** The questions of each tree of a form that this member may read, for the page of its app: [{ form: its hashtag, kept, amount: { t, about, need }, … }], each by the part of what is sent it is answered for. Nothing where there
      is none @param {any} me @param {string} key */
  async function says(me, key) {
    const out = []; for (const [root, x] of await look()) if (x.key === key && x.coded) {
      const f = await said.form(await whose(root, x)); if (!(await said.fills(f, me))) continue;
      const { fields } = bound(f.steps, x.coded.fields, await idOf()); out.push({ form: f.steps[0].hashtag, title: f.steps[0].title, kept: (x.kept || []).map(k => k.h), ...Object.fromEntries(f.steps.filter(s => fields[s.hashtag]).map(s => [fields[s.hashtag], { t: s.title, about: s.text || undefined, need: s.need }])) });
    }
    return out.length ? out : undefined;
  }
  /** A form as somebody with no account fills it in, on a page of its app (apps/5699101.pages.js), of the first of its trees that everybody may read: { title, steps: [{ h: its hashtag, t, about, kind, need, part: what of it is sent it answers, '' for one
      the code knows nothing of, time, options: what is chosen among, by name }] }. undefined where there is none @param {string} key */
  async function anybody(key) {
    for (const [root, x] of await look()) if (x.key === key && x.coded) {
      const f = await said.form(await whose(root, x)); if (!(await said.fills(f, null, true))) continue; const { fields } = bound(f.steps, x.coded.fields, await idOf()), steps = [];
      for (const s of f.steps) if (!['intro', 'words', 'file', 'counts'].includes(s.kind)) steps.push({ h: s.hashtag, t: s.title, about: s.text || undefined, kind: s.kind, need: s.need, part: fields[s.hashtag] || '', time: s.time, options: s.options ? s.options.map(o => o.title) : s.list ? (await entities.under(q, s.list)).map(u => u.name) : undefined });
      return { title: f.steps[0].title, steps };
    }
  }
  /** GET /api/forms: every form this member may fill in, with the page of its app @param {any} me */
  async function all(me) {
    if (!me) return { signin: true }; const out = [];
    await Promise.all([...await look()].map(async ([root, x]) => { const f = await said.form(await whose(root, x)); if (!(await said.fills(f, me)) || !(await open(x, me))) return; const s = f.steps[0]; out.push({ hashtag: s.hashtag, title: s.title, app: { key: x.app, ...where(x) }, kept: x.kept && x.kept.map(k => k.t), steps: f.steps.length - 1, asks: f.steps.filter(y => y.kind !== 'intro' && y.kind !== 'words').length }); }));
    return { ok: true, forms: out.sort((a, b) => a.app.name.localeCompare(b.app.name) || a.title.localeCompare(b.title)) };
  }
  return { walk, says, anybody, all, look };
};
Object.assign(module.exports, { bound, CODED });
