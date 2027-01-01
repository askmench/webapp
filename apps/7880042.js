// https://mench.com/@7880042 Decision: what a project decided, and what is still open in it. What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody writes "We leave it out of the report", an AI model recommends something and whoever asked agrees, or a question stays on the table. One press keeps that at a project: everybody there reads it from then on, and every AI
   model that is asked about the project is told it first. Nothing is kept beside Mench for it:

     decided          an intent that references @Decision and a project, written by whoever runs that project, or did when they wrote it
     still open       an intent that references @OpenQuestion and a project, written by somebody who is in it

   So whoever writes such an intent by hand has said the same as with the press. What an AI model writes is never one of them, whatever it references: a person says so. And what it says changes as everything on Mench does:

     a decision that answers an open question closes it
     a decision that answers an earlier one takes its place: the earlier one stays where it is, and is told no more
     an intent that is deleted, or references the project or @Decision no more, is none any more
     one that says until when it holds is none once that day is over, and one that is to be checked is told to no AI model until its writer says that it still holds (apps/7723776.until.js)

   The press (`keep`) writes that intent for whoever pressed it, kept to the project: the first words of what was pressed, and below them what it is, whose it is and the way back. Where what was pressed is long, where no one project is meant by it, or
   where fewer people read it than are in the project, they are asked for the one line that says it, or for the project: nothing is opened to more people without somebody saying so. Who reads it is said by that intent and never by the message it came from, as of a message that becomes a task (apps/3897375.said.js). An answer of an AI model is led on to and not answered, so that
   nobody is asked anything by it. */
const mench = require('../interactions'), spaces = require('../spaces'), { MENTION, REPLY, NEXT, INCLUDES_ANY } = require('../ids');
const Sx = require('../say');
const { begins } = require('./3897375.said'), { fits } = require('./5699954.named');
const MOST = require('../numbers')({ title: 'CharactersInTheTitleOfAnAnswer', listed: 'DecisionsListedOfASpace', rows: 'RecordsLookedUpAtOnce', words: 'CharactersToldOfAnIntentInShort' });
const N = Number, BORN = { decided: 'Decision', open: 'OpenQuestion' }, KINDS = Object.keys(BORN);
/** Of these, in the order they were written, which stand: { stands: the rows, each with `asks` where it answers an open question, or one that did, gone: the ids of what a later one answered }. `to`: what each answers, [[who answers, whom]]. Pure
    @param {{ id: number, what: string }[]} rows @param {number[][]} to */
function standing(rows, to) {
  const by = new Map(rows.map(r => [r.id, r])), gone = new Set(), asks = new Map();
  for (const [from, of] of [...to].sort((x, y) => x[0] - y[0])) { const a = by.get(from), b = by.get(of); if (!a || !b || a.what !== 'decided' || a.id <= b.id) continue; gone.add(of); if (b.what === 'open') asks.set(from, of); else if (asks.has(of) && !asks.has(from)) asks.set(from, asks.get(of)); }
  return { stands: rows.filter(r => !gone.has(r.id)).map(r => (asks.has(r.id) ? { ...r, asks: asks.get(r.id) } : r)), gone };
}

/* q, pub               asks the database; the names of today (publish.js)
   born                 the handles things were born with
   brings()             the types of link by which an intent is about a project, and those that keep it to one (apps/7723776.context.js)
   readers, bodies      who reads an intent and which ones somebody may read (readers.js, everyone and tells), and their words as a member reads them
   message(site, me, body)   what was pressed, as its reader is told it: { tag, words, about: [handles], kept: [ids of projects] } (apps/3897375.said.js)
   isMember(id)         whether that entity is somebody with an account
   past()               which intents hold no more today: Map(id → { day, asked }); until(field, day): the line of an intent that says until when it holds (apps/7723776.until.js)
   write(site, me, text)     writes an intent for that member as its words say it: who reads it too, whatever the one it answers says, and no AI model is asked by it
   Say, Refuse          what a refusal is thrown as */
module.exports = ({ q, pub, born, brings, readers, bodies, message, isMember, write, past = async () => new Map(), until = async () => '', Say, Refuse }) => {
  const ids = async () => { const at = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(KINDS.map(k => [k, N(at[BORN[k].toLowerCase()]) || 0])); };
  const plainly = async (texts, me) => { const names = await pub.lookup(q, texts.filter(Boolean), []); return v => pub.named(String(v ?? ''), names).replace(/\u2060/g, ''); };

  /** What these projects decided and what is open in them, the newest first, as far as everybody of `them` may read it: { rows: [{ id, hashtag, version, by, what, space, asks, check: since when it waits for its writer to say whether it still holds }], gone: what was decided anew or settled since, or holds no more, marks: the references that say so, in small letters }. `few`: no more of each than a window lists @param {any[]} list @param {any} them @param {boolean} [few] */
  async function of(list, them, few = false) {
    const K = await ids(), t = await brings(), p = await spaces.now(), places = [...new Set(list.map(N))].filter(id => p.byId.has(id)); if (!places.length || !(K.decided || K.open)) return { rows: [], gone: new Set() };
    const at = 'mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_in = ANY(:places) AND s.entity_type = ANY(:types) AND s.entity_out IS NULL AND s.intent_out IS NULL', given = { places, types: [...t.about, ...t.kept] };
    const found = (await Promise.all(KINDS.filter(k => K[k]).map(async k => (await mench.links(q, { with: { p: 'intent_in' }, entity_in: K[k], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM ${at})`, given }, `p.id, p.hashtag, p.version, p.entity_creator AS by, ARRAY(SELECT DISTINCT s.entity_in FROM ${at}) AS spaces`, 'p.id DESC', 1000))
      .flatMap(r => r.spaces.map(x => ({ id: N(r.id), hashtag: r.hashtag, version: N(r.version), by: N(r.by), space: N(x), what: k })))))).flat();
    const ran = new Map(); for (const id of new Set(found.map(r => r.space))) ran.set(id, await spaces.ran(id));
    const said = found.filter(r => ran.get(r.space)(r.by, r.version) || (r.what === 'open' && (p.byId.get(r.space).people.has(r.by) || spaces.over(p, r.space).has(r.by)))), one = [...new Map(said.sort((a, b) => (a.what === 'decided' ? 1 : 0) - (b.what === 'decided' ? 1 : 0)).map(r => [r.id, r])).values()];      // (one that references both is decided, and one that names two of the projects stands once)
    const may = one.length ? await readers.tells(them, one.map(r => r.id)) : new Set(), open = one.filter(r => may.has(r.id)).sort((a, b) => b.id - a.id); if (!open.length) return { rows: [], gone: new Set() };
    const to = (await mench.links(q, { intent_in: open.map(r => r.id), intent_out: open.map(r => r.id), entity_type: [REPLY, NEXT], entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out')).map(l => [N(l.intent_in), N(l.intent_out)]), { stands: all, gone } = standing(open, to), ended = await past(), stands = all.filter(r => !ended.has(r.id) || ended.get(r.id).asked).map(r => (ended.has(r.id) ? { ...r, check: ended.get(r.id).day } : r)); for (const r of all) if (ended.has(r.id)) gone.add(r.id);
    const marks = (await mench.entities(q, { id: KINDS.map(k => K[k]).filter(Boolean) }, 'handle')).map(u => '@' + u.handle.toLowerCase());
    return { marks, rows: few ? KINDS.flatMap(k => stands.filter(r => r.what === k).slice(0, MOST.listed)) : stands, gone };
  }
  /** The same of one project as its window shows them: { decided, open: [{ hashtag, title, by, time, asks }], may: whether this member may say that something is decided there } @param {any} me @param {any} id */
  async function shown(me, id) {
    const { rows: few } = await of([id], { who: [N(me.id)], limits: '', stop: 0, far: false }, true), all = [...few.map(r => r.id), ...few.map(r => r.asks).filter(Boolean)];
    const cards = all.length ? await mench.intents(q, { with: { c: 'version' }, id: all }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, c.time') : [], said = cards.length ? await bodies(cards, me) : new Map(), at = new Map(cards.map(c => [N(c.id), c])), read = await plainly([...said.values()]), face = new Map((few.length ? await mench.entities(q, { id: [...new Set(few.map(r => r.by))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const title = i => begins(read(said.get(String(i)) ?? '').split('\n')[0], MOST.title) || '#' + at.get(i).hashtag, row = r => ({ hashtag: r.hashtag, title: title(r.id), by: face.get(r.by), time: at.get(r.id).time, asks: r.asks ? title(r.asks) : undefined, check: r.check });
    return { ...Object.fromEntries(KINDS.map(k => [k, few.filter(r => r.what === k).map(row)])), may: (await spaces.of(me)).runs.has(N(id)) };
  }

  /** The projects that what an intent goes on from is about or kept to: of the nearest one that names any, as far as this member reads them @param {number} id @param {any} me */
  async function above(id, me) {
    const t = await brings(), p = await spaces.now(), seen = new Set([id]); let at = [id];
    for (let step = 0; step < 8 && at.length; step++) {
      at = (await mench.links(q, { intent_in: at, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out AS id', 'l.id', 20)).map(r => N(r.id)).filter(x => !seen.has(x)); at.forEach(x => seen.add(x)); if (!at.length) break;
      const mayRead = await readers.tells({ who: [N(me.id)], limits: '', stop: 0, far: false }, at); at = at.filter(x => mayRead.has(x)); if (!at.length) break;
      const found = [...new Set((await mench.links(q, { intent_in: at, entity_type: [...t.about, ...t.kept], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in AS id', 'l.id')).map(r => N(r.id)))].filter(x => p.byId.has(x)); if (found.length) return found;
    }
    return [];
  }

  /** POST /api/spaces/decided { what: 'decided' or 'open', message, thread, before, space, words, holds and day: until when it holds, or when to ask whether it still does }: { ok, hashtag, title, space, had }, or, where a line or a project is missing, { ok: false, ask, words, of: what it answers, anew: whether that was decided before, wider: whether fewer read what was pressed than will read this, space, spaces } @param {any} site @param {any} me @param {any} body */
  async function keep(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const what = body.what === 'open' ? 'open' : 'decided', K = await ids(); if (!K[what]) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const p = await spaces.now(), how = await spaces.of(me), mine = (await spaces.told(me)).filter(t => (what === 'decided' ? how.runs.has(t.id) : how.opens.has(t.id)) && ![t.id, ...spaces.above(p, t.id)].some(x => p.byId.get(x).archived)), may = new Set(mine.map(t => t.id));
    if (!mine.length) throw new Refuse(what === 'decided' ? Sx('SayWhatASpaceDecidedIsForWhoeverRunsItToSay', "What {a space} decided is for whoever runs it to say") : Sx('SayYouAreInNoSpaceWhereSomethingCouldBeOpen', "You are in no {space} where something could be open"));
    const m = await message(site, me, body), [from] = await mench.intents(q, { named: m.tag }, 'p.id, p.hashtag, p.entity_creator AS creator'), named = m.about.length ? (await mench.entities(q, { named: m.about }, 'id')).map(u => N(u.id)) : []; let near = [...new Set([...m.kept, ...named].map(N))].filter(id => may.has(id));
    if (!near.length && from) near = (await above(N(from.id), me)).filter(id => may.has(id));      // (an answer names no project: the question it was asked with does)
    const wanted = body.space ? spaces.find(p, body.space) : null; if (body.space && !(wanted && may.has(wanted.id))) throw new Refuse(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only {an administrator} of {} does that", wanted ? wanted.name : String(body.space).slice(0, 60)));
    const at = wanted ? wanted.id : near.length === 1 ? near[0] : 0, is = from ? new Set((await mench.links(q, { intent_in: N(from.id), entity_in: Object.values(K).filter(Boolean), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_in AS id')).map(r => N(r.id))) : new Set();
    // kept there by somebody already: that one is opened, and no second one written. A decision that stands is decided anew, and what is open is decided: what holds from now on is asked for (`asked`), and answers it
    const had = from && !String(body.words ?? '').trim() ? (await of(at ? [at] : [...may], { who: [N(me.id)], limits: '', stop: 0, far: false })).rows.filter(r => r.what === what) : [], anew = what === 'decided' && had.some(r => r.id === N(from.id)), asked = what === 'decided' && (anew || is.has(K.open)), links = had.length ? await mench.links(q, { intent_in: had.map(r => r.id), intent_out: N(from.id), entity_type: [REPLY, NEXT] }, 'l.intent_in AS id', 'l.id DESC', 1) : [], there = had.find(r => r.id === N(from.id)) || had.find(r => links.length && r.id === N(links[0].id));
    if (there && !anew) return { ok: true, had: true, what, hashtag: there.hashtag, space: { handle: p.byId.get(there.space).handle, name: p.byId.get(there.space).name } };
    const typed = String(body.words ?? '').replace(/\r\n?/g, '\n').trim(), all = String(m.words || '').trim(), brief = begins(all, MOST.title), whole = brief === all.replace(/\s+/g, ' ').replace(/[\s.,;:]+$/, '');      // whole: what was pressed is short enough to stand as it is
    const wider = !!at && !!from && !(await readers.tells(await readers.everyone({ by: N(me.id), limits: INCLUDES_ANY + ':' + at + ':' }), [N(from.id)])).has(N(from.id));      // somebody in that project does not read what was pressed: what they are to read of it is written by hand
    if (!at || (!typed && (!whole || asked || wider))) return { ok: false, ask: true, what, wider, words: typed || (asked ? '' : brief), of: asked ? brief : '', anew, space: at ? p.byId.get(at).handle : near.length ? p.byId.get(near[0]).handle : '', spaces: mine.map(t => ({ handle: t.handle, name: t.name, level: spaces.above(p, t.id).filter(x => may.has(x)).length })) };
    const words = typed || brief; if (words.length < 3) throw new Say(Sx('SaySayItInAFewWords', "Say it in a few words"));
    const ends = body.holds ? await until(body.holds, body.day, at) : '', [kind] = await mench.entities(q, { id: K[what] }, 'handle'), person = from && (await isMember(N(from.creator))), space = p.byId.get(at), r = await write(site, me, [words, '', '@' + kind.handle, ...(ends ? [ends] : []), ';@' + space.handle, ...(from ? [(person ? '+#' : '#') + from.hashtag] : [])].join('\n'));
    return { ok: true, what, hashtag: r.hashtag, title: words.split('\n')[0], space: { handle: space.handle, name: space.name } };
  }
  /** What an AI model may look up of it, as its member and only to read: what their projects decided and what is open in them. `named`: what a name means to them (apps/5699954.named.js) @param {any} named */
  const acts = named => require('../skills').actions([
    { key: 'decisions', is: 'SeeWhatProjectsDecided', takes: ['space?', 'words?'], run: async ({ me }, g) => {
      const asked = String(g.space ?? '').trim(), p = await spaces.now(), how = await spaces.of(me), at = asked ? N((await named.projectOf(me, asked)).id) : 0, list = at ? [at, ...spaces.under(p, at, true), ...spaces.above(p, at)] : [...how.opens], { rows } = await of(list, { who: [N(me.id)], limits: '', stop: 0, far: false }), few = rows.filter(r => !r.check).slice(0, 200);
      const cards = few.length ? await mench.intents(q, { with: { c: 'version' }, id: [...new Set([...few.map(r => r.id), ...few.map(r => r.asks).filter(Boolean)])] }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, c.time') : [], said = cards.length ? await bodies(cards, me) : new Map(), read = await plainly([...said.values()], me), day = new Map(cards.map(c => [N(c.id), new Date(c.time).toISOString().slice(0, 10)])), by = new Map((few.length ? await mench.entities(q, { id: [...new Set(few.map(r => r.by))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u.name]));
      const words$ = id => read(said.get(String(id)) ?? '').split('\n').filter(l => l.trim() && !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+(\s|$)/.test(l)).join('\n').slice(0, MOST.words), all = few.map(r => ({ project: p.byId.get(r.space).name, [r.what === 'decided' ? 'decided' : 'still_open']: words$(r.id), ...(r.asks ? { which_answers: begins(words$(r.asks), MOST.title) } : {}), by: by.get(r.by) || '', on: day.get(r.id) || '', address: '/' + r.hashtag })).filter(x => !g.words || fits(g.words, ...Object.values(x)));
      return { found: all.length, rows: all.slice(0, MOST.rows), ...(all.length > MOST.rows ? { left_out: all.length - MOST.rows } : {}) };
    } }
  ]);
  return { of, shown, keep, ids, acts };
};
Object.assign(module.exports, { standing });
