// @ts-check
// The fields of an intent: its lines that give a field a value, and the change of one where it stands. What Mench is, in full: https://mench.com/about
'use strict';
/* A field of an intent is a line of it. Which entity is a field, and what it holds, is said on Mench:

     "@DueDate 2026-12-31 17:00"     a value, the rest of the line. The entity stands under a data type (@DataDate, under @DataTypes), or under what a
                                     number counts (@EstimatedMinutes under @UnitMinutes, under @NumberUnits)
     "@CanadianDollars"              a choice, on a line of its own: one of the entities under a setting of a form that stands under @DataSingleChoice (@Currency)
     "@Required"                     a switch, on a line of its own: a setting of a form that holds nothing. It is on where the intent has the line

   So whoever places a field there has it read and changed like every other, with no word of it here.

   What the page is told of them stands with the references of an intent, behind the name, as the address of a page of the web does (present, server.js):
   "@DueDate :date hour". After the colon:

     date                 a day. "date hour": an hour may follow it, as it may on the dates of a task (what stands under @ToDo)
     time                 a day and an hour, and the zone where its writer named one
     decimal              a number, and what it counts where that is said: "decimal min", "decimal CAD". One under @UnitMoney is an amount in the currency its intent names
     percent, boolean, phone, email, url, text
     one <handle> <name>  a choice, and the setting it answers      } said to whoever may change the intent, and to nobody else: to everybody else they
     on                   a switch                                  } are the references they are

   Who changes one: whoever the Editor lets change the intent (`source` hands its words to nobody else), whom the intent itself names as its admin with _@ among them (`runs`). A task is
   changed by its creator and by whoever runs its space, however it names the people it is given to (apps/3897375.js). The words are read, the one line is written anew, and the whole goes through the one way every intent is written (`write`), so whatever holds for an edit holds here. It touches the link
   of that line and no other (`only`, publish.js): an old intent whose words and links differ keeps both as they are. What a connection keeps is not changed here: the next reading of its app would put it back. Nor is what an AI model answered: what it took stands in
   it, and a member's total is the sum of that.

   A new line, which names an entity or another intent, is written the same way and by the same people (`add`): from the line over each list of an intent's page (apps/3898679.listbar.js).
   So is a field the intent does not have yet (`change` with `adds`). Which it could have (`lacks`): the settings of the forms it references, and after them those offered on every intent (@FieldsToAdd), in the
   order of Mench. Its line stands behind the last one that gives a field or names a form. */
const mench = require('../interactions'), { may, mayAll } = require('../rights');
const Sx = require('../say');
const Mench = require('../engine/mench.js'), entities = require('../entities');
const { valueLines, clean } = /** @type {any} */ (require('./7686812')), { UNDER } = require('../listorder');
const ID = require('../ids'), { INCLUDE, PIN_ENTITY: PIN, FORMS, FORM_SETTINGS, DATA_SINGLE: SINGLE } = ID, N = Number;
/** What a data type is called on the page, by its number @type {Record<number, string>} */
const KIND = { [ID.DATA_TEXT]: 'text', [ID.DATA_DECIMAL]: 'decimal', [ID.DATA_PERCENT]: 'percent', [ID.DATA_URL]: 'url', [ID.DATA_EMAIL]: 'email', [ID.DATA_PHONE]: 'phone', [ID.DATA_DATE]: 'date', [ID.DATA_TIME]: 'time', [ID.DATA_BOOLEAN]: 'boolean' };
const MONEY = 'money';                                       // an amount in the currency its intent names (@UnitMoney)

/** @typedef {{ kind: string, unit?: string, hour?: boolean, of?: number, code?: string }} Field   `of`: the setting a choice answers; `code`: the three letters of a currency
    @typedef {{ of: Map<number, Field>, names: Map<number, string>, forms: Map<number, number[]>, any: number[], print: number, loops: number, todo: number, skills: number[] }} Fields   every field there is, by its number; the handle and the name of each setting a choice answers; the settings of each form,
      and the fields offered on every intent; the field a connection keeps its record by; @Loops; and @ToDo */

/** What the number of a field counts, by what it stands under (@NumberUnits): 'min' for minutes, the three letters of a currency, or MONEY
    @param {Mench.Query} q @returns {Promise<Map<number, string>>} */
async function units(q) {
  const out = new Map(), codes = new Map(), all = ((await entities.tree(q, 'NumberUnits', 2)) || {}).kids || [];
  for (const u of all) if (u.born === 'unitminutes') codes.set(u.id, 'min'); else if (u.born === 'unitmoney') codes.set(u.id, MONEY); else for (const c of u.kids || []) if (/^\s*[A-Za-z]{3}\s*$/.test(c.value)) codes.set(c.id, c.value.trim().toUpperCase());
  if (codes.size) for (const r of await mench.links(q, { entity_in: [...codes.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out', 'l.id')) if (!out.has(N(r.entity_out))) out.set(N(r.entity_out), codes.get(N(r.entity_in)));
  return out;
}

/* ---------- pure ---------- */
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/, real = (/** @type {string} */ d) => { const m = DAY.exec(d), at = m ? new Date(d + 'T00:00:00Z') : null; return !!at && !isNaN(+at) && at.toISOString().slice(0, 10) === d && d >= '1000-01-01'; };
/** A web address as people write one, with https:// in front of it or without: whole, or '' where it is none, as an email address, a number or a word is none
    @param {any} given @returns {string} */
function web(given) {
  const v = String(given ?? '').trim(), said = /^https?:\/\//i.test(v), at = said ? v : 'https://' + v.replace(/^\/\//, '');
  if (!v || /[\s<>"]/.test(v) || (!said && /^[^/?#]*@/.test(v))) return '';
  try { const { hostname } = new URL(at); return (said ? /\./ : /\.(xn--[a-z0-9-]+|[a-z]{2,})$/i).test(hostname) ? at : ''; } catch (e) { return ''; }
}
/** A value as its field keeps it: { value }, or { no } with the words that say what is missing. Empty stays empty.
    @param {Field} f @param {any} given @param {string} name what the field is called @param {string} [was] what it said before: a day and an hour go on being written as they were
    @returns {{ value: string, no?: undefined } | { no: string, value?: undefined }} */
function fits(f, given, name, was = '') {
  const v = clean(given); if (!v) return { value: '' };
  if (f.kind === 'date') { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T]([01]\d|2[0-3]):([0-5]\d))?$/.exec(v);
    return !m || !real(m[1]) || (m[2] && !f.hour) ? { no: f.hour ? Sx('SayIsADayWithAnHourIfYouLikeAs20261231Or20261235p4h', "{} is a day, with an hour if you like, as 2026-12-31 or 2026-12-31 17:00", name) : Sx('SayIsADayAs202612313sr8', "{} is a day, as 2026-12-31", name) } : { value: m[1] + (m[2] ? ' ' + m[2] + ':' + m[3] : '') }; }
  if (f.kind === 'time') { const m = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d(?:\.\d+)?)?(?:(Z|[+-]\d{2}:?\d{2})|\s+([A-Za-z][A-Za-z0-9_+\/-]{1,40}))?$/.exec(v), old = /^\d{4}-\d{2}-\d{2}([ T])\d{2}:\d{2}(:\d{2})?(?:\s+([A-Za-z][A-Za-z0-9_+\/-]{1,40}))?$/.exec(was) || ['', ' ', '', ''];
    return !m || !real(m[1]) ? { no: Sx('SayIsADayAndAnHourAs2026123117001dib', "{} is a day and an hour, as 2026-12-31 17:00", name) } : { value: m[5] ? v : m[1] + old[1] + m[2] + ':' + m[3] + (m[4] || (old[2] ? ':00' : '')) + (m[6] || old[3] ? ' ' + (m[6] || old[3]) : '') }; }
  if (f.kind === 'decimal') { const n = v.replace(/,(?=\d{3}(?:\D|$))/g, ''); return /^-?(\d+\.?\d*|\.\d+)$/.test(n) ? { value: n } : { no: Sx('SayIsANumber1eec', "{} is a number", name) }; }
  if (f.kind === 'percent') { const n = v.replace(/\s*%$/, ''); return /^(\d+\.?\d*|\.\d+)$/.test(n) && N(n) <= 100 ? { value: n } : { no: Sx('SayIsANumberFrom0To10057zh', "{} is a number from 0 to 100", name) }; }
  if (f.kind === 'boolean') return /^(yes|no)$/i.test(v) ? { value: v.toLowerCase() } : { no: Sx('SayIsYesOrNo25h3', "{} is yes or no", name) };
  if (f.kind === 'phone') { const d = v.replace(/\D/g, ''); return /^\+?[\d\s().-]+$/.test(v) && d.length >= 7 && d.length <= 15 ? { value: v } : { no: Sx('SayIsAPhoneNumber5ih0', "{} is a phone number", name) }; }
  if (f.kind === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { value: v } : { no: Sx('SayIsAnEmailAddress6wac', "{} is an email address", name) };
  if (f.kind === 'url') { const at = web(v); return at ? { value: at } : { no: Sx('SayIsAWebAddressSuchAsExampleCom8mex', "{} is a web address, such as example.com", name) }; }
  return { value: v };
}
/** The fields the words of an intent give something, as the page is told them: a field's number → what stands behind its name
    @param {Fields} F @param {any} body the words as Mench keeps them, every name by its number @param {boolean} [edits] whether its reader may change them */
function told(F, body, edits = false) {
  /** @type {Map<number, string>} */ const out = new Map(), all = []; let code = '';
  // (a line that only names a field gives it nothing: there it is a reference like any other. And a choice or a switch says no more than its name)
  for (const m of String(body || '').matchAll(/^[ \t]*@(\d+)(?:[ \t]+(\S[^\n]*))?[ \t\r]*$/gm)) { const id = N(m[1]), f = F.of.get(id), bare = !!f && (f.kind === 'one' || f.kind === 'on'); if (!f || bare === !!m[2]) continue; all.push({ id, f }); if (f.code && !code) code = f.code; }
  for (const { id, f } of all) {
    if (f.kind === 'one') { const of = edits && f.of ? F.names.get(f.of) : ''; if (of) out.set(id, 'one ' + of); }
    else if (f.kind === 'on') { if (edits) out.set(id, 'on'); }
    else if (f.kind !== 'text' || edits) { const unit = f.unit === MONEY ? code : f.unit; out.set(id, f.kind + (f.hour ? ' hour' : unit ? ' ' + unit : '')); }
  }
  return out;
}
/** What the lines of an intent's words give a value or name, as `told` reads them: the numbers of the fields, a choice with the setting it answers @param {Fields} F @param {any} body @returns {Set<number>} */
function given(F, body) { /** @type {Set<number>} */ const out = new Set(); for (const m of String(body || '').matchAll(/^[ \t]*@(\d+)(?=[ \t\r]|$)/gm)) { const id = N(m[1]), f = F.of.get(id); if (f) { out.add(id); if (f.of) out.add(f.of); } } return out; }
/** The fields the words of an intent lack: the settings of the forms they reference, then those offered on every intent, each once @param {Fields} F @param {any} body the words as Mench keeps them @returns {number[]} */
function lacking(F, body) {
  const has = given(F, body), refs = new Set([...String(body || '').matchAll(/(?<![A-Za-z0-9_@#])@(\d+)/g)].map(m => N(m[1])));
  return [...new Set([...[...F.forms].filter(([form]) => refs.has(form)).flatMap(([, sets]) => sets), ...F.any])].filter(id => !has.has(id) && (F.names.has(id) || (!!F.of.get(id) && F.of.get(id)?.kind !== 'one')));
}
/** Where a new field goes in the words of an intent: behind the last line that gives a field or names a form alone, else at their end @param {Fields} F @param {any} body @returns {number} */
function besides(F, body) {
  const rows = String(body || '').replace(/\r/g, '').replace(/^\n+|\s+$/g, '').split('\n'), last = rows.map(r => { const m = /^[ \t]*@(\d+)(?:[ \t]+(\S.*))?$/.exec(r); return !!m && (F.of.has(N(m[1])) || (!m[2] && F.forms.has(N(m[1])))); }).lastIndexOf(true);
  return last < 0 ? rows.length : last + 1;
}
/** The words of an intent without one of their lines @param {string[]} rows @param {number} at */
const without = (rows, at) => [...rows.slice(0, at), ...rows.slice(at + 1)].join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');

/** @param {{ q: Mench.Query, pub: any, made: (what: string, make: () => Promise<any>) => Promise<any>, idsOf: (q: Mench.Query, handles: string[]) => Promise<Record<string, number>>, source: (site: any, tag: string, me: any) => Promise<{ id: number, hashtag: string, text: string } | null>,
      write: (site: any, me: any, body: { text: string, edit: string }, how: { only: any, first?: (run: Mench.Query) => Promise<string> }) => Promise<any>, again: (id: number) => Promise<any>,
      runs: (me: any, intents: any[]) => Promise<Set<number>>, leads: (me: any, ids: number[]) => boolean, limited?: (id: number) => Promise<boolean>, opened: (rows: any[], me: any) => Promise<Set<string>>, models: () => Promise<Set<number>> }} x
      source: the words of an intent, for whoever may edit it; write: an edit, `only` the entities its line speaks of; again: how the intent stands now, for its reader;
      runs: which of these intents somebody runs, by their numbers: what names them as its admin, and a task of a space they run; leads: whether they run one of these entities; limited: whether an intent is open to some alone; opened: which of these limited intents a member reads by their own right; models: the AI models, by their numbers */
module.exports = ({ q, pub, made, idsOf, source, write, again, runs, leads, limited = async () => false, opened, models }) => {
  const { Say, Refuse } = pub, PLACED = [INCLUDE, PIN];
  /** @returns {Promise<Fields>} */
  const known = () => made('the fields of an intent', async () => {
    /** @type {Map<number, Field>} */ const of = new Map();
    const under = async (/** @type {number[]} */ ids) => (ids.length ? await mench.links(q, { entity_in: ids, entity_type: PLACED, alone: true }, 'l.entity_in AS list, l.entity_out AS id, l.value', 'l.entity_in, ' + UNDER('l')) : []).map(r => ({ list: N(r.list), id: N(r.id), value: String(r.value || '') }));
    for (const r of await under(Object.keys(KIND).map(N))) if (!of.has(r.id)) of.set(r.id, { kind: KIND[r.list] });
    for (const [id, unit] of await units(q)) of.set(id, { ...(of.get(id) || { kind: 'decimal' }), unit });
    const at = await idsOf(q, ['todo', 'PMSRecordPrint', 'Loops', 'FieldsToAdd', 'Skill', 'Skills']), forms = new Set((await under([FORMS])).map(r => r.id)), sets = await under([...forms]);
    for (const s of sets) { const f = of.get(s.id); if (f && f.kind === 'date' && s.list === at.todo) f.hour = true; }
    // the settings of a form that hold no value: one of several entities stands for its answer, or it is on or off
    const single = new Set((await under([SINGLE])).map(r => r.id)), listed = new Set((await under([FORM_SETTINGS])).map(r => r.id)), rest = [...new Set(sets.map(s => s.id))].filter(id => !of.has(id) && !forms.has(id));
    for (const o of await under(rest.filter(id => single.has(id)))) if (!of.has(o.id) && !forms.has(o.id)) of.set(o.id, { kind: 'one', of: o.list, code: /^\s*[A-Za-z]{3}\s*$/.test(o.value) ? o.value.trim().toUpperCase() : undefined });
    for (const id of rest) if (!single.has(id) && listed.has(id) && !of.has(id)) of.set(id, { kind: 'on' });
    const asks = [...new Set([...of.values()].map(f => f.of || 0).filter(Boolean))], names = new Map((asks.length ? await mench.entities(q, { id: asks }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(r => [N(r.id), r.handle + ' ' + r.name]));
    /** @type {Map<number, number[]>} */ const byForm = new Map(); for (const id of forms) byForm.set(id, sets.filter(s => s.list === id).map(s => s.id));
    return { of, names, forms: byForm, any: at.fieldstoadd ? (await under([at.fieldstoadd])).map(r => r.id) : [], print: at.pmsrecordprint || 0, loops: at.loops || 0, todo: at.todo || 0, skills: [at.skill, at.skills].map(N).filter(Boolean) };
  });

  const names = (/** @type {any} */ body, /** @type {string} */ mark, /** @type {number} */ id) => new RegExp(mark + '@' + id + '(?!\\d)').test(body);
  /** Which of these intents, that others wrote, their reader runs, and so may change the words of: what names them as its admin, and the tasks and the skills of a space they run
      @param {any} me @param {{ id: any, creator: any }[]} rows @param {(row: any) => any} words the words of one, as this reader is given them @returns {Promise<Set<string>>} */
  async function run(me, rows, words) {
    const out = new Set(); if (!me || me.viaKey || !rows.length) return out; const { todo, skills } = await known();
    const some = rows.filter(r => N(r.creator) !== me.id && (names(words(r), '_', me.id) || [todo, ...skills].some(id => !!id && names(words(r), '', id)) && leads(me, [...String(words(r)).matchAll(/@(\d+)/g)].map(m => N(m[1])))));
    for (const id of some.length ? await runs(me, some).catch(() => new Set()) : []) out.add(String(id));
    return out;
  }
  /** Which of these intents their reader may change the fields of: what the Editor lets them change, but for what a connection keeps and what an AI model answered
      @param {any} me @param {{ id: any, creator: any }[]} rows @param {(row: any) => any} words the words of one, as this reader is given them @param {Set<string>} limited @param {Set<string> | null} [ran] what they run of these (`run`), where it was asked already @returns {Promise<Set<string>>} */
  async function theirs(me, rows, words, limited, ran = null) {
    const out = new Set(); if (!me || me.viaKey || !rows.length) return out; ran = ran || await run(me, rows, words);
    const F = await known(), ais = await models(), has = rows.filter(r => !ais.has(N(r.creator)) && told(F, words(r), true).size && !(F.print && names(words(r), '', F.print))), any = may(me, 'MayChangeIntents'), others = has.filter(r => N(r.creator) !== me.id);
    for (const r of has) if (N(r.creator) === me.id || ran.has(String(r.id))) out.add(String(r.id));
    const own = any && others.some(r => limited.has(String(r.id))) ? await opened(others.filter(r => limited.has(String(r.id))), me) : new Set();
    for (const r of any ? others : []) if ((mayAll(me) || !F.loops || !names(words(r), '', F.loops)) && (!limited.has(String(r.id)) || own.has(String(r.id)))) out.add(String(r.id));      // (a loop does what it says with the rights of whoever wrote it)
    return out;
  }

  /** What a choice can be: the entities under the setting it answers, in their order @param {string} setting its handle */
  async function options(setting) {
    const F = await known(), [s] = await mench.entities(q, { named: String(setting || '').replace(/^@/, '') }, `id, handle, coalesce(nullif(name, ''), handle) AS name`); if (!s) return null;
    const list = (await entities.under(q, N(s.id))).filter(o => { const f = F.of.get(o.id); return !!f && f.kind === 'one' && f.of === N(s.id); });
    return list.length ? { ok: true, handle: s.handle, name: s.name, options: list.map(o => ({ handle: o.handle, name: o.name, cover: o.cover, says: (F.of.get(o.id) || {}).code })) } : null;
  }

  // The words of an intent, for whoever may change its lines: whom the Editor gives them; never what an AI model answered
  async function words(/** @type {any} */ site, /** @type {string} */ tag, /** @type {any} */ me) {
    const s = /^[A-Za-z0-9]{1,55}$/.test(tag) ? await source(site, tag, me) : null;
    if (!s || (await models()).has(N((await mench.intents(q, { id: s.id }, 'entity_creator AS creator'))[0].creator))) throw new Refuse(Sx('SayNotYoursToChange', "Not yours to change"));
    return s;
  }
  const kept = async (/** @type {any} */ id, /** @type {Fields} */ F) => !!F.print && (await mench.links(q, { intent_in: id, entity_in: F.print }, '1', '', 1)).length > 0, KEPT = () => new Say(Sx('SayTheConnectionThatBroughtThisIntentInKeepsItC94sn', "The {connection} that brought this {intent} in keeps it: change it where it came from"));
  /** Whether this member may change the lines of an intent, without reading it: what a page asks before it offers them to @param {any} me @param {{ id: any, creator: any }} row @returns {Promise<boolean>} */
  async function writes(me, row) {
    if (!me || me.viaKey || (await models()).has(N(row.creator))) return false;
    const F = await known(); if (await kept(row.id, F)) return false; if (N(row.creator) === me.id) return true;
    if (F.loops && (await mench.links(q, { intent_in: row.id, entity_in: F.loops }, '1', '', 1)).length) return mayAll(me);      // (a loop does what it says with the rights of whoever wrote it)
    return may(me, 'MayChangeIntents') && (!(await limited(N(row.id))) || (await opened([row], me)).has(String(row.id))) || (await runs(me, [row]).catch(() => new Set())).has(N(row.id));
  }

  /** A line more in an intent, under everything it says: `;@NightCrew`, `#TheNextOne`, `@DueDate 2027-01-05`. It adds its link, and no other link of the intent moves.
      line: { mark: the sign it is written with, name: the handle or the hashtag, entity or intent: its number, value }. Of something new: `makes`, the title of the intent that begins under that hashtag;
      or `first`, which makes the entity in the same change and gives back { id, handle }. `at`: the row it stands on, where that is not the last
      @param {any} site @param {any} me @param {string} tag @param {any} line */
  async function add(site, me, tag, line) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const F = await known(), s = await words(site, String(tag ?? '').replace(/^#/, ''), me); if (await kept(s.id, F)) throw KEPT();
    const f = line.entity ? F.of.get(N(line.entity)) : null, given = clean(line.value), /** @type {{ value?: string, no?: string }} */ got = f ? fits(f, given, line.called || line.name) : { value: given }; if (got.no) throw new Say(got.no);
    const t = await pub.types(q); if (Mench.tokenize(' ' + got.value)[0].segs.some((/** @type {any} */ x) => x.ref && !!t.ref[x.sign] && t.ref[x.sign].has(x.prefix))) throw new Say(Sx('SayAValueHereCannotNameAnEntityOrAnIntentChange3e7t', "A value here cannot name {an entity} or {an intent}: \"{}\". Change that line in the {Editor}", String(got.value).slice(0, 80)));
    const rows = String(s.text).replace(/\r/g, '').replace(/\s+$/, '').split('\n'), at = line.at === undefined ? rows.length : line.at, text = (/** @type {string} */ name) => [...rows.slice(0, at), line.mark + name + (got.value ? ' ' + got.value : ''), ...rows.slice(at)].join('\n'), only = { entities: line.entity ? [N(line.entity)] : [], intents: line.intent ? [N(line.intent)] : [], makes: line.makes ? { [line.name.toLowerCase()]: line.makes } : {}, adds: true };
    const done = await write(site, me, { text: text(line.name), edit: String(s.id) }, { only, ...(line.first ? { first: async run => { const u = await line.first(run); only.entities.push(N(u.id)); return text(u.handle); } } : {}) });
    return { ...done, id: s.id, hashtag: s.hashtag };
  }

  /** The fields an intent does not have yet and could, for whoever may change its lines: { handle, name, cover, about, kind }, `kind` as the page is told of a field that is there (`told`)
      @param {any} site @param {any} me @param {string} tag */
  async function lacks(site, me, tag) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const F = await known(), s = await words(site, String(tag ?? '').replace(/^#/, ''), me); if (await kept(s.id, F)) throw KEPT();
    const body = (await mench.intents(q, { id: s.id }, 'body'))[0].body, ids = lacking(F, body), code = [...String(body).matchAll(/^[ \t]*@(\d+)[ \t\r]*$/gm)].map(m => (F.of.get(N(m[1])) || {}).code).find(Boolean) || '';
    const at = new Map((ids.length ? await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\n', 1) AS about`) : []).map(r => [N(r.id), r]));
    const says = (/** @type {number} */ id) => { const f = F.of.get(id); if (!f) return 'one ' + F.names.get(id); const unit = f.unit === MONEY ? code : f.unit; return f.kind + (f.hour ? ' hour' : unit ? ' ' + unit : ''); };
    return { ok: true, fields: ids.filter(id => at.has(id)).map(id => { const { id: no, ...r } = /** @type {any} */ (at.get(id)); return { ...r, kind: says(id) }; }) };
  }

  /** One line of an intent changed. body: { intent, field, nth, was } name the line: the intent's hashtag, the handle its line opens with, which of the lines of that field it is, and what it said. And one of
        value: '2027-01-05'     what it says from now on
        gone: true              the line is taken out; what comes back says where it stood (`at`)
        to: 'USDollars'         another choice of the same setting in its place; with a `value`, another field that holds the same kind of it
        on: 12                  a line that was taken out, back where it stood
      Or { intent, field, adds: true, value }: a field the intent does not have yet, with its value; of a choice, `field` is the one that is chosen
      @param {any} site @param {any} me @param {any} body */
  async function change(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const F = await known(), s = await words(site, String(body.intent ?? '').replace(/^#/, ''), me);
    const entity = async (/** @type {any} */ h) => { const [u] = /^@?[A-Za-z0-9]{1,55}$/.test(String(h ?? '')) ? await mench.entities(q, { named: String(h).replace(/^@/, '') }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []; return u ? { id: N(u.id), handle: u.handle, name: u.name, f: F.of.get(N(u.id)) } : null; };
    const u = await entity(body.field), f = u && u.f; if (!u || !f) throw new Say(Sx('SayIsNoFieldWhoseValueCanBeChangedHereOpenTheEd4mva', "@{} is no field whose value can be changed here. Open the {Editor}", String(body.field || '').replace(/^@/, '').slice(0, 55)));
    if (await kept(s.id, F)) throw KEPT();
    if (body.adds === true) {
      const said = (await mench.intents(q, { id: s.id }, 'body'))[0].body, bare = f.kind === 'one' || f.kind === 'on'; if (given(F, said).has(f.of || u.id)) return { ok: false, stale: true, error: Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"), ...(await again(s.id)) };
      if (!bare && !clean(body.value)) throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
      const done = await add(site, me, s.hashtag, { mark: '@', name: u.handle, called: u.name, entity: u.id, value: bare ? '' : body.value, at: besides(F, said) }); return { ok: true, interactions: done.interactions || 0, hashtag: s.hashtag, ...(await again(s.id)) };
    }
    const t = await pub.types(q), typed = (/** @type {string} */ sign, /** @type {string} */ prefix) => !!t.ref[sign] && t.ref[sign].has(prefix), rows = String(s.text).replace(/\r/g, '').split('\n');
    /** @type {string} */ let text; let at = -1; const only = [u.id];
    if (body.on !== undefined) {
      if (f.kind !== 'on') throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
      if (valueLines(s.text, u.handle, typed).lines.some(l => !l.prefix)) return { ok: true, interactions: 0, ...(await again(s.id)) };
      at = Math.max(1, Math.min(rows.length, N(body.on) || rows.length)); text = [...rows.slice(0, at), '@' + u.handle, ...rows.slice(at)].join('\n');
    } else {
      // the line that is meant: the one it was counted as where that still says what it said, else the only one that does
      const lines = valueLines(s.text, u.handle, typed).lines.filter(l => !l.prefix), was = clean(body.was), same = lines.filter(l => l.value === was), line = same.find(l => l === lines[N(body.nth) || 0]) || (same.length === 1 ? same[0] : null);
      if (!line) return { ok: false, stale: true, error: Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"), ...(await again(s.id)) };
      if (line.names) throw new Say(Sx('SayItsLineNamesMoreThanChangeItInTheEditor5t32', "Its line names more than @{}. Change it in the {Editor}", u.handle));
      at = line.line;
      if (body.gone === true) text = without(rows, at);
      else if (body.to !== undefined && body.value !== undefined) {
        const to = await entity(body.to), g = to && to.f, bare = ['one', 'on'], got = to && g && g.kind === f.kind && !bare.includes(f.kind) ? fits(g, body.value, to.name) : { no: Sx('SayNothingWasChanged', "Nothing was changed"), value: '' }; if (!to || got.no || !got.value) throw new Say(got.no || Sx('SayNothingWasChanged', "Nothing was changed"));
        only.push(to.id); rows[at] = '@' + to.handle + ' ' + got.value; text = rows.join('\n');
      } else if (body.to !== undefined) {
        const to = await entity(body.to), g = to && to.f; if (!to || !g || f.kind !== 'one' || g.kind !== 'one' || g.of !== f.of) throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
        if (to.id === u.id) return { ok: true, interactions: 0, ...(await again(s.id)) };
        only.push(to.id); rows[at] = '@' + to.handle; text = rows.join('\n');
      } else {
        if (f.kind === 'one' || f.kind === 'on') throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
        const got = fits(f, body.value, u.name, line.value); if (got.no) throw new Say(got.no);
        // a value is words: one that names an entity or an intent adds a link, which is the Editor's to do
        if (Mench.tokenize(' ' + got.value)[0].segs.some((/** @type {any} */ x) => x.ref && typed(x.sign, x.prefix))) throw new Say(Sx('SayAValueHereCannotNameAnEntityOrAnIntentChange3e7t', "A value here cannot name {an entity} or {an intent}: \"{}\". Change that line in the {Editor}", String(got.value).slice(0, 80)));
        if (got.value === line.value) return { ok: true, interactions: 0, ...(await again(s.id)) };
        rows[at] = line.head + (got.value ? ' ' + got.value : ''); text = rows.join('\n');
      }
    }
    const done = await write(site, me, { text, edit: String(s.id) }, { only });
    return { ok: true, interactions: done.interactions || 0, hashtag: s.hashtag, ...(body.gone === true ? { at } : {}), ...(await again(s.id)) };
  }
  return { known, run, theirs, options, change, writes, add, lacks, lacking: async (/** @type {any} */ body) => lacking(await known(), body).length > 0 };
};
Object.assign(module.exports, { KIND, MONEY, units, fits, told, without, web, lacking, besides });
