// 11716751 on mench.com: Every Side (@EverySide). A question that people see differently: the views on it side by side, each with who holds it and why. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @EverySide is such a question. The views on it are the intents it leads to, and those that answer it and reference @OneOfTheViews, whoever wrote them: each is an intent like any other, so it is answered,
   corrected and shared as one.
   Whoever holds a view says so by a link of the type Choose from themselves to that view, made in the question, and its value is why. They hold one view on a question at a time: another takes its place, in one interaction that
   names the one before, so who changed their mind stands in the history. Who holds what, and why, is there for whoever may read the question. That is what such a question is for, and the window says it before anybody holds one.
   Nobody is told which view is right, and nothing is added up but how many hold each. */
const Sx = require('../say');
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { CHOOSE, REPLY, NEXT, MENTION } = require('../ids');
const { inert, oneLine } = require('./7663199'), { laid: wired } = require('./7775451');      // (wired: the words of an intent apart from the lines that only say what it has to do with)
const N = Number, low = v => String(v || '').trim().replace(/^#/, '').toLowerCase(), MAY = require('../numbers')({ views: 'ViewsOnAQuestion', shown: 'PeopleShownOfAView', why: 'CharactersInWhyAViewIsHeld', title: 'CharactersInAName' });

/** The views in the order they stand: most of those who hold one first, and of two alike the one that stood there first; the reader's own is no further up for being theirs @param {any[]} views @param {any[]} holds */
function laid(views, holds) {
  const by = new Map(views.map(v => [N(v.id), []])); for (const h of holds) if (by.has(N(h.view))) by.get(N(h.view)).push(h);
  return views.map((v, i) => ({ v, i, holders: by.get(N(v.id)) })).sort((a, b) => b.holders.length - a.holders.length || a.i - b.i).map(({ v, holders }) => ({ ...v, n: holders.length, holders: holders.sort((a, b) => Number(!!b.why) - Number(!!a.why) || N(b.id) - N(a.id)) }));
}

/** @param {any} at what the server hands over: `read`: an intent as this reader may open it, or null; `cards`: intents shaped for who reads them; `readable`, `unheard`: who may read an intent, and whom a reader has silenced, as SQL; `write`: an intent written as it is in the window New; `guard`: refuses what nobody may say here */
module.exports = ({ q, pool, pub, readable, unheard, cards, write, guard, log = () => {} }) => {
  const { Say, Refuse } = pub;
  const marks = () => born.idsOf(q, ['EverySide', 'OneOfTheViews']), person = u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' });
  /** The question itself, where this reader may open it @param {string} tag @param {any} me */
  async function question(tag, me) { const at = await marks(), [p] = at.everyside ? await mench.intents(q, { named: low(tag), if: readable(me) }, 'p.id, p.hashtag, p.entity_creator AS creator') : []; return p && (await mench.links(q, { intent_in: p.id, entity_in: at.everyside, entity_type: MENTION }, 'l.id', '', 1)).length ? p : null; }
  async function views(id, me) {
    const at = await marks(), theirs = await unheard(me), leads = await mench.links(q, { with: { p: 'intent_out' }, intent_in: id, entity_type: NEXT, if: readable(me) + theirs }, 'p.id', 'l.num NULLS LAST, l.id', MAY.views);
    const says = at.oneoftheviews ? await mench.links(q, { with: { p: 'intent_in' }, intent_out: id, entity_type: REPLY, if: `${readable(me)}${theirs} AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_type = ${MENTION} AND m.entity_in = ${N(at.oneoftheviews)})` }, 'p.id', 'l.id', MAY.views) : [];
    return [...new Set([...leads, ...says].map(r => N(r.id)))].slice(0, MAY.views);
  }
  /** What the page of such a question shows: { views: [{ tag, title, words, by, n, holders: [{ handle, name, cover, why, mine }] }], mine, people } @param {any} me @param {number} id */
  async function of(me, id) {
    const ids = await views(id, me), shown = ids.length ? (await cards(ids, me)).filter(Boolean) : [], theirs = await unheard(me, 'l.entity_in');
    const visible = ids.map(i => shown.find(c => N(c.id) === i)).filter(Boolean);
    const holds = visible.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: id, intent_out: visible.map(c => N(c.id)), entity_type: CHOOSE, ...(theirs ? { if: theirs.replace(/^ AND /, '') } : {}) }, 'l.id, l.intent_out AS view, l.value AS why, u.id AS who, u.handle, u.name, u.cover') : [], mine = me ? holds.find(h => N(h.who) === N(me.id)) : null;
    const list = laid(visible.map(c => ({ id: c.id, tag: c.hashtag, title: c.title, words: wired(c.text || '').words.trim(), by: c.author ? person(c.author) : null })), holds);
    return { views: list.map(v => ({ ...v, holders: v.holders.slice(0, MAY.shown).map(h => ({ ...person(h), why: h.why || '', mine: (!!me && N(h.who) === N(me.id)) || undefined })) })), people: holds.length, mark: ((await mench.entities(q, { id: (await marks()).everyside }, 'handle'))[0] || {}).handle, mine: mine ? { tag: (list.find(v => N(v.id) === N(mine.view)) || {}).tag, why: mine.why || '' } : undefined, why: MAY.why };
  }
  /** Written by whoever is signed in: { do: 'hold', question, view, why } | { do: 'leave', question } | { do: 'add', question, title, words, hold, why } @param {any} site @param {any} me @param {any} b */
  async function act(site, me, b) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const p = await question(b.question, me); if (!p) throw new Say(Sx('SayThatQuestionIsNoLongerThereOrIsNotOpenToYou6w9c', "That question is no longer there, or is not open to you"));
    const why = inert(oneLine(b.why, MAY.why)); if (why) await guard(me, why);
    if (b.do === 'leave') return together(pool, async run => { const [had] = await mine(run, p, me); if (had) await mench.takeBack(run, site.id, me.id, had.id); return { ok: true }; });
    let view = null;
    if (b.do === 'add') {
      const title = oneLine(b.title, MAY.title), words = String(b.words || '').trim(), all = await views(p.id, me); if (title.length < 3) throw new Say(Sx('SaySayTheViewInALine', "Say the view in a line")); if (all.length >= MAY.views) throw new Say(Sx('SayViewsStandOnItAlreadyWhichIsAsManyAsOneQuest1m4q', "{} views stand on it already, which is as many as one question takes", MAY.views));
      const [mark] = await mench.entities(q, { id: (await marks()).oneoftheviews }, 'handle'), done = await write(site, me, { text: [title, ...(words ? ['', words] : []), '', '+#' + p.hashtag, '@' + mark.handle].join('\n') }); if (!b.hold) return { ok: true, tag: done.hashtag };
      [view] = await mench.intents(q, { named: done.hashtag }, 'id, hashtag, version');
    } else if (b.do === 'hold') { const ids = await views(p.id, me); [view] = ids.length ? await mench.intents(q, { named: low(b.view), id: ids }, 'id, hashtag, version') : []; }
    if (!view) throw new Say(Sx('SayThatViewIsNoLongerThere', "That view is no longer there")); const v = view;
    return together(pool, async run => {
      const [had] = await mine(run, p, me); if (had && N(had.view) === N(v.id) && (had.why || '') === why) return { ok: true, tag: v.hashtag };
      await mench.write(run, site.id, me.id, CHOOSE, { entity_in: me.id, intent_in: p.id, intent_out: v.id, num: N(v.version), value: why, ...(had ? { replaces: had.id } : {}) }); log('member ' + me.id + ' holds view ' + v.id + ' on ' + p.id); return { ok: true, tag: v.hashtag };
    });
  }
  const mine = (run, p, me) => mench.links(run, { intent_in: p.id, entity_in: me.id, entity_type: CHOOSE, intent_out: mench.SOME }, 'l.id, l.intent_out AS view, l.value AS why', 'l.id DESC', 1);
  return { of, act, mark: async () => N((await marks()).everyside) || 0 };
};
module.exports.laid = laid;
