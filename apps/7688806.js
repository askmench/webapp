// Merge two entities: "Give me functionality to merge two entities that are duplicates. When I click on the extended menu of an
// entity, you should give me a merge option that ... allows me to merge it into another entity. Then, when I type in that other
// entity's profile, it confirms, and then it goes ahead and merges all the links and details, so they both become a new
// single entity."
//
// On Mench a merge is one interaction: a link from the entity merged away to the entity it is merged into (an Include, like
// whatever places one entity with another), that replaces the first entity's own version. mench.project (db/schema.sql) reads that shape: the first entity
// ends, every entity, intent and link it wrote reads as written by the other, and every link that named it names the other.
// The interactions keep what they said; the caches say who it is now, and a rebuild comes to the same. A handle or an id the
// merged entity had leads to the entity it was merged into (mergedInto here, used by the page and by publish.js).
//
// Before that interaction, in the same transaction: a link that would name the kept entity twice over is taken back, and so is a
// link between the two (it would be an entity linked to itself). Views are events and are never taken back. After it, what says
// something of two entities and names the merged one by its number (listed.js: what stands under @SaysOfTwo) is said of the kept
// one, where nothing of the kind was said of it already; and the kept entity takes the details chosen in the window: each of
// name, handle, picture and description from either entity.
//
// Who: whoever may take the key action @MayMergeEntities (rights.js), signed in on the site. An app, and an entity the site's code knows by
// the handle it was born with, are merged like any other: born.js leads that handle to the entity it was merged into, and an
// app merged into an entity that is no app makes that entity the app (born.settle). Its files are named by its id;
// tools/appid.js renames them to the id it has now, and the server says so at its start until it is done. Never merged
// away: the member doing it, a member who holds the superpower of Ideation, a type of link (every link of that type names
// it as its type, which a merge does not change), or a site (every interaction written on it names it as its domain). Nothing is
// merged into another member who holds the superpower. Whoever was given the action and is no administrator merges neither a
// superpower or a key action, nor whoever was given one: what they were given would become somebody else's.
'use strict';
const mench = require('../interactions');
const together = require('../together');
const fs = require('fs'), path = require('path');
const Sx = require('../say');
const N = Number;
const { KEY } = require('./7660794'), { refused, theirs, mayAll } = require('../rights');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');

const MAY = require('../numbers')({ moved: 'LinksMovedByAMerge' });                                          // the most links of the entity merged away moved at once
const { EMAIL, PHONE } = require('../ids');                            // the fields a member signs in with (apps/7660794.js)

// "An interaction that merged one entity into another", in SQL: a link from the entity to another entity and nothing else, replacing
// the entity's own version. `m` is the merging interaction, `v` the version it replaces. The same shape as mench.project's.
const SHAPE = (m, v) => `${m}.replaces IS NOT NULL AND ${m}.entity_out IS NOT NULL AND ${m}.intent_in IS NULL AND ${m}.intent_out IS NULL AND ${m}.entity_out <> ${m}.entity_in
  AND ${v}.id = ${m}.replaces AND ${v}.entity_in = ${m}.entity_in AND ${v}.entity_out IS NULL AND ${v}.intent_in IS NULL AND ${v}.intent_out IS NULL`;

// Where each of these ids was merged into, followed to the entity that is live: Map(id -> id). An id merged into an entity
// that was itself merged on leads to the last one (five steps at the most).
async function mergedInto(q, ids) {
  const out = new Map();
  let ask = [...new Set(ids.map(N).filter(Boolean))];
  const from = new Map(ask.map(id => [id, id]));
  for (let step = 0; step < 5 && ask.length; step++) {
    const rows = await mench.interactions(q, { with: { c2: 'replaces' }, entity_in: ask, if: SHAPE('c', 'c2') }, 'c.entity_in AS id, c.entity_out AS into');
    const next = [];
    for (const r of rows) {
      const into = N(r.into);
      for (const [start, at] of from) if (at === N(r.id)) { from.set(start, into); next.push(into); }
    }
    if (!next.length) break;
    const live = new Set((await mench.entities(q, { id: next }, 'id')).map(r => N(r.id)));
    for (const [start, at] of from) if (live.has(at) && at !== start) out.set(start, at);
    ask = next.filter(id => !live.has(id));
  }
  return out;
}

// Which links of the entity merged away are taken back before the merge, from the links of both (rows of mench.active_links).
// A link from one to the other would become the kept entity linked to itself. A link that, once it names the kept entity,
// is the same as one the kept entity has (same type, writer, ends and value; its number aside) is taken back as many times
// as the kept entity has it, so the merged entity has each such link as many times as the one of the two that had it most.
// Views (`events`) are each a moment, and are never taken back.
function plan(a, b, aLinks, bLinks, events = new Set()) {
  const A = N(a), B = N(b), swap = x => (x === null || x === undefined ? null : N(x) === A ? B : N(x));
  const key = l => [l.type, swap(l.creator), swap(l.entity_in), swap(l.entity_out), l.intent_in ?? '', l.intent_out ?? '', l.value ?? ''].join('|');
  const between = [], twice = [], have = new Map();
  for (const l of bLinks) {
    if (aLinks.some(x => N(x.id) === N(l.id))) continue;     // a link of both is the one between them
    if (events.has(N(l.type))) continue;
    const k = key(l); have.set(k, (have.get(k) || 0) + 1);
  }
  for (const l of [...aLinks].sort((x, y) => N(y.id) - N(x.id))) {      // the newest of the merged entity's copies go first
    const ends = [l.entity_in, l.entity_out].filter(x => x !== null && x !== undefined).map(N);
    if ((ends.includes(A) && ends.includes(B)) || (ends.length === 2 && ends.every(x => x === A || x === B))) { between.push(N(l.id)); continue; }
    if (events.has(N(l.type))) continue;
    const k = key(l), n = have.get(k) || 0;
    if (n > 0) { twice.push(N(l.id)); have.set(k, n - 1); }
  }
  return { between, twice, replaces: [...between, ...twice] };
}

// The handles the site's code names: every short word written between quotes in its files. An entity born with one of
// them is one the code may look for by name, so it is not merged away.
let CODE = null;
function codeNames(dir = path.join(__dirname, '..')) {
  if (CODE) return CODE;
  const set = new Set();
  const files = fs.readdirSync(dir).filter(f => /^[a-z0-9]+\.js$/.test(f)).map(f => path.join(dir, f));
  const apps = path.join(dir, 'apps');                         // each app's own files, named by the id of its entity
  if (fs.existsSync(apps)) files.push(...fs.readdirSync(apps).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(apps, f)));
  const page = path.join(dir, 'page');                         // the page's shared parts (an app's own lie in apps/ with its other files)
  if (fs.existsSync(page)) files.push(...fs.readdirSync(page).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(page, f)));
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/['"`]@?([A-Za-z][A-Za-z0-9]{2,54})['"`]/g)) set.add(m[1].toLowerCase());
  return (CODE = set);
}

module.exports = ({ pool, q, pub, Refuse, born, ENTITY, REMOVAL, holdsAll, extraNames = async () => [],
  uniqueFields = async () => new Set(), lent = async _id => false, superAdmin = async _me => false, powered = async _id => false, after = async _done => {}, log = () => {} }) => {
  const { Say } = pub;
  // who may merge: whoever may take that key action, signed in on the site
  const mayMerge = async me => { if (!me || me.viaKey || me.viaLoop || !(await superAdmin(me).catch(() => false))) throw new Refuse(refused()); };
  const valueOf = u => '@' + u.handle + '\n' + (u.cover || '') + '\n' + (u.name || '') + (u.bio ? '\n' + u.bio : '');
  const findEntity = async (run, ref) => {
    const s = String(ref ?? '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9]{1,55}$/.test(s)) return null;
    return (await mench.entities(run, { named: s }, 'id, version, handle, name, cover, bio, entity_creator AS creator'))[0] || null;
  };
  const events = async () => new Set(((await pub.types(q)).kinds.find(k => k.key === 'views') || { types: [] }).types.map(t => N(t.id)));
  const LINKS = `SELECT id, entity_type AS type, entity_creator AS creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.active_links WHERE entity_in = $1
    UNION SELECT id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.active_links WHERE entity_out = $1
    UNION SELECT id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.active_links WHERE entity_creator = $1`;
  const signsIn = async (run, id) => (await mench.links(run, { entity_in: [EMAIL, PHONE], entity_out: id, alone: true }, '1', '', 1)).length > 0;
  const card = (u, extra) => ({ id: N(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', ...extra });

  // Why this entity is never merged away, whoever it would be merged into, or '' when it may be
  async function keeps(run, me, a, aCount) {
    if (N(a.id) === me.id) return Sx('SayYouAreNotMergedAwayOpenTheOtherEntityAndMerg809l', "You are not merged away: open the other {entity} and merge it into you");
    if (await holdsAll(N(a.id))) return Sx('SayHoldsTheSuperpowerOfIdeationSoItIsNotMergedA2lwc', "@{} holds the {superpower} of {Ideation}, so it is not merged away", a.handle);
    const [k] = await mench.entities(run, { id: N(a.id), given: { a: N(a.id) } }, `EXISTS (SELECT 1 FROM mench.interactions WHERE entity_type = :a) AS type, EXISTS (SELECT 1 FROM mench.interactions WHERE entity_domain = :a) AS site , EXISTS (SELECT 1 FROM mench.interactions WHERE entity_app = :a) AS app, ${born.BORN('u')} AS born`);
    if (!k) return Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists");
    if (k.type) return Sx('SayIsATypeOfLinkOnMenchSoItIsNotMergedAway1hpp', "@{} is a type of {link} on {Mench}, so it is not merged away", a.handle);
    if (k.site) return Sx('SayIsASiteSoItIsNotMergedAway9k6p', "@{} is {a site}, so it is not merged away", a.handle);
    if (aCount > MAY.moved) return Sx('SayHasMoreThanLinksTooManyToMergeHere87ax', "@{} has more than {} {links}: too many to merge here", a.handle, MAY.moved);
    return '';
  }
  // What the site knows the entity merged away as: an app (interactions were written through it), an entity its code looks for by name
  async function known(a) {
    const [k] = await mench.entities(q, { id: N(a.id), given: { a: N(a.id) } }, `EXISTS (SELECT 1 FROM mench.interactions WHERE entity_app = :a) AS app, ${born.BORN('u')} AS born`);
    const names = new Set([...codeNames(), ...(await extraNames()).map(x => String(x).toLowerCase())]);
    return { app: !!(k && k.app), code: !!(k && k.born && names.has(String(k.born).toLowerCase())) };
  }
  // Why nothing is merged into this entity, or '' when something may be
  const takes = async (me, b) => (N(b.id) !== me.id && await holdsAll(N(b.id)) ? Sx('SayNothingIsMergedIntoWhoHoldsTheSuperpowerOfId3v6d', "Nothing is merged into @{}, who holds the {superpower} of {Ideation}", b.handle) : '');
  // Why this merge is not done, or '' when it may be
  async function refusal(run, me, a, b, aCount) {
    if (!a || !b) return Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists");
    if (N(a.id) === N(b.id)) return Sx('SayAnEntityIsNotMergedIntoItself', "{An entity} is not merged into itself");
    if (!mayAll(me) && (await powered(N(a.id)) || await powered(N(b.id)))) return theirs();
    for (const u of [a, b]) if (await lent(N(u.id))) return Sx('SayIsAMadeUpAccountThatALinkOpensSoItIsMergedWi7omd', "@{} is a made-up account that a link opens, so it is merged with nobody", u.handle);      // whoever has the link would be the other one (apps/27238.link.js)
    return await keeps(run, me, a, aCount) || await takes(me, b);
  }
  // For each of these entities (rows with id and handle): how many links name it or were written by it (`links`), why it is
  // never merged away (`away`) and why nothing is merged into it (`into`), each '' when it may be. What Duplicate Contacts
  // (apps/7704966.js) says beside an entity before a merge is offered, by the rules the merge itself goes by.
  async function standing(me, entities) {
    await mayMerge(me);
    const out = new Map();
    for (const u of entities) {
      const [{ n }] = await q(`SELECT count(*)::int AS n FROM (${LINKS}) x`, [N(u.id)]);
      out.set(N(u.id), { links: N(n), away: await keeps(q, me, u, N(n)), into: await takes(me, u) });
    }
    return out;
  }

  // What a merge of `from` into `into` would do: both entities, what moves, what is taken back, and why not if it may not be done
  async function preview(site, me, from, into) {
    await mayMerge(me);
    const a = await findEntity(q, from);
    if (!a) return null;
    const counts = async u => {
      const [r] = await q(`SELECT (SELECT count(*) FROM mench.active_intents WHERE entity_creator = $1) AS intents, (SELECT count(*) FROM mench.active_entities WHERE entity_creator = $1 AND id <> $1) AS made`, [N(u.id)]);
      return { intents: N(r.intents), made: N(r.made) };
    };
    const aLinks = await q(LINKS, [N(a.id)]), fromCard = card(a, { links: aLinks.length, ...(await counts(a)), signsIn: await signsIn(q, N(a.id)) || undefined });
    if (!String(into ?? '').trim()) return { ok: true, from: fromCard };      // the window opens with the entity to merge away
    const b = await findEntity(q, into);
    if (!b) return { ok: true, from: fromCard, refused: Sx('SayThereIsNoEntity32ij', "There is no {entity} @{}", String(into).trim().replace(/^@/, '')) };
    const why = await refusal(q, me, a, b, aLinks.length);
    const bLinks = await q(LINKS, [N(b.id)]), what = await known(a);
    const p = why ? { between: [], twice: [] } : plan(a.id, b.id, aLinks, bLinks, await events());
    return { ok: true, refused: why || undefined, from: fromCard, into: card(b, { links: bLinks.length, ...(await counts(b)) }),
      moves: aLinks.length - p.between.length - p.twice.length, between: p.between.length, twice: p.twice.length,
      app: what.app || undefined, code: what.code || undefined, files: what.app && fs.existsSync(path.join(__dirname, N(a.id) + '.js')) ? N(a.id) : undefined };
  }

  // The merge itself: body { into, keep: { name, handle, cover, bio }: 'from' or 'into' each, confirmed: true }
  async function merge(site, me, from, body) {
    await mayMerge(me);
    if (!body || body.confirmed !== true) throw new Say(Sx('SayConfirmTheMergeFirst', "Confirm the merge first"));
    return one(site, me, from, body.into, body.keep || {});
  }
  // One merge, in a transaction of its own. `keep` says, for each of name, handle, picture and description, whether the
  // kept entity takes the other one's ('from'); left out, it keeps its own, and takes the other's where it has none.
  async function one(site, me, from, into, keep = {}) {
    const kinds = await events(), two = N(await born.idOf(q, 'SaysOfTwo').catch(() => 0)) || 0, unique = [...await uniqueFields().catch(() => new Set())].map(N);
    const { a, b, next, out, back } = await together(pool, async run => {
      const a = await findEntity(run, from), b = await findEntity(run, into);
      const aLinks = a ? await run(LINKS, [N(a.id)]) : [];
      const why = await refusal(run, me, a, b, aLinks.length);
      if (why) throw new Say(why);
      const bLinks = await run(LINKS, [N(b.id)]), p = plan(a.id, b.id, aLinks, bLinks, kinds);
      const [{ intents, made }] = await run(`SELECT (SELECT count(*) FROM mench.active_intents WHERE entity_creator = $1) AS intents, (SELECT count(*) FROM mench.active_entities WHERE entity_creator = $1 AND id <> $1) AS made`, [N(a.id)]);
      let interactions = 0;
      if (p.replaces.length) interactions += await mench.takeBack(run, site.id, me.id, p.replaces);
      // the merge: @a ends, and is @b
      await mench.write(run, site.id, me.id, INCLUDE, { entity_in: N(a.id), entity_out: N(b.id), value: '@' + a.handle + ' merged into @' + b.handle, replaces: N(a.version) });
      interactions++;
      const [gone] = await mench.entities(run, { id: N(a.id) }, '1');
      if (gone) throw new Error('Mench did not take the merge: its write path is not the merging one');
      interactions += two ? await follow(run, site, me, two, N(a.id), N(b.id)) : 0;
      // one of each value no two entities may share: an email or phone number both had, now held twice by the kept entity, is kept
      // once, the first written
      let same = 0;
      if (unique.length) {
        const twice = await run(`SELECT id FROM (SELECT l.id, row_number() OVER (PARTITION BY l.entity_in, ${KEY('l.value')} ORDER BY l.id) AS k FROM mench.active_links l
          WHERE l.entity_out = $1 AND l.entity_in = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.value IS NOT NULL) x WHERE k > 1`, [N(b.id), unique]);
        for (const t of twice) await mench.takeBack(run, site.id, me.id, N(t.id));
        same = twice.length; interactions += same;
      }
      // the details the kept entity has from now on
      const pick = f => (keep[f] === 'from' ? a : keep[f] === 'into' ? b : (b[f] ? b : a))[f] || '', next = { handle: pick('handle') || b.handle, name: pick('name'), cover: pick('cover'), bio: pick('bio') };
      if (next.handle !== b.handle || next.name !== (b.name || '') || next.cover !== (b.cover || '') || next.bio !== (b.bio || '')) {
        await mench.write(run, site.id, me.id, ENTITY, { entity_in: N(b.id), value: valueOf(next), replaces: N(b.version) });
        interactions++;
      }
      const out = { ok: true, into: next.handle, moved: aLinks.length - p.replaces.length, between: p.between.length, twice: p.twice.length + same, intents: N(intents), made: N(made), interactions };
      return { a, b, next, out, back: p.replaces.length + same };
    }).catch(e => { throw e.code === '23505' ? new Say(Sx('SayThatHandleIsTakenKeepTheOtherOne17ln', "That {handle} is taken. Keep the other one")) : e; });
    await after({ from: N(a.id), into: N(b.id) }).catch(e => log('what follows a merge was not done: ' + (e && e.message)));      // born.settle: the births it answers to, read again
    log('member ' + me.id + ' merged @' + a.handle + ' (' + a.id + ') into @' + next.handle + ' (' + b.id + '): ' + out.moved + ' links moved, ' + back + ' taken back, ' + out.intents + ' intents, ' + out.made + ' entities it made');
    return out;
  }

  // What says something of two entities and names @a by its number: said of @b, in the name of whoever said it, or taken back where
  // the same is said of @b already
  async function follow(run, site, me, two, a, b) {
    const rows = await run(`WITH f AS (SELECT entity_out AS id FROM mench.active_links WHERE entity_in = $1 AND entity_type = ${INCLUDE} AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL),
        x AS (SELECT l.* FROM f JOIN mench.active_links l ON l.entity_in = f.id AND l.num = $2 WHERE l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL
          UNION ALL SELECT l.* FROM f JOIN mench.active_links l ON l.entity_out = f.id WHERE l.entity_type = ${LISTED} AND l.num = $2)
      SELECT x.*, EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = x.entity_out AND k.entity_in = x.entity_in AND k.entity_type = x.entity_type AND k.num = $3 AND k.entity_creator = x.entity_creator
        AND k.intent_in IS NOT DISTINCT FROM x.intent_in AND k.intent_out IS NOT DISTINCT FROM x.intent_out) AS had FROM x ORDER BY x.id`, [two, a, b]);
    for (const l of rows) await (l.had ? mench.takeBack(run, site.id, me.id, l.id) : mench.write(run, site.id, l.entity_creator, l.entity_type, { entity_in: l.entity_in, entity_out: l.entity_out, intent_in: l.intent_in, intent_out: l.intent_out, num: b, value: l.value, replaces: l.id }));
    return rows.length;
  }

  // One merge asked by an app of the site that names both entities itself (Duplicate Contacts, apps/7704966.js): the same merge
  // by the same rules, the kept entity keeping its own details and taking the other's where it has none.
  async function into(site, me, from, to) {
    await mayMerge(me);
    return one(site, me, from, to, {});
  }

  return { preview, merge, standing, into, mergedInto: ids => mergedInto(q, ids), get MOST() { return MAY.moved; } };
};
require('../numbers').live(module.exports, { plan, mergedInto, codeNames, SHAPE, get MOST() { return MAY.moved; } });
