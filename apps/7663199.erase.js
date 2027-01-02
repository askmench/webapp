// App 7663199 on mench.com: My Data (@MyData).
// Somebody who asks for it is erased: what Mench says of them is blanked. What Mench is, in full: https://mench.com/about
'use strict';
/* Mench only adds, and this is the one thing that takes something off it: an interaction keeps its number, its time and what it tied together, and what it
   said is blanked, with an interaction beside it that says who asked (mench.takedown, db/schema.sql).

     asked       by themselves, signed in on the site: a link from @AsksToBeErased to them whose value is the day they asked. Nothing is done before whoever may take
                 the key action @MayEraseEntities confirmed it. They are told by email (@EmailWhoMayErase, apps/7931624.js), again each week it waits, and in Messages. They
                 confirm it in the window that shows what goes and what stays. Nobody can say no to it, and where nobody confirms it, it is given a day by itself, so late that it is
                 done DaysErasingMayTake after the asking
     given a day by that yes, or as whoever may do it erases somebody who wrote to us. It is one link, from @ToBeErased to them, whose value is the day, DaysUntilErased
                 ahead, and one from @LostByErasing for each space that loses something by it, which its value names. Where it waited long for its yes the day is sooner: it is
                 done DaysErasingMayTake after it was asked for, at the latest. Until the day, asked for or given, it is taken back with one press: what they asked for themselves by them alone,
                 since anybody else would refuse it by that. Their email address is told at once, of both, so whoever sits down at
                 somebody else's computer erases nobody unseen
     told        whoever runs such a space, by email (what this sets off, apps/7931624.js) and in Messages (3541686.actions.js): they have until that day to keep what the
                 space still needs. Of it being taken back too
     goes        their name, handle, picture and description; how they sign in and are reached; where they are placed and what was noted of them; their passwords,
                 those they shared with a space too, their keys and connections; every intent they wrote, for a space as well, with the versions before it, the ones
                 they took off themselves, what a connection wrote for them alone, and the answers AI models wrote to it, with what one proposed there and what came of it; what they answered, liked and saved; and what they made or sent that nobody else has linked to, a file out of the bucket as well
     stays       what references an entity of the list @StaysWhenErased, and a link of a type on it: what was signed with somebody, what was paid
                 what others wrote, of them too. Where it named them it now names @Erased and their number
     in its way  what somebody has to settle first: an administrator, a space nobody else runs, a connection a space works with, a skill the site works by
     and then    the copies of each night hold it for DaysACopyIsKept more, and are deleted (apps/7880109.js)

   On the day everything is worked out anew from Mench, and done a few hundred interactions at a time, so nobody waits for it. What is blank is done: cut off half
   way, it goes on at the next turn of its job (@JobErase). Their own entity is last, in one change with the request. */
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const Sx = require('../say');
const born = require('../born'), pub = require('../publish'), spaces = require('../spaces'), zones = require('../zones'), together = require('../together');
const entities = require('../entities'), skills = require('../skills'), { may, refused, theirs, mayAll } = require('../rights'), { SHAPE } = require('./7688806');
const { ENTITY, INTENT, REMOVAL, INCLUDE, REPLY, EMAIL, PHONE, IMAGE, VIDEO, AUDIO } = require('../ids'), { sorted } = require('./5840354.share');

const N = Number, DAY = 86400000, AT_ONCE = 300, FEW = 40, KNOWN = 25000, ACTION = 'MayEraseEntities', NAMES = ['AsksToBeErased', 'ToBeErased', 'ErasingRemindedOn', 'LostByErasing', 'StaysWhenErased', 'PMSConnections', 'PMSCompanyOf', 'SignedOutEverywhere', 'VaultEntry', 'SaysOfTwo', 'WhatItShows'];
const MAY = require('../numbers')({ wait: 'DaysUntilErased', most: 'DaysErasingMayTake', copies: 'DaysACopyIsKept', asks: 'TimesErasingIsAskedADay', again: 'DaysBetweenRemindersOfErasing' });
const BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`, NODE = a => `num_nonnulls(${a}.entity_in, ${a}.entity_out, ${a}.intent_in, ${a}.intent_out) = 1`, LIVE = a => `EXISTS (SELECT 1 FROM mench.active_links ll WHERE ll.id = ${a}.id)`;
const ids$ = rows => rows.map(r => N(r.id));

/* pool, q        the database.  home     the id of the home site.  sites()  every site.  session  apps/4269.session.js
   admins         who administers the site.  powered(id)  was it given a key action, or is it one?  holds(id)  does the site itself read this entity?
   lent(id)       is it a made-up account that a link opens?
   realPeople     who among these has an account.  limits  the types that say who reads an intent.  models()  every AI model and its versions
   connections    { remove(me, handle) }: a connection ended as its member would.  files  apps/12524.js: { namesIn(text), drop(name), undeletable() }
   tell(id, { subject, text, site })  an email to them.  reached(id)  do they keep an address?
   after(what, x)  what this sets off (apps/7931624.js).  mayErase()  who may say yes to it: the numbers of everybody who may take ACTION */
module.exports = ({ pool, q, home, sites, session, admins, powered, holds, mayErase = async () => [], lent = async () => false, realPeople, limits, models, connections, files, tell, reached, after = async () => ({}), moved = () => {}, now = Date.now, wait = ms => new Promise(done => setTimeout(done, ms)), log = () => {} }) => {
  const write = work => together(pool, work), Say = pub.Say;
  const cut = async (list, size, work) => { for (let i = 0; i < list.length; i += size) await work(list.slice(i, i + size)); };

  /* ---------- what there is of somebody ---------- */
  // themselves, and every entity that was merged into them: the interactions still name each of those
  async function selves(id) {
    const all = [N(id)];
    for (let from = all; from.length;) { from = ids$(await mench.interactions(q, { with: { c2: 'replaces' }, entity_out: from, if: SHAPE('c', 'c2') }, 'DISTINCT c.entity_in AS id')).filter(x => !all.includes(x)); all.push(...from); }
    return all;
  }
  /* The passwords of a space whose key they hold (apps/5840354.share.js). Theirs go. `stay`: who is in, where somebody else holds a key too. Their own key goes, and `marks` says in whose
     place an empty one is put: by that the browsers of the others see that somebody left, and lock what is left anew */
  async function shares(ids, entry) {
    const at = entry ? await mench.links(q, { entity_type: INCLUDE, entity_in: entry, entity_out: ids, num: mench.SOME, alone: true }, 'DISTINCT l.num AS id') : [], out = { stay: [], marks: [], of: new Map() }; if (!at.length) return out;
    const links = await mench.links(q, { entity_type: INCLUDE, entity_in: entry, num: ids$(at), entity_out: mench.SOME, alone: true }, 'l.id, l.num AS space, l.entity_out AS who, l.value', 'l.id');
    for (const [space, s] of sorted(links)) {
      if (!s.book || ![...s.keys.keys()].some(who => !ids.includes(who))) continue;      // nobody but them could ever open it: it goes
      out.stay.push(N(s.book.link)); const own = s.rows.filter(r => ids.includes(r.by)).length; if (own) out.of.set(N(space), own);
      for (const [who, k] of s.keys) if (ids.includes(who)) if (k.own || k.w) out.marks.push({ link: N(k.link), space, who, n: k.n }); else out.stay.push(N(k.link));
    }
    return out;
  }
  /* What goes and what stays, as Mench stands now. `ties`, `events`: interactions. `intents`, `answers`, `made`: nodes, each { id, live }: one they deleted before
     has words on Mench still. `own`: the connections that are theirs alone, whose mail and bookings go with them */
  async function plan(id) {
    const at = await born.idsOf(q, NAMES), kinds = (await pub.types(q)).kinds, kind = k => (kinds.find(x => x.key === k) || { types: [] }).types.map(x => N(x.id)), views = kind('views'), ideas = kind('ideas'), says = [...kind('mentions'), ...ideas];
    const ids = await selves(id), stay = (await entities.under(q, at.stayswhenerased || 0)).map(e => e.id), p = await spaces.now(), others = new Map();
    for (const s of p.byId.keys()) others.set(s, [...(await spaces.readers([s])).keys()].some(who => !ids.includes(who)));
    const conns = at.pmsconnections ? (await mench.interactions(q, { with: { c2: 'entity_out', 'u?': 'entity_out' }, entity_in: at.pmsconnections, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, by: '1, 2, 3', given: { pmsconnections: at.pmsconnections, x: at.pmscompanyof || 0 } }, `c.entity_out AS id, c2.entity_creator AS maker, u.handle, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = :pmsconnections AND l.entity_out = c.entity_out AND l.entity_type = ${INCLUDE} AND ${BARE('l')}) AS live, ARRAY(SELECT DISTINCT k.num FROM mench.interactions k WHERE k.entity_in = :x AND k.entity_out = c.entity_out AND k.num IS NOT NULL) AS spaces`))
      .map(c => ({ id: N(c.id), handle: c.handle || '', live: c.live, theirs: ids.includes(N(c.maker)), spaces: c.spaces.map(N).filter(s => others.get(s)) })) : [];
    const own = conns.filter(c => c.theirs && !c.spaces.length), read = [...[...others].filter(x => x[1]).map(x => x[0]), ...conns.filter(c => !own.includes(c)).map(c => c.id)], makers = [...ids, ...own.map(c => c.id)];
    const WORDS = `(p.id IS NOT NULL OR EXISTS (SELECT 1 FROM mench.interactions v WHERE v.intent_in = c.id AND ${NODE('v')} AND v.value IS NOT NULL))`, KEPT = x => `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = ${x} AND k.entity_in = ANY($2::bigint[]))`;

    // what they wrote, or a connection of theirs alone did; what is kept to such a connection; and what any connection wrote for nobody but them: a document it keeps in step, what an AI model read there for them
    const wrote = (await q(`SELECT c.id, p.id IS NOT NULL AS live, ${KEPT('c.id')} AS kept, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = c.id AND l.entity_type = ANY($3::bigint[]) AND l.entity_in = ANY($4::bigint[])) AS work
      FROM mench.interactions c LEFT JOIN mench.active_intents p ON p.id = c.id WHERE c.id IN (SELECT m.id FROM mench.interactions m WHERE m.entity_creator = ANY($6::bigint[]) AND m.entity_type = ${INTENT} AND m.intent_in = m.id UNION SELECT o.intent_in FROM mench.interactions o WHERE o.entity_in = ANY($5::bigint[]) AND o.entity_type = ANY($3::bigint[]) AND o.intent_in IS NOT NULL
          UNION SELECT o.intent_in FROM mench.interactions o JOIN mench.interactions m ON m.id = o.intent_in AND m.entity_creator = ANY($7::bigint[]) WHERE o.entity_in = ANY($1::bigint[]) AND o.entity_type = ANY($3::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.interactions x WHERE x.intent_in = o.intent_in AND x.entity_type = ANY($3::bigint[]) AND x.entity_in <> ALL($1::bigint[])))
        AND ${WORDS} ORDER BY c.id`, [ids, stay, limits, read, own.map(c => c.id), makers, conns.map(c => c.id)])).map(r => ({ ...r, id: N(r.id) }));
    const intents = wrote.filter(r => !r.kept), going = new Set(intents.map(r => r.id)), answers = [], ais = [...await models()].map(N);
    // what an AI model wrote to it, and the intents its answer is made of, as long as no other intent leads to those
    for (let from = [...going], n = 0; from.length && ais.length && n < 6; n++) {
      const next = (await q(`SELECT DISTINCT b.id, p.id IS NOT NULL AS live, ${KEPT('b.id')} AS kept FROM (SELECT x.intent_in AS id FROM mench.interactions x WHERE x.intent_out = ANY($1::bigint[]) AND x.entity_type = ${REPLY} AND x.entity_in IS NULL
          UNION SELECT x.intent_out FROM mench.interactions x JOIN mench.interactions a ON a.id = x.intent_in AND a.entity_creator = ANY($3::bigint[]) WHERE x.intent_in = ANY($1::bigint[]) AND x.entity_type = ANY($4::bigint[]) AND x.intent_out IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_out = x.intent_out AND o.intent_in <> x.intent_in)) y
        JOIN mench.interactions b ON b.id = y.id AND b.entity_creator = ANY($3::bigint[]) JOIN mench.interactions c ON c.id = b.id LEFT JOIN mench.active_intents p ON p.id = b.id WHERE ${WORDS} ORDER BY b.id`, [from, stay, ais, ideas])).map(r => ({ ...r, id: N(r.id) })).filter(r => !r.kept && !going.has(r.id));
      next.forEach(r => going.add(r.id)); answers.push(...next); from = next.map(r => r.id);
    }
    // what ties them to another entity, by who it is of or by the second entity it names (@SaysOfTwo)
    const two = at.saysoftwo ? (await entities.under(q, at.saysoftwo)).map(e => e.id) : [];
    const share = await shares(ids, at.vaultentry), gone = [...going], ties = await mench.interactions(q, { entity_in: mench.SOME, entity_out: mench.SOME, alone: true, entity_type: { not: stay }, id: { not: share.stay }, if: `(c.entity_in = ANY(:ids::bigint[]) OR c.entity_out = ANY(:ids::bigint[]) OR (c.num = ANY(:ids::bigint[]) AND c.entity_type = ${INCLUDE} AND c.entity_in = ANY(:two::bigint[]))) AND (c.value IS NOT NULL OR ${LIVE('c')}) AND c.entity_in <> ALL(:x::bigint[])`, given: { ids, two, x: [at.signedouteverywhere || 0] } }, 'c.id, c.entity_in', 'c.id'), last = [EMAIL, PHONE, at.tobeerased || 0, at.askstobeerased || 0, at.lostbyerasing || 0];
    const events = ids$(await q(`SELECT c.id FROM mench.interactions c WHERE c.entity_creator = ANY($1::bigint[]) AND (c.entity_in = ANY($1::bigint[]) OR c.entity_out = ANY($1::bigint[])) AND num_nonnulls(c.intent_in, c.intent_out) > 0 AND c.entity_type <> ALL($3::bigint[]) AND c.entity_type <> ALL($2::bigint[])
      AND (c.value IS NOT NULL OR ${LIVE('c')}) AND NOT ${KEPT('coalesce(c.intent_in, c.intent_out)')} ORDER BY c.id`, [ids, stay, says]));
    // what they made, and the pictures an AI model made for them: gone unless somebody else has linked to it, or an intent that stays shows it. (A line of an AI model that says what a photo of theirs shows holds nothing back, and goes with the photo: apps/3904406.shows.js)
    const made = (await mench.interactions(q, { with: { 'u?': 'id' }, id: { not: ids }, if: `c.id IN (SELECT m.id FROM mench.interactions m WHERE m.entity_creator = ANY(:makers::bigint[]) AND m.entity_type = ${ENTITY} AND m.entity_in = m.id UNION SELECT s.entity_in FROM mench.interactions s JOIN mench.interactions f ON f.entity_out = s.entity_in AND f.entity_in IN (${[IMAGE, VIDEO, AUDIO].join(', ')}) JOIN mench.interactions m ON m.id = s.entity_in AND m.entity_creator = ANY(:ais::bigint[]) WHERE s.intent_in = ANY(:gone::bigint[])) AND (u.id IS NOT NULL OR EXISTS (SELECT 1 FROM mench.interactions v WHERE v.entity_in = c.id AND ${NODE('v')} AND v.value IS NOT NULL))`, given: { makers, ais, gone, views, shows: at.whatitshows || 0 } }, `c.id, u.id IS NOT NULL AS live, u.id IS NOT NULL AND EXISTS (SELECT 1 FROM mench.active_links l WHERE (l.entity_in = u.id OR l.entity_out = u.id) AND l.entity_type <> ALL(:views::bigint[]) AND ((num_nonnulls(l.intent_in, l.intent_out) = 0 AND l.entity_creator <> ALL(:makers::bigint[]) AND l.entity_creator <> c.entity_creator AND l.entity_in IS DISTINCT FROM :shows::bigint) OR (num_nonnulls(l.intent_in, l.intent_out) > 0 AND coalesce(l.intent_in, l.intent_out) <> ALL(:gone::bigint[])))) AS held, EXISTS (SELECT 1 FROM mench.interactions f WHERE f.entity_out = c.id AND f.entity_in IN (${[IMAGE, VIDEO, AUDIO].join(', ')}) AND f.entity_type = ${INCLUDE}) AS file`, 'c.id'))
      .map(r => ({ ...r, id: N(r.id) })).map(r => ({ ...r, held: r.held || (r.live && (holds(r.id) || others.get(r.id) === true || conns.some(c => c.id === r.id && !own.includes(c)))) }));
    // `pens`: whose words at an intent that goes are part of it: theirs, those of an AI model that answered them, and of a connection of theirs, such as what a model proposed there and what came of it
    return { ids, pens: [...ids, ...ais, ...conns.filter(c => c.theirs).map(c => c.id)], at, views, conns, own, p, others, marks: share.marks, intents, answers, shared: share.of, events, ties: ids$(ties.filter(r => !last.includes(N(r.entity_in)))), last: ids$(ties.filter(r => last.includes(N(r.entity_in)))), made: made.filter(r => !r.held), stays: { kept: wrote.filter(r => r.live && r.kept).length, made: made.filter(r => r.held).length } };
  }
  // Whoever runs a space without these: its administrators, else those of the nearest space above that has one, up to a closed space
  const near = (p, id, but) => { for (let t = p.byId.get(id); t; t = t.closed ? null : p.byId.get(t.up)) { const who = [...t.people].filter(([w, role]) => role === 'admin' && !but.includes(w)).map(([w]) => w); if (who.length) return who; } return []; };
  /* What the spaces lose that others are in, the most first: what was written for one, or through a connection it works with, and the passwords shared with it. [{ id, handle, intents, shared }] */
  async function losses(x) {
    const work = ids$(x.intents.filter(r => r.live && r.work)), of = new Map(), through = new Map(x.conns.map(c => [c.id, c.spaces]));
    for (const r of work.length ? await mench.links(q, { intent_in: work, entity_type: limits, entity_in: mench.SOME }, 'DISTINCT l.entity_in AS at, l.intent_in AS id') : [])
      for (const s of x.others.get(N(r.at)) ? [N(r.at)] : through.get(N(r.at)) || []) (of.get(s) || of.set(s, new Set()).get(s)).add(r.id);
    return [...new Set([...of.keys(), ...x.shared.keys()])].filter(id => x.p.byId.has(id)).map(id => ({ id, handle: x.p.byId.get(id).handle, intents: (of.get(id) || new Set()).size, shared: x.shared.get(id) || 0 })).sort((a, b) => b.intents + b.shared - a.intents - a.shared || a.id - b.id);
  }
  /* What has to be settled before they can be erased, each a sentence: nothing of a space, or of the site, breaks because somebody left it */
  function inTheWay(u, x) {
    const out = [], id = N(u.id), name = '@' + u.handle, space = s => '@' + x.p.byId.get(s).handle;
    if (admins.has(id)) out.push(Sx('SayIsAnAdministratorTakeThatSuperpowerBackFirst0qv7', "{} is {an administrator}. Take that {superpower} back first, in {Superpowers}.", name));
    else if (holds(id)) out.push(Sx('SayIsAnEntityTheSiteItselfReadsSoItStays0m64', "{} is {an entity} the {site} itself reads, so it stays.", name));
    for (const t of x.p.byId.values()) if (t.people.get(id) === 'admin' && x.others.get(t.id) && !near(x.p, t.id, [id]).length)
      out.push(Sx('SayNobodyElseRunsMakeSomebodyAnAdministratorThe5it7', "Nobody else runs {}. Make somebody {an administrator} there first, in {Spaces}.", '@' + t.handle));
    for (const c of x.conns) if (c.theirs && c.live && c.spaces.length) out.push(Sx('SayWorksWithAConnectionThatMadeSomebodyElseTher98z1', "{} works with {}, {a connection} that {} made. Somebody else there connects it first, and then theirs is removed, in {Connectors}.", space(c.spaces[0]), '@' + c.handle, name));
    const works = x.intents.filter(r => r.live && skills.needed(r.id)).length; if (works) out.push(Sx('SayMenchWorksBySkillsThatWroteAnAdministratorWr5gz5', "{Mench} works by {skills} that {} wrote ({}). {An administrator} writes them anew first.", name, works));
    return out;
  }

  /* ---------- asking for it ---------- */
  // whom it is about, for whoever may ask: { u, own }
  async function subject(me, ref) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const s = String(ref ?? '').trim().replace(/^@/, ''), [u] = await q(`SELECT id, version, handle, name, cover, entity_creator AS creator FROM mench.active_entities WHERE ${!s || /^\d{1,18}$/.test(s) ? 'id = $1' : 'lower(handle) = lower($1)'} ORDER BY id LIMIT 1`, [s || me.id]);
    if (!u) throw new Say(Sx('SayThereIsNoSuchMember', "There is no such {member}"));
    const own = N(u.id) === N(me.id);
    if (!own && !may(me, ACTION)) throw new pub.Refuse(refused());
    if (own && await lent(N(u.id))) throw new pub.Refuse(Sx('SayThisAccountIsNobodysALinkOpensItWhoeverMadeT9qkf', "This account is nobody's: a link opens it. Whoever made the link has it erased"));      // (apps/27238.link.js)
    if (!own && !mayAll(me) && await powered(N(u.id))) throw new pub.Refuse(theirs());
    return { u, own };
  }
  // the day they were given: { link, day, by, asked: they had asked for it themselves, and this took the place of that }
  const standing = async (id, run = q) => { const at = await born.idsOf(q, NAMES), [l] = at.tobeerased ? await mench.links(run, { entity_in: at.tobeerased, entity_out: id, entity_type: INCLUDE, alone: true }, 'id, value, entity_creator AS creator', 'l.id + 0 DESC', 1) : []; if (!l) return null;
    const own = at.askstobeerased ? await mench.interactions(run, { with: { c2: 'replaces' }, id: l.id, if: 'c2.entity_in = :asks', given: { asks: at.askstobeerased } }, 'c.id') : [];
    return { link: N(l.id), day: String(l.value).slice(0, 10), by: N(l.creator), asked: own.length > 0 }; };
  // whoever asked and has no yes yet: { link, day: when they asked }. And in how many days they are erased once it is given
  const waiting = async (id, run = q) => { const at = await born.idsOf(q, NAMES), [l] = at.askstobeerased ? await mench.links(run, { entity_in: at.askstobeerased, entity_out: id, entity_type: INCLUDE, alone: true }, 'id, value', 'l.id + 0 DESC', 1) : []; return l ? { link: N(l.id), day: String(l.value).slice(0, 10) } : null; };
  const since = async day => Math.max(0, Math.round((Date.parse(await dayOf()) - Date.parse(day)) / DAY) || 0), ahead = async w => (w ? Math.max(1, Math.min(MAY.wait, MAY.most - await since(w.day))) : MAY.wait);
  const isPerson = async id => (await realPeople([id])).human.has(id) || (await mench.interactions(q, { entity_in: [EMAIL, PHONE], entity_out: id, alone: true }, '1', '', 1)).length > 0;
  const say = (id, mail) => tell(id, mail).then(no => { if (no) log('[erase] entity ' + id + ' was not emailed: ' + no); }, e => log('[erase] entity ' + id + ' was not emailed: ' + String(e && e.message).slice(0, 160)));
  /* Whoever runs the spaces that lose something is emailed once, of those they run: how much of each and on which day, or, with no day, that it was taken back. One of the works a change
     sets off (@EmailWhoRunsTheirSpaces, apps/7931624.js). `but`: who knows it already */
  const many = (n, one, more) => (n ? [n === 1 ? one() : more(n)] : []), lost = s => '- @' + s.handle + ': ' + [...many(s.intents, () => Sx('Say1Intent2zao', "1 {intent}"), n => Sx('SayIntents0htp', "{} {intents}", n)), ...many(s.shared, () => Sx('Say1SharedCredential0fhl', "1 shared {credential}"), n => Sx('SaySharedCredentials2h7x', "{} shared {credentials}", n))].join(', ');
  async function emailRunners({ site, u, day, list, but }) {
    const p = await spaces.now(), who = new Map(); for (const s of list) for (const w of near(p, s.id, but)) (who.get(w) || who.set(w, []).get(w)).push(s);
    const mail = theirs => (!day ? { subject: Sx('SayIsNotErasedAfterAll7fli', "@{} is not erased after all", u.handle), text: Sx('SayTheyTookItBackWhatTheyWroteForTheSpacesYouRu0f8u', "They took it back. What they wrote for the {spaces} you run stays: {}.", theirs.map(s => '@' + s.handle).join(', ')) }
      : { subject: Sx('SayAskedToBeErasedFrom1w94', "@{} asked to be erased from {}", u.handle, site.name), text: [
        Sx('SayItWillBeDoneOnWhatTheyWroteIsErasedThenForAS2amo', "It will be done on {}. What they wrote is erased then, for {a space} too, and so are the {credentials} they shared with it. In the {spaces} you run that is:", day), theirs.map(lost).join('\n'),
        Sx('SayKeepWhatYouStillNeedBeforeThatDayWhatYouCanR8m2d', "Keep what you still need before that day. What you can read of theirs: {}", 'https://' + site.host + '/@' + u.handle), Sx('SayTheyCanTakeItBackUntilThenAndYouAreToldIfThe6mxd', "They can take it back until then, and you are told if they do.")].join('\n\n') });
    await Promise.all([...who].map(([w, theirs]) => say(w, { site, ...mail(theirs) })));
  }
  // Whoever may give it is emailed that somebody asked: at once, and again each week it waits. One of the works a change sets off (@EmailWhoMayErase, apps/7931624.js)
  async function emailWhoMay({ site, id, handle, day }) {
    const last = new Date(Date.parse(day) + MAY.most * DAY).toISOString().slice(0, 10);
    await Promise.all((await mayErase()).filter(w => N(w) !== N(id)).map(w => say(N(w), { site, subject: Sx('SayAsksToBeErasedFrom1jh0', "@{} asks to be erased from {}", handle, site.name), text: [
      Sx('SayTheyAskedOnYouConfirmItOrSomebodyElseWhoMayN0rzc', "They asked on {}. You confirm it, or somebody else who may. Nobody can refuse it, and if nobody confirms it, it goes ahead by itself.", day), Sx('SayPressEraseInTheMenuOfTheirPageToSeeWhatGoesA1b4o', "Press {Erase} in the menu of their page to see what goes and what stays, and to confirm it: {}", 'https://' + site.host + '/@' + handle),
      Sx('SayItIsDoneWithinDaysOfTheirAskingSoByAtTheLate8f2h', "It is done within {} days of their asking, so by {} at the latest.", MAY.most, last)].join('\n\n') })));
  }
  const dayOf = async (ahead = 0) => zones.dayIn((await zones.now(q)).site, now() + ahead * DAY), shell = id => 'Erased' + id;

  /** What erasing somebody would do, for the window: nothing is written. @param me @param {string} ref their handle; none for themselves */
  async function preview(me, ref) {
    const { u, own } = await subject(me, ref), id = N(u.id); if (u.handle === shell(id)) throw new Say(Sx('SayWasErasedAlready43aa', "@{} was erased already", u.handle));
    const x = await plan(id), why = await isPerson(id) ? inTheWay(u, x) : [Sx('SayIsNotAPersonDeleteItInstead8mys', "{} is not a person. Delete it instead.", '@' + u.handle)], live = list => list.filter(r => r.live).length, asked = await standing(id), w = await waiting(id);
    return { ok: true, entity: { handle: u.handle, name: u.name || '', cover: u.cover || '' }, own, needsYes: own && !may(me, ACTION), why, day: await dayOf(await ahead(w)), wait: MAY.wait, copies: MAY.copies, asked: asked ? { day: asked.day, own: asked.asked } : null, waits: w ? { day: w.day } : null, told: await reached(id), tells: (await losses(x)).filter(s => near(x.p, s.id, [...x.ids, N(me.id)]).length).map(s => '@' + s.handle), from: x.conns.filter(c => c.live && !x.own.includes(c) && c.id === N(u.creator)).map(c => '@' + c.handle)[0] || '',
      goes: { intents: live(x.intents), work: live(x.intents.filter(r => r.work)), shared: [...x.shared.values()].reduce((n, k) => n + k, 0), answers: live(x.answers), files: x.made.filter(r => r.live && r.file).length, made: x.made.filter(r => r.live && !r.file && !x.own.some(c => c.id === r.id)).length, connections: x.own.filter(c => c.live).length }, stays: x.stays };
  }
  // nobody waits any more: when they were last spoken of is said no more either (firstToday)
  const over = async (run, site, me, id) => { const list = (await born.idsOf(run, NAMES)).erasingremindedon, had = list ? await mench.links(run, { entity_in: list, entity_out: id, entity_type: INCLUDE, alone: true }, 'l.id') : []; if (had.length) await mench.takeBack(run, site.id, me.id, ids$(had)); };
  // how often that was asked for in a day (each time others are written to)
  const often = async (run, list, id) => { const [had] = await mench.interactions(run, { entity_in: list, entity_out: id, entity_type: INCLUDE, alone: true, if: `c.time > now() - interval '1 day'` }, 'count(*)::int AS n');
    if (had.n >= MAY.asks) throw new Say(Sx('SayThatWasAskedForTimesInADayAskAgainTomorrow0x1i', "That was asked for {} times in a day. Ask again tomorrow", had.n)); };
  const NOT_YOU = () => Sx('SayIfItWasNotYouWhoAskedTakeItBackAndPressSignO6wok', "If it was not you who asked, take it back, and press {Sign Out} in the menu of your {profile}: it signs you out on every device."), TAKE_BACK = (site, u) => Sx('SayUntilThenYouCanTakeItBackOnYourProfile9kpu', "Until then you can take it back on your {profile}: {}", 'https://' + site.host + '/@' + u.handle);
  /** Asked for, by themselves: it waits for a yes. Or given a day, by whoever may: their yes, or for somebody who wrote to us. body: { entity, confirm: their handle, typed } */
  async function ask(site, me, body) {
    const { u, own } = await subject(me, body.entity), id = N(u.id), at = await born.idsOf(q, NAMES), alone = own && !may(me, ACTION);
    if (!at.tobeerased || (alone && !at.askstobeerased)) throw new Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
    if (String(body.confirm ?? '').trim().replace(/^@/, '').toLowerCase() !== u.handle.toLowerCase()) throw new Say(Sx('SayTypeToConfirm6u2s', "Type @{} to confirm", u.handle));
    const x = await isPerson(id) ? await plan(id) : null, why = x ? inTheWay(u, x) : [Sx('SayIsNotAPersonDeleteItInstead8mys', "{} is not a person. Delete it instead.", '@' + u.handle)]; if (why.length) throw new Say(why[0]);
    const twice = async (run, lists) => { if ((await mench.links(run, { entity_in: lists.filter(Boolean), entity_out: id, entity_type: INCLUDE, alone: true }, '1')).length) throw new Say(Sx('SayThatWasAskedForAlready', "That was asked for already")); };
    if (alone) {
      const day = await dayOf();
      await write(async run => { await twice(run, [at.tobeerased, at.askstobeerased]); await often(run, at.askstobeerased, id); await mench.write(run, site.id, me.id, INCLUDE, { entity_in: at.askstobeerased, entity_out: id, value: day }); });
      moved(); log('[erase] member ' + me.id + ' asked to be erased, and waits for a yes');
      await say(id, { site, subject: Sx('SayYouAskedToBeErasedFrom03f8', "You asked to be erased from {}", site.name), text: [Sx('SayAnAdministratorConfirmsItFirstAndCannotRefus1ah0', "{An administrator} confirms it first, and cannot refuse it. If nobody does, it goes ahead by itself. You are told the day it is done, which is {} days after you asked at the latest: who you are here, what you wrote and the files you sent are blanked then, and cannot be brought back.", MAY.most), TAKE_BACK(site, u), NOT_YOU()].join('\n\n') });
      await after('WhenErasingWaitsForAYes', { waits: { site, id, handle: u.handle, day } });
      return { ok: true, waits: true };
    }
    const day = await give(site, me, u, x, async run => { await twice(run, [at.tobeerased]); await often(run, at.tobeerased, id); });
    return { ok: true, day };
  }
  // A day is set, and everybody whom it touches is told. `by`: whoever confirmed it, or they themselves, who asked, where nobody did. `first`: what has to hold still as it is written
  async function give(site, by, u, x, first) {
    const id = N(u.id), at = await born.idsOf(q, NAMES), day = await dayOf(await ahead(await waiting(id))), list = await losses(x);
    await write(async run => {
      await first(run); const w = await waiting(id, run);
      await mench.write(run, site.id, by.id, INCLUDE, { entity_in: at.tobeerased, entity_out: id, value: day, replaces: w && w.link }); await over(run, site, by, id);      // (it takes the place of what was asked for)
      if (at.lostbyerasing) for (const s of list) await mench.write(run, site.id, by.id, INCLUDE, { entity_in: at.lostbyerasing, entity_out: id, value: '@' + s.id });      // (as its value, which nobody else reads and which is blanked with them on the day: a number is neither)
    });
    moved(); log('[erase] member ' + by.id + ' said that ' + (N(by.id) === id ? 'they' : 'entity ' + id) + ' be erased on ' + day);
    await say(id, { site, subject: Sx('SayYouWillBeErasedFromOn8pef', "You will be erased from {} on {}", site.name, day), text: [Sx('SayMenchWasAskedToEraseYouItWillBeDoneOnWhoYouA3cxa', "{Mench} was asked to erase you. It will be done on {}: who you are here, what you wrote and the files you sent are blanked, and cannot be brought back.", day), TAKE_BACK(site, u), NOT_YOU()].join('\n\n') });
    await after('WhenSomebodyAsksToBeErased', { erasing: { site, u, day, list, but: [...x.ids, N(by.id)] } });
    return day;
  }
  /** Taken back, before a yes or before its day: what they asked for themselves by them alone. body: { entity } */
  async function back(site, me, body) {
    const { u, own } = await subject(me, body.entity), id = N(u.id), at = await born.idsOf(q, NAMES), day = own ? null : await standing(id);
    if (!own && ((day && day.asked) || await waiting(id))) throw new pub.Refuse(Sx('SayAskedForThisThemselvesSoOnlyTheyCanTakeItBac1yun', "@{} asked for this themselves, so only they can take it back", u.handle));
    const had = await write(async run => { const rows = await mench.links(run, { entity_in: [at.tobeerased, at.askstobeerased, at.lostbyerasing].filter(Boolean), entity_out: id, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.value', 'l.id'); for (const l of rows) await mench.takeBack(run, site.id, me.id, l.id); if (rows.length) await over(run, site, me, id); return rows; });
    if (!had.length) throw new Say(Sx('SayNobodyAskedForThatOrItIsDone8dqu', "Nobody asked for that, or it is done"));
    moved(); log('[erase] member ' + me.id + ' took it back that entity ' + id + ' be erased');
    const p = await spaces.now(), list = [...new Set(had.filter(l => N(l.entity_in) === at.lostbyerasing).map(l => N(String(l.value).slice(1))))].filter(s => p.byId.has(s)).map(s => ({ id: s, handle: p.byId.get(s).handle }));
    if (had.some(l => N(l.entity_in) === at.tobeerased)) await after('WhenErasingIsTakenBack', { erasing: { site, u, list, but: [id, N(me.id)] } });      // (before a yes nobody who runs a space was told)
    return { ok: true };
  }

  /* ---------- the day ---------- */
  // What these interactions said is blanked, which takes back a link that stands; one that says nothing, or whose words are somebody else's, is only taken back
  async function take(by, list, words = () => true) {
    await cut(list, AT_ONCE, some => write(async run => {
      const rows = await mench.interactions(run, { id: some }, `c.id, c.entity_type AS type, c.entity_creator AS creator, c.value IS NOT NULL AS said, ${LIVE('c')} AS live`, 'c.id'), blank = rows.filter(r => r.said && words(r)), end = rows.filter(r => r.live && !blank.includes(r));
      if (end.length) await mench.takeBack(run, home, by, ids$(end));
      if (blank.length) await run(`SELECT count(mench.takedown(x.id, $1, ${REMOVAL})) FROM (SELECT unnest($2::bigint[]) AS id ORDER BY 1) x`, [by, ids$(blank)]);
    }));
  }
  // The files these words show, out of the bucket: those that no entity, intent or link that stands shows any more
  async function fileless(texts) {
    for (const name of new Set(texts.flatMap(files.namesIn))) {
      const like = '%' + name + '%', [r] = await q(`SELECT EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.cover LIKE $1) OR EXISTS (SELECT 1 FROM mench.active_intents p WHERE p.body LIKE $1)
        OR EXISTS (SELECT 1 FROM mench.active_links l WHERE lower(l.value) LIKE $1 AND l.value !~ '^[0-9]{10}' AND l.value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T') AS shown`, [like]);
      if (!r.shown) await files.drop(name);
    }
  }
  // Intents or entities, gone: first off every page, then their files out of the bucket, then the words of every version. `side`: which of the two
  async function nodes(by, x, list, side) {
    const table = side === 'intent' ? 'active_intents' : 'active_entities', ends = a => side === 'intent' ? `(${a}.intent_in = ANY($1::bigint[]) OR ${a}.intent_out = ANY($1::bigint[]))` : `(${a}.entity_in = ANY($1::bigint[]) OR ${a}.entity_out = ANY($1::bigint[]))`;
    /* Nothing opens on the way. What says who reads an intent goes in the one change that takes the intent off, and what keeps an intent of somebody else closed (to whoever saw this one)
       stays, as it does when an intent or an entity is deleted (apps/31912.js) */
    const says = `(l.entity_type IN (${limits.join(', ')}) AND l.intent_in IS NOT NULL)`, theirs = side === 'intent' ? `(${says} AND l.intent_in <> ALL($1::bigint[]))` : says;
    // a line of an intent, and a tie of an entity, says what they wrote; what somebody else said at it is theirs, and is only taken off
    const words = r => x.pens.includes(N(r.creator)) || (side === 'intent' ? !x.views.includes(N(r.type)) : true);
    await cut(list, FEW, async some => {
      const interactions = async (what = '') => ids$(await q(`SELECT c.id FROM mench.interactions c WHERE ${side === 'intent' ? 'c.intent_in = ANY($1::bigint[])' : ends('c') + ' AND ' + BARE('c')} AND NOT ${NODE('c')} ${what} ORDER BY c.id`, [some]));
      await take(by, ids$(await q(`SELECT l.id FROM mench.active_links l WHERE ${ends('l')} AND NOT ${says} ORDER BY l.id`, [some])), () => false);
      await write(async run => {
        for (const l of await run(`SELECT l.id FROM mench.active_links l WHERE ${ends('l')} AND NOT ${theirs}`, [some])) await mench.takeBack(run, home, by, l.id);      // (who reads it, and what was linked to it since)
        for (const n of await run(`SELECT version AS id FROM mench.${table} WHERE id = ANY($1::bigint[]) ORDER BY id`, [some])) await mench.takeBack(run, home, by, n.id);
      });
      const versions = await q(`SELECT c.id, c.value FROM mench.interactions c WHERE c.${side}_in = ANY($1::bigint[]) AND ${NODE('c')} AND c.value IS NOT NULL ORDER BY c.id`, [some]), said = await mench.interactions(q, { id: await interactions(), value: mench.SOME }, 'c.value');
      await fileless([...versions, ...said].map(r => String(r.value)));
      await take(by, await interactions('AND c.value IS NOT NULL'), words); await take(by, ids$(versions));
    });
  }
  /** One person, on their day. @param row the request: { id, entity_out, value, creator } */
  async function erase(row) {
    const id = N(row.entity_out), by = N(row.creator), [u] = await mench.entities(q, { id }, 'id, version, handle'); if (!u) return;
    let x = await plan(id); const why = inTheWay(u, x), sum = { intents: 0, files: 0, interactions: 0 }; if (x.made.some(r => r.file)) why.push(...[await files.undeletable()].filter(Boolean)); if (why.length) throw new Error('entity ' + id + ' cannot be erased yet. ' + why.join(' '));      // (nothing is blanked before all of it can be)
    for (const s of await sites()) if (!await session.everywhere(s, { id })) throw new Error('entity ' + id + ' could not be signed out of @' + s.handle);      // signed out first, of every site, so nothing is written meanwhile
    for (const c of x.own) if (c.live) await connections.remove({ id, handle: u.handle }, c.handle);
    for (let n = 0; ; n++) {
      x = await plan(id); const left = x.ties.length + x.events.length + x.intents.length + x.answers.length + x.made.length; if (!left) break;
      if (n > 4) throw new Error('entity ' + id + ' is not erased: ' + left + ' things of theirs are still there after five rounds');
      if (x.marks.length) await write(async run => { for (const k of x.marks) await mench.write(run, home, by, INCLUDE, { entity_in: x.at.vaultentry, entity_out: k.who, num: k.space, value: JSON.stringify({ k: 'key', n: k.n }), replaces: k.link }); });
      await take(by, x.ties); if (!n) await wait(KNOWN);      // their keys and their browsers are gone with that, and a server knows one it has seen for twenty seconds more: from then on nobody writes as them
      await nodes(by, x, x.made.map(r => r.id), 'entity'); await nodes(by, x, [...x.intents, ...x.answers].map(r => r.id), 'intent'); await take(by, x.events);      // (the answers after their pictures, which are found by them)
      sum.intents += x.intents.length + x.answers.length; sum.files += x.made.filter(r => r.file).length;
    }
    await say(id, { subject: Sx('SayYouAreErasedFromMench9w3f', "You are erased from {Mench}"), text: [Sx('SayWhatMenchHeldOfYouWasBlankedTodayAsYouAsked11lx', "What {Mench} held of you was blanked today, as you asked."), Sx('SayTheCopiesMadeEachNightStillHoldItForDaysLock69qy', "The copies made each night still hold it for {} days, locked, and are then deleted.", MAY.copies), Sx('SayYouCanComeBackWheneverYouLikeAsSomebodyNew1myd', "You can come back whenever you like, as somebody new.")].join('\n\n') });      // (while their address is still known)
    // and last themselves: what is left is an entity with a number for a name, for whatever others wrote that names them
    await write(async run => {
      const [me] = await mench.entities(run, { id }, 'version');
      await mench.write(run, home, by, ENTITY, { entity_in: id, value: '@' + shell(id) + '\n' + picture('PictureOfSomebodyErased') + '\n' + Sx('SayErased', "Erased"), replaces: me.version });
      const rows = await mench.interactions(run, { value: mench.SOME, if: `((${NODE('c')} AND c.entity_in = ANY(:ids::bigint[]) AND c.id <> (SELECT version FROM mench.active_entities WHERE id = :id)) OR c.id = ANY(:last::bigint[]))`, given: { ids: x.ids, id, last: x.last } }, 'c.id', 'c.id');
      await run(`SELECT count(mench.takedown(c.id, $1, ${REMOVAL})) FROM (SELECT unnest($2::bigint[]) AS id ORDER BY 1) c`, [by, ids$(rows)]);
    });
    moved(); log('[erase] entity ' + id + ' is erased, as ' + (by === id ? 'they' : 'member ' + by) + ' asked: ' + sum.intents + ' intents and ' + sum.files + ' files');
  }
  // Whether somebody's wait is spoken of for the first time today: the day stands on Mench (@ErasingRemindedOn), written before anybody is written to, so that no two servers do it both
  async function firstToday(run, list, who, today) {
    if (!list) return false; const [had] = await mench.links(run, { entity_in: list, entity_out: who, entity_type: INCLUDE, alone: true }, 'l.id, l.value', 'l.id + 0 DESC', 1); if (had && String(had.value) === today) return false;
    await mench.write(run, home, home, INCLUDE, { entity_in: list, entity_out: who, value: today, replaces: had ? N(had.id) : undefined }); return true;
  }
  // Nobody confirmed it in time: it is given its day by itself. (A Say: another server gave it one in the same moment, or they took it back)
  async function byItself(site, { who, handle }) {
    const id = N(who), u = { id, handle }, x = await plan(id), why = inTheWay(u, x); if (why.length) throw new Error('entity ' + id + ' cannot be given a day yet. ' + why.join(' '));
    await give(site, u, u, x, async run => { if (!await waiting(id, run)) throw new Say('given'); });
  }
  // Whoever asked and waits for it to be confirmed: those who may are written to again each DaysBetweenRemindersOfErasing days, so that nobody is forgotten. Where nobody did until DaysUntilErased are left, it is given its day by itself
  async function remind(at, today, failed) {
    const [site] = await sites();
    for (const r of at.askstobeerased ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.askstobeerased, entity_type: INCLUDE, alone: true }, 'l.id, l.value, u.id AS who, u.handle', 'l.id') : []) {
      const day = String(r.value).slice(0, 10), n = await since(day);
      if (n >= Math.max(1, MAY.most - MAY.wait)) try { await byItself(site, r); continue; } catch (e) { if (e instanceof Say) continue; failed.push(String((e && e.message) || e)); }
      if (!n || n % Math.max(1, MAY.again) || !(await write(run => firstToday(run, at.erasingremindedon, N(r.who), today)))) continue;
      await after('WhenErasingWaitsForAYes', { waits: { site, id: N(r.who), handle: r.handle, day } });
    }
  }
  /** The job's turn: whoever's day has come */
  async function due() {
    const at = await born.idsOf(q, NAMES), today = await dayOf(), failed = []; let done = 0; if (!at.tobeerased) return ''; await remind(at, today, failed);
    const rows = await mench.links(q, { entity_in: at.tobeerased, entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_out, l.value, l.entity_creator AS creator', 'l.id');
    for (const r of rows.filter(r => /^\d{4}-\d{2}-\d{2}/.test(r.value || '') && String(r.value).slice(0, 10) <= today)) try { await erase(r); done++; } catch (e) { failed.push(String((e && e.message) || e)); }
    if (failed.length) throw new Error(failed.join(' '));
    return done ? { said: done === 1 ? Sx('Say1PersonWasErasedAsTheyAsked47zu', "1 person was erased, as they asked") : Sx('SayPeopleWereErasedAsTheyAsked93vc', "{} people were erased, as they asked", done), keep: true } : '';
  }
  return { preview, ask, back, due, plan, isPerson, emailRunners, emailWhoMay };
};
