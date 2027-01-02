// App 7970731 on mench.com: Home File (@HomeFile): everything that is known of a home on one page, and what is not. A tab of Listings. What Mench is, in full: https://mench.com/about
'use strict';
/* What is known of a home stands in many places: its PMS, the fields somebody added there, the skills, what guests asked. This reads all of them and says what is missing. It keeps none of it itself.

     a home      a listing somebody can book: a unit, and no multi-unit. What a multi-unit says holds for each of its units that says nothing itself. Two listings that are one rental (@SameRentalUnit) are one home, by the first of them;
                 a room of a house is a home of its own, since the way in is its own. The ones Genie is on for, active at their PMS
     a field     what the Editor has a column for, in Content and in Custom fields (apps/3900242.editor.js). One is asked of every home once most homes say it (@PercentOfHomesThatSayAField), or where somebody said that it is needed
                 (@NeededOfEveryHome), and of none that stands under @NotNeededOfAHome. Said of one home, its value the field, that holds there alone
     missing     what is asked of a home and nobody said, with the way to say it: here, where the connection may be written to
     two things  a home that is listed twice, whose listings do not say the same of what is one for both: a field somebody added, or one under @SaidOnceOfAHome. Only listings of one size are compared
     asked       what guests wrote that Genie AI had no answer to, or an answer to only a part of it (lookBack, apps/7704294.js)
     looked over a person says that all of it is right (@LookedOver, the day as its number). That holds for so many days (@DaysAHomeFileStaysFresh)

   Who: whoever may change the settings of the listings, as in the Editor. */
const mench = require('../interactions'), together = require('../together'), zones = require('../zones'), { INCLUDE } = require('../ids'), { homesOf } = require('./3900242'), { titles } = require('../listorder');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, low = s => String(s ?? '').trim().toLowerCase().replace(/^@/, ''), flat = s => String(s ?? '').replace(/\s+/g, ' ').trim(), sheets = ['content', 'custom'], CUSTOM = 'ListingCustomFields';
const SAYS = require('../numbers')({ share: 'PercentOfHomesThatSayAField', fresh: 'DaysAHomeFileStaysFresh', back: 'DaysOfQuestionsInAHomeFile' });
const MARKS = { needed: 'NeededOfEveryHome', needless: 'NotNeededOfAHome', once: 'SaidOnceOfAHome', looked: 'LookedOver' };
const dayNumber = day => N(String(day).replace(/-/g, '')), dayOf = n => (m => m ? m[1] + '-' + m[2] + '-' + m[3] : '')(/^(\d{4})(\d\d)(\d\d)$/.exec(String(n || ''))), since = (day, today) => Math.round((Date.parse(today) - Date.parse(day)) / 864e5);

/* What is asked of a home, and what of it is missing. `homes`: [{ says: Map(field → what it says) , not: Set(field) }], `fields`: [{ id, need: 'yes' | 'no' | '' }]. Each field gets `n`, how many homes say it, and `asked`, whether it is asked of them; each home
   `lacks` and `known`, the share of what is asked of it that is there @param {any[]} homes @param {any[]} fields @param {number} share */
function weigh(homes, fields, share) {
  for (const f of fields) { f.n = homes.filter(h => h.says.get(f.id)).length; f.asked = f.need ? f.need === 'yes' : homes.length > 1 && f.n < homes.length + 1 && f.n / homes.length * 100 >= share; }
  for (const h of homes) { const of = fields.filter(f => f.asked && !h.not.has(f.id)); h.lacks = of.filter(f => !h.says.get(f.id)).map(f => f.id); h.of = of.length; h.known = of.length ? (of.length - h.lacks.length) / of.length : 1; }
}
/** the fields two listings of a home say something else of, where they are of one size @param {any[]} listings each { says: Map, size } @param {Set<string>} once */
const differ = (listings, once) => new Set(listings.map(l => l.size)).size > 1 ? [] : [...once].filter(id => new Set(listings.map(l => flat(l.says.get(id))).filter(Boolean)).size > 1);

module.exports = ({ q, pool, pub, portfolio, editor, genie, skills, fixes, born }) => {
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const ids = async () => { const at = await born.idsOf(q, Object.values(MARKS)), out = Object.fromEntries(Object.entries(MARKS).map(([k, h]) => [k, N(at[low(h)]) || 0])); return Object.values(out).every(Boolean) ? out : null; };
  // whose word on a field holds: whoever runs a space of theirs, the site's own, and they themselves
  const trusted = async me => [...new Set([N(me.id), ...(await skills.spacesOf(me)).flatMap(p => [...p.runners])])];

  /* Everything these homes say: { at, today, fields: [{ id: its kind and its key, no: its number, h, name, p, k, is, need, n, asked, by, ro }], homes: [{ key, l: the listing it goes by, listings: [{ id, h, t, says }], says, from, lacks, differs, known, looked, asks, fixes }], conns },
     null while something is still being read, or { none, may } where there is nothing to show */
  async function read(me, wait) {
    signedIn(me); const at = await ids(); if (!at) return { ready: false };
    const [got, asked, open, ...parts] = await Promise.all([portfolio.marked(me, [at.needless, at.looked], { wait }), genie.lookBack(me, { days: SAYS.back }).catch(() => []), fixes ? fixes.open(me).catch(() => []) : [], ...sheets.map(part => editor.page(me, { part, genie: 'on', active: 'active' }))]);
    if (!got || parts.some(p => p.loading)) return null; if (got.none || !got.any) return { none: got.none, may: false }; if (parts.some(p => p.none || !p.may)) return { none: false, may: false };
    // every field there is a column for, and what each listing says in it: what is on its way to the PMS is said already
    const fields = parts.flatMap(p => p.cols.map(c => ({ ...c, id: c.p + ' ' + c.k }))), says = new Map(), of = new Map();
    for (const p of parts) for (const r of p.rows) if (r.v) { const m = says.get(r.h) || says.set(r.h, new Map()).get(r.h); of.set(r.h, r); for (const [i, v] of Object.entries(r.v)) if (flat(v)) m.set(p.cols[i].p + ' ' + p.cols[i].k, String(v)); for (const w of r.w || []) if (w.state === 'waiting' && flat(w.to)) m.set(p.cols[w.k].p + ' ' + p.cols[w.k].k, String(w.to)); }
    const no = new Map((fields.length ? await mench.entities(q, { handle: fields.map(f => f.h) }, 'id, handle') : []).map(u => [low(u.handle), N(u.id)])); for (const f of fields) f.no = no.get(low(f.h)) || 0;
    const lists = await mench.links(q, { entity_type: INCLUDE, entity_in: [at.needed, at.needless, at.once], entity_out: fields.map(f => f.no).filter(Boolean), alone: true, entity_creator: await trusted(me) }, 'l.entity_in, l.entity_out', 'l.id'), said = kind => new Set(lists.filter(l => N(l.entity_in) === kind).map(l => N(l.entity_out))), needed = said(at.needed), needless = said(at.needless), one = said(at.once);
    for (const f of fields) f.need = needed.has(f.no) ? 'yes' : needless.has(f.no) ? 'no' : ''; const once = new Set(fields.filter(f => f.p === CUSTOM || one.has(f.no)).map(f => f.id));
    // the homes, each with what its listings say, or their multi-unit where they say nothing
    const byId = new Map(got.listings.map(l => [l.id, l])), live = got.listings.filter(l => !l.off && !l.inactive && !l.multi && !l.waits), lives = new Set(live.map(l => l.id)), today = zones.dayIn((await zones.now(q)).site), marks = kind => got.links.filter(l => l.of === kind);
    const homes = homesOf(live, got.ties.filter(t => lives.has(t.a) && lives.has(t.b))).map(of$ => {
      const l = of$[0], ups = [...new Set(of$.map(x => x.up).filter(Boolean))].map(id => byId.get(id)).filter(Boolean), own = x => says.get(x.h) || new Map();
      const listings = of$.map(x => { const up = byId.get(x.up), m = new Map(own(x)), from = new Map(); if (up) for (const [k, v] of own(up)) if (!m.has(k)) { m.set(k, v); from.set(k, up); } return { id: x.id, h: x.h, t: x.t, size: x.beds + ' ' + x.baths, says: m, from }; });
      const all = new Map(), from = new Map(); for (const x of listings) for (const [k, v] of x.says) if (!all.has(k)) { all.set(k, v); from.set(k, x.from.get(k) || x); }
      const its = new Set([...of$, ...ups].map(x => x.id)), looks = marks(at.looked).filter(m => its.has(m.listing)).pop(), day = looks ? dayOf(looks.num) : '';
      return { key: l.id, l, up: byId.get(l.up), also: of$.slice(1).map(x => x.t), ids: its, listings, says: all, from, not: new Set(marks(at.needless).filter(m => its.has(m.listing)).map(m => fields.find(f => '@' + f.no === m.value)).filter(Boolean).map(f => f.id)), differs: listings.length > 1 ? differ(listings, once) : [],
        looked: day ? { day, by: looks.by, old: since(day, today) > SAYS.fresh || undefined } : null, asks: asked === null ? null : asked.filter(a => (!a.reply || (a.known && a.person)) && its.has(a.home)), fixes: open.filter(x => x.about.some(id => its.has(id))) };
    });
    weigh(homes, fields, SAYS.share); return { at, today, fields, homes, conns: parts[1].connections, of, waits: asked === null };
  }
  const not = got => !got ? { ok: true, ready: true, loading: true } : got.ready === false ? { ok: true, ready: false } : got.homes ? null : { ok: true, ready: true, none: !!got.none, may: false };
  const homeAt = (got, h) => got.homes.find(x => x.listings.some(l => low(l.h) === low(h)));      // by any of its listings
  const share = homes => homes.length ? homes.reduce((t, h) => t + h.known, 0) / homes.length * 100 : 0;
  const nameOf = async list => new Map((list.length ? await mench.entities(q, { id: [...new Set(list)] }, `id, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u.name]));

  /** GET /api/homefile: every home with what it lacks, every field with how many homes say it, and what guests asked that nobody answered; ?home=: the file of one */
  async function page(me, { home = '' } = {}) {
    const got = await read(me), no = not(got); if (no) return no; const at = new Map(got.fields.map((f, i) => [f.id, i])), who = await nameOf(got.homes.map(h => h.looked && h.looked.by).filter(Boolean)), nth = list => list.map(id => at.get(id));
    const looked = h => h.looked && { day: h.looked.day, by: who.get(h.looked.by) || '', old: h.looked.old }, fields = got.fields.map(f => ({ h: f.h, name: f.name, p: f.p, k: f.k, is: f.is, n: f.n, need: f.need, asked: f.asked || undefined }));
    if (home) {
      const h = homeAt(got, home); if (!h) throw new pub.Say(Sx('SayThatIsNoHomeOfYoursThatGenieIsOnFor8c99', "That is no home of yours that {Genie} is on for"));
      return { ok: true, ready: true, may: true, today: got.today, fields, file: await fileOf(me, got, h, at, looked(h)) };
    }
    const rows = got.homes.map(h => ({ h: h.l.h, t: h.l.t, parent: h.up ? h.up.t : '', where: h.l.where, also: h.also, known: Math.round(h.known * 100), lacks: nth(h.lacks), differs: nth(h.differs), asks: h.asks ? h.asks.length : 0, fixes: h.fixes.length, looked: looked(h) }));
    return { ok: true, ready: true, may: true, today: got.today, known: Math.floor(share(got.homes)), whole: rows.filter(r => !r.lacks.length && !r.differs.length).length, share: SAYS.share, fields, rows: rows.sort((a, b) => a.known - b.known || b.lacks.length - a.lacks.length || titles(a.t, b.t)), questions: questionsOf(got.homes), waits: got.waits || undefined };
  }
  // what guests asked that no skill answered, by what they want: [{ want, tag, n, homes, asks: [{ asked, time, t, h, tag }] }], what was asked most first
  function questionsOf(homes) {
    const by = new Map(); for (const h of homes) for (const a of h.asks || []) { const k = a.want ? a.want.tag : '', x = by.get(k) || by.set(k, { tag: k, want: a.want ? a.want.name : '', homes: new Set(), asks: [] }).get(k); x.homes.add(h.l.h); x.asks.push({ asked: flat(a.asked).slice(0, 300), intent: a.intent, time: a.time, tag: a.tag, h: h.l.h, t: h.l.t }); }
    return [...by.values()].map(x => ({ ...x, n: x.asks.length, homes: x.homes.size, asks: x.asks.slice(0, 20) })).sort((a, b) => b.n - a.n);
  }
  /* The file of a home: what is missing, each with whether it can be written here (`may`) or why not (`why`); what its listings do not agree on; what guests asked; what is to be fixed; what is known; its amenities and its tags; and the skills written for it */
  async function fileOf(me, got, h, at, looked) {
    const row = got.of.get(h.l.h) || {}, conn = got.conns[row.c], can = f => !conn || !f.by.includes(row.c) ? 'field' : f.ro ? 'pms' : !conn.may ? 'shared' : !conn.can.includes(f.p) ? 'read' : '', by = new Map(got.fields.map(f => [f.id, f])), marks = await editor.page(me, { part: 'checklist', genie: 'on', active: 'active' });
    const spaces = await skills.spacesOf(me), learned = await skills.ofHome(me, [...h.ids]), written = (await Promise.all(spaces.map(p => skills.forSpace(p, p.listings || [])))).flat(), its = [...new Map(written.filter(s => !s.scope.every && s.scope.ids.some(id => h.ids.has(N(id)))).map(s => [s.id, s])).values()], ticks = (marks.rows || []).filter(r => r.v && [h.l.h, h.up && h.up.h].includes(r.h)).flatMap(r => r.v.map(i => marks.cols[i])), has = p => [...new Set(ticks.filter(c => c.p === p).map(c => c.name))].sort(titles);
    return { h: h.l.h, t: h.l.t, parent: h.up ? { h: h.up.h, t: h.up.t } : null, where: h.l.where, street: h.l.street, pic: h.l.pic, size: { beds: h.l.beds, baths: h.l.baths, guests: h.l.guests }, listings: h.listings.map(l => ({ h: l.h, t: l.t })), known: Math.round(h.known * 100), of: h.of, looked, conn: conn ? { name: conn.name, pms: conn.pms, own: conn.own } : null,
      lacks: h.lacks.map(id => ({ i: at.get(id), why: can(by.get(id)) || undefined })), needless: [...h.not].map(id => at.get(id)), differs: h.differs.map(id => ({ i: at.get(id), says: h.listings.filter(l => flat(l.says.get(id))).map(l => ({ h: l.h, t: l.t, v: l.says.get(id) })) })), asks: (h.asks || []).slice(0, 50).map(a => ({ asked: flat(a.asked).slice(0, 600), intent: a.intent, want: a.want, time: a.time, tag: a.tag })), fixes: h.fixes.map(({ about, ...x }) => x),
      says: got.fields.filter(f => h.says.get(f.id)).map(f => ({ i: at.get(f.id), v: h.says.get(f.id), from: h.from.get(f.id).id === h.l.id ? undefined : h.from.get(f.id).t })), amenities: has('Amenities'), tags: has('ListingTags'), skills: [...its.map(s => ({ tag: s.hashtag, name: s.name, when: s.when })), ...learned.filter(s => !its.some(x => x.hashtag === s.tag)).map(s => ({ tag: s.tag, name: s.name, when: s.when, shut: s.shut }))].sort((a, b) => titles(a.name, b.name)), all: new Set(written.filter(s => s.scope.every).map(s => s.id)).size };
  }
  /** the number beside the tab: of what is asked of these homes, the share that is known, in percent. null while it is still being read @param {any} me */
  async function count(me) { if (!me || me.viaKey) return null; const got = await read(me, 3000); return got && got.homes && got.homes.length ? Math.floor(share(got.homes)) : got ? 0 : null; }

  /* POST /api/homefile
     { do: 'looked', home, on }                 all of it is right, says who sends it; `on: false` takes the last word back
     { do: 'needless', home, field, on }        this field is not needed of this home, or it is again
     { do: 'need', field, is: 'yes' | 'no' | '' }   this field is asked of every home, of none, or again of all once most of them say it: for whoever runs a space with these homes */
  async function act(site, me, body = {}) {
    signedIn(me); const got = await read(me); if (!got) throw new pub.Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")); if (!got.homes) throw new pub.Refuse(Sx('SayOnlyWhoeverMayChangeTheSettingsOfTheseListin9dlz', "Only whoever may change the settings of these {listings} does that"));
    const { at } = got, h = homeAt(got, body.home), f = got.fields.find(x => low(x.h) === low(body.field)), had = async where => (await mench.links(q, { entity_type: INCLUDE, alone: true, ...where }, 'l.id', 'l.id')).map(r => N(r.id));
    const put = async (old, link) => { await together(pool, async run => { await mench.takeBack(run, site.id, me.id, old); if (link) await mench.write(run, site.id, me.id, INCLUDE, link); }); return { ok: true }; };
    if (body.do !== 'need' && !h) throw new pub.Refuse(Sx('SayThatIsNoHomeOfYoursThatGenieIsOnFor8c99', "That is no home of yours that {Genie} is on for")); if (body.do !== 'looked' && (!f || !f.no)) throw new pub.Say(Sx('SayChooseAFieldFirst', "Choose a field first"));
    if (body.do === 'looked') return put(await had({ entity_in: at.looked, entity_out: [...h.ids] }), body.on === false ? null : { entity_in: at.looked, entity_out: h.l.id, num: dayNumber(got.today) });
    if (body.do === 'needless') return put(await had({ entity_in: at.needless, entity_out: [...h.ids], value: '@' + f.no }), body.on === false ? null : { entity_in: at.needless, entity_out: h.l.id, value: '@' + f.no });
    if (body.do === 'need') {
      if (!(await skills.spacesOf(me)).some(p => p.runs)) throw new pub.Refuse(Sx('SayOnlyWhoeverRunsASpaceWithTheseHomesDecidesTh1iq0', "Only whoever runs {a space} with these homes decides that")); const kind = { yes: at.needed, no: at.needless }[body.is];
      return put(await had({ entity_in: [at.needed, at.needless], entity_out: f.no }), kind ? { entity_in: kind, entity_out: f.no } : null);
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  return { page, count, act };
};
Object.assign(module.exports, { weigh, differ, MARKS });
