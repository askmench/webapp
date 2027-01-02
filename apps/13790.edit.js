// App 13790 on mench.com: Sheet (@sheet). A cell of a sheet, changed by hand.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A line of a sheet is a member, and a column one of two things (13790.js):

     an entity     the member stands under it, or not, and what that link says is what the cell holds. It is placed there, taken out, or given another value, as on the page of that entity (apps/31912.js), which says who may
     a question    what the member answered: one thing in writing, or what they chose among the intents the question leads to. A correction takes the place of the answer that stood there and is written by whoever makes it, so the
                   history of the question goes on saying what the member answered themselves. Several answers given together, a signature, a file, and an answer that is an intent of theirs are changed where they were given

   What a cell said as it was changed comes with the change (`was`): where it says something else by now, nothing is written, and whoever changes it is shown what it says. */
const mench = require('../interactions'), together = require('../together'), { INCLUDE, WENT, SKIP } = require('../ids'), { clean } = require('./44328');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, QUIET = /^\u2063[0-9a-f]{32}$/;             // (the value of a link that says nothing: apps/44328.js)

/** What a cell holds, as it is typed: '' for nothing, ✓ for a mark that says no more. The page says it the same way (sheetSays, 13790.page.js) @param {any} c */
const said = c => c === undefined ? '' : c === 1 ? '✓' : c.s ? '' : c.u ? c.u : [c.t, ...(c.c || [])].filter(Boolean).join(' · ');
const MARK = /^(✓|✔|☑|1|x|yes|true)$/i;

module.exports = ({ q, pool, pub, manage, asks, went, choose, sheet, most }) => {
  const { Say, Refuse } = pub, not = () => new Say(Sx('SayThatIsNotChangedHere', "That is not changed here"));

  /** The member stands under the entity, or does not, and what that says of them @param {any} site @param {any} me @param {any} r the line @param {number} field @param {string} to */
  async function place(site, me, r, field, to) {
    const links = await mench.links(q, { entity_in: field, entity_out: r.id, entity_type: INCLUDE, alone: true }, 'id, num, value', 'id DESC'), value = MARK.test(to) ? '' : to;
    if (!to) { for (const l of links) await manage.unlink(site, me, l.id); return; }
    if (!links.length) return void await manage.addLink(site, me, { of: field, side: 'under', who: '@' + r.handle, value });
    await manage.setLink(site, me, { id: links[0].id, value, num: links[0].num }, field);
  }
  /** What the member answered in writing @param {any} site @param {any} me @param {any} r @param {number} question @param {string} kind what the question asks for @param {string} to @param {number} root the intent the sheet is of */
  async function answer(site, me, r, question, kind, to, root) {
    const c = clean(kind, to); if (c.bad) throw new Say(c.bad);
    await together(pool, async run => {
      const links = await mench.links(run, { intent_in: question, entity_in: r.id, entity_type: (await went()).filter(t => t !== N(choose)) }, 'id, entity_type AS type, entity_out, intent_out, num, value', 'id'), says = (/** @type {any} */ l) => !!l.value && !QUIET.test(l.value), l = links.filter(says).pop() || links.filter(x => [WENT, SKIP].includes(N(x.type))).pop();
      if (!l && !c.v) return; const { entity_out, intent_out, num } = l || { entity_out: null, intent_out: root, num: null };
      await mench.write(run, site.id, me.id, c.v || !l ? WENT : N(l.type), { entity_in: r.id, entity_out, intent_in: question, intent_out, num, value: c.v || null, ...(l ? { replaces: l.id } : {}) });
    });
  }
  /** What the member chose among what the question leads to @param {any} site @param {any} me @param {any} r @param {number} question @param {number[]} want @param {number[]} all @param {number} root */
  async function chosen(site, me, r, question, want, all, root) {
    await together(pool, async run => {
      const had = await mench.links(run, { intent_in: question, entity_in: r.id, entity_type: choose, intent_out: all }, 'id, intent_out'), gone = had.filter(l => !want.includes(N(l.intent_out))).map(l => l.id), fresh = want.filter(o => !had.some(l => N(l.intent_out) === o));
      if (gone.length) await mench.takeBack(run, site.id, me.id, gone);
      for (const o of fresh) await mench.write(run, site.id, me.id, choose, { entity_in: r.id, intent_in: question, intent_out: o });
      if (want.length && !(await mench.links(run, { intent_in: question, entity_in: r.id, entity_type: WENT }, '1', '', 1)).length) await mench.write(run, site.id, me.id, WENT, { entity_in: r.id, intent_in: question, intent_out: root });
    });
  }

  /** Cells changed: { changes: [{ m: a member, k: a column, to, was }] }. Gives the lines of these members and the numbers of the columns as they are now, and what was not done, each with why (`nos`) @param {any} site @param {string} tag @param {any} me @param {any} body */
  async function sheetEdit(site, tag, me, body = {}) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const list = Array.isArray(body.changes) ? body.changes : []; if (!list.length) throw new Say(Sx('SayThereIsNoChangeToSend', "There is no change to send"));
    if (list.length > most()) throw new Say(Sx('SayThatIsChangesAndAtMostGoAtOnceSendAPartOfThe5ivw', "That is {} changes, and at most {} go at once. Send a part of them first", list.length, most()));
    const before = await sheet(site, tag, me); if (!before || before.locked) throw new Refuse(Sx('SayThatIntentIsNotOpenToYou', "That {intent} is not open to you"));
    const cols = new Map(before.columns.map((/** @type {any} */ c) => [c.key, c])), rows = new Map(before.rows.map((/** @type {any} */ r) => [N(r.id), r])), nos = [], questions = [...cols.values()].filter(c => c.kind === 'intent' && c.may).map(c => N(c.key.slice(1))), marks = questions.length ? await asks(questions) : new Map();
    for (const x of list) {
      const c = cols.get(String(x.k)), r = rows.get(N(x.m));
      try {
        if (!c || !r || !c.may) throw not(); const cell = r.c[c.key], now = said(cell), id = N(c.key.slice(1)), to = c.is === 'marks' ? (x.to && x.to !== '0' ? '✓' : '') : String(x.to ?? '').replace(/\r/g, '').trim();
        if (cell && cell !== 1 && (cell.own || cell.s)) throw not(); if (x.was !== undefined && (c.is === 'marks' ? (N(x.was) ? '✓' : '') : String(x.was)) !== (c.is === 'marks' ? (now ? '✓' : '') : now)) throw new Say(Sx('SayItSaysSomethingElseByNow40fy', "It says something else by now: {}", now || '–')); if (to === now) continue;
        if (c.kind === 'entity') await place(site, me, r, id, to);
        else if (c.options) {
          const want = to.split(/\s+·\s+|\n|\t/).map(t => t.trim()).filter(Boolean).map(t => { const [o, other] = c.options.filter((/** @type {any} */ o) => o[1].toLowerCase() === t.toLowerCase()); if (other) throw new Say(Sx('SayTwoChoicesOfAreCalledGiveOneOfThemAnotherNam52x9', "Two choices of {} are called {}. Give one of them another name first", c.title, t)); if (!o) throw new Say(Sx('SayIsNoChoiceOf8ke5', "{} is no choice of {}", t, c.title)); return N(o[0]); });
          if (want.length > 1 && !c.many) throw new Say(Sx('SayChooseOneToGoOn', "Choose one to go on")); await chosen(site, me, r, id, [...new Set(want)], c.options.map((/** @type {any} */ o) => N(o[0])), before.id);
        } else await answer(site, me, r, id, ((marks.get(String(id)) || {}).inputs || ['text'])[0], to, before.id);
      } catch (e) { if (!(e instanceof Say || e instanceof Refuse)) throw e; nos.push({ m: x.m, k: x.k, no: e.message }); }
    }
    const after = await sheet(site, tag, me), of = new Set(list.map((/** @type {any} */ x) => N(x.m)));
    return { ok: true, nos: nos.length ? nos : undefined, rows: after.rows.filter((/** @type {any} */ r) => of.has(N(r.id))), columns: after.columns.map(({ key, count, sum }) => ({ key, count, sum })) };
  }
  return { sheetEdit };
};
module.exports.said = said;
