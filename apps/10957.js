// @ts-check
// Whom each thing of the site is open to, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* rights.js says who may do what only some may. This says who may do everything else: open the tasks, write an intent, create an account. Each of these
   is an entity of its own, and what it stands under says who may:

     @OpenToEveryone      whoever comes to the site, signed in or not
     @OpenToMembers       whoever is signed in, and the programs, agents and loops that act for them
     @OpenToMembersHere   whoever is signed in and asks from the site's own pages: no program and no agent
     @OpenToPeople        the same, and no loop
     @KeyActions          whoever was given it, and an administrator (rights.js): it is a key action like the others from then on

   Moving it from one to another, which only an administrator does (on the app Superpowers, or on its page), changes who may within seconds.

   What it covers is said by the handle it was born with: May, then See (what a page is given, GET) or Do (what a press does, POST), then the address after /api/
   or the app it is the doing of (`appOf`, server.js), or the first word of the address. The most particular one Mench holds is the one that counts, so
   @MayDoTasks is for whatever is done in Tasks until somebody writes @MayDoTasksArchive. STEP says which address is only a step of another.

   How wide it may be opened is the code's to say (`most`: DOORS and READS, server.js): what was built for somebody signed in answers nobody else, whatever
   stands on Mench, so a mistake there can close a thing and never open one that was not made for it. ALWAYS are the ones that cannot be closed: without them
   nobody could sign in again to undo it, and who reads an intent or an entity is said on each of them.
   An address Mench holds no entity for is as open as the code lets it be, so a name that is looked for and not there is no fault (`optional`). One whose entity stands in none of
   the lists is an administrator's alone; an entity of such a name that anybody but an administrator made says nothing. */
const Sx = require('../say');
const mench = require('../interactions'), together = require('../together'), born = require('../born'), { made } = require('../memory'), { UNDER } = require('../listorder'), { mayAll } = require('../rights');
const { INCLUDE } = require('../ids');
const N = Number;
const LISTS = /** @type {Record<string, string>} */ ({ anyone: 'OpenToEveryone', member: 'OpenToMembers', here: 'OpenToMembersHere', person: 'OpenToPeople', given: 'KeyActions' });
const WIDE = Object.keys(LISTS);      // from the widest to the narrowest
const narrower = (/** @type {string} */ a, /** @type {string} */ b) => (WIDE.indexOf(a) > WIDE.indexOf(b) ? a : b), widest = (/** @type {string} */ a, /** @type {string} */ b) => (WIDE.indexOf(a) < WIDE.indexOf(b) ? a : b);
const STEP = /** @type {Record<string, Record<string, string>>} */ ({
  Do: { preview: 'intents', sendpreview: 'intents', naming: 'intents', drafts: 'intents', new: 'intents', 'ai/read': 'intents', 'ai/things': 'intents', 'ai/hashtag': 'intents', 'ai/before': 'intents', savedviews: 'intents', shown: 'seen', 'login/start': 'login', 'login/verify': 'login',
    'ai/disconnect': 'ai/connect', 'pms/signin': 'pms/connect', 'pms/remove': 'pms/connect', pins: 'leftmenu' },
  See: { legend: 'me', savedviews: 'me', menucounts: 'me', widgets: 'me', fonts: 'me', mine: 'me', points: 'me', writemenu: 'me', formsettings: 'me', handle: 'me', source: 'intent', tree: 'intent', readers: 'intent', names: 'entity', handles: 'entity', glance: 'entity', peek: 'entity',
    order: 'entity', searchguide: 'search', suggest: 'search', numbers: 'stats', connect: 'agents', apidocs: 'keys', pins: 'leftmenu', forest: 'discover' } });
const ALWAYS = new Set(['maydologin', 'maydologout', 'mayseeme', 'mayseeintent', 'mayseeentity']);
/** the handle, in lower case, that the entity of a thing is born with @param {string} kind @param {string} of */
const named = (kind, of) => ('may' + kind + of).toLowerCase().replace(/[^a-z0-9]/g, '');
/** whether a name is one of those: Mench Tests does not miss it (server.js, lacking) @param {string} born */
const optional = born => /^may(do|see)[a-z0-9]/.test(born);

/** @typedef {{ kind: string, at: string, most: string }} Thing what the code does at an address, and to whom it can be open at the most */
/** @param {{ q: Mench.Query, pool?: any, home: () => number, admins: Set<number>, things: () => Thing[], appOf?: (at: string) => string, Say?: any, Refuse?: any, log?: (line: string) => void }} at */
module.exports = ({ q, pool, home, admins, things, appOf = () => '', Say = Error, Refuse = Error, log = () => {} }) => {
  /** the names an address goes by, the most particular first @param {string} kind @param {string} at */
  const namesOf = (kind, at) => { const own = STEP[kind][at] || STEP[kind][at.split('/')[0]] || at; return [...new Set([own, appOf(own), own.split('/')[0]].filter(Boolean).map(x => named(kind, x)))]; };
  // every one of them that Mench holds: { its birth: { id, who, links } }. Read from memory (memory.js), and again when one of them, or of the lists, changes
  const held = () => made('whom each thing of the site is open to', async () => {
    const all = things(), ids = await born.idsOf(q, [born.OWNER, ...Object.values(LISTS), ...new Set(all.flatMap(t => namesOf(t.kind, t.at)))]), first = [home(), N(ids[born.OWNER])], out = /** @type {Map<string, { id: number, who: string, links: { id: number, num: any }[] }>} */ (new Map());
    const list = new Map(WIDE.map(w => [N(ids[LISTS[w].toLowerCase()]) || 0, w])), at = new Map(Object.entries(ids).filter(([b]) => optional(b)).map(([b, id]) => [N(id), b])), theirs = (/** @type {any} */ id) => admins.has(N(id)) || first.includes(N(id));
    for (const u of at.size ? await mench.entities(q, { id: [...at.keys()] }, 'id, entity_creator AS creator') : []) if (theirs(u.creator)) out.set(/** @type {string} */ (at.get(N(u.id))), { id: N(u.id), who: 'given', links: [] }); else at.delete(N(u.id));
    const said = new Set();
    for (const l of at.size ? await mench.links(q, { entity_in: [...list.keys()].filter(Boolean), entity_out: [...at.keys()], entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.num', 'l.id') : []) {
      const b = /** @type {string} */ (at.get(N(l.entity_out))), one = /** @type {any} */ (out.get(b)), who = /** @type {string} */ (list.get(N(l.entity_in)));
      one.links.push({ id: N(l.id), num: l.num });
      if (!theirs(l.creator)) continue;                    // only an administrator says it, or, as it began, the site itself and whoever made it
      one.who = said.has(b) ? narrower(one.who, who) : who; said.add(b);                   // in two lists at once: the narrower holds
    }
    return out;
  });
  /** whom an address is open to now, and which key action it is where that is `given` @param {string} kind @param {string} at @param {string} most */
  async function of(kind, at, most) {
    const now = await held(), name = namesOf(kind, at).find(b => now.has(b)); if (!name) return { who: most, name: '' };
    return { who: ALWAYS.has(name) ? most : narrower(/** @type {any} */ (now.get(name)).who, most), name };
  }
  /** all of them, for the app Superpowers: each entity with whom it is open to, to whom it can be opened (nobody else for one that cannot be closed), and the app it is the doing of */
  async function list() {
    const now = await held(), by = new Map();
    for (const t of things()) { const name = namesOf(t.kind, t.at).find(b => now.has(b)); if (!name) continue; const had = by.get(name), app = appOf(STEP[t.kind][t.at] || t.at);
      if (!had) by.set(name, { most: t.most, app }); else { had.most = widest(had.most, t.most); had.app = had.app || app; } }
    const apps = await born.idsOf(q, [...new Set([...by.values()].map(x => x.app).filter(Boolean))]), ids = [...by.keys()].map(b => /** @type {any} */ (now.get(b)).id);
    const face = new Map((ids.length ? await mench.entities(q, { id: [...ids, ...Object.values(apps)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about`) : []).map(u => [N(u.id), u]));
    const place = new Map((ids.length ? await mench.links(q, { entity_out: ids, entity_in: Object.values(await born.idsOf(q, Object.values(LISTS))), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', UNDER('l')) : []).map((r, i) => [N(r.id), i]));
    return [...by].map(([b, x]) => { const one = /** @type {any} */ (now.get(b)), u = face.get(one.id), a = face.get(N(apps[x.app]));
      return u && { id: one.id, handle: u.handle, name: u.name, about: u.about, app: a ? { handle: a.handle, name: a.name, cover: a.cover } : undefined, who: ALWAYS.has(b) ? x.most : narrower(one.who, x.most), to: ALWAYS.has(b) ? [] : WIDE.slice(WIDE.indexOf(x.most)) }; })
      .filter(Boolean).sort((a, b) => WIDE.indexOf(a.who) - WIDE.indexOf(b.who) || (place.get(a.id) ?? 1e9) - (place.get(b.id) ?? 1e9));
  }
  /** an administrator opens one to others: it is taken from the list it stands in and placed in the one named
      @param {{ id: number }} site @param {any} me @param {{ action?: any, who?: any }} body */
  async function set(site, me, { action, who }) {
    if (!mayAll(me) || me.viaKey || me.viaLoop) throw new Refuse(Sx('SayOnlyAnAdministratorCanDoThat', "Only {an administrator} can do that"));
    const now = await held(), found = [...now].find(([, x]) => x.id === N(action)), one = found && (await list()).find(x => x.id === N(action));
    if (!found || !one || !WIDE.includes(who)) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    if (!one.to.includes(who)) throw new Say(Sx('SayWasNotMadeToBeOpenToMoreThanItIs4vod', "{} was not made to be open to more than it is", one.name));
    if (who === one.who && found[1].links.length === 1) return { ok: true, interactions: 0 };
    const to = N(await born.idOf(q, LISTS[who])); if (!to) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    await together(pool, async (/** @type {Mench.Query} */ run) => {
      if (found[1].links.length) await mench.takeBack(run, site.id, me.id, found[1].links.map(l => l.id));
      await mench.write(run, site.id, me.id, INCLUDE, { entity_in: to, entity_out: one.id, num: found[1].links.find(l => l.num !== null && l.num !== undefined)?.num });
    });
    log('member ' + me.id + ' opened @' + one.handle + ' to ' + who + ' (it was open to ' + one.who + ')');
    return { ok: true, interactions: found[1].links.length + 1 };
  }
  return { of, list, set, namesOf };
};
Object.assign(module.exports, { WIDE, LISTS, STEP, ALWAYS, named, narrower, optional });
