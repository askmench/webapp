// What a member does to an intent or to another entity with one press: like, save, follow, subscribe, mute, block, report.
// Each is a link of a type the ledger already has, written by the member. Pressing again takes it back, which appends a
// void: nothing is edited and nothing is lost.
//
//   Vote Up        the member → the intent            (entity_in = member, intent_out = intent)
//   Save           the member → the intent            (entity_in = member, intent_in = intent_out = intent)
//   Follow         the member, under the entity       (entity_in = the entity, entity_out = member), as the ledger has always
//   Subscribe      the same, to be told of new intents     placed a follower under what it follows
//   Mute, Block    the same, to see less of someone, or to stop them reaching the member
//   Report         an intent the member writes, with "?@handle" or "?#hashtag", limited to the moderators
//
// A reply is not here: it is an intent like any other, whose text names the intent it answers with "+#" (Public Reply).
'use strict';
const often = require('./often');
const ID = require('./ids'), { IDEATION: MODERATORS, VOID } = ID;
const together = require('./together');
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger

const TYPE = { like: ID.LIKE, save: ID.SAVE, follow: ID.FOLLOW, subscribe: ID.SUBSCRIBE, mute: ID.MUTE, block: ID.BLOCK,
  reportEntity: ID.REPORT_ENTITY, reportIntent: ID.REPORT_INTENT, reply: ID.REPLY, notes: ID.WARNING, seenEntity: ID.SEEN_ENTITY, seenIntent: ID.SEEN_INTENT, listedEntity: ID.LISTED_ENTITY, seenApp: ID.SEEN_APP };      // @ViewEntity "View Entity", @ViewIntent "View Intent" and @ViewApp "View App"
// followIntent: a member follows a #hashtag as they follow a person: a Follow link from the member at the intent, shaped as a
// like is. The intents that reference it then come into their Following.
const ON_INTENT = { like: TYPE.like, save: TYPE.save, followIntent: TYPE.follow }, ON_ENTITY = { follow: TYPE.follow, subscribe: TYPE.subscribe, mute: TYPE.mute, block: TYPE.block };
// Links a member places on themselves with a press. They say what the member wants to see, never what the member may
// open: being "under" an entity in this way does not pass an intent's limits (see walk.js).
const SELF = [TYPE.follow, TYPE.subscribe, TYPE.mute, TYPE.block, TYPE.seenEntity, TYPE.seenApp];
const PUBLIC_REPLIES = [TYPE.reply, TYPE.notes];              // the replies everyone who can open an intent may read
const N = Number;

const { needs } = require('./rights');
const HOUR = require('./numbers')({ presses: 'LikesAndFollowsAnHour', reports: 'ReportsAnHour', seen: 'ViewsKeptAnHour', listed: 'ViewsInAListKeptAnHour' });
module.exports = ({ powered = async () => false, pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_SEEN = () => 'true', noise = async () => null }) => {      // FILE_SEEN: may this reader see this entity, where it is a file (server.js)?
  const { Say, Refuse } = pub;
  async function write(work) {                               // one change: every check and every chain in one transaction, under the ledger's writer lock
    return together(pool, work);
  }
  const mayPress = often(() => HOUR.presses), reported = often(() => HOUR.reports);         // presses and reports an hour for one member
  const hiddenMemo = new Map();

  // a hidden type carries a random value, so its hash cannot be matched against a guess (see noise in server.js)
  const add = async (run, site, me, type, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_num => $9) AS id`,
    [site.id, me.id, type, c.entity_in ?? null, c.entity_out ?? null, c.intent_in ?? null, c.intent_out ?? null, await noise(type), type === TYPE.follow && c.entity_out ? await nextNum(run, c.entity_in) : null]);
  // A list of who follows an entity that has been sorted (its links numbered 1, 2, 3 ...) takes a newcomer at its end; one
  // never sorted (every number 0 or none) takes it as 0, as it always did. Follow and Include alike.
  async function nextNum(run, entityIn) {
    const [r] = await run(`SELECT coalesce(max(num), 0) AS n FROM mench.links WHERE entity_in = $1 AND type = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [entityIn, [TYPE.follow, pub.INCLUDE]]);
    return Number(r.n) > 0 ? Number(r.n) + 1 : 0;
  }
  const voidAll = async (run, site, me, ids) => { for (const id of ids) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, id]); return ids.length; };
  const IS_OPEN = OPEN.replace('$L', '$2');

  // A member opened a profile or an intent's page: one link, as the ledger shapes them. View Entity places the viewer under
  // the entity seen (as Follow does); View Intent is the member on the intent. Opening the same one again within half an hour
  // is the same visit and writes nothing. A member's own profile is not a view. Never refused: a view that cannot be
  // written (no such page, an intent behind a limit, too many in an hour) is simply not written.
  const looked = often(() => HOUR.seen);
  async function seen(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!looked(me.id)) return { ok: true, chains: 0 };        // intents are seen as they scroll by, so a reader of a long list asks often
    return write(async run => {
      const recent = `AND EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id AND c.time > now() - interval '30 minutes')`;
      if (body.entity) {
        const [u] = await run(`SELECT id FROM mench.entities WHERE lower(handle) = lower($1)`, [String(body.entity).replace(/^@/, '')]);
        if (!u || N(u.id) === me.id) return { ok: true, chains: 0 };
        if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.entity_out = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL AND l.value IS NULL ${recent} LIMIT 1`, [TYPE.seenEntity, u.id, me.id])).length) return { ok: true, chains: 0 };
        await add(run, site, me, TYPE.seenEntity, { entity_in: u.id, entity_out: me.id });
        return { ok: true, chains: 1 };
      }
      const [p] = await run(`SELECT p.id, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin)) return { ok: true, chains: 0 };
      if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in = $3 AND l.value IS NULL ${recent} LIMIT 1`, [TYPE.seenIntent, me.id, p.id])).length) return { ok: true, chains: 0 };
      await add(run, site, me, TYPE.seenIntent, { entity_in: me.id, intent_in: p.id });
      return { ok: true, chains: 1, shut: !p.open || undefined };      // shut: not open to everyone, as a message is
    });
  }

  // A member loaded an app: one View App link, the member placed under the app as View Entity places a viewer under the
  // entity seen, written by the member. Every load is written, so a page opened twice is two: the page says when it
  // arrives, and drawing the same page again is not a load. What the member looked at there (an intent, a profile) is View
  // Intent or View Entity, by the rule of a visit above; each of the three says, in the chain's own app, which app it was
  // seen in.
  // Never refused: a load that cannot be written (not an app, too many in an hour) is simply not written.
  async function loaded(site, me, app) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const id = N(app);
    if (!Number.isSafeInteger(id) || id <= 0 || !TYPE.seenApp || !looked(me.id)) return { ok: true, chains: 0 };
    return write(async run => {
      if (!(await run(`SELECT 1 FROM mench.entities WHERE id = $1`, [id])).length) return { ok: true, chains: 0 };
      await add(run, site, me, TYPE.seenApp, { entity_in: id, entity_out: me.id });
      return { ok: true, chains: 1 };
    });
  }

  // Entities were listed to a member as suggestions of who to follow: one "List Entity" link each, as the ledger shapes them
  // (the member placed under the entity listed, written by the member). Listed again within a day is the same showing
  // (once a day, not every few minutes), so the ledger holds one a day for each person suggested. The suggestions read
  // these back: an entity shown on two days and not followed gives way to another.
  async function listed(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const handles = [...new Set((Array.isArray(body.entities) ? body.entities : []).slice(0, 12).map(h => String(h).replace(/^@/, '').toLowerCase()).filter(h => /^[a-z0-9]{1,55}$/.test(h)))];
    if (!handles.length || !looked(me.id, HOUR.listed)) return { ok: true, chains: 0 };
    return write(async run => {
      let chains = 0;
      for (const u of await run(`SELECT id FROM mench.entities WHERE lower(handle) = ANY($1) AND id <> $2`, [handles, me.id])) {
        if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.entity_out = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL
          AND EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id AND c.time > now() - interval '1 day') LIMIT 1`, [TYPE.listedEntity, u.id, me.id])).length) continue;
        await add(run, site, me, TYPE.listedEntity, { entity_in: u.id, entity_out: me.id }); chains++;
      }
      return { ok: true, chains };
    });
  }

  // Press, or press again. `on` says which, when the page knows; without it the press flips what is there.
  async function act(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const verb = String(body.verb || ''), want = body.on === undefined ? null : !!body.on;
    if (!ON_INTENT[verb] && !ON_ENTITY[verb]) throw new Say(Sx('SayNoSuchAction', "No such action"));
    if (!mayPress(me.id)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    hiddenMemo.delete(me.id);
    if (ON_INTENT[verb]) return write(async run => {
      const [p] = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      if (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayThatIntentIsNotOpenToYou', "That {intent} is not open to you"));
      const type = ON_INTENT[verb], save = verb === 'save';
      const has = (await run(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out IS NULL AND ${save ? 'intent_in = $3' : 'intent_out = $3 AND intent_in IS NULL'}`, [type, me.id, p.id])).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) await add(run, site, me, type, save ? { entity_in: me.id, intent_in: p.id, intent_out: p.id } : { entity_in: me.id, intent_out: p.id });
      else if (!turnOn && has.length) await voidAll(run, site, me, has);
      const [{ n }] = await run(`SELECT coalesce((stats->>$2)::bigint, 0) AS n FROM mench.intents WHERE id = $1`, [p.id, String(type)]);
      return { ok: true, verb, on: turnOn, count: N(n) };
    });
    return write(async run => {
      const [u] = await run(`SELECT id, handle FROM mench.entities WHERE lower(handle) = lower($1)`, [String(body.entity || '').replace(/^@/, '')]);
      if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      const type = ON_ENTITY[verb], between = `intent_in IS NULL AND intent_out IS NULL`;
      const has = (await run(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND ${between}`, [type, u.id, me.id])).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) {
        if ((verb === 'follow' || verb === 'subscribe') && (await run(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND ${between} LIMIT 1`, [TYPE.block, me.id, u.id])).length)
          throw new Refuse(Sx('SayIsNotOpenToYou00wn', "@{} is not open to you", u.handle));
        // A superpower is held, and a key action may be taken, by being placed under it, which an administrator does (rights.js). A member's own press must never give one:
        // holding it opens what the site keeps for its holders
        if ((verb === 'follow' || verb === 'subscribe') && !me.admin && await powered(run, N(u.id)))
          throw new Refuse(Sx('SayIsGivenByAnAdministratorSoItCannotBeFollowed418a', "@{} is given by {an administrator}, so it cannot be followed", u.handle));
        await add(run, site, me, type, { entity_in: u.id, entity_out: me.id });
        if (verb === 'block')                               // blocking ends the following, both ways
          await voidAll(run, site, me, (await run(`SELECT id FROM mench.links WHERE type = ANY($1) AND ((entity_in = $2 AND entity_out = $3) OR (entity_in = $3 AND entity_out = $2)) AND ${between}`, [[TYPE.follow, TYPE.subscribe], u.id, me.id])).map(x => x.id));
      } else if (!turnOn && has.length) await voidAll(run, site, me, has);
      const [{ n }] = await run(`SELECT count(*) AS n FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out IS NOT NULL AND ${between}`, [TYPE.follow, u.id]);
      return { ok: true, verb, on: turnOn, followers: N(n) };
    });
  }

  // Which of these intents this member has liked and saved, so the page can show the buttons pressed.
  async function mine(me, ids) {
    const list = [...new Set((ids || []).filter(x => /^\d{1,18}$/.test(String(x))).map(String))].slice(0, 300);
    if (!me || !list.length) return { liked: [], saved: [], reposted: [], picked: {} };
    const rows = await q(`SELECT type, coalesce(intent_in, intent_out) AS intent FROM mench.links WHERE entity_in = $1 AND entity_out IS NULL AND type = ANY($2) AND (intent_out = ANY($3) OR intent_in = ANY($3))`, [me.id, [TYPE.like, TYPE.save, TYPE.repost || 0], list]);
    // the options this member chose in the polls among them (a Choose link, 7712, from the member at the poll)
    const picks = await q(`SELECT l.intent_in, p.hashtag FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out WHERE l.type = ${ID.CHOOSE} AND l.entity_in = $1 AND l.intent_in = ANY($2)`, [me.id, list]);
    const picked = {}; for (const r of picks) (picked[r.intent_in] = picked[r.intent_in] || []).push(r.hashtag);
    return { liked: rows.filter(r => N(r.type) === TYPE.like).map(r => N(r.intent)), saved: rows.filter(r => N(r.type) === TYPE.save).map(r => N(r.intent)), reposted: rows.filter(r => N(r.type) === TYPE.repost).map(r => N(r.intent)), picked };
  }
  // How many follow an entity and how many it follows (the Follow type alone), and what this reader has pressed on them.
  async function around(me, entityId) {
    const [c] = await q(`SELECT (SELECT count(*) FROM mench.links l JOIN mench.entities o ON o.id = l.entity_out WHERE l.type = $2 AND l.entity_in = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL) AS followers,
      (SELECT count(*) FROM mench.links l JOIN mench.entities o ON o.id = l.entity_in WHERE l.type = $2 AND l.entity_out = $1 AND l.intent_in IS NULL AND l.intent_out IS NULL) AS following`, [entityId, TYPE.follow]);
    const out = { followers: N(c.followers), following: N(c.following) };
    if (me && me.id !== N(entityId)) {
      const rows = await q(`SELECT type, entity_in FROM mench.links WHERE type = ANY($1) AND intent_in IS NULL AND intent_out IS NULL AND ((entity_in = $2 AND entity_out = $3) OR (type = $4 AND entity_in = $3 AND entity_out = $2))`, [Object.values(ON_ENTITY), entityId, me.id, TYPE.block]);
      const mineOn = t => rows.some(r => N(r.type) === t && N(r.entity_in) === N(entityId));
      out.rel = { follow: mineOn(TYPE.follow), subscribe: mineOn(TYPE.subscribe), mute: mineOn(TYPE.mute), block: mineOn(TYPE.block), blockedBy: rows.some(r => N(r.type) === TYPE.block && N(r.entity_in) === me.id) };
    }
    return out;
  }
  // The entities this member does not want to hear from (muted or blocked), and the ones who blocked the member.
  async function hidden(me) {
    if (!me) return new Set();
    const m = hiddenMemo.get(me.id);
    if (m && Date.now() - m.at < 20000) return m.set;
    const rows = await q(`SELECT CASE WHEN entity_out = $1 THEN entity_in ELSE entity_out END AS id FROM mench.links WHERE intent_in IS NULL AND intent_out IS NULL
      AND ((type = ANY($2) AND entity_out = $1) OR (type = $3 AND entity_in = $1))`, [me.id, [TYPE.mute, TYPE.block], TYPE.block]);
    const set = new Set(rows.map(r => N(r.id)));
    if (hiddenMemo.size > 2000) hiddenMemo.clear();
    hiddenMemo.set(me.id, { at: Date.now(), set });
    return set;
  }
  /* Before an intent is published: what it may name with a #. Not an intent of somebody who blocked its writer, and not an intent that is
     not open to its writer. A reply is such a reference, and it would stand among the replies its readers see. Named by its number whoever it is kept to, an intent would tell its hashtag, and its first line where it is a choice of a task. `of`: the intent the words are of already (one that is being changed, or copied): what that one names stays. */
  async function guard(me, text, of = null) { const [no] = await shut(me, text, of); if (no) throw new Say(no.why); }
  /** What this text names and its writer may not: [{ id, why }], an intent of somebody who blocked them first, then an intent that is not open to them,
      and a photo, a video or a voice note that no intent they may open shows. An intent that shows a file opens it to its own readers, and an
      entity is found by its number as well: naming one would be all it takes. Also what the preview of an intent says before it is published. */
  async function shut(me, text, of = null) {
    if (!me || me.admin) return [];
    const names = sign => [...new Set([...String(text || '').matchAll(new RegExp('(?:^|[\\s(\\[{"\'])[+\\-!?:;.,|=_~^*]?' + sign + '([A-Za-z0-9]{1,60})', 'g'))].map(m => m[1].toLowerCase()))].slice(0, 500), numbers = list => list.filter(n => /^[0-9]{1,15}$/.test(n));
    const said = (list, id, name) => (numbers(list).includes(String(id)) ? String(id) : name);      // as the text names it: what a number leads to is not said to who may not open it
    const intents = names('#'), entities = names('@'), out = [];
    if (intents.length) out.push(...(await q(`SELECT p.id, p.hashtag, u.handle FROM mench.intents p LEFT JOIN mench.links l ON l.type = $3 AND l.entity_in = $1 AND l.entity_out = p.creator AND l.intent_in IS NULL AND l.intent_out IS NULL LEFT JOIN mench.entities u ON u.id = l.entity_out
      WHERE (lower(p.hashtag) = ANY($2) OR p.id = ANY($4::bigint[])) AND (l.id IS NOT NULL OR NOT (p.creator = $1 OR ${OPEN.replace('$L', '$5')} OR ${GRANTED('p', '$1')})
        AND NOT EXISTS (SELECT 1 FROM mench.links had WHERE had.intent_in = $6 AND had.intent_out = p.id AND had.entity_in IS NULL AND had.entity_out IS NULL)) ORDER BY u.id NULLS LAST LIMIT 50`, [me.id, intents, TYPE.block, numbers(intents), LIMITS, of ? N(of) : 0]))
      .map(r => ({ id: N(r.id), why: r.handle ? Sx('SayHasBlockedYouSoTheirIntentsCannotBeRepliedTo7spp', "@{} has blocked you, so their {intents} cannot be replied to or referenced", r.handle)
        : Sx('SayIsNotOpenToYouSoItCannotBeRepliedToOrReferen2vga', "#{} is not open to you, so it cannot be replied to or referenced", said(intents, r.id, r.hashtag)) })));
    if (entities.length) out.push(...(await q(`SELECT a.id, a.handle FROM mench.entities a WHERE (lower(a.handle) = ANY($1) OR a.id = ANY($2::bigint[])) AND NOT ${FILE_SEEN('a', me.id)} LIMIT 50`, [entities, numbers(entities)]))
      .map(r => ({ id: N(r.id), why: Sx('SayIsAPhotoOrAVideoThatIsNotOpenToYouSoAnIntent68vt', "@{} is a photo or a video that is not open to you, so {an intent} of yours cannot show it", said(entities, r.id, r.handle)) })));
    return out;
  }

  // A report is an intent: its first line says why, a line "?@handle" or "?#hashtag" names what is reported, and a line
  // ":@moderators" limits it to whoever holds @SuperpowerOfIdeation, and a second one to whoever was given the key action @MayReadReports
  // (rights.js): they moderate. It is the reporter's own intent, on the ledger.
  async function report(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (reported.did(me.id).length >= HOUR.reports) throw new Say(Sx('SayThatIsALotOfReportsInOneHourTryAgainALittleL1l1p', "That is a lot of reports in one hour. Try again a little later"));
    const why = String(body.reason || '').replace(/[@#\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
    const mods = (await q(`SELECT handle FROM mench.entities WHERE id = ANY($1::bigint[]) ORDER BY id`, [[MODERATORS, N(await require('./born').idOf(q, 'MayReadReports').catch(() => 0)) || 0]])).map(r => '\n:@' + r.handle).join('');
    if (!mods) throw new Say(Sx('SayReportsAreNotSetUpOnThisLedger', "Reports are not set up on this {ledger}"));
    let target, line;
    if (body.entity) {
      const [u] = await q(`SELECT id, handle FROM mench.entities WHERE lower(handle) = lower($1)`, [String(body.entity).replace(/^@/, '')]);
      if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      target = '@' + u.handle; line = '?@' + u.handle + (why ? ' ' + why : '');
    } else {
      const [p] = await q(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin)) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      target = '#' + p.hashtag; line = '?#' + p.hashtag;
    }
    reported(me.id);
    const done = await pub.publish(pool, q, { site, me, text: Sx('SayReport9o98', "Report: {}", why || Sx('SayNoReasonGiven98uh', "no reason given")) + '\n' + line + mods });
    return { ok: true, reported: target, chains: done.chains };
  }
  // The reports, newest first, for whoever may read them: who reported what, and why.
  async function reports(me, lookup, named, TITLE) {
    needs(me, 'MayReadReports');
    const rows = await q(`SELECT l.id, l.type, l.value, p.id AS pid, p.body, p.creator, p.hashtag, ${TITLE('p.body')} AS title, a.handle AS by_handle, a.name AS by_name, u.handle AS about_entity, x.hashtag AS about_intent,
        (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time
      FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in JOIN mench.entities a ON a.id = p.creator LEFT JOIN mench.entities u ON u.id = l.entity_in LEFT JOIN mench.intents x ON x.id = l.intent_out
      WHERE l.type = ANY($1) ORDER BY l.id DESC LIMIT 200`, [[TYPE.reportEntity, TYPE.reportIntent]]);
    // (a report is limited to the moderators, so no list says its words: this is theirs)
    for (const r of rows) if (r.title === null) r.title = String(r.body || '').split('\n')[0] || '#' + r.hashtag;
    const names = await lookup(rows.map(r => r.title));
    return { reports: rows.map(r => ({ id: String(r.id), time: r.time, hashtag: r.hashtag, title: named(r.title, names), by: { handle: r.by_handle, name: r.by_name || '' }, about: r.about_entity ? '@' + r.about_entity : r.about_intent ? '#' + r.about_intent : Sx('SaySomethingThatWasRemoved5kyg', "something that was removed") })) };
  }

  // Types of link the server finds on the ledger once it starts (registry.js writes them): a press of that name writes one,
  // shaped as a like is, from the member at the intent.
  function extend(verbs, onEntities = {}) { for (const [verb, id] of Object.entries(verbs)) if (id) { ON_INTENT[verb] = Number(id); TYPE[verb] = Number(id); }
    for (const [verb, id] of Object.entries(onEntities)) if (id) { ON_ENTITY[verb] = Number(id); TYPE[verb] = Number(id); } }
  return { TYPE, extend, ON_INTENT, nextNum, seen, loaded, listed, SELF, PUBLIC_REPLIES, act, mine, around, hidden, guard, shut, report, reports };
};
