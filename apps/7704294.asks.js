// App 7704294 on mench.com, Genie AI: everything a guest asks for in one message.
// What Mench is, in full: https://mench.com/about
/* "Can we come at 11, and where do we park?" is two things, and each has a skill of its own. So a message is read in two questions:

       what they ask for    each thing by itself, the line of the tree of what guests want that says it, and which of the known things an answer needs. It is asked of the cheapest version of the
                            same AI model that is good enough for a light intent (apps/3467924.js feature, `light`), and is told the end of the conversation, the tree, and the names of what is known:
                            no value of any of it
       the answer           one to all of it, from the skills that answer these wants and the few nearest to them, and from the facts that were named, before any other. So it is told a part of
                            what it would be told without the first question, and its answer names a skill for each thing

   Where the first question is not answered, or cannot be read, the second is told everything there is, and finds what they ask for itself. What came of the first is kept as any use of an AI is, and the
   reading replies to it (+#): so what one answer cost is both. */
'use strict';
const { rank } = require('./7723776.context');
const Sx = require('../say');
const skill = require('../skills').reads({ FindWhatAGuestAsksFor: { needs: 'asked', may: 'space, known', lists: { 'turns?': 'gap?, guest?, who?, time?, words', wants: 'number, name, says?' }, holds: ['"asks"', '"says"', '"want"', '"facts"'], both: true } });
const MOST = require('../numbers')({ asks: 'ThingsAGuestAsksAtOnce', others: 'SkillsBesideThoseAsked', before: 'CharactersReadToFindWhatIsAsked', talk: 'CharactersOfAConversationOnceSorted', facts: 'CharactersOfFactsOnceSorted' });
const N = Number, one = (v, most) => String(v ?? '').replace(/[\u200b\u2060]/g, '').replace(/\s+/g, ' ').trim().slice(0, most), low = v => one(v, 160).toLowerCase(), list = v => (Array.isArray(v) ? v : []);

/** The one JSON object in what an AI model answered, or null @param {any} raw */
function objectOf(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  let j = null; try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { return null; } return j && typeof j === 'object' && !Array.isArray(j) ? j : null;
}
/** The first question. turns: the last of the conversation, as they are told; wants: the lines of the tree, each { number, name, says }; known: the names of what is known
    @param {{ space?: string, turns?: any[], asked: string, wants: any[], known?: string[] }} x */
const ready = () => skill.has('FindWhatAGuestAsksFor');      // whether somebody who may said yes to it
const asking = ({ space = '', turns = [], asked, wants, known = [] }) => skill.both('FindWhatAGuestAsksFor', { space, turns, asked, wants, known: known.join('\n') });
/** What it found: { asks: [{ says, want: the line of the tree that says it, or null }], facts: the names it gave, as they are told }, or null where that cannot be read. A message that asks for nothing has no asks
    @param {any} raw @param {any[]} tree @param {string[]} [names] */
function found(raw, tree, names = []) {
  const j = objectOf(raw); if (!j || !Array.isArray(j.asks)) return null;
  const at = new Map(tree.map(w => [w.n, w])), known = new Map(names.map(n => [low(n), n]));
  const asks = j.asks.map(a => { const want = at.get(one(a && a.want, 20).replace(/\.$/, '')) || null; return { says: one(a && a.says, 200) || (want ? want.name : ''), want }; }).filter(a => a.says).slice(0, MOST.asks);
  return { asks, facts: [...new Set(list(j.facts).map(f => known.get(low(f))).filter(Boolean))] };
}
/** The skills an answer is written from: those that answer what was asked for, and the nearest to it of all others @param {any[]} all @param {any[]} asks @param {Map<any, any>} answers @param {string} about */
function chosen(all, asks, answers, about) {
  const its = new Set(asks.map(a => a.want && answers.get(a.want.id)).filter(Boolean).map(a => N(a.skill.id))), rest = all.filter(s => !its.has(N(s.id)));
  const near = new Set(rank(about, rest.map(s => ({ id: N(s.id), title: s.name, text: [s.name, s.when, s.how].join('\n') }))).slice(0, MOST.others).map(r => N(r.doc.id)));
  return [...all.filter(s => its.has(N(s.id))), ...rest.filter(s => near.has(N(s.id)))];
}
/** What was asked for, as it is kept: a line each. Where it is nothing, that is said */
const said = f => (f.asks.length ? f.asks.map((a, i) => (i + 1) + '. ' + a.says).join('\n') : Sx('SayNothingIsAskedFor3ifv', "Nothing is asked for."));
module.exports = { MOST, objectOf, ready, asking, found, chosen, said };
