// What an intent would be answered with (apps/7724804.page.js): before an intent that asks an AI model is published, its writer sees in one row what each
// model will be told of the entities it references, and on the button what that is taken to cost. What Mench is, in full: https://mench.com/about
//
// Previewing asks no model, spends no token and writes nothing: the draft's references are read from its words, as publishing reads them, and
// Mench is read as an answer would read it (apps/44403.ai.js, previewDraft; apps/7723776.context.js). A size in tokens is the characters divided by four; a cost is that
// size at the model's list price on Mench.
'use strict';
const SIZE = require('../numbers')({ token: 'CharactersInAToken' });
const N = Number;                         // a size in tokens is said as about this many characters each: no model is asked to count
const tokensOf = chars => Math.ceil(N(chars || 0) / SIZE.token);

/* What a draft references, from what the parser made of its words (publish.js, parse). Pure.
     mention   the types of link that name an entity (the kinds an AI app is asked by)
     replies   the types that say the intent answers another; asking: those of them that ask its writer again; next: the type that says it leads on to another
     limits    the types that limit who reads an intent
   → { mentions (entities named, as an AI app is), entities (every entity referenced), links (the same, each with the type of its link: [[type, id]]), intents (every intent referenced), replies, asking,
       leads, limits (as readers.js compares them: 'type:entity:intent', sorted, joined by spaces) } */
function refsOf(parsed, { mention = [], replies = [], asking = replies, next = 0, limits = [], work = [] } = {}) {      // work: the links that give an intent's work to somebody, who reads it
  const out = { mentions: [], entities: [], links: [], intents: [], replies: [], asking: [], leads: [], limits: '', work: [] }, lim = new Set(), put = (list, id) => { if (id && !list.includes(id)) list.push(id); };
  for (const r of (parsed && parsed.refs) || []) {
    if (!r || r.creates || !r.as || !r.node) continue;
    const id = N(r.node.id), type = N(r.as.id); if (!id) continue;
    if (limits.map(N).includes(type)) lim.add(type + ':' + (r.sign === '@' ? id : '') + ':' + (r.sign === '#' ? id : ''));
    if (r.sign === '@') { put(out.entities, id); out.links.push([type, id]); if (mention.map(N).includes(type)) put(out.mentions, id); if (work.map(N).includes(type)) put(out.work, id); }
    else if (r.sign === '#') { put(out.intents, id); if (asking.map(N).includes(type)) put(out.asking, id); if (replies.map(N).includes(type)) put(out.replies, id); else if (type === N(next)) put(out.leads, id); }
  }
  out.limits = [...lim].sort().join(' ');
  return out;
}
// the parts of a question, added up: { chars, tokens }. A part counted in tokens alone (a picture) adds its tokens
const sumOf = parts => { let chars = 0, extra = 0; for (const p of parts || []) { chars += N(p.chars) || 0; if (p.chars === undefined) extra += N(p.tokens) || 0; } return { chars, tokens: tokensOf(chars) + extra }; };
module.exports = { tokensOf, refsOf, sumOf };
