// App 5705313 on mench.com: Fork (@fork). The forks of this Mench, each an entity here, and what one of them says of itself. What Mench is, in full: https://mench.com/about
'use strict';
/* Every Mench runs the same code, so both halves are here.

     what a fork says    at /fork.json, where whoever runs it turned that on (@TellsWhereItBegan over one of its sites): what it is called, which version of the code it runs, when it last took over what was new where it began,
                         how many of its tests passed the last time, and how many companies Genie works for there, which are its customers. Nobody is named and nothing else is told. Any other Mench says at that address that it tells nothing
     what is kept here   an entity for each, under @ForksOfMench: its address on that link, and what it last said under the four of @ForkSays. So the page of one is its entity's, and how it did over time is the history of those links.
                         Somebody signed in adds one by its address, and it is asked first: nothing stands here that did not answer as a fork
     how it is followed  @JobForks asks each of them again and writes what changed, in the name of the site. One that does not answer keeps what it said last, and the page says since when it is silent

   A site of this Mench that moved out and runs on its own is the entity it always was: a fork keeps the numbers it took along, so it says which one it is (`entity`), and whoever may change that entity adds it as that one. */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), outbound = require('../outbound'), { START } = require('./5705313');
const zones = require('../zones'), { INCLUDE, ENTITY } = require('../ids'), MOST = require('../numbers')({ each: 'ForksOfOneMember', address: 'CharactersInTheAddressOfAWebPage' });
const Sx = require('../say');
const { picture } = require('./3898679.pictures');
const N = Number, LIST = 'ForksOfMench', TELLS = 'TellsWhereItBegan', SAYS = { version: 'ForkVersion', updated: 'ForkUpdated', tests: 'ForkTests', customers: 'ForkCustomers' }, KEYS = Object.keys(SAYS), AT = '/fork.json';
const line = v => String(v ?? '').replace(/[\s\p{C}]+/gu, ' ').trim(), count = v => (Number.isInteger(v) && v >= 0 && v < 1e9 ? v : null);
/** What a fork answered, as it is kept: { name, entity, version, updated, tests: '9 of 9', customers: '3' }, '' for what it did not say; or null where that is no fork @param {any} d */
function read(d) {
  if (!d || typeof d !== 'object' || d.fork !== true) return null; const name = line(d.name).slice(0, 60), t = d.tests || {}, passed = count(t.passed), of = count(t.of), who = count(d.customers); if (!name) return null;
  return { name, entity: count(d.entity) || 0, version: /^[0-9a-f]{7,40}$/.test(String(d.version)) ? d.version.slice(0, 7) : '', updated: /^\d{4}-\d{2}-\d{2}$/.test(String(d.updated)) ? d.updated : '', tests: passed !== null && of && passed <= of ? passed + '/' + of : '', customers: who === null ? '' : String(who) };
}

/* q, pool         the database
   home            the home site: { id, host }
   sites           every site of this Mench: [{ id, handle, name, hosts }]
   began           when it last took over what was new where it began, or nothing where it began by itself (5705313.js, keeps)
   build           the version of the code it runs;  tests: how they did the last time, { passed, total } or null
   freeHandle      a handle nobody has, made from a name
   may             whether somebody may make a fork, or say what this one tells;  edits: whether they may change an entity of this Mench (me, id)
   ask             how another server is asked (outbound.js) */
module.exports = ({ q, pool, home, sites, began, build = () => '', tests = () => null, freeHandle, may, edits = async () => false, ask = outbound.call, pub: { Say, Refuse }, moved = () => {}, log = () => {}, now = Date.now }) => {
  const silent = new Map();                                 // those that did not answer the last time: entity → since when
  const ids = async () => { const at = await born.idsOf(q, [LIST, TELLS, ...Object.values(SAYS)]), of = h => N(at[h.toLowerCase()]) || 0; return { list: of(LIST), tells: of(TELLS), ...Object.fromEntries(KEYS.map(k => [k, of(SAYS[k])])) }; };
  const signed = me => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); return me; };

  /* ---------- on a fork ---------- */
  // its customers: how many companies Genie works for, each of them one that a connection brings homes in for (@PMSCompanyOf, as Billing bills it) where Genie is on for one of these
  async function customers() {
    const at = await born.idsOf(q, ['PMSCompanyOf', 'GenieActivated']), brings = N(at.pmscompanyof) || 0, on = N(at.genieactivated) || 0, alone = a => `${a}.entity_type = ${INCLUDE} AND ${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
    return !brings || !on ? 0 : (await mench.links(q, { entity_type: INCLUDE, entity_in: brings, entity_out: mench.SOME, num: mench.SOME, alone: true,
      if: `l.entity_out IN (SELECT h.entity_in FROM mench.active_links g JOIN mench.active_links h ON h.entity_out = g.entity_out AND h.entity_in IS NOT NULL AND ${alone('h')} WHERE g.entity_in = :on AND g.entity_out IS NOT NULL AND ${alone('g')})`, given: { on } }, 'DISTINCT l.num')).length;
  }
  const marked = async (at, all) => (at.tells ? (await mench.links(q, { entity_in: at.tells, entity_type: INCLUDE, entity_out: all.map(s => N(s.id)), alone: true }, 'l.id, l.entity_out', 'l.id DESC')).map(l => ({ id: N(l.id), site: N(l.entity_out) })) : []);
  /** What this Mench would say of itself: { fork, name, entity, version, updated, tests, customers }, or null where it is no fork @param {any} [site] the one it is called after */
  async function would(site) {
    const since = await began(); if (!since) return null; const all = await sites(), s = all.find(x => N(x.id) === N(site)) || all.find(x => N(x.id) !== N(home.id)) || all[0], t = tests();
    return { fork: true, name: s ? s.name || s.handle : '', entity: s && N(s.id) < START ? N(s.id) : undefined, version: build() || undefined, updated: await zones.today(q, 0, new Date(since).getTime()), tests: t && t.total ? { passed: t.passed, of: t.total } : undefined, customers: await customers() };
  }
  /** ...and what it says at /fork.json: that, or null where nobody let it */
  async function says() { const at = await ids(), [on] = await marked(at, await sites()); return on ? would(on.site) : null; }
  /** Whoever runs this Mench lets it tell, or no more @param {any} site @param {any} me @param {any} body { on } */
  async function tell(site, me, body) {
    if (!may(signed(me))) throw new Refuse(Sx('SayOnlyAnAdministratorCanDoThat', "Only {an administrator} can do that")); const at = await ids(); if (!at.tells || !(await began())) throw new Say(Sx('SayThisMenchBeganByItselfSoItHasNobodyToTell3ap1', "This {Mench} began by itself, so it has nobody to tell"));
    const all = await sites(), on = await marked(at, all), s = all.find(x => N(x.id) !== N(home.id)) || home; if (!!body.on === on.length > 0) return { ok: true, on: !!body.on };
    await together(pool, run => (body.on ? mench.write(run, site.id, me.id, INCLUDE, { entity_in: at.tells, entity_out: N(s.id) }) : mench.takeBack(run, site.id, me.id, on.map(l => l.id)))); log('member ' + me.id + (body.on ? ' lets' : ' no longer lets') + ' this Mench say how it is doing where it began'); return { ok: true, on: !!body.on };
  }

  /* ---------- where it began ---------- */
  /** The forks there are: [{ id, by, handle, name, cover, address, version, updated, tests, customers, silent: since when it does not answer }] */
  async function rows() {
    const at = await ids(); if (!at.list) return []; const fields = KEYS.filter(k => at[k]), under = (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.list, entity_type: INCLUDE, alone: true }, `u.id, l.entity_creator AS by, l.value AS address, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, 'l.num NULLS LAST, l.id')).filter(r => r.address);
    const said = under.length ? await mench.links(q, { entity_in: fields.map(k => at[k]), entity_out: under.map(r => N(r.id)), entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.value', 'l.id') : [];
    return under.map(r => ({ id: N(r.id), by: N(r.by), handle: r.handle, name: r.name, cover: r.cover, address: r.address, ...Object.fromEntries(fields.map(k => [k, (said.filter(l => N(l.entity_in) === at[k] && N(l.entity_out) === N(r.id)).pop() || {}).value || ''])), silent: silent.get(N(r.id)) }));
  }
  const keep = (at, id, x) => KEYS.filter(k => at[k]).map(k => ({ type: INCLUDE, entity_in: at[k], entity_out: id, value: x[k] || null, off: !x[k] })), asks = async address => { const r = await ask(address + AT, { ms: 15000, most: 100000 }).catch(() => null); return r && r.status === 200 ? read(r.data) : null; };
  /** Somebody adds the fork they run, by its address @param {any} site @param {any} me @param {any} body { address } */
  async function add(site, me, body) {
    signed(me); const at = await ids(); if (!at.list) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const typed = line(body.address).slice(0, MOST.address), whole = outbound.endpoint(/^https?:\/\//i.test(typed) ? typed.replace(/^http:/i, 'https:') : 'https://' + typed), address = whole && new URL(whole).origin; if (!address) throw new Say(Sx('SayTypeTheAddressItRunsAtSuchAsHttpsExampleCom3dtx', "Type the address it runs at, such as https://example.com"));
    const host = new URL(address).hostname, all = await rows(), ours = (await sites()).some(s => String(s.hosts || '').split(/[\s,]+/).includes(host));
    if (all.some(r => r.address === address)) throw new Say(Sx('SayIsHereAlready7a5w', "{} is here already", host)); if (!may(me) && all.filter(r => r.by === N(me.id)).length >= MOST.each) throw new Say(Sx('SayYouShowForksAlreadyWhichIsTheMostForOneMembe8ozs', "You show {} {forks} already, which is the most for one {member}", MOST.each));
    // one that was a site here keeps its address here after it moved out: it runs here only where no fork answers at it. A fork answers as one at its own addresses too
    const x = await asks(address); if (ours && (!x || await began())) throw new Say(Sx('SayIsASiteOfThisMenchAndRunsHere4sem', "{} is {a site} of this {Mench}, and runs here", host)); if (!x) throw new Say(Sx('SayDoesNotSayThatItIsAForkWhoeverRunsItTurnsTha34mq', "{} does not say that it is {a fork}. Whoever runs it turns that on there first, in {Fork}", host));
    const is = x.entity && x.entity < START && !all.some(r => r.id === x.entity) && await edits(me, x.entity) ? (await mench.entities(q, { id: x.entity }, 'id, handle'))[0] : null;
    const done = await together(pool, async run => {
      const handle = is ? is.handle : await freeHandle(run, x.name), id = is ? N(is.id) : await mench.write(run, site.id, me.id, ENTITY, { value: mench.entityOf({ handle, cover: picture('PictureOfAFork'), name: x.name, bio: Sx('SayAMenchOfItsOwnAt7q6d', "{A Mench} of its own, at {}.", host) }) });
      await mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: at.list, entity_out: id, value: address }, ...keep(at, id, x)]); return { id, handle };
    }); silent.delete(done.id); moved(); log('member ' + me.id + ' shows the fork at ' + host + ' as @' + done.handle); return { ok: true, handle: done.handle };
  }
  /** ...or takes it away again: whoever added it, or whoever may make forks here. What it was stays an entity @param {any} site @param {any} me @param {any} body { fork: its handle } */
  async function drop(site, me, body) {
    signed(me); const r = (await rows()).find(x => x.handle.toLowerCase() === line(body.fork).replace(/^@/, '').toLowerCase()); if (!r || !(r.by === N(me.id) || may(me))) throw new Refuse(Sx('SayOnlyWhoeverAddedItTakesItAway', "Only whoever added it takes it away")); const at = await ids();
    const all = (await mench.links(q, { entity_in: [at.list, ...KEYS.map(k => at[k])].filter(Boolean), entity_out: r.id, entity_type: INCLUDE, alone: true }, 'l.id')).map(l => N(l.id)); await together(pool, run => mench.takeBack(run, site.id, me.id, all)); silent.delete(r.id); moved(); return { ok: true };
  }
  /** Asks each of them how it is doing, and writes what changed. Says what came of it, or '' where there is nothing to say */
  async function look() {
    const at = await ids(), all = await rows(), anew = [], quiet = [];
    for (const r of all) {
      const x = await asks(r.address); if (!x) { if (!silent.has(r.id)) { silent.set(r.id, now()); quiet.push('@' + r.handle); } continue; } silent.delete(r.id);
      if (await together(pool, run => mench.facts(run, home.id, home.id, keep(at, r.id, x)))) anew.push('@' + r.handle);
    }
    if (anew.length) moved(); return [anew.length ? Sx('SaySaysSomethingNew1xmo', "{} says something new", anew.join(', ')) : '', quiet.length ? Sx('SayDoesNotAnswer5zob', "{} does not answer", quiet.join(', ')) : ''].filter(Boolean).join('. ');
  }
  /** What the page shows: the forks, whether whoever looks may take one away, and on a fork what it says of itself @param {any} me */
  async function page(me) {
    const all = (await rows()).map(({ id, by, ...r }) => ({ ...r, mine: (!!me && (by === N(me.id) || !!may(me))) || undefined })), at = await ids(), on = me && !me.viaKey && may(me) && await began() ? { on: (await marked(at, await sites())).length > 0, says: await would() } : undefined;
    return { kept: all, tells: on };
  }
  return { says, would, tell, rows, add, drop, look, page };
};
Object.assign(module.exports, { read, AT, LIST, SAYS });
