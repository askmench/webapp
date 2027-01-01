// App 10957 on mench.com: Superpowers (@Superpowers). What an intent becomes by what it references, and who may make it that. What Mench is, in full: https://mench.com/about
'use strict';
/* Some intents are more than what they say, by a line that references one entity: a skill or a rule guides the AI models, a loop runs by itself, and a tree that begins with @Start is a form. Each of those is a key action of its own
   (rights.js), and it is asked here, of every text, whichever app or agent wrote it down for the member:

     @MayWriteSkills   a line that is @Skill, @Skills or one of the rules (kindIn, apps/7723776.guides.js). What is kept to a space (;@) is written by whoever runs that space or was given @MayTeachGenie in it, too: it says what Genie
                       tells and does there
     @MayStartLoops    a line that begins with @Loops: its times stand behind it, or what starts it stands on the next one. A loop says what it does as a skill does, and that it is one as well (@Skill) asks nothing more
     @MayMakeForms     a reference to @Start

   What an intent was already it stays: whoever wrote a skill before changes its words, given that or not. And it is asked of people alone: what an AI model writes for somebody is in force once they say yes to it, which is asked there
   (apps/7704290.js), and what a connection brings in is what it was where it came from */
const Mench = require('../engine/mench'), { kindIn } = require('./7723776.guides'), { shut } = require('../rights'), spaces = require('../spaces');
const N = Number, ACTION = { skill: 'MayWriteSkills', rule: 'MayWriteSkills', loop: 'MayStartLoops', form: 'MayMakeForms' }, TEACHES = 'MayTeachGenie';

/** What a text is besides its words: of skill, rule, loop and form each that it is. Pure @param {string} body as Mench holds it @param {Record<string, number[]>} kinds @param {number} start the number of @Start */
const marksOf = (body, kinds, start) => {
  const out = new Set(); for (const line of String(body || '').split('\n')) { const x = kindIn(line, kinds), l = /^\s*@(\d+)(?![A-Za-z0-9_])/.exec(line); if (x) out.add(x.kind); if (l && (kinds.loop || []).includes(N(l[1]))) out.add('loop'); }
  if (out.has('loop')) out.delete('skill');
  if (start && new RegExp('(^|[^A-Za-z0-9_@])@' + start + '(?![A-Za-z0-9_])').test(String(body || ''))) out.add('form');
  return [...out].filter(k => Object.hasOwn(ACTION, k));
};

/* q, born   as elsewhere.  kinds()  what makes an intent each of them (guides.kinds).  can(id, action)  may this member, by themselves or through what acts for them?  people(ids)  which of these are people
   teaches(id, places)   does this member say what Genie tells in one of these? */
module.exports = ({ q, born, kinds, can, people, teaches = async () => false }) => {
  const mench = require('../interactions');
  const start = async () => N(await born.idOf(q, 'Start')) || 0;
  /** Why this member may not write these words, or '' @param {any} run @param {{ me: any, parsed?: any, body?: string, edit?: any }} x the words as they were read (publish.js, parse), or as Mench holds them; and the intent they change */
  async function refusal(run, { me, parsed, body = parsed ? Mench.canonical(parsed, s => (s.node ? s.node.id : s.name)) : '', edit = null }) {
    if (!me || !/@\d/.test(body)) return '';
    const k = await kinds(), at = await start(), all = marksOf(body, k, at); if (!all.length) return '';
    const [was] = edit ? await mench.intents(run || q, { id: N(edit) }, 'body') : [], had = was ? marksOf(was.body, k, at).map(x => ACTION[x]) : [], asks = [...new Set(all.map(x => ACTION[x]))].filter(a => !had.includes(a));
    if (!asks.length || !(await people([N(me.id)])).has(N(me.id))) return '';
    const kept = [...String(body).matchAll(/^\s*;@(\d+)(?![A-Za-z0-9_])/gm)].map(m => N(m[1]));
    for (const a of asks) { const there = a === ACTION.skill ? kept : []; if (!(await can(me.id, a)) && !(there.length && await teaches(N(me.id), there))) { const at = there.filter(id => spaces.held().byId.has(id)); return at.length ? shut(me, [TEACHES, a], at) : shut(me, a); } }      // (of a skill kept to a space the smaller of the two is what was missing)
    return '';
  }
  /** Does any of these references (publish.js, preview) make an intent one of them? So a text that is being typed is read for it only then @param {any[]} refs */
  async function near(refs) { const ids = new Set((refs || []).filter(r => r.sign === '@' && r.id).map(r => N(r.id))); if (!ids.size) return false; const k = await kinds(); return ids.has(await start()) || [...k.skill, ...k.rule, ...k.loop].some(id => ids.has(id)); }
  return { refusal, near };
};
Object.assign(module.exports, { marksOf, ACTION });
