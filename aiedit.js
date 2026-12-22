// AI Edit (@AIEdit): from a post's dropdown, one of a member's models writes a new version of the post as they ask.
// What Mench is, in full: https://mench.com/about
'use strict';
// Shervin, 18 December 2026, 3:26 am: "On a given post, as a user who has at least one AI connected, I should be able to
// see an AI editing tool where I get a range of options, like 'Summarize this post' or 'Expand upon this post,' or
// others. I can type and tell the AI in a model box, 'Do this and do that to this post.' Then the AI would go and generate
// an updated version, where I get to review and decide that that becomes a reply to that in a way that iterates that. It
// keeps that intact."
//
// It spends tokens, so (his rule of 10 December): only at its member's own press, signed in on the site, never through a
// key, an agent or a loop; with their own key, on the model they choose (their Default AI unless they say another); within
// their budget and their guardrails (ai.js, aside); and what it took is written on the post that came of it.
//
// On the ledger, and nowhere else:
//   @AIEdit          an entry of a post's dropdown (11047), and the list of what can be asked: the users placed under it,
//                    in the ledger's order, each under its own name, picture and description (Summarize, Expand ...).
//                    What a model is told for each is the skill that references it (skills.js, about): an entry placed
//                    under @AIEdit with a skill of its own is asked for from that moment, and one with none is left out.
//   a new version    the post the model wrote (ai.js, kept): by the exact version that wrote it, limited to the member
//                    who asked, referencing @AIEdit, ending with what it took. It is their draft: nobody else reads it.
//   the reply        the member's own post, published by them through the window a post is always published through
//                    (/api/posts), after they read the new version and changed what they wanted: its words, a line that
//                    references @AIEdit and says what was asked and which model wrote it, and the post it answers.
// The post itself is never changed: a new version is a reply to it.
//
// What a model sends back is information: no @handle or #hashtag in it becomes a link, and nothing it says is carried out.
// A reference the member types into the new version before publishing is their own, as in any post.
const Sx = require('./say');                                   // what the server says in its own words: each text a user on the ledger
const skill = require('./skills').reads({ RewriteANoteAsAsked: { needs: 'to do, own words, words', may: 'title', both: true } });      // what a model is told, as the ledger has it
const { idsOf } = require('./born');
const { inert, oneLine, whole } = require('./apps/7663199');   // a text made safe to stand in a post: no sign in it references anything

const N = Number, POST_DROPDOWN = 11047;
const BORN = { app: 'AIEdit' };
const MOST = { read: 20000, say: 1000, out: 12000, hour: 30, title: 100 };
// What can be asked with one press, as it is first written: [the handle it is born with, its name, its picture, what it says of itself]
const OPTIONS = [
  ['AIEditSummarize', 'Summarize', 'far fa-compress', 'A short version that keeps the main points and leaves the rest out.'],
  ['AIEditExpand', 'Expand', 'far fa-expand', 'A longer version that explains each point of the post more fully.'],
  ['AIEditShorten', 'Shorten', 'far fa-scissors', 'The same post in fewer words, with nothing it says left out.'],
  ['AIEditSimplify', 'Simplify', 'far fa-child-reaching', 'The same post in plain words and short sentences.'],
  ['AIEditFixWriting', 'Fix Writing', 'far fa-spell-check', 'Spelling, grammar and punctuation set right, with the wording otherwise left as it is.'],
  ['AIEditFormal', 'More Formal', 'far fa-user-tie', 'The same post in a professional tone.'],
  ['AIEditCasual', 'More Casual', 'far fa-face-smile', 'The same post in a relaxed, friendly tone.'],
  ['AIEditBullets', 'Bullet Points', 'far fa-list-ul', 'The points of the post as a list, one point a line.'],
  ['AIEditActionItems', 'Action Items', 'far fa-list-check', 'What the post asks somebody to do, as a list, with who and by when where it says.'],
];
const APP = { handle: BORN.app, name: 'AI Edit', cover: 'far fa-wand-magic-sparkles',
  bio: 'On a post, for a member who connected an AI app: one of your models writes a new version of the post as you ask. Summarize it, expand it, or say what to do in your own words. You read the new version and change what you want, and it is published as your reply, so the post itself stays as it was.',
  under: [[POST_DROPDOWN, null]] };
const SPEC = { users: [{ ...APP }, ...OPTIONS.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [[BORN.app, i + 1]] }))], place: [] };

/* ---------- what needs no ledger ---------- */
// What the model is told and shown: { system, text }. The option's own words (`tell`), then the member's (`say`), or either alone
const askFor = (src, tell, say) => skill.both('RewriteANoteAsAsked', { 'to do': tell, 'own words': say, title: String(src.title || '').replace(/"/g, "'"), words: src.text });
// What came back, as words to stand in a post: the lines the model was told not to write taken off, no sign in it a reference
function versionOf(raw) {
  let s = whole(raw).replace(/^\s*```[a-z]*\n?/i, '').replace(/\n?```\s*$/, '').trim();
  s = s.replace(/^BEGIN\s*\n/, '').replace(/\nEND\s*$/, '').trim();
  const q = /^(["“])([\s\S]*)(["”])$/.exec(s); if (q && !/["“”]/.test(q[2])) s = q[2].trim();      // the whole of it in one pair of quotation marks
  return inert(s.slice(0, MOST.out)).trim();
}
// The line of the reply that says what it is: the entry, what was asked, and which model wrote it
const saidLine = (appHandle, asked, by) => '@' + String(appHandle).replace(/[^A-Za-z0-9_]/g, '') + ' ' + inert(oneLine([asked, by].filter(Boolean).join(', '), 160));

module.exports = ({ q, ai, pub, under, log = () => {} }) => {
  const { Say } = pub;
  let held = { at: 0, v: null };
  async function known() {
    if (held.v && Date.now() - held.at < 60000) return held.v;
    const at = await idsOf(q, [BORN.app]), v = { app: N(at[BORN.app.toLowerCase()]) || 0 };
    if (v.app) held = { at: Date.now(), v };
    return v;
  }
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayAIEditIsNotSetUpOnThisLedgerYet37so', "AI Edit is not set up on this ledger yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const pressed = new Map();                                 // the new versions a member asked for this hour
  const within = id => { const now = Date.now(), list = (pressed.get(id) || []).filter(t => now - t < 3600000); if (list.length >= MOST.hour) return false; if (pressed.size > 5000) pressed.clear(); pressed.set(id, [...list, now]); return true; };

  // The post to work on, as its member may read it: { id, hashtag, title, text, chars, cut }
  async function sourceOf(me, tag) {
    const t = String(tag || '').replace(/^#/, '').trim();
    const [p] = /^[A-Za-z0-9]{1,80}$/.test(t) ? await q(`SELECT b.id, b.hashtag, b.body, b.creator FROM mench.posts b WHERE lower(b.hashtag) = lower($1)`, [t]) : [];
    if (!p) throw new Say(Sx('SayThereIsNoPost1fme', "There is no post #{}", t.slice(0, 80)));
    const words = await ai.readAs(p, me);
    if (words === null || words === undefined) throw new Say(Sx('SayThatPostIsNotYoursToRead', "That post is not yours to read"));
    const all = whole(words).trim();
    if (all.length < 2) throw new Say(Sx('SayThatPostHasNoWordsToWorkOn', "That post has no words to work on"));
    return { id: N(p.id), hashtag: p.hashtag, title: oneLine(all.split('\n')[0].replace(/[@#]/g, ''), MOST.title), text: all.slice(0, MOST.read), chars: Math.min(all.length, MOST.read), cut: Math.max(0, all.length - MOST.read) };
  }
  // what can be asked, as the ledger lists it today: the sources under @AIEdit that a skill says what to tell a model for
  const optionsOf = async k => (await under(k.app)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || u.bio || '' }));
  const modelOf = async (me, to) => { const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIAppWithYourOwnKeyFirstItIsMadeWit0ra6', "Connect an AI app with your own key first: it is made with it")); return d; };

  // The window as it opens: the post, what can be asked, and who would write. Nothing is asked of a model, nothing is written
  async function open(site, me, body) {
    mayUse(me);
    const k = await ready(), src = await sourceOf(me, body.post), choices = await ai.modelChoices(me).catch(() => []), d = await ai.resolveModel(me, '').catch(() => null);
    return { ok: true, post: { hashtag: src.hashtag, title: src.title, chars: src.chars, tokens: Math.ceil(src.chars / 4), cut: src.cut }, options: await optionsOf(k),
      connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null, most: { say: MOST.say, hour: MOST.hour } };
  }
  // A new version: one question to the member's model, with their key. What came back is kept as a post by that model,
  // limited to the member; it is handed to them to read, with the line their reply will say it by.
  async function make(site, me, body) {
    mayUse(me);
    const k = await ready(), src = await sourceOf(me, body.post), d = await modelOf(me, body.to);
    const opt = body.option ? (await optionsOf(k)).find(o => o.id === N(body.option)) : null, tell = opt ? skill.about(opt.id) : '', say = oneLine(body.say, MOST.say);
    if (body.option && !opt) throw new Say(Sx('SayThatIsNotSomethingAIEditCanBeAskedOpenItAgai59ci', "That is not something AI Edit can be asked. Open it again"));
    if (!tell && say.length < 3) throw new Say(Sx('SayChooseWhatToDoWithThePostOrSayItInYourOwnWor3hhr', "Choose what to do with the post, or say it in your own words"));
    const [au] = await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [k.app]);
    const asked = opt ? opt.name : oneLine(say, 60);
    let version = '';
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => within(me.id), ...askFor(src, tell, say), limits: [';@' + me.id],
      title: Sx('Say53jh', "{}, {}: {}", au.name, asked, src.title || '-'), refs: [au.handle], reshape: raw => { version = versionOf(raw); return version; } });
    log('member ' + me.id + ' had #' + src.hashtag + ' written again (' + (opt ? '@' + opt.handle : 'in their own words') + ') as #' + made.hashtag);
    return { ok: true, text: version, draft: made.hashtag, by: made.by, reply: src.hashtag, line: saidLine(au.handle, asked, made.by && made.by.name) };
  }
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'open') return open(site, me, body);
    if (body.do === 'make') return make(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { act, sourceOf, MOST };
};
Object.assign(module.exports, { SPEC, BORN, OPTIONS, MOST, askFor, versionOf, saidLine, POST_DROPDOWN });
