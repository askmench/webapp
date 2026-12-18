// Send Preview (@SendPreview): before a post that asks an AI is published, its writer sees who would answer, what each
// would be sent and what that is taken to cost, and may leave a post of their context out of that one post.
//
// Shervin, 18 December 2026, picked from the context control list: "Before
// publishing a post that asks an AI: see what each model will be told, the tokens and the estimated cost, with a switch
// per item for that post".
//
// On the ledger:
//
//   @SendPreview        the feature: its name is the button's and the window's. A feature of context management, under
//                       Assemble Context (contextmap.js), so the About page lists it by itself
//   @AIContextLeftOut   a hidden type of link, a view: the member at a post of their context, its number the post of
//                       theirs it is left out for. Written as that post is published, from what they switched off in the
//                       preview. It holds for the answers to that one post and for nothing else (brief.js, leftOutFor).
//                       It is not a reference in the post: a post that named what it leaves out would publish the names
//                       of its writer's memories to everyone who reads it
//
// Previewing asks no model, spends no token and writes nothing: the draft's references are read from its words, as
// publishing reads them, and the ledger is read as an answer would read it (ai.js, previewDraft). A size in tokens is the
// characters divided by four, and says so; a cost is that size at the model's list price on the ledger, and says so.
'use strict';
const N = Number;

const PREVIEW = { handle: 'SendPreview', name: 'Send Preview', cover: 'far fa-eye', under: [['ContextAssemble', 4]],
  bio: 'Before you publish a post that asks an AI: which models would answer, what each would be sent beyond your words, how large that is and what it is taken to cost at list price. A post of your own context can be left out of that one post. No AI is asked and nothing is written until you publish.' };
const OUT = { handle: 'AIContextLeftOut', name: 'AI Context Left Out', cover: 'far fa-eye-slash', under: [['Views'], ['HiddenTransaction']],
  bio: 'A post of AI context its member left out for one post of theirs, in Send Preview: a link from the member at the post of context, its number the post it is left out for. The answers to that one post are not told it. One of the hidden types.' };
const BORN = { preview: 'sendpreview', out: 'aicontextleftout' };
// what the ledger is asked to hold, in the shape registry.model() takes: written once, as @Shervin
const SPEC = { users: [{ ...PREVIEW }, { ...OUT }] };
const CHARS_A_TOKEN = 4;                                     // a size in tokens is said as about this many characters each: no model is asked to count
const OUT_MOST = 40;                                         // as many posts of context as one post leaves out
const tokensOf = chars => Math.ceil(N(chars || 0) / CHARS_A_TOKEN);

/* What a draft references, from what the parser made of its words (publish.js, parse). Pure.
     mention   the types of link that name a user (the kinds an AI app is asked by)
     replies   the types that say the post answers another; next: the type that says it leads on to another
     limits    the types that limit who reads a post
   → { mentions (users named, as an AI app is), users (every user referenced), posts (every post referenced), replies,
       leads, limits (as brief.js compares them: 'type:user:post', sorted, joined by spaces) } */
function refsOf(parsed, { mention = [], replies = [], next = 0, limits = [] } = {}) {
  const out = { mentions: [], users: [], posts: [], replies: [], leads: [], limits: '' }, lim = new Set(), put = (list, id) => { if (id && !list.includes(id)) list.push(id); };
  for (const r of (parsed && parsed.refs) || []) {
    if (!r || r.creates || !r.as || !r.node) continue;
    const id = N(r.node.id), type = N(r.as.id); if (!id) continue;
    if (limits.map(N).includes(type)) lim.add(type + ':' + (r.sign === '@' ? id : '') + ':' + (r.sign === '#' ? id : ''));
    if (r.sign === '@') { put(out.users, id); if (mention.map(N).includes(type)) put(out.mentions, id); }
    else if (r.sign === '#') { put(out.posts, id); if (replies.map(N).includes(type)) put(out.replies, id); else if (type === N(next)) put(out.leads, id); }
  }
  out.limits = [...lim].sort().join(' ');
  return out;
}
// the posts a member asked to leave out, as ids: whole positive numbers, each once, forty at the most
const withoutOf = list => [...new Set((Array.isArray(list) ? list : []).map(x => (/^\d{1,18}$/.test(String(x)) ? N(x) : 0)).filter(x => Number.isSafeInteger(x) && x > 0))].slice(0, OUT_MOST);
// the parts of a question, added up: { chars, tokens }. A part counted in tokens alone (a picture) adds its tokens
const sumOf = parts => { let chars = 0, extra = 0; for (const p of parts || []) { chars += N(p.chars) || 0; if (p.chars === undefined) extra += N(p.tokens) || 0; } return { chars, tokens: tokensOf(chars) + extra }; };

/* The part that writes the ledger, handed what it needs from ai.js:
     q, idsOf       a read, and the ids of users by the handles they were born with
     brief          what an AI is told (brief.js): kinds, postsOf, SWITCHED */
const previewOf = ({ q, idsOf, brief, log = () => {} }) => {
  // the posts of context that are a member's own to leave out: their own, those they saved, what a pack leads to
  async function mineOf(site, me) {
    const K = await brief.kinds(), ids = new Set();
    for (const kind of Object.values(K)) for (const r of await brief.postsOf(me, kind, { site }, 300)) if (brief.SWITCHED.has(r.from)) ids.add(N(r.id));
    return ids;
  }
  // As a post is published: what its writer left out for it, written before any AI is asked. Only by a member signed in
  // on the site, for a post of their own, and only for posts of context that are theirs to switch. Returns how many links.
  async function leaveOut(site, me, post, list) {
    const ids = withoutOf(list); if (!ids.length || !me || !me.id || me.viaKey || me.viaLoop || !post || !N(post.id)) return 0;
    const type = (await idsOf(q, [BORN.out]))[BORN.out]; if (!type) return 0;
    const [p] = await q(`SELECT creator FROM mench.posts WHERE id = $1`, [N(post.id)]); if (!p || N(p.creator) !== me.id) return 0;
    const mine = await mineOf(site, me), had = new Set((await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND num = $3 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL`, [type, me.id, N(post.id)])).map(r => N(r.post_out)));
    let n = 0;
    for (const id of ids) if (mine.has(id) && !had.has(id)) { await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6)`, [site.id, me.id, type, me.id, id, N(post.id)]); n++; }
    if (n) log('member ' + me.id + ' left ' + n + ' of their posts of context out of one post');
    return n;
  }
  return { leaveOut, mineOf };
};

module.exports = Object.assign(previewOf, { SPEC, BORN, PREVIEW, OUT, CHARS_A_TOKEN, OUT_MOST, tokensOf, refsOf, withoutOf, sumOf });
