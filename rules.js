// Rules: what the site decides by, said by intents on the ledger. What Mench is, in full: https://mench.com/about
'use strict';
/* A rule is an intent that references the entity its kind goes by (@PaceRules: what Pace Report suggests by). Its title is its intention, and the words under it say why. Each
   line that begins with a reference is a link with a value, and says one thing:

     @BehindTheGoal >= 15     a measure, and what it is compared with. The rule holds where every such line does
     @BasePrice -10%          what follows from it: so much less or more,
     @SendsPrices 1           or what it is set to,
     @LookAtTheListing        or the thing alone

   The code knows the measures, and what may follow, by the entities it is given (`when` and `does`), and none of the rules. Whoever changes a number in one, adds a line, writes
   one more or takes one away changes what the site does from then on, and no word of theirs is read for it. A line that means nothing here is said (`odd`), and a rule with
   one holds nowhere: better no suggestion than one that left out a condition. Whose rules hold is for the caller to say (`by`): the site's own and an administrator's, never
   those of whoever happens to write one. */
const { MENTION } = require('./ids'), { LEADS } = require('./ledgerorder');
const N = Number;
const COMPARED = /^(<=|>=|[<>=≤≥])\s*([-−]?\d{1,9}(?:\.\d{1,4})?)\s*%?$/, BY = /^([-+−])\s*(\d{1,4}(?:\.\d{1,2})?)\s*%$/, TO = /^(\d{1,9}(?:\.\d{1,2})?)\s*%?$/;
const IS = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b }, SAME = { '≤': '<=', '≥': '>=' };
const number = s => N(String(s).replace('−', '-'));

// One line of a rule read: a condition { key, op, n }, what follows { key, by | to }, or null where it says neither
const asked = (key, value) => { const m = COMPARED.exec(String(value ?? '').trim()); return m ? { key, op: SAME[m[1]] || m[1], n: number(m[2]) } : null; };
const follows = (key, value) => { const v = String(value ?? '').trim(), by = BY.exec(v), to = TO.exec(v); return !v ? { key } : by ? { key, by: N(by[2]) * (by[1] === '+' ? 1 : -1) } : to ? { key, to: N(to[1]) } : null; };

/* The rules of a kind, the oldest first: [{ id, h, title, about, when, does, odd }]. `of`: the id of the entity they reference; `when` and `does`: Map(entity id → what the
   code calls it); `by`: whose rules hold */
async function read(q, { of, when, does, by }) {
  if (!of || !by.length) return [];
  const rows = await q(`SELECT p.id, p.hashtag, p.body FROM mench.links m JOIN mench.intents p ON p.id = m.intent_in
    WHERE m.entity_in = $1 AND m.type = ${MENTION} AND m.entity_out IS NULL AND m.intent_out IS NULL AND p.creator = ANY($2::bigint[]) ORDER BY p.id`, [of, by.map(N)]);
  const all = [...new Map(rows.map(r => [N(r.id), r])).values()], lines = all.length ? await q(`SELECT intent_in, entity_in, value FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND type = ${MENTION} AND entity_in IS NOT NULL
    AND entity_out IS NULL AND intent_out IS NULL ORDER BY ${LEADS('')}`, [all.map(r => N(r.id))]) : [];
  return all.map(r => {
    const words = String(r.body || '').split('\n').map(l => l.trim()), from = words.findIndex(l => l && l[0] !== '@'), end = words.findIndex((l, i) => i > from && l[0] === '@'), x = { id: N(r.id), h: r.hashtag, title: words[from] || '', about: words.slice(from + 1, end < 0 ? undefined : end).filter(Boolean).join(' '), when: [], does: [], odd: [] };
    for (const l of lines) if (N(l.intent_in) === x.id) {
      const id = N(l.entity_in), as = when.has(id) ? asked(when.get(id), l.value) : null, then = does.has(id) && !as ? follows(does.get(id), l.value) : null;
      if (as) x.when.push(as); else if (then) x.does.push(then); else if (when.has(id) || does.has(id)) x.odd.push({ id, value: String(l.value ?? '') });
    }
    return x;
  }).filter(x => x.when.length || x.does.length || x.odd.length);
}
// Whether a rule holds where these are the measures: every condition, each with what the measure is ({ key, op, n, is }), or null. A measure nobody knows fits no condition
function holds(rule, is) {
  if (rule.odd.length || !rule.when.length || !rule.does.length) return null;
  const met = rule.when.map(c => ({ ...c, is: is[c.key] ?? null }));
  return met.every(c => c.is !== null && IS[c.op](c.is, c.n)) ? met : null;
}
module.exports = { read, holds, asked, follows };
