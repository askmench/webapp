// App 7970506 on mench.com: Genie Home (@GenieHome).
// The demo of Genie: every app in homes that are made up, for whoever has the address /demo. What Mench is, in full: https://mench.com/about
'use strict';
/* An account that is nobody's runs a company whose Guesty is made up (apps/43017.madeup.js). Its homes, stays, messages and reviews come in the way anybody's do, so what is shown is what Genie does, and it goes on from
   day to day. Whoever opens /demo sees every page as that account does and changes nothing.

     on Mench   the account is the one placed under @GenieDemo. Taken out of there, /demo leads to the home page, and whoever is still looking is signed out of it
     what it is made of   three intents, each with its tables: #HomesThatAreMadeUp, #WhatMadeUpGuestsWrite, #WhatMadeUpGuestsThink. Read again every hour
     opens      whoever comes is signed in as that account until they leave, a month at the most. Somebody who was signed in as themselves is so again then: their own session waits in a second cookie meanwhile (mench_own)
     shut       what that account may not ask for: everything that changes something, and a copy of it all. So nobody spoils it for the next one, and no AI is paid for a question of theirs
     begin      makes it, once, for whoever may sign in as others (@MayLogInAs): the account, its company, and the connection
     keep       what nobody does by hand in these homes, every hour (@JobGenieDemo): Genie is turned on for those that came in, the cleanings of the days ahead are made, the visitor is given one of each day, and one whose day is over was done. A review that came a day ago waits no more
     asks       Genie's answers to its guests. Where a line of the table of its homes names an AI model ("Who writes the answers"), that one has them ready, with the key of whoever wrote the table, who pays for it. Without the line no AI model is asked anything there.
                It is named by its handle without the @: an intent that references an AI model asks it for an answer
     owes       nothing: no invoice is made for it (apps/5733853.js, unbilled) */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), made43017 = require('./43017.madeup');
const zones = require('../zones');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { made } = require('../memory'), { needs } = require('../rights'), { ENTITY, INCLUDE, ACTIVE } = require('../ids'), { picture } = require('./3898679.pictures');
const N = Number, DAY = 86400000, TEXTS = ['HomesThatAreMadeUp', 'WhatMadeUpGuestsWrite', 'WhatMadeUpGuestsThink'], LIST = 'GenieDemo', FEATURE = 'GenieGuestReplies';
const KEPT = '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=', STAYS = 30 * DAY / 1000, OWN = /(?:^|;\s*)mench_own=([^;]*)/, NOW = /(?:^|;\s*)mench_session=([^;]*)/;
// the rows of the tables of an intent, each as its cells; the line over the dashes names them and is none
const rows = text => { const all = String(text || '').split('\n').map(l => l.trim()); return all.filter((l, i) => l.startsWith('|') && !/^\|[\s:|-]+$/.test(l) && !/^\|[\s:|-]+$/.test(all[i + 1] || '')).map(l => l.replace(/^\||\|$/g, '').split('|').map(c => c.trim())); };
const WHEN = { 'before they arrive': 'before', 'during the stay': 'during', 'after they left': 'after' }, LINES = { 'once booked': 'booked', 'the day before': 'arrives', 'the last morning': 'leaves', 'the home': 'home', 'house rules': 'rules', 'the way in': 'access', 'house manual': 'manual', wifi: 'wifi', 'who cleans it': 'cleans', 'what a cleaning is': 'cleaning', 'who writes the answers': 'writes' };
/** What the demo is made of, out of the three intents @param {string[]} texts @param {{ since: number, name: string }} of */
function reads([homes, asks, thinks], of) {
  const table = rows(homes), talks = rows(asks), lines = Object.fromEntries(Object.values(LINES).map(k => [k, ''])), low = s => s.toLowerCase();
  for (const [k, v] of [...table.filter(r => r.length === 2), ...talks.filter(r => r.length === 3).map(r => [r[0], r[2]])]) if (LINES[low(k)]) lines[LINES[low(k)]] = v;
  return { ...of, lines, homes: table.filter(r => r.length === 9 && N(r[7]) > 0).map(([name, city, state, at, zone, bedrooms, guests, night, pic]) => ({ name, city, state, at: at.split(',').map(N), zone, bedrooms: N(bedrooms) || 1, guests: N(guests) || 2, night: N(night), picture: /^https:\/\//.test(pic) ? pic : '' })),
    asks: talks.filter(r => r.length === 3 && WHEN[low(r[0])] && r[1]).map(r => ({ when: WHEN[low(r[0])], says: r[1], answer: r[2] })), thinks: rows(thinks).filter(r => N(r[0]) >= 1 && N(r[0]) <= 5).map(r => ({ stars: N(r[0]), says: r[1] })) };
}

/* site(id)  a site by its number, as a request finds it   as(id, site, work)  work(site, me) done in the name of an account, which reads what it may read   member(id)  an account as a request of theirs would have it, with what it may   act(site, me, body)  Spaces (apps/5734145.js)   connect(site, me, body), permit(site, me, body)  apps/3900164.js
   pms(site, me)  the made-up Guesty as an app, { kinds: what it can bring in, connections: those the member has } (apps/3900164.js, state)
   homes(site, me)  the listings it reads: [{ h, genie }]   genie(site, me, body)  Genie turned on for some (portfolio.js)
   cleanings(site, me)  the cleanings of the days ahead (apps/7691979.checkout.js)   tasks(site, me)  those it has: [{ hashtag, state, due, people }]   finish(site, me, task)  one that was done   take(site, me, task)  one the account takes   reviews(site, me)  the conversations that wait since a review came: [{ tag, at }]   read(site, me, tags)  those are done with (apps/3541686.js)   session  apps/4269.session.js   sign(text)  with the site key   freeHandle(run, name)  a handle nobody has */
module.exports = ({ pool, q, pub, session, sign, freeHandle, site, as, member, act, connect, permit, pms, homes, genie, cleanings, tasks, finish, take, reviews, read, now = Date.now, log = () => {} }) => {
  const Say = pub.Say;
  // every account that was placed there, the newest last: { id, site, at, live }. One that was taken out again opens for nobody any more, and a session it was begun with ends (lets)
  const accounts = () => made('the accounts of the demo', async () => { const list = N(await born.idOf(q, LIST)) || 0; if (!list) return [];
    return (await mench.interactions(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'c.entity_out AS id, c.num AS site, c.time, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = c.id) AS live', 'c.id')).map(r => ({ id: N(r.id), site: N(r.site) || 0, at: new Date(r.time).getTime(), live: r.live === true })); });
  const account = async () => (await accounts()).filter(a => a.live).pop() || null, is = async id => !!id && (await accounts().catch(() => [])).some(a => a.id === N(id)), lets = async id => { const own = (await accounts().catch(() => [])).filter(a => a.id === N(id)); return !own.length || own.some(a => a.live); };

  /* ---------- its Guesty ---------- */
  // the keys of its connection: nobody types them, and nobody can guess them
  const keys = async () => { const k = async what => (await sign('the made-up Guesty, ' + what)).replace(/[^A-Za-z0-9]/g, ''); return { id: 'demo' + (await k('its ID')).slice(0, 20), secret: (await k('its secret')).slice(0, 32), token: 'demo' + (await k('its token')).slice(0, 32) }; };
  const held = {}, kept = { nights: new Map(), hooks: [], asked: {}, changes: [] };
  async function guesty() {
    if (!held.says || now() - held.at > DAY / 24) {
      const a = await account(), all = await mench.intents(q, { named: TEXTS }, 'hashtag, body, version, entity_creator AS creator'), [last] = all.length ? await mench.interactions(q, { id: all.map(r => r.version) }, 'max(c.time) AS at') : [], names = await pub.lookup(q, all.map(r => r.body), []), text = t => pub.named((all.find(r => r.hashtag.toLowerCase() === t.toLowerCase()) || {}).body, names), d = new Date(a ? a.at : now());      // (names: whoever cleans and what a cleaning is stand there by their numbers)
      const says = reads(TEXTS.map(text), { name: Sx('SayDemoHomes86il', "Demo Homes"), since: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 6, 1), changed: new Date((last && last.at) || (a && a.at) || now()).getTime() }); if (!says.homes.length) throw new Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
      if (JSON.stringify(says) !== JSON.stringify(held.says)) held.says = says; held.at = now(); held.by = N((all.find(r => r.hashtag.toLowerCase() === TEXTS[0].toLowerCase()) || {}).creator) || 0;
    }
    return made43017.world(held.says, now(), kept);
  }
  const fetching = made43017.asked(async () => (await account() || held.begins ? keys() : null), guesty);      // what the connector asks with (apps/43017.js)

  /* ---------- whoever comes, and leaves ---------- */
  const cookiesOf = req => String((req && req.headers && req.headers.cookie) || ''), cookie = (name, value, seconds) => name + '=' + value + KEPT + seconds, gone = name => cookie(name, '', 0);
  /** /demo, on a site whose home page shows what Genie does: the cookies that open it, or null where there is none. What they had of their own is kept @param {any} req @param {{ id: number, homeKind?: string }} at */
  async function opens(req, at) {
    const a = await account(); if (!a || at.homeKind !== 'genie' || !(await member(a.id))) return null;
    const had = cookiesOf(req), mine = (NOW.exec(had) || [])[1] || '', own = mine && !mine.startsWith(a.id + '.') ? mine : mine ? (OWN.exec(had) || [])[1] || '' : '';
    return [(await session.begin(a.id, at)).replace(/Max-Age=\d+/, 'Max-Age=' + STAYS), own ? cookie('mench_own', own, STAYS) : gone('mench_own')];
  }
  /** They leave: themselves again, or nobody. Of somebody who is not in the demo nothing is said here: null @param {any} req @returns {Promise<string[] | null>} */
  async function leaves(req) {
    const had = cookiesOf(req), a = await account(), now$ = (NOW.exec(had) || [])[1] || '', own = (OWN.exec(had) || [])[1] || ''; if (!now$ || !a || !now$.startsWith(a.id + '.')) return null;
    return [own ? cookie('mench_session', own, 377 * DAY / 1000) : gone('mench_session'), gone('mench_own')];
  }
  /** What a page of the demo is answered where it would change something, and '' for everybody else @param {any} me @param {string} path @param {boolean} changes */
  const shut = async (me, path, changes) => (!me || path === '/api/logout' || (!changes && !/^\/api\/export\b/.test(path)) || !(await is(me.id)) ? '' : Sx('SayNothingIsChangedInTheDemoSignUpAndItWorksWit1wou', "Nothing is changed in the demo. Sign up, and it works with homes of your own."));

  /* ---------- how it is made ---------- */
  /** body: { site: the handle of the site it is for } */
  async function begin(me, body, find) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); needs(me, 'MayLogInAs');
    const list = N(await born.idOf(q, LIST)) || 0, had = await account(); if (!list) throw new Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
    if (had) { held.at = 0; return { ok: true, done: await keep() }; }      // (its tables are read again at once)
    const at = await find(String(body.site || '')); if (!at || at.homeKind !== 'genie') throw new Say(Sx('SayChooseASiteWhoseHomePageShowsWhatGenieDoes78o9', "Choose {a site} whose home page shows what {Genie} does")); held.begins = true; await guesty();
    const id = await together(pool, async run => {
      const add = (type, c) => mench.write(run, at.id, me.id, type, c), name = Sx('SayVisitor', "Visitor"), id = await add(ENTITY, { value: '@' + await freeHandle(run, 'Genie Visitor') + '\n' + picture('PictureOfAMadeUpPerson') + '\n' + name + '\n' + Sx('SayAMadeUpAccountForLookingAtGenieItIsNobodys9ywh', "A made-up account, for looking at {Genie}. It is nobody's.") });
      for (const under of new Set([ACTIVE, N(at.id)])) await add(INCLUDE, { entity_in: under, entity_out: id });
      await add(INCLUDE, { entity_in: list, entity_out: id, num: N(at.id) }); return id; });
    const company = await act(at, await member(id), { do: 'new', name: Sx('SayDemoHomes86il', "Demo Homes") }), k = await keys(), who = await member(id);
    const made$ = await connect(at, who, { pms: 'Guesty', values: { ClientID: k.id, ClientSecret: k.secret }, spaces: [company.handle], back: 365, permissions: (await reading(at, who)).set }); held.begins = false;
    log('[demo] member ' + me.id + ' made the demo: account ' + id + ', space ' + company.id + ', connection ' + (made$ && made$.connection)); return { ok: true, account: id, space: company.handle, connection: made$ && made$.connection };
  }
  // all of it is read, and where somebody could write to it, that is shown as well. Nothing is written: what is pressed is refused (shut)
  const reading = async (at, who) => { const { kinds, connections } = await pms(at, who); return { set: Object.fromEntries(kinds.map(k => [k.handle, k.sends ? 'write' : 'read'])), connections }; };
  /** Every hour: what was done, in words for the log, or '' */
  async function keep() { const a = await account(), who = a && await member(a.id); return who ? await as(a.id, a.site, at => kept$(at, who)) : ''; }
  async function kept$(at, who) {
    const r = await reading(at, who), list = await homes(at, who); for (const c of r.connections) await permit(at, who, { connection: c.handle, set: r.set }); if (!list.length) return 'its homes are not there yet';
    const off = list.filter(x => !x.genie).map(x => x.h); if (off.length) await genie(at, who, { on: true, listings: off });
    const old = (await reviews(at, who)).filter(r => now() - r.at > DAY).map(r => r.tag); if (old.length) await read(at, who, old);      // (somebody has read each review by the next day, or they would all wait for ever)
    const made$ = await cleanings(at, who).catch(e => { log('[demo] its cleanings were not made: ' + String(e && e.message).slice(0, 200)); return null; }), today = zones.dayIn((await zones.now(q)).site, now());
    const day = t => String(t.due || '').slice(0, 10), its = (await tasks(at, who)).filter(t => t.due && ['Pending', 'Working'].includes(t.state)), over = its.filter(t => day(t) < today); for (const t of over) await finish(at, who, t.hashtag);
    // and of each day to come the visitor has one cleaning, so that My Tasks shows them what a cleaner sees
    const has = t => (t.people || []).some(p => p.handle === who.handle), ahead = its.filter(t => day(t) >= today), taken = new Set(ahead.filter(has).map(day)); for (const t of ahead) if (!taken.has(day(t)) && !(t.people || []).length) { taken.add(day(t)); await take(at, who, t.hashtag); }
    const n = made$ && made$.created ? made$.created.length : 0, no = (made$ && made$.skipped) || []; if (no.length) log('[demo] ' + no.length + ' cleanings were not made: ' + String(no[0].why).slice(0, 200)); return [off.length && off.length + ' homes with Genie', n && n + ' cleanings made', over.length && over.length + ' done'].filter(Boolean).join(', ');
  }

  /* The AI layer (apps/3467924.js) as Genie AI asks it (apps/7704294.js): for that account the model of the line does what Genie Guest Replies does, asked and counted as whoever wrote the line. For everybody else it is as it was */
  function asks(ai) {
    const by = async (me, of) => { if (!me || !me.id || String(of).toLowerCase() !== FEATURE.toLowerCase() || !(await is(me.id))) return null;
      const named = await guesty().then(() => held.says.lines.writes, () => ''), payer = named && held.by ? await member(held.by) : null, at = payer ? await ai.resolveModel(payer, named).catch(() => null) : null; return at && at.how === 'chosen' ? { payer, app: at.app, model: at.model, name: at.name, handle: at.handle } : null; };
    return Object.assign(Object.create(ai), {
      featureBy: async (me, of, own) => { const b = await by(me, of); return b ? { name: b.name, handle: b.handle, on: true } : ai.featureBy(me, of, own); },
      featureOnFor: async of => { const [all, a] = [await ai.featureOnFor(of), await account()]; return a && !all.includes(a.id) && await by(a, of) ? [...all, a.id] : all; },
      feature: async (site, me, of, x = {}) => { const b = await by(me, of); if (!b) return ai.feature(site, me, of, x);
        const { own, ...rest } = x, [f] = await mench.entities(q, { id: N(await born.idOf(q, FEATURE)) || 0 }, 'handle'), made = await ai.aside(site, b.payer, { ...rest, app: b.app.handle, model: b.model, refs: [...(f ? [f.handle] : []), ...(rest.refs || [])] }); return { ...made, app: { handle: b.app.handle, name: b.app.name } }; } });
  }
  return { is, lets, opens, leaves, shut, begin, keep, fetch: fetching, guesty, asks };
};
Object.assign(module.exports, { reads, rows });
