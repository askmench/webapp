// @ts-check
// An icon for a thing by its name, where nobody chose a picture: by its words, and no AI is asked. What Mench is, in full: https://mench.com/about
'use strict';
/* Which words ask for which icon is no list of this file: the skill #SuggestAnIconForAName has them, a line for each icon, by the name Font Awesome has for it. One
   line more, "no picture", has the words that say nothing of how a thing looks. How a phrase is written is in apps/3901966.phrases.js. */
const { listOf, pattern, flat } = require('./3901966.phrases');
const KEY = 'SuggestAnIconForAName', NONE = 'no picture';
const skill = require('../skills').reads({ [KEY]: { lines: { [NONE]: '' } } });
require('../theirwords').stand(KEY);
let read = { said: '', none: new Set(), icons: /** @type {{ icon: string, re: RegExp | null }[]} */ ([]) };
// the lines as Mench has them now, made into patterns once for each change of the skill
function lists() {
  const said = skill.has(KEY) ? skill(KEY) : ''; if (said === read.said) return read;
  const lines = [...skill.entries(KEY)]; read = { said, none: new Set(lines.filter(([k]) => k === NONE).flatMap(([, l]) => listOf(l.words))), icons: lines.filter(([k]) => k !== NONE).map(([icon, l]) => ({ icon, re: pattern(listOf(l.words)) })) };
  return read;
}
/** The words of a name that say how the thing looks, in their order, and the icon the first of them asks for, as its classes: '' where none does @param {string} name @returns {{ words: string[], icon: string }} */
function iconFor(name) {
  const { none, icons } = lists(), all = flat(String(name || '')).split(/[^\p{L}\p{N}']+/u).filter(w => w.length > 1 && !/^\d+$/.test(w)), own = all.filter(w => !none.has(w)), words = own.length ? own : all;
  for (let i = 0; i < words.length; i++) { const rest = words.slice(i).join(' ') + ' ', hit = icons.find(x => x.re && x.re.test(rest)); if (hit) return { words, icon: 'far fa-' + hit.icon }; }
  return { words, icon: '' };
}
module.exports = { iconFor, KEY };
