// Rules: what the site decides by, said by intents on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* A rule is an intent that references the entity its kind goes by (@PaceRules: what Pace Report suggests by). Its title is its intention, and the words under it say why. Each
   line that begins with a reference is a link with a value, and says one thing:

     @BehindTheGoal >= 15     a measure, and what it is compared with. The rule holds where every such line does
     @PaidToTheChannel = Yes  or a field, and what it says, or (!= Yes) does not say: one that is empty says nothing
     @BasePrice -10%          what follows from it: so much less or more,
     @SendsPrices 1           or what it is set to,
     @LookAtTheListing        or the thing alone

   The code knows the measures, and what may follow, by the entities it is given (`when` and `does`), and none of the rules. Whoever changes a number in one, adds a line, writes
   one more or takes one away changes what the site does from then on, and no word of theirs is read for it. A line that means nothing here is said (`odd`), and a rule with
   one holds nowhere: better no suggestion than one that left out a condition. Whose rules hold is for the caller to say (`by`): the site's own, and those of whoever may change any intent (rights.js), never
   those of whoever happens to write one.

   A rule that names a space is that space's own, for what is its (`spaces`, the module of that name, for a caller that tells its spaces apart): it holds there where whoever runs that space wrote it, and nowhere
   else. What a space says itself comes before what holds for everybody, which is for the caller to do. */
const mench = require('../interactions');
const { MENTION } = require('../ids'), { LEADS } = require('../listorder'), UPDATE = require('../named')({ changed: 'ChangedByAnUpdate' });      // (apps/6287.updates.js)
const N = Number, low = v => String(v ?? '').trim().toLowerCase();
const COMPARED = /^(<=|>=|[<>=≤≥])\s*([-−]?\d{1,9}(?:\.\d{1,4})?)\s*%?$/, BY = /^([-+−])\s*(\d{1,4}(?:\.\d{1,2})?)\s*%$/, TO = /^(\d{1,9}(?:\.\d{1,2})?)\s*%?$/, WORDS = /^(=|!=|≠)\s*([\p{L}\p{N}].{0,80})$/u;
const IS = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b }, SAME = { '≤': '<=', '≥': '>=' };
const number = s => N(String(s).replace('−', '-'));

// One line of a rule read: a condition { key, op, n }, or { key, op, says } of a field that holds words, what follows { key, by | to }, or null where it says neither
const asked = (key, value) => { const m = COMPARED.exec(String(value ?? '').trim()); return m ? { key, op: SAME[m[1]] || m[1], n: number(m[2]) } : null; };
const saying = (key, value) => { const m = WORDS.exec(String(value ?? '').trim()); return m ? { key, op: m[1] === '=' ? '=' : '!=', says: m[2] } : null; };
const follows = (key, value) => { const v = String(value ?? '').trim(), by = BY.exec(v), to = TO.exec(v); return !v ? { key } : by ? { key, by: N(by[2]) * (by[1] === '+' ? 1 : -1) } : to ? { key, to: N(to[1]) } : null; };

/* The rules of a kind, the oldest first: [{ id, h, title, about, when, does, odd }]. `of`: the id of the entity they reference; `when` and `does`: Map(entity id → what the
   code calls it), and `words` the same of the fields that hold words; `by`: whose rules hold. With `spaces` each says which spaces it is of too ([] where it names none, and holds for everybody), and `by` whom it was written */
async function read(q, { of, when, words = new Map(), does, by, spaces = null }) {
  if (!of || !by.length) return [];
  const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: of, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, ...(spaces ? {} : { 'p.entity_creator': by.map(N) }) }, 'p.id, p.hashtag, p.body' + (spaces ? ', p.version, p.entity_creator AS creator' : ''), 'p.id');
  let all = [...new Map(rows.map(r => [N(r.id), r])).values()]; const its = new Map(), lines = (all.length ? await mench.links(q, { intent_in: all.map(r => N(r.id)), ...(spaces ? {} : { entity_type: MENTION }), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value' + (spaces ? ', entity_type AS type' : ''), LEADS('')) : [])
    .filter(l => !UPDATE.of(l.value));      // (an update of the site names what it changed, a kind of rules among it: a line of no rule)
  if (spaces) {
    const { byId } = await spaces.now(), ours = new Set(by.map(N)), ran = new Map();
    for (const r of all) {
      const named = [...new Set(lines.filter(l => N(l.intent_in) === N(r.id) && byId.has(N(l.entity_in))).map(l => N(l.entity_in)))], own = []; its.set(N(r.id), own);
      for (const id of named) { if (!ran.has(id)) ran.set(id, await spaces.ran(id)); if (ours.has(N(r.creator)) || ran.get(id)(N(r.creator), N(r.version))) own.push(id); }
      r.holds = named.length ? own.length > 0 : ours.has(N(r.creator));
    }
    all = all.filter(r => r.holds);
  }
  return all.map(r => {
    const text = String(r.body || '').split('\n').map(l => l.trim()), from = text.findIndex(l => l && l[0] !== '@'), end = text.findIndex((l, i) => i > from && l[0] === '@'), x = { id: N(r.id), h: r.hashtag, title: text[from] || '', about: text.slice(from + 1, end < 0 ? undefined : end).filter(Boolean).join(' '), when: [], does: [], odd: [], ...(spaces ? { spaces: its.get(N(r.id)), by: N(r.creator) } : {}) };
    for (const l of lines) if (N(l.intent_in) === x.id && (l.type === undefined || N(l.type) === MENTION)) {
      const id = N(l.entity_in), as = when.has(id) ? asked(when.get(id), l.value) : words.has(id) ? saying(words.get(id), l.value) : null, then = does.has(id) && !as ? follows(does.get(id), l.value) : null;
      if (as) x.when.push(as); else if (then) x.does.push(then); else if (when.has(id) || words.has(id) || does.has(id)) x.odd.push({ id, value: String(l.value ?? '') });
    }
    return x;
  }).filter(x => x.when.length || x.does.length || x.odd.length);
}
// Whether these measures fit one condition. A measure nobody knows fits none, and a field nobody filled says nothing
const fits = (c, is) => { const v = is[c.key] ?? null; return c.says !== undefined ? (low(v) === low(c.says)) === (c.op === '=') : v !== null && IS[c.op](v, c.n); };
// Whether a rule holds where these are the measures: every condition, each with what the measure is ({ key, op, n, is }), or null. `every`: a rule that asks for nothing holds everywhere, for a kind whose rules say themselves what they are for
function holds(rule, is, { every = false } = {}) {
  if (rule.odd.length || (!rule.when.length && !every) || !rule.does.length) return null;
  return rule.when.every(c => fits(c, is)) ? rule.when.map(c => ({ ...c, is: is[c.key] ?? null })) : null;
}
module.exports = { read, holds, fits, asked, saying, follows };
