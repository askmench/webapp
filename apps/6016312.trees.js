// The forms of the apps, each a tree of intents on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* What an app asks somebody to fill in is a tree of intents, and nowhere else is it said what is asked. The first intent references @Start, which makes it a form, and what it is a form of: @Expenses. Each intent under it
   asks what it references (@NumberAnswer), says what the answer is added to (+@Reimbursement), and leads to the next (apps/7938657.js says all that a step can say). So a question is said anew, left out or put elsewhere by whoever
   may change that intent; and the first one says whose form it is, ;@SuperhostCanada, as any intent says who reads it. Two trees can be forms of one app: one for each country, with the same steps under both.

   Where the answers go stands on Mench too, under @WhereAnswersGo: an entity for each thing a form can be of, @AnswersOfExpenses for @Expenses. The app they go to is a fact of it (@GoesTo). What stands under it is what its questions add
   their answers to, and behind each the part of what is sent that such an answer becomes:

     @AnswersOfExpenses   @PayrollExpense    amount        the answer to a question that is added to it (+@PayrollExpense)
                          @GenieActivated    listing       or what is picked at a step that lists what stands under it
                          @PayrollAdds       way           or, of a menu, the entry each of its answers is added to (+@PayrollAddsPaid): which one was chosen
                          @TextAnswer        words         or the first question of that kind that says none of these: in words, a number, a day, an address, a file
                          @PMSEmail          guest.email   a part of a part: { guest: { email } }

   Several questions can be asked for one part, each on a way of its own. So another tree is a form of that app as soon as its questions say with +@ what they ask for, in whatever words and in whatever order.

   An app that is said on Mench (apps/7938657.js) names its form behind @AppForm, or several of them: what is sent says which (`form`). One that needs no account is opened by the link of a home (apps/6016312.visits.js). One with code of its own says in apps/<its id>.forms.js what is the code's, by what the first intent references, by the handle that was born with:

     Expenses: { to: 'expenses',                 the address of its app that takes it (/api/expenses)
       with: { do: 'log' },                      what is always sent with it
       kept: 'space',                            the part that says which space the form is kept to, where that decides something: a form of Superhost Canada takes no expense of a home that is paid for in the USA
       stay: 'stay',                             the part that takes the stay its link names (apps/6016312.visits.js)
       then: 'exWalked',                         what the page does with the answer, where that is more than saying it was sent: a function of the app's part (late, page/bring.js), given what was sent and what came back
       moments: true,                            a day and a time of it is sent as the moment it is by the clock of whoever fills it in. Left out: as it was typed
       zero: true,                               where something is counted, 0 is an answer and not what is left out
       made: 'ctxWalked' }                       what makes of these parts what is sent: a function of the app's part, given them and giving it. Left out: they are sent as they are

   What is picked from a list that is the member's own, such as their projects, the server gives it (`from`, by the form and by the handle the list was born with): rows { h, t, about, in }. `in`: this one is offered
   only once one of those was picked at a step before, such as the people of the project that pays. A form whose `can` says no is not offered to that member.

   Such an intent counts where an administrator or the site was the last to write it, as one behind @AppForm does; of an app with code, every such intent is a form of it.

   It is filled in at two places and sent to one: in the window of its app, all of it at once, and walked on Mench, one intent at a time (apps/44328.page.js). There nothing is written while somebody goes through it: at its
   end everything is shown once more, and sent. The window asks in the words of the first of its trees that everybody may read, in its order, and only what it asks (words; asForm, page/asks.js): so a question is said anew, moved
   or left out on Mench, and both follow. Where each tree is kept to some, as those of Log Expense are, the app asks in the words of the ones its reader may read (says). */
const fs = require('fs'), path = require('path'), mench = require('../interactions'), { made } = require('../memory'), ID = require('../ids'), { MENUS, births } = require('./7748583');
const entities = require('../entities');
const N = Number, WAITS = 4000;
const CODED = Object.assign({}, ...fs.readdirSync(__dirname).filter(f => /^\d+\.forms\.js$/.test(f)).map(f => require('./' + f)));
// how a question is answered, by the entity it references (apps/7938657.js); and the menus, by the handle each was born with
const KIND = new Map([[ID.TEXT, 'text'], [ID.NUMBER, 'number'], [ID.DATE, 'date'], [ID.URL, 'url'], [ID.FILE, 'file']]), MENU = new Map(Object.keys(MENUS).map(m => [m.toLowerCase(), m]));

/** The step each part of what is sent is answered at, and for a choice what each of its answers stands for: { fields: { a step's hashtag: the part }, values: { a step's hashtag: { an answer's hashtag: its key } } }
    @param {any[]} steps as apps/7938657.js shapes them @param {{ part: string, id: number, kind?: string, menu?: Map<number, string> }[]} parts what stands under the entity of this form, in its order. `menu`: the entries of a menu, by number */
function bound(steps, parts) {
  const out = { fields: {}, values: {} }, free = s => !out.fields[s.hashtag];
  for (const { part, id, kind, menu } of parts) {
    const added = steps.filter(x => free(x) && (x.adds || []).includes(id)), at = added.length ? added : steps.filter(x => free(x) && x.list === id);
    if (!at.length && menu) {
      const of = o => (o.adds || []).map(a => menu.get(a)).find(k => k !== undefined), s = steps.find(x => free(x) && x.options && x.options.some(o => of(o) !== undefined));
      if (s) { at.push(s); out.values[s.hashtag] = Object.fromEntries(s.options.map(o => [o.hashtag, of(o)]).filter(([, k]) => k !== undefined)); }
    }
    if (!at.length && kind) at.push(...steps.filter(x => free(x) && x.kind === kind && !x.adds && !x.list).slice(0, 1));
    for (const s of at) out.fields[s.hashtag] = part;
  }
  return out;
}

/** What a form asks, in the order its tree leads, for each way through it: [[the part of what is sent, the question, what stands under it, 1 where it has to be answered, the answers it hangs on by their part ({ kind: 'owner' }), the
    heading it stands under with its words]], each as long as it says something. A question two answers lead to stands there for each of them, in the order of that way; an answer the code has no key for is no condition
    @param {{ root: any, kids: Map<string, string[]>, steps: any[] }} f as apps/7938657.js reads it @param {any[]} parts as in bound */
function laid(f, parts) {
  const { fields, values } = bound(f.steps, parts), by = new Map(f.steps.map(s => [String(s.id), s])), out = [], had = new Set(), to = id => f.kids.get(String(id)) || [];
  const walk = (id, when, over, met) => {
    const s = by.get(String(id)); if (!s || met.includes(s)) return; const way = [...met, s], part = fields[s.hashtag], line = [part, s.title, s.text || '', s.need ? 1 : 0, Object.keys(when).length ? when : 0, over || 0], key = JSON.stringify([s.hashtag, when]);
    if (part && !had.has(key)) { had.add(key); while (!line[line.length - 1]) line.pop(); out.push(line); }
    if (s.options) for (const o of s.options) { const is = (values[s.hashtag] || {})[o.hashtag]; for (const k of to(o.id)) walk(k, part && is !== undefined ? { ...when, [part]: is } : when, over, way); }
    else for (const k of to(s.id)) walk(k, when, s.kind === 'words' || s.kind === 'counts' ? [s.title, s.text || ''] : over, way);
  };
  walk(f.root, {}, null, []); return out;
}

/** @param {any} at what the server hands over: `said`: apps/7938657.js; `from`: what the lists that are a member's own hold, by what it is a form of and the handle the list was born with ({ Calendar: { PMSCalendars: async me => [{ h, t }] } }); `can`: whether
    a member has anything to fill it in for, by what it is a form of; `wordOf` and `placeOf`: what an app is called today, and where its page is */
module.exports = ({ q, born, said, byWhom, from = {}, can = {}, wordOf, placeOf }) => {
  const names = [...new Set([...Object.keys(CODED), ...Object.values(from).flatMap(x => Object.keys(x))])];
  const idOf = async () => { const ids = await born.idsOf(q, names); return h => N(ids[String(h).toLowerCase()]) || -1; };
  /** Where the answers of each form with code go, by what it is a form of: { app: the app they go to, by the handle it was born with, parts: what its questions are asked for (bound) } */
  const goes = () => made('where the answers of the forms go', async () => {
    const tree = await entities.tree(q, 'WhereAnswersGo', 2), field = await born.idOf(q, 'GoesTo'); if (!tree || !field) throw new Error('Mench does not say where the answers of a form go: @WhereAnswersGo');
    const apps = new Map((await mench.links(q, { with: { u: 'entity_in' }, entity_out: tree.kids.map(k => k.id), entity_type: ID.INCLUDE, value: '@' + field }, `l.entity_out AS id, ${born.BORN('u')} AS app`, 'l.id')).map(r => [N(r.id), r.app])), at = new Map(tree.kids.map(k => [k.born, k]));
    const menus = [...new Set(tree.kids.flatMap(k => k.kids.map(p => MENU.get(p.born))).filter(Boolean))], keys = new Map(menus.map(m => [m.toLowerCase(), births(m)])), ids = await born.idsOf(q, [...keys.values()].flatMap(Object.values));
    const entries = b => keys.has(b) ? new Map(Object.entries(keys.get(b)).map(([k, h]) => [N(ids[String(h).toLowerCase()]), k])) : undefined;
    return new Map(Object.keys(CODED).map(key => [key, at.get(('AnswersOf' + key).toLowerCase())]).filter(([, k]) => k && k.kids.some(p => p.value)).map(([key, k]) => [key, { app: apps.get(k.id) || key, parts: k.kids.filter(p => p.value).map(p => ({ part: p.value.trim(), id: p.id, name: p.name, kind: KIND.get(p.id), menu: entries(p.born) })) }]));
  }, { of: [] });
  /** Every tree that is a form of an app, by the number of its first intent: { key: what it is a form of, app, coded, parts, kept: the spaces its first intent is kept to } */
  const look = () => made('the trees that are forms of the apps', async () => {
    const id = await idOf(), to = await goes(), of = new Map([...to.keys()].map(h => [id(h), h])), hands = new Set((await byWhom()).map(N)), all = new Map();
    for (const [key, d] of await said.look()) for (const root of d.forms) all.set(root, { key, app: key, of: d.forms.length, first: d.forms[0] });      // (of: how many forms that app has; `first`: the one its page draws)
    const rows = await mench.links(q, { entity_type: ID.MENTION, entity_in: [...of.keys()].filter(x => x > 0), intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_type = ${ID.MENTION} AND s.entity_in = ${ID.START})` }, 'l.intent_in, l.entity_in', 'l.id');
    const tops = new Map((rows.length ? await mench.intents(q, { with: { c: 'version' }, id: [...new Set(rows.map(r => N(r.intent_in)))], body: mench.SOME }, 'p.id, p.entity_creator AS creator, c.entity_creator AS hand') : []).map(p => [N(p.id), p]));
    for (const r of rows) { const p = tops.get(N(r.intent_in)), key = of.get(N(r.entity_in)); if (p && !all.has(N(p.id)) && hands.has(N(p.creator)) && hands.has(N(p.hand))) all.set(N(p.id), { key, app: to.get(key).app, coded: CODED[key], parts: to.get(key).parts }); }
    for (const l of all.size ? await mench.links(q, { with: { u: 'entity_in' }, entity_type: ID.INCLUDES_ANY, intent_in: [...all.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, "l.intent_in, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS t", 'l.id') : []) { const x = all.get(N(l.intent_in)); x.kept = [...(x.kept || []), { h: l.h, t: l.t }]; }
    return all;
  }, { of: [] });
  const whose = async (root, x) => (x.coded ? { form: root, app: { id: 0 }, goes: [], limits: null, from: await lists(x.key) } : { ...await said.of(x.key), form: root });
  const lists = async key => { const id = await idOf(); return new Map(Object.entries(from[key] || {}).map(([h, f]) => [id(h), f])); }, open = (x, me) => !x.coded || !can[x.key] || Promise.race([can[x.key](me).catch(() => false), new Promise(ok => setTimeout(ok, WAITS, false).unref())]);      // (what is still being read is not waited for)
  const where = x => ({ name: wordOf(x.app), href: placeOf(x.app) });

  /** What a walk of this tree needs to know where the tree is a form of an app, or null: what each step is to be drawn as and picked from, and how what was filled in is sent @param {any} me @param {any} root the number of its first intent */
  async function walk(me, root) {
    const x = (await look()).get(N(root)); if (!x) return null;
    const { f, shown } = await said.asks(me, await whose(N(root), x)), { form: steps, ...rest } = shown; if (!f || !steps) return null;
    return { ...rest, ...where(x), to: x.coded ? x.coded.to : 'app/' + x.key, with: x.coded ? { ...x.coded.with, ...(x.coded.kept && x.kept && x.kept.length === 1 ? { [x.coded.kept]: x.kept[0].h } : {}) } : x.of > 1 ? { form: f.steps[0].hashtag } : undefined, then: x.coded && x.coded.then, moments: (x.coded && x.coded.moments) || undefined, made: (x.coded && x.coded.made) || undefined, zero: (x.coded && x.coded.zero) || undefined, ...(x.coded ? { ...bound(f.steps, x.parts), spaces: [], open: false } : {}),
      steps: Object.fromEntries(f.steps.map(s => [s.hashtag, { kind: s.kind, cover: s.cover, about: s.kind === 'number' ? s.text || undefined : undefined, into: s.into, time: s.time, day: s.day, out: s.day ? s.options.filter(o => o.out).map(o => o.hashtag) : undefined, says: s.options && s.options.some(o => o.text) ? Object.fromEntries(s.options.map(o => [o.hashtag, o.text])) : undefined }])) };
  }
  /** The questions of each tree of a form that this member may read, for the page of its app: [{ form: its hashtag, kept, amount: { t, about, need }, … }], each by the part of what is sent it is answered for. Nothing where there
      is none @param {any} me @param {string} key */
  async function says(me, key) {
    const out = []; for (const [root, x] of await look()) if (x.key === key && x.coded) {
      const f = await said.form(await whose(root, x)); if (!(await said.fills(f, me))) continue;
      const { fields } = bound(f.steps, x.parts); out.push({ form: f.steps[0].hashtag, title: f.steps[0].title, kept: (x.kept || []).map(k => k.h), ...Object.fromEntries(f.steps.filter(s => fields[s.hashtag]).map(s => [fields[s.hashtag], { t: s.title, about: s.text || undefined, need: s.need }])) });
    }
    return out.length ? out : undefined;
  }
  /** What the windows of the apps ask, by what each is a form of: in the words of the first of its trees that everybody may read (laid), or by the name of the entity of each part where there is none. The page is told it with the code of the
      app (pageparts.js) @returns {Promise<Record<string, any[]>>} */
  const words = () => made('what the windows of the apps ask', async () => {
    const out = {}, trees = [...await look()].filter(([, x]) => x.coded);
    for (const [key, { parts }] of await goes()) {
      out[key] = parts.map(p => [p.part, p.name || p.part]);
      for (const [root, x] of trees) if (x.key === key) { const f = await said.form(await whose(root, x)); if (await said.fills(f, null, true)) { out[key] = laid(f, parts); break; } }
    }
    return out;
  }, { of: [] });
  /** A form as somebody with no account fills it in, on a page of its app (apps/5699101.pages.js), of the first of its trees that everybody may read: { title, steps: [{ h: its hashtag, t, about, kind, need, part: what of it is sent it answers, '' for one
      the code knows nothing of, time, options: what is chosen among, by name }] }. undefined where there is none @param {string} key */
  async function anybody(key) {
    for (const [root, x] of await look()) if (x.key === key && x.coded) {
      const f = await said.form(await whose(root, x)); if (!(await said.fills(f, null, true))) continue; const { fields } = bound(f.steps, x.parts), steps = [];
      for (const s of f.steps) if (!['intro', 'words', 'file', 'counts'].includes(s.kind)) steps.push({ h: s.hashtag, t: s.title, about: s.text || undefined, kind: s.kind, need: s.need, part: fields[s.hashtag] || '', time: s.time, options: s.options ? s.options.map(o => o.title) : s.list ? (await entities.under(q, s.list)).map(u => u.name) : undefined });
      return { title: f.steps[0].title, steps };
    }
  }
  /** GET /api/forms: every form this member may fill in, with the page of its app @param {any} me */
  async function all(me) {
    if (!me) return { signin: true }; const out = [];
    await Promise.all([...await look()].map(async ([root, x]) => { const f = await said.form(await whose(root, x)), page = x.first && x.first !== root ? await said.form(await whose(x.first, x)) : f; if (!(await said.fills(f, me)) || !(await said.fills(page, me)) || !(await open(x, me))) return;      // (one that is there to be opened by a link, such as that of a home, is listed for whoever fills in the form of its app's page)
      const s = f.steps[0]; out.push({ hashtag: s.hashtag, title: s.title, app: { key: x.app, ...where(x) }, kept: x.kept && x.kept.map(k => k.t), steps: f.steps.length - 1, asks: f.steps.filter(y => y.kind !== 'intro' && y.kind !== 'words').length }); }));
    return { ok: true, forms: out.sort((a, b) => a.app.name.localeCompare(b.app.name) || a.title.localeCompare(b.title)) };
  }
  return { walk, says, words, anybody, all, look };
};
Object.assign(module.exports, { bound, laid, CODED });
