// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). Many apps at once, and many skills of them, from a list somebody who runs this Mench has.
// What Mench is, in full: https://mench.com/about
'use strict';
/* One app is added by hand: an entity under a group of @ConnectorGroups. One skill of an app is written in the New window: an intent that references @Skills and the app, each on a line of its own (apps/7704290.js).
   A list of thousands comes in here, some at a time, from a page of the site whoever brings it is signed in on. The list stays with them: nothing here says where it is, and nothing runs by itself.

     apps      { apps: [{ name, handle, about, cover, group, site, is }], look }
               each is an entity of whoever brings it, under its group, with its picture kept in the site's own bucket and the site of its maker (@SiteOfItsMaker) where that is given.
               `cover`: the address of a picture, or the picture itself (data:image/png;base64,…).
               `is`: the entity it is already, by its handle, which is placed there as it is.
               What is on Mench already is given the words it lacks, the picture where it has none kept here (an icon, or one at somebody else's address), and its name in the list's capitals and spaces
               `look`: nothing is written. Each says what Mench holds under that name, for whoever decides whether that is the same thing
     skills    { skills: [{ app, tag, name, about, effect }] }
               each is an intent of the site itself, so it is in place for everybody at once. No word of it is a reference but the ones it ends with
               `effect`: what using it comes to, a choice of @SkillEffects (reads, changes, deletes). One that is there already takes it where it lacks it, and another in place of the one it has

   What is there already is found: an app under a group, by its handle or its name, and a skill of an app, by its hashtag and what it is called. So a list that broke off is sent again, and goes on where it stood.
   What is left out says which part of it was not right (`why`: its name, its group, the entity it is said to be, its app, its hashtag, what it does, its effect, or `taken`). */
const mench = require('../interactions'), together = require('../together'), pub = require('../publish'), { refused } = require('../rights');
const { idsOf } = require('../born'), { INCLUDE, ENTITY, INTENT, MENTION } = require('../ids'), EFFECTS = require('./7748583').births('SkillEffects');
const Sx = require('../say');
const N = Number, low = v => String(v ?? '').toLowerCase(), line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most).trim();
const AT_ONCE = { apps: 60, skills: 600 }, SIDE_BY_SIDE = 6, LETTERS = { name: 120, about: 1500, title: 200, does: 9000 }, LONGEST = 55, TRIES = 9;      // (55: what engine/mench.js takes for a hashtag. TRIES: how many numbers a taken one is tried with)
const bare = v => String(v ?? '').trim().replace(/^[@#]/, ''), letters = v => String(v ?? '').normalize('NFKD').replace(/[^A-Za-z0-9]/g, '');
const hostIn = v => (/^([a-z0-9-]+\.)+[a-z]{2,}$/.exec(low(v).replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')) || [''])[0];

/** What somebody else wrote, as words: a sign that would begin a reference keeps a zero-width space behind it. Pure @param {any} v */
const inert = v => String(v ?? '').replace(/(^|[\s([{"'])([+\-!?:;.,|=_~^*]?[@#])(?=[A-Za-z0-9])/gm, '$1$2\u200b');
/** The same in its lines, with one empty line between two parts at the most. Pure @param {any} v */
const told = v => inert(String(v ?? '').replace(/\r\n?/g, '\n').replace(/[ \t\u00a0]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim());
/** A hashtag no longer than one may be, cut where a word of it begins. Pure @param {string} tag */
function short(tag) { if (tag.length <= LONGEST) return tag; let end = LONGEST; while (end > 30 && !/[A-Z]/.test(tag[end])) end--; return tag.slice(0, end > 30 ? end : LONGEST); }
/** the hashtags one is tried with, the first free one of which it gets: its own, then with a number. Pure @param {string} tag */
const tries = tag => [short(tag), ...Array.from({ length: TRIES - 1 }, (x, i) => { const n = String(i + 2); return short(tag).slice(0, LONGEST - n.length) + n; })];
/** The words of a skill of an app, with what it references by its number: what it is called, what it does, what it is a skill of, and what using it comes to. Pure */
const wordsOf = ({ name, does }, skills, app, effect = 0) => [name, '', ...(does ? [does, ''] : []), '@' + skills, '@' + app, ...(effect ? ['@' + effect] : [])].join('\n');
/** The same words with another effect at their end, in place of the one they had. Pure @param {string} body @param {number} effect @param {number[]} had */
const marked = (body, effect, had) => [...String(body).split('\n').filter(l => !had.some(id => l.trim() === '@' + id)), '@' + effect].join('\n');

/* q, pool      the database.   home()  the site itself.   asks(me, action)  may they (rights.js)
   freeHandle(run, name)       the handle of a new entity.   media, base()  where a picture is kept (media.js) */
module.exports = ({ q, pool, home, asks, freeHandle, media, base = async () => '', log = () => {}, changed = () => {} }) => {
  async function allowed(me, ...actions) { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); for (const a of actions) if (!(await asks(me, a))) throw new pub.Refuse(refused()); }
  const listOf = (v, most) => { const list = (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object'); if (list.length > most) throw new pub.Say(Sx('SayAtOnceAtMost9sel', "{} at once at most", most)); return list; };
  const under = async (run, lists, more = {}) => (lists.length ? mench.links(run, { with: { u: 'entity_out' }, entity_in: lists, entity_type: INCLUDE, alone: true, ...more }, 'l.entity_in AS list, u.id, u.handle, u.name', 'l.id') : []);
  // the groups of @ConnectorGroups, by the handle each has today and by the one it was born with
  async function groupsOf(run) {
    const at = await idsOf(q, ['ConnectorGroups']), rows = await under(run, [N(at.connectorgroups)].filter(Boolean)), births = rows.length ? await mench.interactions(run, { id: rows.map(r => N(r.id)) }, "id, substr(split_part(value, E'\\n', 1), 2) AS born") : [];
    return new Map([...births.map(b => [low(b.born), N(b.id)]), ...rows.map(r => [low(r.handle), N(r.id)])]);
  }
  // a picture that was sent, or stands at another address, kept here: where it is now, or '' where it could not be read
  async function kept(url) {
    const sent = url.startsWith('data:') ? url.indexOf(',') : -1; if ((sent < 0 && !/^https:\/\//.test(url)) || !media || !media.on) return '';
    try { if (sent > 0) return (await media.takeBytes(Buffer.from(url.slice(sent + 1), 'base64'), await base())).url; const got = await media.read(url, media.LIMIT.photo); return got && got.bytes && /^image\//.test(got.type) ? (await media.takeBytes(got.bytes, await base())).url : ''; }
    catch (e) { log('[pms] the picture of an app was not kept: ' + String(e && e.message).slice(0, 120)); return ''; }
  }
  // what an entity that is there already takes of the list: { cover, name, bio } as it is to be, or null where it lacks nothing
  const own = cover => !!media && media.namesIn(cover).length > 0, lacks = (u, a) => !!a.cover && !own(u.cover);
  const dressed = (u, a) => { const now = { cover: a.picture || u.cover, name: !u.name || (low(letters(u.name)) === low(letters(a.name)) && letters(a.name)) ? a.name : u.name, bio: u.bio || a.about }; return now.cover !== u.cover || now.name !== u.name || now.bio !== u.bio ? now : null; };
  const ASKED = `id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`;
  // what Mench holds under these names, by handle and by what it is called: { id, handle, name, cover, about, by, under: where it stands, refs: how many intents name it }
  const holding = async names => (names.length ? await mench.entities(q, { if: `lower(u.handle) = ANY(:handles::text[]) OR lower(coalesce(u.name, '')) = ANY(:names::text[])`, given: { handles: names.map(n => low(letters(n))), names: names.map(low), include: INCLUDE } },
    `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, (SELECT c.handle FROM mench.active_entities c WHERE c.id = u.entity_creator) AS by, (SELECT count(*)::int FROM (SELECT 1 FROM mench.active_links l WHERE l.entity_in = u.id AND l.intent_in IS NOT NULL LIMIT 100) x) AS refs,
      ARRAY(SELECT g.handle FROM mench.active_links x JOIN mench.active_entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.entity_type = :include AND x.intent_in IS NULL AND x.intent_out IS NULL ORDER BY x.id LIMIT 6) AS under`, 'u.id', 1000) : []);

  // `waits`: one that a member adds in Marketplace (apps/6287.adds.js), who was asked there whether they may. The list what waits for a yes stands in: it is placed there, with its group said on the link, and in none; or 0, where they say yes themselves
  async function apps(site, me, body = {}, { waits } = {}) {
    if (waits === undefined) await allowed(me, 'MayApproveConnectors', 'MayPlaceEntities');
    const asked = listOf(body.apps, AT_ONCE.apps).map(a => ({ name: line(a.name, LETTERS.name), handle: letters(a.handle || a.name), about: told(a.about).slice(0, LETTERS.about), cover: String(a.cover || ''), group: low(bare(a.group)), site: hostIn(a.site), is: low(bare(a.is)) }));
    if (body.look) {
      const all = await holding([...new Set(asked.flatMap(a => [a.name, a.handle]))]);
      return { ok: true, apps: asked.map(a => ({ name: a.name, handle: a.handle, found: all.filter(u => low(u.handle) === low(a.handle) || low(u.name) === low(a.name)).map(u => ({ handle: u.handle, name: u.name || '', cover: u.cover, about: u.about, by: u.by, under: u.under, refs: u.refs })) })) };
    }
    const groups = await groupsOf(q), at = await idsOf(q, ['SiteOfItsMaker']), listed = await under(q, [...new Set(groups.values())]), has = new Map(listed.flatMap(r => [['@' + low(r.handle), r], [low(r.name || r.handle), r]]));
    const out = asked.map(a => { const there = has.get('@' + (a.is || low(a.handle))) || (a.is ? null : has.get(low(a.name))); return !a.name ? { ...a, how: 'left', why: 'name' } : there ? { ...a, how: 'there', id: N(there.id), now: there.handle } : !groups.get(a.group) ? { ...a, how: 'left', why: 'group' } : { ...a, how: '' }; });
    const named = out.filter(a => !a.how && a.is), had = named.length ? await mench.entities(q, { named: named.map(a => a.is) }, ASKED) : []; for (const a of named) { const u = had.find(u => low(u.handle) === a.is); if (u) a.id = N(u.id); else Object.assign(a, { how: 'left', why: 'is' }); }
    const old = new Map([...had, ...(out.some(a => a.how === 'there') ? await mench.entities(q, { id: out.filter(a => a.how === 'there').map(a => a.id) }, ASKED) : [])].map(u => [N(u.id), u]));
    // the pictures first, some side by side: nobody waits for another company while Mench's one writer is taken
    const wait = out.filter(a => a.how !== 'left' && a.cover && (!a.id || lacks(old.get(a.id), a))); await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => { for (let a; (a = wait.shift());) a.picture = await kept(a.cover); }));
    const todo = out.filter(a => !a.how || (a.how === 'there' && dressed(old.get(a.id), a)));
    if (todo.length) await together(pool, async run => {
      const ids = todo.map(a => a.id).filter(Boolean), now = new Map((ids.length ? await mench.entities(run, { id: ids }, ASKED) : []).map(u => [N(u.id), u]));
      for (const a of todo) {
        const place = (list, value) => mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: a.id, value }), u = a.id ? now.get(a.id) : null, wears = u && dressed(u, a);
        if (a.id && !u) { Object.assign(a, { how: 'left', why: 'is' }); continue; }
        if (wears) await mench.write(run, site.id, me.id, ENTITY, { entity_in: a.id, value: mench.entityOf({ handle: u.handle, ...wears }), replaces: u.version }); a.dressed = !!wears;
        if (u) { a.now = u.handle; if (a.how) continue; a.how = 'placed'; }
        else { a.now = await freeHandle(run, a.handle); a.id = await mench.write(run, site.id, me.id, ENTITY, { value: mench.entityOf({ handle: a.now, cover: a.picture, name: a.name, bio: a.about }) }); a.how = 'made'; }
        await (waits ? place(waits, '@' + groups.get(a.group)) : place(groups.get(a.group))); if (a.site && at.siteofitsmaker) await place(N(at.siteofitsmaker), a.site);
      }
    });
    const made = out.filter(a => a.how === 'made').length, placed = out.filter(a => a.how === 'placed').length, changes = out.filter(a => a.dressed).length; if (made + placed + changes) { changed(); log('[pms] member ' + me.id + ' brought ' + made + ' new apps, placed ' + placed + ' that were on Mench, and gave ' + changes + ' what they lacked'); }
    return { ok: true, made, placed, there: out.filter(a => a.how === 'there').length, apps: out.map(a => ({ name: a.name, handle: a.now, how: a.how, why: a.why, picture: !!a.picture || undefined, dressed: a.dressed || undefined })) };
  }

  async function skills(site, me, body = {}) {
    await allowed(me, 'MayApproveConnectors', 'MayChangeIntents');
    const asked = listOf(body.skills, AT_ONCE.skills).map(s => ({ app: low(bare(s.app)), name: inert(line(s.name, LETTERS.title)), does: told(s.about), tag: short(letters(s.tag) || letters(s.app + s.name)), effect: String(s.effect || '') }));
    const at = await idsOf(q, ['Skill', 'ConnectorGroups', 'AgentApps', 'AIApps', 'apps', ...Object.values(EFFECTS)]), skill = N(at.skill), effectOf = k => (Object.hasOwn(EFFECTS, k) && N(at[low(EFFECTS[k])])) || 0, effects = Object.keys(EFFECTS).map(effectOf).filter(Boolean); if (!skill) throw new pub.Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
    const lists = [...new Set((await groupsOf(q)).values()), N(at.agentapps), N(at.aiapps), N(at.apps)].filter(Boolean), of = new Map((await under(q, lists, { 'u.named': [...new Set(asked.map(s => s.app))] })).map(r => [low(r.handle), N(r.id)]));
    const why = s => (!of.has(s.app) ? 'app' : !s.name ? 'name' : !/[A-Za-z]/.test(s.tag) ? 'tag' : s.does.length > LETTERS.does ? 'about' : s.effect && !effectOf(s.effect) ? 'effect' : ''), left = asked.filter(why).map(s => ({ app: s.app, tag: s.tag, why: why(s) })), fine = asked.filter(s => !why(s));
    const other = [], done = { made: 0, there: 0, marked: 0 };
    if (fine.length) await together(pool, async run => {
      // who has each of these hashtags: what it is called, what it says, and what it references
      const held = new Map(), look = async tags => { const ask = [...new Set(tags.map(low))].filter(t => !held.has(t)); for (const t of ask) held.set(t, null);
        for (const p of ask.length ? await mench.intents(run, { named: ask, given: { mention: MENTION } }, `p.id, p.version, p.hashtag, coalesce(p.body, '') AS body, split_part(coalesce(p.body, ''), E'\\n', 1) AS title, ARRAY(SELECT l.entity_in FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = :mention AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL) AS names`) : []) held.set(low(p.hashtag), { id: N(p.id), version: N(p.version), tag: p.hashtag, body: p.body, title: p.title, names: p.names.map(N) }); };
      await look(fine.map(s => s.tag)); const twice = new Set(), seen = new Set(); for (const s of fine) { const t = low(s.tag); if (held.get(t) || seen.has(t)) twice.add(s.tag); seen.add(t); } if (twice.size) await look([...twice].flatMap(tries));
      const fresh = [], marks = new Map(), addresses = new Set((await under(run, [N(at.apps)].filter(Boolean))).map(r => low(r.handle)));      // (no intent takes the address of an app: publish.js, appNamed)
      for (const s of fine) {
        const app = of.get(s.app); let tag = '', there = null;
        for (const t of tries(s.tag)) { if (addresses.has(low(t))) continue; if (!held.has(low(t))) await look([t]); const h = held.get(low(t)); if (!h) { tag = t; break; } if (h.names.includes(app) && h.names.includes(skill) && h.title === s.name) { there = h; break; } }
        if (there) { done.there++; const to = effectOf(s.effect); if (to && there.id && !there.names.includes(to)) marks.set(there.id, { ...there, to, had: there.names.filter(id => effects.includes(id)) }); continue; } if (!tag) { left.push({ app: s.app, tag: s.tag, why: 'taken' }); continue; }
        held.set(low(tag), { title: s.name, names: [skill, app] }); if (tag !== s.tag) other.push([s.tag, tag]); fresh.push({ ...s, tag, id: app });
      }
      const ids = await mench.writeAll(run, home(), home(), fresh.map(s => ({ type: INTENT, value: '#' + s.tag + '\n' + wordsOf(s, skill, s.id, effectOf(s.effect)) })));
      await mench.writeAll(run, home(), home(), ids.flatMap((id, i) => [skill, fresh[i].id, effectOf(fresh[i].effect)].filter(Boolean).map((entity_in, n) => ({ type: MENTION, entity_in, intent_in: id, num: n + 1 })))); done.made = fresh.length;
      // what using one that is there comes to: a new version of it that says so, and the link that goes with it
      const all = [...marks.values()], old = all.some(m => m.had.length) ? new Map((await mench.links(run, { intent_in: all.filter(m => m.had.length).map(m => m.id), entity_in: effects, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: MENTION }, 'id, intent_in', 'id')).map(l => [N(l.intent_in), N(l.id)])) : new Map();
      await mench.writeAll(run, home(), home(), all.map(m => ({ type: INTENT, intent_in: m.id, value: '#' + m.tag + '\n' + marked(m.body, m.to, m.had), replaces: m.version })));
      await mench.writeAll(run, home(), home(), all.map(m => ({ type: MENTION, entity_in: m.to, intent_in: m.id, num: 3, replaces: old.get(m.id) }))); done.marked = all.length;
    });
    if (done.made + done.marked) { changed(); log('[pms] member ' + me.id + ' brought ' + done.made + ' skills of ' + new Set(fine.map(s => s.app)).size + ' apps, and said of ' + done.marked + ' that were there what using them comes to'); }
    return { ok: true, ...done, left: left.length ? left : undefined, other: other.length ? other : undefined };
  }
  return { apps, skills };
};
Object.assign(module.exports, { inert, told, short, tries, wordsOf, marked, AT_ONCE });
