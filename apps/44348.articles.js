// App 44348 on mench.com: Documents (@Documents). An article that many write together: a page about a city, a law or anything else, made of short intents. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @WrittenTogether, each on a line of its own, and what it is about, is an article: @WrittenTogether, @Vancouver. It leads to its parts, each an intent that says one thing: its first line what it says, the rest
   more of it, and a line for each page on the web that says so, @WhereItSaysSo https://…. So each part is read, answered, cited and corrected by itself, by whoever may change it, or by a proposal to them (apps/7775451.offers.js).
   Whoever may change the article adds a part at once: it is written as theirs, and the article leads to it. Anybody else proposes one: an intent of theirs that references @PartOfAnArticle and answers the article. The yes of somebody who
   may change the article writes it there, and names whoever proposed it.
   Who is named beside a part is whoever wrote it: the one whose proposal it came from, and otherwise its writer. */
const Sx = require('../say');
const mench = require('../interactions'), born = require('../born'), { MENTION, CHOOSE, NEXT, INCLUDES_ANY } = require('../ids'), { inert, oneLine, whole } = require('./7663199');
const N = Number, low = v => String(v || '').trim().replace(/^[@#]/, '').toLowerCase(), BORN = { mark: 'WrittenTogether', source: 'WhereItSaysSo', part: 'PartOfAnArticle' }, MAY = require('../numbers')({ title: 'CharactersInAName', parts: 'PartsOfAnArticle', sources: 'PagesAPartNames' });

/** The pages that were given as where a part says so, each once: whole addresses of the web, and nothing else. Pure @param {any} text */
const pagesIn = text => [...new Set(String(text || '').split(/\s+/).filter(Boolean))].filter(a => { try { const u = new URL(a); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && !u.username; } catch { return false; } });
/** What a part is written as, from what was typed in its window. Pure @param {{ title: string, words?: string, sources: string[], source: string, limits?: string[] }} p */
const textOf = ({ title, words = '', sources, source, limits = [] }) => [title, ...(words ? ['', words] : []), '', ...sources.map(a => '@' + source + ' ' + a), ...limits].join('\n').trim();

/** @param {any} at what the server hands over: `writes`: whether a member may change an intent, `add`: one line more in an intent (apps/4592.js), `write`: an intent written as in the window New, `propose`: one proposed (apps/7775451.offers.js), `waiting`: how many wait for a yes there, `readable`: who may read an intent, as SQL, `person`: whether an entity is a real person, of whom nobody begins an article here */
module.exports = ({ q, pub, writes, add, write, propose, waiting, readable, person = async () => false }) => {
  const { Say, Refuse } = pub, known = async () => { const at = await born.idsOf(q, Object.values(BORN)), ids = Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])), rows = ids.mark ? await mench.entities(q, { id: Object.values(ids).filter(Boolean) }, 'id, handle') : []; return { ids, named: k => (rows.find(r => N(r.id) === ids[k]) || {}).handle }; };
  // what an article is about: the other entities it references on a line of their own, as one does that is its context
  const aboutOf = async (id, mark) => mench.links(q, { with: { u: 'entity_in' }, intent_in: id, entity_type: MENTION, entity_in: mench.SOME, if: `l.entity_in <> ${N(mark)} AND coalesce(l.value, '') = ''` }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, 'l.num NULLS LAST, l.id', 4);
  const marked = async (id, mark) => !!mark && (await mench.links(q, { intent_in: id, entity_in: mark, entity_type: MENTION }, 'l.id', '', 1)).length > 0;

  /** What Documents shows of an article beside its words, or null where the document is none: { about, source, mark, parts: { a hashtag: { sources, by: { handle, name }, may } }, people, may, waits } @param {any} doc as apps/44348.js reads it @param {any} me */
  async function of(doc, me) {
    const k = await known(), root = doc.intents[0]; if (!root || root.closed || !await marked(root.id, k.ids.mark)) return null;
    const ids = doc.intents.slice(1).filter(p => !p.closed).map(p => N(p.id)), rows = await mench.intents(q, { id: [N(root.id), ...ids] }, 'id, hashtag, version, body, entity_creator AS creator'), on = me && !me.viaKey;
    const [said, from, about] = await Promise.all([ids.length && k.ids.source ? mench.links(q, { intent_in: ids, entity_in: k.ids.source, entity_type: MENTION }, 'l.intent_in, l.value', 'l.num NULLS LAST, l.id') : [], ids.length ? mench.links(q, { with: { p: 'intent_out' }, intent_in: ids, intent_out: mench.SOME, entity_in: mench.SOME, entity_type: CHOOSE }, 'l.intent_in, p.entity_creator AS by', 'l.id') : [], aboutOf(root.id, k.ids.mark)]);
    const wrote = new Map(rows.map(r => [N(r.id), N(r.creator)])); for (const f of from) wrote.set(N(f.intent_in), N(f.by)); const who = new Map((await mench.entities(q, { id: [...new Set(wrote.values())] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const may = new Map(await Promise.all(rows.map(async r => [N(r.id), on ? !!await writes(me, r) : false]))), parts = {};
    for (const r of rows) if (N(r.id) !== N(root.id)) parts[low(r.hashtag)] = { sources: said.filter(s => N(s.intent_in) === N(r.id)).flatMap(s => pagesIn(s.value)), by: who.get(wrote.get(N(r.id))), may: may.get(N(r.id)) || undefined };
    return { about: about.map(u => ({ handle: u.handle, name: u.name, cover: u.cover })), mark: k.named('mark'), source: k.named('source'), parts, people: new Set([...wrote.entries()].filter(([id]) => ids.includes(id)).map(([, by]) => by)).size, may: may.get(N(root.id)) || undefined, waits: may.get(N(root.id)) ? await waiting(me, N(root.id)) : undefined, most: { sources: MAY.sources } };
  }
  /** The article about an entity that everybody may read, the one that was there first, for its page: { tag, title } or null @param {any} id */
  async function about(id) {
    const k = await known(); if (!k.ids.mark) return null;
    const [p] = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.ids.mark, entity_type: MENTION, if: `${readable(null)} AND EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = ${N(id)} AND a.entity_type = ${MENTION} AND coalesce(a.value, '') = '')` }, 'p.hashtag, p.body', 'p.id', 1); return p ? { tag: p.hashtag } : null;
  }
  /* POST { do: 'begin', about }: the article about an entity, or the one there is already; { do: 'part', article, title, words, sources, why }: one thing more that it says */
  async function act(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const b = body && typeof body === 'object' ? body : {}, k = await known(); if (!k.ids.mark || !k.ids.source) throw new Say(Sx('SayArticlesAreNotReadyOnThisMenchYet6l5t', "Articles are not ready on this {Mench} yet"));
    if (b.do === 'begin') {
      const [u] = await mench.entities(q, { named: low(b.about) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`); if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists")); if (await person(u.id)) throw new Say(Sx('SayAnArticleIsAboutAPlaceALawACompanyOrAThingAn30g1', "An article is about a place, a law, a company or a thing, and not about a person")); const had = await about(u.id); if (had) return { ok: true, article: had.tag, again: true };
      const done = await write(site, me, { text: [inert(u.name), '', '@' + k.named('mark'), '@' + u.handle].join('\n') }); return { ok: true, article: done.hashtag };
    }
    if (b.do !== 'part') throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    const [a] = await mench.intents(q, { named: low(b.article), if: readable(me) }, 'p.id, p.hashtag, p.version, p.body, p.entity_creator AS creator'); if (!a || !await marked(a.id, k.ids.mark)) throw new Say(Sx('SayThatArticleIsNoLongerThereOrIsNotOpenToYou41cm', "That article is no longer there, or is not open to you"));
    const title = inert(oneLine(b.title, MAY.title)), words = inert(whole(b.words).trim()), given = String(b.sources || '').split(/\s+/).filter(Boolean), sources = pagesIn(b.sources).slice(0, MAY.sources); if (title.length < 3) throw new Say(Sx('SaySayWhatItSaysInALine3rft', "Say what it says, in a line"));
    if (given.length && !sources.length) throw new Say(Sx('SayGiveTheWholeAddressOfThePageThatSaysSoSuchAs2l6v', "Give the whole address of the page that says so, such as https://…"));
    const text = textOf({ title, words, sources, source: k.named('source'), limits: await limitsOf(a.id) });
    if (!await writes(me, a)) return { ...await propose(site, me, { article: a.hashtag, text, why: b.why }), waits: true };
    if ((await mench.links(q, { intent_in: a.id, entity_type: NEXT }, 'l.id')).length >= MAY.parts) throw new Say(Sx('SayItHasPartsWhichIsAsManyAsOneArticleTakes6t33', "It has {} parts, which is as many as one article takes", MAY.parts));
    const done = await write(site, me, { text }); await add(site, me, a.hashtag, { mark: '#', name: done.hashtag, intent: N(done.id) }); return { ok: true, part: done.hashtag };
  }
  // who reads the article reads its parts
  const limitsOf = async id => (await mench.links(q, { with: { u: 'entity_in' }, intent_in: id, entity_type: INCLUDES_ANY }, 'u.handle')).map(u => ';@' + u.handle);
  /** A part that was proposed, written as whoever said yes to it, with its article leading to it: { id, hashtag } @param {any} site @param {any} me @param {{ article: any, words: string, sources: string[] }} p */
  async function take(site, me, { article, words, sources }) {
    const k = await known(), [title, ...rest] = String(words).split('\n'), done = await write(site, me, { text: textOf({ title: inert(oneLine(title, MAY.title)), words: inert(rest.join('\n').trim()), sources: sources.slice(0, MAY.sources), source: k.named('source'), limits: await limitsOf(article.id) }) });
    await add(site, me, article.hashtag, { mark: '#', name: done.hashtag, intent: N(done.id) }); return { id: done.id, hashtag: done.hashtag };
  }
  return { of, about, act, take, pages: pagesIn };
};
Object.assign(module.exports, { pagesIn, textOf, BORN });
