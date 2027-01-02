// App 44403 on mench.com: New (@New, born @NewIdea). What a member began to write and has not published yet. What Mench is, in full: https://mench.com/about
'use strict';
/* It waits on Mench, for its writer alone and on every device of theirs, until it is published or put away. Each thing that is said of it is a link of its own (listed.js), and all of them have the same number, the draft's:

     its words      the value of one link. Of a new intent @Draft says them of its writer. Where it is about an intent, that one stands for its writer on the list that says what for:
                      @DraftOfAReply        what they answer to it
                      @DraftOfACorrection   why it is not right
                      @DraftOfAChange       what they changed of it
     its answers    of a poll, each of which becomes an intent of its own once it is published: what @DraftAnswer says of its writer, a link for each, in their order

   All five stand under @PrivateValues, so no list and no search shows what they say, and no other member, no program and no loop is told of it. The page keeps it while its writer writes (apps/44403.page.drafts.js): one link in place of the
   one before, and only where the words are others by then. */
const mench = require('../interactions'), together = require('../together'), born = require('../born'), pub = require('../publish');
const Sx = require('../say');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const MAY = require('../numbers')({ drafts: 'DraftsOfAMember', answers: 'AnswersToChooseFrom' }), N = Number;
const LISTS = { new: 'Draft', reply: 'DraftOfAReply', right: 'DraftOfACorrection', edit: 'DraftOfAChange', answer: 'DraftAnswer' }, ABOUT = ['reply', 'right', 'edit'];

module.exports = ({ pool, q, quiet = String }) => {
  const lists = async () => { const at = await born.idsOf(q, Object.values(LISTS)); return Object.fromEntries(Object.entries(LISTS).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); };
  const signedIn = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); };
  /** What is said of this member's drafts, the one written last first: [{ n: its number, link: the one with its words, for, of: the intent it is about, tag: its hashtag, text, answers: [its links], saved }] */
  async function kept(/** @type {Mench.Query} */ run, t, me) {
    const about = ABOUT.filter(k => t[k]), mine = { entity_type: INCLUDE, entity_out: me.id, alone: true };
    const words = [...await mench.links(run, { with: { c: 'id' }, ...mine, entity_in: t.new }, 'l.id, l.num, l.value, c.time'), ...(about.length ? await mench.links(run, { with: { c: 'id', p: 'intent_out' }, entity_type: LISTED, entity_in: me.id, entity_out: about.map(k => t[k]), intent_in: mench.NONE }, 'l.id, l.num, l.value, c.time, l.entity_out AS list, p.id AS of, p.hashtag AS tag') : [])];
    const answers = t.answer ? await mench.links(run, { with: { c: 'id' }, ...mine, entity_in: t.answer }, 'l.id, l.num, l.value, c.time', 'l.id') : [];
    return words.map(w => { const its = answers.filter(a => N(a.num) === N(w.num)), last = its.reduce((x, a) => (N(a.id) > N(x.id) ? a : x), w);
      return { n: N(w.num), link: N(w.id), for: about.find(k => t[k] === N(w.list)) || 'new', of: N(w.of) || 0, tag: w.tag || '', text: w.value || '', answers: its, at: N(last.id), saved: last.time }; }).sort((a, b) => b.at - a.at);
  }

  /** What this member began, the latest first: [{ id, for, of: the hashtag of the intent it is about, text, options, saved }] @param {any} me */
  async function drafts(me) {
    signedIn(me); const t = await lists(); if (!t.new) return { ok: true, drafts: [] };
    return { ok: true, drafts: (await kept(q, t, me)).slice(0, MAY.drafts).map(d => ({ id: String(d.n), for: d.for, of: d.tag, text: d.text, options: d.answers.map(a => a.value), saved: d.saved })) };
  }

  /** One kept, in place of what stood there (`id`), or put away (`remove`). body: { id, for, of: a hashtag, text, options } @param {{ id: number }} site @param {any} me @param {any} body */
  async function draftSave(site, me, body) {
    signedIn(me); const t = await lists(); if (!t.new) throw new pub.Say(Sx('SayDraftsAreNotSetUpOnThisMenchYet9eg6', "{Drafts} are not set up on this {Mench} yet"));
    const id = /^\d{1,18}$/.test(String(body.id || '')) ? N(body.id) : 0, text = String(body.text ?? '').replace(/\r/g, '').slice(0, pub.MOST.text), options = t.answer ? (Array.isArray(body.options) ? body.options : []).slice(0, MAY.answers).map(o => String(o).replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean) : [];
    if (!body.remove && !text.trim() && !options.length) throw new pub.Say(Sx('SayWriteSomethingFirst', "Write something first"));
    let what = ABOUT.includes(String(body.for)) && t[body.for] && !body.remove ? String(body.for) : 'new', of = 0; if (what !== 'new') { const [p] = /^#?[A-Za-z0-9]{1,55}$/.test(String(body.of || '')) ? await mench.intents(q, { named: String(body.of).replace(/^#/, '') }, 'id') : []; if (p) of = N(p.id); else what = 'new'; }
    return together(pool, async run => {
      const have = await kept(run, t, me), was = have.find(d => d.n === id), stood = was ? was.answers : [], back = [], add = [];
      if (body.remove) { if (was) back.push(was.link, ...stood.map(a => N(a.id))); }
      else {
        if (!was && have.length >= MAY.drafts) throw new pub.Say(Sx('SayYouHaveDraftsPublishOrDeleteOneFirst57i0', "You have {} {drafts}. Publish or delete one first", MAY.drafts));
        const n = was ? was.n : Math.max(0, ...have.map(d => d.n)) + 1, same = !!was && was.for === what && was.of === of;
        if (!same || was.text !== text) { add.push({ ...(what === 'new' ? { type: INCLUDE, entity_in: t.new, entity_out: me.id } : { type: LISTED, entity_in: me.id, entity_out: t[what], intent_out: of }), num: n, value: text || null, ...(same ? { replaces: was.link } : {}) }); if (was && !same) back.push(was.link); }
        let i = 0; while (i < stood.length && i < options.length && stood[i].value === options[i]) i++;      // (the answers stand in the order they were written in: from the first that is another on, they are written anew)
        back.push(...stood.slice(i).map(a => N(a.id))); add.push(...options.slice(i).map(value => ({ type: INCLUDE, entity_in: t.answer, entity_out: me.id, num: n, value }))); body = { id: String(n) };
      }
      if (back.length) await mench.takeBack(run, site.id, me.id, back); if (add.length) await mench.writeAll(run, site.id, me.id, add);
      return { ok: true, ...(body.remove ? {} : { id: body.id }), interactions: back.length + add.length };
    });
  }
  const draftUnread = e => { if (e instanceof pub.Say) throw e; console.error('[ai] a draft was not read: ' + quiet(e)); return { ok: true, none: 'error', things: [], intents: [] }; };      // what an AI model was to read of one, where it could not
  return { drafts, draftSave, draftUnread };
};
Object.assign(module.exports, { LISTS });
