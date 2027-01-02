'use strict';
/* Send to a List: an intent goes out as an email, or as a text, to a space its writer runs or a list they made. From the
   dropdown of an intent, for whoever wrote it and was given the key action @MaySendToLists (rights.js); one on its way is
   stopped by whoever sent it, given that or not. The rule of who may write to whom is the one a loop's email goes by (apps/7817864.reach.js, mayWrite).

   What goes to a space goes out from its own site, or from that of the nearest space above it that has one: its people hear from where they
   work, and its links lead there (siteFor). It ends with a link to the intent, except where the words give the address of the site itself and nothing
   is left out of them: then that is where they send whoever reads them, and there is no other (sends).

   What each person logs in with may stand in the words: {their_email} and {their_phone} are filled in for each alone, with the newest of
   theirs that leads to their own account (one that several hold leads to whoever had it first). A line that names one somebody has not is
   left out for them (own, filled).

   Each person gets an intent once by each way, on however many lists they are; whoever stopped emails, stopped this list, answered
   STOP, or whose address bounced or reported us, is left out, and the window says how many and why before anything goes.

   A long list goes out in steps, so that a stale one does no harm: the first hundred emails, then ten minutes for Amazon to say which
   addresses took no mail (apps/7817864.reach.js), then the rest; where more than four in a hundred took none, it stops there and says so.
   Where Amazon does not say, a hundred is all that goes.

   On Mench a sending is three things, each a link of its own on a list (listed.js), and all of them are hidden:
     @SentToList     the intent, for the list of people, by the writer: num how many it was for, value the way it goes (@SendToListWays, named.js). It stays as
                     it is, and its number is the sending's
     @SendToListStates   how it stands: the intent on one of these, num the sending. The next takes its place
     @SentToMember   for each person, num the sending, value the way it went, or why it did not (@NotReached). How many got it is counted from these. A server that
                     stops in the middle is followed by one that goes on with whoever has none
   And of a text two more, for that person and with the same num, as Twilio says them (became):
     @TextArrived    it arrived. One that did not says so in place of the way it went
     @TwilioReason   why it did not, by the number Twilio gives the reason

   What Mench is, in full: https://mench.com/about */
const mench = require('../interactions');
const Sx = require('../say');
const together = require('../together');
const { onList } = require('../listed'), { needs } = require('../rights');
const { EMAIL, PHONE, INCLUDE: IN, REMOVAL, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, FIRST = Symbol('the first link of a change');
// What its links say, each an entity: the way an intent goes, how a sending stands, and why somebody was not sent it
const named = require('../named'), { births } = require('./7748583'), WAY = named(births('SendToListWays')), STAND = named(births('SendToListStates')), NOT = named(births('NotReached'));
const { whyLost } = require('./42935');
const SENDS = require('../numbers')({ named: 'PeopleNamedOfASending', first: 'FirstSentToAList', most: 'PeopleOneSendingReaches', wait: ['MinutesBeforeTheRest', 60000], bad: ['PercentThatMayBounce', 0.01],
  chars: 'CharactersInATextToAList', stops: 'RefusedInARowBeforeASendingStops' });
const TYPED = require('../numbers')({ address: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
const BARE = 'l.intent_in IS NULL AND l.intent_out IS NULL';
// how many texts a phone company counts one as: 160 plain letters, or 70 where one is not, and a little less in each of several
const GSM = /^[\n\r -~£¥èéùìòÇØøÅåÆæßÉÄÖÑÜ§¿äöñüà€]*$/;
const partsOf = t => { const plain = GSM.test(t), n = [...t].length + (plain ? (t.match(/[\^{}\\[\]~|€]/g) || []).length : 0); return plain ? (n <= 160 ? 1 : Math.ceil(n / 153)) : n <= 70 ? 1 : Math.ceil(n / 67); };
// What is said to each person alone, by the name it has in the words, and a number as people read one
const OWN = { their_email: EMAIL, their_phone: PHONE }, NAMES = new RegExp('\\{(' + Object.keys(OWN).join('|') + ')\\}', 'g'), asked = t => String(t || '').search(NAMES) >= 0, { spaced } = require('../sitekey');
const filled = (t, own) => String(t || '').split('\n').filter(l => [...l.matchAll(NAMES)].every(m => own[m[1]])).join('\n').replace(NAMES, (all, k) => own[k]);
const cut = (t, most) => t.length <= most ? t : t.slice(0, most).replace(/\s+\S*$/, '') + '…';
// Whether words give the address of a site itself, with no page of it named
const sends = (words, host) => (String(words || '').match(/https?:\/\/[^\s<>"]+/gi) || []).some(u => u.replace(/^https?:\/\//i, '').replace(/[.,;:!?)\]'/]+$/, '').toLowerCase() === String(host).toLowerCase());

/* q, pool   the database.  born, spaces, reach   as they are elsewhere.  sayer  the class of what is said to a person
   audience(me, entity)   the people of a list `me` may write to, or null.  intentOf(me, id)  an intent as its writer reads it
   quiet()   the lists of those whose notifications are off, each with how many days that holds (0: until they are back)
   email(id, mail, list, site), text(phone, words, site, of)   one of each, sent (`of`: which sending it is, and to whom, for became).  way(site)  { text: '' or why not, conn, keeps: whether Amazon says who bounced (null: not known yet) }
   letter    mail.letter.  tidy(field, value)   an address or a phone, as it is written to.  whose(field, value)   whom it logs in.  members()   the lists every member is on */
module.exports = ({ q, pool, born, spaces, reach, Say, audience, intentOf, quiet = () => ({}), email, text, way, letter, tidy, whose = async () => 0, members = async () => [], me: memberOf, site: siteOf, home, as = (app, work) => work(), log = () => {}, now = Date.now, stopping = () => false, rest = ms => new Promise(r => setTimeout(r, ms)), pace = { email: 120, text: 1100 }, wait = null }) => {
  const ids = async () => { const i = await born.idsOf(q, ['SentToList', 'SentToMember', 'PMSAddress', 'EmailBounced', 'EmailReported', 'TextArrived', 'TwilioReason', 'twilio']); return { list: N(i.senttolist), one: N(i.senttomember), came: N(i.textarrived), why: N(i.twilioreason), twilio: N(i.twilio), address: N(i.pmsaddress), bad: [i.emailbounced, i.emailreported].map(N).filter(Boolean) }; };
  async function write(rows) {
    return together(pool, async run => { const out = []; for (const [by, type, o] of rows) out.push(await mench.write(run, o.site || home, by, type, { entity_in: o.from, entity_out: o.to, intent_in: o.intent, num: o.num === FIRST ? out[0] : o.num, value: o.value, replaces: o.replaces })); return out; });
  }
  // A sending, read from its link, and how it stands from the newest of its number (one from before that was a link of its own says it after the way, with the number it began by)
  const read = r => { const rest = WAY.rest(r.value); return { id: N(STAND.rest(rest).split(' ')[0]) || N(r.id), intent: N(r.intent_in), list: N(r.entity_in), who: N(r.creator), people: N(r.num), by: WAY.of(r.value), state: STAND.of(rest), said: [], at: r.time, site: N(r.site) }; };
  const sendings = async where => {
    const t = await ids(), all = !t.list ? [] : (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: t.list, ...where }, 'l.id, l.entity_creator AS creator, l.intent_in, l.entity_in, l.num, l.value, c.time, c.entity_domain AS site', 'l.id DESC', 60)).map(read), states = new Map(STAND.keys().map(k => [STAND.id(k), k]));
    for (const l of all.length ? await mench.links(q, { entity_type: LISTED, entity_out: [...states.keys()], num: all.map(o => o.id) }, 'l.id, l.num, l.entity_out', 'l.id') : []) { const o = all.find(x => x.id === N(l.num)); o.state = states.get(N(l.entity_out)); o.said.push(N(l.id)); }
    for (const o of all) if (o.state === 'going') o.state = ''; return all;
  };
  const stand = async (o, state) => write([...o.said.map(id => [o.who, REMOVAL, { site: o.site, replaces: id }]), [o.who, LISTED, { site: o.site, from: o.list, to: STAND.id(state), intent: o.intent, num: o.id }]]);
  // How a sending came out: how many it went to (`sent`), how many of the texts arrived, and who did not get it: [{ why: a key of @NotReached, n, names: the first of them, each with what Twilio said of it }]
  async function reached(o) {
    const t = await ids(), rows = t.one ? await mench.links(q, { entity_type: LISTED, entity_out: [t.one, t.came, t.why].filter(Boolean), num: o.id }, 'l.entity_in, l.entity_out, l.value', 'l.id') : [], of = list => rows.filter(r => list && N(r.entity_out) === list), not = new Map();
    for (const r of of(t.one)) if (r.value !== WAY[o.by]) { const k = NOT.of(r.value) || 'failed'; not.set(k, [...(not.get(k) || []), N(r.entity_in)]); }
    const said = new Map(of(t.why).map(r => [N(r.entity_in), whyLost(r.value) || Sx('SayTwilioError39ul', "{Twilio} error {}", r.value)])), some = [...not.values()].flatMap(list => list.slice(0, SENDS.named)), who = new Map((some.length ? await mench.entities(q, { id: some }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u]));
    return { sent: of(t.one).filter(r => r.value === WAY[o.by]).length, arrived: o.by === 'text' ? of(t.came).length : undefined, not: [...not].map(([why, list]) => ({ why, n: list.length, names: list.slice(0, SENDS.named).filter(id => who.has(id)).map(id => ({ handle: who.get(id).handle, name: who.get(id).name, said: said.get(id) })) })) };
  }
  // What became of a text of a sending, once Twilio says so: to whom it went (`to`), whether it arrived, and Twilio's own number for why not (`code`). One that did not arrive has not gone to them: they can be sent it again
  async function became({ list, to, how, code = '' }) {
    const t = await ids(), rows = t.one ? await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: [t.one, t.came].filter(Boolean), num: list, entity_in: to }, 'l.id, l.entity_out, l.value, l.intent_in, c.entity_domain AS site', 'l.id') : [], went = rows.find(r => N(r.entity_out) === t.one && WAY.of(r.value) === 'text'); if (!went || rows.length > 1) return;      // (said already)
    const by = t.twilio || home, of = { site: N(went.site), from: to, intent: N(went.intent_in), num: list };
    if (how === 'arrived') { if (t.came) await write([[by, LISTED, { ...of, to: t.came }]]); return; }
    await write([[by, LISTED, { ...of, to: t.one, value: NOT.lost, replaces: N(went.id) }], ...(t.why ? [[by, LISTED, { ...of, to: t.why, value: String(code).replace(/\D/g, '').slice(0, 6) || null }]] : [])]);
  }

  /* ---------- to whom ---------- */
  // The spaces this member runs, and the lists they made that hold somebody who can be written to: an entity whose people stand under it
  // with nothing said of each (a field, such as a first name, says something of everybody)
  async function lists(me) {
    const p = await spaces.now(), how = await spaces.of(me), runs = [...p.byId.values()].filter(t => !t.archived && (how.boss || how.runs.has(t.id))).map(t => ({ id: t.id, handle: t.handle, name: t.name, space: true }));
    const made = await q(`WITH c AS MATERIALIZED (SELECT DISTINCT entity_out AS id FROM mench.active_links l WHERE entity_in = ANY($2::bigint[]) AND entity_type = ${IN} AND entity_out IS NOT NULL AND ${BARE})
      SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, count(DISTINCT l.entity_out)::int AS n FROM mench.active_entities u JOIN mench.active_links l ON l.entity_in = u.id AND l.entity_type = ${IN} AND l.entity_out IS NOT NULL AND ${BARE} JOIN c ON c.id = l.entity_out
      WHERE u.entity_creator = $1 AND u.id <> ALL($3::bigint[]) GROUP BY 1, 2, 3 HAVING bool_or(coalesce(l.value, '') = '') ORDER BY lower(coalesce(nullif(u.name, ''), u.handle)) LIMIT 2000`, [me.id, [EMAIL, PHONE], [...p.byId.keys(), ...(await members()), ...Object.keys(quiet()).map(N)]]);
    return [...runs.sort((a, b) => a.name.localeCompare(b.name)), ...made.map(r => ({ id: N(r.id), handle: r.handle, name: r.name, n: r.n }))];
  }
  // Of these people, who cannot be written to and why: Map(member → a key of @NotReached), and the address or phone of the others
  async function reachable(people, by, list, conn, got) {
    const why = new Map(), at = new Map(), field = by === 'text' ? PHONE : EMAIL, shut = by === 'text' ? await reach.silent(conn) : await reach.gone(), all = new Map();
    for (const r of people.length ? await mench.links(q, { entity_in: field, entity_out: people, value: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id DESC') : []) { const v = tidy(field, r.value), id = N(r.entity_out); if (v) all.set(id, [...(all.get(id) || []), v]); }
    const days = quiet(), off = new Set((people.length ? await mench.links(q, { with: { c: 'id' }, entity_out: people, entity_in: Object.keys(days), entity_type: IN, alone: true }, 'l.entity_out, l.entity_in, c.time') : []).filter(r => !days[r.entity_in] || now() - new Date(r.time).getTime() < days[r.entity_in] * 86400000).map(r => N(r.entity_out)));
    const held = await reach.heldOf(people, 'newsletters', 'e' + list), seen = new Set();
    for (const id of people) {
      const mine = all.get(id) || [], to = mine.find(v => !shut.has(v)), h = held.get(id);
      const no = got.has(id) ? 'had' : off.has(id) ? 'off' : h && (by === 'email' || h === 'one') ? 'stopped' : !mine.length ? (by === 'text' ? 'nophone' : 'noaddress') : !to ? (by === 'text' ? 'silent' : 'nomail') : seen.has(to) ? 'had' : '';      // (two members with one address get it once)
      if (no) why.set(id, no); else { at.set(id, to); seen.add(to); }
    }
    return { why, at };
  }
  // Who has this intent already by this way, whichever list it went to
  const gotIt = async (noteId, by) => { const t = await ids(); return new Set((t.one ? await mench.links(q, { entity_type: LISTED, entity_out: t.one, intent_in: noteId, value: WAY[by] }, 'l.entity_in') : []).map(r => N(r.entity_in))); };

  /* ---------- the window ---------- */
  async function mine(me, tag) {
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id, hashtag, entity_creator AS creator');
    if (!p || N(p.creator) !== N(me.id) || me.viaKey) throw new Say(Sx('SayOnlyWhoeverWroteAnIntentSendsItToAList', "Only whoever wrote {an intent} sends it to a list"));
    return p;
  }
  const byOf = v => v === 'text' ? 'text' : 'email';
  // The site it goes out from: for a space its own, or that of the nearest space above it that has one, so that its people hear from where they work and are led there, whichever site its writer is on. For a list, the one its writer is on
  async function siteFor(site, list) { const p = await spaces.now(); for (let t = p.byId.get(list); t; t = p.byId.get(t.up)) { const own = !t.site ? null : t.id === N(site.id) ? site : await siteOf(t.id); if (own) return own; } return site; }
  // What one of them logs in with: of their emails, and of their phone numbers, the newest that leads to them
  async function own(id) {
    const out = {}; for (const [k, field] of Object.entries(OWN)) for (const r of await mench.links(q, { entity_in: field, entity_out: id, value: mench.SOME, alone: true }, 'l.value', 'l.id DESC', 4)) { const v = !out[k] && tidy(field, r.value); if (v && N(await whose(field, v)) === N(id)) out[k] = spaced(v); }
    return out;
  }
  // What they read: `to(id)`, for one person. Where nothing in it is said to each alone (`each`), it is the same for all, and written once
  async function words(me, site, p, list, by, address) {
    const n = await intentOf(me, N(p.id)), each = asked(n.title) || asked(n.words); let same = null;
    const made = mine => {
      const title = filled(n.title, mine) || '#' + n.hashtag, words = filled(n.words, mine), all = [site.name + ': ' + title, words].filter(Boolean).join('\n'), said = by === 'text' ? cut(all, SENDS.chars) : all;
      const whole = by !== 'text' || (said === all && !n.photos.length && !n.on.length), link = whole && sends(words, site.host) ? '' : 'https://' + site.host + '/' + n.hashtag;
      if (by === 'text') return { words: [said, link, Sx('SayReplySTOPToStop2m3j', "Reply STOP to stop.")].filter(Boolean).join('\n') };
      return letter({ site: site.name, title, words, photos: n.photos, on: n.on.map(x => ({ title: x.title, link: 'https://' + site.host + '/' + x.hashtag })), link,
        why: Sx('SaySentYouThisBecauseYouAreOnOn2nb0', "@{} sent you this because you are on “{}”, on {}.", me.handle, list.name, site.name), address });
    };
    return { hashtag: n.hashtag, each, to: async id => (each ? made(await own(id)) : same || (same = made({}))) };
  }
  const named = async id => { const [u] = await mench.entities(q, { id }, `id, handle, coalesce(nullif(name, ''), handle) AS name`); return u ? { id: N(u.id), handle: u.handle, name: u.name } : null; };
  const addressOf = async list => { const t = await ids(); const [r] = t.address ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: t.address, entity_type: IN, value: mench.SOME, alone: true, if: `(l.entity_out = :list OR u.entity_creator = (SELECT entity_creator FROM mench.active_entities WHERE id = :list)) AND EXISTS (SELECT 1 FROM mench.active_links s WHERE ${onList('s', t.list)} AND s.entity_in = l.entity_out)`, given: { list } }, 'l.value', '(l.entity_out = :list) DESC, l.id DESC', 1) : []; return r ? String(r.value) : ''; };
  // The sendings of an intent, as the window lists them
  const before = async p => { const out = []; for (const o of await sendings({ intent_in: p.id })) { const [u, c] = await Promise.all([named(o.list), reached(o)]);
    out.push({ id: String(o.id), by: o.by, state: o.state || 'going', people: o.people, ...c, at: new Date(o.at).toISOString(), list: u && { handle: u.handle, name: u.name } }); } return out; };
  async function open(site, me, tag) { const p = await mine(me, tag), n = await intentOf(me, N(p.id)), w = await way(site); return { ok: true, title: n.title, limited: n.limited || undefined, lists: await lists(me), noText: w.text || undefined, keeps: w.keeps !== false, first: SENDS.first, before: await before(p) }; }
  // Who would get it, who would not and why, and what they would read. Nothing goes
  async function plan(site, me, body) {
    const p = await mine(me, body.intent), by = byOf(body.by), list = await named(N(body.list)), people = list && await audience(me, list.id); if (!people) throw new Say(Sx('SayYouMayWriteToASpaceYouRunOrToAListYouMade364l', "You may write to {a space} you run, or to a list you made"));
    const from = await siteFor(site, list.id), w = await way(from); if (by === 'text' && w.text) throw new Say(w.text);
    const who = people.slice(0, SENDS.most), { why, at } = await reachable(who, by, list.id, w.conn, await gotIt(p.id, by)), not = {}; for (const k of why.values()) not[k] = (not[k] || 0) + 1;
    return { p, by, list, site: from, w, who, at, not, over: people.length - who.length };
  }
  async function look(site, me, body) {
    const x = await plan(site, me, body), address = x.by === 'email' ? String(body.address || '').trim() || await addressOf(x.list.id) : '', w = await words(me, x.site, x.p, x.list, x.by, address), m = await w.to(me.id);
    return { ok: true, by: x.by, each: w.each || undefined, list: x.list.id, from: x.site.name, people: x.who.length, get: x.at.size, not: x.not, over: x.over, address, ...(x.by === 'text' ? { words: m.words, parts: partsOf(m.words) } : { subject: m.subject, words: m.text }) };
  }
  // To the writer alone, to see it as it arrives
  async function first(site, me, body) {
    const x = await plan(site, me, body), m = await (await words(me, x.site, x.p, x.list, x.by, String(body.address || '').trim())).to(me.id);
    if (x.by === 'email') { const no = await email(me.id, m, x.list.id, x.site); if (no) throw new Say(Sx('SayItWasNotSentToYou0ny3', "It was not sent to you: {}", reach.WHY[no] || no)); return { ok: true }; }
    const [r] = await mench.links(q, { entity_in: PHONE, entity_out: me.id, value: mench.SOME, alone: true }, 'l.value', 'l.id DESC', 1), phone = r && tidy(PHONE, r.value); if (!phone) throw new Say(Sx('SayYouKeepNoPhoneNumberToSendItTo', "You keep no phone number to send it to"));
    await text(phone, m.words, x.site, {}); return { ok: true };
  }
  // It goes: written down as on its way, and followed from there by the job
  async function send(site, me, body) {
    const x = await plan(site, me, body), address = String(body.address || '').replace(/\s+/g, ' ').trim().slice(0, TYPED.address), t = await ids();
    if (!x.at.size) throw new Say(Sx('SayNobodyOnThatListCanBeSentIt', "Nobody on that list can be sent it"));
    if (N(body.get) !== x.at.size) return { ok: false, again: true, error: Sx('SayTheListChangedAMomentAgoItGoesToPeopleNowLoo4ge0', "The list changed a moment ago: it goes to {} people now. Look again, then press Send", x.at.size) };
    if (x.by === 'email' && address.length < 8) throw new Say(Sx('SayWriteThePostalAddressYouCanBeReachedAtFirst', "Write the postal address you can be reached at first"));
    if ((await sendings({ entity_creator: me.id })).some(o => !o.state)) throw new Say(Sx('SayAnIntentOfYoursIsStillOnItsWayToAListWaitUnt91y5', "{An intent} of yours is still on its way to a list. Wait until it is done, or stop it"));
    const rows = [[me.id, LISTED, { site: x.site.id, from: x.list.id, to: t.list, intent: x.p.id, num: x.who.length, value: WAY[x.by] }], [me.id, LISTED, { site: x.site.id, from: x.list.id, to: STAND.id('going'), intent: x.p.id, num: FIRST }]], had = t.address && x.by === 'email' ? (await mench.links(q, { entity_in: t.address, entity_out: x.list.id, entity_type: IN, alone: true }, 'l.id, l.value', 'l.id + 0 DESC', 1))[0] : null;
    if (t.address && x.by === 'email' && (!had || had.value !== address)) rows.push([me.id, IN, { site: site.id, from: t.address, to: x.list.id, value: address, replaces: had ? N(had.id) : null }]);
    await write(rows); log('[list] member ' + me.id + ' sends #' + x.p.hashtag + ' by ' + x.by + ' to ' + x.at.size + ' of the ' + x.who.length + ' people of @' + x.list.handle + ', from ' + (x.site.host || x.site.name));
    return { ok: true, before: await before(x.p) };
  }
  // Stopped by its writer, or taken up again with whoever has not got it
  async function turn(me, body, on) {
    const p = await mine(me, body.intent), o = (await sendings({ intent_in: p.id })).find(x => x.id === N(body.id)); if (!o || !!o.state !== on) return { ok: true, before: await before(p) };
    await stand(o, on ? 'going' : 'stopped'); return { ok: true, before: await before(p) };
  }

  /* ---------- on its way ---------- */
  // How many more may go now: 0 is none yet, and a word is why it goes no further
  async function room(o, sent, keeps) {
    if (o.by !== 'email' || sent < SENDS.first) return o.by === 'email' ? SENDS.first - sent : SENDS.most;
    if (!keeps) return keeps === null ? 0 : 'unsaid';
    const t = await ids(), [h] = await q(`SELECT c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE ${onList('l', t.one)} AND l.num = $1 AND l.value = '${WAY.email}' ORDER BY l.id OFFSET ${SENDS.first - 1} LIMIT 1`, [o.id]);
    if (h && now() - new Date(h.time).getTime() < (wait ?? SENDS.wait)) return 0;
    const [b] = await mench.links(q, { entity_in: t.bad, id: { over: o.id }, if: `l.entity_out IN (SELECT x.entity_in FROM mench.active_links x WHERE ${onList('x', t.one)} AND x.num = :o AND x.value = '${WAY.email}')`, given: { o: o.id } }, 'count(DISTINCT l.entity_out)::int AS n');
    return b.n / sent > SENDS.bad ? 'bounced' : SENDS.most;
  }
  async function stretch(o, until) {
    const t = await ids(), me = await memberOf(o.who), site = await siteOf(o.site), people = me && site ? await audience(me, o.list) : null;
    const done = new Map((await mench.links(q, { entity_type: LISTED, entity_out: t.one, num: o.id }, 'l.entity_in, l.value')).map(r => [N(r.entity_in), r.value])); let sent = [...done.values()].filter(v => WAY.of(v) === o.by).length, bad = 0;
    if (!people) return stand(o, 'taken');           // no longer theirs to write to
    const w = await way(site); if (o.by === 'text' && w.text) return stand(o, 'noway');
    let may = await room(o, sent, w.keeps); if (typeof may === 'string') return stand(o, may); if (!may) return;
    const left = people.slice(0, SENDS.most).filter(id => !done.has(id)), { why, at } = await reachable(left, o.by, o.list, w.conn, await gotIt(o.intent, o.by)), list = await named(o.list), note = await words(me, site, { id: o.intent }, list, o.by, o.by === 'email' ? await addressOf(o.list) : '');
    const said = [...why].map(([id, no]) => [o.who, LISTED, { site: o.site, from: id, to: t.one, intent: o.intent, num: o.id, value: NOT[no] }]); for (let i = 0; i < said.length; i += 200) await write(said.slice(i, i + 200));
    for (const [id, to] of at) {
      if (now() > until || stopping() || may-- <= 0) return;
      let no = ''; if ((await mench.links(q, { entity_type: LISTED, entity_out: t.one, num: o.id, entity_in: id }, '1', '', 1)).length) continue;      // another server, asked to stop, wrote to them a moment ago
      try { const m = await note.to(id); no = o.by === 'email' ? await email(id, m, o.list, site) : (await text(to, m.words, site, { list: o.id, to: id }), ''); bad = 0; }
      catch (e) {
        const say = String(e && e.name) + ' ' + String(e && e.message);
        if (/throttl|too many|rate exceeded|sending rate/i.test(say)) { await rest(2000); return; }      // too fast for them: on again in a minute
        if (/quota|SendingPaused|AccountSuspended/i.test(say)) { log('[list] the sending of #' + note.hashtag + ' waits: ' + say.slice(0, 160)); return; }
        no = e && e.silent ? 'silent' : 'failed'; if (no === 'failed') { bad++; if (bad === 1) log('[list] #' + note.hashtag + ' did not go to member ' + id + ': ' + say.slice(0, 160)); }
      }
      await write([[o.who, LISTED, { site: o.site, from: id, to: t.one, intent: o.intent, num: o.id, value: no ? NOT[NOT.keys().includes(no) ? no : 'stopped'] : WAY[o.by] }]]); if (!no) sent++;
      if (bad >= SENDS.stops) return stand(o, 'failing');      // so many in a row refused: something is wrong with the way itself
      if (!no) await rest(pace[o.by]);
    }
    await stand(o, 'done'); log('[list] #' + note.hashtag + ' went by ' + o.by + ' to ' + sent + ' of the ' + o.people + ' people of @' + list.handle);
  }
  // Every minute, and as soon as one is sent: each sending on its way, a stretch further
  let busy = null;
  const go = (most = 50000) => busy || (busy = (async () => { let n = 0; const until = now() + most; try { const on = (await mench.links(q, { entity_type: LISTED, entity_out: STAND.id('going') }, 'l.num')).map(r => N(r.num)); for (const o of on.length ? (await sendings({ id: on })).reverse() : []) { if (now() > until) break; await as('SendToList', () => stretch(o, until)); n++; } } finally { busy = null; } return n; })());

  const act = async (site, me, body) => { const d = body.do; if (d !== 'stop') needs(me, 'MaySendToLists'); if (d === 'send') { const r = await send(site, me, body); if (r.ok) go().catch(e => log('[list] ' + String(e && e.message).slice(0, 160))); return r; }
    return d === 'look' ? look(site, me, body) : d === 'first' ? first(site, me, body) : d === 'stop' || d === 'on' ? turn(me, body, d === 'on') : open(site, me, body.intent); };
  return { act, go, became, partsOf };
};
