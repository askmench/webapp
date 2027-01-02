// What a member does to an intent or to another entity with one press: like, save, follow, subscribe, mute, block, report.
// Each is a link of a type Mench already has, written by the member. Pressing again takes it back, which appends a
// removal: nothing is edited and nothing is lost.
//
//   Vote Up        the member → the intent            (entity_in = member, intent_out = intent)
//   Save           the member → the intent            (entity_in = member, intent_in = intent_out = intent)
//   Vote Down      the member → the intent            shaped as a like is: Show Fewer, so For You leaves out what is like it
//   Pin            the member → the intent            shaped as a like is: Repost, so the people who follow them see it. What somebody
//                                                    else pins to a page, or a site to its own, is no repost (REPOSTED)
//   Follow         the member, under the entity       (entity_in = the entity, entity_out = member), as Mench has always
//   Subscribe      the same, to be told of new intents     placed a follower under what it follows
//   Mute, Block    the same, to see less of someone, or to stop them reaching the member
//   Report         an intent the member writes, with "?@handle" or "?#hashtag", limited to the moderators
//
// A reply is not here: it is an intent like any other, whose text names the intent it answers with "+#" (Public Reply).
'use strict';
const mench = require('../interactions'), { made } = require('../memory');
const often = require('../often');
const ID = require('../ids'), { IDEATION: MODERATORS, REMOVAL, INCLUDE } = ID;
const { saysOf, onList } = require('../listed');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench

const TYPE = { like: ID.LIKE, fewer: ID.DISLIKE, repost: ID.PIN, save: ID.SAVE, follow: ID.FOLLOW, subscribe: ID.SUBSCRIBE, mute: ID.MUTE, block: ID.BLOCK,
  reportEntity: ID.REPORT_ENTITY, reportIntent: ID.REPORT_INTENT, reply: ID.REPLY, notes: ID.WARNING, seenEntity: ID.SEEN_ENTITY, seenIntent: ID.SEEN_INTENT, listedEntity: ID.LISTED_ENTITY, seenApp: ID.SEEN_APP };      // @ViewEntity "View Entity", @ViewIntent "View Intent" and @ViewApp "View App"
// followIntent: a member follows a #hashtag as they follow a person. A Follow is between two entities, so the intent stands on that list for them: List Intent, with @Follow as the list. The intents
// that reference it then come into their Following.
const ON_INTENT = { like: TYPE.like, save: TYPE.save, fewer: TYPE.fewer, repost: TYPE.repost, followIntent: ID.LISTED_INTENT }, FOLLOWS_IT = l => `${onList(l, TYPE.follow)} AND ${l}.entity_in IS NOT NULL AND ${l}.intent_out IS NOT NULL AND ${l}.intent_in IS NULL`;      // (FOLLOWS_IT: a link by which somebody, its entity_in, follows an intent, its intent_out, as SQL)
const ON_ENTITY = { follow: TYPE.follow, subscribe: TYPE.subscribe, mute: TYPE.mute, block: TYPE.block };
// Links a member places on themselves with a press. They say what the member wants to see, never what the member may
// open: being "under" an entity in this way does not pass an intent's limits (see walk.js).
const SELF = [TYPE.follow, TYPE.subscribe, TYPE.mute, TYPE.block, TYPE.seenEntity, TYPE.seenApp];
const REPOSTED = l => `${l}.entity_type = ${TYPE.repost} AND ${l}.entity_creator = ${l}.entity_in AND ${l}.intent_out IS NOT NULL AND ${l}.entity_out IS NULL AND ${l}.intent_in IS NULL`;      // a link that is a repost, as SQL
const PUBLIC_REPLIES = [TYPE.reply, TYPE.notes];              // the replies everyone who can open an intent may read
const N = Number;

const { may, mayAll, needs, shutPower } = require('../rights'), opensAny = me => may(me, 'MayOpenLimitedIntents');
const TYPED = require('../numbers')({ why: 'CharactersInADescription' });      // how long what is typed may be: its window says the same
const HOUR = require('../numbers')({ presses: 'LikesAndFollowsAnHour', reports: 'ReportsAnHour', seen: 'ViewsKeptAnHour', listed: 'ViewsInAListKeptAnHour' }), ONCE = require('../numbers')({ seen: 'MinutesAViewCountsOnce', listed: 'HoursAViewInAListCountsOnce' });
module.exports = ({ powered = async () => false, asks = async () => 0, ways = async () => [], pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_SEEN = () => 'true', noise = async () => null }) => {      // asks: the number of this entity where it is a superpower somebody can ask for. ways: a key action and the superpowers that give it (rights.js). FILE_SEEN: may this reader see this entity, where it is a file (server.js)?
  const { Say, Refuse } = pub;
  async function write(work) {                               // one change: every check and every interaction in one transaction, under the writer lock
    return together(pool, work);
  }
  const mayPress = often(() => HOUR.presses, { of: { type: [...new Set([...Object.values(ON_INTENT), ...Object.values(ON_ENTITY)])], anew: false } }), reported = often(() => HOUR.reports, { of: { type: [TYPE.reportEntity, TYPE.reportIntent] } });         // presses and reports an hour for one member

  // a hidden type carries a random value, so its hash cannot be matched against a guess (see noise in server.js)
  const add = async (run, site, me, type, c) => mench.write(run, site.id, me.id, type, { ...c, value: await noise(type), num: type === TYPE.follow && c.entity_out ? await nextNum(run, c.entity_in) : null });
  // A list of who follows an entity that has been sorted (its links numbered 1, 2, 3 ...) takes a newcomer at its end; one
  // never sorted (every number 0 or none) takes it as 0, as it always did. Follow and Include alike.
  async function nextNum(run, entityIn) {
    const [r] = await mench.links(run, { entity_in: entityIn, entity_type: [TYPE.follow, pub.INCLUDE], entity_out: mench.SOME, alone: true }, 'coalesce(max(num), 0) AS n');
    return Number(r.n) > 0 ? Number(r.n) + 1 : 0;
  }
  const removeAll = async (run, site, me, ids) => { for (const id of ids) await mench.takeBack(run, site.id, me.id, id); return ids.length; };
  const IS_OPEN = OPEN.replace('$L', '$2');

  // A member opened a profile or an intent's page: one link, as Mench shapes them. View Entity places the viewer under
  // the entity seen (as Follow does); View Intent is the member on the intent. Opening the same one again within half an hour
  // is the same visit and writes nothing. A member's own profile is not a view. Never refused: a view that cannot be
  // written (no such page, an intent behind a limit, too many in an hour) is simply not written.
  const looked = often(() => HOUR.seen, { of: { type: [TYPE.seenEntity, TYPE.seenIntent, TYPE.listedEntity, TYPE.seenApp] } });
  async function seen(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!looked(me.id)) return { ok: true, interactions: 0 };        // intents are seen as they scroll by, so a reader of a long list asks often
    return write(async run => {
      const recent = `AND EXISTS (SELECT 1 FROM mench.interactions c WHERE c.id = l.id AND c.time > now() - interval '1 minute' * ${ONCE.seen})`, again = body.pin === true;      // (one pinned in their left menu is opened again to see what is new under it, which its number counts from this opening on: apps/7950527.js)
      if (body.entity) {
        const [u] = await mench.entities(run, { named: String(body.entity).replace(/^@/, '') }, 'id');
        if (!u || N(u.id) === me.id) return { ok: true, interactions: 0 };
        if (!again && (await run(`SELECT 1 FROM mench.active_links l WHERE l.entity_type = $1 AND l.entity_in = $2 AND l.entity_out = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.value IS NULL ${recent} LIMIT 1`, [TYPE.seenEntity, u.id, me.id])).length) return { ok: true, interactions: 0 };
        await add(run, site, me, TYPE.seenEntity, { entity_in: u.id, entity_out: me.id });
        return { ok: true, interactions: 1 };
      }
      const [p] = await run(`SELECT p.id, p.entity_creator AS creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !opensAny(me))) return { ok: true, interactions: 0 };
      if (!again && (await run(`SELECT 1 FROM mench.active_links l WHERE l.entity_type = $1 AND l.entity_in = $2 AND l.intent_in = $3 AND l.value IS NULL ${recent} LIMIT 1`, [TYPE.seenIntent, me.id, p.id])).length) return { ok: true, interactions: 0 };
      await add(run, site, me, TYPE.seenIntent, { entity_in: me.id, intent_in: p.id });
      return { ok: true, interactions: 1, shut: !p.open || undefined };      // shut: not open to everyone, as a message is
    });
  }

  // A member loaded an app: one View App link, the member placed under the app as View Entity places a viewer under the
  // entity seen, written by the member. Every load is written, so a page opened twice is two: the page says when it
  // arrives, and drawing the same page again is not a load. What the member looked at there (an intent, a profile) is View
  // Intent or View Entity, by the rule of a visit above; each of the three says, in the interaction's own app, which app it was
  // seen in.
  // Never refused: a load that cannot be written (not an app, too many in an hour) is simply not written.
  async function loaded(site, me, app) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const id = N(app);
    if (!Number.isSafeInteger(id) || id <= 0 || !TYPE.seenApp || !looked(me.id)) return { ok: true, interactions: 0 };
    return write(async run => {
      if (!(await mench.entities(run, { id }, '1')).length) return { ok: true, interactions: 0 };
      await add(run, site, me, TYPE.seenApp, { entity_in: id, entity_out: me.id });
      return { ok: true, interactions: 1 };
    });
  }

  // Entities were listed to a member as suggestions of who to follow: one "List Entity" link each, as Mench shapes them
  // (the member placed under the entity listed, written by the member). Listed again within a day is the same showing
  // (once a day, not every few minutes), so Mench holds one a day for each person suggested. The suggestions read
  // these back: an entity shown on two days and not followed gives way to another.
  async function listed(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const handles = [...new Set((Array.isArray(body.entities) ? body.entities : []).slice(0, 12).map(h => String(h).replace(/^@/, '').toLowerCase()).filter(h => /^[a-z0-9]{1,55}$/.test(h)))];
    if (!handles.length || !looked(me.id, HOUR.listed)) return { ok: true, interactions: 0 };
    return write(async run => {
      let interactions = 0;
      for (const u of await mench.entities(run, { named: handles, id: { not: me.id } }, 'id')) {
        if ((await mench.links(run, { entity_type: TYPE.listedEntity, entity_in: u.id, entity_out: me.id, alone: true, if: `EXISTS (SELECT 1 FROM mench.interactions c WHERE c.id = l.id AND c.time > now() - interval '1 hour' * ${ONCE.listed})` }, '1', '', 1)).length) continue;
        await add(run, site, me, TYPE.listedEntity, { entity_in: u.id, entity_out: me.id }); interactions++;
      }
      return { ok: true, interactions };
    });
  }

  // Press, or press again. `on` says which, when the page knows; without it the press flips what is there.
  async function act(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const verb = String(body.verb || ''), want = body.on === undefined ? null : !!body.on;
    if (!ON_INTENT[verb] && !ON_ENTITY[verb] && !(verb === 'acceptMessages' && accepted)) throw new Say(Sx('SayNoSuchAction', "No such action"));
    if (!mayPress(me.id)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    if (ON_INTENT[verb]) return write(async run => {
      const [p] = await run(`SELECT p.id, p.hashtag, p.entity_creator AS creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      if (!p.open && !p.granted && N(p.creator) !== me.id && !opensAny(me)) throw new Refuse(Sx('SayThatIntentIsNotOpenToYou', "That {intent} is not open to you"));
      const type = ON_INTENT[verb], save = verb === 'save', follow = verb === 'followIntent';
      const has = (await mench.links(run, { entity_type: type, entity_in: me.id, entity_out: follow ? TYPE.follow : mench.NONE, ...(save ? { intent_in: p.id } : { intent_out: p.id, intent_in: mench.NONE }) }, 'id')).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) await add(run, site, me, type, { entity_in: me.id, entity_out: follow ? TYPE.follow : undefined, intent_in: save ? p.id : undefined, intent_out: p.id });
      else if (!turnOn && has.length) await removeAll(run, site, me, has);
      const [{ n }] = await run(verb === 'repost' || follow ? `SELECT count(*) AS n FROM mench.active_links l WHERE l.intent_out = $1 AND $2::text IS NOT NULL AND ${(follow ? FOLLOWS_IT : REPOSTED)('l')}` : `SELECT coalesce((stats->>$2)::bigint, 0) AS n FROM mench.active_intents WHERE id = $1`, [p.id, String(type)]);
      return { ok: true, verb, on: turnOn, count: N(n) };
    });
    return write(async run => {
      const [u] = await mench.entities(run, { named: String(body.entity || '').replace(/^@/, '') }, 'id, handle');
      if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      if (verb === 'acceptMessages') {                      // @MessageAccepted says it of the member, its number whose messages
        const has = (await mench.links(run, { entity_type: INCLUDE, entity_in: accepted, alone: true, entity_out: me.id, num: u.id }, 'l.id')).map(x => x.id), on = want === null ? !has.length : want;
        if (on && !has.length) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: accepted, entity_out: me.id, num: u.id }); else if (!on) await removeAll(run, site, me, has);
        return { ok: true, verb, on };
      }
      const type = ON_ENTITY[verb], between = `intent_in IS NULL AND intent_out IS NULL`;
      const has = (await mench.links(run, { entity_type: type, entity_in: u.id, entity_out: me.id, if: between }, 'id')).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) {
        if ((verb === 'follow' || verb === 'subscribe') && (await mench.links(run, { entity_type: TYPE.block, entity_in: me.id, entity_out: u.id, if: between }, '1', '', 1)).length)
          throw new Refuse(Sx('SayIsNotOpenToYou00wn', "@{} is not open to you", u.handle));
        // A superpower is held, and a key action may be taken, by being placed under it, which an administrator does (rights.js). A member's own press must never give one:
        // holding it opens what the site keeps for its holders. So nothing is written, and of a superpower the refusal says which one it is, so that whoever pressed Follow can ask for it (apps/10957.asks.js)
        if ((verb === 'follow' || verb === 'subscribe') && !mayAll(me) && await powered(run, N(u.id))) {
          const says = Sx('SayIsGivenByAnAdministratorSoItCannotBeFollowed418a', "@{} is given by {an administrator}, so it cannot be followed", u.handle), power = verb === 'follow' ? N(await asks(N(u.id))) || 0 : 0;
          throw new Refuse(power ? shutPower(me, power, says) : says);
        }
        await add(run, site, me, type, { entity_in: u.id, entity_out: me.id });
        if (verb === 'block')                               // blocking ends the following, both ways
          await removeAll(run, site, me, (await mench.links(run, { entity_type: [TYPE.follow, TYPE.subscribe], if: `((entity_in = :u AND entity_out = :me) OR (entity_in = :me AND entity_out = :u)) AND ${between}`, given: { u: u.id, me: me.id } }, 'id')).map(x => x.id));
      } else if (!turnOn && has.length) await removeAll(run, site, me, has);
      const [{ n }] = await mench.links(run, { entity_type: TYPE.follow, entity_in: u.id, entity_out: mench.SOME, if: between }, 'count(*) AS n');
      return { ok: true, verb, on: turnOn, followers: N(n) };
    });
  }

  // Which of these intents this member has liked and saved, so the page can show the buttons pressed.
  async function mine(me, ids) {
    const list = [...new Set((ids || []).filter(x => /^\d{1,18}$/.test(String(x))).map(String))].slice(0, 300);
    if (!me || !list.length) return { liked: [], saved: [], reposted: [], picked: {} };
    const rows = await mench.links(q, { entity_in: me.id, entity_out: mench.NONE, entity_type: [TYPE.like, TYPE.save, TYPE.repost], if: '(intent_out = ANY(:list) OR intent_in = ANY(:list))', given: { list } }, 'entity_type AS type, coalesce(intent_in, intent_out) AS intent');
    // the options this member chose in the polls among them (a Choose link, 7712, from the member at the poll)
    const picks = await mench.links(q, { with: { p: 'intent_out' }, entity_type: ID.CHOOSE, entity_in: me.id, intent_in: list }, 'l.intent_in, p.hashtag');
    const picked = {}; for (const r of picks) (picked[r.intent_in] = picked[r.intent_in] || []).push(r.hashtag);
    return { liked: rows.filter(r => N(r.type) === TYPE.like).map(r => N(r.intent)), saved: rows.filter(r => N(r.type) === TYPE.save).map(r => N(r.intent)), reposted: rows.filter(r => N(r.type) === TYPE.repost).map(r => N(r.intent)), picked };
  }
  // What the value of a Follow says where one entity follows another by its name, or an app by what it reads (listed.js): no follower is counted for one of these
  const kin = async () => Object.values(await require('../born').idsOf(q, ['NamedAfter', 'AppReads'])).map(id => '@' + id);
  // How many follow an entity and how many it follows (the Follow type alone), and what this reader has pressed on them.
  async function around(me, entityId, counted = true) {
    const [c] = !counted ? [{}] : await q(`SELECT (SELECT count(*) FROM mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_out WHERE l.entity_type = $2 AND l.entity_in = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL AND coalesce(l.value, '') <> ALL($3::text[])) AS followers,
      (SELECT count(*) FROM mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_in WHERE l.entity_type = $2 AND l.entity_out = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL AND coalesce(l.value, '') <> ALL($3::text[])) AS following`, [entityId, TYPE.follow, await kin()]);
    const out = counted ? { followers: N(c.followers), following: N(c.following) } : {};
    if (me && me.id !== N(entityId)) {
      const rows = await mench.links(q, { entity_type: Object.values(ON_ENTITY), alone: true, if: '((entity_in = :entityId AND entity_out = :me) OR (entity_type = :block AND entity_in = :me AND entity_out = :entityId))', given: { entityId, me: me.id, block: TYPE.block } }, 'entity_type AS type, entity_in');
      const mineOn = t => rows.some(r => N(r.type) === t && N(r.entity_in) === N(entityId));
      out.rel = { follow: mineOn(TYPE.follow), subscribe: mineOn(TYPE.subscribe), mute: mineOn(TYPE.mute), block: mineOn(TYPE.block), blockedBy: rows.some(r => N(r.type) === TYPE.block && N(r.entity_in) === me.id) };
      const power = mayAll(me) || me.viaKey || me.viaLoop ? 0 : N(await asks(N(entityId))) || 0; if (power) out.asks = power;      // (a superpower: its Follow asks for it)
    }
    return out;
  }
  // Whom this member does not want to hear from: `heard`, everyone they muted or blocked and everyone who blocked them; `met`, those of them where one of the two blocked the other
  const apart = async me => (!me ? { heard: new Set(), met: new Set() } : made('whom ' + me.id + ' does not hear from', async () => {
    const rows = await mench.links(q, { alone: true, if: '((entity_type = ANY(:x) AND entity_out = :me) OR (entity_type = :block AND entity_in = :me))', given: { x: [TYPE.mute, TYPE.block], me: me.id, block: TYPE.block } }, 'entity_type AS type, CASE WHEN entity_out = :me THEN entity_in ELSE entity_out END AS id');
    return { heard: new Set(rows.map(r => N(r.id))), met: new Set(rows.filter(r => N(r.type) === TYPE.block).map(r => N(r.id))) };
  }));
  const hidden = async me => (await apart(me)).heard;
  /* Every list asks one of these two, as SQL that goes on a question. What somebody wrote is out of the lists of whoever muted them, and of either where one blocked the other
     (`by`: who wrote it). Somebody is out of the lists of people where one of the two blocked the other, but for whoever types their handle whole: that is how a block is found again */
  const unheard = async (me, by = 'p.entity_creator') => { const { heard } = await apart(me); return heard.size ? ` AND ${by} <> ALL('{${[...heard].join(',')}}'::bigint[])` : ''; };
  const unmet = async (me, u = 'u', typed = '') => { const { met } = await apart(me), whole = String(typed || '').trim().replace(/^@/, '').toLowerCase();
    return met.size ? ` AND (${u}.id <> ALL('{${[...met].join(',')}}'::bigint[])${/^[a-z0-9]{1,55}$/.test(whole) ? ` OR lower(${u}.handle) = '${whole}'` : ''})` : ''; };
  /* Before an intent is published: what it may name with a #. Not an intent of somebody who blocked its writer, and not an intent that is
     not open to its writer. A reply is such a reference, and it would stand among the replies its readers see. Named by its number whoever it is kept to, an intent would tell its hashtag, and its first line where it is a choice of a task. `of`: the intent the words are of already (one that is being changed, or copied): what that one names stays. */
  async function guard(me, text, of = null) { const [no] = await shut(me, text, of); if (no) throw new Say(no.why); }
  /** What this text names and its writer may not: [{ id, why }], an intent of somebody who blocked them first, then an intent that is not open to them,
      and a photo, a video or a voice note that no intent they may open shows. An intent that shows a file opens it to its own readers, and an
      entity is found by its number as well: naming one would be all it takes. Also what the preview of an intent says before it is published. */
  async function shut(me, text, of = null) {
    if (!me || opensAny(me)) return [];
    // read as it is when it is published (publish.js): in bold too, by a name of today or an earlier one, and by a number
    const named = new Map(); for (const r of (await pub.parse(q, String(text || ''))).refs) if (r.node && !r.creates && !named.has(r.sign + r.node.id)) named.set(r.sign + r.node.id, r.name);
    const at = sign => [...named.keys()].filter(k => k[0] === sign).map(k => N(k.slice(1))), said = (sign, id) => named.get(sign + id);      // (said: as the text names it. What a number, or an earlier name, leads to is not told to who may not open it)
    const intents = at('#'), entities = at('@'), out = [];
    if (intents.length) out.push(...(await q(`SELECT p.id, u.handle FROM mench.active_intents p LEFT JOIN mench.active_links l ON l.entity_type = $3 AND l.entity_in = $1 AND l.entity_out = p.entity_creator AND l.intent_in IS NULL AND l.intent_out IS NULL LEFT JOIN mench.active_entities u ON u.id = l.entity_out
      WHERE p.id = ANY($2::bigint[]) AND (l.id IS NOT NULL OR NOT (p.entity_creator = $1 OR ${OPEN.replace('$L', '$4')} OR ${GRANTED('p', '$1', me.id)})
        AND NOT EXISTS (SELECT 1 FROM mench.active_links had WHERE had.intent_in = $5 AND had.intent_out = p.id AND had.entity_in IS NULL AND had.entity_out IS NULL)) ORDER BY u.id NULLS LAST LIMIT 50`, [me.id, intents, TYPE.block, LIMITS, of ? N(of) : 0]))
      .map(r => ({ id: N(r.id), why: r.handle ? Sx('SayHasBlockedYouSoTheirIntentsCannotBeRepliedTo7spp', "@{} has blocked you, so their {intents} cannot be replied to or referenced", r.handle)
        : Sx('SayIsNotOpenToYouSoItCannotBeRepliedToOrReferen2vga', "#{} is not open to you, so it cannot be replied to or referenced", said('#', r.id)) })));
    if (entities.length) out.push(...(await mench.entities(q, { id: entities, if: `NOT ${FILE_SEEN('u', me.id)}` }, 'u.id', '', 50))
      .map(r => ({ id: N(r.id), why: Sx('SayIsAPhotoOrAVideoThatIsNotOpenToYouSoAnIntent68vt', "@{} is a photo or a video that is not open to you, so {an intent} of yours cannot show it", said('@', r.id)) })));
    return out;
  }

  // A report is an intent: its first line says why, a line "?@handle" or "?#hashtag" names what is reported, and a line
  // ";@moderators" lets whoever holds @SuperpowerOfIdeation read it, and the ones after it whoever was given the key action @MayReadReports, by itself or with
  // a superpower that gives it (rights.js, ways): they moderate, and nobody else reads it. It is the reporter's own intent, on Mench.
  async function report(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (reported.did(me.id).length >= HOUR.reports) throw new Say(Sx('SayThatIsALotOfReportsInOneHourTryAgainALittleL1l1p', "That is a lot of reports in one hour. Try again a little later"));
    const why = String(body.reason || '').replace(/[@#\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TYPED.why);
    const mods = (await mench.entities(q, { id: [MODERATORS, ...await ways('MayReadReports')] }, 'handle', 'id')).map(r => '\n;@' + r.handle).join('');
    if (!mods) throw new Say(Sx('SayReportsAreNotSetUpOnThisMench2y31', "Reports are not set up on this {Mench}"));
    let target, line;
    if (body.entity) {
      const [u] = await mench.entities(q, { named: String(body.entity).replace(/^@/, '') }, 'id, handle');
      if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      target = '@' + u.handle; line = '?@' + u.handle + (why ? ' ' + why : '');
    } else {
      const [p] = await q(`SELECT p.id, p.hashtag, p.entity_creator AS creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !opensAny(me))) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      target = '#' + p.hashtag; line = '?#' + p.hashtag;
    }
    reported(me.id);
    const done = await pub.publish(pool, q, { site, me, text: Sx('SayReport9o98', "Report: {}", why || Sx('SayNoReasonGiven98uh', "no reason given")) + '\n' + line + mods });
    return { ok: true, reported: target, hashtag: done.hashtag, interactions: done.interactions };
  }
  // The entities whose messages this member takes without being asked: those they follow, and those they accepted
  async function welcome(me) {
    return new Set((await q(`SELECT entity_in AS id FROM mench.active_links WHERE entity_type = $1 AND entity_out = $2 AND entity_in IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL UNION SELECT l.num FROM mench.active_links l WHERE ${saysOf('l', '$3')} AND l.entity_out = $2 AND l.num IS NOT NULL`, [TYPE.follow, me.id, accepted])).map(r => N(r.id)));
  }
  let accepted = 0;                                          // @MessageAccepted, once the server has found it on Mench
  const found = at => { accepted = N(at.accepted) || 0; };
  return { TYPE, REPOSTED, FOLLOWS_IT, found, welcome, ON_INTENT, nextNum, seen, loaded, listed, SELF, PUBLIC_REPLIES, act, mine, kin, around, apart, hidden, unheard, unmet, guard, shut, report };
};
module.exports.FOLLOWS_IT = FOLLOWS_IT;
