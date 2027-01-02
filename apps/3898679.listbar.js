// The line over each list on the page of an entity and of an intent: what its words find there, and what can be added to that list with it. What Mench is, in full: https://mench.com/about
'use strict';
/* Every list of a page (apps/5736774.js, apps/5736771.js) has one line over it, for two things:

     searching    the words typed are looked for in the whole list, on the server, and not only in the part that is loaded: in what each entry is called, in the words of an
                  intent, in who wrote it and in the entities it names, and in the value on the link that puts it there, where its reader is shown that value. Every word has to be
                  there, in any order; "two words" as they stand, and -word leaves out (`words`, `finds`)
     adding       a list holds one kind of thing, so what can be added to it is known: entities, by the types of link between two entities; or intents, by those that name an
                  entity or another intent. Each type has its sign. The menu at the start of the line puts one in it (`takes`), what is typed behind it finds what there is
                  (`look`), and the words after its name are the value of the link. Where nothing is called so, it is made (`add`)

   A link is written where every link of its type is: between two entities by hand (apps/31912.js), and every other one in the words of an intent, on a line of its own, as its writer
   would write it in the Editor: `;@NightCrew`, `#TheNextOne`, `@DueDate 2026-12-31` (`add`, apps/4592.js). Whose words those are goes by the list:

     an entity    Followings, Followers    no words: the entity is placed under the one that is picked, or that one under it
                  Mentions                 those of the intent that is picked: it names this entity
                  Views                    no words, and on the page of a site alone: the intent that is picked is pinned to it, which is what the home page of a site opens on (apps/3897349.js, feed)
                  Intents, Entities        a new one alone, on a member's own page
     an intent    Next                     its own for what it leads to (#). With every other sign those of the intent that is picked, which answers this one (+#), warns of it (!#) and so on
                  Previous                 the other way round
                  Mentions                 its own

   A list that is said on Mench alone (`parts`, apps/31916.js) takes what the one it is a part of takes, by its own types of link. One that lists only what stands under something, or what its links say
   something of, is searched, and takes nothing: what is added to it would not show there until it stood under that, or said that, as well.

   Who may add, then, is who may change those words: whoever wrote the intent, whoever it names as its admin, and whoever may change any (`writes`, apps/4592.js). Two entities are joined by
   whoever may place any entity, and by a member where both are theirs; whom they follow, mute or block themselves is their own press (apps/3453406.js). Whoever may place any entity says what a
   home page opens on, too. A new intent is anybody's to write. */
const mench = require('../interactions'), { may } = require('../rights');
const Sx = require('../say');
const ID = require('../ids'), { INCLUDE, NEXT, GRANT, PIN } = ID, N = Number;
const { iconFor } = require('./3898679.iconfor');
// (called: how many entities that hold a word are looked for by their numbers. Where more are called so, each name in a list of up to `short` entries is read for the word, and in a longer one it is
// looked for in what its entries say alone)
const MAY = require('../numbers')({ words: 'WordsLookedForInAList', long: 'CharactersLookedForInAList', called: 'NamesLookedForInAList', short: 'EntriesReadNameByName' });
const SIGNED = /^[+\-!?:;.,|=_~^*]?[@#](.*)$/, PRESS = { [ID.FOLLOW]: 'follow', [ID.SUBSCRIBE]: 'subscribe', [ID.MUTE]: 'mute', [ID.BLOCK]: 'block' };      // (PRESS: the types a member writes of themselves, and what apps/3453406.js calls each)
// What stands in each list, by the number of its entity or the handle that was born with: its sign, the kind of link that puts it there, and where that link is written (above)
const LISTS = {
  entity: { [ID.FOLLOWINGS]: { sign: '@', kind: 'follows', by: 'above' }, [ID.FOLLOWERS]: { sign: '@', kind: 'follows', by: 'under' }, [ID.MENTIONS]: { sign: '#', kind: 'mentions', by: 'picked' }, [ID.VIEWS]: { sign: '#', kind: 'views', by: 'home' }, [ID.INTENT]: { sign: '#', by: 'new' }, [ID.ENTITY]: { sign: '@', by: 'new' } },
  intent: { nextintents: { sign: '#', kind: 'ideas', by: 'next' }, previousintents: { sign: '#', kind: 'ideas', by: 'previous' }, [ID.MENTIONS]: { sign: '@', kind: 'mentions', by: 'own' } }
};
const own = (L, type) => L.by === 'own' || (L.by === 'next' && type === NEXT) || (L.by === 'previous' && type !== NEXT);      // whether a link of this type is in the words of the intent whose page it is

/* ---------- searching, pure ---------- */
/** The words of a search: what a line of the list has to hold, and what it may not */
function words(text) {
  const all = [], none = [], put = (list, w) => { const x = w.trim(); if (x && all.length + none.length < MAY.words && !list.includes(x)) list.push(x); };
  const rest = String(text || '').replace(/\0/g, '').slice(0, MAY.long).toLowerCase().replace(/(^|\s)(-?)"([^"]*)("|$)/g, (m, sp, no, x) => { put(no ? none : all, x); return ' '; });      // (one that is not closed yet is still being typed)
  for (const w of rest.split(/\s+/)) { const signed = SIGNED.exec(w), no = /^-(.+)$/.exec(w); if (signed) put(all, signed[1]); else if (no) put(none, no[1]); else put(all, w); }      // (a name typed with its sign is looked for by its name)
  return { all, none };
}
const LIKE = w => '%' + w.replace(/[\\%_]/g, '\\$&') + '%';
/** SQL that is true of the lines that hold all of these words and none of the others, and what it is asked with. `holds(w)` says it of one word: `w.like` is where its pattern stands,
    `w.who` the numbers of the entities that are called so, `w.digits` whether it is a number, `w.common` whether too many are called so to be numbered. `who`: those numbers, for each word in its order;
    `at`: how many parameters the question has already; `common`: whether each word is */
function clause({ all, none }, holds, who, at, common = []) {
  const args = [], put = v => '$' + (at + args.push(v));
  const one = (word, i) => { let like = '', of = ''; return holds({ get like() { return like || (like = put(LIKE(word))); }, get who() { return of || (of = put(who[i]) + '::bigint[]'); }, digits: /^\d+$/.test(word), common: !!common[i] }); };
  const sql = [...all, ...none].map((w, i) => ' AND ' + (i < all.length ? '' : 'NOT ') + 'coalesce((' + one(w, i) + '), false)').join('');
  return { sql, args };
}
/** SQL: whether the entity of this number is called so */
const called = (id, w) => (w.common ? `(${id} = ANY(${w.who}) OR EXISTS (SELECT 1 FROM mench.active_entities nu WHERE nu.id = ${id} AND (nu.handle ILIKE ${w.like} OR nu.name ILIKE ${w.like})))` : `${id} = ANY(${w.who})`);
/** SQL: whether an intent `p` holds a word, for who may read it: in its hashtag, its words, who wrote it, or a name it references (which it keeps by its number). The names are asked of the links of each
    intent, which are few, and not of every link of whoever is called so */
const intentHolds = (p, w) => `(${p}.hashtag ILIKE ${w.like} OR ${w.digits ? `regexp_replace(${p}.body, '[@#][0-9]+', '', 'g')` : p + '.body'} ILIKE ${w.like} OR ${called(p + '.entity_creator', w)}
  OR EXISTS (SELECT 1 FROM mench.active_links nm WHERE nm.intent_in = ${p}.id AND nm.entity_in IS NOT NULL AND nm.entity_out IS NULL AND nm.intent_out IS NULL AND ${called('nm.entity_in', w)}))`;
/** SQL: whether an entity `u` is called so; and whether the value `v` holds the word, or is the entity that is called so (@123) */
const entityHolds = (u, w) => `(${u}.handle ILIKE ${w.like} OR ${u}.name ILIKE ${w.like} OR ${u}.id = ANY(${w.who}))`;
const valueHolds = (v, w) => `CASE WHEN ${v} ~ '^@[0-9]{1,18}$' THEN ${called(`substr(${v}, 2)::bigint`, w)} ELSE ${v} ILIKE ${w.like} END`;

/* What the line asks of the rest of the server: runs(me, u): whether an entity is this member's own to change; led(me): the spaces they run, by their numbers; makes(me): whether they may make entities; once(me):
   counts one more they make, and throws where that is too many; sites(): the numbers of the entities that are sites; manage, social, fields: how each link is written; write(site, me, { text }): a new intent; importedBy(like, me, most): what a connection brought in, by what it is called;
   reads(me): SQL that is true of the intents `p` a member may read; suggest(sign, typed, me, among): the names that begin so, as they are suggested everywhere; as(app, work): what is done, through one of the apps */
module.exports = ({ q, pub, idsOf, parts = async () => [], runs, led, makes, once, sites = async () => [], manage, social, fields, write, importedBy, reads, suggest, as }) => {
  const { Say, Refuse } = pub, onSite = me => !!me && !me.viaKey && !me.viaLoop;
  const known = async (kind, id) => { const L = LISTS[kind][id]; if (L || kind === 'entity') return L || null; const at = await idsOf(q, ['NextIntents', 'PreviousIntents']); return LISTS.intent[Object.keys(at).find(h => N(at[h]) === N(id))] || null; };
  const listOf = async (kind, id) => { const L = await known(kind, id); if (L) return L; const p = (await parts(kind)).find(x => x.id === N(id)), of = p && !p.among.length && !p.says.length && !(p.lists || []).length ? await known(kind, p.of) : null; return of && of.kind ? { ...of, types: p.types } : null; };

  /** The words of a search as SQL for one list (`clause`), or null where nothing is looked for. `size`: how many entries that list has, counted up to the number it is given */
  async function finds(text, holds, me, at, size) {
    const w = words(text), list = [...w.all, ...w.none]; if (!list.length) return null;
    const who = await Promise.all(list.map(async x => { const like = LIKE(x), [named, brought] = await Promise.all([x.length < 2 ? [] : mench.entities(q, { if: `(lower(u.handle) LIKE :like OR lower(coalesce(u.name, '')) LIKE :like)`, given: { like } }, 'u.id', '', MAY.called + 1), importedBy(like, me, MAY.called).catch(() => [])]), many = named.length > MAY.called;
      return { many, ids: [...new Set([...(many ? [] : named.map(u => N(u.id))), ...brought])] }; }));
    const short = who.some(x => x.many) && (await size(MAY.short + 1)) <= MAY.short;
    return clause(w, holds, who.map(x => x.ids), at, who.map(x => x.many && short));
  }

  /* ---------- adding ---------- */
  /** What this list takes from this member: { sign, by, types, makes, fresh }, or null. `sign`: @ or #, what it is a list of; `by`: whose words a link here is in (LISTS); `makes`: also what is not there yet, and `fresh`
      nothing else. types: [{ id, mark, key, name, about, own, mine, press }]: `mark` the sign it is written with, `key` what is typed for it in this line, `own`: written in the words of the intent whose page this is,
      `mine`: only of what is theirs, `press`: whom they follow, mute or block themselves. `row`: { id, creator } of the page; `asked` keeps what was asked of it, for its other lists */
  async function takes(kind, id, me, row, asked = {}) {
    const L = onSite(me) ? await listOf(kind, id) : null; if (!L) return null;
    const self = kind === 'entity' && N(row.id) === N(me.id), may$ = (what, ask) => asked[what] === undefined ? (asked[what] = ask()) : asked[what], maker = () => may$('makes', () => makes(me));
    if (L.by === 'new') return self && (L.sign === '#' || await maker()) ? { sign: L.sign, by: L.by, makes: true, fresh: true, types: [{ id: 0, mark: L.sign, key: L.sign, name: '', about: '' }] } : null;
    if (L.by === 'home') { const t = may(me, 'MayPlaceEntities') && (!L.types || !L.types.length || L.types.includes(PIN)) && (await sites()).includes(N(row.id)) ? (await pub.types(q)).byId.get(PIN) : null; return t ? { sign: L.sign, by: L.by, types: [{ id: PIN, mark: L.sign, key: L.sign, name: t.name, about: t.about || '' }], makes: true } : null; }
    const all = (await pub.types(q)).kinds.find(k => k.key === L.kind).types.filter(t => t.prefix !== null && (!L.types || !L.types.length || L.types.includes(t.id))), said = t => ({ id: t.id, mark: t.prefix + t.sign, key: t.prefix + L.sign, name: t.name, about: t.about || '' });
    if (L.kind === 'follows') {
      const places = may(me, 'MayPlaceEntities'), theirs = places || self || await may$('runs', () => runs(me, row));
      const types = all.filter(t => places || (theirs && t.id === INCLUDE) || (self && L.by === 'above' && PRESS[t.id])).map(t => ({ ...said(t), mine: !places && !PRESS[t.id] || undefined, press: self && L.by === 'above' && !!PRESS[t.id] || undefined }));
      return types.length ? { sign: L.sign, by: L.by, types, makes: types.some(t => t.id === INCLUDE) && (places || await maker()) } : null;
    }
    const writes = L.by !== 'picked' && await may$('writes', () => fields.writes(me, row)), types = all.filter(t => writes || !own(L, t.id)).map(t => ({ ...said(t), own: own(L, t.id) || undefined }));
    return types.length ? { sign: L.sign, by: L.by, types, makes: L.sign === '#' || await maker() } : null;
  }
  /** Of these lists, which hold nothing and take something from whoever runs the entity or the intent: its page offers them, so that the first can be added */
  async function empties(kind, me, row, lists) {
    if (!onSite(me) || !lists.length) return [];
    const asked = {}, theirs = kind === 'entity' ? N(row.id) === N(me.id) || may(me, 'MayPlaceEntities') || await runs(me, row) : await (asked.writes = fields.writes(me, row)); if (!theirs) return [];
    const out = []; for (const e of lists) if (await takes(kind, e.id, me, row, asked)) out.push(e); return out;
  }

  // The page a line stands on, and what its list takes from this member. of: '@Crew' or '#TheIntent'; list: the number of the list
  async function page(me, of, list) {
    const s = String(of || ''), name = s.slice(1), kind = s[0] === '@' ? 'entity' : 'intent'; if (!onSite(me)) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const [row] = !/^[A-Za-z0-9]{1,55}$/.test(name) ? [] : kind === 'entity' ? await mench.entities(q, { named: name }, 'u.id, u.handle, u.name, u.entity_creator AS creator') : await mench.intents(q, { named: name, if: reads(me) }, `p.id, p.hashtag, p.entity_creator AS creator, (${reads(null)}) AS open`);
    if (!row) throw new Say(kind === 'entity' ? Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists") : Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
    return { kind, row, L: await listOf(kind, N(list)), takes: await takes(kind, N(list), me, row) };
  }
  // Which of these stand in the list already, by a link of this type: what is picked by its number
  async function here({ kind, row, L }, t, ids) {
    if (!ids.length) return new Set();
    const none = mench.NONE, [where, col] = kind === 'entity' ? (L.by === 'home' ? [{ entity_in: row.id, intent_out: ids, entity_out: none, intent_in: none }, 'intent_out'] : L.by === 'picked' ? [{ entity_in: row.id, intent_in: ids, entity_out: none, intent_out: none }, 'intent_in'] : L.by === 'above' ? [{ entity_out: row.id, entity_in: ids, alone: true }, 'entity_in'] : [{ entity_in: row.id, entity_out: ids, alone: true }, 'entity_out'])
      : L.by === 'own' ? [{ intent_in: row.id, entity_in: ids, entity_out: none, intent_out: none }, 'entity_in'] : own(L, t.id) ? [{ intent_in: row.id, intent_out: ids, entity_in: none, entity_out: none }, 'intent_out'] : [{ intent_in: ids, intent_out: row.id, entity_in: none, entity_out: none }, 'intent_in'];
    return new Set((await mench.links(q, { ...where, entity_type: t.id }, 'l.' + col + ' AS id')).map(r => N(r.id)));
  }

  /** What there is that is called as was typed, for the list to take: { items: [{ name, title, cover, here }], fresh }. fresh: what would be made where nothing is meant: { name, as }, its title and the handle or
      the hashtag it would go by. `exact`: the one whose whole name opens what was typed, with the words behind it, which are the value of its link */
  async function look(me, { of, list, type, q: typed }) {
    const at = await page(me, of, list), t = at.takes && at.takes.types.find(x => x.id === N(type)), text = String(typed || '').replace(/\s+/g, ' ').trimStart().slice(0, 233), said = text.trim(); if (!t || !said) return { ok: true, items: [] };
    const sign = at.takes.sign, mine = N(me.id), split = /^([A-Za-z0-9]{1,55}) (.*)$/.exec(text);
    // only what they may add: their own where they place no others, and the intents whose words they may change where the line goes into those
    const among = sign === '@' ? (t.mine ? ` AND (u.id = ANY('{${[mine, ...led(me)].map(N)}}'::bigint[]) OR u.entity_creator = ${mine})` : '') : t.own || at.takes.by === 'home' || may(me, 'MayChangeIntents') ? '' : ` AND (p.entity_creator = ${mine} OR EXISTS (SELECT 1 FROM mench.active_links ad WHERE ad.intent_in = p.id AND ad.entity_type = ${GRANT} AND ad.entity_in = ${mine} AND ad.entity_out IS NULL AND ad.intent_out IS NULL))`;
    const named = typed$ => at.takes.fresh ? [] : suggest(sign, typed$, me, among), [found, first] = await Promise.all([named(said), split ? named(split[1]) : []]);
    const exact = split ? first.find(x => x.name.toLowerCase() === split[1].toLowerCase()) : null, items = [...(exact ? [{ ...exact, value: split[2].trim() }] : []), ...found.filter(x => !exact || x.name !== exact.name)];
    const rows = !items.length ? [] : sign === '@' ? await mench.entities(q, { named: items.map(x => x.name) }, 'u.id, u.handle AS name') : await mench.intents(q, { named: items.map(x => x.name) }, 'p.id, p.hashtag AS name'), idOf = new Map(rows.map(r => [r.name.toLowerCase(), N(r.id)])), there = await here(at, t, [...idOf.values()]);
    const page$ = at.kind === 'entity' === (sign === '@') ? N(at.row.id) : 0, list$ = items.filter(x => idOf.get(x.name.toLowerCase()) !== page$).map(x => ({ ...x, here: there.has(idOf.get(x.name.toLowerCase())) || undefined }));      // (nothing is added to itself)
    // a new one is offered where nothing is meant that is there: no name that was typed whole, with the words of its link behind it or without, and none of somebody else's by that very name
    const same = !!exact || items.some(x => x.name.toLowerCase() === said.toLowerCase() || (sign === '@' && String(x.title).toLowerCase() === said.toLowerCase())) || (!!t.mine && (await mench.entities(q, { if: `(lower(u.handle) = :name OR lower(coalesce(u.name, '')) = :name)`, given: { name: said.toLowerCase() } }, '1', '', 1)).length > 0);
    return { ok: true, items: list$, fresh: at.takes.makes && (sign === '#' || !PRESS[t.id]) && !same && said.length > 1 ? { name: said, as: sign === '@' ? await manage.handleFor(said) : at.row.open === false ? '' : await tagFor(said) } : undefined };
  }

  const tagFor = title => pub.freeTag(q, pub.intentTag(title, title).base);      // the hashtag a new intent goes by, as Publish names it
  /** One thing added to a list: `who`, its handle or its hashtag, or `fresh`, what a new one is to be called; and the value of its link. Gives { ok, name, link, made } and what the change set off */
  async function add(site, me, { of, list, type, who, fresh, value }) {
    const at = await page(me, of, list), { kind, row, L } = at, t = at.takes && at.takes.types.find(x => x.id === N(type)); if (!t) throw new Refuse(Sx('SayNotYoursToChange', "Not yours to change"));
    const sign = at.takes.sign, title = String(fresh ?? '').replace(/\s+/g, ' ').trim(), name = String(who ?? '').trim().replace(/^[@#]/, ''), says = String(value ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim(), cover = title && sign === '@' ? iconFor(title).icon : '';
    if (title && !at.takes.makes) throw new Refuse(Sx('SayNotYoursToChange', "Not yours to change")); if (!title && at.takes.fresh) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    if (title && sign === '@') await once(me);
    const maker = Object.assign(me, { makes: !!title }), page$ = kind === 'entity' ? row.handle : row.hashtag;
    if (at.takes.fresh) { const done = sign === '#' ? await as('NewIdea', () => write(site, me, { text: title })) : await as('NewEntity', () => manage.createEntity(site, maker, { name: title, cover })); return { ...done, name: done.hashtag || done.handle, made: true }; }

    // the one that is picked, where it is there already
    const [x] = title || !/^[A-Za-z0-9]{1,55}$/.test(name) ? [] : sign === '@' ? await mench.entities(q, { named: name }, `u.id, u.handle AS name, coalesce(nullif(u.name, ''), u.handle) AS called`) : await mench.intents(q, { named: name, if: reads(me) }, `p.id, p.hashtag AS name, p.entity_creator AS creator, (${reads(null)}) AS open`);
    if (!title && !x) throw new Say(sign === '@' ? Sx('SayDoesNotExist6qwo', "@{} does not exist", name) : Sx('SayDoesNotExist966y', "#{} does not exist", name));
    const link = async w => { const [l] = await mench.links(q, { entity_type: t.id, ...w }, 'l.id', 'l.id DESC', 1); return l ? String(l.id) : undefined; }, none = mench.NONE;
    if (L.kind === 'follows') {
      if (!title && L.by === 'above' && N(row.id) === N(me.id) && PRESS[t.id]) { await social.act(site, me, { verb: PRESS[t.id], entity: x.name, on: true }); return { ok: true, name: x.name, link: await link({ entity_in: x.id, entity_out: me.id, alone: true }) }; }
      const done = await as('SourceEditor', () => manage.addLink(site, maker, { of: row.id, side: L.by, who: title || '@' + x.name, type: t.id, value: says, cover })); return { ok: true, name: done.handle, link: done.link, made: done.created || undefined };
    }
    // pinned to a site: its home page opens on it. Everybody reads that page, so nothing stands there that is kept to some
    if (L.by === 'home') {
      if (x && !x.open) throw new Say(Sx('SayIsKeptToSomeAndEverybodyReadsTheHomePageOfAS26uh', "#{} is kept to some, and everybody reads the home page of {a site}", x.name)); if (x && (await here(at, t, [N(x.id)])).size) throw new Say(Sx('SayIsHereAlready7a5w', "{} is here already", '#' + x.name));
      const p = x || await as('NewIdea', () => write(site, me, { text: title })), id = await as('SourceEditor', () => mench.write(q, site.id, me.id, PIN, { entity_in: row.id, intent_out: N(p.id) })); return { ok: true, name: p.hashtag || p.name, made: !x || undefined, link: String(id) };
    }
    // a line in the words of an intent: of this one, or of the one that is picked, which names what this page is of. A new intent opens with its title, and has that line under it
    const mine = own(L, t.id), text = mine ? { intent: page$, id: N(row.id) } : { intent: title ? '' : x.name, id: x ? N(x.id) : 0 }, names = mine ? { name: x ? x.name : '', id: x ? N(x.id) : 0, called: x && x.called } : { name: page$, id: N(row.id), called: kind === 'entity' ? row.name || row.handle : '' }, entity = t.mark.slice(-1) === '@';
    if (text.id && text.id === names.id && !entity) throw new Say(Sx('SayAnIntentCannotReferenceItself', "{An intent} cannot reference itself"));
    if (!mine && title) { const done = await as('NewIdea', () => write(site, me, { text: title + '\n' + t.mark + names.name + (says ? ' ' + says : '') })); return { ...done, name: done.hashtag, made: true, link: await link(entity ? { intent_in: done.id, entity_in: names.id } : { intent_in: done.id, intent_out: names.id }) }; }
    if (names.id && (await mench.links(q, { entity_type: t.id, intent_in: text.id, ...(entity ? { entity_in: names.id, entity_out: none, intent_out: none } : { intent_out: names.id, entity_in: none, entity_out: none }) }, 'l.value')).some(l => String(l.value || '').trim() === says)) throw new Say(Sx('SayIsHereAlready7a5w', "{} is here already", sign + (mine ? names.name : text.intent)));
    const line = { mark: t.mark, name: names.name, value: entity ? says : '', called: names.called, ...(entity ? { entity: names.id } : { intent: names.id }) };
    if (title && entity) { const u = await manage.freshEntity(maker, title, cover); Object.assign(line, { name: await manage.handleFor(title), entity: 0, first: run => u.make(run, site) }); }
    else if (title) Object.assign(line, { name: row.open ? await tagFor(title) : pub.randomTag(), intent: 0, makes: title });      // (the hashtag of one that begins in an intent kept to some says nothing of it)
    const done = await as('IdeaEditor', () => fields.add(site, me, text.intent, line)), { id, hashtag, ...rest } = done;
    const [l] = await mench.links(q, { with: entity ? { u: 'entity_in' } : { p: 'intent_out' }, intent_in: id, entity_type: t.id, ...(names.id ? (entity ? { entity_in: names.id } : { intent_out: names.id }) : {}) }, `l.id, ${entity ? 'u.handle' : 'p.hashtag'} AS name`, 'l.id DESC', 1);
    return { ...rest, ok: true, name: mine ? (l || line).name : hashtag, made: !!title || undefined, link: l ? String(l.id) : undefined };
  }
  return { finds, takes, empties, look, add };
};
Object.assign(module.exports, { words, clause, intentHolds, entityHolds, valueHolds, LISTS, MAY });
