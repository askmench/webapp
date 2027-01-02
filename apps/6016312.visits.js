// App 6016312 on mench.com: Forms (@Forms): a form of an app that is opened by a link which says what it is about, and what somebody with no account sends by it. What Mench is, in full: https://mench.com/about
'use strict';
/* /slide/ReportAnIssue/@TheHome, or with the stay behind it, /@TheHome/@TheReservation. What the link names is filled in already and passed over, so only the rest is asked.

     no account      where the first intent of the form says so: @NoLoginNeeded @SuperhostManagement, no login needed for the homes of that space and of those under it. Then whoever has the link of one of them fills it in, signed in
                     or not. Any other form waits for them to sign in, and the same link goes on from there
     shown           what the page where the home is booked shows everybody: its title and its picture. Not what the team calls it, nor who stays there, nor whether anybody does
     the stay        the one the link names, where it is one of that home; else, where the form is for whoever is in the home, the one that is on at that moment (here, apps/3900242.homes.js). Other forms, such as an order, name one
                     only where the link does, as it does in a cleaning (apps/7691979.checkout.js)
     what comes of it   is what the app makes of it (add, apps/7938657.js): a task for whoever takes care of the home, which names the stay. Where the link itself names the stay, as it does in a cleaning, it answers that
                     cleaning too (apps/7938657.from.js). It is written as whoever is signed in; with no account as the connection that brought the home
                     in, and never as the guest: the link of a home is everybody's who was in it, a cleaner's too. A line under it says that it came so
     photos          are sealed as they arrive, and written as that connection's. They open for whoever reads the task
     how often       so many an hour from one address (@FormsFromOneAddressAnHour), and for one home (@FormsForOneHomeAnHour)

   Whoever looks after the home and is signed in sends any of these forms as they do on the page of its app, with the stay named too. */
const mench = require('../interactions'), spaces = require('../spaces'), often = require('../often'), Mench = require('../engine/mench.js'), pages = require('./7938657');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE, MENTION } = require('../ids');
const N = Number, low = v => String(v || '').replace(/^[@#]/, '').toLowerCase(), OPENS = 'NoLoginNeeded';
const MOST = require('../numbers')({ sent: 'FormsFromOneAddressAnHour', home: 'FormsForOneHomeAnHour' });

/** For the homes of which spaces a form is filled in with no account, from the words of its first intent as Mench keeps them (references by number): those after @NoLoginNeeded, on its line. null where it does not say so
    @param {any} body @param {number} opens the number of @NoLoginNeeded @returns {number[] | null} */
function forHomesOf(body, opens) {
  for (const ln of Mench.tokenize(String(body || ''))) { const [first, ...of] = ln.segs.filter(s => s.ref); if (opens && first && first.sign === '@' && !first.prefix && N(first.name) === opens) return of.filter(s => s.sign === '@' && N(s.name) > 0).map(s => N(s.name)); }
  return null;
}
/** What a link says a form is about, a home and a stay, as an address of the API holds it ("@A,@B") or a page sends it (['@A', '@B']): their handles, or their numbers @param {any} on @returns {string[]} */
const named = on => [].concat(on || []).flatMap(x => String(x).split(',')).map(x => x.trim().replace(/^@/, '')).filter(x => /^[A-Za-z0-9_.]{1,80}$/.test(x)).slice(0, 2);

/* `pms.reach(connection)`: who made it (apps/3900164.js); `portfolio.genieFacts`: what may be told of a home and a stay (apps/3900176.js); `homes`: apps/3900242.homes.js; `forms`: apps/6016312.trees.js; `said`: apps/7938657.js; `work`: apps/7938657.from.js;
   `formerly(sign, handle)`: what goes by that handle no more, as it is called today */
module.exports = ({ q, born, pub, pms, portfolio, homes, forms, said, work = { cleaning: async () => null }, formerly = async () => null, now = Date.now, log = () => {} }) => {
  const { Say } = pub, sends = often(() => MOST.sent, { now }), through = often(() => MOST.home, { now }), brings = often(() => MOST.sent * pages.FILES, { now });      // (as many photos as so many forms hold)
  const unknown = () => new Say(Sx('SayThisLinkNamesNoHomeWeKnowOpenItAgainAsItWasG8mdv', "This link names no home we know. Open it again as it was given to you")), reading = () => new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
  const tooMany = () => Object.assign(new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later")), { status: 429 });

  /** an entity by what a link calls it: its handle, one it had before, or its number */
  async function entityAt(h) {
    const find = async at => (await mench.entities(q, at, 'id, handle, entity_creator AS creator'))[0] || null; if (!h) return null; if (/^\d{1,18}$/.test(h)) return find({ id: N(h) });
    const u = await find({ named: h.toLowerCase() }), today = u ? '' : await formerly('@', h); return today ? find({ named: String(today).toLowerCase() }) : u;
  }
  /** With whose rights what a connection brought in is read: { id, handle, conn }, whoever made that connection. null for what none did @param {{ id: any, creator: any }} u */
  async function keeperOf(u) {
    for (const c of new Set([N(u.creator), N(u.id), ...(await mench.links(q, { entity_out: u.id, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_creator AS creator')).map(l => N(l.creator))])) {      // (it may be written by the connection another took the place of, or be one itself)
      const r = await pms.reach(c).catch(() => null), [who] = r ? await mench.entities(q, { id: N(r.conn.creator) }, 'id, handle') : []; if (who) return { id: N(who.id), handle: who.handle, conn: N(r.conn.id) };
    }
    return null;
  }
  /** The form of this hashtag: { root, tag, x: as apps/6016312.trees.js knows it, f: its steps, for: the spaces whose homes it needs no account for, null where it does need one }, or null where it is none of an app @param {any} tag */
  async function formAt(tag) {
    const [p] = tag ? await mench.intents(q, { named: low(tag) }, 'id, hashtag') : [], x = p && (await forms.look()).get(N(p.id)); if (!x) return null;
    const f = x.coded ? null : await said.form({ ...await said.of(x.key), form: N(p.id) }), open = f && f.homes && await said.fills(f, null, true);
    return { root: N(p.id), tag: p.hashtag, x, f, for: open ? forHomesOf(f.first.body, N(await born.idOf(q, OPENS)) || 0) : null };
  }
  /** The home a link names, where such a form is for it: { u: the listing it names, home, me: with whose rights it is read }. null where it is none, undefined while the listings are still being read @param {any} u @param {any} form */
  async function homeAt(u, form) {
    const me = u ? await keeperOf(u) : null, got = me ? await homes.of(me, { next: true }) : { rows: [] }; if (!got) return undefined;
    const home = got.rows.find(x => x.all.some(y => N(y.id) === N(u.id))); return home && isFor(form, home, await spaces.now()) ? { u, home, me } : null;
  }
  const isFor = (form, home, p) => { const near = new Set(home.at.flatMap(id => [N(id), ...spaces.above(p, id)])); return form.for.some(id => near.has(id)); };
  /** The forms whoever is in a home fills in with no account, for the page its code opens (apps/11542291.js), in the order their app names them: [{ tag, title }]. The first is what a guest is offered, the others are for whoever works there
      @param {any} home as apps/3900242.homes.js has it */
  async function freeFor(home) {
    const at = N(await born.idOf(q, OPENS)) || 0, p = await spaces.now(), out = []; if (!at) return out;
    const says = new Map((await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: at, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME }, 'DISTINCT p.id, p.hashtag')).map(r => [N(r.id), r.hashtag]));
    for (const root of (await forms.look()).keys()) { const form = says.has(N(root)) ? await formAt(says.get(N(root))) : null; if (form && form.for && isFor(form, home, p)) out.push({ tag: form.tag, title: (form.f.steps[0] || {}).title || '#' + form.tag }); }
    return out;
  }
  /** The stay it is about, { h, in, out }, read with the rights of `me`: the one the link names or, of a form for whoever is in the home, the one that is on now */
  const stayAt = async (me, home, link, form) => (link || form.for ? homes.here(me, home, { is: link || '', only: !form.for, now: now() }) : null);
  const sent = (form, on) => ({ to: 'forms', with: { form: form.tag, on } });

  /** GET /api/discover/<hashtag>?on=@TheHome,@TheReservation: a walk as its link opens it. `data`: the tree as this reader may go through it (walkable, server.js), or null. What it adds: `on`, the home that is filled in, for whoever looks after it with the days of the stay; `visit`, where it is sent
      by whoever has the link; `lost`, where the link names no home it is for; `wait`, while the listings are still being read. { signin } for a form that waits for them to sign in @param {any} me @param {string} tag @param {any} link @param {any} data */
  async function opened(me, tag, link, data) {
    const on = named(link); if (!data) return !me && await formAt(tag) ? { signin: true } : null; const form = await formAt(data.root); if (!form) return data;
    const u = await entityAt(on[0]), own = me && u && data.app && data.app.homes ? await homes.one(me, u.handle, { next: true }) : null;
    if (own) { const stay = await stayAt(me, own, on[1], form), key = form.x.coded && form.x.coded.stay; return { ...data, on: { ...homes.shown(own), stay: stay ? { in: stay.in, out: stay.out } : undefined }, app: { ...data.app, ...(form.f ? sent(form, on) : stay && key ? { with: { ...data.app.with, [key]: stay.h } } : {}) } }; }
    if (!form.for) return data; const x = await homeAt(u, form);
    if (x === undefined) return { ...data, wait: true }; if (!x) return me ? data : { ...data, lost: true };
    const [app, facts, policy] = await Promise.all([forms.walk(null, form.root), portfolio.genieFacts(x.me, { listing: x.u.handle }), born.tagOf(q, 'PrivacyPolicy').catch(() => '')]), { title = '', photo = '' } = (facts && facts.listing) || {};
    return { ...data, sends: undefined, visit: true, policy, on: { h: x.u.handle, t: title, photo }, app: { ...app, href: undefined, steps: Object.fromEntries(Object.entries(app.steps).map(([t, { day, out, ...s }]) => [t, s])), ...sent(form, on) } };      // (and not on which day the next guest leaves)
  }
  /** POST /api/forms { form, on: what its link names, given: { a step's hashtag: what was filled in there } } @param {any} site @param {any} me @param {any} body @param {string} from the address it came from */
  async function send(site, me, body = {}, from = '') {
    const form = await formAt(body.form), on = named(body.on); if (!form || !form.f || !form.f.homes || !(form.for || me)) throw new Say(me ? Sx('SayThisAppHasNoFormToFillIn', "This {app} has no {form} to fill in") : Sx('SaySignInFirst', "Sign in first"));
    const u = await entityAt(on[0]), own = me && u ? await homes.one(me, u.handle, { next: true }) : null, x = own || !form.for ? null : await homeAt(u, form); if (x === undefined) throw reading(); if (!x && !own) throw unknown();
    const stay = await stayAt(own ? me : x.me, own || x.home, on[1], form), step = form.f.steps.find(s => s.kind === 'pick' && s.list === form.f.genie), told = h => ({ form: form.tag, given: { ...(body.given && typeof body.given === 'object' ? body.given : {}), [step.hashtag]: h } }), also = stay ? [stay.h] : [];
    const at = stay && on[1] ? await work.cleaning(stay.id) : null, answers = at ? { answers: at.tag } : {};      // a link that names its stay stands in the work that follows that stay: what is sent by it answers that task
    if (own) return said.add(site, me, form.x.key, told(own.h), null, { also, ...answers });
    if (!sends(from) || !through(x.home.id)) throw tooMany(); const [by] = await mench.entities(q, { id: me ? me.id : x.me.conn }, 'id, handle');
    const done = await said.add(site, x.me, form.x.key, told(x.home.h), { id: N(by.id), handle: by.handle }, { also, ...answers, says: me ? '' : Sx('SaySentWithNoAccountThroughTheLinkOfThisListing6wt3', "Sent with no account, through the link of this {listing}.") });
    log('[forms] #' + form.tag + ' was sent for entity ' + x.home.id + ' by its link' + (stay ? ', about a stay' : '')); return { ok: true, hashtag: me ? done.hashtag : undefined, says: done.to ? Sx('SayKnowsAboutItNow19ag', "{} knows about it now.", ((!me && done.of) || done.to).name) : '' };
  }
  /** A photo or a video for such a form, as the body of a request (server.js). `keep(who)` takes it in, sealed, and writes it as that entity's @param {any} body { form, on } @param {string} from @param {(who: number) => Promise<any>} keep */
  async function photo(body, from, keep) {
    const form = await formAt(body.form), on = named(body.on), x = form && form.for ? await homeAt(await entityAt(on[0]), form) : null; if (x === undefined) throw reading(); if (!x) throw unknown(); if (!brings(from)) throw tooMany();
    const kept = await keep(x.me.conn); return { ok: true, handle: kept.handle, kind: kept.kind };
  }
  return { opened, send, photo, freeFor, keeper: async id => { const [u] = await mench.entities(q, { id: N(id) }, 'id, entity_creator AS creator'); return u ? keeperOf(u) : null; } };
};
Object.assign(module.exports, { forHomesOf, named });
